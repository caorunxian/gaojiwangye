/**
 * 姓名：【caorunxian】 | 学号：【24001010213】 |
 * 时间：2026-12-03 | 大模型：DeepSeek-V4.1-Flash
 */
// JWT 鉴权中间件：解析 token、挂载用户、校验管理员
require('dotenv').config();
const jwt = require('jsonwebtoken');
const crx_db = require('../config/crx_db');
const { crx_fail } = require('../utils/crx_response');

const CRX_JWT_SECRET = process.env.JWT_SECRET || 'crx_12306_course_project_secret';
const CRX_TOKEN_EXPIRES = '7d';

function crx_sign_token(user) {
  return jwt.sign(
    { id: user.id, username: user.username, role: user.role },
    CRX_JWT_SECRET,
    { expiresIn: CRX_TOKEN_EXPIRES }
  );
}

// 可选鉴权：有 token 则解析，无 token 也放行
function crx_optional_auth(req, res, next) {
  const header = req.headers.authorization || '';
  if (header.indexOf('Bearer ') === 0) {
    try {
      const payload = jwt.verify(header.slice(7), CRX_JWT_SECRET);
      const user = crx_db.prepare('SELECT id, username, nickname, phone, role, status FROM crx_user WHERE id = ?').get(payload.id);
      if (user && user.status === 1) {
        req.crx_user = user;
      }
    } catch (e) {
      // token 无效时按未登录处理
    }
  }
  next();
}

function crx_require_auth(req, res, next) {
  if (!req.crx_user) {
    return crx_fail(res, 401, '请先登录');
  }
  next();
}

function crx_require_admin(req, res, next) {
  if (!req.crx_user) {
    return crx_fail(res, 401, '请先登录');
  }
  if (req.crx_user.role !== 'admin') {
    return crx_fail(res, 403, '无管理员权限');
  }
  next();
}

module.exports = {
  crx_sign_token: crx_sign_token,
  crx_optional_auth: crx_optional_auth,
  crx_require_auth: crx_require_auth,
  crx_require_admin: crx_require_admin,
  CRX_JWT_SECRET: CRX_JWT_SECRET
};
