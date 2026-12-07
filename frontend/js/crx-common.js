/*
  姓名：【caorunxian】 | 学号：【24001010213】 |
  时间：2026-12-03 | 大模型：DeepSeek-V4.1-Flash

  公共脚本：DOM 工具、格式化、页头登录态、轻提示、返回顶部
  依赖：crx-api.js（需先引入）
  用法：CrxCommon.toast('保存成功', 'success');
*/

(function (global) {
  'use strict';

  var CrxUtil = {
    qs: function (selector, scope) {
      return (scope || document).querySelector(selector);
    },
    qsa: function (selector, scope) {
      return Array.prototype.slice.call((scope || document).querySelectorAll(selector));
    },
    // 读取 URL 查询参数
    query: function (name) {
      return new URLSearchParams(location.search).get(name) || '';
    },
    pad2: function (n) {
      return String(n).padStart(2, '0');
    },
    // 日期字符串：offset 为相对今天的天数
    dateStr: function (offset) {
      var d = new Date();
      d.setDate(d.getDate() + (offset || 0));
      return d.getFullYear() + '-' + this.pad2(d.getMonth() + 1) + '-' + this.pad2(d.getDate());
    },
    // 价格：整数不带小数，非整数保留一位
    money: function (value) {
      var n = Number(value) || 0;
      return '¥' + (n % 1 === 0 ? n.toFixed(0) : n.toFixed(1));
    },
    // 分钟转“x小时y分”
    duration: function (minutes) {
      var m = Number(minutes) || 0;
      var h = Math.floor(m / 60);
      var rest = m % 60;
      if (h <= 0) return rest + '分';
      return h + '小时' + (rest ? rest + '分' : '');
    },
    escapeHtml: function (text) {
      return String(text === undefined || text === null ? '' : text)
        .replace(/&/g, '&amp;')
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;')
        .replace(/"/g, '&quot;')
        .replace(/'/g, '&#39;');
    },
    debounce: function (fn, wait) {
      var timer = null;
      return function () {
        var args = arguments;
        var self = this;
        clearTimeout(timer);
        timer = setTimeout(function () { fn.apply(self, args); }, wait || 300);
      };
    }
  };

  /* ============ 轻提示 ============ */
  var toastTimer = null;
  function toast(message, type) {
    var el = document.getElementById('crx_toast');
    if (!el) {
      el = document.createElement('div');
      el.id = 'crx_toast';
      el.className = 'crx_toast';
      document.body.appendChild(el);
    }
    el.className = 'crx_toast' + (type ? ' crx_toast_' + type : '');
    el.textContent = message;
    // 触发过渡
    void el.offsetWidth;
    el.classList.add('crx_show');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(function () { el.classList.remove('crx_show'); }, 2400);
  }

  /* ============ 页头登录态 ============ */
  function initHeaderUser() {
    var box = document.getElementById('crx_header_user');
    if (!box) return;
    var token = global.CrxApi ? CrxApi.getToken() : '';
    if (!token) return;

    CrxApi.profile().then(function (user) {
      var crx_admin_entry = user.role === 'admin'
        ? '<a href="admin/index.html" class="crx_btn crx_btn_primary crx_btn_sm crx_header_admin">后台管理</a>'
        : '';
      box.innerHTML =
        '<span><i class="crx_icon crx_icon_person"></i> ' + CrxUtil.escapeHtml(user.nickname) + '</span>' +
        crx_admin_entry +
        '<a href="profile.html" class="crx_btn crx_btn_ghost crx_btn_sm">个人中心</a>' +
        '<a href="javascript:;" class="crx_btn crx_btn_ghost crx_btn_sm" id="crx_logout">退出</a>';
      var out = document.getElementById('crx_logout');
      if (out) {
        out.addEventListener('click', function () {
          CrxApi.logout();
          location.href = 'index.html';
        });
      }
    }).catch(function () {
      // token 失效：保持未登录展示
      box.innerHTML =
        '<a href="login.html" class="crx_btn crx_btn_ghost crx_btn_sm">登录</a>' +
        '<a href="register.html" class="crx_btn crx_btn_ghost crx_btn_sm">注册</a>';
    });
  }

  /* ============ 返回顶部 ============ */
  function initBackTop() {
    var btn = document.getElementById('crx_back_top');
    if (!btn) return;
    window.addEventListener('scroll', function () {
      btn.classList.toggle('crx_show', window.pageYOffset > 400);
    });
    btn.addEventListener('click', function () {
      window.scrollTo({ top: 0, behavior: 'smooth' });
    });
  }

  /* ============ AI 助手悬浮入口 ============ */
  function initAiFab() {
    if (/assistant\.html$/i.test(location.pathname)) return;
    if (document.querySelector('.crx_ai_fab')) return;
    var a = document.createElement('a');
    a.className = 'crx_ai_fab';
    a.href = 'assistant.html';
    a.setAttribute('aria-label', 'AI 行程助手');
    a.innerHTML =
      '<span class="crx_ai_fab_text">AI</span>' +
      '<span class="crx_ai_fab_sub">助手</span>' +
      '<span class="crx_ai_fab_label">AI 行程助手 · 一句话查票</span>';
    document.body.appendChild(a);
  }

  /* ============ 初始化 ============ */
  function init() {
    initHeaderUser();
    initBackTop();
    initAiFab();
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }

  global.CrxCommon = { util: CrxUtil, toast: toast };
})(window);
