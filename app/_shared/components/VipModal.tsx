'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import {
  ArrowRight,
  Award,
  BookOpen,
  Check,
  Crown,
  Lock,
  Sparkles,
  ShieldCheck,
  Users,
  X,
} from 'lucide-react';
import { Modal, message } from 'antd';
import { useAuth } from '@shared/hooks/useAuth';
import { useUser } from '@shared/providers/UserProvider';
import { getEffectiveVipLevel, getVipTierLabel, VIP_PLANS } from '@shared/lib/vip-tiers';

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
  const [loading, setLoading] = useState<number | null>(null);
  const [success, setSuccess] = useState(false);
  const [selectedLevel, setSelectedLevel] = useState<number>(2);
  const [founders, setFounders] = useState<FounderItem[]>([]);

  const effectiveLevel = Math.max(
    currentVipLevel || 0,
    getEffectiveVipLevel(user)
  );

  useEffect(() => {
    if (!open) return;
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
  }, [open]);

  const handleActivate = async (level: number) => {
    if (!session?.user) {
      message.info('请先登录后再开通会员');
      onClose();
      window.location.href = '/auth/login?callbackUrl=/vip';
      return;
    }

    setLoading(level);
    try {
      const res = await fetch('/api/user/activate-vip', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ level }),
      });
      const json = await res.json();
      const payload = json?.data ?? json;
      if (res.ok && (payload?.success || json?.success)) {
        setSuccess(true);
        message.success(payload?.message || '已成功开通会员特权');
        await refreshUser().catch(() => {});
        onActivated?.();
        setTimeout(() => {
          setSuccess(false);
          onClose();
        }, 1600);
      } else {
        message.error(json?.message || json?.error || '开通失败，请稍后再试');
      }
    } catch {
      message.error('网络错误，请稍后再试');
    } finally {
      setLoading(null);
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
                <span>PARTJAVA · UNOLGY MEMBERSHIP</span>
              </div>
              <h2 className="text-2xl sm:text-3xl font-display font-bold tracking-tight">
                禾硙三阶会员体系
              </h2>
              <p className="text-xs sm:text-sm text-slate-200/80 mt-1">
                按真实创作与学习容量分层：导入个人 PDF 图书、解锁深度 Agent 检索与自建翻书课程
              </p>
            </div>

            <div className="flex flex-col items-start sm:items-end gap-1.5">
              <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-white/10 border border-white/20 text-xs font-semibold">
                <ShieldCheck className="w-3.5 h-3.5 text-[#D4AD72]" />
                <span>当前身份：{getVipTierLabel(effectiveLevel as 0 | 1 | 2 | 3)}</span>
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

        {/* 主体卡片区（移动端分段切换 + 内部滚动） */}
        <div className="flex-1 min-h-0 overflow-y-auto overscroll-contain p-4 sm:p-8">
          {success ? (
            <div className="text-center py-12 space-y-3">
              <div className="w-14 h-14 mx-auto rounded-2xl bg-emerald-500/15 border border-emerald-500/35 flex items-center justify-center text-emerald-600 dark:text-emerald-300">
                <Check className="w-7 h-7" />
              </div>
              <h3 className="text-xl font-bold text-content-primary">会员特权已实时激活</h3>
              <p className="text-sm text-content-secondary">
                书架导入额度、AI 深度工作台与专属功能已立即生效。
              </p>
            </div>
          ) : (
            <>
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
                    <div className="text-[11px] font-mono opacity-85">{plan.price}</div>
                  </button>
                ))}
              </div>

              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                {VIP_PLANS.map((plan) => {
                  const isCurrentPlan = effectiveLevel === plan.level;
                  const isLowerPlan = effectiveLevel > plan.level;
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
                          <span className="text-2xl font-black font-mono tabular-nums text-[#D4AD72]">
                            {plan.price}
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
                        void handleActivate(plan.level);
                      }}
                      disabled={loading !== null || isCurrentPlan || isLowerPlan}
                      className={`w-full py-2.5 rounded-xl font-semibold text-xs sm:text-[13px] transition-[transform,opacity,background-color] duration-150 active:scale-[0.97] ${
                        isCurrentPlan
                          ? 'bg-emerald-500/15 text-emerald-600 dark:text-emerald-300 border border-emerald-500/35 cursor-default'
                          : isLowerPlan
                          ? 'bg-surface-muted text-content-muted cursor-not-allowed'
                          : isTier3
                          ? 'bg-[#D4AD72] hover:bg-[#e2be84] text-[#0E1116] shadow-sm'
                          : plan.level === 2
                          ? 'bg-[#1B3B6F] hover:bg-[#234987] text-white shadow-sm'
                          : 'bg-[#0F1D33] hover:bg-[#1B3B6F] text-[#F7F4EE] dark:bg-white/10 dark:hover:bg-white/15'
                      }`}
                    >
                      {loading === plan.level
                        ? '正在开通...'
                        : isCurrentPlan
                        ? '当前生效方案'
                        : isLowerPlan
                        ? '已包含在当前权益中'
                        : `立即开通 ${plan.title}`}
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
                  <span>首批共创席位开放中，开通后自动同步刻名</span>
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
                <span>完整对比矩阵</span>
              </Link>
            </div>
          </div>
        </div>
      </div>
    </Modal>
  );
}
