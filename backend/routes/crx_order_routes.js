/**
 * 姓名：【caorunxian】 | 学号：【24001010213】 |
 * 时间：2026-12-03 | 大模型：DeepSeek-V4.1-Flash
 */
const express = require('express');
const router = express.Router();
const c = require('../controllers/crx_order_controller');
const { crx_require_auth } = require('../middleware/crx_auth');

router.get('/list', crx_require_auth, c.crx_order_list);
router.post('/', crx_require_auth, c.crx_order_create);
router.put('/:id/cancel', crx_require_auth, c.crx_order_cancel);

module.exports = router;
