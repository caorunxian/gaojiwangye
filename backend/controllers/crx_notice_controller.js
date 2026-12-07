/**
 * 姓名：【caorunxian】 | 学号：【24001010213】 |
 * 时间：2026-12-07 | 大模型：DeepSeek-V4.1-Flash
 */
// 公告公开接口：首页公告轮播读取（仅已发布 status = 1）
const crx_db = require('../config/crx_db');
const { crx_ok } = require('../utils/crx_response');

// GET /api/notices?limit=6&category=公告
function crx_notice_list(req, res) {
  // 条数：默认 6，最大 20，非法值回落默认
  const crx_limit_raw = parseInt(req.query.limit, 10);
  const crx_limit = isNaN(crx_limit_raw) ? 6 : Math.min(20, Math.max(1, crx_limit_raw));
  // 分类：非空时参与过滤
  const crx_category = String(req.query.category || '').trim();

  let crx_where = ' WHERE status = 1';
  const crx_params = [];
  if (crx_category) {
    crx_where += ' AND category = ?';
    crx_params.push(crx_category);
  }

  const crx_total = crx_db.prepare('SELECT COUNT(*) AS c FROM crx_notice' + crx_where).get(...crx_params).c;
  const crx_rows = crx_db.prepare(
    'SELECT id, title, content, category, created_at FROM crx_notice' + crx_where + ' ORDER BY id DESC LIMIT ?'
  ).all(...crx_params, crx_limit);

  crx_ok(res, {
    total: crx_total,
    list: crx_rows.map(function (r) {
      return {
        id: r.id,
        title: r.title,
        content: r.content,
        category: r.category,
        createdAt: r.created_at
      };
    })
  });
}

module.exports = { crx_notice_list };
