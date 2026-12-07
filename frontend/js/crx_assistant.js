/*
  姓名：【caorunxian】 | 学号：【24001010213】 |
  时间：2026-12-07 | 大模型：DeepSeek-V4.1-Flash

  AI 行程助手脚本：自然语言解析、条件标签、直达车次、无直达转中转方案
  依赖：crx-api.js、crx-common.js（需先引入）
*/
(function () {
  'use strict';

  var crx_util = window.CrxCommon.util;
  var crx_esc = crx_util.escapeHtml;

  var CRX_TIME_LABEL = {
    morning: '上午',
    afternoon: '下午',
    evening: '晚上',
    night: '凌晨',
    all: '全天'
  };
  var CRX_TYPE_NAMES = {
    G: '高速动车', D: '动车', C: '城际',
    Z: '直达特快', T: '特快', K: '快速'
  };
  var CRX_TYPE_CLASS = {
    G: 'crx_type_g', D: 'crx_type_d', C: 'crx_type_c',
    Z: 'crx_type_z', T: 'crx_type_t', K: 'crx_type_k'
  };
  var CRX_PLAN_NAMES = ['方案一', '方案二', '方案三'];
  var CRX_AI_FALLBACK = [
    '明天上午从大连北到沈阳，两个人',
    '后天从大连北到哈尔滨西，便宜点',
    '周五从沈阳到大连北，赶时间',
    '明天从北京南到上海虹桥，一个人'
  ];

  var crx_el = {
    text: document.getElementById('crx_ai_text'),
    counter: document.getElementById('crx_ai_counter'),
    btn: document.getElementById('crx_ai_parse_btn'),
    result: document.getElementById('crx_ai_result')
  };

  var crx_last_intent = null;
  var crx_parsing = false;

  /* ---------- 通用片段 ---------- */
  function crx_type_badge(type) {
    var cls = CRX_TYPE_CLASS[type] || 'crx_type_other';
    return '<span class="crx_train_type ' + cls + '">' + crx_esc(type) + '</span>';
  }

  function crx_tag_html(label, value) {
    return '<span class="crx_ai_tag">' +
      '<span class="crx_ai_tag_label">' + crx_esc(label) + '</span>' +
      '<span class="crx_ai_tag_value">' + crx_esc(value) + '</span>' +
      '</span>';
  }

  function crx_empty_html(icon, title, tip, retryAction, retryText) {
    return '<div class="crx_empty crx_ai_empty">' +
      '<i class="crx_icon crx_icon_' + icon + '"></i>' +
      '<p class="crx_empty_title">' + crx_esc(title) + '</p>' +
      '<p class="crx_empty_tip">' + crx_esc(tip) + '</p>' +
      (retryAction ? '<button type="button" class="crx_btn crx_btn_ghost" data-crx-ai-retry="' +
        retryAction + '">' + crx_esc(retryText || '重试') + '</button>' : '') +
      '</div>';
  }

  function crx_set_loading(loading) {
    crx_parsing = loading;
    crx_el.btn.disabled = loading;
    var label = crx_el.btn.querySelector('span');
    if (label) label.textContent = loading ? '解析中…' : '智能解析';
  }

  function crx_no_plan_html(intent) {
    var chips = CRX_AI_FALLBACK.map(function (text) {
      return '<button type="button" class="crx_ai_try_chip" data-crx-ai-example="' +
        crx_esc(text) + '">' + crx_esc(text) + '</button>';
    }).join('');
    return '<div class="crx_empty crx_ai_empty">' +
      '<i class="crx_icon crx_icon_train"></i>' +
      '<p class="crx_empty_title">' +
        crx_esc(intent.from || '') + ' → ' + crx_esc(intent.to || '') +
        ' 暂无直达或中转方案</p>' +
      '<p class="crx_empty_tip">可以更换日期或车站，也可以直接试下面这些有数据的行程：</p>' +
      '<div class="crx_ai_try_chips">' + chips + '</div>' +
      '<button type="button" class="crx_btn crx_btn_ghost" data-crx-ai-retry="query">重新查询</button>' +
      '</div>';
  }

  function crx_update_counter() {
    crx_el.counter.textContent = crx_el.text.value.length + ' / 200';
  }

  /* ---------- 解析结果卡 ---------- */
  function crx_parse_html(intent, source) {
    var timeRange = CRX_TIME_LABEL[intent.timeRange] || '全天';
    var trainType = (intent.trainType && intent.trainType.length)
      ? intent.trainType.map(function (t) { return t + ' ' + (CRX_TYPE_NAMES[t] || '列车'); }).join('、')
      : '不限';
    var weight = (intent.prefer && intent.prefer.weight) || { time: 0.5, price: 0.3, transfer: 0.2 };
    var transferText = (intent.prefer && intent.prefer.transfer === 'none') ? '不想换乘' : '可接受换乘';

    var tags = [
      crx_tag_html('出发', intent.from || '未识别'),
      crx_tag_html('到达', intent.to || '未识别'),
      crx_tag_html('日期', intent.date || '未指定'),
      crx_tag_html('时段', timeRange),
      crx_tag_html('人数', (Number(intent.passengers) || 1) + ' 人'),
      crx_tag_html('车次类型', trainType),
      crx_tag_html('换乘偏好', transferText),
      crx_tag_html('权重', '时间 ' + Number(weight.time) + ' · 价格 ' + Number(weight.price) +
        ' · 换乘 ' + Number(weight.transfer))
    ].join('');

    var sourceHtml = source === 'llm'
      ? '<span class="crx_ai_source crx_ai_source_llm"><i class="crx_icon crx_icon_speed"></i> LLM 解析</span>'
      : '<span class="crx_ai_source crx_ai_source_rule"><i class="crx_icon crx_icon_settings"></i> 规则解析降级</span>';

    return '<div class="crx_ai_parse_card">' +
      '<div class="crx_ai_parse_head">' +
        '<span class="crx_ai_parse_title"><i class="crx_icon crx_icon_speed"></i> 解析结果</span>' +
        sourceHtml +
      '</div>' +
      '<div class="crx_ai_tags">' + tags + '</div>' +
      '</div>';
  }

  function crx_clarify_html(intent) {
    return '<div class="crx_ai_clarify">' +
      '<i class="crx_icon crx_icon_help"></i>' +
      '<div>' +
        '<p class="crx_ai_clarify_title">还需要补充一点信息</p>' +
        '<p class="crx_ai_clarify_text">' + crx_esc(intent.clarifyQuestion || '请补充出发站与到达站') + '</p>' +
      '</div>' +
      '</div>';
  }

  /* ---------- 车次列表 ---------- */
  function crx_trains_html(list, intent) {
    var cards = list.map(function (item) {
      var left = Number(item.seatLeft) || 0;
      var seat = left > 0
        ? '<span class="crx_ai_train_seat">余票 ' + left + ' 张</span>'
        : '<span class="crx_ai_train_seat crx_ai_train_seat_none">无票</span>';
      return '<article class="crx_ai_train">' +
        '<div class="crx_ai_train_no">' +
          crx_type_badge(item.trainType) +
          '<span class="crx_train_code">' + crx_esc(item.trainNo) + '</span>' +
          '<span class="crx_ai_train_kind">' + crx_esc(CRX_TYPE_NAMES[item.trainType] || '列车') + '</span>' +
        '</div>' +
        '<div class="crx_ai_train_time">' +
          '<div class="crx_ai_train_station"><strong>' + crx_esc(item.departTime) + '</strong>' +
            '<span>' + crx_esc(item.fromName) + '</span></div>' +
          '<div class="crx_ai_train_arrow"><i class="crx_icon crx_icon_arrow_right"></i>' +
            '<span>' + crx_esc(crx_util.duration(item.durationMin)) + '</span></div>' +
          '<div class="crx_ai_train_station"><strong>' + crx_esc(item.arriveTime) + '</strong>' +
            '<span>' + crx_esc(item.toName) + '</span></div>' +
        '</div>' +
        '<div class="crx_ai_train_side">' +
          '<span class="crx_ai_train_price">' + crx_util.money(item.priceSecond) + '</span>' +
          seat +
          '<a class="crx_btn crx_btn_ghost crx_btn_sm" href="detail.html?id=' +
            encodeURIComponent(item.id) + '">查看详情</a>' +
        '</div>' +
        '</article>';
    }).join('');

    return '<div class="crx_ai_body_head">' +
      '<span class="crx_ai_body_title"><i class="crx_icon crx_icon_train"></i> 为你找到 ' +
        list.length + ' 趟车次</span>' +
      '<span class="crx_ai_body_sub">' + crx_esc(intent.from) + ' → ' + crx_esc(intent.to) + '</span>' +
      '</div>' +
      '<div class="crx_ai_trains">' + cards + '</div>';
  }

  /* ---------- 中转方案摘要 ---------- */
  function crx_transfer_html(plans, intent) {
    var link = 'transfer.html?from=' + encodeURIComponent(intent.from) +
      '&to=' + encodeURIComponent(intent.to);
    var items = plans.slice(0, 3).map(function (plan, index) {
      return '<a class="crx_ai_transfer_item" href="' + link + '">' +
        '<span class="crx_ai_transfer_badge">' + CRX_PLAN_NAMES[index] + '</span>' +
        '<span class="crx_ai_transfer_stat">换乘 ' + (Number(plan.transferCount) || 0) + ' 次</span>' +
        '<span class="crx_ai_transfer_stat">总耗时 ' + crx_esc(crx_util.duration(plan.totalMinutes)) + '</span>' +
        '<span class="crx_ai_transfer_price">' + crx_util.money(plan.totalPrice) + '</span>' +
        '</a>';
    }).join('');

    return '<div class="crx_ai_body_head">' +
      '<span class="crx_ai_body_title"><i class="crx_icon crx_icon_history"></i> 未找到直达车次，为你找到中转方案</span>' +
      '<span class="crx_ai_body_sub">' + crx_esc(intent.from) + ' → ' + crx_esc(intent.to) + '</span>' +
      '</div>' +
      '<div class="crx_ai_transfer_list">' + items + '</div>' +
      '<p class="crx_ai_transfer_tip">点击方案可前往中转接续页查看完整路径与车次信息</p>';
  }

  /* ---------- 接口调用 ---------- */
  function crx_query_transfer(intent, body) {
    body.innerHTML = '<div class="crx_loading">未找到直达车次，正在规划中转方案…</div>';
    CrxApi.transferPlan({ from: intent.from, to: intent.to }).then(function (data) {
      console.log('[AI 助手] 中转方案返回数据', data);
      var plans = (data && data.plans) || [];
      if (!plans.length) {
        body.innerHTML = crx_no_plan_html(intent);
        return;
      }
      body.innerHTML = crx_transfer_html(plans, intent);
    }).catch(function (err) {
      console.error('[AI 助手] 中转方案查询失败', err);
      body.innerHTML = crx_empty_html('error', '中转方案查询失败',
        (err && err.message) || '请检查网络或后端服务后重试', 'query', '重新查询');
    });
  }

  function crx_query_trains(intent) {
    var body = document.getElementById('crx_ai_body');
    if (!body) return;
    var type = (intent.trainType && intent.trainType[0]) || '';
    body.innerHTML = '<div class="crx_loading">车次查询中…</div>';

    CrxApi.trainList({
      from: intent.from,
      to: intent.to,
      type: type,
      page: 1,
      size: 8
    }).then(function (data) {
      console.log('[AI 助手] 车次查询返回数据', data);
      var list = (data && data.list) || [];
      if (!list.length) {
        crx_query_transfer(intent, body);
        return;
      }
      body.innerHTML = crx_trains_html(list, intent);
    }).catch(function (err) {
      console.error('[AI 助手] 车次查询失败', err);
      body.innerHTML = crx_empty_html('error', '车次查询失败',
        (err && err.message) || '请检查网络或后端服务后重试', 'query', '重新查询');
    });
  }

  /* ---------- 解析主流程 ---------- */
  function crx_parse() {
    if (crx_parsing) return;
    var text = crx_el.text.value.trim();
    if (!text) {
      CrxCommon.toast('请先输入行程描述', 'error');
      crx_el.text.focus();
      return;
    }

    crx_set_loading(true);
    crx_el.result.innerHTML = '<div class="crx_loading">正在理解你的行程…</div>';

    CrxApi.aiParse(text).then(function (data) {
      console.log('[AI 助手] 解析返回数据', data);
      var intent = (data && data.intent) || {};
      var source = (data && data.source) || 'rule';
      if (data && data.error) {
        console.warn('[AI 助手] 大模型解析降级原因：', data.error);
      }
      crx_last_intent = intent;

      crx_el.result.innerHTML = crx_parse_html(intent, source) +
        '<div class="crx_ai_body" id="crx_ai_body"></div>';

      if (intent.needClarify) {
        document.getElementById('crx_ai_body').innerHTML = crx_clarify_html(intent);
        return;
      }
      if (!intent.from || !intent.to) {
        document.getElementById('crx_ai_body').innerHTML = crx_clarify_html(intent);
        return;
      }
      crx_query_trains(intent);
    }).catch(function (err) {
      console.error('[AI 助手] 行程解析失败', err);
      crx_el.result.innerHTML = crx_empty_html('error', '行程解析失败',
        (err && err.message) || '请检查网络或后端服务后重试', 'parse', '重新解析');
    }).then(function () {
      crx_set_loading(false);
    });
  }

  /* ---------- 事件绑定 ---------- */
  crx_el.text.addEventListener('input', crx_update_counter);

  crx_el.btn.addEventListener('click', crx_parse);

  crx_el.text.addEventListener('keydown', function (e) {
    if ((e.ctrlKey || e.metaKey) && e.key === 'Enter') {
      e.preventDefault();
      crx_parse();
    }
  });

  Array.prototype.forEach.call(document.querySelectorAll('[data-crx-example]'), function (btn) {
    btn.addEventListener('click', function () {
      crx_el.text.value = btn.getAttribute('data-crx-example');
      crx_update_counter();
      crx_el.text.focus();
    });
  });

  crx_el.result.addEventListener('click', function (e) {
    var ex = e.target.closest ? e.target.closest('[data-crx-ai-example]') : null;
    if (ex) {
      crx_el.text.value = ex.getAttribute('data-crx-ai-example');
      crx_update_counter();
      crx_parse();
      return;
    }
    var btn = e.target.closest ? e.target.closest('[data-crx-ai-retry]') : null;
    if (!btn) return;
    var action = btn.getAttribute('data-crx-ai-retry');
    if (action === 'parse') {
      crx_parse();
    } else if (action === 'query' && crx_last_intent) {
      crx_query_trains(crx_last_intent);
    }
  });

  crx_update_counter();
})();
