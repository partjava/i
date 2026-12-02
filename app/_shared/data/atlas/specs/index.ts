import type { AtlasMilestone, AtlasMilestoneSpec } from '../types';
import { AI_MILESTONE_SPECS } from './ai-specs';
import { SYSTEMS_MILESTONE_SPECS } from './systems-specs';
import { DISTRIBUTED_MILESTONE_SPECS } from './distributed-specs';
import { SECURITY_MILESTONE_SPECS } from './security-specs';

export const ATLAS_MILESTONE_SPECS: Record<string, AtlasMilestoneSpec> = {
  ...AI_MILESTONE_SPECS,
  ...SYSTEMS_MILESTONE_SPECS,
  ...DISTRIBUTED_MILESTONE_SPECS,
  ...SECURITY_MILESTONE_SPECS,
};

export function getMilestoneSpec(milestone: AtlasMilestone): AtlasMilestoneSpec {
  const found = ATLAS_MILESTONE_SPECS[milestone.id];
  if (found) return found;

  return {
    tag: '核心演进',
    painPoint: '突破传统计算或工程范式的性能与可扩展性边界。',
    formulaLatex: milestone.formula || '\\text{State}_{t+1} = \\mathcal{F}(\\text{State}_t)',
    mechSteps: [
      milestone.breakthroughs[0] || '输入特征与状态初始化',
      milestone.breakthroughs[1] || '核心机制状态变换推演',
      milestone.breakthroughs[2] || '约束收敛与结果验证',
      milestone.intuition.slice(0, 32),
    ],
    advantage: milestone.breakthroughs[0] || milestone.intuition,
    pitfall: '工程落地需结合吞吐、延迟与资源边界做针对性权衡。',
    sim: {
      family: 'pipeline_lanes',
      stages: [
        { label: '输入建模' },
        { label: milestone.shortName.slice(0, 6) },
        { label: '状态收敛' },
        { label: '工程输出' },
      ],
      steps: [
        { status: 'Step 1/4 · 输入状态初始化', activeStage: 0 },
        { status: 'Step 2/4 · 核心机制变换', activeStage: 1 },
        { status: 'Step 3/4 · 约束校验收敛', activeStage: 2 },
        { status: 'Step 4/4 · 输出稳定结果', activeStage: 3 },
      ],
    },
  };
}
