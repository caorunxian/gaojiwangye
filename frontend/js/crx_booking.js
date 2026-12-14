/*
  姓名：【caorunxian】 | 学号：【24001010213】 |
  时间：2026-12-07 | 大模型：DeepSeek-V4.1-Flash

  订单确认页脚本：登录拦截、车次行程渲染、表单校验、下单与成功面板
  依赖：crx-api.js、crx-common.js（需先引入）
*/
(function () {
  'use strict';

  var crx_util = window.CrxCommon.util;
  var crx_esc = crx_util.escapeHtml;

  var CRX_TYPE_NAMES = {
    G: '高速动车', D: '动车', C: '城际', Z: '直达特快', T: '特快', K: '快速'
  };
  var CRX_TYPE_CLASS = {
    G: 'crx_type_g', D: 'crx_type_d', C: 'crx_type_c',
    Z: 'crx_type_z', T: 'crx_type_t', K: 'crx_type_k'
  };

  var crx_body = document.getElementById('crx_booking_body');
  var crx_params = new URLSearchParams(location.search);
  var crx_train_id_raw = (crx_params.get('trainId') || '').trim();
  var crx_seat_param = (crx_params.get('seatType') || '').trim();
  var crx_seat_type = crx_seat_param === '一等座' ? '一等座' : '二等座';
  var crx_seg_from = (crx_params.get('from') || '').trim();
  var crx_seg_to = (crx_params.get('to') || '').trim();
  var crx_seg_date = (crx_params.get('date') || '').trim();

  var crx_train = null;

  /* ============ 登录拦截 ============ */
  if (!CrxApi.getToken()) {
    var crx_back = location.pathname.split('/').pop() + location.search;
    location.replace('login.html?redirect=' + encodeURIComponent(crx_back));
    return;
  }

  /* ============ 工具与空态 ============ */
  function crx_render_empty(title, tip) {
    if (!crx_body) return;
    crx_body.innerHTML = '<div class="crx_card">' +
      '<div class="crx_booking_empty">' +
        '<i class="crx_icon crx_icon_train"></i>' +
        '<p class="crx_booking_empty_title">' + crx_esc(title) + '</p>' +
        '<p class="crx_booking_empty_tip">' + crx_esc(tip || '请返回车次列表重新选择车次') + '</p>' +
        '<a class="crx_btn crx_btn_ghost" href="list.html">返回车次列表</a>' +
      '</div>' +
      '</div>';
  }

  function crx_train_type_name(type) {
    return CRX_TYPE_NAMES[type] || '普速列车';
  }

  function crx_train_type_class(type) {
    return CRX_TYPE_CLASS[type] || 'crx_type_other';
  }

  /* ============ 渲染页面 ============ */
  function crx_render(train) {
    var crx_sale_ok = Number(train.saleStatus) !== 0;
    var crx_left = Number(train.seatLeft) || 0;
    var crx_can_book = crx_sale_ok && crx_left > 0;
    var crx_today = crx_util.dateStr(0);
    var crx_travel_date = /^\d{4}-\d{2}-\d{2}$/.test(crx_seg_date) && crx_seg_date >= crx_today
      ? crx_seg_date
      : crx_util.dateStr(1);
    var crx_price = crx_seat_type === '一等座' ? train.priceFirst : train.priceSecond;
    var crx_sale_tag = crx_sale_ok
      ? '<span class="crx_tag crx_tag_success">正常售票</span>'
      : '<span class="crx_tag crx_tag_danger">已停售</span>';
    var crx_block_tip = crx_sale_ok
      ? '<p class="crx_booking_tip"><i class="crx_icon crx_icon_error"></i>该车次余票不足，暂不可预订</p>'
      : '<p class="crx_booking_tip"><i class="crx_icon crx_icon_error"></i>该车次已停售，暂不可预订</p>';

    document.title = train.trainNo + ' 订单确认 | caorunxian';

    crx_body.innerHTML =
      '<div class="crx_booking_layout">' +

        /* ---------- 左侧：行程信息 ---------- */
        '<section class="crx_card crx_booking_trip">' +
          '<div class="crx_booking_trip_head">' +
            '<i class="crx_icon crx_icon_ticket"></i>' +
            '<h2>行程信息</h2>' +
          '</div>' +
          '<div class="crx_booking_train">' +
            '<span class="crx_train_type ' + crx_train_type_class(train.trainType) + '">' +
              crx_esc(train.trainType) + '</span>' +
            '<h3>' + crx_esc(train.trainNo) + '</h3>' +
            '<span class="crx_booking_kind">' + crx_esc(crx_train_type_name(train.trainType)) + '</span>' +
            crx_sale_tag +
          '</div>' +
          '<div class="crx_booking_route">' +
            '<div class="crx_booking_station">' +
              '<strong>' + crx_esc(train.departTime) + '</strong>' +
              '<span>' + crx_esc(train.fromName) + '</span>' +
            '</div>' +
            '<div class="crx_booking_axis">' +
              '<span>历时 ' + crx_esc(crx_util.duration(train.durationMin)) + '</span>' +
              '<div class="crx_booking_line"><i class="crx_icon crx_icon_train"></i></div>' +
              '<span>全程运行</span>' +
            '</div>' +
            '<div class="crx_booking_station crx_booking_station_end">' +
              '<strong>' + crx_esc(train.arriveTime) + '</strong>' +
              '<span>' + crx_esc(train.toName) + '</span>' +
            '</div>' +
          '</div>' +
          '<div class="crx_booking_meta">' +
            '<div class="crx_booking_meta_row">' +
              '<span>乘车日期</span>' +
              '<strong id="crx_booking_trip_date">' + crx_esc(crx_travel_date) + '</strong>' +
            '</div>' +
            '<div class="crx_booking_meta_row">' +
              '<span>席别</span>' +
              '<strong id="crx_booking_trip_seat">' + crx_esc(crx_seat_type) + '</strong>' +
            '</div>' +
            '<div class="crx_booking_meta_row">' +
              '<span>单价</span>' +
              '<strong class="crx_booking_price" id="crx_booking_trip_price">' + crx_util.money(crx_price) + '</strong>' +
            '</div>' +
            '<div class="crx_booking_meta_row">' +
              '<span>余票</span>' +
              '<strong class="crx_booking_left' + (crx_left > 0 ? '' : ' crx_booking_left_none') + '">' +
                (crx_left > 0 ? crx_left + ' 张' : '无票') + '</strong>' +
            '</div>' +
          '</div>' +
        '</section>' +

        /* ---------- 右侧：订单确认表单 ---------- */
        '<section class="crx_card crx_booking_form_card">' +
          '<h2 class="crx_panel_title">订单确认</h2>' +
          '<div class="crx_auth_error" id="crx_booking_error" role="alert">' +
            '<i class="crx_icon crx_icon_error"></i>' +
            '<span id="crx_booking_error_text"></span>' +
          '</div>' +
          '<form id="crx_booking_form" novalidate autocomplete="off">' +
            '<div class="crx_form_item">' +
              '<label class="crx_label" for="crx_booking_name">' +
                '<span class="crx_required">*</span>乘客姓名' +
              '</label>' +
              '<input type="text" class="crx_input" id="crx_booking_name" maxlength="20" ' +
                     'placeholder="请输入与证件一致的姓名">' +
            '</div>' +
            '<div class="crx_form_item">' +
              '<label class="crx_label" for="crx_booking_idcard">' +
                '<span class="crx_required">*</span>证件号码' +
              '</label>' +
              '<input type="text" class="crx_input" id="crx_booking_idcard" maxlength="19" ' +
                     'placeholder="请输入身份证号码">' +
            '</div>' +
            '<div class="crx_booking_two_col">' +
              '<div class="crx_form_item">' +
                '<label class="crx_label" for="crx_booking_date">' +
                  '<span class="crx_required">*</span>乘车日期' +
                '</label>' +
                '<input type="date" class="crx_input" id="crx_booking_date" min="' + crx_today + '" ' +
                       'value="' + crx_travel_date + '">' +
              '</div>' +
              '<div class="crx_form_item">' +
                '<label class="crx_label" for="crx_booking_seat">' +
                  '<span class="crx_required">*</span>席别' +
                '</label>' +
                '<select class="crx_select" id="crx_booking_seat">' +
                  '<option value="二等座"' + (crx_seat_type === '二等座' ? ' selected' : '') + '>二等座</option>' +
                  '<option value="一等座"' + (crx_seat_type === '一等座' ? ' selected' : '') + '>一等座</option>' +
                '</select>' +
              '</div>' +
            '</div>' +
            '<div class="crx_booking_amount">' +
              '<span>金额合计</span>' +
              '<strong id="crx_booking_amount">' + crx_util.money(crx_price) + '</strong>' +
            '</div>' +
            (crx_can_book ? '' : crx_block_tip) +
            '<label class="crx_booking_agree">' +
              '<input type="checkbox" id="crx_booking_agree">' +
              '<span>我已阅读并同意<a href="#">《铁路旅客运输管理规程》</a></span>' +
            '</label>' +
            '<button type="submit" class="crx_btn crx_btn_accent crx_btn_block crx_booking_submit" ' +
                    'id="crx_booking_submit"' + (crx_can_book ? '' : ' disabled') + '>提交订单</button>' +
          '</form>' +
        '</section>' +

      '</div>';

    crx_bind_form(crx_can_book);
  }

  /* ============ 表单交互 ============ */
  function crx_bind_form(crx_can_book) {
    var crx_form = document.getElementById('crx_booking_form');
    var crx_name_input = document.getElementById('crx_booking_name');
    var crx_id_input = document.getElementById('crx_booking_idcard');
    var crx_date_input = document.getElementById('crx_booking_date');
    var crx_seat_select = document.getElementById('crx_booking_seat');
    var crx_agree_input = document.getElementById('crx_booking_agree');
    var crx_amount_el = document.getElementById('crx_booking_amount');
    var crx_submit_btn = document.getElementById('crx_booking_submit');
    var crx_error_box = document.getElementById('crx_booking_error');
    var crx_error_text = document.getElementById('crx_booking_error_text');
    var crx_trip_date = document.getElementById('crx_booking_trip_date');
    var crx_trip_seat = document.getElementById('crx_booking_trip_seat');
    var crx_trip_price = document.getElementById('crx_booking_trip_price');

    if (!crx_form || !crx_train) return;

    function crx_show_error(message) {
      if (!crx_error_box || !crx_error_text) return;
      crx_error_text.textContent = message || '提交失败，请稍后重试';
      crx_error_box.classList.add('crx_show');
    }

    function crx_hide_error() {
      if (crx_error_box) crx_error_box.classList.remove('crx_show');
    }

    function crx_current_price() {
      var crx_seat = crx_seat_select ? crx_seat_select.value : '二等座';
      return crx_seat === '一等座' ? crx_train.priceFirst : crx_train.priceSecond;
    }

    // 席别 / 日期变化时同步金额与行程摘要
    function crx_refresh_summary() {
      var crx_seat = crx_seat_select ? crx_seat_select.value : '二等座';
      var crx_date = crx_date_input ? crx_date_input.value : '';
      if (crx_amount_el) crx_amount_el.textContent = crx_util.money(crx_current_price());
      if (crx_trip_date) crx_trip_date.textContent = crx_date || '--';
      if (crx_trip_seat) crx_trip_seat.textContent = crx_seat;
      if (crx_trip_price) crx_trip_price.textContent = crx_util.money(crx_current_price());
    }

    if (crx_seat_select) crx_seat_select.addEventListener('change', crx_refresh_summary);
    if (crx_date_input) crx_date_input.addEventListener('change', crx_refresh_summary);
    if (crx_name_input) crx_name_input.addEventListener('input', crx_hide_error);
    if (crx_id_input) crx_id_input.addEventListener('input', crx_hide_error);

    function crx_validate(crx_name, crx_id_card, crx_travel_date, crx_seat, crx_agreed) {
      if (crx_name.length < 2 || crx_name.length > 20) return '请填写 2-20 位乘客姓名';
      if (!/^\d{6,18}[0-9Xx]?$/.test(crx_id_card)) return '请填写有效证件号';
      if (!crx_travel_date) return '请选择乘车日期';
      if (crx_travel_date < crx_util.dateStr(0)) return '乘车日期不能早于今天';
      if (crx_seat !== '二等座' && crx_seat !== '一等座') return '请选择席别';
      if (!crx_agreed) return '请先阅读并同意《铁路旅客运输管理规程》';
      return '';
    }

    crx_form.addEventListener('submit', function (e) {
      e.preventDefault();
      if (!crx_can_book) return;
      crx_hide_error();

      var crx_name = crx_name_input ? crx_name_input.value.trim() : '';
      var crx_id_card = crx_id_input ? crx_id_input.value.trim() : '';
      var crx_travel_date = crx_date_input ? crx_date_input.value : '';
      var crx_seat = crx_seat_select ? crx_seat_select.value : '二等座';
      var crx_agreed = crx_agree_input ? crx_agree_input.checked : false;

      var crx_message = crx_validate(crx_name, crx_id_card, crx_travel_date, crx_seat, crx_agreed);
      if (crx_message) {
        crx_show_error(crx_message);
        return;
      }

      if (crx_submit_btn) {
        crx_submit_btn.disabled = true;
        crx_submit_btn.classList.add('crx_btn_loading');
        crx_submit_btn.textContent = '提交中…';
      }

      CrxApi.orderCreate({
        trainId: Number(crx_train_id_raw),
        travelDate: crx_travel_date,
        seatType: crx_seat,
        passengerName: crx_name,
        idCard: crx_id_card,
        fromName: crx_seg_from,
        toName: crx_seg_to
      }).then(function (data) {
        console.log('[订单确认] 下单成功', data);
        window.CrxCommon.toast('下单成功', 'success');
        crx_render_success(data, crx_travel_date, crx_seat);
      }).catch(function (err) {
        console.error('[订单确认] 下单失败', err);
        crx_show_error(err && err.message ? err.message : '下单失败，请稍后重试');
        if (crx_submit_btn) {
          crx_submit_btn.disabled = false;
          crx_submit_btn.classList.remove('crx_btn_loading');
          crx_submit_btn.textContent = '提交订单';
        }
      });
    });
  }

  /* ============ 成功面板 ============ */
  function crx_render_success(order, crx_travel_date, crx_seat) {
    var crx_order_no = (order && order.orderNo) || '--';
    var crx_amount = order && order.amount !== undefined ? crx_util.money(order.amount) : '--';
    var crx_train_no = (order && order.trainNo) || (crx_train ? crx_train.trainNo : '--');
    var crx_seat_name = (order && order.seatType) || crx_seat;

    crx_body.innerHTML = '<div class="crx_card crx_booking_success">' +
      '<div class="crx_booking_success_icon"><i class="crx_icon crx_icon_check"></i></div>' +
      '<h2>下单成功</h2>' +
      '<p class="crx_booking_success_tip">订单已提交，请前往“我的订单”及时完成支付</p>' +
      '<div class="crx_booking_success_list">' +
        '<div class="crx_booking_success_row">' +
          '<span>订单号</span><strong>' + crx_esc(crx_order_no) + '</strong>' +
        '</div>' +
        '<div class="crx_booking_success_row">' +
          '<span>订单金额</span>' +
          '<strong class="crx_booking_success_amount">' + crx_esc(crx_amount) + '</strong>' +
        '</div>' +
        '<div class="crx_booking_success_row">' +
          '<span>车次</span><strong>' + crx_esc(crx_train_no) + '</strong>' +
        '</div>' +
        '<div class="crx_booking_success_row">' +
          '<span>席别</span><strong>' + crx_esc(crx_seat_name) + '</strong>' +
        '</div>' +
        '<div class="crx_booking_success_row">' +
          '<span>乘车日期</span><strong>' + crx_esc(crx_travel_date || '--') + '</strong>' +
        '</div>' +
      '</div>' +
      '<div class="crx_booking_success_actions">' +
        '<a class="crx_btn crx_btn_accent" href="profile.html">查看我的订单</a>' +
        '<a class="crx_btn crx_btn_plain" href="index.html">返回首页</a>' +
      '</div>' +
      '</div>';
  }

  /* ============ 初始化 ============ */
  if (!/^\d+$/.test(crx_train_id_raw) || Number(crx_train_id_raw) <= 0) {
    console.error('[订单确认] 缺少有效的车次 id：' + crx_train_id_raw);
    crx_render_empty('车次不存在', '未获取到有效的车次信息，请返回车次列表重新选择');
    return;
  }

  CrxApi.trainDetail(crx_train_id_raw, { from: crx_seg_from, to: crx_seg_to, date: crx_seg_date }).then(function (data) {
    crx_train = data;
    crx_render(data);
  }).catch(function (err) {
    console.error('[订单确认] 车次信息加载失败', err);
    crx_render_empty('车次不存在', '该车次可能已下架，请返回车次列表重新选择');
  });
})();
