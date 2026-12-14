/**
 * 姓名：【caorunxian】 | 学号：【24001010213】 |
 * 时间：2026-12-14 | 大模型：DeepSeek-V4.1-Flash
 *
 * 补充线路种子：为 crx_station 中"只建了站、没有车次"的车站生成干线列车与城际摆渡车，
 * 使任意城市都能查到车次，并让中转换乘、低价日历、购票建议在所有线路可用。
 * 用法：node backend/db/crx_seed_extra.js   （可重复执行，已存在的车次会跳过）
 */
const crx_db = require('../config/crx_db');

// 固定种子，保证每次重建数据一致
function crx_rnd(seed) {
  let s = seed >>> 0;
  return function () {
    s = (s + 0x6D2B79F5) >>> 0;
    let t = s;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
const crx_random = crx_rnd(20261214);

function crx_round05(n) {
  return Math.round(n * 2) / 2;
}

function crx_min_to_hhmm(min) {
  const m = ((min % 1440) + 1440) % 1440;
  const h = Math.floor(m / 60);
  const mm = m % 60;
  return (h < 10 ? '0' + h : h) + ':' + (mm < 10 ? '0' + mm : mm);
}

// ---------- 读取车站 ----------
const crx_stations = crx_db.prepare('SELECT id, station_name, city FROM crx_station').all();
const crx_by_name = new Map();
crx_stations.forEach(function (s) { crx_by_name.set(s.station_name, s); });

const crx_used_no = new Set(crx_db.prepare('SELECT train_no FROM crx_train').all().map(function (r) { return r.train_no; }));
const crx_series = { G: 7000, D: 7000, C: 5000 };
function crx_next_no(prefix) {
  let n = crx_series[prefix];
  let no;
  do {
    n += 1;
    no = prefix + n;
  } while (crx_used_no.has(no));
  crx_series[prefix] = n;
  crx_used_no.add(no);
  return no;
}

const crx_insert_train = crx_db.prepare(
  `INSERT INTO crx_train (train_no, train_type, from_station_id, to_station_id, depart_time, arrive_time,
     duration_min, price_second, price_first, seat_total, seat_left, sale_status)
   VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 1)`
);
const crx_insert_stop = crx_db.prepare(
  `INSERT INTO crx_train_stop (train_id, station_id, stop_order, arrive_time, depart_time, stay_min)
   VALUES (?, ?, ?, ?, ?, ?)`
);

// ---------- 生成一趟车（按给定站序） ----------
function crx_add_train(names, startMin, hopMin, prefix) {
  const list = names.map(function (n) { return crx_by_name.get(n); });
  if (list.some(function (s) { return !s; })) {
    console.warn('[补充线路] 跳过（车站不存在）：' + names.join('-'));
    return 0;
  }
  // 逐站计算时刻：区间运行 hopMin，中间站停 3 分钟
  const stops = [];
  let cursor = startMin;
  list.forEach(function (s, i) {
    const isFirst = i === 0;
    const isLast = i === list.length - 1;
    const arrive = isFirst ? startMin : cursor;
    const stay = isFirst || isLast ? 0 : 3;
    const departMin = arrive + stay;
    stops.push({ id: s.id, arrive: arrive, depart: departMin, stay: stay });
    cursor = departMin + hopMin;
  });
  const totalMin = stops[stops.length - 1].arrive - startMin;
  const depart = crx_min_to_hhmm(startMin);
  const arrive = crx_min_to_hhmm(stops[stops.length - 1].arrive);
  const priceSecond = crx_round05(12 + totalMin * 0.42);
  const priceFirst = crx_round05(priceSecond * 1.62);
  const seatTotal = prefix === 'G' ? 700 + Math.floor(crx_random() * 300) : 500 + Math.floor(crx_random() * 300);
  const seatLeft = Math.max(20, Math.floor(seatTotal * (0.3 + crx_random() * 0.45)));
  const no = crx_next_no(prefix);
  const info = crx_insert_train.run(
    no, prefix === 'G' ? '高铁' : (prefix === 'D' ? '动车' : '城际'),
    list[0].id, list[list.length - 1].id, depart, arrive, totalMin,
    priceSecond, priceFirst, seatTotal, seatLeft
  );
  const trainId = Number(info.lastInsertRowid);
  stops.forEach(function (s, i) {
    crx_insert_stop.run(trainId, s.id, i + 1, crx_min_to_hhmm(s.arrive), crx_min_to_hhmm(s.depart), s.stay);
  });
  return 1;
}

// ---------- 干线走廊（按真实走向排列） ----------
const crx_corridors = [
  ['哈尔滨西', '长春西', '四平东', '沈阳北', '锦州南', '葫芦岛北', '秦皇岛', '唐山', '北京南'],
  ['北京西', '保定东', '石家庄', '邯郸东', '安阳东', '新乡东', '郑州东', '武汉', '岳阳东', '长沙南', '株洲西', '衡阳东', '韶关', '广州南', '深圳北'],
  ['北京南', '廊坊', '天津', '沧州西', '济南西', '泰安', '曲阜东', '徐州东', '蚌埠南', '南京南', '镇江', '常州北', '无锡东', '苏州北', '上海虹桥'],
  ['上海虹桥', '南京南', '蚌埠南', '徐州东', '商丘', '开封北', '郑州东', '洛阳龙门', '西安北', '宝鸡南', '天水南', '兰州西', '西宁'],
  ['上海虹桥', '杭州东', '金华', '上饶', '南昌西', '长沙南', '湘潭北', '怀化南', '贵阳北', '昆明南'],
  ['上海虹桥', '杭州东', '宁波', '台州', '温州南', '福州南', '莆田', '泉州', '厦门北', '潮汕', '汕头', '深圳北'],
  ['成都东', '重庆北', '遵义', '贵阳北', '昆明南'],
  ['西安北', '汉中', '成都东'],
  ['广州南', '湛江西', '海口东', '三亚'],
  ['西安北', '兰州西', '西宁', '格尔木', '拉萨'],
  ['兰州西', '吐鲁番北', '乌鲁木齐', '库尔勒', '喀什'],
  ['哈尔滨西', '齐齐哈尔'],
  ['沈阳北', '铁岭西', '四平东', '长春西', '吉林'],
  ['大连北', '营口东', '盘锦', '锦州南', '葫芦岛北', '秦皇岛'],
  ['太原南', '大同南', '张家口', '北京北'],
  ['呼和浩特东', '包头', '鄂尔多斯', '榆林'],
  ['银川', '西安北'],
  ['大连', '大连北', '营口东', '盘锦', '锦州南', '葫芦岛北', '秦皇岛', '唐山', '北京南', '石家庄', '郑州东', '洛阳龙门', '西安北']
];

// ---------- 城际摆渡（同城车站 / 支线小站） ----------
const crx_shuttles = [
  ['北京南', '北京'], ['北京西', '北京'], ['北京北', '北京'],
  ['上海虹桥', '上海'], ['上海', '上海南'],
  ['广州南', '广州'], ['广州', '广州东'], ['广州南', '珠海'], ['广州南', '中山'],
  ['广州南', '佛山'], ['广州南', '东莞'], ['广州南', '惠州北'], ['广州南', '肇庆东'],
  ['深圳北', '深圳'], ['深圳', '福田'], ['深圳北', '香港西九龙'],
  ['杭州东', '杭州'], ['南京南', '南京'], ['武汉', '汉口'], ['武汉', '武昌'],
  ['郑州东', '郑州'], ['长沙南', '长沙'], ['厦门北', '厦门'], ['青岛北', '青岛'],
  ['济南西', '济南'], ['苏州北', '苏州'], ['苏州', '昆山南'], ['常州北', '常州'],
  ['无锡东', '无锡'], ['太原南', '太原'], ['呼和浩特东', '呼和浩特'],
  ['贵阳北', '贵阳'], ['兰州西', '兰州'], ['南宁东', '南宁'], ['南昌西', '南昌'],
  ['合肥南', '合肥'], ['海口', '海口东'], ['西安北', '西安'],
  ['重庆北', '重庆西'], ['重庆西', '重庆'],
  ['昆明南', '大理'], ['大理', '丽江'], ['昆明南', '西双版纳'],
  ['贵阳北', '桂林北'], ['桂林北', '柳州'], ['南宁东', '北海'],
  ['济南西', '青岛北'], ['青岛北', '烟台'], ['烟台', '威海'],
  ['南京南', '连云港'], ['连云港', '盐城'], ['盐城', '南通'], ['南京南', '扬州'],
  ['合肥南', '芜湖'], ['合肥南', '安庆'], ['合肥南', '六安'], ['合肥南', '黄山北'],
  ['南昌西', '景德镇北'], ['南昌西', '九江'],
  ['武汉', '襄阳东'], ['襄阳东', '十堰东'], ['武汉', '宜昌东'], ['宜昌东', '恩施'], ['武汉', '荆州'],
  ['长沙南', '常德'], ['常德', '张家界西'],
  ['南昌西', '赣州西'], ['赣州西', '吉安西'],
  ['厦门北', '龙岩'], ['厦门北', '漳州'],
  ['成都东', '绵阳'], ['绵阳', '德阳'], ['成都东', '乐山'], ['成都东', '宜宾西'],
  ['宜宾西', '泸州'], ['成都东', '南充北'], ['贵阳北', '六盘水'],
  ['西安北', '延安'], ['太原南', '临汾西'], ['临汾西', '西安北'],
  ['郑州东', '菏泽东'], ['菏泽东', '济南西'], ['合肥南', '阜阳西']
];

crx_db.exec('BEGIN');
let crx_added = 0;

// 干线：每个走廊双向各 2 趟（早上 / 下午）
crx_corridors.forEach(function (line, idx) {
  const hops = line.length - 1;
  const hopMin = hops >= 12 ? 55 : (hops >= 8 ? 48 : 42);
  crx_added += crx_add_train(line, 7 * 60 + (idx % 4) * 25, hopMin, 'G');
  crx_added += crx_add_train(line, 13 * 60 + (idx % 3) * 30, Math.round(hopMin * 1.15), 'D');
  const reverse = line.slice().reverse();
  crx_added += crx_add_train(reverse, 8 * 60 + (idx % 5) * 20, hopMin, 'G');
  crx_added += crx_add_train(reverse, 15 * 60 + (idx % 2) * 40, Math.round(hopMin * 1.2), 'D');
});

// 摆渡：双向各 1 趟
crx_shuttles.forEach(function (pair, idx) {
  const hop = 42 + (idx % 5) * 9;
  crx_added += crx_add_train([pair[0], pair[1]], 6 * 60 + (idx % 8) * 55, hop, 'C');
  crx_added += crx_add_train([pair[1], pair[0]], 9 * 60 + (idx % 6) * 50, hop, 'C');
});

// 兜底：仍有车站无车次时，直接连到北京南 / 上海虹桥
let crx_left = crx_db.prepare(
  `SELECT s.station_name FROM crx_station s
   WHERE NOT EXISTS (SELECT 1 FROM crx_train_stop st WHERE st.station_id = s.id)`
).all();
crx_left.forEach(function (row, idx) {
  const anchor = idx % 2 === 0 ? '北京南' : '上海虹桥';
  crx_added += crx_add_train([anchor, row.station_name], 8 * 60 + (idx % 6) * 45, 70 + (idx % 4) * 15, 'G');
  crx_added += crx_add_train([row.station_name, anchor], 11 * 60 + (idx % 5) * 40, 70 + (idx % 3) * 15, 'D');
});
crx_db.exec('COMMIT');

const crx_stat = crx_db.prepare(
  `SELECT (SELECT COUNT(*) FROM crx_train) t,
          (SELECT COUNT(*) FROM crx_train_stop) s,
          (SELECT COUNT(*) FROM crx_station st WHERE EXISTS
             (SELECT 1 FROM crx_train_stop x WHERE x.station_id = st.id)) c`
).get();
console.log('[补充线路] 新增车次=' + crx_added + '，当前车次=' + crx_stat.t + '，经停=' + crx_stat.s + '，有车车站=' + crx_stat.c + '/202');
