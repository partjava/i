'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import {
  ArrowRight,
  Award,
  BookOpen,
  Bot,
  Check,
  Crown,
  Database,
  FileCode2,
  GraduationCap,
  ShieldCheck,
  Sparkles,
  Trophy,
  Users,
  X,
} from 'lucide-react';
import { message } from 'antd';
import { useAuth } from '@shared/hooks/useAuth';
import { useUser } from '@shared/providers/UserProvider';
import MistGlassSpotlight from '../_shared/components/effects/MistGlassSpotlight';
import SiteFooter from '@shared/components/SiteFooter';
import { listPdfBooks } from '../study/library/api';
import {
  getEffectiveVipLevel,
  getPdfBookLimit,
  getVipTierLabel,
  VIP_COMPARISON_MATRIX,
  VIP_PLANS,
} from '@shared/lib/vip-tiers';

interface FounderItem {
  id: number;
  displayName: string;
  username: string;
}

export default function VipCenterPage() {
  const { data: session } = useAuth();
  const { user, refreshUser } = useUser();
  const [activatingLevel, setActivatingLevel] = useState<number | null>(null);
  const [personalPdfCount, setPersonalPdfCount] = useState<number | null>(null);
  const [founders, setFounders] = useState<FounderItem[]>([]);

  const effectiveLevel = getEffectiveVipLevel(user);
  const pdfLimit = getPdfBookLimit(effectiveLevel);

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

  const handleActivate = async (level: number) => {
    if (!session?.user) {
      message.info('请先登录后再开通会员');
      window.location.href = '/auth/login?callbackUrl=/vip';
      return;
    }
    setActivatingLevel(level);
    try {
      const res = await fetch('/api/user/activate-vip', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ level }),
      });
      const json = await res.json();
      const payload = json?.data ?? json;
      if (res.ok && (payload?.success || json?.success)) {
        message.success(payload?.message || '恭喜，会员权益已激活！');
        await refreshUser();
      } else {
        message.error(json?.message || json?.error || '开通失败，请稍后重试');
      }
    } catch {
      message.error('网络请求失败，请稍后再试');
    } finally {
      setActivatingLevel(null);
    }
  };

  const expireLabel =
    effectiveLevel === 3
      ? '永久有效'
      : user?.vipExpireTime
      ? `有效期至 ${new Date(user.vipExpireTime).toLocaleDateString('zh-CN')}`
      : effectiveLevel > 0
      ? '已生效'
      : '未开通付费方案';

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
  ];

  return (
    <div className="min-h-[calc(100vh-70px)] bg-transparent text-content-primary flex flex-col pt-4">
      <div className="flex-1 w-full max-w-[1360px] mx-auto px-4 sm:px-6 lg:px-8 pb-8 space-y-6">
        {/* 顶部尊享总览卡（素笺 × 墨砚鎏金） */}
        <MistGlassSpotlight variant="header" className="rounded-3xl p-6 sm:p-8 shadow-sm">
          <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-6">
            <div className="space-y-2.5 max-w-2xl">
              <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-[#0F1D33] text-[#E8CA96] text-xs font-mono font-semibold">
                <Crown className="w-3.5 h-3.5" />
                <span>PARTJAVA · 三阶真实权益体系</span>
              </div>
              <h1 className="text-2xl sm:text-4xl font-display font-bold tracking-tight text-content-primary">
                禾硙会员中心
              </h1>
              <p className="text-sm sm:text-base text-content-secondary leading-relaxed">
                每一项权益均由后端真实校验并与对应工作台直接联动：覆盖私人 PDF 图书库容量、AI Agent 深度检索轨迹、学习数据导出、笔记一键克隆、星图自主出题及零代码翻书建课。
              </p>
            </div>

            <div className="rounded-2xl bg-[#0F1D33] text-[#F7F4EE] border border-[#D4AD72]/40 p-5 w-full lg:w-auto lg:min-w-[330px] shadow-lg space-y-3">
              <div className="flex items-center justify-between gap-3">
                <span className="text-xs text-slate-300">当前账户状态</span>
                <span className="px-2.5 py-0.5 rounded-full text-xs font-semibold bg-[#D4AD72]/20 text-[#E8CA96] border border-[#D4AD72]/40">
                  {getVipTierLabel(effectiveLevel)}
                </span>
              </div>
              <div className="text-lg font-bold flex items-center gap-2">
                <ShieldCheck className="w-5 h-5 text-[#D4AD72] shrink-0" />
                <span>{session?.user ? user?.name || session.user.name || '已登录学员' : '访客浏览模式'}</span>
              </div>
              <div className="text-xs text-slate-300 flex items-center justify-between border-t border-white/10 pt-2.5">
                <span>有效期状态</span>
                <span className="font-mono text-[#E8CA96]">{expireLabel}</span>
              </div>
              <div className="text-xs text-slate-300 flex items-center justify-between">
                <span>私人 PDF 书架额度</span>
                <span className="font-mono tabular-nums text-white">
                  {personalPdfCount !== null ? `${personalPdfCount} / ` : ''}
                  {pdfLimit === Infinity ? '不限量' : `${pdfLimit} 本`}
                </span>
              </div>
              {!session?.user && (
                <Link
                  href="/auth/login?callbackUrl=/vip"
                  className="mt-1 w-full inline-flex items-center justify-center gap-1.5 py-2 rounded-xl bg-[#D4AD72] text-[#0E1116] text-xs font-bold hover:bg-[#e2be84] transition-[background-color,transform] duration-150 active:scale-[0.97]"
                >
                  <span>登录后立即解锁对应方案</span>
                  <ArrowRight className="w-3.5 h-3.5" />
                </Link>
              )}
            </div>
          </div>
        </MistGlassSpotlight>

        {/* 三档方案选购 */}
        <section className="grid grid-cols-1 lg:grid-cols-3 gap-5">
          {VIP_PLANS.map((plan) => {
            const isCurrent = effectiveLevel === plan.level;
            const isLower = effectiveLevel > plan.level;
            const isCreator = plan.level === 3;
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
                      <div className="text-3xl font-black font-mono tabular-nums text-[#D4AD72]">
                        {plan.price}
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
                    onClick={() => void handleActivate(plan.level)}
                    disabled={activatingLevel !== null || isCurrent || isLower}
                    className={`w-full py-3 rounded-xl font-bold text-sm transition-[transform,opacity,background-color] duration-150 active:scale-[0.97] ${
                      isCurrent
                        ? 'bg-emerald-500/15 text-emerald-600 dark:text-emerald-300 border border-emerald-500/35 cursor-default'
                        : isLower
                        ? 'bg-surface-muted text-content-muted cursor-not-allowed'
                        : isCreator
                        ? 'bg-[#D4AD72] hover:bg-[#e2be84] text-[#0E1116] shadow-md'
                        : plan.level === 2
                        ? 'bg-[#1B3B6F] hover:bg-[#234987] text-white shadow-md'
                        : 'bg-[#0F1D33] hover:bg-[#1B3B6F] text-white dark:bg-white/12 dark:hover:bg-white/20'
                    }`}
                  >
                    {activatingLevel === plan.level
                      ? '正在激活权益...'
                      : isCurrent
                      ? '当前生效档位'
                      : isLower
                      ? '已超越该档位'
                      : `立即开通 ${plan.title}`}
                  </button>
                </div>
              </div>
            );
          })}
        </section>

        {/* 核心受控能力直达卡片 */}
        <section className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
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

        {/* 真实共创者荣誉墙 */}
        <section className="rounded-3xl bg-white/88 dark:bg-[#151921]/90 backdrop-blur-md border border-[#D4AD72]/30 p-6 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <Trophy className="w-5 h-5 text-[#D4AD72]" />
              <h2 className="text-base sm:text-lg font-bold text-content-primary">
                永久共创者真实荣誉墙
              </h2>
            </div>
            <span className="text-xs text-content-muted">
              仅展示数据库内实际生效的「永久共创 VIP」账号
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
                </div>
              ))}
            </div>
          ) : (
            <div className="rounded-2xl border border-dashed border-line-strong px-5 py-6 text-center text-xs sm:text-sm text-content-muted flex items-center justify-center gap-2">
              <Users className="w-4 h-4 text-[#D4AD72]" />
              <span>当前荣誉墙席位虚位以待，开通「永久共创 VIP」后将实时同步上墙</span>
            </div>
          )}
        </section>
      </div>

      <SiteFooter className="mt-auto" />
    </div>
  );
}
