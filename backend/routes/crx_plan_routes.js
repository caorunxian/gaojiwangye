/**
 * 姓名：【caorunxian】 | 学号：【24001010213】 |
 * 时间：2026-12-14 | 大模型：DeepSeek-V4.1-Flash
 */
// 智能购票决策路由：/api/plan
const express = require('express');
const crx_router = express.Router();
const c = require('../controllers/crx_plan_controller');

crx_router.get('/calendar', c.crx_plan_calendar_get);
crx_router.get('/advice', c.crx_plan_advice_get);

module.exports = crx_router;
