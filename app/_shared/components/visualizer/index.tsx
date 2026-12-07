'use client';

import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  AlgorithmVisualizerProps,
  DEFAULT_ML_PARAMS,
  MLHyperParams,
  VisualizationStep,
} from './types';
import { getAlgorithmMeta } from './registry';
import { SceneManager } from './core/SceneManager';
import {
  generateSortingAndSearchingSteps,
  renderSortingAndSearching,
} from './modules/sortingAndSearching';
import {
  generateDataStructureSteps,
  renderDataStructure,
} from './modules/dataStructures';
import { generateMath3DSteps, renderMath3D } from './modules/math3d';
import {
  generateMachineLearningSteps,
  renderMachineLearning,
} from './modules/machineLearning';
import {
  generateLlmAndAgentSteps,
  renderLlmAndAgent,
} from './modules/llmAndAgent';
import {
  generateSystemsSteps,
  renderSystems,
} from './modules/systemsAndConcurrency';
import { CodeLanguage, resolveStepCodeTrace } from './codeTraceMap';
import MathFormulaBox, { MixedMathText } from './MathFormulaBox';
import hljs from 'highlight.js';

function generateStepsForAlgorithm(
  algorithm: string,
  data: number[],
  detailedSteps: boolean,
  mlParams: MLHyperParams
): VisualizationStep[] {
  const meta = getAlgorithmMeta(algorithm);
  switch (meta.category) {
    case '排序算法':
    case '查找算法':
      return generateSortingAndSearchingSteps(algorithm, data, detailedSteps);
    case '数据结构':
      return generateDataStructureSteps(algorithm);
    case '数学可视化':
      return generateMath3DSteps(algorithm, data);
    case '机器学习':
      return generateMachineLearningSteps(algorithm, mlParams);
    case '大模型与 Agent':
      return generateLlmAndAgentSteps(algorithm, mlParams);
    case '系统与并发':
      return generateSystemsSteps(algorithm);
    default:
      return generateSortingAndSearchingSteps(algorithm, data, detailedSteps);
  }
}

function renderStepToGroup(
  algorithm: string,
  sceneManager: SceneManager,
  step: VisualizationStep,
  animateEntrance: boolean
) {
  sceneManager.clearContent();
  const meta = getAlgorithmMeta(algorithm);
  switch (meta.category) {
    case '排序算法':
    case '查找算法':
      renderSortingAndSearching(sceneManager.contentGroup, step);
      break;
    case '数据结构':
      renderDataStructure(sceneManager.contentGroup, step);
      break;
    case '数学可视化':
      renderMath3D(sceneManager.contentGroup, step);
      break;
    case '机器学习':
      renderMachineLearning(sceneManager.contentGroup, step);
      break;
    case '大模型与 Agent':
      renderLlmAndAgent(sceneManager.contentGroup, step);
      break;
    case '系统与并发':
      renderSystems(sceneManager.contentGroup, step);
      break;
    default:
      renderSortingAndSearching(sceneManager.contentGroup, step);
  }
  sceneManager.triggerStepTransition(animateEntrance);
}

interface ChartPoint {
  stepIdx: number;
  primary: number;
  secondary?: number;
}

function MiniConvergenceChart({
  title,
  primaryLabel,
  secondaryLabel,
  points,
}: {
  title: string;
  primaryLabel: string;
  secondaryLabel?: string;
  points: ChartPoint[];
}) {
  if (points.length === 0) return null;

  const allVals = points.flatMap((p) =>
    typeof p.secondary === 'number' ? [p.primary, p.secondary] : [p.primary]
  );
  const rawMin = Math.min(...allVals);
  const rawMax = Math.max(...allVals);
  const span = Math.max(rawMax - rawMin, 0.001);
  const w = 260;
  const h = 62;
  const padX = 8;
  const padY = 8;

  const toX = (idx: number) =>
    points.length === 1
      ? w / 2
      : padX + (idx / (points.length - 1)) * (w - padX * 2);
  const toY = (val: number) =>
    h - padY - ((val - rawMin) / span) * (h - padY * 2);

  const primaryPath = points
    .map((p, i) => `${i === 0 ? 'M' : 'L'} ${toX(i).toFixed(1)} ${toY(p.primary).toFixed(1)}`)
    .join(' ');
  const hasSecondary =
    Boolean(secondaryLabel) && points.every((p) => typeof p.secondary === 'number');
  const secondaryPath = hasSecondary
    ? points
        .map(
          (p, i) =>
            `${i === 0 ? 'M' : 'L'} ${toX(i).toFixed(1)} ${toY(p.secondary as number).toFixed(1)}`
        )
        .join(' ')
    : '';
  const last = points[points.length - 1];

  return (
    <div className="rounded-xl border border-indigo-400/25 bg-slate-900/90 px-3 py-2 space-y-1.5">
      <div className="flex flex-wrap items-center justify-between gap-2 text-[10.5px] font-mono">
        <span className="text-sky-300 font-semibold">{title}</span>
        <div className="flex items-center gap-2.5">
          <span className="inline-flex items-center gap-1 text-amber-300">
            <span className="w-2 h-0.5 bg-amber-400 inline-block" />
            {primaryLabel}: {last.primary}
          </span>
          {hasSecondary && (
            <span className="inline-flex items-center gap-1 text-emerald-300">
              <span className="w-2 h-0.5 bg-emerald-400 inline-block" />
              {secondaryLabel}: {last.secondary}
            </span>
          )}
        </div>
      </div>
      <svg
        viewBox={`0 0 ${w} ${h}`}
        className="w-full h-[62px] overflow-visible"
        aria-label={title}
      >
        <line
          x1={padX}
          y1={h - padY}
          x2={w - padX}
          y2={h - padY}
          stroke="rgba(148,163,184,0.18)"
          strokeWidth="1"
        />
        <line
          x1={padX}
          y1={padY}
          x2={w - padX}
          y2={padY}
          stroke="rgba(148,163,184,0.12)"
          strokeDasharray="3 3"
          strokeWidth="1"
        />
        {points.length > 1 && (
          <path
            d={primaryPath}
            fill="none"
            stroke="#fbbf24"
            strokeWidth="2"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        )}
        {hasSecondary && points.length > 1 && (
          <path
            d={secondaryPath}
            fill="none"
            stroke="#10b981"
            strokeWidth="2"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        )}
        <circle
          cx={toX(points.length - 1)}
          cy={toY(last.primary)}
          r="3.2"
          fill="#fbbf24"
        />
        {hasSecondary && typeof last.secondary === 'number' && (
          <circle
            cx={toX(points.length - 1)}
            cy={toY(last.secondary)}
            r="3.2"
            fill="#10b981"
          />
        )}
      </svg>
    </div>
  );
}

export default function AlgorithmVisualizer({
  algorithm,
  data,
  speed = 1000,
  onOpenInEditor,
}: AlgorithmVisualizerProps) {
  const [isPlaying, setIsPlaying] = useState(false);
  const [currentStep, setCurrentStep] = useState(0);
  const [steps, setSteps] = useState<VisualizationStep[]>([]);
  const [autoOrbit, setAutoOrbit] = useState(true);
  const [showCodeStudio, setShowCodeStudio] = useState(true);
  const [theaterZoom, setTheaterZoom] = useState(true);
  const [codeLang, setCodeLang] = useState<CodeLanguage>('cpp');
  const [showHudFormula, setShowHudFormula] = useState(true);
  const [speedMultiplier, setSpeedMultiplier] = useState<number>(1);
  const [detailedSteps, setDetailedSteps] = useState(true);
  const [mlParams, setMlParams] = useState<MLHyperParams>(DEFAULT_ML_PARAMS);
  const [prevSnapshot, setPrevSnapshot] = useState<{
    algo: string;
    step: number;
    lines: number[];
    vars: Record<string, string>;
  }>({ algo: '', step: -1, lines: [], vars: {} });

  const canvasRef = useRef<HTMLCanvasElement>(null);
  const managerRef = useRef<SceneManager | null>(null);
  const codeContainerRef = useRef<HTMLDivElement>(null);
  const lastAlgoRef = useRef<string>('');

  const meta = getAlgorithmMeta(algorithm);
  const isSortingOrSearch =
    meta.category === '排序算法' ||
    algorithm === 'binary' ||
    algorithm === 'linear';
  const hasInteractiveMlParams =
    (meta.category === '机器学习' &&
      ['gradient-descent', 'kmeans', 'linear-regression', 'svm', 'transformer'].includes(
        algorithm
      )) ||
    (meta.category === '大模型与 Agent' &&
      ['kv-cache', 'grpo', 'lora'].includes(algorithm));

  // 1. Initialize 3D SceneManager once
  useEffect(() => {
    if (!canvasRef.current) return;
    const manager = new SceneManager(canvasRef.current);
    managerRef.current = manager;
    return () => {
      manager.dispose();
      managerRef.current = null;
    };
  }, []);

  // Trigger resize on SceneManager when toggling split code studio or theater zoom
  useEffect(() => {
    const timer = setTimeout(() => {
      if (managerRef.current) {
        managerRef.current.resize();
      }
      if (typeof window !== 'undefined') {
        window.dispatchEvent(new Event('resize'));
      }
    }, 60);
    return () => clearTimeout(timer);
  }, [showCodeStudio, theaterZoom]);

  // 2. Apply optimal camera preset & generate steps when algorithm, data, detail mode, or ML hyperparams change
  useEffect(() => {
    setIsPlaying(false);
    const nextSteps = generateStepsForAlgorithm(
      algorithm,
      [...data],
      detailedSteps,
      mlParams
    );
    setSteps(nextSteps);
    setCurrentStep(0);

    if (managerRef.current && lastAlgoRef.current !== algorithm) {
      managerRef.current.applyCameraPreset(meta.cameraPreset, false);
    }
  }, [algorithm, data, detailedSteps, mlParams, meta.cameraPreset]);

  // 3. Render current step into 3D scene (entrance animation only on algorithm switch)
  useEffect(() => {
    if (!managerRef.current || steps.length === 0) return;
    const step = steps[Math.min(currentStep, steps.length - 1)];
    if (step) {
      const isAlgoChange = lastAlgoRef.current !== algorithm;
      lastAlgoRef.current = algorithm;
      renderStepToGroup(algorithm, managerRef.current, step, isAlgoChange);
    }
  }, [algorithm, currentStep, steps]);

  // 4. Auto playback timer
  useEffect(() => {
    if (!isPlaying) return;
    if (currentStep >= steps.length - 1) {
      setIsPlaying(false);
      return;
    }
    const delayMs = Math.max(80, Math.round(speed / speedMultiplier));
    const timer = setTimeout(() => {
      setCurrentStep((prev) => Math.min(steps.length - 1, prev + 1));
    }, delayMs);
    return () => clearTimeout(timer);
  }, [isPlaying, currentStep, steps.length, speed, speedMultiplier]);

  const activeStep = steps[currentStep];
  const progressPercent =
    steps.length > 1 ? Math.round((currentStep / (steps.length - 1)) * 100) : 0;

  // 5. Resolve synchronized live code lines & variables for current step
  const codeTrace = useMemo(
    () =>
      resolveStepCodeTrace(
        algorithm,
        activeStep,
        currentStep,
        steps.length,
        codeLang
      ),
    [algorithm, activeStep, currentStep, steps.length, codeLang]
  );

  // 收集当前已推进步数的收敛指标折线数据（机器学习算法专用）
  const chartSeries = useMemo(() => {
    const pts: ChartPoint[] = [];
    let title = '';
    let primaryLabel = '';
    let secondaryLabel: string | undefined;
    for (let i = 0; i <= Math.min(currentStep, steps.length - 1); i++) {
      const m = steps[i]?.chartMetric;
      if (m) {
        title = m.title;
        primaryLabel = m.primaryLabel;
        secondaryLabel = m.secondaryLabel;
        pts.push({
          stepIdx: i,
          primary: m.primaryValue,
          secondary: m.secondaryValue,
        });
      }
    }
    return { title, primaryLabel, secondaryLabel, pts };
  }, [steps, currentStep]);

  // 将连续相同的 stageLabel 聚合为可点击的阶段里程碑分段进度条
  const stageSegments = useMemo(() => {
    const segs: Array<{
      label: string;
      startIdx: number;
      endIdx: number;
      count: number;
    }> = [];
    steps.forEach((st, idx) => {
      const label = st.stageLabel || '';
      if (!label) return;
      const last = segs[segs.length - 1];
      if (last && last.label === label) {
        last.endIdx = idx;
        last.count += 1;
      } else {
        segs.push({ label, startIdx: idx, endIdx: idx, count: 1 });
      }
    });
    return segs;
  }, [steps]);

  // 在步数/代码变更后更新“上一帧快照”，用于代码行残影和变量变更闪烁
  const currVarMap = useMemo(() => {
    const map: Record<string, string> = {};
    codeTrace.variables.forEach((v) => {
      map[v.name] = v.value;
    });
    return map;
  }, [codeTrace.variables]);

  const prevStepCacheRef = useRef<{
    algo: string;
    step: number;
    lines: number[];
    vars: Record<string, string>;
  }>({ algo: '', step: -1, lines: [], vars: {} });

  useEffect(() => {
    const prev = prevStepCacheRef.current;
    if (prev.algo === algorithm && prev.step !== currentStep) {
      setPrevSnapshot(prev);
    } else if (prev.algo !== algorithm) {
      setPrevSnapshot({ algo: algorithm, step: -1, lines: [], vars: {} });
    }
    prevStepCacheRef.current = {
      algo: algorithm,
      step: currentStep,
      lines: codeTrace.activeLines,
      vars: currVarMap,
    };
  }, [algorithm, currentStep, codeTrace.activeLines, currVarMap]);

  // Smooth scroll active line into view inside the code container
  useEffect(() => {
    if (!showCodeStudio || !codeContainerRef.current) return;
    const targetLine = codeTrace.activeLines[0];
    if (!targetLine) return;
    const lineEl = codeContainerRef.current.querySelector(
      `[data-code-line="${targetLine}"]`
    ) as HTMLElement | null;
    if (lineEl) {
      const container = codeContainerRef.current;
      const targetScroll =
        lineEl.offsetTop - container.clientHeight / 2 + lineEl.clientHeight / 2;
      container.scrollTo({ top: Math.max(0, targetScroll), behavior: 'smooth' });
    }
  }, [codeTrace.activeLines, showCodeStudio, codeLang]);

  const handlePlayToggle = () => {
    if (isPlaying) {
      setIsPlaying(false);
    } else {
      if (currentStep >= steps.length - 1) {
        setCurrentStep(0);
      }
      setIsPlaying(true);
    }
  };

  const handleToggleAutoOrbit = () => {
    const next = !autoOrbit;
    setAutoOrbit(next);
    if (managerRef.current) {
      managerRef.current.autoOrbitEnabled = next;
    }
  };

  // 提取当前帧内高亮变量，用于激活代码行尾的内联调试胶囊展示
  const inlineActiveVarSummary = useMemo(() => {
    const highlighted = codeTrace.variables.filter((v) => v.highlight);
    const pick = highlighted.length > 0 ? highlighted.slice(0, 2) : codeTrace.variables.slice(0, 2);
    return pick.map((v) => `${v.name}=${v.value}`).join(' · ');
  }, [codeTrace.variables]);

  const handleVisualizerKeyDown = (e: React.KeyboardEvent<HTMLDivElement>) => {
    const tag = (e.target as HTMLElement)?.tagName;
    if (tag === 'INPUT' || tag === 'TEXTAREA') return;
    if (e.key === 'ArrowLeft') {
      e.preventDefault();
      setIsPlaying(false);
      setCurrentStep((prev) => Math.max(0, prev - 1));
    } else if (e.key === 'ArrowRight') {
      e.preventDefault();
      setIsPlaying(false);
      setCurrentStep((prev) => Math.min(Math.max(steps.length - 1, 0), prev + 1));
    }
  };

  return (
    <div
      tabIndex={0}
      onKeyDown={handleVisualizerKeyDown}
      className="space-y-3 outline-none"
    >
      {/* 顶部算法专属图例栏 + 视图切换 + 实时指标徽章 */}
      <div
        className="flex flex-wrap items-center justify-between gap-2.5 px-3.5 py-2.5 rounded-xl border text-xs"
        style={{
          background: 'rgba(15, 23, 42, 0.85)',
          borderColor: 'rgba(148, 163, 184, 0.18)',
        }}
      >
        <div className="flex flex-wrap items-center gap-3.5 text-slate-300">
          {meta.legends.map((item, idx) => (
            <div key={idx} className="flex items-center gap-1.5">
              <span
                className="w-2.5 h-2.5 rounded-full inline-block shrink-0"
                style={{
                  backgroundColor: item.color,
                  boxShadow: item.glow ? `0 0 8px ${item.color}` : undefined,
                }}
              />
              <MixedMathText text={item.label} />
            </div>
          ))}
        </div>

        {/* 右侧：实时遥测指标胶囊 + 双联放大 + 代码演示舱开关 */}
        <div className="flex flex-wrap items-center gap-2">
          {activeStep?.metrics &&
            Object.entries(activeStep.metrics).map(([k, v]) => (
              <span
                key={k}
                className="px-2.5 py-0.5 rounded-md font-mono text-[11px] bg-indigo-500/15 text-indigo-200 border border-indigo-400/25"
              >
                <span className="text-slate-400 mr-1">{k}:</span>
                <strong className="text-sky-300">{v}</strong>
              </span>
            ))}

          {showCodeStudio && (
            <button
              type="button"
              onClick={() => setTheaterZoom((v) => !v)}
              className={`px-2.5 py-1 rounded-lg font-mono text-[11px] font-bold border transition-all flex items-center gap-1 ${
                theaterZoom
                  ? 'bg-sky-500/20 text-sky-300 border-sky-400/40'
                  : 'bg-slate-800/80 text-slate-300 border-white/10 hover:bg-slate-700'
              }`}
              title="同时放大左侧 3D 舞台与右侧完整代码推演面板"
            >
              <span>{theaterZoom ? '🗖 双联放大: 开启' : '🗗 标准高度'}</span>
            </button>
          )}

          <button
            type="button"
            onClick={() => {
              setShowCodeStudio((v) => {
                const next = !v;
                if (next) setTheaterZoom(true);
                return next;
              });
            }}
            className={`px-2.5 py-1 rounded-lg font-mono text-[11px] font-bold border transition-all flex items-center gap-1.5 ${
              showCodeStudio
                ? 'bg-emerald-500/20 text-emerald-300 border-emerald-400/40 shadow-[0_0_12px_rgba(16,185,129,0.2)]'
                : 'bg-slate-800/80 text-slate-300 border-white/10 hover:bg-slate-700'
            }`}
          >
            <span>{showCodeStudio ? '⚡ 同步代码演示: 开启' : '💻 开启代码演示动画'}</span>
          </button>
        </div>
      </div>

      {/* 独立全宽核心数学律横幅（脱离 3D 画布遮挡区，大字号高清自适应排布，彻底消除横向/纵向滚动条） */}
      {showHudFormula ? (
        <div
          className="px-4 py-2.5 rounded-xl border flex flex-wrap items-center justify-between gap-3 overflow-hidden"
          style={{
            background: 'linear-gradient(90deg, rgba(15, 23, 42, 0.94) 0%, rgba(17, 24, 39, 0.90) 100%)',
            borderColor: 'rgba(56, 189, 248, 0.32)',
          }}
        >
          <div className="flex flex-wrap items-center gap-3.5 min-w-0 flex-1 overflow-hidden">
            <span className="shrink-0 px-2.5 py-1 rounded-lg bg-sky-500/15 border border-sky-400/30 text-xs font-mono font-bold text-sky-300 flex items-center gap-1.5">
              <span>🧮</span>
              <span>核心数学律 (LaTeX)</span>
            </span>
            <div className="min-w-0 flex-1 overflow-hidden">
              <MathFormulaBox algorithmId={algorithm} compact={true} />
            </div>
          </div>
          <button
            type="button"
            onClick={() => setShowHudFormula(false)}
            className="shrink-0 text-xs text-slate-400 hover:text-white px-2 py-1 rounded-lg hover:bg-white/5 transition-colors"
            title="收起公式横幅"
          >
            收起 ✕
          </button>
        </div>
      ) : (
        <div className="flex justify-start">
          <button
            type="button"
            onClick={() => setShowHudFormula(true)}
            className="px-2.5 py-1 rounded-lg bg-slate-900/80 border border-sky-500/30 text-[11px] font-mono text-sky-300 hover:bg-slate-800 transition-colors"
          >
            🧮 展开核心数学律 (LaTeX)
          </button>
        </div>
      )}

      {/* 机器学习交互式超参数实验条（5大高频核心 ML 算法专属） */}
      {hasInteractiveMlParams && (
        <div
          className="px-3.5 py-2 rounded-xl border flex flex-wrap items-center justify-between gap-3 text-xs"
          style={{
            background: 'rgba(15, 23, 42, 0.86)',
            borderColor: 'rgba(16, 185, 129, 0.28)',
          }}
        >
          <span className="font-mono font-bold text-emerald-300 flex items-center gap-1.5 shrink-0">
            <span>🔬</span>
            <span>实时交互调参</span>
          </span>

          {algorithm === 'gradient-descent' && (
            <div className="flex flex-wrap items-center gap-3">
              <label className="flex items-center gap-2 text-slate-300 font-mono text-[11px]">
                <span>学习率 lr = {mlParams.lr.toFixed(2)}</span>
                <input
                  type="range"
                  min={0.05}
                  max={2.4}
                  step={0.05}
                  value={mlParams.lr}
                  onChange={(e) =>
                    setMlParams((p) => ({ ...p, lr: parseFloat(e.target.value) }))
                  }
                  className="w-28 accent-emerald-400 cursor-pointer"
                />
              </label>
              <div className="inline-flex gap-1">
                {[
                  { label: '稳健 0.2', val: 0.2 },
                  { label: '适中 0.6', val: 0.6 },
                  { label: '过大震荡 1.8', val: 1.8 },
                ].map((preset) => (
                  <button
                    key={preset.val}
                    type="button"
                    onClick={() => setMlParams((p) => ({ ...p, lr: preset.val }))}
                    className={`px-2 py-0.5 rounded-md font-mono text-[10.5px] border transition-colors ${
                      Math.abs(mlParams.lr - preset.val) < 0.03
                        ? 'bg-emerald-500/20 text-emerald-200 border-emerald-400/50'
                        : 'bg-slate-800/80 text-slate-400 border-white/10 hover:text-white'
                    }`}
                  >
                    {preset.label}
                  </button>
                ))}
              </div>
            </div>
          )}

          {algorithm === 'kmeans' && (
            <div className="flex flex-wrap items-center gap-2.5 font-mono text-[11px]">
              <span className="text-slate-300">聚类数 K:</span>
              {[2, 3, 4, 5].map((kVal) => (
                <button
                  key={kVal}
                  type="button"
                  onClick={() => setMlParams((p) => ({ ...p, k: kVal }))}
                  className={`px-2.5 py-0.5 rounded-md border transition-colors ${
                    mlParams.k === kVal
                      ? 'bg-emerald-500/25 text-emerald-200 border-emerald-400/50 font-bold'
                      : 'bg-slate-800/80 text-slate-400 border-white/10 hover:text-white'
                  }`}
                >
                  K={kVal}
                </button>
              ))}
              <button
                type="button"
                onClick={() => setMlParams((p) => ({ ...p, seed: p.seed + 1 }))}
                className="px-2.5 py-0.5 rounded-md bg-indigo-500/20 hover:bg-indigo-500/35 text-indigo-200 border border-indigo-400/35 transition-colors"
              >
                🎲 重随初始质心
              </button>
            </div>
          )}

          {algorithm === 'linear-regression' && (
            <div className="flex flex-wrap items-center gap-4 font-mono text-[11px] text-slate-300">
              <label className="flex items-center gap-2">
                <span>lr = {(mlParams.lr * 0.22).toFixed(3)}</span>
                <input
                  type="range"
                  min={0.08}
                  max={0.35}
                  step={0.02}
                  value={mlParams.lr}
                  onChange={(e) =>
                    setMlParams((p) => ({ ...p, lr: parseFloat(e.target.value) }))
                  }
                  className="w-24 accent-sky-400 cursor-pointer"
                />
              </label>
              <label className="flex items-center gap-2">
                <span>噪声 σ = {mlParams.noise.toFixed(2)}</span>
                <input
                  type="range"
                  min={0.1}
                  max={2.2}
                  step={0.15}
                  value={mlParams.noise}
                  onChange={(e) =>
                    setMlParams((p) => ({ ...p, noise: parseFloat(e.target.value) }))
                  }
                  className="w-24 accent-amber-400 cursor-pointer"
                />
              </label>
            </div>
          )}

          {algorithm === 'svm' && (
            <label className="flex items-center gap-2.5 font-mono text-[11px] text-slate-300">
              <span>RBF 核宽度 γ = {mlParams.gamma.toFixed(2)}</span>
              <input
                type="range"
                min={0.08}
                max={0.42}
                step={0.02}
                value={mlParams.gamma}
                onChange={(e) =>
                  setMlParams((p) => ({ ...p, gamma: parseFloat(e.target.value) }))
                }
                className="w-32 accent-purple-400 cursor-pointer"
              />
            </label>
          )}

          {algorithm === 'transformer' && (
            <div className="flex flex-wrap items-center gap-1.5 font-mono text-[11px]">
              <span className="text-slate-300 mr-1">聚焦 Query:</span>
              <button
                type="button"
                onClick={() => setMlParams((p) => ({ ...p, focusToken: -1 }))}
                className={`px-2 py-0.5 rounded-md border transition-colors ${
                  mlParams.focusToken === -1
                    ? 'bg-emerald-500/25 text-emerald-200 border-emerald-400/50 font-bold'
                    : 'bg-slate-800/80 text-slate-400 border-white/10 hover:text-white'
                }`}
              >
                全词轮播
              </button>
              {['小猫', '追逐', '发光', '蝴蝶', '穿过', '花园'].map((tok, idx) => (
                <button
                  key={tok}
                  type="button"
                  onClick={() => setMlParams((p) => ({ ...p, focusToken: idx }))}
                  className={`px-2 py-0.5 rounded-md border transition-colors ${
                    mlParams.focusToken === idx
                      ? 'bg-amber-500/25 text-amber-200 border-amber-400/50 font-bold'
                      : 'bg-slate-800/80 text-slate-400 border-white/10 hover:text-white'
                  }`}
                >
                  {tok}
                </button>
              ))}
            </div>
          )}

          {algorithm === 'kv-cache' && (
            <div className="flex flex-wrap items-center gap-2 font-mono text-[11px]">
              <span className="text-slate-300">上下文长度 SeqLen:</span>
              {[4, 8, 12, 16].map((lenVal) => (
                <button
                  key={lenVal}
                  type="button"
                  onClick={() => setMlParams((p) => ({ ...p, seqLen: lenVal }))}
                  className={`px-2.5 py-0.5 rounded-md border transition-colors ${
                    mlParams.seqLen === lenVal
                      ? 'bg-emerald-500/25 text-emerald-200 border-emerald-400/50 font-bold'
                      : 'bg-slate-800/80 text-slate-400 border-white/10 hover:text-white'
                  }`}
                >
                  {lenVal} Tokens
                </button>
              ))}
            </div>
          )}

          {algorithm === 'grpo' && (
            <div className="flex flex-wrap items-center gap-4 font-mono text-[11px] text-slate-300">
              <div className="flex items-center gap-1.5">
                <span>组采样数 G:</span>
                {[4, 8].map((gVal) => (
                  <button
                    key={gVal}
                    type="button"
                    onClick={() => setMlParams((p) => ({ ...p, groupSize: gVal }))}
                    className={`px-2.5 py-0.5 rounded-md border transition-colors ${
                      mlParams.groupSize === gVal
                        ? 'bg-emerald-500/25 text-emerald-200 border-emerald-400/50 font-bold'
                        : 'bg-slate-800/80 text-slate-400 border-white/10 hover:text-white'
                    }`}
                  >
                    G={gVal}
                  </button>
                ))}
              </div>
              <label className="flex items-center gap-2">
                <span>KL 惩罚 β = {mlParams.klBeta.toFixed(2)}</span>
                <input
                  type="range"
                  min={0.02}
                  max={0.2}
                  step={0.02}
                  value={mlParams.klBeta}
                  onChange={(e) =>
                    setMlParams((p) => ({ ...p, klBeta: parseFloat(e.target.value) }))
                  }
                  className="w-24 accent-amber-400 cursor-pointer"
                />
              </label>
            </div>
          )}

          {algorithm === 'lora' && (
            <div className="flex flex-wrap items-center gap-2.5 font-mono text-[11px]">
              <span className="text-slate-300">低秩瓶颈 r:</span>
              {[2, 4, 8, 16].map((rVal) => (
                <button
                  key={rVal}
                  type="button"
                  onClick={() => setMlParams((p) => ({ ...p, loraRank: rVal }))}
                  className={`px-2.5 py-0.5 rounded-md border transition-colors ${
                    mlParams.loraRank === rVal
                      ? 'bg-emerald-500/25 text-emerald-200 border-emerald-400/50 font-bold'
                      : 'bg-slate-800/80 text-slate-400 border-white/10 hover:text-white'
                  }`}
                >
                  r={rVal}
                </button>
              ))}
              <span className="px-2 py-0.5 rounded-md bg-sky-500/15 border border-sky-400/35 text-sky-200">
                可训练参数占比 {(((2 * 4096 * mlParams.loraRank) / (4096 * 4096)) * 100).toFixed(2)}%
              </span>
            </div>
          )}
        </div>
      )}

      {/* 主体核心区：左 3D 交互式巨幕舞台 (50%) + 右 完整代码推演与变量追踪舱 (50%) 同时放大 */}
      <div
        className={`grid grid-cols-1 ${
          showCodeStudio ? 'lg:grid-cols-12' : ''
        } gap-4 items-stretch`}
      >
        {/* 左侧：3D 交互式主画布舞台（随代码演示同步放大，独立关闭时依然保持全宽巨幕） */}
        <div
          className={`${
            showCodeStudio ? 'lg:col-span-6' : 'w-full'
          } relative rounded-2xl overflow-hidden border shadow-2xl select-none flex flex-col ${
            theaterZoom
              ? 'h-[540px] sm:h-[620px] lg:h-[680px]'
              : 'h-[460px] sm:h-[520px]'
          }`}
          style={{
            background:
              'radial-gradient(circle at 50% 32%, #131f3a 0%, #070c18 100%)',
            borderColor: 'rgba(99, 102, 241, 0.28)',
          }}
        >
          <canvas
            ref={canvasRef}
            className="w-full h-full block cursor-grab active:cursor-grabbing"
          />

          {/* 左上角：算法空间状态微标（不遮挡右上角镜头按钮） */}
          <div className="absolute top-3 left-3 pointer-events-none flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-slate-950/70 backdrop-blur-md border border-white/10 text-[11px] font-mono text-slate-300 z-10">
            <span className="w-2 h-2 rounded-full bg-sky-400 animate-pulse" />
            <span>3D 空间流形舞台</span>
          </div>

          {/* 右上角 3D 摄像机交互悬浮工具条 */}
          <div className="absolute top-3 right-3 flex items-center gap-1.5 bg-slate-950/75 backdrop-blur-md border border-white/10 rounded-xl p-1.5 shadow-lg z-10">
            <button
              onClick={handleToggleAutoOrbit}
              title="开启/关闭镜头自动环绕"
              className={`px-2.5 py-1 rounded-lg text-xs font-medium transition-all ${
                autoOrbit
                  ? 'bg-sky-500/25 text-sky-300 border border-sky-400/40'
                  : 'text-slate-400 hover:text-white hover:bg-white/10'
              }`}
            >
              {autoOrbit ? '🔄 环绕中' : '⏸️ 固定视角'}
            </button>
            <button
              onClick={() => managerRef.current?.zoomBy(0.85)}
              title="拉近放大 3D 图形"
              className="w-7 h-7 rounded-lg text-xs text-slate-300 hover:text-white hover:bg-white/10 flex items-center justify-center transition-all"
            >
              ➕
            </button>
            <button
              onClick={() => managerRef.current?.zoomBy(1.18)}
              title="拉远 3D 图形"
              className="w-7 h-7 rounded-lg text-xs text-slate-300 hover:text-white hover:bg-white/10 flex items-center justify-center transition-all"
            >
              ➖
            </button>
            <button
              onClick={() => managerRef.current?.resetCamera()}
              title="复位当前算法最佳视角"
              className="px-2.5 py-1 rounded-lg text-xs font-medium text-indigo-200 bg-indigo-500/20 hover:bg-indigo-500/35 border border-indigo-400/30 transition-all"
            >
              🎥 复位
            </button>
          </div>

          {/* 左下角交互提示 */}
          <div className="hidden sm:flex absolute bottom-3 left-3 items-center gap-2 px-3 py-1 rounded-lg bg-slate-950/65 backdrop-blur-md border border-white/10 text-[11px] text-slate-400 pointer-events-none">
            <span>🖱️ 左键拖拽 360° 旋转</span>
            <span>·</span>
            <span>滚轮缩放</span>
            <span>·</span>
            <span>右键/Shift 平移</span>
          </div>
        </div>

        {/* 右侧：⚡ 完整代码推演动画与帧内变量追踪舱（50% 对称宽屏，全量代码平铺零横拉条） */}
        {showCodeStudio && (
          <div
            className={`lg:col-span-6 rounded-2xl border shadow-2xl flex flex-col overflow-hidden ${
              theaterZoom
                ? 'h-[540px] sm:h-[620px] lg:h-[680px]'
                : 'h-[460px] sm:h-[520px]'
            }`}
            style={{
              background:
                'linear-gradient(165deg, #090f1d 0%, #0d1629 100%)',
              borderColor: 'rgba(99, 102, 241, 0.34)',
            }}
          >
            {/* 顶部控制栏：标题 + 语言切换 (Java/Python/C++) + 一键载入 IDE */}
            <div className="px-3.5 py-2.5 border-b border-white/10 bg-slate-950/75 flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <span className="w-2 h-2 rounded-full bg-emerald-400 animate-ping" />
                <span className="text-xs sm:text-[13px] font-bold text-slate-100">
                  ⚡ 同步代码推演动画
                </span>
                <span
                  className="px-2 py-0.5 rounded-full text-[10px] font-mono font-bold border"
                  style={{
                    color: codeTrace.phaseColor,
                    borderColor: `${codeTrace.phaseColor}55`,
                    backgroundColor: `${codeTrace.phaseColor}1a`,
                  }}
                >
                  {codeTrace.phaseBadge}
                </span>
              </div>

              <div className="flex items-center gap-1.5">
                {isSortingOrSearch && (
                  <button
                    type="button"
                    onClick={() => setDetailedSteps((v) => !v)}
                    className={`px-2 py-0.5 rounded-md text-[10.5px] font-mono font-bold border transition-colors ${
                      detailedSteps
                        ? 'bg-sky-500/20 text-sky-300 border-sky-400/40'
                        : 'bg-slate-900 text-slate-400 border-white/10 hover:text-white'
                    }`}
                    title="切换是否逐行停留在 for/while 循环头与分支判定"
                  >
                    {detailedSteps ? '🔍 精读循环' : '⚡ 紧凑步进'}
                  </button>
                )}

                <div className="inline-flex rounded-lg bg-slate-900 p-0.5 border border-white/10">
                  {(['cpp', 'python', 'java'] as CodeLanguage[]).map((lang) => (
                    <button
                      key={lang}
                      type="button"
                      onClick={() => setCodeLang(lang)}
                      className={`px-2.5 py-0.5 rounded-md text-[10.5px] font-mono font-bold uppercase transition-[transform,color,background-color] duration-150 active:scale-[0.96] ${
                        codeLang === lang
                          ? 'bg-[#D4AD72] text-[#0E1116] shadow-sm'
                          : 'text-slate-400 hover:text-[#F2EDE4]'
                      }`}
                    >
                      {lang === 'cpp' ? 'C++' : lang}
                    </button>
                  ))}
                </div>

                {onOpenInEditor && (
                  <button
                    type="button"
                    onClick={() =>
                      onOpenInEditor(codeTrace.runnableCode, codeLang)
                    }
                    className="px-2.5 py-1 rounded-lg text-[10.5px] font-bold bg-[#D4AD72] hover:bg-[#E0BD86] text-[#0E1116] transition-[transform,background-color] duration-150 active:scale-[0.97] shadow-sm"
                    title="将当前选中语言的可运行算法代码载入极客代码工坊 IDE 编译运行"
                  >
                    🚀 载入 IDE 运行 ({codeLang === 'cpp' ? 'C++' : codeLang.toUpperCase()})
                  </button>
                )}
              </div>
            </div>

            {/* 中部：完整可滚动源码视窗（零横向滚动条 + 智能悬挂折行 + 顺畅居中高亮行） */}
            <div
              ref={codeContainerRef}
              className="flex-1 min-h-0 flex flex-col font-mono text-[12px] sm:text-[12.5px] leading-[1.65] py-2.5 select-text overflow-y-auto overflow-x-hidden custom-scrollbar dark-code-studio"
            >
              {codeTrace.lines.map((lineText, idx) => {
                const lineNum = idx + 1;
                const isActive = codeTrace.activeLines.includes(lineNum);
                const isFirstActive = codeTrace.activeLines[0] === lineNum;
                const isPrevTrail =
                  !isActive && prevSnapshot.lines.includes(lineNum);
                const leadingSpaces = lineText.match(/^\s*/)?.[0].length || 0;
                const trimmedCode = lineText.trimStart();
                const indentRem = Math.min(leadingSpaces * 0.46, 5.5);

                let highlightedHtml = '';
                try {
                  const hlLang = codeLang === 'cpp' ? 'cpp' : codeLang;
                  highlightedHtml = hljs.highlight(trimmedCode || ' ', {
                    language: hlLang,
                    ignoreIllegals: true,
                  }).value;
                } catch {
                  highlightedHtml = (trimmedCode || ' ')
                    .replace(/&/g, '&amp;')
                    .replace(/</g, '&lt;')
                    .replace(/>/g, '&gt;');
                }

                return (
                  <div
                    key={lineNum}
                    data-code-line={lineNum}
                    className={`relative flex items-start px-3 py-0.5 transition-[background-color,border-color,color] duration-200 border-l-2 ${
                      isActive
                        ? 'bg-[#D4AD72]/18 text-[#F2EDE4] font-semibold border-[#D4AD72]'
                        : isPrevTrail
                        ? 'bg-sky-500/[0.07] text-slate-200 border-sky-400/40'
                        : 'text-slate-300/90 hover:bg-white/[0.03] border-transparent'
                    }`}
                  >
                    {/* 左侧行号与动态执行指针箭头 / 上一步残影 */}
                    <div className="w-6 shrink-0 flex items-center justify-start pt-[1px] select-none">
                      {isActive ? (
                        <span
                          className="text-xs font-bold animate-pulse"
                          style={{ color: codeTrace.phaseColor }}
                        >
                          ▶
                        </span>
                      ) : isPrevTrail ? (
                        <span
                          className="text-[11px] text-sky-400/80 font-mono"
                          title="上一帧执行行"
                        >
                          ↳
                        </span>
                      ) : (
                        <span className="text-[10.5px] text-slate-500">
                          {String(lineNum).padStart(2, '0')}
                        </span>
                      )}
                    </div>

                    {/* 代码文本内容：悬挂缩进软折行 + Atom One 代码高亮 */}
                    <div
                      className="flex-1 min-w-0 whitespace-pre-wrap break-words font-mono"
                      style={{
                        paddingLeft: `${indentRem}rem`,
                      }}
                    >
                      <span
                        className="hljs"
                        style={{ background: 'transparent' }}
                        dangerouslySetInnerHTML={{ __html: highlightedHtml }}
                      />
                      {isFirstActive && codeTrace.branchResult && (
                        <span
                          className={`ml-2.5 inline-flex items-center px-1.5 py-0.2 rounded border text-[10.5px] font-mono font-semibold align-baseline ${
                            codeTrace.branchResult.passed
                              ? 'bg-emerald-500/15 border-emerald-400/40 text-emerald-300'
                              : 'bg-rose-500/15 border-rose-400/40 text-rose-300'
                          }`}
                        >
                          {codeTrace.branchResult.expr}{' '}
                          {codeTrace.branchResult.passed ? '✓ true' : '✗ false'}
                        </span>
                      )}
                      {isFirstActive && !codeTrace.branchResult && inlineActiveVarSummary && (
                        <span className="ml-2.5 inline-flex items-center px-1.5 py-0.2 rounded bg-sky-500/15 border border-sky-400/30 text-[10.5px] font-mono font-normal text-sky-300 align-baseline">
                          {'// '}{inlineActiveVarSummary}
                        </span>
                      )}
                    </div>

                    {/* 右侧当前执行行动态徽标 */}
                    {isActive && (
                      <span
                        className="ml-2 px-1.5 py-0.2 rounded text-[9.5px] font-mono font-bold shrink-0 border mt-[2px]"
                        style={{
                          color: codeTrace.phaseColor,
                          borderColor: `${codeTrace.phaseColor}66`,
                          backgroundColor: `${codeTrace.phaseColor}20`,
                        }}
                      >
                        L{lineNum}
                      </span>
                    )}
                  </div>
                );
              })}
            </div>

            {/* 底部：实时数组状态条 + 实时帧内变量与寄存器快照面板 + ML 收敛曲线 */}
            <div className="p-3 border-t border-white/10 bg-slate-950/90 space-y-2">
              {codeTrace.arraySnapshot && (
                <div className="flex flex-wrap items-center gap-1.5 pb-1.5 border-b border-white/5 font-mono">
                  <span className="text-[10px] text-slate-400 mr-1">arr[]:</span>
                  {codeTrace.arraySnapshot.data.map((val, idx) => {
                    const isSwap = codeTrace.arraySnapshot?.swapping.includes(idx);
                    const isCmp = codeTrace.arraySnapshot?.comparing.includes(idx);
                    const isDone = codeTrace.arraySnapshot?.sorted.includes(idx);
                    return (
                      <div
                        key={idx}
                        className={`min-w-[26px] px-1.5 py-0.5 rounded border text-center leading-tight transition-all duration-200 ${
                          isSwap
                            ? 'bg-rose-500/25 border-rose-400/60 text-rose-200 font-bold'
                            : isCmp
                            ? 'bg-amber-500/25 border-amber-400/60 text-amber-200 font-bold'
                            : isDone
                            ? 'bg-emerald-500/20 border-emerald-400/45 text-emerald-200'
                            : 'bg-slate-900/90 border-white/10 text-slate-300'
                        }`}
                      >
                        <div className="text-[11px]">{val}</div>
                        <div className="text-[8.5px] text-slate-400">[{idx}]</div>
                      </div>
                    );
                  })}
                </div>
              )}

              <div className="flex items-center justify-between text-[11px]">
                <span className="font-bold text-indigo-300 flex items-center gap-1.5">
                  <span>📊</span>
                  <span>实时帧内变量与状态监视器 (Live Watch)</span>
                </span>
                <span className="font-mono text-[10px] text-slate-400">
                  帧 {currentStep + 1}/{Math.max(steps.length, 1)}
                </span>
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-4 gap-1.5">
                {codeTrace.variables.map((v, i) => {
                  const prevVal = prevSnapshot.vars[v.name];
                  const changed =
                    prevSnapshot.step >= 0 &&
                    prevVal !== undefined &&
                    prevVal !== v.value;
                  return (
                    <div
                      key={i}
                      className={`px-2.5 py-1.5 rounded-lg border font-mono text-[11px] transition-all duration-300 ${
                        changed
                          ? 'bg-emerald-500/15 border-emerald-400/60 text-emerald-100 shadow-[0_0_12px_rgba(16,185,129,0.2)]'
                          : v.highlight
                          ? 'bg-indigo-500/20 border-sky-400/50 text-sky-200 shadow-[0_0_10px_rgba(56,189,248,0.18)]'
                          : 'bg-slate-900/90 border-white/10 text-slate-300'
                      }`}
                    >
                      <div className="flex items-center justify-between gap-1 text-[9.5px] text-slate-400">
                        <span className="truncate">{v.name}</span>
                        {changed && (
                          <span className="shrink-0 text-[8.5px] px-1 rounded bg-emerald-500/25 text-emerald-300">
                            更新
                          </span>
                        )}
                      </div>
                      <div
                        className="font-bold truncate text-xs mt-0.5"
                        title={v.value}
                      >
                        {v.value}
                      </div>
                    </div>
                  );
                })}
              </div>

              {chartSeries.pts.length > 0 && (
                <MiniConvergenceChart
                  title={chartSeries.title}
                  primaryLabel={chartSeries.primaryLabel}
                  secondaryLabel={chartSeries.secondaryLabel}
                  points={chartSeries.pts}
                />
              )}
            </div>
          </div>
        )}
      </div>

      {/* 底部一体化暗曜蓝播控与解说台 */}
      <div
        className="rounded-2xl p-4 border shadow-xl space-y-3.5"
        style={{
          background:
            'linear-gradient(180deg, rgba(15, 23, 42, 0.94) 0%, rgba(9, 14, 26, 0.98) 100%)',
          borderColor: 'rgba(99, 102, 241, 0.24)',
        }}
      >
        {/* 当前步骤实时解说 */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pb-3 border-b border-white/10">
          <div className="flex items-center gap-2.5 min-w-0">
            <span className="px-2.5 py-1 rounded-lg text-xs font-mono font-bold bg-indigo-500/20 text-indigo-300 border border-indigo-400/30 shrink-0">
              STEP {String(currentStep + 1).padStart(2, '0')} /{' '}
              {String(Math.max(steps.length, 1)).padStart(2, '0')}
            </span>
            <p className="text-slate-100 text-xs sm:text-sm font-medium truncate">
              <MixedMathText text={activeStep?.description || '正在初始化三维算法空间...'} />
            </p>
          </div>
          <span className="text-xs font-mono text-sky-400 shrink-0">
            推演进度 {progressPercent}%
          </span>
        </div>

        {/* 可点击的阶段里程碑分段条（仅在多阶段演进算法下展示，支持一键直达指定计算阶段） */}
        {stageSegments.length >= 2 && (
          <div className="flex flex-wrap sm:flex-nowrap items-stretch gap-1.5">
            {stageSegments.map((seg, idx) => {
              const isCurrent =
                currentStep >= seg.startIdx && currentStep <= seg.endIdx;
              const isPassed = currentStep > seg.endIdx;
              return (
                <button
                  key={`${seg.label}-${seg.startIdx}`}
                  type="button"
                  onClick={() => {
                    setIsPlaying(false);
                    setCurrentStep(seg.startIdx);
                  }}
                  style={{ flexGrow: seg.count }}
                  title={`点击跳至「${seg.label}」(第 ${seg.startIdx + 1} 步，共 ${seg.count} 步)`}
                  className={`min-w-0 px-2 py-1 rounded-lg border text-left font-mono transition-all ${
                    isCurrent
                      ? 'bg-sky-500/20 border-sky-400/60 text-sky-200 shadow-[0_0_12px_rgba(56,189,248,0.22)]'
                      : isPassed
                      ? 'bg-emerald-500/12 border-emerald-500/35 text-emerald-300/90 hover:bg-emerald-500/20'
                      : 'bg-slate-900/80 border-white/10 text-slate-400 hover:text-slate-200 hover:border-white/20'
                  }`}
                >
                  <div className="flex items-center justify-between gap-1 text-[10px] leading-tight">
                    <span className="truncate font-semibold">
                      {idx + 1}. {seg.label}
                    </span>
                    <span className="shrink-0 text-[9px] opacity-75">
                      {seg.count}步
                    </span>
                  </div>
                </button>
              );
            })}
          </div>
        )}

        {/* 可拖拽步骤时间轴滑块 */}
        <div className="flex items-center gap-3">
          <input
            type="range"
            min={0}
            max={Math.max(steps.length - 1, 0)}
            value={currentStep}
            onChange={(e) => {
              setIsPlaying(false);
              setCurrentStep(Number(e.target.value));
            }}
            className="w-full h-1.5 bg-slate-800 rounded-lg cursor-pointer accent-sky-400"
          />
        </div>

        {/* 播放控制按钮组 */}
        <div className="flex flex-wrap items-center justify-between gap-2 pt-0.5">
          <div className="flex items-center gap-2">
            <button
              onClick={() => {
                setIsPlaying(false);
                setCurrentStep(0);
              }}
              className="px-3 py-1.5 rounded-xl bg-slate-800/90 hover:bg-slate-700 text-slate-200 border border-white/10 text-xs font-medium transition-all"
            >
              ⏮ 重置
            </button>
            <button
              onClick={() => {
                setIsPlaying(false);
                setCurrentStep((prev) => Math.max(0, prev - 1));
              }}
              disabled={currentStep === 0}
              className="px-3 py-1.5 rounded-xl bg-slate-800/90 hover:bg-slate-700 disabled:opacity-40 disabled:pointer-events-none text-slate-200 border border-white/10 text-xs font-medium transition-all"
            >
              ◀ 上一步
            </button>

            <button
              onClick={handlePlayToggle}
              className="px-5 py-1.5 rounded-xl text-white text-xs sm:text-sm font-bold shadow-lg transition-all hover:brightness-110"
              style={{
                background: isPlaying
                  ? 'linear-gradient(135deg, #f59e0b 0%, #ea580c 100%)'
                  : 'linear-gradient(135deg, #4f46e5 0%, #0ea5e9 100%)',
              }}
            >
              {isPlaying
                ? '⏸ 暂停演示'
                : currentStep >= steps.length - 1 && steps.length > 0
                ? '↻ 重新播放'
                : showCodeStudio
                ? '▶ 自动推演 (3D + 代码)'
                : '▶ 自动推演 (3D)'}
            </button>

            <button
              onClick={() => {
                setIsPlaying(false);
                setCurrentStep((prev) => Math.min(steps.length - 1, prev + 1));
              }}
              disabled={currentStep >= steps.length - 1}
              className="px-3 py-1.5 rounded-xl bg-slate-800/90 hover:bg-slate-700 disabled:opacity-40 disabled:pointer-events-none text-slate-200 border border-white/10 text-xs font-medium transition-all"
            >
              下一步 ▶
            </button>
          </div>

          <div className="flex flex-wrap items-center gap-3 text-[11px] text-slate-400 font-mono">
            {/* 内联倍速切换 */}
            <div className="inline-flex items-center gap-1 bg-slate-900/90 border border-white/10 rounded-lg px-2 py-1">
              <span className="text-slate-500 mr-0.5">倍速:</span>
              {[0.5, 1, 1.5, 2].map((mult) => (
                <button
                  key={mult}
                  type="button"
                  onClick={() => setSpeedMultiplier(mult)}
                  className={`px-1.5 py-0.5 rounded text-[10.5px] transition-all ${
                    speedMultiplier === mult
                      ? 'bg-sky-500/25 text-sky-300 border border-sky-400/40 font-bold'
                      : 'text-slate-400 hover:text-slate-200'
                  }`}
                >
                  {mult}x
                </button>
              ))}
            </div>

            <span className="hidden xl:inline-block text-slate-400">
              快捷键: <kbd className="px-1 py-0.5 rounded bg-slate-800 border border-slate-700 text-slate-300">←</kbd>{' '}
              <kbd className="px-1 py-0.5 rounded bg-slate-800 border border-slate-700 text-slate-300">→</kbd> 单步推演
            </span>

            <span className="hidden md:inline-block">
              分类: <span className="text-slate-200">{meta.category}</span> · 难度:{' '}
              <span className="text-sky-300">{meta.difficulty}</span>
            </span>
          </div>
        </div>
      </div>
    </div>
  );
}
