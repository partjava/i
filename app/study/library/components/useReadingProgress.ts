import { useEffect, type MutableRefObject } from 'react';
import { getToken, getStoredUser, matchesSession } from '@shared/lib/auth-client';

export function useReadingProgress(
  bookId: number,
  enabled: boolean | null,
  pendingPage: MutableRefObject<number | null>,
  saveTimer: MutableRefObject<ReturnType<typeof setTimeout> | null>,
) {
  const owner = String(getStoredUser()?.id ?? '');
  const token = getToken();
  useEffect(() => {
    if (!enabled || !owner || !token) return;
    const prefix = 'pdf-time:' + owner + ':' + bookId + ':';
    const queue = new Map<string, { time: number; created: number }>();
    const remove = (id: string) => {
      queue.delete(id);
      try { localStorage.removeItem(prefix + id); } catch { /* storage unavailable */ }
    };
    try {
      for (const key of Object.keys(localStorage)) {
        if (!key.startsWith(prefix)) continue;
        const id = key.slice(prefix.length);
        try {
          const packet = JSON.parse(localStorage.getItem(key) || 'null');
          if (/^r[a-f0-9]{31}$/.test(id) && packet?.time > 0 && packet.time <= 3600 &&
              packet.created > Date.now() - 7 * 86400000) queue.set(id, packet);
          else remove(id);
        } catch { remove(id); }
      }
    } catch { /* storage unavailable */ }
    let started = document.hidden ? null : Date.now();
    let elapsed = 0;
    let busy = false;
    const drain = async () => {
      if (busy) return;
      busy = true;
      try {
        while (queue.size > 0) {
          const next = queue.entries().next();
          if (next.done) break;
          const [id, packet] = next.value;
          if (!matchesSession(owner, token)) return;
          if (packet.created <= Date.now() - 7 * 86400000) { remove(id); continue; }
          const controller = new AbortController();
          const timeout = window.setTimeout(() => controller.abort(), 15000);
          try {
            const response = await fetch('/api/pdf-books/' + bookId, {
              method: 'PUT', keepalive: true, signal: controller.signal,
              headers: { 'Content-Type': 'application/json', Authorization: 'Bearer ' + token },
              body: JSON.stringify({ readingSecondsIncrement: packet.time, readingRequestId: id }),
            });
            if (!response.ok || !(await response.json()).success) return;
            remove(id);
          } finally { window.clearTimeout(timeout); }
        }
      } catch { /* 同一标识重试，防止响应丢失后重复累计 */ }
      finally { busy = false; }
    };
    const flush = (stop = true) => {
      const now = Date.now();
      if (started !== null) elapsed += Math.max(0, now - started);
      started = stop || document.hidden ? null : now;
      while (elapsed >= 5000) {
        const time = Math.min(3600, Math.floor(elapsed / 1000));
        const id = 'r' + Array.from(crypto.getRandomValues(new Uint8Array(16)),
          n => n.toString(16).padStart(2, '0')).join('').slice(1);
        const packet = { time, created: now };
        queue.set(id, packet);
        try { localStorage.setItem(prefix + id, JSON.stringify(packet)); } catch { /* 内存重试 */ }
        elapsed -= time * 1000;
      }
      if (!matchesSession(owner, token)) return;
      void drain();
      if (stop && pendingPage.current !== null) {
        void fetch('/api/pdf-books/' + bookId, {
          method: 'PUT', keepalive: true,
          headers: { 'Content-Type': 'application/json', Authorization: 'Bearer ' + token },
          body: JSON.stringify({ lastPage: pendingPage.current }),
        }).catch(() => {});
      }
    };
    const stop = () => flush();
    const resume = () => {
      if (document.hidden) stop();
      else if (started === null) { started = Date.now(); void drain(); }
    };
    void drain();
    const interval = window.setInterval(() => { if (!document.hidden) flush(false); }, 60000);
    document.addEventListener('visibilitychange', resume);
    window.addEventListener('online', drain);
    window.addEventListener('pagehide', stop);
    window.addEventListener('pageshow', resume);
    return () => {
      window.clearInterval(interval);
      document.removeEventListener('visibilitychange', resume);
      window.removeEventListener('online', drain);
      window.removeEventListener('pagehide', stop);
      window.removeEventListener('pageshow', resume);
      if (saveTimer.current) clearTimeout(saveTimer.current);
      stop();
    };
  }, [bookId, enabled, owner, token, pendingPage, saveTimer]);
}
