/*
  姓名：【caorunxian】 | 学号：【24001010213】 |
  时间：2026-12-07 | 大模型：DeepSeek-V4.1-Flash

  车次详情页脚本：读取 id、概要卡、经停站、席别预订与登录拦截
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

  var crx_body = document.getElementById('crx_detail_body');
  var crx_qs = new URLSearchParams(location.search);
  var crx_id = (crx_qs.get('id') || '').trim();
  var crx_seg_from = (crx_qs.get('from') || '').trim();
  var crx_seg_to = (crx_qs.get('to') || '').trim();
  var crx_seg_date = (crx_qs.get('date') || '').trim();
  var crx_detail_data = null;

  function crx_type_class(type) {
    return CRX_TYPE_CLASS[type] || 'crx_type_other';
  }

  function crx_type_name(type) {
    return CRX_TYPE_NAMES[type] || '普速列车';
  }

  function crx_render_empty(title) {
    crx_body.innerHTML = '<div class="crx_detail_card">' +
      '<div class="crx_empty crx_result_empty crx_detail_empty">' +
        '<i class="crx_icon crx_icon_train"></i>' +
        '<p class="crx_empty_title">' + crx_esc(title) + '</p>' +
        '<p class="crx_empty_tip">请返回车次列表重新选择车次</p>' +
        '<a class="crx_btn crx_btn_ghost" href="list.html">返回车次列表</a>' +
      '</div>' +
      '</div>';
  }

  function crx_render_stops(stops) {
    if (!stops || !stops.length) {
      return '<tr><td colspan="5" class="crx_stop_empty">暂无经停站信息</td></tr>';
    }
    return stops.map(function (stop, index) {
      var isEnd = index === 0 || index === stops.length - 1;
      return '<tr>' +
        '<td>' + crx_esc(stop.order) + '</td>' +
        '<td>' +
          '<span class="crx_stop_name' + (isEnd ? ' crx_stop_first' : '') + '">' +
            crx_esc(stop.stationName) + '</span>' +
          (stop.city ? '<span class="crx_stop_city">（' + crx_esc(stop.city) + '）</span>' : '') +
        '</td>' +
        '<td>' + crx_esc(stop.arriveTime || '--') + '</td>' +
        '<td>' + crx_esc(stop.departTime || '--') + '</td>' +
        '<td>' + crx_esc(Number(stop.stayMin) || 0) + ' 分</td>' +
        '</tr>';
    }).join('');
  }

  function crx_render_seat(name, price, seatLeft, saleOk) {
    var left = Number(seatLeft) || 0;
    var hasSeat = saleOk && left > 0;
    var stockClass = left > 0 ? 'crx_seat_stock' : 'crx_seat_stock crx_seat_stock_none';
    var btn = hasSeat
      ? '<button type="button" class="crx_btn crx_btn_accent crx_btn_block" data-crx-book="' + crx_esc(name) + '">预订</button>'
      : '<button type="button" class="crx_btn crx_btn_block" disabled>无票</button>';
    return '<article class="crx_seat_card">' +
      '<div class="crx_seat_head">' +
        '<i class="crx_icon crx_icon_seat"></i>' +
        '<h3>' + crx_esc(name) + '</h3>' +
      '</div>' +
      '<p class="crx_seat_price">' + crx_util.money(price) + '</p>' +
      '<p class="' + stockClass + '">' + (left > 0 ? '余票 ' + left + ' 张' : '无票') + '</p>' +
      btn +
      '</article>';
  }

  function crx_render_detail(data) {
    var saleOk = Number(data.saleStatus) !== 0;
    var left = Number(data.seatLeft) || 0;
    var saleTag = saleOk
      ? '<span class="crx_tag crx_tag_success">正常售票</span>'
      : '<span class="crx_tag crx_tag_danger">已停售</span>';

    document.title = data.trainNo + ' 车次详情 | caorunxian';

    crx_body.innerHTML = '<div class="crx_detail_card">' +
      '<section class="crx_detail_summary">' +
        '<div class="crx_detail_summary_head">' +
          '<span class="crx_train_type ' + crx_type_class(data.trainType) + '">' + crx_esc(data.trainType) + '</span>' +
          '<h1>' + crx_esc(data.trainNo) + '</h1>' +
          '<span class="crx_detail_kind">' + crx_esc(crx_type_name(data.trainType)) + '</span>' +
          saleTag +
        '</div>' +
        '<div class="crx_detail_route">' +
          '<div class="crx_detail_station">' +
            '<strong>' + crx_esc(data.departTime) + '</strong>' +
            '<span>' + crx_esc(data.fromName) + '</span>' +
          '</div>' +
          '<div class="crx_detail_axis">' +
            '<span>历时 ' + crx_esc(crx_util.duration(data.durationMin)) + '</span>' +
            '<div class="crx_detail_line"><i class="crx_icon crx_icon_train"></i></div>' +
            '<span>全程运行</span>' +
          '</div>' +
          '<div class="crx_detail_station crx_detail_station_end">' +
            '<strong>' + crx_esc(data.arriveTime) + '</strong>' +
            '<span>' + crx_esc(data.toName) + '</span>' +
          '</div>' +
        '</div>' +
        '<div class="crx_detail_prices">' +
          '<div><span>二等座</span><strong>' + crx_util.money(data.priceSecond) + '</strong></div>' +
          '<div><span>一等座</span><strong>' + crx_util.money(data.priceFirst) + '</strong></div>' +
          '<div><span>余票</span><strong class="' + (left > 0 ? 'crx_detail_left' : 'crx_detail_left_none') + '">' +
            (left > 0 ? left + ' 张' : '无票') + '</strong></div>' +
        '</div>' +
        (data.segRatio && data.segRatio < 1
          ? '<p class="crx_detail_seg_tip">票价按本次行程区间计价：' +
              crx_esc(data.segFrom) + ' → ' + crx_esc(data.segTo) + '</p>'
          : '') +
      '</section>' +

      '<section class="crx_detail_section">' +
        '<h2 class="crx_panel_title">经停站信息</h2>' +
        '<table class="crx_table crx_stop_table">' +
          '<thead><tr>' +
            '<th>序号</th><th>站名（城市）</th><th>到达</th><th>出发</th><th>停留</th>' +
          '</tr></thead>' +
          '<tbody>' + crx_render_stops(data.stops) + '</tbody>' +
        '</table>' +
      '</section>' +

      '<section class="crx_detail_section">' +
        '<h2 class="crx_panel_title">席别预订</h2>' +
        '<div class="crx_seat_grid">' +
          crx_render_seat('二等座', data.priceSecond, data.seatLeft, saleOk) +
          crx_render_seat('一等座', data.priceFirst, data.seatLeft, saleOk) +
        '</div>' +
      '</section>' +
      '</div>';
  }

  function crx_book(seatType) {
    var token = CrxApi.getToken();
    if (!token) {
      location.href = 'login.html?redirect=' + encodeURIComponent('detail.html?id=' + crx_id);
      return;
    }
    location.href = 'booking.html?trainId=' + encodeURIComponent(crx_id) +
      '&seatType=' + encodeURIComponent(seatType) +
      '&from=' + encodeURIComponent(crx_detail_data && crx_detail_data.segFrom ? crx_detail_data.segFrom : crx_seg_from) +
      '&to=' + encodeURIComponent(crx_detail_data && crx_detail_data.segTo ? crx_detail_data.segTo : crx_seg_to) +
      '&date=' + encodeURIComponent(crx_seg_date);
  }

  if (crx_body) {
    crx_body.addEventListener('click', function (e) {
      var btn = e.target.closest ? e.target.closest('[data-crx-book]') : null;
      if (!btn || btn.disabled) return;
      crx_book(btn.getAttribute('data-crx-book'));
    });
  }

  if (!/^\d+$/.test(crx_id)) {
    crx_render_empty('车次不存在或已下架');
    console.error('[车次详情] 缺少有效的车次 id');
    return;
  }

  CrxApi.trainDetail(crx_id, { from: crx_seg_from, to: crx_seg_to, date: crx_seg_date }).then(function (data) {
    crx_detail_data = data;
    crx_render_detail(data);
  }).catch(function (err) {
    console.error('[车次详情] 车次加载失败', err);
    crx_render_empty('车次不存在或已下架');
  });
})();
