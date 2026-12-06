'use client';

import React, { useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import {
  ArrowRight,
  BookOpen,
  Code2,
  Compass,
  LayoutGrid,
  Pause,
  Play,
  Sparkles,
  Target,
} from 'lucide-react';
import {
  CAREER_EDGES,
  CAREER_NODES,
  CAREER_STAGES,
  CAREER_TRACKS,
  type CareerNode,
  type CareerStageId,
  type CareerTrackId,
} from '@shared/data/career-trajectory';
import type { MasteryStatus } from '@shared/lib/global-knowledge-graph';
import type { AtlasDomainId } from '@shared/data/atlas';

export interface CareerTrajectoryTheaterProps {
  masteryMap: Record<string, MasteryStatus>;
  selectedNodeId: string;
  onSelectNodeId: (nodeId: string) => void;
  onSetMastery: (nodeId: string, status: MasteryStatus) => void;
  classicListView: React.ReactNode;
  fullHeight?: boolean;
  onOpenAtlasItem?: (domain: AtlasDomainId, itemId: string) => void;
}

const STAGE_STYLES: Record<
  CareerStageId,
  {
    accentHex: string;
    pillActive: string;
  }
> = {
  bedrock: {
    accentHex: '#0EA5E9',
    pillActive: 'bg-sky-600 text-white border-sky-600',
  },
  kernel: {
    accentHex: '#6366F1',
    pillActive: 'bg-indigo-600 text-white border-indigo-600',
  },
  architecture: {
    accentHex: '#D4AD72',
    pillActive:
      'bg-[#1B3B6F] text-white border-[#1B3B6F] dark:bg-[#D4AD72] dark:text-[#0E1116]',
  },
  synthesis: {
    accentHex: '#10B981',
    pillActive: 'bg-emerald-600 text-white border-emerald-600',
  },
};

const STAGE_ZONES: Record<
  CareerStageId,
  { x: number; width: number; badgeX: number; badgeW: number }
> = {
  bedrock: { x: 14, width: 300, badgeX: 28, badgeW: 272 },
  kernel: { x: 320, width: 274, badgeX: 334, badgeW: 246 },
  architecture: { x: 600, width: 256, badgeX: 614, badgeW: 228 },
  synthesis: { x: 862, width: 404, badgeX: 876, badgeW: 238 },
};

const SVG_SANS_FONT =
  '"PingFang SC", "Hiragino Sans GB", "Microsoft YaHei", "Noto Sans SC", Inter, ui-sans-serif, system-ui, sans-serif';
const SVG_MONO_FONT =
  '"JetBrains Mono", ui-monospace, SFMono-Regular, Menlo, monospace';

function estimatePillWidth(label: string, mastered: boolean): number {
  let width = 24 + (mastered ? 14 : 0);
  for (const ch of label) {
    width += ch.charCodeAt(0) > 127 ? 12.6 : 7.3;
  }
  return Math.max(78, Math.round(width));
}

export default function CareerTrajectoryTheater({
  masteryMap,
  selectedNodeId,
  onSelectNodeId,
  onSetMastery,
  classicListView,
  fullHeight = false,
  onOpenAtlasItem,
}: CareerTrajectoryTheaterProps) {
  const [subView, setSubView] = useState<'theater' | 'cards'>('theater');
  const [selectedTrack, setSelectedTrack] = useState<'all' | CareerTrackId>('all');
  const [hoveredNodeId, setHoveredNodeId] = useState<string | null>(null);
  const [isPlaying, setIsPlaying] = useState(false);
  const [playSpeed, setPlaySpeed] = useState<1 | 1.5>(1);
  const [playStepIdx, setPlayStepIdx] = useState<number | null>(null);
  const [activeStage, setActiveStage] = useState<CareerStageId>('synthesis');

  const { nodeById, nodeByName } = useMemo(() => {
    const byId = new Map<string, CareerNode>();
    const byName = new Map<string, CareerNode>();
    for (const node of CAREER_NODES) {
      byId.set(node.id, node);
      byName.set(node.name, node);
    }
    return { nodeById: byId, nodeByName: byName };
  }, []);

  const visibleSequence = useMemo(
    () =>
      selectedTrack === 'all'
        ? CAREER_NODES
        : CAREER_NODES.filter((n) => n.tracks.includes(selectedTrack)),
    [selectedTrack]
  );

  const progressSummary = useMemo(() => {
    const scopeNodes = visibleSequence;
    const totalCount = scopeNodes.length;
    const masteredCount = scopeNodes.filter(
      (n) => masteryMap[n.nodeId] === 'mastered'
    ).length;
    const remainingSynthesis = scopeNodes.filter(
      (n) => n.stage === 'synthesis' && masteryMap[n.nodeId] !== 'mastered'
    ).length;
    const pct = totalCount > 0 ? Math.round((masteredCount / totalCount) * 100) : 0;
    const defaultNode =
      scopeNodes.find((n) => masteryMap[n.nodeId] === 'learning') ||
      [...scopeNodes].reverse().find((n) => masteryMap[n.nodeId] === 'mastered') ||
      scopeNodes[0];
    return { totalCount, masteredCount, remainingSynthesis, pct, defaultNode };
  }, [visibleSequence, masteryMap]);

  useEffect(() => {
    if (!isPlaying || visibleSequence.length === 0) return;
    const ms = Math.round(1250 / playSpeed);
    const timer = window.setInterval(() => {
      setPlayStepIdx((prev) => {
        const next = prev === null ? 0 : prev + 1;
        if (next >= visibleSequence.length) {
          setIsPlaying(false);
          return prev;
        }
        const target = visibleSequence[next];
        if (target) {
          setActiveStage(target.stage);
          onSelectNodeId(target.nodeId);
        }
        return next;
      });
    }, ms);
    return () => window.clearInterval(timer);
  }, [isPlaying, playSpeed, visibleSequence, onSelectNodeId]);

  const handleTogglePlay = () => {
    if (isPlaying) {
      setIsPlaying(false);
      return;
    }
    setPlayStepIdx(0);
    if (visibleSequence[0]) {
      setActiveStage(visibleSequence[0].stage);
      onSelectNodeId(visibleSequence[0].nodeId);
    }
    setIsPlaying(true);
  };

  const handleSelectStage = (stageId: CareerStageId) => {
    setIsPlaying(false);
    setActiveStage(stageId);
    const matchIdx = visibleSequence.findIndex((n) => n.stage === stageId);
    const fallbackIdx =
      matchIdx >= 0 ? matchIdx : CAREER_NODES.findIndex((n) => n.stage === stageId);
    const targetNode =
      matchIdx >= 0 ? visibleSequence[matchIdx] : CAREER_NODES[fallbackIdx];
    if (targetNode) {
      setPlayStepIdx(matchIdx >= 0 ? matchIdx : null);
      onSelectNodeId(targetNode.nodeId);
    }
  };

  const handleClickNode = (node: CareerNode) => {
    setIsPlaying(false);
    setActiveStage(node.stage);
    const idx = visibleSequence.findIndex((n) => n.id === node.id);
    setPlayStepIdx(idx >= 0 ? idx : null);
    onSelectNodeId(node.nodeId);
  };

  const focusedCareerNode =
    CAREER_NODES.find((n) => n.nodeId === selectedNodeId) ||
    progressSummary.defaultNode ||
    CAREER_NODES[0];

  const activeStageMeta =
    CAREER_STAGES.find((s) => s.id === activeStage) || CAREER_STAGES[3];

  const highlightNodeId = hoveredNodeId || focusedCareerNode.id;

  const parsedAtlasLink = useMemo(() => {
    if (!focusedCareerNode.atlasHref) return null;
    const queryPart = focusedCareerNode.atlasHref.split('?')[1] || '';
    const sp = new URLSearchParams(queryPart);
    const d = sp.get('domain');
    const item = sp.get('item');
    if (d && ['ai', 'systems', 'distributed', 'security'].includes(d) && item) {
      return { domain: d as AtlasDomainId, item };
    }
    return null;
  }, [focusedCareerNode.atlasHref]);

  const catTargetX = focusedCareerNode.graphX;
  const catTargetY =
    focusedCareerNode.labelSide === 'above'
      ? focusedCareerNode.graphY + 24
      : focusedCareerNode.graphY - 25;

  const headerBar = (
    <div className="px-4 sm:px-5 py-2.5 flex flex-wrap items-center justify-between gap-2.5 border-b border-line-subtle bg-surface-raised/90">
      <div className="flex flex-wrap items-center gap-2.5 min-w-0">
        <span className="inline-flex items-center gap-1.5 text-xs sm:text-sm font-bold text-content-primary">
          <Sparkles className="w-4 h-4 text-[#D4AD72]" />
          <span>开发者成长路线图</span>
        </span>
        <span className="hidden sm:inline-block w-px h-3.5 bg-line-subtle" />
        <div className="flex items-center gap-2 font-mono text-[11px] text-content-muted tabular-nums">
          <span>
            已点亮 {progressSummary.masteredCount}/{progressSummary.totalCount} ({progressSummary.pct}%)
          </span>
          <span className="hidden md:inline">·</span>
          <span className="hidden md:inline">
            AI 与 Agent 待修{' '}
            <strong className="text-[#9A7234] dark:text-[#D4AD72]">
              {progressSummary.remainingSynthesis}
            </strong>{' '}
            阶
          </span>
        </div>
      </div>

      <div className="inline-flex p-0.5 rounded-xl bg-surface-muted border border-line-subtle shrink-0">
        <button
          type="button"
          onClick={() => setSubView('theater')}
          className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-[11px] font-bold transition ${
            subView === 'theater'
              ? 'bg-surface-raised text-content-primary shadow-xs'
              : 'text-content-muted hover:text-content-primary'
          }`}
        >
          <Compass className="w-3.5 h-3.5" />
          <span>路线星图</span>
        </button>
        <button
          type="button"
          onClick={() => setSubView('cards')}
          className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-[11px] font-bold transition ${
            subView === 'cards'
              ? 'bg-surface-raised text-content-primary shadow-xs'
              : 'text-content-muted hover:text-content-primary'
          }`}
        >
          <LayoutGrid className="w-3.5 h-3.5" />
          <span>专题清单</span>
        </button>
      </div>
    </div>
  );

  return (
    <div className={fullHeight ? 'h-full flex flex-col min-h-0' : 'space-y-4'}>
      <style jsx global>{`
        @keyframes trajectoryFlow {
          from {
            stroke-dashoffset: 32;
          }
          to {
            stroke-dashoffset: 0;
          }
        }
        @keyframes trajectoryPulse {
          0%,
          100% {
            opacity: 0.45;
          }
          50% {
            opacity: 0.9;
          }
        }
        .trajectory-flow-line {
          stroke-dasharray: 6 6;
          animation: trajectoryFlow 1.6s linear infinite;
        }
        .trajectory-pulse-ring {
          animation: trajectoryPulse 2.2s ease-in-out infinite;
        }
      `}</style>

      {subView === 'cards' ? (
        <div className={fullHeight ? 'flex-1 min-h-0 flex flex-col gap-2.5' : 'space-y-3'}>
          <div className="rounded-2xl overflow-hidden border border-line-subtle shadow-sm backdrop-blur-md shrink-0">
            {headerBar}
          </div>
          <div
            className={
              fullHeight
                ? 'flex-1 min-h-0 overflow-y-auto overscroll-contain pr-1'
                : 'lg:max-h-[calc(100vh-236px)] lg:overflow-y-auto lg:overscroll-contain lg:pr-1.5'
            }
          >
            {classicListView}
          </div>
        </div>
      ) : (
        <div
          className={`rounded-2xl overflow-hidden border border-line-subtle shadow-xl bg-[#FBF9F4] dark:bg-[#0B1120] ${
            fullHeight ? 'flex-1 min-h-0 flex flex-col' : ''
          }`}
        >
          {headerBar}

          {/* 职业方向筛选栏 */}
          <div className="px-4 sm:px-5 py-2 border-b border-line-subtle bg-surface-muted/45 flex flex-wrap items-center justify-between gap-2 shrink-0">
            <div className="flex flex-wrap items-center gap-1.5">
              <button
                type="button"
                onClick={() => {
                  setIsPlaying(false);
                  setSelectedTrack('all');
                }}
                className={`px-2.5 py-1 rounded-full text-[11px] font-semibold transition border ${
                  selectedTrack === 'all'
                    ? 'bg-[#1B3B6F] text-white border-transparent dark:bg-[#D4AD72] dark:text-[#0E1116]'
                    : 'bg-surface-raised text-content-secondary border-line-subtle hover:text-content-primary'
                }`}
              >
                全部路线 ({CAREER_NODES.length})
              </button>
              {CAREER_TRACKS.map((track) => {
                const active = selectedTrack === track.id;
                return (
                  <button
                    key={track.id}
                    type="button"
                    onClick={() => {
                      setIsPlaying(false);
                      setSelectedTrack(track.id);
                    }}
                    className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[11px] font-semibold transition border ${
                      active
                        ? 'bg-[#1B3B6F] text-white border-transparent dark:bg-[#D4AD72] dark:text-[#0E1116]'
                        : 'bg-surface-raised text-content-secondary border-line-subtle hover:text-content-primary'
                    }`}
                  >
                    <span
                      className="w-1.5 h-1.5 rounded-full"
                      style={{ backgroundColor: track.accent }}
                    />
                    <span>{track.shortTitle}</span>
                  </button>
                );
              })}
            </div>

            <div className="flex flex-wrap items-center gap-2.5">
              {selectedTrack !== 'all' && (
                <span className="text-[11px] text-content-muted hidden 2xl:inline truncate max-w-sm">
                  {CAREER_TRACKS.find((t) => t.id === selectedTrack)?.subtitle}
                </span>
              )}
              <div className="inline-flex items-center gap-3 px-3 py-1 rounded-full bg-surface-raised border border-line-subtle text-[11px] font-medium text-content-secondary">
                <span className="inline-flex items-center gap-1.5">
                  <span className="w-2 h-2 rounded-full bg-emerald-500" />
                  <span>已掌握</span>
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <span className="w-2 h-2 rounded-full bg-[#D4AD72]" />
                  <span>进行中</span>
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <span className="w-2 h-2 rounded-full bg-slate-600 dark:bg-slate-400" />
                  <span>待点亮 · 悬浮查看依赖脉络</span>
                </span>
              </div>
            </div>
          </div>

          {/* 交互式 SVG 27 节点路线星图 */}
          <div
            className={`${
              fullHeight ? 'flex-1 min-h-0 flex items-center justify-center' : ''
            } overflow-x-auto overflow-y-hidden p-1 sm:p-1.5`}
            style={{
              backgroundImage:
                'radial-gradient(circle at 1px 1px, rgba(148, 163, 184, 0.2) 1px, transparent 0)',
              backgroundSize: '20px 20px',
            }}
          >
            <div
              className={`w-full min-w-[920px] ${
                fullHeight ? 'h-full flex items-center justify-center' : 'mx-auto'
              }`}
            >
              <svg
                viewBox="8 8 1264 524"
                preserveAspectRatio="xMidYMid meet"
                className={`w-full ${
                  fullHeight ? 'h-full' : 'h-auto'
                } select-none overflow-visible`}
                role="img"
                aria-label="开发者成长路线星图"
              >
                <defs>
                  <linearGradient id="ridgeLayerOne" x1="0" y1="1" x2="1" y2="0">
                    <stop offset="0%" stopColor="#0EA5E9" stopOpacity="0.06" />
                    <stop offset="55%" stopColor="#D4AD72" stopOpacity="0.08" />
                    <stop offset="100%" stopColor="#10B981" stopOpacity="0.12" />
                  </linearGradient>
                  <linearGradient id="ridgeLayerTwo" x1="0" y1="1" x2="1" y2="0">
                    <stop offset="0%" stopColor="#6366F1" stopOpacity="0.05" />
                    <stop offset="60%" stopColor="#1B3B6F" stopOpacity="0.07" />
                    <stop offset="100%" stopColor="#10B981" stopOpacity="0.1" />
                  </linearGradient>
                  <linearGradient id="ridgeLayerThree" x1="0" y1="1" x2="1" y2="0">
                    <stop offset="0%" stopColor="#0EA5E9" stopOpacity="0.03" />
                    <stop offset="100%" stopColor="#D4AD72" stopOpacity="0.09" />
                  </linearGradient>
                  <radialGradient id="hubGoldGlow" cx="50%" cy="50%" r="50%">
                    <stop offset="0%" stopColor="#D4AD72" stopOpacity="0.34" />
                    <stop offset="60%" stopColor="#D4AD72" stopOpacity="0.1" />
                    <stop offset="100%" stopColor="#D4AD72" stopOpacity="0" />
                  </radialGradient>
                  <radialGradient id="summitEmeraldGlow" cx="50%" cy="50%" r="50%">
                    <stop offset="0%" stopColor="#10B981" stopOpacity="0.34" />
                    <stop offset="55%" stopColor="#D4AD72" stopOpacity="0.14" />
                    <stop offset="100%" stopColor="#10B981" stopOpacity="0" />
                  </radialGradient>
                  <linearGradient id="trackFlowGrad" x1="0" y1="0" x2="1" y2="0">
                    <stop offset="0%" stopColor="#38BDF8" />
                    <stop offset="50%" stopColor="#D4AD72" />
                    <stop offset="100%" stopColor="#10B981" />
                  </linearGradient>
                  <filter id="pillShadow" x="-15%" y="-25%" width="130%" height="160%">
                    <feDropShadow
                      dx="0"
                      dy="1.5"
                      stdDeviation="2"
                      floodColor="#0F172A"
                      floodOpacity="0.08"
                    />
                  </filter>
                </defs>

                {/* 1. 四阶递进海拔分区框 + 顶部徽章 + 1~3阶底部达成标尺 */}
                {CAREER_STAGES.map((stage) => {
                  const zone = STAGE_ZONES[stage.id];
                  const stStyle = STAGE_STYLES[stage.id];
                  const isStageActive = activeStage === stage.id;
                  const stageNodes = CAREER_NODES.filter((n) => n.stage === stage.id);
                  const stageMastered = stageNodes.filter(
                    (n) => masteryMap[n.nodeId] === 'mastered'
                  ).length;
                  const stagePct =
                    stageNodes.length > 0 ? stageMastered / stageNodes.length : 0;

                  return (
                    <g key={stage.id}>
                      <rect
                        x={zone.x}
                        y={14}
                        width={zone.width}
                        height={512}
                        rx={16}
                        fill={stStyle.accentHex}
                        fillOpacity={isStageActive ? 0.055 : 0.015}
                        stroke={stStyle.accentHex}
                        strokeOpacity={isStageActive ? 0.42 : 0.14}
                        strokeWidth={isStageActive ? 1.4 : 1}
                        strokeDasharray={isStageActive ? undefined : '4 5'}
                      />

                      <g
                        role="button"
                        tabIndex={0}
                        onClick={() => handleSelectStage(stage.id)}
                        onKeyDown={(e) => {
                          if (e.key === 'Enter' || e.key === ' ') {
                            e.preventDefault();
                            handleSelectStage(stage.id);
                          }
                        }}
                        className="cursor-pointer focus:outline-none"
                      >
                        <rect
                          x={zone.badgeX}
                          y={18}
                          width={zone.badgeW}
                          height={54}
                          rx={12}
                          className="fill-white/95 dark:fill-slate-900/95 stroke-slate-300 dark:stroke-slate-700"
                          strokeWidth={1}
                          filter="url(#pillShadow)"
                        />
                        <text
                          x={zone.badgeX + 12}
                          y={35}
                          fontSize={10.5}
                          fontFamily={SVG_MONO_FONT}
                          fontWeight={700}
                          className={
                            stage.id === 'architecture'
                              ? 'fill-[#9A7234] dark:fill-[#E5C287]'
                              : undefined
                          }
                          fill={
                            stage.id === 'architecture' ? undefined : stStyle.accentHex
                          }
                        >
                          STAGE {stage.step}
                        </text>
                        <text
                          x={zone.badgeX + 66}
                          y={35}
                          fontSize={12.5}
                          fontWeight={700}
                          fontFamily={SVG_SANS_FONT}
                          className="fill-slate-800 dark:fill-slate-100"
                        >
                          {stage.id === 'synthesis'
                            ? 'AI 与 Agent'
                            : stage.label.replace(/^\d+\s*/, '')}
                        </text>
                        <text
                          x={zone.badgeX + zone.badgeW - 12}
                          y={35}
                          textAnchor="end"
                          fontSize={11.5}
                          fontFamily={SVG_MONO_FONT}
                          fontWeight={700}
                          className="fill-slate-600 dark:fill-slate-300"
                        >
                          {stageMastered}/{stageNodes.length}
                        </text>
                        <text
                          x={zone.badgeX + 12}
                          y={51}
                          fontSize={10}
                          fontFamily={SVG_SANS_FONT}
                          fontWeight={500}
                          className="fill-slate-500 dark:fill-slate-400"
                        >
                          {stage.shortTag}
                        </text>
                        <rect
                          x={zone.badgeX + 12}
                          y={61}
                          width={zone.badgeW - 24}
                          height={3.5}
                          rx={2}
                          className="fill-slate-200 dark:fill-slate-800"
                        />
                        <rect
                          x={zone.badgeX + 12}
                          y={61}
                          width={Math.max(4, Math.round((zone.badgeW - 24) * stagePct))}
                          height={3.5}
                          rx={2}
                          fill={stStyle.accentHex}
                        />
                      </g>

                      <text
                        x={zone.x + zone.width / 2}
                        y={512}
                        textAnchor="middle"
                        fontSize={11}
                        fontFamily={SVG_SANS_FONT}
                        fontWeight={500}
                        className="fill-slate-500/95 dark:fill-slate-400/95 pointer-events-none"
                      >
                        阶段目标：{stage.milestone}
                      </text>
                    </g>
                  );
                })}

                {/* 2. 分层阶梯山脊剪影与枢纽/顶峰同心等高线 */}
                <path
                  d="M 14 526 L 14 480 C 160 442, 260 412, 390 374 C 520 336, 650 278, 825 238 C 965 202, 1085 142, 1266 102 L 1266 526 Z"
                  fill="url(#ridgeLayerOne)"
                />
                <path
                  d="M 14 526 L 14 498 C 190 466, 320 426, 460 394 C 610 360, 725 312, 875 272 C 1020 232, 1135 180, 1266 154 L 1266 526 Z"
                  fill="url(#ridgeLayerTwo)"
                />
                <path
                  d="M 300 526 C 490 466, 660 400, 860 342 C 1020 296, 1150 240, 1266 212 L 1266 526 Z"
                  fill="url(#ridgeLayerThree)"
                />

                {[54, 88, 128].map((radius) => (
                  <circle
                    key={`hub-contour-${radius}`}
                    cx={926}
                    cy={224}
                    r={radius}
                    fill="none"
                    stroke="#D4AD72"
                    strokeOpacity={0.16}
                    strokeWidth={1}
                    strokeDasharray="3 6"
                  />
                ))}
                {[48, 84, 124].map((radius) => (
                  <circle
                    key={`summit-contour-${radius}`}
                    cx={1188}
                    cy={104}
                    r={radius}
                    fill="none"
                    stroke="#10B981"
                    strokeOpacity={0.16}
                    strokeWidth={1}
                    strokeDasharray="4 6"
                  />
                ))}

                <circle cx={926} cy={224} r={62} fill="url(#hubGoldGlow)" />
                <circle cx={1188} cy={104} r={68} fill="url(#summitEmeraldGlow)" />

                {/* 3. 平滑三次贝塞尔依赖脉络 */}
                {CAREER_EDGES.map((edge) => {
                  const fromNode = nodeById.get(edge.from);
                  const toNode = nodeById.get(edge.to);
                  if (!fromNode || !toNode) return null;

                  const mx = (fromNode.graphX + toNode.graphX) / 2;
                  const pathD = `M ${fromNode.graphX} ${fromNode.graphY} C ${mx} ${fromNode.graphY}, ${mx} ${toNode.graphY}, ${toNode.graphX} ${toNode.graphY}`;

                  const bothInTrack =
                    selectedTrack === 'all' ||
                    (fromNode.tracks.includes(selectedTrack) &&
                      toNode.tracks.includes(selectedTrack));

                  const touchesHighlight =
                    edge.from === highlightNodeId || edge.to === highlightNodeId;

                  const bothMastered =
                    masteryMap[fromNode.nodeId] === 'mastered' &&
                    masteryMap[toNode.nodeId] === 'mastered';

                  let stroke = '#94A3B8';
                  let strokeOpacity = edge.primary ? 0.36 : 0.2;
                  let strokeWidth = edge.primary ? 2.1 : 1.3;

                  if (!bothInTrack) {
                    strokeOpacity = 0.08;
                  } else if (touchesHighlight) {
                    stroke = '#D4AD72';
                    strokeOpacity = 0.95;
                    strokeWidth = 2.9;
                  } else if (bothMastered) {
                    stroke = '#10B981';
                    strokeOpacity = 0.85;
                    strokeWidth = 2.5;
                  } else if (selectedTrack !== 'all' && bothInTrack) {
                    stroke = 'url(#trackFlowGrad)';
                    strokeOpacity = 0.78;
                    strokeWidth = 2.3;
                  }

                  return (
                    <g key={`${edge.from}->${edge.to}`}>
                      <path
                        d={pathD}
                        fill="none"
                        stroke={stroke}
                        strokeOpacity={strokeOpacity}
                        strokeWidth={strokeWidth}
                        strokeLinecap="round"
                        style={{ transition: 'stroke-opacity 220ms ease, stroke-width 220ms ease' }}
                      />
                      {((selectedTrack !== 'all' && bothInTrack) || touchesHighlight) && (
                        <path
                          d={pathD}
                          fill="none"
                          stroke={touchesHighlight ? '#FDE68A' : '#FFFFFF'}
                          strokeOpacity={touchesHighlight ? 0.75 : 0.42}
                          strokeWidth={1.5}
                          strokeLinecap="round"
                          className="trajectory-flow-line"
                        />
                      )}
                    </g>
                  );
                })}

                {/* 4. 24 个可交互星轨节点 + 自适应胶囊标签 + 悬浮/选中副标 */}
                {CAREER_NODES.map((node) => {
                  const status = masteryMap[node.nodeId] || 'locked';
                  const isMastered = status === 'mastered';
                  const isLearning = status === 'learning';
                  const isSelected = focusedCareerNode.id === node.id;
                  const isHovered = hoveredNodeId === node.id;
                  const inTrack =
                    selectedTrack === 'all' || node.tracks.includes(selectedTrack);
                  const isHub = node.id === 'shift-ai-era';
                  const isSummit = node.id === 'c2-harness';

                  const nodeRadius = isHub || isSummit ? 10 : isSelected ? 9 : 7.8;
                  const pillW = estimatePillWidth(node.shortLabel, isMastered);
                  const pillH = 25;

                  const pillCenterX = isSummit
                    ? Math.min(node.graphX - 6, 1260 - pillW / 2)
                    : Math.max(20 + pillW / 2, Math.min(1260 - pillW / 2, node.graphX));
                  const pillCenterY = isSummit
                    ? 68
                    : node.labelSide === 'above'
                    ? node.graphY - 28
                    : node.graphY + 28;

                  const subLabelY =
                    isSummit
                      ? pillCenterY - 20
                      : node.labelSide === 'above'
                      ? pillCenterY - 20
                      : pillCenterY + 22;

                  const labelText = isMastered ? `✓ ${node.shortLabel}` : node.shortLabel;

                  return (
                    <g
                      key={node.id}
                      role="button"
                      tabIndex={0}
                      aria-label={`${node.name} (${isMastered ? '已掌握' : isLearning ? '进行中' : '未点亮'})`}
                      onClick={() => handleClickNode(node)}
                      onMouseEnter={() => setHoveredNodeId(node.id)}
                      onMouseLeave={() => setHoveredNodeId(null)}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter' || e.key === ' ') {
                          e.preventDefault();
                          handleClickNode(node);
                        }
                      }}
                      className="cursor-pointer focus:outline-none"
                      style={{
                        opacity: inTrack ? 1 : 0.22,
                        transition: 'opacity 220ms ease',
                      }}
                    >
                      {isHub && (
                        <>
                          <circle
                            cx={node.graphX}
                            cy={node.graphY}
                            r={18}
                            fill="none"
                            stroke="#D4AD72"
                            strokeOpacity={0.55}
                            strokeWidth={1.2}
                            strokeDasharray="3 3"
                          />
                          <polygon
                            points={`${node.graphX},${node.graphY - 14.5} ${node.graphX + 3.5},${node.graphY - 11} ${node.graphX},${node.graphY - 7.5} ${node.graphX - 3.5},${node.graphY - 11}`}
                            fill="#D4AD72"
                          />
                        </>
                      )}

                      {isSummit && (
                        <path
                          d={`M ${node.graphX} ${node.graphY - 17} L ${node.graphX + 3} ${node.graphY - 12} L ${node.graphX + 8} ${node.graphY - 9} L ${node.graphX + 3} ${node.graphY - 6} L ${node.graphX} ${node.graphY - 1} L ${node.graphX - 3} ${node.graphY - 6} L ${node.graphX - 8} ${node.graphY - 9} L ${node.graphX - 3} ${node.graphY - 12} Z`}
                          fill="#10B981"
                          fillOpacity={0.28}
                        />
                      )}

                      {(isSelected || isLearning || isHovered) && (
                        <circle
                          cx={node.graphX}
                          cy={node.graphY}
                          r={nodeRadius + (isSelected ? 6.5 : 4.5)}
                          fill="none"
                          stroke={
                            isSelected
                              ? '#D4AD72'
                              : isMastered
                              ? '#10B981'
                              : '#D4AD72'
                          }
                          strokeWidth={1.6}
                          className="trajectory-pulse-ring"
                        />
                      )}

                      <circle
                        cx={node.graphX}
                        cy={node.graphY}
                        r={nodeRadius}
                        fill={
                          isMastered
                            ? '#10B981'
                            : isLearning
                            ? '#D4AD72'
                            : isSelected
                            ? '#1B3B6F'
                            : '#475569'
                        }
                        stroke={isSelected ? '#FDE68A' : '#FFFFFF'}
                        strokeWidth={isSelected ? 2.4 : 1.7}
                      />

                      {isMastered && (
                        <path
                          d={`M ${node.graphX - 3} ${node.graphY + 0.2} L ${node.graphX - 0.7} ${node.graphY + 2.6} L ${node.graphX + 3.4} ${node.graphY - 2.2}`}
                          fill="none"
                          stroke="#FFFFFF"
                          strokeWidth={1.7}
                          strokeLinecap="round"
                          strokeLinejoin="round"
                        />
                      )}

                      <rect
                        x={pillCenterX - pillW / 2}
                        y={pillCenterY - pillH / 2}
                        width={pillW}
                        height={pillH}
                        rx={10}
                        filter="url(#pillShadow)"
                        className={
                          isSelected
                            ? 'fill-[#1B3B6F] stroke-[#D4AD72] dark:fill-[#1E3A8A]'
                            : isMastered
                            ? 'fill-emerald-50/95 stroke-emerald-500/70 dark:fill-emerald-950/90 dark:stroke-emerald-400/60'
                            : isLearning
                            ? 'fill-amber-50/95 stroke-[#D4AD72]/80 dark:fill-amber-950/90 dark:stroke-[#D4AD72]/70'
                            : 'fill-white/95 stroke-slate-300 dark:fill-slate-900/95 dark:stroke-slate-600'
                        }
                        strokeWidth={isSelected ? 1.5 : 1}
                      />
                      <text
                        x={pillCenterX}
                        y={pillCenterY + 4.2}
                        textAnchor="middle"
                        fontSize={12}
                        fontFamily={SVG_SANS_FONT}
                        fontWeight={isSelected || isMastered ? 700 : 600}
                        className={
                          isSelected
                            ? 'fill-white'
                            : isMastered
                            ? 'fill-emerald-800 dark:fill-emerald-200'
                            : isLearning
                            ? 'fill-amber-900 dark:fill-amber-200'
                            : 'fill-slate-800 dark:fill-slate-100'
                        }
                      >
                        {labelText}
                      </text>

                      <text
                        x={pillCenterX}
                        y={subLabelY}
                        textAnchor="middle"
                        fontSize={isSelected || isHovered ? 10 : 9.5}
                        fontFamily={SVG_MONO_FONT}
                        fontWeight={isSelected || isHovered ? 600 : 500}
                        className={
                          isSelected || isHovered
                            ? 'fill-[#9A7234] dark:fill-[#E8CA96] pointer-events-none'
                            : 'fill-slate-400/90 dark:fill-slate-500 pointer-events-none'
                        }
                      >
                        {node.subLabel}
                      </text>
                    </g>
                  );
                })}

                {/* 5. 小黑猫坐标滑行徽记 */}
                <g
                  aria-hidden="true"
                  style={{
                    transform: `translate(${catTargetX}px, ${catTargetY}px)`,
                    transition: 'transform 520ms cubic-bezier(0.22, 1, 0.36, 1)',
                    pointerEvents: 'none',
                  }}
                >
                  <circle cx={0} cy={0} r={13} fill="#D4AD72" fillOpacity={0.22} />
                  <polygon points="-7,-3 -9,-11 -2,-7" fill="#181E29" stroke="#D4AD72" strokeWidth={1} />
                  <polygon points="7,-3 9,-11 2,-7" fill="#181E29" stroke="#D4AD72" strokeWidth={1} />
                  <circle cx={0} cy={0} r={7.5} fill="#181E29" stroke="#D4AD72" strokeWidth={1.2} />
                  <path d="M -3.8 1.8 Q 0 -1 3.8 1.8 Q 3.8 5.5 0 6 Q -3.8 5.5 -3.8 1.8 Z" fill="#F8F5EE" />
                  <circle cx={-2.6} cy={-1} r={1.3} fill="#FBBF24" />
                  <circle cx={2.6} cy={-1} r={1.3} fill="#FBBF24" />
                </g>
              </svg>
            </div>
          </div>

          {/* 底部学习指挥台：按钮上移首行右端对齐，下方全宽展示内容与前后置跳转 */}
          <div className="px-4 sm:px-5 py-2 space-y-1.5 border-t border-line-subtle bg-surface-raised/95 shrink-0">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex flex-wrap items-center gap-1.5">
                {CAREER_STAGES.map((st) => {
                  const active = st.id === activeStage;
                  const stStyle = STAGE_STYLES[st.id];
                  return (
                    <button
                      key={st.id}
                      type="button"
                      onClick={() => handleSelectStage(st.id)}
                      className={`px-2.5 py-1 rounded-lg text-[11px] font-semibold transition border ${
                        active
                          ? `${stStyle.pillActive} shadow-xs`
                          : 'bg-surface-muted/80 text-content-secondary border-line-subtle hover:text-content-primary'
                      }`}
                    >
                      {st.label}
                    </button>
                  );
                })}
              </div>

              <div className="flex items-center gap-1.5 shrink-0">
                <button
                  type="button"
                  onClick={handleTogglePlay}
                  className="inline-flex items-center gap-1.5 px-3 py-1 rounded-xl bg-[#D4AD72] hover:bg-[#e0bd86] text-[#0E1116] text-xs font-bold shadow-xs transition"
                >
                  {isPlaying ? <Pause className="w-3.5 h-3.5" /> : <Play className="w-3.5 h-3.5" />}
                  <span>{isPlaying ? '暂停导览' : '循迹导览'}</span>
                </button>
                <button
                  type="button"
                  onClick={() => setPlaySpeed((s) => (s === 1 ? 1.5 : 1))}
                  className="px-2 py-1 rounded-xl bg-surface-muted border border-line-subtle text-[11px] font-mono font-bold text-content-primary"
                >
                  {playSpeed}x
                </button>
              </div>
            </div>

            <div className="px-3.5 py-2 rounded-xl bg-surface-muted/70 border border-line-subtle flex flex-col justify-between gap-1.5 lg:h-[164px]">
              {/* 第 1 行：左侧标题与技术栈 + 右侧操作按钮 */}
              <div className="flex flex-wrap lg:flex-nowrap items-center justify-between gap-2 lg:h-[28px] shrink-0">
                <div className="flex items-center gap-2 text-xs min-w-0 overflow-hidden">
                  <span className="font-mono font-bold text-[#9A7234] dark:text-[#D4AD72] shrink-0">
                    {activeStageMeta.label}
                  </span>
                  <span className="text-content-muted shrink-0">·</span>
                  <span className="text-sm font-bold text-content-primary shrink-0">
                    {focusedCareerNode.name}
                  </span>
                  <div className="hidden sm:flex items-center gap-1 overflow-hidden">
                    {focusedCareerNode.techStack.map((tech) => (
                      <span
                        key={tech}
                        className="px-1.5 py-0.5 rounded bg-surface-raised border border-line-subtle text-[10px] font-mono text-content-secondary shrink-0"
                      >
                        {tech}
                      </span>
                    ))}
                  </div>
                </div>

                <div className="flex flex-wrap items-center gap-1.5 shrink-0">
                  <button
                    type="button"
                    onClick={() => {
                      const cur = masteryMap[focusedCareerNode.nodeId] || 'locked';
                      onSetMastery(
                        focusedCareerNode.nodeId,
                        cur === 'mastered' ? 'learning' : 'mastered'
                      );
                    }}
                    className="px-2.5 py-1 rounded-lg text-[11px] font-semibold bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 border border-emerald-500/30 hover:bg-emerald-500/25 transition"
                  >
                    {(masteryMap[focusedCareerNode.nodeId] || 'locked') === 'mastered'
                      ? '✓ 已掌握'
                      : '点亮当前节点'}
                  </button>
                  {focusedCareerNode.atlasHref &&
                    (onOpenAtlasItem && parsedAtlasLink ? (
                      <button
                        type="button"
                        onClick={() =>
                          onOpenAtlasItem(parsedAtlasLink.domain, parsedAtlasLink.item)
                        }
                        className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-[11px] font-semibold bg-surface-raised text-content-primary border border-line-subtle hover:border-[#D4AD72]/50 transition"
                      >
                        <Sparkles className="w-3 h-3 text-[#D4AD72]" />
                        <span>图鉴溯源</span>
                      </button>
                    ) : (
                      <Link
                        href={focusedCareerNode.atlasHref}
                        className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-[11px] font-semibold bg-surface-raised text-content-primary border border-line-subtle hover:border-[#D4AD72]/50 transition"
                      >
                        <Sparkles className="w-3 h-3 text-[#D4AD72]" />
                        <span>图鉴溯源</span>
                      </Link>
                    ))}
                  {focusedCareerNode.practiceHref && (
                    <Link
                      href={focusedCareerNode.practiceHref}
                      className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-[11px] font-semibold bg-surface-raised text-content-primary border border-line-subtle hover:border-sky-500/50 transition"
                    >
                      <Code2 className="w-3 h-3 text-sky-500" />
                      <span>闯关 / 实操</span>
                    </Link>
                  )}
                  <Link
                    href={focusedCareerNode.studyHref}
                    className="inline-flex items-center gap-1 px-3 py-1 rounded-lg text-[11px] font-bold bg-brand-primary text-content-inverse hover:bg-brand-hover transition"
                  >
                    <BookOpen className="w-3 h-3" />
                    <span>进入学习</span>
                    <ArrowRight className="w-3 h-3" />
                  </Link>
                </div>
              </div>

              {/* 第 2 行：单行简介 */}
              <p
                title={focusedCareerNode.summary}
                className="text-xs text-content-secondary leading-[22px] lg:h-[22px] shrink-0 lg:truncate"
              >
                {focusedCareerNode.summary}
              </p>

              {/* 第 3 行：独立实战产出徽条 */}
              <div className="flex items-center lg:h-[26px] shrink-0 min-w-0">
                <div
                  title={focusedCareerNode.deliverable}
                  className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded-md bg-[#D4AD72]/12 border border-[#D4AD72]/35 text-[11px] text-[#8A6220] dark:text-[#F3D39B] max-w-full min-w-0"
                >
                  <Target className="w-3 h-3 shrink-0" />
                  <span className="font-semibold shrink-0">实战产出：</span>
                  <span className="truncate">{focusedCareerNode.deliverable}</span>
                </div>
              </div>

              {/* 第 4 行：前置与进阶脉络行（固定单行不折行，隐藏垂直滚动条） */}
              <div className="flex items-center gap-1.5 flex-nowrap overflow-x-auto overflow-y-hidden lg:h-[26px] shrink-0 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
                {focusedCareerNode.prerequisites.map((preName) => {
                  const preNode = nodeByName.get(preName);
                  return preNode ? (
                    <button
                      key={`pre-${preName}`}
                      type="button"
                      onClick={() => handleClickNode(preNode)}
                      className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-sky-500/10 hover:bg-sky-500/20 border border-sky-500/25 text-[10.5px] font-medium text-sky-700 dark:text-sky-300 transition shrink-0"
                    >
                      <span>前置：{preName}</span>
                    </button>
                  ) : null;
                })}
                {focusedCareerNode.nextSteps.map((nextName) => {
                  const nextNode = nodeByName.get(nextName);
                  return nextNode ? (
                    <button
                      key={`next-${nextName}`}
                      type="button"
                      onClick={() => handleClickNode(nextNode)}
                      className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-emerald-500/10 hover:bg-emerald-500/20 border border-emerald-500/25 text-[10.5px] font-medium text-emerald-700 dark:text-emerald-300 transition shrink-0"
                    >
                      <span>进阶：{nextName} →</span>
                    </button>
                  ) : null;
                })}
              </div>

              {/* 第 5 行：核心要点行（固定单行不折行，隐藏垂直滚动条） */}
              <div className="flex items-center gap-1.5 flex-nowrap overflow-x-auto overflow-y-hidden lg:h-[26px] shrink-0 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
                <span className="text-[10.5px] font-semibold text-content-muted shrink-0">
                  核心要点：
                </span>
                {focusedCareerNode.keyPoints.map((kp) => (
                  <span
                    key={kp}
                    className="px-2 py-0.5 rounded-md bg-surface-raised border border-line-subtle text-[10.5px] text-content-muted shrink-0"
                  >
                    {kp}
                  </span>
                ))}
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
