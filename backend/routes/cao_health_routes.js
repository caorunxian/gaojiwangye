/**
 * 姓名：【caorunxian】 | 学号：【24001010213】 |
 * 时间：2026-11-30 | 大模型：GLM
 */
// 健康检查路由
const express = require('express');
const { cao_health } = require('../controllers/cao_health_controller');

const cao_router = express.Router();

// GET /api/health
cao_router.get('/health', cao_health);

module.exports = cao_router;
