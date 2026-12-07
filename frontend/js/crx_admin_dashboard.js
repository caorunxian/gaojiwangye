/*
  姓名：【caorunxian】 | 学号：【24001010213】 |
  时间：2026-12-07 | 大模型：DeepSeek-V4.1-Flash

  后台仪表盘：汇总卡片 + 三张 ECharts 图表（近 7 天订单 / 热门线路 / 席别占比）
  依赖：echarts.min.js、crx-api.js、crx-common.js、crx_admin.js（需按顺序引入）
*/
(function () {
  'use strict';

  var crx_util = window.CrxCommon.util;
  var crx_chart_instances = {};

  var crx_el_orders = document.getElementById('crx_stat_orders');
  var crx_el_amount = document.getElementById('crx_stat_amount');
  var crx_el_trains = document.getElementById('crx_stat_trains');
  var crx_refresh_btn = document.getElementById('crx_dash_refresh');

  /* ============ 卡片加载态 ============ */
  function crx_set_card(crx_el, crx_text) {
    if (!crx_el) return;
    crx_el.textContent = crx_text;
    crx_el.classList.remove('crx_admin_value_loading');
  }

  function crx_set_card_loading(crx_el) {
    if (!crx_el) return;
    crx_el.textContent = '加载中…';
    crx_el.classList.add('crx_admin_value_loading');
  }

  /* ============ 图表容器 ============ */
  function crx_reset_chart(crx_id) {
    if (crx_chart_instances[crx_id]) {
      crx_chart_instances[crx_id].dispose();
      delete crx_chart_instances[crx_id];
    }
    var crx_box = document.getElementById(crx_id);
    if (crx_box) crx_box.innerHTML = '';
    return crx_box;
  }

  function crx_render_chart(crx_id, crx_option, crx_has_data) {
    var crx_box = crx_reset_chart(crx_id);
    if (!crx_box) return;
    if (!crx_has_data) {
      crx_box.innerHTML = '<div class="crx_chart_empty">暂无数据</div>';
      return;
    }
    var crx_instance = window.echarts.init(crx_box);
    crx_instance.setOption(crx_option);
    crx_chart_instances[crx_id] = crx_instance;
  }

  function crx_show_chart_loading(crx_id) {
    var crx_box = crx_reset_chart(crx_id);
    if (!crx_box) return;
    crx_box.innerHTML = '<div class="crx_chart_loading">图表加载中…</div>';
  }

  function crx_fail_chart(crx_id) {
    var crx_box = crx_reset_chart(crx_id);
    if (!crx_box) return;
    crx_box.innerHTML = '<div class="crx_chart_empty crx_chart_error">加载失败</div>';
  }

  /* ============ 图表配置 ============ */
  function crx_line_option(crx_data) {
    var crx_dates = crx_data.dates || [];
    return {
      tooltip: { trigger: 'axis' },
      grid: { left: 12, right: 20, top: 26, bottom: 8, containLabel: true },
      xAxis: {
        type: 'category',
        boundaryGap: false,
        data: crx_dates.map(function (crx_d) { return String(crx_d).slice(5); }),
        axisLine: { lineStyle: { color: '#dbe2ee' } },
        axisTick: { show: false },
        axisLabel: { color: '#8a97ab' }
      },
      yAxis: {
        type: 'value',
        minInterval: 1,
        splitLine: { lineStyle: { color: '#eef2f8' } },
        axisLabel: { color: '#8a97ab' }
      },
      series: [{
        name: '订单数',
        type: 'line',
        smooth: true,
        symbol: 'circle',
        symbolSize: 6,
        data: crx_data.counts || [],
        itemStyle: { color: '#2673d9' },
        lineStyle: { width: 2.5, color: '#2673d9' },
        areaStyle: {
          color: new window.echarts.graphic.LinearGradient(0, 0, 0, 1, [
            { offset: 0, color: 'rgba(38,115,217,0.24)' },
            { offset: 1, color: 'rgba(38,115,217,0.02)' }
          ])
        }
      }]
    };
  }

  function crx_bar_option(crx_routes) {
    return {
      tooltip: { trigger: 'axis', axisPointer: { type: 'shadow' } },
      grid: { left: 12, right: 20, top: 30, bottom: 8, containLabel: true },
      xAxis: {
        type: 'category',
        data: crx_routes.map(function (crx_r) { return crx_r.route; }),
        axisLine: { lineStyle: { color: '#dbe2ee' } },
        axisTick: { show: false },
        axisLabel: { color: '#8a97ab', interval: 0, width: 96, overflow: 'truncate' }
      },
      yAxis: {
        type: 'value',
        minInterval: 1,
        splitLine: { lineStyle: { color: '#eef2f8' } },
        axisLabel: { color: '#8a97ab' }
      },
      series: [{
        name: '订单数',
        type: 'bar',
        barWidth: 30,
        data: crx_routes.map(function (crx_r) { return crx_r.count; }),
        itemStyle: { color: '#2673d9', borderRadius: [4, 4, 0, 0] },
        label: { show: true, position: 'top', color: '#5f6d82' }
      }]
    };
  }

  function crx_pie_option(crx_seats) {
    return {
      color: ['#2673d9', '#ff7a1a', '#22a06b', '#f0a020', '#8e9db3'],
      tooltip: { trigger: 'item', formatter: '{b}<br/>{c} 单（{d}%）' },
      legend: {
        bottom: 0,
        icon: 'circle',
        itemWidth: 8,
        itemHeight: 8,
        textStyle: { color: '#5f6d82', fontSize: 12 }
      },
      series: [{
        name: '席别占比',
        type: 'pie',
        radius: ['42%', '66%'],
        center: ['50%', '46%'],
        itemStyle: { borderColor: '#ffffff', borderWidth: 2 },
        label: { color: '#5f6d82', formatter: '{b}\n{d}%' },
        data: crx_seats.map(function (crx_s) {
          return { name: crx_s.name, value: crx_s.value };
        })
      }]
    };
  }

  /* ============ 数据加载 ============ */
  function crx_load_dashboard() {
    crx_set_card_loading(crx_el_orders);
    crx_set_card_loading(crx_el_amount);
    crx_set_card_loading(crx_el_trains);
    crx_show_chart_loading('crx_chart_trend');
    crx_show_chart_loading('crx_chart_routes');
    crx_show_chart_loading('crx_chart_seats');

    Promise.all([CrxApi.admin.statOverview(), CrxApi.admin.statTrend()]).then(function (crx_res) {
      var crx_overview = crx_res[0] || {};
      var crx_trend = crx_res[1] || {};
      console.log('[仪表盘] 汇总数据', crx_overview);
      console.log('[仪表盘] 趋势数据', crx_trend);

      crx_set_card(crx_el_orders, String(crx_overview.todayOrders || 0));
      crx_set_card(crx_el_amount, crx_util.money(crx_overview.todayAmount || 0));
      crx_set_card(crx_el_trains, String(crx_overview.onSaleTrains || 0));

      var crx_dates = crx_trend.dates || [];
      var crx_counts = crx_trend.counts || [];
      var crx_has_counts = crx_counts.some(function (crx_c) { return Number(crx_c) > 0; });
      crx_render_chart('crx_chart_trend', crx_line_option(crx_trend), crx_dates.length > 0 && crx_has_counts);

      var crx_routes = crx_trend.routes || [];
      crx_render_chart('crx_chart_routes', crx_bar_option(crx_routes), crx_routes.length > 0);

      var crx_seats = crx_trend.seats || [];
      crx_render_chart('crx_chart_seats', crx_pie_option(crx_seats), crx_seats.length > 0);
    }).catch(function (crx_err) {
      console.error('[仪表盘] 数据加载失败', crx_err);
      window.CrxCommon.toast((crx_err && crx_err.message) || '数据加载失败', 'error');
      crx_set_card(crx_el_orders, '--');
      crx_set_card(crx_el_amount, '--');
      crx_set_card(crx_el_trains, '--');
      crx_fail_chart('crx_chart_trend');
      crx_fail_chart('crx_chart_routes');
      crx_fail_chart('crx_chart_seats');
    });
  }

  /* ============ 事件 ============ */
  if (crx_refresh_btn) {
    crx_refresh_btn.addEventListener('click', crx_load_dashboard);
  }

  window.addEventListener('resize', function () {
    Object.keys(crx_chart_instances).forEach(function (crx_id) {
      if (crx_chart_instances[crx_id]) crx_chart_instances[crx_id].resize();
    });
  });

  /* ============ 初始化 ============ */
  CrxAdmin.init(function (crx_user) {
    console.log('[仪表盘] 管理员已就绪', crx_user && crx_user.username);
    crx_load_dashboard();
  });
})();
