/**
 * 姓名：【caorunxian】 | 学号：【24001010213】 |
 * 时间：2026-12-14 | 大模型：DeepSeek-V4.1-Flash
 */
// 余票捡漏监控接口：订阅、列表、取消、轮询提醒
const { crx_ok, crx_fail } = require('../utils/crx_response');
const {
  crx_watch_add,
  crx_watch_list,
  crx_watch_remove,
  crx_watch_check
} = require('../services/crx_watch');

// POST /api/watch
function crx_watch_create(req, res) {
  try {
    const data = crx_watch_add(req.crx_user.id, req.body || {});
    return crx_ok(res, data, data.repeated ? '已在监控中' : '已加入捡漏监控');
  } catch (e) {
    if (e && e.code) return crx_fail(res, e.code, e.message);
    console.error('[捡漏监控] 订阅失败', e);
    return crx_fail(res, 500, '订阅失败');
  }
}

// GET /api/watch/list
function crx_watch_list_get(req, res) {
  try {
    const list = crx_watch_list(req.crx_user.id);
    return crx_ok(res, { list: list, total: list.length });
  } catch (e) {
    console.error('[捡漏监控] 查询失败', e);
    return crx_fail(res, 500, '监控列表查询失败');
  }
}

// DELETE /api/watch/:id
function crx_watch_delete(req, res) {
  try {
    return crx_ok(res, crx_watch_remove(req.crx_user.id, req.params.id));
  } catch (e) {
    if (e && e.code) return crx_fail(res, e.code, e.message);
    console.error('[捡漏监控] 取消失败', e);
    return crx_fail(res, 500, '取消监控失败');
  }
}

// GET /api/watch/check
function crx_watch_check_get(req, res) {
  try {
    const hits = crx_watch_check(req.crx_user.id);
    return crx_ok(res, { hits: hits, total: hits.length });
  } catch (e) {
    console.error('[捡漏监控] 轮询失败', e);
    return crx_fail(res, 500, '轮询失败');
  }
}

module.exports = {
  crx_watch_create: crx_watch_create,
  crx_watch_list_get: crx_watch_list_get,
  crx_watch_delete: crx_watch_delete,
  crx_watch_check_get: crx_watch_check_get
};
