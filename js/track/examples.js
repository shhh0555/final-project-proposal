// 三組示範：人物與內容都是虛構，AI 的回覆是預先寫好的，沒有連線也能看完整流程
// 載入時一樣會經過 logic.js 的整理和查核，和真的 AI 回覆走同一條路
window.GC = window.GC || {};

(function () {
  const q = (name, criteria, why) => ({ name, type: 'quality', criteria, why });
  const score = (metric, value, start, title = '') => ({ kind: 'score', metric, value, start, title });
  const exp = (category, title, role, start, end, detail) =>
    ({ kind: 'exp', category, title, role, start, end, detail });

  GC.examples = [
    {
      id: 'proptech',
      label: '地政系：空間資料＋PropTech',
      goal: '畢業前成為懂空間資料、做得出 PropTech 作品的地政系學生',
      indicators: [
        { name: '持續累積空間資料實作', type: 'sum', categories: ['project', 'research'], unit: 'months', target: 12, why: '對應「懂空間資料」' },
        q('獨立設計過實地調查', '自己設計調查表，並實際到現場蒐集資料', '對應「懂空間資料」的來源和品質'),
        q('完成 PropTech 作品', '用空間資料解決居住或房地產問題，並有公開的成果', '對應「做得出 PropTech 作品」'),
        { name: '空間資料相關學習', type: 'sum', categories: ['learning'], unit: 'count', target: 3, why: '對應「懂空間資料」的基礎' },
        q('能向他人說明作品', '在課堂以外的場合介紹過自己的作品', '讓作品有機會得到真實回饋'),
      ],
      records: [
        exp('project', '租屋通勤地圖', '課堂專案', '2026-04', '2026-06', '用 QGIS 整理 300 筆租屋資料，做成通勤時間地圖，作為期末報告繳交。'),
        exp('learning', '地理資訊系統', '修課', '2026-02', '2026-06', '學習圖層套疊和空間分析。'),
        exp('learning', 'Python 資料處理工作坊', '學員', '2025-11', '2025-11', '兩天工作坊，練習清理表格資料。'),
        exp('research', '步行環境調查', '研究助理', '2025-09', '2026-01', '自己設計調查表，每週到現場記錄人行道寬度，完成 4 個里的步行環境地圖。'),
      ],
      reply: [
        { id: 'I1', verdict: 'met', evidence: [{ record_id: 'R4', quote: '自己設計調查表，每週到現場記錄人行道寬度' }], reason: '調查表是自己設計的，也實際到現場蒐集資料。', missing: '' },
        { id: 'I2', verdict: 'partial', evidence: [{ record_id: 'R1', quote: '用 QGIS 整理 300 筆租屋資料，做成通勤時間地圖' }], reason: '有用空間資料處理租屋問題，但成果只作為期末報告繳交。', missing: '把成果公開，例如做成網頁地圖或放進作品集。' },
        { id: 'I3', verdict: 'insufficient', evidence: [], reason: '紀錄裡沒有課堂以外的介紹或發表。', missing: '一次課外分享，例如成果展、社團分享或競賽簡報。' },
      ],
    },
    {
      id: 'mis',
      label: '跨領域：雙主修資管',
      goal: '申請政大資管系雙主修，並累積數據分析的實作經驗',
      ruleId: 'd-mis',
      indicators: [
        q('完成數據分析專案', '完整做過資料清理、分析到提出建議，並說明自己負責的部分', '對應「數據分析的實作經驗」'),
        { name: '數據相關專案數', type: 'sum', categories: ['project'], unit: 'count', target: 2, why: '對應「累積實作經驗」' },
      ],
      records: [
        score('rank_pct', 38, '2026-06'),
        score('course_score', 84, '2026-01', '計算機概論'),
        score('course_score', 66, '2026-06', '程式設計一'),
        exp('project', '咖啡店交易資料分析', '分析組員', '2026-09', '2026-11', '負責清理 3 個月的交易資料，找出離峰時段，提出下午時段的組合優惠建議。'),
      ],
      reply: [
        { id: 'I1', verdict: 'met', evidence: [{ record_id: 'R1', quote: '負責清理 3 個月的交易資料，找出離峰時段，提出下午時段的組合優惠建議' }], reason: '清理、分析、建議三個步驟都有，也寫明自己負責的部分。', missing: '' },
      ],
    },
    {
      id: 'ux',
      label: '求職：UI/UX 設計',
      goal: '畢業前成為有作品集、做過使用者研究的 UI/UX 設計師',
      indicators: [
        q('作品集有完整案例', '至少一件作品寫出問題、過程和結果', '對應「有作品集」'),
        q('做過使用者研究', '實際訪談或測試過使用者，並用結果修改設計', '對應「做過使用者研究」'),
        { name: '設計相關實習', type: 'sum', categories: ['intern'], unit: 'months', target: 2, why: '對應「成為設計師」的實務經驗' },
        { name: '參加設計競賽', type: 'sum', categories: ['contest'], unit: 'count', target: 1, why: '累積作品集內容' },
      ],
      records: [
        exp('project', '校園空教室 App', 'UI 設計', '2026-03', '2026-06', '訪談 5 位同學後發現大家最在意插座，所以把插座篩選移到首頁。'),
        exp('club', '攝影社', '美宣', '2025-09', '2026-06', '製作社團海報和社群貼文。'),
      ],
      reply: [
        { id: 'I1', verdict: 'partial', evidence: [{ record_id: 'R1', quote: '訪談 5 位同學後發現大家最在意插座' }], reason: '有寫出問題和過程，但沒有提到結果。', missing: '補上修改後的成效，例如再測一次的結果。' },
        { id: 'I2', verdict: 'met', evidence: [{ record_id: 'R1', quote: '所以把插座篩選移到首頁' }], reason: '有訪談使用者，也根據結果修改了設計。', missing: '' },
      ],
    },
  ];

  GC.loadExample = function (id) {
    const ex = GC.examples.find((x) => x.id === id);
    const T = GC.track;
    const rule = GC.rules.find((r) => r.id === ex.ruleId);
    const ai = T.fromAI({ indicators: ex.indicators });
    const track = {
      ...GC.trackStore.empty(),
      goal: ex.goal,
      demo: ex.label,
      indicators: [...(rule ? T.fromRule(rule) : []), ...ai],
      records: ex.records.map(T.normalizeRecord),
    };
    const req = T.buildJudgeRequest(track.indicators, track.records);
    const judged = T.checkJudgement({ results: ex.reply }, req.inds, req.recs);
    track.indicators.forEach((i) => { if (judged[i.id]) i.ai = { ...judged[i.id], demo: true }; });
    return track;
  };
})();
