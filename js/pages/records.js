// 紀錄頁：經歷和成績放在同一個地方，填一次就能給所有指標用
window.GC = window.GC || {};
GC.pages = GC.pages || {};

GC.pages.records = {
  title: '紀錄',
  render(view, app) {
    const { esc } = GC.utils;
    const cfg = GC.trackConfig;
    const T = GC.track;
    const t = app.track;
    const $ = (s) => view.querySelector(s);
    const options = (map, cur) => Object.entries(map)
      .map(([k, v]) => `<option value="${k}" ${k === cur ? 'selected' : ''}>${esc(v.label || v)}</option>`).join('');
    let kind = 'exp';
    let editing = null;

    view.innerHTML = `
      <header class="step-head"><h1>紀錄</h1>
        <p class="sub">經歷會拿來判定質性指標，成績只留在你的瀏覽器由程式計算。</p></header>
      <form class="card" id="form" novalidate></form>
      <h2>已經記下的 <span class="sub">${t.records.length ? `${t.records.length} 筆` : ''}</span></h2>
      <div class="stack" id="list"></div>
      <div class="step-nav"><a class="btn" href="#/goal">上一步</a><a class="btn btn--primary" href="#/report">看判定結果</a></div>`;

    const month = (f, label, v) => `<div class="field"><label for="${f}">${label}</label>
      <input class="input" id="${f}" name="${f}" type="month" placeholder="2026-09" value="${esc(v)}"></div>`;

    function drawForm(r = {}) {
      const tab = (k, text) => `<button class="tab ${kind === k ? 'tab--active' : ''}" type="button" data-kind="${k}" aria-pressed="${kind === k}" ${editing ? 'disabled' : ''}>${text}</button>`;
      const metric = r.metric || 'semester_avg';
      $('#form').innerHTML = `
        <div class="tabs">${tab('exp', '經歷')}${tab('score', '成績或檢定')}</div>
        <div class="grid-2">
        ${kind === 'exp' ? `
          <div class="field"><label for="title">名稱</label><input class="input" id="title" name="title" maxlength="60" placeholder="例如 偏鄉小學課輔" value="${esc(r.title)}"></div>
          <div class="field"><label for="category">類別</label><select class="select" id="category" name="category">${options(cfg.CATEGORIES, r.category || 'project')}</select></div>
          <div class="field"><label for="role">你的角色</label><input class="input" id="role" name="role" maxlength="40" placeholder="例如 國語科老師" value="${esc(r.role)}"></div>
          <div class="field"><label for="hours">總時數（選填）</label><input class="input" id="hours" name="hours" type="number" min="0" step="any" value="${esc(r.hours)}"></div>
          ${month('start', '開始月份', r.start)}${month('end', '結束月份（進行中可空白）', r.end)}
          <div class="field field--full"><label for="detail">具體做了什麼</label>
            <textarea class="input" id="detail" name="detail" rows="3" maxlength="${cfg.DETAIL_MAX}" placeholder="做了什麼、用什麼方法、產出什麼結果">${esc(r.detail)}</textarea>
            <p class="hint">最多 ${cfg.DETAIL_MAX} 字。AI 只看得到你寫的，所以「辦了 3 場 20 人的工作坊」比「參與活動」有用；請不要寫到別人的個資。</p></div>`
        : `
          <div class="field"><label for="metric">項目</label><select class="select" id="metric" name="metric">${options(cfg.METRICS, metric)}</select></div>
          ${metric === 'course_score' ? `<div class="field"><label for="title">科目名稱</label><input class="input" id="title" name="title" maxlength="60" value="${esc(r.title)}"></div>` : ''}
          <div class="field"><label for="value">數值</label><input class="input" id="value" name="value" type="number" min="0" max="${cfg.METRICS[metric].max}" step="any" value="${esc(r.value)}">
            <p class="hint">${cfg.METRICS[metric].better === 'low' ? '前 38% 就填 38' : `最高 ${cfg.METRICS[metric].max}`}</p></div>
          ${month('start', '取得月份', r.start)}`}
        </div>
        <div id="err" role="alert"></div>
        <div class="step-nav__group gap-top">
          <button class="btn btn--primary" type="submit">${editing ? '儲存修改' : '加入紀錄'}</button>
          ${editing ? '<button class="btn" type="button" data-cancel>取消</button>' : ''}
        </div>`;
    }

    const read = () => Object.fromEntries(new FormData($('#form')));

    function drawList() {
      view.querySelector('h2 .sub').textContent = t.records.length ? `${t.records.length} 筆` : '';
      const list = [...t.records].sort((a, b) => String(b.start).localeCompare(String(a.start)));
      $('#list').innerHTML = list.map((r) => {
        const m = cfg.METRICS[r.metric];
        const head = r.kind === 'exp' ? r.title : r.metric === 'course_score' ? r.title : m.label;
        const tags = r.kind === 'exp' ? cfg.CATEGORIES[r.category] : '成績';
        const meta = r.kind === 'exp'
          ? [r.role, [r.start, r.end].filter(Boolean).join(' 到 '), r.hours ? `${r.hours} 小時` : ''].filter(Boolean).join('，')
          : [`${r.value}${m.unit ? ` ${m.unit}` : ''}`, r.start].filter(Boolean).join('，');
        return `<div class="card" data-id="${esc(r.id)}">
          <div class="course-form__head"><span><b>${esc(head)}</b> ${GC.components.statusTag(tags)}</span>
            <span class="course-form__tools"><button class="btn btn--text" type="button" data-act="edit" aria-label="修改 ${esc(head)}">修改</button>
            <button class="btn btn--text btn--danger" type="button" data-act="del" aria-label="刪除 ${esc(head)}">刪除</button></span></div>
          <p class="sub flush">${esc(meta)}</p>${r.detail ? `<p class="flush">${esc(r.detail)}</p>` : ''}</div>`;
      }).join('') || '<div class="card sub">還沒有紀錄。先加一筆最近做過的事。</div>';
    }

    $('#form').addEventListener('click', (e) => {
      const k = e.target.closest('[data-kind]');
      if (k) { kind = k.dataset.kind; drawForm(); }
      if (e.target.closest('[data-cancel]')) { editing = null; drawForm(); }
    });
    $('#form').addEventListener('change', (e) => {
      if (e.target.name === 'metric') drawForm({ ...read(), title: '' });
    });
    $('#form').addEventListener('submit', (e) => {
      e.preventDefault();
      const d = read();
      const draft = {
        ...d, kind, title: (d.title || '').trim(), start: d.start || '', end: d.end || '',
        value: d.value === '' || d.value == null ? null : Number(d.value),
        hours: d.hours === '' || d.hours == null ? null : Number(d.hours),
      };
      const err = T.validateRecord(draft);
      if (err) { $('#err').innerHTML = `<div class="alert">${esc(err)}</div>`; return; }
      const rec = T.normalizeRecord({ ...draft, id: editing });
      if (editing) t.records = t.records.map((r) => (r.id === editing ? rec : r));
      else t.records.push(rec);
      editing = null;
      app.saveTrack();
      drawForm();
      drawList();
      $('#form').querySelector('input').focus();
    });
    $('#list').addEventListener('click', (e) => {
      const b = e.target.closest('[data-act]');
      if (!b) return;
      const id = b.closest('[data-id]').dataset.id;
      const r = t.records.find((x) => x.id === id);
      if (b.dataset.act === 'edit') {
        kind = r.kind;
        editing = id;
        drawForm(r);
        $('#form').scrollIntoView({ block: 'center' });
      } else if (confirm('要刪除這筆紀錄嗎？')) {
        t.records = t.records.filter((x) => x.id !== id);
        if (editing === id) { editing = null; drawForm(); }
        app.saveTrack();
        drawList();
      }
    });

    drawForm();
    drawList();
  },
};
