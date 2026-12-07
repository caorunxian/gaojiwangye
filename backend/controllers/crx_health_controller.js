/**
 * 姓名：【caorunxian】 | 学号：【24001010213】 |
 * 时间：2026-12-03 | 大模型：DeepSeek-V4.1-Flash
 */
// 健康检查：服务与数据库状态
const crx_db = require('../config/crx_db');
const { crx_ok } = require('../utils/crx_response');

function crx_health(req, res) {
  let dbStatus = 'ok';
  try {
    crx_db.prepare('SELECT 1 AS ok').get();
  } catch (e) {
    dbStatus = 'error';
  }
  crx_ok(res, { status: 'ok', db: dbStatus, time: new Date().toISOString() }, '服务正常');
}

module.exports = { crx_health };
