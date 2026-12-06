'use client';

import React, { useEffect, useMemo, useRef, useState } from 'react';
import Link from 'next/link';
import QRCode from 'qrcode';
import { Card } from 'antd';
import { ArrowRight, Download, GitBranch, Loader2, Sparkles } from 'lucide-react';
import {
  CAREER_NODES,
  CAREER_STAGES,
  CAREER_TRACKS,
  getTrackProgressSummary,
  type CareerStageId,
  type CareerTrackId,
} from '@shared/data/career-trajectory';
import {
  DEFAULT_MASTERY_SEED,
  fetchRemoteMastery,
  loadLocalMastery,
  saveLocalMastery,
} from '@shared/lib/knowledge-mastery';
import type { MasteryStatus } from '@shared/lib/global-knowledge-graph';

export interface PersonalTrajectoryCardProps {
  displayName?: string;
  className?: string;
}

const CARD_STAGE_ZONES: Record<
  CareerStageId,
  {
    x: number;
    width: number;
    minX: number;
    maxX: number;
    color: string;
    shortTitle: string;
  }
> = {
  bedrock: {
    x: 6,
    width: 268,
    minX: 28,
    maxX: 252,
    color: '#0EA5E9',
    shortTitle: '01 编程基础',
  },
  kernel: {
    x: 282,
    width: 268,
    minX: 304,
    maxX: 528,
    color: '#6366F1',
    shortTitle: '02 计算机核心',
  },
  architecture: {
    x: 558,
    width: 268,
    minX: 580,
    maxX: 804,
    color: '#D4AD72',
    shortTitle: '03 工程与架构',
  },
  synthesis: {
    x: 834,
    width: 280,
    minX: 858,
    maxX: 1090,
    color: '#10B981',
    shortTitle: '04 AI 与 Agent',
  },
};

const SVG_FONT =
  '"PingFang SC", "Hiragino Sans GB", "Microsoft YaHei", Inter, ui-sans-serif, system-ui, sans-serif';
const SVG_MONO =
  '"JetBrains Mono", ui-monospace, SFMono-Regular, Menlo, monospace';

const CURVE_START_X = 24;
const CURVE_END_X = 1096;

function sampleElevationY(x: number): number {
  const clamped = Math.max(CURVE_START_X, Math.min(CURVE_END_X, x));
  const t = (clamped - CURVE_START_X) / (CURVE_END_X - CURVE_START_X);
  return 172 - 96 * t - 4 * Math.sin(t * Math.PI * 4);
}

function estimateBadgeWidth(text: string): number {
  let w = 22;
  for (const ch of text) {
    w += ch.charCodeAt(0) > 127 ? 12.2 : 7;
  }
  return Math.max(74, Math.round(w));
}

export default function PersonalTrajectoryCard({
  displayName = '禾硙学友',
  className = '',
}: PersonalTrajectoryCardProps) {
  const [masteryMap, setMasteryMap] = useState<Record<string, MasteryStatus>>(
    DEFAULT_MASTERY_SEED
  );
  const [trackId, setTrackId] = useState<CareerTrackId>('ai-agent');
  const [qrDataUrl, setQrDataUrl] = useState<string>('');
  const [exporting, setExporting] = useState(false);
  const posterRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    setMasteryMap(loadLocalMastery());
    void fetchRemoteMastery().then((remote) => {
      if (remote && Object.keys(remote).length > 0) {
        setMasteryMap((prev) => {
          const merged = { ...prev, ...remote };
          saveLocalMastery(merged);
          return merged;
        });
      }
    });

    const onUpdated = (e: Event) => {
      const detail = (e as CustomEvent<Record<string, MasteryStatus>>).detail;
      if (detail) setMasteryMap(detail);
    };
    window.addEventListener('knowledge-mastery-updated', onUpdated);
    return () => window.removeEventListener('knowledge-mastery-updated', onUpdated);
  }, []);

  useEffect(() => {
    QRCode.toDataURL('https://www.partjava.com/knowledge-graph?mode=roadmap', {
      width: 112,
      margin: 1,
      color: { dark: '#0F1D33', light: '#FFFFFF' },
    })
      .then(setQrDataUrl)
      .catch(() => {});
  }, []);

  const summary = useMemo(
    () => getTrackProgressSummary(trackId, masteryMap),
    [trackId, masteryMap]
  );

  const trackMeta = useMemo(
    () => CAREER_TRACKS.find((t) => t.id === trackId) || CAREER_TRACKS[0],
    [trackId]
  );

  const trackNodes = useMemo(
    () => CAREER_NODES.filter((n) => n.tracks.includes(trackId)),
    [trackId]
  );

  const masteryPct =
    summary.total > 0 ? Math.round((summary.mastered / summary.total) * 100) : 0;

  const stageTitle =
    summary.currentNode.phase === 'curve2'
      ? 'AI 与 Agent 进阶开发者'
      : summary.currentNode.phase === 'shift'
      ? 'AI 工程化转型实践者'
      : '计算机与工程基础进阶者';

  const { fullCurvePath, fullAreaPath, positionedNodes, curPoint } = useMemo(() => {
    const stepCount = 56;
    const pts: Array<{ x: number; y: number }> = [];
    for (let i = 0; i <= stepCount; i++) {
      const x = CURVE_START_X + ((CURVE_END_X - CURVE_START_X) * i) / stepCount;
      pts.push({ x, y: sampleElevationY(x) });
    }
    const linePath = pts
      .map((p, idx) => `${idx === 0 ? 'M' : 'L'} ${p.x.toFixed(1)} ${p.y.toFixed(1)}`)
      .join(' ');
    const areaPath = `${linePath} L ${CURVE_END_X} 196 L ${CURVE_START_X} 196 Z`;

    const grouped: Record<CareerStageId, typeof trackNodes> = {
      bedrock: [],
      kernel: [],
      architecture: [],
      synthesis: [],
    };
    for (const node of trackNodes) {
      grouped[node.stage].push(node);
    }

    const laidOut: Array<{
      node: (typeof trackNodes)[number];
      px: number;
      py: number;
    }> = [];

    for (const stageMeta of CAREER_STAGES) {
      const list = grouped[stageMeta.id];
      const zone = CARD_STAGE_ZONES[stageMeta.id];
      const len = list.length;
      list.forEach((node, idx) => {
        const px =
          len <= 1
            ? (zone.minX + zone.maxX) / 2
            : zone.minX + ((zone.maxX - zone.minX) * idx) / (len - 1);
        laidOut.push({
          node,
          px,
          py: sampleElevationY(px),
        });
      });
    }

    const foundCur =
      laidOut.find((item) => item.node.id === summary.currentNode.id) ||
      laidOut[0] || {
        node: summary.currentNode,
        px: CURVE_START_X,
        py: sampleElevationY(CURVE_START_X),
      };

    return {
      fullCurvePath: linePath,
      fullAreaPath: areaPath,
      positionedNodes: laidOut,
      curPoint: foundCur,
    };
  }, [trackNodes, summary.currentNode]);

  const progressHighlightPath = useMemo(() => {
    const targetX = Math.max(CURVE_START_X, curPoint.px);
    const stepCount = 32;
    const pts: string[] = [];
    for (let i = 0; i <= stepCount; i++) {
      const x = CURVE_START_X + ((targetX - CURVE_START_X) * i) / stepCount;
      const y = sampleElevationY(x);
      pts.push(`${i === 0 ? 'M' : 'L'} ${x.toFixed(1)} ${y.toFixed(1)}`);
    }
    return pts.join(' ');
  }, [curPoint.px]);

  const startPoint = positionedNodes[0];
  const endPoint = positionedNodes[positionedNodes.length - 1];

  const handleExportPoster = async () => {
    if (!posterRef.current || exporting) return;
    setExporting(true);
    try {
      const html2canvas = (await import('html2canvas')).default;
      const canvas = await html2canvas(posterRef.current, {
        scale: 2,
        useCORS: true,
        backgroundColor: null,
      });
      const url = canvas.toDataURL('image/png');
      const a = document.createElement('a');
      a.href = url;
      a.download = `unolgy-trajectory-${trackId}.png`;
      a.click();
    } catch {
      // Ignore export error on restricted canvas
    } finally {
      setExporting(false);
    }
  };

  return (
    <Card
      className={className}
      title={
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2 text-base font-semibold">
            <GitBranch className="w-4 h-4 text-[#1B3B6F] dark:text-[#D4AD72]" />
            <span>我的禾硙开发者成长名片</span>
          </div>
          <div className="flex flex-wrap items-center gap-1.5">
            {CAREER_TRACKS.map((t) => (
              <button
                key={t.id}
                type="button"
                onClick={() => setTrackId(t.id)}
                className={`px-2 py-0.5 rounded-lg text-[11px] font-medium transition border ${
                  t.id === trackId
                    ? 'bg-[#1B3B6F] text-white border-transparent dark:bg-[#D4AD72] dark:text-[#0E1116]'
                    : 'bg-slate-100/80 dark:bg-white/[0.06] text-slate-600 dark:text-slate-300 border-transparent hover:border-[#D4AD72]/40'
                }`}
              >
                {t.shortTitle}
              </button>
            ))}
          </div>
        </div>
      }
    >
      <div className="space-y-4">
        {/* 可一键截图导出的四阶成长名片画布 */}
        <div
          ref={posterRef}
          className="rounded-2xl p-4 sm:p-5 border border-[#D4AD72]/35 bg-gradient-to-br from-[#FAF7F0] via-white to-[#F2ECE1] dark:from-[#0E1525] dark:via-[#141D31] dark:to-[#0B101D] text-slate-900 dark:text-[#F2EDE4]"
        >
          <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
            <div className="space-y-2.5 min-w-0 flex-1">
              {/* 顶部身份 + 总掌握度百分比徽章 */}
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="space-y-1 min-w-0">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="px-2 py-0.5 rounded-md bg-[#1B3B6F] text-[#F2EDE4] dark:bg-[#D4AD72] dark:text-[#0E1116] text-[10px] font-mono font-bold tracking-wider">
                      UNOLGY TRAJECTORY
                    </span>
                    <span className="text-xs font-semibold text-[#9A7234] dark:text-[#D4AD72]">
                      {stageTitle}
                    </span>
                  </div>

                  <div className="text-base sm:text-lg font-bold tracking-tight truncate">
                    {displayName} · {trackMeta.title}
                  </div>

                  <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
                    当前坐标：
                    <strong className="text-slate-900 dark:text-white">
                      {summary.currentNode.name}
                    </strong>
                    {' · '}
                    已点亮{' '}
                    <strong className="text-emerald-600 dark:text-emerald-400">
                      {summary.mastered}/{summary.total}
                    </strong>{' '}
                    节点
                    {' · '}
                    距 AI 与 Agent 进阶通关还差{' '}
                    <strong className="text-[#9A7234] dark:text-[#D4AD72]">
                      {summary.remainingSecondCurve}
                    </strong>{' '}
                    阶
                  </p>
                </div>

                <div className="px-3 py-1.5 rounded-xl bg-white/85 dark:bg-white/[0.06] border border-[#D4AD72]/35 text-center shrink-0">
                  <div className="text-lg font-mono font-extrabold text-[#1B3B6F] dark:text-[#D4AD72] leading-none">
                    {masteryPct}%
                  </div>
                  <div className="text-[10px] text-slate-500 dark:text-slate-400 mt-1">
                    路线完成度
                  </div>
                </div>
              </div>

              {/* 四阶叠峰渐变成长轨迹图 */}
              <div className="pt-0.5">
                <svg viewBox="0 0 1120 212" className="w-full h-auto block overflow-visible">
                  <defs>
                    <linearGradient id="profileAreaGrad" x1="0" y1="0" x2="1" y2="0">
                      <stop offset="0%" stopColor="#0EA5E9" stopOpacity="0.18" />
                      <stop offset="35%" stopColor="#6366F1" stopOpacity="0.16" />
                      <stop offset="68%" stopColor="#D4AD72" stopOpacity="0.18" />
                      <stop offset="100%" stopColor="#10B981" stopOpacity="0.24" />
                    </linearGradient>
                    <linearGradient id="profileCurveGrad" x1="0" y1="0" x2="1" y2="0">
                      <stop offset="0%" stopColor="#0EA5E9" />
                      <stop offset="35%" stopColor="#6366F1" />
                      <stop offset="68%" stopColor="#D4AD72" />
                      <stop offset="100%" stopColor="#10B981" />
                    </linearGradient>
                    <linearGradient id="profileActiveGrad" x1="0" y1="0" x2="1" y2="0">
                      <stop offset="0%" stopColor="#10B981" />
                      <stop offset="100%" stopColor="#D4AD72" />
                    </linearGradient>
                  </defs>

                  {/* 1. 四阶海拔背景分区 + 顶部阶段进度条 */}
                  {CAREER_STAGES.map((st) => {
                    const zone = CARD_STAGE_ZONES[st.id];
                    const stageNodes = trackNodes.filter((n) => n.stage === st.id);
                    const stageMastered = stageNodes.filter(
                      (n) => masteryMap[n.nodeId] === 'mastered'
                    ).length;
                    const ratio =
                      stageNodes.length > 0 ? stageMastered / stageNodes.length : 0;

                    return (
                      <g key={st.id}>
                        <rect
                          x={zone.x}
                          y={10}
                          width={zone.width}
                          height={190}
                          rx={12}
                          fill={zone.color}
                          fillOpacity={0.045}
                          stroke={zone.color}
                          strokeOpacity={0.2}
                          strokeWidth={1}
                        />
                        <text
                          x={zone.x + 12}
                          y={28}
                          fontSize={11.5}
                          fontWeight={700}
                          fontFamily={SVG_FONT}
                          fill={st.id === 'architecture' ? '#9A7234' : zone.color}
                        >
                          {zone.shortTitle}
                        </text>
                        <text
                          x={zone.x + zone.width - 12}
                          y={28}
                          textAnchor="end"
                          fontSize={11}
                          fontWeight={700}
                          fontFamily={SVG_MONO}
                          className="fill-slate-500 dark:fill-slate-400"
                        >
                          {stageMastered}/{stageNodes.length}
                        </text>
                        <rect
                          x={zone.x + 12}
                          y={35}
                          width={zone.width - 24}
                          height={3.2}
                          rx={1.5}
                          className="fill-slate-200/90 dark:fill-slate-700/70"
                        />
                        <rect
                          x={zone.x + 12}
                          y={35}
                          width={
                            stageNodes.length > 0
                              ? Math.max(4, Math.round((zone.width - 24) * ratio))
                              : 0
                          }
                          height={3.2}
                          rx={1.5}
                          fill={zone.color}
                        />
                      </g>
                    );
                  })}

                  {/* 2. 叠峰渐变填充面积与主曲线 */}
                  <path d={fullAreaPath} fill="url(#profileAreaGrad)" />
                  <path
                    d={fullCurvePath}
                    fill="none"
                    stroke="url(#profileCurveGrad)"
                    strokeOpacity={0.48}
                    strokeWidth={2.5}
                    strokeLinecap="round"
                  />
                  <path
                    d={progressHighlightPath}
                    fill="none"
                    stroke="url(#profileActiveGrad)"
                    strokeWidth={3.6}
                    strokeLinecap="round"
                  />

                  {/* 3. 精准贴合曲线的阶段节点 */}
                  {positionedNodes.map(({ node, px, py }) => {
                    const st = masteryMap[node.nodeId] || 'locked';
                    const isMastered = st === 'mastered';
                    const isLearning = st === 'learning';
                    const isCur = node.id === curPoint.node.id;

                    return (
                      <g key={node.id}>
                        {isCur && (
                          <circle
                            cx={px}
                            cy={py}
                            r={12}
                            fill="#D4AD72"
                            fillOpacity={0.28}
                          />
                        )}
                        <circle
                          cx={px}
                          cy={py}
                          r={isCur ? 7.2 : 5}
                          fill={
                            isMastered
                              ? '#10B981'
                              : isLearning
                              ? '#D4AD72'
                              : isCur
                              ? '#1B3B6F'
                              : '#64748B'
                          }
                          stroke="#FFFFFF"
                          strokeWidth={isCur ? 2 : 1.4}
                        />
                        {isMastered && (
                          <path
                            d={`M ${px - 2.3} ${py + 0.1} L ${px - 0.5} ${py + 1.9} L ${px + 2.5} ${py - 1.7}`}
                            fill="none"
                            stroke="#FFFFFF"
                            strokeWidth={1.4}
                            strokeLinecap="round"
                            strokeLinejoin="round"
                          />
                        )}
                      </g>
                    );
                  })}

                  {/* 4. 关键里程碑防溢出标签（起点 / 当前坐标 / 顶峰终点） */}
                  {startPoint &&
                    startPoint.node.id !== curPoint.node.id &&
                    Math.abs(curPoint.px - startPoint.px) >= 130 && (() => {
                      const label = `起点 · ${startPoint.node.shortLabel}`;
                      const w = estimateBadgeWidth(label);
                      const lx = Math.max(12 + w / 2, startPoint.px);
                      const ly = Math.min(186, startPoint.py + 19);
                      return (
                        <g>
                          <rect
                            x={lx - w / 2}
                            y={ly - 11}
                            width={w}
                            height={22}
                            rx={7}
                            className="fill-white/95 dark:fill-slate-900/95 stroke-sky-500/40"
                            strokeWidth={1}
                          />
                          <text
                            x={lx}
                            y={ly + 3.8}
                            textAnchor="middle"
                            fontSize={11}
                            fontWeight={600}
                            fontFamily={SVG_FONT}
                            className="fill-slate-700 dark:fill-slate-200"
                          >
                            {label}
                          </text>
                        </g>
                      );
                    })()}

                  {endPoint &&
                    endPoint.node.id !== curPoint.node.id &&
                    Math.abs(endPoint.px - curPoint.px) >= 150 && (() => {
                      const label = `终点 · ${endPoint.node.shortLabel}`;
                      const w = estimateBadgeWidth(label);
                      const lx = Math.min(1108 - w / 2, endPoint.px);
                      const ly = endPoint.py + 22;
                      return (
                        <g>
                          <rect
                            x={lx - w / 2}
                            y={ly - 11}
                            width={w}
                            height={22}
                            rx={7}
                            className="fill-emerald-50/95 dark:fill-emerald-950/90 stroke-emerald-500/50"
                            strokeWidth={1}
                          />
                          <text
                            x={lx}
                            y={ly + 3.8}
                            textAnchor="middle"
                            fontSize={11}
                            fontWeight={700}
                            fontFamily={SVG_FONT}
                            className="fill-emerald-800 dark:fill-emerald-200"
                          >
                            {label}
                          </text>
                        </g>
                      );
                    })()}

                  {/* 当前坐标胶囊标签 + 上方小黑猫徽记 */}
                  {(() => {
                    const w = estimateBadgeWidth(curPoint.node.shortLabel);
                    const lx = Math.max(12 + w / 2, Math.min(1108 - w / 2, curPoint.px));
                    const ly = Math.min(186, curPoint.py + 22);
                    const catY = Math.max(52, curPoint.py - 21);
                    return (
                      <g>
                        <rect
                          x={lx - w / 2}
                          y={ly - 11}
                          width={w}
                          height={22}
                          rx={8}
                          fill="#1B3B6F"
                          stroke="#D4AD72"
                          strokeWidth={1.2}
                        />
                        <text
                          x={lx}
                          y={ly + 3.8}
                          textAnchor="middle"
                          fontSize={11}
                          fontWeight={700}
                          fontFamily={SVG_FONT}
                          fill="#FFFFFF"
                        >
                          {curPoint.node.shortLabel}
                        </text>

                        <g transform={`translate(${curPoint.px}, ${catY})`}>
                          <circle cx={0} cy={0} r={10} fill="#D4AD72" fillOpacity={0.22} />
                          <polygon
                            points="-6,-2 -7,-9 -1,-5"
                            fill="#181E29"
                            stroke="#D4AD72"
                            strokeWidth={0.8}
                          />
                          <polygon
                            points="6,-2 7,-9 1,-5"
                            fill="#181E29"
                            stroke="#D4AD72"
                            strokeWidth={0.8}
                          />
                          <circle
                            cx={0}
                            cy={0}
                            r={6.2}
                            fill="#181E29"
                            stroke="#D4AD72"
                            strokeWidth={1}
                          />
                          <circle cx={-2.2} cy={-0.8} r={1.2} fill="#FBBF24" />
                          <circle cx={2.2} cy={-0.8} r={1.2} fill="#FBBF24" />
                        </g>
                      </g>
                    );
                  })()}
                </svg>
              </div>
            </div>

            {qrDataUrl && (
              <div className="flex lg:flex-col items-center gap-2 shrink-0 bg-white/95 dark:bg-white rounded-xl p-2 border border-black/10 self-start lg:self-center shadow-xs">
                <img
                  src={qrDataUrl}
                  alt="成长路线图二维码"
                  className="w-16 h-16 rounded"
                />
                <span className="text-[9px] font-mono text-slate-600 text-center leading-tight">
                  扫码查看
                  <br />
                  成长路线图
                </span>
              </div>
            )}
          </div>
        </div>

        {/* 底部操作条 */}
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex flex-wrap items-center gap-2">
            <Link
              href="/knowledge-graph?mode=roadmap"
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-semibold bg-[#1B3B6F] text-white hover:opacity-95 transition"
            >
              <GitBranch className="w-3.5 h-3.5" />
              <span>打开完整成长路线图</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </Link>
            <Link
              href="/knowledge-graph?mode=atlas"
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-semibold bg-slate-100 dark:bg-white/[0.06] text-slate-700 dark:text-slate-200 border border-slate-200 dark:border-white/10 hover:border-[#D4AD72]/50 transition"
            >
              <Sparkles className="w-3.5 h-3.5 text-[#D4AD72]" />
              <span>浏览 IT 演进图鉴 120</span>
            </Link>
          </div>

          <button
            type="button"
            onClick={() => void handleExportPoster()}
            disabled={exporting}
            className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl text-xs font-bold bg-[#D4AD72]/20 text-[#9A7234] dark:text-[#E8CA96] border border-[#D4AD72]/45 hover:bg-[#D4AD72]/30 transition disabled:opacity-60"
          >
            {exporting ? (
              <Loader2 className="w-3.5 h-3.5 animate-spin" />
            ) : (
              <Download className="w-3.5 h-3.5" />
            )}
            <span>{exporting ? '生成海报中...' : '导出成长图鉴海报'}</span>
          </button>
        </div>
      </div>
    </Card>
  );
}
