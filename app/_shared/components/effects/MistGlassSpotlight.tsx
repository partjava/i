'use client';

import React, { useEffect, useRef, useState } from 'react';

interface MistGlassSpotlightProps {
  children: React.ReactNode;
  variant?: 'hero' | 'header';
  forceDark?: boolean;
  fullBleed?: boolean;
  allowOverflow?: boolean;
  className?: string;
}

/**
 * ① 雾蓝 × 墨黑 × 玻璃追光容器
 * 指针移动时以 rAF 平滑牵引雾蓝体积光晕与玻璃镜面高光角（无 React 逐帧重渲染）。
 */
export default function MistGlassSpotlight({
  children,
  variant = 'hero',
  forceDark = false,
  fullBleed = false,
  allowOverflow = false,
  className = '',
}: MistGlassSpotlightProps) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const orbARef = useRef<HTMLDivElement | null>(null);
  const orbBRef = useRef<HTMLDivElement | null>(null);
  const specularRef = useRef<HTMLDivElement | null>(null);
  const [isDark, setIsDark] = useState(false);

  useEffect(() => {
    const syncTheme = () => setIsDark(document.body.classList.contains('dark'));
    syncTheme();
    const obs = new MutationObserver(syncTheme);
    obs.observe(document.body, { attributes: true, attributeFilter: ['class'] });
    return () => obs.disconnect();
  }, []);

  useEffect(() => {
    const el = containerRef.current;
    if (!el) return;

    const prefersReduced =
      typeof window !== 'undefined' &&
      window.matchMedia &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    let targetX = 0.35;
    let targetY = 0.42;
    let curX = 0.35;
    let curY = 0.42;
    let pointerInside = false;
    let rafId = 0;

    const applyCoords = (xNorm: number, yNorm: number) => {
      const pctX = `${(xNorm * 100).toFixed(2)}%`;
      const pctY = `${(yNorm * 100).toFixed(2)}%`;

      el.style.setProperty('--mx', pctX);
      el.style.setProperty('--my', pctY);
      el.style.setProperty(
        '--glass-angle',
        `${(112 + (xNorm - 0.5) * 65 + (yNorm - 0.5) * 32).toFixed(1)}deg`
      );

      if (orbARef.current) {
        orbARef.current.style.left = pctX;
        orbARef.current.style.top = pctY;
      }
      if (orbBRef.current) {
        orbBRef.current.style.left = `${(100 - xNorm * 72).toFixed(2)}%`;
        orbBRef.current.style.top = `${(92 - yNorm * 64).toFixed(2)}%`;
      }
      if (specularRef.current) {
        specularRef.current.style.setProperty('--mx', pctX);
        specularRef.current.style.setProperty('--my', pctY);
      }
    };

    const onPointerMove = (e: PointerEvent) => {
      const rect = el.getBoundingClientRect();
      if (!rect.width || !rect.height) return;
      pointerInside = true;
      targetX = Math.max(0.05, Math.min(0.95, (e.clientX - rect.left) / rect.width));
      targetY = Math.max(0.08, Math.min(0.92, (e.clientY - rect.top) / rect.height));
    };

    const onPointerLeave = () => {
      pointerInside = false;
    };

    el.addEventListener('pointermove', onPointerMove);
    el.addEventListener('pointerleave', onPointerLeave);

    if (prefersReduced) {
      applyCoords(0.38, 0.45);
      return () => {
        el.removeEventListener('pointermove', onPointerMove);
        el.removeEventListener('pointerleave', onPointerLeave);
      };
    }

    const tick = (now: number) => {
      const sec = now * 0.001;
      if (!pointerInside) {
        targetX = 0.48 + Math.cos(sec * 0.65) * 0.22;
        targetY = 0.45 + Math.sin(sec * 0.85) * 0.14;
      }
      curX += (targetX - curX) * 0.1;
      curY += (targetY - curY) * 0.1;
      applyCoords(curX, curY);
      rafId = requestAnimationFrame(tick);
    };

    rafId = requestAnimationFrame(tick);

    return () => {
      cancelAnimationFrame(rafId);
      el.removeEventListener('pointermove', onPointerMove);
      el.removeEventListener('pointerleave', onPointerLeave);
    };
  }, []);

  const effectiveDark = forceDark || isDark;

  const surfaceStyle: React.CSSProperties =
    variant === 'hero'
      ? effectiveDark
        ? {
            background:
              'linear-gradient(140deg, rgba(6, 10, 19, 0.92) 0%, rgba(12, 22, 38, 0.86) 55%, rgba(8, 13, 24, 0.94) 100%)',
            border: '1px solid rgba(125, 211, 252, 0.28)',
            boxShadow:
              '0 22px 48px -20px rgba(56, 189, 248, 0.24), inset 0 1px 0 rgba(224, 242, 254, 0.26)',
            backdropFilter: 'blur(18px)',
            WebkitBackdropFilter: 'blur(18px)',
          }
        : {
            background:
              'linear-gradient(140deg, rgba(255, 255, 255, 0.84) 0%, rgba(232, 244, 255, 0.72) 55%, rgba(241, 248, 255, 0.88) 100%)',
            border: '1px solid rgba(56, 189, 248, 0.28)',
            boxShadow:
              '0 18px 40px -22px rgba(27, 59, 111, 0.22), inset 0 1px 0 rgba(255, 255, 255, 0.95)',
            backdropFilter: 'blur(18px)',
            WebkitBackdropFilter: 'blur(18px)',
          }
      : effectiveDark
      ? {
          background:
            'linear-gradient(125deg, rgba(7, 11, 20, 0.92) 0%, rgba(15, 27, 46, 0.88) 100%)',
          ...(fullBleed
            ? { borderBottom: '1px solid rgba(125, 211, 252, 0.22)' }
            : { border: '1px solid rgba(125, 211, 252, 0.28)' }),
          boxShadow: 'inset 0 1px 0 rgba(224, 242, 254, 0.2)',
          backdropFilter: 'blur(16px)',
          WebkitBackdropFilter: 'blur(16px)',
        }
      : {
          background:
            'linear-gradient(125deg, rgba(255, 255, 255, 0.88) 0%, rgba(235, 245, 255, 0.84) 100%)',
          ...(fullBleed
            ? { borderBottom: '1px solid rgba(56, 189, 248, 0.22)' }
            : { border: '1px solid rgba(56, 189, 248, 0.26)' }),
          boxShadow: '0 8px 26px -14px rgba(27, 59, 111, 0.16), inset 0 1px 0 rgba(255, 255, 255, 0.9)',
          backdropFilter: 'blur(16px)',
          WebkitBackdropFilter: 'blur(16px)',
        };

  return (
    <div
      ref={containerRef}
      className={`relative ${allowOverflow ? '' : 'overflow-hidden'} ${className}`}
      style={surfaceStyle}
    >
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 overflow-hidden rounded-[inherit]"
      >
        {/* Volumetric mist-blue orbs */}
        <div
          ref={orbARef}
          aria-hidden="true"
          className="pointer-events-none absolute rounded-full"
          style={{
            width: variant === 'hero' ? '320px' : '260px',
            height: variant === 'hero' ? '320px' : '260px',
            left: '35%',
            top: '42%',
            transform: 'translate(-50%, -50%)',
            background: effectiveDark
              ? 'radial-gradient(circle, rgba(125, 211, 252, 0.34) 0%, rgba(56, 189, 248, 0.14) 45%, transparent 74%)'
              : 'radial-gradient(circle, rgba(56, 189, 248, 0.24) 0%, rgba(125, 211, 252, 0.12) 48%, transparent 74%)',
            filter: 'blur(20px)',
            willChange: 'left, top',
          }}
        />
        <div
          ref={orbBRef}
          aria-hidden="true"
          className="pointer-events-none absolute rounded-full"
          style={{
            width: '220px',
            height: '220px',
            left: '74%',
            top: '65%',
            transform: 'translate(-50%, -50%)',
            background: effectiveDark
              ? 'radial-gradient(circle, rgba(147, 197, 253, 0.26) 0%, transparent 72%)'
              : 'radial-gradient(circle, rgba(147, 197, 253, 0.2) 0%, transparent 72%)',
            filter: 'blur(24px)',
            willChange: 'left, top',
          }}
        />

        {/* Specular glare mask tracking cursor */}
        <div
          ref={specularRef}
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 rounded-[inherit]"
          style={{
            background: effectiveDark
              ? 'radial-gradient(280px circle at var(--mx, 35%) var(--my, 42%), rgba(224, 242, 254, 0.22) 0%, rgba(125, 211, 252, 0.08) 42%, transparent 72%)'
              : 'radial-gradient(280px circle at var(--mx, 35%) var(--my, 42%), rgba(255, 255, 255, 0.72) 0%, rgba(125, 211, 252, 0.14) 44%, transparent 72%)',
          }}
        />
      </div>

      <div className="relative z-10">{children}</div>
    </div>
  );
}

/**
 * 透明光学折射叠加层：专为保留 iOS 液态玻璃胶囊（backdrop-blur-2xl / liquidIslandStyle）而设计。
 * 自身完全透明（无底色、无边框），仅通过父级写入的 --nav-mx / --nav-my / --nav-glow-opacity 渲染雾蓝光晕与镜面折射高光。
 */
export function MistGlassLiquidOverlay({ isDark }: { isDark: boolean }) {
  return (
    <div
      aria-hidden="true"
      className="pointer-events-none absolute inset-0 rounded-[inherit] !m-0 z-0 transition-opacity duration-300"
      style={{
        opacity: 'var(--nav-glow-opacity, 0.58)',
      }}
    >
      {/* 1. 雾蓝体积光晕 */}
      <div
        className="absolute inset-0 rounded-[inherit]"
        style={{
          background: isDark
            ? 'radial-gradient(220px circle at var(--nav-mx, 35%) var(--nav-my, 50%), rgba(125, 211, 252, 0.34) 0%, rgba(56, 189, 248, 0.14) 46%, transparent 74%)'
            : 'radial-gradient(210px circle at var(--nav-mx, 35%) var(--nav-my, 50%), rgba(56, 189, 248, 0.24) 0%, rgba(125, 211, 252, 0.12) 45%, transparent 74%)',
        }}
      />
      {/* 2. 玻璃镜面结晶高光 */}
      <div
        className="absolute inset-0 rounded-[inherit]"
        style={{
          background: isDark
            ? 'radial-gradient(140px circle at var(--nav-mx, 35%) var(--nav-my, 50%), rgba(224, 242, 254, 0.26) 0%, rgba(125, 211, 252, 0.1) 42%, transparent 70%)'
            : 'radial-gradient(135px circle at var(--nav-mx, 35%) var(--nav-my, 50%), rgba(255, 255, 255, 0.78) 0%, rgba(224, 242, 254, 0.24) 42%, transparent 70%)',
        }}
      />
      {/* 3. 顶部胶囊玻璃边缘折射流光线 */}
      <div
        className="absolute inset-x-0 top-0 h-[1.5px] rounded-full"
        style={{
          background: isDark
            ? 'linear-gradient(90deg, transparent calc(var(--nav-mx, 35%) - 100px), rgba(186, 230, 253, 0.85) var(--nav-mx, 35%), transparent calc(var(--nav-mx, 35%) + 100px))'
            : 'linear-gradient(90deg, transparent calc(var(--nav-mx, 35%) - 95px), rgba(125, 211, 252, 0.78) var(--nav-mx, 35%), transparent calc(var(--nav-mx, 35%) + 95px))',
        }}
      />
    </div>
  );
}
