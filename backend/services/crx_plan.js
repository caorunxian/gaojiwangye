/**
 * 姓名：【caorunxian】 | 学号：【24001010213】 |
 * 时间：2026-12-14 | 大模型：DeepSeek-V4.1-Flash
 */
// 智能购票决策服务：低价日历、直达精选、候补成功率估算、替代方案（同城车站 / 中转换乘）
const crx_db = require('../config/crx_db');
const { crx_to_minutes } = require('../utils/crx_response');
const { crx_date_factor, crx_route_key } = require('../utils/crx_price');
const { crx_plan_transfer } = require('./crx_transfer');

function crx_round05(n) {
  return Math.round(n * 2) / 2;
}

function crx_pad(n) {
  return n < 10 ? '0' + n : String(n);
}

function crx_fmt_date(d) {
  return d.getFullYear() + '-' + crx_pad(d.getMonth() + 1) + '-' + crx_pad(d.getDate());
}

function crx_today_str() {
  return crx_fmt_date(new Date());
}

function crx_date_shift(days) {
  const d = new Date();
  d.setHours(0, 0, 0, 0);
  d.setDate(d.getDate() + days);
  return d;
}

// 距出发日的天数（用于成功率衰减）
function crx_days_ahead(dateStr) {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(String(dateStr || ''));
  if (!m) return 0;
  const target = new Date(Number(m[1]), Number(m[2]) - 1, Number(m[3]));
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  return Math.max(0, Math.round((target - today) / 86400000));
}

// 稳定的伪随机种子：同一日期/线路结果固定，便于讲解与截图
function crx_seed(str) {
  let h = 2166136261;
  for (let i = 0; i < str.length; i++) {
    h ^= str.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

function crx_weekday(dateStr) {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(String(dateStr || ''));
  if (!m) return 0;
  return new Date(Number(m[1]), Number(m[2]) - 1, Number(m[3])).getDay();
}

// 城市名 -> 该城市有车次的车站（与列表接口保持一致）
function crx_resolve_station(value) {
  const name = String(value || '').trim().replace(/站$/, '');
  if (!name) return '';
  const city = crx_db.prepare(
    `SELECT s.station_name AS name, COUNT(st.id) AS n
     FROM crx_station s LEFT JOIN crx_train_stop st ON st.station_id = s.id
     WHERE s.city = ? GROUP BY s.id ORDER BY n DESC, s.is_hot DESC, s.id ASC LIMIT 1`
  ).get(name);
  if (city && city.n > 0) return city.name;
  return name;
}

function crx_seg_duration(depart, arrive) {
  let d = crx_to_minutes(arrive) - crx_to_minutes(depart);
  if (d <= 0) d += 1440;
  return d;
}

// 直达成行（含区间票价折算，与列表接口同口径）
function crx_query_direct(fromName, toName) {
  if (!fromName || !toName) return [];
  const rows = crx_db.prepare(
    `SELECT t.*, fs.station_name AS from_name, ts.station_name AS to_name,
            fstop.depart_time AS seg_depart, tstop.arrive_time AS seg_arrive,
            (tstop.stop_order - fstop.stop_order) AS seg_legs,
            (SELECT MAX(stop_order) FROM crx_train_stop WHERE train_id = t.id) AS max_order,
            (SELECT MIN(stop_order) FROM crx_train_stop WHERE train_id = t.id) AS min_order
     FROM crx_train t
     JOIN crx_train_stop fstop ON fstop.train_id = t.id
     JOIN crx_station fs ON fs.id = fstop.station_id
     JOIN crx_train_stop tstop ON tstop.train_id = t.id
     JOIN crx_station ts ON ts.id = tstop.station_id
     WHERE t.sale_status = 1 AND fs.station_name = ? AND ts.station_name = ?
       AND fstop.stop_order < tstop.stop_order`
  ).all(fromName, toName);

  return rows.map(function (row) {
    const maxOrder = row.max_order || 1;
    const minOrder = row.min_order || 1;
    const legs = row.seg_legs || (maxOrder - minOrder);
    const ratio = maxOrder > minOrder ? legs / (maxOrder - minOrder) : 1;
    const depart = row.seg_depart || row.depart_time;
    const arrive = row.seg_arrive || row.arrive_time;
    return {
      id: row.id,
      trainNo: row.train_no,
      trainType: row.train_type,
      fromName: row.from_name,
      toName: row.to_name,
      departTime: depart,
      arriveTime: arrive,
      durationMin: crx_seg_duration(depart, arrive),
      priceSecond: crx_round05(row.price_second * ratio),
      seatTotal: row.seat_total,
      seatLeft: row.seat_left
    };
  });
}

// 候补/购票成功率估算：余票档位 + 余票占比 + 距发车天数衰减
function crx_success_rate(seatLeft, seatTotal, daysAhead) {
  const left = Math.max(0, Number(seatLeft) || 0);
  const total = Math.max(1, Number(seatTotal) || 1);
  const days = Math.max(0, Number(daysAhead) || 0);
  let base;
  if (left <= 0) base = 18;
  else if (left <= 3) base = 45;
  else if (left <= 10) base = 66;
  else if (left <= 30) base = 80;
  else base = 92;
  const ratioBonus = Math.min(6, (left / total) * 30);
  const urgency = Math.max(-18, -days * 1.6);
  const rate = base + ratioBonus + urgency;
  return Math.max(5, Math.min(97, Math.round(rate / 5) * 5));
}

// 未来 N 天最低价 / 余票日历（价格为真实最低价 × 日期系数，余票为真实余票 × 日期系数，均为模拟运价）
function crx_plan_calendar(query) {
  const from = crx_resolve_station(query.from);
  const to = crx_resolve_station(query.to);
  const days = Math.max(7, Math.min(30, parseInt(query.days, 10) || 14));
  const direct = crx_query_direct(from, to);
  if (!from || !to || !direct.length) {
    return { from: from, to: to, list: [], simulated: true };
  }
  // 只看在售车次：全部售罄时退回全部车次并标注售罄
  const inStock = direct.filter(function (x) { return Number(x.seatLeft) > 0; });
  const pool = inStock.length ? inStock : direct;
  const basePrice = pool.reduce(function (min, x) { return Math.min(min, x.priceSecond); }, Infinity);
  const baseSeats = pool.reduce(function (sum, x) { return sum + x.seatLeft; }, 0);

  const list = [];
  for (let i = 0; i < days; i++) {
    const d = crx_date_shift(i);
    const date = crx_fmt_date(d);
    const weekend = crx_weekday(date) === 0 || crx_weekday(date) === 6;
    const seed = crx_seed(from + '>' + to + '#' + date);
    const priceFactor = crx_date_factor(crx_route_key(from, to), date);
    const seatFactor = 0.35 + ((seed >>> 3) % 65) / 100;
    list.push({
      date: date,
      weekday: ['周日', '周一', '周二', '周三', '周四', '周五', '周六'][crx_weekday(date)],
      isWeekend: weekend,
      minPrice: crx_round05(basePrice * priceFactor),
      seats: Math.max(0, Math.round(baseSeats * seatFactor)),
      trains: pool.length,
      soldOut: inStock.length === 0
    });
  }
  const cheapest = list.reduce(function (min, x) { return x.minPrice < min.minPrice ? x : min; }, list[0]);
  return {
    from: from,
    to: to,
    list: list,
    cheapestDate: cheapest.date,
    cheapestPrice: cheapest.minPrice,
    simulated: true
  };
}

// 同城其它车站的替代组合（如 大连 -> 大连北 出发）
function crx_alternatives_station(fromName, toName, daysAhead) {
  const list = [];
  const fromRow = crx_db.prepare('SELECT id, city FROM crx_station WHERE station_name = ?').get(fromName);
  const toRow = crx_db.prepare('SELECT id, city FROM crx_station WHERE station_name = ?').get(toName);
  function siblings(row) {
    if (!row || !row.city) return [];
    return crx_db.prepare('SELECT station_name FROM crx_station WHERE city = ? AND id <> ? LIMIT 4').all(row.city, row.id);
  }
  const fromSiblings = siblings(fromRow);
  const toSiblings = siblings(toRow);
  const pairs = [];
  fromSiblings.forEach(function (s) { pairs.push({ from: s.station_name, to: toName, tag: '同城出发站' }); });
  toSiblings.forEach(function (s) { pairs.push({ from: fromName, to: s.station_name, tag: '同城到达站' }); });

  pairs.forEach(function (p) {
    const rows = crx_query_direct(p.from, p.to);
    if (!rows.length) return;
    const best = rows.reduce(function (a, b) { return b.priceSecond < a.priceSecond ? b : a; }, rows[0]);
    if (best.seatLeft <= 0) return;
    list.push({
      type: 'station',
      tag: p.tag,
      title: p.from + ' → ' + p.to,
      trainNo: best.trainNo,
      departTime: best.departTime,
      arriveTime: best.arriveTime,
      durationMin: best.durationMin,
      price: best.priceSecond,
      seatLeft: best.seatLeft,
      successRate: crx_success_rate(best.seatLeft, best.seatTotal, daysAhead)
    });
  });
  list.sort(function (a, b) { return a.price - b.price; });
  return list.slice(0, 2);
}

// 中转换乘作为第二方案
function crx_alternatives_transfer(fromName, toName, date, daysAhead) {
  try {
    const result = crx_plan_transfer({ from: fromName, to: toName, date: date });
    const plans = (result && result.plans) || [];
    const plan = plans.find(function (p) { return p.transferCount > 0; });
    if (!plan) return [];
    const legs = plan.legs || [];
    const firstLeg = legs[0];
    const firstRow = firstLeg ? crx_db.prepare('SELECT seat_left, seat_total FROM crx_train WHERE train_no = ?').get(firstLeg.trainNo) : null;
    return [{
      type: 'transfer',
      tag: plan.transferCount > 0 ? plan.transferCount + ' 次换乘' : '直达备选',
      title: fromName + ' → ' + toName + (plan.transferText ? '（' + plan.transferText + '）' : ''),
      trainNo: legs.map(function (l) { return l.trainNo; }).join(' / '),
      departTime: (firstLeg && firstLeg.departTime) || '',
      arriveTime: (legs[legs.length - 1] && legs[legs.length - 1].arriveTime) || '',
      durationMin: plan.totalMinutes,
      price: plan.totalPrice,
      seatLeft: firstRow ? firstRow.seat_left : null,
      successRate: crx_success_rate(firstRow ? firstRow.seat_left : 0, firstRow ? firstRow.seat_total : 1, daysAhead)
    }];
  } catch (e) {
    console.error('[购票决策] 中转方案计算失败', e);
    return [];
  }
}

// 购票建议主逻辑：最省 / 最快 / 最稳 三张结论卡 + 替代方案
function crx_plan_advice(query) {
  const fromInput = String(query.from || '').trim();
  const toInput = String(query.to || '').trim();
  const from = crx_resolve_station(fromInput);
  const to = crx_resolve_station(toInput);
  const date = /^\d{4}-\d{2}-\d{2}$/.test(String(query.date || '')) ? query.date : crx_today_str();
  if (!from || !to) {
    return { from: from, to: to, date: date, picks: [], alternatives: [], summary: null };
  }
  const daysAhead = crx_days_ahead(date);
  const dateFactor = crx_date_factor(crx_route_key(from, to), date);
  const directAll = crx_query_direct(from, to);
  // 只推荐还有票的车次（全部售罄时才退回全部，避免页面空掉）
  const directInStock = directAll.filter(function (x) { return Number(x.seatLeft) > 0; });
  const direct = directInStock.length ? directInStock : directAll;

  direct.forEach(function (x) {
    x.priceSecond = crx_round05(x.priceSecond * dateFactor);
    x.successRate = crx_success_rate(x.seatLeft, x.seatTotal, daysAhead);
    x.seatType = '二等座';
  });

  const picks = [];
  if (direct.length) {
    const cheapest = direct.reduce(function (a, b) { return b.priceSecond < a.priceSecond ? b : a; }, direct[0]);
    const fastest = direct.reduce(function (a, b) { return b.durationMin < a.durationMin ? b : a; }, direct[0]);
    const safest = direct.reduce(function (a, b) { return b.successRate > a.successRate ? b : a; }, direct[0]);
    picks.push(Object.assign({}, cheapest, { key: 'cheapest', title: '最省钱', desc: '同线路票价最低，适合预算优先' }));
    if (fastest.trainNo !== cheapest.trainNo || fastest.departTime !== cheapest.departTime) {
      picks.push(Object.assign({}, fastest, { key: 'fastest', title: '最省时', desc: '全程耗时最短，适合赶时间' }));
    }
    if (safest.trainNo !== cheapest.trainNo && safest.trainNo !== fastest.trainNo) {
      picks.push(Object.assign({}, safest, { key: 'safest', title: '最稳妥', desc: '余票最多、成功率最高' }));
    } else {
      const alt = direct.filter(function (x) { return x.trainNo !== cheapest.trainNo && x.trainNo !== fastest.trainNo; })
        .sort(function (a, b) { return b.seatLeft - a.seatLeft; })[0];
      if (alt) picks.push(Object.assign({}, alt, { key: 'safest', title: '最稳妥', desc: '余票充足，出票概率高' }));
    }
  }

  let alternatives = crx_alternatives_station(from, to, daysAhead)
    .concat(crx_alternatives_transfer(from, to, date, daysAhead));
  alternatives.forEach(function (a) {
    if (a.type !== 'transfer') a.price = crx_round05(a.price * dateFactor);
  });
  // 性价比过滤：替代方案价格高于直达最低价 1.5 倍时不再推荐
  if (direct.length) {
    const bestPrice = Math.min.apply(null, direct.map(function (x) { return x.priceSecond; }));
    alternatives = alternatives.filter(function (a) { return a.price <= bestPrice * 1.5; });
  }
  alternatives = alternatives.slice(0, 3);

  const summary = direct.length ? {
    totalTrains: direct.length,
    soldOut: direct.filter(function (x) { return x.seatLeft <= 0; }).length,
    bestPrice: Math.min.apply(null, direct.map(function (x) { return x.priceSecond; })),
    bestMinutes: Math.min.apply(null, direct.map(function (x) { return x.durationMin; })),
    bestRate: Math.max.apply(null, direct.map(function (x) { return x.successRate; })),
    daysAhead: daysAhead
  } : { totalTrains: 0, soldOut: 0, bestPrice: null, bestMinutes: null, bestRate: null, daysAhead: daysAhead };

  return {
    from: from,
    to: to,
    date: date,
    picks: picks,
    alternatives: alternatives,
    summary: summary,
    simulated: true
  };
}

module.exports = {
  crx_plan_calendar: crx_plan_calendar,
  crx_plan_advice: crx_plan_advice,
  crx_success_rate: crx_success_rate
};
