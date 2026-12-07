/**
 * 姓名：【caorunxian】 | 学号：【24001010213】 |
 * 时间：2026-12-03 | 大模型：DeepSeek-V4.1-Flash
 */
const express = require('express');
const router = express.Router();
const { crx_health } = require('../controllers/crx_health_controller');

router.get('/health', crx_health);

module.exports = router;
