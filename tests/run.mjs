// 邏輯測試與中繼站測試：node tests/run.mjs（不需要 API key，也不會連到真的 AI）
import { readFileSync } from 'node:fs';
import { createServer } from 'node:http';
import vm from 'node:vm';
import assert from 'node:assert/strict';
import worker from '../worker/worker.js';

const ctx = vm.createContext({ console });
ctx.window = ctx;
for (const f of ['config', 'utils', 'calc', 'track/config', 'track/rules', 'track/logic', 'track/resources', 'track/suggest', 'storage', 'track/store', 'track/examples']) {
  vm.runInContext(readFileSync(new URL(`../js/${f}.js`, import.meta.url), 'utf8'), ctx);
}
const { GC } = ctx;
const T = GC.track;
let pass = 0;
let fail = 0;
async function test(name, fn) {
  try { await fn(); pass += 1; console.log('  ok ', name); } catch (e) { fail += 1; console.log('FAIL ', name, '\n     ', e.message); }
}
const ind = (x, s = 'user') => T.normalizeIndicator({ name: 'x', ...x }, s);
const score = (metric, value, start = '2026-06', title = '') => T.normalizeRecord({ kind: 'score', metric, value, start, title });
const exp = (x) => T.normalizeRecord({ kind: 'exp', category: 'project', title: '專案', ...x });
const now = new Date(2026, 11, 20);
const st = (i, r, c) => T.evaluate(i, r, c, now).status;

console.log('數字型');
await test('剛好等於門檻算達成', () => assert.equal(st(ind({ type: 'number', metric: 'overall_avg', target: 75 }), [score('overall_avg', 75)]), 'met'));
await test('差一點會算出差距', () => assert.match(T.evaluate(ind({ type: 'number', metric: 'overall_avg', target: 75 }), [score('overall_avg', 74.6)], [], now).text, /還差 0\.4 分/));
await test('排名是越小越好', () => {
  const i = ind({ type: 'number', metric: 'rank_pct', target: 50 });
  assert.equal(st(i, [score('rank_pct', 38)]), 'met');
  assert.equal(st(i, [score('rank_pct', 51)]), 'gap');
});
await test('歷年排名和前一學期排名不會混用', () => assert.equal(st(ind({ type: 'number', metric: 'rank_last', target: 50 }), [score('rank_pct', 10)]), 'nodata'));
await test('平均取最新，檢定取最好', () => {
  assert.equal(st(ind({ type: 'number', metric: 'semester_avg', target: 80 }), [score('semester_avg', 90, '2025-06'), score('semester_avg', 70, '2026-06')]), 'gap');
  assert.equal(st(ind({ type: 'number', metric: 'toefl', target: 72 }), [score('toefl', 90, '2026-01'), score('toefl', 60, '2026-06')]), 'met');
});
await test('過期的檢定只算部分達成', () => assert.equal(st(ind({ type: 'number', metric: 'toefl', target: 72 }), [score('toefl', 90, '2024-01')]), 'partial'));
await test('單科：「程式設計一」對得到「程式設計一（資管）」，對不到「程式設計二」', () => {
  const i = ind({ type: 'number', metric: 'course_score', courseName: '程式設計一', target: 70 });
  assert.equal(st(i, [score('course_score', 80, '2026-06', '程式設計一（資管）')]), 'met');
  assert.equal(st(i, [score('course_score', 80, '2026-06', '程式設計二')]), 'nodata');
});
await test('成績試算的預估值最多只算部分達成', () => {
  const courses = [{ id: 'a', name: '微積分', credits: 3, items: [{ weight: 100, score: 85, type: 'exam', released: false }] }];
  assert.equal(st(ind({ type: 'number', metric: 'semester_avg', target: 80 }), [], courses), 'partial');
  assert.equal(st(ind({ type: 'number', metric: 'semester_avg', target: 90 }), [], courses), 'gap');
});

await test('只有成績類目標需要成績試算', () => {
  assert.equal(T.needsGrade(ind({ type: 'number', metric: 'rank_pct', target: 50 })), true);
  assert.equal(T.needsGrade(ind({ type: 'number', metric: 'toefl', target: 72 })), false);
});

console.log('累積型');
const sum = (x) => ind({ type: 'sum', ...x });
await test('月數從起訖月份自動算，重疊只算一次，沒填月份會提醒', () => {
  const r = T.evaluate(sum({ categories: ['teaching'], unit: 'months', target: 12 }), [
    exp({ category: 'teaching', start: '2026-01', end: '2026-04' }), exp({ category: 'teaching', start: '2026-03', end: '2026-06' }),
    exp({ category: 'teaching' }), exp({ category: 'club', start: '2025-01', end: '2025-12' })], [], now);
  assert.equal(r.total, 6);
  assert.match(r.text, /還差 6 個月.*1 筆沒填開始月份/);
});
await test('進行中算到這個月，未來的月份不算', () => {
  const i = sum({ categories: ['club'], unit: 'months', target: 9 });
  assert.equal(T.evaluate(i, [exp({ category: 'club', start: '2026-11' })], [], now).total, 2);
  assert.equal(T.evaluate(i, [exp({ category: 'club', start: '2026-12', end: '2027-06' })], [], now).total, 1);
});
await test('可以同時累積多個類別', () => assert.equal(T.evaluate(sum({ categories: ['teaching', 'service'], unit: 'count', target: 2 }), [exp({ category: 'teaching' }), exp({ category: 'service' }), exp({ category: 'club' })], [], now).status, 'met'));
await test('舊資料的單一類別會保留，時數目標清空重填', () => {
  const i = sum({ category: 'service', unit: 'hours', target: 60 });
  assert.deepEqual([...i.categories], ['service']);
  assert.equal(i.target, null);
});

console.log('AI 拆解的整理');
await test('超過上限截斷、重複去除', () => {
  const many = Array.from({ length: 10 }, (_, i) => ({ name: `指標${i % 8}`, type: 'quality', criteria: 'c' }));
  assert.equal(T.fromAI({ indicators: many }).length, 6);
});
await test('AI 給了算不出來的數字型，降級成質性', () => {
  const r = T.fromAI({ indicators: [
    { name: 'a', type: 'number', metric: 'none', target: 80 }, { name: 'b', type: 'number', metric: 'toefl', target: 900 },
    { name: 'c', type: 'sum', categories: [], unit: 'count', target: 5 }, { name: 'd', type: 'number', metric: 'course_score', course_name: '', target: 70 }] });
  assert.deepEqual([...r.map((x) => x.type)], ['quality', 'quality', 'quality', 'quality']);
});
await test('AI 把 GPA 3.5 填成百分制平均時，會改用 GPA 判定', () => {
  const one = (target) => T.fromAI({ indicators: [{ name: '總平均', type: 'number', metric: 'overall_avg', target }] })[0];
  assert.equal(one(3.5).metric, 'gpa');
  assert.equal(one(80).metric, 'overall_avg');
});
await test('格式壞掉會丟錯，不會讓畫面壞掉', () => { assert.throws(() => T.fromAI({})); assert.throws(() => T.fromAI(null)); });

console.log('AI 判定的查核');
const q = ind({ type: 'quality', criteria: '有作品' });
const recs = [exp({ title: '唐詩分析', detail: '用 Python 統計 300 首唐詩。' })];
const judge = (r) => T.checkJudgement({ results: [{ id: 'I1', reason: 'r', missing: 'm', ...r }] }, [q], recs)[q.id];
await test('引用正確就接受，全形半形和標點不影響', () => assert.equal(judge({ verdict: 'met', evidence: [{ record_id: 'R1', quote: '用Python統計300首唐詩' }] }).status, 'met'));
await test('捏造引文會被改判', () => assert.equal(judge({ verdict: 'met', evidence: [{ record_id: 'R1', quote: '榮獲全國首獎' }] }).status, 'nodata'));
await test('引用不存在的紀錄會被改判', () => assert.equal(judge({ verdict: 'met', evidence: [{ record_id: 'R9', quote: '用 Python' }] }).status, 'nodata'));
await test('沒附證據會被改判', () => assert.equal(judge({ verdict: 'partial', evidence: [] }).status, 'nodata'));
await test('AI 漏掉的指標維持待判定', () => assert.equal(Object.keys(T.checkJudgement({ results: [] }, [q], recs)).length, 0));
await test('紀錄改過，舊判定標成過時', () => {
  const j = { ...q, ai: judge({ verdict: 'met', evidence: [{ record_id: 'R1', quote: '300 首唐詩' }] }) };
  assert.equal(T.evaluate(j, recs, [], now).stale, false);
  assert.equal(T.evaluate(j, [...recs, exp({ title: '新的' })], [], now).stale, true);
});
await test('送給 AI 的內容不含目標原文和成績', () => {
  const body = JSON.stringify(T.buildJudgeRequest([q], [...recs, score('overall_avg', 77.7)]).payload);
  assert.ok(!body.includes('77.7') && !body.includes('goal'));
});

console.log('輸入與備份');
await test('不合理的輸入會被擋', () => {
  for (const r of [{ kind: 'score', metric: 'toefl', value: 121 }, { kind: 'score', metric: 'toefl', value: null },
    { kind: 'exp', title: '' }, { kind: 'exp', title: 'a', start: '2026-13' },
    { kind: 'exp', title: 'a', start: '2026-05', end: '2026-01' }]) assert.ok(T.validateRecord(r), JSON.stringify(r));
});
await test('備份還原後結果一樣', () => {
  const a = GC.loadExample('proptech');
  const b = GC.trackStore.migrate(JSON.parse(JSON.stringify(a)));
  const f = (t) => T.summarize(t.indicators, t.records, [], now).results.map((x) => x.res.status).join();
  assert.equal(f(a), f(b));
});

console.log('範例與規定');
for (const [id, want] of [['proptech', 'partial,met,partial,partial,nodata'], ['mis', 'met,met,gap,prepare,met,partial'], ['ux', 'partial,met,nodata,nodata']]) {
  await test(`範例 ${id}`, () => {
    const t = GC.loadExample(id);
    const s = T.summarize(t.indicators, t.records, [], now);
    assert.equal(s.results.map((x) => x.res.status).join(), want);
    assert.ok(s.results.every((x) => !x.res.stale && !x.res.note));
  });
}
await test('每份規定都有來源，指標格式正確', () => GC.rules.forEach((r) => {
  const list = T.fromRule(r);
  assert.ok(/^https:\/\/.*nccu\.edu\.tw/.test(r.url) && r.year);
  assert.equal(list.length, r.indicators.length);
  assert.ok(list.every((x) => x.type !== 'number' || x.target));
}));
await test('目標文字對得到規定，且不亂配', () => {
  assert.equal(T.matchRules('申請政大資管系雙主修')[0].id, 'd-mis');
  assert.equal(T.matchRules('成為懂數據分析的資管系學生').length, 0);
});

console.log('延伸建議');
const sug = (i, track = {}, day = now, res = { status: 'gap' }) => T.suggest(i, res, { industry: '', ...track }, day);
const toeic = ind({ type: 'number', metric: 'toeic', target: 800 });
const intern = ind({ type: 'sum', categories: ['intern'], unit: 'months', target: 2 });
await test('多益只列半年內還能報名的場次，並顯示報名狀態', () => {
  assert.deepEqual([...T.toeicSessions(now)], ['2027/1/31（報名到 1/15）', '2027/2/21（報名到 2/5）', '2027/3/7（12/25 開放報名）']);
  assert.match(T.toeicSessions(new Date(2027, 0, 20))[0], /追加報名到 1\/25/);
  assert.match(T.toeicSessions(new Date(2027, 0, 26))[0], /^2027\/2\/21/);
});
await test('場次全過期時改成請使用者查官網', () => assert.match(sug(toeic, {}, new Date(2028, 5, 1)).items[0].text, /請到官網查/));
await test('場次資料前後順序合理', () => GC.resources.TOEIC_DATES.forEach((s) => assert.ok(s.open < s.close && s.close < s.late && s.late < s.date, s.date)));
await test('已達成的不給建議，其他最多 3 個', () => {
  assert.equal(sug(toeic, {}, now, { status: 'met' }).items.length, 0);
  assert.equal(sug(ind({ type: 'sum', categories: ['project', 'research', 'contest', 'service'], unit: 'count', target: 9 })).items.length, 3);
});
await test('過期的活動會自動隱藏', () => {
  const c = ind({ type: 'sum', categories: ['contest'], unit: 'count', target: 1 });
  const has = (d) => sug(c, {}, d).items.some((x) => x.title.includes('Agenthon'));
  assert.equal(has(now), true);
  assert.equal(has(new Date(2027, 2, 1)), false);
});
await test('實習沒選產業先請他選，選了就帶關鍵字', () => {
  assert.equal(sug(intern).items[0].links.length, 0);
  const x = sug(intern, { industry: 'uiux' }).items[0];
  assert.ok(x.links.some(([n, u]) => n === '104' && u.endsWith(encodeURIComponent('UI UX 實習'))));
});
await test('交換的每個待辦都有對應步驟', () => {
  const list = T.fromRule(GC.rules.find((r) => r.id === 'x-nccu'));
  assert.match(sug(list[2]).items[0].title, /計畫書/);
  assert.ok(list.every((x) => sug(x).items.some((i) => i.links.some(([, u]) => u.includes('outbound.nccu')) )));
});
await test('AI 給網址、日期、書名或清單外的活動都會被拿掉', () => {
  const go = (r) => T.checkAdvice({ items: [{ id: 'I1', action: '', picks: [], skills: [], keyword: '', ...r }] }, [intern], 'uiux', now)[intern.id];
  for (const action of ['去 https://a.b 報名', '3 月 5 日前投稿', '2027/3/5 截止', '讀《設計的心理學》']) assert.equal(go({ action }), undefined, action);
  assert.deepEqual([...go({ action: '先整理一件作品', picks: ['假競賽', 'bhuntr'] }).picks], ['bhuntr']);
});
await test('換了產業，舊的 AI 建議就不再顯示', () => {
  const advice = T.checkAdvice({ items: [{ id: 'I1', action: '先整理作品', picks: [], skills: ['Figma'], keyword: 'UI 實習' }] }, [intern], 'uiux', now)[intern.id];
  const i = { ...intern, advice };
  assert.equal(sug(i, { industry: 'uiux' }).action, '先整理作品');
  assert.equal(sug(i, { industry: 'data' }).action, '');
});
await test('請 AI 建議時不會送出成績和經歷', () => {
  const t = GC.loadExample('mis');
  const body = JSON.stringify(T.buildAdviseRequest(T.summarize(t.indicators, t.records, [], now).results, t, now).payload);
  assert.ok(!body.includes('66') && !body.includes('咖啡店'));
});

console.log('成績試算');
await test('學分加權平均與考試反推', () => {
  const C = [
    { id: 'a', credits: 3, items: [{ weight: 50, score: 70, type: 'exam', released: true }, { weight: 50, score: 80, type: 'exam', released: false }] },
    { id: 'b', credits: 1, items: [{ weight: 100, score: 95, type: 'report', released: true }] },
  ];
  assert.equal(GC.calc.semesterAverage(C), 80);
  assert.ok(Math.abs(GC.calc.solveExamScore(C, [], 80) - 80) < 1e-9);
});

console.log('中繼站（用假的 Groq）');
let mode = 'ok';
let sent = null;
const fake = createServer(async (req, res) => {
  let b = '';
  for await (const c of req) b += c;
  sent = { auth: req.headers.authorization, body: JSON.parse(b) };
  if (mode === 'limit') { res.writeHead(429); res.end('{}'); return; }
  if (mode === 'down') { res.writeHead(500); res.end('x'); return; }
  res.writeHead(200, { 'Content-Type': 'application/json' });
  res.end(JSON.stringify({ choices: [{ message: { content: mode === 'junk' ? '不是 JSON' : '{"status":"ok","message":"","indicators":[]}' } }] }));
});
await new Promise((r) => fake.listen(0, '127.0.0.1', r));
const env = { GROQ_API_KEY: 'k', GROQ_URL: `http://127.0.0.1:${fake.address().port}`, ALLOWED_ORIGIN: 'https://a.test' };
const hit = async (path, body, o = {}) => {
  const r = await worker.fetch(new Request(`https://w.test/${path}`, { method: 'POST', headers: { Origin: o.origin || 'https://a.test' }, body: typeof body === 'string' ? body : JSON.stringify(body) }), o.env || env);
  return [r.status, await r.json()];
};
const log = console.log;
const quiet = async (fn) => { console.log = () => {}; try { return await fn(); } finally { console.log = log; } };
await test('正常請求會帶 key 和固定格式', async () => {
  assert.equal((await hit('decompose', { goal: '成為老師' }))[0], 200);
  assert.equal(sent.auth, 'Bearer k');
  assert.equal(sent.body.response_format.json_schema.strict, true);
});
await test('超長目標截到 200 字', async () => { await hit('decompose', { goal: '字'.repeat(900) }); assert.equal(JSON.parse(sent.body.messages[1].content).goal.length, 200); });
await test('空目標、壞 JSON、型別不對都回 400', async () => {
  for (const b of [{ goal: '  ' }, '{壞', 'null', { goal: 5 }]) assert.equal((await hit('decompose', b))[0], 400);
  for (const b of [{ indicators: [], records: [] }, { indicators: 'x', records: {} }]) assert.equal((await hit('judge', b))[0], 400);
  assert.equal((await hit('advise', { items: [], catalog: [] }))[0], 400);
  assert.equal((await hit('advise', { items: [{ id: 'I1', name: 'a' }], catalog: [] }))[0], 200);
});
await test('別的網站不能用', async () => assert.equal((await hit('decompose', { goal: '成為老師' }, { origin: 'https://evil.test' }))[0], 403));
await test('沒設定 key 會明講', async () => assert.deepEqual(await hit('decompose', { goal: '成為老師' }, { env: { ...env, GROQ_API_KEY: '' } }), [500, { error: 'no_key' }]));
await test('額度用完、AI 掛掉、AI 亂回都有對應錯誤', async () => {
  mode = 'limit'; assert.equal((await hit('decompose', { goal: '成為老師' }))[1].error, 'rate_limit');
  mode = 'down'; assert.equal((await quiet(() => hit('decompose', { goal: '成為老師' })))[1].error, 'upstream');
  mode = 'junk'; assert.equal((await quiet(() => hit('decompose', { goal: '成為老師' })))[1].error, 'upstream');
});
fake.close();

console.log(`\n${pass} 項通過，${fail} 項失敗`);
process.exitCode = fail ? 1 : 0;
