// 延伸建議的資料：全部人工查證、附官方連結，AI 只能從這裡挑，不能自己編
// 更新時改 CHECKED 和內容即可；過期的場次與活動會自動隱藏
window.GC = window.GC || {};

GC.resources = {
  CHECKED: '2026-12-20',

  // open／close：報名期間；late：追加報名截止
  TOEIC_DATES: [
    { date: '2027-01-31', open: '2026-11-20', close: '2027-01-15', late: '2027-01-25' },
    { date: '2027-02-21', open: '2026-12-11', close: '2027-02-05', late: '2027-02-15' },
    { date: '2027-03-07', open: '2026-12-25', close: '2027-02-19', late: '2027-03-01' },
    { date: '2027-03-28', open: '2027-01-15', close: '2027-03-12', late: '2027-03-22' },
    { date: '2027-04-18', open: '2027-02-03', close: '2027-04-02', late: '2027-04-12' },
    { date: '2027-05-30', open: '2027-03-19', close: '2027-05-14', late: '2027-05-24' },
    { date: '2027-06-27', open: '2027-04-16', close: '2027-06-11', late: '2027-06-21' },
    { date: '2027-07-25', open: '2027-05-14', close: '2027-07-09', late: '2027-07-19' },
    { date: '2027-08-15', open: '2027-06-04', close: '2027-07-30', late: '2027-08-09' },
    { date: '2027-08-29', open: '2027-06-22', close: '2027-08-13', late: '2027-08-23' },
    { date: '2027-09-26', open: '2027-07-20', close: '2027-09-10', late: '2027-09-20' },
    { date: '2027-10-31', open: '2027-08-20', close: '2027-10-15', late: '2027-10-25' },
    { date: '2027-11-28', open: '2027-09-17', close: '2027-11-12', late: '2027-11-22' },
    { date: '2027-12-19', open: '2027-10-08', close: '2027-12-03', late: '2027-12-13' },
  ],

  TESTS: {
    toeic: {
      dates: [['多益官網場次表', 'https://www.toeic.com.tw/toeic/listening-reading/registration/test-dates/']],
      prep: [
        ['書：官方全真試題指南 Vol.9', 'https://www.examservice.com.tw/Product/ProductInfo?productNo=B20261015001&type=Book'],
        ['頻道：TOEIC Program Taiwan', 'https://www.youtube.com/channel/UCuTmi-SUMrJIIr2CJTg5gJA'],
      ],
      tip: '先計時寫一回官方試題，再從錯最多的題型開始練。',
    },
    toefl: {
      datesText: '場次多，依考場而定，請到官網查最近的日期。',
      dates: [['ETS 官方報名', 'https://www.ets.org/toefl/test-takers/ibt/register.html']],
      prep: [
        ['ETS 官方備考（含免費練習）', 'https://www.ets.org/toefl/test-takers/ibt/prepare.html'],
        ['頻道：TOEFL TV', 'https://www.youtube.com/@TOEFLtv'],
      ],
      tip: '2026 年 1 月 21 日起改新制，舊版參考書的題型可能不同，先做官方新制練習。',
    },
    ielts: {
      datesText: '場次很密，依考場而定，請到兩個官方考試中心查。',
      dates: [['British Council', 'https://www.britishcouncil.org.tw/exam/ielts/dates-fees-locations'], ['IDP', 'https://ielts.idp.com/taiwan/test-dates']],
      prep: [
        ['IELTS 官方範例試題', 'https://ielts.org/take-a-test/preparation-resources/sample-test-questions'],
        ['British Council 備考資源', 'https://www.britishcouncil.org.tw/en/exam/ielts/prepare'],
        ['頻道：IELTS Official', 'https://www.youtube.com/@IELTSOfficial'],
      ],
      tip: '申請學校多半看學術組（Academic），報名時別選錯。',
    },
  },

  EXCHANGE: {
    site: 'https://outbound.nccu.edu.tw/',
    when: '每年辦兩次，約在 4 到 5 月和 11 到 12 月；時程最遲在開學後第二週公布。',
    // 依待辦名稱對應簡章重點
    steps: [
      { match: /成績|排名/, title: '先準備成績證明', text: '要向註冊組申請正式的成績總表和排名證明，自己從 iNCCU 列印的不收。' },
      { match: /計畫書|履歷/, title: '先寫計畫書初稿', text: '寫清楚為什麼去、去做什麼、回來怎麼用。用報考語組的語言寫，送出後不能更換。' },
      { match: /口試/, title: '照評分表練口試', text: '動機與作法 30 分、口語表達 35 分、國際視野與適應力 35 分，先練用英文講自己的計畫。' },
    ],
  },

  // tags 對應經歷類別；until：過了這天就不再顯示
  OPPORTUNITIES: [
    { id: 'nstc', title: '國科會大專學生研究計畫', tags: ['research', 'project'], url: 'https://www.nstc.gov.tw/folksonomy/list/2af9ad9a-1f47-450d-b5a1-2cb43de8290c?l=ch', desc: '大二以上、先找到指導教授。通常 1 到 2 月徵件，學校會提早截止。' },
    { id: 'agenthon', title: 'Agenthon Taiwan 2027 黑客松', tags: ['contest', 'project'], until: '2027-02-28', url: 'https://agenthon.tw/', desc: '做 AI Agent 等題目，不限背景。暫定 1 到 2 月舉行，報名方式以官網公告為準。' },
    { id: 'ustart', title: '教育部 U-start 創新創業計畫', tags: ['project', 'contest'], url: 'https://ustart.yda.gov.tw/news', desc: '116 年度申請說明已公告，適合想把作品做成產品的團隊，資格與期限看公告。' },
    { id: 'bhuntr', title: '獎金獵人競賽平台', tags: ['contest', 'project'], url: 'https://bhuntr.com/tw/competitions', desc: '可依類別和截止日篩選設計、數據、企劃等競賽。' },
    { id: 'ord', title: '政大研發處計畫徵求', tags: ['research'], url: 'https://ord.nccu.edu.tw/', desc: '公告研究計畫和校內截止日。' },
    { id: 'yda', title: '教育部青年發展署', tags: ['service', 'teaching', 'club', 'learning'], url: 'https://www.yda.gov.tw/docList.aspx?uid=60&pid=53', desc: '公告志工、公共參與、培訓和職涯活動。' },
    { id: 'career', title: '政大職涯平台', tags: ['intern', 'learning'], url: 'https://cd.nccu.edu.tw/', desc: '有國內外、公部門和課程實習，每年 3 月辦徵才月。' },
  ],

  // 能力和關鍵字是常見方向，實際以職缺說明為準
  INDUSTRIES: {
    pm: { label: '產品／專案管理', keywords: ['產品經理 實習', 'PM 實習'], skills: ['寫需求文件', '使用者訪談', '基本數據分析'] },
    uiux: { label: 'UI/UX 設計', keywords: ['UI UX 實習', '介面設計 實習'], skills: ['Figma 作品集', '使用者研究', '易用性測試'] },
    data: { label: '數據分析', keywords: ['數據分析 實習', '資料分析 實習'], skills: ['SQL', 'Excel 或 Python', '把分析寫成建議'] },
    proptech: { label: '房地產科技／空間資訊', keywords: ['GIS 實習', '不動產 數據 實習'], skills: ['QGIS 或 ArcGIS', '空間資料處理', '不動產市場知識'] },
    software: { label: '軟體開發', keywords: ['軟體工程 實習', '前端 實習'], skills: ['一個能展示的專案', 'Git 協作', '資料結構基礎'] },
    marketing: { label: '行銷／社群', keywords: ['行銷 實習', '社群 實習'], skills: ['文案企劃', '成效數據解讀', '影像剪輯'] },
    finance: { label: '金融／商業', keywords: ['金融 實習', '商業分析 實習'], skills: ['Excel 建模', '財報閱讀', '簡報表達'] },
    media: { label: '影像／內容製作', keywords: ['影像 實習', '剪輯 實習'], skills: ['作品集', '剪輯軟體', '企劃腳本'] },
    education: { label: '教育／非營利', keywords: ['教育 實習', 'NGO 實習'], skills: ['教案設計', '活動帶領', '成果紀錄'] },
  },

  // 只帶關鍵字開啟平台自己的搜尋頁，不抓取職缺
  JOB_SITES: [
    ['104', (k) => `https://www.104.com.tw/jobs/search/?keyword=${k}`],
    ['Cake', (k) => `https://www.cake.me/jobs/${k}`],
    ['Yourator', (k) => `https://www.yourator.co/jobs?term[]=${k}`],
  ],
};
