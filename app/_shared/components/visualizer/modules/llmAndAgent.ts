import { primitive } from '../core/HudSpriteCache';
import * as THREE from 'three';
import { DEFAULT_ML_PARAMS, MLHyperParams, VisualizationStep } from '../types';
import {
  createEnergyArc,
  createGlowingBeam,
  createGlowMesh,
  createHudBadge,
} from '../core/HudSpriteCache';

export function generateLlmAndAgentSteps(
  algorithm: string,
  rawParams?: Partial<MLHyperParams>
): VisualizationStep[] {
  const params: MLHyperParams = { ...DEFAULT_ML_PARAMS, ...(rawParams || {}) };
  switch (algorithm) {
    case 'kv-cache':
      return genKvCacheSteps(params);
    case 'grpo':
      return genGrpoSteps(params);
    case 'lora':
      return genLoraSteps(params);
    case 'react-mcp':
      return genReactMcpSteps();
    case 'rope':
      return genRopeSteps();
    case 'speculative-decoding':
      return genSpeculativeSteps();
    default:
      return genKvCacheSteps(params);
  }
}

export function renderLlmAndAgent(group: THREE.Group, step: VisualizationStep) {
  switch (step.type) {
    case 'llm-kv-cache':
      renderKvCache(group, step);
      break;
    case 'llm-grpo':
      renderGrpo(group, step);
      break;
    case 'llm-lora':
      renderLora(group, step);
      break;
    case 'llm-react-mcp':
      renderReactMcp(group, step);
      break;
    case 'llm-rope':
      renderRope(group, step);
      break;
    case 'llm-speculative':
      renderSpeculative(group, step);
      break;
  }
}

function addStagePedestal(
  group: THREE.Group,
  x: number,
  y: number,
  z: number,
  w: number,
  d: number,
  color = 0x1e293b
) {
  const plate = new THREE.Mesh(
    new THREE.BoxGeometry(w, 0.16, d),
    new THREE.MeshStandardMaterial({
      color,
      metalness: 0.72,
      roughness: 0.3,
      transparent: true,
      opacity: 0.78,
    })
  );
  plate.position.set(x, y, z);
  group.add(plate);
}

// ============================================================================
// 1. KV Cache 与 FlashAttention 推理加速 (18 distinct steps)
// ============================================================================
function genKvCacheSteps(params: MLHyperParams): VisualizationStep[] {
  const N = [4, 8, 12, 16].includes(params.seqLen) ? params.seqLen : 8;
  const steps: VisualizationStep[] = [];
  const sampleTokens = [
    'System:', '设计', '一个', '高并发', '分布式', 'KV', '缓存', '推理',
    '引擎', '减少', 'HBM', '显存', '带宽', '瓶颈', '输出', '完成',
  ];
  const tokens = sampleTokens.slice(0, N);
  const prefillCount = Math.max(2, Math.floor(N * 0.5));
  const decodeTokens = N - prefillCount;

  // Step 0: Init
  steps.push({
    type: 'llm-kv-cache',
    seqLen: N,
    cachedCount: 0,
    activeTokenIdx: -1,
    mode: 'init',
    tileStep: 0,
    prevTileStep: 0,
    tokens,
    stageLabel: '1. 序列与显存架构初始化',
    tracePhase: 'init',
    traceVars: [
      { name: 'seqLen', value: String(N), highlight: true },
      { name: 'kvCacheSlots', value: `0 / ${N}` },
      { name: 'sramTile', value: '空闲 (0/4)' },
    ],
    chartMetric: {
      title: '推理计算量对比 (FLOPs 相对单位)',
      primaryLabel: '无缓存 O(N²)',
      secondaryLabel: 'KV Cache O(N)',
      primaryValue: 0,
      secondaryValue: 0,
    },
    description: `初始化上下文长度 SeqLen = ${N}：左侧对比无缓存重算与 Prefill+Decode KV 缓存，右侧就绪 HBM ↔ 片上 SRAM 通道`,
    metrics: { SeqLen: N, 模式: 'Init', 已缓存KV: `0/${N}` },
  });

  // Steps 1..4: Prefill Phase (tileStep remains 0 during KV cache focus)
  for (let p = 1; p <= 4; p++) {
    const filled = Math.min(prefillCount, Math.ceil((prefillCount * p) / 4));
    const naiveOps = (filled * (filled + 1)) / 2;
    const kvOps = filled;
    steps.push({
      type: 'llm-kv-cache',
      seqLen: N,
      cachedCount: filled,
      activeTokenIdx: filled - 1,
      mode: 'prefill',
      tileStep: 0,
      prevTileStep: 0,
      tokens,
      stageLabel: '2. Prefill 并行预填充',
      tracePhase: 'forward',
      traceVars: [
        { name: 'phase', value: 'Prefill 并行矩阵乘', highlight: true },
        { name: 'prefillTokens', value: `${filled}/${prefillCount}` },
        { name: 'kvCached', value: `${filled} 槽位已写入` },
      ],
      chartMetric: {
        title: '推理计算量对比 (FLOPs 相对单位)',
        primaryLabel: '无缓存 O(N²)',
        secondaryLabel: 'KV Cache O(N)',
        primaryValue: naiveOps,
        secondaryValue: kvOps,
      },
      description: `Prefill 阶段 (${p}/4)：对前 ${filled} 个 Prompt Token 并行投影 Q·K·V，并将 K₁..K_${filled} / V₁..V_${filled} 写入绿色 KV Cache 槽位`,
      metrics: { 阶段: 'Prefill', 已缓存KV: `${filled}/${N}`, 算力节省: '并行预填' },
    });
  }

  // Steps 5..11: Decode Autoregressive Steps (tileStep remains 0 until FlashAttention stage)
  const decodeFrames = 7;
  for (let d = 1; d <= decodeFrames; d++) {
    const curIdx = Math.min(
      N - 1,
      prefillCount - 1 + Math.max(1, Math.ceil((decodeTokens * d) / decodeFrames))
    );
    const cached = curIdx + 1;
    const naiveOps = Math.round((cached * (cached + 1)) / 2);
    const kvOps = prefillCount + (cached - prefillCount);
    const speedRatio = (naiveOps / Math.max(kvOps, 1)).toFixed(2);
    steps.push({
      type: 'llm-kv-cache',
      seqLen: N,
      cachedCount: cached,
      activeTokenIdx: curIdx,
      mode: 'decode',
      tileStep: 0,
      prevTileStep: 0,
      tokens,
      stageLabel: '3. Decode 增量复用 KV Cache',
      tracePhase: d % 2 === 1 ? 'forward' : 'condition',
      branchResult: {
        expr: `k_${curIdx} 已缓存? -> 仅算 q_${curIdx} 复用前 ${curIdx} 槽`,
        passed: true,
      },
      traceVars: [
        { name: 'token t', value: `#${curIdx} "${tokens[curIdx]}"`, highlight: true },
        { name: 'reusedKV', value: `${curIdx} 历史槽免重算`, highlight: true },
        { name: 'speedup', value: `${speedRatio}×` },
      ],
      chartMetric: {
        title: '推理计算量对比 (FLOPs 相对单位)',
        primaryLabel: '无缓存 O(N²)',
        secondaryLabel: 'KV Cache O(N)',
        primaryValue: naiveOps,
        secondaryValue: kvOps,
      },
      description: `Decode 第 ${d}/${decodeFrames} 步：仅计算新词 q_${curIdx}，直接复用前 ${curIdx} 块历史 KV 缓存（节省 ${(
        100 -
        (kvOps / Math.max(naiveOps, 1)) * 100
      ).toFixed(0)}% 算力）`,
      metrics: { 阶段: 'Decode', 已复用槽位: curIdx, 计算加速: `${speedRatio}×` },
    });
  }

  // Steps 12..17: FlashAttention SRAM Tiling + Online Softmax + Distinct Final Writeback & Done
  const flashStages = [
    { tile: 1, prevTile: 0, mode: 'flash', m: '0.84', l: '2.31', stage: '4. FlashAttention SRAM 分块', phase: 'update' as const, note: '从 HBM 载入 Q/K₁/V₁ 分块进高速片上 SRAM，初始化局部极值 m₁ = 0.84' },
    { tile: 2, prevTile: 1, mode: 'flash', m: '1.18', l: '3.92', stage: '4. FlashAttention SRAM 分块', phase: 'update' as const, note: 'Tile 1 完成归约并载入 Tile 2 至 SRAM：Online Softmax 动态刷新 m_new = max(m, m̃)' },
    { tile: 3, prevTile: 2, mode: 'flash', m: '1.42', l: '5.14', stage: '4. FlashAttention SRAM 分块', phase: 'condition' as const, note: 'Tile 3 在片上 SRAM 内完成局部权重重缩放 e^{m-m_new}·ℓ，零 N×N 显存物化' },
    { tile: 4, prevTile: 3, mode: 'flash', m: '1.42', l: '5.88', stage: '4. FlashAttention SRAM 分块', phase: 'update' as const, note: 'Tile 4 在 SRAM 内归约全部局部结果，准备归一化输出矩阵 O' },
    { tile: 4, prevTile: 4, mode: 'writeback', m: '1.42', l: '5.88', stage: '5. Flash 写回与吞吐收敛', phase: 'update' as const, note: 'O = diag(ℓ)⁻¹ · acc：仅将唯一最终结果矩阵 O 从片上 SRAM 写回 HBM' },
    { tile: 4, prevTile: 4, mode: 'done', m: '1.42', l: '5.88', stage: '5. Flash 写回与吞吐收敛', phase: 'done' as const, note: `KV Cache (N=${N}) + FlashAttention 全流程收敛：同时攻克算力 O(N²) 与 HBM 显存带宽墙` },
  ];

  const totalNaive = Math.round((N * (N + 1)) / 2);
  flashStages.forEach((fs) => {
    steps.push({
      type: 'llm-kv-cache',
      seqLen: N,
      cachedCount: N,
      activeTokenIdx: N - 1,
      mode: fs.mode,
      tileStep: fs.tile,
      prevTileStep: fs.prevTile,
      tokens,
      stageLabel: fs.stage,
      tracePhase: fs.phase,
      traceVars: [
        { name: 'sramTile', value: `Block ${fs.tile}/4`, highlight: true },
        { name: 'm_max', value: fs.m, highlight: true },
        { name: 'l_denom', value: fs.l },
      ],
      chartMetric: {
        title: '推理计算量对比 (FLOPs 相对单位)',
        primaryLabel: '无缓存 O(N²)',
        secondaryLabel: 'KV Cache O(N)',
        primaryValue: totalNaive,
        secondaryValue: N,
      },
      description: fs.note,
      metrics: {
        SRAM分块: `${fs.tile}/4`,
        'm_max': fs.m,
        HBM物化: '0 MB (TILING)',
      },
    });
  });

  return steps;
}

function renderKvCache(group: THREE.Group, step: VisualizationStep) {
  const N: number = step.seqLen || 8;
  const cachedCount: number = step.cachedCount || 0;
  const activeIdx: number = step.activeTokenIdx ?? -1;
  const tokens: string[] = step.tokens || [];
  const tileStep: number = step.tileStep || 0;
  const prevTileStep: number = step.prevTileStep ?? tileStep;
  const mode: string = step.mode || 'init';

  // Left Pedestal: No-Cache O(N^2) vs KV Cache O(N)
  addStagePedestal(group, -4.4, -0.08, 0, 9.6, 8.2, 0x0f172a);
  group.add(
    createHudBadge([-4.4, 6.75, -3.4], {
      text: `KV Cache 缓存复用 (N=${N})`,
      subText: '后端红色=无缓存重算 · 前端绿色=复用历史 KV',
      borderColor: '#10b981',
      scale: [3.8, 0.88],
    })
  );

  const visibleCount = Math.min(N, 12);
  const spanX = 8.4;
  for (let i = 0; i < visibleCount; i++) {
    const tIdx = Math.round((i / Math.max(visibleCount - 1, 1)) * (N - 1));
    const x = -8.6 + (i / Math.max(visibleCount - 1, 1)) * spanX;
    const isCached = tIdx < cachedCount;
    const isActive = tIdx === activeIdx;

    // Back row: Uncached O(N^2) recompute pyramid height
    const naiveH = isCached ? 0.55 + ((i + 1) / visibleCount) * 3.1 : 0.35;
    const naiveColor = isCached ? (isActive ? 0xf59e0b : 0xf43f5e) : 0x334155;
    const naiveBar = createGlowMesh(
      new THREE.BoxGeometry(0.46, naiveH, 0.46),
      naiveColor,
      isCached ? 0.55 : 0.12
    );
    naiveBar.position.set(x, naiveH / 2, -2.0);
    group.add(naiveBar);

    // Front row: KV Cache slot
    const kvColor = isActive ? 0xfbbf24 : isCached ? 0x10b981 : 0x1e293b;
    const kvH = isActive ? 1.55 : isCached ? 1.15 : 0.4;
    const kvSlot = createGlowMesh(
      new THREE.BoxGeometry(0.52, kvH, 0.72),
      kvColor,
      isActive ? 0.95 : isCached ? 0.55 : 0.1,
      { pulse: isActive }
    );
    kvSlot.position.set(x, kvH / 2, 1.4);
    group.add(kvSlot);

    if (isActive && i > 0) {
      for (let j = Math.max(0, i - 3); j < i; j++) {
        const jx = -8.6 + (j / Math.max(visibleCount - 1, 1)) * spanX;
        group.add(
          createEnergyArc(
            new THREE.Vector3(jx, 1.2, 1.4),
            new THREE.Vector3(x, kvH + 0.1, 1.4),
            0.9,
            0x10b981,
            0.035,
            0.85
          )
        );
      }
    }

    if (i === 0 || i === visibleCount - 1 || isActive) {
      group.add(
        createHudBadge([x, isActive ? kvH + 1.05 : kvH + 0.72, 1.9], {
          text: isActive ? `q_${tIdx}` : `KV_${tIdx}`,
          subText: tokens[tIdx] || `T${tIdx}`,
          borderColor: isActive ? '#fbbf24' : isCached ? '#10b981' : '#64748b',
          scale: [1.3, 0.62],
        })
      );
    }
  }

  // Right Pedestal: FlashAttention HBM -> SRAM Tiling Hierarchy
  addStagePedestal(group, 4.9, -0.08, 0, 7.6, 8.2, 0x111827);
  group.add(
    createHudBadge([4.9, 6.75, -3.4], {
      text: 'FlashAttention IO 感知分块',
      subText: `HBM 慢显存 ↔ 片上 SRAM (${tileStep}/4 块)`,
      borderColor: '#38bdf8',
      scale: [3.8, 0.88],
    })
  );

  // Bottom HBM huge slab
  const hbmSlab = createGlowMesh(
    primitive('BoxGeometry(6.2, 0.75, 4.4)', () => new THREE.BoxGeometry(6.2, 0.75, 4.4)),
    0x4338ca,
    0.28,
    { opacity: 0.75 }
  );
  hbmSlab.position.set(4.9, 0.42, 0);
  group.add(hbmSlab);
  group.add(
    createHudBadge([4.9, 0.55, 2.75], {
      text: 'HBM 显存 (~2 TB/s)',
      borderColor: '#818cf8',
      scale: [2.4, 0.65],
    })
  );

  // Top Fast SRAM compute unit (positioned cleanly below header banner)
  const sramActive = mode === 'flash' || mode === 'writeback' || mode === 'done';
  const sramSlab = createGlowMesh(
    primitive('BoxGeometry(3.8, 0.78, 2.3)', () => new THREE.BoxGeometry(3.8, 0.78, 2.3)),
    sramActive ? 0x38bdf8 : 0x0ea5e9,
    sramActive ? 0.95 : 0.42,
    { pulse: sramActive }
  );
  sramSlab.position.set(4.9, 3.65, 0);
  group.add(sramSlab);
  group.add(
    createHudBadge([4.9, 4.55, 0], {
      text: sramActive ? `片上 SRAM 在线 Softmax (Tile ${tileStep})` : '片上 SRAM (~19 TB/s)',
      borderColor: '#38bdf8',
      scale: [3.1, 0.68],
    })
  );

  // 4 tiled KV chunks either waiting in HBM or lifted into SRAM
  const isFlashStage = mode === 'flash' || mode === 'writeback' || mode === 'done';
  for (let b = 0; b < 4; b++) {
    const bx = 2.6 + b * 1.52;
    const isLoaded = mode === 'flash' && b + 1 === tileStep;
    const wasLoaded = (mode === 'flash' || mode === 'writeback') && b + 1 === prevTileStep;
    const isCompleted =
      mode === 'done' ||
      mode === 'writeback' ||
      (mode === 'flash' && b + 1 < tileStep);

    const tileY = isLoaded ? 2.55 : 1.05;
    const prevY = wasLoaded ? 2.55 : 1.05;
    const tileColor = isLoaded ? 0xf59e0b : isCompleted ? 0x10b981 : 0x6366f1;

    const tile = createGlowMesh(
      primitive('BoxGeometry(1.05, 0.48, 1.05)', () => new THREE.BoxGeometry(1.05, 0.48, 1.05)),
      tileColor,
      isLoaded ? 1.05 : isCompleted ? 0.65 : 0.3,
      { pulse: isLoaded }
    );
    tile.position.set(bx, prevY, 0);
    if (isFlashStage && prevY !== tileY) {
      tile.userData.tweenPos = {
        from: new THREE.Vector3(bx, prevY, 0),
        to: new THREE.Vector3(bx, tileY, 0),
        duration: 360,
      };
    } else {
      tile.position.set(bx, tileY, 0);
    }
    group.add(tile);

    if (isLoaded) {
      group.add(
        createEnergyArc(
          new THREE.Vector3(bx, tileY + 0.25, 0),
          new THREE.Vector3(4.9, 3.25, 0),
          0.55,
          0xf59e0b,
          0.055,
          0.95
        )
      );
    }
  }

  if (mode === 'writeback' || mode === 'done') {
    group.add(
      createEnergyArc(
        new THREE.Vector3(4.9, 3.25, 0),
        new THREE.Vector3(7.1, 0.95, 1.15),
        0.9,
        0x10b981,
        0.065,
        0.95
      )
    );
  }
}

// ============================================================================
// 2. GRPO 推理模型强化学习 (DeepSeek-R1 范式, 18 steps)
// ============================================================================
function genGrpoSteps(params: MLHyperParams): VisualizationStep[] {
  const G = params.groupSize === 8 ? 8 : 4;
  const beta = Number((params.klBeta ?? 0.08).toFixed(2));
  const rawRewards8 = [1.0, 0.0, 1.0, 0.0, 1.0, 0.0, 1.0, 0.0];
  const rewards = rawRewards8.slice(0, G);
  const steps: VisualizationStep[] = [];

  // Step 0: Prompt & Group Rollout Init
  steps.push({
    type: 'llm-grpo',
    G,
    beta,
    chainDepth: 0,
    scoredCount: 0,
    rewards,
    advantages: rewards.map(() => 0),
    meanReward: 0,
    phase: 'prompt',
    stageLabel: '1. Prompt 组采样启动',
    tracePhase: 'init',
    traceVars: [
      { name: 'groupSize G', value: String(G), highlight: true },
      { name: 'klBeta β', value: String(beta) },
      { name: 'criticModel', value: '无需 (省 50% 显存)', highlight: true },
    ],
    chartMetric: {
      title: 'GRPO 组平均奖励 vs KL 散度约束',
      primaryLabel: 'Mean Reward',
      secondaryLabel: 'β·KL 惩罚',
      primaryValue: 0.25,
      secondaryValue: 0.01,
    },
    description: `输入复杂数学推理题 Prompt，GRPO 准备并行采样 G = ${G} 条独立思维链（CoT），省去 Critic 价值模型`,
    metrics: { '组采样 G': G, 'β系数': beta, Critic网络: '已省去' },
  });

  // Steps 1..5: Sampling G Chain-of-Thought branches
  for (let s = 1; s <= 5; s++) {
    const chainDepth = s / 5;
    steps.push({
      type: 'llm-grpo',
      G,
      beta,
      chainDepth,
      scoredCount: 0,
      rewards,
      advantages: rewards.map(() => 0),
      meanReward: 0.25 + chainDepth * 0.25,
      phase: 'rollout',
      stageLabel: '2. 并行生成 G 条 CoT 思维链',
      tracePhase: 'forward',
      traceVars: [
        { name: 'cotTokens', value: `${Math.round(chainDepth * 100)}% 已生成`, highlight: true },
        { name: 'branches', value: `${G} 路并行 Rollout` },
        { name: 'criticModel', value: 'None' },
      ],
      chartMetric: {
        title: 'GRPO 组平均奖励 vs KL 散度约束',
        primaryLabel: 'Mean Reward',
        secondaryLabel: 'β·KL 惩罚',
        primaryValue: Number((0.25 + chainDepth * 0.25).toFixed(2)),
        secondaryValue: Number((beta * (0.2 + chainDepth * 0.3)).toFixed(3)),
      },
      description: `策略网络 π_θ 并行推演第 ${s}/5 步思维链分支，部分轨迹涌现自我验算与纠错回溯`,
      metrics: { '组采样 G': G, 推理进度: `${Math.round(chainDepth * 100)}%`, 'β': beta },
    });
  }

  // Steps 6..10: Verifiable Reward + Group Mean Baseline μ
  const meanR = rewards.reduce((a, b) => a + b, 0) / G;
  const stdR = Math.sqrt(
    rewards.reduce((acc, r) => acc + (r - meanR) ** 2, 0) / G + 1e-8
  );
  const finalAdv = rewards.map((r) => (r - meanR) / stdR);

  for (let k = 1; k <= 5; k++) {
    const isBaselineSummary = k === 5;
    const scoredCount = isBaselineSummary
      ? G
      : G === 4
      ? k
      : Math.min(G, k * 2);
    const curAdv = finalAdv.map((a, idx) => (idx < scoredCount ? a : 0));
    const curMean = Number(
      (
        rewards.slice(0, scoredCount).reduce((x, y) => x + y, 0) /
        Math.max(scoredCount, 1)
      ).toFixed(2)
    );
    steps.push({
      type: 'llm-grpo',
      G,
      beta,
      chainDepth: 1,
      scoredCount,
      showBaselineLabel: isBaselineSummary,
      rewards,
      advantages: curAdv,
      meanReward: curMean,
      phase: 'reward',
      stageLabel: '3. 可验证奖励与组均值基线 μ',
      tracePhase: isBaselineSummary ? 'condition' : k <= 2 ? 'loss' : 'condition',
      branchResult: {
        expr: isBaselineSummary
          ? `组均值 μ = ${meanR.toFixed(2)} -> 相对优势 Aᵢ = (rᵢ - μ)/σ`
          : `r_${scoredCount - 1} (${rewards[scoredCount - 1].toFixed(1)}) > μ (${meanR.toFixed(2)})`,
        passed: isBaselineSummary || rewards[scoredCount - 1] > meanR,
      },
      traceVars: [
        { name: 'mean μ', value: meanR.toFixed(2), highlight: true },
        { name: 'std σ', value: stdR.toFixed(2) },
        { name: 'scored', value: `${scoredCount}/${G} 链` },
      ],
      chartMetric: {
        title: 'GRPO 组平均奖励 vs KL 散度约束',
        primaryLabel: 'Mean Reward',
        secondaryLabel: 'β·KL 惩罚',
        primaryValue: curMean,
        secondaryValue: Number((beta * 0.45).toFixed(3)),
      },
      description: isBaselineSummary
        ? `汇总全部 ${G} 条可验证得分并竖起组均值基线面 μ=${meanR.toFixed(
            2
          )}：高于 μ 为正优势 (+1.00)、低于 μ 为负优势 (-1.00)`
        : `单测/答案验证第 ${scoredCount}/${G} 条思维链得 r=${rewards[scoredCount - 1].toFixed(
            1
          )}，动态刷新组内统计`,
      metrics: {
        '均值基线 μ': meanR.toFixed(2),
        '验证链数': `${scoredCount}/${G}`,
        'Aᵢ 正/负': `${Math.ceil(scoredCount / 2)}/${Math.floor(scoredCount / 2)}`,
      },
    });
  }

  // Steps 11..15: Relative Advantage Policy Update & KL Anchor
  for (let u = 1; u <= 5; u++) {
    const meanPerf = Number((0.52 + u * 0.085).toFixed(2));
    const klVal = Number((beta * (0.65 - u * 0.07)).toFixed(3));
    steps.push({
      type: 'llm-grpo',
      G,
      beta,
      chainDepth: 1,
      scoredCount: G,
      showBaselineLabel: true,
      rewards,
      advantages: finalAdv,
      meanReward: meanPerf,
      updateStrength: u / 5,
      phase: 'update',
      stageLabel: '4. 组相对优势 Aᵢ 加权更新',
      tracePhase: u % 2 === 1 ? 'update' : 'loss',
      traceVars: [
        { name: 'A_pos', value: `+${finalAdv[0].toFixed(2)} (绿色强化)`, highlight: true },
        { name: 'A_neg', value: `${finalAdv[1].toFixed(2)} (红色抑制)` },
        { name: 'β·KL', value: String(klVal) },
      ],
      chartMetric: {
        title: 'GRPO 组平均奖励 vs KL 散度约束',
        primaryLabel: 'Mean Reward',
        secondaryLabel: 'β·KL 惩罚',
        primaryValue: meanPerf,
        secondaryValue: klVal,
      },
      description: `GRPO 策略梯度迭代 (${u}/5)：正优势 Aᵢ > 0 绿色正确思维链概率流加粗放大，负优势错链压低，同时由 π_ref KL 锚点牵引稳定`,
      metrics: { '组平均奖励': meanPerf, 'Aᵢ=+1 增益': `+${finalAdv[0].toFixed(2)}`, 'KL 正则': klVal },
    });
  }

  // Steps 16..17: Converged R1 Reasoning Policy
  for (let d = 0; d < 2; d++) {
    steps.push({
      type: 'llm-grpo',
      G,
      beta,
      chainDepth: 1,
      scoredCount: G,
      showBaselineLabel: true,
      rewards,
      advantages: finalAdv,
      meanReward: 0.94 + d * 0.02,
      updateStrength: 1,
      phase: 'done',
      stageLabel: '5. 慢思考推理策略收敛',
      tracePhase: 'done',
      traceVars: [
        { name: 'accuracy', value: `${94 + d * 2}%`, highlight: true },
        { name: 'groupSize G', value: String(G) },
        { name: 'klBeta β', value: String(beta) },
      ],
      chartMetric: {
        title: 'GRPO 组平均奖励 vs KL 散度约束',
        primaryLabel: 'Mean Reward',
        secondaryLabel: 'β·KL 惩罚',
        primaryValue: 0.94 + d * 0.02,
        secondaryValue: Number((beta * 0.25).toFixed(3)),
      },
      description:
        d === 0
          ? '正确思维链分支占据主导概率流，推理模型自发习得反思、拆解与校验的慢思考范式'
          : `GRPO 单轮组相对强化完成 (G=${G}, β=${beta})：无需 Critic 模型实现稳定高效的推理能力跃迁`,
      metrics: { '推理准确率': `${94 + d * 2}%`, '组采样 G': G, 'β': beta },
    });
  }

  return steps;
}

function renderGrpo(group: THREE.Group, step: VisualizationStep) {
  const G: number = step.G || 4;
  const chainDepth: number = step.chainDepth ?? 0;
  const scoredCount: number = step.scoredCount ?? 0;
  const rewards: number[] = step.rewards || [];
  const advantages: number[] = step.advantages || [];
  const updateStrength: number = step.updateStrength ?? 0;
  const phase: string = step.phase || 'prompt';

  addStagePedestal(group, 0, -0.08, 0, 17.5, 11.2, 0x0f172a);

  // Prompt Origin Sphere (Left)
  const promptPos = new THREE.Vector3(-7.0, 2.8, 0);
  const promptOrb = createGlowMesh(primitive('SphereGeometry(0.85, 24, 24)', () => new THREE.SphereGeometry(0.85, 24, 24)), 0x38bdf8, 0.9, {
    pulse: true,
  });
  promptOrb.position.copy(promptPos);
  group.add(promptOrb);
  group.add(
    createHudBadge([-7.0, 4.35, 0], {
      text: '输入推理 Prompt q',
      subText: `并行采样 G=${G} 路 CoT`,
      borderColor: '#38bdf8',
      scale: [2.6, 0.85],
    })
  );

  // Reference policy π_ref KL Anchor floating behind/above
  const refPos = new THREE.Vector3(-4.2, 5.5, -2.6);
  const refOrb = createGlowMesh(primitive('OctahedronGeometry(0.58, 0)', () => new THREE.OctahedronGeometry(0.58, 0)), 0xfbbf24, 0.72, {
    pulse: phase === 'update',
  });
  refOrb.position.copy(refPos);
  group.add(refOrb);
  group.add(createGlowingBeam(promptPos, refPos, 0.04, 0xfbbf24, 0.65));
  group.add(
    createHudBadge([-4.2, 6.55, -2.6], {
      text: `π_ref 参考锚点 (β=${step.beta})`,
      borderColor: '#fbbf24',
      scale: [2.7, 0.7],
    })
  );

  // Group mean plane when scored
  if (scoredCount > 0) {
    const meanPlane = new THREE.Mesh(
      new THREE.PlaneGeometry(11.6, G === 8 ? 10.2 : 8.2),
      new THREE.MeshBasicMaterial({
        color: 0xfbbf24,
        transparent: true,
        opacity: 0.13,
        side: THREE.DoubleSide,
      })
    );
    meanPlane.rotation.x = -Math.PI / 2;
    meanPlane.position.set(1.2, 2.7, 0);
    group.add(meanPlane);

    if (step.showBaselineLabel) {
      group.add(
        createHudBadge([-0.8, 3.35, 4.3], {
          text: `组均值基线 μ = 0.50`,
          borderColor: '#fbbf24',
          scale: [2.3, 0.65],
        })
      );
    }
  }

  // G Chain-of-Thought branches arranged along a gentle 3D arc to eliminate leaf crowding when G=8
  const zSpread = G === 8 ? 9.6 : 6.6;
  for (let i = 0; i < G; i++) {
    const norm = G === 1 ? 0 : i / (G - 1) - 0.5;
    const z = norm * zSpread;
    const isScored = i < scoredCount;
    const adv = advantages[i] ?? 0;
    const isPos = isScored && adv > 0;
    const isNeg = isScored && adv < 0;

    const branchColor = isPos
      ? 0x10b981
      : isNeg
      ? 0xf43f5e
      : 0x38bdf8;
    const staggerY = G === 8 ? (i % 2 === 0 ? 0.35 : -0.35) : 0;
    const leafY = (isPos ? 3.65 : isNeg ? 1.55 : 2.75) + staggerY;
    const fanX = 4.8 + Math.cos(norm * Math.PI * 0.9) * 1.35;
    const numSegments = 3;
    let prevPt = promptPos;

    for (let seg = 1; seg <= numSegments; seg++) {
      const ratio = seg / numSegments;
      if (chainDepth < ratio - 0.15) break;
      const nx = -7.0 + ratio * (fanX + 7.0);
      const ny = 2.8 + (leafY - 2.8) * ratio + Math.sin(seg * 1.6 + i) * 0.22;
      const nz = z * ratio;
      const pt = new THREE.Vector3(nx, ny, nz);

      const radius = isPos
        ? 0.055 + updateStrength * 0.05
        : isNeg
        ? Math.max(0.025, 0.05 - updateStrength * 0.025)
        : 0.045;
      group.add(
        createGlowingBeam(
          prevPt,
          pt,
          radius,
          branchColor,
          isNeg ? 0.42 : 0.92
        )
      );

      const nodeScale = seg === numSegments ? 0.36 : 0.24;
      const node = createGlowMesh(
        new THREE.SphereGeometry(nodeScale, 16, 16),
        branchColor,
        isPos ? 0.95 : isNeg ? 0.35 : 0.7,
        { pulse: isPos && (phase === 'update' || phase === 'done'), phaseOffset: i }
      );
      node.position.copy(pt);
      group.add(node);

      if (seg === numSegments && isScored) {
        const rVal = rewards[i];
        group.add(
          createHudBadge([nx + 0.95, ny + 0.55, nz], {
            text: `r=${rVal.toFixed(1)} ${rVal > 0 ? '✓' : '✗'}`,
            subText: `A=${adv >= 0 ? '+' : ''}${adv.toFixed(2)}`,
            borderColor: rVal > 0 ? '#10b981' : '#f43f5e',
            scale: [1.35, 0.62],
          })
        );
      }
      prevPt = pt;
    }
  }
}

// ============================================================================
// 3. LoRA 低秩自适应微调 (W₀ + B·A, 16 steps)
// ============================================================================
function genLoraSteps(params: MLHyperParams): VisualizationStep[] {
  const rank = [2, 4, 8, 16].includes(params.loraRank) ? params.loraRank : 4;
  const d = 4096;
  const ratioPct = (((2 * d * rank) / (d * d)) * 100).toFixed(2);
  const steps: VisualizationStep[] = [];
  let prevMergeProgress = 0;

  for (let s = 0; s < 16; s++) {
    let stageLabel = '1. 冻结基座 W₀ 与低秩初始化';
    let tracePhase: VisualizationStep['tracePhase'] = 'init';
    let mode: 'init' | 'forward' | 'backward' | 'merge' | 'done' = 'init';
    let mergeProgress = 0;
    let loss = Number((2.45 * Math.exp(-s * 0.16) + 0.14 - Math.log2(rank) * 0.015).toFixed(3));
    let description = '';
    let branchResult: VisualizationStep['branchResult'] | undefined;

    if (s <= 2) {
      stageLabel = '1. 冻结基座 W₀ 与低秩初始化';
      tracePhase = 'init';
      mode = 'init';
      description =
        s === 0
          ? `加载预训练权重 W₀ (${d}×${d}) 并彻底冻结梯度；并联注入低秩旁路 A (r=${rank}×d, 高斯初始化) 与 B (d×r=${rank}, 全 0 初始化)`
          : s === 1
          ? `验证零起点契约：第 0 步 ΔW = B·A = 0，可训练参数占比仅 ${ratioPct}%（对比全量微调压缩 ${(100 / Number(ratioPct)).toFixed(0)}×）`
          : `低秩瓶颈秩 r=${rank} 通道就绪，优化器仅为 A、B 分配极小显存状态`;
    } else if (s <= 6) {
      stageLabel = '2. 双路并行前向传播';
      tracePhase = 'forward';
      mode = 'forward';
      description = `前向传播 (${s - 2}/4)：输入向量 x 同时流经冻结蓝灰主干 W₀x 与旁路降维-升维通道 (α/r)·B(Ax)`;
      if (s === 5) {
        branchResult = { expr: 'W₀.requires_grad == False (主干冻结)', passed: true };
      }
    } else if (s <= 11) {
      stageLabel = '3. 仅旁路 A/B 反向梯度更新';
      tracePhase = s % 2 === 1 ? 'backward' : 'update';
      mode = 'backward';
      description = `反向传播 Step ${s - 6}/5：梯度波束绕过冻结主干 W₀，仅精准更新低秩薄片 A 与 B，Loss 稳步降至 ${loss}`;
    } else if (s <= 14) {
      stageLabel = '4. 等价权重合并 W₀ + (α/r)BA';
      tracePhase = s === 12 ? 'condition' : 'update';
      mode = 'merge';
      mergeProgress = s === 12 ? 0.35 : s === 13 ? 0.72 : 1.0;
      description =
        s < 14
          ? `合并推进 (${Math.round(mergeProgress * 100)}%)：薄片 A/B 携增量 (α/r)BA 向主权重立方体 W₀ 平滑折叠对齐`
          : `合并对齐完成！低秩增量 (α/r)·B·A 直接加回 W₀，彻底消除旁路分支`;
    } else {
      stageLabel = '5. 零额外延迟部署完成';
      tracePhase = 'done';
      mode = 'done';
      mergeProgress = 1.0;
      loss = Number((0.28 - Math.log2(rank) * 0.02).toFixed(3));
      description = `LoRA (rank=${rank}) 部署就绪：仅训练 ${ratioPct}% 参数即达到领域适配，推理零额外延迟且支持多租户热切换`;
    }

    steps.push({
      type: 'llm-lora',
      rank,
      ratioPct,
      loss,
      mode,
      mergeProgress,
      prevMergeProgress,
      stepIdx: s,
      stageLabel,
      tracePhase,
      branchResult,
      traceVars: [
        { name: 'rank r', value: String(rank), highlight: true },
        { name: 'trainable %', value: `${ratioPct}%`, highlight: true },
        { name: 'loss', value: String(loss) },
      ],
      chartMetric: {
        title: 'LoRA 微调收敛 Loss 与参数占比',
        primaryLabel: 'Train Loss',
        secondaryLabel: 'Rank 容差目标',
        primaryValue: loss,
        secondaryValue: 0.25,
      },
      description,
      metrics: { '秩 r': rank, '参数占比': `${ratioPct}%`, Loss: loss },
    });

    prevMergeProgress = mergeProgress;
  }
  return steps;
}

function renderLora(group: THREE.Group, step: VisualizationStep) {
  const rank: number = step.rank || 4;
  const mode: string = step.mode || 'init';
  const ratioPct: string = step.ratioPct || '0.20';
  const mergeProgress: number = step.mergeProgress ?? 0;
  const prevMergeProgress: number = step.prevMergeProgress ?? mergeProgress;
  const merged = mergeProgress >= 0.99;

  addStagePedestal(group, 0, -0.08, 0, 17.5, 9.5, 0x0f172a);

  // Input X Vector Sphere
  const inPos = new THREE.Vector3(-7.0, 2.8, 0);
  const outPos = new THREE.Vector3(7.0, 2.8, 0);
  const inSphere = createGlowMesh(primitive('SphereGeometry(0.62, 20, 20)', () => new THREE.SphereGeometry(0.62, 20, 20)), 0x38bdf8, 0.85, {
    pulse: mode === 'forward',
  });
  inSphere.position.copy(inPos);
  group.add(inSphere);
  group.add(
    createHudBadge([-7.0, 4.0, 0], {
      text: '输入激活 x',
      borderColor: '#38bdf8',
      scale: [1.85, 0.72],
    })
  );

  // Giant Frozen W0 Cube (Back Lane Z = -1.6)
  const w0Pos = new THREE.Vector3(0, 3.0, -1.6);
  const w0Color = merged ? 0x0ea5e9 : 0x475569;
  const w0Cube = createGlowMesh(
    primitive('BoxGeometry(4.4, 4.4, 2.2)', () => new THREE.BoxGeometry(4.4, 4.4, 2.2)),
    w0Color,
    merged ? 0.52 : 0.18,
    { opacity: 0.84 }
  );
  w0Cube.position.copy(w0Pos);
  group.add(w0Cube);

  const wire = new THREE.LineSegments(
    new THREE.EdgesGeometry(primitive('BoxGeometry(4.46, 4.46, 2.26)', () => new THREE.BoxGeometry(4.46, 4.46, 2.26))),
    new THREE.LineBasicMaterial({ color: merged ? 0x38bdf8 : 0x94a3b8 })
  );
  wire.position.copy(w0Pos);
  group.add(wire);

  group.add(
    createHudBadge([0, 5.95, -1.6], {
      text: merged ? 'W_merged = W₀ + (α/r)BA' : '主权重 W₀ (4096×4096)',
      subText: merged ? '已融合合并 · 零额外延迟' : '❄️ 梯度冻结 Frozen (99.8%)',
      borderColor: merged ? '#10b981' : '#94a3b8',
      scale: [3.6, 0.92],
    })
  );

  // Low-Rank Bypass Matrices A (r x d) & B (d x r) sliding smoothly into W0 along Z
  const slabThick = 0.18 + Math.log2(rank) * 0.16;
  const zStart = 2.3;
  const zEnd = -1.2;
  const currZ = zStart + (zEnd - zStart) * mergeProgress;
  const prevZ = zStart + (zEnd - zStart) * prevMergeProgress;

  const aPos = new THREE.Vector3(-2.1, 2.2, currZ);
  const bPos = new THREE.Vector3(2.1, 2.2, currZ);

  const slabA = createGlowMesh(
    new THREE.BoxGeometry(1.1, 3.2, slabThick),
    0xf59e0b,
    mode === 'backward' ? 1.05 : 0.72,
    { pulse: mode === 'backward' }
  );
  slabA.position.set(-2.1, 2.2, prevZ);
  if (prevZ !== currZ) {
    slabA.userData.tweenPos = {
      from: new THREE.Vector3(-2.1, 2.2, prevZ),
      to: aPos.clone(),
      duration: 360,
    };
  }
  group.add(slabA);

  const slabB = createGlowMesh(
    new THREE.BoxGeometry(1.1, 3.2, slabThick),
    0x10b981,
    mode === 'backward' ? 1.05 : 0.72,
    { pulse: mode === 'backward' }
  );
  slabB.position.set(2.1, 2.2, prevZ);
  if (prevZ !== currZ) {
    slabB.userData.tweenPos = {
      from: new THREE.Vector3(2.1, 2.2, prevZ),
      to: bPos.clone(),
      duration: 360,
    };
  }
  group.add(slabB);

  if (merged) {
    group.add(
      createHudBadge([0, 1.0, 1.2], {
        text: 'ΔW = (α/r)BA 已融入 W₀',
        subText: `仅训练 ${ratioPct}% 参数 · 零推理开销`,
        borderColor: '#10b981',
        scale: [3.2, 0.8],
      })
    );
  } else {
    group.add(
      createHudBadge([-2.1, 4.4, currZ], {
        text: `A: d→r (${rank}×d)`,
        subText: `参数占比 ${ratioPct}%`,
        borderColor: '#f59e0b',
        scale: [2.05, 0.78],
      })
    );
    group.add(
      createHudBadge([2.1, 4.4, currZ], {
        text: `B: r→d (d×${rank})`,
        subText: 'B(Ax) 低秩升维',
        borderColor: '#10b981',
        scale: [2.05, 0.78],
      })
    );
  }

  // Output H Sphere
  const outSphere = createGlowMesh(primitive('SphereGeometry(0.68, 22, 22)', () => new THREE.SphereGeometry(0.68, 22, 22)), 0x10b981, 0.88, {
    pulse: mode === 'done',
  });
  outSphere.position.copy(outPos);
  group.add(outSphere);
  group.add(
    createHudBadge([7.0, 4.05, 0], {
      text: '输出 h = W₀x + ΔWx',
      borderColor: '#10b981',
      scale: [2.45, 0.75],
    })
  );

  // Energy flow beams
  group.add(createGlowingBeam(inPos, w0Pos, 0.045, 0x64748b, 0.65));
  group.add(createGlowingBeam(w0Pos, outPos, 0.045, merged ? 0x10b981 : 0x64748b, 0.75));
  if (!merged) {
    group.add(createEnergyArc(inPos, aPos, 0.65, 0xf59e0b, 0.055, 0.92));
    group.add(createGlowingBeam(aPos, bPos, 0.06, 0x38bdf8, 0.9));
    group.add(createEnergyArc(bPos, outPos, 0.65, 0x10b981, 0.055, 0.92));
    if (mode === 'backward') {
      group.add(createEnergyArc(outPos, bPos, 1.5, 0xf43f5e, 0.065, 0.95));
      group.add(createEnergyArc(bPos, aPos, 1.2, 0xf43f5e, 0.065, 0.95));
    }
  }
}

// ============================================================================
// 4. ReAct + MCP 工具调用 Agent 闭环 (15 clean distinct steps)
// ============================================================================
function genReactMcpSteps(): VisualizationStep[] {
  const nodes = [
    { label: '1. Intent', desc: '接收用户复杂多步意图' },
    { label: '2. Thought', desc: '思维链拆分并制定工具规划' },
    { label: '3. MCP Router', desc: '匹配 MCP 工具 Schema 协议' },
    { label: '4. Sandbox', desc: '隔离沙箱执行外部 Tool' },
    { label: '5. Observation', desc: '环境结果写回上下文记忆' },
    { label: '6. Reflect/Out', desc: '自检是否达标或触发重试' },
  ];

  const timeline: Array<{
    nodeIdx: number;
    cycle: number;
    stageLabel: string;
    phase: VisualizationStep['tracePhase'];
    conf: number;
    ground: number;
    memoryPulse?: boolean;
    desc: string;
    branch?: VisualizationStep['branchResult'];
  }> = [
    { nodeIdx: 0, cycle: 1, stageLabel: '1. 意图解析与上下文', phase: 'init', conf: 18, ground: 10, desc: '用户提出跨库数据分析请求，Agent 初始化短期工作记忆 Context₀' },
    { nodeIdx: 1, cycle: 1, stageLabel: '1. 意图解析与上下文', phase: 'loop-outer', conf: 28, ground: 15, desc: 'Thought₁：判断仅靠静态权重无法获取实时订单库统计，决策调用外部工具' },
    { nodeIdx: 2, cycle: 1, stageLabel: '2. MCP 路由与沙箱首调', phase: 'forward', conf: 36, ground: 25, desc: 'MCP Router：发现 mcp.sql_query 工具 Schema，生成结构化调用参数' },
    { nodeIdx: 3, cycle: 1, stageLabel: '2. MCP 路由与沙箱首调', phase: 'forward', conf: 42, ground: 35, desc: 'Tool Sandbox：在受控只读数据库沙箱执行初次查询语句' },
    { nodeIdx: 4, cycle: 1, stageLabel: '3. 观察错误与反思纠偏', phase: 'condition', conf: 38, ground: 45, desc: 'Observation₁：沙箱返回错误 ERR:missing_status_filter，写回记忆避免重复踩坑', branch: { expr: 'obs.startsWith("OK:")', passed: false } },
    { nodeIdx: 5, cycle: 1, stageLabel: '3. 观察错误与反思纠偏', phase: 'update', conf: 48, ground: 55, desc: 'Reflection：读取报错上下文，自我反思并修正 SQL 条件 status = "HIGH_RISK"' },
    { nodeIdx: 1, cycle: 2, stageLabel: '3. 观察错误与反思纠偏', phase: 'loop-outer', conf: 58, ground: 62, desc: 'Thought₂：规划第 2 轮重试，并追加文档指标校验工具交叉核验口径' },
    { nodeIdx: 2, cycle: 2, stageLabel: '4. 二次重试与证据写回', phase: 'forward', conf: 67, ground: 72, desc: 'MCP Router：二次路由至 mcp.sql_query + mcp.doc_verify 校验指标定义' },
    { nodeIdx: 3, cycle: 2, stageLabel: '4. 二次重试与证据写回', phase: 'forward', conf: 75, ground: 82, desc: 'Tool Sandbox：隔离执行修正后查询，毫秒级返回 rows=3, total_risk=42' },
    { nodeIdx: 4, cycle: 2, stageLabel: '4. 二次重试与证据写回', phase: 'condition', conf: 83, ground: 90, desc: 'Observation₂：校验通过 (OK:rows=3,val=42)，事实证据写入中央 Context Memory', branch: { expr: 'obs.startsWith("OK:")', passed: true } },
    { nodeIdx: 4, cycle: 2, stageLabel: '4. 二次重试与证据写回', phase: 'update', conf: 89, ground: 95, memoryPulse: true, desc: 'Context Memory 融合：把第 1 轮纠错记录与第 2 轮精确结果汇总进长期上下文中枢' },
    { nodeIdx: 5, cycle: 2, stageLabel: '5. 事实验证与终答输出', phase: 'condition', conf: 94, ground: 98, desc: '终止门控检验：关键子目标全部达成且指标无冲突，退出 ReAct 循环', branch: { expr: 'goalSatisfied == true -> 退出工具循环', passed: true } },
    { nodeIdx: 5, cycle: 2, stageLabel: '5. 事实验证与终答输出', phase: 'update', conf: 97, ground: 100, desc: '引用封装：附加只读表快照来源与 MCP Tool Trace，杜绝数值幻觉' },
    { nodeIdx: 5, cycle: 2, stageLabel: '5. 事实验证与终答输出', phase: 'done', conf: 99, ground: 100, desc: 'Final Answer 输出：向用户呈现带精确数据、依据与 MCP 工具溯源的可信结论' },
    { nodeIdx: 0, cycle: 2, stageLabel: '5. 事实验证与终答输出', phase: 'done', conf: 100, ground: 100, desc: 'ReAct + MCP 闭环结束：圆满返回给用户端（规划 → MCP调用 → 沙箱自愈 → 有据终答）' },
  ];

  return timeline.map((item, idx) => ({
    type: 'llm-react-mcp',
    activeNode: item.nodeIdx,
    prevNode: idx > 0 ? timeline[idx - 1].nodeIdx : item.nodeIdx,
    cycle: item.cycle,
    memoryPulse: Boolean(item.memoryPulse),
    stepIdx: idx,
    nodes,
    stageLabel: item.stageLabel,
    tracePhase: item.phase,
    branchResult: item.branch,
    traceVars: [
      { name: 'cycle', value: `Round #${item.cycle}`, highlight: true },
      { name: 'station', value: nodes[item.nodeIdx].label, highlight: true },
      { name: 'grounding', value: `${item.ground}%` },
    ],
    chartMetric: {
      title: 'Agent 任务置信度与证据接地率 (%)',
      primaryLabel: '任务置信度 %',
      secondaryLabel: '证据接地率 %',
      primaryValue: item.conf,
      secondaryValue: item.ground,
    },
    description: item.desc,
    metrics: { '闭环轮次': `第 ${item.cycle} 轮`, '当前站台': nodes[item.nodeIdx].label, '置信度': `${item.conf}%` },
  }));
}

function renderReactMcp(group: THREE.Group, step: VisualizationStep) {
  const activeNode: number = step.activeNode ?? 0;
  const prevNode: number = step.prevNode ?? activeNode;
  const cycle: number = step.cycle || 1;
  const nodes: Array<{ label: string; desc: string }> = step.nodes || [];
  const radius = 5.4;

  addStagePedestal(group, 0, -0.1, 0, 15.5, 14.0, 0x0f172a);

  // Glowing circular command track
  const ring = createGlowMesh(new THREE.TorusGeometry(radius, 0.08, 12, 64), 0x38bdf8, 0.45);
  ring.rotation.x = Math.PI / 2;
  ring.position.set(0, 1.4, 0);
  group.add(ring);

  // Central Context Memory Core
  const core = createGlowMesh(
    primitive('OctahedronGeometry(1.18, 1)', () => new THREE.OctahedronGeometry(1.18, 1)),
    step.memoryPulse || cycle === 2 ? 0x10b981 : 0xa855f7,
    step.memoryPulse ? 1.05 : 0.72,
    { pulse: true }
  );
  core.position.set(0, 2.2, 0);
  group.add(core);
  group.add(
    createHudBadge([0, 3.85, 0], {
      text: 'Context 记忆中枢',
      subText: step.memoryPulse ? '证据汇总融合中 ✓' : `第 ${cycle} 轮观察实时写入`,
      borderColor: cycle === 2 ? '#10b981' : '#a855f7',
      scale: [2.7, 0.85],
    })
  );

  const stationColors = [0x38bdf8, 0xfbbf24, 0x0ea5e9, 0xa855f7, 0x10b981, 0x10b981];
  const nodePositions: THREE.Vector3[] = [];

  nodes.forEach((nd, i) => {
    const angle = (i / Math.max(nodes.length, 1)) * Math.PI * 2 - Math.PI / 2;
    const x = Math.cos(angle) * radius;
    const z = Math.sin(angle) * radius;
    const isAct = i === activeNode;
    const isErrNode = cycle === 1 && activeNode === 4 && i === 4;
    const color = isErrNode ? 0xf43f5e : stationColors[i % stationColors.length];
    const pos = new THREE.Vector3(x, isAct ? 2.25 : 1.55, z);
    nodePositions.push(pos);

    const pedestal = createGlowMesh(
      new THREE.CylinderGeometry(0.75, 0.92, isAct ? 1.5 : 0.9, 20),
      color,
      isAct ? 1.05 : 0.35,
      { pulse: isAct }
    );
    pedestal.position.set(x, (isAct ? 1.5 : 0.9) / 2, z);
    group.add(pedestal);

    group.add(
      createGlowingBeam(
        new THREE.Vector3(x, 1.35, z),
        new THREE.Vector3(0, 2.2, 0),
        isAct ? 0.055 : 0.02,
        color,
        isAct ? 0.92 : 0.25
      )
    );

    group.add(
      createHudBadge([x, isAct ? 3.25 : 2.35, z], {
        text: nd.label,
        borderColor: isErrNode ? '#f43f5e' : isAct ? '#fbbf24' : '#38bdf8',
        scale: [2.15, 0.72],
      })
    );
  });

  // Traveling Agent Photon Orb smoothly tweened from prevNode -> activeNode
  const toBase = nodePositions[activeNode] || new THREE.Vector3(0, 2.2, -radius);
  const fromBase = nodePositions[prevNode] || toBase;
  const toOrbPos = new THREE.Vector3(toBase.x, toBase.y + 0.65, toBase.z);
  const fromOrbPos = new THREE.Vector3(fromBase.x, fromBase.y + 0.65, fromBase.z);

  const orb = createGlowMesh(primitive('SphereGeometry(0.42, 20, 20)', () => new THREE.SphereGeometry(0.42, 20, 20)), 0xfbbf24, 1.15, {
    pulse: true,
  });
  if (prevNode !== activeNode) {
    orb.position.copy(fromOrbPos);
    orb.userData.tweenPos = {
      from: fromOrbPos,
      to: toOrbPos,
      duration: 360,
    };
    group.add(createEnergyArc(fromOrbPos, toOrbPos, 1.1, 0xfbbf24, 0.05, 0.88));
  } else {
    orb.position.copy(toOrbPos);
  }
  group.add(orb);
}

// ============================================================================
// 5. RoPE 旋转位置编码 (Dual-Frequency Coplanar Complex Rings, 16 distinct steps)
// ============================================================================
function genRopeSteps(): VisualizationStep[] {
  const steps: VisualizationStep[] = [];
  const pairs: Array<[number, number, string, VisualizationStep['tracePhase']]> = [
    [0, 0, '1. 复平面旋转编码基元', 'init'],
    [1, 1, '1. 复平面旋转编码基元', 'forward'],
    [2, 1, '2. 相对距离 Δ=1 旋转', 'forward'],
    [3, 1, '2. 相对距离 Δ=2 验证', 'forward'],
    [4, 2, '2. 相对距离 Δ=2 平移不变', 'condition'],
    [5, 3, '2. 相对距离 Δ=2 平移不变', 'condition'],
    [6, 4, '3. 长距 Δ=2 恒等内积', 'update'],
    [7, 1, '3. 远距衰减 Δ=6 检验', 'update'],
    [4, 4, '3. 同位 Δ=0 最大共振', 'condition'],
    [5, 2, '4. 多频高低轨协同 Δ=3', 'forward'],
    [6, 3, '4. 多频高低轨协同 Δ=3', 'forward'],
    [7, 4, '4. 多频高低轨协同 Δ=3', 'update'],
    [3, 0, '4. 多频高低轨协同 Δ=3', 'update'],
    [6, 2, '5. 长上下文 YaRN 外推对比', 'update'],
    [7, 3, '5. 长上下文 YaRN 外推对比', 'done'],
    [5, 2, '5. 长上下文 YaRN 外推对比', 'done'],
  ];

  pairs.forEach(([m, n, stageLabel, phase], idx) => {
    const theta0 = 0.55;
    const relAngleDeg = Math.round((((m - n) * theta0 * 180) / Math.PI) * 10) / 10;
    const dotVal = Number((1.25 * Math.cos((m - n) * theta0)).toFixed(3));
    steps.push({
      type: 'llm-rope',
      posM: m,
      posN: n,
      theta0,
      theta1: 0.16,
      stepIdx: idx,
      stageLabel,
      tracePhase: phase,
      branchResult:
        m - n === 2 || m - n === 3 || m - n === 4
          ? { expr: `dot(m=${m},n=${n}) 严格仅依赖相对距离 Δ=${m - n}`, passed: true }
          : undefined,
      traceVars: [
        { name: 'Query pos m', value: String(m), highlight: true },
        { name: 'Key pos n', value: String(n), highlight: true },
        { name: 'rel angle', value: `${relAngleDeg}°` },
      ],
      chartMetric: {
        title: 'RoPE 相对位置内积与夹角演化',
        primaryLabel: 'Q·K 内积',
        secondaryLabel: 'Δ=m-n',
        primaryValue: dotVal,
        secondaryValue: m - n,
      },
      description: `位置 m=${m} 与 n=${n} 沿各自复平面圆环旋转 m·θ 与 n·θ，夹角 Δθ = ${(m - n)}θ₀ (${relAngleDeg}°)，内积 ${dotVal} 严格平移不变`,
      metrics: { 'Query m': m, 'Key n': n, '相对距离 Δ': m - n, 'Q·K 点积': dotVal },
    });
  });

  return steps;
}

function renderRope(group: THREE.Group, step: VisualizationStep) {
  const m: number = step.posM ?? 3;
  const n: number = step.posN ?? 1;
  const theta0: number = step.theta0 ?? 0.55;
  const theta1: number = step.theta1 ?? 0.16;
  const slots = 8;

  addStagePedestal(group, 0, -0.08, -1.2, 17.5, 9.6, 0x0f172a);

  for (let p = 0; p < slots; p++) {
    const x = -7.0 + p * 2.0;
    const isM = p === m;
    const isN = p === n;
    const color = isM && isN ? 0x10b981 : isM ? 0x38bdf8 : isN ? 0xf59e0b : 0x334155;

    // Front Plane (Z = +0.4): High-frequency subspace θ₀ (strictly XY planar)
    const zFront = 0.4;
    const r0 = 0.82;
    const disk = createGlowMesh(
      new THREE.TorusGeometry(r0, isM || isN ? 0.08 : 0.035, 12, 32),
      color,
      isM || isN ? 0.95 : 0.25,
      { pulse: isM || isN }
    );
    disk.position.set(x, 2.7, zFront);
    group.add(disk);

    const ang0 = p * theta0;
    const vecEnd0 = new THREE.Vector3(
      x + Math.cos(ang0) * r0,
      2.7 + Math.sin(ang0) * r0,
      zFront
    );
    group.add(
      createGlowingBeam(
        new THREE.Vector3(x, 2.7, zFront),
        vecEnd0,
        isM || isN ? 0.055 : 0.025,
        color,
        isM || isN ? 0.95 : 0.45
      )
    );
    const tip0 = createGlowMesh(
      new THREE.SphereGeometry(isM || isN ? 0.17 : 0.095, 12, 12),
      color,
      isM || isN ? 1.0 : 0.35
    );
    tip0.position.copy(vecEnd0);
    group.add(tip0);

    // Back Plane (Z = -2.8): Low-frequency subspace θ₁ (slow rotation for long context)
    const zBack = -2.8;
    const r1 = 0.66;
    const backCol = isM || isN ? 0xa855f7 : 0x1e293b;
    const diskBack = createGlowMesh(
      new THREE.TorusGeometry(r1, isM || isN ? 0.06 : 0.025, 10, 28),
      backCol,
      isM || isN ? 0.82 : 0.18
    );
    diskBack.position.set(x, 2.7, zBack);
    group.add(diskBack);

    const ang1 = p * theta1;
    const vecEnd1 = new THREE.Vector3(
      x + Math.cos(ang1) * r1,
      2.7 + Math.sin(ang1) * r1,
      zBack
    );
    group.add(
      createGlowingBeam(
        new THREE.Vector3(x, 2.7, zBack),
        vecEnd1,
        isM || isN ? 0.045 : 0.02,
        backCol,
        isM || isN ? 0.9 : 0.35
      )
    );

    group.add(
      createHudBadge([x, 0.9, zFront + 0.35], {
        text: isM && isN ? `m=n=${p}` : isM ? `Q(m=${p})` : isN ? `K(n=${p})` : `pos ${p}`,
        borderColor: isM ? '#38bdf8' : isN ? '#f59e0b' : '#475569',
        scale: [1.32, 0.58],
      })
    );
  }

  group.add(
    createHudBadge([-4.8, 4.9, -2.8], {
      text: '低频子空间 θ₁ (管长程外推)',
      borderColor: '#a855f7',
      scale: [3.1, 0.68],
    })
  );

  // Relative invariance glowing arc between Q(m) and K(n)
  if (m !== n) {
    const xm = -7.0 + m * 2.0;
    const xn = -7.0 + n * 2.0;
    group.add(
      createEnergyArc(
        new THREE.Vector3(xm, 3.65, 0.4),
        new THREE.Vector3(xn, 3.65, 0.4),
        1.5,
        0x10b981,
        0.075,
        0.95
      )
    );
    group.add(
      createHudBadge([(xm + xn) / 2, 5.75, 0.4], {
        text: `相对相角 (m-n)θ = ${m - n}θ`,
        subText: '双指针同步右移，相对内积严格不变！',
        borderColor: '#10b981',
        scale: [3.4, 0.88],
      })
    );
  }
}

// ============================================================================
// 6. Speculative Decoding 投机采样加速 (16 exact distinct steps)
// ============================================================================
interface SpecTokenItem {
  text: string;
  status: 'draft' | 'accept' | 'reject' | 'discard' | 'resample' | 'bonus';
}

function genSpeculativeSteps(): VisualizationStep[] {
  const steps: VisualizationStep[] = [];

  const pushSpec = (opts: {
    items: SpecTokenItem[];
    phase: string;
    round: number;
    targetCalls: number;
    totalOut: number;
    stageLabel: string;
    tracePhase: VisualizationStep['tracePhase'];
    branch?: VisualizationStep['branchResult'];
    vars: VisualizationStep['traceVars'];
    desc: string;
  }) => {
    const speedup =
      opts.targetCalls > 0
        ? Number((opts.totalOut / opts.targetCalls).toFixed(2))
        : 1.0;
    steps.push({
      type: 'llm-speculative',
      tokenItems: opts.items,
      phase: opts.phase,
      round: opts.round,
      stageLabel: opts.stageLabel,
      tracePhase: opts.tracePhase,
      branchResult: opts.branch,
      traceVars: opts.vars,
      chartMetric: {
        title: '投机采样无损加速倍率 (×)',
        primaryLabel: '实际提速倍数',
        secondaryLabel: '理想基准 1.0×',
        primaryValue: speedup,
        secondaryValue: 1.0,
      },
      description: opts.desc,
      metrics: {
        大模型前向: opts.targetCalls,
        累计Token: opts.totalOut,
        实测提速: `${speedup}×`,
      },
    });
  };

  // Step 0: Init
  pushSpec({
    items: [],
    phase: 'init',
    round: 1,
    targetCalls: 0,
    totalOut: 0,
    stageLabel: '1. 草稿+目标双塔初始化',
    tracePhase: 'init',
    vars: [
      { name: 'draft K', value: '4 tokens/step', highlight: true },
      { name: 'targetCalls', value: '0' },
      { name: 'speedup', value: '1.00×' },
    ],
    desc: '挂载轻量 Draft 小模型 (0.5B) 与 70B 大模型：小模型连吐 K=4 候选词，大模型单步 Batch 并行验收',
  });

  // Steps 1..4: Round 1 Draft K=4
  const r1Draft = ['def', 'quick', '_sort', '(arr'];
  for (let k = 1; k <= 4; k++) {
    pushSpec({
      items: r1Draft.slice(0, k).map((text) => ({ text, status: 'draft' })),
      phase: 'draft',
      round: 1,
      targetCalls: 0,
      totalOut: 0,
      stageLabel: '2. 第1轮草稿连猜 4 词',
      tracePhase: 'loop-outer',
      vars: [
        { name: 'draftIdx', value: `t=${k}/4`, highlight: true },
        { name: 'token', value: `"${r1Draft[k - 1]}"`, highlight: true },
      ],
      desc: `Round 1：草稿小模型高速连猜第 ${k}/4 个候选词 "${r1Draft[k - 1]}"，无需调用 70B 主模型`,
    });
  }

  // Step 5: Target verify pos 0 ("def" accepted)
  pushSpec({
    items: [
      { text: 'def', status: 'accept' },
      { text: 'quick', status: 'draft' },
      { text: '_sort', status: 'draft' },
      { text: '(arr', status: 'draft' },
    ],
    phase: 'verify',
    round: 1,
    targetCalls: 1,
    totalOut: 1,
    stageLabel: '3. 第1轮并行校验与重采样',
    tracePhase: 'condition',
    branch: { expr: 'pos 0 "def": p/q >= u -> 接收 ✓', passed: true },
    vars: [
      { name: 'targetForward', value: '#1 (并行验 4 词)', highlight: true },
      { name: 'verifyPos', value: '0 ("def" ✓)' },
    ],
    desc: '70B 主模型 1 次前向同时算出全部 logits：第 0 位 "def" 满足 u ≤ min(1, p/q)，无损接收！',
  });

  // Step 6: Target verify pos 1 ("quick" accepted)
  pushSpec({
    items: [
      { text: 'def', status: 'accept' },
      { text: 'quick', status: 'accept' },
      { text: '_sort', status: 'draft' },
      { text: '(arr', status: 'draft' },
    ],
    phase: 'verify',
    round: 1,
    targetCalls: 1,
    totalOut: 2,
    stageLabel: '3. 第1轮并行校验与重采样',
    tracePhase: 'condition',
    branch: { expr: 'pos 1 "quick": p/q >= u -> 接收 ✓', passed: true },
    vars: [
      { name: 'accepted', value: '2 / 4 连续接收', highlight: true },
      { name: 'verifyPos', value: '1 ("quick" ✓)' },
    ],
    desc: '并行校验第 1 位 "quick" 通过接收，继续核查第 2 位 "_sort"',
  });

  // Step 7: Pos 2 rejected ("_sort" -> resample "_merge"), pos 3 discarded
  pushSpec({
    items: [
      { text: 'def', status: 'accept' },
      { text: 'quick', status: 'accept' },
      { text: '_sort', status: 'reject' },
      { text: '(arr', status: 'discard' },
      { text: '_merge', status: 'resample' },
    ],
    phase: 'resample',
    round: 1,
    targetCalls: 1,
    totalOut: 3,
    stageLabel: '3. 第1轮并行校验与重采样',
    tracePhase: 'update',
    branch: { expr: 'pos 2 "_sort" 拒绝 -> 废弃后缀并重采样 "_merge"', passed: false },
    vars: [
      { name: 'rejectedPos', value: '2 ("_sort" ✗)', highlight: true },
      { name: 'resampled', value: '"_merge" (norm(p-q)+)', highlight: true },
      { name: 'speedup', value: '3.00×' },
    ],
    desc: '第 2 位 "_sort" 触发拒绝：丢弃其后草稿 "(arr"，并从差分布 norm(max(0, p-q)) 无偏重采样出 "_merge"',
  });

  // Step 8: Round 1 commit 3 tokens (def, quick, _merge)
  pushSpec({
    items: [
      { text: 'def', status: 'accept' },
      { text: 'quick', status: 'accept' },
      { text: '_merge', status: 'resample' },
    ],
    phase: 'commit',
    round: 1,
    targetCalls: 1,
    totalOut: 3,
    stageLabel: '3. 第1轮并行校验与重采样',
    tracePhase: 'done',
    vars: [
      { name: 'round1Out', value: 'def quick_merge (3词)', highlight: true },
      { name: 'speedup', value: '3.00×' },
    ],
    desc: '第 1 轮 1 次大模型调用净推进 3 个无损 Token，严格等价于主模型自回归采样',
  });

  // Steps 9..12: Round 2 Draft K=4
  const r2Draft = ['(arr', '):', 'if', 'len'];
  for (let k = 1; k <= 4; k++) {
    pushSpec({
      items: r2Draft.slice(0, k).map((text) => ({ text, status: 'draft' })),
      phase: 'draft',
      round: 2,
      targetCalls: 1,
      totalOut: 3,
      stageLabel: '4. 第2轮草稿与全中 Bonus',
      tracePhase: 'loop-outer',
      vars: [
        { name: 'draftIdx', value: `t=${k}/4`, highlight: true },
        { name: 'token', value: `"${r2Draft[k - 1]}"`, highlight: true },
      ],
      desc: `Round 2：从 "_merge" 续写，草稿模型高速连猜第 ${k}/4 个候选词 "${r2Draft[k - 1]}"`,
    });
  }

  // Step 13: Round 2 Target verify partial prefix
  pushSpec({
    items: [
      { text: '(arr', status: 'accept' },
      { text: '):', status: 'accept' },
      { text: 'if', status: 'draft' },
      { text: 'len', status: 'draft' },
    ],
    phase: 'verify',
    round: 2,
    targetCalls: 2,
    totalOut: 5,
    stageLabel: '4. 第2轮草稿与全中 Bonus',
    tracePhase: 'condition',
    branch: { expr: '第2轮前 2 词验证通过，继续批量检验', passed: true },
    vars: [
      { name: 'targetForward', value: '#2', highlight: true },
      { name: 'totalOut', value: '5 tokens' },
    ],
    desc: '大模型执行第 2 次 Batch 并行验证，前 2 位 "(arr", "):" 全部匹配主模型分布',
  });

  // Step 14: All 4 accepted + free Bonus token "pivot"
  pushSpec({
    items: [
      { text: '(arr', status: 'accept' },
      { text: '):', status: 'accept' },
      { text: 'if', status: 'accept' },
      { text: 'len', status: 'accept' },
      { text: 'pivot', status: 'bonus' },
    ],
    phase: 'bonus',
    round: 2,
    targetCalls: 2,
    totalOut: 8,
    stageLabel: '5. 全接收 Bonus 与 4× 提速收敛',
    tracePhase: 'done',
    branch: { expr: '4/4 全部接收 + 免费 Bonus Token "pivot"!', passed: true },
    vars: [
      { name: 'accepted', value: '4/4 + 1 Bonus', highlight: true },
      { name: 'totalOut', value: '8 tokens', highlight: true },
      { name: 'speedup', value: '4.00×' },
    ],
    desc: '4/4 全部通过并白赚第 5 个 Bonus Token "pivot"！单步大模型直接推进 5 个无损 Token',
  });

  // Step 15: Final summary
  pushSpec({
    items: [
      { text: '(arr', status: 'accept' },
      { text: '):', status: 'accept' },
      { text: 'if', status: 'accept' },
      { text: 'len', status: 'accept' },
      { text: 'pivot', status: 'bonus' },
    ],
    phase: 'done',
    round: 2,
    targetCalls: 2,
    totalOut: 8,
    stageLabel: '5. 全接收 Bonus 与 4× 提速收敛',
    tracePhase: 'done',
    vars: [
      { name: 'targetCalls', value: '仅 2 次前向', highlight: true },
      { name: 'losslessTokens', value: '8 tokens (4.00×)', highlight: true },
    ],
    desc: 'Speculative Decoding 收官：仅用 2 次 70B 主模型前向便无损输出 8 个精确 Token（实测 4.00× 加速）',
  });

  return steps;
}

function renderSpeculative(group: THREE.Group, step: VisualizationStep) {
  const items: SpecTokenItem[] = step.tokenItems || [];
  const phase: string = step.phase || 'init';

  addStagePedestal(group, 0, -0.08, 0, 18.2, 9.2, 0x0f172a);

  // Left: Compact Draft Model Tower (0.5B)
  const draftTower = createGlowMesh(
    primitive('CylinderGeometry(0.9, 1.15, 2.35, 24)', () => new THREE.CylinderGeometry(0.9, 1.15, 2.35, 24)),
    0xf59e0b,
    0.72,
    { pulse: phase === 'draft' }
  );
  draftTower.position.set(-7.2, 1.3, 0);
  group.add(draftTower);
  group.add(
    createHudBadge([-7.2, 3.25, 0], {
      text: '草稿小模型 q (0.5B)',
      subText: '极速连吐 K=4 候选词',
      borderColor: '#f59e0b',
      scale: [2.4, 0.8],
    })
  );

  // Right: Giant Target Model Tower (70B Parallel Verifier)
  const targetTower = createGlowMesh(
    primitive('BoxGeometry(2.2, 4.7, 3.0)', () => new THREE.BoxGeometry(2.2, 4.7, 3.0)),
    0x6366f1,
    phase === 'verify' || phase === 'bonus' || phase === 'resample' ? 0.85 : 0.35,
    { pulse: phase === 'verify' }
  );
  targetTower.position.set(7.2, 2.45, 0);
  group.add(targetTower);
  group.add(
    createHudBadge([7.2, 5.55, 0], {
      text: '主模型 Verifier p (70B)',
      subText: '1 次 Batch 并行验证全部位置',
      borderColor: '#818cf8',
      scale: [2.8, 0.82],
    })
  );

  const colorMap: Record<SpecTokenItem['status'], { hex: number; border: string; sub: string }> = {
    draft: { hex: 0xfbbf24, border: '#fbbf24', sub: '草稿猜测' },
    accept: { hex: 0x10b981, border: '#10b981', sub: '✓ 接收' },
    reject: { hex: 0xf43f5e, border: '#f43f5e', sub: '✗ 拒绝' },
    discard: { hex: 0x475569, border: '#64748b', sub: '已丢弃' },
    resample: { hex: 0x38bdf8, border: '#38bdf8', sub: '重采样替代' },
    bonus: { hex: 0x38bdf8, border: '#38bdf8', sub: 'Bonus 奖励词' },
  };

  items.forEach((it, idx) => {
    const x = -3.7 + idx * 1.85;
    const cfg = colorMap[it.status];
    const isDim = it.status === 'discard';
    const isChecked = it.status !== 'draft';
    const y = it.status === 'resample' ? 2.55 : 1.65;

    const cube = createGlowMesh(
      primitive('BoxGeometry(1.05, 1.05, 1.05)', () => new THREE.BoxGeometry(1.05, 1.05, 1.05)),
      cfg.hex,
      isDim ? 0.12 : isChecked ? 0.92 : 0.62,
      {
        opacity: isDim ? 0.42 : 1,
        pulse: it.status === 'resample' || it.status === 'bonus' || (it.status === 'draft' && idx === items.length - 1),
      }
    );
    cube.position.set(x, y, 0);
    group.add(cube);

    if (!isDim) {
      group.add(
        createGlowingBeam(
          new THREE.Vector3(-6.0, 1.5, 0),
          new THREE.Vector3(x, y, 0),
          0.025,
          0xf59e0b,
          0.35
        )
      );
    }

    if (isChecked && !isDim) {
      group.add(
        createEnergyArc(
          new THREE.Vector3(6.0, 3.6, 0),
          new THREE.Vector3(x, y + 0.55, 0),
          1.2,
          cfg.hex,
          0.045,
          0.88
        )
      );
    }

    group.add(
      createHudBadge([x, y + 1.28, 0], {
        text: it.text,
        subText: cfg.sub,
        borderColor: cfg.border,
        scale: [1.36, 0.66],
      })
    );
  });
}
