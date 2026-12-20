// 使用說明：計算公式、判讀標準、免責聲明（判讀表從 config 產生，改門檻時這裡會自動同步）
window.GC = window.GC || {};
GC.steps = GC.steps || {};

GC.steps.about = {
  render(view) {
    const { config } = GC;
    const rules = config.NEED_RULES;
    const range = (i) => {
      const lo = i === 0 ? null : rules[i - 1].max;
      const hi = rules[i].max;
      if (lo == null) return `≤ ${hi}`;
      if (hi === Infinity) return `> ${lo}`;
      return `${lo} – ${hi}`;
    };

    view.innerHTML = `
      <header class="step-head">
        <h1>使用說明</h1>
        <p class="sub">這個網站怎麼算、數字怎麼看。</p>
      </header>

      <div class="stack">
        <div class="card">
          <h2 class="card__title">目標怎麼判定</h2>
          <div class="tbl-scroll"><table>
            <thead><tr><th>類型</th><th>誰判定</th><th>怎麼判</th></tr></thead>
            <tbody>
              <tr><td>數字型</td><td>程式</td><td>拿你的分數或排名和目標比。成績類用最新一筆，檢定和單科用最好的一筆；沒有正式成績時，會參考成績試算的預估值，並最多只算「部分達成」。</td></tr>
              <tr><td>累積型</td><td>程式</td><td>把勾選類別的經歷加起來。可以算次數，或用起訖月份自動算月數，重疊的月份只算一次。</td></tr>
              <tr><td>質性型</td><td>AI</td><td>只給 AI 標準和經歷，不給目標原文。它必須引用紀錄原文，程式會核對；引用對不上就改判為證據不足。</td></tr>
              <tr><td>待辦型</td><td>你</td><td>備審資料、面談這類事情，準備好後自己打勾。</td></tr>
            </tbody>
          </table></div>
        </div>

        <div class="card">
          <h2 class="card__title">成績試算的計算方式</h2>
          <div class="tbl-scroll"><table>
            <thead><tr><th>名稱</th><th>算法</th></tr></thead>
            <tbody>
              <tr><td>單科分數</td><td>每個項目的「比重 × 分數」加總。已公布用實際分數，未公布用你的預估分數。</td></tr>
              <tr><td>學期平均</td><td>每科「分數 × 學分」加總 ÷ 總學分。停修和 0 學分的科目不列入。</td></tr>
              <tr><td>還沒考的要考幾分</td><td>假設所有未公布的考試考同一個分數，反推剛好達到目標平均的那個分數。</td></tr>
              <tr><td>單科門檻反推</td><td>其他項目維持你的設定，這科剩下的考試要考幾分才會過門檻。</td></tr>
              <tr><td>停修才划算的分數線</td><td>不含這科時，其他科的學分加權平均。這科低於這條線，停修才會拉高平均。</td></tr>
              <tr><td>項目影響力</td><td>比重 × 該科學分 ÷ 總學分＝這個項目每多 1 分，學期平均會增加多少。</td></tr>
              <tr><td>二一風險</td><td>預估不及格的學分 ÷ 總學分，達到 ${Math.round(config.FLUNK_RATIO * 100)}% 就標示。</td></tr>
            </tbody>
          </table></div>
        </div>

        <div class="card">
          <h2 class="card__title">「需要考幾分」怎麼判讀</h2>
          <div class="tbl-scroll"><table>
            <thead><tr><th>需要的分數</th><th>判讀</th></tr></thead>
            <tbody>${rules.map((r, i) => `<tr><td>${range(i)}</td><td class="${r.cls}">${r.text}</td></tr>`).join('')}</tbody>
          </table></div>
        </div>

        <div class="card">
          <h2 class="card__title">資料與隱私</h2>
          <ul class="plain">
            <li>成績、目標和經歷都存在你這台裝置的瀏覽器裡，本站沒有資料庫。</li>
            <li>按「用 AI 拆成指標」時，會把目標那句話送到 AI 服務（Groq）；按「請 AI 判定」時，會送出質性指標的標準和最近 20 筆經歷；按「請 AI 給更貼近我的建議」時，會送出未達成指標的名稱、缺少的證據和產業方向。成績不會送出。</li>
            <li>換瀏覽器、清除網站資料或用私密視窗，資料就會不見；重要的話記得到「判定結果」下載備份。</li>
          </ul>
        </div>

        <div class="card">
          <h2 class="card__title">免責聲明</h2>
          <ul class="plain">
            <li>${config.DISCLAIMER}</li>
            <li>${config.DROP_NOTE}</li>
            <li>雙主修、輔系、轉系的門檻和二一規定各校不同，本站不代替學校公告。</li>
          </ul>
        </div>
      </div>

      <div class="step-nav"><a class="btn" href="javascript:history.back()">返回</a></div>`;
  },
};
