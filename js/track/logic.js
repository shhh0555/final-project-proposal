// 目標判定的純邏輯：不碰畫面、不連網，可以單獨測試
// 分工：AI 負責理解文字，這裡負責計算和查核，人負責最後決定
window.GC = window.GC || {};

(function () {
  const cfg = GC.trackConfig;
  const { uid } = GC.utils;
  const clean = (s, n) => String(s ?? '').replace(/\s+/g, ' ').trim().slice(0, n);
  const squash = (s) => String(s ?? '').normalize('NFKC').replace(/[\s，。、；：,.;:「」『』"'（）()]/g, '').toLowerCase();
  const round = (n) => Math.round(n * 100) / 100;

  // 把任何來源（AI、規定、匯入檔）的指標整理成同一種格式；無法判定的回傳 null
  function normalizeIndicator(raw, source) {
    if (!raw || typeof raw !== 'object') return null;
    const name = clean(raw.name, 40);
    if (!name) return null;
    let type = cfg.TYPES[raw.type] ? raw.type : 'quality';
    let metric = cfg.METRICS[raw.metric] ? raw.metric : null;
    // 舊資料只有單一 category，一併轉成可複選的 categories
    const picked = Array.isArray(raw.categories) ? raw.categories : [raw.category];
    const categories = Object.keys(cfg.CATEGORIES).filter((k) => picked.includes(k));
    const unitOk = !!cfg.UNITS[raw.unit];
    const target = raw.target == null || raw.target === '' ? null : Number(raw.target);
    const okTarget = Number.isFinite(target) && target > 0;
    const courseName = clean(raw.courseName ?? raw.course_name, 30);
    let criteria = clean(raw.criteria, 160);

    // AI 給的條件算不出來時，降級成質性指標，不要硬算
    if (source === 'ai') {
      if (type === 'manual') type = 'quality';
      // 平均是百分制；AI 給 3.5 這種數字時其實是 GPA，不改的話誰都會達成
      if (['semester_avg', 'overall_avg'].includes(metric) && okTarget && target <= cfg.METRICS.gpa.max) metric = 'gpa';
      if (type === 'number' && (!metric || !okTarget || target > cfg.METRICS[metric].max || (metric === 'course_score' && !courseName))) type = 'quality';
      if (type === 'sum' && (!categories.length || !unitOk || !okTarget)) type = 'quality';
    }
    if (type === 'quality' && !criteria) criteria = name;
    return {
      id: raw.id || uid('g'),
      name,
      type,
      metric: type === 'number' ? metric || 'semester_avg' : null,
      courseName: type === 'number' ? courseName : '',
      categories: type === 'sum' ? (categories.length ? categories : ['teaching']) : [],
      unit: type === 'sum' ? (unitOk ? raw.unit : 'count') : null,
      // 舊版的「小時」目標換不成月數或次數，清空讓使用者重填
      target: okTarget && (type === 'number' || (type === 'sum' && raw.unit !== 'hours')) ? target : null,
      criteria,
      why: clean(raw.why, 100),
      source,
      sourceUrl: /^https:\/\//.test(raw.sourceUrl || '') ? raw.sourceUrl : '',
      sourceYear: clean(raw.sourceYear, 30),
      done: !!raw.done,
      override: ['met', 'partial', 'nodata'].includes(raw.override) ? raw.override : null,
      ai: raw.ai && typeof raw.ai === 'object' ? raw.ai : null,
      advice: raw.advice && Array.isArray(raw.advice.picks) && Array.isArray(raw.advice.skills) ? raw.advice : null,
    };
  }

  function fromAI(reply) {
    if (!reply || !Array.isArray(reply.indicators)) throw new Error('AI 的回覆格式不對');
    const seen = new Set();
    return reply.indicators
      .map((r) => normalizeIndicator({ ...r, id: null, ai: null, advice: null, override: null }, 'ai'))
      .filter((x) => x && !seen.has(squash(x.name)) && seen.add(squash(x.name)))
      .slice(0, cfg.MAX_AI_INDICATORS);
  }

  function fromRule(rule) {
    return rule.indicators.map((r) =>
      normalizeIndicator({ ...r, sourceUrl: rule.url, sourceYear: rule.year }, 'rule'));
  }

  // 目標文字提到已收錄的規定時，提醒使用者用官方版本
  function matchRules(text) {
    const t = String(text || '');
    return GC.rules.filter((r) => t.includes(r.needs) && r.words.some((w) => t.includes(w)));
  }

  const needsGrade = (ind) => ind.type === 'number' && cfg.GRADE_METRICS.includes(ind.metric);

  const isExp = (r) => r.kind === 'exp';

  // 找出數字型指標要用的那筆成績
  function findScore(ind, records) {
    const m = cfg.METRICS[ind.metric];
    const key = squash(ind.courseName);
    const list = records.filter((r) => r.kind === 'score' && r.metric === ind.metric && Number.isFinite(r.value)
      && (ind.metric !== 'course_score' || (key && squash(r.title).includes(key))));
    if (!list.length) return null;
    const byDate = (a, b) => String(b.start || '').localeCompare(String(a.start || ''));
    const byBest = (a, b) => (m.better === 'high' ? b.value - a.value : a.value - b.value);
    return [...list].sort(m.pick === 'best' ? byBest : byDate)[0];
  }

  function estimateFromCalc(ind, courses) {
    if (!courses || !courses.length) return null;
    const ready = courses.filter((c) => c.items.length);
    if (ind.metric === 'semester_avg') return ready.length === courses.length ? GC.calc.semesterAverage(courses) : null;
    if (ind.metric === 'course_score') {
      const key = squash(ind.courseName);
      const c = key && ready.find((x) => squash(x.name).includes(key));
      return c ? GC.calc.courseScore(c) : null;
    }
    return null;
  }

  function isExpired(record, today) {
    if (!record.start) return false;
    const [y, mo] = record.start.split('-').map(Number);
    const limit = new Date(y + cfg.LANG_VALID_YEARS, mo, 1);   // 該月月底後才算過期
    return today >= limit;
  }

  function evalNumber(ind, records, courses, today) {
    const m = cfg.METRICS[ind.metric];
    if (ind.target == null) return { status: 'todo', text: '還沒設定目標數字，回「目標」頁補上' };
    const rec = findScore(ind, records);
    const est = rec ? null : estimateFromCalc(ind, courses);
    const value = rec ? rec.value : est;
    if (value == null) return { status: 'nodata', text: `還沒有「${ind.courseName || m.label}」的紀錄` };
    const diff = round(m.better === 'high' ? ind.target - value : value - ind.target);
    const ok = diff <= 0;
    const shown = `${m.better === 'low' ? '前 ' : ''}${round(value)}${m.unit === '%' ? '%' : m.unit ? ` ${m.unit}` : ''}`;
    const gapText = m.better === 'low' ? `還要往前 ${diff} 個百分點` : `還差 ${diff}${m.unit ? ` ${m.unit}` : ''}`;
    if (!rec) {
      return {
        status: ok ? 'partial' : 'gap',
        text: `成績試算預估 ${shown}，${ok ? '照這樣走會達標；正式成績出來後記得存成紀錄' : gapText}`,
      };
    }
    const expired = m.lang && isExpired(rec, today);
    if (ok && expired) {
      return { status: 'partial', text: `你的紀錄：${shown}，分數有達標，但已超過 ${cfg.LANG_VALID_YEARS} 年，請確認對方收不收`, recordIds: [rec.id] };
    }
    return { status: ok ? 'met' : 'gap', text: `你的紀錄：${shown}，${ok ? '已達標' : gapText}`, recordIds: [rec.id] };
  }

  // 列出一筆經歷涵蓋的月份；沒填結束代表進行中，算到這個月
  function monthsOf(r, today) {
    if (!r.start) return [];
    const idx = (m) => { const [y, mo] = m.split('-').map(Number); return y * 12 + mo - 1; };
    const now = today.getFullYear() * 12 + today.getMonth();
    const from = idx(r.start);
    const to = Math.min(r.end ? idx(r.end) : now, now);
    return Array.from({ length: Math.max(0, to - from + 1) }, (_, i) => from + i);
  }

  function evalSum(ind, records, today) {
    if (ind.target == null) return { status: 'todo', text: '還沒設定目標數字，回「目標」頁補上' };
    const list = records.filter((r) => isExp(r) && ind.categories.includes(r.category));
    const names = ind.categories.map((k) => cfg.CATEGORIES[k]).join('、');
    if (!list.length) return { status: 'nodata', text: `還沒有「${names}」類的紀錄`, total: 0 };
    // 同一個月做兩件事只算一個月
    const total = ind.unit === 'count' ? list.length : new Set(list.flatMap((r) => monthsOf(r, today))).size;
    const unit = cfg.UNITS[ind.unit];
    const undated = ind.unit === 'months' ? list.filter((r) => !r.start).length : 0;
    const tail = undated ? `（有 ${undated} 筆沒填開始月份，沒算進去）` : '';
    const ok = total >= ind.target;
    return {
      status: ok ? 'met' : total > 0 ? 'partial' : 'nodata',
      text: `${names}累積 ${total} ${unit}，${ok ? '已達標' : `還差 ${round(ind.target - total)} ${unit}`}${tail}`,
      total, recordIds: list.map((r) => r.id),
    };
  }

  // 紀錄或標準改過，舊的 AI 判定就不能再當真，用指紋偵測
  function fingerprint(ind, records) {
    const src = JSON.stringify([ind.name, ind.criteria, aiRecords(records).map((r) => [r.id, recordText(r)])]);
    let h = 5381;
    for (let i = 0; i < src.length; i++) h = ((h * 33) ^ src.charCodeAt(i)) >>> 0;
    return h.toString(36);
  }

  function evaluate(ind, records, courses = [], today = new Date()) {
    if (ind.type === 'number') return { by: 'program', ...evalNumber(ind, records, courses, today) };
    if (ind.type === 'sum') return { by: 'program', ...evalSum(ind, records, today) };
    if (ind.type === 'manual') {
      return { by: 'user', status: ind.done ? 'met' : 'prepare', text: ind.done ? '你已標記完成' : ind.criteria || '完成後自己打勾' };
    }
    if (ind.override) return { by: 'user', status: ind.override, text: '這是你自己改的判定', ai: ind.ai };
    if (!records.some(isExp)) return { by: 'program', status: 'nodata', text: '還沒有任何經歷紀錄，先去填一筆' };
    if (!ind.ai) return { by: 'ai', status: 'todo', text: '還沒請 AI 判定' };
    return {
      by: 'ai',
      status: ind.ai.status,
      text: ind.ai.reason,
      evidence: ind.ai.evidence,
      missing: ind.ai.missing,
      note: ind.ai.note,
      demo: !!ind.ai.demo,
      stale: ind.ai.print !== fingerprint(ind, records),
    };
  }

  function recordText(r) {
    return [r.title, r.role, cfg.CATEGORIES[r.category], r.detail].filter(Boolean).join('｜');
  }

  function aiRecords(records) {
    return records.filter(isExp)
      .sort((a, b) => String(b.start || '').localeCompare(String(a.start || '')))
      .slice(0, cfg.MAX_AI_RECORDS);
  }

  // 「獨立判定」：只給標準和經歷，不給目標原文、成績，避免 AI 順著使用者的期待講
  function buildJudgeRequest(indicators, records) {
    const inds = indicators.filter((i) => i.type === 'quality');
    const recs = aiRecords(records);
    return {
      inds, recs,
      payload: {
        indicators: inds.map((x, i) => ({ id: `I${i + 1}`, name: x.name, criteria: x.criteria })),
        records: recs.map((r, i) => ({ id: `R${i + 1}`, text: recordText(r) })),
      },
    };
  }

  // 查核 AI 的判定：引用的紀錄要存在，引文要真的出現在那筆紀錄裡
  function checkJudgement(reply, inds, recs) {
    if (!reply || !Array.isArray(reply.results)) throw new Error('AI 的回覆格式不對');
    const map = { met: 'met', partial: 'partial', insufficient: 'nodata' };
    const out = {};
    inds.forEach((ind, i) => {
      const r = reply.results.find((x) => x && x.id === `I${i + 1}`);
      if (!r || !map[r.verdict]) return;
      const cited = Array.isArray(r.evidence) ? r.evidence : [];
      const evidence = cited.map((e) => {
        const m = /^R(\d+)$/.exec(e && e.record_id);
        const rec = m && recs[Number(m[1]) - 1];
        const q = squash(e && e.quote);
        return rec && q.length >= 2 && squash(recordText(rec)).includes(q)
          ? { recordId: rec.id, title: rec.title, quote: clean(e.quote, 120) } : null;
      }).filter(Boolean);
      let status = map[r.verdict];
      let note = '';
      if (status !== 'nodata' && !evidence.length) {
        status = 'nodata';
        note = 'AI 原本判定有達成，但它引用的內容在你的紀錄裡找不到，所以程式改判為證據不足。';
      } else if (evidence.length < cited.length) {
        note = `AI 有 ${cited.length - evidence.length} 則引用對不上你的紀錄，已經移除。`;
      }
      out[ind.id] = {
        status, evidence, note,
        reason: clean(r.reason, 200),
        missing: status === 'met' ? '' : clean(r.missing, 160),
        print: fingerprint(ind, recs),
      };
    });
    return out;
  }

  function summarize(indicators, records, courses, today) {
    const results = indicators.map((ind) => ({ ind, res: evaluate(ind, records, courses, today) }));
    return {
      results,
      met: results.filter((x) => x.res.status === 'met').length,
      total: results.length,
      pending: results.filter((x) => x.ind.type === 'quality' && !x.ind.override && (x.res.status === 'todo' || x.res.stale)).length,
    };
  }

  // 表單驗證：回傳錯誤訊息，沒問題回傳空字串
  function validateRecord(r) {
    if (r.kind === 'score') {
      const m = cfg.METRICS[r.metric];
      if (!m) return '請選擇項目';
      if (r.metric === 'course_score' && !r.title) return '請填科目名稱';
      if (r.value == null || r.value < 0 || r.value > m.max) return `數值要在 0 到 ${m.max} 之間`;
    } else {
      if (!r.title) return '請填名稱';
      if (r.end && r.start && r.end < r.start) return '結束月份比開始還早';
    }
    for (const d of [r.start, r.end]) {
      if (d && !/^\d{4}-(0[1-9]|1[0-2])$/.test(d)) return '月份格式要像 2026-09';
    }
    return '';
  }

  function normalizeRecord(raw) {
    if (!raw || typeof raw !== 'object') return null;
    const n = (v) => (v === '' || v == null || !Number.isFinite(Number(v)) ? null : Number(v));
    const base = { id: raw.id || uid('r'), title: clean(raw.title, 60), start: clean(raw.start, 7), end: clean(raw.end, 7) };
    const r = raw.kind === 'score'
      ? { ...base, kind: 'score', metric: raw.metric, value: n(raw.value) }
      : {
        ...base, kind: 'exp', category: cfg.CATEGORIES[raw.category] ? raw.category : 'project',
        role: clean(raw.role, 40), detail: clean(raw.detail, cfg.DETAIL_MAX),
      };
    return validateRecord(r) ? null : r;
  }

  GC.track = {
    needsGrade,    normalizeIndicator, fromAI, fromRule, matchRules, evaluate, summarize, recordText, aiRecords,
    buildJudgeRequest, checkJudgement, fingerprint, validateRecord, normalizeRecord,
  };
})();
