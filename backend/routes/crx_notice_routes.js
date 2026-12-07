/**
 * 姓名：【caorunxian】 | 学号：【24001010213】 |
 * 时间：2026-12-07 | 大模型：DeepSeek-V4.1-Flash
 */
// 公告公开路由：首页公告轮播
const express = require('express');
const router = express.Router();
const c = require('../controllers/crx_notice_controller');

router.get('/notices', c.crx_notice_list);

module.exports = router;
