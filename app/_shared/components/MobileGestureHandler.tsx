'use client';

import { useEffect, useRef, useState } from 'react';
import { useSidebar } from './Sidebar';

interface TouchPoint {
  x: number;
  y: number;
  timestamp: number;
}

interface MobileGestureHandlerProps {
  children: React.ReactNode;
  disabled?: boolean;
}

function isInteractiveOrScrollableTarget(target: EventTarget | null): boolean {
  if (!(target instanceof Element)) return false;
  return Boolean(
    target.closest(
      'canvas, .monaco-editor, .overflow-x-auto, pre, code, input, textarea, select, [contenteditable="true"], [data-no-gesture], [data-physical-book-shell]'
    )
  );
}

export default function MobileGestureHandler({ children, disabled = false }: MobileGestureHandlerProps) {
  const { isOpen, setIsOpen } = useSidebar();
  const touchStartRef = useRef<TouchPoint | null>(null);
  const touchEndRef = useRef<TouchPoint | null>(null);
  const isOpenRef = useRef(isOpen);
  const [showHint, setShowHint] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);

  isOpenRef.current = isOpen;

  useEffect(() => {
    setShowHint(!localStorage.getItem('gesture-hint-shown'));
  }, []);

  useEffect(() => {
    const container = containerRef.current;
    if (disabled || !container || typeof window === 'undefined' || window.innerWidth >= 1024) return;

    const minSwipeDistance = 65;
    const maxVerticalOffset = 45;
    const maxSwipeTime = 350;

    const vibrate = (duration: number) => {
      if (navigator.vibrate) navigator.vibrate(duration);
    };

    const handleTouchStart = (e: TouchEvent) => {
      if (e.touches.length !== 1 || isInteractiveOrScrollableTarget(e.target)) {
        touchStartRef.current = null;
        touchEndRef.current = null;
        return;
      }
      const touch = e.touches[0];
      touchStartRef.current = {
        x: touch.clientX,
        y: touch.clientY,
        timestamp: Date.now(),
      };
      touchEndRef.current = null;
    };

    const handleTouchMove = (e: TouchEvent) => {
      const start = touchStartRef.current;
      if (!start || e.touches.length !== 1) return;
      const touch = e.touches[0];
      touchEndRef.current = {
        x: touch.clientX,
        y: touch.clientY,
        timestamp: Date.now(),
      };
    };

    const handleTouchEnd = () => {
      const start = touchStartRef.current;
      const end = touchEndRef.current;
      touchStartRef.current = null;
      touchEndRef.current = null;
      if (!start || !end) return;

      const deltaX = end.x - start.x;
      const deltaY = end.y - start.y;
      const deltaTime = end.timestamp - start.timestamp;

      const isValidHorizontalSwipe =
        Math.abs(deltaX) > minSwipeDistance &&
        Math.abs(deltaY) < maxVerticalOffset &&
        deltaTime < maxSwipeTime;

      if (!isValidHorizontalSwipe) return;

      // 仅响应左边缘右滑打开侧边栏，或侧边栏打开时左滑关闭，不抢占 3D/代码/书籍区域手势
      if (deltaX > 0 && start.x < 30 && !isOpenRef.current) {
        setIsOpen(true);
        vibrate(15);
      } else if (deltaX < 0 && isOpenRef.current) {
        setIsOpen(false);
        vibrate(10);
      }
    };

    container.addEventListener('touchstart', handleTouchStart, { passive: true });
    container.addEventListener('touchmove', handleTouchMove, { passive: true });
    container.addEventListener('touchend', handleTouchEnd, { passive: true });

    return () => {
      touchStartRef.current = null;
      touchEndRef.current = null;
      container.removeEventListener('touchstart', handleTouchStart);
      container.removeEventListener('touchmove', handleTouchMove);
      container.removeEventListener('touchend', handleTouchEnd);
    };
  }, [disabled, setIsOpen]);

  return (
    <div ref={containerRef} className="h-full w-full">
      {children}

      {!disabled && showHint && (
        <div data-mobile-onboarding="" className="fixed bottom-24 left-0 right-0 mx-4 p-4 bg-surface-raised border border-line-strong text-content-primary rounded-xl shadow-xl z-40 lg:hidden">
          <div className="text-sm font-semibold mb-1.5">💡 手势提示</div>
          <div className="text-xs text-content-secondary space-y-1">
            <div>• 从屏幕最左边缘向右轻滑：打开导航菜单</div>
            <div>• 向左轻滑：收起导航菜单</div>
          </div>
          <button
            type="button"
            onClick={() => {
              localStorage.setItem('gesture-hint-shown', 'true');
              setShowHint(false);
            }}
            className="mt-2.5 text-xs font-medium text-brand-primary underline"
          >
            知道了
          </button>
        </div>
      )}
    </div>
  );
}
