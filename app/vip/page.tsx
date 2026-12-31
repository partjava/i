'use client';

import { authHref } from '@shared/lib/auth-return';
import React, { useCallback, useEffect, useState } from 'react';
import Link from 'next/link';
import AuthLink from '@shared/components/AuthLink';
import {
  ArrowRight,
  Award,
  BookOpen,
  Bot,
  Check,
  CheckCircle2,
  Clock,
  Crown,
  Database,
  FileCode2,
  GraduationCap,
  PlaySquare,
  Send,
  ShieldCheck,
  Sparkles,
  Trophy,
  Users,
  X,
  XCircle,
} from 'lucide-react';
import { Modal, message } from 'antd';
import { useAuth } from '@shared/hooks/useAuth';
import { useUser } from '@shared/providers/UserProvider';
import MistGlassSpotlight from '../_shared/components/effects/MistGlassSpotlight';
import SiteFooter from '@shared/components/SiteFooter';
import { listPdfBooks } from '../study/library/api';
import {
  getAccountIdentityBadge,
  getEffectiveVipLevel,
  getPdfBookLimit,
  VIP_COMPARISON_MATRIX,
  VIP_PLANS,
} from '@shared/lib/vip-tiers';
import {
  fetchMyOfficialApplications,
  fetchMyVipApplications,
  submitOfficialApplication,
  submitVipApplication,
  type OfficialAdminApplicationItem,
  type VipApplicationItem,
} from '@shared/lib/video-courses';

interface FounderItem {
  id: number;
  displayName: string;
  username: string;
  isOfficialAdmin?: boolean;
}

const APP_STATUS_BADGE: Record<string, { label: string; cls: string }> = {
  PENDING: {
    label: '待 CEO 审批',
    cls: 'bg-amber-500/15 text-amber-700 dark:text-amber-300 border-amber-500/35',
  },
  APPROVED: {
    label: 'CEO 已同意',
    cls: 'bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 border-emerald-500/35',
  },
  REJECTED: {
    label: '已驳回',
    cls: 'bg-rose-500/15 text-rose-700 dark:text-rose-300 border-rose-500/35',
  },
};

export default function VipCenterPage() {
  const { data: session } = useAuth();
  const { user, refreshUser } = useUser();
  const [personalPdfCount, setPersonalPdfCount] = useState<number | null>(null);
  const [founders, setFounders] = useState<FounderItem[]>([]);
  const [myApplications, setMyApplications] = useState<VipApplicationItem[]>([]);
  const [officialEligibility, setOfficialEligibility] = useState<{
    eligible: boolean;
    isOfficial: boolean;
    reasonIfIneligible: string;
    applications: OfficialAdminApplicationItem[];
  }>({ eligible: false, isOfficial: false, reasonIfIneligible: '', applications: [] });

  // 会员申请弹窗状态
  const [applyTargetLevel, setApplyTargetLevel] = useState<number | null>(null);
  const [applyReason, setApplyReason] = useState('');
  const [applyContact, setApplyContact] = useState('');
  const [submitting, setSubmitting] = useState(false);

  // 顶级会员申请成为官方管理员弹窗状态
  const [adminApplyOpen, setAdminApplyOpen] = useState(false);
  const [adminApplyReason, setAdminApplyReason] = useState('');
  const [adminApplyContact, setAdminApplyContact] = useState('');
  const [adminSubmitting, setAdminSubmitting] = useState(false);

  const identity = getAccountIdentityBadge(user);
  const effectiveLevel = getEffectiveVipLevel(user);
  const pdfLimit = getPdfBookLimit(effectiveLevel);
  const pendingApp = myApplications.find((a) => a.status === 'PENDING');
  const pendingOfficialApp = officialEligibility.applications.find((a) => a.status === 'PENDING');

  const loadMyApps = useCallback(async () => {
    if (!session?.user) {
      setMyApplications([]);
      setOfficialEligibility({ eligible: false, isOfficial: false, reasonIfIneligible: '', applications: [] });
      return;
    }
    try {
      const [vipList, officialStatus] = await Promise.all([
        identity.isOfficial ? Promise.resolve([]) : fetchMyVipApplications().catch(() => []),
        fetchMyOfficialApplications().catch(() => ({
          eligible: false,
          isOfficial: identity.isOfficial,
          reasonIfIneligible: '',
          applications: [],
        })),
      ]);
      setMyApplications(Array.isArray(vipList) ? vipList : []);
      if (officialStatus) {
        setOfficialEligibility(officialStatus);
      }
    } catch {
      // ignore
    }
  }, [session?.user, identity.isOfficial]);

  useEffect(() => {
    let active = true;
    fetch('/api/user/vip-founders')
      .then((res) => (res.ok ? res.json() : null))
      .then((json) => {
        if (!active) return;
        const list = Array.isArray(json?.data) ? json.data : Array.isArray(json) ? json : [];
        setFounders(list);
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    if (!session?.user) {
      setPersonalPdfCount(null);
      return;
    }
    let active = true;
    listPdfBooks()
      .then((items) => {
        if (!active) return;
        setPersonalPdfCount(items.filter((b) => !b.isDemo).length);
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, [session?.user]);

  useEffect(() => {
    void loadMyApps();
  }, [loadMyApps]);

  const openApplyModal = (level: number) => {
    if (!session?.user) {
      message.info('请先登录后再提交会员申请');
      window.location.href = authHref();
      return;
    }
    if (identity.isOfficial) {
      message.info('您当前为官方管理账号，已自动共享全站顶级会员权益');
      return;
    }
    setApplyTargetLevel(level);
    setApplyReason('');
    setApplyContact(user?.email || '');
  };

  const handleSubmitApply = async () => {
    if (!applyTargetLevel) return;
    if (!applyReason.trim()) {
      message.warning('请填写申请理由或学习计划');
      return;
    }
    setSubmitting(true);
    try {
      await submitVipApplication({
        targetLevel: applyTargetLevel,
        reason: applyReason.trim(),
        contact: applyContact.trim(),
      });
      message.success('申请已提交，请等待官方顶级管理员 (CEO) 审批');
      setApplyTargetLevel(null);
      await loadMyApps();
      await refreshUser().catch(() => {});
    } catch (e: unknown) {
      message.error(e instanceof Error ? e.message : '提交申请失败，请稍后再试');
    } finally {
      setSubmitting(false);
    }
  };

  const handleSubmitOfficialApply = async () => {
    if (!adminApplyReason.trim()) {
      message.warning('请填写申请成为官方管理员的理由');
      return;
    }
    setAdminSubmitting(true);
    try {
      await submitOfficialApplication({
        reason: adminApplyReason.trim(),
        contact: adminApplyContact.trim(),
      });
      message.success('官方管理员申请已提交，请等待 CEO 审批');
      setAdminApplyOpen(false);
      setAdminApplyReason('');
      await loadMyApps();
    } catch (e: unknown) {
      message.error(e instanceof Error ? e.message : '提交官方管理员申请失败');
    } finally {
      setAdminSubmitting(false);
    }
  };

  const expireLabel = identity.isOfficial
    ? identity.isCeo
      ? 'CEO · 官方永久最高权限'
      : identity.hasPermanentVip
      ? '双身份 · 撤职后永久共创 VIP 标志与权益仍保留'
      : 'CEO 特任共享顶级权益 · 撤职即收回'
    : effectiveLevel === 3
    ? '永久有效'
    : user?.vipExpireTime
    ? `有效期至 ${new Date(user.vipExpireTime).toLocaleDateString('zh-CN')}`
    : effectiveLevel > 0
    ? '已生效'
    : '待提交申请';

  const quickFeatureLinks = [
    {
      title: '个人 PDF 书架',
      desc: '0 / 5 / 50 / 无限本私有藏书导入与图钉批注',
      href: '/study/library',
      minLevel: 1,
      Icon: BookOpen,
    },
    {
      title: 'AI 编程工作台',
      desc: '深度 Agent 轨迹 + 联网检索 + 产物一键存笔记/运行',
      href: '/tools/ai-assistant',
      minLevel: 1,
      Icon: Bot,
    },
    {
      title: '笔记复用 & 数据导出',
      desc: '公开笔记一键克隆到个人库 & 全量学习 JSON 导出',
      href: '/notes',
      minLevel: 2,
      Icon: FileCode2,
    },
    {
      title: '星图出题 & 零代码建课',
      desc: '官方星图关卡投稿 & 自建专属双页翻书课程',
      href: '/study/manage',
      minLevel: 2,
      Icon: GraduationCap,
    },
    {
      title: '公开视频课程共创',
      desc: '永久共创 VIP 与官方可粘贴 B 站链接批量添加全站公开视频教程（无私密视频）',
      href: '/study/videos',
      minLevel: 3,
      Icon: PlaySquare,
    },
  ];

  const selectedPlan = VIP_PLANS.find((p) => p.level === applyTargetLevel);

  return (
    <div className="min-h-[calc(100vh-70px)] bg-transparent text-content-primary flex flex-col pt-4">
      <div className="flex-1 w-full max-w-[1360px] mx-auto px-4 sm:px-6 lg:px-8 pb-8 space-y-6">
        {/* 顶部尊享总览卡 */}
        <MistGlassSpotlight variant="header" className="rounded-3xl p-6 sm:p-8 shadow-sm">
          <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-6">
            <div className="space-y-2.5 max-w-2xl">
              <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-[#0F1D33] text-[#E8CA96] text-xs font-mono font-semibold">
                <Crown className="w-3.5 h-3.5" />
                <span>PARTJAVA · 会员申请与官方权益中心</span>
              </div>
              <h1 className="text-2xl sm:text-4xl font-display font-bold tracking-tight text-content-primary">
                禾硙会员中心
              </h1>
              <p className="text-sm sm:text-base text-content-secondary leading-relaxed">
                平台会员采用「个人提交申请 → 官方顶级管理员 (CEO) 统一审批」机制。每一项权益均由后端真实校验并与对应工作台直接联动。
              </p>
            </div>

            <div className="rounded-2xl bg-[#0F1D33] text-[#F7F4EE] border border-[#D4AD72]/40 p-5 w-full lg:w-auto lg:min-w-[340px] shadow-lg space-y-3">
              <div className="flex items-center justify-between gap-2 flex-wrap">
                <span className="text-xs text-slate-300">当前身份状态</span>
                <div className="flex items-center gap-1.5 flex-wrap justify-end">
                  <span className="px-2.5 py-0.5 rounded-full text-xs font-semibold bg-[#D4AD72]/20 text-[#E8CA96] border border-[#D4AD72]/40">
                    {identity.label}
                  </span>
                  {identity.isOfficial && identity.hasPermanentVip && (
                    <span className="px-2.5 py-0.5 rounded-full text-xs font-semibold bg-amber-500/20 text-amber-200 border border-amber-400/45">
                      🔥 永久共创 VIP
                    </span>
                  )}
                  {identity.isOfficial && !identity.isCeo && !identity.hasPermanentVip && (
                    <span className="px-2 py-0.5 rounded-full text-[11px] font-medium bg-white/10 text-slate-200 border border-white/20">
                      CEO 特任·共享顶级权益
                    </span>
                  )}
                </div>
              </div>
              <div className="text-lg font-bold flex items-center gap-2">
                <ShieldCheck className="w-5 h-5 text-[#D4AD72] shrink-0" />
                <span>{session?.user ? user?.name || session.user.name || '已登录用户' : '访客浏览模式'}</span>
              </div>
              <div className="text-xs text-slate-300 flex items-center justify-between border-t border-white/10 pt-2.5">
                <span>权益说明</span>
                <span className="font-mono text-[#E8CA96]">{expireLabel}</span>
              </div>
              <div className="text-xs text-slate-300 flex items-center justify-between">
                <span>私人 PDF 书架额度</span>
                <span className="font-mono tabular-nums text-white">
                  {personalPdfCount !== null ? `${personalPdfCount} / ` : ''}
                  {pdfLimit === Infinity ? '不限量' : `${pdfLimit} 本`}
                </span>
              </div>
              {identity.isOfficial ? (
                <Link
                  href="/admin?tab=vip-apps"
                  className="mt-1 w-full inline-flex items-center justify-center gap-1.5 py-2 rounded-xl bg-[#D4AD72] text-[#0E1116] text-xs font-bold hover:bg-[#e2be84] transition-colors"
                >
                  <span>{identity.isCeo ? '前往审批会员申请' : '前往后台管理系统'}</span>
                  <ArrowRight className="w-3.5 h-3.5" />
                </Link>
              ) : !session?.user ? (
                <AuthLink
                  href="/auth/login"
                  className="mt-1 w-full inline-flex items-center justify-center gap-1.5 py-2 rounded-xl bg-[#D4AD72] text-[#0E1116] text-xs font-bold hover:bg-[#e2be84] transition-colors"
                >
                  <span>登录后提交会员申请</span>
                  <ArrowRight className="w-3.5 h-3.5" />
                </AuthLink>
              ) : null}
            </div>
          </div>
        </MistGlassSpotlight>

        {/* 官方管理账号专属说明横幅（与普通会员严格区分） */}
        {identity.isOfficial && (
          <div className="rounded-2xl border border-[#D4AD72]/45 bg-[#0F1D33]/95 text-[#F7F4EE] px-5 py-4 flex flex-wrap items-center justify-between gap-4 shadow-sm">
            <div className="flex items-center gap-3">
              <Crown className="w-5 h-5 text-[#D4AD72] shrink-0" />
              <div className="text-xs sm:text-sm space-y-0.5">
                <div className="font-bold">{identity.fullLabel}</div>
                <div className="text-slate-300">
                  {identity.isCeo
                    ? '官方唯一顶级账号独立于普通会员体系之外，掌管全站官方管理员任免与全部会员申请审批。'
                    : identity.hasPermanentVip
                    ? '您以「永久共创 VIP」身份申请并获批成为官方管理员：在任期间享有后台管理权限；即使日后撤销管理员职务，您的「永久共创 VIP」标志、共创荣誉墙席位与永久权益仍完整保留，不会被取消。'
                    : '您为 CEO 直接特别任命的官方管理员：在任期间共享全站顶级会员全部权限，但不属于永久共创 VIP；一旦被撤销管理员职务，共享的顶级权限将立即收回。'}
                </div>
              </div>
            </div>
            <Link
              href={identity.isCeo ? '/admin?tab=officials' : '/admin?tab=videos'}
              className="px-4 py-2 rounded-xl bg-[#D4AD72] text-[#0E1116] text-xs font-bold hover:bg-[#e2be84]"
            >
              打开官方控制台
            </Link>
          </div>
        )}

        {/* 三档会员申请卡片 */}
        <section className="grid grid-cols-1 lg:grid-cols-3 gap-5">
          {VIP_PLANS.map((plan) => {
            const isCurrent = !identity.isOfficial && effectiveLevel === plan.level;
            const isLower = !identity.isOfficial && effectiveLevel > plan.level;
            const isCreator = plan.level === 3;
            const isPendingThis = pendingApp?.targetLevel === plan.level;

            return (
              <div
                key={plan.level}
                className={`relative rounded-3xl border p-6 sm:p-7 flex flex-col justify-between transition-[transform,border-color,box-shadow] duration-150 ${
                  isCreator
                    ? 'bg-gradient-to-br from-[#0D1B30] via-[#132645] to-[#1A3561] text-[#F7F4EE] border-[#D4AD72]/60 shadow-xl'
                    : 'bg-white/90 dark:bg-[#151921]/90 backdrop-blur-md text-content-primary border-line-subtle hover:border-[#D4AD72]/60 shadow-sm'
                }`}
              >
                <div className="space-y-5">
                  <div className="flex items-start justify-between gap-3">
                    <div>
                      <span
                        className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-bold mb-2 ${
                          isCreator
                            ? 'bg-[#D4AD72] text-[#0E1116]'
                            : plan.level === 2
                            ? 'bg-[#1B3B6F] text-white'
                            : 'bg-amber-500/15 text-[#9A7234] dark:text-[#E8CA96] border border-[#D4AD72]/35'
                        }`}
                      >
                        <Sparkles className="w-3 h-3" />
                        <span>{plan.badge}</span>
                      </span>
                      <h2 className="text-2xl font-display font-bold tracking-tight">{plan.title}</h2>
                      <p className={`text-xs mt-1 ${isCreator ? 'text-slate-300' : 'text-content-muted'}`}>
                        {plan.subtitle}
                      </p>
                    </div>
                    <div className="text-right shrink-0">
                      <div className="text-sm font-bold font-mono text-[#D4AD72]">
                        申请审核制
                      </div>
                      <div className={`text-xs ${isCreator ? 'text-slate-300' : 'text-content-muted'}`}>
                        {plan.duration}
                      </div>
                    </div>
                  </div>

                  <div
                    className={`rounded-2xl px-3.5 py-2.5 border text-xs font-semibold flex items-center justify-between ${
                      isCreator
                        ? 'bg-white/10 border-[#D4AD72]/40 text-[#E8CA96]'
                        : 'bg-surface-muted/80 border-line-subtle text-content-primary'
                    }`}
                  >
                    <span className="inline-flex items-center gap-1.5">
                      <BookOpen className="w-3.5 h-3.5 text-[#D4AD72]" />
                      <span>个人图书导入额度</span>
                    </span>
                    <span className="font-mono">{plan.pdfLimitLabel}</span>
                  </div>

                  <ul className="space-y-2.5 text-sm">
                    {plan.features.map((feat, idx) => (
                      <li key={idx} className="flex items-start gap-2.5 leading-relaxed">
                        <Check className="w-4 h-4 text-emerald-500 shrink-0 mt-0.5" />
                        <span className={isCreator ? 'text-slate-100' : 'text-content-secondary'}>{feat}</span>
                      </li>
                    ))}
                    {plan.limitations?.map((lim, idx) => (
                      <li
                        key={idx}
                        className={`flex items-start gap-2.5 leading-relaxed line-through opacity-55 ${
                          isCreator ? 'text-slate-400' : 'text-content-muted'
                        }`}
                      >
                        <X className="w-4 h-4 shrink-0 mt-0.5" />
                        <span>{lim}</span>
                      </li>
                    ))}
                  </ul>
                </div>

                <div className="mt-7 pt-4 border-t border-black/10 dark:border-white/10 space-y-2">
                  {plan.warning && (
                    <p className="text-[11px] text-[#E8CA96]/85 text-center">{plan.warning}</p>
                  )}
                  <button
                    type="button"
                    onClick={() => openApplyModal(plan.level)}
                    disabled={identity.isOfficial || isCurrent || isLower || Boolean(pendingApp)}
                    className={`w-full py-3 rounded-xl font-bold text-sm transition-[transform,opacity,background-color] duration-150 active:scale-[0.97] ${
                      identity.isOfficial
                        ? 'bg-white/10 text-slate-300 border border-white/15 cursor-default'
                        : isCurrent
                        ? 'bg-emerald-500/15 text-emerald-600 dark:text-emerald-300 border border-emerald-500/35 cursor-default'
                        : isLower || Boolean(pendingApp)
                        ? 'bg-surface-muted text-content-muted cursor-not-allowed'
                        : isCreator
                        ? 'bg-[#D4AD72] hover:bg-[#e2be84] text-[#0E1116] shadow-md'
                        : plan.level === 2
                        ? 'bg-[#1B3B6F] hover:bg-[#234987] text-white shadow-md'
                        : 'bg-[#0F1D33] hover:bg-[#1B3B6F] text-white dark:bg-white/12 dark:hover:bg-white/15'
                    }`}
                  >
                    {isCreator && identity.isOfficial && identity.hasPermanentVip
                      ? '已持有永久共创 VIP（撤职仍保留）'
                      : identity.isOfficial
                      ? `${identity.label}已共享全部顶级权益`
                      : isCurrent
                      ? '当前生效会员档位'
                      : isLower
                      ? '已持有更高会员权限'
                      : isPendingThis
                      ? '申请已提交 · 等待 CEO 审批'
                      : pendingApp
                      ? '已有待审批申请'
                      : `申请开通 ${plan.title}`}
                  </button>
                </div>
              </div>
            );
          })}
        </section>

        {/* 我的会员申请记录 */}
        {session?.user && !identity.isOfficial && (
          <section className="rounded-3xl bg-white/88 dark:bg-[#151921]/90 backdrop-blur-md border border-line-subtle p-6 space-y-4">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <Clock className="w-4 h-4 text-[#D4AD72]" />
                <h2 className="text-base sm:text-lg font-bold text-content-primary">
                  我的会员申请记录
                </h2>
              </div>
              <span className="text-xs text-content-muted">所有申请由唯一 CEO（example@qq.com）统一审核</span>
            </div>

            {myApplications.length === 0 ? (
              <p className="text-xs sm:text-sm text-content-muted py-2">
                暂无提交记录，点击上方任意会员卡片即可填写理由发起申请。
              </p>
            ) : (
              <div className="space-y-2.5">
                {myApplications.map((app) => {
                  const stBadge = APP_STATUS_BADGE[app.status] || APP_STATUS_BADGE.PENDING;
                  const planName = VIP_PLANS.find((p) => p.level === app.targetLevel)?.title || `VIP ${app.targetLevel}`;
                  return (
                    <div
                      key={app.id}
                      className="p-3.5 rounded-2xl border border-line-subtle bg-surface-muted/40 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2.5 text-xs"
                    >
                      <div className="space-y-1">
                        <div className="flex items-center gap-2 flex-wrap">
                          <span className="font-bold text-sm text-content-primary">{planName}</span>
                          <span className={`px-2 py-0.5 rounded-full border text-[11px] font-semibold ${stBadge.cls}`}>
                            {stBadge.label}
                          </span>
                        </div>
                        <div className="text-content-secondary">理由：{app.reason}</div>
                        {app.reviewNote && (
                          <div className="text-brand-primary dark:text-[#E8CA96] flex items-center gap-1">
                            {app.status === 'APPROVED' ? <CheckCircle2 className="w-3.5 h-3.5" /> : <XCircle className="w-3.5 h-3.5" />}
                            <span>审批回复：{app.reviewNote}</span>
                          </div>
                        )}
                      </div>
                      <div className="text-[11px] font-mono text-content-muted shrink-0">
                        {app.createdAt ? new Date(app.createdAt).toLocaleString('zh-CN', { hour12: false }) : ''}
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </section>
        )}

        {/* 官方管理员申请通道（严格区分：顶级会员 ≠ 管理员；仅顶级会员可主动申请） */}
        <section className="rounded-3xl bg-white/88 dark:bg-[#151921]/90 backdrop-blur-md border border-[#D4AD72]/35 p-6 space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
            <div className="space-y-1">
              <div className="flex items-center gap-2">
                <ShieldCheck className="w-5 h-5 text-[#D4AD72]" />
                <h2 className="text-base sm:text-lg font-bold text-content-primary">
                  官方管理员申请通道（与顶级会员严格独立）
                </h2>
              </div>
              <p className="text-xs sm:text-sm text-content-secondary leading-relaxed">
                永久共创 VIP（顶级会员）默认仍是普通用户身份，<strong>不是管理员</strong>；仅有且只有<strong>永久共创 VIP</strong>有资格主动申请官方管理员（获批后仍保留永久共创 VIP 标志，即使日后被撤职也不取消 VIP 资格）。非顶级会员不可主动申请，仅可由唯一 CEO 特别直接任命（在任期间共享全站顶级权限，一旦被撤销职务立即收回共享权限）。
              </p>
            </div>

            {identity.isCeo ? (
              <Link
                href="/admin?tab=officials"
                className="shrink-0 inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#0F1D33] text-[#E8CA96] text-xs font-bold hover:bg-[#1B3B6F]"
              >
                <span>前往审批管理员申请</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </Link>
            ) : identity.isOfficial ? (
              <span className="shrink-0 px-3.5 py-2 rounded-xl bg-rose-500/12 text-rose-600 dark:text-rose-300 border border-rose-500/30 text-xs font-semibold">
                {identity.hasPermanentVip
                  ? '当前身份：官方管理员 + 永久共创 VIP（撤职仍保留 VIP）'
                  : '当前身份：官方管理员（CEO 特任共享顶级权益 · 撤职收回）'}
              </span>
            ) : !session?.user ? (
              <AuthLink
                href="/auth/login"
                className="shrink-0 px-4 py-2 rounded-xl bg-surface-muted border border-line-subtle text-xs font-semibold text-content-primary"
              >
                登录后查看资格
              </AuthLink>
            ) : officialEligibility.eligible ? (
              <button
                type="button"
                disabled={Boolean(pendingOfficialApp)}
                onClick={() => {
                  setAdminApplyContact(user?.email || '');
                  setAdminApplyOpen(true);
                }}
                className={`shrink-0 px-4 py-2.5 rounded-xl text-xs font-bold transition-all ${
                  pendingOfficialApp
                    ? 'bg-amber-500/15 text-amber-700 dark:text-amber-300 border border-amber-500/35 cursor-not-allowed'
                    : 'bg-[#0F1D33] hover:bg-[#1B3B6F] text-[#F7F4EE] border border-[#D4AD72]/45 shadow-sm'
                }`}
              >
                {pendingOfficialApp ? '管理员申请审批中' : '申请成为官方管理员'}
              </button>
            ) : (
              <span className="shrink-0 px-3.5 py-2 rounded-xl bg-surface-muted border border-line-subtle text-xs text-content-muted">
                需先成为「永久共创 VIP」方可主动申请
              </span>
            )}
          </div>

          {session?.user && !identity.isOfficial && officialEligibility.applications.length > 0 && (
            <div className="space-y-2 pt-2 border-t border-line-subtle">
              {officialEligibility.applications.map((app) => {
                const stBadge = APP_STATUS_BADGE[app.status] || APP_STATUS_BADGE.PENDING;
                return (
                  <div
                    key={app.id}
                    className="p-3 rounded-2xl border border-line-subtle bg-surface-muted/40 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2 text-xs"
                  >
                    <div className="space-y-1">
                      <div className="flex items-center gap-2">
                        <span className="font-bold text-content-primary">官方管理员申请</span>
                        <span className={`px-2 py-0.5 rounded-full border text-[11px] font-semibold ${stBadge.cls}`}>
                          {app.status === 'APPROVED' ? 'CEO 已任命为官方管理员' : stBadge.label}
                        </span>
                      </div>
                      <div className="text-content-secondary">理由：{app.reason}</div>
                      {app.reviewNote && (
                        <div className="text-brand-primary dark:text-[#E8CA96]">批注：{app.reviewNote}</div>
                      )}
                    </div>
                    <div className="text-[11px] font-mono text-content-muted shrink-0">
                      {app.createdAt ? new Date(app.createdAt).toLocaleString('zh-CN', { hour12: false }) : ''}
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </section>

        {/* 核心受控能力直达卡片 */}
        <section className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4">
          {quickFeatureLinks.map((card) => {
            const unlocked = effectiveLevel >= card.minLevel;
            const CardIcon = card.Icon;
            return (
              <Link
                key={card.href + card.title}
                href={card.href}
                className="group rounded-2xl bg-white/85 dark:bg-[#151921]/90 backdrop-blur-md border border-line-subtle hover:border-[#D4AD72]/55 p-4 flex flex-col justify-between gap-3 transition-[transform,border-color,box-shadow] duration-150 hover:-translate-y-0.5 active:scale-[0.98]"
              >
                <div className="flex items-start justify-between gap-2">
                  <div className="w-10 h-10 rounded-xl bg-surface-muted border border-line-subtle flex items-center justify-center text-brand-primary dark:text-[#D4AD72]">
                    <CardIcon className="w-5 h-5" />
                  </div>
                  <span
                    className={`px-2 py-0.5 rounded-full text-[11px] font-semibold ${
                      unlocked
                        ? 'bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 border border-emerald-500/30'
                        : 'bg-amber-500/15 text-[#9A7234] dark:text-[#E8CA96] border border-[#D4AD72]/35'
                    }`}
                  >
                    {unlocked ? '已解锁 · 去使用' : `Lv.${card.minLevel} 解锁`}
                  </span>
                </div>
                <div>
                  <h3 className="text-sm font-bold text-content-primary group-hover:text-brand-primary dark:group-hover:text-[#D4AD72] transition-colors">
                    {card.title}
                  </h3>
                  <p className="text-xs text-content-muted mt-1 leading-relaxed">{card.desc}</p>
                </div>
              </Link>
            );
          })}
        </section>

        {/* 四档详细对照矩阵 */}
        <section className="rounded-3xl bg-white/88 dark:bg-[#151921]/90 backdrop-blur-md border border-line-subtle shadow-sm overflow-hidden">
          <div className="px-6 py-4 border-b border-line-subtle flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <Database className="w-4 h-4 text-[#D4AD72]" />
              <h2 className="text-base sm:text-lg font-bold text-content-primary">
                四档权益全站真实能力对照表
              </h2>
            </div>
            <span className="text-xs text-content-muted">
              前后端双端实时鉴权 · <span className="md:hidden">左右滑动查看 4 档对比 →</span>
              <span className="hidden md:inline">点击右侧名称直达对应功能</span>
            </span>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-xs sm:text-sm">
              <thead>
                <tr className="border-b border-line-subtle bg-surface-muted/70 text-content-secondary">
                  <th className="py-3 px-4 font-semibold">模块</th>
                  <th className="py-3 px-4 font-semibold">具体能力说明</th>
                  <th className="py-3 px-4 font-semibold text-center">免费学员</th>
                  <th className="py-3 px-4 font-semibold text-center text-[#9A7234] dark:text-[#E8CA96]">
                    体验 VIP
                  </th>
                  <th className="py-3 px-4 font-semibold text-center text-brand-primary dark:text-sky-300">
                    进阶 VIP
                  </th>
                  <th className="py-3 px-4 font-semibold text-center text-[#B8862E] dark:text-[#D4AD72]">
                    永久共创 VIP
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-line-subtle">
                {VIP_COMPARISON_MATRIX.map((row, idx) => (
                  <tr
                    key={idx}
                    className="hover:bg-surface-muted/40 transition-colors"
                  >
                    <td className="py-3 px-4 font-mono text-xs text-content-muted whitespace-nowrap">
                      {row.category}
                    </td>
                    <td className="py-3 px-4 font-medium text-content-primary">
                      {row.href ? (
                        <Link
                          href={row.href}
                          className="hover:text-brand-primary dark:hover:text-[#D4AD72] hover:underline inline-flex items-center gap-1"
                        >
                          <span>{row.feature}</span>
                          <ArrowRight className="w-3 h-3 opacity-60" />
                        </Link>
                      ) : (
                        row.feature
                      )}
                    </td>
                    <td className="py-3 px-4 text-center text-content-muted whitespace-nowrap">
                      {row.free}
                    </td>
                    <td className="py-3 px-4 text-center font-medium whitespace-nowrap">
                      {row.tier1}
                    </td>
                    <td className="py-3 px-4 text-center font-medium text-brand-primary dark:text-sky-300 whitespace-nowrap">
                      {row.tier2}
                    </td>
                    <td className="py-3 px-4 text-center font-bold text-[#9A7234] dark:text-[#D4AD72] whitespace-nowrap">
                      {row.tier3}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>

        {/* 真实共创者荣誉墙（仅展示普通永久 VIP，不含 CEO 与官方管理员） */}
        <section className="rounded-3xl bg-white/88 dark:bg-[#151921]/90 backdrop-blur-md border border-[#D4AD72]/30 p-6 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <Trophy className="w-5 h-5 text-[#D4AD72]" />
              <h2 className="text-base sm:text-lg font-bold text-content-primary">
                永久共创者真实荣誉墙
              </h2>
            </div>
            <span className="text-xs text-content-muted">
              展示所有持有「永久共创 VIP」资格的共创学员（含通过申请出任官方管理员的共创者；不含 CEO 及非会员特任管理员）
            </span>
          </div>

          {founders.length > 0 ? (
            <div className="flex flex-wrap gap-2.5">
              {founders.map((f) => (
                <div
                  key={f.id}
                  className="inline-flex items-center gap-2 px-3.5 py-2 rounded-xl bg-[#0F1D33]/90 text-[#F7F4EE] border border-[#D4AD72]/40 text-xs font-mono shadow-xs"
                >
                  <Award className="w-3.5 h-3.5 text-[#D4AD72]" />
                  <span>{f.displayName}</span>
                  {f.isOfficialAdmin && (
                    <span className="px-1.5 py-0.2 rounded bg-rose-500/20 text-rose-200 border border-rose-400/35 text-[10px]">
                      官方管理员
                    </span>
                  )}
                </div>
              ))}
            </div>
          ) : (
            <div className="rounded-2xl border border-dashed border-line-strong px-5 py-6 text-center text-xs sm:text-sm text-content-muted flex items-center justify-center gap-2">
              <Users className="w-4 h-4 text-[#D4AD72]" />
              <span>当前荣誉墙席位虚位以待，提交「永久共创 VIP」申请并获 CEO 批准后自动刻名</span>
            </div>
          )}
        </section>
      </div>

      {/* 提交会员申请弹窗 */}
      <Modal
        open={applyTargetLevel !== null}
        onCancel={() => setApplyTargetLevel(null)}
        onOk={() => void handleSubmitApply()}
        confirmLoading={submitting}
        okText="提交申请给 CEO 审批"
        cancelText="取消"
        title={
          <div className="flex items-center gap-2">
            <Send className="w-4 h-4 text-[#D4AD72]" />
            <span>申请开通 {selectedPlan?.title || `VIP ${applyTargetLevel}`}</span>
          </div>
        }
      >
        <div className="space-y-4 pt-2 text-xs sm:text-sm">
          <div className="p-3 rounded-xl bg-surface-muted/70 border border-line-subtle text-content-secondary">
            平台已全面升级为人工审核申请制：提交后将由全站唯一顶级管理员（CEO）审核通过并开通对应权益。
          </div>
          <div>
            <label className="block font-semibold text-content-primary mb-1.5">
              申请理由 / 学习计划 <span className="text-rose-500">*</span>
            </label>
            <textarea
              rows={4}
              value={applyReason}
              onChange={(e) => setApplyReason(e.target.value)}
              placeholder="例如：正在备战算法竞赛/课程设计，需要使用私人 PDF 书架批注和 AI 深度检索..."
              className="w-full px-3 py-2 rounded-xl border border-line-subtle bg-surface-raised text-content-primary focus:outline-none focus:border-[#D4AD72]"
            />
          </div>
          <div>
            <label className="block font-semibold text-content-primary mb-1.5">
              联系方式（邮箱 / 微信 / QQ，选填）
            </label>
            <input
              value={applyContact}
              onChange={(e) => setApplyContact(e.target.value)}
              placeholder="方便审批沟通的联系方式"
              className="w-full px-3 py-2 rounded-xl border border-line-subtle bg-surface-raised text-content-primary focus:outline-none focus:border-[#D4AD72]"
            />
          </div>
        </div>
      </Modal>

      {/* 顶级会员申请成为官方管理员弹窗 */}
      <Modal
        open={adminApplyOpen}
        onCancel={() => setAdminApplyOpen(false)}
        onOk={() => void handleSubmitOfficialApply()}
        confirmLoading={adminSubmitting}
        okText="提交给 CEO 审批"
        cancelText="取消"
        title={
          <div className="flex items-center gap-2">
            <ShieldCheck className="w-4 h-4 text-[#D4AD72]" />
            <span>申请成为官方管理员</span>
          </div>
        }
      >
        <div className="space-y-4 pt-2 text-xs sm:text-sm">
          <div className="p-3 rounded-xl bg-surface-muted/70 border border-line-subtle text-content-secondary">
            仅「永久共创 VIP」可提交该申请。若获 CEO 批准任命，您将协助参与视频课程与社区内容治理（若日后被 CEO 撤销职务，将恢复原有永久共创 VIP 身份）。
          </div>
          <div>
            <label className="block font-semibold text-content-primary mb-1.5">
              申请理由 / 可承担的治理职责 <span className="text-rose-500">*</span>
            </label>
            <textarea
              rows={4}
              value={adminApplyReason}
              onChange={(e) => setAdminApplyReason(e.target.value)}
              placeholder="例如：长期参与禾硙社区题库校验与课程维护，希望协助管理视频教程与社区评论..."
              className="w-full px-3 py-2 rounded-xl border border-line-subtle bg-surface-raised text-content-primary focus:outline-none focus:border-[#D4AD72]"
            />
          </div>
          <div>
            <label className="block font-semibold text-content-primary mb-1.5">
              联系方式（选填）
            </label>
            <input
              value={adminApplyContact}
              onChange={(e) => setAdminApplyContact(e.target.value)}
              placeholder="邮箱 / QQ / 微信号"
              className="w-full px-3 py-2 rounded-xl border border-line-subtle bg-surface-raised text-content-primary focus:outline-none focus:border-[#D4AD72]"
            />
          </div>
        </div>
      </Modal>

      <SiteFooter className="mt-auto" />
    </div>
  );
}
