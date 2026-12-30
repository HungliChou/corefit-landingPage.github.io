import React, { useEffect, useRef, useState } from 'react';
import { Pause, Play } from 'lucide-react';
import type { ContentData, DemoClip, Lang } from '../types';
import CjkText from './CjkText';
import { canAutoplay } from './LoopVideo';
import PlanBadge from './PlanBadge';
import Reveal from './Reveal';

/**
 * 舞台裡的循環影片：靜音，進入畫面才載入並播放，離開畫面就暫停。
 * 使用者關閉動態效果、省流量或慢速網路時只顯示封面，按播放鈕才播；切換動作時沿用目前「要不要播」的狀態。
 */
const DemoVideo: React.FC<{ clip: DemoClip; lang: Lang; labels: { play: string; pause: string } }> = ({ clip, lang, labels }) => {
  const ref = useRef<HTMLVideoElement>(null);
  const [playing, setPlaying] = useState(false);
  const wanted = useRef(false);
  const inView = useRef(false);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    // React 不會輸出 muted 屬性，iOS 要有這個屬性才允許自動播放
    el.muted = true;
    el.setAttribute('muted', '');
    wanted.current = canAutoplay();
    if (!('IntersectionObserver' in window)) return;
    const io = new IntersectionObserver(
      ([entry]) => {
        inView.current = entry.isIntersecting;
        if (!entry.isIntersecting) el.pause();
        else if (wanted.current) el.play().catch(() => undefined);
      },
      { threshold: 0.25 }
    );
    io.observe(el);
    return () => io.disconnect();
  }, []);

  // 換動作時 src 一變，瀏覽器會停下並重新載入，所以要再叫它播一次
  const first = useRef(true);
  useEffect(() => {
    if (first.current) {
      first.current = false;
      return;
    }
    const el = ref.current;
    if (el && wanted.current && inView.current) el.play().catch(() => undefined);
    else setPlaying(false);
  }, [clip.id]);

  const toggle = () => {
    const el = ref.current;
    if (!el) return;
    wanted.current = el.paused;
    if (el.paused) el.play().catch(() => undefined);
    else el.pause();
  };

  return (
    <>
      <video
        ref={ref}
        className="demos__video"
        src={`/media/demo-${clip.id}-${lang}.mp4`}
        poster={`/media/demo-${clip.id}-${lang}-poster.webp`}
        width={1280}
        height={768}
        muted
        loop
        playsInline
        preload="none"
        role="img"
        aria-label={clip.alt}
        onPlay={() => setPlaying(true)}
        onPause={() => setPlaying(false)}
      />
      <button type="button" className="demos__toggle" aria-label={playing ? labels.pause : labels.play} onClick={toggle}>
        {playing ? (
          <Pause size={14} fill="currentColor" strokeWidth={0} aria-hidden="true" />
        ) : (
          <Play size={14} fill="currentColor" strokeWidth={0} aria-hidden="true" />
        )}
      </button>
    </>
  );
};

/**
 * 動作示範（#demos）：首屏正下方的大區塊，主打 1,000+ 個完整的動作示範（文案不特別強調 3D）。
 * 上半是可切換動作的影片（畫面上有部位標籤，中英文各一份）＋「每個動作都附什麼」，下半是各部位的動作數量和一面動作牆。
 */
const Demos: React.FC<{ content: ContentData; lang: Lang }> = ({ content, lang }) => {
  const { demos, a11y, tags } = content;
  const [active, setActive] = useState(0);
  const clip = demos.clips[active];

  return (
    <section id="demos" aria-labelledby="demos-title" className="section section--demos">
      <div className="wrap">
        <Reveal className="mx-auto max-w-[860px] text-center">
          <p className="eyebrow">{demos.eyebrow}</p>
          <h2 id="demos-title" className="mt-3 text-ink">
            <span className="demos__count">{demos.count}</span>{' '}
            <span className="t-h2 mt-4 block md:mt-6">
              <CjkText text={demos.title} />
            </span>
          </h2>
          <p className="copy copy-wide mx-auto mt-4">
            <CjkText text={demos.sub} />
          </p>
        </Reveal>

        <Reveal amount={0.1} y={16} className="demos__panel mt-10 xl:mt-12">
          <div className="demos__show">
            <div className="demos__stage">
              <DemoVideo clip={clip} lang={lang} labels={a11y} />
            </div>
            <div className="demos__bar">
              <p className="demos__caption" aria-live="polite">
                {clip.name}
              </p>
              <p className="demos__legend">
                <span>
                  <i className="is-main" aria-hidden="true" />
                  {demos.legend.main}
                </span>
                <span>
                  <i className="is-assist" aria-hidden="true" />
                  {demos.legend.assist}
                </span>
              </p>
            </div>
            <ul className="demos__picker" aria-label={demos.pickerLabel}>
              {demos.clips.map((c, i) => (
                <li key={c.id}>
                  <button type="button" aria-pressed={i === active} onClick={() => setActive(i)}>
                    <img src={`/media/demo-${c.id}-thumb.webp`} width={480} height={288} alt="" loading="lazy" decoding="async" />
                    <span>{c.short}</span>
                  </button>
                </li>
              ))}
            </ul>
          </div>

          <div className="demos__info">
            <div className="flex items-start justify-between gap-3">
              <h3 className="demos__info-title">
                <CjkText text={demos.pointsTitle} tail={false} />
              </h3>
              <PlanBadge tag="free" label={tags.free} />
            </div>
            <ul className="demos__points">
              {demos.points.map(({ icon: Icon, title, body }) => (
                <li key={title}>
                  <span className="feat__icon" aria-hidden="true">
                    <Icon size={18} strokeWidth={2} />
                  </span>
                  <div className="min-w-0">
                    <h4>
                      <CjkText text={title} tail={false} />
                    </h4>
                    <p>
                      <CjkText text={body} />
                    </p>
                  </div>
                </li>
              ))}
            </ul>
          </div>
        </Reveal>

        <Reveal amount={0.2} y={12} className="mt-10 md:mt-14">
          <h3 className="demos__parts-title">
            <CjkText text={demos.partsTitle} tail={false} />
          </h3>
          <dl className="demos__parts">
            {demos.parts.map((p) => (
              <div key={p.label}>
                <dt>{p.label}</dt>
                <dd>{p.count}</dd>
              </div>
            ))}
          </dl>
        </Reveal>
      </div>

      {/* 裝飾用：只在捲動頁面時跟著平移（CSS scroll-driven），不會自己一直動，所以不需要暫停鈕。 */}
      <div className="demos__wall" aria-hidden="true">
        {[1, 2].map((n) => (
          <img key={n} src={`/media/demo-wall-${n}.webp`} width={6228} height={264} alt="" loading="lazy" decoding="async" />
        ))}
      </div>
    </section>
  );
};

export default Demos;
