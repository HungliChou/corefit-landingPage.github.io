import React, { useCallback, useEffect, useRef, useState } from 'react';
import { ArrowRight, ChevronLeft, ChevronRight, Pause, Play, Users } from 'lucide-react';
import { useMediaQuery, usePrefersReducedMotion } from '../hooks';
import type { Chapter, ContentData, Lang, UiShot } from '../types';
import CjkText from './CjkText';
import { canAutoplay } from './LoopVideo';
import PlanBadge from './PlanBadge';
import Reveal from './Reveal';

interface StoryProps {
  content: ContentData;
  lang: Lang;
}

/**
 * App 介面裁圖（public/media/ui-{lang}-<name>.webp，1x 寬 400px、@2x 寬 800px）的 1x 高度。
 * 來源與裁切範圍見 README「媒體素材」；重新裁圖時要一起更新這裡。
 */
const UI_W = 400;
const UI_H: Record<Lang, Record<UiShot, number>> = {
  zh: { setup: 241, plan: 233, checkin: 289, smartfill: 351, logging: 272, fatigue: 306, swap: 360, demo: 271, metrics: 305, calendar: 206, matrix: 361 },
  en: { setup: 241, plan: 233, checkin: 289, smartfill: 351, logging: 272, fatigue: 306, swap: 360, demo: 271, metrics: 305, calendar: 206, matrix: 361 },
};

const UiImage: React.FC<{ lang: Lang; name: UiShot; alt: string; className: string; sizes: string }> = ({
  lang,
  name,
  alt,
  className,
  sizes,
}) => {
  const base = `/media/ui-${lang}-${name}`;
  return (
    <img
      src={`${base}.webp`}
      srcSet={`${base}.webp ${UI_W}w, ${base}@2x.webp ${UI_W * 2}w`}
      sizes={sizes}
      width={UI_W}
      height={UI_H[lang][name]}
      loading="lazy"
      decoding="async"
      alt={alt}
      className={className}
    />
  );
};

/**
 * 舞台裡的循環影片（3D 動作示範）：靜音，進入畫面才載入並播放，離開畫面就暫停。
 * 使用者關閉動態效果、省流量或慢速網路時只顯示封面，按播放鈕才播。
 */
const StageVideo: React.FC<{ name: string; alt: string; labels: { play: string; pause: string } }> = ({ name, alt, labels }) => {
  const ref = useRef<HTMLVideoElement>(null);
  const [playing, setPlaying] = useState(false);
  const wanted = useRef(false);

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
        if (!entry.isIntersecting) el.pause();
        else if (wanted.current) el.play().catch(() => undefined);
      },
      { threshold: 0.25 }
    );
    io.observe(el);
    return () => io.disconnect();
  }, []);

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
        className="feat__video"
        src={`/media/${name}.mp4`}
        poster={`/media/${name}-poster.webp`}
        width={960}
        height={576}
        muted
        loop
        playsInline
        preload="none"
        role="img"
        aria-label={alt}
        onPlay={() => setPlaying(true)}
        onPause={() => setPlaying(false)}
      />
      <button type="button" className="feat__toggle" aria-label={playing ? labels.pause : labels.play} onClick={toggle}>
        {playing ? (
          <Pause size={13} fill="currentColor" strokeWidth={0} aria-hidden="true" />
        ) : (
          <Play size={13} fill="currentColor" strokeWidth={0} aria-hidden="true" />
        )}
      </button>
    </>
  );
};

/**
 * 卡片上方的 App 畫面：裁好的介面卡片從舞台上緣露出，下緣淡出到卡片底色。
 * 大卡（wide，≥1024 的 AI 教練）：舞台裡上下排兩張完整的介面——上方是計畫設定（計畫長度、每週訓練日），
 * 下方是計畫週期卡，兩張不重疊。
 * 有 video 的卡片（3D 動作示範）改放鋪滿舞台的循環影片。
 */
const FeatureStage: React.FC<{ lang: Lang; content: ContentData; chapter: Chapter; index: number; wide: boolean }> = ({
  lang,
  content,
  chapter,
  index,
  wide,
}) => {
  const [main, back] = chapter.ui;
  if (chapter.video) {
    return (
      <div className="feat__stage">
        <StageVideo name={chapter.video} alt={chapter.alt} labels={content.a11y} />
      </div>
    );
  }
  return (
    <div className="feat__stage">
      {wide && back && (
        <UiImage lang={lang} name={back} alt="" className="feat__ui feat__ui--back" sizes="(min-width:1280px) 340px, 260px" />
      )}
      <UiImage
        lang={lang}
        name={main}
        alt={chapter.alt}
        className={`feat__ui feat__ui--${main}${wide && back ? ' feat__ui--front' : ''}`}
        sizes={
          wide && back
            ? '(min-width:1280px) 420px, 300px'
            : '(min-width:1280px) 340px, (min-width:1024px) 290px, min(76vw, 300px)'
        }
      />
    </div>
  );
};

/**
 * 卡片文字：功能名稱（h3）是主標題，下面一句副標說明它做什麼，再來是內文與重點。
 * 圖示與方案標籤排在名稱上方同一列（圖示靠左、標籤靠右），名稱獨佔整行，
 * 每張卡的名稱起點一致；一般卡片的這一列跨在舞台下緣（見 index.css .feat__body），大卡則在文字欄頂端。
 * DOM 順序是名稱 → 標籤，螢幕閱讀器先讀到功能名稱。
 */
const FeatureText: React.FC<{ chapter: Chapter; content: ContentData; wide: boolean }> = ({ chapter, content, wide }) => {
  const Icon = chapter.icon;
  return (
    <div className="feat__body">
      <div className="feat__head">
        <h3 className={wide ? 'feat__name feat__name--lg' : 'feat__name'}>
          <CjkText text={chapter.name} tail={false} />
        </h3>
        <span className="feat__tags">
          {chapter.tags.map((tag) => (
            <PlanBadge key={tag} tag={tag} label={content.tags[tag]} />
          ))}
        </span>
        <span className="feat__icon" aria-hidden="true">
          <Icon size={wide ? 20 : 18} strokeWidth={2} />
        </span>
      </div>
      <p className={wide ? 'feat__lead feat__lead--lg' : 'feat__lead'}>
        <CjkText text={chapter.lead} />
      </p>
      <p className="feat__copy mt-2.5">
        <CjkText text={chapter.body} />
      </p>
      {chapter.bullets.length > 0 && (
        <ul className="bullets mt-3 space-y-1.5">
          {chapter.bullets.map((b) => (
            <li key={b} className="feat__bullet">
              <span className="dot mt-[0.62em]" aria-hidden="true" />
              <span>
                <CjkText text={b} />
              </span>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
};

/**
 * 「你是教練？」小卡：三欄格子排不滿時補在最後一格，連到首頁的教練版區塊（#coach）。
 * 只在桌機格子出現；手機滑動列不放，教練版區塊在下面不遠。
 */
const CoachTeaser: React.FC<{ content: ContentData; delay: number }> = ({ content, delay }) => {
  const { teaser, eyebrow } = content.coach;
  return (
    <Reveal as="li" amount={0.2} y={16} delay={delay} className="feat feat--teaser">
      <a href="#coach" className="feat-teaser">
        <span className="feat__icon" aria-hidden="true">
          <Users size={18} strokeWidth={2} />
        </span>
        <p className="eyebrow">{eyebrow}</p>
        <h3 className="feat__name">
          <CjkText text={teaser.title} tail={false} />
        </h3>
        <p className="feat__copy">
          <CjkText text={teaser.body} />
        </p>
        <span className="feat-teaser__link">
          {teaser.link}
          <ArrowRight size={16} strokeWidth={2.25} aria-hidden="true" />
        </span>
      </a>
    </Reveal>
  );
};

/** ≥1024：三欄 bento。第一張（AI 教練）是橫跨兩欄的大卡，文字在左、畫面在右；最後一列沒排滿時補一張教練版小卡。 */
const FeatureGrid: React.FC<StoryProps> = ({ content, lang }) => {
  const chapters = content.features.chapters;
  const cells = chapters.length + 1; // 大卡佔兩格
  return (
    <ol className="feat-grid mt-10 xl:mt-12">
      {chapters.map((chapter, i) => {
        const wide = i === 0;
        return (
          <Reveal
            key={chapter.name}
            as="li"
            amount={0.2}
            y={16}
            delay={wide ? 0 : ((i - 1) % 3) * 0.05}
            className={`feat ${wide ? 'feat--wide' : ''}`}
          >
            <FeatureStage lang={lang} content={content} chapter={chapter} index={i} wide={wide} />
            <FeatureText chapter={chapter} content={content} wide={wide} />
          </Reveal>
        );
      })}
      {cells % 3 !== 0 && <CoachTeaser content={content} delay={((chapters.length - 1) % 3) * 0.05} />}
    </ol>
  );
};

/** 滑動列每張卡片的間距（卡寬＋gap）。 */
function stride(rail: HTMLElement): number {
  const first = rail.firstElementChild as HTMLElement | null;
  const gap = parseFloat(getComputedStyle(rail).columnGap) || 0;
  return first ? first.offsetWidth + gap : rail.clientWidth;
}

/** 可捲到的停靠點數：平板寬度一次看得到兩張以上，最後一個停靠點之後就捲不動了，點數要比卡片少。 */
function snapStops(rail: HTMLElement): number {
  const count = rail.children.length;
  const max = rail.scrollWidth - rail.clientWidth;
  if (max <= 4) return 1;
  return Math.min(count, Math.ceil((max - 4) / stride(rail)) + 1);
}

/** <1024：橫向滑動列（scroll-snap），下方有進度點與上一個／下一個按鈕。進度點一個對應一個停靠點。 */
const FeatureRail: React.FC<StoryProps> = ({ content, lang }) => {
  const { features } = content;
  const reduced = usePrefersReducedMotion();
  const chapters = features.chapters;
  const railRef = useRef<HTMLOListElement | null>(null);
  const [active, setActive] = useState(0);
  const [stops, setStops] = useState(chapters.length);
  const [edge, setEdge] = useState({ start: true, end: false });

  const sync = useCallback(() => {
    const rail = railRef.current;
    if (!rail) return;
    const total = snapStops(rail);
    const left = rail.scrollLeft;
    const atEnd = left >= rail.scrollWidth - rail.clientWidth - 4;
    setStops(total);
    setActive(atEnd ? total - 1 : Math.min(total - 1, Math.round(left / stride(rail))));
    setEdge({ start: left <= 4, end: atEnd });
  }, []);

  useEffect(() => {
    const rail = railRef.current;
    if (!rail) return;
    let raf = 0;
    const onScroll = () => {
      cancelAnimationFrame(raf);
      raf = requestAnimationFrame(sync);
    };
    sync();
    rail.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('resize', onScroll);
    return () => {
      cancelAnimationFrame(raf);
      rail.removeEventListener('scroll', onScroll);
      window.removeEventListener('resize', onScroll);
    };
  }, [sync]);

  const step = (dir: 1 | -1) => {
    const rail = railRef.current;
    if (!rail) return;
    rail.scrollBy({ left: dir * stride(rail), behavior: reduced ? 'auto' : 'smooth' });
  };

  return (
    <div className="mt-8 md:mt-10">
      <ol ref={railRef} className="feat-rail" tabIndex={0} aria-label={features.listLabel}>
        {chapters.map((chapter, i) => (
          <li key={chapter.name} className="feat">
            <FeatureStage lang={lang} content={content} chapter={chapter} index={i} wide={false} />
            <FeatureText chapter={chapter} content={content} wide={false} />
          </li>
        ))}
      </ol>
      <div className="mt-4 flex items-center justify-between gap-4">
        <div className="flex min-w-0 items-center gap-3">
          <div className="feat-dots shrink-0" aria-hidden="true">
            {chapters.slice(0, stops).map((c, i) => (
              <span key={c.name} className={i === active ? 'is-active' : ''} />
            ))}
          </div>
          {/* Below 360px the row cannot fit dots + hint + both buttons; the arrows and dots already say "swipe". */}
          <p className="fine truncate max-[359px]:hidden">{features.swipeHint}</p>
        </div>
        <div className="flex shrink-0 gap-2">
          <button type="button" className="icon-btn icon-btn--sm" aria-label={features.prev} disabled={edge.start} onClick={() => step(-1)}>
            <ChevronLeft size={18} aria-hidden="true" />
          </button>
          <button type="button" className="icon-btn icon-btn--sm" aria-label={features.next} disabled={edge.end} onClick={() => step(1)}>
            <ChevronRight size={18} aria-hidden="true" />
          </button>
        </div>
      </div>
    </div>
  );
};

const Story: React.FC<StoryProps> = ({ content, lang }) => {
  const isDesktop = useMediaQuery('(min-width: 1024px)');
  const { features } = content;

  return (
    <section id="features" aria-labelledby="features-title" className="section section--features">
      <div className="wrap">
        <Reveal className="mx-auto max-w-[720px] text-center">
          <p className="eyebrow">{features.eyebrow}</p>
          <h2 id="features-title" className="t-h2 mt-4 text-ink">
            <CjkText text={features.title} />
          </h2>
          <p className="copy copy-wide mx-auto mt-4">
            <CjkText text={features.sub} />
          </p>
        </Reveal>

        {isDesktop ? <FeatureGrid content={content} lang={lang} /> : <FeatureRail content={content} lang={lang} />}
      </div>
    </section>
  );
};

export default Story;
