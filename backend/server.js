/**
 * 姓名：【caorunxian】 | 学号：【24001010213】 |
 * 时间：2026-11-30 | 大模型：GLM
 */
// 服务器入口：端口固定 213
const cao_app = require('./app');

const CAO_PORT = 213;

cao_app.listen(CAO_PORT, function () {
  console.log('服务器已启动：http://localhost:' + CAO_PORT);
});
