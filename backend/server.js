/**
 * 姓名：【caorunxian】 | 学号：【24001010213】 |
 * 时间：2026-12-03 | 大模型：DeepSeek-V4.1-Flash
 */
// 服务器入口：端口固定 213
const crx_app = require('./app');
const crx_db = require('./config/crx_db');

const CRX_PORT = 213;

try {
  crx_db.prepare('SELECT 1 FROM crx_train LIMIT 1').get();
} catch (e) {
  console.warn('数据库尚未初始化，请先执行：npm run seed');
}

crx_app.listen(CRX_PORT, function () {
  console.log('服务器已启动：http://localhost:' + CRX_PORT);
});
