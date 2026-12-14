/**
 * 姓名：【caorunxian】 | 学号：【24001010213】 |
 * 时间：2026-12-03 | 大模型：DeepSeek-V4.1-Flash
 */
// 车次与站点接口：列表、详情、搜索、热门、站点联想
const crx_db = require('../config/crx_db');
const { crx_ok, crx_fail, crx_page_params, crx_to_minutes } = require('../utils/crx_response');
const { crx_route_key, crx_price_with_date, crx_segment_ratio } = require('../utils/crx_price');

function crx_seg_duration(depart, arrive) {
  let d = crx_to_minutes(arrive) - crx_to_minutes(depart);
  if (d <= 0) d += 1440;
  return d;
}

function crx_round05(n) {
  return Math.round(n * 2) / 2;
}

function crx_row_to_item(row, date, routeKey) {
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
    priceSecond: crx_price_with_date(crx_round05(row.price_second * ratio), routeKey, date),
    priceFirst: crx_price_with_date(crx_round05(row.price_first * ratio), routeKey, date),
    seatTotal: row.seat_total,
    seatLeft: row.seat_left,
    saleStatus: row.sale_status
  };
}

// 输入为城市名时，自动映射到该城市有车次的车站（如“北京”->北京南）
function crx_resolve_city_station(value) {
  const name = String(value || '').trim().replace(/站$/, '');
  if (!name) return '';
  const city = crx_db.prepare(
    `SELECT s.station_name AS name, COUNT(st.id) AS n
     FROM crx_station s LEFT JOIN crx_train_stop st ON st.station_id = s.id
     WHERE s.city = ? GROUP BY s.id ORDER BY n DESC, s.is_hot DESC, s.id ASC LIMIT 1`
  ).get(name);
  if (city && city.n > 0) return city.name;
  const exact = crx_db.prepare('SELECT 1 AS ok FROM crx_station WHERE station_name = ?').get(name);
  if (exact) return name;
  return name;
}

// GET /api/trains/list
function crx_train_list(req, res) {
  const from = crx_resolve_city_station(req.query.from);
  const to = crx_resolve_city_station(req.query.to);
  const type = (req.query.type || '').trim().toUpperCase();
  const sort = (req.query.sort || 'depart').trim();
  const { page, size, offset } = crx_page_params(req.query);

  let rows = [];
  if (from && to) {
    rows = crx_db.prepare(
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
    ).all(from, to);
  } else if (from || to) {
    const kw = from || to;
    rows = crx_db.prepare(
      `SELECT t.*, fs.station_name AS from_name, ts.station_name AS to_name
       FROM crx_train t
       JOIN crx_station fs ON fs.id = t.from_station_id
       JOIN crx_station ts ON ts.id = t.to_station_id
       WHERE t.sale_status = 1 AND (fs.station_name = ? OR ts.station_name = ?)`
    ).all(kw, kw);
  } else {
    rows = crx_db.prepare(
      `SELECT t.*, fs.station_name AS from_name, ts.station_name AS to_name
       FROM crx_train t
       JOIN crx_station fs ON fs.id = t.from_station_id
       JOIN crx_station ts ON ts.id = t.to_station_id
       WHERE t.sale_status = 1`
    ).all();
  }

  let list = rows.map(function (row) { return crx_row_to_item(row, req.query.date, crx_route_key(from, to)); });
  if (type) list = list.filter(function (x) { return x.trainType === type; });

  if (sort === 'duration') {
    list.sort(function (a, b) { return a.durationMin - b.durationMin; });
  } else if (sort === 'price') {
    list.sort(function (a, b) { return a.priceSecond - b.priceSecond; });
  } else {
    list.sort(function (a, b) { return a.departTime.localeCompare(b.departTime); });
  }

  const total = list.length;
  crx_ok(res, { total: total, page: page, size: size, list: list.slice(offset, offset + size) });
}

// GET /api/trains/detail?id=
function crx_train_detail(req, res) {
  const id = parseInt(req.query.id, 10);
  if (!id) return crx_fail(res, 400, '缺少车次 id');
  const train = crx_db.prepare(
    `SELECT t.*, fs.station_name AS from_name, ts.station_name AS to_name
     FROM crx_train t
     JOIN crx_station fs ON fs.id = t.from_station_id
     JOIN crx_station ts ON ts.id = t.to_station_id
     WHERE t.id = ?`
  ).get(id);
  if (!train) return crx_fail(res, 404, '车次不存在');

  const stops = crx_db.prepare(
    `SELECT s.stop_order, s.arrive_time, s.depart_time, s.stay_min,
            st.station_name, st.city
     FROM crx_train_stop s
     JOIN crx_station st ON st.id = s.station_id
     WHERE s.train_id = ?
     ORDER BY s.stop_order`
  ).all(id);

  // 支持按区间（from/to）计价：列表页点进详情时价格保持一致（城市名先解析成车站）
  const segFrom = req.query.from ? crx_resolve_city_station(req.query.from) : '';
  const segTo = req.query.to ? crx_resolve_city_station(req.query.to) : '';
  const ratio = crx_segment_ratio(id, segFrom, segTo);
  const date = req.query.date;
  const routeKey = crx_route_key(segFrom || train.from_name, segTo || train.to_name);

  crx_ok(res, {
    id: train.id,
    trainNo: train.train_no,
    trainType: train.train_type,
    fromName: train.from_name,
    toName: train.to_name,
    segFrom: segFrom || train.from_name,
    segTo: segTo || train.to_name,
    segRatio: ratio,
    departTime: train.depart_time,
    arriveTime: train.arrive_time,
    durationMin: train.duration_min,
    priceSecond: crx_price_with_date(crx_round05(train.price_second * ratio), routeKey, date),
    priceFirst: crx_price_with_date(crx_round05(train.price_first * ratio), routeKey, date),
    seatTotal: train.seat_total,
    seatLeft: train.seat_left,
    saleStatus: train.sale_status,
    stops: stops.map(function (s) {
      return {
        order: s.stop_order,
        stationName: s.station_name,
        city: s.city,
        arriveTime: s.arrive_time,
        departTime: s.depart_time,
        stayMin: s.stay_min
      };
    })
  });
}

// GET /api/trains/search?kw=
function crx_train_search(req, res) {
  const kw = (req.query.kw || '').trim();
  if (!kw) return crx_ok(res, { total: 0, list: [] });
  const like = '%' + kw + '%';
  const rows = crx_db.prepare(
    `SELECT DISTINCT t.id, t.train_no, t.train_type, t.depart_time, t.arrive_time,
            t.duration_min, t.price_second, t.price_first, t.seat_total, t.seat_left, t.sale_status,
            fs.station_name AS from_name, ts.station_name AS to_name
     FROM crx_train t
     JOIN crx_station fs ON fs.id = t.from_station_id
     JOIN crx_station ts ON ts.id = t.to_station_id
     WHERE t.sale_status = 1 AND (
       t.train_no LIKE ? OR
       t.id IN (
         SELECT s.train_id FROM crx_train_stop s
         JOIN crx_station st ON st.id = s.station_id
         WHERE st.station_name LIKE ?
       )
     )
     ORDER BY t.train_no
     LIMIT 20`
  ).all(like, like);
  const list = rows.map(function (r) {
    return {
      id: r.id, trainNo: r.train_no, trainType: r.train_type,
      fromName: r.from_name, toName: r.to_name,
      departTime: r.depart_time, arriveTime: r.arrive_time,
      durationMin: r.duration_min, priceSecond: r.price_second, priceFirst: r.price_first,
      seatTotal: r.seat_total, seatLeft: r.seat_left
    };
  });
  crx_ok(res, { total: list.length, list: list });
}

// GET /api/trains/hot
function crx_train_hot(req, res) {
  const rows = crx_db.prepare(
    `SELECT t.id, t.train_no, t.train_type, t.price_second, t.depart_time,
            fs.station_name AS from_name, ts.station_name AS to_name,
            COUNT(o.id) AS order_count
     FROM crx_train t
     JOIN crx_station fs ON fs.id = t.from_station_id
     JOIN crx_station ts ON ts.id = t.to_station_id
     LEFT JOIN crx_order o ON o.train_id = t.id
     WHERE t.sale_status = 1
     GROUP BY t.id
     ORDER BY order_count DESC, t.id ASC
     LIMIT 6`
  ).all();
  crx_ok(res, {
    list: rows.map(function (r) {
      return {
        id: r.id, trainNo: r.train_no, trainType: r.train_type,
        fromName: r.from_name, toName: r.to_name,
        departTime: r.depart_time, priceSecond: r.price_second, orderCount: r.order_count
      };
    })
  });
}

// GET /api/stations/list?kw=
function crx_station_list(req, res) {
  const kw = (req.query.kw || '').trim().replace(/站$/, '');
  const like = '%' + kw + '%';
  const rows = crx_db.prepare(
    `SELECT id, station_name, city, pinyin, is_hot FROM crx_station
     WHERE station_name LIKE ? OR pinyin LIKE ? OR city LIKE ?
     ORDER BY is_hot DESC, station_name ASC LIMIT 12`
  ).all(like, like, like);
  crx_ok(res, {
    list: rows.map(function (r) {
      return { id: r.id, name: r.station_name, city: r.city, pinyin: r.pinyin, isHot: r.is_hot };
    })
  });
}

module.exports = {
  crx_train_list,
  crx_train_detail,
  crx_train_search,
  crx_train_hot,
  crx_station_list
};
