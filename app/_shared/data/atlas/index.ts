import { AI_ATLAS_DOMAIN } from './ai-milestones';
import { SYSTEMS_ATLAS_DOMAIN } from './systems-milestones';
import { DISTRIBUTED_ATLAS_DOMAIN } from './distributed-milestones';
import { SECURITY_ATLAS_DOMAIN } from './security-milestones';
import type { AtlasDomainConfig, AtlasDomainId, AtlasMilestone } from './types';

export * from './types';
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
