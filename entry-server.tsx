// build 時預渲染用的 SSR 入口（不會送到瀏覽器）：scripts/prerender.mjs 呼叫 render() 把整頁 HTML
// 寫進 dist/index.html、dist/en/index.html 的 #root，讓不執行 JavaScript 的爬蟲（GPTBot、ClaudeBot、
// PerplexityBot 等）也讀得到完整內容；JSON-LD 也從這裡取得。瀏覽器端仍由 index.tsx 的 createRoot 重新渲染。
import React from 'react';
import { renderToString } from 'react-dom/server';
import App from './App';
import { buildStructuredData, plainText, visibleFaqItems } from './seo';
import { CONTENT } from './constants';
import type { Lang } from './types';

export function render(lang: Lang): string {
  return renderToString(<App lang={lang} />);
}

export function structuredData(lang: Lang): Record<string, unknown> {
  return buildStructuredData(lang);
}

/** 給 prerender.mjs 檢查用：頁面上應該出現的 FAQ 問題（純文字）。 */
export function faqQuestions(lang: Lang): string[] {
  return visibleFaqItems(CONTENT[lang].faq).map((item) => plainText(item.q));
}

/** 給 prerender.mjs 檢查用：方案卡的名稱。 */
export function planNames(lang: Lang): string[] {
  return CONTENT[lang].plans.plans.map((plan) => plan.name);
}
