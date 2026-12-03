'use client';

import React, { useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import {
  ArrowRight,
  BookOpen,
  Compass,
  LayoutGrid,
  Pause,
  Play,
  Sparkles,
} from 'lucide-react';
import {
  AI_CODING_TOOL_ITEMS,
  CAREER_NODES,
  CAREER_STAGES,
  type CareerNode,
  type CareerStageId,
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

const CURVE1_PATH = 'M 126 448 C 224 382, 328 224, 430 76';
const DECLINE_FORK_PATH = 'M 430 76 C 464 98, 480 172, 496 244';
const SHIFT_TRANSITION_PATH =
  'M 430 76 C 464 106, 474 282, 522 318 C 562 346, 588 362, 612 354';
const CURVE2_PATH = 'M 612 354 C 654 314, 698 162, 776 86';
const CONTINUE_PATH = 'M 776 86 Q 822 62 876 52';

const STAGE_X_ANNOTATIONS = [
  { x: 156, label: '入门夯基' },
  { x: 276, label: 'CS 四大件' },
  { x: 384, label: '工程实战' },
  { x: 522, label: 'AI 分水岭' },
  { x: 735, label: '智能体第二曲线' },
] as const;

function getPhaseRingColor(phase: CareerNode['phase']): string {
  if (phase === 'curve2') return '#10b981';
  if (phase === 'shift') return '#f43f5e';
  return '#38bdf8';
}

function MiniHeweiCat({ x, y }: { x: number; y: number }) {
  return (
    <g
      style={{
        transform: `translate(${x}px, ${y - 24}px)`,
        transition: 'transform 0.55s cubic-bezier(0.22, 1, 0.36, 1)',
      }}
      className="pointer-events-none"
    >
      <ellipse cx="0" cy="21" rx="13" ry="4" fill="#D4AD72" fillOpacity="0.34" />
      <path
        d="M 8 15 Q 17 11 16 3"
        fill="none"
        stroke="#181E29"
        strokeWidth="3.2"
        strokeLinecap="round"
      />
      <ellipse cx="0" cy="11" rx="9" ry="8" fill="#181E29" stroke="#D4AD72" strokeWidth="1" />
      <ellipse cx="0" cy="13" rx="4.5" ry="5" fill="#F8F5EE" />
      <polygon points="-9,-2 -11,-12 -2,-6" fill="#181E29" stroke="#D4AD72" strokeWidth="0.9" />
      <polygon points="9,-2 11,-12 2,-6" fill="#181E29" stroke="#D4AD72" strokeWidth="0.9" />
      <polygon points="-8,-4 -9,-9 -4,-6" fill="#F4A5AE" />
      <polygon points="8,-4 9,-9 4,-6" fill="#F4A5AE" />
      <circle cx="0" cy="0" r="9.5" fill="#181E29" stroke="#D4AD72" strokeWidth="1.1" />
      <path d="M -5 2 Q 0 -1 5 2 Q 6 8 0 9 Q -6 8 -5 2 Z" fill="#F8F5EE" />
      <circle cx="-3.6" cy="-1.2" r="2" fill="#FBBF24" />
      <circle cx="3.6" cy="-1.2" r="2" fill="#FBBF24" />
      <circle cx="-3.6" cy="-1.2" r="1" fill="#0F172A" />
      <circle cx="3.6" cy="-1.2" r="1" fill="#0F172A" />
      <circle cx="-4.1" cy="-1.8" r="0.5" fill="#FFFFFF" />
      <circle cx="3.1" cy="-1.8" r="0.5" fill="#FFFFFF" />
      <polygon points="-1.3,2.3 1.3,2.3 0,3.8" fill="#F472B6" />
      <circle cx="0" cy="8.5" r="2.1" fill="#D4AD72" />
    </g>
  );
}

function estimateLabelWidth(text: string): number {
  let w = 0;
  for (const ch of text) {
    w += ch.charCodeAt(0) > 127 ? 10.2 : 6.2;
  }
  return Math.max(58, Math.round(w + 18));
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
  const [isPlaying, setIsPlaying] = useState(false);
  const [playSpeed, setPlaySpeed] = useState<1 | 1.5>(1);
  const [playStepIdx, setPlayStepIdx] = useState<number | null>(null);
  const [activeStage, setActiveStage] = useState<CareerStageId>('ai-shift');
  const [isDark, setIsDark] = useState(false);

  useEffect(() => {
    const syncTheme = () => {
      setIsDark(document.body.classList.contains('dark'));
    };
    syncTheme();
    const obs = new MutationObserver(syncTheme);
    obs.observe(document.body, { attributes: true, attributeFilter: ['class'] });
    return () => obs.disconnect();
  }, []);

  const palette = useMemo(
    () =>
      isDark
        ? {
            gridLine: 'rgba(148, 163, 184, 0.14)',
            axisLine: 'rgba(148, 163, 184, 0.42)',
            axisText: '#94A3B8',
            cardBg: '#0F172A',
            cardBorder: 'rgba(212, 173, 114, 0.45)',
            cardTitle: '#F2EDE4',
            cardSub: '#94A3B8',
            toolBoxBg: '#11192D',
            toolBoxBorder: 'rgba(99, 102, 241, 0.45)',
            toolChipBg: '#1E293B',
            toolChipBorder: 'rgba(255, 255, 255, 0.14)',
            toolChipText: '#E2E8F0',
            pillBg: '#111827',
            pillBorder: 'rgba(255, 255, 255, 0.18)',
            pillText: '#F1F5F9',
            pillMasteredBg: '#064E3B',
            pillMasteredBorder: 'rgba(52, 211, 153, 0.55)',
            pillMasteredText: '#A7F3D0',
            pillLearningBg: '#422006',
            pillLearningBorder: 'rgba(212, 173, 114, 0.65)',
            pillLearningText: '#FDE68A',
            pillSelectedBg: '#1E3A8A',
            pillSelectedBorder: '#38BDF8',
            pillSelectedText: '#FFFFFF',
            shiftStroke: 'rgba(148, 163, 184, 0.55)',
            declineText: '#FDA4AF',
            declineSub: 'rgba(253, 164, 175, 0.8)',
            continueText: '#D4AD72',
          }
        : {
            gridLine: 'rgba(15, 29, 51, 0.08)',
            axisLine: 'rgba(15, 29, 51, 0.35)',
            axisText: '#475569',
            cardBg: '#FFFFFF',
            cardBorder: 'rgba(212, 173, 114, 0.65)',
            cardTitle: '#0F1D33',
            cardSub: '#64748B',
            toolBoxBg: '#FFFFFF',
            toolBoxBorder: 'rgba(27, 59, 111, 0.22)',
            toolChipBg: '#F8FAFC',
            toolChipBorder: 'rgba(15, 29, 51, 0.12)',
            toolChipText: '#0F1D33',
            pillBg: '#FFFFFF',
            pillBorder: 'rgba(15, 29, 51, 0.16)',
            pillText: '#0F1D33',
            pillMasteredBg: '#ECFDF5',
            pillMasteredBorder: 'rgba(16, 185, 129, 0.55)',
            pillMasteredText: '#065F46',
            pillLearningBg: '#FFFBEB',
            pillLearningBorder: 'rgba(212, 173, 114, 0.75)',
            pillLearningText: '#92400E',
            pillSelectedBg: '#1B3B6F',
            pillSelectedBorder: '#D4AD72',
            pillSelectedText: '#FFFFFF',
            shiftStroke: 'rgba(71, 85, 105, 0.45)',
            declineText: '#E11D48',
            declineSub: '#BE123C',
            continueText: '#9A7234',
          },
    [isDark]
  );

  const progressSummary = useMemo(() => {
    const totalCount = CAREER_NODES.length;
    const masteredCount = CAREER_NODES.filter(
      (n) => masteryMap[n.nodeId] === 'mastered'
    ).length;
    const remainingSecondCurve = CAREER_NODES.filter(
      (n) => n.phase === 'curve2' && masteryMap[n.nodeId] !== 'mastered'
    ).length;
    const defaultCatNode =
      CAREER_NODES.find((n) => masteryMap[n.nodeId] === 'learning') ||
      [...CAREER_NODES]
        .reverse()
        .find((n) => masteryMap[n.nodeId] === 'mastered') ||
      CAREER_NODES[0];
    return { totalCount, masteredCount, remainingSecondCurve, defaultCatNode };
  }, [masteryMap]);

  useEffect(() => {
    if (!isPlaying || CAREER_NODES.length === 0) return;
    const ms = Math.round(1250 / playSpeed);
    const timer = window.setInterval(() => {
      setPlayStepIdx((prev) => {
        const next = prev === null ? 0 : prev + 1;
        if (next >= CAREER_NODES.length) {
          setIsPlaying(false);
          return prev;
        }
        const target = CAREER_NODES[next];
        if (target) {
          setActiveStage(target.stage);
          onSelectNodeId(target.nodeId);
        }
        return next;
      });
    }, ms);
    return () => window.clearInterval(timer);
  }, [isPlaying, playSpeed, onSelectNodeId]);

  const handleTogglePlay = () => {
    if (isPlaying) {
      setIsPlaying(false);
      return;
    }
    setPlayStepIdx(0);
    if (CAREER_NODES[0]) {
      setActiveStage(CAREER_NODES[0].stage);
      onSelectNodeId(CAREER_NODES[0].nodeId);
    }
    setIsPlaying(true);
  };

  const handleSelectStage = (stageId: CareerStageId) => {
    setIsPlaying(false);
    setActiveStage(stageId);
    const matchIdx = CAREER_NODES.findIndex((n) => n.stage === stageId);
    if (matchIdx >= 0) {
      setPlayStepIdx(matchIdx);
      onSelectNodeId(CAREER_NODES[matchIdx].nodeId);
    }
  };

  const handleClickNode = (node: CareerNode) => {
    setIsPlaying(false);
    setActiveStage(node.stage);
    const idx = CAREER_NODES.findIndex((n) => n.id === node.id);
    if (idx >= 0) setPlayStepIdx(idx);
    onSelectNodeId(node.nodeId);
  };

  const catTargetNode: CareerNode =
    (isPlaying && playStepIdx !== null && CAREER_NODES[playStepIdx]) ||
    (playStepIdx !== null && CAREER_NODES[playStepIdx]) ||
    progressSummary.defaultCatNode ||
    CAREER_NODES[0];

  const activeStageMeta =
    CAREER_STAGES.find((s) => s.id === activeStage) || CAREER_STAGES[3];

  const focusedCareerNode =
    CAREER_NODES.find((n) => n.nodeId === selectedNodeId) || catTargetNode;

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

  const headerBar = (
    <div className="px-4 sm:px-5 py-3 flex flex-wrap items-center justify-between gap-2.5 border-b border-black/10 dark:border-white/10 bg-white/75 dark:bg-[#101827]/90">
      <div className="flex flex-wrap items-center gap-2.5 min-w-0">
        <span className="inline-flex items-center gap-1.5 text-xs font-bold text-content-primary">
          <Sparkles className="w-3.5 h-3.5 text-[#D4AD72]" />
          <span>AI 时代开发者跃迁航图</span>
        </span>
        <span className="hidden sm:inline-block w-px h-3.5 bg-line-subtle" />
        <span className="font-mono text-[11px] text-content-muted tabular-nums">
          总计 {progressSummary.totalCount} 阶 · 已掌握 {progressSummary.masteredCount}/
          {progressSummary.totalCount} · 第二曲线剩余{' '}
          <strong className="text-[#9A7234] dark:text-[#D4AD72]">
            {progressSummary.remainingSecondCurve}
          </strong>{' '}
          阶
        </span>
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
          <span>跃迁航图剧场</span>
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
          <span>经典卡片列表</span>
        </button>
      </div>
    </div>
  );

  return (
    <div className={fullHeight ? 'h-full flex flex-col min-h-0' : 'space-y-4'}>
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
          className={`rounded-2xl overflow-hidden border border-line-subtle shadow-xl bg-[#FAF7F0]/95 dark:bg-[#0B1120]/95 backdrop-blur-md ${
            fullHeight ? 'flex-1 min-h-0 flex flex-col' : ''
          }`}
        >
          {headerBar}
          {/* 核心双峰跃迁交互 SVG 画布 */}
          <div
            className={
              fullHeight
                ? 'relative flex-1 min-h-0 flex items-center justify-center overflow-x-auto overflow-y-hidden px-2 py-1'
                : 'relative w-full overflow-x-auto'
            }
          >
            <svg
              viewBox="0 0 920 510"
              preserveAspectRatio="xMidYMid meet"
              className={
                fullHeight
                  ? 'w-full h-full max-h-full min-w-[600px] select-none block'
                  : 'w-full min-w-[680px] h-auto select-none block'
              }
              role="img"
              aria-label="AI 时代开发者多轨跃迁航图"
            >
              <defs>
                <linearGradient id="curve1Grad" x1="0%" y1="100%" x2="100%" y2="0%">
                  <stop offset="0%" stopColor="#0ea5e9" />
                  <stop offset="65%" stopColor="#6366f1" />
                  <stop offset="100%" stopColor="#D4AD72" />
                </linearGradient>
                <linearGradient id="curve2Grad" x1="0%" y1="100%" x2="100%" y2="0%">
                  <stop offset="0%" stopColor="#8b5cf6" />
                  <stop offset="55%" stopColor="#D4AD72" />
                  <stop offset="100%" stopColor="#10b981" />
                </linearGradient>
                <radialGradient id="curve1Glow" cx="50%" cy="50%" r="50%">
                  <stop offset="0%" stopColor="#38bdf8" stopOpacity={isDark ? 0.2 : 0.14} />
                  <stop offset="100%" stopColor="#38bdf8" stopOpacity="0" />
                </radialGradient>
                <radialGradient id="curve2Glow" cx="50%" cy="50%" r="50%">
                  <stop offset="0%" stopColor="#10b981" stopOpacity={isDark ? 0.2 : 0.14} />
                  <stop offset="100%" stopColor="#10b981" stopOpacity="0" />
                </radialGradient>
                <filter id="softGlow" x="-20%" y="-20%" width="140%" height="140%">
                  <feGaussianBlur stdDeviation="3" result="blur" />
                  <feMerge>
                    <feMergeNode in="blur" />
                    <feMergeNode in="SourceGraphic" />
                  </feMerge>
                </filter>
                <filter id="pillShadow" x="-15%" y="-20%" width="130%" height="150%">
                  <feDropShadow
                    dx="0"
                    dy="2"
                    stdDeviation="2.2"
                    floodColor={isDark ? '#000000' : '#0F1D33'}
                    floodOpacity={isDark ? 0.38 : 0.09}
                  />
                </filter>
              </defs>

              {/* 双峰环境柔光光晕 */}
              <circle cx="415" cy="145" r="145" fill="url(#curve1Glow)" />
              <circle cx="745" cy="145" r="150" fill="url(#curve2Glow)" />

              {/* 坐标系与背景网格 */}
              <g stroke={palette.gridLine} strokeWidth="1">
                {[120, 210, 300, 390].map((y) => (
                  <line key={y} x1="36" y1={y} x2="888" y2={y} strokeDasharray="4 6" />
                ))}
              </g>
              <line
                x1="36"
                y1="472"
                x2="892"
                y2="472"
                stroke={palette.axisLine}
                strokeWidth="1.4"
              />
              <line
                x1="36"
                y1="472"
                x2="36"
                y2="28"
                stroke={palette.axisLine}
                strokeWidth="1.4"
              />
              <polygon points="36,22 32,31 40,31" fill={palette.axisLine} />
              <text
                x="46"
                y="26"
                fontSize="10.5"
                fontWeight="600"
                fill={palette.axisText}
                className="font-mono"
              >
                工程深度与不可替代性
              </text>

              {/* 左峰顶部气泡（与左侧 Y 轴标题及下方节点彻底错开） */}
              <g filter="url(#pillShadow)">
                <rect
                  x="192"
                  y="14"
                  width="174"
                  height="38"
                  rx="10"
                  fill={palette.cardBg}
                  stroke={palette.cardBorder}
                  strokeWidth="1.2"
                />
                <text
                  x="279"
                  y="30"
                  textAnchor="middle"
                  fontSize="10.5"
                  fontWeight="700"
                  fill={palette.cardTitle}
                >
                  传统工程积累巅峰
                </text>
                <text
                  x="279"
                  y="44"
                  textAnchor="middle"
                  fontSize="9.2"
                  fill={palette.cardSub}
                >
                  “曾以为自己已不可替代”
                </text>
                <path
                  d="M 366 34 Q 402 38 422 65"
                  fill="none"
                  stroke="#D4AD72"
                  strokeWidth="1.4"
                  strokeDasharray="3 3"
                />
              </g>

              {/* 双轨分叉对比：下行虚线衰退路径 */}
              <path
                d={DECLINE_FORK_PATH}
                fill="none"
                stroke="#f43f5e"
                strokeOpacity="0.72"
                strokeWidth="1.9"
                strokeDasharray="5 4"
              />
              <circle cx="496" cy="244" r="3.6" fill="#f43f5e" />
              <text
                x="505"
                y="238"
                fontSize="9.5"
                fontWeight="700"
                fill={palette.declineText}
              >
                仅写表层 CRUD
              </text>
              <text
                x="505"
                y="251"
                fontSize="8.8"
                fill={palette.declineSub}
              >
                易被编码工具替代
              </text>

              {/* 第一曲线发光主轨迹 */}
              <path
                d={CURVE1_PATH}
                fill="none"
                stroke="url(#curve1Grad)"
                strokeWidth="3.2"
                strokeLinecap="round"
                filter="url(#softGlow)"
              />

              {/* 转折谷底与第二曲线跃迁 */}
              <path
                d={SHIFT_TRANSITION_PATH}
                fill="none"
                stroke={palette.shiftStroke}
                strokeWidth="2.2"
                strokeDasharray="4 3"
              />
              <path
                d={CURVE2_PATH}
                fill="none"
                stroke="url(#curve2Grad)"
                strokeWidth="3.5"
                strokeLinecap="round"
                filter="url(#softGlow)"
              />
              <path
                d={CONTINUE_PATH}
                fill="none"
                stroke="#10b981"
                strokeWidth="2"
                strokeDasharray="4 4"
              />
              <polygon points="874,48 883,51 876,57" fill="#10b981" />
              <text
                x="784"
                y="42"
                fontSize="10.5"
                fontWeight="700"
                fill={palette.continueText}
              >
                ……攀登，还在继续
              </text>

              {/* AI 编程时代工具矩阵框（国产 × 全球 4×2 矩阵，带品牌色点） */}
              <g filter="url(#pillShadow)">
                <rect
                  x="328"
                  y="378"
                  width="312"
                  height="84"
                  rx="14"
                  fill={palette.toolBoxBg}
                  stroke={palette.toolBoxBorder}
                  strokeWidth="1.2"
                />
                <text
                  x="484"
                  y="396"
                  textAnchor="middle"
                  fontSize="10"
                  fontWeight="700"
                  fill={palette.cardTitle}
                >
                  国产 × 全球 AI 编程时代工具杠杆
                </text>
                {AI_CODING_TOOL_ITEMS.map((tool, i) => {
                  const col = i % 4;
                  const row = Math.floor(i / 4);
                  const bx = 336 + col * 75;
                  const by = 406 + row * 26;
                  return (
                    <g key={tool.name}>
                      <rect
                        x={bx}
                        y={by}
                        width="71"
                        height="20"
                        rx="6"
                        fill={palette.toolChipBg}
                        stroke={palette.toolChipBorder}
                        strokeWidth="0.9"
                      />
                      <circle cx={bx + 9} cy={by + 10} r="2.6" fill={tool.color} />
                      <text
                        x={bx + 15.5}
                        y={by + 13.3}
                        fontSize="8.4"
                        fontWeight="600"
                        fill={palette.toolChipText}
                        className="font-mono"
                      >
                        {tool.name}
                      </text>
                    </g>
                  );
                })}
              </g>

              {/* X 轴阶段刻度标签 */}
              <g>
                {STAGE_X_ANNOTATIONS.map((mark) => (
                  <text
                    key={mark.label}
                    x={mark.x}
                    y="492"
                    textAnchor="middle"
                    fontSize="9.5"
                    fontWeight="600"
                    fill={palette.axisText}
                    opacity="0.85"
                  >
                    {mark.label}
                  </text>
                ))}
              </g>

              {/* 18 个可交互航图节点（全量高清展示） */}
              {CAREER_NODES.map((node) => {
                const status = masteryMap[node.nodeId] || 'locked';
                const isSelected =
                  selectedNodeId === node.nodeId || focusedCareerNode?.id === node.id;
                const isStageFocused = node.stage === activeStage;

                const fillColor =
                  status === 'mastered'
                    ? '#10b981'
                    : status === 'learning'
                    ? '#D4AD72'
                    : node.phase === 'shift'
                    ? '#f43f5e'
                    : '#64748B';

                const labelText =
                  status === 'mastered' ? `✓ ${node.shortLabel}` : node.shortLabel;
                const labelWidth = estimateLabelWidth(labelText);

                let pillX: number;
                let pillY: number;
                if (node.phase === 'shift') {
                  pillX = node.x - labelWidth / 2;
                  pillY = node.y - 32;
                } else if (node.phase === 'curve2') {
                  pillX = node.x + 12;
                  pillY = node.y - 10.5;
                } else {
                  pillX = node.x - 12 - labelWidth;
                  pillY = node.y - 10.5;
                }

                const pillBg = isSelected
                  ? palette.pillSelectedBg
                  : status === 'mastered'
                  ? palette.pillMasteredBg
                  : status === 'learning'
                  ? palette.pillLearningBg
                  : palette.pillBg;
                const pillBorder = isSelected
                  ? palette.pillSelectedBorder
                  : status === 'mastered'
                  ? palette.pillMasteredBorder
                  : status === 'learning'
                  ? palette.pillLearningBorder
                  : palette.pillBorder;
                const pillTextColor = isSelected
                  ? palette.pillSelectedText
                  : status === 'mastered'
                  ? palette.pillMasteredText
                  : status === 'learning'
                  ? palette.pillLearningText
                  : palette.pillText;

                return (
                  <g
                    key={node.id}
                    opacity={1}
                    onClick={() => handleClickNode(node)}
                    className="cursor-pointer"
                  >
                    {isSelected && (
                      <circle
                        cx={node.x}
                        cy={node.y}
                        r="10.5"
                        fill="none"
                        stroke="#38bdf8"
                        strokeWidth="2"
                        className="animate-pulse"
                      />
                    )}
                    {isStageFocused && !isSelected && (
                      <circle
                        cx={node.x}
                        cy={node.y}
                        r="8.5"
                        fill="none"
                        stroke={getPhaseRingColor(node.phase)}
                        strokeOpacity="0.65"
                        strokeWidth="1.4"
                      />
                    )}

                    <circle
                      cx={node.x}
                      cy={node.y}
                      r={node.phase === 'shift' ? 6.4 : 5.2}
                      fill={fillColor}
                      stroke="#FFFFFF"
                      strokeWidth="1.6"
                    />

                    {/* 高对比度标签胶囊 */}
                    <rect
                      x={pillX}
                      y={pillY}
                      width={labelWidth}
                      height="21"
                      rx="6"
                      fill={pillBg}
                      stroke={pillBorder}
                      strokeWidth={isSelected ? 1.5 : 1}
                      filter="url(#pillShadow)"
                    />
                    <text
                      x={pillX + labelWidth / 2}
                      y={pillY + 13.8}
                      textAnchor="middle"
                      fontSize="9.5"
                      fontWeight={isSelected ? '700' : '600'}
                      fill={pillTextColor}
                    >
                      {labelText}
                    </text>
                  </g>
                );
              })}

              {/* 「禾硙」奶牛猫领航员坐标 */}
              <MiniHeweiCat x={catTargetNode.x} y={catTargetNode.y} />
            </svg>
          </div>

          {/* 底部 15 秒故事播映控制台 */}
          <div
            className={`px-4 sm:px-5 ${
              fullHeight ? 'py-2.5 space-y-2 shrink-0' : 'py-3.5 space-y-3'
            } border-t border-black/10 dark:border-white/10 bg-white/80 dark:bg-[#0E1526]/95`}
          >
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex flex-wrap items-center gap-1.5">
                {CAREER_STAGES.map((st) => {
                  const active = st.id === activeStage;
                  return (
                    <button
                      key={st.id}
                      type="button"
                      onClick={() => handleSelectStage(st.id)}
                      className={`px-2.5 py-1 rounded-lg text-[11px] font-semibold transition border ${
                        active
                          ? 'bg-brand-primary text-content-inverse border-transparent shadow-xs'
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
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-[#D4AD72] hover:bg-[#e0bd86] text-[#0E1116] text-xs font-bold shadow-xs transition"
                >
                  {isPlaying ? <Pause className="w-3.5 h-3.5" /> : <Play className="w-3.5 h-3.5" />}
                  <span>{isPlaying ? '暂停剧场' : '播映跃迁故事'}</span>
                </button>
                <button
                  type="button"
                  onClick={() => setPlaySpeed((s) => (s === 1 ? 1.5 : 1))}
                  className="px-2 py-1.5 rounded-xl bg-surface-muted border border-line-subtle text-[11px] font-mono font-bold text-content-primary"
                >
                  {playSpeed}x
                </button>
              </div>
            </div>

            {/* 同步旁白与当前聚焦节点直达条 */}
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 px-3.5 py-2.5 rounded-xl bg-surface-muted/70 border border-line-subtle">
              <div className="space-y-0.5 min-w-0">
                <div className="flex flex-wrap items-center gap-2 text-xs">
                  <span className="font-mono font-bold text-[#9A7234] dark:text-[#D4AD72]">
                    {activeStageMeta.label}
                  </span>
                  <span className="text-content-muted">·</span>
                  <span className="font-semibold text-content-primary truncate">
                    当前坐标：{focusedCareerNode.name}
                  </span>
                </div>
                <p className="text-xs text-content-secondary leading-relaxed">
                  {activeStageMeta.caption}
                </p>
              </div>

              <div className="flex flex-wrap items-center gap-2 shrink-0">
                <button
                  type="button"
                  onClick={() => {
                    const cur = masteryMap[focusedCareerNode.nodeId] || 'locked';
                    onSetMastery(
                      focusedCareerNode.nodeId,
                      cur === 'mastered' ? 'learning' : 'mastered'
                    );
                  }}
                  className="px-2.5 py-1.5 rounded-lg text-[11px] font-semibold bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 border border-emerald-500/30 hover:bg-emerald-500/25 transition"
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
                      className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-[11px] font-semibold bg-surface-raised text-content-primary border border-line-subtle hover:border-[#D4AD72]/50 transition"
                    >
                      <Sparkles className="w-3 h-3 text-[#D4AD72]" />
                      <span>图鉴溯源</span>
                    </button>
                  ) : (
                    <Link
                      href={focusedCareerNode.atlasHref}
                      className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-[11px] font-semibold bg-surface-raised text-content-primary border border-line-subtle hover:border-[#D4AD72]/50 transition"
                    >
                      <Sparkles className="w-3 h-3 text-[#D4AD72]" />
                      <span>图鉴溯源</span>
                    </Link>
                  ))}
                <Link
                  href={focusedCareerNode.studyHref}
                  className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg text-[11px] font-bold bg-brand-primary text-content-inverse hover:bg-brand-hover transition"
                >
                  <BookOpen className="w-3 h-3" />
                  <span>进入学习</span>
                  <ArrowRight className="w-3 h-3" />
                </Link>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
