/**
 * 姓名：【caorunxian】 | 学号：【24001010213】 |
 * 时间：2026-11-30 | 大模型：GLM
 */
// Express 应用：RESTful + MVC，所有接口以 /api/ 为前缀，端口 213，
// express.static 托管 frontend/ 目录，支持所有跨域访问
const express = require('express');
const path = require('path');

const cao_health_routes = require('./routes/cao_health_routes');

const cao_app = express();

// 支持所有跨域访问
cao_app.use(function (req, res, next) {
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'GET, POST, PUT, DELETE, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type, Authorization');
  if (req.method === 'OPTIONS') {
    return res.sendStatus(204);
  }
  next();
});

// 解析 JSON 请求体
cao_app.use(express.json());
cao_app.use(express.urlencoded({ extended: true }));

// API 路由（统一 /api/ 前缀）
cao_app.use('/api', cao_health_routes);

// API 404
cao_app.use('/api', function (req, res) {
  res.json({ code: 1, msg: '接口不存在', data: null });
});

// 托管 frontend/ 静态资源
cao_app.use(express.static(path.join(__dirname, '..', 'frontend')));

// 统一错误处理
cao_app.use(function (cao_err, req, res, next) {
  console.error('服务器错误：', cao_err.message);
  res.json({ code: 1, msg: '服务器内部错误', data: null });
});

module.exports = cao_app;
