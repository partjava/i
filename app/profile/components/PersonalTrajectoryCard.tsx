'use client';

import React, { useEffect, useMemo, useRef, useState } from 'react';
import Link from 'next/link';
import QRCode from 'qrcode';
import { Card } from 'antd';
import { ArrowRight, Download, GitBranch, Loader2, Sparkles } from 'lucide-react';
import {
  CAREER_NODES,
  CAREER_TRACKS,
  getTrackProgressSummary,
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

  const stageTitle =
    summary.currentNode.phase === 'curve2'
      ? 'AI Native 第二曲线攀登者'
      : summary.currentNode.phase === 'shift'
      ? 'AI 编程时代跃迁突围者'
      : 'CS 底层功底夯实者';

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
            <span>我的禾硙开发者跃迁名片</span>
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
        {/* 可一键截图导出的双峰跃迁名片画布 */}
        <div
          ref={posterRef}
          className="rounded-2xl p-4 sm:p-5 border border-[#D4AD72]/35 bg-gradient-to-br from-[#FAF7F0] via-white to-[#F2ECE1] dark:from-[#0E1525] dark:via-[#141D31] dark:to-[#0B101D] text-slate-900 dark:text-[#F2EDE4]"
        >
          <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
            <div className="space-y-2 min-w-0 flex-1">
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
                当前坐标：<strong className="text-slate-900 dark:text-white">{summary.currentNode.name}</strong>
                {' · '}
                已点亮 <strong className="text-emerald-600 dark:text-emerald-400">{summary.mastered}/{summary.total}</strong> 节点
                {' · '}
                距 AI 工程师第二曲线通关还差{' '}
                <strong className="text-[#9A7234] dark:text-[#D4AD72]">{summary.remainingSecondCurve}</strong> 阶
              </p>

              {/* 迷你 SVG 双峰跃迁曲线 */}
              <div className="pt-1">
                <svg viewBox="0 0 900 180" className="w-full h-28 sm:h-32 overflow-visible">
                  <path
                    d="M 40 154 C 160 124, 280 54, 410 30"
                    fill="none"
                    stroke="#38bdf8"
                    strokeWidth="2.8"
                    strokeLinecap="round"
                  />
                  <path
                    d="M 410 30 C 445 48, 466 132, 525 142 C 562 148, 594 146, 622 138"
                    fill="none"
                    stroke="#94a3b8"
                    strokeOpacity="0.6"
                    strokeWidth="2"
                    strokeDasharray="4 3"
                  />
                  <path
                    d="M 622 138 C 674 114, 720 48, 825 22"
                    fill="none"
                    stroke="#D4AD72"
                    strokeWidth="3"
                    strokeLinecap="round"
                  />

                  {trackNodes.map((n) => {
                    const scaledX = 40 + ((n.x - 126) / (776 - 126)) * 785;
                    const scaledY = 22 + ((n.y - 76) / (448 - 76)) * 132;
                    const st = masteryMap[n.nodeId] || 'locked';
                    const isCur = n.id === summary.currentNode.id;
                    return (
                      <g key={n.id}>
                        {isCur && (
                          <circle
                            cx={scaledX}
                            cy={scaledY}
                            r="9"
                            fill="#D4AD72"
                            fillOpacity="0.28"
                          />
                        )}
                        <circle
                          cx={scaledX}
                          cy={scaledY}
                          r={isCur ? 5.2 : 3.8}
                          fill={
                            st === 'mastered'
                              ? '#10b981'
                              : st === 'learning'
                              ? '#D4AD72'
                              : '#64748b'
                          }
                          stroke="#FFFFFF"
                          strokeWidth="1.2"
                        />
                      </g>
                    );
                  })}

                  {/* 迷你猫耳坐标徽记 */}
                  {(() => {
                    const cx = 40 + ((summary.currentNode.x - 126) / (776 - 126)) * 785;
                    const cy = 22 + ((summary.currentNode.y - 76) / (448 - 76)) * 132 - 14;
                    return (
                      <g transform={`translate(${cx}, ${cy})`}>
                        <polygon points="-6,-2 -7,-9 -1,-5" fill="#181E29" stroke="#D4AD72" strokeWidth="0.8" />
                        <polygon points="6,-2 7,-9 1,-5" fill="#181E29" stroke="#D4AD72" strokeWidth="0.8" />
                        <circle cx="0" cy="0" r="6" fill="#181E29" stroke="#D4AD72" strokeWidth="1" />
                        <circle cx="-2.2" cy="-0.8" r="1.2" fill="#FBBF24" />
                        <circle cx="2.2" cy="-0.8" r="1.2" fill="#FBBF24" />
                      </g>
                    );
                  })()}
                </svg>
              </div>
            </div>

            {qrDataUrl && (
              <div className="flex lg:flex-col items-center gap-2 shrink-0 bg-white/90 dark:bg-white rounded-xl p-2 border border-black/10 self-start lg:self-center">
                <img
                  src={qrDataUrl}
                  alt="跃迁航图二维码"
                  className="w-16 h-16 rounded"
                />
                <span className="text-[9px] font-mono text-slate-600 text-center leading-tight">
                  扫码进入<br />禾硙航图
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
              <span>打开完整跃迁航图</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </Link>
            <Link
              href="/knowledge-graph?mode=atlas"
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-semibold bg-slate-100 dark:bg-white/[0.06] text-slate-700 dark:text-slate-200 border border-slate-200 dark:border-white/10 hover:border-[#D4AD72]/50 transition"
            >
              <Sparkles className="w-3.5 h-3.5 text-[#D4AD72]" />
              <span>浏览四域演进图鉴</span>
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
