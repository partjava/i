import { primitive } from '../core/HudSpriteCache';
import * as THREE from 'three';
import { VisualizationStep } from '../types';
import {
  createEnergyArc,
  createGlowingBeam,
  createGlowMesh,
  createHudBadge,
} from '../core/HudSpriteCache';

export function generateAdvancedSearchSteps(algorithm: string): VisualizationStep[] {
  switch (algorithm) {
    case 'skiplist':
      return genSkipListSteps();
    case 'hash-table':
      return genHashTableSteps();
    case 'kmp':
      return genKmpSteps();
    default:
      return genSkipListSteps();
  }
}

export function renderAdvancedSearch(group: THREE.Group, step: VisualizationStep) {
  switch (step.type) {
    case 'search-skiplist':
      renderSkipList(group, step);
      break;
    case 'search-hashtable':
      renderHashTable(group, step);
      break;
    case 'search-kmp':
      renderKmp(group, step);
      break;
  }
}

function addSearchBase(group: THREE.Group, w = 17.5, d = 9.0) {
  const plate = new THREE.Mesh(
    new THREE.BoxGeometry(w, 0.16, d),
    new THREE.MeshStandardMaterial({
      color: 0x0f172a,
      metalness: 0.72,
      roughness: 0.3,
      transparent: true,
      opacity: 0.82,
    })
  );
  plate.position.set(0, -0.08, 0);
  group.add(plate);
}

// ============================================================================
// 1. 跳表 (SkipList 4-Level Express Index Tower, 16 steps)
// ============================================================================
function genSkipListSteps(): VisualizationStep[] {
  // Ordered nodes with random heights: -INF(4), 5(2), 12(3), 19(1), 25(4), 31(1), 37(2), 45(3), 52(1)
  const nodes = [
    { val: -999, label: 'HEAD', height: 4 },
    { val: 5, label: '5', height: 2 },
    { val: 12, label: '12', height: 3 },
    { val: 19, label: '19', height: 1 },
    { val: 25, label: '25', height: 4 },
    { val: 31, label: '31', height: 1 },
    { val: 37, label: '37', height: 2 },
    { val: 45, label: '45', height: 3 },
    { val: 52, label: '52', height: 1 },
  ];
  const target = 37;

  const trajectory: Array<{
    nodeIdx: number;
    level: number;
    action: string;
    stageLabel: string;
    phase: VisualizationStep['tracePhase'];
    branch?: VisualizationStep['branchResult'];
    desc: string;
  }> = [
    { nodeIdx: 0, level: 3, action: 'init', stageLabel: '1. L3 顶层快车道起跳', phase: 'init', desc: '初始化 4 层跳表索引 (Redis ZSet 核心)：从最高层 L3 的 HEAD 哨兵出发搜索 target = 37' },
    { nodeIdx: 0, level: 3, action: 'probe', stageLabel: '1. L3 顶层快车道起跳', phase: 'loop-outer', desc: '检查 L3 右侧后继节点值为 25 < 37，触发 Express 高速跨步跳跃' },
    { nodeIdx: 4, level: 3, action: 'jump', stageLabel: '1. L3 顶层快车道起跳', phase: 'forward', branch: { expr: 'forward[3].val (25) < 37', passed: true }, desc: '一步越过 [5, 12, 19]，直接空降 L3 节点 25！省去 3 次底层遍历' },
    { nodeIdx: 4, level: 3, action: 'check', stageLabel: '2. 遇大落层 Drop (L3 -> L2)', phase: 'condition', branch: { expr: 'forward[3] == null -> 无法继续右移', passed: false }, desc: 'L3 上 25 右侧已到达终点 NULL，准备向下降落到 L2 层' },
    { nodeIdx: 4, level: 2, action: 'drop', stageLabel: '2. 遇大落层 Drop (L3 -> L2)', phase: 'loop-outer', desc: '指针从 (25, L3) 垂直下降至 (25, L2)，探测 L2 右侧后继节点 45' },
    { nodeIdx: 4, level: 2, action: 'check', stageLabel: '2. 遇大落层 Drop (L3 -> L2)', phase: 'condition', branch: { expr: 'forward[2].val (45) < 37', passed: false }, desc: 'L2 后继节点 45 > target(37)！不可向右跨过，必须继续向下降层' },
    { nodeIdx: 4, level: 1, action: 'drop', stageLabel: '3. L1 中层精确高速逼近', phase: 'loop-outer', desc: '指针下沉至 (25, L1)，探测 L1 后继节点为 37' },
    { nodeIdx: 4, level: 1, action: 'probe', stageLabel: '3. L1 中层精确高速逼近', phase: 'condition', branch: { expr: 'forward[1].val (37) <= 37', passed: true }, desc: 'L1 后继值恰好等于 37！触发向右跨跃直奔目标节点' },
    { nodeIdx: 6, level: 1, action: 'jump', stageLabel: '3. L1 中层精确高速逼近', phase: 'forward', desc: '从节点 25 跨过 31，在 L1 层直达节点 37' },
    { nodeIdx: 6, level: 1, action: 'check', stageLabel: '4. 落至 L0 校验命中', phase: 'condition', desc: '探测 (37, L1) 后继为 45 > 37，按标准模板继续下沉至底链表 L0 收尾' },
    { nodeIdx: 6, level: 0, action: 'drop', stageLabel: '4. 落至 L0 校验命中', phase: 'loop-outer', desc: '指针落定于数据底层 (37, L0)，准备执行最终等值验证' },
    { nodeIdx: 6, level: 0, action: 'hit', stageLabel: '4. 落至 L0 校验命中', phase: 'done', branch: { expr: 'cur.val (37) == target (37) -> 命中!', passed: true }, desc: '命中目标 37！仅经历 5 次指针跃迁，复杂度 O(log n) 媲美红黑树而无任何旋转代价' },
    { nodeIdx: 6, level: 0, action: 'hit', stageLabel: '5. 有序区间范围拓展', phase: 'done', desc: 'Redis ZRANGEBYSCORE 应用：锁定 37 后可直接沿 L0 底层链表向右 O(k) 扫出 [37..52] 全部元素' },
    { nodeIdx: 7, level: 0, action: 'scan', stageLabel: '5. 有序区间范围拓展', phase: 'done', desc: '顺 L0 链表滑向 45（范围查询零额外树遍历开销）' },
    { nodeIdx: 8, level: 0, action: 'scan', stageLabel: '5. 有序区间范围拓展', phase: 'done', desc: '顺 L0 链表滑向 52，完成 [37..52] 范围扫描' },
    { nodeIdx: 6, level: 0, action: 'done', stageLabel: '5. 有序区间范围拓展', phase: 'done', desc: '跳表 SkipList 演示完结：空间仅多约 1× 指针，带来清晰优雅的概率对数级加速' },
  ];

  return trajectory.map((tr, idx) => {
    const prev = idx > 0 ? trajectory[idx - 1] : tr;
    return {
      type: 'search-skiplist',
      nodes,
      target,
      curNodeIdx: tr.nodeIdx,
      prevNodeIdx: prev.nodeIdx,
      curLevel: tr.level,
      prevLevel: prev.level,
      action: tr.action,
    hops: idx,
    stageLabel: tr.stageLabel,
    tracePhase: tr.phase,
    branchResult: tr.branch,
    traceVars: [
      { name: 'target', value: String(target), highlight: true },
      { name: 'level', value: `L${tr.level}`, highlight: true },
      { name: 'curNode', value: nodes[tr.nodeIdx].label },
    ],
    chartMetric: {
      title: '跳表探测跳数 vs 底层顺扫跳数',
      primaryLabel: '跳表累计步',
      secondaryLabel: 'L0 原生节点序',
      primaryValue: Math.min(idx, 11),
      secondaryValue: tr.nodeIdx,
    },
    description: tr.desc,
    metrics: { 目标: target, 当前层: `L${tr.level}`, 当前节点: nodes[tr.nodeIdx].label },
    };
  });
}

function renderSkipList(group: THREE.Group, step: VisualizationStep) {
  const nodes: Array<{ val: number; label: string; height: number }> = step.nodes || [];
  const curNodeIdx: number = step.curNodeIdx ?? 0;
  const prevNodeIdx: number = step.prevNodeIdx ?? curNodeIdx;
  const curLevel: number = step.curLevel ?? 3;
  const prevLevel: number = step.prevLevel ?? curLevel;
  const action: string = step.action || 'init';

  addSearchBase(group, 17.5, 8.0);

  for (let i = 0; i < nodes.length; i++) {
    const nd = nodes[i];
    const x = -7.2 + i * 1.8;
    const isCur = i === curNodeIdx;
    const isHit = isCur && (action === 'hit' || action === 'done');

    for (let lvl = 0; lvl < nd.height; lvl++) {
      const y = 0.8 + lvl * 1.35;
      const isActiveCell = isCur && lvl === curLevel;
      const col = isHit && isActiveCell ? 0x10b981 : isActiveCell ? 0xf59e0b : lvl > 0 ? 0x38bdf8 : 0x64748b;

      const block = createGlowMesh(
        primitive('BoxGeometry(0.95, 0.56, 0.72)', () => new THREE.BoxGeometry(0.95, 0.56, 0.72)),
        col,
        isActiveCell ? 1.0 : lvl > 0 ? 0.5 : 0.25,
        { pulse: isActiveCell }
      );
      block.position.set(x, y, 0);
      group.add(block);

      // Horizontal forward pointer to next node that has level >= lvl
      for (let j = i + 1; j < nodes.length; j++) {
        if (nodes[j].height > lvl) {
          const nx = -7.2 + j * 1.8;
          group.add(
            createGlowingBeam(
              new THREE.Vector3(x + 0.48, y, 0),
              new THREE.Vector3(nx - 0.48, y, 0),
              lvl >= 2 ? 0.045 : 0.025,
              lvl >= 2 ? 0x38bdf8 : 0x64748b,
              0.72
            )
          );
          break;
        }
      }
    }

    group.add(
      createHudBadge([x, 0.25, 1.15], {
        text: nd.label,
        borderColor: isHit ? '#10b981' : isCur ? '#fbbf24' : '#475569',
        scale: [1.18, 0.56],
      })
    );
  }

  // Elevator Probe Orb
  const px = -7.2 + curNodeIdx * 1.8;
  const py = 0.8 + curLevel * 1.35 + 0.55;
  const prevPx = -7.2 + prevNodeIdx * 1.8;
  const prevPy = 0.8 + prevLevel * 1.35 + 0.55;
  const probe = createGlowMesh(
    primitive('SphereGeometry(0.32, 18, 18)', () => new THREE.SphereGeometry(0.32, 18, 18)),
    action === 'hit' || action === 'done' ? 0x10b981 : 0xfbbf24,
    1.1,
    { pulse: true }
  );
  if (prevPx !== px || prevPy !== py) {
    probe.position.set(prevPx, prevPy, 0.55);
    probe.userData.tweenPos = {
      from: new THREE.Vector3(prevPx, prevPy, 0.55),
      to: new THREE.Vector3(px, py, 0.55),
      duration: 340,
    };
  } else {
    probe.position.set(px, py, 0.55);
  }
  group.add(probe);
}

// ============================================================================
// 2. 哈希表与冲突解决 (Chaining vs Linear Probing, 16 steps)
// ============================================================================
function genHashTableSteps(): VisualizationStep[] {
  const M = 7;
  const keys = [10, 17, 24, 5, 19, 12];
  const steps: VisualizationStep[] = [];
  const slots: Array<number | null> = Array(M).fill(null);
  const chains: number[][] = Array.from({ length: M }, () => []);

  steps.push({
    type: 'search-hashtable',
    M,
    slots: [...slots],
    chains: chains.map((c) => [...c]),
    activeKey: null,
    targetBucket: -1,
    probeBucket: -1,
    collision: false,
    stageLabel: '1. 桶数组与散列函数 h(k)=k%7 初始化',
    tracePhase: 'init',
    traceVars: [
      { name: 'buckets M', value: String(M), highlight: true },
      { name: 'loadFactor α', value: '0.00' },
    ],
    chartMetric: {
      title: '负载因子 α (%) 与平均探测次数',
      primaryLabel: '负载因子 %',
      secondaryLabel: '累计冲突',
      primaryValue: 0,
      secondaryValue: 0,
    },
    description: '初始化长度 M=7 的哈希桶底座：前端展示开放寻址线性探测，后端对比拉链法挂链效果',
    metrics: { 桶数M: M, 负载因子α: '0.00', 累计冲突: 0 },
  });

  let collisions = 0;
  let inserted = 0;

  keys.forEach((key) => {
    const rawIdx = key % M;
    // Step A: Compute hash bucket
    steps.push({
      type: 'search-hashtable',
      M,
      slots: [...slots],
      chains: chains.map((c) => [...c]),
      activeKey: key,
      targetBucket: rawIdx,
      probeBucket: rawIdx,
      collision: slots[rawIdx] !== null,
      stageLabel: `插入 key=${key} -> h(${key})=${rawIdx}`,
      tracePhase: 'loop-outer',
      traceVars: [
        { name: 'key', value: String(key), highlight: true },
        { name: 'idx = k % 7', value: String(rawIdx), highlight: true },
      ],
      chartMetric: {
        title: '负载因子 α (%) 与平均探测次数',
        primaryLabel: '负载因子 %',
        secondaryLabel: '累计冲突',
        primaryValue: Math.round((inserted / M) * 100),
        secondaryValue: collisions,
      },
      description: `计算哈希值 h(${key}) = ${key} % 7 = ${rawIdx}，向桶 #${rawIdx} 发射散列定位波束`,
      metrics: { 当前Key: key, 目标桶: rawIdx, 冲突数: collisions },
    });

    let probe = rawIdx;
    if (slots[probe] !== null) {
      collisions += 1;
      steps.push({
        type: 'search-hashtable',
        M,
        slots: [...slots],
        chains: chains.map((c) => [...c]),
        activeKey: key,
        targetBucket: rawIdx,
        probeBucket: probe,
        collision: true,
        stageLabel: `冲突发生！线性探测 vs 链地址挂接`,
        tracePhase: 'condition',
        branchResult: { expr: `slots[${probe}] (${slots[probe]}) != null -> 发生碰撞`, passed: false },
        traceVars: [
          { name: 'collisionSlot', value: `#${probe} (已被 ${slots[probe]} 占用)`, highlight: true },
          { name: 'nextProbe', value: `#${(probe + 1) % M}` },
        ],
        chartMetric: {
          title: '负载因子 α (%) 与平均探测次数',
          primaryLabel: '负载因子 %',
          secondaryLabel: '累计冲突',
          primaryValue: Math.round((inserted / M) * 100),
          secondaryValue: collisions,
        },
        description: `桶 #${probe} 碰撞！线性探测沿 (idx+1)%7 寻找下一空位，而后端拉链法直接追加进桶 #${rawIdx} 链表`,
        metrics: { 冲突桶: rawIdx, 累计冲突: collisions, 策略: '线性探测/拉链' },
      });
      while (slots[probe] !== null) {
        probe = (probe + 1) % M;
      }
    }

    slots[probe] = key;
    chains[rawIdx].push(key);
    inserted += 1;
    steps.push({
      type: 'search-hashtable',
      M,
      slots: [...slots],
      chains: chains.map((c) => [...c]),
      activeKey: key,
      targetBucket: rawIdx,
      probeBucket: probe,
      collision: probe !== rawIdx,
      stageLabel: inserted === keys.length ? '稳态负载 α 对比总结' : `落位槽 #${probe} (写入完成)`,
      tracePhase: inserted === keys.length ? 'done' : 'assign',
      traceVars: [
        { name: 'placedSlot', value: `#${probe} <- ${key}`, highlight: true },
        { name: 'alpha', value: (inserted / M).toFixed(2) },
      ],
      chartMetric: {
        title: '负载因子 α (%) 与平均探测次数',
        primaryLabel: '负载因子 %',
        secondaryLabel: '累计冲突',
        primaryValue: Math.round((inserted / M) * 100),
        secondaryValue: collisions,
      },
      description: `Key=${key} 成功写入槽位 #${probe}（当前负载因子 α = ${(inserted / M).toFixed(2)}）`,
      metrics: { 写入槽: `#${probe}`, 负载因子α: (inserted / M).toFixed(2), 累计冲突: collisions },
    });
  });

  while (steps.length < 16) {
    steps.push({ ...steps[steps.length - 1], stageLabel: '稳态负载 α 对比总结', tracePhase: 'done' });
  }
  return steps.slice(0, 16);
}

function renderHashTable(group: THREE.Group, step: VisualizationStep) {
  const M: number = step.M || 7;
  const slots: Array<number | null> = step.slots || [];
  const chains: number[][] = step.chains || [];
  const targetBucket: number = step.targetBucket ?? -1;
  const probeBucket: number = step.probeBucket ?? -1;
  const collision: boolean = Boolean(step.collision);

  addSearchBase(group, 17.5, 9.6);

  // Incoming key orb
  if (step.activeKey !== null && step.activeKey !== undefined) {
    const kPos = new THREE.Vector3(0, 5.2, 2.5);
    const kOrb = createGlowMesh(
      primitive('SphereGeometry(0.55, 20, 20)', () => new THREE.SphereGeometry(0.55, 20, 20)),
      collision ? 0xf43f5e : 0xf59e0b,
      0.95,
      { pulse: true }
    );
    kOrb.position.copy(kPos);
    group.add(kOrb);
    group.add(
      createHudBadge([0, 6.2, 2.5], {
        text: `Key = ${step.activeKey}  ->  ${step.activeKey} % 7 = ${targetBucket}`,
        borderColor: collision ? '#f43f5e' : '#f59e0b',
        scale: [3.6, 0.78],
      })
    );

    if (probeBucket >= 0) {
      const bx = -6.0 + probeBucket * 2.0;
      group.add(
        createEnergyArc(
          kPos,
          new THREE.Vector3(bx, 1.5, 1.2),
          1.2,
          collision ? 0xf43f5e : 0x10b981,
          0.055,
          0.95
        )
      );
    }
  }

  for (let b = 0; b < M; b++) {
    const x = -6.0 + b * 2.0;
    const val = slots[b];
    const isProbe = b === probeBucket;
    const col = isProbe
      ? collision
        ? 0xf43f5e
        : 0x10b981
      : val !== null
      ? 0x38bdf8
      : 0x334155;

    // Front: Linear probing slot box
    const box = createGlowMesh(
      new THREE.BoxGeometry(1.35, val !== null ? 1.15 : 0.48, 1.25),
      col,
      isProbe ? 0.98 : val !== null ? 0.55 : 0.15,
      { pulse: isProbe }
    );
    box.position.set(x, (val !== null ? 1.15 : 0.48) / 2 + 0.1, 1.2);
    group.add(box);

    group.add(
      createHudBadge([x, 1.9, 1.2], {
        text: val !== null ? String(val) : '空',
        subText: `槽 #${b}`,
        borderColor: col === 0xf43f5e ? '#f43f5e' : val !== null ? '#38bdf8' : '#475569',
        scale: [1.35, 0.65],
      })
    );

    // Back (-Z): Separate Chaining linked cubes extending backward
    const ch = chains[b] || [];
    ch.forEach((cVal, cIdx) => {
      const cz = -1.6 - cIdx * 1.45;
      const node = createGlowMesh(primitive('BoxGeometry(0.88, 0.72, 0.88)', () => new THREE.BoxGeometry(0.88, 0.72, 0.88)), 0xa855f7, 0.65);
      node.position.set(x, 0.55, cz);
      group.add(node);
      if (cIdx === 0) {
        group.add(
          createGlowingBeam(
            new THREE.Vector3(x, 0.55, 0.55),
            new THREE.Vector3(x, 0.55, cz + 0.44),
            0.03,
            0xa855f7,
            0.75
          )
        );
      } else {
        group.add(
          createGlowingBeam(
            new THREE.Vector3(x, 0.55, cz + 1.45 - 0.44),
            new THREE.Vector3(x, 0.55, cz + 0.44),
            0.03,
            0xa855f7,
            0.75
          )
        );
      }
      group.add(
        createHudBadge([x, 1.32, cz], {
          text: String(cVal),
          borderColor: '#a855f7',
          scale: [0.95, 0.48],
        })
      );
    });
  }
}

// ============================================================================
// 3. KMP 字符串匹配与 next 数组免回溯跳转 (16 steps)
// ============================================================================
function genKmpSteps(): VisualizationStep[] {
  const txt = 'ABABDABABCAB';
  const pat = 'ABABC';
  const next = [0, 0, 1, 2, 0];

  const events: Array<{
    i: number;
    j: number;
    matched: boolean;
    jumped?: boolean;
    prevJ?: number;
    stageLabel: string;
    phase: VisualizationStep['tracePhase'];
    branch?: VisualizationStep['branchResult'];
    desc: string;
  }> = [
    { i: 0, j: 0, matched: true, stageLabel: '1. 构建模式串 next[] 前后缀表', phase: 'init', desc: '模式串 P="ABABC" 预计算最长相等真前后缀 next = [0, 0, 1, 2, 0]，确保匹配时 i 永不回溯' },
    { i: 0, j: 0, matched: true, stageLabel: '2. 首轮扫描与失配发生', phase: 'loop-outer', desc: 'i=0, j=0：T[0]="A" == P[0]="A" 匹配成功，推进' },
    { i: 1, j: 1, matched: true, stageLabel: '2. 首轮扫描与失配发生', phase: 'forward', desc: 'i=1, j=1：T[1]="B" == P[1]="B" 匹配成功，推进' },
    { i: 2, j: 2, matched: true, stageLabel: '2. 首轮扫描与失配发生', phase: 'forward', desc: 'i=2, j=2：T[2]="A" == P[2]="A" 匹配成功，推进' },
    { i: 3, j: 3, matched: true, stageLabel: '2. 首轮扫描与失配发生', phase: 'forward', desc: 'i=3, j=3：T[3]="B" == P[3]="B" 匹配成功！已连续匹配 ABAB' },
    { i: 4, j: 4, matched: false, stageLabel: '3. 关键：next[j-1] 免回溯跳转', phase: 'condition', branch: { expr: 'T[4]("D") == P[4]("C") -> 失配!', passed: false }, desc: 'i=4, j=4 遭遇失配 T[4]="D" ≠ P[4]="C"！暴力法会让 i 回退到 1；KMP 查 next[3]=2！' },
    { i: 4, j: 2, matched: false, jumped: true, prevJ: 4, stageLabel: '3. 关键：next[j-1] 免回溯跳转', phase: 'update', desc: '神奇跳转！i 死锁在 4 原地不动，模式串 j 直接一步滑跳至 next[3]=2，保留已知前缀 "AB" 重叠' },
    { i: 4, j: 2, matched: false, stageLabel: '3. 关键：next[j-1] 免回溯跳转', phase: 'update', desc: '二次查表：T[4]="D" 仍不匹配 P[2]="A"，继续查 next[1]=0 将 j 跳归 0，跳过 D 继续前推 i' },
    { i: 5, j: 0, matched: true, stageLabel: '4. 主串单调前推直至全命中', phase: 'loop-outer', desc: 'i=5, j=0：T[5]="A" == P[0]="A"，重新开启完美前缀匹配' },
    { i: 6, j: 1, matched: true, stageLabel: '4. 主串单调前推直至全命中', phase: 'forward', desc: 'i=6, j=1：T[6]="B" == P[1]="B" 匹配' },
    { i: 7, j: 2, matched: true, stageLabel: '4. 主串单调前推直至全命中', phase: 'forward', desc: 'i=7, j=2：T[7]="A" == P[2]="A" 匹配' },
    { i: 8, j: 3, matched: true, stageLabel: '4. 主串单调前推直至全命中', phase: 'forward', desc: 'i=8, j=3：T[8]="B" == P[3]="B" 匹配' },
    { i: 9, j: 4, matched: true, stageLabel: '5. 全模式串精确命中返回', phase: 'condition', branch: { expr: 'T[9]("C") == P[4]("C") -> j 到达终点 5!', passed: true }, desc: 'i=9, j=4：T[9]="C" == P[4]="C" 完美收官！5 位字符全数匹配' },
    { i: 9, j: 4, matched: true, stageLabel: '5. 全模式串精确命中返回', phase: 'done', desc: '锁定起始匹配下标 start = i - m + 1 = 9 - 5 + 1 = 5 ("ABABC")' },
    { i: 9, j: 4, matched: true, stageLabel: '5. 全模式串精确命中返回', phase: 'done', desc: '主串指针 i 从头到尾仅扫描 10 次、从零回退！总复杂度严格线性 O(n + m)' },
    { i: 9, j: 4, matched: true, stageLabel: '5. 全模式串精确命中返回', phase: 'done', desc: 'KMP 演示完结：最大边框 next[] 将历史匹配信息无损转化为前跳势能' },
  ];

  return events.map((ev) => ({
    type: 'search-kmp',
    txt,
    pat,
    nextArr: next,
    i: ev.i,
    j: ev.j,
    matched: ev.matched,
    jumped: ev.jumped,
    prevJ: ev.prevJ,
    stageLabel: ev.stageLabel,
    tracePhase: ev.phase,
    branchResult: ev.branch,
    traceVars: [
      { name: 'text i', value: `${ev.i} ('${txt[ev.i]}')`, highlight: true },
      { name: 'pat j', value: `${ev.j} ('${pat[ev.j]}')`, highlight: true },
      { name: 'next[j]', value: String(next[ev.j]) },
    ],
    chartMetric: {
      title: '主串游标 i 单调递进 vs 匹配前缀长度 j',
      primaryLabel: '主串游标 i',
      secondaryLabel: '匹配长度 j',
      primaryValue: ev.i,
      secondaryValue: ev.matched ? ev.j + 1 : ev.j,
    },
    description: ev.desc,
    metrics: { '主串 i (不回退)': ev.i, '模式串 j': ev.j, 已匹配长度: ev.matched ? ev.j + 1 : ev.j },
  }));
}

function renderKmp(group: THREE.Group, step: VisualizationStep) {
  const txt: string = step.txt || '';
  const pat: string = step.pat || '';
  const nextArr: number[] = step.nextArr || [];
  const ci: number = step.i ?? 0;
  const cj: number = step.j ?? 0;
  const matched: boolean = Boolean(step.matched);
  const offset = ci - cj;

  addSearchBase(group, 18.0, 8.8);

  // Top row: Main Text characters
  Array.from(txt).forEach((ch, idx) => {
    const x = -7.7 + idx * 1.4;
    const isCur = idx === ci;
    const col = isCur ? (matched ? 0x10b981 : 0xf43f5e) : idx >= offset && idx < ci ? 0x38bdf8 : 0x334155;
    const block = createGlowMesh(primitive('BoxGeometry(1.05, 1.05, 0.72)', () => new THREE.BoxGeometry(1.05, 1.05, 0.72)), col, isCur ? 0.95 : 0.4, {
      pulse: isCur,
    });
    block.position.set(x, 4.3, 0);
    group.add(block);

    group.add(
      createHudBadge([x, 5.45, 0], {
        text: ch,
        subText: `i=${idx}`,
        borderColor: isCur ? (matched ? '#10b981' : '#f43f5e') : '#475569',
        scale: [1.15, 0.62],
      })
    );
  });

  // Middle row: Sliding Pattern aligned at `offset`
  Array.from(pat).forEach((ch, idx) => {
    const tIdx = offset + idx;
    const x = -7.7 + tIdx * 1.4;
    const isCur = idx === cj;
    const isMatchedPrefix = idx < cj || (isCur && matched);
    const col = isCur ? (matched ? 0x10b981 : 0xf43f5e) : isMatchedPrefix ? 0x10b981 : 0x6366f1;

    const pBox = createGlowMesh(primitive('BoxGeometry(1.02, 0.95, 0.72)', () => new THREE.BoxGeometry(1.02, 0.95, 0.72)), col, isCur ? 0.95 : 0.55, {
      pulse: isCur,
    });
    pBox.position.set(x, 2.35, 0);
    group.add(pBox);

    if (isCur) {
      group.add(
        createGlowingBeam(
          new THREE.Vector3(x, 3.75, 0),
          new THREE.Vector3(x, 2.85, 0),
          0.06,
          matched ? 0x10b981 : 0xf43f5e,
          0.95
        )
      );
    }

    group.add(
      createHudBadge([x, 1.35, 0.45], {
        text: ch,
        subText: `next=${nextArr[idx]}`,
        borderColor: isCur ? '#fbbf24' : '#38bdf8',
        scale: [1.22, 0.62],
      })
    );
  });

  if (step.jumped && typeof step.prevJ === 'number') {
    const xFrom = -7.7 + (offset + step.prevJ) * 1.4;
    const xTo = -7.7 + ci * 1.4;
    group.add(
      createEnergyArc(
        new THREE.Vector3(xFrom, 2.35, 0.6),
        new THREE.Vector3(xTo, 2.35, 0.6),
        1.1,
        0xf59e0b,
        0.065,
        0.95
      )
    );
  }
}
