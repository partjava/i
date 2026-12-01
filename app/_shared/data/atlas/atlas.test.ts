import { describe, expect, it } from 'vitest';
import {
  ALL_ATLAS_MILESTONES,
  ATLAS_DOMAINS,
  getAtlasDomain,
  getMilestoneById,
} from './index';
import {
  CAREER_NODES,
  CAREER_TRACKS,
  getTrackProgressSummary,
} from '../career-trajectory';

describe('Unolgy Atlas & Career Trajectory integrity', () => {
  it('contains exact milestone counts across all 4 domains (96 total)', () => {
    expect(getAtlasDomain('ai').milestones).toHaveLength(36);
    expect(getAtlasDomain('systems').milestones).toHaveLength(24);
    expect(getAtlasDomain('distributed').milestones).toHaveLength(18);
    expect(getAtlasDomain('security').milestones).toHaveLength(18);
    expect(ALL_ATLAS_MILESTONES).toHaveLength(96);
  });

  it('has unique IDs, continuous indices, valid era & lineage references, and /study/ links', () => {
    const seenIds = new Set<string>();

    for (const domain of ATLAS_DOMAINS) {
      const eraIds = new Set(domain.eras.map((e) => e.id));
      domain.milestones.forEach((m, idx) => {
        expect(seenIds.has(m.id)).toBe(false);
        seenIds.add(m.id);

        expect(m.domain).toBe(domain.id);
        expect(m.index).toBe(idx + 1);
        expect(eraIds.has(m.eraId)).toBe(true);
        expect(m.studyHref.startsWith('/study/')).toBe(true);
        expect(m.breakthroughs.length).toBeGreaterThanOrEqual(2);
      });
    }

    for (const m of ALL_ATLAS_MILESTONES) {
      for (const uid of m.upstreamIds) {
        expect(getMilestoneById(uid)).toBeDefined();
      }
      for (const did of m.downstreamIds) {
        expect(getMilestoneById(did)).toBeDefined();
      }
    }
  });

  it('cross-links 1943 MCP neuron and 2024 MCP protocol', () => {
    const mcp1943 = getMilestoneById('ai-01-mcp');
    const mcp2024 = getMilestoneById('ai-36-mcp');
    expect(mcp1943?.downstreamIds).toContain('ai-36-mcp');
    expect(mcp2024?.upstreamIds).toContain('ai-01-mcp');
  });

  it('has valid career tracks covering both Curve 1 and Curve 2', () => {
    for (const track of CAREER_TRACKS) {
      const trackNodes = CAREER_NODES.filter((n) => n.tracks.includes(track.id));
      const hasCurve1 = trackNodes.some((n) => n.phase === 'curve1');
      const hasCurve2 = trackNodes.some((n) => n.phase === 'curve2');
      expect(hasCurve1).toBe(true);
      expect(hasCurve2).toBe(true);

      const summary = getTrackProgressSummary(track.id, { subj_Java: 'mastered' });
      expect(summary.total).toBe(trackNodes.length);
      expect(summary.remainingSecondCurve).toBeGreaterThan(0);
    }

    for (const node of CAREER_NODES) {
      expect(node.studyHref.startsWith('/study/')).toBe(true);
    }
  });
});
