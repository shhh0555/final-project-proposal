// 首頁：說一句目標，或直接看範例
window.GC = window.GC || {};
GC.pages = GC.pages || {};

GC.pages.home = {
  title: '首頁',
  render(view, app) {
    const { esc } = GC.utils;
    const has = app.track.indicators.length || app.track.records.length;
    view.innerHTML = `
      <section class="hero">
        <h1 class="hero__title">你的大學目標，走到哪了？</h1>
        <p class="hero__lead">用一句話寫下目標，AI 幫你拆成可以檢查的指標，再對照你的紀錄，告訴你哪些做到了、還缺什麼證據。</p>
        <div class="step-nav__group">
          <a class="btn btn--primary" href="#/goal">${app.track.goal ? '繼續編輯目標' : '寫下我的目標'}</a>
          ${has ? '<a class="btn" href="#/report">看判定結果</a>' : ''}
        </div>
      </section>

      <h2>先看範例</h2>
      <p class="sub">人物是虛構的，AI 回覆是預先寫好的，不用連線也能看完整流程。</p>
      <div class="courses">
        ${GC.examples.map((x) => `<button class="card example" type="button" data-ex="${x.id}">
          <span class="example__label">${esc(x.label)}</span><span class="sub">「${esc(x.goal)}」</span></button>`).join('')}
      </div>

      <h2>誰負責判斷</h2>
      <div class="courses">
        <div class="card"><h3>AI 負責理解</h3><p class="sub">把目標拆成指標，判斷經歷有沒有符合標準，而且一定要引用你的紀錄。</p></div>
        <div class="card"><h3>程式負責計算</h3><p class="sub">分數、排名、累積月數都由程式算，也會檢查 AI 引用的內容是不是真的。</p></div>
        <div class="card"><h3>你負責決定</h3><p class="sub">每個指標和判定都可以改。AI 的建議不是官方規定。</p></div>
      </div>`;

    view.addEventListener('click', (e) => {
      const b = e.target.closest('[data-ex]');
      if (!b) return;
      if (has && !app.track.demo && !confirm('載入範例會取代你目前的目標和紀錄，要繼續嗎？\n（想保留的話，先到「判定結果」下載備份）')) return;
      app.track = GC.loadExample(b.dataset.ex);
      app.saveTrack();
      app.go('report');
    });
  },
};
