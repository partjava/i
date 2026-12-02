export type AtlasDomainId = 'ai' | 'systems' | 'distributed' | 'security';

export type AtlasDiagramKind =
  | 'neuron'
  | 'turing-tape'
  | 'perceptron'
  | 'backprop'
  | 'svm'
  | 'lstm'
  | 'cnn'
  | 'embedding'
  | 'gan'
  | 'optimizer'
  | 'attention'
  | 'residual'
  | 'mcts'
  | 'diffusion'
  | 'rag'
  | 'lora'
  | 'flash-attn'
  | 'cot'
  | 'react-loop'
  | 'mcp-bus'
  | 'cpu-pipeline'
  | 'memory-page'
  | 'btree'
  | 'tcp-stack'
  | 'consensus-raft'
  | 'hash-ring'
  | 'microservice'
  | 'crypto-key'
  | 'merkle-tree'
  | 'zk-sandbox';

export type AtlasSimFamily =
  | 'cell_strip'
  | 'tree_graph'
  | 'grid_matrix'
  | 'plane_curve'
  | 'protocol_ladder'
  | 'pipeline_lanes'
  | 'ring_cluster';

export type AtlasCellState = 'normal' | 'active' | 'swap' | 'done' | 'pruned';

export interface AtlasStripCell {
  label: string;
  state?: AtlasCellState;
  ptr?: string;
}

export interface AtlasSimNode {
  id: string;
  x: number; // normalized 0..1
  y: number; // normalized 0..1
  label: string;
  sub?: string;
  shape?: 'circle' | 'rect';
}

export interface AtlasSimEdge {
  from: string;
  to: string;
  label?: string;
  dashed?: boolean;
  curved?: number;
}

export interface AtlasLadderMessage {
  from: number; // lane index
  to: number; // lane index
  label: string;
  state?: 'active' | 'done' | 'warn';
}

export interface AtlasSimStage {
  label: string;
  sub?: string;
}

export type AtlasCurveKind =
  | 'perceptron'
  | 'svm'
  | 'embedding'
  | 'vae'
  | 'diffusion'
  | 'adam'
  | 'batchnorm'
  | 'ppo'
  | 'scaling'
  | 'entropy'
  | 'lattice';

export interface AtlasSimStep {
  /** Top live status pill text (videoagent-skill draw_status_pill style) */
  status: string;
  /** For cell_strip */
  cells?: AtlasStripCell[];
  arc?: [number, number];
  /** For tree_graph & ring_cluster */
  activeNodes?: string[];
  doneNodes?: string[];
  warnNodes?: string[];
  activeEdges?: [string, string][];
  /** For grid_matrix */
  matrixOverride?: string[][];
  matrixFocus?: [number, number, number, number]; // [r0, c0, r1, c1] inclusive window
  highlightCells?: Array<[number, number, 'active' | 'done' | 'warn']>;
  outActiveIdx?: number;
  /** For plane_curve (progress stage 0..3 or custom highlight) */
  curvePhase?: number;
  cursor?: [number, number];
  /** For protocol_ladder (how many messages visible, and which is currently flying) */
  messageIdx?: number;
  /** For pipeline_lanes */
  activeStage?: number;
  bypassActive?: boolean;
  /** For ring_cluster partition cut */
  cutEdge?: [string, string];
}

export interface AtlasSimConfig {
  family: AtlasSimFamily;
  stripLabel?: string;
  nodes?: AtlasSimNode[];
  edges?: AtlasSimEdge[];
  lanes?: string[];
  messages?: AtlasLadderMessage[];
  stages?: AtlasSimStage[];
  branchLabel?: string;
  matrix?: string[][];
  rowHeaders?: string[];
  colHeaders?: string[];
  outLabels?: string[];
  curveKind?: AtlasCurveKind;
  curveLabels?: [string, string];
  steps: [AtlasSimStep, AtlasSimStep, AtlasSimStep, AtlasSimStep];
}

export interface AtlasMilestoneSpec {
  /** 3-5 char crisp essence tag (Species A top-right badge) */
  tag: string;
  /** Historical bottleneck before this milestone */
  painPoint: string;
  /** KaTeX formula or formal system invariant / complexity contract */
  formulaLatex: string;
  /** 4 mechanism steps aligned 1:1 with sim.steps[0..3] */
  mechSteps: [string, string, string, string];
  /** Core engineering strength (Species B ✓) */
  advantage: string;
  /** Engineering trade-off or common misconception (Species B ×) */
  pitfall: string;
  /** Deterministic 4-step vector simulation state machine */
  sim: AtlasSimConfig;
}

export interface AtlasEra {
  id: string;
  label: string;
  years: string;
  color: string;
}

export interface AtlasMilestone {
  id: string;
  domain: AtlasDomainId;
  index: number;
  year: string;
  shortName: string;
  zhTitle: string;
  eraId: string;
  diagram: AtlasDiagramKind;
  intuition: string;
  formula?: string;
  breakthroughs: string[];
  upstreamIds: string[];
  downstreamIds: string[];
  studyHref: string;
  visualizerId?: string;
  easterEgg?: string;
}

export interface AtlasDomainConfig {
  id: AtlasDomainId;
  title: string;
  subtitle: string;
  span: string;
  icon: string;
  accent: string;
  description: string;
  eras: AtlasEra[];
  milestones: AtlasMilestone[];
}
