// npm run build 的最後一步：把 React 頁面在 build 時渲染成 HTML，寫進 dist/index.html 與 dist/en/index.html。
//
// 為什麼：GPTBot、OAI-SearchBot、ClaudeBot、PerplexityBot 等 AI 爬蟲不執行 JavaScript，原本只看得到 <head> 和一段簡短的
// 靜態 fallback。預渲染後原始 HTML 就含有首屏、功能、方案與每一題 FAQ 的完整文字，以及由同一份文案產生的 JSON-LD。
//
// 做了什麼（任何一步對不上就讓 build 失敗，CI 不會部署半套結果）：
// 1. 載入 `vite build --ssr entry-server.tsx` 產生的 dist-ssr/entry-server.js。
// 2. #root 裡的靜態 fallback 換成 render(lang) 的結果（瀏覽器端仍由 index.tsx 的 createRoot 重新渲染，不做 hydration，原因見 README）。
// 3. <head> 的 <!--app-head--> 換成 JSON-LD（seo.ts）＋給不執行 JS 的瀏覽器用的 <noscript> 樣式。
// 4. 檢查 HTML 裡的 FAQ 問答和 JSON-LD 的 FAQPage 逐題一致、方案名稱都在 HTML 裡。
import { readFile, writeFile } from 'node:fs/promises';
import { fileURLToPath, pathToFileURL } from 'node:url';
import path from 'node:path';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const ssr = await import(pathToFileURL(path.join(root, 'dist-ssr/entry-server.js')).href);

const PAGES = [
  { lang: 'zh', file: 'dist/index.html' },
  { lang: 'en', file: 'dist/en/index.html' },
];

const HEAD_MARKER = '<!--app-head-->';
// 整個 #root（含原本的靜態 fallback）到 </body> 前；fallback 裡沒有 <div>，所以第一個「</div> 後面接 </body>」就是 #root 的結尾。
const ROOT_RE = /<div id="root">[\s\S]*?<\/div>(\s*<\/body>)/;
// React 19 renderToString 會在最前面輸出 <img> 的 <link rel="preload">。<head> 已經有挑過的 preload（首屏封面只在 ≥768px 預載），
// 這裡拿掉，避免重複或改變預載策略。
const LEADING_PRELOADS_RE = /^(?:<link rel="preload"[^>]*\/>)+/;
// 不執行 JavaScript 的瀏覽器：framer-motion 進場動畫的起始狀態（opacity:0、scaleX(0)）會寫成行內樣式，沒有 JS 就永遠停在透明。
const NOSCRIPT_STYLE =
  '<noscript><style>#root [style*="opacity:0"],#root [style*="scaleX(0)"]{opacity:1!important;transform:none!important}</style></noscript>';

function fail(message) {
  throw new Error(`[prerender] ${message}`);
}

function decodeEntities(s) {
  return s
    .replace(/&#x([0-9a-f]+);/gi, (_, h) => String.fromCodePoint(parseInt(h, 16)))
    .replace(/&#(\d+);/g, (_, d) => String.fromCodePoint(Number(d)))
    .replace(/&quot;/g, '"')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&nbsp;/g, '\u00a0')
    .replace(/&amp;/g, '&');
}

/** HTML 片段轉純文字：拿掉標籤（含 <wbr> 與 React 的 <!-- --> 文字分隔）、還原實體、不換行空白改成一般空白。 */
function textOf(html) {
  return decodeEntities(html.replace(/<[^>]+>/g, '')).replace(/\u00a0/g, ' ').replace(/\s+/g, ' ').trim();
}

function jsonLdScript(data) {
  // 防止文案裡出現 </script> 之類的字串提前結束 <script>。
  return `<script type="application/ld+json">${JSON.stringify(data).replace(/</g, '\\u003c')}</script>`;
}

function checkFaq(lang, appHtml, data) {
  const faqNode = data['@graph'].find((n) => n['@type'] === 'FAQPage');
  if (!faqNode) fail(`${lang}: JSON-LD 沒有 FAQPage`);
  const details = [...appHtml.matchAll(/<details class="faq-item[^"]*">([\s\S]*?)<\/details>/g)].map((m) => m[1]);
  const shown = details.map((d) => {
    const q = d.match(/<summary[^>]*>([\s\S]*?)<\/summary>/);
    const a = d.match(/<p class="faq-answer">([\s\S]*?)<\/p>/);
    if (!q || !a) fail(`${lang}: FAQ 的 HTML 結構和預期不同（找不到 <summary> 或 .faq-answer）`);
    return { q: textOf(q[1]), a: textOf(a[1]) };
  });
  const ld = faqNode.mainEntity.map((e) => ({ q: e.name, a: e.acceptedAnswer.text }));
  const expected = ssr.faqQuestions(lang);
  if (shown.length !== ld.length || shown.length !== expected.length) {
    fail(`${lang}: FAQ 題數不一致：HTML ${shown.length}、JSON-LD ${ld.length}、constants ${expected.length}`);
  }
  shown.forEach((item, i) => {
    const norm = (s) => s.replace(/\s+/g, ' ').trim();
    if (item.q !== norm(ld[i].q)) fail(`${lang}: 第 ${i + 1} 題問題不一致\n  HTML:    ${item.q}\n  JSON-LD: ${ld[i].q}`);
    if (item.a !== norm(ld[i].a)) fail(`${lang}: 第 ${i + 1} 題答案不一致\n  HTML:    ${item.a}\n  JSON-LD: ${ld[i].a}`);
  });
  return shown.length;
}

for (const { lang, file } of PAGES) {
  const target = path.join(root, file);
  const html = await readFile(target, 'utf8');
  const before = Buffer.byteLength(html);

  if (html.split(HEAD_MARKER).length !== 2) fail(`${file}: 找不到（或不只一個）${HEAD_MARKER}`);
  if (!ROOT_RE.test(html)) fail(`${file}: 找不到 <div id="root">…</div></body>`);

  const appHtml = ssr.render(lang).replace(LEADING_PRELOADS_RE, '');
  if (appHtml.includes('<link rel="preload"')) fail(`${lang}: 渲染結果中間還有 <link rel="preload">，請確認 React 的輸出格式`);
  const data = ssr.structuredData(lang);
  JSON.parse(JSON.stringify(data)); // 確認可序列化

  const faqCount = checkFaq(lang, appHtml, data);
  for (const name of ssr.planNames(lang)) {
    if (!appHtml.includes(`>${name}</h3>`)) fail(`${lang}: HTML 裡找不到方案「${name}」`);
  }

  const out = html
    .replace(HEAD_MARKER, `${jsonLdScript(data)}\n  ${NOSCRIPT_STYLE}`)
    .replace(ROOT_RE, (_, tail) => `<div id="root">${appHtml}</div>${tail}`);
  await writeFile(target, out);
  console.log(`[prerender] ${file}: ${before} → ${Buffer.byteLength(out)} bytes（FAQ ${faqCount} 題）`);
}
