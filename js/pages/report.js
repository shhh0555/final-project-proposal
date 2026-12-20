// 判定結果：同時是可以列印的一頁式歷程總覽
window.GC = window.GC || {};
GC.pages = GC.pages || {};

GC.pages.report = {
  title: '判定結果',
  render(view, app) {
    const { esc } = GC.utils;
    const cfg = GC.trackConfig;
    const T = GC.track;
    let message = '';
    let busy = '';   // 正在等哪一個 AI：judge 或 advise

    function nextSteps(ind, res) {
      const s = T.suggest(ind, res, app.track);
      if (!s.items.length && !s.action) return '';
      const link = ([name, url]) => `<a href="${esc(url)}" target="_blank" rel="noopener">${esc(name)}</a>`;
      const industry = `<label class="override sub">產業方向 <select class="select select--auto" data-industry><option value="">請選擇</option>
        ${Object.entries(GC.resources.INDUSTRIES).map(([k, v]) => `<option value="${k}" ${k === app.track.industry ? 'selected' : ''}>${esc(v.label)}</option>`).join('')}</select></label>`;
      return `<section class="next no-print"><h4>下一步可以做什麼</h4>
        ${s.action ? `<p class="flush">${esc(s.action)} ${GC.components.statusTag('AI 建議')}</p>` : ''}
        <ul class="next__list">${s.items.map((x) => `<li><b>${esc(x.title)}</b><br>${esc(x.text)}
          ${x.links.length ? `<span class="next__links">${x.links.map(link).join('')}</span>` : ''}${x.pickIndustry ? industry : ''}</li>`).join('')}</ul></section>`;
    }

    function card({ ind, res }) {
      const st = cfg.STATUS[res.status];
      const by = { program: '程式計算', ai: res.demo ? 'AI 判定（範例預寫）' : 'AI 判定', user: '你的決定' }[res.by];
      const quotes = (res.evidence || []).map((e) => `<blockquote class="quote">${esc(e.quote)}<cite>${esc(e.title)}</cite></blockquote>`).join('');
      const goal = ind.type === 'quality' ? `標準：${esc(ind.criteria)}` : '';
      let control = '';
      if (T.needsGrade(ind) && res.status !== 'met') {
        control = '<a class="btn btn--small" href="#/calc">試算這學期要考幾分</a>';
      } else if (ind.type === 'manual') {
        control = `<label class="chk"><input type="checkbox" data-done ${ind.done ? 'checked' : ''}> 我準備好了</label>`;
      } else if (ind.type === 'quality') {
        const opt = (v, text) => `<option value="${v}" ${(ind.override || '') === v ? 'selected' : ''}>${text}</option>`;
        control = `<label class="override sub">我的判斷 <select class="select select--auto" data-override>
          ${opt('', '照 AI 判定')}${opt('met', '達成')}${opt('partial', '部分達成')}${opt('nodata', '證據不足')}</select></label>`;
      }
      return `<article class="card result result--${st.cls || 'none'}" data-id="${esc(ind.id)}">
        <div class="result__head"><h3>${esc(ind.name)}</h3><span class="result__status ${st.cls}">${st.label}</span></div>
        ${goal ? `<p class="sub flush">${goal}</p>` : ''}
        <p class="flush">${esc(res.text)}</p>
        ${quotes}
        ${res.missing ? `<p class="flush"><b>還缺：</b>${esc(res.missing)}</p>` : ''}
        ${res.note ? `<p class="note">${esc(res.note)}</p>` : ''}
        ${res.stale ? '<p class="note warn">紀錄或標準改過了，這個判定可能過時，建議重新判定。</p>' : ''}
        ${nextSteps(ind, res)}
        <div class="result__foot"><span class="sub">${by}｜${esc(cfg.SOURCES[ind.source])}${ind.sourceUrl ? `（<a href="${esc(ind.sourceUrl)}" target="_blank" rel="noopener">${esc(ind.sourceYear)}</a>）` : ''}</span>
          <span class="no-print">${control}</span></div>
      </article>`;
    }

    function draw() {
      const t = app.track;
      if (!t.indicators.length) {
        view.innerHTML = `<header class="step-head"><h1>判定結果</h1></header>
          <div class="card"><p class="flush">還沒有指標可以判定。先寫下目標，或回首頁看範例。</p>
          <div class="step-nav__group gap-top"><a class="btn btn--primary" href="#/goal">寫下目標</a><a class="btn" href="#/">看範例</a></div></div>${tools()}`;
        return;
      }
      const s = T.summarize(t.indicators, t.records, app.state.courses);
      const open = s.results.filter((x) => x.res.status !== 'met');
      const exps = t.records.filter((r) => r.kind === 'exp').sort((a, b) => String(b.start).localeCompare(String(a.start)));
      const quality = t.indicators.filter((x) => x.type === 'quality').length;
      const adviseCount = T.buildAdviseRequest(s.results, t).inds.length;
      const sent = T.aiRecords(t.records).length;

      view.innerHTML = `
        ${t.demo ? `<div class="alert alert--warn no-print">這是範例「${esc(t.demo)}」，人物虛構${s.results.some((x) => x.res.demo) ? '，AI 回覆是預先寫好的' : ''}。</div>` : ''}
        <header class="step-head gap-top"><h1>${esc(t.goal || '我的大學目標')}</h1></header>
        <div class="card verdict">
          <div class="kpi__value">${s.met} / ${s.total}<span class="kpi__unit">項達成</span></div>
          <div class="bar" aria-hidden="true"><i style="width:${(s.met / s.total) * 100}%"></i></div>
          <p>${open.length ? `還沒完成：${open.map((x) => esc(x.ind.name)).join('、')}` : '每一項都達成了。'}</p>
        </div>
        ${quality ? `<div class="judge no-print">
          <button class="btn btn--primary" type="button" id="judge" ${busy || !GC.ai.available || !exps.length ? 'disabled' : ''}>${busy === 'judge' ? 'AI 判定中…' : s.pending ? `請 AI 判定（${s.pending} 項待判定）` : '重新判定'}</button>
          <p class="note">${GC.ai.available
            ? `會把 ${quality} 項質性標準和 ${sent} 筆經歷${exps.length > sent ? `（共 ${exps.length} 筆，只送最近的）` : ''}送到 AI 服務（Groq）。你的目標原文和成績不會送出。`
            : '這個版本還沒接上 AI，可以在每一項用「我的判斷」自己決定。'}</p></div>` : ''}
        <div id="msg" role="status">${message ? `<div class="alert">${esc(message)}</div>` : ''}</div>
        <h2>逐項結果</h2>
        ${adviseCount && GC.ai.available ? `<div class="advise no-print"><button class="btn" type="button" id="advise" ${busy ? 'disabled' : ''}>${busy === 'advise' ? 'AI 想建議中…' : '請 AI 給更貼近我的建議'}</button>
          <p class="note">會送出 ${adviseCount} 項未達成指標的名稱、缺少的證據和產業方向，不含經歷和成績。</p></div>` : ''}
        ${open.length ? `<p class="note no-print">日期和連結查證於 ${esc(GC.resources.CHECKED)}，報名前請以官方頁面為準。</p>` : ''}
        <div class="stack">${s.results.map(card).join('')}</div>
        ${exps.length ? `<h2>經歷總覽</h2><div class="card tbl-scroll"><table><thead><tr><th>時間</th><th>經歷</th><th>內容</th></tr></thead><tbody>
          ${exps.map((r) => `<tr><td class="nowrap">${esc([r.start, r.end].filter(Boolean).join(' 到 ') || '–')}</td>
            <td><b>${esc(r.title)}</b><br><span class="sub">${esc([cfg.CATEGORIES[r.category], r.role].filter(Boolean).join('，'))}</span></td><td>${esc(r.detail)}</td></tr>`).join('')}
        </tbody></table></div>` : ''}
        <p class="note">AI 判定僅供自我檢查，不代表學校或任何單位的審查結果。官方規定請以最新公告為準。</p>
        ${tools()}`;
    }

    function tools() {
      return `<div class="step-nav no-print"><a class="btn" href="#/records">去補紀錄</a>
        <div class="step-nav__group"><button class="btn" type="button" id="print">列印或存成 PDF</button>
          <button class="btn" type="button" id="export">下載備份</button>
          <label class="btn">匯入備份<input type="file" accept=".json,application/json" class="visually-hidden" id="import"></label>
          <button class="btn btn--danger" type="button" id="clear">清除全部</button></div></div>`;
    }

    async function judge() {
      const t = app.track;
      const req = T.buildJudgeRequest(t.indicators, t.records);
      busy = 'judge';
      message = '';
      draw();
      try {
        const judged = T.checkJudgement(await GC.ai.judge(req.payload), req.inds, req.recs);
        let miss = 0;
        app.track.indicators.forEach((x) => {
          if (x.type !== 'quality') return;
          if (judged[x.id]) x.ai = judged[x.id];
          else miss += 1;
        });
        app.saveTrack();
        if (miss) message = `AI 漏掉了 ${miss} 項，可以再按一次，或自己判斷。`;
      } catch (err) {
        message = err.message;
      }
      busy = '';
      if (view.isConnected) draw();
    }

    async function advise() {
      const t = app.track;
      const { results } = T.summarize(t.indicators, t.records, app.state.courses);
      const industry = t.industry;
      const req = T.buildAdviseRequest(results, t);
      busy = 'advise';
      message = '';
      draw();
      try {
        const advice = T.checkAdvice(await GC.ai.advise(req.payload), req.inds, industry);
        app.track.indicators.forEach((x) => { if (advice[x.id]) x.advice = advice[x.id]; });
        app.saveTrack();
        if (!Object.keys(advice).length) message = 'AI 這次沒有給出可用的建議，可以再試一次。';
      } catch (err) {
        message = err.message;
      }
      busy = '';
      if (view.isConnected) draw();
    }

    view.addEventListener('click', (e) => {
      const id = e.target.id;
      if (id === 'judge') judge();
      if (id === 'advise') advise();
      if (id === 'print') window.print();
      if (id === 'export') GC.trackStore.exportAll(app.track, app.state);
      if (id === 'clear' && confirm('會清掉目標、紀錄和成績試算的所有資料，而且無法復原。\n確定嗎？（建議先下載備份）')) {
        app.reset();
        app.track = GC.trackStore.empty();
        app.saveTrack();
        app.go('');
      }
    });
    view.addEventListener('change', (e) => {
      if (e.target.id === 'import' && e.target.files[0]) {
        GC.trackStore.importAll(e.target.files[0]).then((d) => {
          if (app.track.records.length && !app.track.demo && !confirm('匯入會取代目前的資料，要繼續嗎？')) return;
          app.track = d.track;
          app.state = d.calc;
          app.save();
          app.saveTrack();
          message = '';
          draw();
        }).catch((err) => {
          message = `匯入失敗：${err instanceof SyntaxError ? '這不是 JSON 檔' : err.message}`;
          draw();
          const box = view.querySelector('#msg');
          if (box) box.scrollIntoView({ block: 'center' });
          else alert(message);
        });
        return;
      }
      if ('industry' in e.target.dataset) {
        app.track.industry = e.target.value;
        app.saveTrack();
        draw();
        return;
      }
      const ind = app.track.indicators.find((x) => x.id === e.target.closest('[data-id]')?.dataset.id);
      if (!ind) return;
      if ('done' in e.target.dataset) ind.done = e.target.checked;
      if ('override' in e.target.dataset) ind.override = e.target.value || null;
      app.saveTrack();
      draw();
    });
    draw();
  },
};
