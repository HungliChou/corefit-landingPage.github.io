// 從 App 內建的 3D 動作示範逐格錄「邊做動作邊轉一圈」的循環影片（官網「動作示範」區塊）。
// 用法：[LABELS=zh-TW|en] [LABELS_TOP=1] [TOP=12] [BOTTOM=24] [PAD=16] [START_X=0.36] node tools/record_3d.mjs <App repo> <動作 id> <輸出資料夾> [test]
//   still：只拍一張方形縮圖（動作牆用，tools/demo_wall.py 會呼叫），角度用動作預設的角度。
//   test：只拍 8 個角度檢查構圖。正式：輸出 f0000.png…，再用 README「媒體素材」裡的 ffmpeg 指令轉檔。
// 需要 Google Chrome。角度與影格都由程式指定，不靠即時播放，所以頭尾一定接得起來。
import { spawn } from 'node:child_process';
import fs from 'node:fs';
import http from 'node:http';
import os from 'node:os';
import path from 'node:path';

const [app, ex, out, mode] = process.argv.slice(2);
const ROOT = path.join(app, 'assets/exercise_3d');
const still = mode === 'still';
const W = still ? 170 : 400, H = still ? 170 : 240, SCALE = 3.2, REPS = 3; // 影片 1280×768（5:3），和舞台同比例
const PAD = Number(process.env.PAD ?? 16); // 左右留白；墊子、器材轉到側面會被切掉時調大
const EL = 8; // 鏡頭仰角（度）
const TOP = Number(process.env.TOP ?? 12), BOTTOM = Number(process.env.BOTTOM ?? 24); // 上下留白
const LABELS = process.env.LABELS; // 有值就畫 App 的部位標籤（zh-TW 或 en）；縮圖不畫
const LABELS_TOP = process.env.LABELS_TOP === '1'; // 標籤排在左上、右上角（伏地挺身這種又長又矮的動作）
// 英文用健身房常用的短名稱，官網影片放得下一行
const NAMES_EN = { 'Gluteus maximus': 'Glutes', Quadriceps: 'Quads', 'Biceps brachii': 'Biceps', 'Triceps brachii': 'Triceps', 'Latissimus dorsi': 'Lats', 'Anterior deltoid': 'Front delts', 'Lateral deltoid': 'Side delts', 'Trapezius (middle, lower)': 'Mid/lower traps', 'Upper chest (clavicular pec)': 'Upper chest', 'Mid/lower chest (sternal pec)': 'Mid/lower chest' };
const START_AZ = -35; // 開頭（也是封面）的角度：正面偏側
const START_X = Number(process.env.START_X ?? 0.36); // 開頭在動作的哪個位置：0–1，深蹲約 0.36 是蹲下去的時候
fs.mkdirSync(out, { recursive: true });

const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.json': 'application/json', '.glb': 'model/gltf-binary' };
const server = http.createServer((req, res) => {
  const rel = decodeURIComponent(new URL(req.url, 'http://x').pathname);
  const file = path.join(ROOT, path.normalize(rel));
  if (!file.startsWith(ROOT) || !fs.existsSync(file)) return res.writeHead(404).end();
  let body = fs.readFileSync(file);
  // 底色和舞台（index.css .demos__stage）一致
  if (rel.endsWith('/cf3d.js')) body = String(body).replace(/\{ l: 16, r: 16, t: 20, b: 24 \}/, `{ l: ${PAD}, r: ${PAD}, t: ${TOP}, b: ${still ? 14 : BOTTOM} }`);
  // 標籤改貼齊畫面左右兩側（App 是貼著人物），轉一圈都不會疊到人和器材；構圖只看 PAD，不再替標籤讓位
  if (rel.endsWith('/cf3d.js') && LABELS) {
    const from = '  return plan.inset;\n}';
    if (!body.includes(from)) throw new Error('cf3d.js 的 layoutCards 改過了，標籤位置的修改要跟著更新');
    body = body.replace(from, `  const side = { L: [], R: [] }, M = 12;
  plan.cards.forEach((p) => side[p.side === 'L' || p.side === 'R' ? p.side : side.L.length <= side.R.length ? 'L' : 'R'].push(p));
  while (side.L.length > side.R.length + 1) side.R.push(side.L.pop());
  while (side.R.length > side.L.length + 1) side.L.push(side.R.pop());
  for (const k of ['L', 'R']) side[k].forEach((p, i) => {
    const el = p.card.c.el; el.classList.add('nowrap'); el.style.maxWidth = 'none';
    const top = ${LABELS_TOP} ? M + i * 34 : Math.min(H - 40, Math.max(M, H * 0.5 - side[k].length * 17 + i * 34));
    const w = el.offsetWidth, left = k === 'L' ? M : W - M - w;
    Object.assign(el.style, { left: left + 'px', top: top + 'px' });
    p.card.c.px = k === 'L' ? left + w : left; p.card.c.py = top + el.offsetHeight / 2;
  });
  return base;
}`);
  }
  if (rel.endsWith('/index.html')) body = String(body).replace('background: transparent;', 'background: radial-gradient(70% 90% at 50% 0%, rgba(26,117,255,0.16), transparent 72%), linear-gradient(180deg, #1B1B1E, #151517);');
  res.writeHead(200, { 'content-type': TYPES[path.extname(file)] || 'application/octet-stream' }).end(body);
});
await new Promise((r) => server.listen(0, '127.0.0.1', r));

const port = 20000 + Math.floor(Math.random() * 20000);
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
  await send('Page.navigate', { url: `http://127.0.0.1:${server.address().port}/web/index.html?ex=${ex}&labels=${LABELS ? 1 : 0}&paused=1&capture=1` });
  for (let i = 0; i < 100 && !(await run('!!(window.cf3d && cf3d.ready)')); i++) await sleep(200);
  await sleep(500);
  if (LABELS) {
    const groups = JSON.parse(fs.readFileSync(path.join(ROOT, `pack/exercises/${ex}.json`))).anchors.map((a) => a.label_group);
    const names = LABELS === 'en' ? Object.fromEntries(groups.map((g) => [g.id, NAMES_EN[g.en] || g.en])) : {};
    await run(`cf3d.setLabels(${JSON.stringify({ visible: true, lang: LABELS, names })})`);
  }
  const info = await run('(()=>{cf3d.setPlaying(false);cf3d.setActive(false);const s=cf3d.snapshot();return {n:s.frameCount,az:cf3d.defaultAngles()[0],errors:cf3d.errors}})()');
  const clip = JSON.parse(fs.readFileSync(path.join(ROOT, `pack/exercises/${ex}.json`)));
  const fps = clip.fps || 30;
  const total = still ? 1 : mode === 'test' ? 8 : REPS * info.n; // 原速，轉一圈剛好做完 REPS 下
  console.log(ex, info, 'fps', fps, 'seconds', (REPS * info.n) / fps);
  for (let k = 0; k < total; k++) {
    const u = k / total;
    await run(`cf3d.seek(${Math.round((START_X + u * REPS) * info.n)});cf3d.setOrbit(${still ? info.az : START_AZ + u * 360}, ${EL});cf3d.renderNow();new Promise(r=>requestAnimationFrame(()=>r(1)))`);
    const shot = await send('Page.captureScreenshot', { format: 'png' });
    fs.writeFileSync(path.join(out, `f${String(k).padStart(4, '0')}.png`), Buffer.from(shot.data, 'base64'));
  }
} finally {
  ws.close();
  chrome.kill();
  server.close();
}
process.exit(0);
