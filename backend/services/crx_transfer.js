/**
 * 姓名：【caorunxian】 | 学号：【24001010213】 |
 * 时间：2026-12-03 | 大模型：DeepSeek-V4.1-Flash
 */
// 中转换乘算法：图建模 + Dijkstra 下界 + 站序枚举 + 时间窗匹配
const crx_db = require('../config/crx_db');
const { crx_to_minutes, crx_to_hhmm } = require('../utils/crx_response');
const { crx_date_factor, crx_route_key } = require('../utils/crx_price');

const CRX_MIN_TRANSFER = 20;
// 单人单次换乘等待上限（人性化：避免出现等 8 小时的中转方案）
const CRX_MAX_WAIT = 180;
// 路径最多 4 个站节点（3 段行程、2 次换乘）
const CRX_MAX_LEGS = 4;

// 站名容错：去空格、去末尾“站”，支持城市名与前缀匹配
function crx_normalize_station_name(value) {
  return String(value || '').trim().replace(/\s+/g, '').replace(/站$/, '');
}

function crx_station_edge_score(graph, id) {
  let score = 0;
  Object.keys(graph.edges).forEach(function (key) {
    const parts = key.split('_');
    if (Number(parts[0]) === id || Number(parts[1]) === id) score += graph.edges[key].length;
  });
  return score;
}

function crx_resolve_station_id(graph, rawName) {
  const name = crx_normalize_station_name(rawName);
  if (!name) return null;
  // 输入城市名时优先选择该城市有车次的车站（如“北京”->北京南）
  const cityRows = crx_db.prepare('SELECT id FROM crx_station WHERE city = ?').all(name);
  if (cityRows.length) {
    let bestId = null;
    let bestScore = 0;
    cityRows.forEach(function (row) {
      const score = crx_station_edge_score(graph, row.id);
      if (score > bestScore) {
        bestScore = score;
        bestId = row.id;
      }
    });
    if (bestId) return bestId;
  }
  if (graph.nameMap[name]) return graph.nameMap[name];
  const byName = crx_db.prepare(
    'SELECT id FROM crx_station WHERE station_name = ? ORDER BY is_hot DESC, id ASC LIMIT 1'
  ).get(name + '站');
  if (byName) return byName.id;
  const byCity = crx_db.prepare(
    'SELECT id FROM crx_station WHERE city = ? ORDER BY is_hot DESC, id ASC LIMIT 1'
  ).get(name);
  if (byCity) return byCity.id;
  const byPrefix = crx_db.prepare(
    "SELECT id FROM crx_station WHERE station_name LIKE ? ORDER BY is_hot DESC, LENGTH(station_name) ASC LIMIT 1"
  ).get(name + '%');
  if (byPrefix) return byPrefix.id;
  return null;
}

function crx_build_graph() {
  const stations = crx_db.prepare('SELECT id, station_name FROM crx_station').all();
  const trains = crx_db.prepare('SELECT id, train_no, train_type, price_second, price_first FROM crx_train WHERE sale_status = 1').all();
  const trainMap = {};
  trains.forEach(function (t) { trainMap[t.id] = t; });

  const stops = crx_db.prepare(
    'SELECT train_id, station_id, stop_order, arrive_time, depart_time, stay_min FROM crx_train_stop ORDER BY train_id, stop_order'
  ).all();
  const byTrain = {};
  stops.forEach(function (s) {
    if (!byTrain[s.train_id]) byTrain[s.train_id] = [];
    byTrain[s.train_id].push(s);
  });

  const nameMap = {};
  stations.forEach(function (s) { nameMap[s.station_name] = s.id; });

  // 边：同一车次任一经停站对（i < j）均可直达，按跨过的站数折算票价
  const edges = {};
  const adjacency = {};
  Object.keys(byTrain).forEach(function (tid) {
    const list = byTrain[tid];
    const train = trainMap[Number(tid)];
    if (!train || list.length < 2) return;

    // 把 HH:mm 展开为从首站发车起算的绝对分钟，正确处理跨天
    const absArrive = [];
    const absDepart = [];
    absDepart[0] = crx_to_minutes(list[0].depart_time);
    absArrive[0] = absDepart[0];
    for (let k = 1; k < list.length; k++) {
      let seg = crx_to_minutes(list[k].arrive_time) - absDepart[k - 1];
      if (seg <= 0) seg += 1440;
      absArrive[k] = absDepart[k - 1] + seg;
      absDepart[k] = absArrive[k] + (list[k].stay_min || 0);
    }

    const totalLegs = list.length - 1;
    for (let i = 0; i < list.length - 1; i++) {
      for (let j = i + 1; j < list.length; j++) {
        const a = list[i];
        const b = list[j];
        const depart = absDepart[i];
        const arrive = absArrive[j];
        const ratio = (j - i) / totalLegs;
        const key = a.station_id + '_' + b.station_id;
        if (!edges[key]) edges[key] = [];
        edges[key].push({
          trainId: train.id,
          trainNo: train.train_no,
          trainType: train.train_type,
          fromId: a.station_id,
          toId: b.station_id,
          depart: depart,
          arrive: arrive,
          duration: arrive - depart,
          priceSecond: Math.round(train.price_second * ratio * 2) / 2,
          priceFirst: Math.round(train.price_first * ratio * 2) / 2
        });
        if (!adjacency[a.station_id]) adjacency[a.station_id] = [];
        if (!adjacency[a.station_id].some(function (x) { return x.to === b.station_id; })) {
          adjacency[a.station_id].push({ to: b.station_id, weight: arrive - depart + 30 });
        }
      }
    }
  });

  return { nameMap: nameMap, edges: edges, adjacency: adjacency };
}

// 图构建结果缓存 60 秒，避免每次请求重复查询与建图
let crx_graph_cache = null;
let crx_graph_time = 0;
function crx_get_graph() {
  const now = Date.now();
  if (!crx_graph_cache || now - crx_graph_time > 60000) {
    crx_graph_cache = crx_build_graph();
    crx_graph_time = now;
  }
  return crx_graph_cache;
}

function crx_dijkstra(adjacency, start, end) {
  const dist = {};
  const visited = {};
  dist[start] = 0;
  while (true) {
    let u = null;
    let best = Infinity;
    Object.keys(dist).forEach(function (k) {
      if (!visited[k] && dist[k] < best) { best = dist[k]; u = Number(k); }
    });
    if (u === null) break;
    if (u === end) return best;
    visited[u] = true;
    (adjacency[u] || []).forEach(function (e) {
      const nd = dist[u] + e.weight;
      if (dist[e.to] === undefined || nd < dist[e.to]) dist[e.to] = nd;
    });
  }
  return null;
}

function crx_enum_paths(adjacency, start, end, lower) {
  const paths = [];
  const limit = lower === null ? Infinity : lower * 2 + 180;
  function dfs(node, path, weight, visited) {
    if (paths.length > 3000) return;
    if (node === end) { paths.push(path.slice()); return; }
    if (path.length >= CRX_MAX_LEGS) return;
    (adjacency[node] || []).forEach(function (e) {
      if (visited[e.to]) return;
      if (weight + e.weight > limit) return;
      visited[e.to] = true;
      path.push(e.to);
      dfs(e.to, path, weight + e.weight, visited);
      path.pop();
      visited[e.to] = false;
    });
  }
  dfs(start, [start], 0, {});
  return paths;
}

function crx_next_departure(baseDepart, minTime) {
  let d = baseDepart;
  while (d < minTime) d += 1440;
  return d;
}

const crx_station_name_cache = {};
function crx_station_name(id) {
  if (crx_station_name_cache[id] === undefined) {
    const row = crx_db.prepare('SELECT station_name FROM crx_station WHERE id = ?').get(id);
    crx_station_name_cache[id] = row ? row.station_name : '';
  }
  return crx_station_name_cache[id];
}

function crx_match_path(edges, stationPath) {
  const legs = [];
  let cursor = 0;
  let price = 0;
  let wait = 0;
  for (let i = 0; i < stationPath.length - 1; i++) {
    const key = stationPath[i] + '_' + stationPath[i + 1];
    const candidates = (edges[key] || []).slice().sort(function (a, b) { return a.depart - b.depart; });
    if (!candidates.length) return null;
    const minTime = i === 0 ? 0 : cursor + CRX_MIN_TRANSFER;
    let chosen = null;
    let bestDepart = Infinity;
    candidates.forEach(function (c) {
      const d = crx_next_departure(c.depart, minTime);
      if (d < bestDepart) { bestDepart = d; chosen = c; }
    });
    const departAbs = bestDepart;
    const arriveAbs = departAbs + chosen.duration;
    if (i > 0) {
      const gap = departAbs - cursor;
      // 换乘等待过长（> 3 小时）的方案不推荐
      if (gap > CRX_MAX_WAIT) return null;
      wait += gap;
    }
    cursor = arriveAbs;
    price += chosen.priceSecond;
    legs.push({
      trainId: chosen.trainId,
      trainNo: chosen.trainNo,
      trainType: chosen.trainType,
      departTime: crx_to_hhmm(departAbs),
      arriveTime: crx_to_hhmm(arriveAbs),
      durationMin: chosen.duration,
      priceSecond: chosen.priceSecond
    });
  }
  if (!legs.length) return null;
  const firstDepart = crx_to_minutes(legs[0].departTime);
  let total = cursor - firstDepart;
  // 跨天修正：以第一段实际绝对发车为基准
  if (total <= 0) total += 1440;
  if (total > 36 * 60) return null;
  return { legs: legs, totalMinutes: total, waitMinutes: wait, price: Math.round(price * 2) / 2 };
}

function crx_plan_transfer(input) {
  const fromName = String(input.from || '').trim();
  const toName = String(input.to || '').trim();
  if (!fromName || !toName) throw { code: 400, message: '请选择出发站与到达站' };
  if (fromName === toName) throw { code: 400, message: '出发站与到达站不能相同' };

  const graph = crx_get_graph();
  const fromId = crx_resolve_station_id(graph, fromName);
  const toId = crx_resolve_station_id(graph, toName);
  if (!fromId) throw { code: 400, message: '未找到出发站「' + fromName + '」，请从下拉联想中选择' };
  if (!toId) throw { code: 400, message: '未找到到达站「' + toName + '」，请从下拉联想中选择' };
  if (fromId === toId) throw { code: 400, message: '出发站与到达站不能相同' };

  const lower = crx_dijkstra(graph.adjacency, fromId, toId);
  if (lower === null) return { plans: [] };

  const paths = crx_enum_paths(graph.adjacency, fromId, toId, lower);
  const plans = [];
  const seen = {};
  paths.forEach(function (p) {
    // 直达路径：同一对站点间可能有多趟车，逐趟输出
    if (p.length === 2) {
      const directKey = p[0] + '_' + p[1];
      (graph.edges[directKey] || []).slice().sort(function (a, b) { return a.depart - b.depart; }).forEach(function (c) {
        if (seen[c.trainNo]) return;
        seen[c.trainNo] = true;
        plans.push({
          legs: [{
            trainId: c.trainId,
            trainNo: c.trainNo,
            trainType: c.trainType,
            departTime: crx_to_hhmm(c.depart),
            arriveTime: crx_to_hhmm(c.arrive),
            durationMin: c.duration,
            priceSecond: c.priceSecond
          }],
          transferCount: 0,
          totalMinutes: c.duration,
          waitMinutes: 0,
          totalPrice: c.priceSecond
        });
      });
      return;
    }

    const matched = crx_match_path(graph.edges, p);
    if (!matched) return;
    const key = matched.legs.map(function (l) { return l.trainNo; }).join('|');
    if (seen[key]) return;
    seen[key] = true;
    const hub = crx_station_name(p[p.length - 2]);
    plans.push({
      legs: matched.legs,
      transferCount: matched.legs.length - 1,
      totalMinutes: matched.totalMinutes,
      waitMinutes: matched.waitMinutes,
      totalPrice: matched.price,
      transferText: matched.legs.length > 1
        ? '经' + hub + '换乘 · 等待 ' + matched.waitMinutes + ' 分钟'
        : ''
    });
  });

  if (!plans.length) return { plans: [] };

  const weights = input.weights || {};
  let wt = Number(weights.time), wp = Number(weights.price), wc = Number(weights.transfer);
  if (!isFinite(wt) || wt < 0) wt = 0.5;
  if (!isFinite(wp) || wp < 0) wp = 0.3;
  if (!isFinite(wc) || wc < 0) wc = 0.2;
  const sum = wt + wp + wc || 1;
  wt = wt / sum; wp = wp / sum; wc = wc / sum;

  const times = plans.map(function (p) { return p.totalMinutes; });
  const prices = plans.map(function (p) { return p.totalPrice; });
  const trans = plans.map(function (p) { return p.transferCount; });
  const norm = function (v, arr) {
    const min = Math.min.apply(null, arr);
    const max = Math.max.apply(null, arr);
    return max === min ? 0 : (v - min) / (max - min);
  };
  plans.forEach(function (p) {
    p.score = wt * norm(p.totalMinutes, times) + wp * norm(p.totalPrice, prices) + wc * norm(p.transferCount, trans);
  });
  plans.sort(function (a, b) { return a.score - b.score; });

  // 与列表/详情同口径：票价乘日期系数
  const factor = crx_date_factor(crx_route_key(fromName, toName), input.date);
  const datePrice = function (v) { return Math.round(Number(v) * factor * 2) / 2; };
  plans.forEach(function (p) {
    p.totalPrice = datePrice(p.totalPrice);
    (p.legs || []).forEach(function (l) { l.priceSecond = datePrice(l.priceSecond); });
  });

  return {
    from: fromName,
    to: toName,
    lowerBound: lower,
    plans: plans.slice(0, 3).map(function (p) {
      return {
        legs: p.legs,
        transferCount: p.transferCount,
        totalMinutes: p.totalMinutes,
        waitMinutes: p.waitMinutes,
        totalPrice: p.totalPrice,
        transferText: p.transferText || '',
        score: Math.round(p.score * 1000) / 1000
      };
    })
  };
}

module.exports = { crx_plan_transfer: crx_plan_transfer };
