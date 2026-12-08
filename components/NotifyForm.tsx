import React, { useId, useState } from 'react';
import { Gift, Mail } from 'lucide-react';
import { kitSubscribeUrl } from '../config';
import type { NotifyContent } from '../types';

type Phase = 'idle' | 'sending' | 'done' | 'error';

interface NotifyFormProps {
  notify: NotifyContent;
  /** 'start'：首屏（靠左）；'center'：收尾區（置中）。 */
  align: 'start' | 'center';
  /** 送進 GA4 事件的位置標籤（hero／final），不含任何個人資料。 */
  placement: string;
}

/**
 * 上架前收 email 的卡片：免費 PDF 封面＋迎新優惠提示＋表單，直接送到 Kit 的表單端點（Kit 允許跨網域 POST）。
 * - 有 JavaScript：fetch 送出、留在本頁顯示結果；Kit 回 { status: 'success' } 才算成功。
 * - 沒有 JavaScript（或 fetch 前就失敗）：一般表單送出到 Kit，由 Kit 的頁面顯示結果。
 * 訂閱者要點確認信裡的按鈕才會加入名單，確認後導到 /en/free/（在 Kit 表單設定）。
 */
const NotifyForm: React.FC<NotifyFormProps> = ({ notify, align, placement }) => {
  const inputId = useId();
  const statusId = useId();
  const [phase, setPhase] = useState<Phase>('idle');
  const action = kitSubscribeUrl(notify.formId);

  const onSubmit = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (phase === 'sending') return;
    setPhase('sending');
    try {
      const response = await fetch(action, {
        method: 'POST',
        body: new FormData(event.currentTarget),
        headers: { Accept: 'application/json' },
      });
      const data = (await response.json().catch(() => null)) as { status?: string } | null;
      if (!response.ok || data?.status !== 'success') throw new Error(`kit ${response.status}`);
      setPhase('done');
      const gtag = (window as unknown as { gtag?: (...args: unknown[]) => void }).gtag;
      gtag?.('event', 'generate_lead', { lead_source: 'kit_trainee', placement });
    } catch {
      setPhase('error');
    }
  };

  const { offer } = notify;

  return (
    <div className={`notify-card ${align === 'center' ? 'notify-card--center' : ''}`}>
      <div className="notify-top">
        <div className="notify-fan" aria-hidden="true">
          {notify.covers.map((src, i) => (
            <img key={src} src={src} alt="" width={78} height={101} loading="lazy" decoding="async" className={`notify-cover notify-cover--${i}`} />
          ))}
          <span className="notify-badge">{notify.badge}</span>
        </div>
        <div className="notify-copy">
          <p className="notify-title">
            {notify.title}
            <span className="notify-title-em">{notify.titleEm}</span>
          </p>
          <p className="notify-items">
            {notify.items.split(' · ').map((item, i, all) => (
              <React.Fragment key={item}>
                <span className="whitespace-nowrap">{item}</span>
                {i < all.length - 1 && ' · '}
              </React.Fragment>
            ))}
          </p>
        </div>
      </div>

      <div className="notify-offer">
        <Gift size={20} strokeWidth={2} aria-hidden="true" className="notify-offer__icon" />
        <p>
          <b>{offer.lead}</b> {offer.before}
          <b>{offer.strong}</b>
          {offer.after}
        </p>
      </div>

      {phase === 'done' ? (
        <div className="notify-done" role="status">
          <Mail size={20} strokeWidth={2} aria-hidden="true" className="notify-done__icon" />
          <p>{notify.success}</p>
        </div>
      ) : (
        <>
          <form className="notify-form" action={action} method="post" onSubmit={onSubmit} aria-describedby={statusId}>
            <label htmlFor={inputId} className="sr-only">
              {notify.label}
            </label>
            <input
              id={inputId}
              className="notify-input"
              type="email"
              name="email_address"
              required
              autoComplete="email"
              inputMode="email"
              placeholder={notify.placeholder}
              disabled={phase === 'sending'}
            />
            <button type="submit" className="btn btn-primary notify-btn" disabled={phase === 'sending'}>
              {phase === 'sending' ? notify.sending : notify.button}
            </button>
          </form>
          <p
            id={statusId}
            className={`notify-hint ${phase === 'error' ? 'notify-hint--error' : ''}`}
            role={phase === 'error' ? 'alert' : undefined}
          >
            {phase === 'error' ? notify.error : notify.hint}
          </p>
        </>
      )}
    </div>
  );
};

export default NotifyForm;
