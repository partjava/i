'use client';

import React, { useSyncExternalStore } from 'react';
import type {
  AtlasCurveKind,
  AtlasSimConfig,
  AtlasSimStep,
} from '@shared/data/atlas/types';

export interface AtlasLiveLabProps {
  sim: AtlasSimConfig;
  accent: string;
  mode?: 'card' | 'detail';
  /** Continuous progress in [0, 4) — integer part is step index 0..3, fractional part is sub-step u */
  progress: number;
  isDark?: boolean;
  className?: string;
}

function easeIo(u: number): number {
  const c = Math.max(0, Math.min(1, u));
  return 3 * c * c - 2 * c * c * c;
}

function lerp(a: number, b: number, u: float): number {
  return a + (b - a) * Math.max(0, Math.min(1, u));
}

type float = number;

/**
 * Lightweight module-scoped 20fps shared clock for all panoramic mini-lab tiles.
 * Subscribes via `useSyncExternalStore` so parent pages do NOT re-render 36 shells per tick.
 */
const cardClock = (() => {
  let tick = 0;
  let paused = false;
  let rafId = 0;
  let lastTs = 0;
  const listeners = new Set<() => void>();

  const loop = (ts: number) => {
    if (listeners.size === 0) {
      rafId = 0;
      return;
    }
    if (!paused && typeof document !== 'undefined' && !document.hidden && ts - lastTs >= 50) {
      lastTs = ts;
      tick = (tick + 0.045) % 400;
      listeners.forEach((fn) => fn());
    }
    rafId = window.requestAnimationFrame(loop);
  };

  const ensureRunning = () => {
    if (typeof window === 'undefined' || rafId) return;
    if (window.matchMedia?.('(prefers-reduced-motion: reduce)').matches) return;
    rafId = window.requestAnimationFrame(loop);
  };

  return {
    subscribe(listener: () => void) {
      listeners.add(listener);
      ensureRunning();
      return () => {
        listeners.delete(listener);
        if (listeners.size === 0 && rafId) {
          window.cancelAnimationFrame(rafId);
          rafId = 0;
        }
      };
    },
    getSnapshot() {
      return tick;
    },
    getServerSnapshot() {
      return 0;
    },
    setPaused(next: boolean) {
      paused = next;
    },
  };
})();

export function setAtlasCardClockPaused(nextPaused: boolean) {
  cardClock.setPaused(nextPaused);
}

export interface AtlasCardLabTileProps {
  sim: AtlasSimConfig;
  accent: string;
  phaseOffset: number;
  speedMultiplier?: number;
  isDark?: boolean;
  paused?: boolean;
  className?: string;
}

export const AtlasCardLabTile = React.memo(function AtlasCardLabTile({
  sim,
  accent,
  phaseOffset,
  speedMultiplier = 1,
  isDark = false,
  paused = false,
  className = '',
}: AtlasCardLabTileProps) {
  const tick = useSyncExternalStore(
    cardClock.subscribe,
    cardClock.getSnapshot,
    cardClock.getServerSnapshot
  );
  const progress = paused
    ? phaseOffset % 4
    : (tick * speedMultiplier + phaseOffset) % 4;

  return (
    <AtlasLiveLab
      sim={sim}
      accent={accent}
      mode="card"
      progress={progress}
      isDark={isDark}
      className={className}
    />
  );
});

export default function AtlasLiveLab({
  sim,
  accent,
  mode = 'card',
  progress,
  isDark = false,
  className = '',
}: AtlasLiveLabProps) {
  const isDetail = mode === 'detail';
  const norm = ((progress % 4) + 4) % 4;
  const stepIdx = Math.min(3, Math.floor(norm));
  const nextIdx = (stepIdx + 1) % 4;
  const rawFrac = norm - stepIdx;
  const u = easeIo(rawFrac);
  const step: AtlasSimStep = sim.steps[stepIdx] || sim.steps[0];
  const nextStep: AtlasSimStep = sim.steps[nextIdx] || step;

  const pal = isDark
    ? {
        stageBg: '#0E1628',
        pillBg: '#162038',
        pillBorder: 'rgba(212, 173, 114, 0.42)',
        ink: '#F1F5F9',
        sub: '#94A3B8',
        muted: '#475569',
        cellBg: '#162033',
        cellBorder: 'rgba(148, 163, 184, 0.34)',
        doneBg: '#065F46',
        doneBorder: '#10B981',
        doneText: '#D1FAE5',
        warnBg: '#881337',
        warnBorder: '#F43F5E',
        warnText: '#FFE4E6',
        gridLine: 'rgba(148, 163, 184, 0.16)',
      }
    : {
        stageBg: '#FFFFFF',
        pillBg: '#F8FAFC',
        pillBorder: 'rgba(15, 29, 51, 0.16)',
        ink: '#0F1D33',
        sub: '#475569',
        muted: '#94A3B8',
        cellBg: '#F8FAFC',
        cellBorder: 'rgba(15, 29, 51, 0.22)',
        doneBg: '#ECFDF5',
        doneBorder: '#10B981',
        doneText: '#065F46',
        warnBg: '#FFF1F2',
        warnBorder: '#F43F5E',
        warnText: '#BE123C',
        gridLine: 'rgba(15, 29, 51, 0.09)',
      };

  const W = isDetail ? 380 : 128;
  const H = isDetail ? 202 : 74;
  const topY = isDetail ? 38 : 6;
  const botY = isDetail ? 176 : 68;
  const leftX = isDetail ? 18 : 6;
  const rightX = isDetail ? 362 : 122;
  const innerW = rightX - leftX;
  const innerH = botY - topY;

  const renderCellStrip = () => {
    const cells = step.cells || [];
    const n = Math.max(1, cells.length);
    const gap = isDetail ? 5 : 2;
    const maxCellW = isDetail ? 56 : 19;
    const cw = Math.min(maxCellW, Math.floor((innerW - (n - 1) * gap) / n));
    const ch = isDetail ? 36 : 24;
    const totalW = cw * n + gap * (n - 1);
    const startX = leftX + (innerW - totalW) / 2;
    const cy = topY + innerH * (step.arc ? 0.58 : 0.5);
    const y0Base = cy - ch / 2;

    return (
      <g>
        {isDetail && sim.stripLabel && (
          <text
            x={leftX + 4}
            y={topY + 11}
            fontSize="9.5"
            fontWeight="600"
            fill={pal.sub}
            className="font-mono"
          >
            {sim.stripLabel}
          </text>
        )}

        {step.arc && step.arc[0] >= 0 && step.arc[1] < n && step.arc[0] !== step.arc[1] && (() => {
          const [iA, iB] = step.arc;
          const xA = startX + iA * (cw + gap) + cw / 2;
          const xB = startX + iB * (cw + gap) + cw / 2;
          const archH = isDetail ? 26 : 13;
          const mx = (xA + xB) / 2;
          const my = y0Base - archH;
          const dotX = (1 - u) * (1 - u) * xA + 2 * (1 - u) * u * mx + u * u * xB;
          const dotY = (1 - u) * (1 - u) * (y0Base - 2) + 2 * (1 - u) * u * my + u * u * (y0Base - 2);
          return (
            <g>
              <path
                d={`M ${xA} ${y0Base - 2} Q ${mx} ${my} ${xB} ${y0Base - 2}`}
                fill="none"
                stroke="#F43F5E"
                strokeWidth={isDetail ? 2 : 1.4}
                strokeDasharray={isDetail ? '4 2.5' : undefined}
              />
              <circle cx={dotX} cy={dotY} r={isDetail ? 3.6 : 2.3} fill="#F43F5E" />
            </g>
          );
        })()}

        {cells.map((c, idx) => {
          const bx = startX + idx * (cw + gap);
          const inSwapArc =
            step.arc && (step.arc[0] === idx || step.arc[1] === idx) && step.arc[0] !== step.arc[1];
          const liftY = inSwapArc ? Math.sin(u * Math.PI) * (isDetail ? 6.5 : 3) : 0;
          const y0 = y0Base - liftY;
          const st = c.state || 'normal';
          let bg = pal.cellBg;
          let bd = pal.cellBorder;
          let fg = pal.ink;
          if (st === 'active') {
            bg = accent;
            bd = accent;
            fg = '#FFFFFF';
          } else if (st === 'swap') {
            bg = pal.warnBg;
            bd = pal.warnBorder;
            fg = pal.warnText;
          } else if (st === 'done') {
            bg = pal.doneBg;
            bd = pal.doneBorder;
            fg = pal.doneText;
          } else if (st === 'pruned') {
            fg = pal.muted;
          }
          const lbl = isDetail ? c.label : c.label.slice(0, 3);
          return (
            <g key={idx}>
              <rect
                x={bx}
                y={y0}
                width={cw}
                height={ch}
                rx={isDetail ? 6 : 3.5}
                fill={bg}
                stroke={bd}
                strokeWidth={st === 'normal' || st === 'pruned' ? 1 : 1.6}
                opacity={st === 'pruned' ? 0.52 : 1}
              />
              <text
                x={bx + cw / 2}
                y={y0 + ch / 2 + (isDetail ? 3.5 : 2.6)}
                textAnchor="middle"
                fontSize={isDetail ? (lbl.length > 5 ? 8.5 : 10) : 7.2}
                fontWeight="700"
                fill={fg}
                className="font-mono"
              >
                {lbl}
              </text>
              {st === 'pruned' && (
                <line
                  x1={bx + 3}
                  y1={y0 + 3}
                  x2={bx + cw - 3}
                  y2={y0 + ch - 3}
                  stroke={pal.muted}
                  strokeWidth="1"
                />
              )}
              {c.ptr && (
                <text
                  x={bx + cw / 2}
                  y={y0Base + ch + (isDetail ? 13 : 9)}
                  textAnchor="middle"
                  fontSize={isDetail ? 8.8 : 6.8}
                  fontWeight="700"
                  fill={accent}
                  className="font-mono"
                >
                  {isDetail ? c.ptr : '▲'}
                </text>
              )}
            </g>
          );
        })}
      </g>
    );
  };

  const renderTreeOrRing = (isRing: boolean) => {
    const nodes = sim.nodes || [];
    const edges = sim.edges || [];
    const activeNodes = new Set(step.activeNodes || []);
    const doneNodes = new Set(step.doneNodes || []);
    const warnNodes = new Set(step.warnNodes || []);
    const activeEdgeKeys = new Set(
      (step.activeEdges || []).map(([a, b]) => `${a}->${b}`)
    );

    const padX = isDetail ? 32 : 12;
    const padY = isDetail ? 14 : 8;
    const coords = new Map<string, { x: number; y: number }>();
    nodes.forEach((nd) => {
      coords.set(nd.id, {
        x: lerp(leftX + padX, rightX - padX, nd.x),
        y: lerp(topY + padY, botY - padY, nd.y),
      });
    });

    const ringCx = (leftX + rightX) / 2;
    const ringCy = (topY + botY) / 2;
    const ringRx = (innerW - padX * 2) * 0.42;
    const ringRy = (innerH - padY * 2) * 0.42;

    return (
      <g>
        {isRing && (
          <ellipse
            cx={ringCx}
            cy={ringCy}
            rx={ringRx}
            ry={ringRy}
            fill="none"
            stroke={accent}
            strokeOpacity="0.32"
            strokeWidth={isDetail ? 1.8 : 1.3}
            strokeDasharray="4 3"
          />
        )}

        {edges.map((ed, idx) => {
          const p0 = coords.get(ed.from);
          const p1 = coords.get(ed.to);
          if (!p0 || !p1) return null;
          const isAct =
            activeEdgeKeys.has(`${ed.from}->${ed.to}`) ||
            activeEdgeKeys.has(`${ed.to}->${ed.from}`);
          const isCut =
            step.cutEdge &&
            ((step.cutEdge[0] === ed.from && step.cutEdge[1] === ed.to) ||
              (step.cutEdge[1] === ed.from && step.cutEdge[0] === ed.to));
          const strokeCol = isCut
            ? '#F43F5E'
            : isAct
            ? accent
            : pal.cellBorder;
          const dx = p1.x - p0.x;
          const dy = p1.y - p0.y;
          const dist = Math.max(1, Math.hypot(dx, dy));
          const rTrim = isDetail ? 15 : 6.2;
          const sx = p0.x + (dx / dist) * rTrim;
          const sy = p0.y + (dy / dist) * rTrim;
          const ex = p1.x - (dx / dist) * rTrim;
          const ey = p1.y - (dy / dist) * rTrim;
          const ang = Math.atan2(dy, dx);
          const hl = isDetail ? 6.5 : 4;
          const curvedOffset = ed.curved || 0;
          const nx = -dy / dist;
          const ny = dx / dist;
          const mx = (sx + ex) * 0.5 + nx * curvedOffset;
          const my = (sy + ey) * 0.5 + ny * curvedOffset;
          const pktX =
            Math.abs(curvedOffset) > 0.5
              ? (1 - u) * (1 - u) * sx + 2 * (1 - u) * u * mx + u * u * ex
              : lerp(sx, ex, u);
          const pktY =
            Math.abs(curvedOffset) > 0.5
              ? (1 - u) * (1 - u) * sy + 2 * (1 - u) * u * my + u * u * ey
              : lerp(sy, ey, u);
          const endAng =
            Math.abs(curvedOffset) > 0.5 ? Math.atan2(ey - my, ex - mx) : ang;

          return (
            <g key={`${ed.from}-${ed.to}-${idx}`}>
              {Math.abs(curvedOffset) > 0.5 ? (
                <path
                  d={`M ${sx} ${sy} Q ${mx} ${my} ${ex} ${ey}`}
                  fill="none"
                  stroke={strokeCol}
                  strokeWidth={isAct || isCut ? (isDetail ? 2.2 : 1.6) : 1.1}
                  strokeDasharray={ed.dashed || isCut ? '3.5 2.5' : undefined}
                />
              ) : (
                <line
                  x1={sx}
                  y1={sy}
                  x2={ex}
                  y2={ey}
                  stroke={strokeCol}
                  strokeWidth={isAct || isCut ? (isDetail ? 2.2 : 1.6) : 1.1}
                  strokeDasharray={ed.dashed || isCut ? '3.5 2.5' : undefined}
                />
              )}
              {!isCut && (
                <polygon
                  points={`${ex},${ey} ${ex - Math.cos(endAng - 0.5) * hl},${
                    ey - Math.sin(endAng - 0.5) * hl
                  } ${ex - Math.cos(endAng + 0.5) * hl},${
                    ey - Math.sin(endAng + 0.5) * hl
                  }`}
                  fill={strokeCol}
                />
              )}
              {isCut && (
                <g stroke="#F43F5E" strokeWidth={isDetail ? 2.2 : 1.5}>
                  <line
                    x1={(sx + ex) / 2 - 5}
                    y1={(sy + ey) / 2 - 5}
                    x2={(sx + ex) / 2 + 5}
                    y2={(sy + ey) / 2 + 5}
                  />
                  <line
                    x1={(sx + ex) / 2 + 5}
                    y1={(sy + ey) / 2 - 5}
                    x2={(sx + ex) / 2 - 5}
                    y2={(sy + ey) / 2 + 5}
                  />
                </g>
              )}
              {isAct && !isCut && (
                <circle
                  cx={pktX}
                  cy={pktY}
                  r={isDetail ? 3.5 : 2.3}
                  fill={accent}
                />
              )}
              {isDetail && ed.label && (
                <text
                  x={(sx + ex) / 2}
                  y={(sy + ey) / 2 - 5}
                  textAnchor="middle"
                  fontSize="8.2"
                  fontWeight="600"
                  fill={isAct ? accent : pal.sub}
                  className="font-mono"
                >
                  {ed.label}
                </text>
              )}
            </g>
          );
        })}

        {nodes.map((nd) => {
          const p = coords.get(nd.id);
          if (!p) return null;
          const isAct = activeNodes.has(nd.id);
          const isDone = doneNodes.has(nd.id);
          const isWarn = warnNodes.has(nd.id);

          let bg = pal.cellBg;
          let bd = pal.cellBorder;
          let fg = pal.ink;
          if (isAct) {
            bg = accent;
            bd = accent;
            fg = '#FFFFFF';
          } else if (isWarn) {
            bg = pal.warnBg;
            bd = pal.warnBorder;
            fg = pal.warnText;
          } else if (isDone) {
            bg = pal.doneBg;
            bd = pal.doneBorder;
            fg = pal.doneText;
          }

          if (!isDetail) {
            const r = isAct ? 6.4 : 5.3;
            return (
              <g key={nd.id}>
                {isAct && (
                  <circle
                    cx={p.x}
                    cy={p.y}
                    r={r + 3.2}
                    fill={accent}
                    fillOpacity={0.22 + 0.14 * Math.sin(u * Math.PI)}
                  />
                )}
                <circle
                  cx={p.x}
                  cy={p.y}
                  r={r}
                  fill={bg}
                  stroke={bd}
                  strokeWidth="1.4"
                />
                <text
                  x={p.x}
                  y={p.y + 2.2}
                  textAnchor="middle"
                  fontSize="5.8"
                  fontWeight="700"
                  fill={fg}
                  className="font-mono"
                >
                  {nd.label.slice(0, 2)}
                </text>
              </g>
            );
          }

          const rw = Math.max(44, nd.label.length * 9 + 14);
          const rh = 24;
          return (
            <g key={nd.id}>
              {isAct &&
                (nd.shape === 'circle' ? (
                  <circle
                    cx={p.x}
                    cy={p.y}
                    r={20}
                    fill={accent}
                    fillOpacity={0.18 + 0.1 * Math.sin(u * Math.PI)}
                  />
                ) : (
                  <rect
                    x={p.x - rw / 2 - 4}
                    y={p.y - rh / 2 - 4}
                    width={rw + 8}
                    height={rh + 8}
                    rx="10"
                    fill={accent}
                    fillOpacity={0.18 + 0.1 * Math.sin(u * Math.PI)}
                  />
                ))}
              {nd.shape === 'circle' ? (
                <circle
                  cx={p.x}
                  cy={p.y}
                  r={15}
                  fill={bg}
                  stroke={bd}
                  strokeWidth={isAct ? 2 : 1.3}
                />
              ) : (
                <rect
                  x={p.x - rw / 2}
                  y={p.y - rh / 2}
                  width={rw}
                  height={rh}
                  rx="7"
                  fill={bg}
                  stroke={bd}
                  strokeWidth={isAct ? 2 : 1.3}
                />
              )}
              <text
                x={p.x}
                y={p.y + 3.3}
                textAnchor="middle"
                fontSize="9"
                fontWeight="700"
                fill={fg}
                className="font-mono"
              >
                {nd.label}
              </text>
              {nd.sub && (
                <text
                  x={p.x}
                  y={p.y + rh / 2 + 10}
                  textAnchor="middle"
                  fontSize="7.8"
                  fill={pal.sub}
                  className="font-mono"
                >
                  {nd.sub}
                </text>
              )}
            </g>
          );
        })}
      </g>
    );
  };

  const renderGridMatrix = () => {
    const mat = step.matrixOverride || sim.matrix || [
      ['1', '0', '1', '0'],
      ['0', '1', '1', '0'],
      ['1', '1', '0', '1'],
    ];
    const rows = mat.length;
    const cols = mat[0]?.length || 1;
    const hasOut = Boolean(sim.outLabels && sim.outLabels.length > 0);
    const availW = hasOut ? innerW * 0.62 : innerW;
    const cw = Math.min(isDetail ? 36 : 15, Math.floor((availW - 8) / cols));
    const ch = Math.min(isDetail ? 26 : 13.5, Math.floor((innerH - 8) / rows));
    const gridW = cw * cols;
    const gridH = ch * rows;
    const gx = leftX + (availW - gridW) / 2;
    const gy = topY + (innerH - gridH) / 2;

    const hlMap = new Map<string, 'active' | 'done' | 'warn'>();
    (step.highlightCells || []).forEach(([r, c, st]) => {
      hlMap.set(`${r},${c}`, st);
    });

    const foc = step.matrixFocus;
    // Smooth sliding focus box interpolation when transitioning between consecutive steps
    const interpFrac = rawFrac > 0.68 ? easeIo((rawFrac - 0.68) / 0.32) : 0;
    const smoothFoc: [number, number, number, number] | undefined =
      foc && nextStep.matrixFocus && interpFrac > 0
        ? [
            lerp(foc[0], nextStep.matrixFocus[0], interpFrac),
            lerp(foc[1], nextStep.matrixFocus[1], interpFrac),
            lerp(foc[2], nextStep.matrixFocus[2], interpFrac),
            lerp(foc[3], nextStep.matrixFocus[3], interpFrac),
          ]
        : foc;

    return (
      <g>
        {isDetail && sim.colHeaders && sim.colHeaders.slice(0, cols).map((chLbl, c) => (
          <text
            key={`ch-${c}`}
            x={gx + c * cw + cw / 2}
            y={gy - 6}
            textAnchor="middle"
            fontSize="7.8"
            fontWeight="600"
            fill={pal.sub}
            className="font-mono"
          >
            {chLbl}
          </text>
        ))}
        {isDetail && sim.rowHeaders && sim.rowHeaders.slice(0, rows).map((rhLbl, r) => (
          <text
            key={`rh-${r}`}
            x={gx - 5}
            y={gy + r * ch + ch / 2 + 3}
            textAnchor="end"
            fontSize="7.8"
            fontWeight="600"
            fill={pal.sub}
            className="font-mono"
          >
            {rhLbl}
          </text>
        ))}
        {mat.map((row, r) =>
          row.map((val, c) => {
            const bx = gx + c * cw;
            const by = gy + r * ch;
            const hl = hlMap.get(`${r},${c}`);
            const inFocus =
              foc && r >= foc[0] && c >= foc[1] && r <= foc[2] && c <= foc[3];

            let bg = pal.cellBg;
            let bd = pal.cellBorder;
            let fg = pal.ink;
            if (hl === 'active' || inFocus) {
              bg = accent;
              bd = accent;
              fg = '#FFFFFF';
            } else if (hl === 'done') {
              bg = pal.doneBg;
              bd = pal.doneBorder;
              fg = pal.doneText;
            } else if (hl === 'warn') {
              bg = pal.warnBg;
              bd = pal.warnBorder;
              fg = pal.warnText;
            }

            return (
              <g key={`${r}-${c}`}>
                <rect
                  x={bx + 1}
                  y={by + 1}
                  width={cw - 2}
                  height={ch - 2}
                  rx={isDetail ? 4 : 2}
                  fill={bg}
                  fillOpacity={inFocus && !hl ? 0.85 : 1}
                  stroke={bd}
                  strokeWidth="1"
                />
                {isDetail && (
                  <text
                    x={bx + cw / 2}
                    y={by + ch / 2 + 3}
                    textAnchor="middle"
                    fontSize="8.2"
                    fontWeight="700"
                    fill={fg}
                    className="font-mono"
                  >
                    {val}
                  </text>
                )}
              </g>
            );
          })
        )}

        {smoothFoc && (
          <rect
            x={gx + smoothFoc[1] * cw - 1}
            y={gy + smoothFoc[0] * ch - 1}
            width={(smoothFoc[3] - smoothFoc[1] + 1) * cw + 2}
            height={(smoothFoc[2] - smoothFoc[0] + 1) * ch + 2}
            rx={isDetail ? 5 : 3}
            fill="none"
            stroke="#F59E0B"
            strokeWidth={isDetail ? 2.2 : 1.5}
          />
        )}

        {hasOut && sim.outLabels && (() => {
          const outs = sim.outLabels;
          const ox = leftX + innerW * 0.72;
          const ow = rightX - ox - 4;
          const oh = Math.min(isDetail ? 22 : 11.5, Math.floor((innerH - 10) / outs.length));
          const oyStart = topY + (innerH - oh * outs.length - (outs.length - 1) * 3) / 2;
          const activeOut = step.outActiveIdx ?? stepIdx % outs.length;
          const midY = (topY + botY) / 2;
          return (
            <g>
              <line
                x1={gx + gridW + 4}
                y1={midY}
                x2={ox - 5}
                y2={midY}
                stroke={accent}
                strokeWidth={isDetail ? 1.8 : 1.2}
                strokeDasharray="3 2"
              />
              {outs.map((ol, i) => {
                const by = oyStart + i * (oh + 3);
                const act = i === activeOut;
                return (
                  <g key={i}>
                    <rect
                      x={ox}
                      y={by}
                      width={ow}
                      height={oh}
                      rx={isDetail ? 5 : 2.5}
                      fill={act ? accent : pal.cellBg}
                      stroke={act ? accent : pal.cellBorder}
                      strokeWidth="1"
                    />
                    {isDetail && (
                      <text
                        x={ox + ow / 2}
                        y={by + oh / 2 + 3}
                        textAnchor="middle"
                        fontSize="8"
                        fontWeight="700"
                        fill={act ? '#FFFFFF' : pal.ink}
                        className="font-mono"
                      >
                        {ol}
                      </text>
                    )}
                  </g>
                );
              })}
            </g>
          );
        })()}
      </g>
    );
  };

  const renderProtocolLadder = () => {
    const lanes = sim.lanes || ['Client', 'Server'];
    const msgs = sim.messages || [];
    const laneCount = Math.max(2, lanes.length);
    const padX = isDetail ? 46 : 16;
    const laneXs = lanes.map((_, i) =>
      lerp(leftX + padX, rightX - padX, i / (laneCount - 1))
    );
    const headH = isDetail ? 20 : 8;
    const lineTop = topY + headH + 4;
    const lineBot = botY - 4;
    const activeMsgIdx = Math.min(
      msgs.length - 1,
      step.messageIdx ?? stepIdx
    );

    return (
      <g>
        {laneXs.map((lx, i) => (
          <g key={i}>
            {isDetail ? (
              <>
                <rect
                  x={lx - 36}
                  y={topY}
                  width="72"
                  height="19"
                  rx="5"
                  fill={pal.cellBg}
                  stroke={pal.cellBorder}
                />
                <text
                  x={lx}
                  y={topY + 13}
                  textAnchor="middle"
                  fontSize="8.4"
                  fontWeight="700"
                  fill={pal.ink}
                  className="font-mono"
                >
                  {lanes[i]}
                </text>
              </>
            ) : (
              <circle
                cx={lx}
                cy={topY + 4}
                r="3.2"
                fill={i === 0 ? accent : pal.cellBg}
                stroke={accent}
                strokeWidth="1.2"
              />
            )}
            <line
              x1={lx}
              y1={lineTop}
              x2={lx}
              y2={lineBot}
              stroke={isDetail ? pal.cellBorder : accent}
              strokeOpacity={isDetail ? 1 : 0.35}
              strokeWidth={isDetail ? 1.4 : 1.1}
              strokeDasharray="3 2.5"
            />
          </g>
        ))}

        {msgs.map((m, idx) => {
          if (idx > activeMsgIdx) return null;
          const x0 = laneXs[m.from] ?? laneXs[0];
          const x1 = laneXs[m.to] ?? laneXs[laneXs.length - 1];
          const yRow = lerp(
            lineTop + (isDetail ? 12 : 7),
            lineBot - (isDetail ? 8 : 5),
            msgs.length > 1 ? idx / (msgs.length - 1) : 0.5
          );
          const isCurrent = idx === activeMsgIdx;
          const flyU = Math.max(0.32, u);
          const curX = isCurrent ? lerp(x0, x1, flyU) : x1;
          const col =
            m.state === 'warn'
              ? '#F43F5E'
              : m.state === 'done'
              ? '#10B981'
              : accent;
          const dir = x1 >= x0 ? 1 : -1;
          const hl = isDetail ? 6 : 4.2;

          return (
            <g key={idx} opacity={isCurrent ? 1 : 0.72}>
              <line
                x1={x0}
                y1={yRow}
                x2={curX}
                y2={yRow}
                stroke={col}
                strokeWidth={isCurrent ? (isDetail ? 2.1 : 1.7) : 1.2}
              />
              <polygon
                points={`${curX},${yRow} ${curX - dir * hl},${yRow - hl * 0.6} ${
                  curX - dir * hl
                },${yRow + hl * 0.6}`}
                fill={col}
              />
              {isCurrent && (
                <circle cx={curX} cy={yRow} r={isDetail ? 3.2 : 2.3} fill={col} />
              )}
              {isDetail && (
                <text
                  x={(x0 + x1) / 2}
                  y={yRow - 4}
                  textAnchor="middle"
                  fontSize="8.2"
                  fontWeight="700"
                  fill={isCurrent ? col : pal.sub}
                  className="font-mono"
                >
                  {m.label}
                </text>
              )}
            </g>
          );
        })}
      </g>
    );
  };

  const renderPipelineLanes = () => {
    const stages = sim.stages || [{ label: 'In' }, { label: 'Core' }, { label: 'Out' }];
    const n = stages.length;
    const gap = isDetail ? 12 : 4;
    const bw = Math.floor((innerW - (n - 1) * gap) / n);
    const bh = isDetail ? 38 : 23;
    const hasBranch = Boolean(sim.branchLabel);
    const cy = topY + innerH * (hasBranch ? 0.62 : 0.5);
    const y0 = cy - bh / 2;
    const activeStage = step.activeStage ?? Math.min(n - 1, stepIdx);

    return (
      <g>
        {hasBranch && (() => {
          const xStart = leftX + bw / 2;
          const xEnd = leftX + (n - 1) * (bw + gap) + bw / 2;
          const archY = y0 - (isDetail ? 26 : 13);
          const bypassOn = step.bypassActive ?? stepIdx >= 2;
          const dotX = (1 - u) * (1 - u) * xStart + 2 * (1 - u) * u * ((xStart + xEnd) / 2) + u * u * xEnd;
          const dotY = (1 - u) * (1 - u) * y0 + 2 * (1 - u) * u * archY + u * u * y0;
          return (
            <g>
              <path
                d={`M ${xStart} ${y0} Q ${(xStart + xEnd) / 2} ${archY} ${xEnd} ${y0}`}
                fill="none"
                stroke={bypassOn ? '#10B981' : pal.cellBorder}
                strokeWidth={bypassOn ? (isDetail ? 2 : 1.4) : 1.1}
                strokeDasharray="4 2.5"
              />
              {bypassOn && (
                <circle cx={dotX} cy={dotY} r={isDetail ? 3.5 : 2.3} fill="#10B981" />
              )}
              {isDetail && sim.branchLabel && (
                <text
                  x={(xStart + xEnd) / 2}
                  y={archY + 4}
                  textAnchor="middle"
                  fontSize="8.3"
                  fontWeight="700"
                  fill={bypassOn ? '#10B981' : pal.sub}
                  className="font-mono"
                >
                  {sim.branchLabel}
                </text>
              )}
            </g>
          );
        })()}

        {stages.map((st, i) => {
          const bx = leftX + i * (bw + gap);
          const isAct = i === activeStage;
          const isPast = i < activeStage;
          const bg = isAct ? accent : isPast ? pal.doneBg : pal.cellBg;
          const bd = isAct ? accent : isPast ? pal.doneBorder : pal.cellBorder;
          const fg = isAct ? '#FFFFFF' : isPast ? pal.doneText : pal.ink;

          return (
            <g key={i}>
              {i < n - 1 && (
                <g>
                  <line
                    x1={bx + bw}
                    y1={cy}
                    x2={bx + bw + gap}
                    y2={cy}
                    stroke={i <= activeStage ? accent : pal.cellBorder}
                    strokeWidth={isDetail ? 1.8 : 1.2}
                  />
                  {i === activeStage && (
                    <circle
                      cx={lerp(bx + bw, bx + bw + gap, u)}
                      cy={cy}
                      r={isDetail ? 3 : 2.1}
                      fill={accent}
                    />
                  )}
                </g>
              )}
              {isAct && (
                <rect
                  x={bx - (isDetail ? 3.5 : 1.5)}
                  y={y0 - (isDetail ? 3.5 : 1.5)}
                  width={bw + (isDetail ? 7 : 3)}
                  height={bh + (isDetail ? 7 : 3)}
                  rx={isDetail ? 9.5 : 4.5}
                  fill={accent}
                  fillOpacity={0.18 + 0.1 * Math.sin(u * Math.PI)}
                />
              )}
              <rect
                x={bx}
                y={y0}
                width={bw}
                height={bh}
                rx={isDetail ? 7 : 3.5}
                fill={bg}
                stroke={bd}
                strokeWidth={isAct ? 1.8 : 1.1}
              />
              <text
                x={bx + bw / 2}
                y={cy + (isDetail && st.sub ? -1 : 3)}
                textAnchor="middle"
                fontSize={isDetail ? 8.6 : 6.2}
                fontWeight="700"
                fill={fg}
                className="font-mono"
              >
                {isDetail ? st.label : st.label.slice(0, 3)}
              </text>
              {isDetail && st.sub && (
                <text
                  x={bx + bw / 2}
                  y={cy + 11}
                  textAnchor="middle"
                  fontSize="7.4"
                  fill={isAct ? 'rgba(255,255,255,0.86)' : pal.sub}
                  className="font-mono"
                >
                  {st.sub}
                </text>
              )}
            </g>
          );
        })}
      </g>
    );
  };

  const renderPlaneCurve = () => {
    const kind: AtlasCurveKind = sim.curveKind || 'adam';
    const phase = (step.curvePhase ?? stepIdx) + u * 0.85;
    const tNorm = Math.min(1, phase / 3.85);
    const axLeft = leftX + (isDetail ? 22 : 6);
    const axRight = rightX - (isDetail ? 16 : 6);
    const axTop = topY + (isDetail ? 10 : 4);
    const axBot = botY - (isDetail ? 14 : 5);
    const cw = axRight - axLeft;
    const ch = axBot - axTop;

    const axes = (
      <g>
        <g stroke={pal.cellBorder} strokeWidth="1">
          <line x1={axLeft} y1={axBot} x2={axRight} y2={axBot} />
          <line x1={axLeft} y1={axBot} x2={axLeft} y2={axTop} />
        </g>
        {isDetail && sim.curveLabels?.[0] && (
          <text
            x={axRight - 2}
            y={axBot + 11}
            textAnchor="end"
            fontSize="7.6"
            fontWeight="600"
            fill={pal.sub}
            className="font-mono"
          >
            {sim.curveLabels[0]} →
          </text>
        )}
        {isDetail && sim.curveLabels?.[1] && (
          <text
            x={axLeft + 5}
            y={axTop + 9}
            textAnchor="start"
            fontSize="7.6"
            fontWeight="600"
            fill={pal.sub}
            className="font-mono"
          >
            ↑ {sim.curveLabels[1]}
          </text>
        )}
      </g>
    );

    if (kind === 'perceptron' || kind === 'svm') {
      const slopeShift = kind === 'perceptron' ? lerp(0.32, 0.0, tNorm) : 0;
      const margin = kind === 'svm' ? lerp(4, isDetail ? 18 : 8, tNorm) : 0;
      const x1 = axLeft + cw * 0.08;
      const y1 = axBot - ch * (0.12 + slopeShift);
      const x2 = axLeft + cw * 0.9;
      const y2 = axTop + ch * (0.14 + slopeShift * 0.7);
      return (
        <g>
          {axes}
          {kind === 'svm' && (
            <>
              <line
                x1={x1}
                y1={y1 - margin}
                x2={x2}
                y2={y2 - margin}
                stroke={accent}
                strokeOpacity="0.5"
                strokeDasharray="3 2"
                strokeWidth="1.2"
              />
              <line
                x1={x1}
                y1={y1 + margin}
                x2={x2}
                y2={y2 + margin}
                stroke={accent}
                strokeOpacity="0.5"
                strokeDasharray="3 2"
                strokeWidth="1.2"
              />
            </>
          )}
          <line
            x1={x1}
            y1={y1}
            x2={x2}
            y2={y2}
            stroke={accent}
            strokeWidth={isDetail ? 2.3 : 1.7}
          />
          {[
            [0.24, 0.3],
            [0.36, 0.22],
            [0.44, 0.42],
          ].map(([ux, uy], i) => (
            <circle
              key={`p-${i}`}
              cx={axLeft + cw * ux}
              cy={axTop + ch * uy}
              r={isDetail ? 4.5 : 2.8}
              fill="#0EA5E9"
              stroke={kind === 'svm' && i === 2 ? '#F59E0B' : 'none'}
              strokeWidth="1.8"
            />
          ))}
          {[
            [0.62, 0.62],
            [0.76, 0.54],
            [0.72, 0.78],
          ].map(([ux, uy], i) => (
            <rect
              key={`n-${i}`}
              x={axLeft + cw * ux - (isDetail ? 4 : 2.5)}
              y={axTop + ch * uy - (isDetail ? 4 : 2.5)}
              width={isDetail ? 8 : 5}
              height={isDetail ? 8 : 5}
              rx="1.5"
              fill="#F43F5E"
              stroke={kind === 'svm' && i === 0 ? '#F59E0B' : 'none'}
              strokeWidth="1.8"
            />
          ))}
        </g>
      );
    }

    if (kind === 'embedding') {
      const pMan = { x: axLeft + cw * 0.22, y: axTop + ch * 0.72 };
      const pKing = { x: axLeft + cw * 0.42, y: axTop + ch * 0.26 };
      const pWoman = { x: axLeft + cw * 0.58, y: axTop + ch * 0.74 };
      const pQueen = { x: axLeft + cw * 0.78, y: axTop + ch * 0.28 };
      const curQx = lerp(pWoman.x, pQueen.x, tNorm);
      const curQy = lerp(pWoman.y, pQueen.y, tNorm);
      return (
        <g>
          {axes}
          <line x1={pMan.x} y1={pMan.y} x2={pKing.x} y2={pKing.y} stroke="#0EA5E9" strokeWidth={isDetail ? 2 : 1.5} />
          <line x1={pMan.x} y1={pMan.y} x2={pWoman.x} y2={pWoman.y} stroke={pal.muted} strokeDasharray="3 2" />
          <line x1={pKing.x} y1={pKing.y} x2={pQueen.x} y2={pQueen.y} stroke={pal.muted} strokeDasharray="3 2" />
          <line x1={pWoman.x} y1={pWoman.y} x2={curQx} y2={curQy} stroke={accent} strokeWidth={isDetail ? 2.2 : 1.6} />
          {[
            { p: pMan, lbl: 'Man', c: '#0EA5E9' },
            { p: pKing, lbl: 'King', c: '#0EA5E9' },
            { p: pWoman, lbl: 'Woman', c: accent },
            { p: pQueen, lbl: 'Queen', c: '#10B981' },
          ].map((it) => (
            <g key={it.lbl}>
              <circle cx={it.p.x} cy={it.p.y} r={isDetail ? 4.2 : 2.8} fill={it.c} />
              {isDetail && (
                <text x={it.p.x + 6} y={it.p.y + 3} fontSize="8.5" fontWeight="700" fill={pal.ink} className="font-mono">
                  {it.lbl}
                </text>
              )}
            </g>
          ))}
        </g>
      );
    }

    if (kind === 'vae' || kind === 'diffusion') {
      const cx = (axLeft + axRight) / 2;
      const cy = (axTop + axBot) / 2;
      const spread = kind === 'diffusion' ? lerp(isDetail ? 42 : 16, isDetail ? 7 : 3, tNorm) : isDetail ? 22 : 10;
      const seeds = [
        [-0.8, -0.6],
        [0.7, -0.5],
        [-0.5, 0.7],
        [0.8, 0.6],
        [0.1, -0.9],
        [-0.9, 0.1],
        [0.3, 0.2],
      ];
      return (
        <g>
          {kind === 'vae' && (
            <>
              <polygon
                points={`${axLeft + 6},${cy - (isDetail ? 24 : 11)} ${cx - (isDetail ? 38 : 15)},${cy - (isDetail ? 12 : 5.5)} ${cx - (isDetail ? 38 : 15)},${cy + (isDetail ? 12 : 5.5)} ${axLeft + 6},${cy + (isDetail ? 24 : 11)}`}
                fill={pal.cellBg}
                stroke={accent}
                strokeWidth="1.3"
              />
              <polygon
                points={`${cx + (isDetail ? 38 : 15)},${cy - (isDetail ? 12 : 5.5)} ${axRight - 6},${cy - (isDetail ? 24 : 11)} ${axRight - 6},${cy + (isDetail ? 24 : 11)} ${cx + (isDetail ? 38 : 15)},${cy + (isDetail ? 12 : 5.5)}`}
                fill={pal.cellBg}
                stroke="#10B981"
                strokeWidth="1.3"
              />
              {isDetail && (
                <>
                  <text x={axLeft + 26} y={cy + 3} fontSize="8" fontWeight="700" fill={pal.ink} className="font-mono">Enc</text>
                  <text x={axRight - 34} y={cy + 3} fontSize="8" fontWeight="700" fill={pal.ink} className="font-mono">Dec</text>
                </>
              )}
            </>
          )}
          <ellipse
            cx={cx}
            cy={cy}
            rx={spread * 1.25}
            ry={spread * 0.9}
            fill={accent}
            fillOpacity="0.16"
            stroke={accent}
            strokeDasharray="3 2"
          />
          {seeds.map(([sx, sy], i) => (
            <circle
              key={i}
              cx={cx + sx * spread}
              cy={cy + sy * spread * 0.8}
              r={isDetail ? 3.2 : 2.1}
              fill={i === stepIdx ? '#10B981' : accent}
            />
          ))}
        </g>
      );
    }

    if (kind === 'adam') {
      const gx = axLeft + cw * 0.76;
      const gy = axTop + ch * 0.68;
      const sx = axLeft + cw * 0.14;
      const sy = axTop + ch * 0.2;
      const mx = axLeft + cw * 0.42;
      const my = axTop + ch * 0.76;
      const bx = (1 - tNorm) * (1 - tNorm) * sx + 2 * (1 - tNorm) * tNorm * mx + tNorm * tNorm * gx;
      const by = (1 - tNorm) * (1 - tNorm) * sy + 2 * (1 - tNorm) * tNorm * my + tNorm * tNorm * gy;
      return (
        <g>
          <ellipse cx={gx} cy={gy} rx={cw * 0.48} ry={ch * 0.42} fill="none" stroke={pal.gridLine} strokeWidth="1.2" />
          <ellipse cx={gx} cy={gy} rx={cw * 0.28} ry={ch * 0.24} fill="none" stroke={pal.gridLine} strokeWidth="1.2" />
          <polyline
            points={`${sx},${sy} ${axLeft + cw * 0.26},${axTop + ch * 0.64} ${axLeft + cw * 0.38},${axTop + ch * 0.24} ${axLeft + cw * 0.54},${axTop + ch * 0.72}`}
            fill="none"
            stroke={pal.muted}
            strokeOpacity="0.55"
            strokeWidth="1.1"
            strokeDasharray="2.5 2"
          />
          <path
            d={`M ${sx} ${sy} Q ${mx} ${my} ${gx} ${gy}`}
            fill="none"
            stroke={accent}
            strokeWidth={isDetail ? 2.2 : 1.6}
          />
          <circle cx={gx} cy={gy} r={isDetail ? 4 : 2.6} fill="#10B981" />
          <circle cx={bx} cy={by} r={isDetail ? 4.8 : 3.2} fill={accent} stroke="#FFFFFF" strokeWidth="1.2" />
        </g>
      );
    }

    if (kind === 'batchnorm' || kind === 'entropy') {
      const shiftX = kind === 'batchnorm' ? lerp(cw * 0.24, 0, tNorm) : 0;
      const widthScale = kind === 'batchnorm' ? lerp(1.45, 0.85, tNorm) : 1.05;
      const pts: string[] = [];
      for (let k = 0; k <= 24; k++) {
        const uX = k / 24;
        const x = axLeft + uX * cw;
        const z = ((uX - 0.5 - shiftX / cw) / (0.18 * widthScale));
        const bell = Math.exp(-0.5 * z * z);
        const y = axBot - bell * ch * 0.78;
        pts.push(`${x.toFixed(1)},${y.toFixed(1)}`);
      }
      const cursorX = axLeft + cw * (0.2 + 0.6 * tNorm);
      return (
        <g>
          {axes}
          <line
            x1={axLeft + cw * 0.5}
            y1={axTop}
            x2={axLeft + cw * 0.5}
            y2={axBot}
            stroke="#10B981"
            strokeOpacity="0.5"
            strokeDasharray="3 2"
          />
          <polyline
            points={pts.join(' ')}
            fill="none"
            stroke={accent}
            strokeWidth={isDetail ? 2.2 : 1.7}
          />
          <circle cx={cursorX} cy={axBot - ch * 0.52} r={isDetail ? 3.8 : 2.6} fill={accent} />
        </g>
      );
    }

    if (kind === 'ppo') {
      const bLeft = axLeft + cw * 0.34;
      const bRight = axLeft + cw * 0.66;
      const yLow = axBot - ch * 0.22;
      const yMid = axBot - ch * 0.56;
      const curX = lerp(axLeft + cw * 0.15, axLeft + cw * 0.86, tNorm);
      const curY = curX < bRight ? lerp(yLow, yMid, (curX - axLeft - cw * 0.15) / (bRight - axLeft - cw * 0.15)) : yMid;
      return (
        <g>
          {axes}
          <rect
            x={bLeft}
            y={axTop + 4}
            width={bRight - bLeft}
            height={ch - 4}
            fill="#10B981"
            fillOpacity="0.14"
          />
          <line x1={axLeft + cw * 0.12} y1={yLow + 6} x2={axLeft + cw * 0.88} y2={axTop + 8} stroke={pal.muted} strokeDasharray="3 2" />
          <polyline
            points={`${axLeft + cw * 0.15},${yLow} ${bRight},${yMid} ${axLeft + cw * 0.88},${yMid}`}
            fill="none"
            stroke={accent}
            strokeWidth={isDetail ? 2.4 : 1.7}
          />
          <circle cx={curX} cy={curY} r={isDetail ? 4.2 : 2.8} fill="#F59E0B" />
        </g>
      );
    }

    if (kind === 'lattice') {
      const pts: Array<[number, number]> = [];
      for (let r = 0; r < 3; r++) {
        for (let c = 0; c < 4; c++) {
          pts.push([
            axLeft + cw * (0.16 + c * 0.2 + r * 0.08),
            axTop + ch * (0.22 + r * 0.3),
          ]);
        }
      }
      const p0 = pts[5];
      const p1 = pts[6];
      return (
        <g>
          {pts.map(([px, py], i) => (
            <circle key={i} cx={px} cy={py} r={isDetail ? 2.8 : 2} fill={pal.sub} />
          ))}
          <line x1={p0[0]} y1={p0[1]} x2={p1[0]} y2={p1[1]} stroke={accent} strokeWidth={isDetail ? 2 : 1.5} />
          <circle
            cx={p1[0] + (isDetail ? 7 : 3) * Math.sin(tNorm * Math.PI * 2)}
            cy={p1[1] - (isDetail ? 6 : 3)}
            r={isDetail ? 4 : 2.7}
            fill="#F43F5E"
          />
        </g>
      );
    }

    // Default: 'scaling' log-log power law
    const sx = axLeft + cw * 0.1;
    const sy = axTop + ch * 0.16;
    const ex = axLeft + cw * 0.88;
    const ey = axBot - ch * 0.14;
    const cx = lerp(sx, ex, tNorm);
    const cy = lerp(sy, ey, tNorm);
    return (
      <g>
        {axes}
        <line x1={sx} y1={sy} x2={ex} y2={ey} stroke={accent} strokeWidth={isDetail ? 2.3 : 1.7} />
        {[0.2, 0.5, 0.8].map((q, i) => (
          <circle
            key={i}
            cx={lerp(sx, ex, q)}
            cy={lerp(sy, ey, q)}
            r={isDetail ? 3.5 : 2.3}
            fill="#10B981"
          />
        ))}
        <circle cx={cx} cy={cy} r={isDetail ? 4.8 : 3} fill="#F59E0B" />
      </g>
    );
  };

  const renderBody = () => {
    switch (sim.family) {
      case 'cell_strip':
        return renderCellStrip();
      case 'tree_graph':
        return renderTreeOrRing(false);
      case 'ring_cluster':
        return renderTreeOrRing(true);
      case 'grid_matrix':
        return renderGridMatrix();
      case 'protocol_ladder':
        return renderProtocolLadder();
      case 'plane_curve':
        return renderPlaneCurve();
      case 'pipeline_lanes':
      default:
        return renderPipelineLanes();
    }
  };

  return (
    <svg
      viewBox={`0 0 ${W} ${H}`}
      className={className}
      aria-hidden="true"
    >
      {isDetail && (
        <g>
          <rect
            x="14"
            y="6"
            width={W - 28}
            height="24"
            rx="8"
            fill={pal.pillBg}
            stroke={pal.pillBorder}
            strokeWidth="1"
          />
          <circle cx="28" cy="18" r="4" fill={accent} />
          <text
            x="38"
            y="21.5"
            fontSize="9.8"
            fontWeight="700"
            fill={pal.ink}
            className="font-mono"
          >
            {step.status}
          </text>
        </g>
      )}

      {renderBody()}

      {isDetail && (
        <g>
          <circle cx="98" cy={H - 11} r="3.2" fill={accent} />
          <text x="105" y={H - 8} fontSize="8" fontWeight="600" fill={pal.sub}>
            当前活跃
          </text>
          <circle cx="168" cy={H - 11} r="3.2" fill="#F43F5E" />
          <text x="175" y={H - 8} fontSize="8" fontWeight="600" fill={pal.sub}>
            交换 / 拦截
          </text>
          <circle cx="246" cy={H - 11} r="3.2" fill="#10B981" />
          <text x="253" y={H - 8} fontSize="8" fontWeight="600" fill={pal.sub}>
            收敛 / 锁定
          </text>
        </g>
      )}
    </svg>
  );
}
