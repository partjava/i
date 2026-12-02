import fs from 'node:fs';
import path from 'node:path';
import { describe, expect, it } from 'vitest';
import katex from 'katex';
import {
  ALL_ATLAS_MILESTONES,
  ATLAS_DOMAINS,
  ATLAS_MILESTONE_SPECS,
  CROSS_DOMAIN_BRIDGES,
  getAtlasDomain,
  getCrossDomainMilestones,
  getLinkedAtlasMilestoneForGraphNode,
  getMilestoneById,
  getMilestoneSpec,
} from './index';
import {
  CAREER_NODES,
  CAREER_TRACKS,
  getTrackProgressSummary,
} from '../career-trajectory';
import { navigationItems } from '../navigation';

const SEEDED_AGENT_COURSE_CHAPTERS = new Set([
  'prompt-structured-output',
  'context-engineering',
  'rag-hybrid-retrieval',
  'function-calling-mcp',
  'multi-agent-orchestration',
  'evals-harness-security',
]);

function studyRouteExists(href: string): boolean {
  const clean = href.split('?')[0].split('#')[0];
  if (!clean.startsWith('/study/')) return false;

  const repoRoot = process.cwd();
  if (clean.startsWith('/study/course/')) {
    const parts = clean.split('/').filter(Boolean);
    if (parts.length === 3) {
      return fs.existsSync(path.join(repoRoot, 'app/study/course/[slug]/page.tsx'));
    }
    if (parts.length === 4) {
      const hasTemplate = fs.existsSync(
        path.join(repoRoot, 'app/study/course/[slug]/[chapterSlug]/page.tsx')
      );
      if (!hasTemplate) return false;
      if (parts[2] === 'ai-native-agent-engineering') {
        return SEEDED_AGENT_COURSE_CHAPTERS.has(parts[3]);
      }
      return true;
    }
    return false;
  }

  return fs.existsSync(path.join(repoRoot, 'app', clean, 'page.tsx'));
}

describe('Unolgy Atlas & Career Trajectory integrity', () => {
  it('contains exact milestone counts across all 4 domains (120 total · 2026 edition)', () => {
    expect(getAtlasDomain('ai').milestones).toHaveLength(42);
    expect(getAtlasDomain('systems').milestones).toHaveLength(30);
    expect(getAtlasDomain('distributed').milestones).toHaveLength(24);
    expect(getAtlasDomain('security').milestones).toHaveLength(24);
    expect(ALL_ATLAS_MILESTONES).toHaveLength(120);
  });

  it('has unique IDs, continuous indices, valid era & lineage references, and /study/ links', () => {
    const seenIds = new Set<string>();

    for (const domain of ATLAS_DOMAINS) {
      const eraIds = new Set(domain.eras.map((e) => e.id));
      let prevStartYear = -Infinity;
      domain.milestones.forEach((m, idx) => {
        expect(seenIds.has(m.id)).toBe(false);
        seenIds.add(m.id);

        expect(m.domain).toBe(domain.id);
        expect(m.index).toBe(idx + 1);
        expect(eraIds.has(m.eraId)).toBe(true);
        expect(m.studyHref.startsWith('/study/')).toBe(true);
        expect(studyRouteExists(m.studyHref), `Broken Atlas studyHref for ${m.id}: ${m.studyHref}`).toBe(true);
        expect(m.breakthroughs.length).toBeGreaterThanOrEqual(2);

        const startYear = Number.parseInt(m.year.slice(0, 4), 10);
        expect(Number.isFinite(startYear), `Invalid start year for ${m.id}: ${m.year}`).toBe(true);
        expect(
          startYear,
          `Out-of-order year in ${domain.id}: ${m.id} (${m.year}) follows startYear=${prevStartYear}`
        ).toBeGreaterThanOrEqual(prevStartYear);
        prevStartYear = startYear;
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

  it('provides bespoke 4-step dynamic simulation specs and 5D deep-dive content for all 120 milestones', () => {
    expect(Object.keys(ATLAS_MILESTONE_SPECS)).toHaveLength(120);

    for (const m of ALL_ATLAS_MILESTONES) {
      const direct = ATLAS_MILESTONE_SPECS[m.id];
      expect(direct, `Missing bespoke spec for ${m.id}`).toBeDefined();

      const spec = getMilestoneSpec(m);
      expect(spec.tag.trim().length).toBeGreaterThanOrEqual(2);
      expect(spec.painPoint.trim().length).toBeGreaterThan(8);
      expect(spec.formulaLatex.trim().length).toBeGreaterThan(2);
      expect(() =>
        katex.renderToString(m.formula || spec.formulaLatex, {
          displayMode: true,
          throwOnError: true,
        })
      ).not.toThrow();
      expect(spec.advantage.trim().length).toBeGreaterThan(6);
      expect(spec.pitfall.trim().length).toBeGreaterThan(6);
      expect(spec.mechSteps).toHaveLength(4);
      expect(spec.sim.steps).toHaveLength(4);
      for (const st of spec.sim.steps) {
        expect(st.status.trim().length).toBeGreaterThan(2);
      }
    }

    // Verify key distinct simulation families (no more Quicksort->btree or VAE->gan mismatch)
    expect(ATLAS_MILESTONE_SPECS['sys-07-quicksort'].sim.family).toBe('cell_strip');
    expect(ATLAS_MILESTONE_SPECS['ai-11-vae'].sim.curveKind).toBe('vae');
    expect(ATLAS_MILESTONE_SPECS['ai-12-gan'].sim.family).toBe('tree_graph');
  });

  it('cross-links 1943 MCP neuron and 2024 MCP protocol', () => {
    const mcp1943 = getMilestoneById('ai-01-mcp');
    const mcp2024 = getMilestoneById('ai-36-mcp');
    expect(mcp1943?.downstreamIds).toContain('ai-36-mcp');
    expect(mcp2024?.upstreamIds).toContain('ai-01-mcp');
  });

  it('resolves cross-domain bridges and knowledge-graph inspector links cleanly', () => {
    for (const [srcId, targets] of Object.entries(CROSS_DOMAIN_BRIDGES)) {
      expect(getMilestoneById(srcId)).toBeDefined();
      for (const tid of targets) {
        expect(getMilestoneById(tid)).toBeDefined();
      }
    }

    expect(getCrossDomainMilestones('sys-23-gpu-cuda').map((m) => m.id)).toEqual(
      expect.arrayContaining(['ai-09-alexnet', 'ai-29-flashattn'])
    );
    expect(getLinkedAtlasMilestoneForGraphNode('subj_数据结构与算法')?.id).toBe('sys-07-quicksort');
    expect(getLinkedAtlasMilestoneForGraphNode('subj_操作系统')?.id).toBe('sys-06-virtual-mem');
    expect(getLinkedAtlasMilestoneForGraphNode('curve2_rag')?.id).toBe('ai-25-rag');
    expect(getLinkedAtlasMilestoneForGraphNode(null, 'Raft 共识架构')?.domain).toBe('distributed');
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
      expect(studyRouteExists(node.studyHref), `Broken career studyHref for ${node.id}: ${node.studyHref}`).toBe(true);
    }

    for (const items of Object.values(navigationItems)) {
      for (const item of items) {
        if (item.href?.startsWith('/study/')) {
          expect(studyRouteExists(item.href), `Broken navigation item href: ${item.href}`).toBe(true);
        }
        for (const sub of item.subitems ?? []) {
          if (sub.href.startsWith('/study/')) {
            expect(studyRouteExists(sub.href), `Broken navigation subitem href: ${sub.href}`).toBe(true);
          }
        }
      }
    }
  });
});
