/**
 * 姓名：【caorunxian】 | 学号：【24001010213】 |
 * 时间：2026-11-30 | 大模型：GLM
 */
// 健康检查控制器
const cao_pool = require('../config/cao_db');

// GET /api/health 健康检查，测试数据库连接
async function cao_health(req, res) {
  try {
    const [cao_rows] = await cao_pool.query('SELECT NOW() AS cao_now');
    res.json({ code: 0, msg: '服务正常', data: { db_time: cao_rows[0].cao_now } });
  } catch (cao_err) {
    console.error('健康检查失败：', cao_err.message);
    res.json({ code: 1, msg: '数据库连接失败', data: { error: cao_err.message } });
  }
}

module.exports = { cao_health };
