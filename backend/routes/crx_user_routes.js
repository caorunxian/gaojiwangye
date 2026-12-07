/**
 * 姓名：【caorunxian】 | 学号：【24001010213】 |
 * 时间：2026-12-03 | 大模型：DeepSeek-V4.1-Flash
 */
const express = require('express');
const router = express.Router();
const c = require('../controllers/crx_user_controller');
const { crx_require_auth } = require('../middleware/crx_auth');

router.get('/captcha', c.crx_captcha);
router.post('/register', c.crx_register);
router.post('/login', c.crx_login);
router.get('/profile', crx_require_auth, c.crx_profile);

module.exports = router;
