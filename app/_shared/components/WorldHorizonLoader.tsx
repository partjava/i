'use client';

import { memo, useEffect, useState } from 'react';

export interface WorldHorizonLoaderProps {
  visible: boolean;
  stageText: string;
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

// Sky, horizon, sea, deep water, reflected light.
const palettes = {
  dawn: ['#526f91', '#ffd3ae', '#91abb6', '#142f49', '#fff0cb'],
  day: ['#246790', '#d4f3ef', '#60b5bf', '#073650', '#fffbe1'],
  dusk: ['#393b69', '#ffae82', '#ad7e89', '#192a48', '#ffe2a4'],
  night: ['#07152e', '#44688b', '#23486b', '#061324', '#d3efff'],
};

// Deterministic contours keep the coastline still across loading milestones.
function ridge(depth: number) {
  let path = 'M0 400';
  for (let x = 0; x <= 1600; x += 4) {
    const shore = Math.max(0, Math.abs(x - 814) - 52 - depth * 68);
    const scale = Math.min(1, shore / 190);
    const folds = 17 * Math.sin(x / 49 + depth) + 9 * Math.cos(x / 22 + depth)
      + 4 * Math.sin(x / 9) + 2 * Math.cos(x * 1.7);
    const elevation = Math.max(0, (95 - depth * 30 + folds) * scale + shore * .06);
    path += 'L' + x + ' ' + (400 - elevation).toFixed(1);
  }
  return path + 'V400Z';
}
const coastlines = [0, 1, 2].map(ridge);

const Horizon = memo(function Horizon({ period }: { period: HorizonPeriod }) {
  const [sky, edge, water, deep, light] = palettes[period];
  const night = period === 'night';
  const y = night || period === 'day' ? 275 : 346;
  return (
    <svg aria-hidden="true" className="absolute inset-0 h-full w-full" viewBox="0 0 1600 800" preserveAspectRatio="xMidYMid slice">
      <defs>
        <linearGradient id="isle-sky" x2="0" y2="1">
          <stop stopColor={sky}/>
          <stop offset=".52" stopColor={night ? "#203d61" : period === "day" ? "#67afc9" : "#b78998"}/>
          <stop offset=".93" stopColor={edge}/>
          <stop offset="1" stopColor={light}/>
        </linearGradient>
        <linearGradient id="isle-water" x2="0" y2="1">
          <stop stopColor={water}/><stop offset=".54" stopColor={deep}/><stop offset="1" stopColor="#061527"/>
        </linearGradient>
        <radialGradient id="isle-halo">
          <stop stopColor={light} stopOpacity=".82"/><stop offset="1" stopColor={light} stopOpacity="0"/>
        </radialGradient>
      </defs>
      <path fill="url(#isle-sky)" d="M0 0H1600V400H0Z"/>
      {night && Array.from({ length: 96 }, (_, i) =>
        <circle key={i} cx={i * 283 % 1600} cy={i * i * 19 % 320} r={i % 5 ? .8 : 1.4} fill={light} opacity=".6"/>
      )}
      <circle cx="800" cy={y} r={night ? 128 : 245} fill="url(#isle-halo)"/>
      <circle cx="800" cy={y} r={night ? 23 : 35} fill={light}/>
      <g fill={light} opacity={night ? .06 : .22}>
        <path d="M304 240Q405 233 486 234T637 238L728 244Q538 240 304 240Z"/>
        <path d="M866 306L995 295Q1070 275 1164 286L1310 290Z"/>
        <path d="M558 311L668 303L773 308L697 307Z"/>
      </g>
      {coastlines.map((d, i) => <path key={i} d={d} fill={deep} opacity={[.19,.35,.62][i]}/>)}
      <g fill={deep}>
        <path d="M0 380L604 392L654 382L680 369L694 367L708 374L718 389L748 400H0Z"/>
        <path d="M680 370L684 344H692L696 370Z" fill={night ? '#7994ad' : '#fff1d6'}/>
        <path d="M688 344H692L696 370H688Z" opacity=".44"/>
        <path d="M681 345H695V342H693V335H695L688 330L681 335H683V342H681Z"/>
        <path d="M684 336H692V342H684Z" fill="#ffe6a6"/>
        <circle cx="688" cy="339" r={night ? 32 : 13} fill="url(#isle-halo)"/>
        <path d="M858 260q6 -3 11 3q3 -8 11 -8q-7 2 -10 11Z M888 246q5 -1 8 2q2 -5 8 -5q-5 2 -7 8Z" opacity=".65"/>
      </g>
      <path fill="url(#isle-water)" d="M0 400H1600V800H0Z"/>
      <ellipse cx="800" cy="402" rx="174" ry="12" fill="url(#isle-halo)"/>
      {[0, 1, 2].map(layer => (
        <g key={layer} className="tide" style={{ animationDelay: layer * -2 + 's' }} fill={light}>
          {Array.from({ length: 44 }, (_, i) => {
            const t = (i * 3 + layer) / 132;
            const width = 4 + (i * 13 % 42) * (1 + t);
            const x = 800 + Math.sin(i * 75 + layer * 13) * (26 + t * t * 153);
            return <ellipse key={i} cx={x} cy={401 + t * t * 155} rx={width / 2} ry={.6 + t} opacity={(1 - t) * .7}/>;
          })}
          {Array.from({ length: 64 }, (_, i) =>
            <ellipse key={'wave' + i} cx={(i * 333 + layer * 63) % 1600} cy={405 + i * 53 % 300} rx={4 + i % 32} ry=".65" opacity=".17"/>
          )}
        </g>
      ))}
      <style>{'@media (prefers-reduced-motion:no-preference){.tide{animation:isle-wave 6s ease-in-out infinite alternate}}@keyframes isle-wave{from{transform:translateX(-7px);opacity:.45}to{transform:translateX(7px);opacity:1}}'}</style>
    </svg>
  );
});

export default function WorldHorizonLoader({
  visible, stageText, failed, errorMessage, onRetry, onReturnHome,
}: WorldHorizonLoaderProps) {
  const [period, setPeriod] = useState<HorizonPeriod>('night');
  const [mounted, setMounted] = useState(visible);
  useEffect(() => {
    if (visible) {
      setPeriod(resolvePeriod(new Date().getHours()));
      setMounted(true);
      return;
    }
    if (!mounted) return;
    const timer = window.setTimeout(() => setMounted(false), 700);
    return () => window.clearTimeout(timer);
  }, [visible, mounted]);

  if (!mounted && !visible) return null;
  return (
    <div aria-hidden={!visible} className={visible ? 'absolute inset-0 z-10' : 'absolute inset-0 z-10 pointer-events-none opacity-0 transition-opacity duration-700 motion-reduce:duration-0'}>
      <div className="absolute inset-0 overflow-hidden bg-[#091c32] text-center text-white">
        <Horizon period={period}/>
        <div className={failed
          ? 'absolute inset-0 flex flex-col items-center overflow-auto bg-slate-950/45 px-4 py-5'
          : 'absolute inset-x-0 bottom-0 flex h-1/2 flex-col items-center justify-center px-5'}>
          <h2 className="mt-auto drop-shadow-md font-serif text-3xl tracking-[.35em] pl-[.35em] text-white">浮光屿</h2>
          {failed ? (
            <div className="mt-3 mb-auto rounded-2xl bg-slate-950/75 px-5 py-3 text-sm">
              <p role="alert" className="max-w-sm break-words">{errorMessage || '场景加载失败，请重试。'}</p>
              <div className="mt-3 flex justify-center gap-3">
                <button type="button" onClick={onRetry} className="rounded-full bg-white px-5 py-3 text-slate-900">重新加载</button>
                <button type="button" onClick={onReturnHome} className="rounded-full border border-white/40 px-5 py-3">返回首页</button>
              </div>
            </div>
          ) : (
            <p role="status" className="mt-4 mb-auto text-sm tracking-wider text-white/90">{stageText}</p>
          )}
        </div>
      </div>
    </div>
  );
}
