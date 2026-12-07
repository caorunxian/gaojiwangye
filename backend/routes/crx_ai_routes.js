/**
 * 姓名：【caorunxian】 | 学号：【24001010213】 |
 * 时间：2026-12-03 | 大模型：DeepSeek-V4.1-Flash
 */
const express = require('express');
const router = express.Router();
const { crx_ai_parse, crx_ai_explain } = require('../controllers/crx_ai_controller');

router.post('/parse', crx_ai_parse);
router.post('/explain', crx_ai_explain);

module.exports = router;
