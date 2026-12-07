/**
 * 姓名：【caorunxian】 | 学号：【24001010213】 |
 * 时间：2026-12-03 | 大模型：DeepSeek-V4.1-Flash
 */
// 车次与站点路由
const express = require('express');
const router = express.Router();
const c = require('../controllers/crx_train_controller');

router.get('/trains/list', c.crx_train_list);
router.get('/trains/detail', c.crx_train_detail);
router.get('/trains/search', c.crx_train_search);
router.get('/trains/hot', c.crx_train_hot);
router.get('/stations/list', c.crx_station_list);

module.exports = router;
