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
