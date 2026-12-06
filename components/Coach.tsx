import React from 'react';
import { ArrowRight } from 'lucide-react';
import type { ContentData } from '../types';
import CjkText from './CjkText';
import Reveal from './Reveal';

/**
 * 首頁的教練版區塊（#coach）：給「帶學員的教練」看的獨立一區，主按鈕連到教練版介紹頁。
 * 手機：標題 → 兩張 App 畫面 → 功能點 → 按鈕；桌機：左欄標題＋功能點＋按鈕、右欄畫面（排法同 Film）。
 * 功能點與畫面都來自 constants.tsx 的 coach，之後加「套票與收款」只改資料。
 */
const Coach: React.FC<{ content: ContentData }> = ({ content }) => {
  const { coach } = content;
  const [front, back] = coach.shots;
  return (
    <section id="coach" aria-labelledby="coach-title" className="section coach-bg">
      <div className="wrap grid items-center gap-12 lg:grid-cols-12 lg:gap-x-10 lg:gap-y-10">
        <Reveal className="text-center lg:col-span-6 lg:row-start-1 lg:self-end lg:text-left">
          <p className="eyebrow">{coach.eyebrow}</p>
          <h2 id="coach-title" className="t-h2 mt-4 text-ink">
            <CjkText text={coach.title} tail={false} />
          </h2>
          <p className="copy mx-auto mt-5 lg:mx-0">
            <CjkText text={coach.body} />
          </p>
        </Reveal>

        <Reveal className="flex justify-center lg:col-span-6 lg:col-start-7 lg:row-span-2 lg:row-start-1" amount={0.2}>
          <div className="coach-shots">
            <img
              src={back.src}
              alt={back.alt}
              width={720}
              height={949}
              loading="lazy"
              decoding="async"
              className="coach-shot coach-shot--back"
            />
            <img
              src={front.src}
              alt={front.alt}
              width={720}
              height={949}
              loading="lazy"
              decoding="async"
              className="coach-shot coach-shot--front"
            />
          </div>
        </Reveal>

        <div className="lg:col-span-6 lg:row-start-2 lg:self-start">
          <ul className="coach-points">
            {coach.items.map((item, i) => {
              const Icon = item.icon;
              return (
                <Reveal key={item.title} as="li" delay={(i % 2) * 0.06} amount={0.3} y={12} className="coach-point">
                  <span className="icon-tile coach-point__icon" aria-hidden="true">
                    <Icon size={20} strokeWidth={2} />
                  </span>
                  <div className="min-w-0">
                    <h3 className="t-h4 text-ink">
                      <CjkText text={item.title} tail={false} />
                    </h3>
                    <p className="mt-1.5 text-[15px] leading-[1.7] text-ink-2">
                      <CjkText text={item.body} />
                    </p>
                  </div>
                </Reveal>
              );
            })}
          </ul>

          <div className="mt-9 flex flex-col items-center gap-3 sm:flex-row sm:justify-center lg:justify-start">
            <a href={coach.cta.href} className="btn btn-primary w-full sm:w-auto">
              {coach.cta.label}
              <ArrowRight size={18} strokeWidth={2.25} aria-hidden="true" />
            </a>
            <a href={coach.secondary.href} className="btn btn-secondary w-full sm:w-auto">
              {coach.secondary.label}
            </a>
          </div>
          <p className="fine mt-4 text-center lg:text-left">
            <CjkText text={coach.note} />
          </p>
        </div>
      </div>
    </section>
  );
};

export default Coach;
