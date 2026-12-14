/**
 * 姓名：【caorunxian】 | 学号：【24001010213】 |
 * 时间：2026-12-14 | 大模型：DeepSeek-V4.1-Flash
 */
// 余票捡漏监控路由：/api/watch（均需登录）
const express = require('express');
const crx_router = express.Router();
const c = require('../controllers/crx_watch_controller');
const { crx_require_auth } = require('../middleware/crx_auth');

crx_router.post('/', crx_require_auth, c.crx_watch_create);
crx_router.get('/list', crx_require_auth, c.crx_watch_list_get);
crx_router.get('/check', crx_require_auth, c.crx_watch_check_get);
crx_router.delete('/:id', crx_require_auth, c.crx_watch_delete);

module.exports = crx_router;
