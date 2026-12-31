'use client';

import { authHref } from '@shared/lib/auth-return';
import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import {
  ArrowLeft,
  ArrowRight,
  Award,
  BookOpen,
  Check,
  Clock,
  Crown,
  Lock,
  Send,
  Sparkles,
  ShieldCheck,
  Users,
  X,
} from 'lucide-react';
import { Modal, message } from 'antd';
import { useAuth } from '@shared/hooks/useAuth';
import { useUser } from '@shared/providers/UserProvider';
import {
  getAccountIdentityBadge,
  getEffectiveVipLevel,
  VIP_PLANS,
} from '@shared/lib/vip-tiers';
import {
  fetchMyVipApplications,
  submitVipApplication,
  type VipApplicationItem,
} from '@shared/lib/video-courses';

interface VipModalProps {
  open: boolean;
  onClose: () => void;
  currentVipLevel?: number;
  triggerReason?: string;
  onActivated?: () => void;
}

interface FounderItem {
  id: number;
  displayName: string;
  username: string;
}

export default function VipModal({
  open,
  onClose,
  currentVipLevel = 0,
  triggerReason,
  onActivated,
}: VipModalProps) {
  const { data: session } = useAuth();
  const { user, refreshUser } = useUser();
  const [submitting, setSubmitting] = useState(false);
  const [submittedSuccess, setSubmittedSuccess] = useState(false);
  const [selectedLevel, setSelectedLevel] = useState<number>(2);
  const [applyFormLevel, setApplyFormLevel] = useState<number | null>(null);
  const [applyReason, setApplyReason] = useState('');
  const [applyContact, setApplyContact] = useState('');
  const [founders, setFounders] = useState<FounderItem[]>([]);
  const [myApps, setMyApps] = useState<VipApplicationItem[]>([]);

  const identity = getAccountIdentityBadge(user);
  const effectiveLevel = Math.max(
    currentVipLevel || 0,
    getEffectiveVipLevel(user)
  );
  const pendingApp = myApps.find((a) => a.status === 'PENDING');

  useEffect(() => {
    if (!open) {
      setApplyFormLevel(null);
      setSubmittedSuccess(false);
      return;
    }
    let active = true;
    fetch('/api/user/vip-founders')
      .then((res) => (res.ok ? res.json() : null))
      .then((json) => {
        if (!active) return;
        const list = Array.isArray(json?.data) ? json.data : Array.isArray(json) ? json : [];
        setFounders(list);
      })
      .catch(() => {});

    if (session?.user && !identity.isOfficial) {
      fetchMyVipApplications()
        .then((list) => {
          if (active && Array.isArray(list)) setMyApps(list);
        })
        .catch(() => {});
    }
    return () => {
      active = false;
    };
  }, [open, session?.user, identity.isOfficial]);

  const handleOpenApplyStep = (level: number) => {
    if (!session?.user) {
      message.info('请先登录后再申请会员');
      onClose();
      window.location.href = authHref();
      return;
    }
    if (identity.isOfficial) {
      message.info('您当前为官方管理账号，已自动共享全站顶级会员权益');
      return;
    }
    setApplyFormLevel(level);
    setApplyReason('');
    setApplyContact(user?.email || '');
  };

  const handleSubmitApplication = async () => {
    if (!applyFormLevel) return;
    if (!applyReason.trim()) {
      message.warning('请简要填写申请理由');
      return;
    }
    setSubmitting(true);
    try {
      await submitVipApplication({
        targetLevel: applyFormLevel,
        reason: applyReason.trim(),
        contact: applyContact.trim(),
      });
      setSubmittedSuccess(true);
      message.success('申请已提交，请等待 CEO 审批');
      await refreshUser().catch(() => {});
      onActivated?.();
      setTimeout(() => {
        setSubmittedSuccess(false);
        setApplyFormLevel(null);
        onClose();
      }, 1600);
    } catch (e: unknown) {
      message.error(e instanceof Error ? e.message : '提交申请失败');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <Modal
      open={open}
      onCancel={onClose}
      footer={null}
      closeIcon={null}
      width={920}
      centered
      styles={{
        mask: { backdropFilter: 'blur(6px)', backgroundColor: 'rgba(8, 13, 24, 0.72)' },
        content: {
          background: 'transparent',
          boxShadow: 'none',
          padding: 0,
        },
      }}
    >
      <div className="rounded-3xl border border-[#D4AD72]/35 bg-[#FAFBFD] dark:bg-[#0E131D] text-content-primary shadow-[0_28px_80px_rgba(8,14,28,0.45)] overflow-hidden max-h-[88dvh] flex flex-col">
        {/* 顶栏 */}
        <div className="relative px-4 sm:px-8 pt-5 sm:pt-6 pb-4 sm:pb-5 border-b border-line-subtle bg-gradient-to-br from-[#0F1D33] via-[#152846] to-[#1B3B6F] text-[#F7F4EE] shrink-0">
          <button
            type="button"
            onClick={onClose}
            aria-label="关闭会员弹窗"
            className="absolute top-4 right-4 p-2 rounded-full text-white/70 hover:text-white hover:bg-white/10 transition-[background-color,color] duration-150"
          >
            <X className="w-4 h-4" />
          </button>

          <div className="flex flex-wrap items-center justify-between gap-4 pr-8">
            <div>
              <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#D4AD72]/15 border border-[#D4AD72]/40 text-[#E8CA96] text-[11px] font-mono font-semibold mb-2">
                <Crown className="w-3.5 h-3.5" />
                <span>PARTJAVA · 申请制会员中心</span>
              </div>
              <h2 className="text-2xl sm:text-3xl font-display font-bold tracking-tight">
                禾硙三阶会员体系
              </h2>
              <p className="text-xs sm:text-sm text-slate-200/80 mt-1">
                提交申请后由全站唯一 CEO（example@qq.com）审批开通，官方管理账号与普通会员体系严格分离
              </p>
            </div>

            <div className="flex flex-col items-start sm:items-end gap-1.5">
              <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-white/10 border border-white/20 text-xs font-semibold">
                <ShieldCheck className="w-3.5 h-3.5 text-[#D4AD72]" />
                <span>当前身份：{identity.label}</span>
              </span>
              <Link
                href="/vip"
                onClick={onClose}
                className="inline-flex items-center gap-1 text-xs font-medium text-[#E8CA96] hover:underline"
              >
                <span>进入会员中心 & 完整权益对照表</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </Link>
            </div>
          </div>

          {triggerReason && (
            <div className="mt-4 px-4 py-2.5 rounded-xl bg-[#D4AD72]/15 border border-[#D4AD72]/45 text-xs sm:text-[13px] text-[#FDF6E7] flex items-center gap-2">
              <Lock className="w-4 h-4 text-[#D4AD72] shrink-0" />
              <span>正在解锁功能：<strong className="font-semibold">{triggerReason}</strong></span>
            </div>
          )}
        </div>

        {/* 主体区域 */}
        <div className="flex-1 min-h-0 overflow-y-auto overscroll-contain p-4 sm:p-8">
          {submittedSuccess ? (
            <div className="text-center py-12 space-y-3">
              <div className="w-14 h-14 mx-auto rounded-2xl bg-emerald-500/15 border border-emerald-500/35 flex items-center justify-center text-emerald-600 dark:text-emerald-300">
                <Check className="w-7 h-7" />
              </div>
              <h3 className="text-xl font-bold text-content-primary">会员申请已成功提交</h3>
              <p className="text-sm text-content-secondary">
                已进入 CEO 审批队列，审核通过后对应权益会自动生效。
              </p>
            </div>
          ) : applyFormLevel ? (
            <div className="max-w-xl mx-auto space-y-4 py-2">
              <button
                type="button"
                onClick={() => setApplyFormLevel(null)}
                className="inline-flex items-center gap-1 text-xs font-medium text-content-secondary hover:text-content-primary"
              >
                <ArrowLeft className="w-3.5 h-3.5" />
                <span>返回选择会员档位</span>
              </button>

              <div className="p-4 rounded-2xl border border-[#D4AD72]/40 bg-surface-muted/60 space-y-1">
                <div className="text-sm font-bold text-content-primary">
                  正在申请：{VIP_PLANS.find((p) => p.level === applyFormLevel)?.title}
                </div>
                <div className="text-xs text-content-muted">
                  提交后仅官方顶级管理员（CEO）可审核通过或驳回。
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-content-primary mb-1.5">
                  申请理由 / 学习用途 <span className="text-rose-500">*</span>
                </label>
                <textarea
                  rows={4}
                  value={applyReason}
                  onChange={(e) => setApplyReason(e.target.value)}
                  placeholder="简要说明您的学习需求或项目计划..."
                  className="w-full px-3.5 py-2.5 rounded-xl border border-line-subtle bg-surface-raised text-sm text-content-primary focus:outline-none focus:border-[#D4AD72]"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-content-primary mb-1.5">
                  联系方式（选填）
                </label>
                <input
                  value={applyContact}
                  onChange={(e) => setApplyContact(e.target.value)}
                  placeholder="邮箱 / QQ / 微信号"
                  className="w-full px-3.5 py-2.5 rounded-xl border border-line-subtle bg-surface-raised text-sm text-content-primary focus:outline-none focus:border-[#D4AD72]"
                />
              </div>

              <button
                type="button"
                disabled={submitting}
                onClick={() => void handleSubmitApplication()}
                className="w-full py-3 rounded-xl bg-[#0F1D33] hover:bg-[#1B3B6F] text-[#F7F4EE] font-bold text-sm flex items-center justify-center gap-2 disabled:opacity-50"
              >
                <Send className="w-4 h-4 text-[#D4AD72]" />
                <span>{submitting ? '正在提交申请...' : '确认提交给 CEO 审批'}</span>
              </button>
            </div>
          ) : (
            <>
              {pendingApp && (
                <div className="mb-4 px-4 py-3 rounded-2xl bg-amber-500/12 border border-amber-500/35 text-xs text-amber-800 dark:text-amber-200 flex items-center justify-between gap-3">
                  <div className="flex items-center gap-2">
                    <Clock className="w-4 h-4 shrink-0" />
                    <span>
                      您已提交 <strong>{VIP_PLANS.find((p) => p.level === pendingApp.targetLevel)?.title}</strong> 申请，当前状态：<strong>待 CEO 审批</strong>
                    </span>
                  </div>
                  <Link href="/vip" onClick={onClose} className="underline font-semibold shrink-0">
                    查看详情
                  </Link>
                </div>
              )}

              <div className="grid grid-cols-3 gap-1.5 p-1 rounded-2xl bg-surface-muted border border-line-subtle mb-4 md:hidden">
                {VIP_PLANS.map((plan) => (
                  <button
                    key={plan.level}
                    type="button"
                    onClick={() => setSelectedLevel(plan.level)}
                    className={`py-2 px-2 rounded-xl text-xs font-bold transition-colors ${
                      selectedLevel === plan.level
                        ? 'bg-[#0F1D33] text-[#E8CA96] shadow-xs'
                        : 'text-content-secondary hover:text-content-primary'
                    }`}
                  >
                    <div>{plan.title.replace(' VIP', '')}</div>
                    <div className="text-[11px] font-mono opacity-85">{plan.duration}</div>
                  </button>
                ))}
              </div>

              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                {VIP_PLANS.map((plan) => {
                  const isCurrentPlan = !identity.isOfficial && effectiveLevel === plan.level;
                  const isLowerPlan = !identity.isOfficial && effectiveLevel > plan.level;
                  const isSelected = selectedLevel === plan.level;
                  const isTier3 = plan.level === 3;
                  return (
                    <div
                      key={plan.level}
                      onClick={() => setSelectedLevel(plan.level)}
                      className={`relative rounded-2xl border p-5 cursor-pointer flex-col justify-between transition-[transform,border-color,box-shadow] duration-150 ${
                        isSelected ? 'flex' : 'hidden md:flex'
                      } ${
                        isTier3
                          ? 'bg-[#0F1D33] text-[#F7F4EE] border-[#D4AD72]/60 shadow-lg'
                          : 'bg-surface-raised text-content-primary border-line-subtle hover:border-[#D4AD72]/55 shadow-sm'
                      } ${isSelected ? 'ring-2 ring-[#D4AD72]/80 md:-translate-y-0.5' : ''}`}
                    >
                      {plan.badge && (
                        <span
                          className={`absolute -top-2.5 left-4 px-2.5 py-0.5 rounded-full text-[11px] font-bold tracking-wide ${
                            isTier3
                              ? 'bg-[#D4AD72] text-[#0E1116]'
                              : plan.level === 2
                              ? 'bg-[#1B3B6F] text-white'
                              : 'bg-amber-500/20 text-[#9A7234] dark:text-[#E8CA96] border border-[#D4AD72]/40'
                          }`}
                        >
                          {plan.badge}
                        </span>
                      )}

                      <div>
                        <div className="flex items-baseline justify-between gap-2 mt-1 mb-3">
                          <div>
                            <h3 className="text-lg font-bold tracking-tight">{plan.title}</h3>
                            <p className={`text-xs mt-0.5 ${isTier3 ? 'text-slate-300' : 'text-content-muted'}`}>
                              {plan.duration} · {plan.pdfLimitLabel}
                            </p>
                          </div>
                          <div className="text-right">
                            <span className="text-xs font-bold font-mono text-[#D4AD72]">
                              申请制
                            </span>
                          </div>
                        </div>

                        <div
                          className={`h-px w-full mb-3 ${
                            isTier3 ? 'bg-white/15' : 'bg-line-subtle'
                          }`}
                        />

                        <ul className="space-y-2 mb-5 text-xs">
                          {plan.features.map((f, i) => (
                            <li key={i} className="flex items-start gap-2 leading-relaxed">
                              <Check className="w-3.5 h-3.5 text-emerald-500 shrink-0 mt-0.5" />
                              <span className={isTier3 ? 'text-slate-100' : 'text-content-secondary'}>{f}</span>
                            </li>
                          ))}
                          {plan.limitations?.map((f, i) => (
                            <li
                              key={i}
                              className={`flex items-start gap-2 leading-relaxed line-through opacity-55 ${
                                isTier3 ? 'text-slate-400' : 'text-content-muted'
                              }`}
                            >
                              <X className="w-3.5 h-3.5 shrink-0 mt-0.5" />
                              <span>{f}</span>
                            </li>
                          ))}
                        </ul>
                      </div>

                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          handleOpenApplyStep(plan.level);
                        }}
                        disabled={identity.isOfficial || isCurrentPlan || isLowerPlan || Boolean(pendingApp)}
                        className={`w-full py-2.5 rounded-xl font-semibold text-xs sm:text-[13px] transition-[transform,opacity,background-color] duration-150 active:scale-[0.97] ${
                          identity.isOfficial
                            ? 'bg-white/10 text-slate-300 border border-white/15 cursor-default'
                            : isCurrentPlan
                            ? 'bg-emerald-500/15 text-emerald-600 dark:text-emerald-300 border border-emerald-500/35 cursor-default'
                            : isLowerPlan || Boolean(pendingApp)
                            ? 'bg-surface-muted text-content-muted cursor-not-allowed'
                            : isTier3
                            ? 'bg-[#D4AD72] hover:bg-[#e2be84] text-[#0E1116] shadow-sm'
                            : plan.level === 2
                            ? 'bg-[#1B3B6F] hover:bg-[#234987] text-white shadow-sm'
                            : 'bg-[#0F1D33] hover:bg-[#1B3B6F] text-[#F7F4EE] dark:bg-white/10 dark:hover:bg-white/15'
                        }`}
                      >
                        {identity.isOfficial
                          ? `${identity.label}共享顶级权益`
                          : isCurrentPlan
                          ? '当前生效方案'
                          : isLowerPlan
                          ? '已包含在当前权益中'
                          : pendingApp?.targetLevel === plan.level
                          ? '等待 CEO 审批中'
                          : pendingApp
                          ? '已有待审批申请'
                          : `申请 ${plan.title}`}
                      </button>
                    </div>
                  );
                })}
              </div>
            </>
          )}

          {/* 真实共创者名单预览 */}
          <div className="mt-6 pt-4 border-t border-line-subtle flex flex-wrap items-center justify-between gap-3">
            <div className="flex flex-wrap items-center gap-2 text-xs text-content-secondary">
              <span className="inline-flex items-center gap-1.5 font-semibold text-content-primary">
                <Award className="w-4 h-4 text-[#D4AD72]" />
                <span>永久共创荣誉墙（真实认证）</span>
              </span>
              {founders.length > 0 ? (
                founders.slice(0, 6).map((f) => (
                  <span
                    key={f.id}
                    className="px-2 py-0.5 rounded-full text-[11px] font-mono bg-[#D4AD72]/15 text-[#9A7234] dark:text-[#E8CA96] border border-[#D4AD72]/35"
                  >
                    @{f.displayName}
                  </span>
                ))
              ) : (
                <span className="inline-flex items-center gap-1 text-content-muted">
                  <Users className="w-3.5 h-3.5" />
                  <span>首批共创席位开放中，通过 CEO 审批后同步刻名</span>
                </span>
              )}
            </div>

            <div className="flex items-center gap-2 text-xs">
              <Link
                href="/study/library"
                onClick={onClose}
                className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl bg-surface-muted hover:bg-brand-soft text-content-primary border border-line-subtle transition-[background-color,transform] duration-150 active:scale-[0.97]"
              >
                <BookOpen className="w-3.5 h-3.5 text-[#D4AD72]" />
                <span>前往 PDF 书架</span>
              </Link>
              <Link
                href="/vip"
                onClick={onClose}
                className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl bg-brand-primary text-content-inverse hover:bg-brand-hover transition-[background-color,transform] duration-150 active:scale-[0.97]"
              >
                <Sparkles className="w-3.5 h-3.5" />
                <span>申请详情与对比</span>
              </Link>
            </div>
          </div>
        </div>
      </div>
    </Modal>
  );
}
