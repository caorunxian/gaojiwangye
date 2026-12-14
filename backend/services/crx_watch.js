/**
 * 姓名：【caorunxian】 | 学号：【24001010213】 |
 * 时间：2026-12-14 | 大模型：DeepSeek-V4.1-Flash
 */
// 余票捡漏监控：订阅车次、轮询有票提醒、模拟退票回补（数据为模拟）
const crx_db = require('../config/crx_db');

crx_db.exec(
  `CREATE TABLE IF NOT EXISTS crx_watch (
     id INTEGER PRIMARY KEY AUTOINCREMENT,
     user_id INTEGER NOT NULL REFERENCES crx_user(id) ON DELETE CASCADE,
     train_no TEXT NOT NULL,
     from_name TEXT NOT NULL DEFAULT '',
     to_name TEXT NOT NULL DEFAULT '',
     travel_date TEXT NOT NULL,
     seat_type TEXT NOT NULL DEFAULT '二等座',
     status INTEGER NOT NULL DEFAULT 1,
     created_at TEXT NOT NULL,
     notified_at TEXT,
     UNIQUE (user_id, train_no, travel_date, seat_type)
   )`
);
crx_db.exec('CREATE INDEX IF NOT EXISTS idx_crx_watch_user ON crx_watch (user_id, status)');

function crx_now() {
  const d = new Date();
  const p = function (n) { return n < 10 ? '0' + n : String(n); };
  return d.getFullYear() + '-' + p(d.getMonth() + 1) + '-' + p(d.getDate()) + ' ' +
    p(d.getHours()) + ':' + p(d.getMinutes()) + ':' + p(d.getSeconds());
}

function crx_watch_add(userId, payload) {
  const trainNo = String(payload.trainNo || '').trim().toUpperCase();
  const travelDate = String(payload.travelDate || '').trim();
  const seatType = String(payload.seatType || '二等座').trim();
  if (!trainNo) throw { code: 400, message: '缺少车次号' };
  if (!/^\d{4}-\d{2}-\d{2}$/.test(travelDate)) throw { code: 400, message: '乘车日期格式应为 yyyy-mm-dd' };
  const train = crx_db.prepare('SELECT id FROM crx_train WHERE train_no = ?').get(trainNo);
  if (!train) throw { code: 404, message: '车次不存在：' + trainNo };

  const exists = crx_db.prepare(
    'SELECT id FROM crx_watch WHERE user_id = ? AND train_no = ? AND travel_date = ? AND seat_type = ?'
  ).get(userId, trainNo, travelDate, seatType);
  if (exists) {
    crx_db.prepare('UPDATE crx_watch SET status = 1, notified_at = NULL WHERE id = ?').run(exists.id);
    return { id: exists.id, repeated: true };
  }
  const info = crx_db.prepare(
    `INSERT INTO crx_watch (user_id, train_no, from_name, to_name, travel_date, seat_type, status, created_at)
     VALUES (?, ?, ?, ?, ?, ?, 1, ?)`
  ).run(userId, trainNo, String(payload.fromName || ''), String(payload.toName || ''), travelDate, seatType, crx_now());
  return { id: Number(info.lastInsertRowid), repeated: false };
}

function crx_watch_list(userId) {
  return crx_db.prepare(
    `SELECT w.id, w.train_no, w.from_name, w.to_name, w.travel_date, w.seat_type,
            w.status, w.created_at, w.notified_at,
            t.depart_time, t.arrive_time, t.price_second, t.seat_left, t.seat_total
     FROM crx_watch w LEFT JOIN crx_train t ON t.train_no = w.train_no
     WHERE w.user_id = ? ORDER BY w.status DESC, w.id DESC LIMIT 50`
  ).all(userId).map(function (r) {
    return {
      id: r.id,
      trainNo: r.train_no,
      fromName: r.from_name,
      toName: r.to_name,
      travelDate: r.travel_date,
      seatType: r.seat_type,
      status: r.status,
      seatLeft: r.seat_left === null ? null : r.seat_left,
      seatTotal: r.seat_total,
      departTime: r.depart_time,
      arriveTime: r.arrive_time,
      priceSecond: r.price_second,
      createdAt: r.created_at,
      notifiedAt: r.notified_at
    };
  });
}

function crx_watch_remove(userId, id) {
  const info = crx_db.prepare('DELETE FROM crx_watch WHERE id = ? AND user_id = ?').run(Number(id) || 0, userId);
  if (!info.changes) throw { code: 404, message: '监控记录不存在' };
  return { id: Number(id) };
}

// 轮询接口：命中余票就把订阅标记为已提醒，并返回可下单信息
function crx_watch_check(userId) {
  const hits = crx_db.prepare(
    `SELECT w.id, w.train_no, w.travel_date, w.seat_type,
            t.seat_left, t.price_second, t.depart_time, t.arrive_time
     FROM crx_watch w JOIN crx_train t ON t.train_no = w.train_no
     WHERE w.user_id = ? AND w.status = 1 AND t.seat_left > 0`
  ).all(userId);
  const now = crx_now();
  hits.forEach(function (h) {
    crx_db.prepare('UPDATE crx_watch SET status = 0, notified_at = ? WHERE id = ?').run(now, h.id);
  });
  return hits.map(function (h) {
    return {
      id: h.id,
      trainNo: h.train_no,
      travelDate: h.travel_date,
      seatType: h.seat_type,
      seatLeft: h.seat_left,
      priceSecond: h.price_second,
      departTime: h.depart_time,
      arriveTime: h.arrive_time
    };
  });
}

// 模拟退票回补：每 25 秒为被监控且余票紧张的车次随机回补 1~3 张（课程作业数据为模拟）
const crx_sim_timer = setInterval(function () {
  try {
    const rows = crx_db.prepare(
      `SELECT DISTINCT t.id, t.train_no, t.seat_left, t.seat_total
       FROM crx_watch w JOIN crx_train t ON t.train_no = w.train_no
       WHERE w.status = 1 AND t.seat_left < 2`
    ).all();
    rows.forEach(function (r) {
      if (Math.random() > 0.6) return;
      const add = 1 + Math.floor(Math.random() * 3);
      crx_db.prepare('UPDATE crx_train SET seat_left = MIN(seat_total, seat_left + ?) WHERE id = ?').run(add, r.id);
      console.log('[捡漏模拟] 车次 ' + r.train_no + ' 回补 ' + add + ' 张余票');
    });
  } catch (e) {
    console.error('[捡漏模拟] 执行失败', e.message);
  }
}, 25000);
if (crx_sim_timer.unref) crx_sim_timer.unref();

module.exports = {
  crx_watch_add: crx_watch_add,
  crx_watch_list: crx_watch_list,
  crx_watch_remove: crx_watch_remove,
  crx_watch_check: crx_watch_check
};
