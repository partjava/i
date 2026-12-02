import { AI_ATLAS_DOMAIN } from './ai-milestones';
import { SYSTEMS_ATLAS_DOMAIN } from './systems-milestones';
import { DISTRIBUTED_ATLAS_DOMAIN } from './distributed-milestones';
import { SECURITY_ATLAS_DOMAIN } from './security-milestones';
import type { AtlasDomainConfig, AtlasDomainId, AtlasMilestone } from './types';

export * from './types';
export * from './specs';
export { AI_ATLAS_DOMAIN, SYSTEMS_ATLAS_DOMAIN, DISTRIBUTED_ATLAS_DOMAIN, SECURITY_ATLAS_DOMAIN };

export const ATLAS_DOMAINS: AtlasDomainConfig[] = [
  AI_ATLAS_DOMAIN,
  SYSTEMS_ATLAS_DOMAIN,
  DISTRIBUTED_ATLAS_DOMAIN,
  SECURITY_ATLAS_DOMAIN,
];

export const ALL_ATLAS_MILESTONES: AtlasMilestone[] = ATLAS_DOMAINS.flatMap(
  (domain) => domain.milestones
);

const DOMAIN_MAP = new Map<AtlasDomainId, AtlasDomainConfig>(
  ATLAS_DOMAINS.map((d) => [d.id, d])
);

const MILESTONE_MAP = new Map<string, AtlasMilestone>(
  ALL_ATLAS_MILESTONES.map((m) => [m.id, m])
);

/**
 * Bidirectional cross-domain technical bridges connecting shared CS/AI/Distributed/Security breakthroughs.
 */
export const CROSS_DOMAIN_BRIDGES: Record<string, string[]> = {
  'ai-02-turing': ['sys-01-turing-machine'],
  'sys-01-turing-machine': ['ai-02-turing'],
  'sys-03-shannon': ['sec-01-shannon-secrecy', 'ai-08-nplm'],
  'sec-01-shannon-secrecy': ['sys-03-shannon'],
  'ai-08-nplm': ['sys-03-shannon'],
  'sys-23-gpu-cuda': ['ai-09-alexnet', 'ai-29-flashattn'],
  'ai-09-alexnet': ['sys-23-gpu-cuda'],
  'ai-29-flashattn': ['sys-23-gpu-cuda', 'sys-29-mlir-triton', 'dist-23-vllm-paged'],
  'sec-04-sha-hash': ['dist-08-dynamo', 'sec-13-bitcoin'],
  'dist-08-dynamo': ['sec-04-sha-hash'],
  'sec-13-bitcoin': ['sec-04-sha-hash'],
  'dist-12-raft': ['dist-16-kubernetes'],
  'dist-16-kubernetes': ['dist-12-raft', 'sys-21-containers'],
  'sys-13-btree': ['dist-09-bigtable', 'ai-25-rag'],
  'dist-09-bigtable': ['sys-13-btree'],
  'ai-25-rag': ['sys-13-btree', 'dist-22-vector-hnsw'],
  'sys-15-tcpip': ['sec-07-tls'],
  'sec-07-tls': ['sys-15-tcpip'],
  'sys-21-containers': ['dist-16-kubernetes', 'sec-15-sandbox-isolation'],
  'sec-15-sandbox-isolation': ['sys-21-containers', 'sys-27-wasm-wasi'],
  'ai-36-mcp': ['sec-16-prompt-defense', 'sec-18-ai-governance', 'sec-22-tee-confidential'],
  'sec-16-prompt-defense': ['ai-36-mcp'],
  'sec-18-ai-governance': ['ai-36-mcp'],
  'ai-40-mamba-mla': ['sys-30-hbm-cxl'],
  'sys-30-hbm-cxl': ['ai-40-mamba-mla'],
  'dist-23-vllm-paged': ['sys-06-virtual-mem', 'ai-29-flashattn'],
  'sys-06-virtual-mem': ['dist-23-vllm-paged'],
  'sys-29-mlir-triton': ['ai-29-flashattn'],
  'dist-22-vector-hnsw': ['ai-25-rag'],
  'sys-26-npu-systolic': ['ai-37-dit-world'],
  'ai-37-dit-world': ['sys-26-npu-systolic'],
  'sec-22-tee-confidential': ['ai-36-mcp'],
  'sec-24-agent-firewall': ['ai-41-coding-agent', 'ai-42-a2a-vla'],
  'ai-41-coding-agent': ['sec-24-agent-firewall'],
  'ai-42-a2a-vla': ['sec-24-agent-firewall'],
  'sys-27-wasm-wasi': ['dist-18-serverless-edge', 'sec-15-sandbox-isolation'],
  'dist-18-serverless-edge': ['sys-27-wasm-wasi'],
};

const GRAPH_NODE_TO_ATLAS_ID: Record<string, string> = {
  'subj_数据结构与算法': 'sys-07-quicksort',
  'subj_操作系统': 'sys-06-virtual-mem',
  'subj_计算机网络': 'sys-15-tcpip',
  'subj_计算机组成原理': 'sys-05-pipeline',
  'subj_SQL学习': 'sys-13-btree',
  'subj_Java': 'sys-20-jvm',
  'subj_JavaEE': 'dist-15-microservice',
  'subj_云计算': 'dist-16-kubernetes',
  'subj_Linux系统': 'sys-19-linux',
  'subj_C++': 'sys-11-stl-cpp',
  'subj_C语言': 'sys-09-c-lang',
  'subj_Python': 'ai-04-bp',
  'subj_深度学习': 'ai-19-transformer',
  'subj_自然语言处理': 'ai-14-attention',
  'subj_机器学习': 'ai-05-svm',
  'subj_计算机视觉': 'ai-26-vit',
  'subj_大模型': 'ai-22-gpt3',
  'subj_Web前端开发': 'sys-17-http-web',
  'subj_软件工程': 'dist-15-microservice',
  'subj_密码学': 'sec-05-aes',
  'subj_网络安全': 'sec-07-tls',
  'subj_Web安全': 'sec-09-owasp-web',
  'curve2_prompt': 'ai-31-cot',
  'curve2_context': 'ai-29-flashattn',
  'curve2_rag': 'ai-25-rag',
  'curve2_mcp': 'ai-36-mcp',
  'curve2_agent': 'ai-32-react',
  'curve2_runtime': 'sec-18-ai-governance',
  'shift_ai_coding': 'ai-35-r1',
};

export function getAtlasDomain(id?: string | null): AtlasDomainConfig {
  if (id && DOMAIN_MAP.has(id as AtlasDomainId)) {
    return DOMAIN_MAP.get(id as AtlasDomainId)!;
  }
  return AI_ATLAS_DOMAIN;
}

export function getMilestoneById(id?: string | null): AtlasMilestone | undefined {
  if (!id) return undefined;
  return MILESTONE_MAP.get(id);
}

/**
 * Returns deduplicated related milestones located in other technical domains.
 */
export function getCrossDomainMilestones(id?: string | null): AtlasMilestone[] {
  if (!id) return [];
  const source = MILESTONE_MAP.get(id);
  const targets = CROSS_DOMAIN_BRIDGES[id] || [];
  const seen = new Set<string>();
  const out: AtlasMilestone[] = [];
  for (const tid of targets) {
    if (seen.has(tid) || tid === id) continue;
    const item = MILESTONE_MAP.get(tid);
    if (!item) continue;
    if (source && item.domain === source.domain) continue;
    seen.add(tid);
    out.push(item);
  }
  return out;
}

/**
 * Maps a knowledge-graph node ID (or fallback display name) to a representative interactive Atlas milestone.
 */
export function getLinkedAtlasMilestoneForGraphNode(
  nodeId?: string | null,
  nodeName?: string
): AtlasMilestone | undefined {
  if (nodeId && GRAPH_NODE_TO_ATLAS_ID[nodeId]) {
    return MILESTONE_MAP.get(GRAPH_NODE_TO_ATLAS_ID[nodeId]);
  }
  if (!nodeName) return undefined;
  const lower = nodeName.toLowerCase();
  if (lower.includes('算法') || lower.includes('数据结构')) return MILESTONE_MAP.get('sys-07-quicksort');
  if (lower.includes('操作系统')) return MILESTONE_MAP.get('sys-06-virtual-mem');
  if (lower.includes('网络') && !lower.includes('安全')) return MILESTONE_MAP.get('sys-15-tcpip');
  if (lower.includes('组成')) return MILESTONE_MAP.get('sys-05-pipeline');
  if (lower.includes('sql') || lower.includes('数据库')) return MILESTONE_MAP.get('sys-13-btree');
  if (lower.includes('java') && !lower.includes('ee')) return MILESTONE_MAP.get('sys-20-jvm');
  if (lower.includes('微服务') || lower.includes('分布') || lower.includes('raft') || lower.includes('paxos') || lower.includes('共识')) return MILESTONE_MAP.get('dist-12-raft');
  if (lower.includes('云') || lower.includes('k8s') || lower.includes('容器')) return MILESTONE_MAP.get('dist-16-kubernetes');
  if (lower.includes('linux')) return MILESTONE_MAP.get('sys-19-linux');
  if (lower.includes('rust')) return MILESTONE_MAP.get('sys-24-rust');
  if (lower.includes('rag')) return MILESTONE_MAP.get('ai-25-rag');
  if (lower.includes('mcp')) return MILESTONE_MAP.get('ai-36-mcp');
  if (lower.includes('agent') || lower.includes('智能体')) return MILESTONE_MAP.get('ai-32-react');
  if (lower.includes('深度学习') || lower.includes('大模型') || lower.includes('transformer')) return MILESTONE_MAP.get('ai-19-transformer');
  if (lower.includes('密码') || lower.includes('安全')) return MILESTONE_MAP.get('sec-07-tls');
  return undefined;
}
