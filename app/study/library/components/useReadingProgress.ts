import { useEffect, type MutableRefObject } from 'react';
import { getToken } from '@shared/lib/auth-client';

export function useReadingProgress(
  bookId: number,
  enabled: boolean | null,
  pendingPage: MutableRefObject<number | null>,
  saveTimer: MutableRefObject<ReturnType<typeof setTimeout> | null>,
) {
  useEffect(() => {
    if (!enabled) return;
    const token = getToken();
    let started = document.hidden ? null : Date.now();
    let elapsed = 0;
    const flush = () => {
      if (started !== null) elapsed += Math.max(0, Date.now() - started);
      started = null;
      if (!token || token !== getToken()) return;
      const seconds = Math.floor(elapsed / 1000);
      const page = pendingPage.current;
      if (page === null && seconds < 5) return;
      const increment = seconds >= 5 ? Math.min(seconds, 3600) : 0;
      elapsed -= increment * 1000;
      void fetch(`/api/pdf-books/${bookId}`, {
        method: 'PUT', keepalive: true,
        headers: { 'Content-Type': 'application/json', Authorization: 'Bearer ' + token },
        body: JSON.stringify({
          ...(page !== null ? { lastPage: page } : {}),
          ...(increment ? { readingSecondsIncrement: increment } : {}),
        }),
      }).catch(() => {});
    };
    const resume = () => {
      if (document.hidden) flush();
      else if (started === null) started = Date.now();
    };
    document.addEventListener('visibilitychange', resume);
    window.addEventListener('pagehide', flush);
    window.addEventListener('pageshow', resume);
    return () => {
      document.removeEventListener('visibilitychange', resume);
      window.removeEventListener('pagehide', flush);
      window.removeEventListener('pageshow', resume);
      if (saveTimer.current) clearTimeout(saveTimer.current);
      flush();
    };
  }, [bookId, enabled, pendingPage, saveTimer]);
}
