'use client';

import { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import Link from 'next/link';
import { Globe2, Maximize2, X } from 'lucide-react';
import { useLocale, UI_DICT } from '../../lib/i18n';

export type SanctuaryFocusTarget = 'monitor' | 'book' | 'lamp' | null;
type PortalPhase = 'closed' | 'opening' | 'open' | 'closing';

const ENTER_DURATION_MS = 2500;
const EXIT_DURATION_MS = 2300;
const MAX_REVEAL_PCT = 152;

const easeInOutSine = (t: number) => -(Math.cos(Math.PI * t) - 1) / 2;

function applyPortalFrame(
  el: HTMLDivElement,
  rawProgress: number,
  exitMode: 'fade' | 'scroll',
  reducedMotion: boolean
) {
  const p = Math.min(1, Math.max(0, rawProgress));
  if (reducedMotion) {
    el.style.webkitMaskImage = '';
    el.style.maskImage = '';
    el.style.opacity = p.toFixed(4);
    el.style.transform = 'none';
    return;
  }

  if (p >= 0.999) {
    el.style.webkitMaskImage = '';
    el.style.maskImage = '';
    el.style.opacity = '1';
    el.style.transform = 'translate3d(0, 0, 0) scale(1)';
    return;
  }

  if (p <= 0.001) {
    const emptyMask =
      'radial-gradient(circle at 50% 50%, rgba(0, 0, 0, 0) 0%, rgba(0, 0, 0, 0) 100%)';
    el.style.webkitMaskImage = emptyMask;
    el.style.maskImage = emptyMask;
    el.style.opacity = '0';
    el.style.transform = 'translate3d(0, 0, 0) scale(0.955)';
    return;
  }

  const r = p * MAX_REVEAL_PCT;
  const mask = `radial-gradient(circle at 50% 50%, rgba(0, 0, 0, 1) ${(r - 42).toFixed(2)}%, rgba(0, 0, 0, 0.86) ${(r - 30).toFixed(2)}%, rgba(0, 0, 0, 0.52) ${(r - 19).toFixed(2)}%, rgba(0, 0, 0, 0.18) ${(r - 9).toFixed(2)}%, rgba(0, 0, 0, 0) ${r.toFixed(2)}%)`;
  el.style.webkitMaskImage = mask;
  el.style.maskImage = mask;

  const alpha = Math.min(1, Math.pow(p, 0.55) * 1.18);
  el.style.opacity = alpha.toFixed(4);

  const scale = 0.955 + 0.045 * p;
  const ty = exitMode === 'scroll' ? -10 * (1 - p) : 0;
  el.style.transform = `translate3d(0, ${ty.toFixed(2)}px, 0) scale(${scale.toFixed(4)})`;
}

interface SanctuaryHeroProps {
  /** 是否以紧凑嵌入式 3D 视窗形态呈现在首页右侧卡片中 */
  embedded?: boolean;
  /** 来自首页左侧按钮/核心引擎卡片的悬停联动目标 */
  focusTarget?: SanctuaryFocusTarget;
}

export default function SanctuaryHero({
  embedded = false,
  focusTarget = null,
}: SanctuaryHeroProps) {
  const locale = useLocale();
  const localeRef = useRef(locale);
  localeRef.current = locale;
  const st = UI_DICT[locale].sanctuary;
  const containerRef = useRef<HTMLDivElement>(null);
  const iframeRef = useRef<HTMLIFrameElement>(null);
  const fullscreenIframeRef = useRef<HTMLIFrameElement>(null);
  const portalRef = useRef<HTMLDivElement>(null);
  const downWheelAccRef = useRef({ sum: 0, lastAt: 0 });
  const animRafRef = useRef<number | null>(null);
  const animProgressRef = useRef(0);
  const exitModeRef = useRef<'fade' | 'scroll'>('fade');
  const closingRef = useRef(false);

  const [fullscreenMounted, setFullscreenMounted] = useState(false);
  const [fullscreenPhase, setFullscreenPhase] = useState<PortalPhase>('closed');
  const [embeddedLoaded, setEmbeddedLoaded] = useState(false);
  const [fullscreenLoaded, setFullscreenLoaded] = useState(false);

  const postLocaleToIframe = (
    win: Window | null | undefined,
    targetLocale: 'zh' | 'en',
    isFullscreenModal = false
  ) => {
    try {
      win?.postMessage({ type: 'SANCTUARY_LOCALE', locale: targetLocale, fullscreenModal: isFullscreenModal }, '*');
    } catch {}
  };

  const stopPortalAnimation = useCallback(() => {
    if (animRafRef.current !== null && typeof cancelAnimationFrame === 'function') {
      cancelAnimationFrame(animRafRef.current);
      animRafRef.current = null;
    }
  }, []);

  const runPortalAnimation = useCallback(
    (target: 0 | 1, mode: 'fade' | 'scroll') => {
      stopPortalAnimation();
      const el = portalRef.current;
      if (!el || typeof window === 'undefined') return;

      const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
      const startP = animProgressRef.current;
      applyPortalFrame(el, startP, mode, reducedMotion);

      const baseDuration = reducedMotion
        ? 240
        : target === 1
        ? ENTER_DURATION_MS
        : EXIT_DURATION_MS;
      const duration = Math.max(120, baseDuration * Math.abs(target - startP));
      const startTime = performance.now();

      const step = (now: number) => {
        const node = portalRef.current;
        if (!node) {
          animRafRef.current = null;
          return;
        }
        const rawT = Math.min(1, (now - startTime) / duration);
        const eased = easeInOutSine(rawT);
        const p = startP + (target - startP) * eased;
        animProgressRef.current = p;
        applyPortalFrame(node, p, mode, reducedMotion);

        if (rawT < 1) {
          animRafRef.current = requestAnimationFrame(step);
        } else {
          animRafRef.current = null;
          animProgressRef.current = target;
          applyPortalFrame(node, target, mode, reducedMotion);
          if (target === 1) {
            setFullscreenPhase('open');
          } else {
            setFullscreenMounted(false);
            setFullscreenLoaded(false);
            setFullscreenPhase('closed');
            closingRef.current = false;
          }
        }
      };

      animRafRef.current = requestAnimationFrame(step);
    },
    [stopPortalAnimation]
  );

  const openFullscreen = useCallback(() => {
    stopPortalAnimation();
    closingRef.current = false;
    exitModeRef.current = 'fade';
    downWheelAccRef.current = { sum: 0, lastAt: 0 };
    if (!fullscreenMounted) {
      animProgressRef.current = 0;
      setFullscreenLoaded(false);
      setFullscreenMounted(true);
    }
    setFullscreenPhase('opening');
  }, [fullscreenMounted, stopPortalAnimation]);

  const closeFullscreen = useCallback(
    (mode: 'fade' | 'scroll' = 'fade') => {
      if (closingRef.current || !fullscreenMounted) return;
      closingRef.current = true;
      exitModeRef.current = mode;
      downWheelAccRef.current = { sum: 0, lastAt: 0 };
      setFullscreenPhase('closing');
      runPortalAnimation(0, mode);
    },
    [fullscreenMounted, runPortalAnimation]
  );

  useLayoutEffect(() => {
    if (!fullscreenMounted || !portalRef.current) return;
    const reducedMotion =
      typeof window !== 'undefined' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    applyPortalFrame(
      portalRef.current,
      animProgressRef.current,
      exitModeRef.current,
      reducedMotion
    );
  }, [fullscreenMounted]);

  useEffect(() => {
    if (fullscreenMounted && fullscreenPhase === 'opening') {
      runPortalAnimation(1, exitModeRef.current);
    }
  }, [fullscreenMounted, fullscreenPhase, runPortalAnimation]);

  useEffect(() => {
    return () => {
      stopPortalAnimation();
    };
  }, [stopPortalAnimation]);

  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    const getScrollParent = (el: HTMLElement | null): HTMLElement | Window => {
      let curr = el?.parentElement || null;
      while (curr) {
        const style = window.getComputedStyle(curr);
        if (/(auto|scroll)/.test(style.overflowY)) {
          return curr;
        }
        curr = curr.parentElement;
      }
      return window;
    };

    const handleMessage = (event: MessageEvent) => {
      if (!event.data || typeof event.data !== 'object') return;

      if (event.data.type === 'SANCTUARY_READY') {
        if (event.data.embedded) {
          setEmbeddedLoaded(true);
          postLocaleToIframe(iframeRef.current?.contentWindow, localeRef.current, false);
        } else {
          setFullscreenLoaded(true);
          postLocaleToIframe(fullscreenIframeRef.current?.contentWindow, localeRef.current, true);
        }
        return;
      }

      if (fullscreenMounted) {
        if (event.data.type === 'SANCTUARY_SCROLL_DOWN') {
          closeFullscreen('scroll');
          return;
        }
        if (event.data.type === 'SANCTUARY_WHEEL' && typeof event.data.deltaY === 'number') {
          const dy = event.data.deltaY;
          if (dy > 0) {
            const now = Date.now();
            const prev = downWheelAccRef.current;
            const nextSum = now - prev.lastAt <= 320 ? prev.sum + dy : dy;
            downWheelAccRef.current = { sum: nextSum, lastAt: now };
            if (dy >= 28 || nextSum >= 48) {
              closeFullscreen('scroll');
            }
          } else if (dy < 0) {
            downWheelAccRef.current = { sum: 0, lastAt: 0 };
          }
          return;
        }
      }

      if (event.data.type === 'SANCTUARY_SCROLL_DOWN') {
        const scrollParent = getScrollParent(container);
        if (scrollParent instanceof Window) {
          window.scrollBy({ top: window.innerHeight * 0.75, behavior: 'smooth' });
        } else {
          scrollParent.scrollBy({ top: scrollParent.clientHeight * 0.75, behavior: 'smooth' });
        }
      } else if (event.data.type === 'SANCTUARY_WHEEL' && typeof event.data.deltaY === 'number') {
        const scrollParent = getScrollParent(container);
        if (scrollParent instanceof Window) {
          window.scrollBy({ top: event.data.deltaY, behavior: 'auto' });
        } else {
          scrollParent.scrollTop += event.data.deltaY;
        }
      }
    };

    window.addEventListener('message', handleMessage);

    const observer = new IntersectionObserver(
      (entries) => {
        const entry = entries[0];
        if (iframeRef.current?.contentWindow) {
          iframeRef.current.contentWindow.postMessage(
            { type: 'SANCTUARY_VISIBILITY', visible: entry.isIntersecting && !fullscreenMounted },
            '*'
          );
        }
      },
      { threshold: 0.05 }
    );

    observer.observe(container);

    return () => {
      window.removeEventListener('message', handleMessage);
      observer.disconnect();
    };
  }, [fullscreenMounted, closeFullscreen]);

  // 水合/缓存兜底：若 iframe 在 React 绑定 onLoad 前已加载完毕，直接揭示嵌入态画面并同步语言
  useEffect(() => {
    if (!embedded) return;
    const doc = iframeRef.current?.contentDocument;
    if (doc?.readyState === 'complete' && doc.body && doc.body.childElementCount > 0) {
      setEmbeddedLoaded(true);
      postLocaleToIframe(iframeRef.current?.contentWindow, localeRef.current, false);
      return;
    }
    const fallbackTimer = setTimeout(() => {
      setEmbeddedLoaded(true);
      postLocaleToIframe(iframeRef.current?.contentWindow, localeRef.current, false);
    }, 650);
    return () => clearTimeout(fallbackTimer);
  }, [embedded]);

  // 全屏 iframe 缓存/事件兜底，避免个别情况下长时间停留在透明态
  useEffect(() => {
    if (!fullscreenMounted) return;
    const doc = fullscreenIframeRef.current?.contentDocument;
    if (doc?.readyState === 'complete' && doc.body && doc.body.childElementCount > 0) {
      setFullscreenLoaded(true);
      postLocaleToIframe(fullscreenIframeRef.current?.contentWindow, localeRef.current, true);
      return;
    }
    const fallbackTimer = setTimeout(() => {
      setFullscreenLoaded(true);
      postLocaleToIframe(fullscreenIframeRef.current?.contentWindow, localeRef.current, true);
    }, 800);
    return () => clearTimeout(fallbackTimer);
  }, [fullscreenMounted]);

  // 首页左侧悬停联动：同步焦点物体通知嵌入式 3D 书房内部镜头与物件高光
  useEffect(() => {
    if (!embedded || fullscreenMounted) return;
    iframeRef.current?.contentWindow?.postMessage(
      { type: 'SANCTUARY_HOVER_FOCUS', target: focusTarget },
      '*'
    );
  }, [embedded, focusTarget, fullscreenMounted]);

  // 站点语言切换联动：实时同步给嵌入态与全屏态 3D 书房
  useEffect(() => {
    downWheelAccRef.current = { sum: 0, lastAt: 0 };
    postLocaleToIframe(iframeRef.current?.contentWindow, locale, false);
    if (fullscreenMounted) {
      postLocaleToIframe(fullscreenIframeRef.current?.contentWindow, locale, true);
    }
  }, [locale, fullscreenMounted]);

  useEffect(() => {
    if (!fullscreenMounted) return;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') closeFullscreen('fade');
    };
    window.addEventListener('keydown', onKeyDown);
    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener('keydown', onKeyDown);
    };
  }, [fullscreenMounted, closeFullscreen]);

  if (!embedded) {
    return (
      <section
        ref={containerRef}
        className="relative w-full h-[calc(100vh-56px)] min-h-[580px] bg-[#0E1116] overflow-hidden select-none"
        aria-label="禾硙 3D 数字书房首屏"
      >
        <iframe
          ref={iframeRef}
          src="/sanctuary/index.html"
          onLoad={() => postLocaleToIframe(iframeRef.current?.contentWindow, locale)}
          title="禾硙 3D 数字书房与技术架构空间"
          className="w-full h-full border-0 block"
          allow="autoplay"
        />
      </section>
    );
  }

  return (
    <>
      <div
        ref={containerRef}
        data-sanctuary-organic-stage
        className="relative w-full h-[280px] sm:h-[320px] lg:h-[clamp(290px,calc(100vh-472px),510px)] select-none group"
        aria-label="禾硙 3D 数字书房视窗"
      >
        {/* 桌面下方的柔和环境氛围光晕（无边框悬浮透映） */}
        <div
          aria-hidden="true"
          className={`pointer-events-none absolute inset-x-8 top-10 bottom-4 rounded-full blur-3xl transition-opacity duration-500 ${
            focusTarget ? 'opacity-65' : 'opacity-45 group-hover:opacity-60'
          }`}
          style={{
            background:
              'radial-gradient(60% 55% at 52% 62%, rgba(212, 173, 114, 0.22) 0%, rgba(27, 59, 111, 0.18) 54%, transparent 85%)',
          }}
        />

        {/* 无裁剪完整悬浮 3D 交互空间容器（按钮与标签始终可见，iframe 独立渐显与水合兜底） */}
        <div
          data-sanctuary-clipped-viewport
          className="relative w-full h-full bg-transparent overflow-visible"
        >
          <iframe
            ref={iframeRef}
            src="/sanctuary/index.html?embedded=1"
            onLoad={() => {
              setEmbeddedLoaded(true);
              postLocaleToIframe(iframeRef.current?.contentWindow, locale);
            }}
            title="禾硙 3D 交互书房视窗"
            className={`w-full h-full border-0 block transition-opacity duration-500 ease-out ${
              embeddedLoaded ? 'opacity-100' : 'opacity-0'
            }`}
            allow="autoplay"
          />

          {/* 左上角轻量提示标签 */}
          <div className="pointer-events-none absolute top-3 left-4 lg:left-10 xl:left-12 z-20 inline-flex items-center gap-2 px-2.5 py-1 rounded-full bg-[#0E1116]/75 backdrop-blur-md border border-[#D4AD72]/35 text-[11px] font-code text-[#F2EDE4]/90">
            <span
              className={`w-1.5 h-1.5 rounded-full transition-transform duration-300 ${
                focusTarget ? 'bg-[#F2EDE4] scale-125' : 'bg-[#D4AD72]'
              }`}
            />
            <span>
              {focusTarget === 'monitor'
                ? st.focusMonitor
                : focusTarget === 'book'
                ? st.focusBook
                : focusTarget === 'lamp'
                ? st.focusLamp
                : st.focusDefault}
            </span>
          </div>

          {/* 右上角全屏体验入口与浮光屿 3D 世界穿梭入口 */}
          <div className="absolute top-3 left-auto right-14 z-20 flex items-center gap-1.5">
            <Link
              href="/world"
              className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-[#0E1116]/80 hover:bg-[#1B2230] backdrop-blur-md border border-sky-400/35 text-[11px] font-medium text-sky-200 hover:text-white transition-[transform,background-color,color] duration-150 active:scale-[0.96] shadow-md whitespace-nowrap"
              title="从书房步出至浮光屿 3D 海景别墅世界"
            >
              <Globe2 className="w-3 h-3 text-sky-300" />
              <span className="hidden sm:inline">{st.enterWorld}</span>
            </Link>
            <button
              type="button"
              onClick={openFullscreen}
              className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#0E1116]/80 hover:bg-[#1B2230] backdrop-blur-md border border-[#D4AD72]/40 text-[11px] font-medium text-[#D4AD72] hover:text-[#F2EDE4] transition-[transform,background-color,color] duration-150 active:scale-[0.96] shadow-md whitespace-nowrap"
              title="全屏沉浸式浏览 3D 数字书房"
            >
              <Maximize2 className="w-3 h-3" />
              <span>{st.fullscreen}</span>
            </button>
          </div>
        </div>
      </div>

      {/* 全屏沉浸 3D 书房模态层（Portal 挂载 + rAF 驱动 2.5s/2.3s 中心羽化漫散开合转场） */}
      {fullscreenMounted &&
        typeof document !== 'undefined' &&
        createPortal(
          <div
            ref={portalRef}
            style={{ willChange: 'opacity, transform' }}
            className={`fixed inset-0 z-[9999] bg-[#0E1116] flex flex-col ${
              fullscreenPhase === 'closing' ? 'pointer-events-none' : ''
            }`}
            role="dialog"
            aria-modal="true"
            aria-label="禾硙全屏 3D 数字书房"
          >
            <div className="fixed top-5 right-5 z-[10000] flex items-center gap-2">
              <Link
                href="/world"
                className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full bg-[#0E1116]/85 hover:bg-[#1B2230] border border-sky-400/40 text-xs text-sky-200 hover:text-white shadow-xl backdrop-blur-md transition-[transform,background-color,color] duration-150 active:scale-[0.96]"
              >
                <Globe2 className="w-3.5 h-3.5 text-sky-300" />
                <span>飞往浮光屿 3D 世界 →</span>
              </Link>
              <button
                type="button"
                onClick={() => closeFullscreen('fade')}
                className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full bg-[#0E1116]/85 hover:bg-[#1B2230] border border-[#D4AD72]/40 text-xs text-[#F2EDE4] shadow-xl backdrop-blur-md transition-[transform,background-color] duration-150 active:scale-[0.96]"
              >
                <X className="w-3.5 h-3.5 text-[#D4AD72]" />
                <span>{st.exitFullscreen}</span>
              </button>
            </div>
            <iframe
              ref={fullscreenIframeRef}
              src="/sanctuary/index.html"
              onLoad={() => {
                setFullscreenLoaded(true);
                postLocaleToIframe(fullscreenIframeRef.current?.contentWindow, locale, true);
              }}
              title="禾硙全屏 3D 数字书房"
              className={`w-full h-full border-0 block transition-opacity duration-500 ease-out ${
                fullscreenLoaded ? 'opacity-100' : 'opacity-0'
              }`}
              allow="autoplay"
            />
          </div>,
          document.body
        )}
    </>
  );
}
