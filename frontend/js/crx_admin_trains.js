/*
  姓名：【caorunxian】 | 学号：【24001010213】 |
  时间：2026-12-07 | 大模型：DeepSeek-V4.1-Flash

  后台车次管理：检索、分页、新增 / 编辑（站名转站点 id）、删除
  依赖：crx-api.js、crx-common.js、crx_admin.js（需按顺序引入）
*/
(function () {
  'use strict';

  var crx_util = window.CrxCommon.util;
  var crx_esc = crx_util.escapeHtml;
  var CRX_PAGE_SIZE = 10;

  var crx_kw = '';
  var crx_page = 1;
  var crx_total = 0;
  var crx_rows = {};
  var crx_busy = false;

  var crx_tbody = document.getElementById('crx_train_tbody');
  var crx_pager_box = document.getElementById('crx_train_pager');
  var crx_search_form = document.getElementById('crx_train_search_form');
  var crx_kw_input = document.getElementById('crx_train_kw');
  var crx_add_btn = document.getElementById('crx_train_add');

  /* ============ 列表渲染 ============ */
  function crx_render_row(crx_train) {
    var crx_on_sale = Number(crx_train.saleStatus) === 1;
    return '<tr>' +
        '<td>' + crx_esc(crx_train.id) + '</td>' +
        '<td><strong class="crx_admin_train_no">' + crx_esc(crx_train.trainNo) + '</strong></td>' +
        '<td><span class="crx_train_type">' + crx_esc(crx_train.trainType) + '</span></td>' +
        '<td class="crx_nowrap">' + crx_esc(crx_train.fromName) +
          ' <i class="crx_icon crx_icon_arrow_right"></i> ' + crx_esc(crx_train.toName) + '</td>' +
        '<td class="crx_nowrap">' + crx_esc(crx_train.departTime) + ' / ' + crx_esc(crx_train.arriveTime) + '</td>' +
        '<td class="crx_nowrap">' + crx_util.duration(crx_train.durationMin) + '</td>' +
        '<td class="crx_nowrap">' + crx_util.money(crx_train.priceSecond) +
          '<span class="crx_admin_sub">一等 ' + crx_util.money(crx_train.priceFirst) + '</span></td>' +
        '<td class="crx_nowrap">' + crx_esc(crx_train.seatLeft) + ' / ' + crx_esc(crx_train.seatTotal) + '</td>' +
        '<td>' + (crx_on_sale
          ? '<span class="crx_tag crx_tag_success">售票</span>'
          : '<span class="crx_tag crx_tag_gray">停售</span>') + '</td>' +
        '<td>' +
          '<div class="crx_admin_row_actions">' +
            '<button type="button" class="crx_admin_btn crx_admin_btn_sm" data-crx-train-edit="' + crx_esc(crx_train.id) + '">' +
              '<i class="crx_icon crx_icon_edit"></i>编辑</button>' +
            '<button type="button" class="crx_admin_btn crx_admin_btn_sm crx_admin_btn_danger" data-crx-train-del="' + crx_esc(crx_train.id) + '">' +
              '<i class="crx_icon crx_icon_delete"></i>删除</button>' +
          '</div>' +
        '</td>' +
      '</tr>';
  }

  function crx_load_trains() {
    if (crx_busy || !crx_tbody) return;
    crx_busy = true;
    crx_tbody.innerHTML = '<tr><td colspan="10"><div class="crx_loading">车次加载中…</div></td></tr>';
    if (crx_pager_box) crx_pager_box.innerHTML = '';

    CrxApi.admin.trains({ kw: crx_kw, page: crx_page, size: CRX_PAGE_SIZE }).then(function (crx_data) {
      crx_busy = false;
      crx_total = Number(crx_data.total) || 0;
      var crx_list = crx_data.list || [];
      console.log('[车次管理] 列表数据', crx_data);

      if (!crx_list.length) {
        if (crx_total > 0 && crx_page > 1) {
          crx_page = Math.max(1, Math.ceil(crx_total / CRX_PAGE_SIZE));
          crx_load_trains();
          return;
        }
        crx_tbody.innerHTML = '<tr><td colspan="10"><div class="crx_empty">' +
          '<i class="crx_icon crx_icon_train"></i>暂无车次数据</div></td></tr>';
        if (crx_pager_box) crx_pager_box.innerHTML = '';
        return;
      }

      crx_rows = {};
      crx_list.forEach(function (crx_train) { crx_rows[crx_train.id] = crx_train; });
      crx_tbody.innerHTML = crx_list.map(crx_render_row).join('');
      CrxAdmin.pager(crx_pager_box, crx_page, CRX_PAGE_SIZE, crx_total, function (crx_target) {
        crx_page = crx_target;
        crx_load_trains();
      });
    }).catch(function (crx_err) {
      crx_busy = false;
      console.error('[车次管理] 列表加载失败', crx_err);
      crx_tbody.innerHTML = '<tr><td colspan="10"><div class="crx_empty">' +
        '<i class="crx_icon crx_icon_error"></i>车次加载失败：' + crx_esc(crx_err.message) + '</div></td></tr>';
      window.CrxCommon.toast(crx_err.message || '车次加载失败', 'error');
    });
  }

  /* ============ 新增 / 编辑 ============ */
  function crx_form_html(crx_train) {
    var crx_t = crx_train || {};
    var crx_type_list = ['G', 'D', 'C', 'Z', 'T', 'K'];
    var crx_type_options = crx_type_list.map(function (crx_type) {
      return '<option value="' + crx_type + '"' + (crx_t.trainType === crx_type ? ' selected' : '') + '>' + crx_type + '</option>';
    }).join('');
    var crx_sale_options =
      '<option value="1"' + (Number(crx_t.saleStatus) !== 0 ? ' selected' : '') + '>售票</option>' +
      '<option value="0"' + (Number(crx_t.saleStatus) === 0 ? ' selected' : '') + '>停售</option>';
    return '<input type="hidden" name="id" value="' + crx_esc(crx_t.id || '') + '">' +
      '<div class="crx_modal_grid">' +
        '<div class="crx_form_item">' +
          '<label class="crx_label"><span class="crx_required">*</span>车次号</label>' +
          '<input type="text" class="crx_input" name="trainNo" maxlength="10" placeholder="如 G801" value="' + crx_esc(crx_t.trainNo || '') + '">' +
        '</div>' +
        '<div class="crx_form_item">' +
          '<label class="crx_label">类型</label>' +
          '<select class="crx_select" name="trainType">' + crx_type_options + '</select>' +
        '</div>' +
        '<div class="crx_form_item">' +
          '<label class="crx_label"><span class="crx_required">*</span>出发站</label>' +
          '<input type="text" class="crx_input" name="fromName" maxlength="20" placeholder="如 大连北" value="' + crx_esc(crx_t.fromName || '') + '">' +
        '</div>' +
        '<div class="crx_form_item">' +
          '<label class="crx_label"><span class="crx_required">*</span>到达站</label>' +
          '<input type="text" class="crx_input" name="toName" maxlength="20" placeholder="如 沈阳" value="' + crx_esc(crx_t.toName || '') + '">' +
        '</div>' +
        '<div class="crx_form_item">' +
          '<label class="crx_label"><span class="crx_required">*</span>出发时刻</label>' +
          '<input type="text" class="crx_input" name="departTime" maxlength="5" placeholder="HH:mm" value="' + crx_esc(crx_t.departTime || '') + '">' +
        '</div>' +
        '<div class="crx_form_item">' +
          '<label class="crx_label"><span class="crx_required">*</span>到达时刻</label>' +
          '<input type="text" class="crx_input" name="arriveTime" maxlength="5" placeholder="HH:mm" value="' + crx_esc(crx_t.arriveTime || '') + '">' +
        '</div>' +
        '<div class="crx_form_item">' +
          '<label class="crx_label">二等座价（元）</label>' +
          '<input type="number" class="crx_input" name="priceSecond" min="0" step="0.5" value="' + crx_esc(crx_t.priceSecond !== undefined ? crx_t.priceSecond : '') + '">' +
        '</div>' +
        '<div class="crx_form_item">' +
          '<label class="crx_label">一等座价（元）</label>' +
          '<input type="number" class="crx_input" name="priceFirst" min="0" step="0.5" value="' + crx_esc(crx_t.priceFirst !== undefined ? crx_t.priceFirst : '') + '">' +
        '</div>' +
        '<div class="crx_form_item">' +
          '<label class="crx_label">总座位</label>' +
          '<input type="number" class="crx_input" name="seatTotal" min="0" step="1" value="' + crx_esc(crx_t.seatTotal !== undefined ? crx_t.seatTotal : '') + '">' +
        '</div>' +
        '<div class="crx_form_item">' +
          '<label class="crx_label">余票</label>' +
          '<input type="number" class="crx_input" name="seatLeft" min="0" step="1" value="' + crx_esc(crx_t.seatLeft !== undefined ? crx_t.seatLeft : '') + '">' +
        '</div>' +
        '<div class="crx_form_item">' +
          '<label class="crx_label">状态</label>' +
          '<select class="crx_select" name="saleStatus">' + crx_sale_options + '</select>' +
        '</div>' +
      '</div>' +
      '<p class="crx_helper">站名需与站点库完全一致（如「大连北」「沈阳」），保存时会自动匹配站点 id。</p>';
  }

  function crx_find_station(crx_name) {
    return CrxApi.stationList(crx_name).then(function (crx_data) {
      var crx_list = (crx_data && crx_data.list) || [];
      for (var crx_i = 0; crx_i < crx_list.length; crx_i++) {
        if (crx_list[crx_i].name === crx_name) return crx_list[crx_i].id;
      }
      throw new Error('站名不存在，请核对：' + crx_name);
    });
  }

  function crx_submit_form(crx_form) {
    var crx_fields = crx_form.elements;
    var crx_data = {
      id: crx_fields.id.value ? Number(crx_fields.id.value) : 0,
      trainNo: crx_fields.trainNo.value.trim(),
      trainType: crx_fields.trainType.value,
      fromName: crx_fields.fromName.value.trim(),
      toName: crx_fields.toName.value.trim(),
      departTime: crx_fields.departTime.value.trim(),
      arriveTime: crx_fields.arriveTime.value.trim(),
      priceSecond: crx_fields.priceSecond.value,
      priceFirst: crx_fields.priceFirst.value,
      seatTotal: crx_fields.seatTotal.value,
      seatLeft: crx_fields.seatLeft.value,
      saleStatus: crx_fields.saleStatus.value
    };

    var crx_message = '';
    if (!crx_data.trainNo) crx_message = '请填写车次号';
    else if (!crx_data.fromName) crx_message = '请填写出发站';
    else if (!crx_data.toName) crx_message = '请填写到达站';
    else if (crx_data.fromName === crx_data.toName) crx_message = '出发站与到达站不能相同';
    else if (!/^\d{2}:\d{2}$/.test(crx_data.departTime)) crx_message = '出发时刻格式为 HH:mm';
    else if (!/^\d{2}:\d{2}$/.test(crx_data.arriveTime)) crx_message = '到达时刻格式为 HH:mm';
    if (crx_message) {
      window.CrxCommon.toast(crx_message, 'error');
      return Promise.reject(new Error(crx_message));
    }

    return Promise.all([
      crx_find_station(crx_data.fromName),
      crx_find_station(crx_data.toName)
    ]).then(function (crx_ids) {
      var crx_seat_total = parseInt(crx_data.seatTotal, 10);
      if (isNaN(crx_seat_total) || crx_seat_total < 0) crx_seat_total = 600;
      var crx_seat_left = crx_data.seatLeft === '' ? crx_seat_total : parseInt(crx_data.seatLeft, 10);
      if (isNaN(crx_seat_left) || crx_seat_left < 0) crx_seat_left = crx_seat_total;
      return CrxApi.admin.saveTrain({
        id: crx_data.id,
        trainNo: crx_data.trainNo,
        trainType: crx_data.trainType,
        fromStationId: crx_ids[0],
        toStationId: crx_ids[1],
        departTime: crx_data.departTime,
        arriveTime: crx_data.arriveTime,
        priceSecond: crx_data.priceSecond === '' ? 100 : Number(crx_data.priceSecond),
        priceFirst: crx_data.priceFirst === '' ? 160 : Number(crx_data.priceFirst),
        seatTotal: crx_seat_total,
        seatLeft: crx_seat_left,
        saleStatus: Number(crx_data.saleStatus)
      });
    }).then(function (crx_res) {
      console.log('[车次管理] 保存成功', crx_res);
      window.CrxCommon.toast(crx_data.id ? '车次已更新' : '车次已新增', 'success');
      crx_load_trains();
    }).catch(function (crx_err) {
      console.error('[车次管理] 保存失败', crx_err);
      window.CrxCommon.toast(crx_err.message || '保存失败', 'error');
      throw crx_err;
    });
  }

  function crx_open_modal(crx_train) {
    CrxAdmin.modal({
      title: crx_train ? '编辑车次 ' + crx_train.trainNo : '新增车次',
      body: crx_form_html(crx_train),
      submitText: '保存',
      onSubmit: crx_submit_form
    });
  }

  /* ============ 删除 ============ */
  function crx_delete(crx_train) {
    CrxAdmin.confirm('确定删除车次 ' + crx_train.trainNo + ' 吗？删除后不可恢复。').then(function (crx_ok) {
      if (!crx_ok) return;
      return CrxApi.admin.deleteTrain(crx_train.id).then(function (crx_res) {
        console.log('[车次管理] 删除成功', crx_res);
        window.CrxCommon.toast('车次已删除', 'success');
        crx_load_trains();
      }).catch(function (crx_err) {
        console.error('[车次管理] 删除失败', crx_err);
        window.CrxCommon.toast(crx_err.message || '删除失败', 'error');
      });
    });
  }

  /* ============ 事件绑定 ============ */
  if (crx_search_form) {
    crx_search_form.addEventListener('submit', function (crx_e) {
      crx_e.preventDefault();
      crx_kw = crx_kw_input ? crx_kw_input.value.trim() : '';
      crx_page = 1;
      crx_load_trains();
    });
  }

  if (crx_add_btn) {
    crx_add_btn.addEventListener('click', function () { crx_open_modal(null); });
  }

  if (crx_tbody) {
    crx_tbody.addEventListener('click', function (crx_e) {
      var crx_edit_btn = crx_e.target.closest('[data-crx-train-edit]');
      if (crx_edit_btn) {
        var crx_edit_id = Number(crx_edit_btn.getAttribute('data-crx-train-edit'));
        if (crx_rows[crx_edit_id]) crx_open_modal(crx_rows[crx_edit_id]);
        return;
      }
      var crx_del_btn = crx_e.target.closest('[data-crx-train-del]');
      if (crx_del_btn) {
        var crx_del_id = Number(crx_del_btn.getAttribute('data-crx-train-del'));
        if (crx_rows[crx_del_id]) crx_delete(crx_rows[crx_del_id]);
      }
    });
  }

  /* ============ 初始化 ============ */
  CrxAdmin.init(function (crx_user) {
    console.log('[车次管理] 管理员已就绪', crx_user && crx_user.username);
    crx_load_trains();
  });
})();
