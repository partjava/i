import type React from 'react';

export type AlgorithmCategory =
  | '排序算法'
  | '查找算法'
  | '数据结构'
  | '数学可视化'
  | '机器学习'
  | '大模型与 Agent'
  | '系统与并发';

export interface CameraPreset {
  position: [number, number, number];
  target: [number, number, number];
  fov?: number;
  autoOrbitSpeed?: number;
}

export interface LegendItem {
  color: string;
  label: string;
  glow?: boolean;
}

export interface FormulaSymbolItem {
  sym: string;
  desc: string;
}

export interface AlgorithmMeta {
  id: string;
  name: string;
  icon: string;
  category: AlgorithmCategory;
  difficulty: '简单' | '中等' | '困难';
  needsData: boolean;
  cameraPreset: CameraPreset;
  legends: LegendItem[];
  complexity: string;
  mathFormula: string;
  latexFormula?: string;
  formulaSymbols?: FormulaSymbolItem[];
  principle: string;
  deepLayers: string[];
  implementation: string;
  scenario: string;
}

export type TracePhase =
  | 'init'
  | 'loop-outer'
  | 'loop-inner'
  | 'condition'
  | 'swap'
  | 'assign'
  | 'pivot'
  | 'recurse'
  | 'forward'
  | 'loss'
  | 'backward'
  | 'update'
  | 'done';

export interface TraceVariable {
  name: string;
  value: string;
  highlight?: boolean;
}

export interface MLHyperParams {
  lr: number;
  k: number;
  seed: number;
  noise: number;
  gamma: number;
  focusToken: number;
  seqLen: number;
  groupSize: number;
  klBeta: number;
  loraRank: number;
}

export const DEFAULT_ML_PARAMS: MLHyperParams = {
  lr: 0.2,
  k: 4,
  seed: 1,
  noise: 0.75,
  gamma: 0.18,
  focusToken: -1,
  seqLen: 8,
  groupSize: 4,
  klBeta: 0.08,
  loraRank: 4,
};

export interface VisualizationStep {
  type: string;
  description: string;
  metrics?: Record<string, string | number>;
  codeLine?: number;
  tracePhase?: TracePhase;
  traceVars?: TraceVariable[];
  branchResult?: { expr: string; passed: boolean };
  chartMetric?: {
    title: string;
    primaryLabel: string;
    secondaryLabel?: string;
    primaryValue: number;
    secondaryValue?: number;
  };
  swapPair?: [number, number];
  stageLabel?: string;
  [key: string]: any;
}

export interface AlgorithmVisualizerProps {
  algorithm: string;
  data: number[];
  speed?: number;
  onOpenInEditor?: (code: string, lang: 'java' | 'python' | 'cpp') => void;
}
