'use client';

import React from 'react';
import type { AtlasDiagramKind } from '@shared/data/atlas/types';

export interface AtlasMicroDiagramProps {
  kind: AtlasDiagramKind;
  accent: string;
  active?: boolean;
  size?: 'card' | 'detail';
  className?: string;
}

export default function AtlasMicroDiagram({
  kind,
  accent,
  active = false,
  size = 'card',
  className = '',
}: AtlasMicroDiagramProps) {
  const isDetail = size === 'detail';
  const strokeW = isDetail ? 1.8 : 1.5;
  const muted = 'currentColor';
  const pulseCls = active || isDetail ? 'animate-pulse' : '';

  const renderShape = () => {
    switch (kind) {
      case 'neuron':
        return (
          <g>
            {[10, 22, 34].map((y, idx) => (
              <g key={y}>
                <line x1="6" y1={y} x2="26" y2="22" stroke={muted} strokeOpacity="0.45" strokeWidth={strokeW} />
                <circle cx="6" cy={y} r={isDetail ? 2.8 : 2.3} fill={accent} fillOpacity={0.7 + idx * 0.1} />
              </g>
            ))}
            <circle cx="30" cy="22" r="7.5" fill={accent} fillOpacity="0.14" stroke={accent} strokeWidth={strokeW} />
            <text x="30" y="25" textAnchor="middle" fontSize="8" fill={accent} fontWeight="700">Σ</text>
            <line x1="37.5" y1="22" x2="54" y2="22" stroke={accent} strokeWidth={strokeW} className={pulseCls} />
            <polygon points="54,19 59,22 54,25" fill={accent} />
          </g>
        );

      case 'turing-tape':
        return (
          <g>
            <rect x="4" y="16" width="56" height="14" rx="2" fill="none" stroke={muted} strokeOpacity="0.45" strokeWidth={strokeW} />
            {[15, 26, 37, 48].map((x) => (
              <line key={x} x1={x} y1="16" x2={x} y2="30" stroke={muted} strokeOpacity="0.35" strokeWidth="1" />
            ))}
            <rect x="26" y="16" width="11" height="14" fill={accent} fillOpacity="0.22" stroke={accent} strokeWidth={strokeW} />
            <text x="31.5" y="25.5" textAnchor="middle" fontSize="7.5" fill={accent} fontWeight="700">1</text>
            <text x="20.5" y="25.5" textAnchor="middle" fontSize="7.5" fill={muted} fillOpacity="0.6">0</text>
            <text x="42.5" y="25.5" textAnchor="middle" fontSize="7.5" fill={muted} fillOpacity="0.6">1</text>
            <polygon points="31.5,14 27,7 36,7" fill={accent} className={pulseCls} />
          </g>
        );

      case 'perceptron':
        return (
          <g>
            <line x1="8" y1="36" x2="56" y2="8" stroke={accent} strokeWidth={strokeW} />
            <circle cx="15" cy="14" r="3" fill="#0ea5e9" />
            <circle cx="24" cy="10" r="3" fill="#0ea5e9" />
            <circle cx="14" cy="24" r="3" fill="#0ea5e9" />
            <rect x="37" y="27" width="5.5" height="5.5" rx="1" fill={accent} />
            <rect x="48" y="20" width="5.5" height="5.5" rx="1" fill={accent} />
            <rect x="44" y="32" width="5.5" height="5.5" rx="1" fill={accent} />
          </g>
        );

      case 'backprop':
        return (
          <g>
            {[11, 22, 33].map((y) => (
              <g key={y}>
                <circle cx="12" cy={y} r="2.6" fill={muted} fillOpacity="0.55" />
                <circle cx="32" cy={y} r="2.6" fill={accent} />
                <line x1="15" y1={y} x2="29" y2="22" stroke={muted} strokeOpacity="0.35" strokeWidth="1" />
                <line x1="35" y1={y} x2="49" y2="22" stroke={muted} strokeOpacity="0.35" strokeWidth="1" />
              </g>
            ))}
            <circle cx="52" cy="22" r="3.2" fill={accent} />
            <path d="M50 37 C38 41, 24 41, 13 37" fill="none" stroke={accent} strokeWidth={strokeW} strokeDasharray="3 2" className={pulseCls} />
            <polygon points="15,34.5 10,37 15,39.5" fill={accent} />
          </g>
        );

      case 'svm':
        return (
          <g>
            <line x1="10" y1="38" x2="54" y2="6" stroke={accent} strokeWidth={strokeW} />
            <line x1="6" y1="31" x2="46" y2="3" stroke={accent} strokeOpacity="0.45" strokeWidth="1" strokeDasharray="2.5 2" />
            <line x1="14" y1="41" x2="58" y2="13" stroke={accent} strokeOpacity="0.45" strokeWidth="1" strokeDasharray="2.5 2" />
            <circle cx="19" cy="21" r="3" fill="#0ea5e9" stroke={accent} strokeWidth="1.2" />
            <circle cx="14" cy="12" r="2.6" fill="#0ea5e9" fillOpacity="0.7" />
            <circle cx="43" cy="23" r="3" fill={accent} />
            <circle cx="50" cy="32" r="2.6" fill={accent} fillOpacity="0.7" />
          </g>
        );

      case 'lstm':
        return (
          <g>
            <line x1="5" y1="12" x2="59" y2="12" stroke={accent} strokeWidth={strokeW} />
            <polygon points="56,9.5 61,12 56,14.5" fill={accent} />
            <rect x="13" y="18" width="38" height="19" rx="4" fill={accent} fillOpacity="0.1" stroke={muted} strokeOpacity="0.45" strokeWidth={strokeW} />
            {[21, 32, 43].map((x) => (
              <g key={x}>
                <circle cx={x} cy="27.5" r="4" fill={accent} fillOpacity="0.24" stroke={accent} strokeWidth="1.2" />
                <line x1={x} y1="12" x2={x} y2="23.5" stroke={accent} strokeOpacity="0.55" strokeWidth="1" />
              </g>
            ))}
          </g>
        );

      case 'cnn':
        return (
          <g>
            <rect x="6" y="8" width="18" height="26" rx="2" fill="none" stroke={muted} strokeOpacity="0.45" strokeWidth={strokeW} />
            <rect x="10" y="13" width="8" height="8" fill={accent} fillOpacity="0.28" stroke={accent} strokeWidth="1.2" />
            <rect x="29" y="11" width="14" height="20" rx="2" fill={accent} fillOpacity="0.12" stroke={accent} strokeWidth={strokeW} />
            <rect x="48" y="14" width="10" height="14" rx="2" fill={accent} fillOpacity="0.25" stroke={accent} strokeWidth={strokeW} />
            <line x1="18" y1="17" x2="29" y2="21" stroke={accent} strokeWidth="1" strokeDasharray="2 1.5" />
            <line x1="43" y1="21" x2="48" y2="21" stroke={accent} strokeWidth="1" />
          </g>
        );

      case 'embedding':
        return (
          <g>
            <line x1="10" y1="36" x2="56" y2="36" stroke={muted} strokeOpacity="0.35" strokeWidth="1" />
            <line x1="10" y1="36" x2="10" y2="6" stroke={muted} strokeOpacity="0.35" strokeWidth="1" />
            <circle cx="21" cy="25" r="2.8" fill="#0ea5e9" />
            <circle cx="31" cy="13" r="2.8" fill="#0ea5e9" />
            <circle cx="38" cy="27" r="2.8" fill={accent} />
            <circle cx="48" cy="15" r="3" fill={accent} className={pulseCls} />
            <line x1="21" y1="25" x2="31" y2="13" stroke="#0ea5e9" strokeWidth="1.4" />
            <line x1="38" y1="27" x2="48" y2="15" stroke={accent} strokeWidth="1.4" />
            <line x1="21" y1="25" x2="38" y2="27" stroke={muted} strokeOpacity="0.4" strokeDasharray="2 2" strokeWidth="1" />
          </g>
        );

      case 'gan':
        return (
          <g>
            <rect x="6" y="14" width="16" height="16" rx="3" fill={accent} fillOpacity="0.16" stroke={accent} strokeWidth={strokeW} />
            <text x="14" y="25" textAnchor="middle" fontSize="8" fill={accent} fontWeight="700">G</text>
            <rect x="42" y="14" width="16" height="16" rx="3" fill="none" stroke={muted} strokeOpacity="0.55" strokeWidth={strokeW} />
            <text x="50" y="25" textAnchor="middle" fontSize="8" fill={muted} fontWeight="700">D</text>
            <path d="M23 17 Q32 10 41 17" fill="none" stroke={accent} strokeWidth={strokeW} />
            <path d="M41 27 Q32 34 23 27" fill="none" stroke="#0ea5e9" strokeWidth={strokeW} strokeDasharray="3 2" className={pulseCls} />
          </g>
        );

      case 'optimizer':
        return (
          <g>
            <path d="M6 10 Q28 44 58 14" fill="none" stroke={muted} strokeOpacity="0.45" strokeWidth={strokeW} />
            <path d="M12 15 L20 26 L26 29 L31 32" fill="none" stroke={accent} strokeWidth={strokeW} />
            <circle cx="12" cy="15" r="2.3" fill={muted} fillOpacity="0.6" />
            <circle cx="20" cy="26" r="2.3" fill={accent} fillOpacity="0.7" />
            <circle cx="31" cy="32" r="3.2" fill={accent} className={pulseCls} />
          </g>
        );

      case 'attention':
        return (
          <g>
            {[11, 22, 33].map((y1, i) =>
              [11, 22, 33].map((y2, j) => (
                <line
                  key={`${i}-${j}`}
                  x1="14"
                  y1={y1}
                  x2="50"
                  y2={y2}
                  stroke={accent}
                  strokeOpacity={i === j || (i === 1 && j === 2) ? 0.85 : 0.22}
                  strokeWidth={i === j ? 1.8 : 1}
                />
              ))
            )}
            {[11, 22, 33].map((y) => (
              <g key={y}>
                <rect x="8" y={y - 3} width="7" height="6" rx="1.5" fill={accent} fillOpacity="0.85" />
                <rect x="49" y={y - 3} width="7" height="6" rx="1.5" fill="#0ea5e9" fillOpacity="0.85" />
              </g>
            ))}
          </g>
        );

      case 'residual':
        return (
          <g>
            <rect x="20" y="10" width="24" height="9" rx="2" fill={accent} fillOpacity="0.14" stroke={accent} strokeWidth="1.3" />
            <rect x="20" y="25" width="24" height="9" rx="2" fill={accent} fillOpacity="0.14" stroke={accent} strokeWidth="1.3" />
            <line x1="8" y1="22" x2="20" y2="14.5" stroke={muted} strokeOpacity="0.55" strokeWidth="1.2" />
            <line x1="32" y1="19" x2="32" y2="25" stroke={muted} strokeOpacity="0.55" strokeWidth="1.2" />
            <path d="M12 21 C12 4, 52 4, 52 20" fill="none" stroke={accent} strokeWidth={strokeW} className={pulseCls} />
            <circle cx="53" cy="22" r="4.5" fill={accent} fillOpacity="0.2" stroke={accent} strokeWidth="1.3" />
            <text x="53" y="24.5" textAnchor="middle" fontSize="8" fill={accent} fontWeight="700">+</text>
          </g>
        );

      case 'mcts':
        return (
          <g>
            <circle cx="32" cy="8" r="3.2" fill={accent} />
            <line x1="32" y1="11" x2="18" y2="21" stroke={accent} strokeWidth="1.5" />
            <line x1="32" y1="11" x2="46" y2="21" stroke={muted} strokeOpacity="0.4" strokeWidth="1.2" />
            <circle cx="18" cy="22" r="3" fill={accent} />
            <circle cx="46" cy="22" r="2.8" fill={muted} fillOpacity="0.45" />
            <line x1="18" y1="25" x2="11" y2="35" stroke={muted} strokeOpacity="0.4" strokeWidth="1.2" />
            <line x1="18" y1="25" x2="25" y2="35" stroke={accent} strokeWidth="1.6" />
            <circle cx="11" cy="36" r="2.5" fill={muted} fillOpacity="0.45" />
            <circle cx="25" cy="36" r="3.2" fill="#10b981" className={pulseCls} />
          </g>
        );

      case 'diffusion':
        return (
          <g>
            <rect x="6" y="13" width="14" height="18" rx="2" fill="none" stroke={muted} strokeOpacity="0.45" strokeWidth="1.2" />
            {[9, 13, 17].map((x) =>
              [17, 22, 27].map((y) => (
                <circle key={`${x}-${y}`} cx={x} cy={y} r="0.9" fill={muted} fillOpacity="0.55" />
              ))
            )}
            <line x1="23" y1="22" x2="40" y2="22" stroke={accent} strokeWidth={strokeW} strokeDasharray="2.5 2" />
            <polygon points="39,19.5 43,22 39,24.5" fill={accent} />
            <rect x="44" y="13" width="14" height="18" rx="2" fill={accent} fillOpacity="0.16" stroke={accent} strokeWidth={strokeW} />
            <circle cx="51" cy="22" r="4" fill={accent} fillOpacity="0.7" />
          </g>
        );

      case 'rag':
        return (
          <g>
            <rect x="6" y="11" width="16" height="22" rx="2" fill="none" stroke={muted} strokeOpacity="0.5" strokeWidth={strokeW} />
            <line x1="10" y1="17" x2="18" y2="17" stroke={accent} strokeWidth="1.4" />
            <line x1="10" y1="22" x2="18" y2="22" stroke={muted} strokeOpacity="0.5" strokeWidth="1.2" />
            <line x1="10" y1="27" x2="16" y2="27" stroke={muted} strokeOpacity="0.5" strokeWidth="1.2" />
            <path d="M24 17 L38 17" stroke={accent} strokeWidth={strokeW} />
            <polygon points="37,14.5 41,17 37,19.5" fill={accent} />
            <rect x="42" y="11" width="16" height="22" rx="3" fill={accent} fillOpacity="0.18" stroke={accent} strokeWidth={strokeW} />
            <text x="50" y="25" textAnchor="middle" fontSize="8" fill={accent} fontWeight="700">LLM</text>
          </g>
        );

      case 'lora':
        return (
          <g>
            <rect x="8" y="10" width="18" height="24" rx="2" fill={muted} fillOpacity="0.08" stroke={muted} strokeOpacity="0.45" strokeWidth={strokeW} />
            <text x="17" y="25" textAnchor="middle" fontSize="8" fill={muted} fontWeight="700">W₀</text>
            <text x="31" y="25" textAnchor="middle" fontSize="9" fill={accent} fontWeight="700">+</text>
            <polygon points="37,11 44,18 44,26 37,33" fill={accent} fillOpacity="0.22" stroke={accent} strokeWidth="1.3" />
            <polygon points="56,11 49,18 49,26 56,33" fill={accent} fillOpacity="0.34" stroke={accent} strokeWidth="1.3" />
          </g>
        );

      case 'flash-attn':
        return (
          <g>
            {[0, 1, 2].map((r) =>
              [0, 1, 2, 3].map((c) => (
                <rect
                  key={`${r}-${c}`}
                  x={8 + c * 12}
                  y={9 + r * 9}
                  width="9.5"
                  height="6.5"
                  rx="1"
                  fill={r === c || (r === 1 && c === 2) ? accent : muted}
                  fillOpacity={r === c || (r === 1 && c === 2) ? 0.78 : 0.16}
                />
              ))
            )}
            <path d="M56 10 L51 22 L56 22 L50 34" fill="none" stroke={accent} strokeWidth="1.7" className={pulseCls} />
          </g>
        );

      case 'cot':
        return (
          <g>
            {[11, 26, 41].map((x, idx) => (
              <g key={x}>
                <rect
                  x={x}
                  y={16}
                  width="10"
                  height="12"
                  rx="2.5"
                  fill={accent}
                  fillOpacity={0.14 + idx * 0.22}
                  stroke={accent}
                  strokeWidth="1.3"
                />
                {idx < 2 && <line x1={x + 10} y1="22" x2={x + 15} y2="22" stroke={accent} strokeWidth="1.3" />}
              </g>
            ))}
            <circle cx="56" cy="22" r="3" fill="#10b981" className={pulseCls} />
          </g>
        );

      case 'react-loop':
        return (
          <g>
            <circle cx="32" cy="22" r="13" fill="none" stroke={accent} strokeOpacity="0.35" strokeWidth={strokeW} strokeDasharray="4 2" />
            <circle cx="32" cy="9" r="3.5" fill={accent} />
            <circle cx="43.5" cy="28.5" r="3.5" fill="#0ea5e9" />
            <circle cx="20.5" cy="28.5" r="3.5" fill="#10b981" />
            <circle cx="32" cy="22" r="3" fill={accent} fillOpacity="0.25" className={pulseCls} />
          </g>
        );

      case 'mcp-bus':
        return (
          <g>
            <rect x="18" y="17" width="28" height="10" rx="5" fill={accent} fillOpacity="0.22" stroke={accent} strokeWidth={strokeW} />
            <text x="32" y="24.5" textAnchor="middle" fontSize="6.5" fill={accent} fontWeight="700">MCP</text>
            {[12, 32, 52].map((x) => (
              <g key={x}>
                <line x1={x} y1="8" x2={x} y2="17" stroke={muted} strokeOpacity="0.45" strokeWidth="1.2" />
                <circle cx={x} cy="7" r="2.6" fill={accent} />
                <line x1={x} y1="27" x2={x} y2="36" stroke={muted} strokeOpacity="0.45" strokeWidth="1.2" />
                <rect x={x - 3} y="34.5" width="6" height="5" rx="1" fill="#0ea5e9" fillOpacity="0.85" />
              </g>
            ))}
          </g>
        );

      case 'cpu-pipeline':
        return (
          <g>
            {[0, 1, 2, 3].map((i) => (
              <rect
                key={i}
                x={8 + i * 12}
                y={8 + i * 7}
                width="14"
                height="6"
                rx="1.5"
                fill={accent}
                fillOpacity={0.25 + i * 0.18}
                stroke={accent}
                strokeWidth="1.1"
              />
            ))}
          </g>
        );

      case 'memory-page':
        return (
          <g>
            <rect x="7" y="9" width="18" height="26" rx="2" fill="none" stroke={muted} strokeOpacity="0.5" strokeWidth="1.3" />
            <rect x="39" y="9" width="18" height="26" rx="2" fill="none" stroke={accent} strokeWidth="1.3" />
            <rect x="9" y="13" width="14" height="5" fill={accent} fillOpacity="0.3" />
            <rect x="41" y="24" width="14" height="5" fill={accent} fillOpacity="0.5" />
            <path d="M25 15.5 C32 15.5, 32 26.5, 39 26.5" fill="none" stroke={accent} strokeWidth="1.4" />
          </g>
        );

      case 'btree':
        return (
          <g>
            <rect x="22" y="7" width="20" height="7" rx="1.5" fill={accent} fillOpacity="0.24" stroke={accent} strokeWidth="1.2" />
            <line x1="28" y1="14" x2="15" y2="25" stroke={muted} strokeOpacity="0.5" strokeWidth="1.2" />
            <line x1="36" y1="14" x2="49" y2="25" stroke={muted} strokeOpacity="0.5" strokeWidth="1.2" />
            <rect x="6" y="25" width="18" height="8" rx="1.5" fill="none" stroke={accent} strokeWidth="1.2" />
            <rect x="40" y="25" width="18" height="8" rx="1.5" fill="none" stroke={accent} strokeWidth="1.2" />
            <line x1="24" y1="29" x2="40" y2="29" stroke={accent} strokeWidth="1.2" strokeDasharray="2 1.5" />
          </g>
        );

      case 'tcp-stack':
        return (
          <g>
            {[9, 17, 25, 33].map((y, idx) => (
              <rect
                key={y}
                x={10 + idx * 3}
                y={y}
                width={44 - idx * 6}
                height="5.5"
                rx="1.5"
                fill={accent}
                fillOpacity={0.18 + idx * 0.16}
                stroke={accent}
                strokeOpacity="0.7"
                strokeWidth="1"
              />
            ))}
          </g>
        );

      case 'consensus-raft':
        return (
          <g>
            <circle cx="32" cy="11" r="4.2" fill={accent} />
            <circle cx="15" cy="31" r="3.5" fill="#10b981" fillOpacity="0.85" />
            <circle cx="49" cy="31" r="3.5" fill="#10b981" fillOpacity="0.85" />
            <line x1="30" y1="15" x2="17" y2="28" stroke={accent} strokeWidth="1.4" />
            <line x1="34" y1="15" x2="47" y2="28" stroke={accent} strokeWidth="1.4" />
            <line x1="19" y1="31" x2="45" y2="31" stroke={muted} strokeOpacity="0.35" strokeDasharray="2 2" strokeWidth="1.1" />
          </g>
        );

      case 'hash-ring':
        return (
          <g>
            <circle cx="32" cy="22" r="13.5" fill="none" stroke={muted} strokeOpacity="0.4" strokeWidth={strokeW} />
            {[0, 72, 144, 216, 288].map((deg, idx) => {
              const rad = (deg * Math.PI) / 180;
              const cx = 32 + Math.cos(rad) * 13.5;
              const cy = 22 + Math.sin(rad) * 13.5;
              return <circle key={deg} cx={cx} cy={cy} r={idx % 2 === 0 ? 3 : 2.3} fill={idx % 2 === 0 ? accent : '#0ea5e9'} />;
            })}
          </g>
        );

      case 'microservice':
        return (
          <g>
            <rect x="8" y="17" width="12" height="10" rx="2" fill={accent} fillOpacity="0.25" stroke={accent} strokeWidth="1.2" />
            <line x1="20" y1="22" x2="36" y2="12" stroke={muted} strokeOpacity="0.5" strokeWidth="1.1" />
            <line x1="20" y1="22" x2="36" y2="22" stroke={accent} strokeWidth="1.3" />
            <line x1="20" y1="22" x2="36" y2="32" stroke={muted} strokeOpacity="0.5" strokeWidth="1.1" />
            {[12, 22, 32].map((y) => (
              <rect key={y} x="36" y={y - 3.5} width="18" height="7" rx="1.5" fill={accent} fillOpacity="0.16" stroke={accent} strokeWidth="1.1" />
            ))}
          </g>
        );

      case 'crypto-key':
        return (
          <g>
            <circle cx="21" cy="22" r="7.5" fill={accent} fillOpacity="0.18" stroke={accent} strokeWidth={strokeW} />
            <circle cx="21" cy="22" r="2.5" fill={accent} />
            <line x1="28.5" y1="22" x2="54" y2="22" stroke={accent} strokeWidth={strokeW} />
            <line x1="44" y1="22" x2="44" y2="29" stroke={accent} strokeWidth={strokeW} />
            <line x1="51" y1="22" x2="51" y2="27" stroke={accent} strokeWidth={strokeW} />
          </g>
        );

      case 'merkle-tree':
        return (
          <g>
            <rect x="25" y="6" width="14" height="6.5" rx="1.5" fill={accent} />
            <line x1="30" y1="12.5" x2="19" y2="20" stroke={muted} strokeOpacity="0.5" strokeWidth="1.2" />
            <line x1="34" y1="12.5" x2="45" y2="20" stroke={muted} strokeOpacity="0.5" strokeWidth="1.2" />
            <rect x="13" y="20" width="12" height="6" rx="1" fill={accent} fillOpacity="0.35" stroke={accent} strokeWidth="1.1" />
            <rect x="39" y="20" width="12" height="6" rx="1" fill={accent} fillOpacity="0.35" stroke={accent} strokeWidth="1.1" />
            {[9, 21, 35, 47].map((x) => (
              <rect key={x} x={x} y="32" width="8" height="5.5" rx="1" fill={muted} fillOpacity="0.2" stroke={muted} strokeOpacity="0.45" strokeWidth="1" />
            ))}
          </g>
        );

      case 'zk-sandbox':
      default:
        return (
          <g>
            <path d="M32 6 L49 12 V23 C49 32 41 37 32 40 C23 37 15 32 15 23 V12 Z" fill={accent} fillOpacity="0.14" stroke={accent} strokeWidth={strokeW} />
            <polyline points="25,22 30,27 40,17" fill="none" stroke="#10b981" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
          </g>
        );
    }
  };

  return (
    <svg
      viewBox="0 0 64 44"
      className={className}
      aria-hidden="true"
      fill="none"
    >
      {renderShape()}
    </svg>
  );
}
