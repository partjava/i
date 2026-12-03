'use client';

import React, { useEffect, useMemo, useRef, useState } from 'react';
import dynamic from 'next/dynamic';
import type { EChartsInstance } from 'echarts-for-react';
import Link from 'next/link';
import BrandLogo from '../_shared/components/BrandLogo';
import { DomainIcon } from '../_shared/components/DomainIcon';
import SiteFooter from '../_shared/components/SiteFooter';
import MistGlassSpotlight from '../_shared/components/effects/MistGlassSpotlight';
import {
  buildGlobalKnowledgeGraph,
  CAREER_SECOND_CURVE_NODES,
  CURATED_ROADMAPS,
  DOMAIN_META,
  GlobalGraphNode,
  MasteryStatus,
} from '../_shared/lib/global-knowledge-graph';
import {
  DEFAULT_MASTERY_SEED,
  fetchRemoteMastery,
  loadLocalMastery,
  saveLocalMastery,
  syncMasteryStatus,
} from '../_shared/lib/knowledge-mastery';
import { emitPetCompanionEvent } from '../_shared/lib/pet-companion-bus';
import { navigationItems } from '../_shared/data/navigation';
import {
  getLinkedAtlasMilestoneForGraphNode,
  getMilestoneSpec,
  type AtlasDomainId,
} from '../_shared/data/atlas';
import { AtlasCardLabTile } from '../_shared/components/atlas/AtlasLiveLab';
import {
  Network,
  Compass,
  Sparkles,
  BookOpen,
  Code2,
  CheckCircle2,
  Search,
  Layers,
  ArrowRight,
  ArrowLeft,
  GitBranch,
  Flame,
  ZoomIn,
  ZoomOut,
  RotateCcw,
  Maximize2,
  Minimize2,
  Eye,
  EyeOff,
  Lock,
  PanelRightClose,
  PanelRightOpen,
  Crosshair,
  Share2,
  Check,
  Trophy,
} from 'lucide-react';

const ReactECharts = dynamic(() => import('echarts-for-react'), { ssr: false });
const KnowledgeGalaxy3D = dynamic(() => import('./components/KnowledgeGalaxy3D'), { ssr: false });
const CareerTrajectoryTheater = dynamic(() => import('./components/CareerTrajectoryTheater'), {
  ssr: false,
});
const AtlasWorkbench = dynamic(() => import('../_shared/components/atlas/AtlasWorkbench'), {
  ssr: false,
});

interface EChartsNodePayload {
  id?: string;
  name?: string;
  depth?: number;
  value?: string;
}

interface EChartsEventParam {
  name?: string;
  dataType?: string;
  data?: EChartsNodePayload;
}

export default function GlobalKnowledgeGraphPage() {
  const [activeTab, setActiveTab] = useState<'galaxy' | 'roadmap' | 'atlas'>('galaxy');
  const [galaxyMode, setGalaxyMode] = useState<'3d' | 'radial2d' | 'force'>('3d');
  const [inspectorOpen, setInspectorOpen] = useState<boolean>(true);
  const [atlasJump, setAtlasJump] = useState<{
    domain: AtlasDomainId;
    itemId: string | null;
    seq: number;
  }>({ domain: 'ai', itemId: null, seq: 0 });
  const [autoRotate3D, setAutoRotate3D] = useState<boolean>(true);
  const [zoom3DSignal, setZoom3DSignal] = useState<{ dir: 'in' | 'out' | 'reset'; seq: number }>({
    dir: 'reset',
    seq: 0,
  });
  const [domainFilter, setDomainFilter] = useState<string>('全部');
  const [showTopics, setShowTopics] = useState<boolean>(true);
  const [radialExpandAll, setRadialExpandAll] = useState<boolean>(false);
  const [expandedRadialSubject, setExpandedRadialSubject] = useState<string | null>(null);
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [selectedNodeId, setSelectedNodeId] = useState<string>('subj_数据结构与算法');
  const [focusIsolate, setFocusIsolate] = useState<boolean>(false);
  const [copiedShareUrl, setCopiedShareUrl] = useState<boolean>(false);
  const [challengeRows, setChallengeRows] = useState<
    Array<{
      id: number;
      stageId?: number;
      topicName?: string;
      subtopicName?: string;
      completed?: boolean;
    }>
  >([]);
  const [isFullscreen, setIsFullscreen] = useState<boolean>(false);
  const echartsInstanceRef = useRef<EChartsInstance | null>(null);
  const canvasContainerRef = useRef<HTMLDivElement>(null);
  const urlHydratedRef = useRef<boolean>(false);

  const [masteryMap, setMasteryMap] = useState<Record<string, MasteryStatus>>(
    DEFAULT_MASTERY_SEED
  );
  const [isDark, setIsDark] = useState(false);

  useEffect(() => {
    const syncTheme = () => {
      setIsDark(document.body.classList.contains('dark'));
    };
    syncTheme();
    const obs = new MutationObserver(syncTheme);
    obs.observe(document.body, { attributes: true, attributeFilter: ['class'] });
    return () => obs.disconnect();
  }, []);

  // Load persisted mastery progress (local + remote sync) & optional mode/domain/subject/item URL filters
  useEffect(() => {
    if (typeof window === 'undefined') return;
    try {
      const sp = new URLSearchParams(window.location.search);
      const tabParam = sp.get('tab');
      const modeParam = sp.get('mode');
      const effectiveMode = tabParam || modeParam;
      if (effectiveMode === 'roadmap') {
        setActiveTab('roadmap');
      } else if (effectiveMode === 'atlas') {
        setActiveTab('atlas');
        const atlasDom = sp.get('domain');
        const atlasItem = sp.get('item');
        if (
          (atlasDom && ['ai', 'systems', 'distributed', 'security'].includes(atlasDom)) ||
          atlasItem
        ) {
          setAtlasJump({
            domain:
              atlasDom && ['ai', 'systems', 'distributed', 'security'].includes(atlasDom)
                ? (atlasDom as AtlasDomainId)
                : 'ai',
            itemId: atlasItem || null,
            seq: 1,
          });
        }
      } else if (modeParam === 'force') {
        setActiveTab('galaxy');
        setGalaxyMode('force');
      } else if (modeParam === 'radial2d') {
        setActiveTab('galaxy');
        setGalaxyMode('radial2d');
      } else if (modeParam === 'radial' || modeParam === '3d') {
        setActiveTab('galaxy');
        setGalaxyMode('3d');
      }
      const domParam = sp.get('domain');
      const subjParam = sp.get('subject');
      const nodeParam = sp.get('node');
      const validDom =
        domParam && ['全部', '计算机', '人工智能', '软件工程', '网络安全'].includes(domParam)
          ? domParam
          : '全部';
      if (validDom !== '全部') {
        setDomainFilter(validDom);
      }
      if (nodeParam && nodeParam.trim()) {
        const cleanNodeId = nodeParam.trim();
        setSelectedNodeId(cleanNodeId);
        if (cleanNodeId.startsWith('subj_')) {
          setExpandedRadialSubject(cleanNodeId.slice(5));
        }
      } else if (subjParam && subjParam.trim()) {
        const q = subjParam.trim().toLowerCase();
        const domainGraph = buildGlobalKnowledgeGraph({
          domainFilter: validDom,
          includeTopics: false,
        });
        const subjNodes = domainGraph.nodes.filter((n) => n.level === 'subject');
        const matched =
          subjNodes.find((n) => n.name.toLowerCase() === q || n.id.toLowerCase() === `subj_${q}`) ||
          [...subjNodes]
            .sort((a, b) => b.name.length - a.name.length)
            .find((n) => q.includes(n.name.toLowerCase())) ||
          [...subjNodes]
            .sort((a, b) => a.name.length - b.name.length)
            .find((n) => n.name.toLowerCase().includes(q));
        if (matched) {
          setSelectedNodeId(matched.id);
          setExpandedRadialSubject(matched.name);
        }
      }
      const localMap = loadLocalMastery();
      setMasteryMap(localMap);
      void fetchRemoteMastery().then((remote) => {
        if (remote && Object.keys(remote).length > 0) {
          setMasteryMap((prev) => {
            const merged = { ...prev, ...remote };
            saveLocalMastery(merged);
            return merged;
          });
        }
      });
      void fetch('/api/star-challenges')
        .then((r) => (r.ok ? r.json() : null))
        .then((payload) => {
          if (payload && Array.isArray(payload.challenges)) {
            setChallengeRows(payload.challenges);
          }
        })
        .catch(() => {});
    } catch {}
    urlHydratedRef.current = true;
  }, []);

  // Sync deep-link query params without cluttering browser history
  useEffect(() => {
    if (typeof window === 'undefined' || !urlHydratedRef.current) return;
    try {
      const sp = new URLSearchParams(window.location.search);
      if (activeTab === 'galaxy') {
        sp.delete('tab');
        sp.set('mode', galaxyMode);
        if (selectedNodeId) {
          sp.set('node', selectedNodeId);
        } else {
          sp.delete('node');
        }
        if (domainFilter !== '全部') {
          sp.set('domain', domainFilter);
        } else {
          sp.delete('domain');
        }
        sp.delete('item');
      } else if (activeTab === 'roadmap') {
        sp.set('mode', 'roadmap');
        sp.delete('tab');
        sp.delete('node');
        sp.delete('item');
      } else {
        sp.set('mode', 'atlas');
        sp.delete('tab');
        sp.delete('node');
      }
      const qs = sp.toString();
      const nextUrl = qs ? `${window.location.pathname}?${qs}` : window.location.pathname;
      window.history.replaceState(null, '', nextUrl);
    } catch {}
  }, [activeTab, galaxyMode, domainFilter, selectedNodeId]);

  // Listen to fullscreen changes
  useEffect(() => {
    const handleFsChange = () => {
      const isFs = !!document.fullscreenElement;
      setIsFullscreen(isFs);
      setTimeout(() => {
        echartsInstanceRef.current?.resize?.();
      }, 150);
    };
    document.addEventListener('fullscreenchange', handleFsChange);
    return () => document.removeEventListener('fullscreenchange', handleFsChange);
  }, []);

  const handleToggleFullscreen = () => {
    if (!canvasContainerRef.current) return;
    if (!document.fullscreenElement) {
      canvasContainerRef.current.requestFullscreen().then(() => setIsFullscreen(true)).catch(() => {});
    } else {
      document.exitFullscreen().then(() => setIsFullscreen(false)).catch(() => {});
    }
  };

  const handleZoom = (direction: 'in' | 'out') => {
    if (galaxyMode === '3d') {
      setZoom3DSignal((prev) => ({ dir: direction, seq: prev.seq + 1 }));
      return;
    }
    const inst = echartsInstanceRef.current;
    if (!inst) return;
    const opt = inst.getOption();
    const series = Array.isArray(opt?.series) ? (opt.series as Array<{ zoom?: number }>) : undefined;
    if (!series || !series[0]) return;
    const currentZoom = series[0].zoom || 1;
    const nextZoom = direction === 'in' ? Math.min(3.5, currentZoom * 1.25) : Math.max(0.35, currentZoom / 1.25);
    inst.setOption({
      series: [{ zoom: nextZoom }],
    });
  };

  const handleResetZoom = () => {
    if (galaxyMode === '3d') {
      setZoom3DSignal((prev) => ({ dir: 'reset', seq: prev.seq + 1 }));
      return;
    }
    const inst = echartsInstanceRef.current;
    if (!inst) return;
    inst.setOption({
      series: [
        {
          zoom: 1,
          center: undefined,
        },
      ],
    });
  };

  const handleToggleInspector = () => {
    setInspectorOpen((prev) => !prev);
    setTimeout(() => {
      echartsInstanceRef.current?.resize?.();
    }, 120);
  };

  const handleJumpToAtlas = (domain: AtlasDomainId, itemId: string) => {
    setAtlasJump((prev) => ({ domain, itemId, seq: prev.seq + 1 }));
    setActiveTab('atlas');
  };

  const handleSetMastery = (nodeId: string, status: MasteryStatus) => {
    setMasteryMap((prev) => {
      const next = { ...prev, [nodeId]: status };
      saveLocalMastery(next);
      return next;
    });
    void syncMasteryStatus(nodeId, status);
    if (status === 'mastered') {
      emitPetCompanionEvent({
        type: 'celebrate',
        title: '点亮知识星图节点！',
        message: '太棒啦喵！你又掌握了一个核心知识节点，全栈星系正在为你点亮~',
        durationMs: 6000,
      });
    }
  };

  const graphData = useMemo(
    () =>
      buildGlobalKnowledgeGraph({
        domainFilter,
        includeTopics: showTopics,
      }),
    [domainFilter, showTopics]
  );

  const allInspectableNodes = useMemo(
    () => [...graphData.nodes, ...CAREER_SECOND_CURVE_NODES],
    [graphData.nodes]
  );

  // Filtered search results for quick jump
  const searchMatches = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return [];
    return allInspectableNodes
      .filter(
        (n) =>
          n.name.toLowerCase().includes(q) ||
          n.summary.toLowerCase().includes(q) ||
          n.domain.toLowerCase().includes(q)
      )
      .slice(0, 8);
  }, [allInspectableNodes, searchQuery]);

  const selectedNode: GlobalGraphNode = useMemo(() => {
    return (
      allInspectableNodes.find((n) => n.id === selectedNodeId) ||
      allInspectableNodes.find((n) => n.level === 'subject') ||
      allInspectableNodes[0]
    );
  }, [allInspectableNodes, selectedNodeId]);

  const focusedNeighborIds = useMemo(() => {
    if (!selectedNode) return null;
    const set = new Set<string>([selectedNode.id]);
    graphData.links.forEach((lnk) => {
      if (lnk.source === selectedNode.id) set.add(lnk.target);
      if (lnk.target === selectedNode.id) set.add(lnk.source);
    });
    const relatedNames = [
      ...(selectedNode.prerequisites || []),
      ...(selectedNode.nextSteps || []),
    ];
    relatedNames.forEach((raw) => {
      const clean = raw.replace(/^[⬅️➡️\s]+/, '').trim();
      const match = allInspectableNodes.find(
        (n) => n.name === clean || n.id === `subj_${clean}` || n.name.includes(clean)
      );
      if (match) set.add(match.id);
    });
    return set;
  }, [selectedNode, graphData.links, allInspectableNodes]);

  const selectedChallengeStats = useMemo(() => {
    if (!selectedNode || challengeRows.length === 0) return null;
    const targetName = selectedNode.name.trim().toLowerCase();
    if (!targetName || targetName === '禾硙全栈星系') return null;
    const matched = challengeRows.filter((c) => {
      const t = (c.topicName || '').trim().toLowerCase();
      const st = (c.subtopicName || '').trim().toLowerCase();
      return (
        t === targetName ||
        st === targetName ||
        (t.length >= 2 && (targetName.includes(t) || t.includes(targetName))) ||
        (st.length >= 2 && (targetName.includes(st) || st.includes(targetName)))
      );
    });
    if (matched.length === 0) return null;
    const passed = matched.filter((c) => Boolean(c.completed)).length;
    const stageId = matched.find((c) => typeof c.stageId === 'number')?.stageId;
    return {
      total: matched.length,
      passed,
      stageId,
      pct: Math.round((passed / matched.length) * 100),
    };
  }, [selectedNode, challengeRows]);

  const handleCopyShareUrl = async () => {
    if (typeof window === 'undefined') return;
    try {
      await navigator.clipboard.writeText(window.location.href);
      setCopiedShareUrl(true);
      setTimeout(() => setCopiedShareUrl(false), 2000);
    } catch {
      setCopiedShareUrl(false);
    }
  };

  // Jump to another node by name (e.g. from prerequisite links)
  const handleSelectNodeByName = (name: string) => {
    if (!name || name === '零基础可直接入门' || name === '综合项目实战') return;
    const clean = name.replace(/^[⬅️➡️\s]+/, '').trim();
    const target =
      allInspectableNodes.find((n) => n.name === clean || n.name.includes(clean)) ||
      allInspectableNodes.find((n) => n.id === `subj_${clean}`);
    if (target) {
      setSelectedNodeId(target.id);
      emitPetCompanionEvent({
        type: 'info',
        title: `已聚焦前置学科「${target.name}」`,
        message: target.summary,
        durationMs: 4500,
      });
    }
  };

  // Statistics
  const stats = useMemo(() => {
    const totalSubjects = Object.values(navigationItems).reduce(
      (acc, arr) => acc + arr.length,
      0
    );
    const totalChapters = Object.values(navigationItems).reduce(
      (acc, arr) =>
        acc + arr.reduce((s, item) => s + (item.subitems?.length || 0), 0),
      0
    );
    const masteredCount = Object.values(masteryMap).filter(
      (v) => v === 'mastered'
    ).length;
    const learningCount = Object.values(masteryMap).filter(
      (v) => v === 'learning'
    ).length;
    return { totalSubjects, totalChapters, masteredCount, learningCount };
  }, [masteryMap]);

  // ECharts Option for Force-Directed Galaxy & Radial Tree
  const chartOption = useMemo(() => {
    if (galaxyMode === 'radial2d') {
      const buildSubjectNode = (s: (typeof navigationItems)[string][number], dColor: string, depth: number) => {
        const subjId = `subj_${s.name}`;
        const isSelected = selectedNodeId === subjId;
        const isExpanded = radialExpandAll || expandedRadialSubject === s.name;
        const mastery = masteryMap[subjId];
        const borderColor =
          mastery === 'mastered'
            ? '#10b981'
            : mastery === 'learning'
            ? '#fbbf24'
            : isSelected
            ? '#ffffff'
            : 'rgba(255,255,255,0.45)';
        const topics = isExpanded
          ? (s.subitems || []).slice(0, 8).map((t, idx) => {
              const topicId = `topic_${s.name}_${idx}`;
              const topicDimmed = Boolean(
                focusIsolate && focusedNeighborIds && !focusedNeighborIds.has(topicId) && !focusedNeighborIds.has(subjId)
              );
              return {
                name: t.name,
                id: topicId,
                depth: depth + 1,
                itemStyle: {
                  color: mastery === 'mastered' ? '#10b981' : '#38bdf8',
                  borderColor: 'rgba(255,255,255,0.55)',
                  borderWidth: 1,
                  opacity: topicDimmed ? 0.18 : 1,
                },
                label: {
                  opacity: topicDimmed ? 0.2 : 1,
                },
              };
            })
          : [];

        const subjDimmed = Boolean(
          focusIsolate && focusedNeighborIds && !focusedNeighborIds.has(subjId)
        );
        return {
          name: s.name,
          id: subjId,
          depth,
          collapsed: !isExpanded,
          itemStyle: {
            color: mastery === 'mastered' ? '#10b981' : mastery === 'learning' ? '#f59e0b' : dColor,
            borderColor,
            borderWidth: isSelected ? 3.2 : mastery ? 2.5 : 1.6,
            shadowBlur: isSelected || isExpanded ? 24 : 12,
            shadowColor: isSelected ? '#38bdf8' : dColor,
            opacity: subjDimmed ? 0.18 : 1,
          },
          label: {
            backgroundColor: isSelected ? 'rgba(30, 58, 138, 0.88)' : 'rgba(8, 16, 36, 0.78)',
            borderColor: isSelected ? '#38bdf8' : `${dColor}66`,
            borderWidth: 1,
            borderRadius: 6,
            padding: [3, 7],
            opacity: subjDimmed ? 0.22 : 1,
          },
          children: topics,
        };
      };

      // 单领域筛选时直接以该领域为中心 360° 扇形平铺，避免被挤进角落 90°
      const treeRoot =
        domainFilter !== '全部' && navigationItems[domainFilter]
          ? {
              name: domainFilter,
              id: `domain_${domainFilter}`,
              depth: 0,
              itemStyle: {
                color: DOMAIN_META[domainFilter]?.color || '#38bdf8',
                borderColor: '#ffffff',
                borderWidth: 3.5,
                shadowBlur: 28,
                shadowColor: DOMAIN_META[domainFilter]?.color || '#38bdf8',
              },
              label: {
                rotate: 0,
                fontSize: 13,
                fontWeight: 700,
                backgroundColor: 'rgba(15, 23, 42, 0.90)',
                borderColor: `${DOMAIN_META[domainFilter]?.color || '#38bdf8'}aa`,
                borderWidth: 1.5,
                borderRadius: 8,
                padding: [4, 10],
              },
              children: navigationItems[domainFilter].map((s) =>
                buildSubjectNode(s, DOMAIN_META[domainFilter]?.color || '#38bdf8', 1)
              ),
            }
          : {
              name: '禾硙全栈星系',
              id: 'hub_partjava',
              depth: 0,
              itemStyle: {
                color: '#6366f1',
                borderColor: '#e0e7ff',
                borderWidth: 3.5,
                shadowBlur: 28,
                shadowColor: 'rgba(99, 102, 241, 0.85)',
              },
              label: {
                rotate: 0,
                fontSize: 13,
                fontWeight: 700,
                backgroundColor: 'rgba(15, 23, 42, 0.90)',
                borderColor: 'rgba(129, 140, 248, 0.65)',
                borderWidth: 1.5,
                borderRadius: 8,
                padding: [4, 10],
              },
              children: Object.entries(navigationItems).map(([dName, subjs]) => {
                const dColor = DOMAIN_META[dName]?.color || '#38bdf8';
                return {
                  name: dName,
                  id: `domain_${dName}`,
                  depth: 1,
                  itemStyle: {
                    color: dColor,
                    borderColor: '#ffffff',
                    borderWidth: 2.5,
                    shadowBlur: 20,
                    shadowColor: dColor,
                  },
                  label: {
                    fontSize: 12.5,
                    fontWeight: 700,
                    backgroundColor: 'rgba(8, 16, 36, 0.84)',
                    borderColor: `${dColor}88`,
                    borderWidth: 1,
                    borderRadius: 7,
                    padding: [3, 8],
                  },
                  children: subjs.map((s) => buildSubjectNode(s, dColor, 2)),
                };
              }),
            };

      return {
        backgroundColor: 'transparent',
        tooltip: {
          trigger: 'item',
          backgroundColor: 'rgba(15, 23, 42, 0.94)',
          borderColor: 'rgba(99, 102, 241, 0.5)',
          padding: [10, 14],
          textStyle: { color: '#f8fafc', fontSize: 12 },
          formatter: (params: EChartsEventParam) => {
            const data = params.data;
            if (!data) return params.name ?? '';
            const depth = data.depth ?? 2;
            const isSubj = String(data.id || '').startsWith('subj_');
            const depthLabel =
              depth === 0
                ? '核心知识枢纽'
                : isSubj
                ? '主干学科体系（点击聚焦展开该分支章节）'
                : depth === 1
                ? '核心技术领域（点击可单域 360° 聚焦）'
                : '章节核心考点';
            return `<div style="max-width:240px;white-space:normal;line-height:1.6;">
              <div style="font-weight:800;color:#38bdf8;font-size:13px;margin-bottom:2px;">${data.name}</div>
              <div style="font-size:11px;color:#94a3b8;margin-bottom:4px;">${depthLabel}</div>
              <div style="font-size:10px;color:#cbd5e1;">💡 点击学科节点可手风琴式展开章节并联动右侧透视舱</div>
            </div>`;
          },
        },
        series: [
          {
            type: 'tree',
            data: [treeRoot],
            layout: 'radial',
            top: '11%',
            bottom: '11%',
            left: '11%',
            right: '11%',
            symbol: 'circle',
            symbolSize: (_rawVal: unknown, params: EChartsEventParam) => {
              const depth = params?.data?.depth ?? 2;
              if (depth === 0) return 28;
              if (depth === 1) return 18;
              if (depth === 2) return 13;
              return 8;
            },
            initialTreeDepth: radialExpandAll ? 3 : expandedRadialSubject ? 3 : 2,
            expandAndCollapse: false,
            animationDurationUpdate: 550,
            roam: true,
            labelLayout: { hideOverlap: true },
            label: {
              position: 'right',
              align: 'left',
              verticalAlign: 'middle',
              rotate: 'radial',
              distance: 7,
              color: '#f1f5f9',
              fontSize: 11.5,
              fontWeight: 600,
              textBorderColor: '#070e20',
              textBorderWidth: 2.5,
            },
            leaves: {
              label: {
                position: 'right',
                align: 'left',
                verticalAlign: 'middle',
                rotate: 'radial',
                distance: 6,
                color: '#cbd5e1',
                fontSize: 10.5,
                fontWeight: 500,
                textBorderColor: '#070e20',
                textBorderWidth: 2,
              },
            },
            emphasis: {
              focus: 'ancestor',
              blurScope: 'coordinateSystem',
              lineStyle: {
                width: 3,
                color: '#38bdf8',
              },
              label: {
                color: '#ffffff',
                fontWeight: 700,
              },
            },
            lineStyle: {
              color: 'rgba(125, 211, 252, 0.42)',
              width: 1.8,
              curveness: 0.45,
              shadowBlur: 6,
              shadowColor: 'rgba(99, 102, 241, 0.45)',
            },
          },
        ],
      };
    }

    // Default: Force-Directed Knowledge Galaxy (四象限星系星座布局 + 防碰撞胶囊标签)
    const categories = ['核心枢纽', '计算机', '人工智能', '软件工程', '网络安全'].map(
      (name) => ({
        name,
        itemStyle: { color: DOMAIN_META[name]?.color || '#38bdf8' },
      })
    );

    const QUADRANT_CENTERS: Record<string, [number, number]> = {
      核心枢纽: [0, 0],
      计算机: [-230, -160],
      人工智能: [230, -160],
      软件工程: [-230, 160],
      网络安全: [230, 160],
    };

    const echartsNodes = graphData.nodes.map((n, index) => {
      const dMeta = DOMAIN_META[n.domain] || DOMAIN_META['计算机'];
      const isSelected = n.id === selectedNode?.id;
      const mastery = masteryMap[n.id];
      const borderColor =
        mastery === 'mastered'
          ? '#10b981'
          : mastery === 'learning'
          ? '#fbbf24'
          : isSelected
          ? '#ffffff'
          : 'rgba(255,255,255,0.42)';

      const qBase = QUADRANT_CENTERS[n.domain] || [0, 0];
      const angle = ((index * 137.5) % 360) * (Math.PI / 180);
      const radius =
        n.level === 'hub' ? 0 : n.level === 'domain' ? 24 : n.level === 'subject' ? 115 + (index % 4) * 24 : 175 + (index % 4) * 22;
      const seedX = n.level === 'hub' ? 0 : qBase[0] + Math.cos(angle) * radius;
      const seedY = n.level === 'hub' ? 0 : qBase[1] + Math.sin(angle) * radius;
      const nodeDimmed = Boolean(
        focusIsolate && focusedNeighborIds && !focusedNeighborIds.has(n.id)
      );

      return {
        id: n.id,
        name: n.name,
        x: seedX,
        y: seedY,
        category: categories.findIndex((c) => c.name === n.domain),
        symbolSize: isSelected ? n.symbolSize * 1.32 : n.symbolSize * 1.12,
        draggable: true,
        itemStyle: {
          color: dMeta.color,
          borderColor,
          borderWidth: isSelected ? 4 : mastery ? 3 : 1.5,
          opacity: nodeDimmed ? 0.14 : 1,
          shadowBlur: isSelected ? 30 : mastery ? 24 : n.level !== 'topic' ? 20 : 8,
          shadowColor:
            mastery === 'mastered'
              ? 'rgba(16, 185, 129, 0.7)'
              : mastery === 'learning'
              ? 'rgba(251, 191, 36, 0.65)'
              : isSelected
              ? '#38bdf8'
              : dMeta.glow,
        },
        label: {
          show: n.level !== 'topic' || domainFilter !== '全部' || isSelected,
          position: 'right',
          distance: 7,
          formatter: '{b}',
          opacity: nodeDimmed ? 0.14 : 1,
          color: isSelected ? '#ffffff' : n.level === 'topic' ? '#cbd5e1' : '#f8fafc',
          fontSize: n.level === 'hub' ? 15 : n.level === 'domain' ? 14 : n.level === 'subject' ? 12 : 10.5,
          fontWeight: n.level === 'topic' ? 500 : 700,
          backgroundColor: n.level !== 'topic' ? 'rgba(8, 16, 36, 0.84)' : 'transparent',
          borderColor: n.level !== 'topic' ? `${dMeta.color}66` : 'transparent',
          borderWidth: n.level !== 'topic' ? 1 : 0,
          borderRadius: 6,
          padding: n.level !== 'topic' ? [3.5, 8] : 0,
        },
      };
    });

    const echartsLinks = graphData.links.map((l) => {
      const isPrereq = l.relation === 'prerequisite' || l.relation === 'cross-domain';
      const linkDimmed = Boolean(
        focusIsolate &&
          focusedNeighborIds &&
          (!focusedNeighborIds.has(l.source) || !focusedNeighborIds.has(l.target))
      );
      return {
        source: l.source,
        target: l.target,
        value: l.label || '',
        symbol: isPrereq ? ['none', 'arrow'] : ['none', 'none'],
        symbolSize: isPrereq ? [4, 9] : [0, 0],
        lineStyle: {
          color:
            l.relation === 'cross-domain'
              ? '#f59e0b'
              : l.relation === 'prerequisite'
              ? '#38bdf8'
              : 'rgba(148, 163, 184, 0.28)',
          width: isPrereq ? 2.4 : 1.3,
          type: l.relation === 'cross-domain' ? 'dashed' : 'solid',
          curveness: isPrereq ? 0.24 : 0.08,
          opacity: linkDimmed ? 0.06 : isPrereq ? 0.92 : 0.48,
          shadowBlur: isPrereq ? 8 : 0,
          shadowColor:
            l.relation === 'cross-domain'
              ? 'rgba(245, 158, 11, 0.6)'
              : 'rgba(56, 189, 248, 0.55)',
        },
      };
    });

    return {
      backgroundColor: 'transparent',
      tooltip: {
        trigger: 'item',
        backgroundColor: 'rgba(15, 23, 42, 0.94)',
        borderColor: 'rgba(56, 189, 248, 0.4)',
        padding: [10, 14],
        textStyle: { color: '#f8fafc', fontSize: 12 },
        formatter: (params: EChartsEventParam) => {
          if (params.dataType === 'node') {
            const node = graphData.nodes.find((item) => item.id === params.data?.id);
            if (!node) return params.name ?? '';
            return `<div style="max-width:260px;white-space:normal;line-height:1.6;">
              <div style="font-weight:800;color:#38bdf8;margin-bottom:4px;font-size:13px;">${node.name}</div>
              <div style="font-size:11px;color:#cbd5e1;margin-bottom:4px;">领域：${node.domain} · 难度：${node.difficulty}</div>
              <div style="font-size:11px;color:#94a3b8;">${node.summary}</div>
            </div>`;
          }
          if (params.data?.value) {
            return `依赖关系：${params.data.value}`;
          }
          return '';
        },
      },
      legend: {
        show: true,
        bottom: 12,
        left: 'center',
        textStyle: { color: '#cbd5e1', fontSize: 11 },
        data: categories.map((c) => c.name),
      },
      series: [
        {
          type: 'graph',
          layout: 'force',
          data: echartsNodes,
          links: echartsLinks,
          categories,
          roam: true,
          draggable: true,
          labelLayout: { hideOverlap: true, moveOverlap: 'shiftY' },
          zoom: domainFilter === '全部' ? 0.64 : 0.9,
          force: {
            repulsion: domainFilter === '全部' ? 760 : 680,
            edgeLength: domainFilter === '全部' ? [68, 150] : [65, 145],
            gravity: 0.095,
            friction: 0.28,
            layoutAnimation: true,
          },
          emphasis: {
            focus: 'adjacency',
            lineStyle: { width: 3.5, opacity: 1 },
          },
        },
      ],
    };
  }, [
    galaxyMode,
    graphData,
    domainFilter,
    selectedNode,
    masteryMap,
    radialExpandAll,
    expandedRadialSubject,
    selectedNodeId,
    focusIsolate,
    focusedNeighborIds,
  ]);

  const handleChartNodeClick = (params: EChartsEventParam) => {
    const id = params?.data?.id;
    if (id) {
      if (graphData.nodes.some((n) => n.id === id)) {
        setSelectedNodeId(id);
      } else if (id.startsWith('subj_')) {
        setSelectedNodeId(id);
      } else if (id.startsWith('domain_')) {
        const dName = id.replace('domain_', '');
        setDomainFilter(dName);
      }
      if (galaxyMode === 'radial2d' && id.startsWith('subj_')) {
        const subjName = id.replace('subj_', '');
        setExpandedRadialSubject((prev) => (prev === subjName ? null : subjName));
      }
    }
  };

  const handleAskHeju = (node: GlobalGraphNode) => {
    emitPetCompanionEvent({
      type: 'celebrate',
      title: `禾硙正在为你解析「${node.name}」`,
      message: `${node.summary} 点击顶部导航栏「机器人」或右侧伴学窗即可深入提问喵！`,
      durationMs: 8000,
    });
    if (typeof window !== 'undefined') {
      window.dispatchEvent(new CustomEvent('toggle-ai-chat'));
    }
  };

  const currentMastery: MasteryStatus =
    masteryMap[selectedNode?.id] || 'locked';

  return (
    <div className="min-h-[calc(100dvh-74px)] lg:h-[calc(100dvh-74px)] lg:overflow-hidden bg-transparent text-content-primary relative overflow-x-clip py-1.5 px-3 sm:px-4 transition-colors flex flex-col">
      <div className="flex-1 min-h-0 w-full relative z-10 max-w-[1840px] mx-auto flex flex-col gap-1.5">
        {/* 单行 52px 统一雾蓝玻璃指挥台：三大内容原地切换 + 上下文控件 */}
        <MistGlassSpotlight
          variant="header"
          allowOverflow
          className="rounded-2xl shadow-sm px-3 sm:px-4 py-2 shrink-0 relative z-30"
        >
          <header className="flex flex-wrap xl:flex-nowrap items-center justify-between gap-2">
            {/* 左侧：品牌标识 + 3 大核心内容 Tab */}
            <div className="flex flex-wrap items-center gap-2 min-w-0">
              <div className="flex items-center gap-2 shrink-0">
                <BrandLogo variant="mark" priority className="w-7 h-7 drop-shadow-sm" />
                <span className="text-sm sm:text-base font-display font-bold tracking-tight text-content-primary whitespace-nowrap">
                  全景图谱
                </span>
              </div>

              <span className="hidden sm:block w-px h-5 bg-line-subtle shrink-0" />

              <div className="inline-flex p-0.5 rounded-xl bg-surface-muted/90 border border-line-subtle shrink-0">
                <button
                  type="button"
                  onClick={() => setActiveTab('galaxy')}
                  className={`px-2.5 sm:px-3 py-1 rounded-lg text-xs font-bold transition-all flex items-center gap-1.5 whitespace-nowrap ${
                    activeTab === 'galaxy'
                      ? 'bg-brand-primary text-content-inverse shadow-sm'
                      : 'text-content-secondary hover:text-content-primary'
                  }`}
                >
                  <Network className="w-3.5 h-3.5" />
                  <span>知识星系</span>
                </button>
                <button
                  type="button"
                  onClick={() => setActiveTab('roadmap')}
                  className={`px-2.5 sm:px-3 py-1 rounded-lg text-xs font-bold transition-all flex items-center gap-1.5 whitespace-nowrap ${
                    activeTab === 'roadmap'
                      ? 'bg-[#1F7A5C] text-white shadow-sm'
                      : 'text-content-secondary hover:text-content-primary'
                  }`}
                >
                  <GitBranch className="w-3.5 h-3.5" />
                  <span>跃迁航图</span>
                </button>
                <button
                  type="button"
                  onClick={() => setActiveTab('atlas')}
                  className={`px-2.5 sm:px-3 py-1 rounded-lg text-xs font-bold transition-all flex items-center gap-1.5 whitespace-nowrap ${
                    activeTab === 'atlas'
                      ? 'bg-[#D4AD72] text-[#0E1116] shadow-sm'
                      : 'text-[#9A7234] dark:text-[#E8CA96] hover:bg-[#D4AD72]/15'
                  }`}
                >
                  <Sparkles className="w-3.5 h-3.5" />
                  <span>IT 发展 120</span>
                </button>
              </div>
            </div>

            {/* 右侧：随当前 Tab 切换专属过滤/搜索 + 统计 + 透视舱开关 */}
            <div className="flex flex-wrap items-center gap-1.5 flex-1 xl:flex-initial justify-start xl:justify-end min-w-0">
              {activeTab === 'galaxy' && (
                <>
                  <div className="flex flex-wrap xl:flex-nowrap items-center gap-1">
                    {['全部', '计算机', '人工智能', '软件工程', '网络安全'].map((dom) => (
                      <button
                        key={dom}
                        type="button"
                        onClick={() => setDomainFilter(dom)}
                        className={`inline-flex items-center gap-1 px-2 py-1 rounded-xl text-[11px] font-semibold border transition-all whitespace-nowrap ${
                          domainFilter === dom
                            ? 'bg-brand-primary text-content-inverse border-transparent shadow-sm'
                            : 'bg-surface-muted/85 text-content-secondary border-line-subtle hover:bg-brand-soft hover:text-content-primary'
                        }`}
                      >
                        {dom !== '全部' && (
                          <DomainIcon domainKey={dom} className="w-3 h-3 shrink-0" />
                        )}
                        <span>{dom}</span>
                      </button>
                    ))}
                  </div>

                  <div className="relative w-40 sm:w-44 xl:w-48 shrink-0">
                    <div className="flex items-center px-2.5 py-1 rounded-xl bg-surface-muted/85 border border-line-subtle focus-within:border-[#D4AD72]">
                      <Search className="w-3.5 h-3.5 text-content-muted mr-1.5 shrink-0" />
                      <input
                        type="text"
                        value={searchQuery}
                        onChange={(e) => setSearchQuery(e.target.value)}
                        placeholder="检索学科或节点..."
                        className="w-full bg-transparent text-xs text-content-primary placeholder:text-content-muted focus:outline-none"
                      />
                    </div>
                    {searchMatches.length > 0 && (
                      <div className="absolute left-0 right-0 top-9 bg-white dark:bg-[#151921] rounded-xl border border-line-subtle shadow-2xl z-50 py-1 max-h-60 overflow-y-auto">
                        {searchMatches.map((m) => (
                          <button
                            key={m.id}
                            type="button"
                            onClick={() => {
                              setSelectedNodeId(m.id);
                              setSearchQuery('');
                              if (!inspectorOpen) setInspectorOpen(true);
                            }}
                            className="w-full text-left px-3 py-1.5 text-xs hover:bg-brand-soft flex items-center justify-between"
                          >
                            <span className="font-semibold text-content-primary truncate">
                              {m.name}
                            </span>
                            <span className="text-[10px] text-content-muted ml-2 shrink-0">
                              {m.domain}
                            </span>
                          </button>
                        ))}
                      </div>
                    )}
                  </div>
                </>
              )}

              {activeTab === 'atlas' && (
                <div className="flex items-center gap-1.5 text-[11px]">
                  <span className="hidden md:inline-flex items-center gap-1.5 px-2.5 py-1 rounded-xl bg-surface-muted/85 border border-line-subtle text-content-secondary font-mono">
                    4 大技术域 · 120 里程碑动态实验
                  </span>
                  <Link
                    href="/study"
                    className="inline-flex items-center gap-1 px-2.5 py-1 rounded-xl font-semibold bg-surface-muted/85 text-content-secondary border border-line-subtle hover:text-content-primary transition"
                  >
                    <BookOpen className="w-3.5 h-3.5 text-[#D4AD72]" />
                    <span>书院</span>
                  </Link>
                </div>
              )}

              {/* 精炼掌握度统计胶囊 */}
              <div
                title={`共 ${stats.totalSubjects} 门学科 · ${stats.totalChapters}+ 知识章节`}
                className="hidden md:flex items-center gap-2 px-2.5 py-1 rounded-xl bg-surface-muted/85 border border-line-subtle text-[11px] shrink-0"
              >
                <span className="inline-flex items-center gap-1 text-content-secondary">
                  <Layers className="w-3 h-3 text-brand-primary" />
                  <strong className="font-mono text-content-primary">{stats.totalSubjects}</strong>
                </span>
                <span className="w-px h-3 bg-line-subtle" />
                <span className="inline-flex items-center gap-1 text-emerald-600 dark:text-emerald-400">
                  <CheckCircle2 className="w-3 h-3" />
                  <strong className="font-mono">{stats.masteredCount}</strong>
                </span>
                <span className="inline-flex items-center gap-1 text-[#9A7234] dark:text-[#D4AD72]">
                  <Flame className="w-3 h-3" />
                  <strong className="font-mono">{stats.learningCount}</strong>
                </span>
              </div>

              {(activeTab === 'galaxy' || activeTab === 'roadmap') && (
                <button
                  type="button"
                  onClick={handleToggleInspector}
                  title={inspectorOpen ? '收起右侧透视舱，画布 100% 满宽' : '展开右侧透视舱'}
                  className="hidden lg:inline-flex items-center gap-1 px-2.5 py-1 rounded-xl text-[11px] font-semibold bg-surface-muted/85 border border-line-subtle text-content-secondary hover:text-content-primary hover:border-[#D4AD72]/50 transition shrink-0"
                >
                  {inspectorOpen ? (
                    <>
                      <PanelRightClose className="w-3.5 h-3.5 text-[#D4AD72]" />
                      <span>收起面板</span>
                    </>
                  ) : (
                    <>
                      <PanelRightOpen className="w-3.5 h-3.5 text-[#D4AD72]" />
                      <span>展开面板</span>
                    </>
                  )}
                </button>
              )}
            </div>
          </header>
        </MistGlassSpotlight>

        {/* 主工作区（桌面端严格一屏撑满，三大内容原地切换零落差） */}
        {activeTab === 'atlas' ? (
          <div className="flex-1 min-h-0 flex flex-col">
            <AtlasWorkbench
              embedded
              initialDomain={atlasJump.domain}
              initialItemId={atlasJump.itemId}
              externalJumpSeq={atlasJump.seq}
              onSwitchToRoadmap={() => setActiveTab('roadmap')}
            />
          </div>
        ) : (
          <div className="flex-1 min-h-0 grid grid-cols-1 lg:grid-cols-12 gap-2.5">
            {/* 左侧大画幅主舞台：默认 9 列 (75%)，收起右面板后 12 列 (100%) */}
            <div
              className={`${
                inspectorOpen ? 'lg:col-span-9' : 'lg:col-span-12'
              } h-[520px] sm:h-[580px] lg:h-full min-h-0 flex flex-col transition-all duration-200`}
            >
              {activeTab === 'roadmap' ? (
                <CareerTrajectoryTheater
                  fullHeight
                  onOpenAtlasItem={handleJumpToAtlas}
                  masteryMap={masteryMap}
                  selectedNodeId={selectedNodeId}
                  onSelectNodeId={setSelectedNodeId}
                  onSetMastery={handleSetMastery}
                  classicListView={
                    <div className="space-y-3">
                      {CURATED_ROADMAPS.map((track) => (
                        <div
                          key={track.id}
                          className="rounded-2xl p-4 border border-line-subtle dark:border-indigo-500/30 shadow-sm bg-white/90 dark:bg-[#0e172e]/95 backdrop-blur-md text-content-primary"
                        >
                          <div className="flex items-center gap-3 mb-3 pb-2.5 border-b border-black/10 dark:border-white/10">
                            <span className="w-9 h-9 rounded-xl bg-brand-soft dark:bg-white/10 flex items-center justify-center shrink-0">
                              <DomainIcon
                                domainKey={track.id}
                                className="w-5 h-5 text-brand-primary dark:text-[#D4AD72]"
                              />
                            </span>
                            <div>
                              <h2 className="text-base font-bold text-content-primary">
                                {track.title}
                              </h2>
                              <p className="text-xs text-content-secondary mt-0.5">
                                {track.subtitle}
                              </p>
                            </div>
                          </div>

                          <div className="grid grid-cols-1 md:grid-cols-2 gap-2.5">
                            {track.steps.map((st, idx) => {
                              const status = masteryMap[st.nodeId] || 'locked';
                              return (
                                <div
                                  key={idx}
                                  onClick={() => setSelectedNodeId(st.nodeId)}
                                  className={`p-3 rounded-xl border transition-all cursor-pointer flex flex-col justify-between ${
                                    selectedNode?.id === st.nodeId
                                      ? 'bg-brand-soft/80 dark:bg-indigo-600/25 border-brand-primary dark:border-sky-400 shadow-md ring-1 ring-brand-primary/20'
                                      : 'bg-surface-muted/75 dark:bg-white/[0.04] border-line-subtle dark:border-white/10 hover:border-[#D4AD72]/60 dark:hover:border-indigo-400/40'
                                  }`}
                                >
                                  <div>
                                    <div className="flex items-center justify-between gap-2 mb-1">
                                      <span className="text-[10px] font-mono px-2 py-0.5 rounded bg-brand-primary/10 dark:bg-indigo-500/20 text-brand-primary dark:text-indigo-200 border border-brand-primary/20 dark:border-indigo-400/30">
                                        {st.tag}
                                      </span>
                                      <span
                                        className={`text-[10px] font-bold px-2 py-0.5 rounded-full ${
                                          status === 'mastered'
                                            ? 'bg-emerald-500/15 text-emerald-700 dark:text-emerald-300'
                                            : status === 'learning'
                                            ? 'bg-amber-500/15 text-amber-700 dark:text-amber-300'
                                            : 'bg-surface-muted text-content-muted dark:bg-slate-800 dark:text-slate-400'
                                        }`}
                                      >
                                        {status === 'mastered' ? (
                                          '✓ 已掌握'
                                        ) : status === 'learning' ? (
                                          <span className="inline-flex items-center gap-1">
                                            <Flame className="w-3 h-3" />
                                            学习中
                                          </span>
                                        ) : (
                                          '待解锁'
                                        )}
                                      </span>
                                    </div>
                                    <h3 className="text-sm font-bold text-content-primary mb-1">
                                      {st.name}
                                    </h3>
                                    <p className="text-xs text-content-secondary leading-relaxed">
                                      {st.desc}
                                    </p>
                                  </div>

                                  <div className="mt-2.5 pt-2 border-t border-black/10 dark:border-white/10 flex items-center justify-between text-[11px]">
                                    <Link
                                      href={st.href}
                                      onClick={(e) => e.stopPropagation()}
                                      className="text-brand-primary dark:text-sky-400 hover:underline font-semibold flex items-center gap-1"
                                    >
                                      <span>进入章节学习</span>
                                      <ArrowRight className="w-3 h-3" />
                                    </Link>
                                    <button
                                      type="button"
                                      onClick={(e) => {
                                        e.stopPropagation();
                                        handleSetMastery(
                                          st.nodeId,
                                          status === 'mastered' ? 'learning' : 'mastered'
                                        );
                                      }}
                                      className="text-emerald-700 dark:text-emerald-300 font-medium hover:underline"
                                    >
                                      {status === 'mastered' ? '设为学习中' : '标记已掌握'}
                                    </button>
                                  </div>
                                </div>
                              );
                            })}
                          </div>
                        </div>
                      ))}
                    </div>
                  }
                />
              ) : (
                <div
                  ref={canvasContainerRef}
                  className="flex-1 min-h-0 relative rounded-2xl overflow-hidden border shadow-2xl transition-all duration-300"
                  style={{
                    background:
                      'radial-gradient(circle at 50% 45%, #0e1b38 0%, #081024 55%, #030612 100%)',
                    borderColor: 'rgba(99, 102, 241, 0.35)',
                    boxShadow:
                      '0 20px 50px rgba(2, 6, 23, 0.55), inset 0 0 80px rgba(99, 102, 241, 0.08)',
                  }}
                >
                  {/* 背景星云光晕与天体星盘装饰 */}
                  {galaxyMode !== '3d' && (
                    <div className="absolute inset-0 pointer-events-none overflow-hidden">
                      <div
                        className="absolute -top-24 -left-24 w-[420px] h-[420px] rounded-full blur-3xl opacity-20"
                        style={{ background: 'radial-gradient(circle, #0ea5e9 0%, transparent 70%)' }}
                      />
                      <div
                        className="absolute -top-20 -right-24 w-[420px] h-[420px] rounded-full blur-3xl opacity-20"
                        style={{ background: 'radial-gradient(circle, #8b5cf6 0%, transparent 70%)' }}
                      />
                      <div
                        className="absolute -bottom-24 -left-20 w-[400px] h-[400px] rounded-full blur-3xl opacity-20"
                        style={{ background: 'radial-gradient(circle, #10b981 0%, transparent 70%)' }}
                      />
                      <div
                        className="absolute -bottom-20 -right-20 w-[400px] h-[400px] rounded-full blur-3xl opacity-20"
                        style={{ background: 'radial-gradient(circle, #f59e0b 0%, transparent 70%)' }}
                      />
                    </div>
                  )}

                  {galaxyMode === 'radial2d' && (
                    <svg
                      viewBox="0 0 800 800"
                      className="absolute inset-0 w-full h-full pointer-events-none opacity-35"
                      preserveAspectRatio="xMidYMid slice"
                    >
                      <g fill="none" stroke="rgba(129, 140, 248, 0.32)">
                        <circle cx="400" cy="400" r="110" strokeDasharray="3 5" strokeWidth="1" />
                        <circle cx="400" cy="400" r="205" strokeWidth="1" stroke="rgba(56, 189, 248, 0.25)" />
                        <circle cx="400" cy="400" r="300" strokeDasharray="6 6" strokeWidth="1" />
                        <circle cx="400" cy="400" r="370" strokeWidth="0.75" stroke="rgba(212, 173, 114, 0.22)" />
                        <line x1="400" y1="20" x2="400" y2="780" strokeWidth="0.6" strokeDasharray="4 6" />
                        <line x1="20" y1="400" x2="780" y2="400" strokeWidth="0.6" strokeDasharray="4 6" />
                        <line x1="120" y1="120" x2="680" y2="680" strokeWidth="0.5" strokeDasharray="3 7" />
                        <line x1="680" y1="120" x2="120" y2="680" strokeWidth="0.5" strokeDasharray="3 7" />
                      </g>
                    </svg>
                  )}

                  {galaxyMode !== 'radial2d' && (
                    <div className="absolute inset-0 pointer-events-none flex items-center justify-center opacity-25">
                      <div className="w-[320px] h-[320px] rounded-full border border-dashed border-indigo-400/25" />
                      <div className="absolute w-[520px] h-[520px] rounded-full border border-indigo-400/15" />
                      <div className="absolute w-[720px] h-[720px] rounded-full border border-dashed border-sky-400/10" />
                    </div>
                  )}

                  {/* 画布顶部 HUD：左状态统计（桌面展示） + 右三态子视图与紧凑控制 */}
                  <div className="absolute top-3 inset-x-3 z-20 flex flex-wrap items-center justify-between gap-2 pointer-events-none">
                    <div className="hidden sm:flex flex-wrap items-center gap-1.5 min-w-0">
                      <span className="px-2.5 py-1 rounded-xl bg-slate-950/85 backdrop-blur-md border border-indigo-400/35 text-xs font-semibold text-indigo-100 shadow-md flex items-center gap-1.5">
                        <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse shrink-0" />
                        <span className="truncate">
                          {galaxyMode === 'force'
                            ? '力导向知识星系'
                            : galaxyMode === '3d'
                            ? '3D 星环知识宇宙'
                            : radialExpandAll
                            ? '2D 径向树 · 全展'
                            : '2D 径向树 · 聚焦'}
                        </span>
                      </span>
                      <span className="px-2.5 py-1 rounded-xl bg-slate-950/80 backdrop-blur-md border border-sky-400/30 text-[11px] font-mono text-sky-300 shadow-md whitespace-nowrap">
                        {graphData.nodes.length} 节点 · {graphData.links.length} 依赖
                      </span>
                    </div>

                    <div className="pointer-events-auto flex flex-wrap items-center gap-1 bg-slate-950/85 backdrop-blur-md p-1 rounded-2xl border border-indigo-400/30 shadow-xl shrink-0">
                      <div className="inline-flex p-0.5 rounded-xl bg-white/10 border border-white/10 mr-0.5">
                        <button
                          type="button"
                          onClick={() => setGalaxyMode('3d')}
                          className={`px-2 py-1 rounded-lg text-[11px] font-bold transition-all whitespace-nowrap ${
                            galaxyMode === '3d'
                              ? 'bg-indigo-500 text-white shadow-sm'
                              : 'text-slate-300 hover:text-white'
                          }`}
                        >
                          3D 宇宙
                        </button>
                        <button
                          type="button"
                          onClick={() => setGalaxyMode('radial2d')}
                          className={`px-2 py-1 rounded-lg text-[11px] font-bold transition-all whitespace-nowrap ${
                            galaxyMode === 'radial2d'
                              ? 'bg-indigo-500 text-white shadow-sm'
                              : 'text-slate-300 hover:text-white'
                          }`}
                        >
                          2D 径向
                        </button>
                        <button
                          type="button"
                          onClick={() => setGalaxyMode('force')}
                          className={`px-2 py-1 rounded-lg text-[11px] font-bold transition-all whitespace-nowrap ${
                            galaxyMode === 'force'
                              ? 'bg-indigo-500 text-white shadow-sm'
                              : 'text-slate-300 hover:text-white'
                          }`}
                        >
                          力导向
                        </button>
                      </div>

                      <button
                        type="button"
                        onClick={() => handleZoom('in')}
                        title="放大画布"
                        className="hidden sm:inline-flex p-1.5 rounded-xl text-slate-300 hover:text-white hover:bg-indigo-600/30 transition-colors"
                      >
                        <ZoomIn className="w-3.5 h-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => handleZoom('out')}
                        title="缩小画布"
                        className="hidden sm:inline-flex p-1.5 rounded-xl text-slate-300 hover:text-white hover:bg-indigo-600/30 transition-colors"
                      >
                        <ZoomOut className="w-3.5 h-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={handleResetZoom}
                        title="复位视角"
                        className="p-1.5 rounded-xl text-slate-300 hover:text-white hover:bg-indigo-600/30 transition-colors"
                      >
                        <RotateCcw className="w-3.5 h-3.5" />
                      </button>

                      {galaxyMode === '3d' && (
                        <button
                          type="button"
                          onClick={() => setAutoRotate3D((v) => !v)}
                          title={autoRotate3D ? '暂停星系公转' : '开启星系公转'}
                          className={`hidden sm:inline-flex px-2 py-1 rounded-xl text-[11px] font-semibold border transition-all whitespace-nowrap ${
                            autoRotate3D
                              ? 'text-amber-200 bg-amber-500/15 border-amber-400/35'
                              : 'text-slate-300 bg-white/5 border-white/15'
                          }`}
                        >
                          {autoRotate3D ? '公转中' : '已暂停'}
                        </button>
                      )}

                      {galaxyMode !== 'force' && (
                        <button
                          type="button"
                          onClick={() => {
                            setRadialExpandAll((v) => !v);
                            if (radialExpandAll) setExpandedRadialSubject(null);
                          }}
                          title={radialExpandAll ? '折叠到学科主干' : '展开全部章节'}
                          className="inline-flex items-center gap-1 px-2 py-1 rounded-xl text-[11px] font-semibold text-sky-200 bg-sky-500/15 hover:bg-sky-500/25 border border-sky-400/30 transition-all whitespace-nowrap"
                        >
                          {radialExpandAll ? (
                            <EyeOff className="w-3 h-3" />
                          ) : (
                            <Eye className="w-3 h-3" />
                          )}
                          <span className="hidden sm:inline">{radialExpandAll ? '折叠' : '全展'}</span>
                        </button>
                      )}

                      {galaxyMode === 'force' && (
                        <button
                          type="button"
                          onClick={() => setShowTopics((v) => !v)}
                          className="px-2 py-1 rounded-xl text-[11px] font-semibold text-sky-200 bg-sky-500/15 hover:bg-sky-500/25 border border-sky-400/30 transition-all whitespace-nowrap"
                        >
                          {showTopics ? '含细节' : '仅主干'}
                        </button>
                      )}

                      <button
                        type="button"
                        onClick={() => setFocusIsolate((v) => !v)}
                        title={focusIsolate ? '显示全部星系节点' : '仅高亮当前节点的直接邻域与依赖'}
                        className={`inline-flex items-center gap-1 px-2 py-1 rounded-xl text-[11px] font-semibold border transition-all whitespace-nowrap ${
                          focusIsolate
                            ? 'text-indigo-100 bg-indigo-500/35 border-indigo-400/60 shadow-sm'
                            : 'text-slate-300 bg-white/5 border-white/15 hover:text-white'
                        }`}
                      >
                        <Crosshair className="w-3 h-3" />
                        <span className="hidden sm:inline">聚焦邻域</span>
                      </button>

                      <button
                        type="button"
                        onClick={handleCopyShareUrl}
                        title="复制当前图谱视角链接"
                        className="inline-flex items-center gap-1 px-2 py-1 rounded-xl text-[11px] font-semibold text-slate-300 hover:text-white bg-white/5 hover:bg-white/10 border border-white/15 transition-all whitespace-nowrap"
                      >
                        {copiedShareUrl ? (
                          <Check className="w-3 h-3 text-emerald-400" />
                        ) : (
                          <Share2 className="w-3 h-3" />
                        )}
                        <span className="hidden sm:inline">{copiedShareUrl ? '已复制' : '分享视角'}</span>
                      </button>

                      <div className="w-px h-4 bg-white/20 mx-0.5" />

                      <button
                        type="button"
                        onClick={handleToggleFullscreen}
                        title={isFullscreen ? '退出全屏' : '全屏透视'}
                        className="p-1.5 rounded-xl text-slate-300 hover:text-white hover:bg-indigo-600/30 transition-colors"
                      >
                        {isFullscreen ? (
                          <Minimize2 className="w-3.5 h-3.5" />
                        ) : (
                          <Maximize2 className="w-3.5 h-3.5" />
                        )}
                      </button>
                    </div>
                  </div>

                  {/* 画布底端提示与图例 */}
                  <div className="absolute bottom-2.5 left-3 right-3 z-10 pointer-events-none flex flex-wrap items-center justify-between gap-2">
                    <span className="inline-flex items-center gap-1.5 text-[11px] text-slate-300/90 bg-slate-950/75 px-2.5 py-1 rounded-lg backdrop-blur-sm border border-white/10">
                      <Compass className="w-3.5 h-3.5 text-[#D4AD72] shrink-0" />
                      <span>
                        {galaxyMode === '3d'
                          ? '左键 360° 拖拽旋转星系 · 滚轮缩放 · 点击学科星球飞向聚焦并展开章节卫星'
                          : galaxyMode === 'radial2d'
                          ? '点击任意学科节点展开分支章节，点击领域节点聚焦单域 360° 分布'
                          : '四象限星系集群 · 滚轮缩放与拖拽 · 悬停高亮前置/进阶依赖'}
                      </span>
                    </span>
                    <div className="hidden sm:flex items-center gap-3 text-[11px] text-slate-300 bg-slate-950/75 px-2.5 py-1 rounded-lg backdrop-blur-sm border border-white/10">
                      <span className="inline-flex items-center gap-1.5">
                        <span className="w-2.5 h-2.5 rounded-full border-2 border-emerald-400 bg-emerald-500/40" />
                        已掌握
                      </span>
                      <span className="inline-flex items-center gap-1.5">
                        <span className="w-2.5 h-2.5 rounded-full border-2 border-amber-400 bg-amber-500/40" />
                        攻克中
                      </span>
                      {galaxyMode !== 'radial2d' && (
                        <span className="inline-flex items-center gap-1.5">
                          <span className="w-4 border-t-2 border-dashed border-amber-400" />
                          跨领域依赖
                        </span>
                      )}
                    </div>
                  </div>

                  <div className="h-full w-full">
                    {galaxyMode === '3d' ? (
                      <KnowledgeGalaxy3D
                        domainFilter={domainFilter}
                        selectedNodeId={selectedNodeId}
                        masteryMap={masteryMap}
                        expandAll={radialExpandAll}
                        autoRotate={autoRotate3D}
                        links={graphData.links}
                        zoomSignal={zoom3DSignal}
                        isolateIds={focusIsolate ? focusedNeighborIds : null}
                        height="100%"
                        onSelectNode={(nid) => setSelectedNodeId(nid)}
                      />
                    ) : (
                      <ReactECharts
                        option={chartOption}
                        style={{ height: '100%', width: '100%' }}
                        onChartReady={(instance: EChartsInstance) => {
                          echartsInstanceRef.current = instance;
                        }}
                        onEvents={{
                          click: handleChartNodeClick,
                        }}
                      />
                    )}
                  </div>
                </div>
              )}
            </div>

            {/* 右侧：精炼一屏节点透视与行动舱（3 列 / 25% 宽，零嵌套滚动条，支持一键收起） */}
            {inspectorOpen && (
              <div className="lg:col-span-3 lg:h-full min-h-0">
                <div className="h-full flex flex-col justify-between gap-2.5 p-3.5 sm:p-4 rounded-2xl border border-line-subtle dark:border-indigo-500/35 shadow-lg bg-white/90 dark:bg-[#0b1224]/95 backdrop-blur-md text-content-primary overflow-hidden">
                  <div className="space-y-3 overflow-y-auto pr-1 flex-1 min-h-0 overscroll-contain">
                    {/* 顶部节点头信息 + 收起按钮 */}
                    <div className="pb-2.5 border-b border-black/10 dark:border-white/10">
                      <div className="flex items-center justify-between gap-1.5 mb-1.5">
                        <div className="flex flex-wrap items-center gap-1.5 min-w-0">
                          <span
                            className="px-2.5 py-0.5 rounded-full text-xs font-bold border"
                            style={{
                              backgroundColor: `${DOMAIN_META[selectedNode?.domain]?.color || '#6366f1'}1f`,
                              color: DOMAIN_META[selectedNode?.domain]?.color || '#6366f1',
                              borderColor: `${DOMAIN_META[selectedNode?.domain]?.color || '#6366f1'}44`,
                            }}
                          >
                            {selectedNode?.domain}
                          </span>
                          <span className="px-2.5 py-0.5 rounded-full text-xs font-mono bg-sky-500/15 text-sky-700 dark:text-sky-300 border border-sky-500/30">
                            {selectedNode?.difficulty}
                          </span>
                        </div>
                        <button
                          type="button"
                          onClick={handleToggleInspector}
                          title="收起透视舱"
                          className="hidden lg:inline-flex p-1.5 rounded-lg text-content-muted hover:text-content-primary hover:bg-surface-muted transition shrink-0"
                        >
                          <PanelRightClose className="w-4 h-4" />
                        </button>
                      </div>
                      <h2 className="text-xl sm:text-2xl font-black text-content-primary tracking-tight truncate">
                        {selectedNode?.name}
                      </h2>
                    </div>

                    {/* 掌握状态三档切换 */}
                    <div className="grid grid-cols-3 gap-2">
                      {(
                        [
                          {
                            id: 'locked',
                            label: '待学习',
                            Icon: Lock,
                            activeCls:
                              'bg-brand-primary text-content-inverse border-transparent shadow-sm dark:bg-slate-700/80 dark:border-slate-400',
                          },
                          {
                            id: 'learning',
                            label: '攻克中',
                            Icon: Flame,
                            activeCls:
                              'bg-amber-500/20 text-amber-800 dark:text-[#D4AD72] border-[#D4AD72] shadow-xs',
                          },
                          {
                            id: 'mastered',
                            label: '已掌握',
                            Icon: CheckCircle2,
                            activeCls:
                              'bg-emerald-500/20 text-emerald-700 dark:text-emerald-300 border-emerald-500 shadow-xs',
                          },
                        ] as const
                      ).map((item) => {
                        const StatusIcon = item.Icon;
                        return (
                          <button
                            key={item.id}
                            type="button"
                            onClick={() =>
                              selectedNode && handleSetMastery(selectedNode.id, item.id)
                            }
                            className={`py-2 px-2 rounded-xl text-[13px] font-bold border transition-all flex items-center justify-center gap-1.5 ${
                              currentMastery === item.id
                                ? item.activeCls
                                : 'bg-surface-muted/75 dark:bg-slate-900/60 text-content-secondary dark:text-slate-400 border-line-subtle dark:border-white/10 hover:text-content-primary'
                            }`}
                          >
                            <StatusIcon className="w-3.5 h-3.5 shrink-0" />
                            <span>{item.label}</span>
                          </button>
                        );
                      })}
                    </div>

                    {/* 精炼模块概述 */}
                    <div
                      title={selectedNode?.summary}
                      className="p-3.5 rounded-xl bg-[#FAF7F0]/90 dark:bg-slate-950/65 border border-[#D4AD72]/40 dark:border-indigo-500/25 relative overflow-hidden"
                    >
                      <div className="absolute top-0 left-0 w-1 h-full bg-[#D4AD72]" />
                      <p className="text-[13.5px] text-content-secondary leading-relaxed pl-2 line-clamp-3">
                        {selectedNode?.summary}
                      </p>
                    </div>

                    {/* 内嵌 IT 演进微缩实验室（点击原地切换至 IT 发展 120 弹出拆解台！） */}
                    {(() => {
                      const linkedAtlas = getLinkedAtlasMilestoneForGraphNode(
                        selectedNode?.id,
                        selectedNode?.name
                      );
                      if (!linkedAtlas) return null;
                      const linkedSpec = getMilestoneSpec(linkedAtlas);
                      return (
                        <button
                          type="button"
                          onClick={() =>
                            handleJumpToAtlas(linkedAtlas.domain, linkedAtlas.id)
                          }
                          className="w-full text-left group block rounded-xl p-3.5 bg-surface-muted/70 dark:bg-slate-950/65 border border-line-subtle hover:border-[#D4AD72]/60 transition-all"
                        >
                          <div className="flex items-center justify-between gap-2 mb-2">
                            <div className="flex items-center gap-2 min-w-0">
                              <span className="px-2 py-0.5 rounded bg-[#D4AD72]/20 text-[#9A7234] dark:text-[#E8CA96] text-[11.5px] font-mono font-bold shrink-0">
                                {linkedSpec.tag}
                              </span>
                              <span className="text-[13.5px] font-bold text-content-primary truncate">
                                {linkedAtlas.shortName}
                              </span>
                            </div>
                            <span className="text-xs font-semibold text-brand-primary dark:text-[#D4AD72] group-hover:underline shrink-0">
                              单步拆解 →
                            </span>
                          </div>
                          <div className="h-[88px] w-full rounded-lg bg-white dark:bg-[#0D1424] border border-black/[0.06] dark:border-white/[0.08] overflow-hidden p-1.5">
                            <AtlasCardLabTile
                              sim={linkedSpec.sim}
                              accent={DOMAIN_META[selectedNode?.domain]?.color || '#D4AD72'}
                              phaseOffset={0.3}
                              isDark={isDark}
                              className="w-full h-full"
                            />
                          </div>
                        </button>
                      );
                    })()}

                    {/* 星图闯关联动进度（基于真实 /api/star-challenges） */}
                    {selectedChallengeStats && (
                      <div className="rounded-xl p-3 bg-emerald-500/[0.06] dark:bg-emerald-500/[0.08] border border-emerald-500/25">
                        <div className="flex items-center justify-between gap-2 mb-1.5">
                          <span className="inline-flex items-center gap-1.5 text-xs font-bold text-emerald-700 dark:text-emerald-300">
                            <Trophy className="w-3.5 h-3.5 shrink-0" />
                            <span>星图闯关联动</span>
                          </span>
                          <span className="text-xs font-mono font-bold text-content-primary">
                            已通过 {selectedChallengeStats.passed} / {selectedChallengeStats.total} 关
                          </span>
                        </div>
                        <div className="h-1.5 w-full rounded-full bg-black/10 dark:bg-white/10 overflow-hidden mb-2">
                          <div
                            className="h-full rounded-full bg-emerald-500 transition-all"
                            style={{ width: `${selectedChallengeStats.pct}%` }}
                          />
                        </div>
                        <div className="flex items-center justify-between text-[11.5px] text-content-muted">
                          <span>完成率 {selectedChallengeStats.pct}%</span>
                          <Link
                            href="/challenges"
                            className="font-semibold text-emerald-700 dark:text-emerald-300 hover:underline inline-flex items-center gap-0.5"
                          >
                            <span>前往闯关</span>
                            <ArrowRight className="w-3 h-3" />
                          </Link>
                        </div>
                      </div>
                    )}

                    {/* 核心章节紧凑标签胶囊（无内嵌垂直滚动条，一屏直接总览） */}
                    {selectedNode?.keyPoints && selectedNode.keyPoints.length > 0 && (
                      <div className="space-y-2">
                        <div className="text-[13px] font-bold text-content-primary flex items-center justify-between">
                          <span className="inline-flex items-center gap-1.5">
                            <Layers className="w-4 h-4 text-[#D4AD72]" />
                            <span>核心考点</span>
                          </span>
                          <span className="text-xs font-mono text-content-muted">
                            {selectedNode.keyPoints.length} 节
                          </span>
                        </div>
                        <div className="flex flex-wrap gap-1.5">
                          {selectedNode.keyPoints.slice(0, 10).map((pt, idx) => (
                            <span
                              key={idx}
                              title={pt}
                              className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg bg-surface-muted/75 dark:bg-white/[0.05] border border-line-subtle dark:border-white/10 text-[13px] text-content-primary max-w-full"
                            >
                              <span className="font-mono text-[11px] font-bold text-brand-primary dark:text-[#D4AD72] shrink-0">
                                {String(idx + 1).padStart(2, '0')}
                              </span>
                              <span className="truncate max-w-[175px]">{pt}</span>
                            </span>
                          ))}
                        </div>
                      </div>
                    )}

                    {/* 前置 / 进阶学习依赖 */}
                    <div className="grid grid-cols-2 gap-2.5 text-xs">
                      <button
                        type="button"
                        onClick={() =>
                          handleSelectNodeByName(
                            selectedNode?.prerequisites?.[0] || ''
                          )
                        }
                        className="p-3 rounded-xl bg-surface-muted/75 dark:bg-slate-950/65 border border-line-subtle dark:border-white/10 text-left hover:border-brand-primary/45 dark:hover:border-indigo-400/40 transition-all group"
                      >
                        <div className="text-xs text-content-muted mb-1 flex items-center gap-1">
                          <ArrowLeft className="w-3 h-3" />
                          <span>前置</span>
                        </div>
                        <div className="font-semibold text-[13.5px] text-content-primary truncate group-hover:text-brand-primary dark:group-hover:text-sky-300 transition-colors">
                          {selectedNode?.prerequisites?.[0] || '直接入门'}
                        </div>
                      </button>

                      <button
                        type="button"
                        onClick={() =>
                          handleSelectNodeByName(selectedNode?.nextSteps?.[0] || '')
                        }
                        className="p-3 rounded-xl bg-surface-muted/75 dark:bg-slate-950/65 border border-line-subtle dark:border-white/10 text-left hover:border-brand-primary/45 dark:hover:border-indigo-400/40 transition-all group"
                      >
                        <div className="text-xs text-content-muted mb-1 flex items-center gap-1">
                          <span>进阶</span>
                          <ArrowRight className="w-3 h-3" />
                        </div>
                        <div className="font-semibold text-[13.5px] text-brand-primary dark:text-sky-300 truncate group-hover:opacity-90 transition-colors">
                          {selectedNode?.nextSteps?.[0] || '项目实战'}
                        </div>
                      </button>
                    </div>
                  </div>

                  {/* 底部固定行动按钮 */}
                  <div className="pt-2.5 border-t border-black/10 dark:border-white/10 space-y-2 shrink-0">
                    <Link
                      href={selectedNode?.href || '/study'}
                      className="w-full py-2.5 px-4 rounded-xl font-bold text-sm text-[#0E1116] bg-[#D4AD72] hover:bg-[#e0bd86] active:scale-[0.99] transition-all shadow-sm flex items-center justify-center gap-2"
                    >
                      <BookOpen className="w-4 h-4 shrink-0" />
                      <span className="truncate">进入《{selectedNode?.name}》课程</span>
                    </Link>

                    <div className="grid grid-cols-2 gap-2">
                      <Link
                        href="/code/editor"
                        className="py-2 px-3 rounded-xl font-bold text-[13px] text-emerald-700 dark:text-emerald-200 bg-emerald-500/15 hover:bg-emerald-500/25 border border-emerald-500/35 transition-all flex items-center justify-center gap-1.5 active:scale-[0.98]"
                      >
                        <Code2 className="w-3.5 h-3.5 shrink-0" />
                        <span>代码工坊</span>
                      </Link>

                      <button
                        type="button"
                        onClick={() => selectedNode && handleAskHeju(selectedNode)}
                        className="py-2 px-3 rounded-xl font-bold text-[13px] text-[#9A7234] dark:text-[#D4AD72] bg-[#D4AD72]/15 hover:bg-[#D4AD72]/25 border border-[#D4AD72]/35 transition-all flex items-center justify-center gap-1.5 active:scale-[0.98]"
                      >
                        <Sparkles className="w-3.5 h-3.5 shrink-0" />
                        <span>召唤禾硙</span>
                      </button>
                    </div>
                  </div>
                </div>
              </div>
            )}
          </div>
        )}
      </div>
      <SiteFooter className="shrink-0 !py-1.5 !mt-0 bg-transparent text-[11px]" />
    </div>
  );
}

