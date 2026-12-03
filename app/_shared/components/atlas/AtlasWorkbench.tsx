'use client';

import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import Link from 'next/link';
import katex from 'katex';
import 'katex/dist/katex.min.css';
import {
  AlertTriangle,
  ArrowLeft,
  ArrowRight,
  BookOpen,
  Check,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Code2,
  Flame,
  GitBranch,
  Layers,
  LayoutGrid,
  Link2,
  Pause,
  Play,
  Search,
  Sparkles,
  StepBack,
  StepForward,
  X,
  Zap,
} from 'lucide-react';
import {
  ATLAS_DOMAINS,
  getAtlasDomain,
  getCrossDomainMilestones,
  getMilestoneById,
  getMilestoneSpec,
  type AtlasDomainId,
  type AtlasMilestone,
} from '@shared/data/atlas';
import AtlasLiveLab, {
  AtlasCardLabTile,
  setAtlasCardClockPaused,
} from '@shared/components/atlas/AtlasLiveLab';
import type { MasteryStatus } from '@shared/lib/global-knowledge-graph';
import {
  DEFAULT_MASTERY_SEED,
  fetchRemoteMastery,
  loadLocalMastery,
  saveLocalMastery,
  syncMasteryStatus,
} from '@shared/lib/knowledge-mastery';
import SiteFooter from '@shared/components/SiteFooter';
import { DomainIcon } from '@shared/components/DomainIcon';
import MistGlassSpotlight from '@shared/components/effects/MistGlassSpotlight';

function FormulaBlock({
  latex,
  compact = false,
}: {
  latex: string;
  compact?: boolean;
}) {
  const html = useMemo(() => {
    try {
      return katex.renderToString(latex, {
        displayMode: true,
        throwOnError: false,
      });
    } catch {
      return '';
    }
  }, [latex]);

  if (!html) {
    return (
      <pre className="p-2.5 rounded-xl bg-surface-muted text-xs font-mono text-content-primary overflow-x-auto">
        {latex}
      </pre>
    );
  }
  return (
    <div
      className={`${
        compact ? 'px-2.5 py-1.5 text-xs' : 'px-3 py-2 text-sm'
      } rounded-xl bg-white/85 dark:bg-white/[0.04] border border-line-subtle overflow-x-auto text-content-primary`}
      dangerouslySetInnerHTML={{ __html: html }}
    />
  );
}

interface LineageArc {
  id: string;
  kind: 'upstream' | 'downstream';
  d: string;
  stroke: string;
}

export interface AtlasWorkbenchProps {
  embedded?: boolean;
  initialDomain?: AtlasDomainId;
  initialItemId?: string | null;
  externalJumpSeq?: number;
  onSwitchToRoadmap?: () => void;
}

export default function AtlasWorkbench({
  embedded = false,
  initialDomain,
  initialItemId = null,
  externalJumpSeq = 0,
}: AtlasWorkbenchProps) {
  const [domainId, setDomainId] = useState<AtlasDomainId>(initialDomain ?? 'ai');
  const [eraFilter, setEraFilter] = useState<string>('all');
  const [masteryFilter, setMasteryFilter] = useState<'all' | 'unread' | 'mastered'>('all');
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [hoveredId, setHoveredId] = useState<string | null>(null);
  const [selectedItem, setSelectedItem] = useState<AtlasMilestone | null>(null);
  const [diffPartnerId, setDiffPartnerId] = useState<string | null>(null);
  const [diffOpen, setDiffOpen] = useState<boolean>(false);
  const [gridDensity, setGridDensity] = useState<'6col' | '9col'>('6col');
  const [isDark, setIsDark] = useState(false);

  // 精读掌握度持久化状态（atlas_<id>）
  const [masteryMap, setMasteryMap] = useState<Record<string, MasteryStatus>>(
    DEFAULT_MASTERY_SEED
  );

  // 弹窗内可交互单步算法推演状态
  const [labAutoPlay, setLabAutoPlay] = useState<boolean>(true);
  const [labProgress, setLabProgress] = useState<number>(0);

  // 年代纪录片播映状态
  const [isPlaying, setIsPlaying] = useState(false);
  const [playSpeed, setPlaySpeed] = useState<1 | 1.5 | 2>(1);
  const [focusIndex, setFocusIndex] = useState<number>(0);

  // 跨卡片发光贝塞尔血缘连线测量 refs
  const gridRef = useRef<HTMLDivElement>(null);
  const cardRefs = useRef<Map<string, HTMLButtonElement>>(new Map());
  const [lineageArcs, setLineageArcs] = useState<LineageArc[]>([]);

  // 监听深浅色模式
  useEffect(() => {
    const syncTheme = () => {
      setIsDark(document.body.classList.contains('dark'));
    };
    syncTheme();
    const obs = new MutationObserver(syncTheme);
    obs.observe(document.body, { attributes: true, attributeFilter: ['class'] });
    return () => obs.disconnect();
  }, []);

  // 初始化本地 + 服务端精读掌握状态
  useEffect(() => {
    setMasteryMap(loadLocalMastery());
    fetchRemoteMastery().then((remote) => {
      if (remote) {
        setMasteryMap((prev) => {
          const merged = { ...prev, ...remote };
          saveLocalMastery(merged);
          return merged;
        });
      }
    });
  }, []);

  const handleToggleAtlasMastered = useCallback(
    (milestoneId: string) => {
      const key = `atlas_${milestoneId}`;
      const next: MasteryStatus =
        masteryMap[key] === 'mastered' ? 'locked' : 'mastered';
      setMasteryMap((prev) => {
        const updated = { ...prev, [key]: next };
        saveLocalMastery(updated);
        return updated;
      });
      syncMasteryStatus(key, next);
    },
    [masteryMap]
  );

  // 从 URL 读取 ?domain= 和 ?item=（仅独立页面模式或初始化时）
  useEffect(() => {
    if (embedded || typeof window === 'undefined') return;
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
  }, [embedded]);

  // 响应外部跨视图精确跳转（如从知识星系节点 / 跃迁航图直达具体算法拆解浮层）
  useEffect(() => {
    if (!externalJumpSeq) return;
    if (initialItemId) {
      const found = getMilestoneById(initialItemId);
      if (found) {
        setDomainId(found.domain);
        setEraFilter('all');
        setMasteryFilter('all');
        setSearchQuery('');
        setIsPlaying(false);
        setSelectedItem(found);
        setFocusIndex(found.index - 1);
        return;
      }
    }
    if (initialDomain) {
      setDomainId(initialDomain);
      setEraFilter('all');
      setMasteryFilter('all');
      setSearchQuery('');
      setIsPlaying(false);
      setFocusIndex(0);
    }
  }, [externalJumpSeq, initialDomain, initialItemId]);

  // 弹窗打开时暂停后台网格动画时钟并重置弹窗状态
  useEffect(() => {
    setAtlasCardClockPaused(Boolean(selectedItem));
    if (!selectedItem) {
      setDiffOpen(false);
      setDiffPartnerId(null);
      return;
    }
    setLabProgress(0);
    setLabAutoPlay(true);
    setDiffOpen(false);
    const defaultPartner =
      selectedItem.upstreamIds[0] ||
      selectedItem.downstreamIds[0] ||
      getCrossDomainMilestones(selectedItem.id)[0]?.id ||
      null;
    setDiffPartnerId(defaultPartner);
  }, [selectedItem]);

  // 弹窗打开时驱动高清实验室时钟
  useEffect(() => {
    if (!selectedItem || !labAutoPlay) return;
    let rafId = 0;
    let lastTs = performance.now();
    const loop = (ts: number) => {
      const dt = Math.min(0.1, (ts - lastTs) / 1000);
      lastTs = ts;
      setLabProgress((prev) => (prev + dt * 0.58) % 4);
      rafId = window.requestAnimationFrame(loop);
    };
    rafId = window.requestAnimationFrame(loop);
    return () => window.cancelAnimationFrame(rafId);
  }, [selectedItem, labAutoPlay]);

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

  const domainMasteredCount = useMemo(
    () =>
      currentDomain.milestones.filter(
        (m) => masteryMap[`atlas_${m.id}`] === 'mastered'
      ).length,
    [currentDomain.milestones, masteryMap]
  );

  const visibleMilestones = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return currentDomain.milestones.filter((m) => {
      if (eraFilter !== 'all' && m.eraId !== eraFilter) return false;
      const isMastered = masteryMap[`atlas_${m.id}`] === 'mastered';
      if (masteryFilter === 'mastered' && !isMastered) return false;
      if (masteryFilter === 'unread' && isMastered) return false;
      if (!q) return true;
      const spec = getMilestoneSpec(m);
      return (
        m.shortName.toLowerCase().includes(q) ||
        m.zhTitle.toLowerCase().includes(q) ||
        m.year.toLowerCase().includes(q) ||
        m.intuition.toLowerCase().includes(q) ||
        spec.tag.toLowerCase().includes(q)
      );
    });
  }, [currentDomain, eraFilter, masteryFilter, masteryMap, searchQuery]);

  const handleSelectDomain = (nextDomain: AtlasDomainId) => {
    setDomainId(nextDomain);
    setEraFilter('all');
    setMasteryFilter('all');
    setSearchQuery('');
    setHoveredId(null);
    setIsPlaying(false);
    setFocusIndex(0);
  };

  // 年代自动播映推进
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

  // ESC 关闭浮层 + 左右方向键切篇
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
  const activeAnchorId =
    hoveredId ?? (isPlaying ? visibleMilestones[focusIndex]?.id ?? null : null);
  const activeAnchor = useMemo(
    () => (activeAnchorId ? getMilestoneById(activeAnchorId) ?? null : null),
    [activeAnchorId]
  );
  const upstreamSet = useMemo(
    () => new Set(activeAnchor?.upstreamIds ?? []),
    [activeAnchor]
  );
  const downstreamSet = useMemo(
    () => new Set(activeAnchor?.downstreamIds ?? []),
    [activeAnchor]
  );

  // 计算跨卡片发光贝塞尔血缘曲线坐标
  useEffect(() => {
    const computeArcs = () => {
      if (!activeAnchor || !gridRef.current) {
        setLineageArcs([]);
        return;
      }
      const gridRect = gridRef.current.getBoundingClientRect();
      const anchorEl = cardRefs.current.get(activeAnchor.id);
      if (!anchorEl) {
        setLineageArcs([]);
        return;
      }
      const aRect = anchorEl.getBoundingClientRect();
      const ax = aRect.left - gridRect.left + aRect.width / 2;
      const ay = aRect.top - gridRect.top + aRect.height / 2;

      const buildCurve = (
        x1: number,
        y1: number,
        x2: number,
        y2: number,
        liftSign: number
      ) => {
        const dx = x2 - x1;
        const dy = y2 - y1;
        const dist = Math.hypot(dx, dy) || 1;
        const lift = Math.min(72, Math.max(22, dist * 0.22)) * liftSign;
        const cx1 = x1 + dx * 0.35;
        const cy1 = y1 + dy * 0.15 + lift;
        const cx2 = x1 + dx * 0.65;
        const cy2 = y1 + dy * 0.85 + lift;
        return `M ${x1.toFixed(1)} ${y1.toFixed(1)} C ${cx1.toFixed(1)} ${cy1.toFixed(
          1
        )}, ${cx2.toFixed(1)} ${cy2.toFixed(1)}, ${x2.toFixed(1)} ${y2.toFixed(1)}`;
      };

      const nextArcs: LineageArc[] = [];
      for (const uid of activeAnchor.upstreamIds) {
        const uEl = cardRefs.current.get(uid);
        if (!uEl) continue;
        const r = uEl.getBoundingClientRect();
        const ux = r.left - gridRect.left + r.width / 2;
        const uy = r.top - gridRect.top + r.height / 2;
        nextArcs.push({
          id: `up-${uid}-${activeAnchor.id}`,
          kind: 'upstream',
          d: buildCurve(ux, uy, ax, ay, -1),
          stroke: '#0EA5E9',
        });
      }
      for (const did of activeAnchor.downstreamIds) {
        const dEl = cardRefs.current.get(did);
        if (!dEl) continue;
        const r = dEl.getBoundingClientRect();
        const dxp = r.left - gridRect.left + r.width / 2;
        const dyp = r.top - gridRect.top + r.height / 2;
        nextArcs.push({
          id: `down-${activeAnchor.id}-${did}`,
          kind: 'downstream',
          d: buildCurve(ax, ay, dxp, dyp, 1),
          stroke: '#D4AD72',
        });
      }
      setLineageArcs(nextArcs);
    };

    const raf = window.requestAnimationFrame(computeArcs);
    window.addEventListener('resize', computeArcs);
    return () => {
      window.cancelAnimationFrame(raf);
      window.removeEventListener('resize', computeArcs);
    };
  }, [activeAnchor, visibleMilestones, gridDensity]);

  const focusedMilestone = visibleMilestones[focusIndex] ?? currentDomain.milestones[0];

  const handleAskHewei = (item: AtlasMilestone) => {
    const prompt = `请结合状态转移步骤给我深入精讲「${item.shortName}（${item.zhTitle}，${item.year}）」，剖析它的核心机制、工程权衡与常见误区，并出一道自测思考题考考我。`;
    window.dispatchEvent(
      new CustomEvent('toggle-ai-chat', {
        detail: { forceOpen: true, prompt },
      })
    );
  };

  const selectedIndexInDomain = selectedItem
    ? currentDomain.milestones.findIndex((m) => m.id === selectedItem.id)
    : -1;

  const selectedSpec = useMemo(
    () => (selectedItem ? getMilestoneSpec(selectedItem) : null),
    [selectedItem]
  );

  const selectedCrossLinks = useMemo(
    () => (selectedItem ? getCrossDomainMilestones(selectedItem.id) : []),
    [selectedItem]
  );

  const diffCandidates = useMemo(() => {
    if (!selectedItem) return [];
    const seen = new Set<string>();
    const list: AtlasMilestone[] = [];
    for (const id of [...selectedItem.upstreamIds, ...selectedItem.downstreamIds]) {
      const m = getMilestoneById(id);
      if (m && m.id !== selectedItem.id && !seen.has(m.id)) {
        seen.add(m.id);
        list.push(m);
      }
    }
    for (const m of selectedCrossLinks) {
      if (!seen.has(m.id)) {
        seen.add(m.id);
        list.push(m);
      }
    }
    return list;
  }, [selectedItem, selectedCrossLinks]);

  const diffPartner = useMemo(() => {
    if (!diffPartnerId) return diffCandidates[0] || null;
    return getMilestoneById(diffPartnerId) || diffCandidates[0] || null;
  }, [diffPartnerId, diffCandidates]);

  const diffPartnerSpec = useMemo(
    () => (diffPartner ? getMilestoneSpec(diffPartner) : null),
    [diffPartner]
  );

  const activeLabStepIdx = Math.min(3, Math.floor(((labProgress % 4) + 4) % 4));

  const handleJumpLabStep = (idx: number) => {
    setLabAutoPlay(false);
    setLabProgress(idx + 0.55);
  };

  // 自适应满屏卡片网格（42 项走 7×6 / 6×7，30 项走 6×5，24 项走 6×4，四域全部整行满屏展示）
  const totalInDomain = currentDomain.milestones.length;
  const isFullUnfiltered = visibleMilestones.length === totalInDomain;
  const isCompactAI = gridDensity === '6col' && totalInDomain > 30;

  const gridClassName =
    totalInDomain > 30
      ? isCompactAI
        ? `grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-7 ${
            isFullUnfiltered ? 'lg:grid-rows-6 flex-1' : 'auto-rows-max'
          } gap-2`
        : `grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 ${
            isFullUnfiltered ? 'lg:grid-rows-7 flex-1' : 'auto-rows-max'
          } gap-2`
      : totalInDomain > 24
      ? `grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 ${
          isFullUnfiltered ? 'lg:grid-rows-5 flex-1' : 'auto-rows-max'
        } gap-2`
      : `grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 ${
          isFullUnfiltered ? 'lg:grid-rows-4 flex-1' : 'auto-rows-max'
        } gap-2.5`;

  const miniLabSizeClass =
    totalInDomain > 30
      ? isCompactAI
        ? 'w-[46%] min-w-[78px] h-[52px] sm:h-[58px]'
        : 'w-[47%] min-w-[84px] h-[52px] sm:h-[56px]'
      : totalInDomain > 24
      ? 'w-[47%] min-w-[88px] h-[60px] sm:h-[66px]'
      : 'w-[48%] min-w-[94px] h-[70px] sm:h-[78px]';

  const toolbarContent = (
    <header className="flex flex-wrap xl:flex-nowrap items-center justify-between gap-2">
      <div className="flex flex-wrap items-center gap-1.5 min-w-0">
        {!embedded && (
          <>
            <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-xl bg-surface-muted/85 border border-line-subtle text-brand-primary text-[11px] font-mono font-bold shrink-0">
              <span className="w-1.5 h-1.5 rounded-full bg-[#D4AD72]" />
              <span>IT 发展 · 120</span>
            </span>
            <span className="hidden sm:block w-px h-5 bg-line-subtle mx-0.5 shrink-0" />
          </>
        )}

        <div className="flex flex-wrap items-center gap-1">
          {ATLAS_DOMAINS.map((dom) => {
            const active = dom.id === domainId;
            return (
              <button
                key={dom.id}
                type="button"
                onClick={() => handleSelectDomain(dom.id)}
                className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-xl text-xs font-semibold border transition-all whitespace-nowrap ${
                  active
                    ? 'bg-brand-primary text-content-inverse border-transparent shadow-sm'
                    : 'bg-surface-muted/80 text-content-secondary border-line-subtle hover:bg-brand-soft hover:text-content-primary'
                }`}
              >
                <DomainIcon domainKey={dom.id} className="w-3.5 h-3.5 shrink-0" />
                <span>
                  {dom.id === 'ai'
                    ? '人工智能'
                    : dom.id === 'systems'
                    ? '计算机系统'
                    : dom.id === 'distributed'
                    ? '分布式架构'
                    : '网络安全'}
                </span>
                <span
                  className={`px-1.5 py-0.2 rounded font-mono text-[10px] tabular-nums ${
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
      </div>

      {/* 右侧：检索 + 密度切换 + 内联播映器 + 可选独立页入口 */}
      <div className="flex flex-wrap items-center gap-1.5 shrink-0">
        <div className="relative w-40 sm:w-48">
          <div className="flex items-center px-2.5 py-1 rounded-xl bg-surface-muted/85 border border-line-subtle focus-within:border-[#D4AD72]">
            <Search className="w-3.5 h-3.5 text-content-muted mr-1.5 shrink-0" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="检索算法、年份、标签..."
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

        {totalInDomain > 30 && (
          <button
            type="button"
            onClick={() => setGridDensity((d) => (d === '6col' ? '9col' : '6col'))}
            title="切换 7×6 一屏紧凑视图 / 6×7 舒展视图"
            className="hidden xl:inline-flex items-center gap-1 px-2.5 py-1 rounded-xl text-[11px] font-mono font-semibold bg-surface-muted/85 border border-line-subtle text-content-secondary hover:text-content-primary hover:border-[#D4AD72]/50 transition"
          >
            <LayoutGrid className="w-3.5 h-3.5 text-[#D4AD72]" />
            <span>{gridDensity === '6col' ? '7×6 视图' : '6×7 视图'}</span>
          </button>
        )}

        {/* 内联年代纪录片播映组 */}
        <div className="inline-flex items-center gap-0.5 p-0.5 rounded-xl bg-surface-muted/85 border border-line-subtle">
          <button
            type="button"
            onClick={() =>
              visibleMilestones.length > 0 &&
              setFocusIndex(
                (i) => (i - 1 + visibleMilestones.length) % visibleMilestones.length
              )
            }
            className="p-1 rounded-lg text-content-secondary hover:text-content-primary transition"
            aria-label="上一里程碑"
          >
            <ChevronLeft className="w-3.5 h-3.5" />
          </button>
          <button
            type="button"
            onClick={() => setIsPlaying((p) => !p)}
            className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-[11px] font-bold transition ${
              isPlaying
                ? 'bg-[#D4AD72] text-[#0E1116]'
                : 'bg-brand-primary text-content-inverse hover:bg-brand-hover'
            }`}
          >
            {isPlaying ? <Pause className="w-3 h-3" /> : <Play className="w-3 h-3" />}
            <span>{isPlaying ? '暂停' : '演进播映'}</span>
          </button>
          <button
            type="button"
            onClick={() =>
              visibleMilestones.length > 0 &&
              setFocusIndex((i) => (i + 1) % visibleMilestones.length)
            }
            className="p-1 rounded-lg text-content-secondary hover:text-content-primary transition"
            aria-label="下一里程碑"
          >
            <ChevronRight className="w-3.5 h-3.5" />
          </button>
          <button
            type="button"
            onClick={() => setPlaySpeed((s) => (s === 1 ? 1.5 : s === 1.5 ? 2 : 1))}
            className="px-1.5 py-0.5 rounded-lg text-[10px] font-mono font-bold text-content-secondary hover:text-content-primary"
          >
            {playSpeed}x
          </button>
        </div>

        {!embedded && (
          <>
            <Link
              href="/knowledge-graph?mode=roadmap"
              className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-xl text-xs font-semibold bg-surface-muted/85 text-content-primary border border-line-subtle hover:border-[#D4AD72]/50 transition"
            >
              <GitBranch className="w-3.5 h-3.5 text-[#D4AD72]" />
              <span className="hidden sm:inline">跃迁航图</span>
            </Link>
            <Link
              href="/study"
              className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-xl text-xs font-semibold bg-surface-muted/85 text-content-secondary border border-line-subtle hover:text-content-primary transition"
            >
              <ArrowLeft className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">书院</span>
            </Link>
          </>
        )}
      </div>
    </header>
  );

  return (
    <div
      className={
        embedded
          ? 'flex-1 min-h-0 w-full flex flex-col gap-2'
          : 'min-h-[calc(100vh-70px)] bg-transparent flex flex-col justify-between'
      }
    >
      <div
        className={
          embedded
            ? 'flex-1 min-h-0 w-full flex flex-col gap-2'
            : 'flex-1 max-w-[1760px] w-full mx-auto px-3 sm:px-5 pt-2 pb-2 flex flex-col gap-2'
        }
      >
        {embedded ? (
          <div className="rounded-xl bg-white/85 dark:bg-[#151921]/85 backdrop-blur-md border border-line-subtle px-3 py-1.5 shrink-0">
            {toolbarContent}
          </div>
        ) : (
          <MistGlassSpotlight variant="header" className="rounded-2xl px-3.5 sm:px-4 py-2 shrink-0">
            {toolbarContent}
          </MistGlassSpotlight>
        )}

        {/* 第二部分：撑满视口的一屏全览海报画幅矩阵（含发光贝塞尔血缘连线覆盖层） */}
        <section className="flex-1 flex flex-col min-h-0 overflow-hidden rounded-2xl px-3.5 py-2 sm:px-4 sm:py-2.5 border border-line-subtle shadow-sm bg-[#FAF7F0]/90 dark:bg-[#111622]/90 backdrop-blur-md">
          {/* 画布内联顶栏：领域标题 + 时代过滤 + 精读进度筛选 + 播映/血缘图例 */}
          <div className="flex flex-wrap items-center justify-between gap-2 pb-2 mb-2 border-b border-black/10 dark:border-white/10 shrink-0">
            <div className="flex flex-wrap items-center gap-1.5 min-w-0">
              <h1 className="text-sm sm:text-base font-display font-bold text-content-primary tracking-tight mr-1">
                {currentDomain.title}
              </h1>

              <button
                type="button"
                onClick={() => setEraFilter('all')}
                className={`px-2 py-0.5 rounded-lg text-[11px] font-semibold transition border ${
                  eraFilter === 'all'
                    ? 'bg-[#D4AD72]/20 text-content-primary border-[#D4AD72]/60'
                    : 'bg-surface-muted/60 text-content-muted border-transparent hover:text-content-primary'
                }`}
              >
                全部 ({currentDomain.milestones.length})
              </button>
              {currentDomain.eras.map((era) => {
                const active = eraFilter === era.id;
                return (
                  <button
                    key={era.id}
                    type="button"
                    onClick={() => setEraFilter(active ? 'all' : era.id)}
                    className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-lg text-[11px] font-medium border transition ${
                      active
                        ? 'bg-surface-raised text-content-primary border-[#D4AD72]/70 shadow-xs'
                        : 'bg-surface-muted/50 text-content-secondary border-line-subtle hover:bg-surface-muted'
                    }`}
                  >
                    <span
                      className="w-1.5 h-1.5 rounded-full shrink-0"
                      style={{ backgroundColor: era.color }}
                    />
                    <span>{era.label}</span>
                  </button>
                );
              })}
            </div>

            {isPlaying && focusedMilestone ? (
              <button
                type="button"
                onClick={() => {
                  setIsPlaying(false);
                  setSelectedItem(focusedMilestone);
                }}
                className="inline-flex items-center gap-2 px-2.5 py-1 rounded-xl bg-brand-soft border border-[#D4AD72]/40 text-xs text-content-primary hover:border-[#D4AD72] transition max-w-full"
              >
                <span className="font-mono font-bold text-brand-primary shrink-0">
                  #{String(focusedMilestone.index).padStart(2, '0')} · {focusedMilestone.year}{' '}
                  {focusedMilestone.shortName}
                </span>
                <span className="text-content-secondary truncate max-w-[260px] hidden md:inline">
                  {focusedMilestone.intuition}
                </span>
                <span className="text-[11px] font-bold text-[#9A7234] dark:text-[#D4AD72] shrink-0">
                  动态精读 →
                </span>
              </button>
            ) : (
              <div className="flex flex-wrap items-center gap-2.5 text-[11px] text-content-muted shrink-0">
                <div className="inline-flex items-center gap-1 px-2 py-0.5 rounded-lg bg-surface-muted/80 border border-line-subtle">
                  <CheckCircle2 className="w-3 h-3 text-emerald-500" />
                  <span className="font-mono text-content-primary font-semibold tabular-nums">
                    已精读 {domainMasteredCount}/{currentDomain.milestones.length}
                  </span>
                  <span className="mx-0.5 text-line-subtle">|</span>
                  {(
                    [
                      { id: 'all', label: '全' },
                      { id: 'unread', label: '未读' },
                      { id: 'mastered', label: '已点亮' },
                    ] as const
                  ).map((mf) => (
                    <button
                      key={mf.id}
                      type="button"
                      onClick={() => setMasteryFilter(mf.id)}
                      className={`px-1 rounded text-[10px] font-semibold transition ${
                        masteryFilter === mf.id
                          ? 'bg-emerald-500/20 text-emerald-700 dark:text-emerald-300'
                          : 'text-content-muted hover:text-content-primary'
                      }`}
                    >
                      {mf.label}
                    </button>
                  ))}
                </div>

                <span className="hidden sm:inline-flex items-center gap-1">
                  <span className="w-2 h-2 rounded border-2 border-sky-500 inline-block" />
                  上游奠基
                </span>
                <span className="hidden sm:inline-flex items-center gap-1">
                  <span className="w-2 h-2 rounded border-2 border-[#D4AD72] inline-block" />
                  衍生后继
                </span>
              </div>
            )}
          </div>

          {/* 自适应满屏海报矩阵 + 发光贝塞尔血缘覆盖层 */}
          {visibleMilestones.length === 0 ? (
            <div className="flex-1 flex items-center justify-center py-12 text-sm text-content-muted">
              未匹配到相关里程碑，试试清空筛选条件或更换关键词。
            </div>
          ) : (
            <div ref={gridRef} className="relative flex-1 flex flex-col min-h-0">
              {lineageArcs.length > 0 && (
                <svg
                  className="pointer-events-none hidden lg:block absolute inset-0 w-full h-full z-20 overflow-visible"
                  aria-hidden="true"
                >
                  <defs>
                    <filter id="lineageGlow" x="-20%" y="-20%" width="140%" height="140%">
                      <feGaussianBlur stdDeviation="2.5" result="blur" />
                      <feMerge>
                        <feMergeNode in="blur" />
                        <feMergeNode in="SourceGraphic" />
                      </feMerge>
                    </filter>
                  </defs>
                  {lineageArcs.map((arc) => (
                    <g key={arc.id}>
                      <path
                        d={arc.d}
                        fill="none"
                        stroke={arc.stroke}
                        strokeOpacity="0.72"
                        strokeWidth="2.2"
                        strokeDasharray="6 4"
                        filter="url(#lineageGlow)"
                      />
                      <circle r="4.2" fill={arc.stroke} filter="url(#lineageGlow)">
                        <animateMotion dur="1.5s" repeatCount="indefinite" path={arc.d} />
                      </circle>
                    </g>
                  ))}
                </svg>
              )}

              <div className={gridClassName}>
                {visibleMilestones.map((item, idx) => {
                  const spec = getMilestoneSpec(item);
                  const eraColor = eraColorMap.get(item.eraId) || currentDomain.accent;
                  const isAnchor = activeAnchor?.id === item.id;
                  const isUp = upstreamSet.has(item.id);
                  const isDown = downstreamSet.has(item.id);
                  const isDimmed = Boolean(activeAnchor && !isAnchor && !isUp && !isDown);
                  const isMastered = masteryMap[`atlas_${item.id}`] === 'mastered';

                  return (
                    <button
                      key={item.id}
                      ref={(el) => {
                        if (el) cardRefs.current.set(item.id, el);
                        else cardRefs.current.delete(item.id);
                      }}
                      type="button"
                      onMouseEnter={() => setHoveredId(item.id)}
                      onMouseLeave={() => setHoveredId(null)}
                      onClick={() => {
                        setFocusIndex(idx);
                        setIsPlaying(false);
                        setSelectedItem(item);
                      }}
                      className={`group relative text-left rounded-xl border transition-all duration-150 flex flex-col justify-between overflow-hidden h-full ${
                        embedded
                          ? totalInDomain > 30
                            ? 'min-h-[68px]'
                            : 'min-h-[78px]'
                          : totalInDomain > 30
                          ? 'min-h-[82px]'
                          : 'min-h-[92px]'
                      } px-2.5 ${embedded ? 'py-1.5' : 'py-2'} ${
                        isAnchor
                          ? 'z-30 bg-white dark:bg-[#192234] border-[#1B3B6F] dark:border-[#D4AD72] shadow-lg -translate-y-0.5 ring-2 ring-[#D4AD72]/40'
                          : isUp
                          ? 'z-10 bg-sky-50/95 dark:bg-sky-950/50 border-sky-500 shadow-md -translate-y-0.5'
                          : isDown
                          ? 'z-10 bg-amber-50/95 dark:bg-amber-950/40 border-[#D4AD72] shadow-md -translate-y-0.5'
                          : isDimmed
                          ? 'opacity-35 bg-white/60 dark:bg-[#151C2A]/60 border-black/10 dark:border-white/10'
                          : 'bg-white/95 dark:bg-[#151C2A]/90 border-black/10 dark:border-white/10 hover:border-[#D4AD72]/80 hover:-translate-y-0.5 hover:shadow-md'
                      }`}
                    >
                      {/* 顶部时代色带细线 */}
                      <span
                        className="absolute inset-x-0 top-0 h-[2.5px] opacity-85"
                        style={{ backgroundColor: eraColor }}
                      />

                      {/* 上沿：编号 + 本质机制胶囊 + 已精读对勾 / 血缘 / 年份 */}
                      <div className="flex items-center justify-between gap-1 w-full">
                        <div className="flex items-center gap-1 min-w-0">
                          <span
                            className="inline-flex items-center justify-center px-1.5 py-0.2 rounded text-[10px] font-mono font-bold text-white tabular-nums shrink-0"
                            style={{ backgroundColor: eraColor }}
                          >
                            {String(item.index).padStart(2, '0')}
                          </span>
                          <span className="px-1.5 py-0.2 rounded bg-black/[0.045] dark:bg-white/[0.07] text-[9.5px] font-medium text-content-secondary truncate">
                            {spec.tag}
                          </span>
                        </div>

                        <div className="flex items-center gap-1 shrink-0">
                          {isMastered && (
                            <span
                              title="已精读掌握"
                              className="w-4 h-4 rounded-full bg-emerald-500/20 text-emerald-600 dark:text-emerald-300 inline-flex items-center justify-center"
                            >
                              <Check className="w-2.5 h-2.5 stroke-[2.6]" />
                            </span>
                          )}
                          {isUp ? (
                            <span className="px-1 py-0.2 rounded bg-sky-500/15 text-sky-700 dark:text-sky-300 text-[9px] font-bold">
                              上游
                            </span>
                          ) : isDown ? (
                            <span className="px-1 py-0.2 rounded bg-[#D4AD72]/25 text-[#9A7234] dark:text-[#E8CA96] text-[9px] font-bold">
                              衍生
                            </span>
                          ) : (
                            <span className="text-[9.5px] font-mono text-content-muted tabular-nums">
                              {item.year}
                            </span>
                          )}
                        </div>
                      </div>

                      {/* 下沿：左标题与说明 + 右侧放大实时算法状态机窗口 */}
                      <div className="mt-1 flex items-end justify-between gap-2 flex-1">
                        <div className="min-w-0 flex-1 pb-0.5">
                          <div className="text-[12.5px] sm:text-[13px] font-bold text-content-primary leading-tight truncate group-hover:text-brand-primary dark:group-hover:text-[#D4AD72] transition-colors">
                            {item.shortName}
                          </div>
                          <div className="text-[10.5px] text-content-secondary leading-snug line-clamp-2 mt-0.5">
                            {item.zhTitle}
                          </div>
                        </div>

                        <div
                          className={`${miniLabSizeClass} shrink-0 rounded-lg bg-[#F8FAFC] dark:bg-[#0D1424] border border-black/[0.07] dark:border-white/[0.09] overflow-hidden p-0.5 self-center`}
                        >
                          <AtlasCardLabTile
                            sim={spec.sim}
                            accent={eraColor}
                            phaseOffset={idx * 0.47}
                            speedMultiplier={isAnchor ? 1.45 : 1}
                            isDark={isDark}
                            paused={Boolean(selectedItem)}
                            className="w-full h-full"
                          />
                        </div>
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>
          )}
        </section>
      </div>

      {/* 点击卡片弹出的「可交互动态算法拆解台 + 同屏 PK 对比 + 五维双页精读浮层」 */}
      {selectedItem && selectedSpec && (
        <div
          className="fixed inset-0 z-[1300] flex items-center justify-center p-2.5 sm:p-5 bg-black/60 backdrop-blur-sm"
          onClick={() => setSelectedItem(null)}
        >
          <div
            role="dialog"
            aria-modal="true"
            aria-label={`${selectedItem.shortName} 算法动态拆解与双页精读`}
            className={`relative w-full ${
              diffOpen ? 'max-w-6xl' : 'max-w-5xl'
            } max-h-[92vh] overflow-y-auto rounded-3xl bg-[#FAF7F0] dark:bg-[#121928] border border-[#D4AD72]/45 shadow-2xl p-4 sm:p-6 transition-[max-width] duration-200`}
            onClick={(e) => e.stopPropagation()}
          >
            {/* 顶部标题与 PK 对比 + 前后篇切换栏 */}
            <div className="flex flex-wrap items-center justify-between gap-2.5 pb-3.5 border-b border-black/10 dark:border-white/10">
              <div className="flex flex-wrap items-center gap-2 min-w-0">
                <span
                  className="px-2 py-0.5 rounded-md text-xs font-mono font-bold text-white shrink-0"
                  style={{
                    backgroundColor:
                      eraColorMap.get(selectedItem.eraId) || currentDomain.accent,
                  }}
                >
                  #{String(selectedItem.index).padStart(2, '0')} · {selectedItem.year}
                </span>
                <span className="px-2 py-0.5 rounded-md bg-[#D4AD72]/20 text-[#9A7234] dark:text-[#E8CA96] text-[11px] font-bold shrink-0">
                  {selectedSpec.tag}
                </span>
                <span className="text-xs font-medium text-content-muted hidden md:inline">
                  {eraLabelMap.get(selectedItem.eraId) || currentDomain.title}
                </span>
                <h2 className="text-base sm:text-xl font-display font-bold text-content-primary truncate">
                  {selectedItem.shortName} — {selectedItem.zhTitle}
                </h2>
              </div>

              <div className="flex flex-wrap items-center gap-1.5 shrink-0">
                {diffCandidates.length > 0 && (
                  <button
                    type="button"
                    onClick={() => setDiffOpen((v) => !v)}
                    className={`inline-flex items-center gap-1 px-2.5 py-1.5 rounded-xl text-xs font-bold border transition ${
                      diffOpen
                        ? 'bg-[#D4AD72] text-[#0E1116] border-transparent shadow-sm'
                        : 'bg-[#D4AD72]/15 text-[#9A7234] dark:text-[#E8CA96] border-[#D4AD72]/45 hover:bg-[#D4AD72]/25'
                    }`}
                  >
                    <Zap className="w-3.5 h-3.5" />
                    <span>{diffOpen ? '退出 PK 对比' : '与关联代际对比'}</span>
                  </button>
                )}

                <button
                  type="button"
                  disabled={selectedIndexInDomain <= 0}
                  onClick={() => {
                    if (selectedIndexInDomain > 0) {
                      setSelectedItem(currentDomain.milestones[selectedIndexInDomain - 1]);
                    }
                  }}
                  className="inline-flex items-center gap-1 px-2 py-1.5 rounded-xl bg-surface-muted text-xs font-medium text-content-secondary disabled:opacity-35 hover:text-content-primary transition"
                >
                  <ChevronLeft className="w-3.5 h-3.5" />
                  <span className="hidden sm:inline">上一篇</span>
                </button>
                <span className="px-1 font-mono text-xs text-content-muted tabular-nums">
                  {selectedItem.index}/{currentDomain.milestones.length}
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
                  className="inline-flex items-center gap-1 px-2 py-1.5 rounded-xl bg-surface-muted text-xs font-medium text-content-secondary disabled:opacity-35 hover:text-content-primary transition"
                >
                  <span className="hidden sm:inline">下一篇</span>
                  <ChevronRight className="w-3.5 h-3.5" />
                </button>
                <button
                  type="button"
                  onClick={() => setSelectedItem(null)}
                  className="p-1.5 rounded-xl bg-surface-muted text-content-secondary hover:text-content-primary transition ml-0.5"
                  aria-label="关闭精读弹窗"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
            </div>

            {diffOpen && diffPartner && diffPartnerSpec ? (
              /* 同屏 PK 对比模式：双状态机同步推演 + 三维演化对照 */
              <div className="pt-4 space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-2 px-3 py-2 rounded-xl bg-surface-muted/70 border border-line-subtle">
                  <div className="flex flex-wrap items-center gap-1.5 text-xs">
                    <span className="font-mono font-bold text-content-muted">
                      选择对比对象：
                    </span>
                    {diffCandidates.map((cand) => {
                      const active = cand.id === diffPartner.id;
                      return (
                        <button
                          key={cand.id}
                          type="button"
                          onClick={() => setDiffPartnerId(cand.id)}
                          className={`px-2.5 py-1 rounded-lg text-[11px] font-semibold border transition ${
                            active
                              ? 'bg-brand-primary text-content-inverse border-transparent'
                              : 'bg-surface-raised text-content-secondary border-line-subtle hover:text-content-primary'
                          }`}
                        >
                          {cand.year} · {cand.shortName}
                        </button>
                      );
                    })}
                  </div>

                  {/* 共享时间轴播放与拖拽条 */}
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => setLabAutoPlay((p) => !p)}
                      className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-[11px] font-bold bg-[#D4AD72] text-[#0E1116]"
                    >
                      {labAutoPlay ? <Pause className="w-3 h-3" /> : <Play className="w-3 h-3" />}
                      <span>{labAutoPlay ? '暂停同步' : '同步播放'}</span>
                    </button>
                    <input
                      type="range"
                      min={0}
                      max={3.98}
                      step={0.02}
                      value={labProgress}
                      onChange={(e) => {
                        setLabAutoPlay(false);
                        setLabProgress(parseFloat(e.target.value));
                      }}
                      aria-label="对比时间轴进度"
                      className="w-28 sm:w-40 accent-[#D4AD72]"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
                  {/* 左侧对比基准 */}
                  <div className="rounded-2xl bg-white dark:bg-[#0E1628] border border-sky-500/35 p-3 space-y-2.5">
                    <div className="flex items-center justify-between gap-2">
                      <div className="flex items-center gap-2 min-w-0">
                        <span className="px-2 py-0.5 rounded bg-sky-500/15 text-sky-700 dark:text-sky-300 text-[10.5px] font-mono font-bold">
                          对比基准 · {diffPartner.year}
                        </span>
                        <h3 className="text-sm font-bold text-content-primary truncate">
                          {diffPartner.shortName}（{diffPartnerSpec.tag}）
                        </h3>
                      </div>
                      <button
                        type="button"
                        onClick={() => {
                          setDomainId(diffPartner.domain);
                          setSelectedItem(diffPartner);
                        }}
                        className="text-[11px] font-semibold text-sky-600 dark:text-sky-300 hover:underline shrink-0"
                      >
                        切为主角 →
                      </button>
                    </div>
                    <AtlasLiveLab
                      sim={diffPartnerSpec.sim}
                      accent="#0EA5E9"
                      mode="detail"
                      progress={labProgress}
                      isDark={isDark}
                      className="w-full h-auto block"
                    />
                    <div className="text-xs text-content-secondary leading-relaxed">
                      <strong className="text-amber-700 dark:text-amber-300">前代瓶颈：</strong>
                      {diffPartnerSpec.painPoint}
                    </div>
                    <FormulaBlock
                      latex={diffPartner.formula || diffPartnerSpec.formulaLatex}
                      compact
                    />
                    <div className="text-xs text-rose-700 dark:text-rose-300 bg-rose-500/10 rounded-lg px-2.5 py-2 leading-relaxed">
                      <strong>局限 / 权衡：</strong>
                      {diffPartnerSpec.pitfall}
                    </div>
                  </div>

                  {/* 右侧当前主角 */}
                  <div className="rounded-2xl bg-white dark:bg-[#0E1628] border border-[#D4AD72]/60 p-3 space-y-2.5">
                    <div className="flex items-center justify-between gap-2">
                      <div className="flex items-center gap-2 min-w-0">
                        <span className="px-2 py-0.5 rounded bg-[#D4AD72]/25 text-[#9A7234] dark:text-[#E8CA96] text-[10.5px] font-mono font-bold">
                          当前演进 · {selectedItem.year}
                        </span>
                        <h3 className="text-sm font-bold text-content-primary truncate">
                          {selectedItem.shortName}（{selectedSpec.tag}）
                        </h3>
                      </div>
                      <span className="text-[10.5px] font-mono text-emerald-600 dark:text-emerald-400 font-bold shrink-0">
                        机制跃迁 ✓
                      </span>
                    </div>
                    <AtlasLiveLab
                      sim={selectedSpec.sim}
                      accent={eraColorMap.get(selectedItem.eraId) || currentDomain.accent}
                      mode="detail"
                      progress={labProgress}
                      isDark={isDark}
                      className="w-full h-auto block"
                    />
                    <div className="text-xs text-content-secondary leading-relaxed">
                      <strong className="text-[#9A7234] dark:text-[#D4AD72]">解决瓶颈：</strong>
                      {selectedSpec.painPoint}
                    </div>
                    <FormulaBlock
                      latex={selectedItem.formula || selectedSpec.formulaLatex}
                      compact
                    />
                    <div className="text-xs text-emerald-700 dark:text-emerald-300 bg-emerald-500/10 rounded-lg px-2.5 py-2 leading-relaxed">
                      <strong>核心突破：</strong>
                      {selectedSpec.advantage}
                    </div>
                  </div>
                </div>
              </div>
            ) : (
              /* 标准双页可交互拆解台 */
              <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 pt-4">
                {/* 左页：实时可单步交互算法状态机实验室 + 拖拽时间轴 + 核心直觉 + 数学表达 */}
                <div className="lg:col-span-6 space-y-3.5 lg:pr-4 lg:border-r lg:border-black/10 lg:dark:border-white/10">
                  <div className="rounded-2xl bg-white dark:bg-[#0E1628] border border-line-subtle shadow-sm overflow-hidden">
                    <div className="p-2 sm:p-3">
                      <AtlasLiveLab
                        sim={selectedSpec.sim}
                        accent={
                          eraColorMap.get(selectedItem.eraId) || currentDomain.accent
                        }
                        mode="detail"
                        progress={labProgress}
                        isDark={isDark}
                        className="w-full h-auto block"
                      />
                    </div>

                    {/* 连续拖拽推演进度条 + 单步与自动推演控制条 */}
                    <div className="px-3 py-2.5 border-t border-line-subtle bg-surface-muted/60 space-y-2">
                      <div className="flex items-center gap-2.5">
                        <span className="px-2 py-0.5 rounded-md bg-[#1B3B6F]/10 dark:bg-[#D4AD72]/15 text-[#1B3B6F] dark:text-[#D4AD72] font-mono text-[10.5px] font-bold shrink-0">
                          S{activeLabStepIdx + 1}/4
                        </span>
                        <input
                          type="range"
                          min={0}
                          max={3.98}
                          step={0.02}
                          value={labProgress}
                          onChange={(e) => {
                            setLabAutoPlay(false);
                            setLabProgress(parseFloat(e.target.value));
                          }}
                          aria-label="连续推演状态机进度"
                          className="w-full h-1.5 rounded-full cursor-pointer accent-[#1B3B6F] dark:accent-[#D4AD72]"
                        />
                        <span className="text-[10.5px] font-mono text-content-muted shrink-0">
                          {selectedItem.year}
                        </span>
                      </div>

                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <div className="flex items-center gap-1">
                          <button
                            type="button"
                            onClick={() =>
                              handleJumpLabStep((activeLabStepIdx + 3) % 4)
                            }
                            className="p-1.5 rounded-lg bg-surface-raised border border-line-subtle text-content-secondary hover:text-content-primary transition"
                            title="上一步状态"
                            aria-label="上一步状态"
                          >
                            <StepBack className="w-3.5 h-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() => setLabAutoPlay((p) => !p)}
                            className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-[11px] font-bold transition ${
                              labAutoPlay
                                ? 'bg-brand-primary text-content-inverse'
                                : 'bg-[#D4AD72] text-[#0E1116]'
                            }`}
                          >
                            {labAutoPlay ? (
                              <>
                                <Pause className="w-3 h-3" />
                                <span>自动循环中</span>
                              </>
                            ) : (
                              <>
                                <Play className="w-3 h-3" />
                                <span>继续自动推演</span>
                              </>
                            )}
                          </button>
                          <button
                            type="button"
                            onClick={() =>
                              handleJumpLabStep((activeLabStepIdx + 1) % 4)
                            }
                            className="p-1.5 rounded-lg bg-surface-raised border border-line-subtle text-content-secondary hover:text-content-primary transition"
                            title="下一步状态"
                            aria-label="下一步状态"
                          >
                            <StepForward className="w-3.5 h-3.5" />
                          </button>
                        </div>

                        <div className="flex items-center gap-1">
                          {[0, 1, 2, 3].map((sIdx) => {
                            const active = activeLabStepIdx === sIdx;
                            return (
                              <button
                                key={sIdx}
                                type="button"
                                onClick={() => handleJumpLabStep(sIdx)}
                                className={`px-2 py-0.5 rounded-md text-[10.5px] font-mono font-bold transition ${
                                  active
                                    ? 'bg-[#D4AD72] text-[#0E1116] shadow-xs'
                                    : 'bg-surface-raised text-content-muted hover:text-content-primary border border-line-subtle'
                                }`}
                              >
                                S{sIdx + 1}
                              </button>
                            );
                          })}
                        </div>
                      </div>
                    </div>
                  </div>

                  {/* 一句话核心直觉 */}
                  <div className="rounded-xl p-3 bg-white/80 dark:bg-white/[0.03] border border-line-subtle space-y-1">
                    <div className="text-[11px] font-mono font-bold text-[#9A7234] dark:text-[#D4AD72] uppercase tracking-wider">
                      一句话核心直觉
                    </div>
                    <p className="text-xs sm:text-sm text-content-primary leading-relaxed font-medium">
                      {selectedItem.intuition}
                    </p>
                  </div>

                  {/* 核心数学表达 / 系统不变量 */}
                  <div className="space-y-1">
                    <div className="text-[11px] font-mono font-bold text-content-muted uppercase tracking-wider">
                      核心数学表达 · 系统不变量
                    </div>
                    <FormulaBlock
                      latex={selectedItem.formula || selectedSpec.formulaLatex}
                    />
                  </div>

                  {selectedItem.easterEgg && (
                    <div className="rounded-xl p-2.5 bg-[#D4AD72]/15 border border-[#D4AD72]/40 text-xs text-content-primary leading-relaxed flex items-start gap-1.5">
                      <Sparkles className="w-3.5 h-3.5 text-[#D4AD72] shrink-0 mt-0.5" />
                      <span>{selectedItem.easterEgg}</span>
                    </div>
                  )}
                </div>

                {/* 右页：诞生痛点 + 四步联动拆解 + 优势vs误区 + 域内血缘 + 跨域穿梭 + 行动底栏 */}
                <div className="lg:col-span-6 flex flex-col justify-between gap-3.5">
                  <div className="space-y-3">
                    {/* 1. 历史瓶颈与诞生痛点 */}
                    <div className="rounded-xl p-3 bg-amber-500/10 border border-amber-500/30 space-y-1">
                      <div className="text-[11px] font-mono font-bold text-amber-800 dark:text-amber-300 flex items-center gap-1.5">
                        <Flame className="w-3.5 h-3.5 shrink-0" />
                        <span>诞生前瓶颈（为什么要发明它？）</span>
                      </div>
                      <p className="text-xs text-content-primary leading-relaxed">
                        {selectedSpec.painPoint}
                      </p>
                    </div>

                    {/* 2. 核心机制四步拆解（点击任意步骤直接驱动左侧动画跳帧） */}
                    <div className="space-y-1.5">
                      <div className="flex items-center justify-between">
                        <span className="text-[11px] font-mono font-bold text-content-muted uppercase tracking-wider flex items-center gap-1.5">
                          <Layers className="w-3.5 h-3.5 text-[#D4AD72]" />
                          <span>状态转移四步拆解（点击步骤同步左图帧）</span>
                        </span>
                      </div>
                      <div className="space-y-1.5">
                        {selectedSpec.mechSteps.map((stepDesc, i) => {
                          const isCur = activeLabStepIdx === i;
                          return (
                            <button
                              key={i}
                              type="button"
                              onClick={() => handleJumpLabStep(i)}
                              className={`w-full text-left px-3 py-2 rounded-xl border text-xs leading-relaxed flex items-start gap-2.5 transition-all ${
                                isCur
                                  ? 'bg-white dark:bg-[#1A2438] border-[#D4AD72] shadow-sm ring-1 ring-[#D4AD72]/35'
                                  : 'bg-white/65 dark:bg-white/[0.03] border-line-subtle hover:border-[#D4AD72]/50'
                              }`}
                            >
                              <span
                                className={`px-1.5 py-0.5 rounded font-mono text-[10.5px] font-bold shrink-0 mt-0.5 ${
                                  isCur
                                    ? 'bg-[#D4AD72] text-[#0E1116]'
                                    : 'bg-surface-muted text-content-muted'
                                }`}
                              >
                                0{i + 1}
                              </span>
                              <span className="text-content-primary flex-1">
                                {stepDesc}
                              </span>
                            </button>
                          );
                        })}
                      </div>
                    </div>

                    {/* 3. 核心优势 vs 工程代价与常见误区（正误对照） */}
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                      <div className="rounded-xl p-2.5 bg-emerald-500/10 border border-emerald-500/30 space-y-1">
                        <div className="text-[11px] font-bold text-emerald-700 dark:text-emerald-300 flex items-center gap-1">
                          <CheckCircle2 className="w-3.5 h-3.5 shrink-0" />
                          <span>核心优势与突破</span>
                        </div>
                        <p className="text-xs text-content-primary leading-relaxed">
                          {selectedSpec.advantage}
                        </p>
                      </div>
                      <div className="rounded-xl p-2.5 bg-rose-500/10 border border-rose-500/30 space-y-1">
                        <div className="text-[11px] font-bold text-rose-700 dark:text-rose-300 flex items-center gap-1">
                          <AlertTriangle className="w-3.5 h-3.5 shrink-0" />
                          <span>工程权衡与常见误区</span>
                        </div>
                        <p className="text-xs text-content-primary leading-relaxed">
                          {selectedSpec.pitfall}
                        </p>
                      </div>
                    </div>

                    {/* 4. 上下游血缘 + 跨四域联动穿梭 */}
                    {(selectedItem.upstreamIds.length > 0 ||
                      selectedItem.downstreamIds.length > 0 ||
                      selectedCrossLinks.length > 0) && (
                      <div className="space-y-1.5">
                        <div className="text-[11px] font-mono font-bold text-content-muted uppercase tracking-wider">
                          演进血缘与跨领域穿梭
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
                                className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-[11px] font-medium bg-sky-500/15 text-sky-700 dark:text-sky-300 border border-sky-500/30 hover:bg-sky-500/25 transition"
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
                          {selectedCrossLinks.map((cross) => {
                            const domTitle =
                              cross.domain === 'ai'
                                ? 'AI'
                                : cross.domain === 'systems'
                                ? '系统'
                                : cross.domain === 'distributed'
                                ? '分布式'
                                : '安全';
                            return (
                              <button
                                key={cross.id}
                                type="button"
                                onClick={() => {
                                  setDomainId(cross.domain);
                                  setEraFilter('all');
                                  setMasteryFilter('all');
                                  setSelectedItem(cross);
                                }}
                                className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-[11px] font-semibold bg-violet-500/15 text-violet-700 dark:text-violet-300 border border-violet-500/35 hover:bg-violet-500/25 transition"
                              >
                                <Link2 className="w-3 h-3" />
                                <span>
                                  [{domTitle}] {cross.shortName}
                                </span>
                              </button>
                            );
                          })}
                        </div>
                      </div>
                    )}
                  </div>

                  {/* 5. 紧凑行动底栏：精读点亮打卡 + 关联讲义 + 禾硙流式精讲 + 代码工坊 */}
                  <div className="pt-3 border-t border-black/10 dark:border-white/10 grid grid-cols-2 sm:grid-cols-4 gap-2">
                    <button
                      type="button"
                      onClick={() => handleToggleAtlasMastered(selectedItem.id)}
                      className={`py-2.5 px-2.5 rounded-xl text-xs font-bold border transition flex items-center justify-center gap-1.5 ${
                        masteryMap[`atlas_${selectedItem.id}`] === 'mastered'
                          ? 'bg-emerald-500 text-white border-transparent shadow-sm'
                          : 'bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 border-emerald-500/35 hover:bg-emerald-500/25'
                      }`}
                    >
                      <CheckCircle2 className="w-3.5 h-3.5 shrink-0" />
                      <span>
                        {masteryMap[`atlas_${selectedItem.id}`] === 'mastered'
                          ? '已精读点亮'
                          : '标记已精读'}
                      </span>
                    </button>
                    <Link
                      href={selectedItem.studyHref}
                      className="py-2.5 px-2.5 rounded-xl text-xs font-bold text-content-inverse bg-brand-primary hover:bg-brand-hover shadow-sm transition flex items-center justify-center gap-1.5"
                    >
                      <BookOpen className="w-3.5 h-3.5 shrink-0" />
                      <span>关联讲义</span>
                    </Link>
                    <button
                      type="button"
                      onClick={() => handleAskHewei(selectedItem)}
                      className="py-2.5 px-2.5 rounded-xl text-xs font-bold text-[#9A7234] dark:text-[#E8CA96] bg-[#D4AD72]/20 hover:bg-[#D4AD72]/30 border border-[#D4AD72]/45 transition flex items-center justify-center gap-1.5"
                    >
                      <Sparkles className="w-3.5 h-3.5 shrink-0" />
                      <span>禾硙精讲</span>
                    </button>
                    <Link
                      href={
                        selectedItem.visualizerId
                          ? `/code/editor?algo=${encodeURIComponent(
                              selectedItem.visualizerId
                            )}`
                          : '/code/editor'
                      }
                      className="py-2.5 px-2.5 rounded-xl text-xs font-bold text-content-primary bg-surface-muted hover:bg-brand-soft border border-line-subtle transition flex items-center justify-center gap-1.5"
                    >
                      <Code2 className="w-3.5 h-3.5 shrink-0" />
                      <span>
                        {selectedItem.visualizerId ? '3D 演示' : '代码工坊'}
                      </span>
                    </Link>
                  </div>
                </div>
              </div>
            )}
          </div>
        </div>
      )}

      {!embedded && <SiteFooter className="!py-1.5" />}
    </div>
  );
}
