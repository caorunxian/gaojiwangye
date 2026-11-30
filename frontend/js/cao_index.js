/**
 * 姓名：【caorunxian】 | 学号：【24001010213】 |
 * 时间：2026-11-30 | 大模型：GLM
 */
// 首页脚本：canvas 粒子背景动画 + 服务器健康检查（结果输出到控制台）
(function () {
  /* ========== canvas 背景动画（漂浮粒子 + 连线） ========== */
  var cao_canvas = document.getElementById('cao_canvas');
  var cao_ctx = cao_canvas.getContext('2d');
  var cao_particles = [];
  var CAO_PARTICLE_COUNT = 60;

  function cao_resize_canvas() {
    cao_canvas.width = window.innerWidth;
    cao_canvas.height = window.innerHeight;
  }

  function cao_init_particles() {
    cao_particles = [];
    for (var cao_i = 0; cao_i < CAO_PARTICLE_COUNT; cao_i++) {
      cao_particles.push({
        cao_x: Math.random() * cao_canvas.width,
        cao_y: Math.random() * cao_canvas.height,
        cao_vx: (Math.random() - 0.5) * 0.6,
        cao_vy: (Math.random() - 0.5) * 0.6,
        cao_r: Math.random() * 2 + 1
      });
    }
  }

  function cao_draw_particles() {
    cao_ctx.clearRect(0, 0, cao_canvas.width, cao_canvas.height);
    var cao_i, cao_j, cao_p, cao_q, cao_dist;

    for (cao_i = 0; cao_i < cao_particles.length; cao_i++) {
      cao_p = cao_particles[cao_i];
      cao_p.cao_x += cao_p.cao_vx;
      cao_p.cao_y += cao_p.cao_vy;
      if (cao_p.cao_x < 0 || cao_p.cao_x > cao_canvas.width) cao_p.cao_vx = -cao_p.cao_vx;
      if (cao_p.cao_y < 0 || cao_p.cao_y > cao_canvas.height) cao_p.cao_vy = -cao_p.cao_vy;

      cao_ctx.beginPath();
      cao_ctx.arc(cao_p.cao_x, cao_p.cao_y, cao_p.cao_r, 0, Math.PI * 2);
      cao_ctx.fillStyle = 'rgba(255, 255, 255, 0.7)';
      cao_ctx.fill();
    }

    // 相邻粒子连线
    for (cao_i = 0; cao_i < cao_particles.length; cao_i++) {
      for (cao_j = cao_i + 1; cao_j < cao_particles.length; cao_j++) {
        cao_p = cao_particles[cao_i];
        cao_q = cao_particles[cao_j];
        cao_dist = Math.sqrt(Math.pow(cao_p.cao_x - cao_q.cao_x, 2) + Math.pow(cao_p.cao_y - cao_q.cao_y, 2));
        if (cao_dist < 130) {
          cao_ctx.beginPath();
          cao_ctx.moveTo(cao_p.cao_x, cao_p.cao_y);
          cao_ctx.lineTo(cao_q.cao_x, cao_q.cao_y);
          cao_ctx.strokeStyle = 'rgba(255, 255, 255, ' + (0.35 * (1 - cao_dist / 130)) + ')';
          cao_ctx.lineWidth = 1;
          cao_ctx.stroke();
        }
      }
    }
    requestAnimationFrame(cao_draw_particles);
  }

  window.addEventListener('resize', function () {
    cao_resize_canvas();
    cao_init_particles();
  });

  cao_resize_canvas();
  cao_init_particles();
  cao_draw_particles();

  /* ========== 服务器健康检查 ========== */
  var cao_status_el = document.getElementById('cao_server_status');
  fetch('/api/health')
    .then(function (res) { return res.json(); })
    .then(function (cao_data) {
      console.log('服务器返回：', cao_data);
      if (cao_data.code === 0) {
        cao_status_el.textContent = '服务器连接正常 ✔';
      } else {
        cao_status_el.textContent = '服务器异常：' + cao_data.msg;
      }
    })
    .catch(function (cao_err) {
      console.error('请求失败：', cao_err);
      cao_status_el.textContent = '无法连接服务器';
    });
})();
