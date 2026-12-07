/*
  姓名：【caorunxian】 | 学号：【24001010213】 |
  时间：2026-12-07 | 大模型：DeepSeek-V4.1-Flash

  个人中心脚本：用户信息、我的订单（筛选/分页/取消）、常用联系人、偏好设置
  依赖：crx-api.js、crx-common.js（需先引入）
*/
(function () {
  'use strict';

  // 未登录直接跳转登录页
  if (!CrxApi.getToken()) {
    location.replace('login.html?redirect=' + encodeURIComponent('profile.html'));
    return;
  }

  var crx_util = window.CrxCommon.util;
  var crx_esc = crx_util.escapeHtml;

  var CRX_ORDER_SIZE = 5;
  var CRX_PREF_KEY = 'crx_pref';

  var crx_status = '';
  var crx_page = 1;
  var crx_total = 0;
  var crx_order_busy = false;
  var crx_contacts_loaded = false;

  var crx_order_list = document.getElementById('crx_order_list');
  var crx_order_pager = document.getElementById('crx_order_pager');
  var crx_order_filters = document.getElementById('crx_order_filters');
  var crx_contact_list = document.getElementById('crx_contact_list');
  var crx_tabs = document.querySelectorAll('.crx_profile_tab');
  var crx_panels = {
    orders: document.getElementById('crx_profile_panel_orders'),
    contacts: document.getElementById('crx_profile_panel_contacts'),
    pref: document.getElementById('crx_profile_panel_pref')
  };

  /* ============ 订单：状态与渲染 ============ */
  function crx_status_meta(status) {
    var s = Number(status);
    if (s === 0) return { text: '待支付', cls: 'crx_tag_warning' };
    if (s === 1) return { text: '已支付', cls: 'crx_tag_success' };
    if (s === 2) return { text: '已取消', cls: 'crx_tag_gray' };
    return { text: '未知状态', cls: 'crx_tag_gray' };
  }

  function crx_render_order(order) {
    var meta = crx_status_meta(order.status);
    var cancel = Number(order.status) === 0
      ? '<button type="button" class="crx_btn crx_btn_plain crx_btn_sm" data-crx-cancel="' +
          crx_esc(order.id) + '">取消订单</button>'
      : '';
    return '<article class="crx_order_item">' +
        '<div class="crx_order_head">' +
          '<span class="crx_order_no">订单号：' + crx_esc(order.orderNo) + '</span>' +
          '<span class="crx_tag ' + meta.cls + '">' + meta.text + '</span>' +
        '</div>' +
        '<div class="crx_order_body">' +
          '<div class="crx_order_field">' +
            '<span>车次</span>' +
            '<strong><i class="crx_icon crx_icon_train"></i>' + crx_esc(order.trainNo) + '</strong>' +
          '</div>' +
          '<div class="crx_order_field crx_order_route">' +
            '<span>行程</span>' +
            '<strong>' + crx_esc(order.fromName) +
              '<i class="crx_icon crx_icon_arrow_right"></i>' + crx_esc(order.toName) + '</strong>' +
          '</div>' +
          '<div class="crx_order_field">' +
            '<span>乘车日期</span><strong>' + crx_esc(order.travelDate) + '</strong>' +
          '</div>' +
          '<div class="crx_order_field">' +
            '<span>席别</span><strong>' + crx_esc(order.seatType) + '</strong>' +
          '</div>' +
          '<div class="crx_order_field">' +
            '<span>乘客</span><strong>' + crx_esc(order.passengerName) + '</strong>' +
          '</div>' +
          '<div class="crx_order_field">' +
            '<span>下单时间</span><strong class="crx_order_time">' + crx_esc(order.createdAt) + '</strong>' +
          '</div>' +
        '</div>' +
        '<div class="crx_order_foot">' +
          '<span class="crx_order_amount">金额 <strong>' + crx_util.money(order.amount) + '</strong></span>' +
          cancel +
        '</div>' +
      '</article>';
  }

  function crx_render_pager() {
    if (!crx_order_pager) return;
    if (crx_total <= 0) {
      crx_order_pager.innerHTML = '';
      return;
    }
    var pages = Math.max(1, Math.ceil(crx_total / CRX_ORDER_SIZE));
    crx_order_pager.innerHTML = '<div class="crx_pager">' +
      '<button type="button" id="crx_orders_prev"' + (crx_page <= 1 ? ' disabled' : '') + '>上一页</button>' +
      '<span class="crx_pager_info">第 ' + crx_page + ' / ' + pages + ' 页 · 共 ' + crx_total + ' 条</span>' +
      '<button type="button" id="crx_orders_next"' + (crx_page >= pages ? ' disabled' : '') + '>下一页</button>' +
      '</div>';

    var prev = document.getElementById('crx_orders_prev');
    var next = document.getElementById('crx_orders_next');
    if (prev) {
      prev.addEventListener('click', function () {
        if (crx_page <= 1) return;
        crx_page -= 1;
        crx_load_orders();
      });
    }
    if (next) {
      next.addEventListener('click', function () {
        if (crx_page >= pages) return;
        crx_page += 1;
        crx_load_orders();
      });
    }
  }

  function crx_empty_orders(title, tip) {
    return '<div class="crx_empty crx_profile_empty">' +
        '<i class="crx_icon crx_icon_ticket"></i>' +
        '<p class="crx_empty_title">' + crx_esc(title) + '</p>' +
        '<p class="crx_empty_tip">' + crx_esc(tip) + '</p>' +
        '<a class="crx_btn crx_btn_ghost" href="list.html">去订票</a>' +
      '</div>';
  }

  function crx_load_orders() {
    if (!crx_order_list || crx_order_busy) return;
    crx_order_busy = true;
    crx_order_list.innerHTML = '<div class="crx_loading">订单加载中…</div>';
    if (crx_order_pager) crx_order_pager.innerHTML = '';

    CrxApi.orderList({ status: crx_status, page: crx_page, size: CRX_ORDER_SIZE }).then(function (data) {
      crx_order_busy = false;
      crx_total = Number(data.total) || 0;
      var list = data.list || [];
      console.log('[个人中心] 订单列表', data);

      if (!list.length) {
        if (crx_total > 0 && crx_page > 1) {
          crx_page = Math.max(1, Math.ceil(crx_total / CRX_ORDER_SIZE));
          crx_load_orders();
          return;
        }
        crx_order_list.innerHTML = crx_empty_orders('暂无相关订单', '换个状态看看，或去车票列表预订一张');
        if (crx_order_pager) crx_order_pager.innerHTML = '';
        return;
      }

      crx_order_list.innerHTML = list.map(crx_render_order).join('');
      crx_render_pager();
    }).catch(function (err) {
      crx_order_busy = false;
      console.error('[个人中心] 订单加载失败', err);
      crx_order_list.innerHTML = '<div class="crx_empty crx_profile_empty">' +
          '<i class="crx_icon crx_icon_error"></i>' +
          '<p class="crx_empty_title">订单加载失败</p>' +
          '<p class="crx_empty_tip">' + crx_esc(err.message || '请稍后重试') + '</p>' +
          '<button type="button" class="crx_btn crx_btn_ghost" data-crx-retry-orders="1">重新加载</button>' +
        '</div>';
      if (crx_order_pager) crx_order_pager.innerHTML = '';
    });
  }

  /* ============ 联系人 ============ */
  function crx_render_contact(contact) {
    return '<article class="crx_contact_item">' +
        '<div class="crx_contact_avatar"><i class="crx_icon crx_icon_person"></i></div>' +
        '<div class="crx_contact_main">' +
          '<strong>' + crx_esc(contact.name) + '</strong>' +
          '<small>' + crx_esc(contact.idCard || '证件信息缺失') + '</small>' +
        '</div>' +
        '<div class="crx_contact_last">' +
          '最近乘车 <span class="crx_tag">' + crx_esc(contact.trainNo) + '</span>' +
          '<span class="crx_contact_date">' + crx_esc(contact.travelDate) + '</span>' +
        '</div>' +
      '</article>';
  }

  function crx_load_contacts() {
    if (!crx_contact_list) return;
    crx_contact_list.innerHTML = '<div class="crx_loading">联系人加载中…</div>';

    CrxApi.orderList({ status: '', page: 1, size: 100 }).then(function (data) {
      crx_contacts_loaded = true;
      var list = data.list || [];
      var seen = {};
      var contacts = [];

      list.forEach(function (order) {
        if (!order.passengerName) return;
        var key = order.passengerName + '|' + (order.idCardMasked || '');
        if (seen[key]) return;
        seen[key] = true;
        contacts.push({
          name: order.passengerName,
          idCard: order.idCardMasked,
          trainNo: order.trainNo,
          travelDate: order.travelDate
        });
      });

      console.log('[个人中心] 常用联系人', contacts);

      if (!contacts.length) {
        crx_contact_list.innerHTML = '<div class="crx_empty crx_profile_empty">' +
            '<i class="crx_icon crx_icon_people"></i>' +
            '<p class="crx_empty_title">暂无常用联系人</p>' +
            '<p class="crx_empty_tip">暂无常用联系人，去订一张票吧</p>' +
            '<a class="crx_btn crx_btn_ghost" href="list.html">去订票</a>' +
          '</div>';
        return;
      }

      crx_contact_list.innerHTML = '<div class="crx_contact_list">' +
        contacts.map(crx_render_contact).join('') + '</div>';
    }).catch(function (err) {
      console.error('[个人中心] 联系人加载失败', err);
      crx_contact_list.innerHTML = '<div class="crx_empty crx_profile_empty">' +
          '<i class="crx_icon crx_icon_error"></i>' +
          '<p class="crx_empty_title">联系人加载失败</p>' +
          '<p class="crx_empty_tip">' + crx_esc(err.message || '请稍后重试') + '</p>' +
          '<button type="button" class="crx_btn crx_btn_ghost" data-crx-retry-contacts="1">重新加载</button>' +
        '</div>';
    });
  }

  /* ============ 偏好设置 ============ */
  var crx_pref_form = document.getElementById('crx_pref_form');
  var crx_pref_seat = document.getElementById('crx_pref_seat');
  var crx_pref_from = document.getElementById('crx_pref_from');
  var crx_pref_to = document.getElementById('crx_pref_to');

  function crx_fill_pref() {
    var pref = {};
    try {
      pref = JSON.parse(localStorage.getItem(CRX_PREF_KEY) || '{}') || {};
    } catch (err) {
      console.error('[个人中心] 偏好读取失败', err);
      pref = {};
    }
    if (crx_pref_seat) crx_pref_seat.value = pref.seatType === '一等座' ? '一等座' : '二等座';
    if (crx_pref_from) crx_pref_from.value = pref.fromStation || '';
    if (crx_pref_to) crx_pref_to.value = pref.toStation || '';
  }

  function crx_save_pref(event) {
    event.preventDefault();
    var pref = {
      seatType: crx_pref_seat ? crx_pref_seat.value : '二等座',
      fromStation: crx_pref_from ? crx_pref_from.value.trim() : '',
      toStation: crx_pref_to ? crx_pref_to.value.trim() : ''
    };
    try {
      localStorage.setItem(CRX_PREF_KEY, JSON.stringify(pref));
      console.log('[个人中心] 偏好已保存', pref);
      window.CrxCommon.toast('偏好已保存', 'success');
    } catch (err) {
      console.error('[个人中心] 偏好保存失败', err);
      window.CrxCommon.toast('偏好保存失败', 'error');
    }
  }

  function crx_clear_pref() {
    try {
      localStorage.removeItem(CRX_PREF_KEY);
    } catch (err) {
      console.error('[个人中心] 偏好清空失败', err);
      window.CrxCommon.toast('偏好清空失败', 'error');
      return;
    }
    if (crx_pref_seat) crx_pref_seat.value = '二等座';
    if (crx_pref_from) crx_pref_from.value = '';
    if (crx_pref_to) crx_pref_to.value = '';
    console.log('[个人中心] 偏好已清空');
    window.CrxCommon.toast('偏好已清空', 'success');
  }

  /* ============ 用户信息 ============ */
  function crx_load_profile() {
    CrxApi.profile().then(function (user) {
      console.log('[个人中心] 用户信息', user);
      var nick = document.getElementById('crx_profile_nick');
      var username = document.getElementById('crx_profile_username');
      var role = document.getElementById('crx_profile_role');
      var count = document.getElementById('crx_profile_order_count');

      if (nick) nick.textContent = user.nickname || user.username;
      if (username) username.textContent = '账号：' + user.username;
      if (role) {
        role.textContent = user.role === 'admin' ? '管理员' : '普通用户';
        role.className = user.role === 'admin' ? 'crx_tag' : 'crx_tag crx_tag_gray';
      }
      if (count) count.textContent = String(Number(user.orderCount) || 0);
    }).catch(function (err) {
      console.error('[个人中心] 用户信息加载失败', err);
      var nick = document.getElementById('crx_profile_nick');
      if (nick) nick.textContent = '加载失败';
    });
  }

  /* ============ 事件绑定 ============ */
  function crx_bind_tabs() {
    Array.prototype.forEach.call(crx_tabs, function (tab) {
      tab.addEventListener('click', function () {
        var target = tab.getAttribute('data-crx-profile-tab');
        Array.prototype.forEach.call(crx_tabs, function (item) {
          item.classList.toggle('crx_active', item === tab);
        });
        Object.keys(crx_panels).forEach(function (key) {
          if (crx_panels[key]) crx_panels[key].classList.toggle('crx_hide', key !== target);
        });
        if (target === 'contacts' && !crx_contacts_loaded) crx_load_contacts();
      });
    });
  }

  function crx_bind_orders() {
    if (crx_order_filters) {
      crx_order_filters.addEventListener('click', function (event) {
        var btn = event.target.closest ? event.target.closest('[data-crx-status]') : null;
        if (!btn) return;
        crx_status = btn.getAttribute('data-crx-status') || '';
        Array.prototype.forEach.call(
          crx_order_filters.querySelectorAll('.crx_profile_filter_btn'),
          function (item) { item.classList.toggle('crx_active', item === btn); }
        );
        crx_page = 1;
        crx_load_orders();
      });
    }

    if (crx_order_list) {
      crx_order_list.addEventListener('click', function (event) {
        var retry = event.target.closest ? event.target.closest('[data-crx-retry-orders]') : null;
        if (retry) {
          crx_load_orders();
          return;
        }

        var btn = event.target.closest ? event.target.closest('[data-crx-cancel]') : null;
        if (!btn) return;
        var id = btn.getAttribute('data-crx-cancel');
        if (!id) return;
        if (!window.confirm('确定要取消该订单吗？取消后余票将回补。')) return;

        btn.disabled = true;
        btn.textContent = '取消中…';
        CrxApi.orderCancel(id).then(function (data) {
          console.log('[个人中心] 订单已取消', data);
          window.CrxCommon.toast('订单已取消', 'success');
          crx_load_orders();
        }).catch(function (err) {
          console.error('[个人中心] 取消订单失败', err);
          window.CrxCommon.toast(err.message || '取消订单失败', 'error');
          btn.disabled = false;
          btn.textContent = '取消订单';
        });
      });
    }

    if (crx_contact_list) {
      crx_contact_list.addEventListener('click', function (event) {
        var retry = event.target.closest ? event.target.closest('[data-crx-retry-contacts]') : null;
        if (retry) crx_load_contacts();
      });
    }
  }

  function crx_bind_misc() {
    var logout = document.getElementById('crx_profile_logout');
    if (logout) {
      logout.addEventListener('click', function () {
        CrxApi.logout();
        location.href = 'index.html';
      });
    }

    if (crx_pref_form) crx_pref_form.addEventListener('submit', crx_save_pref);
    var clear = document.getElementById('crx_pref_clear');
    if (clear) clear.addEventListener('click', crx_clear_pref);
  }

  /* ============ 初始化 ============ */
  crx_bind_tabs();
  crx_bind_orders();
  crx_bind_misc();
  crx_fill_pref();
  crx_load_profile();
  crx_load_orders();
})();
