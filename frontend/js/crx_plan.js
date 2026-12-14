/*
  姓名：【caorunxian】 | 学号：【24001010213】 |
  时间：2026-12-14 | 大模型：DeepSeek-V4.1-Flash

  智能购票决策 + 余票捡漏监控（列表页扩展模块）
  - 低价日历：未来 14 天最低价与余票（模拟运价，数据来自 /api/plan/calendar）
  - 三张结论卡：最省钱 / 最省时 / 最稳妥（含成功率估算）
  - 替代方案：同城车站 / 中转换乘
  - 捡漏监控：订阅车次、轮询有票提醒、提示音
*/
(function () {
  'use strict';

  var crx_api_base = '/api';
  var crx_token_key = 'crx_token';
  var crx_poll_timer = null;
  var crx_last_search = '';
  var crx_chart = null;
  var crx_login_tip_shown = false;

  function crx_token() {
    try { return localStorage.getItem(crx_token_key) || ''; } catch (e) { return ''; }
  }

  function crx_request(path, opt) {
    opt = opt || {};
    var headers = { 'Content-Type': 'application/json' };
    var token = crx_token();
    if (token) headers.Authorization = 'Bearer ' + token;
    return fetch(crx_api_base + path, {
      method: opt.method || 'GET',
      headers: headers,
      body: opt.body ? JSON.stringify(opt.body) : undefined
    }).then(function (res) {
      return res.json().then(function (json) {
        console.log('[购票决策] ' + (opt.method || 'GET') + ' ' + path, json);
        if (json.code !== 0) {
          var err = new Error(json.message || '请求失败');
          err.code = json.code;
          throw err;
        }
        return json.data;
      });
    }).catch(function (err) {
      console.error('[购票决策] 接口异常 ' + path, err);
      throw err;
    });
  }

  function crx_el(id) {
    return document.getElementById(id);
  }

  function crx_esc(str) {
    return String(str === undefined || str === null ? '' : str)
      .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;').replace(/'/g, '&#39;');
  }

  var crx_toast_timer = null;
  function crx_toast(msg, type) {
    var box = crx_el('crx_toast');
    if (!box) { alert(msg); return; }
    box.className = 'crx_ptip crx_ptip_show' + (type === 'ok' ? ' crx_ptip_ok' : '') + (type === 'warn' ? ' crx_ptip_warn' : '');
    box.textContent = msg;
    if (crx_toast_timer) clearTimeout(crx_toast_timer);
    crx_toast_timer = setTimeout(function () {
      box.className = 'crx_ptip';
    }, 3200);
  }

  // 有票提醒提示音（WebAudio，无需音频文件）
  function crx_beep() {
    try {
      var Ctx = window.AudioContext || window.webkitAudioContext;
      if (!Ctx) return;
      var ctx = new Ctx();
      var osc = ctx.createOscillator();
      var gain = ctx.createGain();
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.type = 'sine';
      osc.frequency.value = 880;
      gain.gain.setValueAtTime(0.06, ctx.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + 0.5);
      osc.start();
      osc.stop(ctx.currentTime + 0.5);
    } catch (e) { /* 浏览器限制时忽略 */ }
  }

  function crx_params() {
    var search = {};
    location.search.replace(/^\?/, '').split('&').forEach(function (pair) {
      if (!pair) return;
      var kv = pair.split('=');
      search[decodeURIComponent(kv[0])] = decodeURIComponent((kv[1] || '').replace(/\+/g, ' '));
    });
    return search;
  }

  function crx_hhmm(str) {
    return String(str || '').slice(0, 5);
  }

  function crx_mins(min) {
    var m = Math.max(0, Number(min) || 0);
    var h = Math.floor(m / 60);
    var r = m % 60;
    return (h ? h + ' 时' : '') + (r ? r + ' 分' : '') || '0 分';
  }

  // ============ 低价日历 ============
  function crx_render_calendar(data) {
    var chart_box = crx_el('crx_plan_chart');
    if (!chart_box) return;
    if (!data || !data.list || !data.list.length) {
      chart_box.className = 'crx_plan_chart crx_plan_chart_empty';
      chart_box.innerHTML = '<div class="crx_plan_empty">该线路暂无直达车次，可参考下方替代方案</div>';
      return;
    }
    chart_box.className = 'crx_plan_chart';
    var tip = crx_el('crx_plan_cal_tip');
    if (tip) tip.textContent = '最低 ' + data.cheapestPrice + ' 元 · ' + data.cheapestDate.slice(5);

    if (!crx_chart && window.echarts) {
      crx_chart = window.echarts.init(chart_box);
      crx_chart.on('click', function (p) {
        var date = (data.list[p.dataIndex] || {}).date;
        if (!date) return;
        crx_goto_date(date);
      });
    }
    if (!crx_chart) {
      chart_box.innerHTML = '<div class="crx_plan_empty">图表组件未加载</div>';
      return;
    }
    var dates = data.list.map(function (x) { return x.date.slice(5); });
    var prices = data.list.map(function (x) { return x.minPrice; });
    var seats = data.list.map(function (x) { return x.seats; });
    var cheapestIndex = 0;
    data.list.forEach(function (x, i) { if (x.minPrice < data.list[cheapestIndex].minPrice) cheapestIndex = i; });

    crx_chart.setOption({
      grid: { left: 40, right: 40, top: 26, bottom: 26 },
      tooltip: {
        trigger: 'axis',
        formatter: function (items) {
          var idx = items[0].dataIndex;
          var row = data.list[idx];
          return row.date + ' ' + row.weekday + '<br/>最低票价：¥' + row.minPrice + '<br/>余票合计：' + row.seats + ' 张';
        }
      },
      xAxis: {
        type: 'category',
        data: dates,
        axisLine: { lineStyle: { color: '#e2e6ee' } },
        axisLabel: { color: '#999', fontSize: 11 },
        axisTick: { show: false }
      },
      yAxis: [
        { type: 'value', name: '票价', nameTextStyle: { color: '#999', fontSize: 10 }, axisLabel: { color: '#999', fontSize: 10 }, splitLine: { lineStyle: { color: '#f2f4f8' } } },
        { type: 'value', name: '余票', nameTextStyle: { color: '#999', fontSize: 10 }, axisLabel: { color: '#999', fontSize: 10 }, splitLine: { show: false } }
      ],
      series: [
        {
          name: '最低票价',
          type: 'bar',
          barWidth: 14,
          data: prices.map(function (v, i) {
            return { value: v, itemStyle: { color: i === cheapestIndex ? '#ff8000' : '#9cc7ff', borderRadius: [3, 3, 0, 0] } };
          })
        },
        {
          name: '余票合计',
          type: 'line',
          yAxisIndex: 1,
          smooth: true,
          symbolSize: 5,
          data: seats,
          itemStyle: { color: '#3b99fc' },
          lineStyle: { width: 2 }
        }
      ]
    }, true);
    crx_chart.resize();
  }

  function crx_goto_date(date) {
    var q = crx_params();
    var url = 'list.html?from=' + encodeURIComponent(q.from || '') +
      '&to=' + encodeURIComponent(q.to || '') + '&date=' + encodeURIComponent(date);
    if (q.crx_back) url += '&back=' + encodeURIComponent(q.crx_back);
    location.href = url;
  }

  // ============ 三张结论卡 ============
  function crx_success_class(rate) {
    if (rate >= 80) return 'crx_rate_high';
    if (rate >= 55) return 'crx_rate_mid';
    return 'crx_rate_low';
  }

  function crx_render_cards(data) {
    var box = crx_el('crx_plan_cards');
    if (!box) return;
    var picks = (data && data.picks) || [];
    if (!picks.length) {
      box.innerHTML = '<div class="crx_plan_card crx_plan_card_none"><div class="crx_plan_card_tag">暂无直达</div>' +
        '<div class="crx_plan_card_train">当天无直达余票</div>' +
        '<div class="crx_plan_card_time">可直接采用下方替代方案，或切换到其它日期</div>' +
        '<div class="crx_plan_card_desc">建议优先查看「中转换乘」或「同城车站」方案</div></div>';
      return;
    }
    box.innerHTML = picks.map(function (p) {
      var rate = Number(p.successRate) || 0;
      return '' +
        '<div class="crx_plan_card crx_plan_card_' + crx_esc(p.key) + '">' +
          '<div class="crx_plan_card_tag">' + crx_esc(p.title) + '</div>' +
          '<div class="crx_plan_card_train">' + crx_esc(p.trainNo) + '<span>' + crx_esc(p.trainType) + '</span></div>' +
          '<div class="crx_plan_card_time">' + crx_esc(crx_hhmm(p.departTime)) + ' → ' + crx_esc(crx_hhmm(p.arriveTime)) + ' · ' + crx_mins(p.durationMin) + '</div>' +
          '<div class="crx_plan_card_meta"><b>¥' + crx_esc(p.priceSecond) + '</b><span>二等座</span><em>余票 ' + crx_esc(p.seatLeft) + '</em></div>' +
          '<div class="crx_plan_rate"><div class="crx_plan_rate_bar"><i class="' + crx_success_class(rate) + '" style="width:' + rate + '%"></i></div><span>成功率 ' + rate + '%</span></div>' +
          '<div class="crx_plan_card_ops">' +
            '<button type="button" class="crx_plan_btn crx_plan_btn_mini" data-crx-watch="' + crx_esc(p.trainNo) + '" data-crx-price="' + crx_esc(p.priceSecond) + '" data-crx-left="' + crx_esc(p.seatLeft) + '">监控余票</button>' +
            '<span class="crx_plan_card_desc">' + crx_esc(p.desc) + '</span>' +
          '</div>' +
        '</div>';
    }).join('');
  }

  function crx_render_alts(data) {
    var box = crx_el('crx_plan_alts');
    if (!box) return;
    var alts = (data && data.alternatives) || [];
    if (!alts.length) {
      box.innerHTML = '';
      box.style.display = 'none';
      return;
    }
    box.style.display = '';
    box.innerHTML = '<div class="crx_plan_alts_hd">替代方案 <em>同城车站 / 中转换乘，直达无票时的兜底选择</em></div>' +
      '<div class="crx_plan_alts_list">' + alts.map(function (a) {
        var rate = Number(a.successRate) || 0;
        return '' +
          '<div class="crx_plan_alt">' +
            '<span class="crx_plan_alt_tag">' + crx_esc(a.tag) + '</span>' +
            '<span class="crx_plan_alt_main">' + crx_esc(a.title) + ' · ' + crx_esc(a.trainNo) + '</span>' +
            '<span class="crx_plan_alt_time">' + crx_esc(crx_hhmm(a.departTime)) + ' → ' + crx_esc(crx_hhmm(a.arriveTime)) + '</span>' +
            '<span class="crx_plan_alt_price">¥' + crx_esc(a.price) + '</span>' +
            '<span class="crx_plan_alt_rate">成功率 ' + rate + '%</span>' +
          '</div>';
      }).join('') + '</div>';
  }

  // ============ 捡漏监控 ============
  function crx_watch_badge(n) {
    var badge = crx_el('crx_plan_watch_badge');
    if (badge) badge.textContent = n;
  }

  function crx_render_watch_list(list) {
    var body = crx_el('crx_watch_body');
    if (!body) return;
    var active = list.filter(function (x) { return x.status === 1; }).length;
    crx_watch_badge(active);
    if (!list.length) {
      body.innerHTML = '<div class="crx_watch_empty">还没有监控的车次<br><span>在购票建议卡片里点「监控余票」即可</span></div>';
      return;
    }
    body.innerHTML = list.map(function (w) {
      var hasTicket = w.status === 0;
      return '' +
        '<div class="crx_watch_item' + (hasTicket ? ' crx_watch_item_hit' : '') + '">' +
          '<div class="crx_watch_item_top">' +
            '<b>' + crx_esc(w.trainNo) + '</b>' +
            '<span>' + crx_esc(w.travelDate) + ' · ' + crx_esc(w.seatType) + '</span>' +
            '<em class="' + (hasTicket ? 'crx_watch_ok' : 'crx_watch_waiting') + '">' +
              (hasTicket ? ('有票 ' + w.seatLeft + ' 张') : '监控中') + '</em>' +
          '</div>' +
          '<div class="crx_watch_item_bot">' +
            '<span>' + crx_esc(crx_hhmm(w.departTime)) + ' → ' + crx_esc(crx_hhmm(w.arriveTime)) + ' · ¥' + crx_esc(w.priceSecond) + '</span>' +
            '<button type="button" class="crx_watch_del" data-crx-watch-del="' + crx_esc(w.id) + '">删除</button>' +
          '</div>' +
        '</div>';
    }).join('');
  }

  function crx_load_watch() {
    if (!crx_token()) {
      crx_watch_badge(0);
      crx_render_watch_list([]);
      return Promise.resolve([]);
    }
    return crx_request('/watch/list').then(function (data) {
      var list = data.list || [];
      crx_render_watch_list(list);
      return list;
    }).catch(function () {
      return [];
    });
  }

  function crx_subscribe_watch(btn) {
    if (!crx_token()) {
      if (!crx_login_tip_shown) {
        crx_login_tip_shown = true;
        crx_toast('请先登录后再监控余票', 'warn');
        setTimeout(function () { location.href = 'login.html'; }, 1200);
      }
      return;
    }
    var q = crx_params();
    var payload = {
      trainNo: btn.getAttribute('data-crx-watch'),
      travelDate: q.date || '',
      fromName: q.from || '',
      toName: q.to || '',
      seatType: '二等座'
    };
    if (!payload.travelDate) {
      crx_toast('缺少乘车日期，请先选择出发日', 'warn');
      return;
    }
    btn.disabled = true;
    crx_request('/watch', { method: 'POST', body: payload }).then(function () {
      btn.textContent = '已监控';
      crx_toast('已加入捡漏监控，有票会立刻提醒', 'ok');
      crx_load_watch();
      crx_start_poll();
    }).catch(function (err) {
      btn.disabled = false;
      crx_toast(err.message || '订阅失败', 'warn');
    });
  }

  function crx_unsubscribe(id) {
    crx_request('/watch/' + id, { method: 'DELETE' }).then(function () {
      crx_toast('已取消监控', 'ok');
      crx_load_watch();
    }).catch(function (err) {
      crx_toast(err.message || '取消失败', 'warn');
    });
  }

  function crx_poll_once() {
    if (!crx_token()) return;
    crx_request('/watch/check').then(function (data) {
      var hits = data.hits || [];
      if (!hits.length) return;
      var first = hits[0];
      crx_toast('捡漏成功！' + first.trainNo + ' ' + first.travelDate + ' 已有 ' + first.seatLeft + ' 张余票', 'ok');
      crx_beep();
      crx_load_watch();
    }).catch(function () { /* 轮询失败静默 */ });
  }

  function crx_start_poll() {
    if (crx_poll_timer) return;
    crx_poll_timer = setInterval(crx_poll_once, 12000);
  }

  function crx_open_drawer(open) {
    var drawer = crx_el('crx_watch_drawer');
    if (!drawer) return;
    drawer.className = open ? 'crx_watch_drawer crx_watch_drawer_show' : 'crx_watch_drawer';
    if (open) crx_load_watch();
  }

  // ============ 初始化 ============
  function crx_load_all() {
    var q = crx_params();
    var box = crx_el('crx_plan');
    if (!box) return;
    if (!q.from || !q.to) {
      box.style.display = 'none';
      return;
    }
    box.style.display = '';
    var date = q.date || '';
    Promise.all([
      crx_request('/plan/calendar?from=' + encodeURIComponent(q.from) + '&to=' + encodeURIComponent(q.to) + '&days=14'),
      crx_request('/plan/advice?from=' + encodeURIComponent(q.from) + '&to=' + encodeURIComponent(q.to) + '&date=' + encodeURIComponent(date))
    ]).then(function (res) {
      crx_render_calendar(res[0]);
      crx_render_cards(res[1]);
      crx_render_alts(res[1]);
    }).catch(function (err) {
      var cards = crx_el('crx_plan_cards');
      if (cards) cards.innerHTML = '<div class="crx_plan_empty">建议加载失败：' + crx_esc(err.message || '未知错误') + '</div>';
    });
  }

  function crx_bind() {
    var refresh = crx_el('crx_plan_refresh_btn');
    if (refresh) {
      refresh.addEventListener('click', function () {
        crx_load_all();
        crx_toast('已重新计算购票建议', 'ok');
      });
    }
    var watch_btn = crx_el('crx_plan_watch_btn');
    if (watch_btn) {
      watch_btn.addEventListener('click', function () { crx_open_drawer(true); });
    }
    var close = crx_el('crx_watch_close');
    if (close) close.addEventListener('click', function () { crx_open_drawer(false); });
    var mask = crx_el('crx_watch_mask');
    if (mask) mask.addEventListener('click', function () { crx_open_drawer(false); });

    var cards = crx_el('crx_plan_cards');
    if (cards) {
      cards.addEventListener('click', function (e) {
        var btn = e.target.closest ? e.target.closest('[data-crx-watch]') : null;
        if (btn) { crx_subscribe_watch(btn); return; }
        var card = e.target.closest ? e.target.closest('.crx_plan_card') : null;
        if (card) {
          var results = document.getElementById('crx_result_body') || document.querySelector('.crx_qt_result');
          if (results) results.scrollIntoView({ behavior: 'smooth', block: 'start' });
        }
      });
    }

    var body = crx_el('crx_watch_body');
    if (body) {
      body.addEventListener('click', function (e) {
        var del = e.target.closest ? e.target.closest('[data-crx-watch-del]') : null;
        if (del) crx_unsubscribe(del.getAttribute('data-crx-watch-del'));
      });
    }

    window.addEventListener('resize', function () {
      if (crx_chart) crx_chart.resize();
    });

    // 日期带切换后（URL 变化）自动重算
    setInterval(function () {
      if (location.search === crx_last_search) return;
      crx_last_search = location.search;
      crx_load_all();
    }, 1200);
  }

  document.addEventListener('DOMContentLoaded', function () {
    crx_last_search = location.search;
    crx_bind();
    crx_load_all();
    crx_load_watch();
    if (crx_token()) crx_start_poll();
  });
})();
