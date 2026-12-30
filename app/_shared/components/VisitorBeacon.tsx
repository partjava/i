'use client';

import { useEffect, useRef } from 'react';
import { usePathname } from 'next/navigation';
import { getAuthHeaders } from '@shared/lib/auth-client';
import { recordLastCourse } from '@shared/lib/world-activity';

const VID_KEY = 'hewei_vid';
const DEDUP_WINDOW_MS = 5000;

function getOrCreateVisitorId(): string {
  try {
    const existing = localStorage.getItem(VID_KEY);
    if (existing && /^[a-zA-Z0-9-]{8,64}$/.test(existing)) {
      return existing;
    }
    const generated =
      typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function'
        ? crypto.randomUUID()
        : `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 12)}`;
    localStorage.setItem(VID_KEY, generated);
    return generated;
  } catch {
    return '';
  }
}

function detectDevice(): 'mobile' | 'tablet' | 'desktop' {
  const width = window.innerWidth;
  if (width < 768) return 'mobile';
  if (width < 1024) return 'tablet';
  return 'desktop';
}

export default function VisitorBeacon() {
  const pathname = usePathname() || '/';
  const lastSentRef = useRef<{ path: string; at: number }>({ path: '', at: 0 });

  useEffect(() => {
    if (typeof window === 'undefined') return;
    if (pathname.startsWith('/admin') || pathname.startsWith('/api')) return;

    const now = Date.now();
    if (
      lastSentRef.current.path === pathname &&
      now - lastSentRef.current.at < DEDUP_WINDOW_MS
    ) {
      return;
    }
    lastSentRef.current = { path: pathname, at: now };

    const visitorId = getOrCreateVisitorId();
    const payload = JSON.stringify({
      path: pathname,
      referer: document.referrer || '',
      visitorId,
      device: detectDevice(),
      screen: `${window.innerWidth}x${window.innerHeight}`,
    });

    try {
      void fetch('/api/stats/visit', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          ...getAuthHeaders(),
        },
        body: payload,
        // A stalled analytics endpoint must not occupy a connection across route changes.
        signal: AbortSignal.timeout?.(5000),
        keepalive: true,
      }).catch(() => {});
    } catch {
      // 静默容错，不影响正常浏览
    }

    // 同步记录最近研读的真实课程章节（仅限 /study/ 下真实章节页）
    const isCourseChapter =
      pathname.startsWith('/study/') &&
      !pathname.startsWith('/study/videos') &&
      !pathname.startsWith('/study/library') &&
      !pathname.startsWith('/study/manage') &&
      !pathname.startsWith('/study/atlas') &&
      pathname.split('/').filter(Boolean).length >= 3;
    if (!isCourseChapter) return;
    const timer = window.setTimeout(() => {
      if (document.title) {
        recordLastCourse(document.title, pathname);
      }
    }, 600);
    return () => window.clearTimeout(timer);
  }, [pathname]);

  return null;
}
