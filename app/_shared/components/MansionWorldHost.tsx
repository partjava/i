'use client';

import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import dynamic from 'next/dynamic';
import { useRouter } from 'next/navigation';
import { X } from 'lucide-react';
import { getToken, matchesSession, getStoredUser } from '../lib/auth-client';
import { useAuth } from '../hooks/useAuth';
import { worldCalendar, worldMetrics } from '../lib/world-learning';
import { studyDay, nextStudyDayDelay } from '../lib/study-day';
import { getEffectiveVipLevel } from '../lib/vip-tiers';
import { readWorldActivity } from '../lib/world-activity';
import { ALGORITHM_REGISTRY } from './visualizer/registry';
import WorldHorizonLoader from './WorldHorizonLoader';

const AI3DRobot = dynamic(() => import('./AI3DRobot'), { ssr: false });

interface MansionSyncPayload {
  theme: 'light' | 'dark';
  loggedIn: boolean;
  nickname: string;
  vipLevel: number;
  isAdmin: boolean;
  defaultWorldHome: boolean;
  initialFocus?: string;
  platformUsers?: number;
  challengesCount?: number;
  weekSeconds?: number[];
  calendarDay?: number;
  syncState?: 'pending' | 'partial' | 'ready';
  algosCount: number;
  chaptersCount: number;
  studyHours: number;
  todayStudyMinutes: number;
  notesCount: number;
  badgesCount: number;
  streakDays: number;
  challengePassed: number;
  challengeStage: number;
  heatmap?: number[];
  latestNoteTitle?: string;
  latestNoteId?: number;
  lastCourse?: { title: string; route: string };
  lastCode?: { fileName: string; language: string };
  lastVideo?: { courseTitle: string; lessonTitle: string; route: string };
  lastBook?: { title: string; id: number };
}

function unwrapData(raw: unknown): Record<string, any> | null {
  if (!raw || typeof raw !== 'object') return null;
  const obj = raw as Record<string, any>;
  if (obj.success === false) return null;
  if (obj.data && typeof obj.data === 'object' && !Array.isArray(obj.data)) {
    return obj.data as Record<string, any>;
  }
  return obj;
}

const DEFAULT_SYNC_PAYLOAD: MansionSyncPayload = {
  theme: 'dark',
  loggedIn: false,
  nickname: '',
  vipLevel: 0,
  isAdmin: false,
  defaultWorldHome: false,
  algosCount: ALGORITHM_REGISTRY.length,
  chaptersCount: Number(process.env.NEXT_PUBLIC_COURSE_PAGES),
  studyHours: 0,
  todayStudyMinutes: 0,
  notesCount: 0,
  badgesCount: 0,
  streakDays: 0,
  challengePassed: 0,
  challengeStage: 1,
};

const LOAD_TIMEOUT_MS = 35000;

export default function MansionWorldHost({ active }: { active: boolean }) {
  const router = useRouter();
  const { data: session, status } = useAuth();
  const account = status === 'authenticated' ? session?.user : undefined;

  const iframeRef = useRef<HTMLIFrameElement | null>(null);
  const readyRef = useRef(false);
  const activeRef = useRef(active);
  const prevActiveRef = useRef(active);
  activeRef.current = active;

  const initialFocusRef = useRef<string | null>(
    typeof window !== 'undefined'
      ? new URLSearchParams(window.location.search).get('focus')
      : null
  );
  const currentFocusRef = useRef<string | null>(initialFocusRef.current);
  const [iframeSrc, setIframeSrc] = useState(() =>
    initialFocusRef.current
      ? `/mansion/index.html?focus=${encodeURIComponent(initialFocusRef.current)}&v=20261231d`
      : '/mansion/index.html?v=20261231d'
  );
  const [sleeping, setSleeping] = useState(false);
  const savedView = useRef<string | null>(null);
  const [iframeKey, setIframeKey] = useState(0);
  const [iframeReady, setIframeReady] = useState(false);
  const [loadStage, setLoadStage] = useState('正在准备海岛');
  const [loadFailed, setLoadFailed] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | undefined>(undefined);

  const [showRobot, setShowRobot] = useState(false);
  const [showSanctuary, setShowSanctuary] = useState(false);
  const [sanctuaryLoaded, setSanctuaryLoaded] = useState(false);

  const [settings, setSyncData] = useState<MansionSyncPayload>(DEFAULT_SYNC_PAYLOAD);
  const [platform, setPlatform] = useState<Partial<MansionSyncPayload>>({});
  const [snapshot, setSnapshot] = useState<{
    owner: string;
    data: Partial<MansionSyncPayload>;
  }>();
  const owner = account?.id ? String(account.id) : '';
  const syncData = useMemo(() => ({
    ...settings, ...platform,
    ...(snapshot?.owner === owner ? snapshot.data : {}),
  }), [settings, platform, snapshot, owner]);
  const syncDataRef = useRef(syncData);
  syncDataRef.current = syncData;

  const postToMansion = useCallback((msg: Record<string, unknown>) => {
    try {
      iframeRef.current?.contentWindow?.postMessage(msg, window.location.origin);
    } catch {}
  }, []);

  // 初始化主题、默认首页偏好与初始聚焦目标（仅读取挂载时参数，避免 replaceState 循环）
  useEffect(() => {
    const isDark =
      document.body.classList.contains('dark') ||
      localStorage.getItem('theme') === 'dark';
    const defaultWorldHome = localStorage.getItem('hewei_default_world_home') === 'true';
    const focusParam = initialFocusRef.current || undefined;
    setSyncData((prev) => ({
      ...prev,
      theme: isDark ? 'dark' : 'light',
      defaultWorldHome,
      initialFocus: focusParam,
    }));
  }, []);

  const [refreshVersion, setRefreshVersion] = useState(0);
  useEffect(() => {
    if (!active) return;
    let timer: number | undefined;
    let lastCheck = new Date();
    const schedule = () => {
      window.clearTimeout(timer);
      if (!document.hidden) timer = window.setTimeout(refresh, nextStudyDayDelay(new Date()));
    };
    const refresh = () => {
      const now = new Date();
      if (!document.hidden && (studyDay(now) !== studyDay(lastCheck) ||
          now.getTime() - lastCheck.getTime() >= 60000)) {
        lastCheck = now;
        setRefreshVersion(version => version + 1);
      }
      schedule();
    };
    schedule();
    document.addEventListener('visibilitychange', refresh);
    window.addEventListener('pageshow', refresh);
    return () => {
      window.clearTimeout(timer);
      document.removeEventListener('visibilitychange', refresh);
      window.removeEventListener('pageshow', refresh);
    };
  }, [active]);

  useEffect(() => {
    if (!active || status === 'loading') {
      setSnapshot(prev => prev?.owner === owner ? prev : undefined);
      return;
    }
    const controller = new AbortController();
    const { signal } = controller;
    const deadline = window.setTimeout(() => controller.abort(), 10000);
    const read = async (path: string) => {
      try {
        const res = await fetch('/api/' + path, { cache: 'no-store', signal });
        if (res.ok) return unwrapData(await res.json());
      } catch { /* 网络失败时保留当前账号已成功同步的部分 */ }
      return null;
    };
    let disposed = false;
    const platformTask = read('stats/platform').then(data => {
      if (!disposed && data) setPlatform({
        platformUsers: data.users, challengesCount: data.challenges,
      });
    });

    const token = getToken();
    const cached = getStoredUser();
    const fallback = owner && cached?.id === owner ? cached : account;
    const activity = readWorldActivity(owner || null);
    setSnapshot(prev => ({ owner, data: {
      ...(prev?.owner === owner ? prev.data : {}),
      vipLevel: getEffectiveVipLevel(fallback),
      isAdmin: ['ADMIN', 'OWNER', 'SUPER_ADMIN', 'CEO'].includes(String(fallback?.role || '').toUpperCase()),
      lastCourse: activity.lastCourse, lastCode: activity.lastCode, lastVideo: activity.lastVideo,
      loggedIn: Boolean(owner), syncState: 'pending',
    } }));
    const sync = async () => {
      if (!owner || !account || !matchesSession(owner, token)) return;
      const [profile, stats, calendar, summary] = await Promise.all([
        read('user/profile'), read('user/stats'), read('user/learning-stats'), read('user/world-summary'),
      ]);
      if (disposed || !matchesSession(owner, token)) return;
      if ((profile && String(profile.id) !== owner) || (summary && String(summary.userId) !== owner)) {
        setSnapshot({ owner, data: { loggedIn: true, syncState: 'partial' } });
        return;
      }
      const patch: Partial<MansionSyncPayload> = {
        syncState: profile && stats && Array.isArray(calendar?.heatmapData) && summary ? 'ready' : 'partial',
      };
      if (profile) {
        patch.nickname = profile.nickname || profile.name || account.name || account.email?.split('@')[0] || '';
        patch.vipLevel = getEffectiveVipLevel(profile);
        const role = String(profile.role || profile.userRole || '').toUpperCase();
        patch.isAdmin = Boolean(profile.isAdmin || profile.isCeo ||
          ['ADMIN', 'OWNER', 'SUPER_ADMIN', 'CEO'].includes(role));
      }
      if (stats) Object.assign(patch, worldMetrics(stats));
      if (Array.isArray(calendar?.heatmapData)) {
        const now = new Date();
        Object.assign(patch, worldCalendar(calendar.heatmapData, now));
        patch.calendarDay = new Date(studyDay(now) + 'T00:00:00').getTime();
      }
      if (summary) {
        patch.latestNoteTitle = summary.latestNote?.title;
        patch.latestNoteId = summary.latestNote?.id;
        patch.lastBook = summary.lastBook;
        patch.challengePassed = summary.challengePassed;
        patch.challengeStage = Math.min(11, Math.floor(summary.challengePassed / 18) + 1);
      }
      setSnapshot(prev => prev?.owner === owner ? { owner, data: { ...prev.data, ...patch } } : prev);
    };
    void Promise.all([platformTask, sync()]).finally(() => window.clearTimeout(deadline));
    return () => {
      disposed = true;
      controller.abort();
      window.clearTimeout(deadline);
    };
  }, [active, status, owner, account, refreshVersion]);

  // 数据更新或 iframe 就绪后主动同步至浮光屿
  useEffect(() => {
    if (!active || !readyRef.current) return;
    postToMansion({ type: 'MANSION_SYNC_DATA', payload: syncData });
  }, [active, syncData, postToMansion]);

  // Fullscreen overlays keep the route active. Only a route departure evicts the frame.
  useEffect(() => {
    if (active && sleeping) {
      const focus = new URLSearchParams(window.location.search).get('focus');
      currentFocusRef.current = focus;
      setIframeSrc('/mansion/index.html?v=20261231d' + (focus ? '&focus=' + encodeURIComponent(focus) : ''));
      setSyncData(prev => ({ ...prev, initialFocus: focus || undefined }));
      setSleeping(false);
    }
    if (active || sleeping) return;
    const memory = (navigator as Navigator & { deviceMemory?: number }).deviceMemory;
    const timer = window.setTimeout(() => {
      if (activeRef.current) return;
      const child = iframeRef.current?.contentWindow as (Window & { captureWorldView?: () => string }) | null;
      try { savedView.current = child?.captureWorldView?.() ?? null; } catch { savedView.current = null; }
      readyRef.current = false;
      setIframeReady(false);
      setLoadFailed(false);
      setErrorMessage(undefined);
      setLoadStage('正在准备海岛');
      setSleeping(true);
    }, memory && memory <= 4 ? 60000 : 120000);
    return () => window.clearTimeout(timer);
  }, [active, sleeping]);

  // 路由切换时保活浮光屿 WebGL 上下文，暂停/恢复 GPU 渲染并即时同步 URL 聚焦态
  useEffect(() => {
    const wasActive = prevActiveRef.current;
    prevActiveRef.current = active;

    if (!active) {
      setShowRobot(false);
      setShowSanctuary(false);
      return;
    }

    if (!wasActive && active && readyRef.current) {
      postToMansion({ type: 'MANSION_COMMAND', cmd: 'resume_local_time' });
      const urlFocus = new URLSearchParams(window.location.search).get('focus');
      if (urlFocus && urlFocus !== currentFocusRef.current) {
        currentFocusRef.current = urlFocus;
        postToMansion({ type: 'MANSION_COMMAND', cmd: 'focus_instant', id: urlFocus });
      } else if (!urlFocus && currentFocusRef.current) {
        currentFocusRef.current = null;
        postToMansion({ type: 'MANSION_COMMAND', cmd: 'reset_instant' });
      }
    }
  }, [active, postToMansion]);

  // 当离开 /world 或 AI 奶牛猫 / 微观 3D 书房模态层覆盖时，暂停浮光屿后台渲染降低 GPU 消耗
  useEffect(() => {
    postToMansion({
      type: 'MANSION_VISIBILITY',
      visible: active && !showRobot && !showSanctuary,
    });
  }, [active, showRobot, showSanctuary, postToMansion]);

  // ESC 关闭微观 3D 书房叠加层
  useEffect(() => {
    if (!active || !showSanctuary) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setShowSanctuary(false);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [active, showSanctuary]);

  // 异常看门狗：仅在超时未收到真实首帧 MANSION_READY 时显示恢复界面（绝不强行揭幕未就绪画面）
  useEffect(() => {
    if (!active || iframeReady || loadFailed) return;
    const slow = window.setTimeout(() => setLoadStage('正在载入场景，首次打开可能需要一点时间'), 6000);
    const slower = window.setTimeout(() => setLoadStage('仍在加载，请稍候'), 15000);
    const watchdog = window.setTimeout(() => {
      if (!readyRef.current) {
        setLoadFailed(true);
        setErrorMessage('加载耗时较长，请检查网络连接或重新加载。');
      }
    }, LOAD_TIMEOUT_MS);
    return () => {
      window.clearTimeout(slow);
      window.clearTimeout(slower);
      window.clearTimeout(watchdog);
    };
  }, [active, iframeReady, loadFailed, iframeKey]);

  const handleRetry = useCallback(() => {
    readyRef.current = false;
    setLoadFailed(false);
    setErrorMessage(undefined);
    setIframeReady(false);
    setLoadStage('正在准备海岛');
    setIframeKey((k) => k + 1);
  }, []);

  const handleReturnHome = useCallback(() => {
    router.push('/?classic=1');
  }, [router]);

  // 监听来自 /mansion/index.html 的同源 postMessage 指令
  useEffect(() => {
    const onMessage = (event: MessageEvent) => {
      if (event.origin !== window.location.origin || event.source !== iframeRef.current?.contentWindow) return;
      const msg = event.data;
      if (!msg || typeof msg !== 'object') return;

      switch (msg.type) {
        case 'MANSION_LOAD_STAGE':
          if (typeof msg.stageText === 'string' && msg.stageText.trim()) {
            setLoadStage(msg.stageText.trim());
          }
          break;
        case 'MANSION_READY':
          readyRef.current = true;
          setLoadFailed(false);
          setLoadStage('即将进入浮光屿');
          setIframeReady(true);
          postToMansion({ type: 'MANSION_SYNC_DATA', payload: syncDataRef.current });
          if (savedView.current) {
            postToMansion({ type: 'MANSION_COMMAND', cmd: 'restore_view', view: savedView.current });
            savedView.current = null;
          }
          postToMansion({
            type: 'MANSION_VISIBILITY',
            visible: activeRef.current && !showRobot && !showSanctuary,
          });
          break;
        case 'MANSION_ERROR':
          readyRef.current = false;
          setLoadFailed(true);
          setErrorMessage(
            typeof msg.message === 'string' && msg.message.trim()
              ? msg.message.trim()
              : '请检查浏览器的图形加速设置或尝试重新加载。'
          );
          break;
        case 'MANSION_FOCUS_CHANGE': {
          const nextId = typeof msg.focusId === 'string' && msg.focusId ? msg.focusId : null;
          currentFocusRef.current = nextId;
          if (!activeRef.current) break;
          const nextUrl = nextId ? `/world?focus=${encodeURIComponent(nextId)}` : '/world';
          const currentPathAndSearch = `${window.location.pathname}${window.location.search}`;
          if (currentPathAndSearch !== nextUrl) {
            window.history.replaceState(window.history.state, '', nextUrl);
          }
          break;
        }
        case 'MANSION_NAVIGATE':
          if (typeof msg.route === 'string' && msg.route.startsWith('/')) {
            const focusId = currentFocusRef.current;
            const nextUrl = focusId ? `/world?focus=${encodeURIComponent(focusId)}` : '/world';
            if (activeRef.current && `${window.location.pathname}${window.location.search}` !== nextUrl) {
              window.history.replaceState(window.history.state, '', nextUrl);
            }
            try {
              if (focusId) {
                const targetPath = msg.route.split(/[?#]/)[0];
                sessionStorage.setItem(
                  'hewei_world_origin',
                  JSON.stringify({ focusId, targetPath })
                );
              } else {
                sessionStorage.removeItem('hewei_world_origin');
              }
            } catch {}
            router.push(msg.route);
          }
          break;
        case 'MANSION_OPEN_ROBOT':
          if (activeRef.current) setShowRobot(true);
          break;
        case 'MANSION_OPEN_SANCTUARY':
          if (activeRef.current) {
            setSanctuaryLoaded(false);
            setShowSanctuary(true);
          }
          break;
        case 'MANSION_OPEN_PALETTE':
          if (activeRef.current) {
            window.dispatchEvent(new CustomEvent('open-command-palette'));
          }
          break;
        case 'MANSION_SET_DEFAULT_HOME': {
          const enabled = Boolean(msg.enabled);
          try {
            localStorage.setItem('hewei_default_world_home', String(enabled));
          } catch {}
          setSyncData((prev) => ({ ...prev, defaultWorldHome: enabled }));
          window.dispatchEvent(
            new CustomEvent('partjava-settings-change', { detail: { defaultWorldHome: enabled } })
          );
          break;
        }
        default:
          break;
      }
    };

    window.addEventListener('message', onMessage);
    return () => window.removeEventListener('message', onMessage);
  }, [router, postToMansion, showRobot, showSanctuary]);

  return (
    <div
      aria-hidden={!active}
      className={`fixed inset-0 bg-[#0B1728] overflow-hidden select-none ${
        active
          ? 'z-20 opacity-100 visible pointer-events-auto'
          : 'z-[-1] opacity-0 invisible pointer-events-none'
      }`}
    >
      {!sleeping && <iframe
        key={iframeKey}
        ref={iframeRef}
        src={iframeSrc}
        title="禾硙书房·Unolgy 浮光屿 3D 海景别墅空间"
        tabIndex={iframeReady && !loadFailed ? 0 : -1}
        className={`w-full h-full border-0 block ${
          iframeReady && !loadFailed ? 'opacity-100' : 'opacity-0'
        }`}
        allow="autoplay"
      />}

      {active && (
        <WorldHorizonLoader
          visible={!iframeReady || loadFailed}
          stageText={loadStage}
          failed={loadFailed}
          errorMessage={errorMessage}
          onRetry={handleRetry}
          onReturnHome={handleReturnHome}
        />
      )}

      {/* 反向潜入原版微观 3D 数字书房 (Sanctuary) */}
      {active && showSanctuary && (
        <div
          className="fixed inset-0 z-[9990] bg-[#0E1116] flex flex-col"
          role="dialog"
          aria-modal="true"
          aria-label="禾硙微观 3D 数字书房"
        >
          <button
            type="button"
            onClick={() => setShowSanctuary(false)}
            className="fixed top-5 right-5 z-[9995] inline-flex items-center gap-1.5 px-4 py-1.5 rounded-full bg-[#0E1116]/85 hover:bg-[#1B2230] border border-[#D4AD72]/45 text-xs font-medium text-[#F2EDE4] shadow-xl backdrop-blur-md transition-[transform,background-color] duration-150 active:scale-[0.96]"
          >
            <X className="w-3.5 h-3.5 text-[#D4AD72]" />
            <span>返回浮光屿 (ESC)</span>
          </button>
          <iframe
            src="/sanctuary/index.html"
            onLoad={() => setSanctuaryLoaded(true)}
            title="禾硙微观 3D 数字书房"
            className={`w-full h-full border-0 block transition-opacity duration-500 ease-out ${
              sanctuaryLoaded ? 'opacity-100' : 'opacity-0'
            }`}
            allow="autoplay"
          />
        </div>
      )}

      {/* 浮光屿小奶牛猫直连全新海景书房舱 3D 禾硙 AI 伴侣 */}
      {active && showRobot && <AI3DRobot onClose={() => setShowRobot(false)} />}
    </div>
  );
}
