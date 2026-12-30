'use client';

import { useEffect, useState } from 'react';

export interface WorldHorizonLoaderProps {
  visible: boolean;
  stageText: string;
  progress: number;
  failed: boolean;
  errorMessage?: string;
  onRetry: () => void;
  onReturnHome: () => void;
}

type HorizonPeriod = 'dawn' | 'day' | 'dusk' | 'night';

function resolvePeriod(hour: number): HorizonPeriod {
  if (hour >= 5 && hour < 9) return 'dawn';
  if (hour >= 9 && hour < 17) return 'day';
  if (hour >= 17 && hour < 20) return 'dusk';
  return 'night';
}

const SPLASH_SRC: Record<HorizonPeriod, string> = {
  dawn: '/mansion/splash-dawn.webp',
  day: '/mansion/splash-day.webp',
  dusk: '/mansion/splash-dusk.webp',
  night: '/mansion/splash-night.webp',
};

export default function WorldHorizonLoader({
  visible,
  stageText,
  progress,
  failed,
  errorMessage,
  onRetry,
  onReturnHome,
}: WorldHorizonLoaderProps) {
  const [period, setPeriod] = useState<HorizonPeriod>(() =>
    typeof window !== 'undefined' ? resolvePeriod(new Date().getHours()) : 'dusk'
  );
  const [mounted, setMounted] = useState(visible);

  useEffect(() => {
    setPeriod(resolvePeriod(new Date().getHours()));
  }, []);

  useEffect(() => {
    if (visible) {
      setPeriod(resolvePeriod(new Date().getHours()));
      setMounted(true);
      return;
    }
    const reduced =
      typeof window !== 'undefined' &&
      window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
    const timer = window.setTimeout(() => setMounted(false), reduced ? 180 : 700);
    return () => window.clearTimeout(timer);
  }, [visible]);

  if (!mounted) return null;
  const clamped = Math.max(8, Math.min(100, Math.round(progress)));
  const splashUrl = SPLASH_SRC[period];
  const isLightScene = period === 'day';

  return (
    <div
      aria-live="polite"
      aria-busy={!failed && visible}
      className={`fixed inset-0 z-30 overflow-hidden bg-[#0B1728] transition-opacity duration-[650ms] ease-out motion-reduce:duration-150 ${
        visible ? 'opacity-100 pointer-events-auto' : 'opacity-0 pointer-events-none'
      }`}
    >
      {/* Real 3D World Time-Matched Panoramic Capture (always rendered immediately, zero dark flash) */}
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img
        src={splashUrl}
        alt="禾硙 · 浮光屿 3D 海景别墅"
        decoding="sync"
        draggable={false}
        suppressHydrationWarning
        className="fixed inset-0 w-full h-full object-cover object-center select-none pointer-events-none"
        {...({ fetchPriority: 'high' } as any)}
      />

      {/* Minimal atmospheric scrim (keeps the real 3D villa vivid & sharp) */}
      <div
        aria-hidden="true"
        className="fixed inset-0 pointer-events-none"
        style={{
          background: isLightScene
            ? 'radial-gradient(ellipse at 50% 48%, rgba(16, 32, 56, 0.08) 0%, rgba(16, 32, 56, 0.28) 100%), linear-gradient(180deg, rgba(16, 32, 56, 0.14) 0%, transparent 28%, transparent 72%, rgba(10, 20, 34, 0.42) 100%)'
            : 'radial-gradient(ellipse at 50% 48%, rgba(8, 16, 30, 0.08) 0%, rgba(8, 16, 30, 0.34) 100%), linear-gradient(180deg, rgba(8, 16, 30, 0.2) 0%, transparent 28%, transparent 72%, rgba(6, 12, 24, 0.56) 100%)',
        }}
      />

      {/* Top-Left / Center Brand Glass Pill with Real 禾硙 Logo */}
      <div className="fixed inset-0 z-10 flex flex-col items-center justify-end pb-11 sm:pb-14 px-5 pointer-events-none">
        {failed ? (
          <div
            role="alert"
            className="pointer-events-auto w-[min(92vw,376px)] rounded-[24px] border border-white/25 bg-[#0c1626]/78 px-6 py-6 text-center text-[#F2EDE4] backdrop-blur-2xl shadow-[0_24px_56px_rgba(4,10,22,0.52),inset_0_1px_0_rgba(255,255,255,0.22)]"
          >
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src="/images/heauio/heauio-light.png"
              alt="禾硙"
              className="h-9 w-auto mx-auto mb-3 object-contain"
              draggable={false}
            />
            <p className="text-base font-medium">暂时无法进入浮光屿</p>
            <p className="mt-1.5 text-[13px] leading-relaxed text-[#A8B6C8]">
              {errorMessage || '请检查网络连接，或尝试重新加载。'}
            </p>
            <div className="mt-5 flex items-center justify-center gap-3">
              <button
                type="button"
                onClick={onRetry}
                className="h-10 px-5 rounded-full bg-[#D4AD72] text-[#0F1B2E] text-[13px] font-semibold transition-transform active:scale-[0.97] hover:brightness-105"
              >
                重新加载
              </button>
              <button
                type="button"
                onClick={onReturnHome}
                className="h-10 px-4 rounded-full border border-white/20 bg-white/10 text-[#F2EDE4] text-[13px] font-medium transition-transform active:scale-[0.97] hover:bg-white/15"
              >
                返回书房首页
              </button>
            </div>
          </div>
        ) : (
          <div
            className="flex items-center gap-3.5 rounded-full border px-5 py-2.5 backdrop-blur-2xl backdrop-saturate-150"
            style={{
              background: isLightScene
                ? 'linear-gradient(165deg, rgba(255, 255, 255, 0.42) 0%, rgba(238, 244, 252, 0.28) 100%)'
                : 'linear-gradient(165deg, rgba(16, 26, 42, 0.52) 0%, rgba(10, 18, 30, 0.62) 100%)',
              borderColor: isLightScene
                ? 'rgba(255, 255, 255, 0.78)'
                : 'rgba(255, 255, 255, 0.24)',
              boxShadow: isLightScene
                ? '0 12px 32px rgba(15, 23, 42, 0.14), inset 0 1.5px 0 rgba(255, 255, 255, 0.9)'
                : '0 14px 36px rgba(0, 0, 0, 0.36), inset 0 1.5px 0 rgba(255, 255, 255, 0.22)',
            }}
          >
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={isLightScene ? '/images/heauio/heauio-dark.png' : '/images/heauio/heauio-light.png'}
              alt="禾硙"
              className="h-7 w-auto object-contain select-none"
              draggable={false}
            />
            <span
              className="w-px h-5 opacity-30"
              style={{ backgroundColor: isLightScene ? '#102038' : '#F2EDE4' }}
              aria-hidden="true"
            />
            <div className="flex flex-col gap-1.5 min-w-[136px]">
              <div className="flex items-center justify-between gap-3">
                <span
                  className="text-xs font-semibold tracking-[0.14em]"
                  style={{ color: isLightScene ? '#102038' : '#F2EDE4' }}
                >
                  浮光屿
                </span>
                <span
                  className="text-[11px] font-medium whitespace-nowrap"
                  style={{ color: isLightScene ? 'rgba(16,32,56,0.72)' : 'rgba(232,201,147,0.9)' }}
                >
                  {stageText}
                </span>
              </div>
              <div
                className="w-full h-[2px] rounded-full overflow-hidden"
                style={{ backgroundColor: isLightScene ? 'rgba(16,32,56,0.14)' : 'rgba(255,255,255,0.2)' }}
              >
                <div
                  className="h-full rounded-full transition-[width] duration-300 ease-out"
                  style={{
                    width: `${clamped}%`,
                    backgroundColor: isLightScene ? '#1B3B6F' : '#E8C993',
                  }}
                />
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
