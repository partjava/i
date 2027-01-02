import { primitive } from '../core/HudSpriteCache';
import * as THREE from 'three';
import { VisualizationStep } from '../types';
import {
  createEnergyArc,
  createGlowingBeam,
  createGlowMesh,
  createHudBadge,
} from '../core/HudSpriteCache';

export function generateSystemsSteps(algorithm: string): VisualizationStep[] {
  switch (algorithm) {
    case 'raft':
      return genRaftSteps();
    case 'consistent-hash':
      return genConsistentHashSteps();
    case 'bplus-tree':
      return genBPlusTreeSteps();
    case 'bloom-lru':
      return genBloomLruSteps();
    default:
      return genRaftSteps();
  }
}

export function renderSystems(group: THREE.Group, step: VisualizationStep) {
  switch (step.type) {
    case 'sys-raft':
      renderRaft(group, step);
      break;
    case 'sys-consistent-hash':
      renderConsistentHash(group, step);
      break;
    case 'sys-bplus-tree':
      renderBPlusTree(group, step);
      break;
    case 'sys-bloom-lru':
      renderBloomLru(group, step);
      break;
  }
}

function addBasePlate(group: THREE.Group, w: number, d: number) {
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
// 1. Raft 分布式共识算法 (18 steps)
// ============================================================================
function genRaftSteps(): VisualizationStep[] {
  type Role = 'Leader' | 'Follower' | 'Candidate' | 'Dead';
  interface NodeState {
    id: string;
    role: Role;
    logs: number;
    committed: number;
  }

  const baseNodes = (
    roles: Role[],
    logs: number[],
    committed: number[] = logs
  ): NodeState[] =>
    roles.map((role, idx) => ({
      id: `S${idx + 1}`,
      role,
      logs: logs[idx],
      committed: committed[idx],
    }));

  const frames: Array<{
    term: number;
    nodes: NodeState[];
    beams: Array<[number, number, number, string]>;
    stageLabel: string;
    phase: VisualizationStep['tracePhase'];
    branch?: VisualizationStep['branchResult'];
    desc: string;
  }> = [
    {
      term: 1,
      nodes: baseNodes(['Leader', 'Follower', 'Follower', 'Follower', 'Follower'], [1, 1, 1, 1, 1], [1, 1, 1, 1, 1]),
      beams: [],
      stageLabel: '1. Term 1 正常心跳维持',
      phase: 'init',
      desc: 'Term 1 集群健康运行：Leader S1 统筹 5 节点集群，4 个 Follower 周期性接收心跳维持从节点状态',
    },
    {
      term: 1,
      nodes: baseNodes(['Leader', 'Follower', 'Follower', 'Follower', 'Follower'], [1, 1, 1, 1, 1]),
      beams: [[0, 1, 0x38bdf8, 'HB'], [0, 2, 0x38bdf8, 'HB'], [0, 3, 0x38bdf8, 'HB'], [0, 4, 0x38bdf8, 'HB']],
      stageLabel: '1. Term 1 正常心跳维持',
      phase: 'condition',
      desc: 'Leader S1 广播 AppendEntries 空心跳包，所有从节点重置本地 Election Timeout 计时器',
    },
    {
      term: 1,
      nodes: baseNodes(['Dead', 'Follower', 'Follower', 'Follower', 'Follower'], [1, 1, 1, 1, 1]),
      beams: [],
      stageLabel: '2. 主节点宕机与超时选主',
      phase: 'condition',
      branch: { expr: 'leaderAlive == false (心跳中断)', passed: false },
      desc: '突发故障！Leader S1 节点意外断电宕机，集群心跳中断，各 Follower 超时计时器开始倒计时',
    },
    {
      term: 2,
      nodes: baseNodes(['Dead', 'Candidate', 'Follower', 'Follower', 'Follower'], [1, 1, 1, 1, 1]),
      beams: [],
      stageLabel: '2. 主节点宕机与超时选主',
      phase: 'update',
      desc: '节点 S2 的随机选举超时最先触发，任期递增至 Term=2，自举为 Candidate 并先投给自己 1 票',
    },
    {
      term: 2,
      nodes: baseNodes(['Dead', 'Candidate', 'Follower', 'Follower', 'Follower'], [1, 1, 1, 1, 1]),
      beams: [[1, 2, 0xf59e0b, 'Vote?'], [1, 3, 0xf59e0b, 'Vote?'], [1, 4, 0xf59e0b, 'Vote?']],
      stageLabel: '2. 主节点宕机与超时选主',
      phase: 'condition',
      desc: 'Candidate S2 并发向存活从节点 S3, S4, S5 发送 RequestVote(term=2) 索票 RPC',
    },
    {
      term: 2,
      nodes: baseNodes(['Dead', 'Candidate', 'Follower', 'Follower', 'Follower'], [1, 1, 1, 1, 1]),
      beams: [[2, 1, 0x10b981, 'Yes'], [3, 1, 0x10b981, 'Yes']],
      stageLabel: '2. 主节点宕机与超时选主',
      phase: 'condition',
      branch: { expr: 'votes(3) >= quorum(3) -> 多数派胜出', passed: true },
      desc: 'S3、S4 检验 S2 日志完整性通过，回传同意选票！S2 集齐 3/5 严格过半数法定选票',
    },
    {
      term: 2,
      nodes: baseNodes(['Dead', 'Leader', 'Follower', 'Follower', 'Follower'], [1, 1, 1, 1, 1]),
      beams: [[1, 2, 0x10b981, 'Term2'], [1, 3, 0x10b981, 'Term2'], [1, 4, 0x10b981, 'Term2']],
      stageLabel: '3. 新 Leader S2 登基统领',
      phase: 'update',
      desc: 'S2 正式登基 Term 2 新任 Leader！立即发出权威心跳宣示主权，其余存活节点切入 Follower',
    },
    {
      term: 2,
      nodes: baseNodes(['Dead', 'Leader', 'Follower', 'Follower', 'Follower'], [1, 2, 1, 1, 1], [1, 1, 1, 1, 1]),
      beams: [],
      stageLabel: '4. 客户端写入与日志复制',
      phase: 'update',
      desc: '客户端发来写请求 SET x=42：Leader S2 先将其追加写入本地未提交日志（Log #2 Uncommitted）',
    },
    {
      term: 2,
      nodes: baseNodes(['Dead', 'Leader', 'Follower', 'Follower', 'Follower'], [1, 2, 1, 1, 1], [1, 1, 1, 1, 1]),
      beams: [[1, 2, 0x38bdf8, 'Log#2'], [1, 3, 0x38bdf8, 'Log#2'], [1, 4, 0x38bdf8, 'Log#2']],
      stageLabel: '4. 客户端写入与日志复制',
      phase: 'condition',
      desc: '第 1 阶段复制：S2 并行发送 AppendEntries(Log #2: SET x=42) 复制给各存活从节点',
    },
    {
      term: 2,
      nodes: baseNodes(['Dead', 'Leader', 'Follower', 'Follower', 'Follower'], [1, 2, 2, 2, 1], [1, 1, 1, 1, 1]),
      beams: [[2, 1, 0x10b981, 'ACK'], [3, 1, 0x10b981, 'ACK']],
      stageLabel: '4. 客户端写入与日志复制',
      phase: 'condition',
      branch: { expr: 'acks(3) >= quorum(3) -> 推进提交', passed: true },
      desc: 'S3、S4 落盘并返回 ACK（总计 S2/S3/S4 达 3 票法定多数派），满足安全提交条件！',
    },
    {
      term: 2,
      nodes: baseNodes(['Dead', 'Leader', 'Follower', 'Follower', 'Follower'], [1, 2, 2, 2, 2]),
      beams: [[1, 2, 0x10b981, 'Commit'], [1, 3, 0x10b981, 'Commit'], [1, 4, 0x10b981, 'Commit']],
      stageLabel: '4. 客户端写入与日志复制',
      phase: 'done',
      desc: '第 2 阶段提交：Leader S2 将 commitIndex 推进至 2 并回复客户端成功，同时广播提交位给全组',
    },
    {
      term: 2,
      nodes: baseNodes(['Follower', 'Leader', 'Follower', 'Follower', 'Follower'], [1, 2, 2, 2, 2]),
      beams: [[1, 0, 0x38bdf8, 'Sync#2']],
      stageLabel: '5. S1 恢复重连与日志追平',
      phase: 'update',
      desc: '原 Leader S1 重启上线，发现集群已进入更高任期 Term 2，自动降级为 Follower 并接收缺失日志 Sync#2',
    },
    {
      term: 2,
      nodes: baseNodes(['Follower', 'Leader', 'Follower', 'Follower', 'Follower'], [2, 3, 2, 2, 2]),
      beams: [[1, 0, 0x10b981, 'OK'], [1, 2, 0x38bdf8, 'Log#3'], [1, 3, 0x38bdf8, 'Log#3'], [1, 4, 0x38bdf8, 'Log#3']],
      stageLabel: '5. S1 恢复重连与日志追平',
      phase: 'condition',
      desc: 'S1 追平至 Log #2；同时第 3 条客户端指令 Log #3 开始在 5 节点全量集群中快速复制',
    },
    {
      term: 2,
      nodes: baseNodes(['Follower', 'Leader', 'Follower', 'Follower', 'Follower'], [3, 3, 3, 3, 3]),
      beams: [[0, 1, 0x10b981, 'ACK'], [2, 1, 0x10b981, 'ACK'], [3, 1, 0x10b981, 'ACK'], [4, 1, 0x10b981, 'ACK']],
      stageLabel: '5. S1 恢复重连与日志追平',
      phase: 'condition',
      desc: '5 个节点全部完成 Log #3 持久化并返回 ACK，集群共识达成最高冗余',
    },
    {
      term: 2,
      nodes: baseNodes(['Follower', 'Leader', 'Follower', 'Follower', 'Follower'], [3, 3, 3, 3, 3]),
      beams: [[1, 0, 0x10b981, 'HB'], [1, 2, 0x10b981, 'HB'], [1, 3, 0x10b981, 'HB'], [1, 4, 0x10b981, 'HB']],
      stageLabel: '6. 强一致线性提交收敛',
      phase: 'done',
      desc: '5 节点状态机全员同步 committed = 3：经历故障选主与日志复制后保持完美线性一致性',
    },
    {
      term: 2,
      nodes: baseNodes(['Follower', 'Leader', 'Follower', 'Follower', 'Follower'], [3, 3, 3, 3, 3]),
      beams: [],
      stageLabel: '6. 强一致线性提交收敛',
      phase: 'done',
      desc: 'Raft 共识全景演示完成：任意单任期至多 1 主、过半数法定人数交集保证已提交数据永不丢失',
    },
  ];

  // Replace splice duplicate with an explicit Term 1 Follower Heartbeat ACK step
  if (frames.length < 17) {
    frames.splice(2, 0, {
      term: 1,
      nodes: baseNodes(['Leader', 'Follower', 'Follower', 'Follower', 'Follower'], [1, 1, 1, 1, 1], [1, 1, 1, 1, 1]),
      beams: [[1, 0, 0x10b981, 'ACK'], [2, 0, 0x10b981, 'ACK'], [3, 0, 0x10b981, 'ACK'], [4, 0, 0x10b981, 'ACK']],
      stageLabel: '1. Term 1 正常心跳维持',
      phase: 'condition',
      desc: 'Follower S2..S5 响应心跳回传 ACK 确认任期有效，S1 稳健维持 Term 1 领导权威',
    });
  }

  return frames.map((f, idx) => {
    const alive = f.nodes.filter((n) => n.role !== 'Dead').length;
    const maxCommitted = Math.max(...f.nodes.map((n) => n.committed));
    return {
      type: 'sys-raft',
      term: f.term,
      nodes: f.nodes,
      beams: f.beams,
      stepIdx: idx,
      stageLabel: f.stageLabel,
      tracePhase: f.phase,
      branchResult: f.branch,
      traceVars: [
        { name: 'Term', value: String(f.term), highlight: true },
        { name: 'alive', value: `${alive}/5` },
        { name: 'commitIdx', value: String(maxCommitted), highlight: true },
      ],
      chartMetric: {
        title: '已提交日志索引 vs 在线法定节点',
        primaryLabel: 'CommitIndex',
        secondaryLabel: 'Alive Nodes',
        primaryValue: maxCommitted,
        secondaryValue: alive,
      },
      description: f.desc,
      metrics: { '当前 Term': f.term, '在线节点': `${alive}/5`, 'CommitIdx': maxCommitted },
    };
  });
}

function renderRaft(group: THREE.Group, step: VisualizationStep) {
  const nodes: Array<{ id: string; role: string; logs: number; committed: number }> =
    step.nodes || [];
  const beams: Array<[number, number, number, string]> = step.beams || [];
  const radius = 5.4;

  addBasePlate(group, 15.5, 14.0);

  const positions: THREE.Vector3[] = [];
  const roleColors: Record<string, number> = {
    Leader: 0x10b981,
    Follower: 0x38bdf8,
    Candidate: 0xf59e0b,
    Dead: 0xf43f5e,
  };

  nodes.forEach((nd, idx) => {
    const angle = (idx / Math.max(nodes.length, 1)) * Math.PI * 2 - Math.PI / 2;
    const x = Math.cos(angle) * radius;
    const z = Math.sin(angle) * radius;
    const col = roleColors[nd.role] ?? 0x64748b;
    const isDead = nd.role === 'Dead';
    positions.push(new THREE.Vector3(x, 1.35, z));

    // Server chassis cylinder
    const body = createGlowMesh(
      primitive('CylinderGeometry(0.82, 0.96, 1.25, 24)', () => new THREE.CylinderGeometry(0.82, 0.96, 1.25, 24)),
      col,
      isDead ? 0.25 : nd.role === 'Leader' ? 0.95 : 0.45,
      { pulse: nd.role === 'Leader' || nd.role === 'Candidate', opacity: isDead ? 0.45 : 1 }
    );
    body.position.set(x, 0.65, z);
    group.add(body);

    // Log stack bars rising from node pedestal
    for (let l = 0; l < nd.logs; l++) {
      const isCommitted = l < nd.committed;
      const logBox = createGlowMesh(
        primitive('BoxGeometry(0.9, 0.34, 0.42)', () => new THREE.BoxGeometry(0.9, 0.34, 0.42)),
        isCommitted ? 0x10b981 : 0xfbbf24,
        isCommitted ? 0.72 : 0.85
      );
      logBox.position.set(x, 1.55 + l * 0.44, z);
      group.add(logBox);
    }

    group.add(
      createHudBadge([x, 2.0 + nd.logs * 0.44, z], {
        text: `${nd.id} · ${nd.role}`,
        subText: `Log ${nd.logs} / Commit ${nd.committed}`,
        borderColor:
          nd.role === 'Leader'
            ? '#10b981'
            : nd.role === 'Candidate'
            ? '#f59e0b'
            : isDead
            ? '#f43f5e'
            : '#38bdf8',
        scale: [2.25, 0.82],
      })
    );
  });

  // RPC energy arcs between nodes
  beams.forEach(([fromIdx, toIdx, col]) => {
    if (positions[fromIdx] && positions[toIdx]) {
      group.add(
        createEnergyArc(positions[fromIdx], positions[toIdx], 1.8, col, 0.055, 0.92)
      );
    }
  });
}

// ============================================================================
// 2. 一致性哈希环 Consistent Hashing (16 steps)
// ============================================================================
function genConsistentHashSteps(): VisualizationStep[] {
  const keys = [
    { name: 'user:101', deg: 22 },
    { name: 'sess:A9', deg: 78 },
    { name: 'cart:55', deg: 128 },
    { name: 'pay:07', deg: 185 },
    { name: 'feed:33', deg: 245 },
    { name: 'cfg:90', deg: 325 },
  ];
  const baseVNodes = [
    { label: 'S-A#0', host: 'S-A', deg: 40, color: 0x38bdf8 },
    { label: 'S-B#0', host: 'S-B', deg: 100, color: 0xa855f7 },
    { label: 'S-C#0', host: 'S-C', deg: 160, color: 0x10b981 },
    { label: 'S-A#1', host: 'S-A', deg: 220, color: 0x38bdf8 },
    { label: 'S-B#1', host: 'S-B', deg: 280, color: 0xa855f7 },
    { label: 'S-C#1', host: 'S-C', deg: 340, color: 0x10b981 },
  ];

  const steps: VisualizationStep[] = [];
  const routeOnRing = (vnodes: typeof baseVNodes, deadHost: string | null) => {
    const active = vnodes.filter((v) => v.host !== deadHost).sort((a, b) => a.deg - b.deg);
    return keys.map((k) => {
      const target = active.find((v) => v.deg >= k.deg) || active[0];
      return { key: k, target };
    });
  };

  // Build 16 informative steps
  for (let s = 0; s < 16; s++) {
    let deadHost: string | null = null;
    let activeKeyCount = 0;
    let stageLabel = '1. 哈希环与虚拟节点铺设';
    let phase: VisualizationStep['tracePhase'] = 'init';
    let branch: VisualizationStep['branchResult'] | undefined;
    let migratedPct = 0;
    let desc = '';

    if (s <= 1) {
      stageLabel = '1. 哈希环与虚拟节点铺设';
      phase = 'init';
      desc =
        s === 0
          ? '构造 [0°, 360°) 闭合 32-bit 哈希空间圆环'
          : '将 3 台物理服务器 (S-A/B/C) 各分裂为 2 个虚拟节点均匀铺上圆环，消灭数据倾斜';
    } else if (s <= 7) {
      stageLabel = '2. 请求 Key 顺时针命中路由';
      phase = 'condition';
      activeKeyCount = s - 1;
      const curK = keys[activeKeyCount - 1];
      const r = routeOnRing(baseVNodes, null)[activeKeyCount - 1];
      desc = `请求 "${curK.name}" 哈希落在 ${curK.deg}°，顺时针定位首个虚拟节点 ${r.target.label} (${r.target.host})`;
      if (s === 7) {
        branch = { expr: 'vnode >= h(key) ? 顺时针命中', passed: true };
      }
    } else if (s <= 11) {
      deadHost = 'S-B';
      activeKeyCount = keys.length;
      stageLabel = '3. S-B 宕机与局部弧迁移';
      phase = s === 8 ? 'condition' : 'update';
      migratedPct = s === 8 ? 0 : 33;
      if (s === 8) {
        branch = { expr: 'S-B 节点存活状态 == false', passed: false };
        desc = '告警！物理机 S-B 意外宕机，其挂载的 S-B#0 (100°) 与 S-B#1 (280°) 虚拟节点同步从环上摘除';
      } else {
        desc = `局部热迁移 (${s - 8}/3)：仅原本落在 S-B 弧段的 "sess:A9" 与 "feed:33" 顺时针平移至下一节点，其余 67% Key 纹丝不动！`;
      }
    } else {
      deadHost = 'S-B';
      activeKeyCount = keys.length;
      migratedPct = 33;
      stageLabel = '4. 新负载稳态与扩容抗雪崩';
      phase = s >= 14 ? 'done' : 'update';
      desc =
        s < 14
          ? `对比传统 hash(k) % N：取模法节点变更会引爆 67%~75% 缓存穿透，一致性哈希将迁移比例死锁在 1/M ≈ 33%`
          : `一致性哈希稳态完成：通过虚拟节点 + 环形拓扑兼顾负载均衡与弹性无损扩缩容`;
    }

    const routes = routeOnRing(baseVNodes, deadHost).slice(0, activeKeyCount);
    steps.push({
      type: 'sys-consistent-hash',
      vnodes: baseVNodes,
      routes,
      deadHost,
      migratedPct,
      stageLabel,
      tracePhase: phase,
      branchResult: branch,
      traceVars: [
        { name: 'vNodes', value: `${deadHost ? 4 : 6} 在线`, highlight: true },
        { name: 'deadHost', value: deadHost || 'None' },
        { name: 'migrated', value: `${migratedPct}%`, highlight: migratedPct > 0 },
      ],
      chartMetric: {
        title: '数据迁移率 (%) vs 负载均衡度 (%)',
        primaryLabel: '受影响迁移率 %',
        secondaryLabel: '环负载均衡度 %',
        primaryValue: migratedPct,
        secondaryValue: deadHost ? 86 : 94,
      },
      description: desc,
      metrics: { 虚拟节点数: deadHost ? 4 : 6, 迁移率: `${migratedPct}%`, 均衡度: `${deadHost ? 86 : 94}%` },
    });
  }
  return steps;
}

function renderConsistentHash(group: THREE.Group, step: VisualizationStep) {
  const vnodes: Array<{ label: string; host: string; deg: number; color: number }> =
    step.vnodes || [];
  const routes: Array<{ key: { name: string; deg: number }; target: { label: string; host: string; deg: number } }> =
    step.routes || [];
  const deadHost: string | null = step.deadHost || null;
  const radius = 5.4;

  addBasePlate(group, 15.5, 14.0);

  const ring = createGlowMesh(new THREE.TorusGeometry(radius, 0.09, 14, 72), 0x38bdf8, 0.55);
  ring.rotation.x = Math.PI / 2;
  ring.position.set(0, 1.4, 0);
  group.add(ring);

  group.add(
    createHudBadge([0, 3.3, 0], {
      text: deadHost ? `故障节点: ${deadHost} 下线` : '32-bit 一致性哈希圆环',
      subText: deadHost ? '仅局部弧顺时针迁移 (33%)' : '6 虚拟节点均匀铺设环上',
      borderColor: deadHost ? '#f43f5e' : '#38bdf8',
      scale: [3.2, 0.88],
    })
  );

  const vnodePosMap = new Map<string, THREE.Vector3>();
  vnodes.forEach((vn) => {
    const rad = (vn.deg * Math.PI) / 180;
    const x = Math.cos(rad) * radius;
    const z = Math.sin(rad) * radius;
    const isDead = vn.host === deadHost;
    const col = isDead ? 0xf43f5e : vn.color;
    const pos = new THREE.Vector3(x, 1.65, z);
    vnodePosMap.set(vn.label, pos);

    const tower = createGlowMesh(
      primitive('CylinderGeometry(0.42, 0.55, 1.65, 16)', () => new THREE.CylinderGeometry(0.42, 0.55, 1.65, 16)),
      col,
      isDead ? 0.35 : 0.85,
      { opacity: isDead ? 0.42 : 1, pulse: !isDead }
    );
    tower.position.set(x, 1.65, z);
    group.add(tower);

    group.add(
      createHudBadge([x * 1.15, 3.05, z * 1.15], {
        text: isDead ? `${vn.label} ✗` : vn.label,
        borderColor: isDead ? '#f43f5e' : '#38bdf8',
        scale: [1.55, 0.6],
      })
    );
  });

  routes.forEach((rt) => {
    const rad = (rt.key.deg * Math.PI) / 180;
    const kx = Math.cos(rad) * (radius * 0.72);
    const kz = Math.sin(rad) * (radius * 0.72);
    const kPos = new THREE.Vector3(kx, 1.4, kz);
    const wasOnB = rt.key.deg > 40 && rt.key.deg <= 100 || rt.key.deg > 220 && rt.key.deg <= 280;
    const migrated = Boolean(deadHost && wasOnB);
    const kCol = migrated ? 0xf59e0b : 0x10b981;

    const kOrb = createGlowMesh(primitive('BoxGeometry(0.48, 0.48, 0.48)', () => new THREE.BoxGeometry(0.48, 0.48, 0.48)), kCol, 0.9, {
      pulse: migrated,
    });
    kOrb.position.copy(kPos);
    group.add(kOrb);

    const tPos = vnodePosMap.get(rt.target.label);
    if (tPos) {
      group.add(createEnergyArc(kPos, tPos, 1.15, kCol, 0.045, 0.9));
    }

    group.add(
      createHudBadge([kx, 2.2, kz], {
        text: rt.key.name,
        subText: `-> ${rt.target.label}`,
        borderColor: migrated ? '#f59e0b' : '#10b981',
        scale: [1.65, 0.65],
      })
    );
  });
}

// ============================================================================
// 3. B+ 树索引与页分裂 (MySQL InnoDB 底层, 16 steps)
// ============================================================================
function genBPlusTreeSteps(): VisualizationStep[] {
  const steps: VisualizationStep[] = [];

  for (let s = 0; s < 16; s++) {
    let stageLabel = '1. 矮胖树高与叶链表结构';
    let phase: VisualizationStep['tracePhase'] = 'init';
    let splitDone = false;
    let highlightLeaf = -1;
    let rangeActive = false;
    let branch: VisualizationStep['branchResult'] | undefined;
    let desc = '';

    if (s <= 1) {
      stageLabel = '1. 矮胖树高与叶链表结构';
      phase = 'init';
      desc =
        s === 0
          ? '初始化 B+ 树 (Order=4)：上层非叶节点仅存路由索引键以提升扇出，下层叶页存储真实行记录并连成双向链表'
          : '叶页 Leaf A [5, 10] ↔ Leaf B [18, 25, 30] ↔ Leaf C [36, 42] 准备接受点查与插入';
    } else if (s <= 4) {
      highlightLeaf = 1;
      stageLabel = '2. 向下路由与插入触发溢出';
      phase = 'condition';
      desc =
        s === 2
          ? '新插入主键 key = 21：从 Root [18 | 36] 向下比对，18 ≤ 21 < 36，路由进入中间叶页 Leaf B'
          : s === 3
          ? '将 21 有序写入 Leaf B，页内临时变为 [18, 21, 25, 30]，达到页容量上限 4/4 (溢出阈值)!'
          : '页满溢出告警！触发 InnoDB Page Split：准备取中间位置 K_mid = 25 劈裂 Leaf B';
      if (s === 4) {
        branch = { expr: 'leaf.size() (4) >= order (4) -> Page Split!', passed: false };
      }
    } else if (s <= 8) {
      splitDone = true;
      highlightLeaf = s <= 6 ? 1 : 2;
      stageLabel = '3. 叶页分裂与中位键上浮';
      phase = s <= 6 ? 'pivot' : 'update';
      desc =
        s <= 6
          ? 'Page Split 执行：Leaf B 物理一分为二成 Leaf B1 [18, 21] 与新叶页 Leaf B2 [25, 30]，并无缝重构双向指针链表'
          : '复制并上浮右叶首键 K_mid = 25 至父路由页 → Root 路由升级为 [18 | 25 | 36]，全树高保持仅 2 层完美平衡！';
    } else if (s <= 13) {
      splitDone = true;
      rangeActive = true;
      highlightLeaf = Math.min(3, s - 8);
      stageLabel = '4. 叶双向链表范围查询';
      phase = 'condition';
      desc = `执行 SQL: BETWEEN 18 AND 42！定位左端 Leaf B1 后，直接沿底端发光双向链表顺次扫过 [18,21] → [25,30] → [36,42]，零回溯！`;
      if (s === 10) {
        branch = { expr: '沿叶链表顺序读取 next 指针 (零树高回溯)', passed: true };
      }
    } else {
      splitDone = true;
      rangeActive = true;
      stageLabel = '5. 高扇出低 I/O 稳态总结';
      phase = 'done';
      desc = 'B+ 树分裂与范围检索完成：单 16KB 页扇出上千键，3 层即可容纳两千万行以上，点查与范围扫描兼顾极致性能';
    }

    const leafCount = splitDone ? 4 : 3;
    const ioHops = rangeActive ? 2 + (highlightLeaf >= 0 ? highlightLeaf : 1) : 2;
    steps.push({
      type: 'sys-bplus-tree',
      splitDone,
      highlightLeaf,
      rangeActive,
      stageLabel,
      tracePhase: phase,
      branchResult: branch,
      traceVars: [
        { name: 'leafPages', value: `${leafCount} 个数据页`, highlight: true },
        { name: 'treeHeight', value: '2 层 (超矮胖)' },
        { name: 'splitKey', value: splitDone ? '25 (已上浮)' : '待分裂' },
      ],
      chartMetric: {
        title: 'B+ 树数据叶页数 vs 磁盘探测跳数',
        primaryLabel: '叶页数量',
        secondaryLabel: '累计 I/O 跳数',
        primaryValue: leafCount,
        secondaryValue: ioHops,
      },
      description: desc,
      metrics: { 叶页数: leafCount, 树高: 2, 扫描模式: rangeActive ? '双向链表Range' : splitDone ? 'PageSplit' : '插入路由' },
    });
  }
  return steps;
}

function renderBPlusTree(group: THREE.Group, step: VisualizationStep) {
  const splitDone: boolean = Boolean(step.splitDone);
  const highlightLeaf: number = step.highlightLeaf ?? -1;
  const rangeActive: boolean = Boolean(step.rangeActive);

  addBasePlate(group, 17.5, 9.5);

  // Root Internal Index Node
  const rootKeys = splitDone ? '[18 | 25 | 36]' : '[18 | 36]';
  const rootPos = new THREE.Vector3(0, 4.8, 0);
  const rootMesh = createGlowMesh(
    new THREE.BoxGeometry(splitDone ? 5.6 : 4.2, 1.05, 1.35),
    0x6366f1,
    0.72,
    { pulse: !splitDone && highlightLeaf === 1 }
  );
  rootMesh.position.copy(rootPos);
  group.add(rootMesh);
  group.add(
    createHudBadge([0, 5.95, 0], {
      text: `Root 索引页 ${rootKeys}`,
      subText: '非叶节点仅存路由键 (高扇出)',
      borderColor: '#818cf8',
      scale: [3.6, 0.85],
    })
  );

  // Leaf Pages
  const leaves = splitDone
    ? [
        { x: -6.0, label: 'Leaf A', keys: '[5, 10]' },
        { x: -2.0, label: 'Leaf B1', keys: '[18, 21]' },
        { x: 2.0, label: 'Leaf B2', keys: '[25, 30]' },
        { x: 6.0, label: 'Leaf C', keys: '[36, 42]' },
      ]
    : [
        { x: -4.8, label: 'Leaf A', keys: '[5, 10]' },
        { x: 0.0, label: 'Leaf B (溢出)', keys: '[18, 21, 25, 30]' },
        { x: 4.8, label: 'Leaf C', keys: '[36, 42]' },
      ];

  const leafPositions: THREE.Vector3[] = [];
  leaves.forEach((lf, idx) => {
    const isHl = idx === highlightLeaf;
    const isRangeHit = rangeActive && idx >= 1;
    const isOverflow = !splitDone && idx === 1 && isHl;
    const col = isOverflow ? 0xf59e0b : isRangeHit ? 0x38bdf8 : isHl ? 0x10b981 : 0x10b981;
    const pos = new THREE.Vector3(lf.x, 1.4, 0);
    leafPositions.push(pos);

    const mesh = createGlowMesh(
      primitive('BoxGeometry(2.75, 1.1, 1.55)', () => new THREE.BoxGeometry(2.75, 1.1, 1.55)),
      col,
      isHl || isRangeHit ? 0.92 : 0.42,
      { pulse: isHl || isOverflow }
    );
    mesh.position.copy(pos);
    group.add(mesh);

    // Tree parent-child link
    group.add(
      createGlowingBeam(
        new THREE.Vector3(rootPos.x + (idx - (leaves.length - 1) / 2) * 0.9, 4.25, 0),
        new THREE.Vector3(lf.x, 1.98, 0),
        0.035,
        splitDone && idx === 2 ? 0xf59e0b : 0x818cf8,
        0.78
      )
    );

    group.add(
      createHudBadge([lf.x, 2.75, 0.3], {
        text: lf.label,
        subText: lf.keys,
        borderColor: isOverflow ? '#f59e0b' : isRangeHit ? '#38bdf8' : '#10b981',
        scale: [2.35, 0.8],
      })
    );
  });

  // Doubly-linked leaf sibling beams
  for (let i = 0; i < leafPositions.length - 1; i++) {
    const activeLink = rangeActive && i >= 1;
    group.add(
      createGlowingBeam(
        leafPositions[i].clone().add(new THREE.Vector3(1.38, 0, 0)),
        leafPositions[i + 1].clone().add(new THREE.Vector3(-1.38, 0, 0)),
        activeLink ? 0.08 : 0.04,
        activeLink ? 0x38bdf8 : 0x10b981,
        activeLink ? 0.98 : 0.72
      )
    );
  }
}

// ============================================================================
// 4. 布隆过滤器 & LRU 缓存淘汰双级架构 (16 steps)
// ============================================================================
function genBloomLruSteps(): VisualizationStep[] {
  const steps: VisualizationStep[] = [];
  const initBits = [0, 1, 0, 1, 0, 0, 1, 0, 1, 0, 0, 1, 0, 0, 1, 0];

  const events: Array<{
    keyLabel: string;
    hashes: number[];
    bloomPass: boolean;
    lruList: string[];
    evicted?: string;
    stageLabel: string;
    phase: VisualizationStep['tracePhase'];
    branch?: VisualizationStep['branchResult'];
    hitRate: number;
    desc: string;
  }> = [
    {
      keyLabel: 'Init',
      hashes: [],
      bloomPass: true,
      lruList: ['K3', 'K2', 'K1'],
      stageLabel: '1. 双级缓存门卫初始化',
      phase: 'init',
      hitRate: 50,
      desc: '初始化前端 16-bit 布隆过滤器 (k=3 哈希) + 后端容量为 4 的 HashMap + LRU 双向链表',
    },
    {
      keyLabel: 'GET ghost:999',
      hashes: [2, 6, 11],
      bloomPass: false,
      lruList: ['K3', 'K2', 'K1'],
      stageLabel: '2. 布隆过滤器拦截穿透',
      phase: 'condition',
      branch: { expr: 'bits[h1(2)] == 0 -> 100% 不存在!', passed: false },
      hitRate: 50,
      desc: '恶意查询不存在的 ghost:999：3 路哈希探查 bits[2]=0，布隆断言 100% 不存在，直接拦截防止击穿数据库！',
    },
    {
      keyLabel: 'GET hack:000',
      hashes: [0, 8, 14],
      bloomPass: false,
      lruList: ['K3', 'K2', 'K1'],
      stageLabel: '2. 布隆过滤器拦截穿透',
      phase: 'condition',
      branch: { expr: 'bits[0] == 0 -> 零漏报挡回', passed: false },
      hitRate: 55,
      desc: '再次拦截非法随机 ID hack:000：耗时仅 O(k=3) 次位图访存，彻底保护底层存储引擎',
    },
    {
      keyLabel: 'GET K1 (命中)',
      hashes: [1, 6, 11],
      bloomPass: true,
      lruList: ['K1', 'K3', 'K2'],
      stageLabel: '3. LRU 命中并置顶热端 MRU',
      phase: 'update',
      branch: { expr: 'bits 全 1 放行 -> K1 在 LRU 中命中!', passed: true },
      hitRate: 68,
      desc: '查询合法热数据 K1：布隆三位 [1,6,11] 全为 1 放行；HashMap O(1) 定位并将 K1 从链尾瞬间置顶至 MRU 热端！',
    },
    {
      keyLabel: 'PUT K4 (入队)',
      hashes: [3, 8, 14],
      bloomPass: true,
      lruList: ['K4', 'K1', 'K3', 'K2'],
      stageLabel: '3. LRU 命中并置顶热端 MRU',
      phase: 'assign',
      hitRate: 72,
      desc: '加载新热键 K4 并插入 LRU 热端头部，同时点亮布隆位图签名，当前缓存容量达上限 4/4',
    },
    {
      keyLabel: 'PUT K5 (淘汰 K2)',
      hashes: [1, 3, 14],
      bloomPass: true,
      lruList: ['K5', 'K4', 'K1', 'K3'],
      evicted: 'K2',
      stageLabel: '4. 满容淘汰 LRU 冷尾节点',
      phase: 'update',
      branch: { expr: 'lru.size() == cap(4) -> 摘除最冷尾节点 K2', passed: true },
      hitRate: 78,
      desc: '写入新键 K5 时触发容量溢出：LRU 在 O(1) 时间内精准淘汰链表最冷末尾的 K2，并同步更新哈希索引',
    },
    {
      keyLabel: 'GET K3 (重温)',
      hashes: [3, 6, 11],
      bloomPass: true,
      lruList: ['K3', 'K5', 'K4', 'K1'],
      stageLabel: '4. 满容淘汰 LRU 冷尾节点',
      phase: 'update',
      hitRate: 84,
      desc: '热键 K3 再次被访问命中！O(1) 沿双向链表从尾部跃迁回 MRU 头部，K1 顺延退向冷端',
    },
    {
      keyLabel: 'GET fake:777 (误判)',
      hashes: [1, 6, 11],
      bloomPass: true,
      lruList: ['K3', 'K5', 'K4', 'K1'],
      stageLabel: '5. 布隆假阳性与双级稳态',
      phase: 'condition',
      branch: { expr: 'bits[1,6,11] 碰撞全 1 (可控假阳性)', passed: false },
      hitRate: 82,
      desc: '演示布隆可控误判（False Positive）：fake:777 恰巧碰撞已被他人点亮的 [1,6,11] 位，短暂放行后未写脏 LRU，依然零漏报',
    },
    {
      keyLabel: 'Steady State',
      hashes: [1, 6, 14],
      bloomPass: true,
      lruList: ['K4', 'K3', 'K5', 'K1'],
      stageLabel: '5. 布隆假阳性与双级稳态',
      phase: 'done',
      hitRate: 88,
      desc: '双级缓存黄金配合稳态完成：前哨布隆挡下 99% 无效穿透，后端 LRU 维持高热数据常驻命中率',
    },
  ];

  // Expand cleanly into 16 smooth frames (split probe/hit/evict phases)
  let prevLruList: string[] = ['K3', 'K2', 'K1'];
  events.forEach((ev, idx) => {
    steps.push({
      type: 'sys-bloom-lru',
      bits: initBits,
      activeHashes: ev.hashes,
      bloomPass: ev.bloomPass,
      lruList: ev.lruList,
      prevLruList: [...prevLruList],
      evicted: ev.evicted,
      keyLabel: ev.keyLabel,
      stageLabel: ev.stageLabel,
      tracePhase: ev.phase,
      branchResult: ev.branch,
      traceVars: [
        { name: 'query', value: ev.keyLabel, highlight: true },
        { name: 'bloomCheck', value: ev.bloomPass ? 'PASS' : 'BLOCK ✗', highlight: true },
        { name: 'lruOrder', value: ev.lruList.join(' -> ') },
      ],
      chartMetric: {
        title: '缓存有效命中率 (%) vs 位图填充度 (%)',
        primaryLabel: 'Cache Hit %',
        secondaryLabel: 'Bloom 填充 %',
        primaryValue: ev.hitRate,
        secondaryValue: 38 + Math.min(idx * 2, 12),
      },
      description: ev.desc,
      metrics: { 请求: ev.keyLabel, 布隆门卫: ev.bloomPass ? '放行' : '拦截', 命中率: `${ev.hitRate}%` },
    });
    prevLruList = [...ev.lruList];

    if (steps.length < 16 && idx > 0 && idx < 8) {
      steps.push({
        type: 'sys-bloom-lru',
        bits: initBits,
        activeHashes: ev.hashes,
        bloomPass: ev.bloomPass,
        lruList: ev.lruList,
        prevLruList: [...ev.lruList],
        evicted: ev.evicted,
        keyLabel: ev.keyLabel,
        stageLabel: ev.stageLabel,
        tracePhase: idx % 2 === 0 ? 'forward' : 'condition',
        traceVars: [
          { name: 'query', value: ev.keyLabel, highlight: true },
          { name: 'hashSlots', value: ev.hashes.join(', ') },
          { name: 'lruCap', value: `${ev.lruList.length}/4` },
        ],
        chartMetric: {
          title: '缓存有效命中率 (%) vs 位图填充度 (%)',
          primaryLabel: 'Cache Hit %',
          secondaryLabel: 'Bloom 填充 %',
          primaryValue: Math.min(92, ev.hitRate + 1),
          secondaryValue: 38 + Math.min(idx * 2, 12),
        },
        description: `执行双级链路动作：哈希槽 [${ev.hashes.join(',')}] 状态核验与 O(1) 双向链表指针重连`,
        metrics: { 请求: ev.keyLabel, 布隆门卫: ev.bloomPass ? '放行' : '拦截', 命中率: `${ev.hitRate}%` },
      });
    }
  });

  return steps.slice(0, 16);
}

function renderBloomLru(group: THREE.Group, step: VisualizationStep) {
  const bits: number[] = step.bits || [];
  const hashes: number[] = step.activeHashes || [];
  const bloomPass: boolean = step.bloomPass ?? true;
  const lruList: string[] = step.lruList || [];
  const prevLruList: string[] = step.prevLruList || lruList;
  const evicted: string | undefined = step.evicted;
  const hashSet = new Set(hashes);

  addBasePlate(group, 17.5, 9.8);

  // Incoming query badge on the left
  const qPos = new THREE.Vector3(-6.8, 4.2, -1.8);
  const qOrb = createGlowMesh(
    primitive('SphereGeometry(0.55, 20, 20)', () => new THREE.SphereGeometry(0.55, 20, 20)),
    bloomPass ? 0x10b981 : 0xf43f5e,
    0.95,
    { pulse: true }
  );
  qOrb.position.copy(qPos);
  group.add(qOrb);
  group.add(
    createHudBadge([-6.8, 5.35, -1.8], {
      text: step.keyLabel || 'Query',
      subText: bloomPass ? '✓ 布隆放行进 LRU' : '✗ 布隆拦截防穿透',
      borderColor: bloomPass ? '#10b981' : '#f43f5e',
      scale: [2.7, 0.85],
    })
  );

  // Front Stage: 16-bit Bloom Filter array along X at Z = -2.2
  bits.forEach((b, i) => {
    const x = -6.0 + i * 0.82;
    const isHitSlot = hashSet.has(i);
    const bitCol = isHitSlot
      ? b === 1
        ? 0x38bdf8
        : 0xf43f5e
      : b === 1
      ? 0x6366f1
      : 0x1e293b;

    const cell = createGlowMesh(
      new THREE.BoxGeometry(0.62, isHitSlot ? 0.95 : 0.65, 0.62),
      bitCol,
      isHitSlot ? 1.0 : b === 1 ? 0.42 : 0.12,
      { pulse: isHitSlot }
    );
    cell.position.set(x, 1.0, -2.2);
    group.add(cell);

    if (isHitSlot) {
      group.add(
        createEnergyArc(
          qPos,
          new THREE.Vector3(x, 1.5, -2.2),
          1.2,
          b === 1 ? 0x38bdf8 : 0xf43f5e,
          0.045,
          0.9
        )
      );
    }
  });

  group.add(
    createHudBadge([0.5, 2.25, -2.2], {
      text: '前端: 16-bit 布隆过滤器 (k=3)',
      borderColor: '#38bdf8',
      scale: [3.2, 0.68],
    })
  );

  // Back Stage: 4-slot LRU Doubly-Linked List along X at Z = +2.2
  const lruStart = -4.2;
  lruList.forEach((item, idx) => {
    const x = lruStart + idx * 2.8;
    const isMru = idx === 0;
    const col = isMru ? 0x10b981 : idx === lruList.length - 1 ? 0xf59e0b : 0x38bdf8;
    const block = createGlowMesh(
      primitive('BoxGeometry(1.75, 1.25, 1.25)', () => new THREE.BoxGeometry(1.75, 1.25, 1.25)),
      col,
      isMru ? 0.92 : 0.55,
      { pulse: isMru }
    );
    const prevIdx = prevLruList.indexOf(item);
    if (prevIdx >= 0 && prevIdx !== idx) {
      const prevX = lruStart + prevIdx * 2.8;
      block.position.set(prevX, 1.4, 2.2);
      block.userData.tweenPos = {
        from: new THREE.Vector3(prevX, 1.4, 2.2),
        to: new THREE.Vector3(x, 1.4, 2.2),
        duration: 360,
      };
    } else {
      block.position.set(x, 1.4, 2.2);
    }
    group.add(block);

    if (idx < lruList.length - 1) {
      group.add(
        createGlowingBeam(
          new THREE.Vector3(x + 0.9, 1.4, 2.2),
          new THREE.Vector3(x + 1.9, 1.4, 2.2),
          0.06,
          0xfbbf24,
          0.9
        )
      );
    }

    group.add(
      createHudBadge([x, 2.75, 2.2], {
        text: item,
        subText: isMru ? 'MRU 热端' : idx === lruList.length - 1 ? 'LRU 冷尾' : '活跃缓存',
        borderColor: isMru ? '#10b981' : idx === lruList.length - 1 ? '#f59e0b' : '#38bdf8',
        scale: [1.8, 0.76],
      })
    );
  });

  if (evicted) {
    const evMesh = createGlowMesh(primitive('BoxGeometry(1.1, 0.85, 0.85)', () => new THREE.BoxGeometry(1.1, 0.85, 0.85)), 0xf43f5e, 0.85, {
      opacity: 0.72,
    });
    evMesh.position.set(7.4, 0.7, 2.8);
    group.add(evMesh);
    group.add(
      createHudBadge([7.4, 1.85, 2.8], {
        text: `淘汰 ${evicted} ✗`,
        borderColor: '#f43f5e',
        scale: [1.6, 0.65],
      })
    );
  }
}
