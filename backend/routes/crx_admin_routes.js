/**
 * 姓名：【caorunxian】 | 学号：【24001010213】 |
 * 时间：2026-12-03 | 大模型：DeepSeek-V4.1-Flash
 */
// 后台路由：统一管理员鉴权
const express = require('express');
const router = express.Router();
const c = require('../controllers/crx_admin_controller');
const { crx_require_admin } = require('../middleware/crx_auth');

router.use(crx_require_admin);

router.get('/trains', c.crx_admin_train_list);
router.post('/trains', c.crx_admin_train_save);
router.delete('/trains/:id', c.crx_admin_train_delete);

router.get('/orders', c.crx_admin_order_list);
router.post('/orders', c.crx_admin_order_create);
router.put('/orders/:id', c.crx_admin_order_update);
router.delete('/orders/:id', c.crx_admin_order_delete);

router.get('/users', c.crx_admin_user_list);
router.post('/users', c.crx_admin_user_save);
router.delete('/users/:id', c.crx_admin_user_delete);

router.get('/notices', c.crx_admin_notice_list);
router.post('/notices', c.crx_admin_notice_save);
router.delete('/notices/:id', c.crx_admin_notice_delete);

router.get('/stat/overview', c.crx_admin_stat_overview);
router.get('/stat/trend', c.crx_admin_stat_trend);

module.exports = router;
