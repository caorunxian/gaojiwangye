/*
  姓名：【caorunxian】 | 学号：【24001010213】 |
  时间：2026-12-08 | 大模型：DeepSeek-V4.1-Flash

  车次列表页脚本：查询条、15 天日期带、时段/席别/车站筛选、直达/中转切换、
  排序、前端分页、URL 同步
  依赖：crx-api.js、crx-common.js（需先引入）
*/
(function () {
  'use strict';

  var crx_util = window.CrxCommon.util;
  var crx_esc = crx_util.escapeHtml;

  var CRX_PAGE_SIZE = 10;
  var CRX_TYPE_NAMES = {
    G: '高速动车', D: '动车', C: '城际', Z: '直达特快', T: '特快', K: '快速'
  };
  var CRX_TYPE_CLASS = {
    G: 'crx_type_g', D: 'crx_type_d', C: 'crx_type_c',
    Z: 'crx_type_z', T: 'crx_type_t', K: 'crx_type_k'
  };
  var CRX_TYPE_KEYS = ['G', 'D', 'C', 'Z', 'T', 'K', 'OTHER'];
  var CRX_TIME_SLOTS = ['凌晨', '上午', '下午', '晚上'];
  var CRX_WEEK = ['周日', '周一', '周二', '周三', '周四', '周五', '周六'];
  var CRX_DATE_COUNT = 15;

  var crx_el = {
    form: document.getElementById('crx_list_form'),
    from: document.getElementById('crx_list_from'),
    to: document.getElementById('crx_list_to'),
    date: document.getElementById('crx_list_date'),
    dateBack: document.getElementById('crx_list_date_back'),
    fromCtrl: document.getElementById('crx_list_from_ctrl'),
    toCtrl: document.getElementById('crx_list_to_ctrl'),
    dateCtrl: document.getElementById('crx_list_date_ctrl'),
    dateBackCtrl: document.getElementById('crx_list_date_back_ctrl'),
    swap: document.getElementById('crx_list_swap'),
    dateStrip: document.getElementById('crx_date_strip'),
    datePrev: document.getElementById('crx_date_prev'),
    dateNext: document.getElementById('crx_date_next'),
    route: document.getElementById('crx_result_route'),
    meta: document.getElementById('crx_result_meta'),
    filterBar: document.getElementById('crx_filter_bar'),
    filterBody: document.getElementById('crx_filter_body'),
    filterToggle: document.getElementById('crx_filter_toggle'),
    timeSelect: document.getElementById('crx_time_select'),
    toggleDiscount: document.getElementById('crx_toggle_discount'),
    togglePoints: document.getElementById('crx_toggle_points'),
    toggleBookable: document.getElementById('crx_toggle_bookable'),
    resultToggles: crx_util.qs('.crx_result_toggles'),
    fromStations: document.getElementById('crx_filter_from_stations'),
    toStations: document.getElementById('crx_filter_to_stations'),
    body: document.getElementById('crx_result_body')
  };

  var crx_state = {
    from: '',
    to: '',
    date: '',
    page: 1,
    sort: 'depart',
    type: '',
    time: '',
    fromStation: '',
    toStation: '',
    tab: 'direct',
    psg: 'normal',
    discount: false,
    points: false,
    bookable: false
  };

  var crx_direct_list = [];
  var crx_direct_loaded = false;
  var crx_transfer_plans = null;
  var crx_transfer_key = '';
  var crx_type_inputs = crx_util.qsa('[data-crx-type]');
  var crx_seat_inputs = crx_util.qsa('[data-crx-seat]');
  var crx_sort_btns = crx_util.qsa('[data-crx-sort]');
  var crx_tab_btns = crx_util.qsa('[data-crx-tab]');
  var crx_trip_inputs = crx_util.qsa('input[name="crx_list_trip"]');
  var crx_psg_inputs = crx_util.qsa('input[name="crx_list_psg"]');

  /* ---------- URL 状态读写 ---------- */
  function crx_read_state() {
    var q = new URLSearchParams(location.search);
    var date = q.get('date') || '';
    var sort = q.get('sort') || 'depart';
    var tab = q.get('tab') || 'direct';
    var page = parseInt(q.get('page'), 10);
    var type = (q.get('type') || '').toUpperCase();
    var time = q.get('time') || '';

    crx_state.from = q.get('from') || '大连北';
    crx_state.to = q.get('to') || '沈阳';
    crx_state.date = /^\d{4}-\d{2}-\d{2}$/.test(date) ? date : crx_util.dateStr(1);
    crx_state.sort = ['depart', 'duration', 'price'].indexOf(sort) >= 0 ? sort : 'depart';
    crx_state.tab = tab === 'transfer' ? 'transfer' : 'direct';
    crx_state.page = page > 0 ? page : 1;
    crx_state.type = type.split(',').filter(function (item) {
      return CRX_TYPE_KEYS.indexOf(item) >= 0;
    }).join(',');
    crx_state.time = time.split(',').filter(function (item) {
      return CRX_TIME_SLOTS.indexOf(item) >= 0;
    }).join(',');
    crx_state.fromStation = q.get('fromStation') || '';
    crx_state.toStation = q.get('toStation') || '';
    crx_state.psg = q.get('psg') === 'student' ? 'student' : 'normal';
    crx_state.discount = q.get('discount') === '1';
    crx_state.points = q.get('points') === '1';
    crx_state.bookable = q.get('bookable') === '1';
  }

  function crx_sync_url() {
    var q = new URLSearchParams();
    q.set('from', crx_state.from);
    q.set('to', crx_state.to);
    q.set('date', crx_state.date);
    q.set('page', String(crx_state.page));
    q.set('sort', crx_state.sort);
    q.set('type', crx_state.type);
    q.set('time', crx_state.time);
    q.set('fromStation', crx_state.fromStation);
    q.set('toStation', crx_state.toStation);
    q.set('tab', crx_state.tab);
    q.set('psg', crx_state.psg);
    if (crx_state.discount) q.set('discount', '1');
    if (crx_state.points) q.set('points', '1');
    if (crx_state.bookable) q.set('bookable', '1');
    history.replaceState(null, '', location.pathname + '?' + q.toString());
  }

  /* ---------- 日期工具 ---------- */
  function crx_parse_date(str) {
    var parts = String(str).split('-');
    return new Date(parseInt(parts[0], 10), parseInt(parts[1], 10) - 1, parseInt(parts[2], 10));
  }

  function crx_format_date(d) {
    return d.getFullYear() + '-' + crx_util.pad2(d.getMonth() + 1) + '-' + crx_util.pad2(d.getDate());
  }

  function crx_date_label(str) {
    var d = crx_parse_date(str);
    if (isNaN(d.getTime())) return str;
    return str + ' ' + CRX_WEEK[d.getDay()];
  }

  // 选中日 + 未来 14 天，共 15 天
  function crx_render_date_strip() {
    if (!crx_el.dateStrip) return;
    var base = crx_parse_date(crx_state.date);
    if (isNaN(base.getTime())) base = crx_parse_date(crx_util.dateStr(1));
    var html = '';
    for (var i = 0; i < CRX_DATE_COUNT; i++) {
      var d = new Date(base.getTime());
      d.setDate(d.getDate() + i);
      var value = crx_format_date(d);
      html += '<button type="button" class="crx_date_item' + (i === 0 ? ' crx_active' : '') +
        '" data-crx-date="' + value + '">' +
        '<span class="crx_date_md">' + crx_util.pad2(d.getMonth() + 1) + '-' + crx_util.pad2(d.getDate()) + '</span>' +
        '<span class="crx_date_week">' + CRX_WEEK[d.getDay()] + '</span>' +
        '</button>';
    }
    crx_el.dateStrip.innerHTML = html;
  }

  /* ---------- 车型工具 ---------- */
  function crx_type_class(type) {
    return CRX_TYPE_CLASS[type] || 'crx_type_other';
  }

  function crx_type_name(type) {
    return CRX_TYPE_NAMES[type] || '普速列车';
  }

  function crx_type_badge(type) {
    return '<span class="crx_train_type ' + crx_type_class(type) + '">' + crx_esc(type) + '</span>';
  }

  /* ---------- 站点联想 ---------- */
  function crx_bind_suggest(input, box) {
    if (!input || !box) return;
    var seq = 0;

    function close() {
      box.classList.remove('crx_show');
      box.innerHTML = '';
    }

    var search = crx_util.debounce(function (kw) {
      var current = ++seq;
      CrxApi.stationList(kw).then(function (data) {
        if (current !== seq) return;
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
        console.error('[车次列表] 站点联想失败', err);
        close();
      });
    }, 300);

    input.addEventListener('input', function () {
      input.parentNode.classList.remove('crx_error');
      var kw = input.value.trim();
      if (!kw) {
        seq++;
        close();
        return;
      }
      search(kw);
    });

    input.addEventListener('blur', function () {
      setTimeout(close, 160);
    });

    box.addEventListener('mousedown', function (e) {
      var btn = e.target.closest ? e.target.closest('[data-crx-station]') : null;
      if (!btn) return;
      e.preventDefault();
      input.value = btn.getAttribute('data-crx-station');
      input.parentNode.classList.remove('crx_error');
      close();
    });
  }

  crx_bind_suggest(crx_el.from, document.getElementById('crx_list_from_suggest'));
  crx_bind_suggest(crx_el.to, document.getElementById('crx_list_to_suggest'));

  /* ---------- 直接结果：筛选、排序、分页 ---------- */
  function crx_selected_types() {
    return crx_state.type ? crx_state.type.split(',') : [];
  }

  function crx_match_type(type) {
    var selected = crx_selected_types();
    if (!selected.length) return true;
    if (selected.indexOf('OTHER') >= 0 && ['G', 'D', 'C', 'Z', 'T', 'K'].indexOf(type) < 0) return true;
    return selected.indexOf(type) >= 0;
  }

  function crx_time_slot(departTime) {
    var hour = parseInt(String(departTime || '').slice(0, 2), 10);
    if (isNaN(hour)) return '';
    if (hour < 6) return '凌晨';
    if (hour < 12) return '上午';
    if (hour < 18) return '下午';
    return '晚上';
  }

  function crx_match_time(item) {
    if (!crx_state.time) return true;
    var selected = crx_state.time.split(',');
    return selected.indexOf(crx_time_slot(item.departTime)) >= 0;
  }

  function crx_station_selected(value) {
    return value ? value.split(',').filter(function (item) { return !!item; }) : [];
  }

  function crx_match_station(item) {
    var fromList = crx_station_selected(crx_state.fromStation);
    var toList = crx_station_selected(crx_state.toStation);
    if (fromList.length && fromList.indexOf(item.fromName) < 0) return false;
    if (toList.length && toList.indexOf(item.toName) < 0) return false;
    return true;
  }

  function crx_selected_seats() {
    return crx_seat_inputs.filter(function (input) {
      return input.checked;
    }).map(function (input) {
      return input.getAttribute('data-crx-seat');
    });
  }

  // 席别筛选：商务座 / 无座为展示型，一等座 / 二等座按余票过滤
  function crx_match_seat(item) {
    var selected = crx_selected_seats();
    if (!selected.length) return true;
    var left = Number(item.seatLeft) || 0;
    var needSeat = false;
    if (selected.indexOf('一等座') >= 0 && Number(item.priceFirst) > 0 && left > 0) needSeat = true;
    if (selected.indexOf('二等座') >= 0 && Number(item.priceSecond) > 0 && left > 0) needSeat = true;
    var onlyDisplay = selected.every(function (name) {
      return name === '商务座' || name === '无座';
    });
    return onlyDisplay ? true : needSeat;
  }

  function crx_average_second_price() {
    var sum = 0;
    var count = 0;
    crx_direct_list.forEach(function (item) {
      var price = Number(item.priceSecond);
      if (price > 0) {
        sum += price;
        count++;
      }
    });
    return count ? sum / count : 0;
  }

  // 结果区增强筛选：仅看可预订、积分车次、折扣车次
  function crx_match_extra(item) {
    var left = Number(item.seatLeft) || 0;
    if (crx_state.bookable && left <= 0) return false;
    if (crx_state.points && ['G', 'D', 'C'].indexOf(item.trainType) < 0) return false;
    if (crx_state.discount) {
      var price = Number(item.priceSecond) || 0;
      var avg = crx_average_second_price();
      if (!(price > 0 && price < avg)) return false;
    }
    return true;
  }

  function crx_filter_and_sort() {
    var list = crx_direct_list.filter(function (item) {
      return crx_match_type(item.trainType) && crx_match_time(item) &&
        crx_match_station(item) && crx_match_seat(item) && crx_match_extra(item);
    });
    list.sort(function (a, b) {
      if (crx_state.sort === 'duration') {
        return (Number(a.durationMin) || 0) - (Number(b.durationMin) || 0);
      }
      if (crx_state.sort === 'price') {
        return (Number(a.priceSecond) || 0) - (Number(b.priceSecond) || 0);
      }
      return String(a.departTime).localeCompare(String(b.departTime));
    });
    return list;
  }

  function crx_render_pager(current, totalPages) {
    if (totalPages <= 1) return '';
    var html = '<div class="crx_pager">';
    html += '<button type="button" data-crx-page="' + (current - 1) + '"' +
      (current <= 1 ? ' disabled' : '') + '>上一页</button>';
    for (var i = 1; i <= totalPages; i++) {
      html += '<button type="button" data-crx-page="' + i + '"' +
        (i === current ? ' class="crx_active"' : '') + '>' + i + '</button>';
    }
    html += '<button type="button" data-crx-page="' + (current + 1) + '"' +
      (current >= totalPages ? ' disabled' : '') + '>下一页</button>';
    html += '</div>';
    return html;
  }

  /* ---------- 车站筛选（根据当前结果动态生成） ---------- */
  function crx_unique_stations(key) {
    var map = {};
    crx_direct_list.forEach(function (item) {
      if (item[key]) map[item[key]] = 1;
    });
    return Object.keys(map);
  }

  function crx_render_station_filter(container, key, stateKey) {
    if (!container) return;
    var names = crx_unique_stations(key);
    if (!names.length) {
      container.innerHTML = '<span class="crx_filter_placeholder">暂无车站</span>';
      return;
    }
    var selected = crx_station_selected(crx_state[stateKey]);
    container.innerHTML = names.map(function (name) {
      return '<label class="crx_filter_opt">' +
        '<input type="checkbox" data-crx-station-filter="' + key + '" value="' + crx_esc(name) + '"' +
        (selected.indexOf(name) >= 0 ? ' checked' : '') + '>' +
        '<span>' + crx_esc(name) + '</span></label>';
    }).join('');
  }

  function crx_render_station_filters() {
    crx_render_station_filter(crx_el.fromStations, 'fromName', 'fromStation');
    crx_render_station_filter(crx_el.toStations, 'toName', 'toStation');
  }

  function crx_bind_station_filter(container, stateKey) {
    if (!container) return;
    container.addEventListener('change', function (e) {
      if (!e.target || !e.target.getAttribute('data-crx-station-filter')) return;
      var checked = crx_util.qsa('[data-crx-station-filter]', container).filter(function (input) {
        return input.checked;
      }).map(function (input) {
        return input.value;
      });
      crx_state[stateKey] = checked.join(',');
      crx_state.page = 1;
      crx_sync_url();
      if (crx_state.tab === 'direct') crx_render_direct();
    });
  }

  crx_bind_station_filter(crx_el.fromStations, 'fromStation');
  crx_bind_station_filter(crx_el.toStations, 'toStation');

  /* ---------- 表格渲染 ---------- */
  function crx_seat_cell(price, left) {
    if (price === null || price === undefined || price === '') {
      return '<td class="crx_cell_seat crx_seat_dash">--</td>';
    }
    var count = Number(left) || 0;
    var status = count > 0
      ? '<span class="crx_seat_has">余 ' + count + ' 张</span>'
      : '<span class="crx_seat_none">无票</span>';
    return '<td class="crx_cell_seat">' +
      '<span class="crx_seat_price">' + crx_util.money(price) + '</span>' + status + '</td>';
  }

  function crx_dash_cell() {
    return '<td class="crx_cell_seat crx_seat_dash">--</td>';
  }

  function crx_next_day_flag(depart, arrive) {
    return String(arrive) <= String(depart) ? '次日到达' : '当日到达';
  }

  function crx_train_rows_html(list) {
    return list.map(function (item, index) {
      var left = Number(item.seatLeft) || 0;
      var delay = Math.min(index, 10) * 30;
      var book = '<a class="crx_book_btn" href="detail.html?id=' +
        encodeURIComponent(item.id) + '&from=' + encodeURIComponent(crx_state.from) +
        '&to=' + encodeURIComponent(crx_state.to) + '&date=' + encodeURIComponent(crx_state.date) + '">预订</a>';
      return '<tr class="crx_row_in" style="animation-delay:' + delay + 'ms">' +
        '<td class="crx_cell_train">' + crx_type_badge(item.trainType) +
          '<span class="crx_train_code">' + crx_esc(item.trainNo) + '</span>' +
          '<span class="crx_train_kind">' + crx_esc(crx_type_name(item.trainType)) + '</span></td>' +
        '<td class="crx_cell_route"><strong>' + crx_esc(item.fromName) + '</strong>' +
          '<strong>' + crx_esc(item.toName) + '</strong></td>' +
        '<td class="crx_cell_times">' +
          '<span class="crx_time_depart">' + crx_esc(item.departTime) + '</span>' +
          '<span class="crx_time_arrive">' + crx_esc(item.arriveTime) +
            '<small>' + crx_esc(crx_next_day_flag(item.departTime, item.arriveTime)) + '</small></span></td>' +
        '<td class="crx_cell_duration">' + crx_esc(crx_util.duration(item.durationMin)) + '</td>' +
        crx_dash_cell() + // 商务座 特等座
        crx_dash_cell() + // 优选 一等座
        crx_seat_cell(item.priceFirst, left) + // 一等座
        crx_seat_cell(item.priceSecond, left) + // 二等座
        crx_dash_cell() + // 高级软卧
        crx_dash_cell() + // 软卧 动卧 一等卧
        crx_dash_cell() + // 硬卧
        crx_dash_cell() + // 软座
        crx_dash_cell() + // 硬座
        crx_dash_cell() + // 无座
        crx_dash_cell() + // 其他
        '<td class="crx_cell_remark">' + book + '</td>' +
        '</tr>';
    }).join('');
  }

  function crx_render_direct() {
    var list = crx_filter_and_sort();
    var totalPages = Math.max(1, Math.ceil(list.length / CRX_PAGE_SIZE));
    var pageChanged = false;
    if (crx_state.page > totalPages) {
      crx_state.page = totalPages;
      pageChanged = true;
    }
    if (crx_state.page < 1) {
      crx_state.page = 1;
      pageChanged = true;
    }
    if (pageChanged) crx_sync_url();

    crx_el.route.innerHTML = crx_route_html();
    crx_el.meta.textContent = crx_date_label(crx_state.date) + ' · 共计 ' + list.length + ' 个车次' +
      (crx_state.psg === 'student' ? ' · 学生票' : '');

    if (!list.length) {
      crx_el.body.innerHTML = crx_empty_html('没有找到符合条件的车次', '建议更换出发日期或调整筛选条件后重试');
      return;
    }

    var start = (crx_state.page - 1) * CRX_PAGE_SIZE;
    var pageList = list.slice(start, start + CRX_PAGE_SIZE);
    var transferLink = 'transfer.html?from=' + encodeURIComponent(crx_state.from) +
      '&to=' + encodeURIComponent(crx_state.to);

    crx_el.body.innerHTML =
      '<div class="crx_table_wrap">' +
        '<table class="crx_train_table_wide">' +
          '<thead><tr>' +
            '<th>车次</th>' +
            '<th>出发站<br>到达站</th>' +
            '<th>出发时间<br>到达时间</th>' +
            '<th>历时</th>' +
            '<th>商务座<br>特等座</th>' +
            '<th>优选<br>一等座</th>' +
            '<th>一等座</th>' +
            '<th>二等座<br>二等包座</th>' +
            '<th>高级<br>软卧</th>' +
            '<th>软卧<br>动卧<br>一等卧</th>' +
            '<th>硬卧<br>二等卧</th>' +
            '<th>软座</th>' +
            '<th>硬座</th>' +
            '<th>无座</th>' +
            '<th>其他</th>' +
            '<th>备注</th>' +
          '</tr></thead>' +
          '<tbody>' + crx_train_rows_html(pageList) + '</tbody>' +
        '</table>' +
      '</div>' +
      crx_render_pager(crx_state.page, totalPages) +
      '<div class="crx_after_table">' +
        '<p class="crx_transfer_tip">如果查询结果中没有满足需求的车次，您还可以使用中转换乘功能，查询途中换乘一次的部分列车余票情况。</p>' +
        '<p class="crx_transfer_link">' + crx_esc(crx_state.from) +
          ' <i class="crx_icon crx_icon_swap"></i> ' + crx_esc(crx_state.to) +
          ' <a href="' + transferLink + '">查看全部中转方案</a>' +
        '</p>' +
      '</div>';
  }

  function crx_route_html() {
    if (!crx_state.from || !crx_state.to) return '请选择出发地与到达地';
    return crx_esc(crx_state.from) +
      '<i class="crx_icon crx_icon_arrow_right"></i>' + crx_esc(crx_state.to);
  }

  function crx_empty_html(title, tip) {
    return '<div class="crx_empty crx_result_empty">' +
      '<i class="crx_icon crx_icon_train"></i>' +
      '<p class="crx_empty_title">' + crx_esc(title) + '</p>' +
      '<p class="crx_empty_tip">' + crx_esc(tip) + '</p>' +
      '</div>';
  }

  /* ---------- 直达数据加载 ---------- */
  function crx_load_direct() {
    if (!crx_state.from || !crx_state.to) {
      crx_direct_list = [];
      crx_direct_loaded = true;
      crx_render_station_filters();
      crx_render_direct();
      return;
    }
    crx_el.body.innerHTML = '<div class="crx_loading">车次查询中…</div>';
    CrxApi.trainList({
      from: crx_state.from,
      to: crx_state.to,
      date: crx_state.date,
      sort: crx_state.sort,
      page: 1,
      size: 50
    }).then(function (data) {
      crx_direct_list = (data && data.list) || [];
      crx_direct_loaded = true;
      crx_render_station_filters();
      crx_render_direct();
    }).catch(function (err) {
      console.error('[车次列表] 车次查询失败', err);
      crx_direct_loaded = false;
      crx_el.meta.textContent = '';
      crx_el.body.innerHTML = '<div class="crx_empty crx_result_empty">' +
        '<i class="crx_icon crx_icon_error"></i>' +
        '<p class="crx_empty_title">车次查询失败</p>' +
        '<p class="crx_empty_tip">请检查网络或后端服务后重试</p>' +
        '<button type="button" class="crx_btn crx_btn_ghost" data-crx-retry="direct">重新查询</button>' +
        '</div>';
    });
  }

  /* ---------- 中转方案 ---------- */
  function crx_render_transfer() {
    crx_el.meta.textContent = crx_date_label(crx_state.date);
    crx_el.route.innerHTML = crx_route_html();

    var plans = crx_transfer_plans || [];
    if (!crx_state.from || !crx_state.to) {
      crx_el.body.innerHTML = crx_empty_html('没有找到中转换乘方案', '请先选择出发地和到达地');
      return;
    }
    if (!plans.length) {
      crx_el.body.innerHTML = crx_empty_html('没有找到中转换乘方案', '建议更换出发日期或调整出发 / 到达站点后重试');
      return;
    }

    var html = '<div class="crx_transfer_list">';
    plans.slice(0, 3).forEach(function (plan, index) {
      var legs = plan.legs || [];
      var legHtml = legs.map(function (leg, legIndex) {
        return '<div class="crx_transfer_leg">' +
          '<span class="crx_transfer_index">第 ' + (legIndex + 1) + ' 段</span>' +
          crx_type_badge(leg.trainType) +
          '<a class="crx_train_code" href="detail.html?id=' + encodeURIComponent(leg.trainId) + '">' +
            crx_esc(leg.trainNo) + '</a>' +
          '<span class="crx_transfer_time">' + crx_esc(leg.departTime) + ' → ' + crx_esc(leg.arriveTime) + '</span>' +
          '<span class="crx_transfer_seg">历时 ' + crx_esc(crx_util.duration(leg.durationMin)) + '</span>' +
          '<span class="crx_transfer_segprice">二等座 ' + crx_util.money(leg.priceSecond) + '</span>' +
          '</div>';
      }).join('');

      html += '<article class="crx_transfer_item">' +
        '<div class="crx_transfer_head">' +
          '<span class="crx_transfer_badge">方案 ' + (index + 1) + '</span>' +
          '<span>换乘 ' + (Number(plan.transferCount) || 0) + ' 次</span>' +
          '<span>总耗时 ' + crx_esc(crx_util.duration(plan.totalMinutes)) + '</span>' +
          (Number(plan.waitMinutes) > 0 ? '<span>换乘等待 ' + plan.waitMinutes + ' 分</span>' : '') +
          '<span class="crx_transfer_price">' + crx_util.money(plan.totalPrice) + '</span>' +
        '</div>' +
        '<div class="crx_transfer_body">' + legHtml + '</div>' +
        '</article>';
    });
    html += '</div>';
    crx_el.body.innerHTML = html;
  }

  function crx_load_transfer() {
    if (!crx_state.from || !crx_state.to) {
      crx_transfer_plans = [];
      crx_render_transfer();
      return;
    }

    var key = crx_state.from + '|' + crx_state.to;
    if (crx_transfer_plans && crx_transfer_key === key) {
      crx_render_transfer();
      return;
    }

    crx_el.body.innerHTML = '<div class="crx_loading">中转方案规划中…</div>';
    CrxApi.transferPlan({ from: crx_state.from, to: crx_state.to }).then(function (data) {
      crx_transfer_plans = (data && data.plans) || [];
      crx_transfer_key = key;
      crx_render_transfer();
    }).catch(function (err) {
      console.error('[车次列表] 中转方案加载失败', err);
      crx_transfer_plans = [];
      crx_transfer_key = key;
      crx_el.meta.textContent = '';
      crx_el.body.innerHTML = '<div class="crx_empty crx_result_empty">' +
        '<i class="crx_icon crx_icon_error"></i>' +
        '<p class="crx_empty_title">中转方案加载失败</p>' +
        '<p class="crx_empty_tip">请检查网络或后端服务后重试</p>' +
        '<button type="button" class="crx_btn crx_btn_ghost" data-crx-retry="transfer">重新加载</button>' +
        '</div>';
    });
  }

  /* ---------- 视图切换 ---------- */
  function crx_apply_view() {
    crx_tab_btns.forEach(function (btn) {
      btn.classList.toggle('crx_active', btn.getAttribute('data-crx-tab') === crx_state.tab);
    });
    if (crx_el.filterBar) {
      crx_el.filterBar.classList.toggle('crx_hide', crx_state.tab === 'transfer');
    }
    if (crx_el.resultToggles) {
      crx_el.resultToggles.classList.toggle('crx_hide', crx_state.tab === 'transfer');
    }
    if (crx_state.tab === 'transfer') {
      crx_load_transfer();
    } else if (crx_direct_loaded) {
      crx_render_direct();
    } else {
      crx_load_direct();
    }
  }

  function crx_reload_current() {
    if (crx_state.tab === 'transfer') {
      crx_transfer_plans = null;
      crx_transfer_key = '';
      crx_load_transfer();
    } else {
      crx_load_direct();
    }
  }

  /* ---------- 表单与筛选事件 ---------- */
  function crx_form_error(input, ctrl, message) {
    if (ctrl) ctrl.classList.add('crx_error');
    if (input) input.focus();
    CrxCommon.toast(message, 'error');
  }

  function crx_submit_search() {
    var from = crx_el.from.value.trim();
    var to = crx_el.to.value.trim();
    var date = crx_el.date.value;

    if (!from) return crx_form_error(crx_el.from, crx_el.fromCtrl, '请输入出发地');
    if (!to) return crx_form_error(crx_el.to, crx_el.toCtrl, '请输入到达地');
    if (from === to) {
      crx_el.fromCtrl.classList.add('crx_error');
      return crx_form_error(crx_el.to, crx_el.toCtrl, '出发地与到达地不能相同');
    }
    if (!date) return crx_form_error(crx_el.date, crx_el.dateCtrl, '请选择出发日期');

    if (from !== crx_state.from || to !== crx_state.to) {
      crx_transfer_plans = null;
      crx_transfer_key = '';
      crx_state.fromStation = '';
      crx_state.toStation = '';
      crx_state.page = 1;
    }
    crx_state.from = from;
    crx_state.to = to;
    crx_state.date = date;
    crx_psg_inputs.forEach(function (input) {
      if (input.checked) crx_state.psg = input.value;
    });
    crx_sync_url();
    crx_render_date_strip();

    if (crx_state.tab === 'transfer') {
      crx_load_transfer();
    } else {
      crx_load_direct();
    }
  }

  if (crx_el.form) {
    crx_el.form.addEventListener('submit', function (e) {
      e.preventDefault();
      crx_submit_search();
    });
  }

  if (crx_el.swap) {
    crx_el.swap.addEventListener('click', function () {
      var tmp = crx_el.from.value;
      crx_el.from.value = crx_el.to.value;
      crx_el.to.value = tmp;
      crx_el.fromCtrl.classList.remove('crx_error');
      crx_el.toCtrl.classList.remove('crx_error');
      crx_submit_search();
    });
  }

  /* ---------- 单程 / 往返：单程禁用返程日 ---------- */
  function crx_apply_trip_mode() {
    var isRound = false;
    crx_trip_inputs.forEach(function (input) {
      if (input.checked && input.value === 'round') isRound = true;
    });
    if (crx_el.dateBack) {
      crx_el.dateBack.disabled = !isRound;
      if (isRound && !crx_el.dateBack.value) {
        crx_el.dateBack.value = crx_util.dateStr(2);
      }
    }
    if (crx_el.dateBackCtrl) {
      crx_el.dateBackCtrl.classList.toggle('crx_disabled', !isRound);
    }
  }

  crx_trip_inputs.forEach(function (input) {
    input.addEventListener('change', crx_apply_trip_mode);
  });

  /* ---------- 日期带与前后一天 ---------- */
  function crx_shift_date(delta) {
    var d = crx_parse_date(crx_state.date);
    if (isNaN(d.getTime())) d = crx_parse_date(crx_util.dateStr(1));
    d.setDate(d.getDate() + delta);
    var today = crx_parse_date(crx_util.dateStr(0));
    if (d.getTime() < today.getTime()) {
      CrxCommon.toast('不能选择今天之前的日期', 'error');
      return;
    }
    crx_state.date = crx_format_date(d);
    crx_state.page = 1;
    crx_el.date.value = crx_state.date;
    crx_sync_url();
    crx_render_date_strip();
    crx_reload_current();
  }

  if (crx_el.datePrev) {
    crx_el.datePrev.addEventListener('click', function () { crx_shift_date(-1); });
  }
  if (crx_el.dateNext) {
    crx_el.dateNext.addEventListener('click', function () { crx_shift_date(1); });
  }

  if (crx_el.dateStrip) {
    crx_el.dateStrip.addEventListener('click', function (e) {
      var btn = e.target.closest ? e.target.closest('[data-crx-date]') : null;
      if (!btn) return;
      var date = btn.getAttribute('data-crx-date');
      if (!date || date === crx_state.date) return;
      crx_state.date = date;
      crx_state.page = 1;
      crx_el.date.value = date;
      crx_sync_url();
      crx_render_date_strip();
      crx_reload_current();
    });
  }

  crx_tab_btns.forEach(function (btn) {
    btn.addEventListener('click', function () {
      var tab = btn.getAttribute('data-crx-tab');
      if (tab === crx_state.tab) return;
      crx_state.tab = tab;
      crx_state.page = 1;
      crx_sync_url();
      crx_apply_view();
    });
  });

  crx_type_inputs.forEach(function (input) {
    input.addEventListener('change', function () {
      var checked = crx_type_inputs.filter(function (item) {
        return item.checked;
      }).map(function (item) {
        return item.getAttribute('data-crx-type');
      });
      crx_state.type = checked.join(',');
      crx_state.page = 1;
      crx_update_type_all_pill();
      crx_sync_url();
      if (crx_state.tab === 'direct') crx_render_direct();
    });
  });

  if (crx_el.timeSelect) {
    crx_el.timeSelect.addEventListener('change', function () {
      crx_state.time = crx_el.timeSelect.value;
      crx_state.page = 1;
      crx_sync_url();
      if (crx_state.tab === 'direct') crx_render_direct();
    });
  }

  crx_seat_inputs.forEach(function (input) {
    input.addEventListener('change', function () {
      var seatAll = document.querySelector('[data-crx-seat-all]');
      if (seatAll) seatAll.classList.toggle('crx_active', !crx_selected_seats().length);
      crx_state.page = 1;
      if (crx_state.tab === 'direct') crx_render_direct();
    });
  });

  /* ---------- 筛选“全部”与结果区增强开关 ---------- */
  function crx_update_type_all_pill() {
    var allBtn = document.querySelector('[data-crx-type-all]');
    if (!allBtn) return;
    var hasChecked = crx_type_inputs.some(function (input) { return input.checked; });
    allBtn.classList.toggle('crx_active', !hasChecked);
  }

  var crx_type_all_btn = document.querySelector('[data-crx-type-all]');
  if (crx_type_all_btn) {
    crx_type_all_btn.addEventListener('click', function () {
      crx_type_inputs.forEach(function (input) { input.checked = false; });
      crx_state.type = '';
      crx_state.page = 1;
      crx_update_type_all_pill();
      crx_sync_url();
      if (crx_state.tab === 'direct') crx_render_direct();
    });
  }

  var crx_seat_all_btn = document.querySelector('[data-crx-seat-all]');
  if (crx_seat_all_btn) {
    crx_seat_all_btn.addEventListener('click', function () {
      crx_seat_inputs.forEach(function (input) { input.checked = false; });
      crx_seat_all_btn.classList.add('crx_active');
      crx_state.page = 1;
      if (crx_state.tab === 'direct') crx_render_direct();
    });
  }

  crx_util.qsa('[data-crx-station-all]').forEach(function (btn) {
    btn.addEventListener('click', function () {
      var which = btn.getAttribute('data-crx-station-all');
      if (which === 'from') {
        crx_state.fromStation = '';
      } else {
        crx_state.toStation = '';
      }
      crx_state.page = 1;
      crx_sync_url();
      crx_render_station_filters();
      if (crx_state.tab === 'direct') crx_render_direct();
    });
  });

  if (crx_el.filterToggle && crx_el.filterBody) {
    crx_el.filterToggle.addEventListener('click', function () {
      var collapsed = crx_el.filterBody.classList.toggle('crx_filter_closed');
      crx_el.filterToggle.textContent = collapsed ? '展开筛选' : '收起筛选';
    });
  }

  function crx_bind_result_toggle(el, key) {
    if (!el) return;
    el.addEventListener('change', function () {
      crx_state[key] = el.checked;
      crx_state.page = 1;
      crx_sync_url();
      if (crx_state.tab === 'direct') crx_render_direct();
    });
  }
  crx_bind_result_toggle(crx_el.toggleDiscount, 'discount');
  crx_bind_result_toggle(crx_el.togglePoints, 'points');
  crx_bind_result_toggle(crx_el.toggleBookable, 'bookable');

  crx_psg_inputs.forEach(function (input) {
    input.addEventListener('change', function () {
      if (!input.checked) return;
      crx_state.psg = input.value;
      crx_state.page = 1;
      crx_sync_url();
      if (crx_state.tab === 'direct') crx_render_direct();
    });
  });

  var crx_top_btn = document.getElementById('crx_topsearch_btn');
  var crx_top_input = document.getElementById('crx_topsearch_input');
  if (crx_top_btn && crx_top_input) {
    crx_top_btn.addEventListener('click', function () {
      var kw = crx_top_input.value.trim();
      if (!kw) {
        CrxCommon.toast('请输入要搜索的内容', 'error');
        return;
      }
      console.log('[车票页] 顶部搜索：', kw);
      CrxCommon.toast('站内搜索为模拟功能，可在出行指南中查看相关规章');
    });
  }

  crx_sort_btns.forEach(function (btn) {
    btn.addEventListener('click', function () {
      var sort = btn.getAttribute('data-crx-sort');
      if (sort === crx_state.sort) return;
      crx_state.sort = sort;
      crx_state.page = 1;
      crx_sort_btns.forEach(function (item) {
        item.classList.toggle('crx_active', item === btn);
      });
      crx_sync_url();
      if (crx_state.tab === 'direct') crx_render_direct();
    });
  });

  if (crx_el.body) {
    crx_el.body.addEventListener('click', function (e) {
      var pageBtn = e.target.closest ? e.target.closest('[data-crx-page]') : null;
      if (pageBtn && !pageBtn.disabled) {
        var page = parseInt(pageBtn.getAttribute('data-crx-page'), 10);
        if (!page || page === crx_state.page) return;
        crx_state.page = page;
        crx_sync_url();
        crx_render_direct();
        window.scrollTo({ top: 0, behavior: 'smooth' });
        return;
      }

      var retry = e.target.closest ? e.target.closest('[data-crx-retry]') : null;
      if (retry) {
        if (retry.getAttribute('data-crx-retry') === 'transfer') {
          crx_transfer_plans = null;
          crx_transfer_key = '';
          crx_load_transfer();
        } else {
          crx_load_direct();
        }
      }
    });
  }

  /* ---------- 初始化 ---------- */
  function crx_init() {
    crx_read_state();

    crx_el.from.value = crx_state.from;
    crx_el.to.value = crx_state.to;
    crx_el.date.min = crx_util.dateStr(0);
    crx_el.date.value = crx_state.date;
    if (crx_el.dateBack) {
      crx_el.dateBack.min = crx_util.dateStr(0);
      crx_el.dateBack.value = crx_util.dateStr(2);
    }
    crx_apply_trip_mode();

    crx_type_inputs.forEach(function (input) {
      var value = input.getAttribute('data-crx-type');
      input.checked = crx_state.type.split(',').indexOf(value) >= 0;
    });
    crx_update_type_all_pill();

    if (crx_el.timeSelect) crx_el.timeSelect.value = crx_state.time || '';
    if (crx_el.toggleDiscount) crx_el.toggleDiscount.checked = crx_state.discount;
    if (crx_el.togglePoints) crx_el.togglePoints.checked = crx_state.points;
    if (crx_el.toggleBookable) crx_el.toggleBookable.checked = crx_state.bookable;
    crx_psg_inputs.forEach(function (input) {
      input.checked = input.value === crx_state.psg;
    });

    crx_sort_btns.forEach(function (btn) {
      btn.classList.toggle('crx_active', btn.getAttribute('data-crx-sort') === crx_state.sort);
    });

    crx_tab_btns.forEach(function (btn) {
      btn.classList.toggle('crx_active', btn.getAttribute('data-crx-tab') === crx_state.tab);
    });

    crx_sync_url();
    crx_render_date_strip();
    crx_apply_view();
  }

  crx_init();
})();
