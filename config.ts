// 上架狀態開關：上架當天把 APP_STATUS 改成 'live'；HTML <head>、JSON-LD、/download 等其餘步驟見 README.md「上架當天切換清單」。
// prelaunch 時不顯示 Apple 徽章、不連到 App Store。
export type AppStatus = 'prelaunch' | 'live';
export const APP_STATUS: AppStatus = 'prelaunch';
export const IS_LIVE: boolean = (APP_STATUS as AppStatus) === 'live';
export const APP_STORE_URL = 'https://apps.apple.com/app/id6757706921';
export const HERO_POSTER_TIME = 7.6; // flow-*-poster.webp 取格秒數
// 上架前的公開測試入口：中文頁的按鈕連到 LINE 官方帳號，加好友後傳「公測」會自動回覆下載連結與安裝步驟。
// 這是 LINE 後台「加入好友管道」的「官網」管道（分析 → 好友 → 加入管道 可看人數）；要換連結時，這裡、public/go/beta/index.html、download/index.html 三處一起改。上架後（IS_LIVE）按鈕自動消失。
export const BETA_LINE_URL = 'https://lin.ee/VyxK2pL';
// 給人轉傳用的固定短網址 corefit-ai.com/go/beta：上架前導到 LINE，上架當天改導 App Store（見 README「上架當天切換清單」）。

// 社群帳號（依語言分開；只放確認存在、公開可看的帳號）。
export type SocialId = 'threads' | 'line' | 'youtube';
export interface SocialLink {
  id: SocialId;
  label: string;
  href: string;
}
export const SOCIAL_LINKS: Record<'zh' | 'en', SocialLink[]> = {
  zh: [
    { id: 'threads', label: 'Threads', href: 'https://www.threads.com/@corefit.tw' },
    { id: 'line', label: 'LINE', href: BETA_LINE_URL },
    { id: 'youtube', label: 'YouTube', href: 'https://www.youtube.com/@corefit_tw' },
  ],
  en: [
    { id: 'threads', label: 'Threads', href: 'https://www.threads.com/@getcorefit' },
    { id: 'youtube', label: 'YouTube', href: 'https://www.youtube.com/@getcorefit' },
  ],
};
