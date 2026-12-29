'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import dynamic from 'next/dynamic';
import { useRouter } from 'next/navigation';
import { X } from 'lucide-react';
import { useAuth } from '../hooks/useAuth';
import { useUser } from '../providers/UserProvider';
import { getEffectiveVipLevel } from '../lib/vip-tiers';
import { ALGORITHM_REGISTRY } from './visualizer/registry';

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
  challengesCount: number;
  algosCount: number;
  chaptersCount: number;
  studyHours: number;
  notesCount: number;
  badgesCount: number;
  streakDays: number;
  challengePassed: number;
  challengeStage: number;
  heatmap?: number[];
  latestNoteTitle?: string;
}

function unwrapData(raw: unknown): Record<string, any> | null {
  if (!raw || typeof raw !== 'object') return null;
  const obj = raw as Record<string, any>;
  if (obj.data && typeof obj.data === 'object' && !Array.isArray(obj.data)) {
    return obj.data as Record<string, any>;
  }
  return obj;
}

export default function MansionWorldHost({ active }: { active: boolean }) {
  const router = useRouter();
  const { data: session, status } = useAuth();
  const { user } = useUser();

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
  const [iframeSrc] = useState(() =>
    initialFocusRef.current
      ? `/mansion/index.html?focus=${encodeURIComponent(initialFocusRef.current)}`
      : '/mansion/index.html'
  );
  const [iframeReady, setIframeReady] = useState(false);
  const [showRobot, setShowRobot] = useState(false);
  const [showSanctuary, setShowSanctuary] = useState(false);
  const [sanctuaryLoaded, setSanctuaryLoaded] = useState(false);

  const [syncData, setSyncData] = useState<MansionSyncPayload>({
    theme: 'dark',
    loggedIn: false,
    nickname: '',
    vipLevel: 0,
    isAdmin: false,
    defaultWorldHome: false,
    challengesCount: 215,
    algosCount: ALGORITHM_REGISTRY.length,
    chaptersCount: 467,
    studyHours: 0,
    notesCount: 0,
    badgesCount: 0,
    streakDays: 0,
    challengePassed: 0,
    challengeStage: 1,
  });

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

  // 并发拉取平台统计与当前登录用户的真实学习数据（容错降级，游客模式零报错）
  useEffect(() => {
    let cancelled = false;

    const loadData = async () => {
      const nextPatch: Partial<MansionSyncPayload> = {};
      try {
        const platRes = await fetch('/api/stats/platform', { cache: 'no-store' });
        if (platRes.ok) {
          const d = unwrapData(await platRes.json().catch(() => null));
          if (d) {
            if (typeof d.users === 'number') nextPatch.platformUsers = d.users;
            if (typeof d.challenges === 'number' && d.challenges > 0) {
              nextPatch.challengesCount = d.challenges;
            }
          }
        }
      } catch {}

      const isLoggedIn = status === 'authenticated' || Boolean(session?.user || user);
      nextPatch.loggedIn = isLoggedIn;

      if (isLoggedIn) {
        const nickname =
          user?.name ||
          session?.user?.name ||
          user?.email?.split('@')[0] ||
          session?.user?.email?.split('@')[0] ||
          '';
        if (nickname) nextPatch.nickname = nickname;

        const results = await Promise.allSettled([
          fetch('/api/user/profile', { cache: 'no-store' }),
          fetch('/api/user/stats', { cache: 'no-store' }),
          fetch('/api/user/learning-stats', { cache: 'no-store' }),
          fetch('/api/notes?page=1&limit=1', { cache: 'no-store' }),
        ]);

        if (results[0].status === 'fulfilled' && results[0].value.ok) {
          const p = unwrapData(await results[0].value.json().catch(() => null));
          if (p) {
            if (p.nickname || p.name) nextPatch.nickname = String(p.nickname || p.name);
            nextPatch.vipLevel = getEffectiveVipLevel(p as any);
            const role = String(p.role || p.userRole || '').toUpperCase();
            nextPatch.isAdmin = Boolean(
              p.isAdmin || p.isCeo || role === 'ADMIN' || role === 'SUPER_ADMIN' || role === 'CEO'
            );
          }
        }

        if (results[1].status === 'fulfilled' && results[1].value.ok) {
          const st = unwrapData(await results[1].value.json().catch(() => null));
          if (st) {
            if (typeof st.totalNotes === 'number') nextPatch.notesCount = st.totalNotes;
            if (typeof st.notes === 'number') nextPatch.notesCount = st.notes;
            if (typeof st.studyHours === 'number') nextPatch.studyHours = st.studyHours;
            if (typeof st.totalStudyTime === 'number') {
              nextPatch.studyHours = Math.round((st.totalStudyTime / 3600) * 10) / 10;
            }
            if (typeof st.achievements === 'number') nextPatch.badgesCount = st.achievements;
            if (typeof st.unlockedAchievements === 'number') {
              nextPatch.badgesCount = st.unlockedAchievements;
            }
            if (typeof st.streakDays === 'number') nextPatch.streakDays = st.streakDays;
            if (typeof st.challengePassed === 'number') {
              nextPatch.challengePassed = st.challengePassed;
              nextPatch.challengeStage = Math.min(11, Math.floor(st.challengePassed / 18) + 1);
            }
          }
        }

        if (results[2].status === 'fulfilled' && results[2].value.ok) {
          const ls = unwrapData(await results[2].value.json().catch(() => null));
          if (ls) {
            if (typeof ls.streak === 'number') nextPatch.streakDays = ls.streak;
            if (typeof ls.streakDays === 'number') nextPatch.streakDays = ls.streakDays;
            if (typeof ls.totalStudyTime === 'number') {
              nextPatch.studyHours = Math.round((ls.totalStudyTime / 3600) * 10) / 10;
            }
            if (Array.isArray(ls.heatmap)) {
              nextPatch.heatmap = ls.heatmap.map((item: any) =>
                typeof item === 'number' ? item : Number(item?.count ?? item?.value ?? 0)
              );
            }
          }
        }

        if (results[3].status === 'fulfilled' && results[3].value.ok) {
          const rawNotes = await results[3].value.json().catch(() => null);
          const list = Array.isArray(rawNotes?.data?.items)
            ? rawNotes.data.items
            : Array.isArray(rawNotes?.data?.records)
              ? rawNotes.data.records
              : Array.isArray(rawNotes?.data)
                ? rawNotes.data
                : [];
          if (list[0]?.title) {
            nextPatch.latestNoteTitle = String(list[0].title);
          }
        }
      }

      if (!cancelled) {
        setSyncData((prev) => ({ ...prev, ...nextPatch }));
      }
    };

    void loadData();
    return () => {
      cancelled = true;
    };
  }, [session, status, user]);

  // 数据更新或 iframe 就绪后主动同步至浮光屿
  useEffect(() => {
    if (!readyRef.current) return;
    postToMansion({ type: 'MANSION_SYNC_DATA', payload: syncData });
  }, [syncData, postToMansion]);

  // 路由切换时保活浮光屿 WebGL 上下文，暂停/恢复 GPU 渲染并即时同步 URL 聚焦态
  useEffect(() => {
    const wasActive = prevActiveRef.current;
    prevActiveRef.current = active;

    if (!active) {
      setShowRobot(false);
      setShowSanctuary(false);
      postToMansion({ type: 'MANSION_VISIBILITY', visible: false });
      return;
    }

    if (!wasActive && active && readyRef.current) {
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

  // 安全兜底：防止极少数情况下消息未到达导致 3D 场景一直透明
  useEffect(() => {
    const capTimer = window.setTimeout(() => setIframeReady(true), 2800);
    return () => window.clearTimeout(capTimer);
  }, []);

  // 监听来自 /mansion/index.html 的同源 postMessage 指令
  useEffect(() => {
    const onMessage = (event: MessageEvent) => {
      if (event.origin !== window.location.origin) return;
      const msg = event.data;
      if (!msg || typeof msg !== 'object') return;

      switch (msg.type) {
        case 'MANSION_READY':
          readyRef.current = true;
          setIframeReady(true);
          postToMansion({ type: 'MANSION_SYNC_DATA', payload: syncDataRef.current });
          postToMansion({ type: 'MANSION_VISIBILITY', visible: activeRef.current });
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
  }, [router, postToMansion]);

  return (
    <div
      aria-hidden={!active}
      className={`fixed inset-0 bg-transparent overflow-hidden select-none ${
        active
          ? 'z-20 opacity-100 visible pointer-events-auto'
          : 'z-[-1] opacity-0 invisible pointer-events-none'
      }`}
    >
      <iframe
        ref={iframeRef}
        src={iframeSrc}
        title="禾硙书房·Unolgy 浮光屿 3D 海景别墅空间"
        className={`w-full h-full border-0 block transition-opacity duration-300 ease-out ${
          iframeReady ? 'opacity-100' : 'opacity-0'
        }`}
        allow="autoplay"
      />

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
