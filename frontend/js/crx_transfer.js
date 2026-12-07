/*
  姓名：【caorunxian】 | 学号：【24001010213】 |
  时间：2026-12-07 | 大模型：DeepSeek-V4.1-Flash

  中转接续页脚本：站点联想、偏好权重、方案卡选中、Canvas 路径动画、URL 同步
  依赖：crx-api.js、crx-common.js（需先引入）
*/
(function () {
  'use strict';

  var crx_util = window.CrxCommon.util;
  var crx_esc = crx_util.escapeHtml;

  var CRX_TYPE_CLASS = {
    G: 'crx_type_g', D: 'crx_type_d', C: 'crx_type_c',
    Z: 'crx_type_z', T: 'crx_type_t', K: 'crx_type_k'
  };
  var CRX_PLAN_NAMES = ['方案一', '方案二', '方案三'];
  // 偏好 → 时间 / 价格 / 换乘 三项目标权重
  var CRX_WEIGHTS = {
    '综合推荐': { time: 0.5, price: 0.3, transfer: 0.2 },
    '时间优先': { time: 0.7, price: 0.2, transfer: 0.1 },
    '价格优先': { time: 0.2, price: 0.6, transfer: 0.2 },
    '少换乘': { time: 0.3, price: 0.2, transfer: 0.5 }
  };
  var CRX_CANVAS_W = 1000;
  var CRX_CANVAS_H = 220;

  var crx_el = {
    form: document.getElementById('crx_tp_form'),
    from: document.getElementById('crx_tp_from'),
    to: document.getElementById('crx_tp_to'),
    fromCtrl: document.getElementById('crx_tp_from_ctrl'),
    toCtrl: document.getElementById('crx_tp_to_ctrl'),
    swap: document.getElementById('crx_tp_swap'),
    pref: document.getElementById('crx_tp_pref'),
    route: document.getElementById('crx_tp_route'),
    meta: document.getElementById('crx_tp_meta'),
    hint: document.getElementById('crx_tp_canvas_hint'),
    plans: document.getElementById('crx_tp_plans'),
    canvas: document.getElementById('crx_tp_canvas')
  };

  var crx_state = {
    from: '',
    to: '',
    result: null,
    selected: 0
  };
  var crx_raf = 0;

  /* ---------- 站点联想 ---------- */
  function crx_bind_suggest(input, box) {
    if (!input || !box) return;
    var crx_seq = 0;

    function crx_close() {
      box.classList.remove('crx_show');
      box.innerHTML = '';
    }

    var crx_search = crx_util.debounce(function (kw) {
      var crx_current = ++crx_seq;
      CrxApi.stationList(kw).then(function (data) {
        if (crx_current !== crx_seq) return;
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
        console.error('[中转接续] 站点联想失败', err);
        crx_close();
      });
    }, 300);

    input.addEventListener('input', function () {
      input.parentNode.classList.remove('crx_error');
      var kw = input.value.trim();
      if (!kw) {
        crx_seq++;
        crx_close();
        return;
      }
      crx_search(kw);
    });

    input.addEventListener('blur', function () {
      setTimeout(crx_close, 160);
    });

    box.addEventListener('mousedown', function (e) {
      var btn = e.target.closest ? e.target.closest('[data-crx-station]') : null;
      if (!btn) return;
      e.preventDefault();
      input.value = btn.getAttribute('data-crx-station');
      input.parentNode.classList.remove('crx_error');
      crx_close();
    });
  }

  /* ---------- URL 同步 ---------- */
  function crx_read_url() {
    var q = new URLSearchParams(location.search);
    crx_state.from = q.get('from') || '大连北';
    crx_state.to = q.get('to') || '哈尔滨西';
    crx_el.from.value = crx_state.from;
    crx_el.to.value = crx_state.to;
  }

  function crx_sync_url() {
    var q = new URLSearchParams();
    q.set('from', crx_state.from);
    q.set('to', crx_state.to);
    history.replaceState(null, '', location.pathname + '?' + q.toString());
  }

  /* ---------- 渲染 ---------- */
  function crx_type_badge(type) {
    var cls = CRX_TYPE_CLASS[type] || 'crx_type_other';
    return '<span class="crx_train_type ' + cls + '">' + crx_esc(type) + '</span>';
  }

  function crx_route_html() {
    if (!crx_state.from || !crx_state.to) return '请选择出发站与到达站';
    return crx_esc(crx_state.from) +
      '<i class="crx_icon crx_icon_arrow_right"></i>' + crx_esc(crx_state.to);
  }

  function crx_render_plans() {
    var plans = (crx_state.result && crx_state.result.plans) || [];
    var html = '';

    if (!plans.length) {
      crx_el.plans.innerHTML = '<div class="crx_empty crx_result_empty crx_tp_empty">' +
        '<i class="crx_icon crx_icon_train"></i>' +
        '<p class="crx_empty_title">暂无可行中转方案</p>' +
        '<p class="crx_empty_tip">建议更换出发 / 到达车站，或选择其他出行日期后重试</p>' +
        '<button type="button" class="crx_btn crx_btn_ghost" data-crx-retry="plan">重新规划</button>' +
        '</div>';
      crx_el.meta.textContent = '共 0 套方案';
      crx_el.hint.textContent = '暂无可展示路径';
      crx_clear_canvas();
      return;
    }

    plans.slice(0, 3).forEach(function (plan, index) {
      var legs = plan.legs || [];
      var legHtml = legs.map(function (leg, legIndex) {
        return '<div class="crx_tp_leg">' +
          '<span class="crx_tp_leg_no">第 ' + (legIndex + 1) + ' 段</span>' +
          crx_type_badge(leg.trainType) +
          '<a class="crx_train_code" href="detail.html?id=' + encodeURIComponent(leg.trainId) + '">' +
            crx_esc(leg.trainNo) + '</a>' +
          '<span class="crx_tp_leg_time">' + crx_esc(leg.departTime) + ' → ' + crx_esc(leg.arriveTime) + '</span>' +
          '<span class="crx_tp_leg_dur">历时 ' + crx_esc(crx_util.duration(leg.durationMin)) + '</span>' +
          '<span class="crx_tp_leg_price">二等座 ' + crx_util.money(leg.priceSecond) + '</span>' +
          '</div>';
      }).join('');

      html += '<article class="crx_tp_plan' + (index === 0 ? ' crx_active' : '') +
        '" data-crx-plan="' + index + '" role="button" tabindex="0" aria-pressed="' + (index === 0) + '">' +
        '<div class="crx_tp_plan_head">' +
          '<span class="crx_tp_plan_badge">' + CRX_PLAN_NAMES[index] + '</span>' +
          '<span class="crx_tp_plan_stat"><i class="crx_icon crx_icon_swap"></i>换乘 ' +
            (Number(plan.transferCount) || 0) + ' 次</span>' +
          '<span class="crx_tp_plan_stat"><i class="crx_icon crx_icon_clock"></i>总耗时 ' +
            crx_esc(crx_util.duration(plan.totalMinutes)) + '</span>' +
          '<span class="crx_tp_plan_price">' + crx_util.money(plan.totalPrice) + '</span>' +
        '</div>' +
        '<div class="crx_tp_plan_sub">' +
          '<span>换乘等待 ' + crx_esc(crx_util.duration(plan.waitMinutes)) + '</span>' +
          '<span>综合评分 ' + Number(plan.score || 0).toFixed(3) + '</span>' +
        '</div>' +
        '<div class="crx_tp_legs">' + legHtml + '</div>' +
        '</article>';
    });

    crx_el.plans.innerHTML = html;
    crx_el.meta.textContent = '共 ' + plans.slice(0, 3).length + ' 套方案 · 评分越低越优';
    crx_state.selected = 0;
    crx_draw_plan(plans[0]);
  }

  function crx_select_plan(index) {
    var plans = (crx_state.result && crx_state.result.plans) || [];
    if (!plans[index]) return;
    crx_state.selected = index;
    var cards = crx_el.plans.querySelectorAll('[data-crx-plan]');
    Array.prototype.forEach.call(cards, function (card) {
      var isActive = Number(card.getAttribute('data-crx-plan')) === index;
      card.classList.toggle('crx_active', isActive);
      card.setAttribute('aria-pressed', isActive ? 'true' : 'false');
    });
    crx_draw_plan(plans[index]);
  }

  /* ---------- Canvas 路径图 ---------- */
  function crx_canvas_ctx() {
    var canvas = crx_el.canvas;
    var dpr = window.devicePixelRatio || 1;
    canvas.width = CRX_CANVAS_W * dpr;
    canvas.height = CRX_CANVAS_H * dpr;
    canvas.style.width = CRX_CANVAS_W + 'px';
    canvas.style.height = CRX_CANVAS_H + 'px';
    var ctx = canvas.getContext('2d');
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    return ctx;
  }

  function crx_clear_canvas() {
    if (crx_raf) {
      cancelAnimationFrame(crx_raf);
      crx_raf = 0;
    }
    var ctx = crx_canvas_ctx();
    ctx.clearRect(0, 0, CRX_CANVAS_W, CRX_CANVAS_H);
  }

  // 站名序列：首段出发站 + 换乘站 + 末段到达站
  function crx_plan_stations(plan) {
    var names = [crx_state.from];
    var transferCount = Math.max(0, (plan.legs || []).length - 1);
    for (var i = 0; i < transferCount; i++) {
      names.push('换乘 ' + (i + 1));
    }
    names.push(crx_state.to);
    return names;
  }

  function crx_make_points(names) {
    var left = 80;
    var right = CRX_CANVAS_W - 80;
    var y = 118;
    var step = names.length > 1 ? (right - left) / (names.length - 1) : 0;
    return names.map(function (name, index) {
      return { x: left + step * index, y: y, name: name };
    });
  }

  function crx_draw_static(ctx, points) {
    ctx.clearRect(0, 0, CRX_CANVAS_W, CRX_CANVAS_H);

    // 背景参考线
    ctx.strokeStyle = '#eef2f8';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(40, 40);
    ctx.lineTo(CRX_CANVAS_W - 40, 40);
    ctx.moveTo(40, 180);
    ctx.lineTo(CRX_CANVAS_W - 40, 180);
    ctx.stroke();

    // 主线
    ctx.strokeStyle = '#cfd9e8';
    ctx.lineWidth = 8;
    ctx.lineCap = 'round';
    ctx.beginPath();
    points.forEach(function (p, index) {
      if (index === 0) ctx.moveTo(p.x, p.y);
      else ctx.lineTo(p.x, p.y);
    });
    ctx.stroke();

    ctx.strokeStyle = '#2673d9';
    ctx.lineWidth = 4;
    ctx.beginPath();
    points.forEach(function (p, index) {
      if (index === 0) ctx.moveTo(p.x, p.y);
      else ctx.lineTo(p.x, p.y);
    });
    ctx.stroke();

    // 节点与标注
    points.forEach(function (p, index) {
      var isStart = index === 0;
      var isEnd = index === points.length - 1;
      ctx.beginPath();
      ctx.arc(p.x, p.y, isStart || isEnd ? 9 : 7, 0, Math.PI * 2);
      ctx.fillStyle = isEnd ? '#ff7a1a' : (isStart ? '#2673d9' : '#ffffff');
      ctx.fill();
      ctx.lineWidth = 3;
      ctx.strokeStyle = isEnd ? '#ff7a1a' : '#2673d9';
      ctx.stroke();

      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillStyle = '#333333';
      ctx.font = 'bold 15px "Microsoft YaHei", sans-serif';
      ctx.fillText(p.name, p.x, p.y - 32);

      ctx.fillStyle = '#999999';
      ctx.font = '12px "Microsoft YaHei", sans-serif';
      ctx.fillText(isStart ? '起点' : (isEnd ? '终点' : '换乘'), p.x, p.y + 30);
    });
  }

  function crx_point_at(points, t) {
    var segments = [];
    var total = 0;
    for (var i = 0; i < points.length - 1; i++) {
      var dx = points[i + 1].x - points[i].x;
      var dy = points[i + 1].y - points[i].y;
      var len = Math.sqrt(dx * dx + dy * dy);
      segments.push({ from: points[i], to: points[i + 1], len: len });
      total += len;
    }
    if (!total) return points[0];
    var dist = t * total;
    for (var j = 0; j < segments.length; j++) {
      if (dist <= segments[j].len) {
        var ratio = segments[j].len ? dist / segments[j].len : 0;
        return {
          x: segments[j].from.x + (segments[j].to.x - segments[j].from.x) * ratio,
          y: segments[j].from.y + (segments[j].to.y - segments[j].from.y) * ratio
        };
      }
      dist -= segments[j].len;
    }
    return points[points.length - 1];
  }

  function crx_draw_plan(plan) {
    if (crx_raf) {
      cancelAnimationFrame(crx_raf);
      crx_raf = 0;
    }
    if (!plan) {
      crx_clear_canvas();
      return;
    }

    var ctx = crx_canvas_ctx();
    var points = crx_make_points(crx_plan_stations(plan));
    var startTime = null;
    var crx_cycle = 4200;

    function crx_frame(now) {
      if (startTime === null) startTime = now;
      crx_draw_static(ctx, points);

      var t = ((now - startTime) % crx_cycle) / crx_cycle;
      var pos = crx_point_at(points, t);

      ctx.beginPath();
      ctx.arc(pos.x, pos.y, 7, 0, Math.PI * 2);
      ctx.fillStyle = '#ff7a1a';
      ctx.fill();
      ctx.lineWidth = 2;
      ctx.strokeStyle = '#ffffff';
      ctx.stroke();

      crx_raf = requestAnimationFrame(crx_frame);
    }

    crx_raf = requestAnimationFrame(crx_frame);
    crx_el.hint.textContent = '方案' + '一二三'.charAt(crx_state.selected) + '：' +
      (points.length - 2) + ' 个换乘节点，橙色圆点为行进位置';
  }

  /* ---------- 数据加载 ---------- */
  function crx_show_error(err) {
    console.error('[中转接续] 方案规划失败', err);
    crx_el.meta.textContent = '';
    crx_el.hint.textContent = '规划失败';
    crx_clear_canvas();
    crx_el.plans.innerHTML = '<div class="crx_empty crx_result_empty crx_tp_empty">' +
      '<i class="crx_icon crx_icon_error"></i>' +
      '<p class="crx_empty_title">中转方案规划失败</p>' +
      '<p class="crx_empty_tip">' + crx_esc((err && err.message) || '请检查网络或后端服务后重试') + '</p>' +
      '<button type="button" class="crx_btn crx_btn_ghost" data-crx-retry="plan">重新规划</button>' +
      '</div>';
  }

  function crx_load_plan() {
    var from = crx_el.from.value.trim();
    var to = crx_el.to.value.trim();
    if (!from || !to) {
      crx_el.plans.innerHTML = '<div class="crx_empty crx_result_empty crx_tp_empty">' +
        '<i class="crx_icon crx_icon_location"></i>' +
        '<p class="crx_empty_title">请填写出发站与到达站</p>' +
        '<p class="crx_empty_tip">支持简拼、全拼或汉字输入，可从联想列表中选择车站</p>' +
        '</div>';
      return;
    }
    if (from === to) {
      CrxCommon.toast('出发站与到达站不能相同', 'error');
      return;
    }

    crx_state.from = from;
    crx_state.to = to;
    crx_sync_url();

    crx_el.route.innerHTML = crx_route_html();
    crx_el.meta.textContent = '方案规划中…';
    crx_el.hint.textContent = '方案规划中…';
    crx_el.plans.innerHTML = '<div class="crx_loading">中转方案规划中…</div>';
    crx_clear_canvas();

    var weights = CRX_WEIGHTS[crx_el.pref.value] || CRX_WEIGHTS['综合推荐'];

    CrxApi.transferPlan({
      from: from,
      to: to,
      weights: JSON.stringify(weights)
    }).then(function (data) {
      console.log('[中转接续] 中转方案返回数据', data);
      crx_state.result = data || { plans: [] };
      crx_render_plans();
    }).catch(function (err) {
      crx_state.result = null;
      crx_show_error(err);
    });
  }

  /* ---------- 事件绑定 ---------- */
  crx_bind_suggest(crx_el.from, document.getElementById('crx_tp_from_suggest'));
  crx_bind_suggest(crx_el.to, document.getElementById('crx_tp_to_suggest'));

  crx_el.form.addEventListener('submit', function (e) {
    e.preventDefault();
    crx_load_plan();
  });

  crx_el.pref.addEventListener('change', function () {
    crx_load_plan();
  });

  crx_el.swap.addEventListener('click', function () {
    var tmp = crx_el.from.value;
    crx_el.from.value = crx_el.to.value;
    crx_el.to.value = tmp;
    crx_load_plan();
  });

  crx_el.plans.addEventListener('click', function (e) {
    var retry = e.target.closest ? e.target.closest('[data-crx-retry]') : null;
    if (retry) {
      crx_load_plan();
      return;
    }
    var card = e.target.closest ? e.target.closest('[data-crx-plan]') : null;
    if (!card) return;
    crx_select_plan(Number(card.getAttribute('data-crx-plan')));
  });

  crx_el.plans.addEventListener('keydown', function (e) {
    if (e.key !== 'Enter' && e.key !== ' ') return;
    var card = e.target.closest ? e.target.closest('[data-crx-plan]') : null;
    if (!card) return;
    e.preventDefault();
    crx_select_plan(Number(card.getAttribute('data-crx-plan')));
  });

  window.addEventListener('resize', crx_util.debounce(function () {
    var plans = (crx_state.result && crx_state.result.plans) || [];
    if (plans[crx_state.selected]) crx_draw_plan(plans[crx_state.selected]);
  }, 200));

  /* ---------- 初始化 ---------- */
  crx_read_url();
  crx_el.route.innerHTML = crx_route_html();
  crx_load_plan();
})();
