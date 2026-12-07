/**
 * 姓名：【caorunxian】 | 学号：【24001010213】 |
 * 时间：2026-12-03 | 大模型：DeepSeek-V4.1-Flash
 */
// 统一响应：{ code, message, data }

function crx_ok(res, data, message) {
  res.json({ code: 0, message: message || 'ok', data: data === undefined ? null : data });
}

function crx_fail(res, code, message, data) {
  const httpStatus = [400, 401, 403, 404, 500].includes(code) ? code : 400;
  res.status(httpStatus).json({ code: code, message: message, data: data === undefined ? null : data });
}

// 统一分页参数
function crx_page_params(query) {
  const page = Math.max(1, parseInt(query.page, 10) || 1);
  const size = Math.min(50, Math.max(1, parseInt(query.size, 10) || 10));
  return { page: page, size: size, offset: (page - 1) * size };
}

// 时间工具：HH:mm 转分钟
function crx_to_minutes(hhmm) {
  const parts = String(hhmm || '00:00').split(':');
  return parseInt(parts[0], 10) * 60 + parseInt(parts[1], 10);
}

// 分钟转 HH:mm（支持跨天取模）
function crx_to_hhmm(minutes) {
  const m = ((Math.round(minutes) % 1440) + 1440) % 1440;
  const h = Math.floor(m / 60);
  const mm = m % 60;
  return String(h).padStart(2, '0') + ':' + String(mm).padStart(2, '0');
}

function crx_today() {
  const d = new Date();
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return y + '-' + m + '-' + day;
}

module.exports = {
  crx_ok: crx_ok,
  crx_fail: crx_fail,
  crx_page_params: crx_page_params,
  crx_to_minutes: crx_to_minutes,
  crx_to_hhmm: crx_to_hhmm,
  crx_today: crx_today
};
