import React from 'react';
import { ArrowDown } from 'lucide-react';
import { APP_STORE_URL, BETA_LINE_URL, IS_LIVE } from '../config';
import type { ContentData } from '../types';
import StatusChip from './StatusChip';
import CjkText from './CjkText';
import NotifyForm from './NotifyForm';

interface StoreCtaProps {
  variant: 'hero' | 'final';
  status: ContentData['status'];
  /** 上架前的公開測試入口；有值時主按鈕改成「加 LINE 參加公測」，原本的站內按鈕降為次要。 */
  beta?: ContentData['beta'];
  /** 上架前收 email 的表單（英文頁）；有值時取代原本的站內主按鈕。 */
  notify?: ContentData['notify'];
  /** Hero：「看看有哪些功能」→ #demos（功能從動作示範開始）；收尾：「看介紹影片」→ #film。 */
  secondary?: { label: string; href: string };
}

/**
 * 依 APP_STATUS 輸出 CTA：
 * - prelaunch：不顯示 Apple 徽章、不連 App Store，只顯示狀態說明文字（+ 站內錨點按鈕）。
 *   有 beta（中文頁）時，另外顯示連到 LINE 官方帳號的公開測試按鈕。
 *   有 notify（英文頁）時，主要行動改成留 email（Kit 表單，見 NotifyForm）。
 * - live：Apple 官方徽章（依 Apple 識別規範不改色、不變形）。
 */
const StoreCta: React.FC<StoreCtaProps> = ({ variant, status, secondary, beta, notify }) => {
  if (IS_LIVE) {
    const badgeHeight = variant === 'hero' ? 52 : 56;
    return (
      <div className={`flex flex-wrap items-center gap-3 ${variant === 'final' ? 'justify-center' : ''}`}>
        <a
          href={APP_STORE_URL}
          target="_blank"
          rel="noopener"
          className="inline-block rounded-[12px]"
        >
          <img src={status.badgeSrc} alt={status.badgeAlt} height={badgeHeight} style={{ height: badgeHeight, width: 'auto' }} />
        </a>
        {variant === 'hero' && secondary && (
          <a href={secondary.href} className="btn btn-secondary">
            {secondary.label}
          </a>
        )}
      </div>
    );
  }

  const betaButton = beta && (
    <a href={BETA_LINE_URL} target="_blank" rel="noopener" className="btn btn-primary">
      {beta.cta}
    </a>
  );

  if (notify) {
    if (variant === 'hero') {
      return (
        <div className="flex flex-col gap-4">
          <NotifyForm notify={notify} align="start" placement="hero" />
          <StatusChip label={status.comingSoon} />
        </div>
      );
    }
    return (
      <div className="flex flex-col items-center gap-6">
        <NotifyForm notify={notify} align="center" placement="final" />
        <div className="flex flex-wrap items-center justify-center gap-x-5 gap-y-3">
          {secondary && (
            <a href={secondary.href} className="btn btn-secondary">
              {secondary.label}
            </a>
          )}
          <StatusChip label={status.comingSoon} />
        </div>
      </div>
    );
  }

  if (variant === 'hero' && beta) {
    return (
      <div className="flex flex-col gap-3">
        <div className="flex flex-wrap items-center gap-3">
          {betaButton}
          {secondary && (
            <a href={secondary.href} className="btn btn-secondary">
              {secondary.label}
              <ArrowDown size={18} strokeWidth={2.25} aria-hidden="true" />
            </a>
          )}
        </div>
        <p className="text-[14px] leading-[1.6] text-ink-3">
          <CjkText text={beta.hint} />
        </p>
      </div>
    );
  }

  if (variant === 'final' && beta) {
    return (
      <div className="flex flex-col items-center gap-5">
        <div className="flex flex-wrap items-center justify-center gap-3">
          {betaButton}
          {secondary && (
            <a href={secondary.href} className="btn btn-secondary">
              {secondary.label}
            </a>
          )}
        </div>
        <StatusChip label={status.comingSoon} />
      </div>
    );
  }

  if (variant === 'hero') {
    return (
      <div className="flex flex-wrap items-center gap-x-5 gap-y-3">
        {secondary && (
          <a href={secondary.href} className="btn btn-primary">
            {secondary.label}
            <ArrowDown size={18} strokeWidth={2.25} aria-hidden="true" />
          </a>
        )}
        <StatusChip label={status.comingSoon} />
      </div>
    );
  }

  return (
    <div className="flex flex-col items-center gap-5">
      {secondary && (
        <a href={secondary.href} className="btn btn-secondary">
          {secondary.label}
        </a>
      )}
      <StatusChip label={status.comingSoon} />
    </div>
  );
};

export default StoreCta;
