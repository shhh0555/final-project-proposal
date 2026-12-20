// 本機預覽：同時提供網頁和 AI 中繼站，邏輯和線上的 worker.js 是同一份
// 用法：node --env-file=../.env server.mjs（.env 裡要有 GROQ_API_KEY）
import { createServer } from 'node:http';
import { readFile } from 'node:fs/promises';
import { extname, join, normalize, sep } from 'node:path';
import { fileURLToPath } from 'node:url';
import worker from './worker/worker.js';

const root = fileURLToPath(new URL('.', import.meta.url));
const port = Number(process.env.PORT) || 5173;
const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.png': 'image/png' };

createServer(async (req, res) => {
  try {
    const url = new URL(req.url, `http://localhost:${port}`);
    if (url.pathname.startsWith('/api/')) {
      const chunks = [];
      for await (const c of req) chunks.push(c);
      const r = await worker.fetch(new Request(url, {
        method: req.method,
        headers: { Origin: req.headers.origin || '', 'Content-Type': 'application/json' },
        body: req.method === 'POST' ? Buffer.concat(chunks) : undefined,
      }), {
        GROQ_API_KEY: process.env.GROQ_API_KEY,
        GROQ_URL: process.env.GROQ_URL,
        ALLOWED_ORIGIN: `http://localhost:${port},http://127.0.0.1:${port}`,
      });
      res.writeHead(r.status, Object.fromEntries(r.headers));
      res.end(await r.text());
      return;
    }
    // 只開放網頁會用到的檔案，避免 .env、.git 之類的被讀走
    const rel = normalize(decodeURIComponent(url.pathname)).replace(/^[/\\]+/, '') || 'index.html';
    const type = TYPES[extname(rel)];
    const path = join(root, rel);
    if (!type || rel.split(sep).some((p) => p.startsWith('.')) || !path.startsWith(root)) throw new Error('not found');
    const body = await readFile(path);
    res.writeHead(200, { 'Content-Type': `${type}; charset=utf-8`, 'Cache-Control': 'no-store' });
    res.end(body);
  } catch (e) {
    res.writeHead(404);
    res.end('找不到');
  }
}).listen(port, '127.0.0.1', () => {
  console.log(`打開 http://localhost:${port}`);
  if (!process.env.GROQ_API_KEY) console.log('沒有 GROQ_API_KEY，AI 功能會顯示未設定，其他功能正常。');
});
