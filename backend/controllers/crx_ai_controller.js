/**
 * 姓名：【caorunxian】 | 学号：【24001010213】 |
 * 时间：2026-12-03 | 大模型：DeepSeek-V4.1-Flash
 */
// AI 接口：意图解析、方案解释（限流 + 10 分钟缓存）
const { crx_ok, crx_fail } = require('../utils/crx_response');
const { crx_parse_intent, crx_explain_plans } = require('../services/crx_llm');

const crx_ai_hits = new Map();
const crx_ai_cache = new Map();
const CRX_WINDOW = 60 * 60 * 1000;
const CRX_LIMIT = 20;
const CRX_CACHE_TTL = 10 * 60 * 1000;

function crx_rate_ok(ip) {
  const now = Date.now();
  const arr = (crx_ai_hits.get(ip) || []).filter(function (t) { return now - t < CRX_WINDOW; });
  if (arr.length >= CRX_LIMIT) return false;
  arr.push(now);
  crx_ai_hits.set(ip, arr);
  return true;
}

// POST /api/ai/parse
async function crx_ai_parse(req, res) {
  const text = String(req.body.text || '').trim();
  if (!text) return crx_fail(res, 400, '请输入出行需求');
  if (text.length > 200) return crx_fail(res, 400, '描述过长，请控制在 200 字内');
  const ip = req.ip || 'local';
  if (!crx_rate_ok(ip)) return crx_fail(res, 400, '请求过于频繁，请稍后再试');

  const cached = crx_ai_cache.get(text);
  if (cached && Date.now() - cached.time < CRX_CACHE_TTL) {
    return crx_ok(res, cached.data);
  }
  const result = await crx_parse_intent(text);
  crx_ai_cache.set(text, { time: Date.now(), data: result });
  crx_ok(res, result);
}

// POST /api/ai/explain
async function crx_ai_explain(req, res) {
  const plans = Array.isArray(req.body.plans) ? req.body.plans : [];
  if (!plans.length) return crx_fail(res, 400, '缺少方案数据');
  const ip = req.ip || 'local';
  if (!crx_rate_ok(ip)) return crx_fail(res, 400, '请求过于频繁，请稍后再试');
  const result = await crx_explain_plans({ plans: plans });
  crx_ok(res, result);
}

module.exports = { crx_ai_parse, crx_ai_explain };
