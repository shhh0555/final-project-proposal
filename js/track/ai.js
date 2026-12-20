// 呼叫 AI 中繼站。API key 只放在中繼站，這個檔案和網頁裡都不會有
window.GC = window.GC || {};

GC.ai = (function () {
  const isLocal = ['localhost', '127.0.0.1'].includes(location.hostname);
  const base = isLocal ? '/api' : GC.trackConfig.WORKER_URL.replace(/\/$/, '');
  const MESSAGES = {
    rate_limit: 'AI 這一分鐘或今天的免費額度用完了，等一下再試，或先自己判定。',
    bad_input: '送出的內容太長或格式不對，縮短後再試。',
    no_key: 'AI 中繼站還沒設定 API key。',
    forbidden: '這個網址沒有被 AI 中繼站允許。',
  };

  async function call(path, body) {
    if (!base) throw new Error('這個版本還沒接上 AI，可以先用範例、官方規定或手動新增。');
    let res;
    try {
      res = await fetch(`${base}/${path}`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(body),
        signal: AbortSignal.timeout(40000),
      });
    } catch (e) {
      throw new Error(e.name === 'TimeoutError' ? 'AI 回覆太久，請再試一次。' : '連不上 AI，請檢查網路後再試。');
    }
    const data = await res.json().catch(() => null);
    if (!res.ok || !data) throw new Error(MESSAGES[data && data.error] || 'AI 暫時沒辦法回覆，請再試一次。');
    return data;
  }

  return {
    available: !!base,
    decompose: (goal) => call('decompose', { goal }),
    judge: (payload) => call('judge', payload),
    advise: (payload) => call('advise', payload),
  };
})();
