/**
 * 姓名：【caorunxian】 | 学号：【24001010213】 |
 * 时间：2026-12-03 | 大模型：DeepSeek-V4.1-Flash
 */
const express = require('express');
const router = express.Router();
const { crx_transfer_plan } = require('../controllers/crx_transfer_controller');

router.get('/plan', crx_transfer_plan);
router.post('/plan', crx_transfer_plan);

module.exports = router;
