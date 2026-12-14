/**
 * 姓名：【caorunxian】 | 学号：【24001010213】 |
 * 时间：2026-12-03 | 大模型：DeepSeek-V4.1-Flash
 */
// 订单接口：创建（事务扣余票）、我的订单、取消（回补余票）
const crx_db = require('../config/crx_db');
const { crx_ok, crx_fail, crx_page_params } = require('../utils/crx_response');
const { crx_route_key, crx_price_with_date, crx_segment_ratio, crx_train_end_names } = require('../utils/crx_price');

function crx_round05(n) {
  return Math.round(Number(n) * 2) / 2;
}

function crx_mask_id_card(idCard) {
  const s = String(idCard || '').trim();
  if (s.length < 10) return s;
  return s.slice(0, 6) + '********' + s.slice(-4);
}

function crx_order_no() {
  const d = new Date();
  const pad = function (n) { return String(n).padStart(2, '0'); };
  return 'CRX' + d.getFullYear() + pad(d.getMonth() + 1) + pad(d.getDate()) + pad(d.getHours()) + pad(d.getMinutes()) + pad(d.getSeconds()) + Math.floor(Math.random() * 90 + 10);
}

// POST /api/orders
function crx_order_create(req, res) {
  const trainId = parseInt(req.body.trainId, 10);
  const travelDate = String(req.body.travelDate || '').trim();
  const seatType = String(req.body.seatType || '二等座').trim();
  const passengerName = String(req.body.passengerName || '').trim();
  const idCard = String(req.body.idCard || '').trim();

  if (!trainId) return crx_fail(res, 400, '缺少车次');
  if (!/^\d{4}-\d{2}-\d{2}$/.test(travelDate)) return crx_fail(res, 400, '乘车日期格式错误');
  if (!passengerName) return crx_fail(res, 400, '请填写乘客姓名');
  if (!/^\d{6,18}[0-9Xx]?$/.test(idCard)) return crx_fail(res, 400, '请填写有效证件号');

  const train = crx_db.prepare('SELECT * FROM crx_train WHERE id = ?').get(trainId);
  if (!train) return crx_fail(res, 404, '车次不存在');
  if (train.sale_status !== 1) return crx_fail(res, 400, '该车次已停售');

  const segFrom = String(req.body.fromName || '').trim();
  const segTo = String(req.body.toName || '').trim();
  const ends = segFrom && segTo ? { from: segFrom, to: segTo } : crx_train_end_names(trainId);
  const amount = crx_price_with_date(
    crx_round05((seatType === '一等座' ? train.price_first : train.price_second) *
      crx_segment_ratio(trainId, segFrom, segTo)),
    crx_route_key(ends.from, ends.to),
    travelDate
  );
  const orderNo = crx_order_no();

  crx_db.exec('BEGIN IMMEDIATE');
  try {
    const upd = crx_db.prepare(
      'UPDATE crx_train SET seat_left = seat_left - 1 WHERE id = ? AND seat_left > 0 AND sale_status = 1'
    ).run(trainId);
    if (Number(upd.changes) === 0) {
      crx_db.exec('ROLLBACK');
      return crx_fail(res, 400, '余票不足，请选择其他车次');
    }
    const info = crx_db.prepare(
      'INSERT INTO crx_order (order_no, user_id, train_id, travel_date, seat_type, passenger_name, id_card_masked, amount, status, created_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?, 0, ?)'
    ).run(
      orderNo, req.crx_user.id, trainId, travelDate, seatType, passengerName,
      crx_mask_id_card(idCard), amount, new Date().toISOString().slice(0, 19).replace('T', ' ')
    );
    crx_db.exec('COMMIT');
    crx_ok(res, {
      id: Number(info.lastInsertRowid),
      orderNo: orderNo,
      amount: amount,
      trainNo: train.train_no,
      seatType: seatType
    }, '下单成功');
  } catch (e) {
    crx_db.exec('ROLLBACK');
    throw e;
  }
}

// GET /api/orders/list
function crx_order_list(req, res) {
  const { page, size, offset } = crx_page_params(req.query);
  const status = req.query.status;
  let where = 'WHERE o.user_id = ?';
  const params = [req.crx_user.id];
  if (status !== undefined && status !== '' && status !== 'all') {
    where += ' AND o.status = ?';
    params.push(parseInt(status, 10));
  }
  const total = crx_db.prepare('SELECT COUNT(*) AS c FROM crx_order o ' + where).get(...params).c;
  const rows = crx_db.prepare(
    `SELECT o.*, t.train_no, t.depart_time, t.arrive_time, t.train_type,
            fs.station_name AS from_name, ts.station_name AS to_name
     FROM crx_order o
     JOIN crx_train t ON t.id = o.train_id
     JOIN crx_station fs ON fs.id = t.from_station_id
     JOIN crx_station ts ON ts.id = t.to_station_id
     ${where}
     ORDER BY o.id DESC LIMIT ? OFFSET ?`
  ).all(...params, size, offset);

  crx_ok(res, {
    total: total,
    page: page,
    size: size,
    list: rows.map(function (r) {
      return {
        id: r.id, orderNo: r.order_no, trainId: r.train_id, trainNo: r.train_no,
        fromName: r.from_name, toName: r.to_name, departTime: r.depart_time,
        arriveTime: r.arrive_time, travelDate: r.travel_date, seatType: r.seat_type,
        passengerName: r.passenger_name, idCardMasked: r.id_card_masked,
        amount: r.amount, status: r.status, createdAt: r.created_at
      };
    })
  });
}

// PUT /api/orders/:id/cancel
function crx_order_cancel(req, res) {
  const id = parseInt(req.params.id, 10);
  if (!id) return crx_fail(res, 400, '缺少订单 id');
  const order = crx_db.prepare('SELECT * FROM crx_order WHERE id = ? AND user_id = ?').get(id, req.crx_user.id);
  if (!order) return crx_fail(res, 404, '订单不存在');
  if (order.status === 2) return crx_ok(res, { id: id }, '订单已取消');

  crx_db.exec('BEGIN IMMEDIATE');
  try {
    crx_db.prepare('UPDATE crx_order SET status = 2 WHERE id = ?').run(id);
    crx_db.prepare('UPDATE crx_train SET seat_left = seat_left + 1 WHERE id = ?').run(order.train_id);
    crx_db.exec('COMMIT');
    crx_ok(res, { id: id }, '订单已取消，余票已回补');
  } catch (e) {
    crx_db.exec('ROLLBACK');
    throw e;
  }
}

module.exports = {
  crx_order_create,
  crx_order_list,
  crx_order_cancel
};
