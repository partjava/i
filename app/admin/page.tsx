'use client';

import { authHref } from '@shared/lib/auth-return';
import React, { useState, useEffect, useCallback, useRef } from 'react';
import dynamic from 'next/dynamic';
import { useRouter } from 'next/navigation';
import { ConfigProvider, theme, Badge, message, Spin } from 'antd';
import {
  LayoutDashboard,
  Users,
  GraduationCap,
  FileText,
  MessageSquare,
  BookMarked,
  BookOpen,
  Bot,
  Server,
  ShieldCheck,
  Crown,
  PlaySquare,
  Activity,
} from 'lucide-react';

import { getStoredUser, getAuthHeaders } from '@shared/lib/auth-client';
import BrandLogo from '@shared/components/BrandLogo';
import SiteFooter from '@shared/components/SiteFooter';
import { adminApi, unwrap } from './lib/adminApi';

const DashboardTab = dynamic(() => import('./components/DashboardTab'), { ssr: false });
const UserTab = dynamic(() => import('./components/UserTab'), { ssr: false });
const OfficialAdminTab = dynamic(() => import('./components/OfficialAdminTab'), { ssr: false });
const VipApplicationTab = dynamic(() => import('./components/VipApplicationTab'), { ssr: false });
const VideoCourseTab = dynamic(() => import('./components/VideoCourseTab'), { ssr: false });
const ChallengeTab = dynamic(() => import('./components/ChallengeTab'), { ssr: false });
const NoteTab = dynamic(() => import('./components/NoteTab'), { ssr: false });
const CommentTab = dynamic(() => import('./components/CommentTab'), { ssr: false });
const CourseTab = dynamic(() => import('./components/CourseTab'), { ssr: false });
const PdfLibraryTab = dynamic(() => import('./components/PdfLibraryTab'), { ssr: false });
const AiUsageTab = dynamic(() => import('./components/AiUsageTab'), { ssr: false });
const TrafficTab = dynamic(() => import('./components/TrafficTab'), { ssr: false });
const HealthModal = dynamic(() => import('./components/HealthModal'), { ssr: false });

export type AdminTabKey =
  | 'dashboard'
  | 'users'
  | 'officials'
  | 'vip-apps'
  | 'videos'
  | 'challenges'
  | 'notes'
  | 'comments'
  | 'courses'
  | 'library'
  | 'ai'
  | 'traffic';

const NAV_GROUPS: Array<{
  title: string;
  items: Array<{ key: AdminTabKey; shortLabel: string; label: string; icon: React.ReactNode }>;
}> = [
  {
    title: '运营总览',
    items: [
      { key: 'dashboard', shortLabel: '仪表盘', label: '仪表盘与大屏', icon: <LayoutDashboard size={17} /> },
    ],
  },
  {
    title: '官方团队与会员审批',
    items: [
      { key: 'officials', shortLabel: '官方团队', label: '官方管理团队 (CEO)', icon: <ShieldCheck size={17} /> },
      { key: 'vip-apps', shortLabel: 'VIP审批', label: '会员申请审批', icon: <Crown size={17} /> },
      { key: 'users', shortLabel: '用户/VIP', label: '用户与 VIP 运营', icon: <Users size={17} /> },
    ],
  },
  {
    title: '内容与课程运维',
    items: [
      { key: 'videos', shortLabel: '视频课', label: 'B站视频课程管理', icon: <PlaySquare size={17} /> },
      { key: 'challenges', shortLabel: '关卡', label: '算法关卡维护', icon: <GraduationCap size={17} /> },
      { key: 'notes', shortLabel: '笔记', label: '学员随堂笔记', icon: <FileText size={17} /> },
      { key: 'comments', shortLabel: '评论', label: '社区评论审核', icon: <MessageSquare size={17} /> },
      { key: 'courses', shortLabel: '翻书课程', label: '自建翻书课程', icon: <BookMarked size={17} /> },
      { key: 'library', shortLabel: 'PDF书库', label: 'PDF 图书馆管理', icon: <BookOpen size={17} /> },
    ],
  },
  {
    title: '服务与流量监控',
    items: [
      { key: 'traffic', shortLabel: '访客流量', label: '访客与流量监控', icon: <Activity size={17} /> },
      { key: 'ai', shortLabel: 'AI用量', label: 'AI 对话与用量', icon: <Bot size={17} /> },
    ],
  },
];

const MOBILE_TABS = NAV_GROUPS.flatMap(g => g.items);

export default function AdminDashboard() {
  const router = useRouter();
  const [authorized, setAuthorized] = useState(false);
  const [currentUser, setCurrentUser] = useState<any>(null);
  const [activeTab, setActiveTab] = useState<AdminTabKey>('dashboard');
  const [loading, setLoading] = useState(true);
  const [pendingVipCount, setPendingVipCount] = useState(0);
  const [pendingAdminAppsCount, setPendingAdminAppsCount] = useState(0);

  useEffect(() => {
    const user = getStoredUser();
    if (!user || (user.role !== 'ADMIN' && user.role !== 'OWNER')) {
      router.replace(user ? '/' : authHref('/auth/login', { expired: 'true' }));
      return;
    }
    setCurrentUser(user);
    setAuthorized(true);
    if (typeof window !== 'undefined') {
      const tabParam = new URLSearchParams(window.location.search).get('tab') as AdminTabKey | null;
      if (tabParam && MOBILE_TABS.some((t) => t.key === tabParam)) {
        setActiveTab(tabParam);
      }
    }
  }, [router]);

  const [sysInfo, setSysInfo] = useState<any>({});
  const [stats, setStats] = useState<any>({});
  const [recentUsers, setRecentUsers] = useState<any[]>([]);
  const [challenges, setChallenges] = useState<any[]>([]);
  const [drafts, setDrafts] = useState<any[]>([]);
  const [challengesLoaded, setChallengesLoaded] = useState(false);
  const challengesLoadingRef = useRef(false);
  const [containers, setContainers] = useState<any[]>([]);
  const [logs, setLogs] = useState<any[]>([]);

  const [refreshingNodeId, setRefreshingNodeId] = useState<string | null>(null);
  const [isHealthOpen, setIsHealthOpen] = useState(false);
  const [isDark, setIsDark] = useState(false);

  useEffect(() => {
    const sync = () => setIsDark(document.body.classList.contains('dark'));
    sync();
    const obs = new MutationObserver(sync);
    obs.observe(document.body, { attributes: true, attributeFilter: ['class'] });
    return () => obs.disconnect();
  }, []);

  const refreshStatsAndLogs = useCallback(async () => {
    try {
      const [stRes, lgRes] = await Promise.all([
        adminApi('/api/admin/stats'),
        adminApi('/api/admin/logs'),
      ]);
      setStats(unwrap(stRes) || {});
      setLogs(unwrap(lgRes) || []);
    } catch {
      // 静默容错
    }
  }, []);

  const loadChallengesData = useCallback(async () => {
    if (challengesLoadingRef.current) return;
    challengesLoadingRef.current = true;
    try {
      const [chRes, drRes] = await Promise.all([
        adminApi('/api/challenges'),
        adminApi('/api/admin/challenge-drafts'),
      ]);
      setChallenges(unwrap(chRes) || []);
      setDrafts(unwrap(drRes) || []);
      setChallengesLoaded(true);
    } catch (e: any) {
      message.error(e?.message || '加载关卡数据失败');
    } finally {
      challengesLoadingRef.current = false;
    }
  }, []);

  useEffect(() => {
    if (!authorized) return;
    let cancelled = false;

    async function loadCore() {
      setLoading(true);
      const errors: string[] = [];

      const load = async (label: string, url: string, setter: (d: any) => void, extract?: (r: any) => any) => {
        try {
          const json = await adminApi(url);
          const data = extract ? extract(json) : unwrap(json);
          if (!cancelled) setter(data);
        } catch (e: any) {
          errors.push(`${label}: ${e.message}`);
        }
      };

      await Promise.all([
        load('sysinfo', '/api/admin/sysinfo', setSysInfo),
        load('stats', '/api/admin/stats', setStats),
        load('recentUsers', '/api/admin/users?page=1&limit=20', setRecentUsers, (r: any) => unwrap(r)?.records || []),
        load('containers', '/api/admin/containers', setContainers),
        load('logs', '/api/admin/logs', setLogs),
      ]);

      if (errors.length > 0 && !cancelled) {
        message.error(`${errors.length} 个核心监控接口失败: ${errors.slice(0, 2).join('; ')}`, 5);
      }
      if (!cancelled) setLoading(false);
    }

    void loadCore();
    return () => {
      cancelled = true;
    };
  }, [authorized]);

  useEffect(() => {
    if (authorized && activeTab === 'challenges' && !challengesLoaded) {
      void loadChallengesData();
    }
  }, [authorized, activeTab, challengesLoaded, loadChallengesData]);

  const handleLogAdd = useCallback((msg: string, type: 'INFO' | 'WARN' | 'SUCCESS') => {
    const timeStr = new Date().toTimeString().split(' ')[0];
    setLogs(prev => [{ time: timeStr, type, msg }, ...prev.slice(0, 39)]);
    void fetch('/api/admin/logs', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', ...getAuthHeaders() },
      body: JSON.stringify({ type, msg }),
    }).catch(() => {});
  }, []);

  const handleApproveDraft = async (draftId: number, slug: string, levelIndex: number) => {
    const oldStatus = drafts.find(d => d.id === draftId)?.status;
    setDrafts(prev => prev.map(d => (d.id === draftId ? { ...d, status: 'approved' } : d)));
    try {
      await adminApi(`/api/admin/challenge-drafts/${draftId}/approve`, {
        method: 'POST',
        body: JSON.stringify({ challengeId: slug, levelIndex }),
      });
      message.success('已通过并发布');
      handleLogAdd(`审批通过草稿 #${draftId}`, 'SUCCESS');
      const res = await adminApi('/api/challenges');
      setChallenges(unwrap(res) || []);
      void refreshStatsAndLogs();
    } catch (e: any) {
      if (oldStatus) setDrafts(prev => prev.map(d => (d.id === draftId ? { ...d, status: oldStatus } : d)));
      message.error(e?.message || '审批失败');
    }
  };

  const handleRejectDraft = async (draftId: number) => {
    const oldStatus = drafts.find(d => d.id === draftId)?.status;
    setDrafts(prev => prev.map(d => (d.id === draftId ? { ...d, status: 'rejected' } : d)));
    try {
      await adminApi(`/api/admin/challenge-drafts/${draftId}/reject`, {
        method: 'POST',
        body: JSON.stringify({ reviewComment: '审核未通过' }),
      });
      message.success('已驳回');
      handleLogAdd(`驳回草稿 #${draftId}`, 'WARN');
    } catch (e: any) {
      if (oldStatus) setDrafts(prev => prev.map(d => (d.id === draftId ? { ...d, status: oldStatus } : d)));
      message.error(e?.message || '驳回操作失败');
    }
  };

  const handleDeleteDraft = async (draftId: number) => {
    const prevItem = drafts.find(d => d.id === draftId);
    setDrafts(d => d.filter(item => item.id !== draftId));
    try {
      await adminApi(`/api/admin/challenge-drafts/${draftId}`, { method: 'DELETE' });
      message.success('草稿已删除');
      handleLogAdd(`删除草稿 #${draftId}`, 'WARN');
    } catch (e: any) {
      if (prevItem) setDrafts(d => [...d, prevItem]);
      message.error(e?.message || '删除草稿失败');
    }
  };

  const handleDeleteChallenge = async (id: number) => {
    const prevItem = challenges.find(c => c.id === id);
    setChallenges(c => c.filter(item => item.id !== id));
    try {
      await adminApi(`/api/admin/challenges/${id}`, { method: 'DELETE' });
      message.success('关卡已删除');
      handleLogAdd(`删除关卡 #${id}`, 'WARN');
      void refreshStatsAndLogs();
    } catch (e: any) {
      if (prevItem) setChallenges(c => [...c, prevItem]);
      message.error(e?.message || '删除关卡失败');
    }
  };

  const handleRefreshNode = async (id: string) => {
    setRefreshingNodeId(id);
    try {
      const res = await adminApi(`/api/admin/containers/${encodeURIComponent(id)}/refresh`, {
        method: 'POST',
      });
      setContainers(unwrap(res) || []);
      message.success(id === 'jvm-main' ? '已执行 JVM GC 并刷新遥测' : '节点实时状态已刷新');
      void refreshStatsAndLogs();
    } catch (e: any) {
      message.error(e?.message || '刷新节点状态失败');
    } finally {
      setRefreshingNodeId(null);
    }
  };

  if (!authorized) {
    return (
      <div className="min-h-[calc(100vh-70px)] bg-surface-page flex items-center justify-center">
        <Spin size="large" />
        <span className="ml-3 text-content-muted">权限校验中...</span>
      </div>
    );
  }

  if (loading) {
    return (
      <div className="min-h-[calc(100vh-70px)] bg-surface-page flex items-center justify-center">
        <Spin size="large" />
        <span className="ml-3 text-content-secondary font-medium">控制台数据加载中...</span>
      </div>
    );
  }

  return (
    <ConfigProvider
      theme={{
        algorithm: isDark ? theme.darkAlgorithm : theme.defaultAlgorithm,
        token: isDark
          ? {
              colorPrimary: '#D4AD72',
              colorBgContainer: '#151921',
              colorBgElevated: '#1C222D',
              colorBgLayout: '#0E1116',
              colorBorder: '#2A3342',
              colorTextBase: '#F2EDE4',
              borderRadius: 12,
            }
          : {
              colorPrimary: '#1B3B6F',
              colorBgContainer: '#FFFFFF',
              colorBgElevated: '#FFFFFF',
              colorBgLayout: '#F4F5F7',
              colorBorder: '#E2E8F0',
              colorTextBase: '#0F1D33',
              borderRadius: 12,
            },
      }}
    >
      <div className="min-h-[calc(100dvh-64px-68px)] lg:h-[calc(100vh-70px)] min-h-[560px] bg-surface-page text-content-primary flex flex-col font-sans relative overflow-hidden transition-colors">

        <header className="shrink-0 border-b border-line-subtle bg-surface-raised/95 backdrop-blur px-3 sm:px-6 py-2.5 sm:py-3.5 flex flex-wrap items-center justify-between gap-2 sm:gap-4 z-20">
          <div className="flex items-center gap-3">
            <BrandLogo variant="full" priority className="h-7 sm:h-8 w-auto" />
            <span className="text-[11px] font-medium bg-brand-soft text-brand-primary px-2.5 py-0.5 rounded-full border border-line-subtle">
              全栈运营后台
            </span>
          </div>

          <div className="flex flex-wrap items-center gap-3 sm:gap-5 text-xs sm:text-sm text-content-secondary">
            <div className="flex items-center gap-2 cursor-pointer hover:text-brand-primary transition-colors" onClick={() => setIsHealthOpen(true)}>
              <Badge status={containers.some(c => c.status !== 'RUNNING') ? 'warning' : 'processing'} />
              <span>
                运行节点: {containers.filter(c => c.status === 'RUNNING').length}/{containers.length || 3} 正常 (体检)
              </span>
            </div>
            <div className="flex items-center gap-2 cursor-pointer hover:text-brand-primary transition-colors" onClick={() => setIsHealthOpen(true)}>
              <Badge status={sysInfo?.dbConnected === false ? 'error' : 'success'} />
              <span>
                数据库: {sysInfo?.dbConnected === false ? '连接异常' : 'MySQL 正常'}
              </span>
            </div>
            <div className="w-px h-4 bg-line-subtle hidden sm:block" />
            <span className="inline-flex items-center gap-1.5 text-content-primary font-semibold">
              <span className={`px-2 py-0.5 rounded-full text-[11px] font-mono font-bold ${
                currentUser?.role === 'OWNER'
                  ? 'bg-[#D4AD72]/20 text-[#9A7234] dark:text-[#E8CA96] border border-[#D4AD72]/45'
                  : 'bg-rose-500/15 text-rose-600 dark:text-rose-300 border border-rose-500/35'
              }`}>
                {currentUser?.role === 'OWNER' ? '👑 CEO' : '🛡️ 官方管理员'}
              </span>
              <span>{currentUser?.username || 'Admin'}</span>
            </span>
          </div>
        </header>

        {/* 移动端横向选项卡 (<md) */}
        <div className="flex md:hidden items-center gap-1.5 overflow-x-auto px-3 py-2 border-b border-line-subtle bg-surface-raised shrink-0 z-10">
          {MOBILE_TABS.map(tab => (
            <button
              key={tab.key}
              onClick={() => setActiveTab(tab.key)}
              className={`shrink-0 flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-xs font-medium transition-colors ${
                activeTab === tab.key
                  ? 'bg-brand-soft border border-line-strong text-brand-primary font-semibold'
                  : 'text-content-secondary hover:bg-surface-muted'
              }`}
            >
              {tab.icon}<span>{tab.shortLabel}</span>
            </button>
          ))}
          <button
            onClick={() => setIsHealthOpen(true)}
            className="ml-auto shrink-0 flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-xs text-content-secondary bg-surface-muted"
          >
            <Server size={13} /><span>体检</span>
          </button>
        </div>

        <div className="flex-1 min-h-0 flex overflow-hidden">
          <aside className="hidden md:flex w-60 border-r border-line-subtle bg-surface-raised flex-col p-4 gap-3 z-10 shrink-0 overflow-y-auto">
            {NAV_GROUPS.map(group => (
              <div key={group.title} className="space-y-1">
                <div className="text-[11px] text-content-muted font-bold uppercase tracking-wider px-3 mb-1">
                  {group.title}
                </div>
                {group.items.map(tab => (
                  <button
                    key={tab.key}
                    onClick={() => setActiveTab(tab.key)}
                    className={`w-full flex items-center gap-3 px-3 py-2 rounded-xl text-sm transition-all duration-200 ${
                      activeTab === tab.key
                        ? 'bg-brand-soft border border-line-strong text-brand-primary font-semibold shadow-sm'
                        : 'text-content-secondary hover:bg-surface-muted hover:text-content-primary border border-transparent'
                    }`}
                  >
                    {tab.icon}
                    <span className="flex-1 text-left">{tab.label}</span>
                    {tab.key === 'vip-apps' && pendingVipCount > 0 && (
                      <Badge count={pendingVipCount} size="small" />
                    )}
                    {tab.key === 'officials' && pendingAdminAppsCount > 0 && (
                      <Badge count={pendingAdminAppsCount} size="small" />
                    )}
                  </button>
                ))}
              </div>
            ))}

            <div className="mt-auto border-t border-line-subtle pt-4 flex flex-col gap-2">
              <span className="text-[11px] text-content-muted px-3">系统版本 v2.1 (Java BFF)</span>
              <button
                onClick={() => setIsHealthOpen(true)}
                className="w-full flex items-center gap-2.5 px-3 py-2 rounded-xl text-xs text-content-secondary hover:bg-brand-soft hover:text-brand-primary transition-colors"
              >
                <Server size={14} /><span>服务器运维大体检</span>
              </button>
            </div>
          </aside>

          <main className="flex-1 min-w-0 overflow-y-auto p-3 sm:p-6 bg-surface-page flex flex-col z-10">
            <div className="flex-1">
              {activeTab === 'dashboard' && (
                <DashboardTab
                  users={recentUsers}
                  containers={containers}
                  logs={logs}
                  restartingId={refreshingNodeId}
                  onRebootContainer={handleRefreshNode}
                  onLogAdd={handleLogAdd}
                  sysInfo={sysInfo}
                  stats={stats}
                  isDark={isDark}
                  onNavigateTab={setActiveTab}
                />
              )}
              {activeTab === 'dashboard' && stats?.studyActivity && (
                <section className="mt-5 rounded-xl border border-line-subtle bg-surface-raised p-4 text-sm text-content-secondary">
                  <h3 className="font-semibold text-content-primary">学习时段存储</h3>
                  {stats.studyActivity.sampled && (
                    <>
                      <div className="my-3 grid grid-cols-2 gap-3 lg:grid-cols-4">
                        <span>记录数 {Number(stats.studyActivity.count).toLocaleString()}</span>
                        <span>最早记录 {stats.studyActivity.oldest}</span>
                        <span>估算占用 {(stats.studyActivity.bytes / 1048576).toFixed(2)} MiB</span>
                        <span>近 7 天 {stats.studyActivity.recent} 条 · 前 7 天 {stats.studyActivity.previous} 条</span>
                      </div>
                      <p className="text-xs text-content-muted">统计截至 {String(stats.studyActivity.sampled).replace('T', ' ')}（北京时间） · 周期对比不含当天</p>
                    </>
                  )}
                  {stats.studyActivity.state === 'pending' && <p>正在等待首次统计</p>}
                  {stats.studyActivity.state === 'missing' && <p>当前数据库尚未提供学习活动表，暂时无法统计容量。</p>}
                  {stats.studyActivity.state === 'unavailable' && <p>本次统计暂不可用，将在下一轮重试。</p>}
                </section>
              )}
              {activeTab === 'officials' && (
                <OfficialAdminTab
                  onLogAdd={handleLogAdd}
                  onStatsDirty={() => void refreshStatsAndLogs()}
                  onPendingAdminAppsChange={setPendingAdminAppsCount}
                />
              )}
              {activeTab === 'vip-apps' && (
                <VipApplicationTab
                  onLogAdd={handleLogAdd}
                  onStatsDirty={() => void refreshStatsAndLogs()}
                  onPendingCountChange={setPendingVipCount}
                />
              )}
              {activeTab === 'videos' && (
                <VideoCourseTab
                  onLogAdd={handleLogAdd}
                  onStatsDirty={() => void refreshStatsAndLogs()}
                />
              )}
              {activeTab === 'users' && (
                <UserTab
                  currentUserRole={currentUser?.role}
                  currentUserId={currentUser?.id}
                  onLogAdd={handleLogAdd}
                  onStatsDirty={() => void refreshStatsAndLogs()}
                />
              )}
              {activeTab === 'challenges' && (
                <ChallengeTab
                  challenges={challenges}
                  drafts={drafts}
                  users={recentUsers}
                  onApproveDraft={handleApproveDraft}
                  onRejectDraft={handleRejectDraft}
                  onDeleteDraft={handleDeleteDraft}
                  onDeleteChallenge={handleDeleteChallenge}
                  onRefresh={loadChallengesData}
                />
              )}
              {activeTab === 'notes' && (
                <NoteTab
                  onLogAdd={handleLogAdd}
                  onStatsDirty={() => void refreshStatsAndLogs()}
                />
              )}
              {activeTab === 'comments' && (
                <CommentTab
                  onLogAdd={handleLogAdd}
                  onStatsDirty={() => void refreshStatsAndLogs()}
                />
              )}
              {activeTab === 'courses' && (
                <CourseTab
                  onLogAdd={handleLogAdd}
                  onStatsDirty={() => void refreshStatsAndLogs()}
                />
              )}
              {activeTab === 'library' && (
                <PdfLibraryTab
                  onLogAdd={handleLogAdd}
                  onStatsDirty={() => void refreshStatsAndLogs()}
                />
              )}
              {activeTab === 'ai' && (
                <AiUsageTab
                  isDark={isDark}
                  onLogAdd={handleLogAdd}
                  onStatsDirty={() => void refreshStatsAndLogs()}
                />
              )}
              {activeTab === 'traffic' && (
                <TrafficTab
                  isDark={isDark}
                  onLogAdd={handleLogAdd}
                  onStatsDirty={() => void refreshStatsAndLogs()}
                />
              )}
            </div>
            <SiteFooter className="mt-8 !py-3" />
          </main>
        </div>

        <HealthModal isOpen={isHealthOpen} onClose={() => setIsHealthOpen(false)} sysInfo={sysInfo} />

      </div>
    </ConfigProvider>
  );
}
