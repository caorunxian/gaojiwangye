/*
  姓名：【caorunxian】 | 学号：【24001010213】 |
  时间：2026-12-07 | 大模型：DeepSeek-V4.1-Flash

  首页脚本：查询表单、站点联想、最近搜索、三栏公告、返回顶部
  依赖：crx-api.js、crx-common.js（需先引入）
*/
(function () {
  'use strict';

  var crx_util = window.CrxCommon.util;
  var crx_esc = crx_util.escapeHtml;
  var CRX_HISTORY_KEY = 'crx_search_history';

  var crx_from = document.getElementById('crx_from');
  var crx_to = document.getElementById('crx_to');
  var crx_date = document.getElementById('crx_date');
  var crx_date_back = document.getElementById('crx_date_back');
  var crx_form = document.getElementById('crx_query_form');
  var crx_swap = document.getElementById('crx_swap');
  var crx_recent_el = document.getElementById('crx_recent');

  /* ---------- 日期：默认明天，最小今天 ---------- */
  if (crx_date) {
    crx_date.min = crx_util.dateStr(0);
    crx_date.value = crx_util.dateStr(0);
  }
  var crx_date_go = document.getElementById('crx_date_go');
  if (crx_date_go) {
    crx_date_go.min = crx_util.dateStr(0);
    crx_date_go.value = crx_util.dateStr(0);
  }
  if (crx_date_back) {
    crx_date_back.min = crx_util.dateStr(0);
    crx_date_back.value = crx_util.dateStr(1);
  }
  var crx_date_transfer = document.getElementById('crx_date_transfer');
  if (crx_date_transfer) {
    crx_date_transfer.min = crx_util.dateStr(0);
    crx_date_transfer.value = crx_util.dateStr(0);
  }
  var crx_refund_start = document.getElementById('crx_refund_start');
  var crx_refund_end = document.getElementById('crx_refund_end');
  if (crx_refund_start) {
    crx_refund_start.min = crx_util.dateStr(0);
    crx_refund_start.value = crx_util.dateStr(0);
  }
  if (crx_refund_end) {
    crx_refund_end.min = crx_util.dateStr(0);
    crx_refund_end.value = crx_util.dateStr(7);
  }

  /* ---------- 日期框：仿官网自定义日历面板 ---------- */
  var crx_date_inputs = Array.prototype.slice.call(
    document.querySelectorAll('.crx_booking_ctrl input[type="date"]')
  );

  var crx_date_panel = null;
  var crx_date_active = null;
  var crx_date_view = { y: 0, m: 0 };

  function crx_fmt_date(y, m, d) {
    return y + '-' + ('0' + (m + 1)).slice(-2) + '-' + ('0' + d).slice(-2);
  }

  function crx_date_min() {
    return (crx_date_active && crx_date_active.min) || crx_util.dateStr(0);
  }

  function crx_render_panel() {
    if (!crx_date_panel) return;
    var y = crx_date_view.y;
    var m = crx_date_view.m;
    crx_date_panel.querySelector('.crx_datepanel_title').textContent = y + '年' + (m + 1) + '月';
    var first = new Date(y, m, 1).getDay();
    var days = new Date(y, m + 1, 0).getDate();
    var selected = crx_date_active ? crx_date_active.value : '';
    var today = crx_util.dateStr(0);
    var min = crx_date_min();
    var html = '';
    for (var i = 0; i < first; i++) html += '<span class="crx_datepanel_day crx_datepanel_empty"></span>';
    for (var d = 1; d <= days; d++) {
      var ds = crx_fmt_date(y, m, d);
      var cls = 'crx_datepanel_day';
      if (ds === selected) cls += ' crx_datepanel_sel';
      if (ds === today) cls += ' crx_datepanel_todayday';
      if (ds < min) cls += ' crx_datepanel_dis';
      html += '<span class="' + cls + '" data-crx-day="' + ds + '">' + d + '</span>';
    }
    crx_date_panel.querySelector('.crx_datepanel_grid').innerHTML = html;
  }

  function crx_open_panel(input) {
    crx_date_active = input;
    var base = input.value || crx_util.dateStr(0);
    crx_date_view.y = Number(base.slice(0, 4));
    crx_date_view.m = Number(base.slice(5, 7)) - 1;
    if (!crx_date_panel) {
      crx_date_panel = document.createElement('div');
      crx_date_panel.className = 'crx_datepanel';
      crx_date_panel.innerHTML =
        '<div class="crx_datepanel_hd">' +
          '<button type="button" class="crx_datepanel_nav" data-crx-month="-12" title="上一年">«</button>' +
          '<button type="button" class="crx_datepanel_nav" data-crx-month="-1" title="上一月">‹</button>' +
          '<span class="crx_datepanel_title"></span>' +
          '<button type="button" class="crx_datepanel_nav" data-crx-month="1" title="下一月">›</button>' +
          '<button type="button" class="crx_datepanel_nav" data-crx-month="12" title="下一年">»</button>' +
        '</div>' +
        '<div class="crx_datepanel_week"><span>日</span><span>一</span><span>二</span><span>三</span>' +
          '<span>四</span><span>五</span><span>六</span></div>' +
        '<div class="crx_datepanel_grid"></div>' +
        '<div class="crx_datepanel_ft"><button type="button" class="crx_datepanel_today">今天</button></div>';
      document.body.appendChild(crx_date_panel);

      crx_date_panel.addEventListener('click', function (e) {
        var nav = e.target.closest('[data-crx-month]');
        if (nav) {
          crx_date_view.m += Number(nav.getAttribute('data-crx-month'));
          var d = new Date(crx_date_view.y, crx_date_view.m, 1);
          crx_date_view.y = d.getFullYear();
          crx_date_view.m = d.getMonth();
          crx_render_panel();
          return;
        }
        var todayBtn = e.target.closest('.crx_datepanel_today');
        if (todayBtn) {
          crx_pick_date(crx_util.dateStr(0));
          return;
        }
        var day = e.target.closest('[data-crx-day]');
        if (day && !day.classList.contains('crx_datepanel_dis')) {
          crx_pick_date(day.getAttribute('data-crx-day'));
        }
      });
    }

    crx_render_panel();
    var rect = input.parentNode.getBoundingClientRect();
    crx_date_panel.style.left = (rect.left + window.pageXOffset) + 'px';
    crx_date_panel.style.top = (rect.bottom + window.pageYOffset + 4) + 'px';
    crx_date_panel.classList.add('crx_show');
  }

  function crx_close_panel() {
    if (crx_date_panel) crx_date_panel.classList.remove('crx_show');
    crx_date_active = null;
  }

  function crx_pick_date(ds) {
    if (!crx_date_active) return;
    crx_date_active.value = ds;
    var text = crx_date_active.parentNode.querySelector('.crx_date_textinput');
    if (text) text.value = ds;
    crx_date_active.dispatchEvent(new Event('input', { bubbles: true }));
    crx_date_active.dispatchEvent(new Event('change', { bubbles: true }));
    crx_close_panel();
  }

  crx_date_inputs.forEach(function (input) {
    input.classList.add('crx_date_native');
    var text = document.createElement('input');
    text.type = 'text';
    text.readOnly = true;
    text.className = 'crx_date_textinput';
    text.value = input.value || '';
    text.setAttribute('placeholder', '选择日期');
    input.parentNode.insertBefore(text, input);
    text.addEventListener('click', function () { crx_open_panel(input); });
    input.addEventListener('change', function () { text.value = input.value || ''; });
  });

  document.addEventListener('mousedown', function (e) {
    if (!crx_date_panel || !crx_date_panel.classList.contains('crx_show')) return;
    if (crx_date_panel.contains(e.target)) return;
    if (e.target.classList && e.target.classList.contains('crx_date_textinput')) return;
    if (e.target.classList && e.target.classList.contains('crx_oicon_date')) return;
    crx_close_panel();
  });
  window.addEventListener('resize', crx_close_panel);
  document.addEventListener('keydown', function (e) {
    if (e.key === 'Escape') crx_close_panel();
  });

  /* ---------- 点击日历图标打开自定义日期面板 ---------- */
  Array.prototype.forEach.call(
    document.querySelectorAll('.crx_booking_ctrl .crx_oicon_date'),
    function (icon) {
      icon.addEventListener('click', function () {
        var input = icon.parentNode.querySelector('input[type="date"]');
        if (input) crx_open_panel(input);
      });
    }
  );

  /* ---------- 最近搜索：localStorage 键 crx_search_history ---------- */
  function crx_read_history() {
    try {
      var raw = localStorage.getItem(CRX_HISTORY_KEY);
      if (!raw) return null;
      var data = JSON.parse(raw);
      if (!data || !data.from || !data.to) return null;
      return { from: String(data.from), to: String(data.to) };
    } catch (e) {
      return null;
    }
  }

  function crx_write_history(from, to) {
    try {
      localStorage.setItem(CRX_HISTORY_KEY, JSON.stringify({ from: from, to: to }));
    } catch (e) { /* 隐私模式忽略 */ }
  }

  function crx_clear_history() {
    try { localStorage.removeItem(CRX_HISTORY_KEY); } catch (e) { /* 忽略 */ }
  }

  function crx_render_history() {
    if (!crx_recent_el) return;
    var data = crx_read_history();
    if (!data) {
      crx_recent_el.innerHTML = '<span class="crx_recent_label">最近搜索：</span>' +
        '<span class="crx_recent_empty">暂无搜索历史</span>';
      crx_recent_el.classList.remove('crx_hide');
      return;
    }
    crx_recent_el.innerHTML =
      '<span class="crx_recent_label">最近搜索：</span>' +
      '<button type="button" class="crx_recent_city" data-crx-recent-use="1">' +
        crx_esc(data.from) + ' - ' + crx_esc(data.to) +
      '</button>' +
      '<button type="button" class="crx_recent_clear" data-crx-recent-clear="1" title="删除历史">' +
        '<i class="crx_icon crx_icon_close"></i>删除历史' +
      '</button>';
    crx_recent_el.classList.remove('crx_hide');
  }

  if (crx_recent_el) {
    crx_recent_el.addEventListener('click', function (e) {
      var use = e.target.closest ? e.target.closest('[data-crx-recent-use]') : null;
      if (use) {
        var data = crx_read_history();
        if (data && crx_from && crx_to) {
          crx_from.value = data.from;
          crx_to.value = data.to;
          crx_from.parentNode.classList.remove('crx_error');
          crx_to.parentNode.classList.remove('crx_error');
        }
        return;
      }
      var clear = e.target.closest ? e.target.closest('[data-crx-recent-clear]') : null;
      if (clear) {
        crx_clear_history();
        crx_render_history();
      }
    });
  }

  crx_render_history();

  /* ---------- 站点联想 ---------- */
  function crx_bind_suggest(input, box) {
    if (!input || !box) return;
    var crx_seq = 0;

    function crx_close_suggest() {
      box.classList.remove('crx_show');
      box.innerHTML = '';
    }

    var crx_search = crx_util.debounce(function (kw) {
      var seq = ++crx_seq;
      CrxApi.stationList(kw).then(function (data) {
        if (seq !== crx_seq) return; // 只渲染最后一次请求结果
        var list = (data && data.list) || [];
        if (!list.length) {
          box.innerHTML = '<div class="crx_suggest_empty">未找到匹配站点</div>';
          box.classList.add('crx_show');
          return;
        }
        box.innerHTML = list.map(function (item) {
          return '<button type="button" class="crx_suggest_item" data-crx-station="' + crx_esc(item.name) + '">' +
            '<span>' + crx_esc(item.name) + '</span>' +
            '<span class="crx_suggest_city">' + crx_esc(item.city) + '</span>' +
            '</button>';
        }).join('');
        box.classList.add('crx_show');
      }).catch(function (err) {
        console.error('[首页] 站点联想失败', err);
        crx_close_suggest();
      });
    }, 300);

    input.addEventListener('input', function () {
      input.classList.remove('crx_error');
      input.parentNode.classList.remove('crx_error');
      var kw = input.value.trim();
      if (!kw) {
        crx_seq++; // 让进行中的请求结果失效
        crx_close_suggest();
        return;
      }
      crx_search(kw);
    });

    // 失焦延迟关闭，保证点击下拉项可以被捕获
    input.addEventListener('blur', function () {
      setTimeout(crx_close_suggest, 160);
    });

    box.addEventListener('mousedown', function (e) {
      var btn = e.target.closest ? e.target.closest('[data-crx-station]') : null;
      if (!btn) return;
      e.preventDefault(); // 阻止输入框失焦，避免下拉提前关闭
      input.value = btn.getAttribute('data-crx-station');
      input.parentNode.classList.remove('crx_error');
      crx_close_suggest();
    });
  }

  crx_bind_suggest(crx_from, document.getElementById('crx_from_suggest'));
  crx_bind_suggest(crx_to, document.getElementById('crx_to_suggest'));

  /* ---------- 交换出发地 / 到达地 ---------- */
  if (crx_swap) {
    crx_swap.addEventListener('click', function () {
      var crx_tmp = crx_from.value;
      crx_from.value = crx_to.value;
      crx_to.value = crx_tmp;
      crx_from.parentNode.classList.remove('crx_error');
      crx_to.parentNode.classList.remove('crx_error');
    });
  }

  /* ---------- 单程 / 往返 / 中转换乘 / 退改签 ---------- */
  var crx_trip_btns = crx_util.qsa('[data-crx-trip]');
  var crx_trip_forms = crx_util.qsa('[data-crx-trip-form]');

  function crx_show_trip(key) {
    crx_trip_btns.forEach(function (item) {
      item.classList.toggle('crx_active', item.getAttribute('data-crx-trip') === key);
    });
    crx_trip_forms.forEach(function (form) {
      form.classList.toggle('crx_hide', form.getAttribute('data-crx-trip-form') !== key);
    });
    if (crx_recent_el) {
      if (key === 'single') {
        crx_render_history();
      } else {
        crx_recent_el.classList.add('crx_hide');
      }
    }
  }

  crx_trip_btns.forEach(function (btn) {
    btn.addEventListener('click', function () {
      crx_show_trip(btn.getAttribute('data-crx-trip'));
    });
  });

  /* ---------- 往返查询 ---------- */
  var crx_round_form = document.querySelector('[data-crx-trip-form="round"]');
  if (crx_round_form) {
    crx_round_form.addEventListener('submit', function (e) {
      e.preventDefault();
      var fromEl = document.getElementById('crx_from_round');
      var toEl = document.getElementById('crx_to_round');
      var from = fromEl.value.trim();
      var to = toEl.value.trim();
      var go = crx_date_go ? crx_date_go.value : '';
      var back = crx_date_back ? crx_date_back.value : '';

      if (!from) return crx_query_fail(fromEl, '请输入出发地');
      if (!to) return crx_query_fail(toEl, '请输入到达地');
      if (from === to) return crx_query_fail(toEl, '出发地与到达地不能相同');
      if (!go) return crx_query_fail(crx_date_go, '请选择出发日期');
      if (!back) return crx_query_fail(crx_date_back, '请选择返程日期');

      crx_write_history(from, to);
      location.href = 'list.html?from=' + encodeURIComponent(from) +
        '&to=' + encodeURIComponent(to) + '&date=' + go + '&back=' + back;
    });
  }

  /* ---------- 中转换乘查询 ---------- */
  var crx_transfer_form = document.querySelector('[data-crx-trip-form="transfer"]');
  if (crx_transfer_form) {
    crx_transfer_form.addEventListener('submit', function (e) {
      e.preventDefault();
      var fromEl = document.getElementById('crx_from_transfer');
      var toEl = document.getElementById('crx_to_transfer');
      var from = fromEl.value.trim();
      var to = toEl.value.trim();
      var date = crx_date_transfer ? crx_date_transfer.value : '';

      if (!from) return crx_query_fail(fromEl, '请输入出发地');
      if (!to) return crx_query_fail(toEl, '请输入到达地');
      if (from === to) return crx_query_fail(toEl, '出发地与到达地不能相同');
      if (!date) return crx_query_fail(crx_date_transfer, '请选择乘车日期');

      crx_write_history(from, to);
      location.href = 'transfer.html?from=' + encodeURIComponent(from) +
        '&to=' + encodeURIComponent(to) + '&date=' + date;
    });
  }

  /* ---------- 退改签查询 ---------- */
  var crx_refund_form = document.querySelector('[data-crx-trip-form="refund"]');
  if (crx_refund_form) {
    crx_refund_form.addEventListener('submit', function (e) {
      e.preventDefault();
      var start = crx_refund_start ? crx_refund_start.value : '';
      var end = crx_refund_end ? crx_refund_end.value : '';
      var codeEl = document.getElementById('crx_refund_code');
      var typeEl = crx_refund_form.querySelector('input[name="crx_refund_type"]:checked');

      if (!start) return crx_query_fail(crx_refund_start, '请选择开始日期');
      if (!end) return crx_query_fail(crx_refund_end, '请选择结束日期');
      if (start > end) return crx_query_fail(crx_refund_end, '结束日期不能早于开始日期');

      console.log('[首页] 退改签查询', {
        type: typeEl ? typeEl.value : 'order',
        start: start,
        end: end,
        keyword: codeEl ? codeEl.value.trim() : ''
      });
      CrxCommon.toast('退改签查询为模拟功能，请以车站窗口为准');
    });
  }

  /* ---------- 交换出发地 / 到达地（往返、中转换乘） ---------- */
  function crx_bind_swap(btnId, fromId, toId) {
    var btn = document.getElementById(btnId);
    if (!btn) return;
    btn.addEventListener('click', function () {
      var a = document.getElementById(fromId);
      var b = document.getElementById(toId);
      if (!a || !b) return;
      var tmp = a.value;
      a.value = b.value;
      b.value = tmp;
      a.parentNode.classList.remove('crx_error');
      b.parentNode.classList.remove('crx_error');
    });
  }
  crx_bind_swap('crx_swap_round', 'crx_from_round', 'crx_to_round');
  crx_bind_swap('crx_swap_transfer', 'crx_from_transfer', 'crx_to_transfer');

  /* ---------- 左侧标签：车票 / 常用查询 / 订餐 ---------- */
  var crx_query_tabs = crx_util.qsa('[data-crx-query-tab]');
  var crx_booking_panes = crx_util.qsa('[data-crx-pane]');

  function crx_switch_pane(key) {
    crx_booking_panes.forEach(function (pane) {
      pane.classList.toggle('crx_hide', pane.getAttribute('data-crx-pane') !== key);
    });
  }

  crx_query_tabs.forEach(function (tab) {
    tab.addEventListener('click', function () {
      crx_query_tabs.forEach(function (item) {
        item.classList.toggle('crx_active', item === tab);
      });
      var key = tab.getAttribute('data-crx-query-tab');
      crx_switch_pane(key);
      if (key === 'meal') crx_render_meal_orders();
      console.log('[首页] 查询卡切换到「' + tab.textContent.trim() + '」');
    });
  });

  /* ---------- 查询提交校验 ---------- */
  if (crx_form) {
    crx_form.addEventListener('submit', function (e) {
      e.preventDefault();
      var from = crx_from.value.trim();
      var to = crx_to.value.trim();
      var date = crx_date.value;

      function crx_fail(input, message) {
        if (input) {
          input.parentNode.classList.add('crx_error');
          input.focus();
        }
        CrxCommon.toast(message, 'error');
      }

      if (!from) return crx_fail(crx_from, '请输入出发地');
      if (!to) return crx_fail(crx_to, '请输入到达地');
      if (from === to) {
        crx_from.parentNode.classList.add('crx_error');
        crx_to.parentNode.classList.add('crx_error');
        return crx_fail(crx_to, '出发地与到达地不能相同');
      }
      if (!date) return crx_fail(crx_date, '请选择出发日期');

      crx_write_history(from, to);
      location.href = 'list.html?from=' + encodeURIComponent(from) +
        '&to=' + encodeURIComponent(to) + '&date=' + date;
    });
  }

  /* ---------- 公告：三个页签 + 两列列表 ---------- */
  var crx_notice_list_left = document.getElementById('crx_notice_list_left');
  var crx_notice_list_right = document.getElementById('crx_notice_list_right');
  var crx_notice_lists = document.getElementById('crx_notice_lists');
  var crx_notice_credit = document.getElementById('crx_notice_credit');
  var crx_notice_more = document.getElementById('crx_notice_more');
  var crx_notice_tab_btns = crx_util.qsa('[data-crx-notice-tab]');
  // 顺序与官网首页「常见问题」两列一致：前 5 条左列，后 4 条右列
  var crx_faq_list = [
    '实名制车票',
    '互联网购票',
    '随身携带品',
    '丢失购票时使用的有效身份证件',
    '广深港跨境列车',
    '售票窗口购票',
    '互联网退票',
    '进出站',
    '使用居民身份证直接检票乘车'
  ];
  var crx_notice_current = '';

  function crx_notice_loading_html() {
    return '<li class="crx_loading">公告加载中…</li>';
  }

  function crx_notice_empty_html() {
    return '<li class="crx_empty"><i class="crx_icon crx_icon_article"></i>暂无公告</li>';
  }

  function crx_notice_item_html(item, withDate) {
    var day = withDate && item.createdAt ? String(item.createdAt).slice(0, 10) : '';
    return '<li>' +
      '<span class="crx_notice_title" title="' + crx_esc(item.title) + '">' + crx_esc(item.title) + '</span>' +
      (withDate ? '<time>' + crx_esc(day) + '</time>' : '') +
      '</li>';
  }

  function crx_render_notice(list, withDate) {
    if (!crx_notice_list_left || !crx_notice_list_right) return;
    if (crx_notice_lists) crx_notice_lists.classList.remove('crx_hide');
    if (crx_notice_credit) crx_notice_credit.classList.remove('crx_show');
    if (crx_notice_more) {
      crx_notice_more.href = 'help.html';
      crx_notice_more.classList.remove('crx_hide');
    }
    if (!list.length) {
      crx_notice_list_left.innerHTML = crx_notice_empty_html();
      crx_notice_list_right.innerHTML = '';
      return;
    }
    crx_notice_list_left.innerHTML = list.slice(0, 5).map(function (item) {
      return crx_notice_item_html(item, withDate);
    }).join('');
    crx_notice_list_right.innerHTML = list.slice(5, 10).map(function (item) {
      return crx_notice_item_html(item, withDate);
    }).join('');
  }

  function crx_show_credit() {
    if (crx_notice_lists) crx_notice_lists.classList.add('crx_hide');
    if (crx_notice_credit) crx_notice_credit.classList.add('crx_show');
    if (crx_notice_more) {
      crx_notice_more.href = 'help.html';
      crx_notice_more.classList.add('crx_hide');
    }
  }

  function crx_load_notice(tabKey) {
    crx_notice_current = tabKey;
    if (tabKey === 'faq') {
      console.log('[首页] 常见问题使用本地问答数据，共 ' + crx_faq_list.length + ' 条');
      crx_render_notice(crx_faq_list.map(function (title) { return { title: title }; }), false);
      return;
    }
    if (tabKey === 'credit') {
      console.log('[首页] 信用信息展示公示占位');
      crx_show_credit();
      return;
    }
    if (crx_notice_list_left) crx_notice_list_left.innerHTML = crx_notice_loading_html();
    if (crx_notice_list_right) crx_notice_list_right.innerHTML = '';
    CrxApi.request('/notices', { params: { limit: 10 } }).then(function (data) {
      if (crx_notice_current !== tabKey) return; // 只渲染当前页签
      var list = (data && data.list) || [];
      console.log('[首页] 公告「' + tabKey + '」加载完成，共 ' + list.length + ' 条', data);
      crx_render_notice(list, true);
    }).catch(function (err) {
      if (crx_notice_current !== tabKey) return;
      console.error('[首页] 公告「' + tabKey + '」加载失败', err);
      crx_render_notice([], true); // 失败显示空态，不白屏
    });
  }

  crx_notice_tab_btns.forEach(function (btn) {
    btn.addEventListener('click', function () {
      if (btn.classList.contains('crx_active')) return;
      crx_notice_tab_btns.forEach(function (item) {
        item.classList.toggle('crx_active', item === btn);
      });
      crx_load_notice(btn.getAttribute('data-crx-notice-tab'));
    });
  });

  crx_load_notice('latest');

  /* =================== 常用查询 / 订餐 =================== */
  var crx_query_sub_btns = crx_util.qsa('[data-crx-query-subtab]');
  var crx_query_forms = crx_util.qsa('[data-crx-query-form]');
  var crx_meal_sub_btns = crx_util.qsa('[data-crx-meal-subtab]');
  var crx_meal_views = crx_util.qsa('[data-crx-meal-view]');
  var crx_meal_list_el = document.getElementById('crx_meal_order_list');
  var CRX_MEAL_KEY = 'crx_meal_orders';
  var CRX_QUERY_EXAMPLES = 'G1、G2、G3';
  var CRX_SALE_TIMES = ['08:00', '10:00', '12:00', '13:30', '15:00', '17:00', '18:00'];
  var CRX_WEATHER_TEXT = ['晴', '多云', '阴', '小雨', '晴转多云'];
  var CRX_MEAL_SETS = [
    { key: 'A', name: '商务套餐A', price: 45, desc: '黑椒牛柳 · 时蔬 · 米饭' },
    { key: 'B', name: '家常套餐B', price: 35, desc: '宫保鸡丁 · 米饭 · 例汤' },
    { key: 'C', name: '轻食套餐C', price: 28, desc: '鸡肉沙拉 · 面包 · 果汁' }
  ];
  var crx_pending_meal = null;

  // 查询卡内的日期默认今天
  ['crx_query_gate_date', 'crx_query_sale_date', 'crx_meal_date'].forEach(function (id) {
    var el = document.getElementById(id);
    if (!el) return;
    el.min = crx_util.dateStr(0);
    el.value = crx_util.dateStr(0);
  });

  /* ---------- 常用查询子页签 ---------- */
  crx_query_sub_btns.forEach(function (btn) {
    btn.addEventListener('click', function () {
      var key = btn.getAttribute('data-crx-query-subtab');
      crx_query_sub_btns.forEach(function (item) {
        item.classList.toggle('crx_active', item === btn);
      });
      crx_query_forms.forEach(function (form) {
        form.classList.toggle('crx_hide', form.getAttribute('data-crx-query-form') !== key);
      });
    });
  });

  /* ---------- 订餐子页签 ---------- */
  function crx_show_meal_view(key) {
    crx_meal_sub_btns.forEach(function (item) {
      item.classList.toggle('crx_active', item.getAttribute('data-crx-meal-subtab') === key);
    });
    crx_meal_views.forEach(function (view) {
      view.classList.toggle('crx_hide', view.getAttribute('data-crx-meal-view') !== key);
    });
    if (key === 'orders') crx_render_meal_orders();
  }

  crx_meal_sub_btns.forEach(function (btn) {
    btn.addEventListener('click', function () {
      crx_show_meal_view(btn.getAttribute('data-crx-meal-subtab'));
    });
  });

  /* ---------- 查询结果弹窗 ---------- */
  function crx_close_modal() {
    var mask = document.getElementById('crx_query_modal_mask');
    if (mask && mask.parentNode) mask.parentNode.removeChild(mask);
  }

  function crx_open_modal(title, bodyHtml) {
    crx_close_modal();
    var mask = document.createElement('div');
    mask.className = 'crx_modal_mask crx_show';
    mask.id = 'crx_query_modal_mask';
    mask.innerHTML =
      '<div class="crx_modal crx_query_modal" role="dialog" aria-modal="true">' +
        '<div class="crx_modal_head">' +
          '<span class="crx_modal_title">' + crx_esc(title) + '</span>' +
          '<button type="button" class="crx_modal_close" data-crx-modal-close aria-label="关闭">' +
            '<i class="crx_icon crx_icon_close"></i>' +
          '</button>' +
        '</div>' +
        '<div class="crx_modal_body">' + bodyHtml + '</div>' +
      '</div>';
    document.body.appendChild(mask);
    mask.addEventListener('click', function (e) {
      if (e.target === mask ||
        (e.target.closest && e.target.closest('[data-crx-modal-close]'))) {
        crx_close_modal();
      }
    });
  }

  document.addEventListener('keydown', function (e) {
    if (e.key === 'Escape') crx_close_modal();
  });

  /* ---------- 通用工具 ---------- */
  function crx_hash(str) {
    var text = String(str);
    var h = 0;
    for (var i = 0; i < text.length; i++) h = (h * 31 + text.charCodeAt(i)) >>> 0;
    return h;
  }

  function crx_add_minutes(hhmm, min) {
    var arr = String(hhmm || '00:00').split(':');
    var t = (parseInt(arr[0], 10) || 0) * 60 + (parseInt(arr[1], 10) || 0) + Number(min || 0);
    t = ((t % 1440) + 1440) % 1440;
    return crx_util.pad2(Math.floor(t / 60)) + ':' + crx_util.pad2(t % 60);
  }

  function crx_query_fail(input, message) {
    if (input) {
      var ctrl = input.closest ? input.closest('.crx_booking_ctrl') : null;
      if (ctrl) {
        ctrl.classList.add('crx_error');
        setTimeout(function () { ctrl.classList.remove('crx_error'); }, 1600);
      }
      input.focus();
    }
    CrxCommon.toast(message, 'error');
  }

  function crx_row_html(key, valueHtml) {
    return '<div class="crx_query_result_row">' +
      '<span class="crx_query_result_key">' + crx_esc(key) + '</span>' +
      '<span class="crx_query_result_val">' + valueHtml + '</span>' +
      '</div>';
  }

  function crx_tip_html(text) {
    return '<p class="crx_query_tip">' + crx_esc(text) + '</p>';
  }

  // 车站/城市匹配：优先站名精确匹配，其次城市精确匹配
  function crx_lookup_station(name) {
    return CrxApi.stationList(name).then(function (data) {
      var list = (data && data.list) || [];
      var match = null;
      list.forEach(function (s) { if (!match && s.name === name) match = s; });
      if (!match) list.forEach(function (s) { if (!match && s.city === name) match = s; });
      return { match: match, list: list };
    });
  }

  // 车次精确匹配
  function crx_lookup_train(no) {
    return CrxApi.trainSearch(no).then(function (data) {
      var list = (data && data.list) || [];
      var up = String(no).toUpperCase();
      var match = null;
      list.forEach(function (t) {
        if (!match && String(t.trainNo).toUpperCase() === up) match = t;
      });
      return { match: match, list: list };
    });
  }

  function crx_train_not_found(input, no, list) {
    var names = (list || []).slice(0, 3).map(function (t) { return t.trainNo; }).join('、');
    console.error('[常用查询] 未找到车次 ' + no, list);
    crx_query_fail(input, '未找到 ' + no + ' 次，试试 ' + (names || CRX_QUERY_EXAMPLES));
  }

  /* ---------- 正晚点 ---------- */
  var crx_punctual_form = document.querySelector('[data-crx-query-form="punctual"]');
  if (crx_punctual_form) {
    crx_punctual_form.addEventListener('submit', function (e) {
      e.preventDefault();
      var stationInput = document.getElementById('crx_punctual_station');
      var trainInput = document.getElementById('crx_punctual_train');
      var stationName = stationInput.value.trim();
      var trainNo = trainInput.value.trim().toUpperCase();
      var typeEl = crx_punctual_form.querySelector('input[name="crx_punctual_type"]:checked');
      var type = typeEl ? typeEl.value : 'arrive';

      if (!stationName) return crx_query_fail(stationInput, '请输入车站');
      if (!trainNo) return crx_query_fail(trainInput, '请输入车次');

      crx_lookup_station(stationName).then(function (st) {
        if (!st.match) {
          return crx_query_fail(stationInput, '未找到「' + stationName + '」站，试试大连北、沈阳、北京南');
        }
        return crx_lookup_train(trainNo).then(function (res) {
          if (!res.match) return crx_train_not_found(trainInput, trainNo, res.list);
          return CrxApi.trainDetail(res.match.id).then(function (detail) {
            var stop = null;
            (detail.stops || []).forEach(function (s) {
              if (!stop && s.stationName === st.match.name) stop = s;
            });
            if (!stop) {
              return crx_query_fail(stationInput, detail.trainNo + ' 次不经过「' + st.match.name + '」站');
            }
            var delay = [0, 0, 0, 5, 10, 15, 25][
              crx_hash(trainNo + st.match.name + crx_util.dateStr(0)) % 7
            ];
            var plan = type === 'arrive' ? stop.arriveTime : stop.departTime;
            var real = crx_add_minutes(plan, delay);
            var status = delay
              ? '<span class="crx_query_status crx_query_status_delay">晚点 ' + delay + ' 分钟</span>'
              : '<span class="crx_query_status crx_query_status_ok">正点</span>';
            var body = '<div class="crx_query_result">' +
              crx_row_html('车次', crx_esc(detail.trainNo) + ' 次') +
              crx_row_html('查询类型', type === 'arrive' ? '到达站' : '出发站') +
              crx_row_html('车站', crx_esc(st.match.name)) +
              crx_row_html('计划时间', crx_esc(plan)) +
              crx_row_html('预计时间', crx_esc(real)) +
              crx_row_html('运行状态', status) +
              '</div>' + crx_tip_html('正晚点信息为模拟数据，实际以车站公告为准。');
            crx_open_modal('正晚点查询', body);
            console.log('[常用查询] 正晚点结果', {
              trainNo: detail.trainNo, station: st.match.name, type: type,
              planTime: plan, expectTime: real, delayMin: delay
            });
          });
        });
      }).catch(function (err) {
        console.error('[常用查询] 正晚点查询失败', err);
        CrxCommon.toast(err.message || '查询失败，请稍后重试', 'error');
      });
    });
  }

  /* ---------- 检票口 ---------- */
  var crx_gate_form = document.querySelector('[data-crx-query-form="gate"]');
  if (crx_gate_form) {
    crx_gate_form.addEventListener('submit', function (e) {
      e.preventDefault();
      var dateEl = document.getElementById('crx_query_gate_date');
      var trainEl = document.getElementById('crx_query_gate_train');
      var stationEl = document.getElementById('crx_query_gate_station');
      var date = dateEl.value;
      var trainNo = trainEl.value.trim().toUpperCase();
      var stationName = stationEl.value.trim();

      if (!date) return crx_query_fail(dateEl, '请选择乘车日期');
      if (!trainNo) return crx_query_fail(trainEl, '请输入车次');
      if (!stationName) return crx_query_fail(stationEl, '请选择乘车站');

      Promise.all([crx_lookup_train(trainNo), crx_lookup_station(stationName)]).then(function (arr) {
        var trainRes = arr[0];
        var stRes = arr[1];
        if (!stRes.match) return crx_query_fail(stationEl, '未找到「' + stationName + '」站');
        if (!trainRes.match) return crx_train_not_found(trainEl, trainNo, trainRes.list);
        var gate = (crx_hash(trainNo + stRes.match.name) % 14) + 1;
        var gateText = gate + 'A / ' + gate + 'B';
        var body = '<div class="crx_query_result">' +
          crx_row_html('乘车日期', crx_esc(date)) +
          crx_row_html('车次', crx_esc(trainRes.match.trainNo) + ' 次') +
          crx_row_html('乘车站', crx_esc(stRes.match.name)) +
          crx_row_html('检票口', '<strong>' + crx_esc(gateText) + '</strong>') +
          crx_row_html('检票状态', '<span class="crx_query_status crx_query_status_ok">候车中</span>') +
          '</div>' + crx_tip_html('检票口信息为模拟数据，请以车站现场公告为准。');
        crx_open_modal('检票口查询', body);
        console.log('[常用查询] 检票口结果', {
          date: date, trainNo: trainRes.match.trainNo,
          station: stRes.match.name, gate: gateText
        });
      }).catch(function (err) {
        console.error('[常用查询] 检票口查询失败', err);
        CrxCommon.toast(err.message || '查询失败，请稍后重试', 'error');
      });
    });
  }

  /* ---------- 起售时间 ---------- */
  var crx_sale_form = document.querySelector('[data-crx-query-form="sale"]');
  if (crx_sale_form) {
    crx_sale_form.addEventListener('submit', function (e) {
      e.preventDefault();
      var dateEl = document.getElementById('crx_query_sale_date');
      var stationEl = document.getElementById('crx_query_sale_station');
      var date = dateEl.value;
      var stationName = stationEl.value.trim();

      if (!date) return crx_query_fail(dateEl, '请选择起售日期');
      if (!stationName) return crx_query_fail(stationEl, '请输入起售车站');

      crx_lookup_station(stationName).then(function (st) {
        if (!st.match) {
          return crx_query_fail(stationEl, '未找到「' + stationName + '」站，试试大连北、沈阳、北京南');
        }
        var saleTime = CRX_SALE_TIMES[crx_hash(st.match.name + date) % CRX_SALE_TIMES.length];
        var body = '<div class="crx_query_result">' +
          crx_row_html('起售日期', crx_esc(date)) +
          crx_row_html('起售车站', crx_esc(st.match.name)) +
          crx_row_html('起售时间', '<strong>' + crx_esc(saleTime) + '</strong>') +
          '</div>' + crx_tip_html('起售时间为模拟数据，请以 12306 实际开售时间为准。');
        crx_open_modal('起售时间查询', body);
        console.log('[常用查询] 起售时间结果', { date: date, station: st.match.name, saleTime: saleTime });
      }).catch(function (err) {
        console.error('[常用查询] 起售时间查询失败', err);
        CrxCommon.toast(err.message || '查询失败，请稍后重试', 'error');
      });
    });
  }

  /* ---------- 天气查询 ---------- */
  var crx_weather_form = document.querySelector('[data-crx-query-form="weather"]');
  if (crx_weather_form) {
    crx_weather_form.addEventListener('submit', function (e) {
      e.preventDefault();
      var cityEl = document.getElementById('crx_query_weather_city');
      var cityName = cityEl.value.trim();
      if (!cityName) return crx_query_fail(cityEl, '请输入目的地');

      crx_lookup_station(cityName).then(function (st) {
        if (!st.match) {
          return crx_query_fail(cityEl, '未找到「' + cityName + '」，试试大连、沈阳、北京');
        }
        var city = st.match.city || st.match.name;
        var today = crx_util.dateStr(0);
        var seed = crx_hash(city + today);
        var weather = CRX_WEATHER_TEXT[seed % CRX_WEATHER_TEXT.length];
        var high = 16 + seed % 12;
        var low = high - 4 - seed % 4;
        var wind = (2 + seed % 3) + '~' + (3 + seed % 3) + ' 级';
        var tip = weather.indexOf('雨') >= 0
          ? '有降水，建议提前出门并携带雨具。'
          : '天气适宜出行，建议提前 30 分钟到站候车。';
        var body = '<div class="crx_query_result">' +
          crx_row_html('目的地', crx_esc(city)) +
          crx_row_html('查询日期', crx_esc(today)) +
          crx_row_html('天气', crx_esc(weather)) +
          crx_row_html('气温', crx_esc(low + '℃ ~ ' + high + '℃')) +
          crx_row_html('风力', crx_esc(wind)) +
          crx_row_html('出行提示', crx_esc(tip)) +
          '</div>' + crx_tip_html('天气信息为模拟数据，实际请关注当地气象台。');
        crx_open_modal('天气查询', body);
        console.log('[常用查询] 天气结果', { city: city, weather: weather, low: low, high: high, wind: wind });
      }).catch(function (err) {
        console.error('[常用查询] 天气查询失败', err);
        CrxCommon.toast(err.message || '查询失败，请稍后重试', 'error');
      });
    });
  }

  /* ---------- 订餐：预订车次 ---------- */
  var crx_meal_form = document.querySelector('[data-crx-meal-view="book"]');
  if (crx_meal_form) {
    crx_meal_form.addEventListener('submit', function (e) {
      e.preventDefault();
      var dateEl = document.getElementById('crx_meal_date');
      var trainEl = document.getElementById('crx_meal_train');
      var date = dateEl.value;
      var trainNo = trainEl.value.trim().toUpperCase();

      if (!date) return crx_query_fail(dateEl, '请选择出发日期');
      if (!trainNo) return crx_query_fail(trainEl, '请输入出发车次');
      if (!/^[GD]\d+$/.test(trainNo)) return crx_query_fail(trainEl, '仅支持 G、D 字头的动车组列车');

      crx_lookup_train(trainNo).then(function (res) {
        if (!res.match) return crx_train_not_found(trainEl, trainNo, res.list);
        var train = res.match;
        crx_pending_meal = { train: train, date: date };
        var cards = CRX_MEAL_SETS.map(function (set) {
          return '<article class="crx_meal_card">' +
            '<div class="crx_meal_thumb"><i class="crx_icon crx_icon_store"></i></div>' +
            '<h4>' + crx_esc(set.name) + '</h4>' +
            '<p class="crx_meal_price">¥' + set.price + '</p>' +
            '<p class="crx_meal_desc">' + crx_esc(set.desc) + '</p>' +
            '<button type="button" class="crx_btn crx_btn_primary crx_btn_sm" data-crx-meal-buy="' +
              set.key + '">预订</button>' +
            '</article>';
        }).join('');
        var body = '<p class="crx_meal_route">' + crx_esc(train.trainNo) + ' 次 · ' +
          crx_esc(train.fromName) + ' → ' + crx_esc(train.toName) + ' · ' +
          crx_esc(date) + ' ' + crx_esc(train.departTime) + ' 开</p>' +
          '<div class="crx_meal_grid">' + cards + '</div>' +
          crx_tip_html('列车餐食为模拟数据，开车前 2 小时可预订。');
        crx_open_modal('列车订餐 · ' + train.trainNo + ' 次', body);
        console.log('[订餐] 车次查询结果', {
          trainNo: train.trainNo, date: date,
          from: train.fromName, to: train.toName, departTime: train.departTime
        });
      }).catch(function (err) {
        console.error('[订餐] 车次查询失败', err);
        CrxCommon.toast(err.message || '查询失败，请稍后重试', 'error');
      });
    });
  }

  /* ---------- 订餐：本地订单 ---------- */
  function crx_read_meal_orders() {
    try {
      var raw = localStorage.getItem(CRX_MEAL_KEY);
      var list = raw ? JSON.parse(raw) : [];
      return Array.isArray(list) ? list : [];
    } catch (e) {
      return [];
    }
  }

  function crx_write_meal_orders(list) {
    try { localStorage.setItem(CRX_MEAL_KEY, JSON.stringify(list)); } catch (e) { /* 忽略隐私模式 */ }
  }

  function crx_render_meal_orders() {
    if (!crx_meal_list_el) return;
    var list = crx_read_meal_orders();
    if (!list.length) {
      crx_meal_list_el.innerHTML = '<div class="crx_empty">' +
        '<i class="crx_icon crx_icon_receipt"></i>' +
        '<p class="crx_empty_title">暂无餐饮订单</p>' +
        '<p class="crx_empty_tip">在「预订」中选择出发车次，即可预订列车餐食</p>' +
        '</div>';
      return;
    }
    crx_meal_list_el.innerHTML = list.map(function (o) {
      return '<div class="crx_meal_order">' +
        '<div class="crx_meal_order_main">' +
          '<p class="crx_meal_order_title"><strong>' + crx_esc(o.trainNo) + '</strong> ' +
            crx_esc(o.mealName) + '</p>' +
          '<p class="crx_meal_order_sub">' + crx_esc(o.fromName) + ' → ' + crx_esc(o.toName) +
            ' · ' + crx_esc(o.date) + ' ' + crx_esc(o.departTime) + ' 开</p>' +
        '</div>' +
        '<div class="crx_meal_order_side">' +
          '<strong>¥' + Number(o.price) + '</strong>' +
          '<button type="button" class="crx_meal_order_cancel" data-crx-meal-cancel="' +
            crx_esc(o.id) + '">取消</button>' +
        '</div>' +
        '</div>';
    }).join('');
  }

  document.addEventListener('click', function (e) {
    var buy = e.target.closest ? e.target.closest('[data-crx-meal-buy]') : null;
    if (!buy || !crx_pending_meal) return;
    var key = buy.getAttribute('data-crx-meal-buy');
    var set = null;
    CRX_MEAL_SETS.forEach(function (item) { if (item.key === key) set = item; });
    if (!set) return;
    var order = {
      id: String(Date.now()) + Math.floor(Math.random() * 1000),
      trainNo: crx_pending_meal.train.trainNo,
      fromName: crx_pending_meal.train.fromName,
      toName: crx_pending_meal.train.toName,
      departTime: crx_pending_meal.train.departTime,
      date: crx_pending_meal.date,
      mealName: set.name,
      price: set.price
    };
    var orders = crx_read_meal_orders();
    orders.unshift(order);
    crx_write_meal_orders(orders);
    console.log('[订餐] 新增餐饮订单', order);
    crx_pending_meal = null;
    crx_close_modal();
    CrxCommon.toast('餐食预订成功');
    crx_show_meal_view('orders');
  });

  if (crx_meal_list_el) {
    crx_meal_list_el.addEventListener('click', function (e) {
      var btn = e.target.closest ? e.target.closest('[data-crx-meal-cancel]') : null;
      if (!btn) return;
      var id = btn.getAttribute('data-crx-meal-cancel');
      var list = crx_read_meal_orders().filter(function (o) { return String(o.id) !== id; });
      crx_write_meal_orders(list);
      console.log('[订餐] 取消餐饮订单 ' + id);
      crx_render_meal_orders();
      CrxCommon.toast('已取消该餐饮订单');
    });
  }

  crx_render_meal_orders();

  /* ---------- 新增站点联想输入框 ---------- */
  crx_bind_suggest(document.getElementById('crx_from_round'), document.getElementById('crx_from_round_suggest'));
  crx_bind_suggest(document.getElementById('crx_to_round'), document.getElementById('crx_to_round_suggest'));
  crx_bind_suggest(document.getElementById('crx_from_transfer'), document.getElementById('crx_from_transfer_suggest'));
  crx_bind_suggest(document.getElementById('crx_to_transfer'), document.getElementById('crx_to_transfer_suggest'));
  crx_bind_suggest(document.getElementById('crx_punctual_station'), document.getElementById('crx_punctual_station_suggest'));
  crx_bind_suggest(document.getElementById('crx_query_gate_station'), document.getElementById('crx_query_gate_station_suggest'));
  crx_bind_suggest(document.getElementById('crx_query_sale_station'), document.getElementById('crx_query_sale_station_suggest'));
  crx_bind_suggest(document.getElementById('crx_query_weather_city'), document.getElementById('crx_query_weather_city_suggest'));

  /* ---------- 顶部搜索（占位功能） ---------- */
  var crx_topsearch_input = document.getElementById('crx_topsearch_input');
  var crx_topsearch_btn = document.getElementById('crx_topsearch_btn');
  if (crx_topsearch_btn) {
    crx_topsearch_btn.addEventListener('click', function () {
      var kw = crx_topsearch_input ? crx_topsearch_input.value.trim() : '';
      if (!kw) {
        CrxCommon.toast('请输入搜索内容', 'error');
        return;
      }
      CrxCommon.toast('搜索功能暂未开放');
    });
  }
  if (crx_topsearch_input) {
    crx_topsearch_input.addEventListener('keydown', function (e) {
      if (e.key === 'Enter' && crx_topsearch_btn) crx_topsearch_btn.click();
    });
  }

  /* ---------- 未实现入口统一提示 ---------- */
  crx_util.qsa('a[href="#"]').forEach(function (link) {
    link.addEventListener('click', function (e) {
      e.preventDefault();
      CrxCommon.toast('该功能暂未开放');
    });
  });

  /* ---------- 首屏轮播：6 张官方图，5 秒自动播放，悬停暂停 ---------- */
  var crx_hero_el = document.getElementById('crx_hero');
  var crx_slide_els = crx_util.qsa('.crx_hero_slide');
  var crx_slide_dot_els = crx_util.qsa('.crx_hero_dot');
  var crx_slide_index = 0;
  var crx_slide_timer = null;

  function crx_slide_show(n) {
    if (!crx_slide_els.length) return;
    crx_slide_index = (n + crx_slide_els.length) % crx_slide_els.length;
    crx_slide_els.forEach(function (el, i) {
      el.classList.toggle('crx_active', i === crx_slide_index);
    });
    crx_slide_dot_els.forEach(function (el, i) {
      el.classList.toggle('crx_active', i === crx_slide_index);
    });
  }

  function crx_slide_stop() {
    if (crx_slide_timer) {
      clearInterval(crx_slide_timer);
      crx_slide_timer = null;
    }
  }

  function crx_slide_start() {
    crx_slide_stop();
    if (crx_slide_els.length < 2) return;
    crx_slide_timer = setInterval(function () {
      crx_slide_show(crx_slide_index + 1);
    }, 5000);
  }

  crx_slide_dot_els.forEach(function (dot) {
    dot.addEventListener('click', function () {
      crx_slide_show(parseInt(dot.getAttribute('data-crx-slide'), 10) || 0);
      crx_slide_start();
    });
  });

  if (crx_hero_el) {
    crx_hero_el.addEventListener('mouseenter', crx_slide_stop);
    crx_hero_el.addEventListener('mouseleave', crx_slide_start);
  }

  crx_slide_start();

  /* ---------- 右侧悬浮菜单：关闭 ---------- */
  var crx_side_menu = document.getElementById('crx_side_menu');
  var crx_side_close = document.getElementById('crx_side_close');
  if (crx_side_close && crx_side_menu) {
    crx_side_close.addEventListener('click', function () {
      crx_side_menu.style.display = 'none';
    });
  }
})();
