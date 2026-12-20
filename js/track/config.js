// 目標追蹤的設定：AI 只能從這些固定選項裡挑，系統才不會發散
window.GC = window.GC || {};

GC.trackConfig = {
  STORAGE_KEY: 'uniTrack.v1',
  DATA_VERSION: 1,

  // 部署中繼站後，把網址填在這裡，例如 https://xxx.workers.dev；空白代表線上版沒有 AI
  WORKER_URL: '',

  GOAL_MAX: 200,
  DETAIL_MAX: 200,
  MAX_AI_INDICATORS: 6,
  MAX_AI_RECORDS: 20,          // 一次最多送幾筆經歷，避免超過 AI 的用量上限
  LANG_VALID_YEARS: 2,

  TYPES: {
    number: { label: '數字型', judge: '程式計算', hint: '有明確分數或排名' },
    sum: { label: '累積型', judge: '程式加總', hint: '月數或次數慢慢累積' },
    quality: { label: '質性型', judge: 'AI 判定', hint: '要看做了什麼、做到什麼程度' },
    manual: { label: '待辦型', judge: '自己確認', hint: '備審資料、面談這類要自己準備的' },
  },

  // better: high＝越高越好，low＝越低越好（排名）；pick：有多筆時取最新或最佳
  METRICS: {
    semester_avg: { label: '學期平均', unit: '分', better: 'high', pick: 'latest', max: 100 },
    overall_avg: { label: '歷年總平均', unit: '分', better: 'high', pick: 'latest', max: 100 },
    gpa: { label: 'GPA（4.3 制）', unit: '', better: 'high', pick: 'latest', max: 4.3 },
    rank_pct: { label: '在校排名（歷年）前幾 %', unit: '%', better: 'low', pick: 'latest', max: 100 },
    rank_last: { label: '前一學期排名前幾 %', unit: '%', better: 'low', pick: 'latest', max: 100 },
    course_score: { label: '單科分數', unit: '分', better: 'high', pick: 'best', max: 100 },
    toefl: { label: 'TOEFL iBT（120 分制）', unit: '分', better: 'high', pick: 'best', max: 120, lang: true },
    ielts: { label: 'IELTS 學術組', unit: '分', better: 'high', pick: 'best', max: 9, lang: true },
    toeic: { label: 'TOEIC 聽讀', unit: '分', better: 'high', pick: 'best', max: 990, lang: true },
  },

  // 這些項目和在校成績有關，目標用到時才提供成績試算
  GRADE_METRICS: ['semester_avg', 'overall_avg', 'gpa', 'rank_pct', 'rank_last', 'course_score'],

  CATEGORIES: {
    teaching: '教學',
    service: '志工服務',
    intern: '實習工作',
    club: '社團',
    contest: '競賽',
    project: '專案作品',
    learning: '修課／工作坊',
    research: '研究',
  },

  // 不用時數：沒有人會去數，月數可以從起訖月份自動算
  UNITS: { months: '個月', count: '次' },

  SOURCES: { ai: 'AI 建議，非官方規定', rule: '官方規定', user: '自己新增' },

  STATUS: {
    met: { label: '達成', cls: 'good' },
    partial: { label: '部分達成', cls: 'warn' },
    gap: { label: '還沒達標', cls: 'bad' },
    nodata: { label: '證據不足', cls: 'bad' },
    todo: { label: '待判定', cls: '' },
    prepare: { label: '要自己準備', cls: 'warn' },
  },
};
