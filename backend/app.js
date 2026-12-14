/**
 * 姓名：【caorunxian】 | 学号：【24001010213】 |
 * 时间：2026-12-03 | 大模型：DeepSeek-V4.1-Flash
 */
// Express 应用：RESTful + MVC，/api 前缀，端口 213，静态托管 frontend/
const express = require('express');
const path = require('path');

const crx_health_routes = require('./routes/crx_health_routes');
const crx_train_routes = require('./routes/crx_train_routes');
const crx_user_routes = require('./routes/crx_user_routes');
const crx_order_routes = require('./routes/crx_order_routes');
const crx_transfer_routes = require('./routes/crx_transfer_routes');
const crx_ai_routes = require('./routes/crx_ai_routes');
const crx_admin_routes = require('./routes/crx_admin_routes');
const crx_notice_routes = require('./routes/crx_notice_routes');
const crx_plan_routes = require('./routes/crx_plan_routes');
const crx_watch_routes = require('./routes/crx_watch_routes');
const { crx_optional_auth } = require('./middleware/crx_auth');
const { crx_fail } = require('./utils/crx_response');

const crx_app = express();

// 全部跨域
crx_app.use(function (req, res, next) {
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'GET, POST, PUT, DELETE, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type, Authorization');
  if (req.method === 'OPTIONS') return res.sendStatus(204);
  next();
});

crx_app.use(express.json());
crx_app.use(express.urlencoded({ extended: true }));
crx_app.use(crx_optional_auth);

// API 路由
crx_app.use('/api', crx_health_routes);
crx_app.use('/api', crx_train_routes);
crx_app.use('/api/user', crx_user_routes);
crx_app.use('/api/orders', crx_order_routes);
crx_app.use('/api/transfer', crx_transfer_routes);
crx_app.use('/api/ai', crx_ai_routes);
crx_app.use('/api/admin', crx_admin_routes);
crx_app.use('/api', crx_notice_routes);
crx_app.use('/api/plan', crx_plan_routes);
crx_app.use('/api/watch', crx_watch_routes);

// API 404
crx_app.use('/api', function (req, res) {
  crx_fail(res, 404, '接口不存在');
});

// 前端静态资源
crx_app.use(express.static(path.join(__dirname, '..', 'frontend')));

// 统一错误处理
crx_app.use(function (err, req, res, next) {
  console.error('服务器错误：', err && err.message);
  if (res.headersSent) return next(err);
  crx_fail(res, 500, '服务器内部错误');
});

module.exports = crx_app;
