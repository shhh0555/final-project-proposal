// 目標頁：AI 拆解、套用官方規定、手動新增，最後都變成同一種可編輯的指標
window.GC = window.GC || {};
GC.pages = GC.pages || {};

GC.pages.goal = {
  title: '目標',
  render(view, app) {
    const { esc, num } = GC.utils;
    const cfg = GC.trackConfig;
    const T = GC.track;
    const t = app.track;
    const $ = (s) => view.querySelector(s);
    const options = (map, cur) => Object.entries(map)
      .map(([k, v]) => `<option value="${k}" ${k === cur ? 'selected' : ''}>${esc(v.label || v)}</option>`).join('');

    view.innerHTML = `
      <header class="step-head"><h1>目標</h1>
        <p class="sub">寫得越具體，拆得越準。例如：「畢業前成為懂空間資料、做得出 PropTech 作品的地政系學生」。</p></header>
      <div class="card">
        <div class="field">
          <label for="goal">用一句話寫下你的目標</label>
          <textarea class="input" id="goal" rows="3" maxlength="${cfg.GOAL_MAX}">${esc(t.goal)}</textarea>
        </div>
        <div id="match"></div>
        <div class="step-nav__group gap-top">
          <button class="btn btn--primary" type="button" id="split" ${GC.ai.available ? '' : 'disabled'}>用 AI 拆成指標</button>
        </div>
        <p class="note">${GC.ai.available
          ? '按下後，這句話會送到 AI 服務（Groq）處理，請不要寫姓名或學號。'
          : '這個版本還沒接上 AI，可以先套用官方規定或手動新增指標。'}</p>
        <div id="msg" role="status"></div>
      </div>

      <details class="card gap-top" ${t.indicators.length ? '' : 'open'}>
        <summary>套用官方規定（政大雙主修、國際交換）</summary>
        <div class="solver gap-top">
          <select class="select select--auto" id="rule" aria-label="選擇規定">
            ${GC.rules.map((r) => `<option value="${r.id}">${esc(r.title)}</option>`).join('')}
          </select>
          <button class="btn" type="button" id="use-rule">套用</button>
        </div>
        <p class="note" id="rule-note"></p>
      </details>

      <h2>我的指標 <span class="sub" id="count"></span></h2>
      <p class="sub">請檢查一次：不適合的刪掉，標準和數字可以直接改。</p>
      <div class="stack" id="list"></div>
      <button class="btn btn--ghost btn--wide" type="button" id="add">＋ 手動新增指標</button>
      <div class="step-nav"><span></span><a class="btn btn--primary" href="#/records">下一步：填紀錄</a></div>`;

    function detail(x) {
      if (x.type === 'number') {
        return `<div class="field"><label>看哪個數字</label><select class="select" data-f="metric">${options(cfg.METRICS, x.metric)}</select></div>
          ${x.metric === 'course_score' ? `<div class="field"><label>科目名稱</label><input class="input" data-f="courseName" maxlength="30" value="${esc(x.courseName)}"></div>` : ''}
          <div class="field"><label>${cfg.METRICS[x.metric].better === 'low' ? '目標（前幾 % 以內）' : '目標（至少）'}</label><input class="input" type="number" min="0" step="any" data-f="target" value="${esc(x.target)}"></div>`;
      }
      if (x.type === 'sum') {
        return `<fieldset class="picks field--full"><legend>累積哪幾類（可複選）</legend>
            ${Object.entries(cfg.CATEGORIES).map(([k, v]) => `<label class="chk"><input type="checkbox" data-f="categories" value="${k}" ${x.categories.includes(k) ? 'checked' : ''}> ${esc(v)}</label>`).join('')}</fieldset>
          <div class="field"><label>目標</label><input class="input" type="number" min="0" step="any" data-f="target" value="${esc(x.target)}"></div>
          <div class="field"><label>單位</label><select class="select" data-f="unit">${options(cfg.UNITS, x.unit)}</select>
            <p class="hint">個月：用紀錄的起訖月份自動算</p></div>`;
      }
      return `<div class="field field--full"><label>${x.type === 'quality' ? '達成標準' : '要準備什麼'}</label><textarea class="input" rows="2" maxlength="160" data-f="criteria">${esc(x.criteria)}</textarea></div>`;
    }

    function drawList() {
      $('#count').textContent = t.indicators.length ? `${t.indicators.length} 項` : '';
      $('#list').innerHTML = t.indicators.map((x) => `<div class="card" data-id="${esc(x.id)}">
        <div class="course-form__head">
          <span>${GC.components.statusTag(cfg.SOURCES[x.source], x.source === 'rule' ? 'good' : '')}
            ${x.sourceUrl ? `<a class="sub" href="${esc(x.sourceUrl)}" target="_blank" rel="noopener">${esc(x.sourceYear)}公告</a>` : ''}</span>
          <button class="btn btn--text btn--danger" type="button" data-act="del" aria-label="刪除 ${esc(x.name)}">刪除</button>
        </div>
        <div class="grid-2">
          <div class="field"><label>指標名稱</label><input class="input" data-f="name" maxlength="40" value="${esc(x.name)}"></div>
          <div class="field"><label>類型</label><select class="select" data-f="type">${options(cfg.TYPES, x.type)}</select>
            <p class="hint">${cfg.TYPES[x.type].hint}。判定方式：${cfg.TYPES[x.type].judge}</p></div>
          ${detail(x)}
        </div>
        ${x.why ? `<p class="note">為什麼需要：${esc(x.why)}</p>` : ''}
      </div>`).join('') || '<div class="card sub">還沒有指標。用上面的 AI、官方規定，或自己新增一項。</div>';
      // 標籤和欄位配對，讓報讀軟體念得出來，點標籤也能聚焦
      $('#list').querySelectorAll('.field').forEach((f, i) => {
        const el = f.querySelector('input,select,textarea');
        el.id = `f${i}`;
        f.querySelector('label').htmlFor = el.id;
      });
    }

    function drawMatch() {
      const hits = T.matchRules(t.goal);
      $('#match').innerHTML = hits.length ? `<div class="alert alert--warn">這個目標有官方規定，建議直接套用，比 AI 猜的準：
        <div class="alert__actions">${hits.map((r) => `<button class="btn btn--small" type="button" data-rule="${r.id}">套用「${esc(r.title)}」</button>`).join('')}</div></div>` : '';
    }

    function drawRuleNote() {
      const r = GC.rules.find((x) => x.id === $('#rule').value);
      $('#rule-note').innerHTML = `${esc(r.note)} 資料：<a href="${esc(r.url)}" target="_blank" rel="noopener">${esc(r.year)}官方公告</a>，申請前請以最新公告為準。`;
    }

    function say(text, cls = '') {
      $('#msg').innerHTML = text ? `<div class="alert ${cls}">${esc(text)}</div>` : '';
    }

    function useRule(id) {
      const rule = GC.rules.find((r) => r.id === id);
      const have = new Set(t.indicators.map((x) => x.name));
      const fresh = T.fromRule(rule).filter((x) => !have.has(x.name));
      t.indicators.unshift(...fresh);
      app.saveTrack();
      drawList();
      say(fresh.length ? `已加入 ${fresh.length} 項官方規定的指標。` : '這份規定的指標都已經加過了。', 'alert--ok');
    }

    $('#goal').addEventListener('input', (e) => {
      t.goal = e.target.value;
      app.saveTrack();
      drawMatch();
    });
    $('#rule').addEventListener('change', drawRuleNote);
    $('#use-rule').addEventListener('click', () => useRule($('#rule').value));
    $('#match').addEventListener('click', (e) => {
      const b = e.target.closest('[data-rule]');
      if (b) useRule(b.dataset.rule);
    });

    $('#split').addEventListener('click', async () => {
      const goal = t.goal.trim();
      if (goal.length < 4) { say('先寫一句目標，至少 4 個字。'); return; }
      const old = t.indicators.filter((x) => x.source === 'ai').length;
      if (old && !confirm(`會重新產生 AI 指標，取代目前 ${old} 項 AI 建議（包含你改過的）。\n官方規定和自己新增的會保留。要繼續嗎？`)) return;
      const btn = $('#split');
      btn.disabled = true;
      btn.textContent = 'AI 拆解中…';
      say('');
      try {
        const reply = await GC.ai.decompose(goal);
        if (reply.status === 'unclear') {
          say(`這個目標還不夠具體。${reply.message || '試著補上領域、想做的事或想達到的程度。'}`, 'alert--warn');
        } else {
          const fresh = T.fromAI(reply);
          if (!fresh.length) throw new Error('AI 沒有給出可用的指標，請再試一次。');
          t.indicators = [...t.indicators.filter((x) => x.source !== 'ai'), ...fresh];
          t.demo = '';
          app.saveTrack();
          drawList();
          say(`拆成 ${fresh.length} 項了，往下檢查一次再開始填紀錄。`, 'alert--ok');
        }
      } catch (err) {
        say(err.message);
      }
      btn.disabled = false;
      btn.textContent = '用 AI 拆成指標';
    });

    $('#add').addEventListener('click', () => {
      t.indicators.push(T.normalizeIndicator({ name: '新指標', type: 'quality', criteria: '寫下怎樣才算達成' }, 'user'));
      app.saveTrack();
      drawList();
      const inputs = view.querySelectorAll('[data-f="name"]');
      inputs[inputs.length - 1].select();
    });

    $('#list').addEventListener('change', (e) => {
      const f = e.target.dataset.f;
      const i = t.indicators.findIndex((x) => x.id === e.target.closest('[data-id]')?.dataset.id);
      if (!f || i < 0) return;
      const cur = t.indicators[i];
      let val = f === 'target' ? num(e.target.value) : e.target.value;
      if (f === 'categories') {
        val = [...e.target.closest('fieldset').querySelectorAll(':checked')].map((c) => c.value);
        if (!val.length) { e.target.checked = true; return; }   // 至少要留一類
      }
      // 改了標準，之前自己改判的結果就不適用了；AI 判定則由指紋自動標成過期
      const next = T.normalizeIndicator({ ...cur, [f]: val, override: ['criteria', 'type'].includes(f) ? null : cur.override }, 'user');
      if (!next) { e.target.value = cur.name; return; }
      // 官方規定被改過就不再是官方規定，標籤和來源連結都要拿掉
      const wasRule = cur.source === 'rule';
      t.indicators[i] = wasRule ? { ...next, sourceUrl: '', sourceYear: '' } : { ...next, source: cur.source };
      app.saveTrack();
      if (wasRule || f === 'type' || f === 'metric') drawList();
      else if (f !== 'categories') e.target.value = t.indicators[i][f] ?? '';
    });

    $('#list').addEventListener('click', (e) => {
      if (!e.target.closest('[data-act="del"]')) return;
      const id = e.target.closest('[data-id]').dataset.id;
      const x = t.indicators.find((k) => k.id === id);
      if (!confirm(`要刪除「${x.name}」嗎？`)) return;
      t.indicators = t.indicators.filter((k) => k.id !== id);
      app.saveTrack();
      drawList();
    });

    drawMatch();
    drawRuleNote();
    drawList();
  },
};
