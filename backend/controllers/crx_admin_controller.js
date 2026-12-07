/**
 * 姓名：【caorunxian】 | 学号：【24001010213】 |
 * 时间：2026-12-03 | 大模型：DeepSeek-V4.1-Flash
 */
// 后台接口：车次、订单、用户、公告 CRUD 与数据看板统计
const bcrypt = require('bcryptjs');
const crx_db = require('../config/crx_db');
const { crx_ok, crx_fail, crx_page_params } = require('../utils/crx_response');

function crx_int(v, def) {
  const n = parseInt(v, 10);
  return isNaN(n) ? def : n;
}
function crx_number(v, def) {
  const n = Number(v);
  return isFinite(n) ? n : def;
}

/* ================= 车次 ================= */
function crx_admin_train_list(req, res) {
  const { page, size, offset } = crx_page_params(req.query);
  const kw = '%' + String(req.query.kw || '').trim() + '%';
  const total = crx_db.prepare(
    `SELECT COUNT(*) AS c FROM crx_train t
     JOIN crx_station fs ON fs.id = t.from_station_id
     JOIN crx_station ts ON ts.id = t.to_station_id
     WHERE t.train_no LIKE ? OR fs.station_name LIKE ? OR ts.station_name LIKE ?`
  ).get(kw, kw, kw).c;
  const rows = crx_db.prepare(
    `SELECT t.*, fs.station_name AS from_name, ts.station_name AS to_name
     FROM crx_train t
     JOIN crx_station fs ON fs.id = t.from_station_id
     JOIN crx_station ts ON ts.id = t.to_station_id
     WHERE t.train_no LIKE ? OR fs.station_name LIKE ? OR ts.station_name LIKE ?
     ORDER BY t.id DESC LIMIT ? OFFSET ?`
  ).all(kw, kw, kw, size, offset);
  crx_ok(res, {
    total: total, page: page, size: size,
    list: rows.map(function (r) {
      return {
        id: r.id, trainNo: r.train_no, trainType: r.train_type,
        fromName: r.from_name, toName: r.to_name,
        departTime: r.depart_time, arriveTime: r.arrive_time, durationMin: r.duration_min,
        priceSecond: r.price_second, priceFirst: r.price_first,
        seatTotal: r.seat_total, seatLeft: r.seat_left, saleStatus: r.sale_status
      };
    })
  });
}

function crx_admin_train_save(req, res) {
  const b = req.body;
  const id = crx_int(b.id, 0);
  const trainNo = String(b.trainNo || '').trim();
  const trainType = String(b.trainType || 'G').trim().toUpperCase();
  const fromId = crx_int(b.fromStationId, 0);
  const toId = crx_int(b.toStationId, 0);
  const depart = String(b.departTime || '').trim();
  const arrive = String(b.arriveTime || '').trim();
  if (!trainNo || !fromId || !toId) return crx_fail(res, 400, '车次号与始发/终到站必填');
  if (!/^\d{2}:\d{2}$/.test(depart) || !/^\d{2}:\d{2}$/.test(arrive)) return crx_fail(res, 400, '时刻格式为 HH:mm');

  const duplicate = crx_db.prepare('SELECT id FROM crx_train WHERE train_no = ? AND id <> ?').get(trainNo, id);
  if (duplicate) return crx_fail(res, 400, '车次号已存在');

  const d1 = parseInt(depart.slice(0, 2), 10) * 60 + parseInt(depart.slice(3), 10);
  const d2 = parseInt(arrive.slice(0, 2), 10) * 60 + parseInt(arrive.slice(3), 10);
  const duration = d2 > d1 ? d2 - d1 : d2 + 1440 - d1;
  const priceSecond = crx_number(b.priceSecond, 100);
  const priceFirst = crx_number(b.priceFirst, 160);
  const seatTotal = crx_int(b.seatTotal, 600);
  const seatLeft = crx_int(b.seatLeft, seatTotal);

  if (id) {
    crx_db.prepare(
      `UPDATE crx_train SET train_no = ?, train_type = ?, from_station_id = ?, to_station_id = ?,
       depart_time = ?, arrive_time = ?, duration_min = ?, price_second = ?, price_first = ?,
       seat_total = ?, seat_left = ?, sale_status = ? WHERE id = ?`
    ).run(trainNo, trainType, fromId, toId, depart, arrive, duration, priceSecond, priceFirst, seatTotal, seatLeft, crx_int(b.saleStatus, 1), id);
    return crx_ok(res, { id: id }, '车次已更新');
  }

  const info = crx_db.prepare(
    `INSERT INTO crx_train (train_no, train_type, from_station_id, to_station_id, depart_time, arrive_time,
     duration_min, price_second, price_first, seat_total, seat_left, sale_status)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
  ).run(trainNo, trainType, fromId, toId, depart, arrive, duration, priceSecond, priceFirst, seatTotal, seatLeft, crx_int(b.saleStatus, 1));
  crx_ok(res, { id: Number(info.lastInsertRowid) }, '车次已新增');
}

function crx_admin_train_delete(req, res) {
  const id = crx_int(req.params.id, 0);
  const train = crx_db.prepare('SELECT id FROM crx_train WHERE id = ?').get(id);
  if (!train) return crx_fail(res, 404, '车次不存在');
  const active = crx_db.prepare('SELECT COUNT(*) AS c FROM crx_order WHERE train_id = ? AND status IN (0, 1)').get(id);
  if (active.c > 0) return crx_fail(res, 400, '该车次存在未完成订单，不能删除');
  crx_db.prepare('DELETE FROM crx_train_stop WHERE train_id = ?').run(id);
  crx_db.prepare('DELETE FROM crx_train WHERE id = ?').run(id);
  crx_ok(res, { id: id }, '车次已删除');
}

/* ================= 订单 ================= */
function crx_admin_order_list(req, res) {
  const { page, size, offset } = crx_page_params(req.query);
  const kw = '%' + String(req.query.kw || '').trim() + '%';
  let where = 'WHERE (o.order_no LIKE ? OR o.passenger_name LIKE ? OR u.username LIKE ? OR t.train_no LIKE ?)';
  const params = [kw, kw, kw, kw];
  if (req.query.status !== undefined && req.query.status !== '' && req.query.status !== 'all') {
    where += ' AND o.status = ?';
    params.push(crx_int(req.query.status, 0));
  }
  const total = crx_db.prepare(
    'SELECT COUNT(*) AS c FROM crx_order o JOIN crx_user u ON u.id = o.user_id JOIN crx_train t ON t.id = o.train_id ' + where
  ).get(...params).c;
  const rows = crx_db.prepare(
    `SELECT o.*, u.username, t.train_no, fs.station_name AS from_name, ts.station_name AS to_name
     FROM crx_order o
     JOIN crx_user u ON u.id = o.user_id
     JOIN crx_train t ON t.id = o.train_id
     JOIN crx_station fs ON fs.id = t.from_station_id
     JOIN crx_station ts ON ts.id = t.to_station_id
     ${where} ORDER BY o.id DESC LIMIT ? OFFSET ?`
  ).all(...params, size, offset);
  crx_ok(res, {
    total: total, page: page, size: size,
    list: rows.map(function (r) {
      return {
        id: r.id, orderNo: r.order_no, username: r.username, trainNo: r.train_no,
        fromName: r.from_name, toName: r.to_name, travelDate: r.travel_date,
        seatType: r.seat_type, passengerName: r.passenger_name, amount: r.amount,
        status: r.status, createdAt: r.created_at
      };
    })
  });
}

// 后台下单：生成订单号 CRX + 年月日时分秒 + 2 位随机数
function crx_admin_order_no() {
  const d = new Date();
  const pad = function (n) { return String(n).padStart(2, '0'); };
  return 'CRX' + d.getFullYear() + pad(d.getMonth() + 1) + pad(d.getDate()) + pad(d.getHours()) + pad(d.getMinutes()) + pad(d.getSeconds()) + Math.floor(Math.random() * 90 + 10);
}

function crx_admin_mask_id_card(idCard) {
  const s = String(idCard || '').trim();
  if (s.length < 10) return s;
  return s.slice(0, 6) + '********' + s.slice(-4);
}

function crx_admin_order_create(req, res) {
  const b = req.body || {};
  const trainId = crx_int(b.trainId, 0);
  const userId = crx_int(b.userId, 0);
  const travelDate = String(b.travelDate || '').trim();
  const seatType = String(b.seatType || '').trim();
  const passengerName = String(b.passengerName || '').trim();
  const idCard = String(b.idCard || '').trim();

  if (!trainId) return crx_fail(res, 400, '请选择车次');
  if (!userId) return crx_fail(res, 400, '请选择用户');
  if (!/^\d{4}-\d{2}-\d{2}$/.test(travelDate)) return crx_fail(res, 400, '乘车日期格式错误');
  if (seatType !== '二等座' && seatType !== '一等座') return crx_fail(res, 400, '席别只能为二等座或一等座');
  if (!passengerName) return crx_fail(res, 400, '请填写乘客姓名');
  if (idCard && !/^\d{6,18}[0-9Xx]?$/.test(idCard)) return crx_fail(res, 400, '证件号格式错误');

  const train = crx_db.prepare('SELECT * FROM crx_train WHERE id = ?').get(trainId);
  if (!train) return crx_fail(res, 404, '车次不存在');
  if (train.sale_status !== 1) return crx_fail(res, 400, '该车次已停售');
  const user = crx_db.prepare('SELECT id FROM crx_user WHERE id = ?').get(userId);
  if (!user) return crx_fail(res, 404, '用户不存在');

  const amount = seatType === '一等座' ? train.price_first : train.price_second;
  const orderNo = crx_admin_order_no();
  const idCardMasked = idCard ? crx_admin_mask_id_card(idCard) : '000000********0000';

  crx_db.exec('BEGIN IMMEDIATE');
  try {
    const upd = crx_db.prepare(
      'UPDATE crx_train SET seat_left = seat_left - 1 WHERE id = ? AND seat_left > 0 AND sale_status = 1'
    ).run(trainId);
    if (Number(upd.changes) === 0) {
      crx_db.exec('ROLLBACK');
      return crx_fail(res, 400, '余票不足，无法创建订单');
    }
    const info = crx_db.prepare(
      'INSERT INTO crx_order (order_no, user_id, train_id, travel_date, seat_type, passenger_name, id_card_masked, amount, status, created_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?, 0, ?)'
    ).run(
      orderNo, userId, trainId, travelDate, seatType, passengerName,
      idCardMasked, amount, new Date().toISOString().slice(0, 19).replace('T', ' ')
    );
    crx_db.exec('COMMIT');
    crx_ok(res, {
      id: Number(info.lastInsertRowid),
      orderNo: orderNo,
      amount: amount,
      trainNo: train.train_no,
      seatType: seatType
    }, '订单已创建');
  } catch (e) {
    crx_db.exec('ROLLBACK');
    throw e;
  }
}

function crx_admin_order_update(req, res) {
  const id = crx_int(req.params.id, 0);
  const status = crx_int(req.body.status, -1);
  if (status < 0 || status > 2) return crx_fail(res, 400, '状态取值为 0 / 1 / 2');
  const order = crx_db.prepare('SELECT * FROM crx_order WHERE id = ?').get(id);
  if (!order) return crx_fail(res, 404, '订单不存在');

  crx_db.exec('BEGIN IMMEDIATE');
  try {
    if (status === 2 && order.status !== 2) {
      crx_db.prepare('UPDATE crx_train SET seat_left = seat_left + 1 WHERE id = ?').run(order.train_id);
    } else if (status !== 2 && order.status === 2) {
      const upd = crx_db.prepare('UPDATE crx_train SET seat_left = seat_left - 1 WHERE id = ? AND seat_left > 0').run(order.train_id);
      if (Number(upd.changes) === 0) {
        crx_db.exec('ROLLBACK');
        return crx_fail(res, 400, '余票不足，无法恢复订单');
      }
    }
    crx_db.prepare('UPDATE crx_order SET status = ? WHERE id = ?').run(status, id);
    crx_db.exec('COMMIT');
    crx_ok(res, { id: id, status: status }, '订单状态已更新');
  } catch (e) {
    crx_db.exec('ROLLBACK');
    throw e;
  }
}

function crx_admin_order_delete(req, res) {
  const id = crx_int(req.params.id, 0);
  const order = crx_db.prepare('SELECT * FROM crx_order WHERE id = ?').get(id);
  if (!order) return crx_fail(res, 404, '订单不存在');
  crx_db.exec('BEGIN IMMEDIATE');
  try {
    if (order.status !== 2) {
      crx_db.prepare('UPDATE crx_train SET seat_left = seat_left + 1 WHERE id = ?').run(order.train_id);
    }
    crx_db.prepare('DELETE FROM crx_order WHERE id = ?').run(id);
    crx_db.exec('COMMIT');
    crx_ok(res, { id: id }, '订单已删除');
  } catch (e) {
    crx_db.exec('ROLLBACK');
    throw e;
  }
}

/* ================= 用户 ================= */
function crx_admin_user_list(req, res) {
  const { page, size, offset } = crx_page_params(req.query);
  const kw = '%' + String(req.query.kw || '').trim() + '%';
  const total = crx_db.prepare(
    'SELECT COUNT(*) AS c FROM crx_user WHERE username LIKE ? OR nickname LIKE ?'
  ).get(kw, kw).c;
  const rows = crx_db.prepare(
    'SELECT id, username, nickname, phone, role, status, created_at FROM crx_user WHERE username LIKE ? OR nickname LIKE ? ORDER BY id ASC LIMIT ? OFFSET ?'
  ).all(kw, kw, size, offset);
  crx_ok(res, {
    total: total, page: page, size: size,
    list: rows.map(function (r) {
      return { id: r.id, username: r.username, nickname: r.nickname, phone: r.phone, role: r.role, status: r.status, createdAt: r.created_at };
    })
  });
}

function crx_admin_user_save(req, res) {
  const b = req.body;
  const id = crx_int(b.id, 0);
  if (id) {
    const user = crx_db.prepare('SELECT * FROM crx_user WHERE id = ?').get(id);
    if (!user) return crx_fail(res, 404, '用户不存在');
    const nickname = String(b.nickname || user.nickname).trim();
    const phone = String(b.phone || user.phone || '').trim();
    const role = b.role === 'admin' ? 'admin' : (b.role || user.role);
    const status = b.status === undefined ? user.status : crx_int(b.status, 1);
    if (user.role === 'admin' && role !== 'admin') {
      const admins = crx_db.prepare("SELECT COUNT(*) AS c FROM crx_user WHERE role = 'admin' AND status = 1").get().c;
      if (admins <= 1) return crx_fail(res, 400, '至少保留一名管理员');
    }
    if (b.password) {
      crx_db.prepare('UPDATE crx_user SET nickname = ?, phone = ?, role = ?, status = ?, password_hash = ? WHERE id = ?')
        .run(nickname, phone, role, status, bcrypt.hashSync(String(b.password), 10), id);
    } else {
      crx_db.prepare('UPDATE crx_user SET nickname = ?, phone = ?, role = ?, status = ? WHERE id = ?')
        .run(nickname, phone, role, status, id);
    }
    return crx_ok(res, { id: id }, '用户已更新');
  }

  const username = String(b.username || '').trim();
  const password = String(b.password || '');
  if (!/^[a-zA-Z0-9_]{3,20}$/.test(username)) return crx_fail(res, 400, '用户名需为 3-20 位字母数字下划线');
  if (password.length < 6) return crx_fail(res, 400, '密码至少 6 位');
  if (crx_db.prepare('SELECT id FROM crx_user WHERE username = ?').get(username)) return crx_fail(res, 400, '用户名已存在');
  const info = crx_db.prepare(
    'INSERT INTO crx_user (username, password_hash, nickname, phone, role, status, created_at) VALUES (?, ?, ?, ?, ?, ?, ?)'
  ).run(username, bcrypt.hashSync(password, 10), String(b.nickname || username), String(b.phone || ''),
    b.role === 'admin' ? 'admin' : 'user', crx_int(b.status, 1), new Date().toISOString().slice(0, 10));
  crx_ok(res, { id: Number(info.lastInsertRowid) }, '用户已新增');
}

function crx_admin_user_delete(req, res) {
  const id = crx_int(req.params.id, 0);
  if (id === req.crx_user.id) return crx_fail(res, 400, '不能删除当前登录账号');
  const user = crx_db.prepare('SELECT * FROM crx_user WHERE id = ?').get(id);
  if (!user) return crx_fail(res, 404, '用户不存在');
  const orders = crx_db.prepare('SELECT COUNT(*) AS c FROM crx_order WHERE user_id = ?').get(id).c;
  if (orders > 0) return crx_fail(res, 400, '该用户存在订单，不能删除');
  crx_db.prepare('DELETE FROM crx_user WHERE id = ?').run(id);
  crx_ok(res, { id: id }, '用户已删除');
}

/* ================= 公告 ================= */
function crx_admin_notice_list(req, res) {
  const { page, size, offset } = crx_page_params(req.query);
  const kw = '%' + String(req.query.kw || '').trim() + '%';
  const total = crx_db.prepare('SELECT COUNT(*) AS c FROM crx_notice WHERE title LIKE ?').get(kw).c;
  const rows = crx_db.prepare('SELECT * FROM crx_notice WHERE title LIKE ? ORDER BY id DESC LIMIT ? OFFSET ?').all(kw, size, offset);
  crx_ok(res, {
    total: total, page: page, size: size,
    list: rows.map(function (r) {
      return { id: r.id, title: r.title, content: r.content, category: r.category, status: r.status, createdAt: r.created_at };
    })
  });
}

function crx_admin_notice_save(req, res) {
  const b = req.body;
  const id = crx_int(b.id, 0);
  const title = String(b.title || '').trim();
  const content = String(b.content || '').trim();
  if (!title || !content) return crx_fail(res, 400, '标题与内容必填');
  if (id) {
    crx_db.prepare('UPDATE crx_notice SET title = ?, content = ?, category = ?, status = ? WHERE id = ?')
      .run(title, content, String(b.category || '公告'), crx_int(b.status, 1), id);
    return crx_ok(res, { id: id }, '公告已更新');
  }
  const info = crx_db.prepare('INSERT INTO crx_notice (title, content, category, status, created_at) VALUES (?, ?, ?, ?, ?)')
    .run(title, content, String(b.category || '公告'), crx_int(b.status, 1), new Date().toISOString().slice(0, 10));
  crx_ok(res, { id: Number(info.lastInsertRowid) }, '公告已新增');
}

function crx_admin_notice_delete(req, res) {
  const id = crx_int(req.params.id, 0);
  if (!crx_db.prepare('SELECT id FROM crx_notice WHERE id = ?').get(id)) return crx_fail(res, 404, '公告不存在');
  crx_db.prepare('DELETE FROM crx_notice WHERE id = ?').run(id);
  crx_ok(res, { id: id }, '公告已删除');
}

/* ================= 统计 ================= */
function crx_date_str(d) {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return y + '-' + m + '-' + day;
}

function crx_admin_stat_overview(req, res) {
  const today = crx_date_str(new Date());
  const todayOrders = crx_db.prepare("SELECT COUNT(*) AS c FROM crx_order WHERE substr(created_at, 1, 10) = ?").get(today).c;
  const todayAmount = crx_db.prepare("SELECT IFNULL(SUM(amount), 0) AS s FROM crx_order WHERE substr(created_at, 1, 10) = ? AND status = 1").get(today).s;
  const onSale = crx_db.prepare('SELECT COUNT(*) AS c FROM crx_train WHERE sale_status = 1').get().c;
  crx_ok(res, {
    todayOrders: todayOrders,
    todayAmount: Math.round(todayAmount * 100) / 100,
    onSaleTrains: onSale
  });
}

function crx_admin_stat_trend(req, res) {
  const days = [];
  for (let i = 6; i >= 0; i--) {
    const d = new Date();
    d.setDate(d.getDate() - i);
    days.push(crx_date_str(d));
  }
  const rows = crx_db.prepare(
    "SELECT substr(created_at, 1, 10) AS d, COUNT(*) AS c FROM crx_order WHERE substr(created_at, 1, 10) >= ? GROUP BY d"
  ).all(days[0]);
  const map = {};
  rows.forEach(function (r) { map[r.d] = r.c; });

  const routes = crx_db.prepare(
    `SELECT fs.station_name || ' → ' || ts.station_name AS route, COUNT(*) AS c
     FROM crx_order o
     JOIN crx_train t ON t.id = o.train_id
     JOIN crx_station fs ON fs.id = t.from_station_id
     JOIN crx_station ts ON ts.id = t.to_station_id
     GROUP BY route ORDER BY c DESC LIMIT 5`
  ).all();

  const seats = crx_db.prepare(
    'SELECT seat_type AS name, COUNT(*) AS value FROM crx_order GROUP BY seat_type'
  ).all();

  crx_ok(res, {
    dates: days,
    counts: days.map(function (d) { return map[d] || 0; }),
    routes: routes.map(function (r) { return { route: r.route, count: r.c }; }),
    seats: seats.map(function (s) { return { name: s.name, value: s.value }; })
  });
}

module.exports = {
  crx_admin_train_list, crx_admin_train_save, crx_admin_train_delete,
  crx_admin_order_list, crx_admin_order_create, crx_admin_order_update, crx_admin_order_delete,
  crx_admin_user_list, crx_admin_user_save, crx_admin_user_delete,
  crx_admin_notice_list, crx_admin_notice_save, crx_admin_notice_delete,
  crx_admin_stat_overview, crx_admin_stat_trend
};
