import React from 'react';
import { IS_LIVE, SOCIAL_LINKS } from '../config';
import type { SocialId } from '../config';
import type { ContentData, Lang } from '../types';
import CjkText from './CjkText';
import CoreFitLogo from './CoreFitLogo';
import { AtSign, MessageCircle, Youtube } from 'lucide-react';

// 頁尾社群連結用「小圖示＋平台名稱」的膠囊：Threads、LINE 在 lucide 沒有品牌圖示，只放圖示認不出來，所以一律附上文字。
const SOCIAL_ICONS: Record<SocialId, typeof AtSign> = { threads: AtSign, line: MessageCircle, youtube: Youtube };

const Footer: React.FC<{ content: ContentData; lang: Lang; inert?: boolean }> = ({ content, lang, inert }) => {
  const { footer, brand } = content;
  const social = SOCIAL_LINKS[lang];
  const hasSocial = social.length > 0;

  return (
    <footer inert={inert} className="border-t border-line">
      <div className="wrap pb-10 pt-14 md:pt-16">
        {/* 平板起不等寬欄：品牌欄略寬、聯絡欄足以放下完整 email（不再 break-all 把 email 拆行） */}
        <div
          className={`grid gap-10 md:gap-8 ${
            hasSocial
              ? 'md:grid-cols-2 lg:grid-cols-[1.4fr_1.2fr_1fr_1fr]'
              : 'md:grid-cols-[1.4fr_1.2fr_1fr]'
          }`}
        >
          <div>
            <div className="flex items-center gap-2.5">
              <CoreFitLogo size={28} className="h-7 w-7" />
              <span className="text-[20px] font-extrabold tracking-[-0.01em] text-ink" style={{ fontFamily: '"Mona Sans", system-ui, sans-serif' }}>
                {brand}
              </span>
            </div>
            <p className="mt-4 text-[15px] text-ink-2">
              <CjkText text={footer.tagline} />
            </p>
          </div>

          <div>
            <h2 className="text-[14px] font-semibold text-ink">{footer.contact}</h2>
            <ul className="mt-4 space-y-4 text-[14px]">
              <li>
                <span className="block text-[13px] text-ink-3">{footer.support}</span>
                <a href={`mailto:${footer.supportEmail}`} className="link-quiet mt-1 inline-block whitespace-nowrap">
                  {footer.supportEmail}
                </a>
              </li>
              <li>
                <span className="block text-[13px] text-ink-3">{footer.partner}</span>
                <a href={`mailto:${footer.partnerEmail}`} className="link-quiet mt-1 inline-block whitespace-nowrap">
                  {footer.partnerEmail}
                </a>
              </li>
              {footer.coachGuide && (
                <li>
                  <span className="block text-[13px] text-ink-3">{footer.coachGuide.label}</span>
                  <a href={footer.coachGuide.href} className="link-quiet mt-1 inline-block whitespace-nowrap">
                    {footer.coachGuide.text}
                  </a>
                </li>
              )}
              {footer.studentGuide && (
                <li>
                  <span className="block text-[13px] text-ink-3">{footer.studentGuide.label}</span>
                  <a href={footer.studentGuide.href} className="link-quiet mt-1 inline-block whitespace-nowrap">
                    {footer.studentGuide.text}
                  </a>
                </li>
              )}
            </ul>
          </div>

          <div>
            <h2 className="text-[14px] font-semibold text-ink">{footer.legal}</h2>
            <ul className="mt-4 space-y-3 text-[14px]">
              {footer.links.map((link) => (
                <li key={link.href}>
                  <a href={link.href} className="link-quiet">
                    {link.label}
                  </a>
                </li>
              ))}
            </ul>
          </div>

          {hasSocial && (
            <div>
              <h2 className="text-[14px] font-semibold text-ink">{footer.follow}</h2>
              <ul className="mt-4 flex flex-wrap gap-2.5">
                {social.map((link) => {
                  const Icon = SOCIAL_ICONS[link.id];
                  return (
                    <li key={link.id}>
                      <a
                        href={link.href}
                        target="_blank"
                        rel="noopener"
                        className="inline-flex h-10 items-center gap-2 rounded-full border border-line px-3.5 text-[14px] font-medium text-ink-2 transition-colors hover:border-line-strong hover:text-ink"
                      >
                        <Icon size={16} strokeWidth={2} aria-hidden="true" />
                        {link.label}
                      </a>
                    </li>
                  );
                })}
              </ul>
            </div>
          )}
        </div>

        <div className="mt-12 space-y-2 border-t border-line pt-6 text-[13px] text-ink-3">
          {IS_LIVE && (
            <p>
              <CjkText text={footer.trademark} />
            </p>
          )}
          <p>{footer.copyright}</p>
        </div>
      </div>
    </footer>
  );
};

export default Footer;
