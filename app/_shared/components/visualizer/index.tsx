'use client';

import StepFocus from './StepFocus';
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
  animateEntrance: boolean,
  duration: number
) {
  // A condition and its loop header can share exactly the same array scene.
  const signature = step.type === 'array-bars' && !step.swapPair
    ? JSON.stringify([algorithm, step.data, step.range, step.sorted, step.swapping,
        step.comparing, step.pivotIndex, step.midIndex, step.heapSize]) : '';
  if (signature && sceneManager.arraySignature === signature) return;
  sceneManager.clearContent();
  sceneManager.arraySignature = signature;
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
  sceneManager.triggerStepTransition(animateEntrance, duration);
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
  const [cursor, setCurrentStep] = useState(0);
  const [autoOrbit, setAutoOrbit] = useState(false);
  const [showCodeStudio, setShowCodeStudio] = useState(true);
  const [theaterZoom, setTheaterZoom] = useState(true);
  const [codeLang, setCodeLang] = useState<CodeLanguage>('cpp');
  const [showHudFormula, setShowHudFormula] = useState(false);
  const [speedMultiplier, setSpeedMultiplier] = useState<number>(1);
  const [detailedSteps, setDetailedSteps] = useState(true);
  const [mlParams, setMlParams] = useState<MLHyperParams>(DEFAULT_ML_PARAMS);
  const [showLabels, setShowLabels] = useState(false);
  const [labels, setLabels] = useState<string[]>([]);
  const [panel, setPanel] = useState<'code' | 'vars' | 'both'>('both');
  const [guided, setGuided] = useState(false);
  const seek = useRef(false);
  const lastFrame = useRef(-1);
  const delayMs = Math.max(80, Math.round(speed / speedMultiplier));

  const root = useRef<HTMLDivElement>(null);
  const [immersive, setImmersive] = useState(false);
  useEffect(() => {
    if (!immersive) return;
    const overflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    const leave = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setImmersive(false);
    };
    document.addEventListener('keydown', leave);
    root.current?.focus({ preventScroll: true });
    return () => {
      document.body.style.overflow = overflow;
      document.removeEventListener('keydown', leave);
    };
  }, [immersive]);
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

  const steps = useMemo(() => generateStepsForAlgorithm(algorithm, [...data], detailedSteps, mlParams),
    [algorithm, data, detailedSteps, mlParams]);
  const [sequence, setSequence] = useState(steps);
  if (sequence !== steps) {
    setSequence(steps);
    setCurrentStep(0);
    setIsPlaying(false);
  }
  const currentStep = sequence === steps ? cursor : 0;
  const playback = useRef({ delayMs, isPlaying });
  useEffect(() => {
    playback.current = { delayMs, isPlaying };
    if (managerRef.current) managerRef.current.playing = isPlaying;
  }, [delayMs, isPlaying]);

  useEffect(() => {
    managerRef.current?.applyCameraPreset(meta.cameraPreset, true);
    lastFrame.current = -1;
    seek.current = false;
  }, [steps, meta.cameraPreset]);

  useEffect(() => {
    const manager = managerRef.current;
    const step = steps[currentStep];
    if (!manager || !step) return;
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const consecutive = lastFrame.current >= 0 && currentStep === lastFrame.current + 1;
    const duration = reduced || seek.current || !consecutive ? 0
      : playback.current.isPlaying ? Math.min(360, playback.current.delayMs * 0.75) : 360;
    renderStepToGroup(algorithm, manager, step,
      !reduced && lastAlgoRef.current !== algorithm, duration);
    lastAlgoRef.current = algorithm;
    lastFrame.current = currentStep;
    seek.current = false;
  }, [algorithm, currentStep, steps]);

  const activeStep = steps[currentStep];
  useEffect(() => {
    if (!showLabels) return;
    const entries: string[] = [];
    managerRef.current?.contentGroup.traverseVisible(node => {
      const label = node.userData.labelText;
      if (typeof label === 'string' && label) entries.push(label);
    });
    setLabels(entries);
  }, [showLabels, activeStep]);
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

  const highlightedLines = useMemo(() => codeTrace.lines.map(line => {
    const text = line.trimStart() || ' ';
    try {
      return hljs.highlight(text, { language: codeLang, ignoreIllegals: true }).value;
    } catch {
      return text.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
    }
  }), [codeLang, codeTrace.lines]);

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
      if (last && last.endIdx === idx - 1 && last.label === label) {
        last.endIdx = idx;
        last.count += 1;
      } else {
        segs.push({ label, startIdx: idx, endIdx: idx, count: 1 });
      }
    });
    return segs;
  }, [steps]);

  const prevSnapshot = useMemo(() => {
    const i = currentStep - 1;
    const trace = i < 0 ? undefined : resolveStepCodeTrace(algorithm, steps[i], i, steps.length, codeLang);
    const vars: Record<string, string> = {};
    trace?.variables.forEach(v => { vars[v.name] = v.value; });
    return { step: i, lines: trace?.activeLines ?? [], vars };
  }, [algorithm, currentStep, steps, codeLang]);

  const swaps = useMemo(() => steps.flatMap((st,i) =>
    st.swapPair && st.swapPair[0] !== st.swapPair[1] ? [i] : []), [steps]);
  const nextSwap = swaps.find(i => i > currentStep);
  const events = useMemo(() => {
    const indices: number[] = [];
    steps.forEach((step, i) => {
      if (!i || i === steps.length - 1 || step.swapPair || step.rotationArc ||
        step.relaxEdge || step.backtrackChain?.length || step.tracePhase === 'pivot' ||
        step.tracePhase === 'loop-outer' || step.tracePhase === 'update' ||
        (step.stageLabel && step.stageLabel !== steps[i-1]?.stageLabel) ||
        (step.range && String(step.range) !== String(steps[i-1]?.range))) indices.push(i);
    });
    if (indices.length <= 2 && steps.length > 2) {
      const stride = Math.ceil(steps.length / 6);
      for (let i = stride; i < steps.length - 1; i += stride) indices.splice(-1, 0, i);
    }
    return indices;
  }, [steps]);

  useEffect(() => {
    if (!isPlaying) return;
    if (currentStep >= steps.length - 1) {
      setIsPlaying(false);
      return;
    }
    const timer = setTimeout(() => {
      if (document.hidden) return;
      setCurrentStep(currentStep + 1);
      if (guided && events.includes(currentStep + 1)) setIsPlaying(false);
    }, delayMs);
    return () => clearTimeout(timer);
  }, [isPlaying, currentStep, steps, delayMs, guided, events]);

  useEffect(() => {
    const pause = () => { if (document.hidden) setIsPlaying(false); };
    document.addEventListener('visibilitychange', pause);
    return () => document.removeEventListener('visibilitychange', pause);
  }, []);

  function jump(index: number) {
    setIsPlaying(false);
    if (index === currentStep) return;
    seek.current = true;
    setCurrentStep(index);
  }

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
        lineEl.getBoundingClientRect().top - container.getBoundingClientRect().top + container.scrollTop - container.clientHeight / 2 + lineEl.clientHeight / 2;
      container.scrollTo({ top: Math.max(0, targetScroll), behavior: isPlaying || matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' });
    }
  }, [codeTrace.activeLines, showCodeStudio, codeLang, panel, isPlaying, theaterZoom, immersive]);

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
    if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT' || e.altKey || e.ctrlKey || e.metaKey) return;
    if (e.key === ' ' && tag !== 'BUTTON' && tag !== 'SUMMARY') {
      e.preventDefault();
      if (!e.repeat) handlePlayToggle();
      return;
    }
    if (e.key === 'Home' || e.key === 'End') {
      e.preventDefault();
      jump(e.key === 'Home' ? 0 : Math.max(0, steps.length - 1));
      return;
    }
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
      aria-label={meta.name + "演示"}
      ref={root}
      tabIndex={0}
      onKeyDown={handleVisualizerKeyDown}
      className={immersive ? 'fixed inset-0 z-[12000] overflow-auto bg-slate-950 p-2 sm:p-5 space-y-2 outline-none' : 'space-y-2 outline-none'}
    >
      <style>{'body:has([data-algorithm-stage]) [data-mobile-onboarding] { display: none; }'}</style>
      {/* 顶部算法专属图例栏 + 视图切换 + 实时指标徽章 */}
      <div
        className="flex flex-wrap items-center justify-between gap-2.5 px-3.5 py-2.5 rounded-xl border text-xs"
        style={{
          background: 'rgba(15, 23, 42, 0.85)',
          borderColor: 'rgba(148, 163, 184, 0.18)',
        }}
      >
        <div className="flex max-w-full overflow-x-auto whitespace-nowrap items-center gap-3.5 text-slate-300">
          {meta.legends.map((item, idx) => (
            <div key={idx} className="flex shrink-0 items-center gap-1.5">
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
        <div className="flex max-w-full overflow-x-auto whitespace-nowrap items-center gap-2 [&>*]:shrink-0">
          <button type="button" aria-pressed={immersive} onClick={() => setImmersive(v => !v)}
            className="rounded-lg bg-indigo-500/20 px-3 py-1.5 text-indigo-100">
            {immersive ? '退出沉浸' : '沉浸演示'}
          </button>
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
              <span>{theaterZoom ? '紧凑高度' : '增大高度'}</span>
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
            <span>{showCodeStudio ? '收起代码' : '显示代码'}</span>
          </button>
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

              <span>算法公式</span>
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
            展开算法公式
          </button>
        </div>
      )}

      {/* 机器学习交互式超参数实验条（5大高频核心 ML 算法专属） */}
      {hasInteractiveMlParams && (
        <details><summary className="text-sm cursor-pointer text-emerald-300">调整模型参数</summary>
        <div
          className="px-3.5 py-2 rounded-xl border flex flex-wrap items-center justify-between gap-3 text-xs"
          style={{
            background: 'rgba(15, 23, 42, 0.86)',
            borderColor: 'rgba(16, 185, 129, 0.28)',
          }}
        >
          <span className="font-mono font-bold text-emerald-300 flex items-center gap-1.5 shrink-0">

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
                重新选择初始质心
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
        </div></details>
      )}

      {/* 主体核心区：左 3D 交互式巨幕舞台 (50%) + 右 完整代码推演与变量追踪舱 (50%) 同时放大 */}
      <div
        className={`grid grid-cols-1 ${
          showCodeStudio ? 'lg:grid-cols-[minmax(0,1.65fr)_minmax(320px,1fr)]' : ''
        } gap-2 items-stretch`}
      >
        {/* 左侧：3D 交互式主画布舞台（随代码演示同步放大，独立关闭时依然保持全宽巨幕） */}
        <div
          className={`${
            showCodeStudio ? 'min-w-0' : 'w-full'
          } relative rounded-2xl overflow-hidden border shadow-2xl select-none flex flex-col ${
            theaterZoom
              ? 'h-[clamp(270px,42dvh,420px)] lg:h-[clamp(360px,54dvh,720px)]'
              : 'h-[clamp(230px,34dvh,360px)] lg:h-[42dvh]'
          }`}
          style={{
            background:
              'radial-gradient(circle at 50% 32%, #131f3a 0%, #070c18 100%)',
            borderColor: 'rgba(99, 102, 241, 0.28)',
          }}
        >
          <canvas
            data-algorithm-stage=""
            ref={canvasRef}
            className="w-full h-full touch-pan-y block cursor-grab active:cursor-grabbing"
          />

          {/* 左上角：算法空间状态微标（不遮挡右上角镜头按钮） */}
          <div className="absolute top-3 left-3 pointer-events-none hidden 2xl:flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-slate-950/70 backdrop-blur-md border border-white/10 text-[11px] font-mono text-slate-300 z-10">
            <span className="w-2 h-2 rounded-full bg-sky-400 animate-pulse" />
            <span>{meta.name}</span>
          </div>

          {/* 右上角 3D 摄像机交互悬浮工具条 */}
          <div className="absolute top-1 right-1 flex items-center gap-1.5 bg-slate-950/90 border border-white/10 rounded-xl p-1 shadow-lg z-10">
            <button
              onClick={handleToggleAutoOrbit}
              title="开启/关闭镜头自动环绕"
              className={`px-2.5 py-1 rounded-lg text-xs font-medium transition-all ${
                autoOrbit
                  ? 'bg-sky-500/25 text-sky-300 border border-sky-400/40'
                  : 'text-slate-400 hover:text-white hover:bg-white/10'
              }`}
            >
              {autoOrbit ? '环绕中' : '固定视角'}
            </button>
            <button
              onClick={() => managerRef.current?.zoomBy(0.85)}
              title="拉近放大 3D 图形"
              className="w-8 h-8 rounded-lg text-lg text-slate-300 hover:text-white hover:bg-white/10 flex items-center justify-center transition-all"
            >
              ＋
            </button>
            <button
              onClick={() => managerRef.current?.zoomBy(1.18)}
              title="拉远 3D 图形"
              className="w-8 h-8 rounded-lg text-lg text-slate-300 hover:text-white hover:bg-white/10 flex items-center justify-center transition-all"
            >
              −
            </button>
            <button
              onClick={() => managerRef.current?.resetCamera()}
              title="复位当前算法最佳视角"
              className="px-2.5 py-1 rounded-lg text-xs font-medium text-indigo-200 bg-indigo-500/20 hover:bg-indigo-500/35 border border-indigo-400/30 transition-all"
            >
              复位
            </button>
          </div>

          <button type="button" aria-expanded={showLabels}
            className="absolute bottom-2 right-2 z-10 rounded-lg border border-white/15 bg-slate-950/90 px-3 py-2 text-xs text-sky-100"
            onClick={() => setShowLabels(v => !v)}>
            {showLabels ? '收起标注' : '查看标注'}
          </button>
          {showLabels && (
            <div role="region" aria-label="当前场景标注" tabIndex={0}
              className="absolute inset-x-2 top-14 bottom-12 z-10 overflow-auto overscroll-contain rounded-xl border border-sky-300/20 bg-slate-950/95 p-3 text-sm leading-6 text-slate-100">
              <strong>{meta.name} · 第 {currentStep + 1} 步</strong>
              <p className="my-2 break-words text-slate-300">{activeStep?.description}</p>
              <ul className="flex flex-wrap gap-2">
                {activeStep?.type === 'array-bars'
                  ? activeStep.data.map((v: number, i: number) =>
                    <li key={i} className="rounded bg-indigo-400/15 px-2">[{i}]　{v}</li>)
                  : labels.map((label, i) =>
                    <li key={i} className="max-w-full break-words rounded bg-sky-400/10 px-2">{label}</li>)}
              </ul>
            </div>
          )}
          {/* 左下角交互提示 */}
          <div className="hidden 2xl:flex absolute bottom-3 left-3 items-center gap-2 px-3 py-1 rounded-lg bg-slate-950/85 border border-white/10 text-[11px] text-slate-400 pointer-events-none">
            <span>左键拖拽 360° 旋转</span>
            <span>·</span>
            <span>滚轮缩放</span>
            <span>·</span>
            <span>右键/Shift 平移</span>
          </div>
        </div>

      {/* 底部一体化暗曜蓝播控与解说台 */}
      <div
        className="flex flex-col lg:block min-w-0 lg:col-span-full rounded-2xl p-2 sm:p-3 border shadow-xl space-y-2"
        style={{
          background:
            'linear-gradient(180deg, rgba(15, 23, 42, 0.94) 0%, rgba(9, 14, 26, 0.98) 100%)',
          borderColor: 'rgba(99, 102, 241, 0.24)',
        }}
      >
        {activeStep && <StepFocus id={algorithm} step={activeStep} prev={steps[currentStep - 1]} />}
        {activeStep?.type === 'array-bars' && (
          <div className="flex gap-1 overflow-x-auto font-mono text-xs lg:hidden" aria-label="数组值及下标">
            {activeStep.data.map((value: number, i: number) =>
              <span key={i} className="flex-1 rounded px-1 py-0.5 text-center bg-slate-800"
                style={{color: activeStep.swapping?.includes(i) ? '#fdba74' : activeStep.comparing?.includes(i)
                  ? '#fde68a' : activeStep.sorted?.includes(i) ? '#6ee7b7' : '#e2e8f0'}}>
                {value}<small className="block text-slate-400">[{i}]</small>
              </span>)}
          </div>
        )}
        {/* 当前步骤实时解说 */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pb-3 border-b border-white/10">
          <div className="flex items-center gap-2.5 min-w-0">
            <span className="px-2.5 py-1 rounded-lg text-xs font-mono font-bold bg-indigo-500/20 text-indigo-300 border border-indigo-400/30 shrink-0">
              第 {String(currentStep + 1).padStart(2, '0')} /{' '}
              {String(Math.max(steps.length, 1)).padStart(2, '0')}
            </span>
            <p className="text-slate-100 text-xs sm:text-sm font-medium break-words max-h-20 overflow-auto">
              <MixedMathText text={activeStep?.description || '正在准备演示…'} />
            </p>
          </div>
          <span className="text-xs font-mono text-sky-400 shrink-0">
            进度 {progressPercent}%
          </span>
        </div>

        {/* 可点击的阶段里程碑分段条（仅在多阶段演进算法下展示，支持一键直达指定计算阶段） */}
        {stageSegments.length >= 2 && (
          <div className="flex overflow-x-auto items-stretch gap-1.5">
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
                    jump(seg.startIdx);
                  }}
                  style={{ flexGrow: seg.count }}
                  title={`点击跳至「${seg.label}」(第 ${seg.startIdx + 1} 步，共 ${seg.count} 步)`}
                  className={`min-w-fit px-2 py-1 rounded-lg border text-left font-mono transition-all ${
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

        <div className="flex flex-wrap items-center gap-3 text-xs text-slate-300">
          <button type="button" className="text-sky-200" aria-pressed={guided}
            onClick={() => setGuided(v => !v)}>{guided ? '逐段讲解 · 到标记暂停' : '连续播放'}</button>
          <button type="button" disabled={currentStep >= steps.length - 1}
            onClick={() => jump(events.find(i => i > currentStep) ?? steps.length - 1)}>下一标记 →</button>
          {swaps.length > 0 && <button type="button"
            disabled={nextSwap === undefined}
            onClick={() => jump(nextSwap ?? currentStep)}>下次交换</button>}
          {steps.length > 0 && currentStep === steps.length - 1 &&
            <span className="text-emerald-300">已完成 · {steps.length} 步　{Object.entries(activeStep?.metrics ?? {}).map(([k,v]) => k + ' ' + v).join(' · ')}</span>}
        </div>
        <div className="order-[-2] relative mx-2 h-1" aria-hidden>
          {events.map((i,n) => n % Math.ceil(events.length / 60) === 0 &&
            <span key={i} className="absolute h-1 w-1 rounded-full bg-sky-300"
              style={{left: (100*i/Math.max(1,steps.length-1))+'%'}} />)}
        </div>
        {/* 可拖拽步骤时间轴滑块 */}
        <div className="order-[-1] flex items-center gap-3">
          <input
            type="range"
            aria-label="演示进度"
            min={0}
            max={Math.max(steps.length - 1, 0)}
            value={currentStep}
            onChange={(e) => {
              setIsPlaying(false);
              jump(Number(e.target.value));
            }}
            className="w-full h-1.5 bg-slate-800 rounded-lg cursor-pointer accent-sky-400"
          />
        </div>

        {/* 播放控制按钮组 */}
        <div className="order-first flex flex-wrap items-center justify-between gap-2 pt-0.5">
          <div className="flex flex-wrap items-center gap-1 [&>button]:px-1.5 [&>button]:min-h-10 sm:[&>button]:px-3">
            <button
              onClick={() => {
                setIsPlaying(false);
                setCurrentStep(0);
              }}
              className="px-3 py-1.5 rounded-xl bg-slate-800/90 hover:bg-slate-700 text-slate-200 border border-white/10 text-xs font-medium transition-all"
            >
              重置
            </button>
            <button
              onClick={() => {
                setIsPlaying(false);
                setCurrentStep((prev) => Math.max(0, prev - 1));
              }}
              disabled={currentStep === 0}
              className="px-3 py-1.5 rounded-xl bg-slate-800/90 hover:bg-slate-700 disabled:opacity-40 disabled:pointer-events-none text-slate-200 border border-white/10 text-xs font-medium transition-all"
            >
              上一步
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
                ? '暂停'
                : currentStep >= steps.length - 1 && steps.length > 0
                ? '重播'
                : '▶ 播放'}
            </button>

            <button
              onClick={() => {
                setIsPlaying(false);
                setCurrentStep((prev) => Math.min(steps.length - 1, prev + 1));
              }}
              disabled={currentStep >= steps.length - 1}
              className="px-3 py-1.5 rounded-xl bg-slate-800/90 hover:bg-slate-700 disabled:opacity-40 disabled:pointer-events-none text-slate-200 border border-white/10 text-xs font-medium transition-all"
            >
              下一步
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
              <kbd className="px-1 py-0.5 rounded bg-slate-800 border border-slate-700 text-slate-300">→</kbd> 单步 · 空格播放
            </span>

            <span className="hidden md:inline-block">
              分类: <span className="text-slate-200">{meta.category}</span> · 难度:{' '}
              <span className="text-sky-300">{meta.difficulty}</span>
            </span>
          </div>
        </div>
      </div>
        {/* 右侧：完整代码推演动画与帧内变量追踪舱（50% 对称宽屏，全量代码平铺零横拉条） */}
        {showCodeStudio && (
          <div
            className={`min-w-0 lg:col-start-2 lg:row-start-1 rounded-2xl border shadow-2xl flex flex-col overflow-hidden ${
              theaterZoom
                ? 'h-[560px] lg:h-[clamp(360px,54dvh,720px)]'
                : 'h-[460px] lg:h-[42dvh]'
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
                  代码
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

              <div className="flex flex-wrap items-center gap-1.5">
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
                    {detailedSteps ? '精读循环' : '紧凑步进'}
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
                    载入 IDE 运行 ({codeLang === 'cpp' ? 'C++' : codeLang.toUpperCase()})
                  </button>
                )}
              </div>
            </div>

            <div className="flex shrink-0 gap-4 px-3 py-2 text-xs">
              {(['both','code','vars'] as const).map(tab =>
                <button type="button" key={tab} onClick={() => setPanel(tab)} aria-pressed={tab === panel}
                  className={tab === panel ? 'text-sky-300' : 'text-slate-400'}>
                  {{both: '同步', code: '代码', vars: '变量'}[tab]}
                </button>)}
            </div>
            {/* 中部：完整可滚动源码视窗（零横向滚动条 + 智能悬挂折行 + 顺畅居中高亮行） */}
            <div
              style={{ display: panel === 'vars' ? 'none' : undefined }}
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
                const indentRem = Math.min(leadingSpaces * 0.46, 5.5);

                const highlightedHtml = highlightedLines[idx];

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
            <div className="overflow-auto p-3 border-t border-white/10 bg-slate-950/90 space-y-2"
              style={{display: panel === 'code' ? 'none' : undefined, maxHeight: panel === 'both' ? '42%' : undefined}}>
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
                            ? 'bg-orange-500/25 border-orange-400/60 text-orange-200 font-bold'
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

                  <span>实时变量</span>
                </span>
                <span className="font-mono text-[10px] text-slate-400">
                  帧 {currentStep + 1}/{Math.max(steps.length, 1)}
                </span>
              </div>

              <div className="grid grid-cols-2 gap-1.5">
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
                        title={changed ? prevVal + ' → ' + v.value : v.value}
                      >
                        {changed && <span className="text-slate-400">{prevVal} → </span>}{v.value}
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

    </div>
  );
}
