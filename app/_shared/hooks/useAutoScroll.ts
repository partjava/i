'use client';

import { useCallback, useEffect, useRef } from 'react';
import type React from 'react';

const BOTTOM_THRESHOLD_PX = 56;

/**
 * Smart sticky auto-scroll for streaming AI message lists:
 * - Tracks whether the user is near the bottom of the scroll container.
 * - Uses instant requestAnimationFrame `scrollTop = scrollHeight` so rapid SSE chunks
 *   never stall behind cancelled smooth-scroll animations or jump the outer page.
 * - Pauses auto-scroll automatically if the user scrolls up to read earlier messages.
 */
export function useAutoScroll(deps: React.DependencyList) {
  const scrollRef = useRef<HTMLDivElement | null>(null);
  const pinnedRef = useRef(true);
  const rafRef = useRef<number | null>(null);

  const scheduleScroll = useCallback(() => {
    if (rafRef.current !== null) return;
    if (typeof window === 'undefined') return;
    rafRef.current = window.requestAnimationFrame(() => {
      rafRef.current = null;
      const el = scrollRef.current;
      if (!el || !pinnedRef.current) return;
      el.scrollTop = el.scrollHeight;
    });
  }, []);

  const onScroll = useCallback(() => {
    const el = scrollRef.current;
    if (!el) return;
    const distanceFromBottom = el.scrollHeight - el.scrollTop - el.clientHeight;
    pinnedRef.current = distanceFromBottom <= BOTTOM_THRESHOLD_PX;
  }, []);

  const scrollToBottom = useCallback(
    (force = true) => {
      if (force) pinnedRef.current = true;
      scheduleScroll();
    },
    [scheduleScroll]
  );

  useEffect(() => {
    if (!pinnedRef.current) return;
    scheduleScroll();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, deps);

  useEffect(() => {
    return () => {
      if (rafRef.current !== null && typeof window !== 'undefined') {
        window.cancelAnimationFrame(rafRef.current);
        rafRef.current = null;
      }
    };
  }, []);

  return { scrollRef, onScroll, scrollToBottom };
}
