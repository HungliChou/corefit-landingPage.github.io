// 結構化資料（JSON-LD）：build 時由 scripts/prerender.mjs 透過 entry-server.tsx 呼叫，寫進 dist 的 <head>。
// 內容一律取自 constants.tsx／config.ts（和頁面上看得到的文字同一份來源），不在這裡另寫文案；
// 文案或上架狀態（APP_STATUS）一改，下次 build 的 JSON-LD 就跟著變。
import { APP_STORE_URL, IS_LIVE, SOCIAL_LINKS } from './config';
import { CONTENT } from './constants';
import type { ContentData, FaqItem, Lang } from './types';

export const SITE_ORIGIN = 'https://www.corefit-ai.com';
const ORG_ID = `${SITE_ORIGIN}/#org`;

/** 各語言頁的網址與 <html lang> 以外的語言碼（BCP 47，和 hreflang 一致）。 */
export const PAGE: Record<Lang, { url: string; inLanguage: string }> = {
  zh: { url: `${SITE_ORIGIN}/`, inLanguage: 'zh-Hant' },
  en: { url: `${SITE_ORIGIN}/en/`, inLanguage: 'en' },
};

/** 頁面上實際顯示的 FAQ（第一題依 APP_STATUS 切換）。Faq.tsx 與下方 FAQPage 共用，兩邊永遠一致。 */
export function visibleFaqItems(faq: ContentData['faq']): FaqItem[] {
  return [IS_LIVE ? faq.firstLive : faq.firstPre, ...faq.items];
}

/** 文案轉成純文字：拿掉 CjkText 的 {…} 不換行標記，不換行空白改成一般空白（畫面上看起來一樣）。 */
export function plainText(text: string): string {
  return text.replace(/[{}]/g, '').replace(/ /g, ' ');
}

/**
 * 組織的社群帳號（sameAs）：取 config.ts 的 SOCIAL_LINKS（頁尾「追蹤我們」），中英合併去重。
 * 不放 LINE：那是 lin.ee 的加好友短網址（LINE 後台「官網」管道的追蹤連結、上架後會換），不是公開的帳號頁。
 */
function organizationSameAs(): string[] {
  const urls = new Set<string>();
  for (const lang of Object.keys(SOCIAL_LINKS) as Lang[]) {
    for (const link of SOCIAL_LINKS[lang]) {
      if (link.id !== 'line') urls.add(link.href);
    }
  }
  return [...urls];
}

export function buildStructuredData(lang: Lang): Record<string, unknown> {
  const content = CONTENT[lang];
  const page = PAGE[lang];
  const supportEmail = content.footer.supportEmail;
  const appId = `${page.url}#app`;

  const organization = {
    '@type': 'Organization',
    '@id': ORG_ID,
    name: content.brand,
    url: `${SITE_ORIGIN}/`,
    logo: `${SITE_ORIGIN}/media/logo-512.png?v=2`,
    email: supportEmail,
    sameAs: organizationSameAs(),
  };

  const website = {
    '@type': 'WebSite',
    '@id': `${page.url}#site`,
    url: page.url,
    name: content.brand,
    inLanguage: page.inLanguage,
    publisher: { '@id': ORG_ID },
  };

  // 價格：頁面只寫「免費開始」與「價格依地區而異，以 App 內顯示為準」，所以只標免費下載（price 0），
  // 訂閱價格不寫進結構化資料；說明文字直接用頁面上的這兩句（首屏說明列第一項「免費開始」＋方案區的小字）。
  const freeLabel = plainText(content.hero.meta.items[0].map((part) => part.text).join(''));
  const app: Record<string, unknown> = {
    '@type': 'MobileApplication',
    '@id': appId,
    name: content.brand,
    operatingSystem: 'iOS',
    applicationCategory: 'HealthApplication',
    inLanguage: [PAGE.zh.inLanguage, PAGE.en.inLanguage], // App 本身支援繁體中文與英文（首屏說明列）
    description: plainText(content.hero.sub),
    url: page.url,
    image: `${SITE_ORIGIN}/media/logo-512.png?v=2`,
    publisher: { '@id': ORG_ID },
    featureList: [content.demos.summary, ...content.features.chapters.map((c) => `${plainText(c.name)}${lang === 'zh' ? '：' : ': '}${plainText(c.lead)}`)],
    offers: {
      '@type': 'Offer',
      price: '0',
      priceCurrency: 'USD',
      description: `${freeLabel}${lang === 'zh' ? '。' : '. '}${plainText(content.plans.fine)}`,
    },
  };
  // App Store 連結只在上架後（IS_LIVE）才放，和頁面上的下載按鈕同步。
  if (IS_LIVE) app.downloadUrl = APP_STORE_URL;

  const faqPage = {
    '@type': 'FAQPage',
    '@id': `${page.url}#faq`,
    url: page.url,
    name: plainText(content.faq.title),
    inLanguage: page.inLanguage,
    isPartOf: { '@id': `${page.url}#site` },
    about: { '@id': appId },
    mainEntity: visibleFaqItems(content.faq).map((item) => ({
      '@type': 'Question',
      name: plainText(item.q),
      acceptedAnswer: { '@type': 'Answer', text: plainText(item.a) },
    })),
  };

  return { '@context': 'https://schema.org', '@graph': [organization, website, app, faqPage] };
}
