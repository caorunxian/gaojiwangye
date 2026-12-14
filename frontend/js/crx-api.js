/*
  姓名：【caorunxian】 | 学号：【24001010213】 |
  时间：2026-12-03 | 大模型：DeepSeek-V4.1-Flash

  统一接口封装：fetch + JWT + 统一响应解析
  依赖：无（原生 ES6+）
  用法：CrxApi.trainList({ from: '大连北', to: '沈阳' }).then(function (data) { ... });
*/

(function (global) {
  'use strict';

  var CRX_API_BASE = '/api';
  var CRX_TOKEN_KEY = 'crx_token';

  function crx_get_token() {
    try { return localStorage.getItem(CRX_TOKEN_KEY) || ''; } catch (e) { return ''; }
  }

  function crx_set_token(token) {
    try { localStorage.setItem(CRX_TOKEN_KEY, token); } catch (e) { /* 忽略隐私模式异常 */ }
  }

  function crx_clear_token() {
    try { localStorage.removeItem(CRX_TOKEN_KEY); } catch (e) { /* 忽略 */ }
  }

  // 把对象拼成查询字符串，自动忽略空值
  function crx_query(params) {
    if (!params) return '';
    var parts = [];
    Object.keys(params).forEach(function (key) {
      var value = params[key];
      if (value === undefined || value === null || value === '') return;
      parts.push(encodeURIComponent(key) + '=' + encodeURIComponent(value));
    });
    return parts.length ? '?' + parts.join('&') : '';
  }

  /**
   * 发起请求并解析统一响应 { code, message, data }
   * @param {string} path 以 / 开头的接口路径
   * @param {object} options { method, params, body, auth, redirectOn401 }
   */
  function crx_request(path, options) {
    var opt = options || {};
    var url = CRX_API_BASE + path + crx_query(opt.params);
    var headers = { 'Content-Type': 'application/json' };
    var token = crx_get_token();
    if (token) headers.Authorization = 'Bearer ' + token;

    var init = { method: opt.method || 'GET', headers: headers };
    if (opt.body !== undefined) init.body = JSON.stringify(opt.body);

    return fetch(url, init)
      .then(function (res) {
        return res.json().catch(function () {
          throw new Error('服务器返回格式异常');
        }).then(function (json) {
          if (json.code === 0) {
            console.log('[API] ' + init.method + ' ' + url, json.data);
            return json.data;
          }
          var err = new Error(json.message || '请求失败');
          err.code = json.code;
          err.data = json.data;
          console.error('[API] ' + init.method + ' ' + url, json.code, json.message);
          if (json.code === 401 && opt.redirectOn401 !== false) {
            crx_clear_token();
            var back = encodeURIComponent(location.pathname + location.search);
            var crx_login_path = location.pathname.indexOf('/admin/') >= 0 ? '../login.html' : 'login.html';
            location.href = crx_login_path + '?redirect=' + back;
          }
          throw err;
        });
      })
      .catch(function (err) {
        if (err && err.code !== undefined) throw err;
        console.error('[API] 网络异常：' + init.method + ' ' + url, err);
        var netErr = new Error('网络异常，请检查后端服务是否启动');
        netErr.code = -1;
        throw netErr;
      });
  }

  var CrxApi = {
    // ========== 基础 ==========
    request: crx_request,
    getToken: crx_get_token,
    setToken: crx_set_token,
    clearToken: crx_clear_token,

    health: function () {
      return crx_request('/health');
    },

    // ========== 车次与站点 ==========
    trainList: function (params) {
      return crx_request('/trains/list', { params: params });
    },
    trainDetail: function (id, extra) {
      var params = { id: id };
      if (extra) {
        if (extra.from) params.from = extra.from;
        if (extra.to) params.to = extra.to;
        if (extra.date) params.date = extra.date;
      }
      return crx_request('/trains/detail', { params: params });
    },
    trainSearch: function (kw) {
      return crx_request('/trains/search', { params: { kw: kw } });
    },
    trainHot: function () {
      return crx_request('/trains/hot');
    },
    stationList: function (kw) {
      return crx_request('/stations/list', { params: { kw: kw } });
    },

    // ========== 用户 ==========
    captcha: function () {
      return crx_request('/user/captcha');
    },
    register: function (body) {
      return crx_request('/user/register', { method: 'POST', body: body });
    },
    login: function (body) {
      return crx_request('/user/login', { method: 'POST', body: body }).then(function (data) {
        if (data && data.token) crx_set_token(data.token);
        return data;
      });
    },
    logout: function () {
      crx_clear_token();
    },
    profile: function () {
      return crx_request('/user/profile');
    },

    // ========== 订单 ==========
    orderList: function (params) {
      return crx_request('/orders/list', { params: params });
    },
    orderCreate: function (body) {
      return crx_request('/orders', { method: 'POST', body: body });
    },
    orderCancel: function (id) {
      return crx_request('/orders/' + id + '/cancel', { method: 'PUT' });
    },

    // ========== 中转与 AI ==========
    transferPlan: function (params) {
      return crx_request('/transfer/plan', { params: params });
    },
    aiParse: function (text) {
      return crx_request('/ai/parse', { method: 'POST', body: { text: text } });
    },
    aiExplain: function (plans) {
      return crx_request('/ai/explain', { method: 'POST', body: { plans: plans } });
    },
    planAdvice: function (params) {
      return crx_request('/plan/advice', { params: params });
    },
    planCalendar: function (params) {
      return crx_request('/plan/calendar', { params: params });
    },
    watchSubscribe: function (body) {
      return crx_request('/watch', { method: 'POST', body: body });
    },

    // ========== 后台管理（需管理员 token） ==========
    admin: {
      trains: function (params) { return crx_request('/admin/trains', { params: params }); },
      saveTrain: function (body) { return crx_request('/admin/trains', { method: 'POST', body: body }); },
      deleteTrain: function (id) { return crx_request('/admin/trains/' + id, { method: 'DELETE' }); },
      orders: function (params) { return crx_request('/admin/orders', { params: params }); },
      createOrder: function (body) { return crx_request('/admin/orders', { method: 'POST', body: body }); },
      updateOrder: function (id, body) { return crx_request('/admin/orders/' + id, { method: 'PUT', body: body }); },
      deleteOrder: function (id) { return crx_request('/admin/orders/' + id, { method: 'DELETE' }); },
      users: function (params) { return crx_request('/admin/users', { params: params }); },
      saveUser: function (body) { return crx_request('/admin/users', { method: 'POST', body: body }); },
      deleteUser: function (id) { return crx_request('/admin/users/' + id, { method: 'DELETE' }); },
      notices: function (params) { return crx_request('/admin/notices', { params: params }); },
      saveNotice: function (body) { return crx_request('/admin/notices', { method: 'POST', body: body }); },
      deleteNotice: function (id) { return crx_request('/admin/notices/' + id, { method: 'DELETE' }); },
      statOverview: function () { return crx_request('/admin/stat/overview'); },
      statTrend: function () { return crx_request('/admin/stat/trend'); }
    }
  };

  global.CrxApi = CrxApi;
})(window);
