// 官方規定：人工讀公告整理，每筆附來源。只收條件單純（全部都要符合）的系所；
// 「排名或單科擇一」這類條件容易判錯，先不收。
window.GC = window.GC || {};

(function () {
  const DOUBLE = {
    year: '115 學年度',
    url: 'https://aca.nccu.edu.tw/db/upload/1150408%E9%9B%99%E4%B8%BB%E4%BF%AE%E7%94%B3%E8%AB%8B%E6%A8%99%E6%BA%96_F.pdf',
  };
  const EXCHANGE = {
    year: '115 學年度第 1 學期甄試',
    url: 'https://outbound.nccu.edu.tw/media/files/f353edca-d805-48ac-a6c9-9f66cf925c9e',
  };
  const num = (name, metric, target, courseName = '') => ({ name, type: 'number', metric, target, courseName });
  const prep = (name, criteria) => ({ name, type: 'manual', criteria });
  const rank50 = num('在校排名前 50%', 'rank_pct', 50);
  const last50 = num('前一學期排名前 50%', 'rank_last', 50);
  const dbl = (id, dept, words, indicators, note = '') =>
    ({ id, title: `政大雙主修：${dept}`, words, needs: '雙主修', indicators, note, ...DOUBLE });

  GC.rules = [
    dbl('d-chinese', '中國文學系', ['中文系', '中國文學', '中文'], [
      prep('申請動機', '1 頁 A4 以內，PDF 寄到系上公告的信箱'),
      prep('與系主任面談', '依整體表現擇優錄取'),
    ], '不設排名條件。'),
    dbl('d-history', '歷史學系', ['歷史'], [
      prep('成績單與申請動機', '500 字以內書面說明，用 email 寄出'),
      prep('與委員會面談', '面談審議後擇優錄取'),
    ], '不設排名條件。'),
    dbl('d-mis', '資訊管理學系', ['資管', '資訊管理'], [
      rank50,
      num('計算機概論 70 分以上', 'course_score', 70, '計算機概論'),
      num('程式設計一 70 分以上', 'course_score', 70, '程式設計一'),
      prep('申請文件', '申請表、歷年成績單、排名證明、親手書寫的申請動機及規劃（500 字以內）'),
    ], '名額 8 名，達標後仍要擇優錄取。'),
    dbl('d-cs', '資訊科學系', ['資科', '資訊科學'], [
      rank50, prep('線上表單', '繳交歷年成績單和歷年修課紀錄'),
    ], '名額 8 名，擇優錄取。'),
    dbl('d-ai', '人工智慧應用學士學位學程', ['人工智慧應用', 'AI 學程'], [
      rank50, prep('申請文件', '申請表、歷年成績單、排名證明、申請動機，上傳到學程指定連結'),
    ], '名額 30 名，會參考修過的程式設計課程。'),
    dbl('d-law', '法律學系', ['法律'], [
      last50,
      num('歷年總平均 75 分以上', 'overall_avg', 75),
      prep('申請文件', '申請表及歷年成績單，送法學院院辦'),
    ], '名額 20 名。修過民總、刑總、憲法且各 80 分以上者優先。'),
    dbl('d-euro', '歐洲語文學系', ['歐語', '歐洲語文', '法文組', '德文組', '西班牙文組'], [
      rank50, num('歷年總平均 75 分以上', 'overall_avg', 75),
    ], '法、德、西文組各 3 名，擇優錄取。'),
    dbl('d-diplomacy', '外交學系', ['外交'], [
      rank50, prep('申請文件', '申請表、申請動機（A4 一頁、1000 字，含生活照）、歷年成績單'),
    ], '依排名、成績和申請動機等擇優錄取。'),
    dbl('d-psy', '心理學系', ['心理'], [rank50], '名額 11 名，擇優錄取。'),
    {
      id: 'x-nccu', title: '政大校級國際交換（英語組）', words: ['交換'], needs: '交換',
      indicators: [
        num('TOEFL iBT 72 分（B2）以上', 'toefl', 72),
        prep('成績排名證明書', '班排名會換算成甄試得分，占 20%；簡章沒有規定最低平均'),
        prep('英文交換計畫書與履歷表', '各至少 500 字、兩頁以內，合計占 20%'),
        prep('英文口試', '占 30%，考動機、口語表達、國際視野與適應力'),
      ],
      note: '72 分不是報名門檻：簡章說多數締約校要求 B2 以上，各校標準請查「交換學校一覽表」。也接受 IELTS 學術組。',
      ...EXCHANGE,
    },
  ];
})();
