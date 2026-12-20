// 延伸建議的純邏輯：依指標類型從查證過的清單挑，每張卡最多 3 個
window.GC = window.GC || {};

(function () {
  const cfg = GC.trackConfig;
  const R = GC.resources;
  const MAX = 3;
  const clean = (s, n) => String(s ?? '').replace(/\s+/g, ' ').trim().slice(0, n);
  const iso = (d) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
  const short = (s) => { const [, m, d] = s.split('-').map(Number); return `${m}/${d}`; };

  // 從文字猜經歷類別，只用在質性指標
  const HINTS = {
    intern: /實習|求職|職場/, research: /研究|調查|論文/, contest: /競賽|比賽|黑客松/,
    project: /作品|專案|產品|開發/, service: /志工|服務/, teaching: /教學|教案|課輔/, learning: /修課|工作坊|課程/,
  };
  function tagsOf(ind) {
    if (ind.type === 'sum') return ind.categories;
    if (ind.type !== 'quality') return [];
    const text = `${ind.name} ${ind.criteria}`;
    return Object.keys(HINTS).filter((k) => HINTS[k].test(text));
  }
  const isIntern = (ind) => tagsOf(ind).includes('intern');

  // 未來半年內還來得及報名的場次，最多 3 場
  function toeicSessions(today) {
    const now = iso(today);
    const limit = iso(new Date(today.getFullYear(), today.getMonth() + 6, today.getDate()));
    return R.TOEIC_DATES.filter((s) => s.late >= now && s.date <= limit).slice(0, 3).map((s) => {
      const state = now < s.open ? `${short(s.open)} 開放報名`
        : now <= s.close ? `報名到 ${short(s.close)}` : `追加報名到 ${short(s.late)}`;
      return `${s.date.slice(0, 4)}/${short(s.date)}（${state}）`;
    });
  }

  function language(ind, today) {
    const t = R.TESTS[ind.metric];
    const sessions = ind.metric === 'toeic' ? toeicSessions(today) : [];
    return [
      { title: '排一場考試', text: sessions.length ? sessions.join('、') : t.datesText || '清單裡沒有近期場次，請到官網查最新日期。', links: t.dates },
      { title: '準備方式', text: t.tip, links: t.prep },
    ];
  }

  function exchange(ind) {
    const step = R.EXCHANGE.steps.find((s) => s.match.test(ind.name));
    return [
      ...(step ? [{ title: step.title, text: step.text, links: [] }] : []),
      { title: '查想去的學校要什麼條件', text: `${R.EXCHANGE.when}各校的語言門檻和名額不同，看「交換學校一覽表」。`, links: [['政大國際交換網站', R.EXCHANGE.site]] },
    ];
  }

  function internship(industry, advice) {
    const x = R.INDUSTRIES[industry];
    if (!x) return { title: '找實習', text: '先選想去的產業方向，再給你關鍵字和要累積的能力。', links: [], pickIndustry: true };
    const skills = advice?.skills?.length ? advice.skills : x.skills;
    const key = advice?.keyword || x.keywords[0];
    return {
      title: `找「${x.label}」實習`,
      text: `常見要求：${skills.join('、')}。搜尋「${key}」：`,
      links: [...R.JOB_SITES.map(([name, url]) => [name, url(encodeURIComponent(key))]), ['政大職涯平台', 'https://cd.nccu.edu.tw/']],
      pickIndustry: true,
    };
  }

  const available = (today) => R.OPPORTUNITIES.filter((o) => !o.until || o.until >= iso(today));

  // 建議的依據變了，舊的 AI 建議就不再顯示
  const adviceKey = (ind, industry) => [ind.name, ind.criteria, ind.categories.join(), ind.ai?.missing || '', isIntern(ind) ? industry : ''].join('|');
  const adviceOf = (ind, industry) => (ind.advice && ind.advice.key === adviceKey(ind, industry) ? ind.advice : null);

  function suggest(ind, res, track, today = new Date()) {
    if (res.status === 'met') return { action: '', items: [] };
    const advice = adviceOf(ind, track.industry);
    const items = [];
    if (ind.type === 'number' && R.TESTS[ind.metric]) items.push(...language(ind, today));
    if (ind.sourceUrl.startsWith(R.EXCHANGE.site) || /交換/.test(`${ind.name}${ind.criteria}`)) items.push(...exchange(ind));
    if (isIntern(ind)) items.push(internship(track.industry, advice));
    const tags = tagsOf(ind);
    const list = available(today);
    const picked = advice ? advice.picks.map((id) => list.find((o) => o.id === id)).filter(Boolean) : [];
    const matched = list.filter((o) => o.tags.some((t) => tags.includes(t)) && !(o.id === 'career' && isIntern(ind)));
    [...new Set([...picked, ...matched])].forEach((o) => items.push({ title: o.title, text: o.desc, links: [['看官方頁面', o.url]] }));
    return { action: advice ? advice.action : '', items: items.slice(0, MAX) };
  }

  // 需要 AI 建議的：還沒達成的質性和累積型指標
  function buildAdviseRequest(results, track, today = new Date()) {
    const inds = results.filter((x) => x.res.status !== 'met' && ['quality', 'sum'].includes(x.ind.type)).map((x) => x.ind).slice(0, 8);
    return {
      inds,
      payload: {
        industry: R.INDUSTRIES[track.industry]?.label || '',
        items: inds.map((x, i) => ({
          id: `I${i + 1}`, name: x.name,
          need: clean(x.ai?.missing || x.criteria || `持續累積${x.categories.map((c) => cfg.CATEGORIES[c]).join('、')}`, 160),
          intern: isIntern(x),
        })),
        catalog: available(today).map((o) => ({ id: o.id, text: clean(`${o.title}：${o.desc}`, 100) })),
      },
    };
  }

  // AI 不能自己給網址或日期；混進來就整句拿掉，清單外的編號也不收
  const RISKY = /https?:|www\.|\d{2,4}\s*[年/.-]\s*\d{1,2}|\d{1,2}\s*月\s*\d{1,2}|\d{1,2}\/\d{1,2}|《/;
  const safe = (s, n) => { const v = clean(s, n); return RISKY.test(v) ? '' : v; };

  function checkAdvice(reply, inds, industry, today = new Date()) {
    if (!reply || !Array.isArray(reply.items)) throw new Error('AI 的回覆格式不對');
    const ids = new Set(available(today).map((o) => o.id));
    const out = {};
    inds.forEach((ind, i) => {
      const r = reply.items.find((x) => x && x.id === `I${i + 1}`);
      if (!r) return;
      const arr = (v) => (Array.isArray(v) ? v : []);
      const a = {
        key: adviceKey(ind, industry),
        action: safe(r.action, 120),
        picks: [...new Set(arr(r.picks))].filter((id) => ids.has(id)).slice(0, 2),
        skills: isIntern(ind) ? arr(r.skills).map((s) => safe(s, 20)).filter(Boolean).slice(0, 4) : [],
        keyword: isIntern(ind) ? safe(r.keyword, 20) : '',
      };
      if (a.action || a.picks.length || a.skills.length) out[ind.id] = a;
    });
    return out;
  }

  Object.assign(GC.track, { suggest, buildAdviseRequest, checkAdvice, toeicSessions });
})();
