/*
  姓名：【caorunxian】 | 学号：【24001010213】 |
  时间：2026-12-07 | 大模型：DeepSeek-V4.1-Flash

  后台用户管理：检索、分页、新增 / 编辑用户、删除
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

  var crx_tbody = document.getElementById('crx_user_tbody');
  var crx_pager_box = document.getElementById('crx_user_pager');
  var crx_search_form = document.getElementById('crx_user_search_form');
  var crx_kw_input = document.getElementById('crx_user_kw');
  var crx_add_btn = document.getElementById('crx_user_add');

  /* ============ 列表渲染 ============ */
  function crx_render_row(crx_user) {
    var crx_is_admin = crx_user.role === 'admin';
    var crx_enabled = Number(crx_user.status) === 1;
    return '<tr>' +
        '<td>' + crx_esc(crx_user.id) + '</td>' +
        '<td><strong>' + crx_esc(crx_user.username) + '</strong></td>' +
        '<td>' + crx_esc(crx_user.nickname) + '</td>' +
        '<td class="crx_nowrap">' + crx_esc(crx_user.phone || '--') + '</td>' +
        '<td>' + (crx_is_admin
          ? '<span class="crx_tag crx_tag_warning">管理员</span>'
          : '<span class="crx_tag crx_tag_gray">普通用户</span>') + '</td>' +
        '<td>' + (crx_enabled
          ? '<span class="crx_tag crx_tag_success">启用</span>'
          : '<span class="crx_tag crx_tag_danger">禁用</span>') + '</td>' +
        '<td class="crx_nowrap">' + crx_esc(crx_user.createdAt) + '</td>' +
        '<td>' +
          '<div class="crx_admin_row_actions">' +
            '<button type="button" class="crx_admin_btn crx_admin_btn_sm" data-crx-user-edit="' + crx_esc(crx_user.id) + '">' +
              '<i class="crx_icon crx_icon_edit"></i>编辑</button>' +
            '<button type="button" class="crx_admin_btn crx_admin_btn_sm crx_admin_btn_danger" data-crx-user-del="' + crx_esc(crx_user.id) + '">' +
              '<i class="crx_icon crx_icon_delete"></i>删除</button>' +
          '</div>' +
        '</td>' +
      '</tr>';
  }

  function crx_load_users() {
    if (crx_busy || !crx_tbody) return;
    crx_busy = true;
    crx_tbody.innerHTML = '<tr><td colspan="8"><div class="crx_loading">用户加载中…</div></td></tr>';
    if (crx_pager_box) crx_pager_box.innerHTML = '';

    CrxApi.admin.users({ kw: crx_kw, page: crx_page, size: CRX_PAGE_SIZE }).then(function (crx_data) {
      crx_busy = false;
      crx_total = Number(crx_data.total) || 0;
      var crx_list = crx_data.list || [];
      console.log('[用户管理] 列表数据', crx_data);

      if (!crx_list.length) {
        if (crx_total > 0 && crx_page > 1) {
          crx_page = Math.max(1, Math.ceil(crx_total / CRX_PAGE_SIZE));
          crx_load_users();
          return;
        }
        crx_tbody.innerHTML = '<tr><td colspan="8"><div class="crx_empty">' +
          '<i class="crx_icon crx_icon_people"></i>暂无用户数据</div></td></tr>';
        if (crx_pager_box) crx_pager_box.innerHTML = '';
        return;
      }

      crx_rows = {};
      crx_list.forEach(function (crx_user) { crx_rows[crx_user.id] = crx_user; });
      crx_tbody.innerHTML = crx_list.map(crx_render_row).join('');
      CrxAdmin.pager(crx_pager_box, crx_page, CRX_PAGE_SIZE, crx_total, function (crx_target) {
        crx_page = crx_target;
        crx_load_users();
      });
    }).catch(function (crx_err) {
      crx_busy = false;
      console.error('[用户管理] 列表加载失败', crx_err);
      crx_tbody.innerHTML = '<tr><td colspan="8"><div class="crx_empty">' +
        '<i class="crx_icon crx_icon_error"></i>用户加载失败：' + crx_esc(crx_err.message) + '</div></td></tr>';
      window.CrxCommon.toast(crx_err.message || '用户加载失败', 'error');
    });
  }

  /* ============ 新增 / 编辑 ============ */
  function crx_form_html(crx_user) {
    var crx_u = crx_user || null;
    var crx_role_options =
      '<option value="user"' + (!crx_u || crx_u.role !== 'admin' ? ' selected' : '') + '>普通用户</option>' +
      '<option value="admin"' + (crx_u && crx_u.role === 'admin' ? ' selected' : '') + '>管理员</option>';
    var crx_status_options =
      '<option value="1"' + (!crx_u || Number(crx_u.status) === 1 ? ' selected' : '') + '>启用</option>' +
      '<option value="0"' + (crx_u && Number(crx_u.status) !== 1 ? ' selected' : '') + '>禁用</option>';
    return '<input type="hidden" name="id" value="' + crx_esc(crx_u ? crx_u.id : '') + '">' +
      '<div class="crx_modal_grid">' +
        '<div class="crx_form_item">' +
          '<label class="crx_label"><span class="crx_required">*</span>用户名</label>' +
          '<input type="text" class="crx_input" name="username" maxlength="20" placeholder="3-20 位字母数字下划线"' +
            ' value="' + crx_esc(crx_u ? crx_u.username : '') + '"' + (crx_u ? ' readonly' : '') + '>' +
        '</div>' +
        '<div class="crx_form_item">' +
          '<label class="crx_label">昵称</label>' +
          '<input type="text" class="crx_input" name="nickname" maxlength="20" placeholder="留空则使用用户名"' +
            ' value="' + crx_esc(crx_u ? crx_u.nickname : '') + '">' +
        '</div>' +
        '<div class="crx_form_item">' +
          '<label class="crx_label">手机号</label>' +
          '<input type="text" class="crx_input" name="phone" maxlength="11" placeholder="11 位手机号"' +
            ' value="' + crx_esc(crx_u ? crx_u.phone : '') + '">' +
        '</div>' +
        '<div class="crx_form_item">' +
          '<label class="crx_label">' + (crx_u ? '密码（留空表示不修改）' : '<span class="crx_required">*</span>密码') + '</label>' +
          '<input type="password" class="crx_input" name="password" maxlength="32" placeholder="' +
            (crx_u ? '留空表示不修改' : '至少 6 位') + '" autocomplete="new-password">' +
        '</div>' +
        '<div class="crx_form_item">' +
          '<label class="crx_label">角色</label>' +
          '<select class="crx_select" name="role">' + crx_role_options + '</select>' +
        '</div>' +
        '<div class="crx_form_item">' +
          '<label class="crx_label">状态</label>' +
          '<select class="crx_select" name="status">' + crx_status_options + '</select>' +
        '</div>' +
      '</div>';
  }

  function crx_submit_form(crx_form) {
    var crx_fields = crx_form.elements;
    var crx_data = {
      id: crx_fields.id.value ? Number(crx_fields.id.value) : 0,
      username: crx_fields.username.value.trim(),
      nickname: crx_fields.nickname.value.trim(),
      phone: crx_fields.phone.value.trim(),
      password: crx_fields.password.value,
      role: crx_fields.role.value,
      status: Number(crx_fields.status.value)
    };

    var crx_message = '';
    if (!crx_data.id && !/^[a-zA-Z0-9_]{3,20}$/.test(crx_data.username)) {
      crx_message = '用户名需为 3-20 位字母、数字或下划线';
    } else if (!crx_data.id && crx_data.password.length < 6) {
      crx_message = '新用户密码至少 6 位';
    } else if (crx_data.id && crx_data.password && crx_data.password.length < 6) {
      crx_message = '密码至少 6 位';
    } else if (crx_data.phone && !/^\d{11}$/.test(crx_data.phone)) {
      crx_message = '手机号需为 11 位数字';
    }
    if (crx_message) {
      window.CrxCommon.toast(crx_message, 'error');
      return Promise.reject(new Error(crx_message));
    }

    return CrxApi.admin.saveUser(crx_data).then(function (crx_res) {
      console.log('[用户管理] 保存成功', crx_res);
      window.CrxCommon.toast(crx_data.id ? '用户已更新' : '用户已新增', 'success');
      crx_load_users();
    }).catch(function (crx_err) {
      console.error('[用户管理] 保存失败', crx_err);
      window.CrxCommon.toast(crx_err.message || '保存失败', 'error');
      throw crx_err;
    });
  }

  function crx_open_modal(crx_user) {
    CrxAdmin.modal({
      title: crx_user ? '编辑用户 ' + crx_user.username : '新增用户',
      body: crx_form_html(crx_user),
      submitText: '保存',
      onSubmit: crx_submit_form
    });
  }

  /* ============ 删除 ============ */
  function crx_delete(crx_user) {
    CrxAdmin.confirm('确定删除用户 ' + crx_user.username + ' 吗？删除后不可恢复。').then(function (crx_ok) {
      if (!crx_ok) return;
      return CrxApi.admin.deleteUser(crx_user.id).then(function (crx_res) {
        console.log('[用户管理] 删除成功', crx_res);
        window.CrxCommon.toast('用户已删除', 'success');
        crx_load_users();
      }).catch(function (crx_err) {
        console.error('[用户管理] 删除失败', crx_err);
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
      crx_load_users();
    });
  }

  if (crx_add_btn) {
    crx_add_btn.addEventListener('click', function () { crx_open_modal(null); });
  }

  if (crx_tbody) {
    crx_tbody.addEventListener('click', function (crx_e) {
      var crx_edit_btn = crx_e.target.closest('[data-crx-user-edit]');
      if (crx_edit_btn) {
        var crx_edit_id = Number(crx_edit_btn.getAttribute('data-crx-user-edit'));
        if (crx_rows[crx_edit_id]) crx_open_modal(crx_rows[crx_edit_id]);
        return;
      }
      var crx_del_btn = crx_e.target.closest('[data-crx-user-del]');
      if (crx_del_btn) {
        var crx_del_id = Number(crx_del_btn.getAttribute('data-crx-user-del'));
        if (crx_rows[crx_del_id]) crx_delete(crx_rows[crx_del_id]);
      }
    });
  }

  /* ============ 初始化 ============ */
  CrxAdmin.init(function (crx_user) {
    console.log('[用户管理] 管理员已就绪', crx_user && crx_user.username);
    crx_load_users();
  });
})();
