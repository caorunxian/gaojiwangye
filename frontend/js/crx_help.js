/*
  姓名：【caorunxian】 | 学号：【24001010213】 |
  时间：2026-12-07 | 大模型：DeepSeek-V4.1-Flash

  帮助中心脚本：常见问题手风琴（同时只展开一条）
  依赖：crx-common.js（需先引入）
*/
(function () {
  'use strict';

  var crx_items = Array.prototype.slice.call(document.querySelectorAll('.crx_help_faq_item'));

  function crx_close_all() {
    crx_items.forEach(function (item) {
      item.classList.remove('crx_open');
      var btn = item.querySelector('.crx_help_faq_q');
      if (btn) btn.setAttribute('aria-expanded', 'false');
    });
  }

  crx_items.forEach(function (item) {
    var btn = item.querySelector('.crx_help_faq_q');
    if (!btn) return;
    btn.addEventListener('click', function () {
      var crx_is_open = item.classList.contains('crx_open');
      crx_close_all();
      if (!crx_is_open) {
        item.classList.add('crx_open');
        btn.setAttribute('aria-expanded', 'true');
      }
    });
  });
})();
