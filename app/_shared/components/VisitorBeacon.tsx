'use client';

import { useEffect, useRef } from 'react';
import { usePathname } from 'next/navigation';
import { getAuthHeaders } from '@shared/lib/auth-client';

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
        keepalive: true,
      }).catch(() => {});
    } catch {
      // 静默容错，不影响正常浏览
    }
  }, [pathname]);

  return null;
}
