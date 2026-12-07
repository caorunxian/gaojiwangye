/*
  姓名：【caorunxian】 | 学号：【24001010213】 |
  时间：2026-12-07 | 大模型：DeepSeek-V4.1-Flash

  后台公告管理：检索、分页、新增 / 编辑、上下架快捷切换、删除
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

  var crx_tbody = document.getElementById('crx_notice_tbody');
  var crx_pager_box = document.getElementById('crx_notice_pager');
  var crx_search_form = document.getElementById('crx_notice_search_form');
  var crx_kw_input = document.getElementById('crx_notice_kw');
  var crx_add_btn = document.getElementById('crx_notice_add');

  /* ============ 列表渲染 ============ */
  function crx_render_row(crx_notice) {
    var crx_online = Number(crx_notice.status) === 1;
    return '<tr>' +
        '<td>' + crx_esc(crx_notice.id) + '</td>' +
        '<td><span class="crx_admin_notice_title" title="' + crx_esc(crx_notice.title) + '">' +
          crx_esc(crx_notice.title) + '</span></td>' +
        '<td><span class="crx_tag">' + crx_esc(crx_notice.category) + '</span></td>' +
        '<td>' + (crx_online
          ? '<span class="crx_tag crx_tag_success">上架</span>'
          : '<span class="crx_tag crx_tag_gray">下架</span>') + '</td>' +
        '<td class="crx_nowrap">' + crx_esc(crx_notice.createdAt) + '</td>' +
        '<td>' +
          '<div class="crx_admin_row_actions">' +
            '<button type="button" class="crx_admin_btn crx_admin_btn_sm" data-crx-notice-edit="' + crx_esc(crx_notice.id) + '">' +
              '<i class="crx_icon crx_icon_edit"></i>编辑</button>' +
            '<button type="button" class="crx_admin_btn crx_admin_btn_sm" data-crx-notice-toggle="' + crx_esc(crx_notice.id) + '">' +
              '<i class="crx_icon ' + (crx_online ? 'crx_icon_sell' : 'crx_icon_check') + '"></i>' +
              (crx_online ? '下架' : '上架') + '</button>' +
            '<button type="button" class="crx_admin_btn crx_admin_btn_sm crx_admin_btn_danger" data-crx-notice-del="' + crx_esc(crx_notice.id) + '">' +
              '<i class="crx_icon crx_icon_delete"></i>删除</button>' +
          '</div>' +
        '</td>' +
      '</tr>';
  }

  function crx_load_notices() {
    if (crx_busy || !crx_tbody) return;
    crx_busy = true;
    crx_tbody.innerHTML = '<tr><td colspan="6"><div class="crx_loading">公告加载中…</div></td></tr>';
    if (crx_pager_box) crx_pager_box.innerHTML = '';

    CrxApi.admin.notices({ kw: crx_kw, page: crx_page, size: CRX_PAGE_SIZE }).then(function (crx_data) {
      crx_busy = false;
      crx_total = Number(crx_data.total) || 0;
      var crx_list = crx_data.list || [];
      console.log('[公告管理] 列表数据', crx_data);

      if (!crx_list.length) {
        if (crx_total > 0 && crx_page > 1) {
          crx_page = Math.max(1, Math.ceil(crx_total / CRX_PAGE_SIZE));
          crx_load_notices();
          return;
        }
        crx_tbody.innerHTML = '<tr><td colspan="6"><div class="crx_empty">' +
          '<i class="crx_icon crx_icon_article"></i>暂无公告数据</div></td></tr>';
        if (crx_pager_box) crx_pager_box.innerHTML = '';
        return;
      }

      crx_rows = {};
      crx_list.forEach(function (crx_notice) { crx_rows[crx_notice.id] = crx_notice; });
      crx_tbody.innerHTML = crx_list.map(crx_render_row).join('');
      CrxAdmin.pager(crx_pager_box, crx_page, CRX_PAGE_SIZE, crx_total, function (crx_target) {
        crx_page = crx_target;
        crx_load_notices();
      });
    }).catch(function (crx_err) {
      crx_busy = false;
      console.error('[公告管理] 列表加载失败', crx_err);
      crx_tbody.innerHTML = '<tr><td colspan="6"><div class="crx_empty">' +
        '<i class="crx_icon crx_icon_error"></i>公告加载失败：' + crx_esc(crx_err.message) + '</div></td></tr>';
      window.CrxCommon.toast(crx_err.message || '公告加载失败', 'error');
    });
  }

  /* ============ 新增 / 编辑 ============ */
  function crx_form_html(crx_notice) {
    var crx_n = crx_notice || null;
    var crx_categories = ['公告', '出行', '安全'];
    var crx_category_options = crx_categories.map(function (crx_category) {
      return '<option value="' + crx_category + '"' +
        (crx_n && crx_n.category === crx_category ? ' selected' : '') + '>' + crx_category + '</option>';
    }).join('');
    var crx_status_options =
      '<option value="1"' + (!crx_n || Number(crx_n.status) === 1 ? ' selected' : '') + '>上架</option>' +
      '<option value="0"' + (crx_n && Number(crx_n.status) !== 1 ? ' selected' : '') + '>下架</option>';
    return '<input type="hidden" name="id" value="' + crx_esc(crx_n ? crx_n.id : '') + '">' +
      '<div class="crx_form_item">' +
        '<label class="crx_label"><span class="crx_required">*</span>标题</label>' +
        '<input type="text" class="crx_input" name="title" maxlength="100" placeholder="公告标题" value="' + crx_esc(crx_n ? crx_n.title : '') + '">' +
      '</div>' +
      '<div class="crx_modal_grid">' +
        '<div class="crx_form_item">' +
          '<label class="crx_label">分类</label>' +
          '<select class="crx_select" name="category">' + crx_category_options + '</select>' +
        '</div>' +
        '<div class="crx_form_item">' +
          '<label class="crx_label">状态</label>' +
          '<select class="crx_select" name="status">' + crx_status_options + '</select>' +
        '</div>' +
      '</div>' +
      '<div class="crx_form_item">' +
        '<label class="crx_label"><span class="crx_required">*</span>内容</label>' +
        '<textarea class="crx_textarea" name="content" rows="6" placeholder="请输入公告正文">' + crx_esc(crx_n ? crx_n.content : '') + '</textarea>' +
      '</div>';
  }

  function crx_submit_form(crx_form) {
    var crx_fields = crx_form.elements;
    var crx_data = {
      id: crx_fields.id.value ? Number(crx_fields.id.value) : 0,
      title: crx_fields.title.value.trim(),
      category: crx_fields.category.value,
      content: crx_fields.content.value.trim(),
      status: Number(crx_fields.status.value)
    };

    var crx_message = '';
    if (!crx_data.title) crx_message = '请填写公告标题';
    else if (!crx_data.content) crx_message = '请填写公告内容';
    if (crx_message) {
      window.CrxCommon.toast(crx_message, 'error');
      return Promise.reject(new Error(crx_message));
    }

    return CrxApi.admin.saveNotice(crx_data).then(function (crx_res) {
      console.log('[公告管理] 保存成功', crx_res);
      window.CrxCommon.toast(crx_data.id ? '公告已更新' : '公告已新增', 'success');
      crx_load_notices();
    }).catch(function (crx_err) {
      console.error('[公告管理] 保存失败', crx_err);
      window.CrxCommon.toast(crx_err.message || '保存失败', 'error');
      throw crx_err;
    });
  }

  function crx_open_modal(crx_notice) {
    CrxAdmin.modal({
      title: crx_notice ? '编辑公告' : '新增公告',
      body: crx_form_html(crx_notice),
      submitText: '保存',
      onSubmit: crx_submit_form
    });
  }

  /* ============ 上下架快捷切换 ============ */
  function crx_toggle_status(crx_notice) {
    var crx_next = Number(crx_notice.status) === 1 ? 0 : 1;
    CrxApi.admin.saveNotice({
      id: crx_notice.id,
      title: crx_notice.title,
      category: crx_notice.category,
      content: crx_notice.content,
      status: crx_next
    }).then(function (crx_res) {
      console.log('[公告管理] 状态已切换', crx_res);
      window.CrxCommon.toast(crx_next === 1 ? '公告已上架' : '公告已下架', 'success');
      crx_load_notices();
    }).catch(function (crx_err) {
      console.error('[公告管理] 状态切换失败', crx_err);
      window.CrxCommon.toast(crx_err.message || '状态切换失败', 'error');
    });
  }

  /* ============ 删除 ============ */
  function crx_delete(crx_notice) {
    CrxAdmin.confirm('确定删除公告「' + crx_notice.title + '」吗？删除后不可恢复。').then(function (crx_ok) {
      if (!crx_ok) return;
      return CrxApi.admin.deleteNotice(crx_notice.id).then(function (crx_res) {
        console.log('[公告管理] 删除成功', crx_res);
        window.CrxCommon.toast('公告已删除', 'success');
        crx_load_notices();
      }).catch(function (crx_err) {
        console.error('[公告管理] 删除失败', crx_err);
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
      crx_load_notices();
    });
  }

  if (crx_add_btn) {
    crx_add_btn.addEventListener('click', function () { crx_open_modal(null); });
  }

  if (crx_tbody) {
    crx_tbody.addEventListener('click', function (crx_e) {
      var crx_edit_btn = crx_e.target.closest('[data-crx-notice-edit]');
      if (crx_edit_btn) {
        var crx_edit_id = Number(crx_edit_btn.getAttribute('data-crx-notice-edit'));
        if (crx_rows[crx_edit_id]) crx_open_modal(crx_rows[crx_edit_id]);
        return;
      }
      var crx_toggle_btn = crx_e.target.closest('[data-crx-notice-toggle]');
      if (crx_toggle_btn) {
        var crx_toggle_id = Number(crx_toggle_btn.getAttribute('data-crx-notice-toggle'));
        if (crx_rows[crx_toggle_id]) crx_toggle_status(crx_rows[crx_toggle_id]);
        return;
      }
      var crx_del_btn = crx_e.target.closest('[data-crx-notice-del]');
      if (crx_del_btn) {
        var crx_del_id = Number(crx_del_btn.getAttribute('data-crx-notice-del'));
        if (crx_rows[crx_del_id]) crx_delete(crx_rows[crx_del_id]);
      }
    });
  }

  /* ============ 初始化 ============ */
  CrxAdmin.init(function (crx_user) {
    console.log('[公告管理] 管理员已就绪', crx_user && crx_user.username);
    crx_load_notices();
  });
})();
