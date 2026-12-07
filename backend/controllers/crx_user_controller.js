/**
 * 姓名：【caorunxian】 | 学号：【24001010213】 |
 * 时间：2026-12-03 | 大模型：DeepSeek-V4.1-Flash
 */
// 用户接口：图形验证码、注册、登录、个人信息
const crypto = require('crypto');
const bcrypt = require('bcryptjs');
const crx_db = require('../config/crx_db');
const { crx_ok, crx_fail } = require('../utils/crx_response');
const { crx_sign_token } = require('../middleware/crx_auth');

// 验证码内存存储：key -> { code, expire }
const crx_captcha_store = new Map();

function crx_captcha_code() {
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  let code = '';
  for (let i = 0; i < 4; i++) code += chars[Math.floor(Math.random() * chars.length)];
  return code;
}

function crx_captcha_svg(code) {
  let parts = [];
  parts.push('<svg xmlns="http://www.w3.org/2000/svg" width="120" height="40" viewBox="0 0 120 40">');
  parts.push('<rect width="120" height="40" fill="#eef3fa"/>');
  for (let i = 0; i < 6; i++) {
    const x1 = Math.floor(Math.random() * 120);
    const y1 = Math.floor(Math.random() * 40);
    const x2 = Math.floor(Math.random() * 120);
    const y2 = Math.floor(Math.random() * 40);
    parts.push('<line x1="' + x1 + '" y1="' + y1 + '" x2="' + x2 + '" y2="' + y2 + '" stroke="#b9cbe3" stroke-width="1"/>');
  }
  for (let i = 0; i < code.length; i++) {
    const rotate = Math.floor(Math.random() * 30) - 15;
    const y = 27 + Math.floor(Math.random() * 4);
    parts.push(
      '<text x="' + (12 + i * 26) + '" y="' + y + '" font-family="Arial" font-size="24" font-weight="bold" fill="#1a4f9c" transform="rotate(' + rotate + ' ' + (12 + i * 26) + ' ' + y + ')">' + code[i] + '</text>'
    );
  }
  parts.push('</svg>');
  return parts.join('');
}

function crx_check_captcha(key, code) {
  if (!key || !code) return false;
  const item = crx_captcha_store.get(key);
  crx_captcha_store.delete(key);
  if (!item) return false;
  if (item.expire < Date.now()) return false;
  return item.code.toUpperCase() === String(code).trim().toUpperCase();
}

// GET /api/user/captcha
function crx_captcha(req, res) {
  const code = crx_captcha_code();
  const key = crypto.randomBytes(12).toString('hex');
  crx_captcha_store.set(key, { code: code, expire: Date.now() + 5 * 60 * 1000 });
  if (crx_captcha_store.size > 500) {
    const now = Date.now();
    crx_captcha_store.forEach(function (v, k) {
      if (v.expire < now) crx_captcha_store.delete(k);
    });
  }
  crx_ok(res, { key: key, svg: crx_captcha_svg(code) });
}

// POST /api/user/register
function crx_register(req, res) {
  const username = String(req.body.username || '').trim();
  const password = String(req.body.password || '');
  const nickname = String(req.body.nickname || username).trim();
  if (!/^[a-zA-Z0-9_]{3,20}$/.test(username)) return crx_fail(res, 400, '用户名需为 3-20 位字母、数字或下划线');
  if (password.length < 6) return crx_fail(res, 400, '密码至少 6 位');
  if (!crx_check_captcha(req.body.captchaKey, req.body.captchaCode)) return crx_fail(res, 400, '验证码错误或已过期');

  const exists = crx_db.prepare('SELECT id FROM crx_user WHERE username = ?').get(username);
  if (exists) return crx_fail(res, 400, '用户名已存在');

  const now = new Date().toISOString().slice(0, 10);
  const info = crx_db.prepare(
    'INSERT INTO crx_user (username, password_hash, nickname, phone, role, status, created_at) VALUES (?, ?, ?, ?, ?, 1, ?)'
  ).run(username, bcrypt.hashSync(password, 10), nickname, '', 'user', now);

  const user = { id: Number(info.lastInsertRowid), username: username, nickname: nickname, role: 'user' };
  crx_ok(res, { token: crx_sign_token(user), user: user }, '注册成功');
}

// POST /api/user/login
function crx_login(req, res) {
  const username = String(req.body.username || '').trim();
  const password = String(req.body.password || '');
  if (!username || !password) return crx_fail(res, 400, '请输入用户名与密码');
  if (!crx_check_captcha(req.body.captchaKey, req.body.captchaCode)) return crx_fail(res, 400, '验证码错误或已过期');

  const row = crx_db.prepare('SELECT * FROM crx_user WHERE username = ?').get(username);
  if (!row || !bcrypt.compareSync(password, row.password_hash)) return crx_fail(res, 400, '用户名或密码错误');
  if (row.status !== 1) return crx_fail(res, 403, '账号已被禁用');

  const user = { id: row.id, username: row.username, nickname: row.nickname, phone: row.phone, role: row.role };
  crx_ok(res, { token: crx_sign_token(user), user: user }, '登录成功');
}

// GET /api/user/profile
function crx_profile(req, res) {
  const count = crx_db.prepare('SELECT COUNT(*) AS c FROM crx_order WHERE user_id = ?').get(req.crx_user.id);
  crx_ok(res, {
    id: req.crx_user.id,
    username: req.crx_user.username,
    nickname: req.crx_user.nickname,
    phone: req.crx_user.phone || '',
    role: req.crx_user.role,
    orderCount: count.c
  });
}

module.exports = {
  crx_captcha,
  crx_register,
  crx_login,
  crx_profile
};
