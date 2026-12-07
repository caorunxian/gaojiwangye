/*
  姓名：【caorunxian】 | 学号：【24001010213】 |
  时间：2026-12-07 | 大模型：DeepSeek-V4.1-Flash

  注册页脚本：图形验证码刷新与冷却、表单校验、注册后自动登录
  依赖：crx-api.js、crx-common.js（需先引入）
*/
(function () {
  'use strict';

  var crx_form = document.getElementById('crx_register_form');
  var crx_username_input = document.getElementById('crx_register_username');
  var crx_nickname_input = document.getElementById('crx_register_nickname');
  var crx_password_input = document.getElementById('crx_register_password');
  var crx_password2_input = document.getElementById('crx_register_password2');
  var crx_captcha_input = document.getElementById('crx_register_captcha_code');
  var crx_captcha_box = document.getElementById('crx_register_captcha');
  var crx_refresh_btn = document.getElementById('crx_register_captcha_refresh');
  var crx_submit_btn = document.getElementById('crx_register_submit');
  var crx_error_box = document.getElementById('crx_register_error');
  var crx_error_text = document.getElementById('crx_register_error_text');

  var crx_captcha_key = '';
  var crx_cooldown_timer = null;

  /* ============ 提示 ============ */
  function crx_show_error(message) {
    if (!crx_error_box || !crx_error_text) return;
    crx_error_text.textContent = message || '操作失败，请稍后重试';
    crx_error_box.classList.add('crx_show');
  }

  function crx_hide_error() {
    if (crx_error_box) crx_error_box.classList.remove('crx_show');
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
      console.error('[注册] 验证码加载失败', err);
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

  /* ============ 注册提交 ============ */
  function crx_submit(event) {
    event.preventDefault();
    crx_hide_error();

    var crx_username = crx_username_input ? crx_username_input.value.trim() : '';
    var crx_nickname = crx_nickname_input ? crx_nickname_input.value.trim() : '';
    var crx_password = crx_password_input ? crx_password_input.value : '';
    var crx_password2 = crx_password2_input ? crx_password2_input.value : '';
    var crx_code = crx_captcha_input ? crx_captcha_input.value.trim().toUpperCase() : '';

    if (!/^[a-zA-Z0-9_]{3,20}$/.test(crx_username)) {
      crx_show_error('用户名需为 3-20 位字母、数字或下划线');
      if (crx_username_input) crx_username_input.focus();
      return;
    }
    if (crx_password.length < 6) {
      crx_show_error('密码至少 6 位');
      if (crx_password_input) crx_password_input.focus();
      return;
    }
    if (crx_password !== crx_password2) {
      crx_show_error('两次输入的密码不一致');
      if (crx_password2_input) crx_password2_input.focus();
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
      crx_submit_btn.textContent = '注册中…';
    }

    CrxApi.register({
      username: crx_username,
      password: crx_password,
      nickname: crx_nickname,
      captchaKey: crx_captcha_key,
      captchaCode: crx_code
    }).then(function (data) {
      if (data && data.token) CrxApi.setToken(data.token);
      window.CrxCommon.toast('注册成功', 'success');
      console.log('[注册] 注册成功', data && data.user);
      setTimeout(function () {
        location.href = 'index.html';
      }, 600);
    }).catch(function (err) {
      console.error('[注册] 注册失败', err);
      crx_show_error(err.message || '注册失败，请稍后重试');
      if (crx_captcha_input) crx_captcha_input.value = '';
      crx_load_captcha(false);
      if (crx_submit_btn) {
        crx_submit_btn.disabled = false;
        crx_submit_btn.classList.remove('crx_btn_loading');
        crx_submit_btn.textContent = '注 册';
      }
    });
  }

  /* ============ 初始化 ============ */
  function crx_init() {
    crx_load_captcha(false);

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
