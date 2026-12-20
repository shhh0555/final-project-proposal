// 目標與紀錄的存取；備份檔同時包含成績試算
window.GC = window.GC || {};

GC.trackStore = (function () {
  const { STORAGE_KEY, DATA_VERSION, GOAL_MAX } = GC.trackConfig;

  const empty = () => ({ version: DATA_VERSION, goal: '', indicators: [], records: [], demo: '', industry: '' });

  function migrate(d) {
    if (!d || typeof d !== 'object' || !Array.isArray(d.indicators) || !Array.isArray(d.records)) {
      throw new Error('檔案格式不符，請確認是從本站匯出的備份');
    }
    if ((d.version || 1) > DATA_VERSION) throw new Error('這份資料來自較新的版本');
    return {
      ...empty(),
      goal: String(d.goal || '').slice(0, GOAL_MAX),
      demo: String(d.demo || ''),
      industry: GC.resources.INDUSTRIES[d.industry] ? d.industry : '',
      indicators: d.indicators
        .map((x) => GC.track.normalizeIndicator(x, GC.trackConfig.SOURCES[x && x.source] ? x.source : 'user')).filter(Boolean),
      records: d.records.map(GC.track.normalizeRecord).filter(Boolean),
    };
  }

  function load() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      return raw ? migrate(JSON.parse(raw)) : empty();
    } catch (e) {
      return empty();
    }
  }

  function save(t) {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(t));
      return true;
    } catch (e) {
      return false;
    }
  }

  function exportAll(track, calc) {
    const blob = new Blob([JSON.stringify({ app: 'uni-track', track, calc }, null, 2)], { type: 'application/json' });
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = '大學歷程備份.json';
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(a.href), 1000);
  }

  async function importAll(file) {
    const d = JSON.parse(await file.text());
    if (d.app !== 'uni-track') throw new Error('這不是本站的備份檔');
    return { track: migrate(d.track), calc: GC.storage.migrate(d.calc) };
  }

  return { empty, migrate, load, save, exportAll, importAll };
})();
