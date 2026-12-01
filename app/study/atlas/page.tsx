'use client';

import React, { useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import katex from 'katex';
import 'katex/dist/katex.min.css';
import {
  ArrowLeft,
  ArrowRight,
  BookOpen,
  ChevronLeft,
  ChevronRight,
  Code2,
  GitBranch,
  Layers,
  Pause,
  Play,
  Search,
  Sparkles,
  X,
} from 'lucide-react';
import {
  ATLAS_DOMAINS,
  getAtlasDomain,
  getMilestoneById,
  type AtlasDomainId,
  type AtlasMilestone,
} from '@shared/data/atlas';
import AtlasMicroDiagram from '@shared/components/atlas/AtlasMicroDiagram';
import SiteFooter from '@shared/components/SiteFooter';

function FormulaBlock({ latex }: { latex: string }) {
  const html = useMemo(() => {
    try {
      return katex.renderToString(latex, { displayMode: true, throwOnError: false });
    } catch {
      return '';
    }
  }, [latex]);

  if (!html) {
    return (
      <pre className="p-3 rounded-xl bg-surface-muted text-xs font-mono text-content-primary overflow-x-auto">
        {latex}
      </pre>
    );
  }
  return (
    <div
      className="p-3 rounded-xl bg-black/[0.03] dark:bg-white/[0.04] border border-line-subtle overflow-x-auto text-content-primary"
      dangerouslySetInnerHTML={{ __html: html }}
    />
  );
}

export default function UnolgyAtlasPage() {
  const [domainId, setDomainId] = useState<AtlasDomainId>('ai');
  const [eraFilter, setEraFilter] = useState<string>('all');
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [hoveredId, setHoveredId] = useState<string | null>(null);
  const [selectedItem, setSelectedItem] = useState<AtlasMilestone | null>(null);

  // 年代纪录片播映状态
  const [isPlaying, setIsPlaying] = useState(false);
  const [playSpeed, setPlaySpeed] = useState<1 | 1.5 | 2>(1);
  const [focusIndex, setFocusIndex] = useState<number>(0);

  // 从 URL 读取 ?domain= 和 ?item=
  useEffect(() => {
    if (typeof window === 'undefined') return;
    const sp = new URLSearchParams(window.location.search);
    const d = sp.get('domain');
    if (d && ['ai', 'systems', 'distributed', 'security'].includes(d)) {
      setDomainId(d as AtlasDomainId);
    }
    const itemId = sp.get('item');
    if (itemId) {
      const found = getMilestoneById(itemId);
      if (found) {
        setDomainId(found.domain);
        setSelectedItem(found);
        setFocusIndex(found.index - 1);
      }
    }
  }, []);

  const currentDomain = useMemo(() => getAtlasDomain(domainId), [domainId]);

  const eraColorMap = useMemo(() => {
    const map = new Map<string, string>();
    for (const era of currentDomain.eras) {
      map.set(era.id, era.color);
    }
    return map;
  }, [currentDomain]);

  const eraLabelMap = useMemo(() => {
    const map = new Map<string, string>();
    for (const era of currentDomain.eras) {
      map.set(era.id, era.label);
    }
    return map;
  }, [currentDomain]);

  const visibleMilestones = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return currentDomain.milestones.filter((m) => {
      if (eraFilter !== 'all' && m.eraId !== eraFilter) return false;
      if (!q) return true;
      return (
        m.shortName.toLowerCase().includes(q) ||
        m.zhTitle.toLowerCase().includes(q) ||
        m.year.toLowerCase().includes(q) ||
        m.intuition.toLowerCase().includes(q)
      );
    });
  }, [currentDomain, eraFilter, searchQuery]);

  // 切换领域时重置筛选与播放索引
  const handleSelectDomain = (nextDomain: AtlasDomainId) => {
    setDomainId(nextDomain);
    setEraFilter('all');
    setSearchQuery('');
    setHoveredId(null);
    setIsPlaying(false);
    setFocusIndex(0);
  };

  // 自动播放定时推进
  useEffect(() => {
    if (!isPlaying || visibleMilestones.length === 0) return;
    const intervalMs = Math.round(1450 / playSpeed);
    const timer = window.setInterval(() => {
      setFocusIndex((prev) => {
        const next = prev + 1;
        if (next >= visibleMilestones.length) {
          setIsPlaying(false);
          return prev;
        }
        return next;
      });
    }, intervalMs);
    return () => window.clearInterval(timer);
  }, [isPlaying, playSpeed, visibleMilestones.length]);

  useEffect(() => {
    if (focusIndex >= visibleMilestones.length && visibleMilestones.length > 0) {
      setFocusIndex(0);
    }
  }, [visibleMilestones.length, focusIndex]);

  // ESC 关闭浮层 + 左右键切篇
  useEffect(() => {
    if (!selectedItem) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setSelectedItem(null);
      } else if (e.key === 'ArrowLeft') {
        const idx = currentDomain.milestones.findIndex((m) => m.id === selectedItem.id);
        if (idx > 0) setSelectedItem(currentDomain.milestones[idx - 1]);
      } else if (e.key === 'ArrowRight') {
        const idx = currentDomain.milestones.findIndex((m) => m.id === selectedItem.id);
        if (idx >= 0 && idx < currentDomain.milestones.length - 1) {
          setSelectedItem(currentDomain.milestones[idx + 1]);
        }
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [selectedItem, currentDomain]);

  // 血缘高亮关系
  const activeAnchorId = hoveredId ?? (isPlaying ? visibleMilestones[focusIndex]?.id ?? null : null);
  const activeAnchor = useMemo(
    () => (activeAnchorId ? getMilestoneById(activeAnchorId) ?? null : null),
    [activeAnchorId]
  );
  const upstreamSet = useMemo(() => new Set(activeAnchor?.upstreamIds ?? []), [activeAnchor]);
  const downstreamSet = useMemo(() => new Set(activeAnchor?.downstreamIds ?? []), [activeAnchor]);

  const focusedMilestone = visibleMilestones[focusIndex] ?? currentDomain.milestones[0];

  const handleAskHewei = (item: AtlasMilestone) => {
    const prompt = `请用通俗类比给我精讲「${item.shortName}（${item.zhTitle}，${item.year}）」，拆解它的核心直觉与演进位置，并出一道自测思考题考考我。`;
    window.dispatchEvent(
      new CustomEvent('toggle-ai-chat', {
        detail: { forceOpen: true, prompt },
      })
    );
  };

  const selectedIndexInDomain = selectedItem
    ? currentDomain.milestones.findIndex((m) => m.id === selectedItem.id)
    : -1;

  return (
    <div className="min-h-[calc(100vh-70px)] bg-transparent flex flex-col justify-between">
      <div className="max-w-[1440px] w-full mx-auto px-4 sm:px-6 lg:px-8 pt-5 pb-8 space-y-4">
        {/* 顶部策展标题栏 + 返回与跃迁航图直达 */}
        <div className="rounded-2xl bg-white/85 dark:bg-[#151921]/85 backdrop-blur-md border border-line-subtle shadow-sm px-5 py-4 sm:px-7">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="space-y-1 min-w-0">
              <div className="flex flex-wrap items-center gap-2">
                <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-surface-muted border border-line-subtle text-brand-primary text-[11px] font-mono font-semibold">
                  <span className="w-1.5 h-1.5 rounded-full bg-[#D4AD72]" />
                  <span>UNOLGY ATLAS · 四域典藏演进图鉴</span>
                </span>
                <span className="text-[11px] font-mono text-content-muted">
                  共收录 96 项关键技术里程碑 · 支持血缘连线与播映导览
                </span>
              </div>
              <h1 className="text-xl sm:text-2xl font-display font-bold text-content-primary tracking-tight">
                {currentDomain.title}
              </h1>
              <p className="text-xs sm:text-sm text-content-secondary max-w-4xl">
                {currentDomain.description}
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-2 shrink-0">
              <Link
                href="/study"
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-semibold bg-surface-muted text-content-primary border border-line-subtle hover:border-[#D4AD72]/50 transition"
              >
                <ArrowLeft className="w-3.5 h-3.5" />
                <span>返回课程书院</span>
              </Link>
              <Link
                href="/knowledge-graph?mode=roadmap"
                className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl text-xs font-semibold bg-brand-primary text-content-inverse hover:bg-brand-hover shadow-sm transition"
              >
                <GitBranch className="w-3.5 h-3.5" />
                <span>AI 时代跃迁航图</span>
              </Link>
            </div>
          </div>

          {/* 四域典藏 Tab 切换 */}
          <div className="mt-4 pt-3.5 border-t border-line-subtle flex flex-wrap items-center justify-between gap-3">
            <div className="flex flex-wrap items-center gap-2">
              {ATLAS_DOMAINS.map((dom) => {
                const active = dom.id === domainId;
                return (
                  <button
                    key={dom.id}
                    type="button"
                    onClick={() => handleSelectDomain(dom.id)}
                    className={`inline-flex items-center gap-2 px-3.5 py-2 rounded-xl text-xs font-semibold border transition-all ${
                      active
                        ? 'bg-brand-primary text-content-inverse border-transparent shadow-sm'
                        : 'bg-surface-muted/80 text-content-secondary border-line-subtle hover:bg-brand-soft hover:text-content-primary'
                    }`}
                  >
                    <span>{dom.icon}</span>
                    <span>
                      {dom.id === 'ai'
                        ? '人工智能演进'
                        : dom.id === 'systems'
                        ? '计算机系统'
                        : dom.id === 'distributed'
                        ? '分布式架构'
                        : '密码与网络安全'}
                    </span>
                    <span
                      className={`px-1.5 py-0.5 rounded-md font-mono text-[10px] tabular-nums ${
                        active
                          ? 'bg-white/20 text-white'
                          : 'bg-surface-raised text-content-muted'
                      }`}
                    >
                      {dom.milestones.length}
                    </span>
                  </button>
                );
              })}
            </div>

            {/* 关键词检索 */}
            <div className="relative w-full sm:w-64">
              <div className="flex items-center px-3 py-1.5 rounded-xl bg-surface-muted border border-line-subtle focus-within:border-[#D4AD72]">
                <Search className="w-3.5 h-3.5 text-content-muted mr-2 shrink-0" />
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="筛选里程碑、年份或关键词..."
                  className="w-full bg-transparent text-xs text-content-primary placeholder:text-content-muted focus:outline-none"
                />
                {searchQuery && (
                  <button
                    type="button"
                    onClick={() => setSearchQuery('')}
                    className="text-content-muted hover:text-content-primary ml-1"
                    aria-label="清除搜索"
                  >
                    <X className="w-3 h-3" />
                  </button>
                )}
              </div>
            </div>
          </div>

          {/* 时代过滤胶囊 + 血缘交互图例 */}
          <div className="mt-3 flex flex-wrap items-center justify-between gap-2">
            <div className="flex flex-wrap items-center gap-1.5">
              <button
                type="button"
                onClick={() => setEraFilter('all')}
                className={`px-2.5 py-1 rounded-lg text-[11px] font-semibold transition border ${
                  eraFilter === 'all'
                    ? 'bg-[#D4AD72]/20 text-content-primary border-[#D4AD72]/60'
                    : 'bg-surface-muted/60 text-content-muted border-transparent hover:text-content-primary'
                }`}
              >
                全部时代 ({currentDomain.milestones.length})
              </button>
              {currentDomain.eras.map((era) => {
                const active = eraFilter === era.id;
                return (
                  <button
                    key={era.id}
                    type="button"
                    onClick={() => setEraFilter(active ? 'all' : era.id)}
                    className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-[11px] font-medium border transition ${
                      active
                        ? 'bg-surface-raised text-content-primary border-[#D4AD72]/70 shadow-xs'
                        : 'bg-surface-muted/50 text-content-secondary border-line-subtle hover:bg-surface-muted'
                    }`}
                  >
                    <span
                      className="w-2 h-2 rounded-full shrink-0"
                      style={{ backgroundColor: era.color }}
                    />
                    <span>{era.label}</span>
                    <span className="text-[10px] font-mono text-content-muted">{era.years}</span>
                  </button>
                );
              })}
            </div>

            <div className="flex items-center gap-3 text-[11px] text-content-muted">
              <span className="inline-flex items-center gap-1">
                <span className="w-2.5 h-2.5 rounded border-2 border-sky-500 inline-block" />
                悬停显示上游奠基
              </span>
              <span className="inline-flex items-center gap-1">
                <span className="w-2.5 h-2.5 rounded border-2 border-[#D4AD72] inline-block" />
                衍生演进后继
              </span>
            </div>
          </div>
        </div>

        {/* 6 列瑞士印刷风 / 墨砚工程蓝图典藏矩阵 */}
        <div className="rounded-3xl p-4 sm:p-6 border border-line-subtle shadow-sm bg-[#FAF7F0]/90 dark:bg-[#111622]/85 backdrop-blur-md">
          <div className="flex flex-wrap items-center justify-between gap-2 pb-3 mb-4 border-b border-black/10 dark:border-white/10">
            <div className="flex items-center gap-2 text-[11px] font-mono tracking-wider text-content-muted uppercase">
              <span>{currentDomain.subtitle}</span>
            </div>
            <div className="text-[11px] font-mono text-content-muted tabular-nums">
              显示 {visibleMilestones.length} / {currentDomain.milestones.length} · 点击任意卡片展开双页精读
            </div>
          </div>

          {visibleMilestones.length === 0 ? (
            <div className="py-16 text-center text-sm text-content-muted">
              未匹配到相关里程碑，试试清空筛选条件或更换关键词。
            </div>
          ) : (
            <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-2.5 sm:gap-3">
              {visibleMilestones.map((item, idx) => {
                const eraColor = eraColorMap.get(item.eraId) || currentDomain.accent;
                const isAnchor = activeAnchor?.id === item.id;
                const isUp = upstreamSet.has(item.id);
                const isDown = downstreamSet.has(item.id);
                const isDimmed = Boolean(activeAnchor && !isAnchor && !isUp && !isDown);

                return (
                  <button
                    key={item.id}
                    type="button"
                    onMouseEnter={() => setHoveredId(item.id)}
                    onMouseLeave={() => setHoveredId(null)}
                    onClick={() => {
                      setFocusIndex(idx);
                      setIsPlaying(false);
                      setSelectedItem(item);
                    }}
                    className={`group relative text-left rounded-xl p-3 border transition-all duration-200 flex flex-col justify-between min-h-[126px] ${
                      isAnchor
                        ? 'bg-white dark:bg-[#192234] border-[#1B3B6F] dark:border-[#D4AD72] shadow-lg -translate-y-0.5 ring-2 ring-[#D4AD72]/35'
                        : isUp
                        ? 'bg-sky-50/90 dark:bg-sky-950/45 border-sky-500 shadow-md -translate-y-0.5'
                        : isDown
                        ? 'bg-amber-50/90 dark:bg-amber-950/35 border-[#D4AD72] shadow-md -translate-y-0.5'
                        : isDimmed
                        ? 'opacity-40 bg-white/60 dark:bg-[#151C2A]/60 border-black/10 dark:border-white/10'
                        : 'bg-white/95 dark:bg-[#151C2A]/90 border-black/10 dark:border-white/10 hover:border-[#D4AD72]/70 hover:-translate-y-0.5 hover:shadow-md'
                    }`}
                  >
                    {/* 顶部：序号角标 + 年份 */}
                    <div className="flex items-center justify-between gap-1.5 w-full">
                      <span
                        className="inline-flex items-center justify-center px-1.5 py-0.5 rounded text-[10px] font-mono font-bold text-white tabular-nums"
                        style={{ backgroundColor: eraColor }}
                      >
                        {String(item.index).padStart(2, '0')}
                      </span>
                      <div className="flex items-center gap-1 min-w-0">
                        {isUp && (
                          <span className="px-1 py-0.5 rounded bg-sky-500/15 text-sky-700 dark:text-sky-300 text-[9px] font-bold">
                            上游
                          </span>
                        )}
                        {isDown && (
                          <span className="px-1 py-0.5 rounded bg-[#D4AD72]/25 text-[#9A7234] dark:text-[#E8CA96] text-[9px] font-bold">
                            衍生
                          </span>
                        )}
                        <span className="text-[10px] font-mono text-content-muted tabular-nums truncate">
                          {item.year}
                        </span>
                      </div>
                    </div>

                    {/* 中下：标题与微图 */}
                    <div className="mt-2 flex items-end justify-between gap-1.5">
                      <div className="min-w-0 flex-1">
                        <div className="text-[13px] font-bold text-content-primary leading-tight truncate group-hover:text-brand-primary dark:group-hover:text-[#D4AD72] transition-colors">
                          {item.shortName}
                        </div>
                        <div className="text-[11px] text-content-secondary leading-snug line-clamp-2 mt-0.5">
                          {item.zhTitle}
                        </div>
                      </div>
                      <div className="w-12 h-9 shrink-0 text-content-secondary">
                        <AtlasMicroDiagram
                          kind={item.diagram}
                          accent={eraColor}
                          active={isAnchor}
                          size="card"
                          className="w-full h-full"
                        />
                      </div>
                    </div>
                  </button>
                );
              })}
            </div>
          )}

          {/* 底部年代纪录片演进播映控制台 */}
          {visibleMilestones.length > 0 && focusedMilestone && (
            <div className="mt-5 pt-4 border-t border-black/10 dark:border-white/10 flex flex-col lg:flex-row lg:items-center justify-between gap-3">
              <div className="flex items-center gap-2 shrink-0">
                <button
                  type="button"
                  onClick={() =>
                    setFocusIndex((i) => (i - 1 + visibleMilestones.length) % visibleMilestones.length)
                  }
                  className="p-2 rounded-xl bg-surface-raised border border-line-subtle text-content-secondary hover:text-content-primary transition"
                  aria-label="上一里程碑"
                >
                  <ChevronLeft className="w-4 h-4" />
                </button>
                <button
                  type="button"
                  onClick={() => setIsPlaying((p) => !p)}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-brand-primary text-content-inverse text-xs font-semibold hover:bg-brand-hover shadow-sm transition"
                >
                  {isPlaying ? <Pause className="w-3.5 h-3.5" /> : <Play className="w-3.5 h-3.5" />}
                  <span>{isPlaying ? '暂停演进' : '播放年代演进'}</span>
                </button>
                <button
                  type="button"
                  onClick={() => setFocusIndex((i) => (i + 1) % visibleMilestones.length)}
                  className="p-2 rounded-xl bg-surface-raised border border-line-subtle text-content-secondary hover:text-content-primary transition"
                  aria-label="下一里程碑"
                >
                  <ChevronRight className="w-4 h-4" />
                </button>
                <button
                  type="button"
                  onClick={() =>
                    setPlaySpeed((s) => (s === 1 ? 1.5 : s === 1.5 ? 2 : 1))
                  }
                  className="px-2.5 py-2 rounded-xl bg-surface-raised border border-line-subtle text-[11px] font-mono font-bold text-content-primary hover:border-[#D4AD72]"
                >
                  {playSpeed}x
                </button>
              </div>

              <div className="flex-1 min-w-0 flex flex-col sm:flex-row sm:items-center gap-2.5 bg-white/75 dark:bg-[#171E2E]/85 px-3.5 py-2 rounded-xl border border-line-subtle">
                <span className="inline-flex items-center gap-1.5 text-[11px] font-mono font-bold text-brand-primary shrink-0">
                  <span className="px-1.5 py-0.5 rounded bg-brand-soft">
                    #{String(focusedMilestone.index).padStart(2, '0')} · {focusedMilestone.year}
                  </span>
                  <span>{focusedMilestone.shortName}</span>
                </span>
                <p className="text-xs text-content-secondary truncate flex-1">
                  {focusedMilestone.intuition}
                </p>
                <button
                  type="button"
                  onClick={() => {
                    setIsPlaying(false);
                    setSelectedItem(focusedMilestone);
                  }}
                  className="text-[11px] font-semibold text-brand-primary hover:underline shrink-0"
                >
                  展开精读 →
                </button>
              </div>
            </div>
          )}
        </div>
      </div>

      {/* 点击卡片弹出的「双页精读浮层」 */}
      {selectedItem && (
        <div
          className="fixed inset-0 z-[1300] flex items-center justify-center p-3 sm:p-6 bg-black/55 backdrop-blur-sm"
          onClick={() => setSelectedItem(null)}
        >
          <div
            role="dialog"
            aria-modal="true"
            aria-label={`${selectedItem.shortName} 双页精读`}
            className="relative w-full max-w-4xl max-h-[90vh] overflow-y-auto rounded-3xl bg-[#FAF7F0] dark:bg-[#131926] border border-[#D4AD72]/40 shadow-2xl p-5 sm:p-7"
            onClick={(e) => e.stopPropagation()}
          >
            {/* 顶部条 */}
            <div className="flex items-center justify-between gap-3 pb-4 border-b border-black/10 dark:border-white/10">
              <div className="flex flex-wrap items-center gap-2 min-w-0">
                <span
                  className="px-2 py-0.5 rounded-md text-xs font-mono font-bold text-white"
                  style={{
                    backgroundColor: eraColorMap.get(selectedItem.eraId) || currentDomain.accent,
                  }}
                >
                  #{String(selectedItem.index).padStart(2, '0')} · {selectedItem.year}
                </span>
                <span className="text-xs font-medium text-content-muted">
                  {eraLabelMap.get(selectedItem.eraId) || currentDomain.title}
                </span>
                <h2 className="text-lg sm:text-xl font-display font-bold text-content-primary truncate">
                  {selectedItem.shortName} — {selectedItem.zhTitle}
                </h2>
              </div>
              <button
                type="button"
                onClick={() => setSelectedItem(null)}
                className="p-2 rounded-xl bg-surface-muted text-content-secondary hover:text-content-primary transition shrink-0"
                aria-label="关闭精读弹窗"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {/* 双页正文 */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6 py-5">
              {/* 左页：动态放大微图 + 一句话核心直觉 + 公式 */}
              <div className="space-y-4 md:pr-4 md:border-r md:border-black/10 md:dark:border-white/10">
                <div className="rounded-2xl bg-white/85 dark:bg-[#192234] border border-line-subtle p-5 flex items-center justify-center">
                  <div className="w-48 h-32 text-content-primary">
                    <AtlasMicroDiagram
                      kind={selectedItem.diagram}
                      accent={eraColorMap.get(selectedItem.eraId) || currentDomain.accent}
                      active
                      size="detail"
                      className="w-full h-full"
                    />
                  </div>
                </div>

                <div className="space-y-1.5">
                  <div className="text-xs font-mono font-semibold text-[#9A7234] dark:text-[#D4AD72] uppercase tracking-wider">
                    一句话核心直觉
                  </div>
                  <p className="text-sm text-content-primary leading-relaxed font-medium">
                    {selectedItem.intuition}
                  </p>
                </div>

                {selectedItem.formula && (
                  <div className="space-y-1.5">
                    <div className="text-xs font-mono font-semibold text-content-muted uppercase tracking-wider">
                      核心数学表达
                    </div>
                    <FormulaBlock latex={selectedItem.formula} />
                  </div>
                )}

                {selectedItem.easterEgg && (
                  <div className="rounded-xl p-3 bg-[#D4AD72]/15 border border-[#D4AD72]/40 text-xs text-content-primary leading-relaxed">
                    ✨ {selectedItem.easterEgg}
                  </div>
                )}
              </div>

              {/* 右页：三大突破 + 血缘胶囊 + 站内课程 & 禾硙流式讲解 */}
              <div className="space-y-4 flex flex-col justify-between">
                <div className="space-y-4">
                  <div className="space-y-2">
                    <div className="text-xs font-mono font-semibold text-content-muted uppercase tracking-wider flex items-center gap-1.5">
                      <Layers className="w-3.5 h-3.5 text-[#D4AD72]" />
                      <span>关键技术突破</span>
                    </div>
                    <ul className="space-y-2">
                      {selectedItem.breakthroughs.map((bp, i) => (
                        <li
                          key={i}
                          className="text-xs sm:text-sm text-content-secondary leading-relaxed flex items-start gap-2 bg-white/70 dark:bg-white/[0.04] px-3 py-2 rounded-xl border border-line-subtle"
                        >
                          <span className="font-mono font-bold text-brand-primary shrink-0">
                            0{i + 1}
                          </span>
                          <span>{bp}</span>
                        </li>
                      ))}
                    </ul>
                  </div>

                  {/* 上游 / 下游血缘跳转 */}
                  {(selectedItem.upstreamIds.length > 0 || selectedItem.downstreamIds.length > 0) && (
                    <div className="space-y-2">
                      <div className="text-xs font-mono font-semibold text-content-muted uppercase tracking-wider">
                        演进血缘脉络
                      </div>
                      <div className="flex flex-wrap gap-1.5">
                        {selectedItem.upstreamIds.map((uid) => {
                          const up = getMilestoneById(uid);
                          if (!up) return null;
                          return (
                            <button
                              key={uid}
                              type="button"
                              onClick={() => setSelectedItem(up)}
                              className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-[11px] font-medium bg-sky-500/15 text-sky-700 dark:text-sky-300 border border-sky-500/30 hover:bg-sky-500/20 transition"
                            >
                              <ArrowLeft className="w-3 h-3" />
                              <span>{up.shortName}</span>
                            </button>
                          );
                        })}
                        {selectedItem.downstreamIds.map((did) => {
                          const down = getMilestoneById(did);
                          if (!down) return null;
                          return (
                            <button
                              key={did}
                              type="button"
                              onClick={() => setSelectedItem(down)}
                              className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-[11px] font-medium bg-[#D4AD72]/15 text-[#9A7234] dark:text-[#E8CA96] border border-[#D4AD72]/40 hover:bg-[#D4AD72]/25 transition"
                            >
                              <span>{down.shortName}</span>
                              <ArrowRight className="w-3 h-3" />
                            </button>
                          );
                        })}
                      </div>
                    </div>
                  )}
                </div>

                {/* 联动行动按钮 */}
                <div className="pt-3 border-t border-black/10 dark:border-white/10 space-y-2.5">
                  <Link
                    href={selectedItem.studyHref}
                    className="w-full py-2.5 px-4 rounded-xl text-xs sm:text-sm font-bold text-content-inverse bg-brand-primary hover:bg-brand-hover shadow-sm transition flex items-center justify-center gap-2"
                  >
                    <BookOpen className="w-4 h-4" />
                    <span>直达站内关联课程双页讲义</span>
                  </Link>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                    <button
                      type="button"
                      onClick={() => handleAskHewei(selectedItem)}
                      className="py-2.5 px-3 rounded-xl text-xs font-bold text-[#9A7234] dark:text-[#E8CA96] bg-[#D4AD72]/20 hover:bg-[#D4AD72]/30 border border-[#D4AD72]/45 transition flex items-center justify-center gap-1.5"
                    >
                      <Sparkles className="w-3.5 h-3.5" />
                      <span>唤起禾硙流式精讲</span>
                    </button>
                    <Link
                      href={
                        selectedItem.visualizerId
                          ? `/code/editor?algo=${encodeURIComponent(selectedItem.visualizerId)}`
                          : '/code/editor'
                      }
                      className="py-2.5 px-3 rounded-xl text-xs font-bold text-content-primary bg-surface-muted hover:bg-brand-soft border border-line-subtle transition flex items-center justify-center gap-1.5"
                    >
                      <Code2 className="w-3.5 h-3.5" />
                      <span>
                        {selectedItem.visualizerId ? '打开 3D 算法演示' : '前往代码工坊实验'}
                      </span>
                    </Link>
                  </div>
                </div>
              </div>
            </div>

            {/* 底部前后篇切换 */}
            <div className="pt-3 border-t border-black/10 dark:border-white/10 flex items-center justify-between text-xs">
              <button
                type="button"
                disabled={selectedIndexInDomain <= 0}
                onClick={() => {
                  if (selectedIndexInDomain > 0) {
                    setSelectedItem(currentDomain.milestones[selectedIndexInDomain - 1]);
                  }
                }}
                className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-surface-muted text-content-secondary disabled:opacity-35 hover:text-content-primary transition"
              >
                <ChevronLeft className="w-3.5 h-3.5" />
                <span>上一里程碑</span>
              </button>
              <span className="font-mono text-content-muted">
                {selectedItem.index} / {currentDomain.milestones.length}
              </span>
              <button
                type="button"
                disabled={
                  selectedIndexInDomain < 0 ||
                  selectedIndexInDomain >= currentDomain.milestones.length - 1
                }
                onClick={() => {
                  if (
                    selectedIndexInDomain >= 0 &&
                    selectedIndexInDomain < currentDomain.milestones.length - 1
                  ) {
                    setSelectedItem(currentDomain.milestones[selectedIndexInDomain + 1]);
                  }
                }}
                className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-surface-muted text-content-secondary disabled:opacity-35 hover:text-content-primary transition"
              >
                <span>下一里程碑</span>
                <ChevronRight className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>
        </div>
      )}

      <SiteFooter className="!py-2.5" />
    </div>
  );
}
