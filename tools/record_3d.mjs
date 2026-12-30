// 從 App 內建的 3D 動作示範逐格錄「邊做動作邊轉一圈」的循環影片（官網功能卡「360° 3D 動作示範」）。
// 用法：node tools/record_3d.mjs <App repo> <動作 id> <輸出資料夾> [test]
//   test：只拍 8 個角度檢查構圖。正式：輸出 f0000.png…，再用 README「媒體素材」裡的 ffmpeg 指令轉檔。
// 需要 Google Chrome。角度與影格都由程式指定，不靠即時播放，所以頭尾一定接得起來。
import { spawn } from 'node:child_process';
import fs from 'node:fs';
import http from 'node:http';
import os from 'node:os';
import path from 'node:path';

const [app, ex, out, mode] = process.argv.slice(2);
const ROOT = path.join(app, 'assets/exercise_3d');
const W = 400, H = 240, SCALE = 2.4, REPS = 3; // 影片 960×576；畫面比例接近功能卡的舞台
const EL = 8; // 鏡頭仰角（度）
const START_AZ = -35; // 開頭（也是封面）的角度：正面偏側
const START_X = 0.36; // 開頭在動作的哪個位置：0–1，深蹲約 0.36 是蹲下去的時候
fs.mkdirSync(out, { recursive: true });

const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.json': 'application/json', '.glb': 'model/gltf-binary' };
const server = http.createServer((req, res) => {
  const rel = decodeURIComponent(new URL(req.url, 'http://x').pathname);
  const file = path.join(ROOT, path.normalize(rel));
  if (!file.startsWith(ROOT) || !fs.existsSync(file)) return res.writeHead(404).end();
  let body = fs.readFileSync(file);
  // 卡片下緣有 56px 淡出帶和圖示列：人物往上留出空間；底色和卡片舞台（index.css .feat__stage）一致
  if (rel.endsWith('/cf3d.js')) body = String(body).replace(/\{ l: 16, r: 16, t: 20, b: 24 \}/, '{ l: 16, r: 16, t: 12, b: 50 }');
  if (rel.endsWith('/index.html')) body = String(body).replace('background: transparent;', 'background: radial-gradient(70% 90% at 50% 0%, rgba(26,117,255,0.16), transparent 72%), linear-gradient(180deg, #1B1B1E, #151517);');
  res.writeHead(200, { 'content-type': TYPES[path.extname(file)] || 'application/octet-stream' }).end(body);
});
await new Promise((r) => server.listen(0, '127.0.0.1', r));

const port = 9800 + Math.floor(Math.random() * 100);
const profile = fs.mkdtempSync(path.join(os.tmpdir(), 'rec3d-'));
const chrome = spawn('/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
  ['--headless=new', `--remote-debugging-port=${port}`, `--user-data-dir=${profile}`, '--hide-scrollbars', '--no-first-run', 'about:blank'], { stdio: 'ignore' });
const sleep = (t) => new Promise((r) => setTimeout(r, t));
let url;
for (let i = 0; i < 60 && !url; i++) {
  try { url = (await (await fetch(`http://127.0.0.1:${port}/json`)).json()).find((x) => x.type === 'page').webSocketDebuggerUrl; } catch { await sleep(200); }
}
const ws = new WebSocket(url);
await new Promise((r) => (ws.onopen = r));
let id = 0;
const pending = {};
ws.onmessage = (e) => { const m = JSON.parse(e.data); if (m.id) pending[m.id](m.result ?? m); };
const send = (method, params = {}) => new Promise((r) => { pending[++id] = r; ws.send(JSON.stringify({ id, method, params })); });
const run = async (expression) => {
  const r = await send('Runtime.evaluate', { expression, awaitPromise: true, returnByValue: true });
  if (r.exceptionDetails) throw new Error(r.exceptionDetails.exception?.description || r.exceptionDetails.text);
  return r.result?.value;
};

try {
  await send('Page.enable');
  await send('Emulation.setDeviceMetricsOverride', { width: W, height: H, deviceScaleFactor: SCALE, mobile: false });
  await send('Page.navigate', { url: `http://127.0.0.1:${server.address().port}/web/index.html?ex=${ex}&labels=0&paused=1&capture=1` });
  for (let i = 0; i < 100 && !(await run('!!(window.cf3d && cf3d.ready)')); i++) await sleep(200);
  await sleep(500);
  const info = await run('(()=>{cf3d.setPlaying(false);cf3d.setActive(false);const s=cf3d.snapshot();return {n:s.frameCount,az:cf3d.defaultAngles()[0],errors:cf3d.errors}})()');
  const clip = JSON.parse(fs.readFileSync(path.join(ROOT, `pack/exercises/${ex}.json`)));
  const fps = clip.fps || 30;
  const total = mode === 'test' ? 8 : REPS * info.n; // 原速，轉一圈剛好做完 REPS 下
  console.log(ex, info, 'fps', fps, 'seconds', (REPS * info.n) / fps);
  for (let k = 0; k < total; k++) {
    const u = k / total;
    await run(`cf3d.seek(${Math.round((START_X + u * REPS) * info.n)});cf3d.setOrbit(${START_AZ + u * 360}, ${EL});cf3d.renderNow();new Promise(r=>requestAnimationFrame(()=>r(1)))`);
    const shot = await send('Page.captureScreenshot', { format: 'png' });
    fs.writeFileSync(path.join(out, `f${String(k).padStart(4, '0')}.png`), Buffer.from(shot.data, 'base64'));
  }
} finally {
  ws.close();
  chrome.kill();
  server.close();
}
process.exit(0);
