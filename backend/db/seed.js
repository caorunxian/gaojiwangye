/**
 * 姓名：【caorunxian】 | 学号：【24001010213】 |
 * 时间：2026-12-03 | 大模型：DeepSeek-V4.1-Flash
 */
// 种子数据：30 车站 / 120 车次 / 约 600 经停 / 40 订单 / 10 用户 / 12 公告
const fs = require('fs');
const path = require('path');
const bcrypt = require('bcryptjs');
const crx_db = require('../config/crx_db');
const { crx_to_hhmm } = require('../utils/crx_response');

const crx_reset = process.argv.includes('--reset');

// 固定随机种子，保证每次生成一致
let crx_seed = 20261203;
function crx_rnd() {
  crx_seed = (crx_seed * 1103515245 + 12345) % 2147483648;
  return crx_seed / 2147483648;
}
function crx_pick(list) {
  return list[Math.floor(crx_rnd() * list.length)];
}
function crx_round05(n) {
  return Math.round(n * 2) / 2;
}
function crx_date_offset(offset) {
  const d = new Date();
  d.setDate(d.getDate() + offset);
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return y + '-' + m + '-' + day;
}

const crx_stations = [
  ['大连北', '大连', 'dalianbei', 1], ['大连', '大连', 'dalian', 1], ['金州', '大连', 'jinzhou', 0],
  ['瓦房店西', '大连', 'wafangdianxi', 0], ['鲅鱼圈', '营口', 'bayuquan', 0], ['营口东', '营口', 'yingkoudong', 0],
  ['盘锦', '盘锦', 'panjin', 0], ['锦州南', '锦州', 'jinzhounan', 0], ['葫芦岛北', '葫芦岛', 'huludaobei', 0],
  ['秦皇岛', '秦皇岛', 'qinhuangdao', 1], ['唐山', '唐山', 'tangshan', 0], ['天津西', '天津', 'tianjinxi', 1],
  ['天津', '天津', 'tianjin', 0], ['北京南', '北京', 'beijingnan', 1], ['北京', '北京', 'beijing', 1],
  ['沈阳', '沈阳', 'shenyang', 1], ['沈阳北', '沈阳', 'shenyangbei', 1], ['铁岭西', '铁岭', 'tielingxi', 0],
  ['四平东', '四平', 'sipingdong', 0], ['长春', '长春', 'changchun', 1], ['长春西', '长春', 'changchunxi', 0],
  ['吉林', '吉林', 'jilin', 0], ['哈尔滨', '哈尔滨', 'haerbin', 1], ['哈尔滨西', '哈尔滨', 'haerbinxi', 1],
  ['齐齐哈尔', '齐齐哈尔', 'qiqihaer', 0], ['济南西', '济南', 'jinanxi', 0], ['南京南', '南京', 'nanjingnan', 0],
  ['上海虹桥', '上海', 'shanghaihongqiao', 1], ['杭州东', '杭州', 'hangzhoudong', 0], ['徐州东', '徐州', 'xuzhoudong', 0]
];

// 线路：车站序列 + 车次类型
const crx_corridors = [
  { type: 'G', stops: ['大连北', '营口东', '盘锦', '锦州南', '葫芦岛北', '秦皇岛', '唐山', '天津西', '北京南'] },
  { type: 'G', stops: ['大连北', '沈阳', '铁岭西', '四平东', '长春西', '哈尔滨西'] },
  { type: 'K', stops: ['大连', '金州', '瓦房店西', '鲅鱼圈', '营口东', '盘锦', '锦州南', '葫芦岛北', '秦皇岛', '唐山', '天津', '北京'] },
  { type: 'G', stops: ['北京南', '济南西', '徐州东', '南京南', '上海虹桥', '杭州东'] },
  { type: 'D', stops: ['上海虹桥', '南京南', '徐州东', '济南西', '天津西', '北京南'] },
  { type: 'C', stops: ['沈阳北', '长春', '吉林', '哈尔滨西'] },
  { type: 'G', stops: ['哈尔滨西', '长春西', '四平东', '沈阳北', '大连北'] },
  { type: 'T', stops: ['北京', '天津', '唐山', '秦皇岛', '葫芦岛北'] },
  { type: 'K', stops: ['齐齐哈尔', '哈尔滨', '长春', '沈阳', '大连'] },
  { type: 'D', stops: ['大连北', '沈阳北', '长春', '哈尔滨西'] }
];

const crx_leg_minutes = { G: 40, D: 50, C: 55, T: 70, K: 85 };
const crx_price_unit = { G: 55, D: 48, C: 45, T: 38, K: 30 };
const crx_seat_total = { G: 600, D: 720, C: 500, T: 900, K: 1000 };

function crx_insert_stations() {
  const stmt = crx_db.prepare('INSERT INTO crx_station (station_name, city, pinyin, is_hot) VALUES (?, ?, ?, ?)');
  const map = {};
  crx_stations.forEach(function (s) {
    const info = stmt.run(s[0], s[1], s[2], s[3]);
    map[s[0]] = Number(info.lastInsertRowid);
  });
  return map;
}

function crx_build_train(trainNo, type, stops, stationMap, startMin, reverse) {
  const list = reverse ? stops.slice().reverse() : stops.slice();
  const leg = crx_leg_minutes[type];
  const stopsRow = [];
  let t = startMin;
  for (let i = 0; i < list.length; i++) {
    const arrive = i === 0 ? t : t;
    const stay = i === 0 || i === list.length - 1 ? 0 : 3 + ((i * 3) % 5);
    const depart = arrive + stay;
    stopsRow.push({
      name: list[i],
      order: i + 1,
      arrive: arrive,
      depart: depart,
      stay: stay
    });
    t = depart + (i < list.length - 1 ? leg + ((i * 7) % 13) : 0);
  }
  const first = stopsRow[0];
  const last = stopsRow[stopsRow.length - 1];
  const duration = last.arrive - first.depart;
  const legs = list.length - 1;
  const second = crx_round05(legs * crx_price_unit[type] + 20 + ((legs * 13) % 30));
  const firstPrice = crx_round05(second * 1.6);
  const total = crx_seat_total[type];
  const left = [0, 12, 36, 58, 88, 120, 160, 210, 260][Math.floor(crx_rnd() * 9)];

  const info = crx_db.prepare(
    'INSERT INTO crx_train (train_no, train_type, from_station_id, to_station_id, depart_time, arrive_time, duration_min, price_second, price_first, seat_total, seat_left, sale_status) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 1)'
  ).run(
    trainNo, type, stationMap[list[0]], stationMap[list[list.length - 1]],
    crx_to_hhmm(first.depart), crx_to_hhmm(last.arrive), duration,
    second, firstPrice, total, left
  );
  const trainId = Number(info.lastInsertRowid);

  const stopStmt = crx_db.prepare(
    'INSERT INTO crx_train_stop (train_id, station_id, stop_order, arrive_time, depart_time, stay_min) VALUES (?, ?, ?, ?, ?, ?)'
  );
  stopsRow.forEach(function (s) {
    stopStmt.run(trainId, stationMap[s.name], s.order, crx_to_hhmm(s.arrive), crx_to_hhmm(s.depart), s.stay);
  });
  return trainId;
}

function crx_insert_trains(stationMap) {
  const trainIds = [];
  crx_corridors.forEach(function (corridor, ci) {
    for (let i = 0; i < 12; i++) {
      const reverse = i >= 6;
      const type = corridor.type;
      const no = type + (ci * 20 + i + 1);
      const start = (reverse ? 7 * 60 : 6 * 60) + (i % 6) * 90 + (ci % 3) * 7;
      trainIds.push(crx_build_train(no, type, corridor.stops, stationMap, start, reverse));
    }
  });
  return trainIds;
}

function crx_insert_users() {
  const users = [
    ['admin', 'admin123', '系统管理员', '13800000001', 'admin'],
    ['crx_user', '123456', '曹同学', '13800000002', 'user'],
    ['zhangsan', '123456', '张三', '13800000003', 'user'],
    ['lisi', '123456', '李四', '13800000004', 'user'],
    ['wangwu', '123456', '王五', '13800000005', 'user'],
    ['zhaoliu', '123456', '赵六', '13800000006', 'user'],
    ['sunqi', '123456', '孙七', '13800000007', 'user'],
    ['zhouba', '123456', '周八', '13800000008', 'user'],
    ['wujiu', '123456', '吴九', '13800000009', 'user'],
    ['zhengshi', '123456', '郑十', '13800000010', 'user']
  ];
  const stmt = crx_db.prepare(
    'INSERT INTO crx_user (username, password_hash, nickname, phone, role, status, created_at) VALUES (?, ?, ?, ?, ?, 1, ?)'
  );
  const ids = [];
  users.forEach(function (u) {
    const info = stmt.run(u[0], bcrypt.hashSync(u[1], 10), u[2], u[3], u[4], crx_date_offset(-30));
    ids.push(Number(info.lastInsertRowid));
  });
  return ids;
}

function crx_insert_orders(userIds, trainIds) {
  const stmt = crx_db.prepare(
    'INSERT INTO crx_order (order_no, user_id, train_id, travel_date, seat_type, passenger_name, id_card_masked, amount, status, created_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)'
  );
  const names = ['曹同学', '张三', '李四', '王五', '赵六', '孙七', '周八', '吴九', '郑十'];
  const seatTypes = ['二等座', '一等座'];
  const orderIds = [];
  for (let i = 0; i < 40; i++) {
    const trainId = trainIds[Math.floor(crx_rnd() * trainIds.length)];
    const train = crx_db.prepare('SELECT * FROM crx_train WHERE id = ?').get(trainId);
    const seatType = crx_pick(seatTypes);
    const amount = seatType === '一等座' ? train.price_first : train.price_second;
    const status = crx_pick([1, 1, 1, 0, 2]);
    const orderNo = 'CRX' + crx_date_offset(-7).replace(/-/g, '') + String(1000 + i);
    const info = stmt.run(
      orderNo, crx_pick(userIds), trainId, crx_date_offset(1 + Math.floor(crx_rnd() * 14)),
      seatType, crx_pick(names),
      '2102' + String(10 + (i % 20)) + '********' + String(1000 + i * 7).slice(-4),
      amount, status, crx_date_offset(-Math.floor(crx_rnd() * 7))
    );
    orderIds.push(Number(info.lastInsertRowid));
  }
  return orderIds;
}

function crx_insert_notices() {
  const notices = [
    ['铁路 12306 学生优惠资质在线核验说明', '学生旅客可在个人中心完成优惠资质核验，核验通过后购票时自动享受学生优惠票价。', '公告'],
    ['关于优化候补购票服务的公告', '候补购票功能已覆盖全部图定列车，兑现成功后将通过短信通知，请在规定时间内完成支付。', '公告'],
    ['电子客票报销凭证领取方式', '旅客可在乘车之日起 180 天内，凭有效身份证件到车站售票窗口或自动售取票机领取报销凭证。', '出行'],
    ['铁路旅客禁止和限制携带物品目录', '请勿携带易燃易爆、管制器具等危险品进站乘车，具体目录可在帮助中心查询。', '安全'],
    ['春运购票日历与起售时间提示', '春运期间车票预售期为 15 天，各车站起售时间不同，请提前查询出发站起售时间。', '公告'],
    ['中转换乘接续方案使用说明', '系统提供 0 至 2 次换乘方案，同站换乘建议预留不少于 20 分钟，同城异站请预留更多时间。', '服务'],
    ['儿童票与免费乘车儿童规定', '年满 6 周岁且未满 14 周岁的儿童可购买儿童优惠票，每名成人可免费携带一名 6 周岁以下儿童。', '出行'],
    ['退票费收取标准调整说明', '开车前 8 天以上退票不收取退票费，开车前 48 小时至 8 天收取 5%，48 小时内收取 10%。', '公告'],
    ['重点旅客预约服务指南', '老幼病残孕旅客可通过客服电话或车站服务台预约轮椅、担架等辅助器具与引导服务。', '服务'],
    ['铁路畅行会员积分兑换规则', '会员乘车累积积分可用于兑换车票，积分有效期为 12 个月，兑换车票不可再次累积积分。', '服务'],
    ['关于加强站车疫情防控的提示', '请旅客全程规范佩戴口罩，配合体温检测，出现发热等症状请及时联系工作人员。', '安全'],
    ['新运行图实施后部分车次调整', '新运行图实施后部分列车运行区段与时刻有所调整，出行前请以查询结果为准。', '公告']
  ];
  const stmt = crx_db.prepare('INSERT INTO crx_notice (title, content, category, status, created_at) VALUES (?, ?, ?, 1, ?)');
  notices.forEach(function (n, i) {
    stmt.run(n[0], n[1], n[2], crx_date_offset(-i - 1));
  });
}

function crx_main() {
  const count = crx_db.prepare("SELECT COUNT(*) AS c FROM sqlite_master WHERE type='table' AND name='crx_train'").get();
  const hasData = count.c > 0 && crx_db.prepare('SELECT COUNT(*) AS c FROM crx_train').get().c > 0;
  if (hasData && !crx_reset) {
    console.log('数据库已有数据，跳过初始化（如需重置请执行 npm run reset）');
    return;
  }
  if (crx_reset) {
    crx_db.exec('PRAGMA foreign_keys = OFF;');
    ['crx_order', 'crx_train_stop', 'crx_train', 'crx_user', 'crx_notice', 'crx_station'].forEach(function (t) {
      crx_db.exec('DROP TABLE IF EXISTS ' + t);
    });
    crx_db.exec('PRAGMA foreign_keys = ON;');
  }
  const schema = fs.readFileSync(path.join(__dirname, 'schema.sql'), 'utf8');
  crx_db.exec(schema);

  crx_db.exec('BEGIN');
  try {
    const stationMap = crx_insert_stations();
    const trainIds = crx_insert_trains(stationMap);
    const userIds = crx_insert_users();
    crx_insert_orders(userIds, trainIds);
    crx_insert_notices();
    crx_db.exec('COMMIT');
  } catch (e) {
    crx_db.exec('ROLLBACK');
    throw e;
  }

  const stat = function (t) {
    return crx_db.prepare('SELECT COUNT(*) AS c FROM ' + t).get().c;
  };
  console.log('数据库初始化完成：');
  console.log('  车站 ' + stat('crx_station') + ' 条');
  console.log('  车次 ' + stat('crx_train') + ' 条');
  console.log('  经停 ' + stat('crx_train_stop') + ' 条');
  console.log('  用户 ' + stat('crx_user') + ' 条');
  console.log('  订单 ' + stat('crx_order') + ' 条');
  console.log('  公告 ' + stat('crx_notice') + ' 条');
}

crx_main();
