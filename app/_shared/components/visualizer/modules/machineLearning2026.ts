import { primitive } from '../core/HudSpriteCache';
import * as THREE from 'three';
import { VisualizationStep } from '../types';
import {
  createEnergyArc,
  createGlowingBeam,
  createGlowMesh,
  createHudBadge,
} from '../core/HudSpriteCache';

export function generateMachineLearning2026Steps(
  algorithm: string
): VisualizationStep[] {
  switch (algorithm) {
    case 'flow-matching':
      return genFlowMatchingSteps();
    case 'xgboost':
      return genXgboostSteps();
    default:
      return genFlowMatchingSteps();
  }
}

export function renderMachineLearning2026(
  group: THREE.Group,
  step: VisualizationStep
) {
  switch (step.type) {
    case 'ml-flow-matching':
      renderFlowMatching(group, step);
      break;
    case 'ml-xgboost':
      renderXgboost(group, step);
      break;
  }
}

function addMlStagePlate(group: THREE.Group, w = 17.5, d = 9.5) {
  const plate = new THREE.Mesh(
    new THREE.BoxGeometry(w, 0.16, d),
    new THREE.MeshStandardMaterial({
      color: 0x0f172a,
      metalness: 0.72,
      roughness: 0.28,
      transparent: true,
      opacity: 0.8,
    })
  );
  plate.position.set(0, -0.08, 0);
  group.add(plate);
}

// ============================================================================
// 1. Flow Matching / Rectified Flow 流匹配生成 (18 steps)
// ============================================================================
function genFlowMatchingSteps(): VisualizationStep[] {
  const steps: VisualizationStep[] = [];
  const totalEuler = 10;
  let prevDiffFrac = 0;
  let prevFlowFrac = 0;

  for (let s = 0; s < 18; s++) {
    const t = s === 0 ? 0 : Math.min(1.0, Number(((s / 17)).toFixed(2)));
    // Curved Diffusion SDE trajectory vs Straight Rectified Flow ODE trajectory
    const diffFrac = s < 14 ? Math.min(0.88, s / 16) : Math.min(1.0, s / 17);
    const flowFrac = s === 0 ? 0 : Math.min(1.0, Number((s / 12).toFixed(2)));

    let stageLabel = '1. 高斯先验噪声分布 x₀';
    let phase: VisualizationStep['tracePhase'] = 'init';
    let branch: VisualizationStep['branchResult'] | undefined;
    let desc = '';

    if (s <= 1) {
      stageLabel = '1. 高斯先验噪声分布 x₀';
      phase = 'init';
      desc =
        s === 0
          ? '初始化标准高斯噪声点云 x₀ ~ N(0, I)：后方对比传统 Diffusion 弯曲 SDE 轨道，前方构建 Rectified Flow 直线速度场'
          : '构造线性插值路径 x_t = (1 - t)x₀ + t·x₁，目标速度常矢量场 v_θ(x_t, t) = x₁ - x₀';
    } else if (s <= 6) {
      stageLabel = '2. 直线速度场回归与前 4 步 Euler';
      phase = 'forward';
      desc = `ODE 步进 t=${t}：Rectified Flow 粒子沿翠绿色直线高铁高速飞跃 ${Math.round(
        flowFrac * 100
      )}%，同期传统扩散 SDE 仍在高曲率弯路中大幅抖动`;
    } else if (s <= 12) {
      stageLabel = '3. 流匹配 4~8 步直达流形';
      phase = s <= 9 ? 'condition' : 'update';
      desc =
        s === 12
          ? '仅用极少步数！前方 Flow Matching 粒子已 100% 收敛至目标数据流形 x₁，而传统 Diffusion 仍残留显著弯曲噪声偏差！'
          : `流匹配大跨步积分 (${s}/12)：v_θ 恒定方向保证 Δt = 0.25 极少步也不发生轨道漂移`;
      if (s === 12) {
        branch = { expr: 'Flow ODE (t=1.0) 已达目标流形 vs DDPM 仍在去噪', passed: true };
      }
    } else {
      stageLabel = '4. ReFlow 拉直与生成收敛';
      phase = s >= 16 ? 'done' : 'update';
      desc =
        s < 16
          ? `展示 ReFlow 耦合拉直成效：交叉输运线彻底消除，路径弯曲度趋近 0（支撑 Flux / SD3 4 步极速高保真出图）`
          : `Flow Matching / Rectified Flow 演示完成：用确定性常速度场将 50 步采样压缩至 4~8 步，画质与速度双赢`;
    }

    const odeErr = Number(Math.max(0.02, (1 - flowFrac) * 1.85).toFixed(3));
    const sdeCurvature = Number((Math.max(0.18, (1 - diffFrac) * 2.4 + Math.sin(s * 0.6) * 0.14)).toFixed(3));
    steps.push({
      type: 'ml-flow-matching',
      tVal: t,
      flowFrac,
      prevFlowFrac,
      diffFrac,
      prevDiffFrac,
      stepIdx: s,
      totalEuler,
      stageLabel,
      tracePhase: phase,
      branchResult: branch,
      traceVars: [
        { name: 'time t', value: t.toFixed(2), highlight: true },
        { name: 'Flow进度', value: `${Math.round(flowFrac * 100)}%`, highlight: true },
        { name: 'ODE误差', value: String(odeErr) },
      ],
      chartMetric: {
        title: 'Flow ODE 残差 vs 扩散弯曲度',
        primaryLabel: 'Flow 剩余距离',
        secondaryLabel: 'Diffusion 弯曲扰动',
        primaryValue: odeErr,
        secondaryValue: sdeCurvature,
      },
      description: desc,
      metrics: { '时间 t': t.toFixed(2), 'Flow 完成': `${Math.round(flowFrac * 100)}%`, '步数对比': '4步 vs 50步' },
    });
    prevDiffFrac = diffFrac;
    prevFlowFrac = flowFrac;
  }
  return steps;
}

function renderFlowMatching(group: THREE.Group, step: VisualizationStep) {
  const flowFrac: number = step.flowFrac ?? 0;
  const prevFlowFrac: number = step.prevFlowFrac ?? flowFrac;
  const diffFrac: number = step.diffFrac ?? 0;
  const prevDiffFrac: number = step.prevDiffFrac ?? diffFrac;

  addMlStagePlate(group, 17.5, 9.6);

  // Gaussian Start Cloud x0 (Left) & Target Manifold x1 (Right)
  const startBase = new THREE.Vector3(-6.8, 2.5, 0);
  const endBase = new THREE.Vector3(6.8, 2.8, 0);

  const cloud0 = createGlowMesh(new THREE.IcosahedronGeometry(1.15, 1), 0x64748b, 0.35, {
    opacity: 0.55,
  });
  cloud0.position.copy(startBase);
  group.add(cloud0);
  group.add(
    createHudBadge([-6.8, 4.35, 0], {
      text: '先验噪声分布 x₀ ~ N(0,I)',
      borderColor: '#94a3b8',
      scale: [2.8, 0.78],
    })
  );

  const cloud1 = createGlowMesh(new THREE.TorusKnotGeometry(0.9, 0.25, 48, 12), 0xa855f7, 0.85, {
    pulse: flowFrac >= 0.99,
  });
  cloud1.position.copy(endBase);
  group.add(cloud1);
  group.add(
    createHudBadge([6.8, 4.55, 0], {
      text: '目标高清流形 p₁(x)',
      borderColor: '#a855f7',
      scale: [2.5, 0.78],
    })
  );

  // Track 1 (Back Z = -2.2): Classic Curved Diffusion SDE path
  const diffPts: THREE.Vector3[] = [];
  for (let i = 0; i <= 12; i++) {
    const r = i / 12;
    const x = -6.5 + r * 13.0;
    const y = 2.6 + Math.sin(r * Math.PI * 3.0) * 1.45;
    const z = -2.2 + Math.cos(r * Math.PI * 2.5) * 1.2;
    diffPts.push(new THREE.Vector3(x, y, z));
  }
  const diffCurve = new THREE.CatmullRomCurve3(diffPts);
  const diffTube = new THREE.Mesh(
    new THREE.TubeGeometry(diffCurve, 44, 0.055, 8, false),
    new THREE.MeshStandardMaterial({
      color: 0xf59e0b,
      emissive: 0xf59e0b,
      emissiveIntensity: 0.7,
      transparent: true,
      opacity: 0.72,
    })
  );
  group.add(diffTube);

  const dPos = diffCurve.getPointAt(Math.min(1, Math.max(0, diffFrac)));
  const prevDPos = diffCurve.getPointAt(Math.min(1, Math.max(0, prevDiffFrac)));
  const diffOrb = createGlowMesh(primitive('SphereGeometry(0.42, 18, 18)', () => new THREE.SphereGeometry(0.42, 18, 18)), 0xf59e0b, 1.05, {
    pulse: true,
  });
  if (prevDiffFrac !== diffFrac) {
    diffOrb.position.copy(prevDPos);
    diffOrb.userData.tweenPos = {
      from: prevDPos.clone(),
      to: dPos.clone(),
      duration: 340,
    };
  } else {
    diffOrb.position.copy(dPos);
  }
  group.add(diffOrb);
  group.add(
    createHudBadge([dPos.x, dPos.y + 0.9, dPos.z], {
      text: `Diffusion SDE (${Math.round(diffFrac * 100)}%)`,
      subText: '弯曲随机绕路 · 需 50+ 步',
      borderColor: '#f59e0b',
      scale: [2.55, 0.78],
    })
  );

  // Track 2 (Front Z = +2.0): Straight Rectified Flow ODE Velocity Rail
  const flowStart = new THREE.Vector3(-6.5, 2.2, 2.0);
  const flowEnd = new THREE.Vector3(6.5, 2.6, 2.0);
  group.add(createGlowingBeam(flowStart, flowEnd, 0.085, 0x10b981, 0.94));

  const fPos = new THREE.Vector3().lerpVectors(flowStart, flowEnd, Math.min(1, Math.max(0, flowFrac)));
  const prevFPos = new THREE.Vector3().lerpVectors(flowStart, flowEnd, Math.min(1, Math.max(0, prevFlowFrac)));
  const flowOrb = createGlowMesh(primitive('SphereGeometry(0.48, 20, 20)', () => new THREE.SphereGeometry(0.48, 20, 20)), 0x10b981, 1.15, {
    pulse: true,
  });
  if (prevFlowFrac !== flowFrac) {
    flowOrb.position.copy(prevFPos);
    flowOrb.userData.tweenPos = {
      from: prevFPos.clone(),
      to: fPos.clone(),
      duration: 340,
    };
  } else {
    flowOrb.position.copy(fPos);
  }
  group.add(flowOrb);

  // Velocity vector arrows along the straight rail
  for (let a = 0; a < 4; a++) {
    const ax = -4.2 + a * 2.8;
    const cone = createGlowMesh(primitive('ConeGeometry(0.22, 0.55, 12)', () => new THREE.ConeGeometry(0.22, 0.55, 12)), 0x38bdf8, 0.85);
    cone.rotation.z = -Math.PI / 2;
    cone.position.set(ax, 2.3 + a * 0.08, 2.0);
    group.add(cone);
  }

  group.add(
    createHudBadge([fPos.x, fPos.y + 1.05, fPos.z], {
      text: `Rectified Flow (${Math.round(flowFrac * 100)}%)`,
      subText: 'dx/dt = v_θ ≈ x₁ - x₀ (4 步直达!)',
      borderColor: '#10b981',
      scale: [2.85, 0.82],
    })
  );
}

// ============================================================================
// 2. XGBoost / GBDT 梯度提升树 (18 steps)
// ============================================================================
function genXgboostSteps(): VisualizationStep[] {
  const yTrue = [3.6, 3.2, -1.8, -2.6, 2.8, 3.1];
  const initPred = yTrue.map(() => 1.38);
  const treeEffects = [
    [1.1, 1.0, -1.6, -1.9, 0.7, 0.8],
    [0.65, 0.52, -0.9, -1.1, 0.48, 0.55],
    [0.32, 0.22, -0.45, -0.62, 0.18, 0.28],
    [0.12, 0.06, -0.2, -0.32, 0.05, 0.08],
  ];

  const steps: VisualizationStep[] = [];
  let preds = [...initPred];

  const calcMse = (p: number[]) =>
    Number(
      (
        p.reduce((acc, v, i) => acc + (yTrue[i] - v) ** 2, 0) / yTrue.length
      ).toFixed(3)
    );

  // Step 0..1: Init base F0
  steps.push({
    type: 'ml-xgboost',
    yTrue,
    preds: [...preds],
    residuals: yTrue.map((y, i) => Number((y - preds[i]).toFixed(2))),
    builtTrees: 0,
    activeTree: -1,
    mse: calcMse(preds),
    stageLabel: '1. 基线均值预测 F₀ 与残差计算',
    tracePhase: 'init',
    traceVars: [
      { name: 'trees', value: '0 / 4', highlight: true },
      { name: 'MSE loss', value: String(calcMse(preds)), highlight: true },
      { name: 'shrinkage η', value: '0.30' },
    ],
    chartMetric: {
      title: 'XGBoost 残差均方误差 MSE 收敛',
      primaryLabel: 'MSE Loss',
      secondaryLabel: '集成树数量',
      primaryValue: calcMse(preds),
      secondaryValue: 0,
    },
    description: `初始化全局常数值基线预测 F₀(x) = 1.38：红色误差柱直立表示各样本当前尚未被拟合的巨大残差 rᵢ = yᵢ - F₀`,
    metrics: { '已建树': '0/4', 'MSE 损失': calcMse(preds), 学习率η: 0.3 },
  });

  steps.push({
    type: 'ml-xgboost',
    yTrue,
    preds: [...preds],
    residuals: yTrue.map((y, i) => Number((y - preds[i]).toFixed(2))),
    builtTrees: 0,
    activeTree: 0,
    mse: calcMse(preds),
    stageLabel: '1. 基线均值预测 F₀ 与残差计算',
    tracePhase: 'forward',
    traceVars: [
      { name: 'gᵢ (1阶梯度)', value: 'ŷ - y', highlight: true },
      { name: 'hᵢ (2阶海森)', value: '1.0' },
    ],
    chartMetric: {
      title: 'XGBoost 残差均方误差 MSE 收敛',
      primaryLabel: 'MSE Loss',
      secondaryLabel: '集成树数量',
      primaryValue: calcMse(preds),
      secondaryValue: 0,
    },
    description: '计算二阶泰勒展开统计量 G = Σgᵢ、H = Σhᵢ，准备寻找 Gain 最大化的最优树分裂点',
    metrics: { '已建树': '0/4', 'MSE 损失': calcMse(preds), 目标: '最大化 Gain' },
  });

  // Build 4 sequential trees (4 steps per tree = 16 steps -> total 18 steps!)
  treeEffects.forEach((eff, tIdx) => {
    const tNum = tIdx + 1;
    const midPred = preds.map((p, i) => Number((p + 0.5 * eff[i]).toFixed(2)));
    const nextPred = preds.map((p, i) => Number((p + eff[i]).toFixed(2)));
    const gain = (12.4 / tNum).toFixed(2);

    // Phase A: Split Gain evaluation
    steps.push({
      type: 'ml-xgboost',
      yTrue,
      preds: [...preds],
      residuals: yTrue.map((y, i) => Number((y - preds[i]).toFixed(2))),
      builtTrees: tIdx,
      activeTree: tIdx,
      mse: calcMse(preds),
      stageLabel: `第${tNum}棵树 · 二阶泰勒分裂寻优`,
      tracePhase: 'condition',
      branchResult: { expr: `Gain(${gain}) > γ(0.1) -> 执行分裂`, passed: true },
      traceVars: [
        { name: 'tree', value: `f_${tNum}(x)`, highlight: true },
        { name: 'splitGain', value: gain, highlight: true },
        { name: 'MSE', value: String(calcMse(preds)) },
      ],
      chartMetric: {
        title: 'XGBoost 残差均方误差 MSE 收敛',
        primaryLabel: 'MSE Loss',
        secondaryLabel: '集成树数量',
        primaryValue: calcMse(preds),
        secondaryValue: tIdx,
      },
      description: `Tree #${tNum} 遍历特征直方图分桶，算出最大正则化分裂增益 Gain = ${gain}，正式生成弱学习器节点`,
      metrics: { '当前构建': `Tree #${tNum}`, 'SplitGain': gain, 'MSE': calcMse(preds) },
    });

    // Phase B: Optimal Leaf Weights & Loss check
    steps.push({
      type: 'ml-xgboost',
      yTrue,
      preds: midPred,
      residuals: yTrue.map((y, i) => Number((y - midPred[i]).toFixed(2))),
      builtTrees: tNum,
      activeTree: tIdx,
      mse: calcMse(midPred),
      stageLabel: `第${tNum}棵树 · 叶权拟合残差`,
      tracePhase: 'loss',
      traceVars: [
        { name: 'leafW*', value: '-G/(H+λ)', highlight: true },
        { name: 'MSE', value: String(calcMse(midPred)), highlight: true },
      ],
      chartMetric: {
        title: 'XGBoost 残差均方误差 MSE 收敛',
        primaryLabel: 'MSE Loss',
        secondaryLabel: '集成树数量',
        primaryValue: calcMse(midPred),
        secondaryValue: tNum,
      },
      description: `依据闭式解 w* = -Σg / (Σh + λ) 计算 Tree #${tNum} 叶子权重，按 η 缩减率叠加进主集成`,
      metrics: { '已建树': `${tNum}/4`, 'MSE 损失': calcMse(midPred), 'L2 正则 λ': 1.0 },
    });

    // Phase C: Apply tree & shrink residuals
    preds = nextPred;
    const newMse = calcMse(preds);
    steps.push({
      type: 'ml-xgboost',
      yTrue,
      preds: [...preds],
      residuals: yTrue.map((y, i) => Number((y - preds[i]).toFixed(2))),
      builtTrees: tNum,
      activeTree: tIdx,
      mse: newMse,
      stageLabel: `第${tNum}棵树 · 残差柱层层压平`,
      tracePhase: 'update',
      traceVars: [
        { name: 'trees', value: `${tNum} / 4`, highlight: true },
        { name: 'MSE', value: String(newMse), highlight: true },
        { name: 'maxResidual', value: String(Math.max(...yTrue.map((y, i) => Math.abs(y - preds[i]))).toFixed(2)) },
      ],
      chartMetric: {
        title: 'XGBoost 残差均方误差 MSE 收敛',
        primaryLabel: 'MSE Loss',
        secondaryLabel: '集成树数量',
        primaryValue: newMse,
        secondaryValue: tNum,
      },
      description: `Tree #${tNum} 接力修正完成！红色误差柱整体大幅压低，集成 MSE 降至 ${newMse}`,
      metrics: { '已建树': `${tNum}/4`, 'MSE 损失': newMse, 残差压降: '持续收敛' },
    });

    // Phase D: Transition / convergence frame
    steps.push({
      type: 'ml-xgboost',
      yTrue,
      preds: [...preds],
      residuals: yTrue.map((y, i) => Number((y - preds[i]).toFixed(2))),
      builtTrees: tNum,
      activeTree: tIdx,
      mse: newMse,
      stageLabel: tNum === 4 ? '5. 强集成拟合收敛完成' : `第${tNum}棵树 · 残差柱层层压平`,
      tracePhase: tNum === 4 ? 'done' : 'forward',
      traceVars: [
        { name: 'ensemble', value: `Σ f_1..f_${tNum}`, highlight: true },
        { name: 'MSE', value: String(newMse), highlight: true },
      ],
      chartMetric: {
        title: 'XGBoost 残差均方误差 MSE 收敛',
        primaryLabel: 'MSE Loss',
        secondaryLabel: '集成树数量',
        primaryValue: newMse,
        secondaryValue: tNum,
      },
      description:
        tNum === 4
          ? `4 棵浅树梯度提升全部完成！MSE 从初始 ${(calcMse(initPred))} 压平至 ${newMse}，预测值与真实标签高度贴合`
          : `锁定前 ${tNum} 棵树输出，残余误差移交给第 ${tNum + 1} 棵树接力消除`,
      metrics: { '已建树': `${tNum}/4`, 'MSE 损失': newMse, 状态: tNum === 4 ? '已收敛' : '接力传递' },
    });
  });

  return steps;
}

function renderXgboost(group: THREE.Group, step: VisualizationStep) {
  const residuals: number[] = step.residuals || [];
  const builtTrees: number = step.builtTrees || 0;
  const activeTree: number = step.activeTree ?? -1;

  addMlStagePlate(group, 17.5, 9.6);

  // Back Stage (Z = -2.2): Vertical Residual Error Pillars (shrinking step-by-step!)
  residuals.forEach((res, idx) => {
    const x = -5.5 + idx * 2.2;
    const absH = Math.max(0.18, Math.abs(res) * 1.15);
    const col = absH > 1.4 ? 0xf43f5e : absH > 0.55 ? 0xf59e0b : 0x10b981;
    const pillar = createGlowMesh(
      new THREE.CylinderGeometry(0.36, 0.42, absH, 16),
      col,
      absH > 0.55 ? 0.88 : 0.65,
      { pulse: idx === 0 && absH > 0.4 }
    );
    pillar.position.set(x, absH / 2 + 0.15, -2.2);
    group.add(pillar);

    group.add(
      createHudBadge([x, absH + 0.75, -2.2], {
        text: `r_${idx}=${res.toFixed(2)}`,
        borderColor: col === 0xf43f5e ? '#f43f5e' : col === 0xf59e0b ? '#f59e0b' : '#10b981',
        scale: [1.5, 0.62],
      })
    );
  });

  group.add(
    createHudBadge([0, 5.25, -2.2], {
      text: `实时残差误差柱 (MSE = ${step.mse})`,
      subText: '每增加 1 棵浅树，红色残差柱被进一步压平',
      borderColor: '#f43f5e',
      scale: [3.8, 0.85],
    })
  );

  // Front Stage (Z = +2.2): Sequential Shallow Decision Trees (Tree 1..4)
  for (let t = 0; t < 4; t++) {
    const tx = -5.4 + t * 3.6;
    const isBuilt = t < builtTrees;
    const isBuilding = t === activeTree;
    const col = isBuilt ? 0x10b981 : isBuilding ? 0xf59e0b : 0x334155;

    const rootPos = new THREE.Vector3(tx, 2.75, 2.2);
    const leftPos = new THREE.Vector3(tx - 0.85, 1.15, 2.2);
    const rightPos = new THREE.Vector3(tx + 0.85, 1.15, 2.2);

    const rNode = createGlowMesh(
      primitive('OctahedronGeometry(0.45, 0)', () => new THREE.OctahedronGeometry(0.45, 0)),
      col,
      isBuilt || isBuilding ? 0.92 : 0.15,
      { pulse: isBuilding }
    );
    rNode.position.copy(rootPos);
    group.add(rNode);

    [leftPos, rightPos].forEach((lp) => {
      const lNode = createGlowMesh(
        primitive('BoxGeometry(0.55, 0.45, 0.55)', () => new THREE.BoxGeometry(0.55, 0.45, 0.55)),
        col,
        isBuilt || isBuilding ? 0.8 : 0.12
      );
      lNode.position.copy(lp);
      group.add(lNode);
      group.add(createGlowingBeam(rootPos, lp, 0.04, col, isBuilt || isBuilding ? 0.9 : 0.2));
    });

    if (isBuilt || isBuilding) {
      group.add(
        createEnergyArc(
          rootPos,
          new THREE.Vector3(tx * 0.8, 1.2, -2.2),
          1.4,
          col,
          0.045,
          0.8
        )
      );
    }

    group.add(
      createHudBadge([tx, 3.65, 2.2], {
        text: `Tree #${t + 1}`,
        subText: isBuilt ? '已并入集成 ✓' : isBuilding ? '分裂寻优中...' : '待生成',
        borderColor: isBuilt ? '#10b981' : isBuilding ? '#f59e0b' : '#475569',
        scale: [1.85, 0.72],
      })
    );
  }
}
