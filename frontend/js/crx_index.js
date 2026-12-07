/*
  姓名：【caorunxian】 | 学号：【24001010213】 |
  时间：2026-12-07 | 大模型：DeepSeek-V4.1-Flash

  首页脚本：查询表单、站点联想、最近搜索、三栏公告、热门车次、返回顶部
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
  var crx_date_back_row = document.getElementById('crx_date_back_row');
  var crx_form = document.getElementById('crx_query_form');
  var crx_swap = document.getElementById('crx_swap');
  var crx_recent_el = document.getElementById('crx_recent');

  /* ---------- 日期：默认明天，最小今天 ---------- */
  if (crx_date) {
    crx_date.min = crx_util.dateStr(0);
    crx_date.value = crx_util.dateStr(1);
  }
  if (crx_date_back) {
    crx_date_back.min = crx_util.dateStr(0);
    crx_date_back.value = crx_util.dateStr(2);
  }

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

  /* ---------- 单程 / 往返 ---------- */
  var crx_trip_btns = crx_util.qsa('[data-crx-trip]');
  crx_trip_btns.forEach(function (btn) {
    btn.addEventListener('click', function () {
      crx_trip_btns.forEach(function (item) {
        item.classList.toggle('crx_active', item === btn);
      });
      if (crx_date_back_row) {
        crx_date_back_row.classList.toggle('crx_hide', btn.getAttribute('data-crx-trip') !== 'round');
      }
    });
  });

  /* ---------- 左侧标签：车票 / 常用查询 / 订餐 ---------- */
  var crx_query_tabs = crx_util.qsa('[data-crx-query-tab]');
  crx_query_tabs.forEach(function (tab) {
    tab.addEventListener('click', function () {
      if (tab.getAttribute('data-crx-query-tab') !== 'ticket') {
        CrxCommon.toast('该功能暂未开放');
        return;
      }
      crx_query_tabs.forEach(function (item) {
        item.classList.toggle('crx_active', item === tab);
      });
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
  var crx_notice_tab_btns = crx_util.qsa('[data-crx-notice-tab]');
  var crx_notice_conf = {
    latest: { category: '' },
    faq: { category: '出行' },
    credit: { category: '安全' }
  };
  var crx_notice_current = '';

  function crx_notice_loading_html() {
    return '<li class="crx_loading">公告加载中…</li>';
  }

  function crx_notice_empty_html() {
    return '<li class="crx_empty"><i class="crx_icon crx_icon_article"></i>暂无公告</li>';
  }

  function crx_notice_item_html(item) {
    var day = item.createdAt ? String(item.createdAt).slice(0, 10) : '';
    return '<li>' +
      '<span class="crx_notice_title" title="' + crx_esc(item.title) + '">' + crx_esc(item.title) + '</span>' +
      '<time>' + crx_esc(day) + '</time>' +
      '</li>';
  }

  function crx_render_notice(list) {
    if (!crx_notice_list_left || !crx_notice_list_right) return;
    if (!list.length) {
      crx_notice_list_left.innerHTML = crx_notice_empty_html();
      crx_notice_list_right.innerHTML = '';
      return;
    }
    // 左列前 5 条，右列第 6-10 条
    crx_notice_list_left.innerHTML = list.slice(0, 5).map(crx_notice_item_html).join('');
    crx_notice_list_right.innerHTML = list.slice(5, 10).map(crx_notice_item_html).join('');
  }

  function crx_load_notice(tabKey) {
    var conf = crx_notice_conf[tabKey] || crx_notice_conf.latest;
    var params = { limit: 10 };
    if (conf.category) params.category = conf.category;
    crx_notice_current = tabKey;
    if (crx_notice_list_left) crx_notice_list_left.innerHTML = crx_notice_loading_html();
    if (crx_notice_list_right) crx_notice_list_right.innerHTML = '';
    CrxApi.request('/notices', { params: params }).then(function (data) {
      if (crx_notice_current !== tabKey) return; // 只渲染当前页签
      var list = (data && data.list) || [];
      console.log('[首页] 公告「' + tabKey + '」加载完成，共 ' + list.length + ' 条', data);
      crx_render_notice(list);
    }).catch(function (err) {
      if (crx_notice_current !== tabKey) return;
      console.error('[首页] 公告「' + tabKey + '」加载失败', err);
      crx_render_notice([]); // 失败显示空态，不白屏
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

  /* ---------- 热门车次：2 行 × 3 列卡片 ---------- */
  var CRX_TYPE_CLASS = {
    G: 'crx_type_g', D: 'crx_type_d', C: 'crx_type_c',
    Z: 'crx_type_z', T: 'crx_type_t', K: 'crx_type_k'
  };

  var crx_hot_list_el = document.getElementById('crx_hot_list');
  if (crx_hot_list_el) {
    CrxApi.trainHot().then(function (data) {
      var list = (data && data.list) || [];
      if (!list.length) {
        crx_hot_list_el.innerHTML =
          '<li class="crx_empty"><i class="crx_icon crx_icon_train"></i>暂无热门车次</li>';
        return;
      }
      crx_hot_list_el.innerHTML = list.map(function (item) {
        var typeClass = CRX_TYPE_CLASS[item.trainType] || 'crx_type_other';
        return '<li class="crx_hot_card_li">' +
          '<a class="crx_hot_card" href="detail.html?id=' + encodeURIComponent(item.id) + '">' +
            '<div class="crx_hot_card_top">' +
              '<span class="crx_train_type ' + typeClass + '">' + crx_esc(item.trainType) + '</span>' +
              '<span class="crx_hot_card_no">' + crx_esc(item.trainNo) + '</span>' +
              '<span class="crx_hot_card_route">' + crx_esc(item.fromName) + ' → ' + crx_esc(item.toName) + '</span>' +
            '</div>' +
            '<div class="crx_hot_card_mid">' +
              '<span class="crx_hot_card_time">' + crx_esc(item.departTime) + '</span>' +
              '<span class="crx_hot_card_price">' + crx_util.money(item.priceSecond) +
                '<small>二等座</small></span>' +
            '</div>' +
            '<div class="crx_hot_card_sub">' + crx_esc(item.orderCount) + ' 人预订</div>' +
          '</a>' +
          '</li>';
      }).join('');
    }).catch(function (err) {
      console.error('[首页] 热门车次加载失败', err);
      crx_hot_list_el.innerHTML =
        '<li class="crx_empty"><i class="crx_icon crx_icon_train"></i>暂无热门车次</li>';
    });
  }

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
