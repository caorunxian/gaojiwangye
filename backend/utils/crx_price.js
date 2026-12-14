/**
 * 姓名：【caorunxian】 | 学号：【24001010213】 |
 * 时间：2026-12-14 | 大模型：DeepSeek-V4.1-Flash
 */
// 票价口径：线路 + 日期浮动系数、区间占比，保证「低价日历 / 列表 / 详情 / 下单 / 中转」五处一致
const crx_db = require('../config/crx_db');

function crx_round05(n) {
  return Math.round(Number(n) * 2) / 2;
}

function crx_seed(str) {
  let h = 2166136261;
  for (let i = 0; i < str.length; i++) {
    h ^= str.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

function crx_route_key(fromName, toName) {
  const f = String(fromName || '').trim() || '-';
  const t = String(toName || '').trim() || '-';
  return f + '>' + t;
}

// 线路 + 日期共同决定浮动系数：不同线路的最低票价日互不相同，周末整体上浮
function crx_date_factor(routeKey, date) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(String(date || ''))) return 1;
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(date);
  const wd = new Date(Number(m[1]), Number(m[2]) - 1, Number(m[3])).getDay();
  const weekend = wd === 0 || wd === 6;
  const seed = crx_seed(String(routeKey || '-') + '#' + date);
  return 1 + (weekend ? 0.06 : 0) + ((seed % 9) - 4) * 0.01;
}

function crx_price_with_date(price, routeKey, date) {
  return crx_round05(price * crx_date_factor(routeKey, date));
}

// 车次的起终点站名（区间为空时兜底使用）
function crx_train_end_names(trainId) {
  const rows = crx_db.prepare(
    `SELECT st.station_name FROM crx_train_stop s JOIN crx_station st ON st.id = s.station_id
     WHERE s.train_id = ? ORDER BY s.stop_order`
  ).all(trainId);
  if (!rows.length) return { from: '', to: '' };
  return { from: rows[0].station_name, to: rows[rows.length - 1].station_name };
}

// 同一车次内，出发站->到达站占全程的比例（用于区间票价）
function crx_segment_ratio(trainId, fromName, toName) {
  if (!fromName || !toName) return 1;
  const stops = crx_db.prepare(
    `SELECT s.stop_order, st.station_name
     FROM crx_train_stop s JOIN crx_station st ON st.id = s.station_id
     WHERE s.train_id = ? ORDER BY s.stop_order`
  ).all(trainId);
  if (stops.length < 2) return 1;
  const from = stops.find(function (x) { return x.station_name === fromName; });
  const to = stops.find(function (x) { return x.station_name === toName; });
  if (!from || !to || from.stop_order >= to.stop_order) return 1;
  const min = stops[0].stop_order;
  const max = stops[stops.length - 1].stop_order;
  const legs = to.stop_order - from.stop_order;
  return max > min ? legs / (max - min) : 1;
}

module.exports = {
  crx_route_key: crx_route_key,
  crx_date_factor: crx_date_factor,
  crx_price_with_date: crx_price_with_date,
  crx_train_end_names: crx_train_end_names,
  crx_segment_ratio: crx_segment_ratio
};
