/*
  姓名：【caorunxian】 | 学号：【24001010213】 |
  时间：2026-12-07 | 大模型：DeepSeek-V4.1-Flash

  登录页脚本：图形验证码刷新与冷却、前端校验、登录提交与站内跳转
  依赖：crx-api.js、crx-common.js（需先引入）
*/
(function () {
  'use strict';

  var crx_util = window.CrxCommon.util;

  var crx_form = document.getElementById('crx_login_form');
  var crx_username_input = document.getElementById('crx_login_username');
  var crx_password_input = document.getElementById('crx_login_password');
  var crx_captcha_input = document.getElementById('crx_login_captcha_code');
  var crx_captcha_box = document.getElementById('crx_login_captcha');
  var crx_refresh_btn = document.getElementById('crx_login_captcha_refresh');
  var crx_submit_btn = document.getElementById('crx_login_submit');
  var crx_error_box = document.getElementById('crx_login_error');
  var crx_error_text = document.getElementById('crx_login_error_text');

  var crx_captcha_key = '';
  var crx_cooldown_timer = null;

  /* ============ 背景轮播与登录方式切换 ============ */
  var crx_slides = document.querySelectorAll('.crx_login_slide');
  var crx_dots = document.querySelectorAll('#crx_login_dots li');
  var crx_slide_index = 0;
  var crx_slide_timer = null;

  function crx_show_slide(index) {
    if (!crx_slides.length) return;
    crx_slide_index = (index + crx_slides.length) % crx_slides.length;
    for (var i = 0; i < crx_slides.length; i++) {
      crx_slides[i].classList.toggle('crx_is_on', i === crx_slide_index);
    }
    for (var j = 0; j < crx_dots.length; j++) {
      crx_dots[j].classList.toggle('crx_is_on', j === crx_slide_index);
    }
  }

  function crx_start_slides() {
    if (crx_slides.length < 2) return;
    if (crx_slide_timer) clearInterval(crx_slide_timer);
    crx_slide_timer = setInterval(function () {
      crx_show_slide(crx_slide_index + 1);
    }, 5000);
  }

  function crx_init_slides() {
    for (var i = 0; i < crx_dots.length; i++) {
      (function (index) {
        crx_dots[index].addEventListener('click', function () {
          crx_show_slide(index);
          crx_start_slides();
        });
      })(i);
    }
    var crx_stage = document.querySelector('.crx_login_stage');
    if (crx_stage) {
      crx_stage.addEventListener('mouseenter', function () {
        if (crx_slide_timer) clearInterval(crx_slide_timer);
      });
      crx_stage.addEventListener('mouseleave', crx_start_slides);
    }
    crx_start_slides();
  }

  function crx_init_tabs() {
    var crx_tabs = document.querySelectorAll('#crx_login_tabs li');
    var crx_pane_account = document.getElementById('crx_login_pane_account');
    var crx_pane_qr = document.getElementById('crx_login_pane_qr');
    for (var i = 0; i < crx_tabs.length; i++) {
      (function (tab) {
        tab.addEventListener('click', function () {
          var pane = tab.getAttribute('data-pane');
          for (var j = 0; j < crx_tabs.length; j++) {
            crx_tabs[j].classList.toggle('crx_is_on', crx_tabs[j] === tab);
          }
          if (crx_pane_account) crx_pane_account.hidden = pane !== 'account';
          if (crx_pane_qr) crx_pane_qr.hidden = pane !== 'qr';
        });
      })(crx_tabs[i]);
    }
  }

  /* ============ 提示与跳转 ============ */
  function crx_show_error(message) {
    if (!crx_error_box || !crx_error_text) return;
    crx_error_text.textContent = message || '操作失败，请稍后重试';
    crx_error_box.classList.add('crx_show');
  }

  function crx_hide_error() {
    if (crx_error_box) crx_error_box.classList.remove('crx_show');
  }

  // 只允许站内相对地址，拒绝 http://、https://、// 及带协议的地址
  function crx_redirect_target() {
    var raw = crx_util.query('redirect');
    if (!raw) return 'index.html';
    var target = raw;
    try { target = decodeURIComponent(raw); } catch (e) { target = raw; }
    if (/^(?:[a-z][a-z0-9+.-]*:|\/\/)/i.test(target)) return 'index.html';
    return target;
  }

  /* ============ 验证码 ============ */
  function crx_start_cooldown() {
    if (!crx_refresh_btn) return;
    if (crx_cooldown_timer) clearInterval(crx_cooldown_timer);
    var crx_left = 5;
    crx_refresh_btn.disabled = true;
    crx_refresh_btn.textContent = crx_left + 's';
    crx_cooldown_timer = setInterval(function () {
      crx_left -= 1;
      if (crx_left <= 0) {
        clearInterval(crx_cooldown_timer);
        crx_cooldown_timer = null;
        crx_refresh_btn.disabled = false;
        crx_refresh_btn.innerHTML = '<i class="crx_icon crx_icon_refresh"></i>';
        return;
      }
      crx_refresh_btn.textContent = crx_left + 's';
    }, 1000);
  }

  function crx_load_captcha(is_user_action) {
    if (!crx_captcha_box) return;
    crx_captcha_box.innerHTML = '<span class="crx_auth_captcha_loading">加载中…</span>';

    CrxApi.captcha().then(function (data) {
      crx_captcha_key = data.key || '';
      crx_captcha_box.innerHTML = data.svg || '';
      if (is_user_action) {
        crx_start_cooldown();
      } else if (crx_refresh_btn) {
        if (crx_cooldown_timer) {
          clearInterval(crx_cooldown_timer);
          crx_cooldown_timer = null;
        }
        crx_refresh_btn.disabled = false;
        crx_refresh_btn.innerHTML = '<i class="crx_icon crx_icon_refresh"></i>';
      }
    }).catch(function (err) {
      console.error('[登录] 验证码加载失败', err);
      crx_captcha_box.innerHTML = '<span class="crx_auth_captcha_loading">加载失败</span>';
      if (crx_refresh_btn) crx_refresh_btn.disabled = false;
      crx_show_error('验证码加载失败，请点击刷新重试');
    });
  }

  function crx_try_refresh_captcha() {
    if (crx_refresh_btn && crx_refresh_btn.disabled) return;
    if (crx_refresh_btn) crx_refresh_btn.disabled = true;
    crx_load_captcha(true);
  }

  /* ============ 登录提交 ============ */
  function crx_submit(event) {
    event.preventDefault();
    crx_hide_error();

    var crx_username = crx_username_input ? crx_username_input.value.trim() : '';
    var crx_password = crx_password_input ? crx_password_input.value : '';
    var crx_code = crx_captcha_input ? crx_captcha_input.value.trim().toUpperCase() : '';

    if (!crx_username) {
      crx_show_error('请输入用户名');
      if (crx_username_input) crx_username_input.focus();
      return;
    }
    if (!crx_password) {
      crx_show_error('请输入密码');
      if (crx_password_input) crx_password_input.focus();
      return;
    }
    if (!crx_code) {
      crx_show_error('请输入图形验证码');
      if (crx_captcha_input) crx_captcha_input.focus();
      return;
    }
    if (!crx_captcha_key) {
      crx_show_error('验证码尚未加载成功，请点击刷新');
      return;
    }

    if (crx_submit_btn) {
      crx_submit_btn.disabled = true;
      crx_submit_btn.classList.add('crx_btn_loading');
      crx_submit_btn.textContent = '登录中…';
    }

    CrxApi.login({
      username: crx_username,
      password: crx_password,
      captchaKey: crx_captcha_key,
      captchaCode: crx_code
    }).then(function (data) {
      window.CrxCommon.toast('登录成功', 'success');
      console.log('[登录] 登录成功', data && data.user);
      setTimeout(function () {
        location.href = crx_redirect_target();
      }, 600);
    }).catch(function (err) {
      console.error('[登录] 登录失败', err);
      crx_show_error(err.message || '登录失败，请稍后重试');
      if (crx_captcha_input) crx_captcha_input.value = '';
      crx_load_captcha(false);
      if (crx_submit_btn) {
        crx_submit_btn.disabled = false;
        crx_submit_btn.classList.remove('crx_btn_loading');
        crx_submit_btn.textContent = '立即登录';
      }
    });
  }

  /* ============ 初始化 ============ */
  function crx_init() {
    // 已登录：提示后跳转
    if (CrxApi.getToken()) {
      window.CrxCommon.toast('你已登录，正在跳转…', 'success');
      setTimeout(function () {
        location.replace(crx_redirect_target());
      }, 1000);
      return;
    }

    crx_load_captcha(false);
    crx_init_slides();
    crx_init_tabs();

    if (crx_captcha_box) crx_captcha_box.addEventListener('click', crx_try_refresh_captcha);
    if (crx_refresh_btn) crx_refresh_btn.addEventListener('click', crx_try_refresh_captcha);
    if (crx_captcha_input) {
      crx_captcha_input.addEventListener('input', function () {
        this.value = this.value.toUpperCase();
      });
    }
    if (crx_form) crx_form.addEventListener('submit', crx_submit);
  }

  crx_init();
})();
