/**
 * 姓名：【caorunxian】 | 学号：【24001010213】 |
 * 时间：2026-12-03 | 大模型：DeepSeek-V4.1-Flash
 */
// AI 行程助手服务：大模型解析 + 规则降级 + 方案解释
require('dotenv').config();
const crx_db = require('../config/crx_db');

const CRX_BASE_URL = process.env.SILICONFLOW_BASE_URL || 'https://api.siliconflow.cn/v1';
const CRX_MODEL = process.env.SILICONFLOW_MODEL || 'Qwen/Qwen2.5-7B-Instruct';
const CRX_API_KEY = process.env.SILICONFLOW_API_KEY || '';

function crx_stations() {
  return crx_db.prepare('SELECT station_name FROM crx_station ORDER BY LENGTH(station_name) DESC').all().map(function (r) { return r.station_name; });
}

function crx_fmt_date(d) {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return y + '-' + m + '-' + day;
}

function crx_find_station(text, names) {
  for (let i = 0; i < names.length; i++) {
    if (text.indexOf(names[i]) >= 0) return names[i];
  }
  return '';
}

function crx_rule_parse(text) {
  const names = crx_stations();
  const intent = {
    intent: 'search_train',
    from: '',
    to: '',
    date: null,
    timeRange: 'all',
    trainType: [],
    passengers: 1,
    prefer: { transfer: 'any', weight: { time: 0.5, price: 0.3, transfer: 0.2 } },
    needTransferPlan: false,
    needClarify: false,
    clarifyQuestion: ''
  };

  const pair = text.match(/从\s*([^，,。到]{1,10})\s*到\s*([^，,。\s]{1,10})/);
  if (pair) {
    intent.from = crx_find_station(pair[1], names) || '';
    intent.to = crx_find_station(pair[2], names) || '';
  } else {
    const found = [];
    names.forEach(function (n) {
      const idx = text.indexOf(n);
      if (idx >= 0) found.push({ name: n, idx: idx });
    });
    found.sort(function (a, b) { return a.idx - b.idx || b.name.length - a.name.length; });
    const picked = [];
    found.forEach(function (f) {
      const overlap = picked.some(function (p) {
        return f.idx < p.idx + p.name.length && p.idx < f.idx + f.name.length;
      });
      if (!overlap) picked.push(f);
    });
    if (!intent.from && picked[0]) intent.from = picked[0].name;
    if (!intent.to && picked[1]) intent.to = picked[1].name;
  }

  const today = new Date();
  if (text.indexOf('后天') >= 0) {
    today.setDate(today.getDate() + 2); intent.date = crx_fmt_date(today);
  } else if (text.indexOf('明天') >= 0 || text.indexOf('明日') >= 0) {
    today.setDate(today.getDate() + 1); intent.date = crx_fmt_date(today);
  } else if (text.indexOf('今天') >= 0 || text.indexOf('今日') >= 0) {
    intent.date = crx_fmt_date(today);
  } else {
    const md = text.match(/(\d{1,2})\s*月\s*(\d{1,2})\s*[日号]/);
    if (md) {
      intent.date = today.getFullYear() + '-' + String(md[1]).padStart(2, '0') + '-' + String(md[2]).padStart(2, '0');
    }
  }

  if (/上午|早上|早晨/.test(text)) intent.timeRange = 'morning';
  else if (/下午/.test(text)) intent.timeRange = 'afternoon';
  else if (/晚上|傍晚|夜里/.test(text)) intent.timeRange = 'evening';
  else if (/凌晨/.test(text)) intent.timeRange = 'night';

  if (/高铁|G\d|高速/.test(text)) intent.trainType = ['G'];
  else if (/动车|D\d/.test(text)) intent.trainType = ['D'];

  const numMap = { '一': 1, '两': 2, '二': 2, '三': 3, '四': 4, '五': 5 };
  const pm = text.match(/(\d+|[一二两三四五])\s*[个位]?\s*人/);
  if (pm) {
    const v = parseInt(pm[1], 10);
    intent.passengers = isNaN(v) ? (numMap[pm[1]] || 1) : v;
  }

  if (/不想换乘|别换乘|直达|不换乘/.test(text)) {
    intent.prefer.transfer = 'none';
    intent.prefer.weight = { time: 0.3, price: 0.3, transfer: 0.4 };
  }
  if (/便宜|实惠|省钱/.test(text)) {
    intent.prefer.weight.price = 0.5;
    intent.prefer.weight.time = 0.3;
    intent.prefer.weight.transfer = 0.2;
  }
  if (/赶时间|最快|着急/.test(text)) {
    intent.prefer.weight.time = 0.6;
    intent.prefer.weight.price = 0.2;
    intent.prefer.weight.transfer = 0.2;
  }

  intent.needTransferPlan = intent.prefer.transfer !== 'none';

  if (pair && (!intent.from || !intent.to)) {
    const unknown = (!intent.from ? pair[1] : pair[2]).trim();
    intent.needClarify = true;
    intent.clarifyQuestion = '暂未收录“' + unknown + '”站，试试：大连北→沈阳、大连北→哈尔滨西、北京南→上海虹桥。';
  } else if (!intent.from || !intent.to) {
    intent.needClarify = true;
    intent.clarifyQuestion = !intent.from ? '请补充出发站，例如“从大连北到沈阳”。' : '请补充到达站。';
  }
  if (intent.from && intent.to && intent.from === intent.to) {
    intent.needClarify = true;
    intent.clarifyQuestion = '出发站和到达站相同，请更换其中一个车站。';
  }
  return intent;
}

function crx_validate_intent(raw) {
  const names = crx_stations();
  const intent = crx_rule_parse('');
  intent.from = '';
  intent.to = '';
  intent.date = null;
  intent.needClarify = false;
  intent.clarifyQuestion = '';

  if (raw && names.indexOf(raw.from) >= 0) intent.from = raw.from;
  if (raw && names.indexOf(raw.to) >= 0) intent.to = raw.to;
  if (raw && raw.date && /^\d{4}-\d{2}-\d{2}$/.test(raw.date)) {
    const d = new Date(raw.date + 'T00:00:00');
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    const diff = (d - today) / 86400000;
    if (diff >= 0 && diff <= 15) intent.date = raw.date;
  }
  const ranges = ['morning', 'afternoon', 'evening', 'night', 'all'];
  if (raw && ranges.indexOf(raw.timeRange) >= 0) intent.timeRange = raw.timeRange;
  if (raw && Array.isArray(raw.trainType)) {
    intent.trainType = raw.trainType.filter(function (t) { return ['G', 'D', 'C', 'Z', 'T', 'K'].indexOf(t) >= 0; });
  }
  if (raw && raw.passengers) {
    const p = parseInt(raw.passengers, 10);
    intent.passengers = isNaN(p) ? 1 : Math.min(5, Math.max(1, p));
  }
  if (raw && raw.prefer && raw.prefer.weight) {
    let t = Number(raw.prefer.weight.time), p = Number(raw.prefer.weight.price), c = Number(raw.prefer.weight.transfer);
    if (isFinite(t) && isFinite(p) && isFinite(c) && t + p + c > 0) {
      const s = t + p + c;
      intent.prefer.weight = { time: t / s, price: p / s, transfer: c / s };
    }
    if (raw.prefer.transfer === 'none') intent.prefer.transfer = 'none';
  }
  intent.needTransferPlan = intent.prefer.transfer === 'none' ? false : true;
  if (!intent.from || !intent.to) {
    intent.needClarify = true;
    intent.clarifyQuestion = !intent.from ? '请补充出发站，例如“从大连北到沈阳”。' : '请补充到达站。';
  }
  return intent;
}

async function crx_call_llm(messages, maxTokens) {
  if (!CRX_API_KEY) throw new Error('未配置 SILICONFLOW_API_KEY');
  const controller = new AbortController();
  const timer = setTimeout(function () { controller.abort(); }, 8000);
  try {
    const resp = await fetch(CRX_BASE_URL + '/chat/completions', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': 'Bearer ' + CRX_API_KEY
      },
      body: JSON.stringify({
        model: CRX_MODEL,
        messages: messages,
        temperature: 0.1,
        max_tokens: maxTokens || 512
      }),
      signal: controller.signal
    });
    const data = await resp.json();
    if (!resp.ok) throw new Error((data && data.message) || ('HTTP ' + resp.status));
    return data.choices[0].message.content;
  } finally {
    clearTimeout(timer);
  }
}

async function crx_parse_intent(text) {
  const names = crx_stations();
  const today = crx_fmt_date(new Date());
  const system = [
    '你是铁路客票系统的查询条件解析器，只做信息抽取，不推荐车次、不闲聊。',
    '严格输出一个 JSON 对象，不要输出解释文字，不要使用 Markdown 代码块。',
    '字段：intent(search_train), from, to, date(YYYY-MM-DD 或 null), timeRange(morning/afternoon/evening/night/all),',
    'trainType(数组，取值 G/D/C/Z/T/K), passengers(1-5), prefer{transfer: any|none, weight:{time,price,transfer}},',
    'needTransferPlan(布尔), needClarify(布尔), clarifyQuestion(字符串)。',
    '站名必须来自以下白名单：' + names.join('、') + '。',
    '日期必须在今天(' + today + ')起 15 天内，无法确定时 date 置 null 且 needClarify 置 true。',
    '不得编造车次、票价、余票。'
  ].join('\n');

  try {
    const content = await crx_call_llm([
      { role: 'system', content: system },
      { role: 'user', content: text }
    ], 512);
    const cleaned = String(content).replace(/```json|```/g, '').trim();
    const raw = JSON.parse(cleaned);
    const intent = crx_validate_intent(raw);
    if (intent.needClarify) throw new Error('模型结果缺少关键字段');
    return { intent: intent, source: 'llm' };
  } catch (e) {
    return { intent: crx_rule_parse(text), source: 'rule', error: e.message };
  }
}

async function crx_explain_plans(payload) {
  const plans = payload.plans || [];
  if (!plans.length) return { text: '当前条件下没有找到可行方案，建议放宽日期或更换车站。', source: 'rule' };
  const simple = plans.map(function (p, i) {
    return {
      index: i + 1,
      transferCount: p.transferCount,
      totalMinutes: p.totalMinutes,
      totalPrice: p.totalPrice,
      trains: (p.legs || []).map(function (l) { return l.trainNo; })
    };
  });
  try {
    const content = await crx_call_llm([
      { role: 'system', content: '你是铁路出行方案解说员。请用两三句中文说明各方案在耗时、价格、换乘次数上的差异，不要编造数据。' },
      { role: 'user', content: JSON.stringify(simple) }
    ], 300);
    return { text: String(content).trim(), source: 'llm' };
  } catch (e) {
    const first = simple[0];
    const second = simple[1];
    let text = '方案一换乘 ' + first.transferCount + ' 次，全程约 ' + first.totalMinutes + ' 分钟，票价约 ¥' + first.totalPrice + '。';
    if (second) {
      text += '方案二换乘 ' + second.transferCount + ' 次，耗时 ' + second.totalMinutes + ' 分钟、票价 ¥' + second.totalPrice + '，' +
        (second.totalMinutes < first.totalMinutes ? '更快' : '耗时略长') + '，' +
        (second.totalPrice < first.totalPrice ? '更便宜' : '价格略高') + '。';
    }
    return { text: text, source: 'rule' };
  }
}

module.exports = {
  crx_parse_intent: crx_parse_intent,
  crx_explain_plans: crx_explain_plans,
  crx_rule_parse: crx_rule_parse
};
