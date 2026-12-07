/*
  姓名：【caorunxian】 | 学号：【24001010213】 |
  时间：2026-12-07 | 大模型：DeepSeek-V4.1-Flash

  后台订单管理：关键词 / 状态筛选、分页、修改状态、删除
  依赖：crx-api.js、crx-common.js、crx_admin.js（需按顺序引入）
*/
(function () {
  'use strict';

  var crx_util = window.CrxCommon.util;
  var crx_esc = crx_util.escapeHtml;
  var CRX_PAGE_SIZE = 10;

  var crx_kw = '';
  var crx_status = '';
  var crx_page = 1;
  var crx_total = 0;
  var crx_rows = {};
  var crx_busy = false;
  var crx_add_busy = false;

  var crx_tbody = document.getElementById('crx_order_tbody');
  var crx_pager_box = document.getElementById('crx_order_pager');
  var crx_search_form = document.getElementById('crx_order_search_form');
  var crx_kw_input = document.getElementById('crx_order_kw');
  var crx_status_select = document.getElementById('crx_order_status');
  var crx_add_btn = document.getElementById('crx_order_add');
  var crx_add_tpl = document.getElementById('crx_order_add_tpl');

  /* ============ 列表渲染 ============ */
  function crx_render_row(crx_order) {
    return '<tr>' +
        '<td>' + crx_esc(crx_order.id) + '</td>' +
        '<td class="crx_nowrap">' + crx_esc(crx_order.orderNo) + '</td>' +
        '<td>' + crx_esc(crx_order.username) + '</td>' +
        '<td>' + crx_esc(crx_order.trainNo) + '</td>' +
        '<td class="crx_nowrap">' + crx_esc(crx_order.fromName) +
          ' <i class="crx_icon crx_icon_arrow_right"></i> ' + crx_esc(crx_order.toName) + '</td>' +
        '<td class="crx_nowrap">' + crx_esc(crx_order.travelDate) + '</td>' +
        '<td>' + crx_esc(crx_order.seatType) + '</td>' +
        '<td>' + crx_esc(crx_order.passengerName) + '</td>' +
        '<td class="crx_nowrap crx_text_price">' + crx_util.money(crx_order.amount) + '</td>' +
        '<td>' + CrxAdmin.tag(crx_order.status) + '</td>' +
        '<td class="crx_nowrap">' + crx_esc(crx_order.createdAt) + '</td>' +
        '<td>' +
          '<div class="crx_admin_row_actions">' +
            '<button type="button" class="crx_admin_btn crx_admin_btn_sm" data-crx-order-edit="' + crx_esc(crx_order.id) + '">' +
              '<i class="crx_icon crx_icon_edit"></i>改状态</button>' +
            '<button type="button" class="crx_admin_btn crx_admin_btn_sm crx_admin_btn_danger" data-crx-order-del="' + crx_esc(crx_order.id) + '">' +
              '<i class="crx_icon crx_icon_delete"></i>删除</button>' +
          '</div>' +
        '</td>' +
      '</tr>';
  }

  function crx_load_orders() {
    if (crx_busy || !crx_tbody) return;
    crx_busy = true;
    crx_tbody.innerHTML = '<tr><td colspan="12"><div class="crx_loading">订单加载中…</div></td></tr>';
    if (crx_pager_box) crx_pager_box.innerHTML = '';

    CrxApi.admin.orders({ kw: crx_kw, status: crx_status, page: crx_page, size: CRX_PAGE_SIZE }).then(function (crx_data) {
      crx_busy = false;
      crx_total = Number(crx_data.total) || 0;
      var crx_list = crx_data.list || [];
      console.log('[订单管理] 列表数据', crx_data);

      if (!crx_list.length) {
        if (crx_total > 0 && crx_page > 1) {
          crx_page = Math.max(1, Math.ceil(crx_total / CRX_PAGE_SIZE));
          crx_load_orders();
          return;
        }
        crx_tbody.innerHTML = '<tr><td colspan="12"><div class="crx_empty">' +
          '<i class="crx_icon crx_icon_receipt"></i>暂无订单数据</div></td></tr>';
        if (crx_pager_box) crx_pager_box.innerHTML = '';
        return;
      }

      crx_rows = {};
      crx_list.forEach(function (crx_order) { crx_rows[crx_order.id] = crx_order; });
      crx_tbody.innerHTML = crx_list.map(crx_render_row).join('');
      CrxAdmin.pager(crx_pager_box, crx_page, CRX_PAGE_SIZE, crx_total, function (crx_target) {
        crx_page = crx_target;
        crx_load_orders();
      });
    }).catch(function (crx_err) {
      crx_busy = false;
      console.error('[订单管理] 列表加载失败', crx_err);
      crx_tbody.innerHTML = '<tr><td colspan="12"><div class="crx_empty">' +
        '<i class="crx_icon crx_icon_error"></i>订单加载失败：' + crx_esc(crx_err.message) + '</div></td></tr>';
      window.CrxCommon.toast(crx_err.message || '订单加载失败', 'error');
    });
  }

  /* ============ 修改状态 ============ */
  function crx_status_form(crx_order) {
    function crx_option(crx_value, crx_text) {
      return '<option value="' + crx_value + '"' +
        (Number(crx_order.status) === crx_value ? ' selected' : '') + '>' + crx_text + '</option>';
    }
    return '<div class="crx_form_item">' +
        '<label class="crx_label">订单号</label>' +
        '<input type="text" class="crx_input" value="' + crx_esc(crx_order.orderNo) + '" readonly>' +
      '</div>' +
      '<div class="crx_form_item">' +
        '<label class="crx_label">订单状态</label>' +
        '<select class="crx_select" name="status">' +
          crx_option(0, '待支付') + crx_option(1, '已支付') + crx_option(2, '已取消') +
        '</select>' +
      '</div>' +
      '<p class="crx_helper">改为「已取消」会自动回补余票；从「已取消」恢复为其它状态会重新占用余票。</p>';
  }

  function crx_open_status_modal(crx_order) {
    CrxAdmin.modal({
      title: '修改订单状态',
      body: crx_status_form(crx_order),
      submitText: '保存状态',
      onSubmit: function (crx_form) {
        var crx_new_status = Number(crx_form.elements.status.value);
        return CrxApi.admin.updateOrder(crx_order.id, { status: crx_new_status }).then(function (crx_res) {
          console.log('[订单管理] 状态已更新', crx_res);
          window.CrxCommon.toast('订单状态已更新', 'success');
          crx_load_orders();
        }).catch(function (crx_err) {
          console.error('[订单管理] 状态更新失败', crx_err);
          window.CrxCommon.toast(crx_err.message || '状态更新失败', 'error');
          throw crx_err;
        });
      }
    });
  }

  /* ============ 删除 ============ */
  function crx_delete(crx_order) {
    CrxAdmin.confirm('确定删除订单 ' + crx_order.orderNo + ' 吗？删除后不可恢复。').then(function (crx_ok) {
      if (!crx_ok) return;
      return CrxApi.admin.deleteOrder(crx_order.id).then(function (crx_res) {
        console.log('[订单管理] 删除成功', crx_res);
        window.CrxCommon.toast('订单已删除', 'success');
        crx_load_orders();
      }).catch(function (crx_err) {
        console.error('[订单管理] 删除失败', crx_err);
        window.CrxCommon.toast(crx_err.message || '删除失败', 'error');
      });
    });
  }

  /* ============ 新增订单 ============ */
  function crx_today_str() {
    var crx_d = new Date();
    var crx_m = String(crx_d.getMonth() + 1).padStart(2, '0');
    var crx_day = String(crx_d.getDate()).padStart(2, '0');
    return crx_d.getFullYear() + '-' + crx_m + '-' + crx_day;
  }

  function crx_fill_train_select(crx_select) {
    CrxApi.trainList({ page: 1, size: 100 }).then(function (crx_data) {
      var crx_list = (crx_data && crx_data.list) || [];
      console.log('[订单管理] 车次下拉数据', crx_data);
      if (!crx_list.length) {
        crx_select.innerHTML = '<option value="">暂无可售车次</option>';
        return;
      }
      crx_select.innerHTML = '<option value="">请选择车次</option>' + crx_list.map(function (crx_train) {
        var crx_text = crx_train.trainNo + ' ' + crx_train.fromName +
          ' → ' + crx_train.toName + ' · 余票 ' + crx_train.seatLeft;
        return '<option value="' + crx_esc(crx_train.id) + '">' + crx_esc(crx_text) + '</option>';
      }).join('');
    }).catch(function (crx_err) {
      console.error('[订单管理] 车次下拉加载失败', crx_err);
      crx_select.innerHTML = '<option value="">车次加载失败</option>';
      window.CrxCommon.toast(crx_err.message || '车次加载失败', 'error');
    });
  }

  function crx_fill_user_select(crx_select) {
    CrxApi.admin.users({ page: 1, size: 100 }).then(function (crx_data) {
      var crx_list = (crx_data && crx_data.list) || [];
      console.log('[订单管理] 用户下拉数据', crx_data);
      if (!crx_list.length) {
        crx_select.innerHTML = '<option value="">暂无用户</option>';
        return;
      }
      crx_select.innerHTML = '<option value="">请选择用户</option>' + crx_list.map(function (crx_user) {
        var crx_text = crx_user.username + (crx_user.nickname ? '（' + crx_user.nickname + '）' : '');
        return '<option value="' + crx_esc(crx_user.id) + '">' + crx_esc(crx_text) + '</option>';
      }).join('');
    }).catch(function (crx_err) {
      console.error('[订单管理] 用户下拉加载失败', crx_err);
      crx_select.innerHTML = '<option value="">用户加载失败</option>';
      window.CrxCommon.toast(crx_err.message || '用户加载失败', 'error');
    });
  }

  function crx_submit_add(crx_form) {
    if (crx_add_busy) return Promise.reject(new Error('订单提交中，请稍候'));
    var crx_fields = crx_form.elements;
    var crx_data = {
      trainId: Number(crx_fields.trainId.value),
      userId: Number(crx_fields.userId.value),
      travelDate: String(crx_fields.travelDate.value || '').trim(),
      seatType: crx_fields.seatType.value,
      passengerName: crx_fields.passengerName.value.trim(),
      idCard: crx_fields.idCard.value.trim()
    };

    var crx_message = '';
    if (!crx_data.trainId) crx_message = '请选择车次';
    else if (!crx_data.userId) crx_message = '请选择用户';
    else if (!/^\d{4}-\d{2}-\d{2}$/.test(crx_data.travelDate)) crx_message = '请选择乘车日期';
    else if (!crx_data.passengerName) crx_message = '请填写乘客姓名';
    else if (crx_data.idCard && !/^\d{6,18}[0-9Xx]?$/.test(crx_data.idCard)) crx_message = '证件号为 6-18 位数字或末位 X';
    if (crx_message) {
      window.CrxCommon.toast(crx_message, 'error');
      return Promise.reject(new Error(crx_message));
    }

    crx_add_busy = true;
    return CrxApi.admin.createOrder(crx_data).then(function (crx_res) {
      crx_add_busy = false;
      console.log('[订单管理] 新增成功', crx_res);
      window.CrxCommon.toast('订单已创建', 'success');
      crx_page = 1;
      crx_load_orders();
    }).catch(function (crx_err) {
      crx_add_busy = false;
      console.error('[订单管理] 新增失败', crx_err);
      window.CrxCommon.toast(crx_err.message || '订单创建失败', 'error');
      throw crx_err;
    });
  }

  function crx_open_add_modal() {
    if (!crx_add_tpl) return;
    var crx_modal = CrxAdmin.modal({
      title: '新增订单',
      body: crx_add_tpl.innerHTML,
      submitText: '创建订单',
      onSubmit: crx_submit_add
    });
    var crx_form = crx_modal.form;
    crx_form.elements.travelDate.value = crx_today_str();
    crx_fill_train_select(crx_form.elements.trainId);
    crx_fill_user_select(crx_form.elements.userId);
  }

  /* ============ 事件绑定 ============ */
  if (crx_search_form) {
    crx_search_form.addEventListener('submit', function (crx_e) {
      crx_e.preventDefault();
      crx_kw = crx_kw_input ? crx_kw_input.value.trim() : '';
      crx_status = crx_status_select ? crx_status_select.value : '';
      crx_page = 1;
      crx_load_orders();
    });
  }

  if (crx_status_select) {
    crx_status_select.addEventListener('change', function () {
      crx_kw = crx_kw_input ? crx_kw_input.value.trim() : '';
      crx_status = crx_status_select.value;
      crx_page = 1;
      crx_load_orders();
    });
  }

  if (crx_add_btn) {
    crx_add_btn.addEventListener('click', function () { crx_open_add_modal(); });
  }

  if (crx_tbody) {
    crx_tbody.addEventListener('click', function (crx_e) {
      var crx_edit_btn = crx_e.target.closest('[data-crx-order-edit]');
      if (crx_edit_btn) {
        var crx_edit_id = Number(crx_edit_btn.getAttribute('data-crx-order-edit'));
        if (crx_rows[crx_edit_id]) crx_open_status_modal(crx_rows[crx_edit_id]);
        return;
      }
      var crx_del_btn = crx_e.target.closest('[data-crx-order-del]');
      if (crx_del_btn) {
        var crx_del_id = Number(crx_del_btn.getAttribute('data-crx-order-del'));
        if (crx_rows[crx_del_id]) crx_delete(crx_rows[crx_del_id]);
      }
    });
  }

  /* ============ 初始化 ============ */
  CrxAdmin.init(function (crx_user) {
    console.log('[订单管理] 管理员已就绪', crx_user && crx_user.username);
    crx_load_orders();
  });
})();
