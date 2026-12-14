/**
 * 姓名：【caorunxian】 | 学号：【24001010213】 |
 * 时间：2026-12-14 | 大模型：DeepSeek-V4.1-Flash
 */
// 智能购票决策接口：低价日历、最省/最快/最稳建议、替代方案
const { crx_ok, crx_fail } = require('../utils/crx_response');
const { crx_plan_calendar, crx_plan_advice } = require('../services/crx_plan');

// GET /api/plan/calendar?from=&to=&days=
function crx_plan_calendar_get(req, res) {
  try {
    return crx_ok(res, crx_plan_calendar(req.query));
  } catch (e) {
    console.error('[购票决策] 日历计算失败', e);
    return crx_fail(res, 500, '低价日历计算失败');
  }
}

// GET /api/plan/advice?from=&to=&date=
function crx_plan_advice_get(req, res) {
  try {
    return crx_ok(res, crx_plan_advice(req.query));
  } catch (e) {
    console.error('[购票决策] 建议计算失败', e);
    return crx_fail(res, 500, '购票建议计算失败');
  }
}

module.exports = {
  crx_plan_calendar_get: crx_plan_calendar_get,
  crx_plan_advice_get: crx_plan_advice_get
};
