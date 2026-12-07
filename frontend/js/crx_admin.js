/*
  姓名：【caorunxian】 | 学号：【24001010213】 |
  时间：2026-12-07 | 大模型：DeepSeek-V4.1-Flash

  后台公共层：登录 / 管理员守卫、侧栏高亮、分页渲染、模态框、确认框、订单状态徽标
  依赖：crx-api.js、crx-common.js（需先引入）
  用法：CrxAdmin.init(function (user) { ... });
*/
(function (global) {
  'use strict';

  var crx_util = global.CrxCommon.util;
  var crx_esc = crx_util.escapeHtml;

  function crx_by_id(crx_id) {
    return document.getElementById(crx_id);
  }

  /* ============ 侧栏高亮 ============ */
  function crx_mark_menu() {
    var crx_file = location.pathname.split('/').pop() || 'index.html';
    var crx_links = document.querySelectorAll('.crx_admin_menu a[data-crx-nav]');
    for (var crx_i = 0; crx_i < crx_links.length; crx_i++) {
      var crx_href = (crx_links[crx_i].getAttribute('href') || '').split('/').pop();
      if (crx_href === crx_file) crx_links[crx_i].classList.add('crx_active');
    }
  }

  /* ============ 顶部条用户信息 ============ */
  function crx_fill_user(crx_user) {
    var crx_box = crx_by_id('crx_admin_user');
    if (!crx_box) return;
    var crx_name = (crx_user && (crx_user.nickname || crx_user.username)) || '';
    crx_box.innerHTML = crx_esc(crx_name) +
      '<span class="crx_admin_topbar_role">' + (crx_user && crx_user.role === 'admin' ? '管理员' : '普通用户') + '</span>';
  }

  /* ============ 403 面板 ============ */
  function crx_show_403(crx_title, crx_message) {
    var crx_content = document.querySelector('[data-crx-admin-content]');
    if (crx_content) crx_content.classList.add('crx_hide');
    var crx_box = crx_by_id('crx_admin_403');
    if (!crx_box) return;
    crx_box.classList.remove('crx_hide');
    crx_box.innerHTML =
      '<div class="crx_403_icon"><i class="crx_icon crx_icon_shield"></i></div>' +
      '<h2 class="crx_403_title">' + crx_esc(crx_title || '无管理员权限') + '</h2>' +
      '<p class="crx_403_text">' + crx_esc(crx_message || '当前账号不是管理员，无法访问后台管理功能。') + '</p>' +
      '<div class="crx_403_actions">' +
        '<a class="crx_btn crx_btn_plain" href="../index.html">返回首页</a>' +
        '<button type="button" class="crx_btn crx_btn_ghost" id="crx_admin_403_logout">退出登录</button>' +
      '</div>';
    var crx_out = crx_by_id('crx_admin_403_logout');
    if (crx_out) {
      crx_out.addEventListener('click', function () {
        CrxApi.logout();
        location.href = '../login.html';
      });
    }
  }

  /* ============ 退出登录 ============ */
  function crx_bind_logout() {
    var crx_out = crx_by_id('crx_admin_logout');
    if (!crx_out) return;
    crx_out.addEventListener('click', function (crx_e) {
      crx_e.preventDefault();
      CrxApi.logout();
      location.href = '../login.html';
    });
  }

  /* ============ 初始化：登录 / 角色守卫 ============ */
  function crx_init(crx_on_ready) {
    crx_mark_menu();
    crx_bind_logout();

    if (!CrxApi.getToken()) {
      location.replace('../login.html?redirect=' + encodeURIComponent(location.pathname + location.search));
      return;
    }

    CrxApi.profile().then(function (crx_user) {
      console.log('[后台] 当前登录用户', crx_user);
      if (!crx_user || crx_user.role !== 'admin') {
        crx_show_403('无管理员权限', '当前账号不是管理员，无法访问后台管理功能。');
        return;
      }
      crx_fill_user(crx_user);
      if (typeof crx_on_ready === 'function') crx_on_ready(crx_user);
    }).catch(function (crx_err) {
      console.error('[后台] 身份校验失败', crx_err);
      if (crx_err && crx_err.code === 401) return; // 401 已由 CrxApi 统一跳转登录
      crx_show_403('身份校验失败', (crx_err && crx_err.message) || '请稍后重试或重新登录。');
    });
  }

  /* ============ 分页 ============ */
  function crx_pager(crx_container, crx_page, crx_size, crx_total, crx_on_page) {
    var crx_box = typeof crx_container === 'string' ? crx_by_id(crx_container) : crx_container;
    if (!crx_box) return;
    var crx_count = Number(crx_total) || 0;
    if (crx_count <= 0) {
      crx_box.innerHTML = '';
      return;
    }
    var crx_pages = Math.max(1, Math.ceil(crx_count / (Number(crx_size) || 10)));
    var crx_current = Math.min(Math.max(1, Number(crx_page) || 1), crx_pages);
    crx_box.innerHTML =
      '<div class="crx_pager crx_admin_pager">' +
        '<span class="crx_pager_info">共 ' + crx_count + ' 条 · 第 ' + crx_current + '/' + crx_pages + ' 页</span>' +
        '<button type="button" data-crx-page="' + (crx_current - 1) + '"' + (crx_current <= 1 ? ' disabled' : '') + '>上一页</button>' +
        '<button type="button" data-crx-page="' + (crx_current + 1) + '"' + (crx_current >= crx_pages ? ' disabled' : '') + '>下一页</button>' +
      '</div>';
    var crx_btns = crx_box.querySelectorAll('button[data-crx-page]');
    for (var crx_i = 0; crx_i < crx_btns.length; crx_i++) {
      crx_btns[crx_i].addEventListener('click', function () {
        if (this.disabled) return;
        var crx_target = Number(this.getAttribute('data-crx-page'));
        if (typeof crx_on_page === 'function') crx_on_page(crx_target);
      });
    }
  }

  /* ============ 模态框 ============ */
  function crx_close_mask(crx_mask) {
    if (!crx_mask) return;
    if (crx_mask.crx_key_handler) {
      document.removeEventListener('keydown', crx_mask.crx_key_handler);
      crx_mask.crx_key_handler = null;
    }
    crx_mask.classList.remove('crx_show');
    setTimeout(function () {
      if (crx_mask.parentNode) crx_mask.parentNode.removeChild(crx_mask);
    }, 180);
  }

  function crx_modal(crx_opt) {
    var crx_open_opt = crx_opt || {};
    var crx_mask = document.createElement('div');
    crx_mask.className = 'crx_modal_mask';
    crx_mask.innerHTML =
      '<div class="crx_modal" role="dialog" aria-modal="true">' +
        '<div class="crx_modal_head">' +
          '<h3 class="crx_modal_title">' + crx_esc(crx_open_opt.title || '编辑') + '</h3>' +
          '<button type="button" class="crx_modal_close" data-crx-modal-close aria-label="关闭"><i class="crx_icon crx_icon_close"></i></button>' +
        '</div>' +
        '<div class="crx_modal_body"><form class="crx_modal_form" novalidate autocomplete="off">' + (crx_open_opt.body || '') + '</form></div>' +
        '<div class="crx_modal_foot">' +
          '<button type="button" class="crx_btn crx_btn_plain" data-crx-modal-close>取消</button>' +
          '<button type="button" class="crx_btn crx_btn_accent" data-crx-modal-submit>' + crx_esc(crx_open_opt.submitText || '保存') + '</button>' +
        '</div>' +
      '</div>';
    document.body.appendChild(crx_mask);
    void crx_mask.offsetWidth;
    crx_mask.classList.add('crx_show');

    var crx_form = crx_mask.querySelector('.crx_modal_form');
    var crx_submit = crx_mask.querySelector('[data-crx-modal-submit]');
    var crx_busy = false;
    var crx_close = function () { crx_close_mask(crx_mask); };

    var crx_close_btns = crx_mask.querySelectorAll('[data-crx-modal-close]');
    for (var crx_i = 0; crx_i < crx_close_btns.length; crx_i++) {
      crx_close_btns[crx_i].addEventListener('click', crx_close);
    }

    crx_mask.addEventListener('mousedown', function (crx_e) {
      if (crx_e.target === crx_mask) crx_close();
    });

    var crx_key_handler = function (crx_e) {
      if (crx_e.key === 'Escape') crx_close();
    };
    document.addEventListener('keydown', crx_key_handler);
    crx_mask.crx_key_handler = crx_key_handler;

    crx_submit.addEventListener('click', function () {
      if (crx_busy) return;
      var crx_old_text = crx_submit.textContent;
      if (typeof crx_open_opt.onSubmit !== 'function') {
        crx_close();
        return;
      }
      crx_busy = true;
      crx_submit.disabled = true;
      crx_submit.textContent = '提交中…';
      Promise.resolve(crx_open_opt.onSubmit(crx_form)).then(function () {
        crx_busy = false;
        crx_close();
      }).catch(function (crx_err) {
        crx_busy = false;
        crx_submit.disabled = false;
        crx_submit.textContent = crx_old_text;
        if (crx_err) console.error('[后台] 表单提交失败', crx_err);
      });
    });

    crx_form.addEventListener('keydown', function (crx_e) {
      if (crx_e.key === 'Enter' && crx_e.target.tagName !== 'TEXTAREA') {
        crx_e.preventDefault();
        crx_submit.click();
      }
    });

    return { close: crx_close, form: crx_form };
  }

  /* ============ 确认框 ============ */
  function crx_confirm(crx_message) {
    return new Promise(function (crx_resolve) {
      var crx_mask = document.createElement('div');
      crx_mask.className = 'crx_modal_mask';
      crx_mask.innerHTML =
        '<div class="crx_modal crx_confirm" role="alertdialog" aria-modal="true">' +
          '<div class="crx_modal_head">' +
            '<h3 class="crx_modal_title">操作确认</h3>' +
            '<button type="button" class="crx_modal_close" data-crx-confirm-no aria-label="关闭"><i class="crx_icon crx_icon_close"></i></button>' +
          '</div>' +
          '<div class="crx_modal_body"><p class="crx_confirm_text">' + crx_esc(crx_message || '确定执行该操作吗？') + '</p></div>' +
          '<div class="crx_modal_foot">' +
            '<button type="button" class="crx_btn crx_btn_plain" data-crx-confirm-no>取消</button>' +
            '<button type="button" class="crx_btn crx_btn_danger" data-crx-confirm-yes>确定</button>' +
          '</div>' +
        '</div>';
      document.body.appendChild(crx_mask);
      void crx_mask.offsetWidth;
      crx_mask.classList.add('crx_show');

      var crx_done = false;
      var crx_finish = function (crx_result) {
        if (crx_done) return;
        crx_done = true;
        crx_close_mask(crx_mask);
        crx_resolve(crx_result);
      };
      var crx_key_handler = function (crx_e) {
        if (crx_e.key === 'Escape') crx_finish(false);
      };
      document.addEventListener('keydown', crx_key_handler);
      crx_mask.crx_key_handler = crx_key_handler;

      crx_mask.querySelector('[data-crx-confirm-yes]').addEventListener('click', function () {
        crx_finish(true);
      });
      var crx_no_btns = crx_mask.querySelectorAll('[data-crx-confirm-no]');
      for (var crx_i = 0; crx_i < crx_no_btns.length; crx_i++) {
        crx_no_btns[crx_i].addEventListener('click', function () {
          crx_finish(false);
        });
      }
      crx_mask.addEventListener('click', function (crx_e) {
        if (crx_e.target === crx_mask) crx_finish(false);
      });
    });
  }

  /* ============ 订单状态徽标 ============ */
  function crx_tag(crx_status) {
    var crx_s = Number(crx_status);
    if (crx_s === 0) return '<span class="crx_tag crx_tag_warning">待支付</span>';
    if (crx_s === 1) return '<span class="crx_tag crx_tag_success">已支付</span>';
    if (crx_s === 2) return '<span class="crx_tag crx_tag_gray">已取消</span>';
    return '<span class="crx_tag crx_tag_gray">未知</span>';
  }

  global.CrxAdmin = {
    init: crx_init,
    pager: crx_pager,
    modal: crx_modal,
    confirm: crx_confirm,
    tag: crx_tag,
    esc: crx_esc,
    util: crx_util
  };
})(window);
