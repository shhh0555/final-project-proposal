// 進入點：管理全站狀態和路由（用網址 # 後面的文字切換頁面）
window.GC = window.GC || {};

(function () {
  const { storage, trackStore, config } = GC;

  const app = {
    state: storage.load() || storage.newState(),   // 成績試算
    track: trackStore.load(),                      // 目標、指標、紀錄
    ui: { itemsCourse: 0 },   // 只在這次瀏覽有效的畫面狀態，不存檔
    save() { storage.save(app.state); },
    saveTrack() {
      document.getElementById('save-warning').hidden = trackStore.save(app.track);
      showCalc();
    },
    go(route) { location.hash = `#/${route}`; },
    reset() {
      storage.clear();
      app.state = storage.newState();
      app.ui = { itemsCourse: 0 };
      app.save();
    },
  };
  GC.app = app;

  // 目標需要成績時才出現成績試算；已經填過科目的人也要找得到自己的資料
  function showCalc() {
    document.getElementById('nav-calc').hidden =
      !app.track.indicators.some(GC.track.needsGrade) && !app.state.courses.length;
  }

  const step = (key, title) => ({ title, render: GC.steps[key].render, nav: 'calc' });
  const routes = {
    '': GC.pages.home,
    goal: GC.pages.goal,
    records: GC.pages.records,
    report: GC.pages.report,
    calc: step('welcome', '成績試算'),
    setup: step('setup', '學期與目標'),
    courses: step('courses', '新增科目'),
    items: step('items', '評分項目'),
    result: step('result', '分析結果'),
    about: { title: '使用說明', render: GC.steps.about.render },
  };

  // 防止跳過必要步驟：沒有科目不能填項目，沒有項目不能看結果
  function guard(key) {
    const C = app.state.courses;
    if ((key === 'items' || key === 'result') && !C.length) return 'courses';
    if (key === 'result' && C.some((c) => !c.items.length)) return 'items';
    return null;
  }

  function render() {
    let key = location.hash.replace(/^#\/?/, '');
    if (!Object.hasOwn(routes, key)) key = '';

    const redirect = guard(key);
    if (redirect) {
      app.go(redirect);
      return;
    }

    const stepNo = config.STEPS.findIndex((s) => s.key === key) + 1;
    if (stepNo > app.state.progress.maxStep) {
      app.state.progress.maxStep = stepNo;
      app.save();
    }

    document.getElementById('progress').innerHTML =
      stepNo > 0 ? GC.components.progressBar(stepNo, app.state.progress.maxStep) : '';

    showCalc();
    const nav = routes[key].nav || key;
    document.querySelectorAll('.site-nav a').forEach((a) => {
      if (a.getAttribute('href') === `#/${nav}`) a.setAttribute('aria-current', 'page');
      else a.removeAttribute('aria-current');
    });

    // 每次換一個新的容器，避免上一頁綁的事件殘留
    const old = document.getElementById('view');
    const view = document.createElement('div');
    view.id = 'view';
    old.replaceWith(view);
    routes[key].render(view, app);

    document.title = `${routes[key].title}｜大學目標設定與行動紀錄`;
    window.scrollTo(0, 0);
  }

  window.addEventListener('hashchange', render);
  render();
})();
