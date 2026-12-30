import type { LucideIcon } from 'lucide-react';

export type Lang = 'zh' | 'en';

export type PlanTag = 'free' | 'points' | 'pro' | 'coach';

export interface InlineLink {
  /** 必須是所屬段落文字裡的一段原文；元件會把它包成 <a>。 */
  text: string;
  href: string;
}

/** 功能卡片用的 App 介面裁圖（public/media/ui-{zh,en}-<name>.webp）。 */
export type UiShot = 'plan' | 'setup' | 'checkin' | 'smartfill' | 'logging' | 'fatigue' | 'swap' | 'metrics' | 'calendar' | 'matrix';

export interface Chapter {
  /** 卡片配圖：第一張是主圖；第二張只在桌機大卡上疊在主圖後方。 */
  ui: [UiShot] | [UiShot, UiShot];
  /** 功能名稱，卡片的主標題（h3），例如「智能填重」。 */
  name: string;
  /** 名稱旁的小圖示。 */
  icon: LucideIcon;
  /** 名稱下方一句話說明這個功能做什麼（副標）。 */
  lead: string;
  body: string;
  bullets: string[];
  tags: PlanTag[];
  alt: string;
}

/** 動作示範區塊可切換的影片（public/media/demo-<id>-{zh,en}.mp4 與 -poster.webp；按鈕縮圖 demo-<id>-thumb.webp）。 */
export interface DemoClip {
  id: 'squat' | 'bench' | 'deadlift' | 'pullup' | 'pushup' | 'press';
  /** 舞台下緣顯示的完整動作名稱（和 App 裡一致）。 */
  name: string;
  /** 縮圖按鈕上的短名稱。 */
  short: string;
  alt: string;
}

export interface MoreItem {
  icon: LucideIcon;
  title: string;
  body: string;
  tag?: PlanTag;
  link?: InlineLink;
}

/** 首頁教練版區塊的一個功能點。之後加「套票與收款」時，在 items 多加一筆即可。 */
export interface CoachPoint {
  icon: LucideIcon;
  title: string;
  body: string;
}

export interface Step {
  title: string;
  body: string;
}

export interface Plan {
  name: string;
  lead: string;
  items: string[];
  highlight?: boolean;
}

export interface FaqItem {
  q: string;
  a: string;
  link?: InlineLink;
}

export interface TextPart {
  text: string;
  /** 外語片段的 BCP 47 語言碼，例如中文頁裡的 "en"。 */
  lang?: string;
}

export interface ContentData {
  brand: string;
  a11y: {
    skip: string;
    navLabel: string;
    home: string;
    menuOpen: string;
    menuClose: string;
    /** 語言切換連結上顯示的文字（EN／中文）。 */
    langSwitch: string;
    langHref: string;
    /** 語言切換連結的 aria-label（須包含 langSwitch 的可見文字，WCAG 2.5.3）。 */
    langLabel: string;
    /** 切換目標語言的語言碼（hreflang 與 lang）。 */
    langCode: string;
    pause: string;
    play: string;
    heroVideoDesc: string;
    filmPlay: string;
    filmVideoLabel: string;
  };
  tags: Record<PlanTag, string>;
  status: { comingSoon: string; badgeAlt: string; badgeSrc: string; navDownload: string };
  /** 上架前的公開測試入口（連到 LINE 官方帳號）。只有中文頁有；上架後（IS_LIVE）不顯示。 */
  beta?: {
    /** 首屏與收尾區的主按鈕文字。 */
    cta: string;
    /** 導覽列按鈕文字（較短）。 */
    navCta: string;
    /** 按鈕下方一句話：加好友後要做什麼。 */
    hint: string;
  };
  /** 上架前收 email 的表單（Kit）。只有英文頁有；上架後（IS_LIVE）不顯示。 */
  notify?: NotifyContent;
  nav: { href: string; label: string }[];
  hero: {
    eyebrow: string;
    h1a: string;
    h1b: string;
    sub: string;
    cta: string;
    /** 首屏說明列：每個 item 是不換行的一組；只在 item 之間（分隔符號後）換行。 */
    meta: { sep: string; gap: string; items: TextPart[][] };
  };
  /** 首屏正下方的「動作示範」大區塊（#demos）。 */
  demos: {
    eyebrow: string;
    /** 標題上方的大數字，和 title 連成一句。 */
    count: string;
    title: string;
    sub: string;
    clips: DemoClip[];
    pickerLabel: string;
    legend: { main: string; assist: string };
    pointsTitle: string;
    points: { icon: LucideIcon; title: string; body: string }[];
    partsTitle: string;
    /** 各部位動作數，無條件捨去到十位；來源見 README「動作數量」。 */
    parts: { label: string; count: string }[];
    /** JSON-LD featureList 用的一句話。 */
    summary: string;
  };
  features: {
    eyebrow: string;
    title: string;
    sub: string;
    chapters: Chapter[];
    /** <1024 橫向滑動列：可見的滑動提示、捲動區塊的 aria-label、上一個／下一個按鈕的 aria-label。 */
    swipeHint: string;
    listLabel: string;
    prev: string;
    next: string;
  };
  more: { eyebrow: string; title: string; items: MoreItem[] };
  /** 首頁獨立的教練版區塊（#coach），主按鈕連到教練版介紹頁（/coach/、/en/coach/）。 */
  coach: {
    eyebrow: string;
    title: string;
    body: string;
    items: CoachPoint[];
    /** 按鈕下方的小字（學員免費、內含席位）。 */
    note: string;
    cta: { label: string; href: string };
    secondary: { label: string; href: string };
    /** 右側兩張 App 畫面（public/coach/media/ 的裁圖，720×949）：第一張在前、第二張在後。 */
    shots: [{ src: string; alt: string }, { src: string; alt: string }];
    /** 功能格（≥1024 三欄）最後一格的空位：放一張「你是教練？」小卡，連到 #coach。 */
    teaser: { title: string; body: string; link: string };
  };
  how: { eyebrow: string; title: string; steps: Step[]; note: string };
  film: { eyebrow: string; title: string; body: string; closing: string };
  plans: {
    eyebrow: string;
    title: string;
    plans: Plan[];
    /** 推薦方案（highlight）上的小標籤。 */
    recommended: string;
    pointsTitle: string;
    pointsBody: string;
    fine: string;
  };
  faq: { title: string; firstPre: FaqItem; firstLive: FaqItem; items: FaqItem[]; more: string; email: string };
  download: { title: string; subPre: string; subLive: string; secondary: string };
  footer: {
    tagline: string;
    contact: string;
    support: string;
    partner: string;
    supportEmail: string;
    partnerEmail: string;
    // 教練版介紹頁（/coach/、/en/coach/）入口。
    coachGuide?: { label: string; text: string; href: string };
    // 學員加入說明頁（/join/）入口；只有中文版有（說明頁只做中文）。
    studentGuide?: { label: string; text: string; href: string };
    legal: string;
    links: { label: string; href: string }[];
    follow: string;
    trademark: string;
    copyright: string;
  };
}

export interface NotifyContent {
  /** Kit 表單 ID（config.ts 的 KIT_FORM_IDS）。 */
  formId: string;
  /** 導覽列按鈕文字（連到收尾區的表單）。 */
  navCta: string;
  /** 免費 PDF 封面（扇形疊放，純裝飾）。 */
  covers: string[];
  /** 封面右上角的圓形貼紙。 */
  badge: string;
  /** 主標：title 後面接漸層的 titleEm。 */
  title: string;
  titleEm: string;
  /** 主標下方：PDF 名稱一行。 */
  items: string;
  /** 迎新優惠提示：lead 粗體開頭，before + strong（粗體）+ after。數字依 CoreFit_Pricing.md 的 welcome 表，調價要一起改。 */
  offer: { lead: string; before: string; strong: string; after: string };
  label: string;
  placeholder: string;
  button: string;
  sending: string;
  /** 送出成功後取代表單的訊息。 */
  success: string;
  error: string;
  /** 表單下方一句話。 */
  hint: string;
}
