/**
 * 姓名：【caorunxian】 | 学号：【24001010213】 |
 * 时间：2026-12-03 | 大模型：DeepSeek-V4.1-Flash
 */
// 中转方案接口
const { crx_ok, crx_fail } = require('../utils/crx_response');
const { crx_plan_transfer } = require('../services/crx_transfer');

function crx_transfer_plan(req, res) {
  const body = req.method === 'GET' ? req.query : req.body;
  try {
    let weights = body.weights;
    if (typeof weights === 'string') {
      try { weights = JSON.parse(weights); } catch (e) { weights = null; }
    }
    const data = crx_plan_transfer({
      from: body.from,
      to: body.to,
      weights: weights
    });
    crx_ok(res, data);
  } catch (e) {
    crx_fail(res, e.code || 500, e.message || '中转方案规划失败');
  }
}

module.exports = { crx_transfer_plan };
