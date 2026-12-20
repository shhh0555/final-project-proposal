// 三組示範：人物與內容都是虛構，AI 的回覆是預先寫好的，沒有連線也能看完整流程
// 載入時一樣會經過 logic.js 的整理和查核，和真的 AI 回覆走同一條路
window.GC = window.GC || {};

(function () {
  const q = (name, criteria, why) => ({ name, type: 'quality', criteria, why });
  const score = (metric, value, start, title = '') => ({ kind: 'score', metric, value, start, title });
  const exp = (category, title, role, start, end, hours, detail) =>
    ({ kind: 'exp', category, title, role, start, end, hours, detail });

  GC.examples = [
    {
      id: 'chinese',
      label: '中文系：教學＋數位人文',
      goal: '在大學成為有豐富教學經驗、精通數位人文素養的中文系學生',
      indicators: [
        { name: '累積教學時數', type: 'sum', category: 'teaching', unit: 'hours', target: 60, why: '對應「豐富教學經驗」' },
        q('獨立設計過教案', '自己設計至少一份教案，並實際拿來上課', '對應「豐富教學經驗」的品質'),
        q('完成數位人文專案', '用數位工具分析文本，並有公開的成果', '對應「精通數位人文素養」'),
        { name: '數位人文相關學習', type: 'sum', category: 'learning', unit: 'count', target: 3, why: '對應「數位人文素養」的基礎' },
        q('能向他人說明研究成果', '在課堂以外的場合發表過自己的研究', '把教學和數位人文接起來'),
      ],
      records: [
        exp('teaching', '偏鄉小學課輔', '國語科老師', '2025-09', '2026-01', 32, '每週帶 6 位四年級學生讀課文，自己設計「用漫畫學成語」教案，實際上了 4 堂課。'),
        exp('teaching', '華語家教', '家教', '2026-03', '2026-06', 16, '教一位日籍交換生中級華語，每週準備會話練習。'),
        exp('project', '唐詩季節詞彙分析', '課堂專案', '2026-04', '2026-06', null, '用 Python 統計 300 首唐詩的季節詞彙，做成長條圖，作為期末報告繳交。'),
        exp('learning', '數位人文導論', '修課', '2026-02', '2026-06', null, '學習文本標記和詞頻分析。'),
        exp('learning', 'Python 文本分析工作坊', '學員', '2025-11', '2025-11', 6, '兩天工作坊，練習斷詞和文字雲。'),
      ],
      reply: [
        { id: 'I1', verdict: 'met', evidence: [{ record_id: 'R5', quote: '自己設計「用漫畫學成語」教案，實際上了 4 堂課' }], reason: '紀錄寫明教案是自己設計的，也實際上過課。', missing: '' },
        { id: 'I2', verdict: 'partial', evidence: [{ record_id: 'R1', quote: '用 Python 統計 300 首唐詩的季節詞彙' }], reason: '有用數位工具分析文本，但成果只作為期末報告繳交。', missing: '把成果公開，例如放上網站或投稿學生研討會。' },
        { id: 'I3', verdict: 'insufficient', evidence: [], reason: '紀錄裡沒有課堂以外的發表。', missing: '一次課外發表，例如系上成果展或讀書會分享。' },
      ],
    },
    {
      id: 'mis',
      label: '跨領域：雙主修資管',
      goal: '申請政大資管系雙主修，並累積數據分析的實作經驗',
      ruleId: 'd-mis',
      indicators: [
        q('完成數據分析專案', '完整做過資料清理、分析到提出建議，並說明自己負責的部分', '對應「數據分析的實作經驗」'),
        { name: '數據相關專案數', type: 'sum', category: 'project', unit: 'count', target: 2, why: '對應「累積實作經驗」' },
      ],
      records: [
        score('rank_pct', 38, '2026-06'),
        score('course_score', 84, '2026-01', '計算機概論'),
        score('course_score', 66, '2026-06', '程式設計一'),
        exp('project', '咖啡店交易資料分析', '分析組員', '2026-09', '2026-11', 25, '負責清理 3 個月的交易資料，找出離峰時段，提出下午時段的組合優惠建議。'),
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
        { name: '設計相關實習時數', type: 'sum', category: 'intern', unit: 'hours', target: 160, why: '對應「成為設計師」的實務經驗' },
        { name: '參加設計競賽', type: 'sum', category: 'contest', unit: 'count', target: 1, why: '累積作品集內容' },
      ],
      records: [
        exp('project', '校園空教室 App', 'UI 設計', '2026-03', '2026-06', 40, '訪談 5 位同學後發現大家最在意插座，所以把插座篩選移到首頁。'),
        exp('club', '攝影社', '美宣', '2025-09', '2026-06', 30, '製作社團海報和社群貼文。'),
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
