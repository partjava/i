import { getToken, matchesSession } from './auth-client';
import { studyDay } from './study-day';

export type ClockState = { active: boolean; elapsed: number; today: number; day: string; running: boolean };
type Client = { category: string; technology: string; editor: boolean; notify: (state: ClockState) => void };
type Packet = { seconds?: number[]; requestId: string; day: string; time: number; category: string; technology: string };

export const initialClock = (): ClockState =>
  ({ active: false, elapsed: 0, today: 0, day: studyDay(), running: true });

function read(key: string) {
  try { return localStorage.getItem(key); } catch { return null; }
}

function store(key: string, value: string | null) {
  try {
    if (value === null) localStorage.removeItem(key);
    else localStorage.setItem(key, value);
  } catch { /* 存储受限时仍保留内存中的待同步数据 */ }
}

const clocks = new Map<string, ReturnType<typeof createClock>>();

export function subscribeClock(owner: string, client: Client, autoStart: boolean) {
  let clock = clocks.get(owner);
  if (!clock) {
    clock = createClock(owner);
    clocks.set(owner, clock);
  }
  return clock.attach(client, autoStart);
}

function createClock(owner: string) {
  const clients = new Set<Client>();
  const queue = new Map<string, Packet>();
  const prefix = 'study_pending:' + owner + ':';
  const state = initialClock();
  const dailyKey = () => 'learning_' + owner + '_' + state.day;
  const savedSeconds = () => Number(read(dailyKey() + ':seconds')) ||
    (Number(read(dailyKey())) || 0) * 60;
  const persistToday = () => {
    if (!owner) return;
    store(dailyKey(), String(Math.floor(state.today / 60)));
    store(dailyKey() + ':seconds', String(state.today));
  };
  const stale = (packet: Packet) => !packet || !/^[a-f0-9]{32}$/.test(packet.requestId) ||
    !Number.isInteger(packet.time) || packet.time < 1 || packet.time > 86400 ||
    !Number.isFinite(Date.parse(packet.day)) || packet.day > state.day ||
    Date.parse(state.day) - Date.parse(packet.day) > 7 * 86400000;
  let activity = Date.now();
  let last = activity;
  let remainder = 0;
  let unbatched = 0;
  let seconds: number[] = [];
  let busy = false;
  let retryAt = 0;
  let timer: number | undefined;
  const source = () => Array.from(clients).find(c => c.editor) ?? clients.values().next().value;
  const publish = () => clients.forEach(c => c.notify({ ...state }));
  const restore = () => {
    try {
      for (const key of Object.keys(localStorage)) {
        if (!key.startsWith(prefix)) continue;
        try {
          const packet: Packet = JSON.parse(read(key) || 'null');
          if (stale(packet) || key !== prefix + packet.requestId) store(key, null);
          else if (queue.size < 16384) queue.set(packet.requestId, packet);
        } catch { store(key, null); }
      }
    } catch { /* 缓存不可用不影响当前学习 */ }
  };
  const batch = () => {
    const client = source();
    if (!owner || !client || !unbatched) return;
    persistToday();
    const requestId = Array.from(crypto.getRandomValues(new Uint32Array(4)), n => n.toString(16).padStart(8, '0')).join('');
    const packet = { requestId, day: state.day, time: unbatched, seconds,
      category: client.category, technology: client.technology || client.category };
    if (queue.size >= 16384) {
      // 饱和时通过持久化队列分段回填，不覆盖尚未确认的包。
      store(prefix + requestId, JSON.stringify(packet));
      if (read(prefix + requestId)) {
        seconds = [];
        unbatched = 0;
      }
      void flush();
      return;
    }
    seconds = [];
    queue.set(requestId, packet);
    // 每日 1440 个整分钟包，另留短时切换产生的碎片空间。
    store(prefix + requestId, JSON.stringify(packet));
    unbatched = 0;
  };
  const flush = async (keepalive = false) => {
    if (busy || !owner || !queue.size || Date.now() < retryAt) return false;
    busy = true;
    let saved = false;
    const token = getToken();
    const controller = new AbortController();
    const timeout = window.setTimeout(() => controller.abort(), 15000);
    try {
      for (const [id, packet] of Array.from(queue)) {
        if (stale(packet)) {
          store(prefix + id, null);
          queue.delete(id);
          continue;
        }
        if (!matchesSession(owner, token)) break;
        const res = await fetch('/api/study/sync-time', {
          method: 'POST', keepalive, signal: controller.signal, headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ ...packet, activity: '在线学习 ' + packet.time + ' 秒' }),
        });
        if ([400, 413, 422].includes(res.status)) {
          queue.delete(id);
          store(prefix + id, null);
          continue;
        }
        if (!res.ok || !(await res.json()).success) throw new Error('同步未确认');
        queue.delete(id);
        store(prefix + id, null);
        saved = true;
        if (keepalive || !clients.size) break;
      }
    } catch { retryAt = Date.now() + 30000; }
    finally { window.clearTimeout(timeout); busy = false; }
    if (saved && !queue.size) restore();
    return saved;
  };
  const tick = () => {
    const now = Date.now();
    const day = studyDay();
    if (day !== state.day) {
      batch();
      state.day = day;
      state.today = savedSeconds();
      state.elapsed = remainder = 0;
      last = now;
    }
    // 同一浏览器只有获得焦点的前台页面计时；不补算休眠或后台时间。
    state.active = state.running && !document.hidden && document.hasFocus() && now - activity < 30000;
    if (state.active && now >= last && now - last < 5000) {
      remainder += now - last;
      const delta = Math.floor(remainder / 1000);
      remainder %= 1000;
      state.elapsed += delta;
      state.today += delta;
      if (owner) {
        const end = Math.floor((now + 8 * 3600000 - remainder) / 1000) % 86400;
        for (let i = delta; i > 0; i--) seconds.push(Math.max(0, end - i));
        unbatched += delta;
        if (unbatched >= 60) batch();
        if (delta && state.today % 60 < delta) persistToday();
      }
    }
    last = now;
    if (state.active && queue.size) void flush();
    publish();
  };
  const touch = () => {
    const now = Date.now();
    if (now - activity >= 30000) last = now;
    activity = now;
  };
  const suspend = () => {
    window.clearInterval(timer);
    timer = undefined;
    state.active = false;
    batch();
    void flush(true);
    publish();
  };
  const resume = () => {
    if (document.hidden || !document.hasFocus()) return suspend();
    if (owner) restore();
    last = activity = Date.now();
    if (timer === undefined) timer = window.setInterval(tick, 1000);
    tick();
  };
  const storage = (e: StorageEvent) => {
    if (e.key === dailyKey() + ':seconds' && !document.hasFocus()) state.today = savedSeconds();
    if (e.key?.startsWith(prefix) && !e.newValue) queue.delete(e.key.slice(prefix.length));
  };
  const events = ['pointermove', 'pointerdown', 'keydown', 'scroll', 'touchstart'];
  const attach = (client: Client, autoStart: boolean) => {
    clients.add(client);
    if (client.editor) state.running = autoStart;
    if (clients.size === 1) {
      state.today = savedSeconds();
      if (owner) restore();
      events.forEach(name => document.addEventListener(name, touch, { capture: true, passive: true }));
      document.addEventListener('visibilitychange', resume);
      window.addEventListener('focus', resume);
      window.addEventListener('blur', suspend);
      window.addEventListener('pagehide', suspend);
      window.addEventListener('pageshow', resume);
      window.addEventListener('storage', storage);
      resume();
    }
    client.notify({ ...state });
    return {
      start() { state.running = true; resume(); },
      pause() { state.running = false; suspend(); },
      reset() { state.running = false; state.elapsed = 0; suspend(); },
      save() { batch(); return flush(); },
      detach() {
        if (client === source()) { batch(); void flush(true); }
        clients.delete(client);
        if (clients.size) {
          if (client.editor) { state.running = true; resume(); }
          return;
        }
        suspend();
        events.forEach(name => document.removeEventListener(name, touch, true));
        document.removeEventListener('visibilitychange', resume);
        window.removeEventListener('focus', resume);
        window.removeEventListener('blur', suspend);
        window.removeEventListener('pagehide', suspend);
        window.removeEventListener('pageshow', resume);
        window.removeEventListener('storage', storage);
        clocks.delete(owner);
      },
    };
  };
  return { attach };
}
