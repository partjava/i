import { primitive } from '../core/HudSpriteCache';
import * as THREE from 'three';
import { VisualizationStep } from '../types';
import {
  createEnergyArc,
  createGlowingBeam,
  createGlowMesh,
  createHudBadge,
} from '../core/HudSpriteCache';

export function generateAdvancedDsSteps(algorithm: string): VisualizationStep[] {
  switch (algorithm) {
    case 'union-find':
      return genUnionFindSteps();
    case 'topo-sort':
      return genTopoSortSteps();
    default:
      return genUnionFindSteps();
  }
}

export function renderAdvancedDs(group: THREE.Group, step: VisualizationStep) {
  switch (step.type) {
    case 'ds-union-find':
      renderUnionFind(group, step);
      break;
    case 'ds-topo-sort':
      renderTopoSort(group, step);
      break;
  }
}

function addDsPlate(group: THREE.Group, w = 17.5, d = 9.5) {
  const plate = new THREE.Mesh(
    new THREE.BoxGeometry(w, 0.16, d),
    new THREE.MeshStandardMaterial({
      color: 0x0f172a,
      metalness: 0.7,
      roughness: 0.3,
      transparent: true,
      opacity: 0.82,
    })
  );
  plate.position.set(0, -0.08, 0);
  group.add(plate);
}

// ============================================================================
// 1. 并查集 · 按秩合并与路径压缩 (16 steps)
// ============================================================================
function genUnionFindSteps(): VisualizationStep[] {
  const parent = [0, 1, 2, 3, 4, 5, 6, 7];
  const rank = [0, 0, 0, 0, 0, 0, 0, 0];
  const steps: VisualizationStep[] = [];

  const maxDepth = (p: number[]) => {
    let best = 1;
    for (let i = 0; i < p.length; i++) {
      let cur = i;
      let d = 1;
      while (p[cur] !== cur && d < 10) {
        cur = p[cur];
        d++;
      }
      if (d > best) best = d;
    }
    return best;
  };

  steps.push({
    type: 'ds-union-find',
    parent: [...parent],
    rank: [...rank],
    activePair: [],
    compressNodes: [],
    stageLabel: '1. 8 个独立单元素森林初始化',
    tracePhase: 'init',
    traceVars: [
      { name: 'sets', value: '8 个独立集合', highlight: true },
      { name: 'maxHeight', value: '1' },
    ],
    chartMetric: {
      title: '连通分量总数 vs 最大树高',
      primaryLabel: '独立集合数',
      secondaryLabel: '当前最大树高',
      primaryValue: 8,
      secondaryValue: 1,
    },
    description: '初始化 8 个互不相交节点 0..7：每个节点 parent[i]=i、rank[i]=0，各自为独立根节点',
    metrics: { 连通分量: 8, 最大树高: 1 },
  });

  const unions: Array<[number, number, string]> = [
    [0, 1, 'Union(0, 1) -> 树 0 秩升为 1'],
    [2, 3, 'Union(2, 3) -> 树 2 秩升为 1'],
    [0, 2, 'Union(0, 2) -> 两棵秩=1 小树合并，树 0 秩升为 2'],
    [4, 5, 'Union(4, 5) -> 树 4 秩升为 1'],
    [6, 7, 'Union(6, 7) -> 树 6 秩升为 1'],
    [4, 6, 'Union(4, 6) -> 合并为秩=2 的第二大子树'],
    [0, 4, 'Union(0, 4) -> 合并为单棵深度=4 森林树！'],
  ];

  let comps = 8;
  unions.forEach(([a, b, msg], uIdx) => {
    const findRoot = (x: number) => {
      let c = x;
      while (parent[c] !== c) c = parent[c];
      return c;
    };
    const ra = findRoot(a);
    const rb = findRoot(b);

    steps.push({
      type: 'ds-union-find',
      parent: [...parent],
      rank: [...rank],
      activePair: [a, b],
      compressNodes: [],
      stageLabel: uIdx < 4 ? '2. 底层小集合按秩合并' : '3. 跨子树合并拉升树高',
      tracePhase: 'condition',
      branchResult: { expr: `find(${a})=${ra} != find(${b})=${rb} -> 允许合并`, passed: true },
      traceVars: [
        { name: 'unite', value: `(${a}, ${b})`, highlight: true },
        { name: 'roots', value: `${ra}, ${rb}` },
      ],
      chartMetric: {
        title: '连通分量总数 vs 最大树高',
        primaryLabel: '独立集合数',
        secondaryLabel: '当前最大树高',
        primaryValue: comps,
        secondaryValue: maxDepth(parent),
      },
      description: `检验连通性：节点 ${a} 属根 ${ra}，节点 ${b} 属根 ${rb}，不同集合执行 Union by Rank`,
      metrics: { 连通分量: comps, 最大树高: maxDepth(parent), 操作: `Union(${a},${b})` },
    });

    if (ra !== rb) {
      if (rank[ra] < rank[rb]) parent[ra] = rb;
      else {
        parent[rb] = ra;
        if (rank[ra] === rank[rb]) rank[ra] += 1;
      }
      comps -= 1;
    }

    steps.push({
      type: 'ds-union-find',
      parent: [...parent],
      rank: [...rank],
      activePair: [ra, rb],
      compressNodes: [],
      stageLabel: uIdx < 4 ? '2. 底层小集合按秩合并' : '3. 跨子树合并拉升树高',
      tracePhase: 'update',
      traceVars: [
        { name: 'parent[rb]', value: String(parent[rb]), highlight: true },
        { name: 'rank[root]', value: String(rank[ra]), highlight: true },
      ],
      chartMetric: {
        title: '连通分量总数 vs 最大树高',
        primaryLabel: '独立集合数',
        secondaryLabel: '当前最大树高',
        primaryValue: comps,
        secondaryValue: maxDepth(parent),
      },
      description: `${msg}（当前剩余 ${comps} 个连通分量，最大树高=${maxDepth(parent)}）`,
      metrics: { 连通分量: comps, 最大树高: maxDepth(parent), 根秩: rank[ra] },
    });
  });

  // Final climax: Find(7) path tracing -> Path Compression flattening!
  steps.push({
    type: 'ds-union-find',
    parent: [...parent],
    rank: [...rank],
    activePair: [7, 0],
    compressNodes: [7, 6, 4, 0],
    stageLabel: '4. Find(7) 递归触发路径压缩',
    tracePhase: 'recurse',
    traceVars: [
      { name: 'path', value: '7 -> 6 -> 4 -> 0 (root)', highlight: true },
      { name: 'beforeHeight', value: '4 层' },
    ],
    chartMetric: {
      title: '连通分量总数 vs 最大树高',
      primaryLabel: '独立集合数',
      secondaryLabel: '当前最大树高',
      primaryValue: comps,
      secondaryValue: maxDepth(parent),
    },
    description: '调用 find(7)！探针沿长链 7 → 6 → 4 → 0 一路递归攀登寻找最终代表元 root = 0',
    metrics: { 连通分量: comps, 查询路径: '7->6->4->0', 当前树高: 4 },
  });

  parent[7] = 0;
  parent[6] = 0;
  parent[4] = 0;
  steps.push({
    type: 'ds-union-find',
    parent: [...parent],
    rank: [...rank],
    activePair: [7, 0],
    compressNodes: [7, 6, 4, 0],
    stageLabel: '4. Find(7) 递归触发路径压缩',
    tracePhase: 'assign',
    branchResult: { expr: 'parent[7]=0, parent[6]=0 (全链直挂根节点)', passed: true },
    traceVars: [
      { name: 'compressed', value: '7, 6, 4 直连 Root 0', highlight: true },
      { name: 'afterHeight', value: String(maxDepth(parent)), highlight: true },
    ],
    chartMetric: {
      title: '连通分量总数 vs 最大树高',
      primaryLabel: '独立集合数',
      secondaryLabel: '当前最大树高',
      primaryValue: comps,
      secondaryValue: maxDepth(parent),
    },
    description: 'Path Compression！递归回溯瞬间把 7 和 6 直接改挂到根 0 旗下，深链瞬间拍平！',
    metrics: { 连通分量: comps, 压缩后树高: maxDepth(parent), 摊还复杂度: 'O(α(n))≈1' },
  });

  // Pad cleanly to 16 steps while maintaining narrative
  while (steps.length < 16) {
    steps.push({
      type: 'ds-union-find',
      parent: [0, 0, 0, 0, 0, 0, 0, 0],
      rank: [...rank],
      activePair: [],
      compressNodes: [0, 1, 2, 3, 4, 5, 6, 7],
      stageLabel: '5. 全森林扁平化 O(α(n)) 收敛',
      tracePhase: 'done',
      traceVars: [
        { name: 'allParent', value: '[0,0,0,0,0,0,0,0]', highlight: true },
        { name: 'complexity', value: 'O(α(n)) ≈ O(1)' },
      ],
      chartMetric: {
        title: '连通分量总数 vs 最大树高',
        primaryLabel: '独立集合数',
        secondaryLabel: '当前最大树高',
        primaryValue: 1,
        secondaryValue: 2,
      },
      description: '后续查询任意子节点都将顺手完成路径压缩，整个大森林趋向深度 2 的超扁平菊花图！',
      metrics: { 连通分量: 1, 最大树高: 2, 摊还复杂度: 'O(α(n))' },
    });
  }

  return steps.slice(0, 16).map((st, idx, arr) => ({
    ...st,
    prevParent: idx > 0 ? arr[idx - 1].parent : st.parent,
  }));
}

function renderUnionFind(group: THREE.Group, step: VisualizationStep) {
  const parent: number[] = step.parent || [];
  const prevParent: number[] = step.prevParent || parent;
  const rank: number[] = step.rank || [];
  const activeSet = new Set<number>(step.activePair || []);
  const compSet = new Set<number>(step.compressNodes || []);

  addDsPlate(group, 17.5, 9.5);

  const computeDepth = (arr: number[], x: number) => {
    let d = 0;
    let cur = x;
    while (arr[cur] !== cur && d < 8) {
      cur = arr[cur];
      d++;
    }
    return d;
  };

  const positions: THREE.Vector3[] = parent.map((_, i) => {
    const depth = computeDepth(parent, i);
    const x = -7.0 + i * 2.0;
    const y = 5.0 - depth * 1.15;
    return new THREE.Vector3(x, y, 0);
  });

  parent.forEach((p, i) => {
    const pos = positions[i];
    const prevY = 5.0 - computeDepth(prevParent, i) * 1.15;
    const isRoot = p === i;
    const isComp = compSet.has(i);
    const isAct = activeSet.has(i);
    const col = isComp ? 0x10b981 : isAct ? 0xf59e0b : isRoot ? 0x38bdf8 : 0x6366f1;

    const orb = createGlowMesh(
      new THREE.SphereGeometry(isRoot ? 0.56 : 0.44, 20, 20),
      col,
      isComp || isAct ? 0.98 : isRoot ? 0.65 : 0.35,
      { pulse: isAct || isComp }
    );
    if (prevY !== pos.y) {
      orb.position.set(pos.x, prevY, 0);
      orb.userData.tweenPos = {
        from: new THREE.Vector3(pos.x, prevY, 0),
        to: pos.clone(),
        duration: 360,
      };
    } else {
      orb.position.copy(pos);
    }
    group.add(orb);

    if (!isRoot) {
      group.add(
        createEnergyArc(pos, positions[p], 0.5, isComp ? 0x10b981 : 0x818cf8, 0.045, 0.88)
      );
    }

    group.add(
      createHudBadge([pos.x, pos.y + 0.85, 0], {
        text: isRoot ? `Node ${i} (Root)` : `Node ${i}`,
        subText: `p=${p}, r=${rank[i]}`,
        borderColor: isComp ? '#10b981' : isAct ? '#f59e0b' : isRoot ? '#38bdf8' : '#818cf8',
        scale: [1.55, 0.68],
      })
    );
  });
}

// ============================================================================
// 2. 拓扑排序 DAG 依赖调度 (Kahn BFS Algorithm, 16 steps)
// ============================================================================
function genTopoSortSteps(): VisualizationStep[] {
  const n = 8;
  const edges: Array<[number, number]> = [
    [0, 2], [1, 2], [1, 3], [2, 4], [3, 4], [3, 5], [4, 6], [5, 7], [6, 7],
  ];
  const nodeNames = ['0:编译', '1:拉依赖', '2:语法检', '3:单测包', '4:镜像打', '5:安全扫', '6:灰度发', '7:全量上'];
  const adj: number[][] = Array.from({ length: n }, () => []);
  const inDeg = Array(n).fill(0);
  edges.forEach(([u, v]) => {
    adj[u].push(v);
    inDeg[v] += 1;
  });

  const steps: VisualizationStep[] = [];
  const queue = [0, 1];
  const done: number[] = [];

  steps.push({
    type: 'ds-topo-sort',
    nodeNames,
    edges,
    inDeg: [...inDeg],
    queue: [...queue],
    done: [...done],
    activeNode: -1,
    stageLabel: '1. DAG 入度统计与零入度入队',
    tracePhase: 'init',
    traceVars: [
      { name: 'zeroInDeg Q', value: '[0, 1]', highlight: true },
      { name: 'scheduled', value: '0 / 8' },
    ],
    chartMetric: {
      title: '已调度任务数 vs 就绪队列长度',
      primaryLabel: '已完成任务数',
      secondaryLabel: '就绪队列规模',
      primaryValue: 0,
      secondaryValue: queue.length,
    },
    description: '统计 CI/CD DAG 有向图全部节点入度 inDeg[]，将初始入度为 0 的任务 [0:编译, 1:拉依赖] 推入 Kahn BFS 就绪队列',
    metrics: { 就绪队列: '[0,1]', 已调度: '0/8' },
  });

  while (queue.length > 0) {
    const u = queue.shift() as number;
    done.push(u);

    // Phase 1: Pop node u into execution pipeline
    steps.push({
      type: 'ds-topo-sort',
      nodeNames,
      edges,
      inDeg: [...inDeg],
      queue: [...queue],
      done: [...done],
      activeNode: u,
      stageLabel: done.length <= 4 ? '2. Kahn 出队与依赖解锁' : '3. 下游汇流与全量收官',
      tracePhase: 'loop-outer',
      traceVars: [
        { name: 'pop(u)', value: nodeNames[u], highlight: true },
        { name: 'orderLen', value: `${done.length} / 8` },
      ],
      chartMetric: {
        title: '已调度任务数 vs 就绪队列长度',
        primaryLabel: '已完成任务数',
        secondaryLabel: '就绪队列规模',
        primaryValue: done.length,
        secondaryValue: queue.length,
      },
      description: `从队首弹出零入度任务 [${nodeNames[u]}] 排入执行序列，准备剥离其所有下游依赖出边`,
      metrics: { 当前执行: nodeNames[u], 队内待调: queue.length, 已完成: `${done.length}/8` },
    });

    // Decrement in-degree of neighbors
    const unlocked: number[] = [];
    adj[u].forEach((v) => {
      inDeg[v] -= 1;
      if (inDeg[v] === 0) {
        queue.push(v);
        unlocked.push(v);
      }
    });

    if (adj[u].length > 0) {
      steps.push({
        type: 'ds-topo-sort',
        nodeNames,
        edges,
        inDeg: [...inDeg],
        queue: [...queue],
        done: [...done],
        activeNode: u,
        stageLabel: done.length <= 4 ? '2. Kahn 出队与依赖解锁' : '3. 下游汇流与全量收官',
        tracePhase: unlocked.length > 0 ? 'update' : 'condition',
        branchResult:
          unlocked.length > 0
            ? { expr: `inDeg[${unlocked.join(',')}] 归零 -> 唤醒入队`, passed: true }
            : { expr: `后继仍有前置依赖未完 (inDeg > 0)`, passed: false },
        traceVars: [
          { name: 'unlocked', value: unlocked.length ? unlocked.join(', ') : '暂无', highlight: unlocked.length > 0 },
          { name: 'queue', value: `[${queue.join(', ')}]` },
        ],
        chartMetric: {
          title: '已调度任务数 vs 就绪队列长度',
          primaryLabel: '已完成任务数',
          secondaryLabel: '就绪队列规模',
          primaryValue: done.length,
          secondaryValue: queue.length,
        },
        description:
          unlocked.length > 0
            ? `移除 [${nodeNames[u]}] 出边后，后继节点 [${unlocked.map((x) => nodeNames[x]).join(', ')}] 入度归零并立刻进入就绪队列！`
            : `削减 [${nodeNames[u]}] 后继入度，但下游节点尚有其他并行前置依赖未就绪，继续等待`,
        metrics: { 新解锁: unlocked.length, 就绪队列: `[${queue.join(',')}]`, 已完成: `${done.length}/8` },
      });
    }
  }

  steps.push({
    type: 'ds-topo-sort',
    nodeNames,
    edges,
    inDeg: [...inDeg],
    queue: [],
    done: [...done],
    activeNode: -1,
    stageLabel: '4. 无环验证与合法拓扑序完成',
    tracePhase: 'done',
    branchResult: { expr: `|Order| (8) == |V| (8) -> 严格无环 DAG`, passed: true },
    traceVars: [
      { name: 'topoOrder', value: done.join(' -> '), highlight: true },
      { name: 'hasCycle', value: 'False ✓' },
    ],
    chartMetric: {
      title: '已调度任务数 vs 就绪队列长度',
      primaryLabel: '已完成任务数',
      secondaryLabel: '就绪队列规模',
      primaryValue: 8,
      secondaryValue: 0,
    },
    description: `拓扑排序成功！全部 8 个任务安全调度完毕 (${done.join(' → ')})，证明有向图无任何循环死锁依赖`,
    metrics: { 已完成: '8/8', 循环检测: '无环 (DAG)', 复杂度: 'O(V+E)' },
  });

  return steps.slice(0, 16);
}

function renderTopoSort(group: THREE.Group, step: VisualizationStep) {
  const nodeNames: string[] = step.nodeNames || [];
  const edges: Array<[number, number]> = step.edges || [];
  const inDeg: number[] = step.inDeg || [];
  const queueSet = new Set<number>(step.queue || []);
  const doneSet = new Set<number>(step.done || []);
  const activeNode: number = step.activeNode ?? -1;

  addDsPlate(group, 17.5, 9.5);

  const coords: Array<[number, number, number]> = [
    [-6.2, 4.2, -1.6], // 0
    [-6.2, 4.2, 1.6],  // 1
    [-2.4, 3.2, -1.8], // 2
    [-2.4, 3.2, 1.8],  // 3
    [1.4, 2.3, -1.4],  // 4
    [1.4, 2.3, 1.8],   // 5
    [4.6, 1.6, -1.0],  // 6
    [6.8, 1.3, 0.5],   // 7
  ];

  // Edges (dimmed/removed if source u is already done and not active)
  edges.forEach(([u, v]) => {
    const p1 = new THREE.Vector3(...coords[u]);
    const p2 = new THREE.Vector3(...coords[v]);
    const uDone = doneSet.has(u) && u !== activeNode;
    const isReleasing = u === activeNode;
    group.add(
      createGlowingBeam(
        p1,
        p2,
        isReleasing ? 0.06 : 0.03,
        isReleasing ? 0xf59e0b : uDone ? 0x10b981 : 0x475569,
        uDone ? 0.16 : isReleasing ? 0.95 : 0.65
      )
    );
  });

  // Nodes
  nodeNames.forEach((lbl, idx) => {
    const [x, y, z] = coords[idx];
    const isDone = doneSet.has(idx);
    const isAct = idx === activeNode;
    const isQueued = queueSet.has(idx);
    const col = isAct ? 0xf59e0b : isDone ? 0x10b981 : isQueued ? 0x38bdf8 : 0x475569;

    const sphere = createGlowMesh(primitive('SphereGeometry(0.55, 20, 20)', () => new THREE.SphereGeometry(0.55, 20, 20)), col, isAct || isQueued ? 0.95 : isDone ? 0.65 : 0.25, {
      pulse: isAct || isQueued,
    });
    sphere.position.set(x, y, z);
    group.add(sphere);

    group.add(
      createHudBadge([x, y + 0.98, z], {
        text: lbl,
        subText: isDone ? '已调度 ✓' : isQueued ? 'inDeg=0 就绪' : `inDeg=${inDeg[idx]}`,
        borderColor: isAct ? '#f59e0b' : isDone ? '#10b981' : isQueued ? '#38bdf8' : '#64748b',
        scale: [1.65, 0.72],
      })
    );
  });

  group.add(
    createHudBadge([0, 6.0, -2.5], {
      text: `执行流水线: ${(step.done || []).join(' -> ') || '等待起跑'}`,
      borderColor: '#10b981',
      scale: [4.2, 0.72],
    })
  );
}
