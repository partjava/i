import { primitive } from '../core/HudSpriteCache';
import * as THREE from 'three';
import { DEFAULT_ML_PARAMS, MLHyperParams, VisualizationStep } from '../types';
import { createEnergyArc, createGlowingBeam, createHudBadge } from '../core/HudSpriteCache';
import {
  generateMachineLearning2026Steps,
  renderMachineLearning2026,
} from './machineLearning2026';

export function generateMachineLearningSteps(
  algorithm: string,
  rawParams?: Partial<MLHyperParams>
): VisualizationStep[] {
  const params: MLHyperParams = { ...DEFAULT_ML_PARAMS, ...(rawParams || {}) };
  switch (algorithm) {
    case 'kmeans':
      return genKMeans3DSteps(params);
    case 'linear-regression':
      return genLinearRegression3DSteps(params);
    case 'neural-network':
      return genNeuralNetwork3DSteps();
    case 'gradient-descent':
      return genGradientDescentRaceSteps(params);
    case 'decision-tree':
      return genDecisionTreeSteps();
    case 'svm':
      return genSvmKernelSteps(params);
    case 'pca':
      return genPca3DSteps();
    case 'transformer':
      return genTransformerAttentionSteps(params);
    case 'cnn':
      return genCnn3DSteps();
    case 'q-learning':
      return genQLearning3DSteps();
    case 'diffusion':
      return genDiffusion3DSteps();
    case 'rag':
      return genRag3DSteps();
    case 'moe':
      return genMoe3DSteps();
    case 'lstm':
      return genLstm3DSteps();
    case 'flow-matching':
    case 'xgboost':
      return generateMachineLearning2026Steps(algorithm);
    default:
      return genKMeans3DSteps(params);
  }
}

export function renderMachineLearning(group: THREE.Group, step: VisualizationStep) {
  switch (step.type) {
    case 'ml-kmeans':
      renderKMeans3D(group, step);
      break;
    case 'ml-linreg-plane':
      renderLinearRegression3D(group, step);
      break;
    case 'ml-deep-nn':
      renderNeuralNetwork3D(group, step);
      break;
    case 'ml-gd-race':
      renderGradientDescentRace(group, step);
      break;
    case 'ml-cart-tree':
      renderCartDecisionTree(group, step);
      break;
    case 'ml-svm-kernel':
      renderSvmKernel(group, step);
      break;
    case 'ml-pca-3d':
      renderPca3D(group, step);
      break;
    case 'ml-transformer':
      renderTransformerAttention(group, step);
      break;
    case 'ml-cnn':
      renderCnn3D(group, step);
      break;
    case 'ml-qlearning':
      renderQLearning3D(group, step);
      break;
    case 'ml-diffusion':
      renderDiffusion3D(group, step);
      break;
    case 'ml-rag':
      renderRag3D(group, step);
      break;
    case 'ml-moe':
      renderMoe3D(group, step);
      break;
    case 'ml-lstm':
      renderLstm3D(group, step);
      break;
    case 'ml-flow-matching':
    case 'ml-xgboost':
      renderMachineLearning2026(group, step);
      break;
  }
}

// Deterministic pseudo-random helper so steps are reproducible
function seededRand(seed: number) {
  const x = Math.sin(seed * 12.9898 + 78.233) * 43758.5453;
  return x - Math.floor(x);
}

// ============================================================================
// 1. K-Means 3D 高斯星云簇 + 质心漂移轨迹管 + 半透明聚类包络球壳
// ============================================================================
function genKMeans3DSteps(params: MLHyperParams): VisualizationStep[] {
  const K = Math.max(2, Math.min(5, Math.round(params.k || 4)));
  const seedOffset = Math.max(1, Math.round(params.seed || 1)) * 17;

  const trueCenters = [
    [-4.2, 3.8, -2.5],
    [4.4, 4.1, -2.2],
    [-3.8, 1.4, 3.2],
    [4.0, 1.6, 3.0],
    [0.0, 4.8, 0.2],
  ];

  const points: { x: number; y: number; z: number; cluster: number }[] = [];
  let s = 1;
  trueCenters.slice(0, Math.max(4, K)).forEach(([cx, cy, cz]) => {
    const count = K === 5 ? 18 : 22;
    for (let i = 0; i < count; i++) {
      const rx = (seededRand(s++) + seededRand(s++) - 1) * 2.1;
      const ry = (seededRand(s++) + seededRand(s++) - 1) * 1.6;
      const rz = (seededRand(s++) + seededRand(s++) - 1) * 2.1;
      points.push({ x: cx + rx, y: cy + ry, z: cz + rz, cluster: -1 });
    }
  });

  // Initial deliberately outer centroids driven by seed for richer drift trajectory
  let centroids = Array.from({ length: K }, (_, idx) => {
    const angle = (idx / K) * Math.PI * 2 + seededRand(seedOffset + idx) * 0.8 + 0.5;
    const rad = 2.4 + seededRand(seedOffset + 20 + idx) * 1.4;
    return {
      x: Number((Math.cos(angle) * rad).toFixed(2)),
      y: Number((2.2 + (seededRand(seedOffset + 40 + idx) - 0.5) * 1.6).toFixed(2)),
      z: Number((Math.sin(angle) * rad).toFixed(2)),
    };
  });

  const centroidHistory: Array<Array<{ x: number; y: number; z: number }>> = [
    centroids.map((c) => ({ ...c })),
  ];

  const computeSse = (cs: typeof centroids) =>
    points.reduce((acc, p) => {
      if (p.cluster < 0 || !cs[p.cluster]) return acc;
      const c = cs[p.cluster];
      return acc + (p.x - c.x) ** 2 + (p.y - c.y) ** 2 + (p.z - c.z) ** 2;
    }, 0);

  const calcRadii = (cs: typeof centroids) =>
    cs.map((c, k) => {
      const members = points.filter((p) => p.cluster === k);
      if (members.length === 0) return 1.2;
      const maxD = Math.max(
        ...members.map((m) => Math.hypot(m.x - c.x, m.y - c.y, m.z - c.z))
      );
      return Math.min(Math.max(maxD * 0.92, 1.4), 3.4);
    });

  const steps: VisualizationStep[] = [
    {
      type: 'ml-kmeans',
      stageLabel: '初始化质心',
      points: points.map((p) => ({ ...p })),
      centroids: centroids.map((c) => ({ ...c })),
      centroidHistory: centroidHistory.map((h) => h.map((c) => ({ ...c }))),
      radii: Array(K).fill(1.2),
      showLinks: false,
      tracePhase: 'init',
      traceVars: [
        { name: 'K (聚类数)', value: String(K), highlight: true },
        { name: '样本总数 N', value: String(points.length) },
        { name: '初始化种子', value: `#${params.seed}` },
      ],
      description: `初始化 3D 特征空间：${points.length} 个三维高斯样本点，随机投放 K=${K} 个初始质心 μ₁..μ${K}`,
      metrics: { 聚类数K: K, 样本总数N: points.length, 畸变代价J: '待计算' },
    },
  ];

  const maxIters = 6;
  for (let iter = 1; iter <= maxIters; iter++) {
    const stageLabel =
      iter <= 2
        ? '粗划分阶段 (1-2轮)'
        : iter <= 4
        ? '边界调整阶段 (3-4轮)'
        : '质心收敛锁定 (5-6轮)';

    // E-step: assign points to nearest centroid
    let reassigned = 0;
    points.forEach((p) => {
      let bestK = 0;
      let bestDist = Infinity;
      centroids.forEach((c, k) => {
        const d2 = (p.x - c.x) ** 2 + (p.y - c.y) ** 2 + (p.z - c.z) ** 2;
        if (d2 < bestDist) {
          bestDist = d2;
          bestK = k;
        }
      });
      if (p.cluster !== bestK) reassigned++;
      p.cluster = bestK;
    });

    const eSse = computeSse(centroids);
    steps.push({
      type: 'ml-kmeans',
      stageLabel,
      points: points.map((p) => ({ ...p })),
      centroids: centroids.map((c) => ({ ...c })),
      centroidHistory: centroidHistory.map((h) => h.map((c) => ({ ...c }))),
      radii: calcRadii(centroids),
      showLinks: true,
      tracePhase: 'condition',
      traceVars: [
        { name: '阶段', value: `Iter ${iter} · E-Step`, highlight: true },
        { name: '跨簇迁移', value: `${reassigned} 点`, highlight: reassigned > 0 },
        { name: 'K', value: String(K) },
      ],
      description: `第 ${iter} 轮 [1/3 E步 Voronoi 划分]：按欧氏距离将样本划归最近质心，本轮迁移 ${reassigned} 个边界样本`,
      metrics: { 迭代阶段: `Iter ${iter} (E步)`, 迁移样本: reassigned, 聚类数K: K },
    });

    steps.push({
      type: 'ml-kmeans',
      stageLabel,
      points: points.map((p) => ({ ...p })),
      centroids: centroids.map((c) => ({ ...c })),
      centroidHistory: centroidHistory.map((h) => h.map((c) => ({ ...c }))),
      radii: calcRadii(centroids),
      showLinks: true,
      tracePhase: 'loss',
      traceVars: [
        { name: '阶段', value: `Iter ${iter} · 畸变评估`, highlight: true },
        { name: 'SSE (J)', value: eSse.toFixed(1), highlight: true },
        { name: '平均误差', value: (eSse / points.length).toFixed(2) },
      ],
      chartMetric: {
        title: 'K-Means 畸变误差 SSE 收敛曲线',
        primaryLabel: 'SSE (J)',
        primaryValue: Number(eSse.toFixed(1)),
      },
      description: `第 ${iter} 轮 [2/3 SSE 畸变评估]：累加全部样本到所属质心的平方距离 ∑||xᵢ - μₖ||² = ${eSse.toFixed(1)}`,
      metrics: { 迭代阶段: `Iter ${iter} (SSE评估)`, 畸变代价J: eSse.toFixed(1), 聚类数K: K },
    });

    // M-step: recompute centroids & recompute true SSE
    const prevCentroids = centroids.map((c) => ({ ...c }));
    let totalShift = 0;
    centroids = centroids.map((c, k) => {
      const members = points.filter((p) => p.cluster === k);
      if (members.length === 0) return c;
      const mx = members.reduce((acc, m) => acc + m.x, 0) / members.length;
      const my = members.reduce((acc, m) => acc + m.y, 0) / members.length;
      const mz = members.reduce((acc, m) => acc + m.z, 0) / members.length;
      totalShift += Math.hypot(mx - c.x, my - c.y, mz - c.z);
      return { x: mx, y: my, z: mz };
    });
    centroidHistory.push(centroids.map((c) => ({ ...c })));

    const mSse = computeSse(centroids);
    steps.push({
      type: 'ml-kmeans',
      stageLabel,
      points: points.map((p) => ({ ...p })),
      centroids: centroids.map((c) => ({ ...c })),
      prevCentroids,
      centroidHistory: centroidHistory.map((h) => h.map((c) => ({ ...c }))),
      radii: calcRadii(centroids),
      showLinks: true,
      tracePhase: iter === maxIters ? 'done' : 'update',
      traceVars: [
        { name: '阶段', value: `Iter ${iter} · M-Step`, highlight: true },
        { name: 'Δμ 位移', value: totalShift.toFixed(2), highlight: true },
        { name: '更新后 SSE', value: mSse.toFixed(1), highlight: true },
      ],
      chartMetric: {
        title: 'K-Means 畸变误差 SSE 收敛曲线',
        primaryLabel: 'SSE (J)',
        primaryValue: Number(mSse.toFixed(1)),
      },
      description: `第 ${iter} 轮 [3/3 M步 质心漂移]：μₖ ← 簇内算术均值，位移 Δμ=${totalShift.toFixed(2)}，实测 SSE 降至 ${mSse.toFixed(1)}`,
      metrics: {
        迭代阶段: `Iter ${iter} (M步)`,
        畸变代价J: mSse.toFixed(1),
        质心位移Δμ: totalShift.toFixed(2),
      },
    });
  }

  return steps;
}

function renderKMeans3D(group: THREE.Group, step: VisualizationStep) {
  const clusterPalette = [0xef4444, 0x10b981, 0x38bdf8, 0xeab308, 0xa855f7];
  const clusterHexStr = ['#ef4444', '#10b981', '#38bdf8', '#eab308', '#a855f7'];

  const pts = step.points || [];
  const centroids = step.centroids || [];
  const prevCentroids = step.prevCentroids || null;
  const history: Array<Array<{ x: number; y: number; z: number }>> =
    step.centroidHistory || [];
  const radii = step.radii || [1.8, 1.8, 1.8, 1.8, 1.8];

  // Render sample points & laser connection lines to centroid
  const linePositions: number[] = [];
  const lineColors: number[] = [];
  const colObj = new THREE.Color();

  pts.forEach((p: any) => {
    const k = p.cluster >= 0 ? p.cluster % clusterPalette.length : 0;
    const col = p.cluster >= 0 ? clusterPalette[k] : 0x64748b;
    const dotGeo = primitive('SphereGeometry(0.16, 14, 14)', () => new THREE.SphereGeometry(0.16, 14, 14));
    const dotMat = new THREE.MeshStandardMaterial({
      color: col,
      emissive: col,
      emissiveIntensity: 0.7,
    });
    const dot = new THREE.Mesh(dotGeo, dotMat);
    dot.position.set(p.x, p.y, p.z);
    group.add(dot);

    if (step.showLinks && p.cluster >= 0 && centroids[k]) {
      const c = centroids[k];
      linePositions.push(p.x, p.y, p.z, c.x, c.y, c.z);
      colObj.setHex(col);
      lineColors.push(colObj.r, colObj.g, colObj.b, colObj.r, colObj.g, colObj.b);
    }
  });

  if (linePositions.length > 0) {
    const lineGeo = new THREE.BufferGeometry();
    lineGeo.setAttribute('position', new THREE.Float32BufferAttribute(linePositions, 3));
    lineGeo.setAttribute('color', new THREE.Float32BufferAttribute(lineColors, 3));
    const lineMat = new THREE.LineBasicMaterial({
      vertexColors: true,
      transparent: true,
      opacity: 0.38,
    });
    group.add(new THREE.LineSegments(lineGeo, lineMat));
  }

  // Render Centroid Drift Trajectory Tubes across iterations
  if (history.length > 1) {
    for (let k = 0; k < centroids.length; k++) {
      const trailPts = history
        .map((frame) => frame[k])
        .filter(Boolean)
        .map((c) => new THREE.Vector3(c.x, c.y, c.z));
      if (trailPts.length >= 2) {
        const curve = new THREE.CatmullRomCurve3(trailPts);
        group.add(
          new THREE.Mesh(
            new THREE.TubeGeometry(curve, trailPts.length * 6, 0.065, 10, false),
            new THREE.MeshBasicMaterial({
              color: clusterPalette[k % clusterPalette.length],
              transparent: true,
              opacity: 0.85,
            })
          )
        );
      }
    }
  }

  // Render centroids + translucent cluster hull spheres + floor Voronoi projection rings
  centroids.forEach((c: any, k: number) => {
    const col = clusterPalette[k % clusterPalette.length];
    const hex = clusterHexStr[k % clusterHexStr.length];
    const prev = prevCentroids?.[k];

    const centroidGroup = new THREE.Group();
    const toVec = new THREE.Vector3(c.x, c.y, c.z);
    if (prev && (prev.x !== c.x || prev.y !== c.y || prev.z !== c.z)) {
      const fromVec = new THREE.Vector3(prev.x, prev.y, prev.z);
      centroidGroup.position.copy(fromVec);
      centroidGroup.userData.tweenPos = { from: fromVec, to: toVec, duration: 380 };
    } else {
      centroidGroup.position.copy(toVec);
    }

    const centerOrb = new THREE.Mesh(
      primitive('OctahedronGeometry(0.52, 2)', () => new THREE.OctahedronGeometry(0.52, 2)),
      new THREE.MeshStandardMaterial({
        color: col,
        emissive: col,
        emissiveIntensity: 1.0,
        metalness: 0.7,
        roughness: 0.15,
      })
    );
    centroidGroup.add(centerOrb);

    const halo = new THREE.Mesh(
      primitive('TorusGeometry(0.72, 0.04, 12, 36)', () => new THREE.TorusGeometry(0.72, 0.04, 12, 36)),
      new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.75 })
    );
    halo.rotation.x = Math.PI / 3;
    centroidGroup.add(halo);

    const hullGeo = new THREE.SphereGeometry(radii[k] || 2.0, 24, 24);
    const hullMat = new THREE.MeshStandardMaterial({
      color: col,
      emissive: col,
      emissiveIntensity: 0.22,
      transparent: true,
      opacity: 0.13,
      roughness: 0.2,
      depthWrite: false,
    });
    centroidGroup.add(new THREE.Mesh(hullGeo, hullMat));

    const count = pts.filter((p: any) => p.cluster === k).length;
    centroidGroup.add(
      createHudBadge([0, 1.05, 0], {
        text: `μ${k + 1} (${count}点)`,
        subText: `(${c.x.toFixed(1)}, ${c.y.toFixed(1)}, ${c.z.toFixed(1)})`,
        borderColor: hex,
        scale: [2.1, 0.88],
      })
    );
    group.add(centroidGroup);

    const floorRing = new THREE.Mesh(
      primitive('RingGeometry(0.45, 0.62, 32)', () => new THREE.RingGeometry(0.45, 0.62, 32)),
      new THREE.MeshBasicMaterial({
        color: col,
        side: THREE.DoubleSide,
        transparent: true,
        opacity: 0.45,
      })
    );
    floorRing.rotation.x = -Math.PI / 2;
    floorRing.position.set(c.x, 0.03, c.z);
    group.add(floorRing);

    group.add(
      createGlowingBeam(
        new THREE.Vector3(c.x, 0.03, c.z),
        new THREE.Vector3(c.x, c.y, c.z),
        0.025,
        col,
        0.35
      )
    );
  });
}

// ============================================================================
// 2. 3D 多元线性回归超平面 (ŷ = w₁x₁ + w₂x₂ + b) + 真实批量梯度下降迭代
// ============================================================================
function genLinearRegression3DSteps(params: MLHyperParams): VisualizationStep[] {
  const trueW1 = 0.38;
  const trueW2 = 0.26;
  const trueB = 2.6;
  const lr = Math.max(0.01, Math.min(0.08, params.lr * 0.22));
  const noiseScale = Math.max(0.1, Math.min(2.4, params.noise ?? 0.75));

  const samples: { x: number; z: number; y: number }[] = [];
  let seed = 10 + Math.round(params.seed || 1) * 7;
  for (let i = 0; i < 36; i++) {
    const x = (seededRand(seed++) - 0.5) * 11;
    const z = (seededRand(seed++) - 0.5) * 9;
    const noise = (seededRand(seed++) - 0.5) * 2.0 * noiseScale;
    const y = trueW1 * x + trueW2 * z + trueB + noise;
    samples.push({ x, z, y });
  }

  let w1 = -0.35;
  let w2 = -0.28;
  let b = 1.1;
  const steps: VisualizationStep[] = [];
  const totalEpochs = 10;
  const mseHistory: number[] = [];

  const evalMse = () =>
    samples.reduce((acc, s) => acc + (w1 * s.x + w2 * s.z + b - s.y) ** 2, 0) / samples.length;

  steps.push({
    type: 'ml-linreg-plane',
    stageLabel: '初始化参数',
    samples,
    w1,
    w2,
    b,
    mse: evalMse(),
    mseHistory: [evalMse()],
    tracePhase: 'init',
    traceVars: [
      { name: 'w₁, w₂, b', value: `${w1.toFixed(2)}, ${w2.toFixed(2)}, ${b.toFixed(2)}`, highlight: true },
      { name: 'lr', value: lr.toFixed(3) },
      { name: '初始 MSE', value: evalMse().toFixed(3) },
    ],
    description: `初始化多元回归超平面参数 w₁=${w1.toFixed(2)}, w₂=${w2.toFixed(2)}, b=${b.toFixed(2)}（lr=${lr.toFixed(3)}, 噪声=${noiseScale.toFixed(2)}）`,
    metrics: { 回归超平面: `ŷ=${w1.toFixed(2)}x₁+${w2.toFixed(2)}x₂+${b.toFixed(2)}`, 均方误差MSE: evalMse().toFixed(3) },
  });

  for (let ep = 1; ep <= totalEpochs; ep++) {
    const stageLabel =
      ep <= 3
        ? '前期快速下降 (1-3轮)'
        : ep <= 7
        ? '中期倾角微调 (4-7轮)'
        : '平面收敛锁定 (8-10轮)';
    let g1 = 0;
    let g2 = 0;
    let gb = 0;
    let mseBefore = 0;
    samples.forEach((s) => {
      const err = w1 * s.x + w2 * s.z + b - s.y;
      mseBefore += err * err;
      g1 += (2 * err * s.x) / samples.length;
      g2 += (2 * err * s.z) / samples.length;
      gb += (2 * err) / samples.length;
    });
    mseBefore /= samples.length;

    steps.push({
      type: 'ml-linreg-plane',
      stageLabel,
      samples,
      w1,
      w2,
      b,
      mse: mseBefore,
      mseHistory: [...mseHistory, mseBefore],
      tracePhase: 'forward',
      traceVars: [
        { name: 'Epoch', value: `${ep}/${totalEpochs}`, highlight: true },
        { name: 'MSE', value: mseBefore.toFixed(3), highlight: true },
        { name: '梯度 (g₁,g₂)', value: `${g1.toFixed(2)}, ${g2.toFixed(2)}` },
      ],
      chartMetric: {
        title: '均方误差 MSE 收敛曲线',
        primaryLabel: 'MSE',
        primaryValue: Number(mseBefore.toFixed(3)),
      },
      description: `Epoch ${ep}/${totalEpochs} [前向算残差]：统计 36 个样本残差柱，MSE = ${mseBefore.toFixed(3)}`,
      metrics: {
        回归超平面: `ŷ=${w1.toFixed(2)}x₁+${w2.toFixed(2)}x₂+${b.toFixed(2)}`,
        均方误差MSE: mseBefore.toFixed(3),
        学习率lr: lr.toFixed(3),
      },
    });

    w1 -= lr * g1;
    w2 -= lr * g2;
    b -= lr * gb * 2.2;
    const mseAfter = evalMse();
    mseHistory.push(mseAfter);

    steps.push({
      type: 'ml-linreg-plane',
      stageLabel,
      samples,
      w1,
      w2,
      b,
      mse: mseAfter,
      mseHistory: [...mseHistory],
      tracePhase: ep === totalEpochs ? 'done' : 'update',
      traceVars: [
        { name: 'w₁, w₂', value: `${w1.toFixed(2)}, ${w2.toFixed(2)}`, highlight: true },
        { name: '截距 b', value: b.toFixed(2), highlight: true },
        { name: '更新后 MSE', value: mseAfter.toFixed(3), highlight: true },
      ],
      chartMetric: {
        title: '均方误差 MSE 收敛曲线',
        primaryLabel: 'MSE',
        primaryValue: Number(mseAfter.toFixed(3)),
      },
      description: `Epoch ${ep}/${totalEpochs} [负梯度更新]：超平面法向旋转至 ŷ=${w1.toFixed(2)}x₁+${w2.toFixed(2)}x₂+${b.toFixed(2)}，MSE 降至 ${mseAfter.toFixed(3)}`,
      metrics: {
        回归超平面: `ŷ=${w1.toFixed(2)}x₁+${w2.toFixed(2)}x₂+${b.toFixed(2)}`,
        均方误差MSE: mseAfter.toFixed(3),
        收敛进度: `${Math.round((ep / totalEpochs) * 100)}%`,
      },
    });
  }

  return steps;
}

function renderLinearRegression3D(group: THREE.Group, step: VisualizationStep) {
  const { samples, w1, w2, b, mse } = step;

  // 1. 3D Coordinate Axes Reference Labels
  group.add(
    createGlowingBeam(
      new THREE.Vector3(-6.8, 0.05, -5.5),
      new THREE.Vector3(6.8, 0.05, -5.5),
      0.04,
      0x38bdf8,
      0.7
    )
  );
  group.add(
    createHudBadge([7.2, 0.4, -5.5], {
      text: '特征 X₁',
      borderColor: '#38bdf8',
      scale: [1.5, 0.65],
    })
  );
  group.add(
    createGlowingBeam(
      new THREE.Vector3(-6.8, 0.05, -5.5),
      new THREE.Vector3(-6.8, 0.05, 5.5),
      0.04,
      0xa855f7,
      0.7
    )
  );
  group.add(
    createHudBadge([-6.8, 0.4, 6.1], {
      text: '特征 X₂',
      borderColor: '#a855f7',
      scale: [1.5, 0.65],
    })
  );

  // 2. Regression Hyperplane Mesh
  const planeGeo = new THREE.PlaneGeometry(13, 10.5, 18, 18);
  planeGeo.rotateX(-Math.PI / 2);
  const pos = planeGeo.attributes.position;
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i);
    const z = pos.getZ(i);
    pos.setY(i, w1 * x + w2 * z + b);
  }
  planeGeo.computeVertexNormals();

  const planeMat = new THREE.MeshStandardMaterial({
    color: 0x6366f1,
    emissive: 0x4f46e5,
    emissiveIntensity: 0.38,
    transparent: true,
    opacity: 0.46,
    side: THREE.DoubleSide,
  });
  group.add(new THREE.Mesh(planeGeo, planeMat));

  const wireMat = new THREE.MeshBasicMaterial({
    color: 0x818cf8,
    wireframe: true,
    transparent: true,
    opacity: 0.52,
  });
  group.add(new THREE.Mesh(planeGeo.clone(), wireMat));

  // 3. Plane Normal Vector Arrow n = (-w1, 1, -w2) at center (0, b, 0)
  const normVec = new THREE.Vector3(-w1, 1, -w2).normalize().multiplyScalar(2.4);
  const centerPt = new THREE.Vector3(0, b, 0);
  const normalTip = centerPt.clone().add(normVec);
  group.add(createGlowingBeam(centerPt, normalTip, 0.08, 0xfbbf24, 0.95));
  group.add(
    createHudBadge([normalTip.x, normalTip.y + 0.55, normalTip.z], {
      text: `法向量 n`,
      subText: `MSE=${Number(mse).toFixed(3)}`,
      borderColor: '#fbbf24',
      scale: [2.0, 0.85],
    })
  );

  // 4. Data points + vertical residual error bars (e_i = y_i - y_hat_i)
  samples.forEach((s: any) => {
    const predY = w1 * s.x + w2 * s.z + b;
    const err = Math.abs(s.y - predY);

    // Sample orb
    const orb = new THREE.Mesh(
      primitive('SphereGeometry(0.22, 16, 16)', () => new THREE.SphereGeometry(0.22, 16, 16)),
      new THREE.MeshStandardMaterial({
        color: 0x38bdf8,
        emissive: 0x38bdf8,
        emissiveIntensity: 0.85,
      })
    );
    orb.position.set(s.x, s.y, s.z);
    group.add(orb);

    // Orthogonal projection dot on the hyperplane
    const projDot = new THREE.Mesh(
      primitive('SphereGeometry(0.11, 10, 10)', () => new THREE.SphereGeometry(0.11, 10, 10)),
      new THREE.MeshBasicMaterial({ color: 0xffffff })
    );
    projDot.position.set(s.x, predY, s.z);
    group.add(projDot);

    // Vertical residual energy bar connecting sample to plane
    const barCol = err > 1.1 ? 0xf43f5e : err > 0.55 ? 0xf59e0b : 0x10b981;
    const beam = createGlowingBeam(
      new THREE.Vector3(s.x, s.y, s.z),
      new THREE.Vector3(s.x, predY, s.z),
      0.042,
      barCol,
      0.88
    );
    group.add(beam);
  });
}

// ============================================================================
// 3. 5 层立体深度神经网络 (前向/反向传播光流脉冲球 + 层级底座标牌 + Softmax 概率柱)
// ============================================================================
function genNeuralNetwork3DSteps(): VisualizationStep[] {
  const layerSizes = [4, 6, 8, 6, 3];
  const makeEpochSteps = (
    ep: number,
    fwdStage: string,
    bwdStage: string,
    fwdLosses: number[],
    fwdCat: number[],
    bwdLosses: number[],
    bwdCat: number[],
    isLastEpoch: boolean
  ): VisualizationStep[] => [
    {
      type: 'ml-deep-nn',
      stageLabel: fwdStage,
      layerSizes,
      activeLayer: 0,
      phase: 'forward',
      probs: [fwdCat[0] / 100, (100 - fwdCat[0]) * 0.0055, (100 - fwdCat[0]) * 0.0045],
      loss: fwdLosses[0],
      tracePhase: 'init',
      traceVars: [
        { name: '训练轮次', value: `Epoch ${ep}/2`, highlight: true },
        { name: '当前层', value: 'L0 输入 x∈ℝ⁴', highlight: true },
        { name: 'Loss', value: fwdLosses[0].toFixed(3) },
      ],
      chartMetric: { title: '神经网络 Cross-Entropy Loss', primaryLabel: 'Loss', primaryValue: fwdLosses[0] },
      description: `Epoch ${ep} [前向 1/5]：输入层 L0 特征张量 x ∈ ℝ⁴ 注入网络`,
      metrics: { 训练轮次: `Epoch ${ep}`, 当前层: 'L0 输入', 交叉熵Loss: fwdLosses[0].toFixed(3) },
    },
    {
      type: 'ml-deep-nn',
      stageLabel: fwdStage,
      layerSizes,
      activeLayer: 1,
      phase: 'forward',
      probs: [fwdCat[1] / 100, (100 - fwdCat[1]) * 0.0055, (100 - fwdCat[1]) * 0.0045],
      loss: fwdLosses[1],
      tracePhase: 'forward',
      traceVars: [
        { name: '前向层', value: 'L0 → L1 (ReLU)', highlight: true },
        { name: '神经元', value: '6/6 激活' },
        { name: 'Loss', value: fwdLosses[1].toFixed(3) },
      ],
      chartMetric: { title: '神经网络 Cross-Entropy Loss', primaryLabel: 'Loss', primaryValue: fwdLosses[1] },
      description: `Epoch ${ep} [前向 2/5]：L1 隐藏环执行 z⁽¹⁾=W⁽¹⁾x+b⁽¹⁾ 与 ReLU 激活`,
      metrics: { 训练轮次: `Epoch ${ep}`, 当前层: 'L1 ReLU', 交叉熵Loss: fwdLosses[1].toFixed(3) },
    },
    {
      type: 'ml-deep-nn',
      stageLabel: fwdStage,
      layerSizes,
      activeLayer: 2,
      phase: 'forward',
      probs: [fwdCat[2] / 100, (100 - fwdCat[2]) * 0.0055, (100 - fwdCat[2]) * 0.0045],
      loss: fwdLosses[2],
      tracePhase: 'forward',
      traceVars: [
        { name: '前向层', value: 'L1 → L2 (GELU)', highlight: true },
        { name: '神经元', value: '8/8 高维映射' },
        { name: 'Loss', value: fwdLosses[2].toFixed(3) },
      ],
      chartMetric: { title: '神经网络 Cross-Entropy Loss', primaryLabel: 'Loss', primaryValue: fwdLosses[2] },
      description: `Epoch ${ep} [前向 3/5]：L2 高维 8 神经元环经 GELU 抽出非线性交叉特征`,
      metrics: { 训练轮次: `Epoch ${ep}`, 当前层: 'L2 GELU', 交叉熵Loss: fwdLosses[2].toFixed(3) },
    },
    {
      type: 'ml-deep-nn',
      stageLabel: fwdStage,
      layerSizes,
      activeLayer: 3,
      phase: 'forward',
      probs: [fwdCat[3] / 100, (100 - fwdCat[3]) * 0.0055, (100 - fwdCat[3]) * 0.0045],
      loss: fwdLosses[3],
      tracePhase: 'forward',
      traceVars: [
        { name: '前向层', value: 'L2 → L3 (瓶颈层)', highlight: true },
        { name: '神经元', value: '6/6 聚合' },
        { name: 'Loss', value: fwdLosses[3].toFixed(3) },
      ],
      chartMetric: { title: '神经网络 Cross-Entropy Loss', primaryLabel: 'Loss', primaryValue: fwdLosses[3] },
      description: `Epoch ${ep} [前向 4/5]：L3 语义瓶颈层压缩冗余特征并聚合判别向量`,
      metrics: { 训练轮次: `Epoch ${ep}`, 当前层: 'L3 瓶颈', 交叉熵Loss: fwdLosses[3].toFixed(3) },
    },
    {
      type: 'ml-deep-nn',
      stageLabel: fwdStage,
      layerSizes,
      activeLayer: 4,
      phase: 'forward',
      probs: [fwdCat[4] / 100, (100 - fwdCat[4]) * 0.006, (100 - fwdCat[4]) * 0.004],
      loss: fwdLosses[4],
      tracePhase: 'condition',
      traceVars: [
        { name: 'Softmax 输出', value: `Cat ${fwdCat[4]}%`, highlight: true },
        { name: '交叉熵 Loss', value: fwdLosses[4].toFixed(3), highlight: true },
      ],
      chartMetric: { title: '神经网络 Cross-Entropy Loss', primaryLabel: 'Loss', primaryValue: fwdLosses[4] },
      description: `Epoch ${ep} [前向 5/5]：L4 Softmax 输出 Cat=${fwdCat[4]}%，交叉熵 Loss=${fwdLosses[4].toFixed(3)}`,
      metrics: { 训练轮次: `Epoch ${ep}`, 预测概率: `Cat ${fwdCat[4]}%`, 交叉熵Loss: fwdLosses[4].toFixed(3) },
    },
    {
      type: 'ml-deep-nn',
      stageLabel: bwdStage,
      layerSizes,
      activeLayer: 4,
      phase: 'backward',
      probs: [bwdCat[0] / 100, (100 - bwdCat[0]) * 0.006, (100 - bwdCat[0]) * 0.004],
      loss: bwdLosses[0],
      tracePhase: 'backward',
      traceVars: [
        { name: '顶层梯度 δ⁴', value: 'p - y_true', highlight: true },
        { name: '当前层', value: 'L4 输出误差' },
        { name: 'Loss', value: bwdLosses[0].toFixed(3) },
      ],
      chartMetric: { title: '神经网络 Cross-Entropy Loss', primaryLabel: 'Loss', primaryValue: bwdLosses[0] },
      description: `Epoch ${ep} [反向 1/5]：在输出层 L4 计算顶层误差信号 δ⁽⁴⁾ = p - y`,
      metrics: { 训练轮次: `Epoch ${ep}`, 反向阶段: 'δ⁽⁴⁾ 计算', 交叉熵Loss: bwdLosses[0].toFixed(3) },
    },
    {
      type: 'ml-deep-nn',
      stageLabel: bwdStage,
      layerSizes,
      activeLayer: 3,
      phase: 'backward',
      probs: [bwdCat[1] / 100, (100 - bwdCat[1]) * 0.006, (100 - bwdCat[1]) * 0.004],
      loss: bwdLosses[1],
      tracePhase: 'backward',
      traceVars: [
        { name: '链式回传', value: 'L4 → L3', highlight: true },
        { name: '激活导数', value: 'ReLU\'(z³)' },
        { name: 'Loss', value: bwdLosses[1].toFixed(3) },
      ],
      chartMetric: { title: '神经网络 Cross-Entropy Loss', primaryLabel: 'Loss', primaryValue: bwdLosses[1] },
      description: `Epoch ${ep} [反向 2/5]：误差梯度沿转置突触回传至瓶颈层 L3`,
      metrics: { 训练轮次: `Epoch ${ep}`, 反向阶段: 'L4 → L3', 交叉熵Loss: bwdLosses[1].toFixed(3) },
    },
    {
      type: 'ml-deep-nn',
      stageLabel: bwdStage,
      layerSizes,
      activeLayer: 2,
      phase: 'backward',
      probs: [bwdCat[2] / 100, (100 - bwdCat[2]) * 0.006, (100 - bwdCat[2]) * 0.004],
      loss: bwdLosses[2],
      tracePhase: 'backward',
      traceVars: [
        { name: '链式回传', value: 'L3 → L2', highlight: true },
        { name: '激活导数', value: 'GELU\'(z²)' },
        { name: 'Loss', value: bwdLosses[2].toFixed(3) },
      ],
      chartMetric: { title: '神经网络 Cross-Entropy Loss', primaryLabel: 'Loss', primaryValue: bwdLosses[2] },
      description: `Epoch ${ep} [反向 3/5]：误差梯度回传至高维层 L2 (8 神经元)，分配突触贡献度`,
      metrics: { 训练轮次: `Epoch ${ep}`, 反向阶段: 'L3 → L2', 交叉熵Loss: bwdLosses[2].toFixed(3) },
    },
    {
      type: 'ml-deep-nn',
      stageLabel: bwdStage,
      layerSizes,
      activeLayer: 1,
      phase: 'backward',
      probs: [bwdCat[3] / 100, (100 - bwdCat[3]) * 0.006, (100 - bwdCat[3]) * 0.004],
      loss: bwdLosses[3],
      tracePhase: 'backward',
      traceVars: [
        { name: '链式回传', value: 'L2 → L1', highlight: true },
        { name: '梯度汇聚', value: '∂L/∂W⁽¹⁾' },
        { name: 'Loss', value: bwdLosses[3].toFixed(3) },
      ],
      chartMetric: { title: '神经网络 Cross-Entropy Loss', primaryLabel: 'Loss', primaryValue: bwdLosses[3] },
      description: `Epoch ${ep} [反向 4/5]：梯度汇聚至浅层特征 L1，计算全网权重梯度张量 ∂L/∂W`,
      metrics: { 训练轮次: `Epoch ${ep}`, 反向阶段: 'L2 → L1', 交叉熵Loss: bwdLosses[3].toFixed(3) },
    },
    {
      type: 'ml-deep-nn',
      stageLabel: bwdStage,
      layerSizes,
      activeLayer: 1,
      phase: 'backward',
      probs: [bwdCat[4] / 100, (100 - bwdCat[4]) * 0.006, (100 - bwdCat[4]) * 0.004],
      loss: bwdLosses[4],
      tracePhase: isLastEpoch ? 'done' : 'update',
      traceVars: [
        { name: '权重更新', value: 'W ← W - η∇W', highlight: true },
        { name: 'Cat 置信度', value: `${bwdCat[4]}%`, highlight: true },
        { name: 'Loss', value: bwdLosses[4].toFixed(3) },
      ],
      chartMetric: { title: '神经网络 Cross-Entropy Loss', primaryLabel: 'Loss', primaryValue: bwdLosses[4] },
      description: isLastEpoch
        ? `Epoch 2 [收敛完成]：全网突触权重精调完成，Loss 降至 ${bwdLosses[4].toFixed(3)}，Cat 置信度达 ${bwdCat[4]}%！`
        : `Epoch 1 [权重更新 5/5]：执行 W ← W - η∇W 完成首轮参数更新，准备进入 Epoch 2 复验`,
      metrics: { 训练轮次: `Epoch ${ep}`, 预测概率: `Cat ${bwdCat[4]}%`, 交叉熵Loss: bwdLosses[4].toFixed(3) },
    },
  ];

  return [
    ...makeEpochSteps(
      1,
      'Epoch 1 · 前向特征提取',
      'Epoch 1 · 反向链式微调',
      [1.098, 0.94, 0.76, 0.58, 0.42],
      [34, 42, 52, 62, 72],
      [0.39, 0.34, 0.29, 0.24, 0.19],
      [74, 77, 80, 82, 85],
      false
    ),
    ...makeEpochSteps(
      2,
      'Epoch 2 · 前向复验推理',
      'Epoch 2 · 反向精细收敛',
      [0.19, 0.17, 0.16, 0.15, 0.14],
      [85, 86, 87, 88, 89],
      [0.12, 0.1, 0.08, 0.06, 0.042],
      [90, 92, 94, 95, 96],
      true
    ),
  ];
}

function renderNeuralNetwork3D(group: THREE.Group, step: VisualizationStep) {
  const layerSizes: number[] = step.layerSizes || [4, 6, 8, 6, 3];
  const activeLayer: number = step.activeLayer ?? 0;
  const isBackprop = step.phase === 'backward';
  const layerTitles = ['L0 输入 x', 'L1 ReLU', 'L2 GELU', 'L3 瓶颈', 'L4 Softmax'];

  const layerPositions: THREE.Vector3[][] = [];
  const xStart = -7.2;
  const xStep = 3.2;

  layerSizes.forEach((count, lIdx) => {
    const x = xStart + lIdx * xStep;
    const pts: THREE.Vector3[] = [];
    if (lIdx === 0 || lIdx === layerSizes.length - 1) {
      const span = (count - 1) * 1.45;
      for (let i = 0; i < count; i++) {
        pts.push(new THREE.Vector3(x, 2.5 + i * 1.45 - span / 2, 0));
      }
    } else {
      const radius = count === 8 ? 2.65 : 2.1;
      // Add translucent ring guide for hidden layers
      const guideRing = new THREE.Mesh(
        new THREE.TorusGeometry(radius, 0.025, 12, 48),
        new THREE.MeshBasicMaterial({
          color: lIdx === activeLayer ? (isBackprop ? 0xf59e0b : 0x38bdf8) : 0x475569,
          transparent: true,
          opacity: lIdx === activeLayer ? 0.55 : 0.2,
        })
      );
      guideRing.position.set(x, 2.5, 0);
      guideRing.rotation.y = Math.PI / 2;
      group.add(guideRing);

      for (let i = 0; i < count; i++) {
        const angle = (i / count) * Math.PI * 2;
        pts.push(
          new THREE.Vector3(
            x,
            2.5 + Math.cos(angle) * radius,
            Math.sin(angle) * radius
          )
        );
      }
    }
    layerPositions.push(pts);

    // Layer title badge at the bottom
    const isCurr = lIdx === activeLayer;
    group.add(
      createHudBadge([x, -0.55, 0], {
        text: layerTitles[lIdx] || `L${lIdx}`,
        subText: `${count} 维`,
        borderColor: isCurr ? (isBackprop ? '#f59e0b' : '#38bdf8') : '#64748b',
        scale: [1.65, 0.76],
      })
    );
  });

  // Draw synaptic connections + glowing pulse spheres on active signal wave
  for (let l = 0; l < layerPositions.length - 1; l++) {
    const currL = layerPositions[l];
    const nextL = layerPositions[l + 1];
    const isSignalWave =
      (!isBackprop && l === activeLayer - 1) || (isBackprop && l === activeLayer);

    const linePts: number[] = [];
    const pulseMidpoints: THREE.Vector3[] = [];

    currL.forEach((p1, i) => {
      nextL.forEach((p2, j) => {
        if ((i + j) % 2 === 0 || isSignalWave) {
          linePts.push(p1.x, p1.y, p1.z, p2.x, p2.y, p2.z);
          if (isSignalWave && (i + j) % 3 === 0) {
            const ratio = isBackprop ? 0.35 : 0.65;
            pulseMidpoints.push(new THREE.Vector3().lerpVectors(p1, p2, ratio));
          }
        }
      });
    });

    const waveCol = isBackprop ? 0xf59e0b : 0x38bdf8;
    const lineGeo = new THREE.BufferGeometry();
    lineGeo.setAttribute('position', new THREE.Float32BufferAttribute(linePts, 3));
    const lineMat = new THREE.LineBasicMaterial({
      color: isSignalWave ? waveCol : 0x334155,
      transparent: true,
      opacity: isSignalWave ? 0.76 : 0.22,
    });
    group.add(new THREE.LineSegments(lineGeo, lineMat));

    // Render signal pulse spheres traveling along active synapses
    pulseMidpoints.forEach((mp) => {
      const pulse = new THREE.Mesh(
        primitive('SphereGeometry(0.11, 10, 10)', () => new THREE.SphereGeometry(0.11, 10, 10)),
        new THREE.MeshBasicMaterial({ color: isBackprop ? 0xfde047 : 0x7dd3fc })
      );
      pulse.position.copy(mp);
      group.add(pulse);
    });
  }

  // Draw neurons
  layerPositions.forEach((pts, lIdx) => {
    const isCurrent = lIdx === activeLayer;
    const col = isCurrent
      ? isBackprop
        ? 0xf59e0b
        : 0x38bdf8
      : lIdx < activeLayer
      ? 0x6366f1
      : 0x475569;

    pts.forEach((pos) => {
      const orb = new THREE.Mesh(
        new THREE.SphereGeometry(isCurrent ? 0.38 : 0.28, 20, 20),
        new THREE.MeshStandardMaterial({
          color: col,
          emissive: col,
          emissiveIntensity: isCurrent ? 0.98 : 0.38,
          metalness: 0.6,
          roughness: 0.2,
        })
      );
      orb.position.copy(pos);
      group.add(orb);
    });
  });

  // Softmax Output Probability Bars on the right
  const probs: number[] = step.probs || [0.34, 0.33, 0.33];
  const labels = ['Cat ★', 'Dog', 'Bird'];
  const outNodes = layerPositions[layerPositions.length - 1];
  outNodes.forEach((pos, idx) => {
    const p = probs[idx] || 0;
    const barW = Math.max(0.3, p * 3.4);
    const barGeo = new THREE.BoxGeometry(barW, 0.44, 0.44);
    const isTop = idx === 0;
    const barCol = isTop ? 0x10b981 : 0x38bdf8;
    const bar = new THREE.Mesh(
      barGeo,
      new THREE.MeshStandardMaterial({
        color: barCol,
        emissive: barCol,
        emissiveIntensity: 0.8,
      })
    );
    bar.position.set(pos.x + 1.0 + barW / 2, pos.y, pos.z);
    group.add(bar);

    group.add(
      createHudBadge([pos.x + 1.45 + barW, pos.y, pos.z], {
        text: `${labels[idx]} ${(p * 100).toFixed(0)}%`,
        subText: isTop ? `Loss=${step.loss}` : undefined,
        borderColor: isTop ? '#10b981' : '#38bdf8',
        scale: [1.95, isTop ? 0.82 : 0.68],
      })
    );
  });
}

// ============================================================================
// 4. 梯度下降：连续三维损失地形 + 等高线 + SGD vs Adam 双优化器梯度矢量竞速
// ============================================================================
function lossHeight(x: number, z: number): number {
  return 0.085 * (x - 3.2) ** 2 + 0.36 * z ** 2 + 0.35 * Math.cos(x * 0.8) + 0.6;
}

function gradLoss(x: number, z: number): [number, number] {
  return [0.17 * (x - 3.2) - 0.28 * Math.sin(0.8 * x), 0.72 * z];
}

function clampTerrain(v: number): number {
  return Math.max(-6.2, Math.min(6.2, v));
}

function genGradientDescentRaceSteps(params: MLHyperParams): VisualizationStep[] {
  const lr = Math.max(0.05, Math.min(2.8, params.lr || 0.25));
  const adamLr = Math.min(0.65, lr * 1.45);
  let sx = -5.2;
  let sz = 3.2;
  let ax = -5.2;
  let az = 3.2;
  let mx = 0;
  let mz = 0;
  let vx = 0;
  let vz = 0;

  const sgdTrail: [number, number, number][] = [[sx, lossHeight(sx, sz) + 0.25, sz]];
  const adamTrail: [number, number, number][] = [[ax, lossHeight(ax, az) + 0.25, az]];

  const steps: VisualizationStep[] = [
    {
      type: 'ml-gd-race',
      stageLabel: '地形初探 (1-3轮)',
      sgdTrail: [...sgdTrail],
      adamTrail: [...adamTrail],
      tracePhase: 'init',
      traceVars: [
        { name: 'lr (学习率)', value: lr.toFixed(2), highlight: true },
        { name: '起点 θ₀', value: '(-5.2, 3.2)' },
        { name: '初始 Loss', value: lossHeight(sx, sz).toFixed(2) },
      ],
      chartMetric: {
        title: 'SGD vs Adam 损失下降曲线',
        primaryLabel: 'SGD',
        secondaryLabel: 'Adam',
        primaryValue: Number(lossHeight(sx, sz).toFixed(3)),
        secondaryValue: Number(lossHeight(ax, az).toFixed(3)),
      },
      description: `初始化双优化器地形竞速 (lr=${lr.toFixed(2)})：SGD 与 Adam 同从高势能点 (-5.2, 3.2) 出发`,
      metrics: {
        'SGD Loss': lossHeight(sx, sz).toFixed(3),
        'Adam Loss': lossHeight(ax, az).toFixed(3),
        学习率lr: lr.toFixed(2),
      },
    },
  ];

  const totalIters = 10;
  for (let t = 1; t <= totalIters; t++) {
    const stageLabel =
      t <= 3
        ? '地形初探 (1-3轮)'
        : t <= 7
        ? '峡谷震荡分水岭 (4-7轮)'
        : '谷底收敛定胜负 (8-10轮)';
    const [gsx, gsz] = gradLoss(sx, sz);
    const [gax, gaz] = gradLoss(ax, az);

    // Sub-step 1: Compute Loss Gradient
    steps.push({
      type: 'ml-gd-race',
      stageLabel,
      sgdTrail: [...sgdTrail],
      adamTrail: [...adamTrail],
      tracePhase: 'forward',
      traceVars: [
        { name: 'Iter t', value: `${t}/${totalIters}`, highlight: true },
        { name: '∇L_SGD', value: `(${gsx.toFixed(2)}, ${gsz.toFixed(2)})`, highlight: true },
        { name: '∇L_Adam', value: `(${gax.toFixed(2)}, ${gaz.toFixed(2)})` },
      ],
      description: `第 ${t} 轮 [算梯度 ∇L]：在当前地形计算偏导，峡谷侧壁 z 方向斜率极陡 (∂L/∂z=${gsz.toFixed(2)})`,
      metrics: {
        'SGD Loss': lossHeight(sx, sz).toFixed(3),
        'Adam Loss': lossHeight(ax, az).toFixed(3),
        迭代轮数: `${t}/${totalIters}`,
      },
    });

    // Adam 1st & 2nd moments
    mx = 0.9 * mx + 0.1 * gax;
    mz = 0.9 * mz + 0.1 * gaz;
    vx = 0.999 * vx + 0.001 * gax * gax;
    vz = 0.999 * vz + 0.001 * gaz * gaz;
    const mxh = mx / (1 - Math.pow(0.9, t));
    const mzh = mz / (1 - Math.pow(0.9, t));
    const vxh = vx / (1 - Math.pow(0.999, t));
    const vzh = vz / (1 - Math.pow(0.999, t));

    steps.push({
      type: 'ml-gd-race',
      stageLabel,
      sgdTrail: [...sgdTrail],
      adamTrail: [...adamTrail],
      tracePhase: 'backward',
      traceVars: [
        { name: '一阶动量 m̂', value: `(${mxh.toFixed(2)}, ${mzh.toFixed(2)})`, highlight: true },
        { name: '二阶方差 √v̂', value: `(${Math.sqrt(vxh).toFixed(2)}, ${Math.sqrt(vzh).toFixed(2)})`, highlight: true },
        { name: 'lr', value: lr.toFixed(2) },
      ],
      description: `第 ${t} 轮 [Adam 动量与自适应缩放]：累计惯性动量 m̂ 并按梯度二阶方差 √v̂ 抑制侧壁震荡`,
      metrics: {
        'SGD Loss': lossHeight(sx, sz).toFixed(3),
        'Adam Loss': lossHeight(ax, az).toFixed(3),
        Adam动量: mxh.toFixed(2),
      },
    });

    const prevSgd = sgdTrail[sgdTrail.length - 1];
    const prevAdam = adamTrail[adamTrail.length - 1];

    sx = clampTerrain(sx - lr * 1.45 * gsx);
    sz = clampTerrain(sz - lr * 1.45 * gsz);
    ax = clampTerrain(ax - adamLr * (mxh / (Math.sqrt(vxh) + 1e-8)));
    az = clampTerrain(az - adamLr * (mzh / (Math.sqrt(vzh) + 1e-8)));

    const sLoss = lossHeight(sx, sz);
    const aLoss = lossHeight(ax, az);
    const sPt: [number, number, number] = [sx, sLoss + 0.25, sz];
    const aPt: [number, number, number] = [ax, aLoss + 0.25, az];
    sgdTrail.push(sPt);
    adamTrail.push(aPt);

    steps.push({
      type: 'ml-gd-race',
      stageLabel,
      sgdTrail: [...sgdTrail],
      adamTrail: [...adamTrail],
      prevSgd,
      prevAdam,
      tracePhase: t === totalIters ? 'done' : 'update',
      traceVars: [
        { name: 'SGD Loss', value: sLoss.toFixed(3), highlight: true },
        { name: 'Adam Loss', value: aLoss.toFixed(3), highlight: true },
        { name: 'lr', value: lr.toFixed(2) },
      ],
      chartMetric: {
        title: 'SGD vs Adam 损失下降曲线',
        primaryLabel: 'SGD',
        secondaryLabel: 'Adam',
        primaryValue: Number(sLoss.toFixed(3)),
        secondaryValue: Number(aLoss.toFixed(3)),
      },
      description: `第 ${t} 轮 [参数更新]：SGD 落点 (${sx.toFixed(1)}, ${sz.toFixed(1)}) Loss=${sLoss.toFixed(2)} | Adam 落点 (${ax.toFixed(1)}, ${az.toFixed(1)}) Loss=${aLoss.toFixed(2)}`,
      metrics: {
        'SGD Loss': sLoss.toFixed(3),
        'Adam Loss': aLoss.toFixed(3),
        学习率lr: lr.toFixed(2),
      },
    });
  }

  return steps;
}

function renderGradientDescentRace(group: THREE.Group, step: VisualizationStep) {
  const size = 13.5;
  const segs = 44;
  const geo = new THREE.PlaneGeometry(size, size, segs, segs);
  geo.rotateX(-Math.PI / 2);

  const pos = geo.attributes.position;
  const colors: number[] = [];
  const col = new THREE.Color();

  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i);
    const z = pos.getZ(i);
    const y = lossHeight(x, z);
    pos.setY(i, y);

    const norm = Math.min(1, y / 7.5);
    col.setHSL(0.62 - norm * 0.48, 0.85, 0.28 + norm * 0.32);
    colors.push(col.r, col.g, col.b);
  }
  geo.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3));
  geo.computeVertexNormals();

  group.add(
    new THREE.Mesh(
      geo,
      new THREE.MeshStandardMaterial({
        vertexColors: true,
        metalness: 0.4,
        roughness: 0.35,
        transparent: true,
        opacity: 0.84,
        side: THREE.DoubleSide,
      })
    )
  );

  group.add(
    new THREE.Mesh(
      geo.clone(),
      new THREE.MeshBasicMaterial({
        color: 0x38bdf8,
        wireframe: true,
        transparent: true,
        opacity: 0.2,
      })
    )
  );

  // Global minimum target beacon at (3.2, 0)
  const minY = lossHeight(3.2, 0);
  [0.5, 0.95, 1.45].forEach((r, idx) => {
    const targetRing = new THREE.Mesh(
      new THREE.TorusGeometry(r, 0.045, 16, 48),
      new THREE.MeshBasicMaterial({
        color: idx === 0 ? 0xf43f5e : 0xfbbf24,
        transparent: true,
        opacity: 0.9 - idx * 0.25,
      })
    );
    targetRing.position.set(3.2, minY + 0.08 + idx * 0.05, 0);
    targetRing.rotation.x = Math.PI / 2;
    group.add(targetRing);
  });

  // Glowing vertical beacon pillar at global minimum
  group.add(
    createGlowingBeam(
      new THREE.Vector3(3.2, minY, 0),
      new THREE.Vector3(3.2, minY + 3.2, 0),
      0.06,
      0xf43f5e,
      0.75
    )
  );
  group.add(
    createHudBadge([3.2, minY + 3.6, 0], {
      text: '全局最优 θ*',
      subText: '∇L(θ*) = 0',
      borderColor: '#f43f5e',
      scale: [2.0, 0.82],
    })
  );

  const renderOptimizerTrail = (
    trail: [number, number, number][],
    nextPt: [number, number, number] | undefined,
    prevPt: [number, number, number] | undefined,
    color: number,
    name: string,
    vecLabel: string,
    border: string
  ) => {
    if (!trail || trail.length === 0) return;
    if (trail.length > 1) {
      const pts = trail.map((p) => new THREE.Vector3(p[0], p[1], p[2]));
      const curve = new THREE.CatmullRomCurve3(pts);
      group.add(
        new THREE.Mesh(
          new THREE.TubeGeometry(curve, pts.length * 5, 0.085, 10, false),
          new THREE.MeshBasicMaterial({ color })
        )
      );
    }
    const curr = trail[trail.length - 1];
    const currVec = new THREE.Vector3(curr[0], curr[1], curr[2]);

    // Direction vector beam toward next step
    if (nextPt && (nextPt[0] !== curr[0] || nextPt[2] !== curr[2])) {
      const dir = new THREE.Vector3(nextPt[0], nextPt[1], nextPt[2])
        .sub(currVec)
        .normalize()
        .multiplyScalar(1.35);
      group.add(
        createGlowingBeam(currVec, currVec.clone().add(dir), 0.05, 0xffffff, 0.9)
      );
    }

    const orbGroup = new THREE.Group();
    if (prevPt && (prevPt[0] !== curr[0] || prevPt[1] !== curr[1] || prevPt[2] !== curr[2])) {
      const fromVec = new THREE.Vector3(prevPt[0], prevPt[1], prevPt[2]);
      orbGroup.position.copy(fromVec);
      orbGroup.userData.tweenPos = { from: fromVec, to: currVec, duration: 360 };
    } else {
      orbGroup.position.copy(currVec);
    }

    const orb = new THREE.Mesh(
      primitive('SphereGeometry(0.38, 24, 24)', () => new THREE.SphereGeometry(0.38, 24, 24)),
      new THREE.MeshStandardMaterial({
        color,
        emissive: color,
        emissiveIntensity: 1.0,
      })
    );
    orbGroup.add(orb);

    orbGroup.add(
      createHudBadge([0, 0.95, 0], {
        text: `${name} (${vecLabel})`,
        subText: `Loss=${(curr[1] - 0.25).toFixed(2)}`,
        borderColor: border,
        scale: [2.25, 0.86],
      })
    );
    group.add(orbGroup);
  };

  renderOptimizerTrail(
    step.sgdTrail,
    step.sgdNext,
    step.prevSgd,
    0xfbbf24,
    'SGD',
    '-η∇L',
    '#fbbf24'
  );
  renderOptimizerTrail(
    step.adamTrail,
    step.adamNext,
    step.prevAdam,
    0x10b981,
    'Adam',
    'm̂/√v̂',
    '#10b981'
  );
}

// ============================================================================
// 5. CART 分类决策树 (4层15节点特征分裂 + 底部特征空间正交切割盒同步高亮)
// ============================================================================
function genDecisionTreeSteps(): VisualizationStep[] {
  const treeNodes = [
    // Layer 1 (Root)
    { id: 0, label: 'X₁ ≤ 0.50', sub: 'Gini=0.66', x: 0, y: 6.4, z: 0 },
    // Layer 2
    { id: 1, label: 'X₂ ≤ 1.65', sub: 'Gini=0.44', x: -4.8, y: 4.1, z: 0.3, parent: 0 },
    { id: 2, label: 'X₃ ≤ 0.80', sub: 'Gini=0.41', x: 4.8, y: 4.1, z: -0.3, parent: 0 },
    // Layer 3
    { id: 3, label: 'X₁ ≤ 0.22', sub: 'Gini=0.24', x: -7.4, y: 1.8, z: 0.6, parent: 1 },
    { id: 4, label: 'X₄ ≤ 2.10', sub: 'Gini=0.28', x: -2.2, y: 1.8, z: 0.1, parent: 1 },
    { id: 5, label: 'X₂ ≤ 0.95', sub: 'Gini=0.22', x: 2.2, y: 1.8, z: -0.1, parent: 2 },
    { id: 6, label: 'X₄ ≤ 3.40', sub: 'Gini=0.19', x: 7.4, y: 1.8, z: -0.6, parent: 2 },
    // Layer 4 (8 High-purity classification leaf buckets)
    { id: 7, label: '类A (98%)', sub: 'Gini=0.02', x: -8.7, y: -0.6, z: 0.9, parent: 3, isLeaf: true },
    { id: 8, label: '类B (92%)', sub: 'Gini=0.07', x: -6.1, y: -0.6, z: 0.4, parent: 3, isLeaf: true },
    { id: 9, label: '类B (95%)', sub: 'Gini=0.05', x: -3.5, y: -0.6, z: 0.2, parent: 4, isLeaf: true },
    { id: 10, label: '类A (91%)', sub: 'Gini=0.08', x: -0.9, y: -0.6, z: -0.1, parent: 4, isLeaf: true },
    { id: 11, label: '类C (94%)', sub: 'Gini=0.06', x: 0.9, y: -0.6, z: 0.1, parent: 5, isLeaf: true },
    { id: 12, label: '类B (90%)', sub: 'Gini=0.09', x: 3.5, y: -0.6, z: -0.2, parent: 5, isLeaf: true },
    { id: 13, label: '类C (96%)', sub: 'Gini=0.04', x: 6.1, y: -0.6, z: -0.4, parent: 6, isLeaf: true },
    { id: 14, label: '类C (99%)', sub: 'Gini=0.01', x: 8.7, y: -0.6, z: -0.9, parent: 6, isLeaf: true },
  ];

  const buildPhases: Array<{
    maxDepth: number;
    path: number[];
    gini: number;
    phase: 'init' | 'condition' | 'update';
    desc: string;
  }> = [
    { maxDepth: 1, path: [0], gini: 0.66, phase: 'init', desc: '建树 [1/8]：计算总样本集合基尼不纯度 Gini(D)=0.66，评估全部特征候选阈值' },
    { maxDepth: 1, path: [0], gini: 0.66, phase: 'condition', desc: '建树 [2/8]：对比特征增益 ΔGini，锁定最优根节点划分条件 X₁ ≤ 0.50 (ΔGini=0.23)' },
    { maxDepth: 2, path: [0, 1], gini: 0.44, phase: 'update', desc: '建树 [3/8]：向左子集生长第 2 层节点 #1 (X₂ ≤ 1.65)，基尼不纯度降至 0.44' },
    { maxDepth: 2, path: [0, 1, 2], gini: 0.41, phase: 'update', desc: '建树 [4/8]：向右子集生长第 2 层节点 #2 (X₃ ≤ 0.80)，基尼不纯度降至 0.41' },
    { maxDepth: 3, path: [0, 1, 3, 4], gini: 0.26, phase: 'condition', desc: '建树 [5/8]：左分支继续递归分裂出第 3 层节点 #3 (X₁≤0.22) 与 #4 (X₄≤2.10)' },
    { maxDepth: 3, path: [0, 2, 5, 6], gini: 0.21, phase: 'condition', desc: '建树 [6/8]：右分支继续递归分裂出第 3 层节点 #5 (X₂≤0.95) 与 #6 (X₄≤3.40)' },
    { maxDepth: 4, path: [0, 1, 3, 7, 8, 9, 10], gini: 0.06, phase: 'update', desc: '建树 [7/8]：左半区 4 个高纯度叶节点 (#7~#10) 达标停机，平均 Gini=0.06' },
    { maxDepth: 4, path: [0, 2, 5, 6, 11, 12, 13, 14], gini: 0.05, phase: 'update', desc: '建树 [8/8]：4 层 15 节点 CART 决策树构建完毕（8 个叶节点平均 Gini=0.05）' },
  ];

  const paths = [
    { path: [0], sample: 1, desc: '推理 Sample #1：注入根节点，检验 X₁=0.18 ≤ 0.50 成立 → 向左分流' },
    { path: [0, 1], sample: 1, desc: '推理 Sample #1：抵达节点 #1，检验 X₂=1.10 ≤ 1.65 成立 → 继续左潜' },
    { path: [0, 1, 3], sample: 1, desc: '推理 Sample #1：抵达节点 #3，检验 X₁=0.18 ≤ 0.22 成立 → 锁定叶 #7' },
    { path: [0, 1, 3, 7], sample: 1, desc: '推理 Sample #1：命中叶节点 #7，输出【类别 A · 98%】(Gini=0.02)！' },
    { path: [0, 1], sample: 2, desc: '推理 Sample #2 (X₁=0.38, X₂=2.05, X₄=1.50)：根左分流 → X₂ > 1.65 转右至 #4' },
    { path: [0, 1, 4], sample: 2, desc: '推理 Sample #2：在节点 #4 检验 X₄=1.50 ≤ 2.10 成立 → 锁定叶 #9' },
    { path: [0, 1, 4, 9], sample: 2, desc: '推理 Sample #2：命中叶节点 #9，输出【类别 B · 95%】(Gini=0.05)！' },
    { path: [0, 2], sample: 3, desc: '推理 Sample #3 (X₁=0.85, X₃=1.20, X₄=4.10)：X₁ > 0.50 转右子树 #2' },
    { path: [0, 2, 6], sample: 3, desc: '推理 Sample #3：X₃=1.20 > 0.80 下潜至 #6，检验 X₄=4.10 > 3.40' },
    { path: [0, 2, 6, 14], sample: 3, desc: '推理 Sample #3：命中叶节点 #14，输出【类别 C · 99%】(Gini=0.01)！' },
  ];

  const buildSteps: VisualizationStep[] = buildPhases.map((b, idx) => ({
    type: 'ml-cart-tree',
    stageLabel: '建树生长 · 基尼分裂',
    nodes: treeNodes,
    activePath: b.path,
    maxDepthVisible: b.maxDepth,
    tracePhase: b.phase,
    traceVars: [
      { name: '阶段', value: `建树 ${idx + 1}/8`, highlight: true },
      { name: '树深度', value: `${b.maxDepth} / 4 层`, highlight: true },
      { name: '当前 Gini', value: b.gini.toFixed(2), highlight: true },
    ],
    chartMetric: {
      title: 'CART 建树平均基尼不纯度下降 (Gini)',
      primaryLabel: 'Gini',
      primaryValue: b.gini,
    },
    description: b.desc,
    metrics: { 阶段: '建树生长', 树深度: `${b.maxDepth}/4`, 平均Gini: b.gini.toFixed(2) },
  }));

  const routeSteps: VisualizationStep[] = paths.map((p, idx) => {
    const curNode = treeNodes[p.path[p.path.length - 1]];
    return {
      type: 'ml-cart-tree',
      stageLabel: '多样本特征路由推理',
      nodes: treeNodes,
      activePath: p.path,
      maxDepthVisible: 4,
      tracePhase: idx === paths.length - 1 ? 'done' : curNode.isLeaf ? 'update' : 'condition',
      traceVars: [
        { name: '测试样本', value: `Sample #${p.sample}`, highlight: true },
        { name: '当前节点', value: curNode.label, highlight: true },
        { name: '纯度指标', value: curNode.sub },
      ],
      chartMetric: {
        title: 'CART 建树平均基尼不纯度下降 (Gini)',
        primaryLabel: 'Gini',
        primaryValue: Number(curNode.sub.replace('Gini=', '')) || 0.05,
      },
      description: p.desc,
      metrics: {
        树结构深度: '4 层 / 15 节点 (8 叶)',
        当前路由深: `Layer ${p.path.length} / 4`,
        测试样本: `Sample #${p.sample}`,
      },
    };
  });

  return [...buildSteps, ...routeSteps];
}

function renderCartDecisionTree(group: THREE.Group, step: VisualizationStep) {
  const maxDepthVisible: number = step.maxDepthVisible ?? 4;
  const getDepth = (id: number) => (id === 0 ? 1 : id <= 2 ? 2 : id <= 6 ? 3 : 4);
  const allNodes: any[] = step.nodes || [];
  const nodes = allNodes.filter((n) => getDepth(n.id) <= maxDepthVisible);
  const nodeById = new Map<number, any>(nodes.map((n) => [n.id, n]));
  const activeSet = new Set<number>(step.activePath || []);
  const lastActive = step.activePath?.[step.activePath.length - 1];

  nodes.forEach((n) => {
    if (n.parent !== undefined && nodeById.has(n.parent)) {
      const p = nodeById.get(n.parent);
      const isRoute = activeSet.has(n.id) && activeSet.has(n.parent);
      group.add(
        createGlowingBeam(
          new THREE.Vector3(p.x, p.y, p.z),
          new THREE.Vector3(n.x, n.y, n.z),
          isRoute ? 0.115 : 0.055,
          isRoute ? 0xfbbf24 : 0x475569,
          0.92
        )
      );
    }
  });

  nodes.forEach((n) => {
    const isHit = activeSet.has(n.id);
    const isCurrent = n.id === lastActive;
    const col = n.isLeaf
      ? isHit
        ? 0x10b981
        : 0x0ea5e9
      : isHit
      ? 0xfbbf24
      : 0xec4899;

    const mesh = new THREE.Mesh(
      n.isLeaf
        ? new THREE.CylinderGeometry(0.46, 0.52, isCurrent ? 0.85 : 0.65, 24)
        : new THREE.SphereGeometry(isCurrent ? 0.6 : 0.45, 28, 28),
      new THREE.MeshStandardMaterial({
        color: col,
        emissive: col,
        emissiveIntensity: isHit ? 0.95 : 0.35,
      })
    );
    mesh.position.set(n.x, n.y, n.z);
    group.add(mesh);

    if (isCurrent) {
      const ring = new THREE.Mesh(
        primitive('TorusGeometry(0.82, 0.05, 12, 36)', () => new THREE.TorusGeometry(0.82, 0.05, 12, 36)),
        new THREE.MeshBasicMaterial({ color: 0xffffff })
      );
      ring.position.set(n.x, n.y, n.z);
      ring.rotation.x = Math.PI / 2;
      group.add(ring);
    }

    group.add(
      createHudBadge([n.x, n.y + 1.12, n.z], {
        text: n.label,
        subText: n.sub,
        borderColor: isHit ? '#fbbf24' : n.isLeaf ? '#34d399' : '#f472b6',
        scale: [2.35, 0.92],
      })
    );
  });
}

// ============================================================================
// 6. SVM 支持向量机 (2D 地面投影 + 3D RBF 高斯钟形曲面 + 最大间隔超平面与支持向量)
// ============================================================================
function genSvmKernelSteps(params: MLHyperParams): VisualizationStep[] {
  const gamma = Math.max(0.06, Math.min(0.45, params.gamma ?? 0.18));
  const pts: { x: number; z: number; r2: number; label: 1 | -1; isSV: boolean }[] = [];
  let s = 100;
  for (let i = 0; i < 24; i++) {
    const angle = (i / 24) * Math.PI * 2;
    const rad = 1.4 + (seededRand(s++) - 0.5) * 0.7;
    const x = Math.cos(angle) * rad;
    const z = Math.sin(angle) * rad;
    pts.push({ x, z, r2: x * x + z * z, label: 1, isSV: rad > 1.55 });
  }
  for (let i = 0; i < 32; i++) {
    const angle = (i / 32) * Math.PI * 2;
    const rad = 4.2 + (seededRand(s++) - 0.5) * 1.1;
    const x = Math.cos(angle) * rad;
    const z = Math.sin(angle) * rad;
    pts.push({ x, z, r2: x * x + z * z, label: -1, isSV: rad < 3.85 });
  }

  const timeline: Array<{
    stageLabel: string;
    lift: number;
    showPlane: boolean;
    planeY: number;
    showMargin: boolean;
    testPoint?: { x: number; z: number; label: string };
    tracePhase: 'init' | 'forward' | 'condition' | 'update' | 'done';
    marginWidth: number;
    desc: string;
  }> = [
    { stageLabel: '二维线性不可分诊断', lift: 0, showPlane: false, planeY: 2.35, showMargin: false, tracePhase: 'init', marginWidth: 0, desc: '步骤 1/16：观察原始二维平面——红点正类 (+1) 位于内圈，蓝点负类 (-1) 同心包围在外圈' },
    { stageLabel: '二维线性不可分诊断', lift: 0.05, showPlane: false, planeY: 2.35, showMargin: false, tracePhase: 'condition', marginWidth: 0, desc: '步骤 2/16：线性不可分诊断——二维空间中找不到任何直线能无误差切分同心圆样本' },
    { stageLabel: 'RBF 核函数逐步升维', lift: 0.2, showPlane: false, planeY: 2.35, showMargin: false, tracePhase: 'forward', marginWidth: 0.2, desc: `步骤 3/16：启用 RBF 高斯核 φ(x)=exp(-${gamma.toFixed(2)}||x||²) 升维 20%，中心区域开始隆起` },
    { stageLabel: 'RBF 核函数逐步升维', lift: 0.4, showPlane: false, planeY: 2.35, showMargin: false, tracePhase: 'forward', marginWidth: 0.4, desc: '步骤 4/16：核映射升维 40%——内圈样本 (r² 较小) 沿 Z 轴快速抬升脱离地面' },
    { stageLabel: 'RBF 核函数逐步升维', lift: 0.6, showPlane: false, planeY: 2.35, showMargin: false, tracePhase: 'forward', marginWidth: 0.6, desc: '步骤 5/16：核映射升维 60%——红蓝两类在高度维度出现明显分界断层' },
    { stageLabel: 'RBF 核函数逐步升维', lift: 0.8, showPlane: false, planeY: 2.35, showMargin: false, tracePhase: 'forward', marginWidth: 0.8, desc: '步骤 6/16：核映射升维 80%——三维高斯钟形流形接近完整展开' },
    { stageLabel: 'RBF 核函数逐步升维', lift: 1.0, showPlane: false, planeY: 2.35, showMargin: false, tracePhase: 'forward', marginWidth: 1.0, desc: '步骤 7/16：核映射升维 100% 完成！原线性不可分问题已在高维空间转为完全线性可分' },
    { stageLabel: '超平面寻优与间隔最大化', lift: 1.0, showPlane: true, planeY: 3.15, showMargin: false, tracePhase: 'condition', marginWidth: 0.45, desc: '步骤 8/16：初始化候选超平面 wᵀφ(x)+b=0 (高度 3.15)，位置偏高导致近边界间隔过窄' },
    { stageLabel: '超平面寻优与间隔最大化', lift: 1.0, showPlane: true, planeY: 2.75, showMargin: false, tracePhase: 'condition', marginWidth: 0.72, desc: '步骤 9/16：求解对偶二次规划调整偏置 b，超平面下沉至 2.75 以增大类间间隔' },
    { stageLabel: '超平面寻优与间隔最大化', lift: 1.0, showPlane: true, planeY: 2.35, showMargin: false, tracePhase: 'update', marginWidth: 1.0, desc: '步骤 10/16：锁定最优分离超平面高度 2.35，上下正负类几何距离达到对称平衡' },
    { stageLabel: '超平面寻优与间隔最大化', lift: 1.0, showPlane: true, planeY: 2.35, showMargin: true, tracePhase: 'update', marginWidth: 1.0, desc: '步骤 11/16：展开上下金色虚线支持向量边界 |wᵀφ(x)+b|=1，计算最大几何间隔 γ=2/||w||' },
    { stageLabel: '超平面寻优与间隔最大化', lift: 1.0, showPlane: true, planeY: 2.35, showMargin: true, tracePhase: 'update', marginWidth: 1.0, desc: '步骤 12/16：锁定紧贴间隔壁的金色支持向量 (αᵢ > 0)，非支持向量 (αᵢ = 0) 可安全忽略' },
    { stageLabel: '新样本推理验证', lift: 1.0, showPlane: true, planeY: 2.35, showMargin: true, testPoint: { x: 0.9, z: 0.6, label: 'Test #1 (+1)' }, tracePhase: 'condition', marginWidth: 1.0, desc: '步骤 13/16：注入测试样本 Test #1 (0.9, 0.6)，计算其高斯核抬升高度落于超平面上方' },
    { stageLabel: '新样本推理验证', lift: 1.0, showPlane: true, planeY: 2.35, showMargin: true, testPoint: { x: 0.9, z: 0.6, label: '判定 +1 ✓' }, tracePhase: 'update', marginWidth: 1.0, desc: '步骤 14/16：Test #1 决策函数 f(x) > 0，高置信判定为【正类 +1】' },
    { stageLabel: '新样本推理验证', lift: 1.0, showPlane: true, planeY: 2.35, showMargin: true, testPoint: { x: 3.6, z: -1.8, label: 'Test #2 (-1)' }, tracePhase: 'condition', marginWidth: 1.0, desc: '步骤 15/16：注入外圈测试样本 Test #2 (3.6, -1.8)，核函数高度显著低于分离超平面' },
    { stageLabel: '新样本推理验证', lift: 1.0, showPlane: true, planeY: 2.35, showMargin: true, testPoint: { x: 3.6, z: -1.8, label: '判定 -1 ✓' }, tracePhase: 'done', marginWidth: 1.0, desc: '步骤 16/16：Test #2 判定为【负类 -1】！RBF 核升维 + 最大间隔超平面全部验证完成' },
  ];

  return timeline.map((st, idx) => ({
    type: 'ml-svm-kernel',
    stageLabel: st.stageLabel,
    pts,
    lift: st.lift,
    gamma,
    showPlane: st.showPlane,
    planeY: st.planeY,
    showMargin: st.showMargin,
    testPoint: st.testPoint,
    tracePhase: st.tracePhase,
    traceVars: [
      { name: 'RBF γ', value: gamma.toFixed(2), highlight: true },
      { name: '升维进度', value: `${Math.round(st.lift * 100)}%`, highlight: true },
      { name: '超平面高度', value: st.showPlane ? `y=${st.planeY.toFixed(2)}` : '未切分' },
    ],
    chartMetric: {
      title: '核空间分离度与最大间隔归一化进度',
      primaryLabel: '间隔比',
      primaryValue: Number(st.marginWidth.toFixed(2)),
    },
    description: st.desc,
    metrics: {
      核函数: `RBF γ=${gamma.toFixed(2)}`,
      升维进度: `${Math.round(st.lift * 100)}%`,
      阶段步数: `${idx + 1}/16`,
    },
  }));
}

function renderSvmKernel(group: THREE.Group, step: VisualizationStep) {
  const { pts, lift, showPlane, showMargin } = step;
  const gamma: number = step.gamma ?? 0.18;
  const planeY: number = step.planeY ?? 2.35;

  // 1. Continuous 3D Gaussian RBF Kernel Bell Wireframe Mesh
  if (lift > 0.05) {
    const bellGeo = new THREE.PlaneGeometry(11.5, 11.5, 28, 28);
    bellGeo.rotateX(-Math.PI / 2);
    const pos = bellGeo.attributes.position;
    for (let i = 0; i < pos.count; i++) {
      const x = pos.getX(i);
      const z = pos.getZ(i);
      const r2 = x * x + z * z;
      pos.setY(i, 0.4 + lift * 4.5 * Math.exp(-gamma * r2));
    }
    bellGeo.computeVertexNormals();
    group.add(
      new THREE.Mesh(
        bellGeo,
        new THREE.MeshBasicMaterial({
          color: 0xa855f7,
          wireframe: true,
          transparent: true,
          opacity: 0.18,
        })
      )
    );
  }

  // 2. Render 2D floor shadow + vertical kernel lift beams + 3D lifted spheres
  pts.forEach((p: any) => {
    const y = 0.4 + lift * 4.5 * Math.exp(-gamma * p.r2);
    const col = p.label === 1 ? 0xf43f5e : 0x38bdf8;

    // 2D original floor shadow dot
    if (lift > 0.1) {
      const shadowDot = new THREE.Mesh(
        primitive('CircleGeometry(0.14, 12)', () => new THREE.CircleGeometry(0.14, 12)),
        new THREE.MeshBasicMaterial({
          color: col,
          transparent: true,
          opacity: 0.32,
          side: THREE.DoubleSide,
        })
      );
      shadowDot.rotation.x = -Math.PI / 2;
      shadowDot.position.set(p.x, 0.05, p.z);
      group.add(shadowDot);

      if (p.label === 1) {
        group.add(
          createGlowingBeam(
            new THREE.Vector3(p.x, 0.05, p.z),
            new THREE.Vector3(p.x, y, p.z),
            0.018,
            0xf43f5e,
            0.28
          )
        );
      }
    }

    const orb = new THREE.Mesh(
      new THREE.SphereGeometry(p.isSV && showMargin ? 0.34 : 0.24, 20, 20),
      new THREE.MeshStandardMaterial({
        color: col,
        emissive: col,
        emissiveIntensity: 0.88,
      })
    );
    orb.position.set(p.x, y, p.z);
    group.add(orb);

    if (p.isSV && showMargin) {
      const halo = new THREE.Mesh(
        primitive('TorusGeometry(0.5, 0.05, 12, 36)', () => new THREE.TorusGeometry(0.5, 0.05, 12, 36)),
        new THREE.MeshBasicMaterial({ color: 0xfbbf24 })
      );
      halo.position.set(p.x, y, p.z);
      halo.rotation.x = Math.PI / 2;
      group.add(halo);
    }
  });

  if (showPlane) {
    const planeGeo = new THREE.PlaneGeometry(11.5, 11.5, 16, 16);
    planeGeo.rotateX(-Math.PI / 2);
    const planeMat = new THREE.MeshStandardMaterial({
      color: 0x10b981,
      emissive: 0x10b981,
      emissiveIntensity: 0.45,
      transparent: true,
      opacity: 0.44,
      side: THREE.DoubleSide,
    });
    const plane = new THREE.Mesh(planeGeo, planeMat);
    plane.position.y = planeY;
    group.add(plane);

    group.add(
      createHudBadge([4.8, planeY + 0.25, 4.8], {
        text: `决策超平面 wᵀφ(x)+b=0 (y=${planeY.toFixed(2)})`,
        borderColor: '#10b981',
        scale: [2.65, 0.78],
      })
    );

    if (showMargin) {
      [planeY - 0.5, planeY + 0.5].forEach((my) => {
        const mWire = new THREE.Mesh(
          planeGeo.clone(),
          new THREE.MeshBasicMaterial({
            color: 0xfbbf24,
            wireframe: true,
            transparent: true,
            opacity: 0.36,
          })
        );
        mWire.position.y = my;
        group.add(mWire);
      });

      // Margin width vertical ruler on the side
      group.add(
        createGlowingBeam(
          new THREE.Vector3(-5.2, planeY - 0.5, 0),
          new THREE.Vector3(-5.2, planeY + 0.5, 0),
          0.06,
          0xfbbf24,
          0.95
        )
      );
      group.add(
        createHudBadge([-5.2, planeY + 1.1, 0], {
          text: '最大间隔 γ = 2/||w||',
          subText: '支持向量 αᵢ > 0',
          borderColor: '#fbbf24',
          scale: [2.4, 0.88],
        })
      );
    }
  }

  if (step.testPoint) {
    const tp = step.testPoint as { x: number; z: number; label: string };
    const tr2 = tp.x * tp.x + tp.z * tp.z;
    const ty = 0.4 + lift * 4.5 * Math.exp(-gamma * tr2);
    const tSphere = new THREE.Mesh(
      primitive('OctahedronGeometry(0.42, 1)', () => new THREE.OctahedronGeometry(0.42, 1)),
      new THREE.MeshStandardMaterial({
        color: 0xffffff,
        emissive: ty >= planeY ? 0xf43f5e : 0x38bdf8,
        emissiveIntensity: 1.0,
      })
    );
    tSphere.position.set(tp.x, ty, tp.z);
    group.add(tSphere);
    group.add(
      createGlowingBeam(
        new THREE.Vector3(tp.x, 0.05, tp.z),
        new THREE.Vector3(tp.x, ty, tp.z),
        0.045,
        0xffffff,
        0.85
      )
    );
    group.add(
      createHudBadge([tp.x, ty + 1.0, tp.z], {
        text: tp.label,
        subText: `φ=${ty.toFixed(2)} vs ${planeY.toFixed(2)}`,
        borderColor: '#ffffff',
        scale: [2.2, 0.85],
      })
    );
  }
}

// ============================================================================
// 7. PCA 主成分分析 (3D 协方差椭球 + PC₁/PC₂/PC₃ 正交特征轴 + 倾斜主子空间投影平面)
// ============================================================================
function genPca3DSteps(): VisualizationStep[] {
  const rawPts: { x: number; y: number; z: number; px: number; py: number; pz: number }[] = [];
  let s = 200;
  for (let i = 0; i < 48; i++) {
    const u = (seededRand(s++) - 0.5) * 9.5; // Major axis PC1
    const v = (seededRand(s++) - 0.5) * 4.2; // Second axis PC2
    const w = (seededRand(s++) - 0.5) * 1.8; // Minor noise axis PC3

    // Rotate tilted into 3D space
    const x = u * 0.86 - w * 0.3;
    const y = 2.8 + u * 0.42 + w * 0.85;
    const z = v;

    // Projected onto PC1-PC2 plane (w = 0)
    const px = u * 0.86;
    const py = 2.8 + u * 0.42;
    const pz = v;
    rawPts.push({ x, y, z, px, py, pz });
  }

  const phases: Array<{
    stageLabel: string;
    proj: number;
    revealedAxes: number;
    showPlane: boolean;
    tracePhase: 'init' | 'condition' | 'update' | 'done';
    retained: number;
    desc: string;
  }> = [
    { stageLabel: '零均值中心化与协方差', proj: 0, revealedAxes: 0, showPlane: false, tracePhase: 'init', retained: 100, desc: '步骤 1/16：原始三维倾斜高相关性点云（存在特征共线性冗余与测量噪声）' },
    { stageLabel: '零均值中心化与协方差', proj: 0, revealedAxes: 0, showPlane: false, tracePhase: 'init', retained: 100, desc: '步骤 2/16：执行 X ← X - mean(X) 零均值中心化并计算 3×3 协方差矩阵 Σ = XᵀX/N' },
    { stageLabel: '谱分解逐轴提取', proj: 0, revealedAxes: 1, showPlane: false, tracePhase: 'condition', retained: 68.4, desc: '步骤 3/16：谱分解提取第一主成分特征向量 PC₁ (方差占比 68.4%，最大拉伸方向)' },
    { stageLabel: '谱分解逐轴提取', proj: 0, revealedAxes: 2, showPlane: false, tracePhase: 'condition', retained: 92.5, desc: '步骤 4/16：提取正交次主轴 PC₂ ⊥ PC₁ (方差占比 24.1%，累计覆盖 92.5%)' },
    { stageLabel: '谱分解逐轴提取', proj: 0, revealedAxes: 3, showPlane: false, tracePhase: 'condition', retained: 100, desc: '步骤 5/16：识别第三特征轴 PC₃ (仅 7.5% 方差，主要对应垂直平面波动噪声)' },
    { stageLabel: '谱分解逐轴提取', proj: 0, revealedAxes: 3, showPlane: true, tracePhase: 'condition', retained: 92.5, desc: '步骤 6/16：由 [PC₁, PC₂] 张成目标二维主子空间投影平面，准备舍弃 PC₃ 维度' },
    { stageLabel: '正交激光渐进投影', proj: 0.15, revealedAxes: 3, showPlane: true, tracePhase: 'update', retained: 92.5, desc: '步骤 7/16：正交投影 15%——样本沿最小二乘垂线方向开始向主子空间平面收缩' },
    { stageLabel: '正交激光渐进投影', proj: 0.30, revealedAxes: 3, showPlane: true, tracePhase: 'update', retained: 92.5, desc: '步骤 8/16：正交投影 30%——PC₃ 方向离散扰动快速衰减' },
    { stageLabel: '正交激光渐进投影', proj: 0.45, revealedAxes: 3, showPlane: true, tracePhase: 'update', retained: 92.5, desc: '步骤 9/16：正交投影 45%——点云厚度明显压扁，逐步贴合倾斜主平面' },
    { stageLabel: '正交激光渐进投影', proj: 0.60, revealedAxes: 3, showPlane: true, tracePhase: 'update', retained: 92.5, desc: '步骤 10/16：正交投影 60%——主轴方向方差分布保持完好' },
    { stageLabel: '正交激光渐进投影', proj: 0.75, revealedAxes: 3, showPlane: true, tracePhase: 'update', retained: 92.5, desc: '步骤 11/16：正交投影 75%——重构误差持续逼近理论下界 λ₃' },
    { stageLabel: '正交激光渐进投影', proj: 0.90, revealedAxes: 3, showPlane: true, tracePhase: 'update', retained: 92.5, desc: '步骤 12/16：正交投影 90%——绝大多数样本已落入 PC₁-PC₂ 主子空间邻域' },
    { stageLabel: '正交激光渐进投影', proj: 1.0, revealedAxes: 3, showPlane: true, tracePhase: 'update', retained: 92.5, desc: '步骤 13/16：正交投影 100% 贴合！计算 Z = X[u₁, u₂] 得到降维后 2D 坐标' },
    { stageLabel: '重构误差与信息保留校验', proj: 1.0, revealedAxes: 2, showPlane: true, tracePhase: 'condition', retained: 92.5, desc: '步骤 14/16：剔除噪声轴 PC₃，特征存储维度从 ℝ³ 压缩至 ℝ² (空间节省 33.3%)' },
    { stageLabel: '重构误差与信息保留校验', proj: 1.0, revealedAxes: 2, showPlane: true, tracePhase: 'condition', retained: 92.5, desc: '步骤 15/16：校验累计方差贡献率 (λ₁+λ₂)/∑λ = 92.5% ≥ 90% 工程阈值' },
    { stageLabel: '重构误差与信息保留校验', proj: 1.0, revealedAxes: 2, showPlane: true, tracePhase: 'done', retained: 92.5, desc: '步骤 16/16：PCA 正交降维圆满完成！低维嵌入空间去噪并完整保留核心结构' },
  ];

  return phases.map((ph, idx) => ({
    type: 'ml-pca-3d',
    stageLabel: ph.stageLabel,
    pts: rawPts,
    proj: ph.proj,
    showAxes: ph.revealedAxes > 0,
    revealedAxes: ph.revealedAxes,
    showPlane: ph.showPlane,
    tracePhase: ph.tracePhase,
    traceVars: [
      { name: '阶段', value: `Step ${idx + 1}/16`, highlight: true },
      { name: '投影比例', value: `${Math.round(ph.proj * 100)}%`, highlight: true },
      { name: '保留方差', value: `${ph.retained}%` },
    ],
    chartMetric: {
      title: '主成分降维投影进度 (%)',
      primaryLabel: '投影压缩 %',
      primaryValue: Math.round(ph.proj * 100),
    },
    description: ph.desc,
    metrics: {
      'PC₁ 方差贡献': '68.4% (λ₁)',
      'PC₂ 方差贡献': '24.1% (λ₂)',
      累计保留方差: `${ph.retained}%`,
    },
  }));
}

function renderPca3D(group: THREE.Group, step: VisualizationStep) {
  const { pts, proj, showAxes } = step;
  const revealedAxes: number = step.revealedAxes ?? (showAxes ? 3 : 0);
  const showPlane: boolean = step.showPlane ?? Boolean(showAxes);

  if (showPlane) {
    // Translucent tilted PC1-PC2 Principal Subspace Plane
    const subGeo = new THREE.PlaneGeometry(10.5, 6.2, 12, 12);
    subGeo.rotateX(-Math.PI / 2);
    const pos = subGeo.attributes.position;
    for (let i = 0; i < pos.count; i++) {
      const u = pos.getX(i);
      const v = pos.getZ(i);
      pos.setXYZ(i, u * 0.86, 2.8 + u * 0.42, v);
    }
    subGeo.computeVertexNormals();
    group.add(
      new THREE.Mesh(
        subGeo,
        new THREE.MeshStandardMaterial({
          color: 0x10b981,
          emissive: 0x059669,
          emissiveIntensity: 0.25,
          transparent: true,
          opacity: 0.22,
          side: THREE.DoubleSide,
        })
      )
    );
    group.add(
      new THREE.Mesh(
        subGeo.clone(),
        new THREE.MeshBasicMaterial({
          color: 0x34d399,
          wireframe: true,
          transparent: true,
          opacity: 0.25,
        })
      )
    );
  }

  if (revealedAxes >= 1) {
    // PC1 major eigenvector axis
    group.add(
      createGlowingBeam(
        new THREE.Vector3(-5.2 * 0.86, 2.8 - 5.2 * 0.42, 0),
        new THREE.Vector3(5.2 * 0.86, 2.8 + 5.2 * 0.42, 0),
        0.1,
        0xf43f5e,
        0.95
      )
    );
    group.add(
      createHudBadge([5.2 * 0.86 + 0.85, 2.8 + 5.2 * 0.42 + 0.5, 0], {
        text: '主轴 PC₁ (68.4%)',
        subText: '最大特征值 λ₁',
        borderColor: '#f43f5e',
        scale: [2.25, 0.85],
      })
    );
  }

  if (revealedAxes >= 2) {
    // PC2 orthogonal eigenvector axis
    group.add(
      createGlowingBeam(
        new THREE.Vector3(0, 2.8, -3.6),
        new THREE.Vector3(0, 2.8, 3.6),
        0.085,
        0x38bdf8,
        0.95
      )
    );
    group.add(
      createHudBadge([0, 3.45, 4.0], {
        text: '次轴 PC₂ (24.1%)',
        subText: '正交 PC₂ ⊥ PC₁',
        borderColor: '#38bdf8',
        scale: [2.25, 0.85],
      })
    );
  }

  if (revealedAxes >= 3) {
    // PC3 minor noise axis (orthogonal normal to PC1-PC2 plane)
    group.add(
      createGlowingBeam(
        new THREE.Vector3(1.8 * 0.3, 2.8 - 1.8 * 0.85, 0),
        new THREE.Vector3(-1.8 * 0.3, 2.8 + 1.8 * 0.85, 0),
        0.055,
        0xf59e0b,
        0.75
      )
    );
    group.add(
      createHudBadge([-1.8 * 0.3 - 0.6, 2.8 + 1.8 * 0.85 + 0.6, 0], {
        text: 'PC₃ 噪声轴 (7.5%)',
        borderColor: '#f59e0b',
        scale: [2.05, 0.72],
      })
    );
  }

  pts.forEach((p: any) => {
    const cx = p.x + (p.px - p.x) * proj;
    const cy = p.y + (p.py - p.y) * proj;
    const cz = p.z + (p.pz - p.z) * proj;

    const col = proj > 0.8 ? 0x10b981 : 0xa855f7;
    const orb = new THREE.Mesh(
      primitive('SphereGeometry(0.21, 16, 16)', () => new THREE.SphereGeometry(0.21, 16, 16)),
      new THREE.MeshStandardMaterial({
        color: col,
        emissive: col,
        emissiveIntensity: 0.82,
      })
    );
    orb.position.set(cx, cy, cz);
    group.add(orb);

    if (proj > 0 && proj < 1) {
      group.add(
        createGlowingBeam(
          new THREE.Vector3(p.x, p.y, p.z),
          new THREE.Vector3(p.px, p.py, p.pz),
          0.028,
          0x10b981,
          0.62
        )
      );
    }
  });
}

// ============================================================================
// 8. Transformer 自注意力机制 (Q/K/V 三色张量块 + 权重语义拱桥 + 6×6 Softmax 注意力水晶矩阵)
// ============================================================================
function genTransformerAttentionSteps(params: MLHyperParams): VisualizationStep[] {
  const tokens = ['小猫', '追逐', '发光', '蝴蝶', '穿过', '花园'];
  const weights: number[][] = [
    [0.52, 0.24, 0.04, 0.12, 0.04, 0.04],
    [0.28, 0.36, 0.06, 0.22, 0.05, 0.03],
    [0.04, 0.06, 0.38, 0.46, 0.03, 0.03],
    [0.18, 0.22, 0.32, 0.20, 0.04, 0.04],
    [0.14, 0.26, 0.04, 0.16, 0.22, 0.18],
    [0.08, 0.06, 0.04, 0.12, 0.28, 0.42],
  ];

  const targetIndices =
    params.focusToken >= 0 && params.focusToken < tokens.length
      ? [params.focusToken]
      : tokens.map((_, idx) => idx);

  const steps: VisualizationStep[] = [
    {
      type: 'ml-transformer',
      stageLabel: 'Q/K/V 线性投影',
      tokens,
      weights,
      activeQuery: targetIndices[0] ?? 0,
      tracePhase: 'init',
      traceVars: [
        { name: '序列长度 n', value: '6 Tokens', highlight: true },
        { name: 'd_k 维度', value: '64 (缩放 1/8)', highlight: true },
      ],
      description: '初始化 6 词序列嵌入并执行 Q=XW_Q、K=XW_K、V=XW_V 三路线性投影',
      metrics: { 序列长度: '6 Tokens', 维度d_k: '64', 注意力阶段: 'Q/K/V 投影' },
    },
  ];

  targetIndices.forEach((qIdx, orderIdx) => {
    const tok = tokens[qIdx];
    const row = weights[qIdx];
    const maxW = Math.max(...row);
    const topKIdx = row.indexOf(maxW);
    const stageLabel =
      targetIndices.length === 1
        ? `聚焦词 "${tok}"`
        : qIdx < 2
        ? '主谓语义关联 (小猫/追逐)'
        : qIdx < 4
        ? '宾语修饰聚焦 (发光/蝴蝶)'
        : '环境语境收束 (穿过/花园)';

    steps.push({
      type: 'ml-transformer',
      stageLabel,
      tokens,
      weights,
      activeQuery: qIdx,
      tracePhase: 'forward',
      traceVars: [
        { name: 'Query 词', value: `"${tok}" (q_${qIdx})`, highlight: true },
        { name: '计算公式', value: 'q · Kᵀ / √d_k', highlight: true },
        { name: '最强Key', value: `"${tokens[topKIdx]}"` },
      ],
      description: `Query "${tok}" [1/3 点积打分]：计算缩放点积分数 scores = (q_${qIdx} · Kᵀ) / √64`,
      metrics: {
        当前Query词: `"${tok}" (Q_${qIdx})`,
        最高关注Key: `"${tokens[topKIdx]}" (${(maxW * 100).toFixed(0)}%)`,
        注意力阶段: 'QKᵀ / √d_k 点积',
      },
    });

    steps.push({
      type: 'ml-transformer',
      stageLabel,
      tokens,
      weights,
      activeQuery: qIdx,
      tracePhase: 'loss',
      traceVars: [
        { name: 'Query 词', value: `"${tok}"` },
        { name: 'Softmax 峰值', value: `${tokens[topKIdx]} (${(maxW * 100).toFixed(0)}%)`, highlight: true },
        { name: '概率分布', value: row.map((w) => w.toFixed(2)).join(' '), highlight: true },
      ],
      description: `Query "${tok}" [2/3 Softmax 归一化]：行向归一化为注意力权重分布 α_${qIdx}，峰值锁定 "${tokens[topKIdx]}" (${(maxW * 100).toFixed(0)}%)`,
      metrics: {
        当前Query词: `"${tok}" (Q_${qIdx})`,
        最高关注Key: `"${tokens[topKIdx]}" (${(maxW * 100).toFixed(0)}%)`,
        注意力阶段: 'Softmax 归一化',
      },
    });

    steps.push({
      type: 'ml-transformer',
      stageLabel,
      tokens,
      weights,
      activeQuery: qIdx,
      tracePhase: 'update',
      traceVars: [
        { name: 'Query 词', value: `"${tok}"` },
        { name: '上下文聚合', value: `∑ α_${qIdx}j · V_j`, highlight: true },
        { name: '主导语义', value: `${tokens[topKIdx]} (${(maxW * 100).toFixed(0)}%)`, highlight: true },
      ],
      description: `Query "${tok}" [3/3 聚合 Value]：沿金色能量拱桥加权融合各 Token 语义向量生成新表征 z_${qIdx}`,
      metrics: {
        当前Query词: `"${tok}" (Q_${qIdx})`,
        最高关注Key: `"${tokens[topKIdx]}" (${(maxW * 100).toFixed(0)}%)`,
        注意力阶段: '加权聚合 V',
      },
    });
  });

  const lastQ = targetIndices[targetIndices.length - 1] ?? 5;
  steps.push({
    type: 'ml-transformer',
    stageLabel: '全局矩阵收尾输出',
    tokens,
    weights,
    activeQuery: lastQ,
    tracePhase: 'done',
    traceVars: [
      { name: '输出矩阵', value: '6×6 Attention 完成', highlight: true },
      { name: '复杂度', value: 'O(N²·d)' },
    ],
    description: '自注意力全序列上下文聚合完成！输出完整上下文感知表征矩阵 Z = Softmax(QKᵀ/√d_k)V',
    metrics: { 输出矩阵: '6×6 完成', 上下文向量: 'Z ∈ ℝ^{6×64}', 状态: 'Done' },
  });

  return steps;
}

function renderTransformerAttention(group: THREE.Group, step: VisualizationStep) {
  const tokens: string[] = step.tokens || [];
  const weights: number[][] = step.weights || [];
  const qIdx: number = step.activeQuery ?? 0;

  const n = tokens.length;
  const spacing = 2.15;
  const offset = ((n - 1) * spacing) / 2;

  const tokenPositions: THREE.Vector3[] = [];

  // 1. Render Token embeddings + Q/K/V projection sub-blocks along upper arc
  tokens.forEach((tok, i) => {
    const x = i * spacing - offset;
    const y = 3.2;
    const z = -2.2;
    const pos = new THREE.Vector3(x, y, z);
    tokenPositions.push(pos);

    const isQuery = i === qIdx;
    const attWeight = weights[qIdx]?.[i] ?? 0;
    const col = isQuery ? 0xf59e0b : attWeight > 0.2 ? 0x10b981 : 0x38bdf8;

    const box = new THREE.Mesh(
      primitive('BoxGeometry(1.38, 0.65, 0.65)', () => new THREE.BoxGeometry(1.38, 0.65, 0.65)),
      new THREE.MeshStandardMaterial({
        color: col,
        emissive: col,
        emissiveIntensity: isQuery ? 0.95 : 0.42 + attWeight,
        metalness: 0.6,
        roughness: 0.2,
      })
    );
    box.position.copy(pos);
    group.add(box);

    // Q / K / V mini projection blocks below each token
    const qkvColors = [0xfbbf24, 0x38bdf8, 0x10b981];
    [-0.38, 0, 0.38].forEach((dx, mIdx) => {
      const mini = new THREE.Mesh(
        primitive('BoxGeometry(0.32, 0.24, 0.32)', () => new THREE.BoxGeometry(0.32, 0.24, 0.32)),
        new THREE.MeshStandardMaterial({
          color: qkvColors[mIdx],
          emissive: qkvColors[mIdx],
          emissiveIntensity: (isQuery && mIdx === 0) || (attWeight > 0.2 && mIdx > 0) ? 0.95 : 0.35,
        })
      );
      mini.position.set(x + dx, y - 0.58, z);
      group.add(mini);
    });

    group.add(
      createHudBadge([x, y + 1.08, z], {
        text: tok,
        subText: isQuery ? '★ QUERY (Q)' : `Key α=${(attWeight * 100).toFixed(0)}%`,
        borderColor: isQuery ? '#fbbf24' : attWeight > 0.2 ? '#10b981' : '#38bdf8',
        scale: [1.85, 0.86],
      })
    );
  });

  // 2. Render arched Self-Attention bridges from activeQuery to all Key tokens
  const qPos = tokenPositions[qIdx];
  if (qPos && weights[qIdx]) {
    weights[qIdx].forEach((w, kIdx) => {
      if (w < 0.06) return;
      const kPos = tokenPositions[kIdx];
      const arcH = 1.25 + Math.abs(qIdx - kIdx) * 0.55;
      const col = w > 0.22 ? 0xf59e0b : 0x38bdf8;
      group.add(createEnergyArc(qPos, kPos, arcH, col, 0.032 + w * 0.18, 0.94));

      // Show weight badge on strong cross-token attention arcs
      if (w >= 0.2 && qIdx !== kIdx) {
        const midX = (qPos.x + kPos.x) / 2;
        const midY = qPos.y + arcH * 0.85;
        group.add(
          createHudBadge([midX, midY, qPos.z], {
            text: `α=${(w * 100).toFixed(0)}%`,
            borderColor: '#fbbf24',
            scale: [1.45, 0.65],
          })
        );
      }
    });
  }

  // 3. Render bottom 6×6 Attention Weight Heatmap Crystal Matrix with Row/Col Labels
  const cellSpacing = 1.15;
  const matOffset = ((n - 1) * cellSpacing) / 2;
  for (let r = 0; r < n; r++) {
    for (let c = 0; c < n; c++) {
      const w = weights[r]?.[c] ?? 0;
      const h = 0.18 + w * 2.3;
      const x = c * cellSpacing - matOffset;
      const z = 1.6 + (r * cellSpacing - matOffset) * 0.65;
      const isActiveRow = r === qIdx;

      const col = isActiveRow ? (w > 0.2 ? 0xf59e0b : 0xa855f7) : 0x334155;
      const bar = new THREE.Mesh(
        new THREE.BoxGeometry(0.85, h, 0.55),
        new THREE.MeshStandardMaterial({
          color: col,
          emissive: col,
          emissiveIntensity: isActiveRow ? 0.8 : 0.18,
        })
      );
      bar.position.set(x, h / 2, z);
      group.add(bar);
    }
  }

  group.add(
    createHudBadge([0, 0.6, 4.15], {
      text: `6×6 注意力矩阵 softmax(QKᵀ/√dₖ)`,
      subText: `当前高亮第 ${qIdx + 1} 行 (${tokens[qIdx]})`,
      borderColor: '#a855f7',
      scale: [2.85, 0.85],
    })
  );
}

// ============================================================================
// Shared helper for the 6 extended AI 3D modules
// ============================================================================
function createMlGlowMesh(
  geo: THREE.BufferGeometry,
  color: number,
  emissiveIntensity: number,
  options: { opacity?: number; pulse?: boolean; phaseOffset?: number } = {}
): THREE.Mesh {
  const opacity = options.opacity ?? 1;
  const mat = new THREE.MeshStandardMaterial({
    color,
    emissive: color,
    emissiveIntensity,
    metalness: 0.55,
    roughness: 0.22,
    transparent: opacity < 1,
    opacity,
  });
  const mesh = new THREE.Mesh(geo, mat);
  if (options.pulse) {
    mesh.userData.pulseGlow = true;
    mesh.userData.baseEmissive = emissiveIntensity;
    mesh.userData.phaseOffset = options.phaseOffset ?? 0;
  }
  return mesh;
}

// ============================================================================
// 9. CNN 卷积神经网络特征提取与最大池化 (Conv2D -> ReLU -> MaxPool -> Softmax)
// ============================================================================
const CNN_INPUT_GRID = [
  [0.1, 0.9, 0.9, 0.2, 0.1],
  [0.1, 0.9, 0.2, 0.8, 0.1],
  [0.2, 0.9, 0.9, 0.9, 0.2],
  [0.1, 0.3, 0.2, 0.9, 0.2],
  [0.1, 0.2, 0.1, 0.9, 0.9],
];

const CNN_KERNEL = [
  [1, 0, -1],
  [1, 1, 0],
  [0, 1, 1],
];

function computeCnnFeatureMap(): number[][] {
  const out: number[][] = [];
  for (let r = 0; r < 3; r++) {
    const row: number[] = [];
    for (let c = 0; c < 3; c++) {
      let sum = 0;
      for (let kr = 0; kr < 3; kr++) {
        for (let kc = 0; kc < 3; kc++) {
          sum += CNN_INPUT_GRID[r + kr][c + kc] * CNN_KERNEL[kr][kc];
        }
      }
      row.push(Number(Math.max(0, sum).toFixed(2)));
    }
    out.push(row);
  }
  return out;
}

function genCnn3DSteps(): VisualizationStep[] {
  const featureMap = computeCnnFeatureMap();
  const scanOrder: Array<[number, number, string]> = [
    [0, 0, '左上角边缘 (0,0)'],
    [0, 1, '上中水平笔画 (0,1)'],
    [0, 2, '右上角折角 (0,2)'],
    [1, 0, '左中竖直边 (1,0)'],
    [1, 1, '中心交汇特征 (1,1)'],
    [1, 2, '右中折线区 (1,2)'],
    [2, 0, '左下角起始边 (2,0)'],
    [2, 1, '下中过渡区 (2,1)'],
    [2, 2, '右下角斜向笔画 (2,2)'],
  ];

  const steps: VisualizationStep[] = [
    {
      type: 'ml-cnn',
      stageLabel: '输入与卷积核初始化',
      kernelPos: null,
      revealedCount: 0,
      pooledCount: 0,
      pooled: false,
      classified: false,
      featureMap,
      tracePhase: 'init',
      traceVars: [
        { name: 'Input', value: '5×5 像素矩阵', highlight: true },
        { name: 'Kernel', value: '3×3 边缘卷积核' },
      ],
      description: '步骤 1/17：初始化 5×5 输入像素矩阵与 3×3 可学习边缘卷积核 W_conv',
      metrics: { 网络层: 'Input 5×5', 卷积核: '3×3', 输出维度: '3×3' },
    },
  ];

  scanOrder.forEach(([kr, kc, label], idx) => {
    const val = featureMap[kr][kc];
    steps.push({
      type: 'ml-cnn',
      stageLabel: '3×3 全窗口卷积滑窗 (9格)',
      kernelPos: [kr, kc],
      revealedCount: idx + 1,
      pooledCount: 0,
      pooled: false,
      classified: false,
      featureMap,
      tracePhase: 'condition',
      traceVars: [
        { name: '窗口坐标', value: `(r=${kr}, c=${kc})`, highlight: true },
        { name: 'ReLU 输出', value: val.toFixed(2), highlight: true },
        { name: '特征格进度', value: `${idx + 1}/9` },
      ],
      chartMetric: {
        title: '卷积滑窗特征响应强度 ReLU(z)',
        primaryLabel: '特征响应',
        primaryValue: Number(val.toFixed(2)),
      },
      description: `滑窗 [${idx + 1}/9]：卷积核移至 ${label}，点积后经 ReLU 激活输出 ${val.toFixed(2)}`,
      metrics: { 感受野: `(${kr},${kc})`, 卷积响应: val.toFixed(2), 已提取格: `${idx + 1}/9` },
    });
  });

  const poolCoords = ['左上 2×2', '右上 2×2', '左下 2×2', '右下 2×2'];
  const poolMaxVals = [
    Math.max(featureMap[0][0], featureMap[0][1], featureMap[1][0], featureMap[1][1]),
    Math.max(featureMap[0][1], featureMap[0][2], featureMap[1][1], featureMap[1][2]),
    Math.max(featureMap[1][0], featureMap[1][1], featureMap[2][0], featureMap[2][1]),
    Math.max(featureMap[1][1], featureMap[1][2], featureMap[2][1], featureMap[2][2]),
  ];
  poolCoords.forEach((lbl, pIdx) => {
    steps.push({
      type: 'ml-cnn',
      stageLabel: '2×2 MaxPool 逐区降采样',
      kernelPos: [Math.floor(pIdx / 2), pIdx % 2],
      revealedCount: 9,
      pooledCount: pIdx + 1,
      pooled: true,
      classified: false,
      featureMap,
      tracePhase: 'update',
      traceVars: [
        { name: '池化区域', value: lbl, highlight: true },
        { name: '区域最大值', value: poolMaxVals[pIdx].toFixed(2), highlight: true },
        { name: '压缩进度', value: `${pIdx + 1}/4` },
      ],
      chartMetric: {
        title: '卷积滑窗特征响应强度 ReLU(z)',
        primaryLabel: '池化峰值',
        primaryValue: Number(poolMaxVals[pIdx].toFixed(2)),
      },
      description: `MaxPool [${pIdx + 1}/4]：提取 ${lbl} 感受野最大值 ${poolMaxVals[pIdx].toFixed(2)}，保留显著纹理并防过拟合`,
      metrics: { 池化算子: '2×2 MaxPool', 当前区: lbl, 峰值响应: poolMaxVals[pIdx].toFixed(2) },
    });
  });

  steps.push({
    type: 'ml-cnn',
    stageLabel: 'Flatten 展平与 Softmax 分类',
    kernelPos: null,
    revealedCount: 9,
    pooledCount: 4,
    pooled: true,
    classified: false,
    featureMap,
    tracePhase: 'update',
    traceVars: [
      { name: 'Flatten 展平', value: '2×2 → 4维向量', highlight: true },
      { name: '全连接映射', value: '4 → 3 类别 logits' },
    ],
    description: 'Flatten 展平：将 2×2 池化特征图拉直为一维特征向量送入全连接线性分类头',
    metrics: { 操作: 'Flatten + FC', 特征维度: '4 → 3', 参数共享: '94%' },
  });

  steps.push({
    type: 'ml-cnn',
    stageLabel: 'Flatten 展平与 Softmax 分类',
    kernelPos: null,
    revealedCount: 9,
    pooledCount: 4,
    pooled: true,
    classified: true,
    featureMap,
    tracePhase: 'condition',
    traceVars: [
      { name: 'Softmax 概率', value: '[0.92, 0.05, 0.03]', highlight: true },
      { name: '最高置信度', value: '目标 A (92%)', highlight: true },
    ],
    description: '计算 Softmax 归一化概率分布，输出各类别空间置信度柱状分布',
    metrics: { 目标A: '92%', 干扰B: '5%', 背景C: '3%' },
  });

  steps.push({
    type: 'ml-cnn',
    stageLabel: 'Flatten 展平与 Softmax 分类',
    kernelPos: null,
    revealedCount: 9,
    pooledCount: 4,
    pooled: true,
    classified: true,
    featureMap,
    tracePhase: 'done',
    traceVars: [
      { name: '最终预测', value: '目标特征 A (92%)', highlight: true },
      { name: '推理状态', value: '完成 (17步全流程)' },
    ],
    description: 'CNN 全链路推理完成！通过局部卷积共享权重成功识别【目标特征 A (92%)】',
    metrics: { 输出分类: '目标特征 A (92%)', 参数共享率: '94%', 状态: '推理完成' },
  });

  return steps;
}

function renderCnn3D(group: THREE.Group, step: VisualizationStep) {
  const fm: number[][] = step.featureMap || computeCnnFeatureMap();
  const kernelPos: [number, number] | null = step.kernelPos || null;
  const revealedCount: number = step.revealedCount ?? 0;
  const pooledCount: number = step.pooledCount ?? (step.pooled ? 4 : 0);

  // 1. Left: 5x5 Input Pixel Grid
  const inX0 = -6.8;
  const spacing = 0.88;
  for (let r = 0; r < 5; r++) {
    for (let c = 0; c < 5; c++) {
      const px = CNN_INPUT_GRID[r][c];
      const inKernel =
        kernelPos !== null &&
        r >= kernelPos[0] &&
        r < kernelPos[0] + 3 &&
        c >= kernelPos[1] &&
        c < kernelPos[1] + 3;
      const h = 0.25 + px * 1.45;
      const col = inKernel ? 0xf59e0b : px > 0.6 ? 0x38bdf8 : 0x334155;
      const box = createMlGlowMesh(new THREE.BoxGeometry(0.7, h, 0.7), col, inKernel ? 0.9 : px * 0.45, {
        pulse: inKernel,
        phaseOffset: (r + c) * 0.3,
      });
      box.position.set(inX0 + (c - 2) * spacing, h / 2 + 0.1, (r - 2) * spacing);
      group.add(box);
    }
  }
  group.add(
    createHudBadge([inX0, 3.2, 0], {
      text: '输入图像 5×5',
      subText: kernelPos ? `3×3 卷积核 @ (${kernelPos[0]},${kernelPos[1]})` : '像素灰度张量',
      borderColor: kernelPos ? '#f59e0b' : '#38bdf8',
      scale: [2.3, 0.92],
    })
  );

  // 2. Center: 3 Stacked 3x3 Feature Map Planes (ReLU outputs)
  const fmX0 = -0.3;
  const fmSpacing = 1.02;
  const revealCoords: Array<[number, number]> = [
    [0, 0],
    [0, 1],
    [0, 2],
    [1, 0],
    [1, 1],
    [1, 2],
    [2, 0],
    [2, 1],
    [2, 2],
  ];

  // Background shadow planes for channel depth
  [0, 1].forEach((layerIdx) => {
    const plane = createMlGlowMesh(
      primitive('BoxGeometry(3.3, 0.1, 3.3)', () => new THREE.BoxGeometry(3.3, 0.1, 3.3)),
      layerIdx === 0 ? 0x4f46e5 : 0x7c3aed,
      0.3,
      { opacity: 0.35 }
    );
    plane.position.set(fmX0 + layerIdx * 0.28, 0.3 + layerIdx * 0.45, 0);
    group.add(plane);
  });

  for (let r = 0; r < 3; r++) {
    for (let c = 0; c < 3; c++) {
      const val = fm[r][c];
      const isFocused = kernelPos !== null && kernelPos[0] === r && kernelPos[1] === c;
      const orderIdx = revealCoords.findIndex(([rr, cc]) => rr === r && cc === c);
      const isRevealed = revealedCount >= 9 || (orderIdx >= 0 && orderIdx < revealedCount);
      const h = isRevealed ? 0.35 + (val / 4.5) * 2.1 : 0.22;
      const col = isFocused ? 0xf43f5e : isRevealed ? 0xa855f7 : 0x1e293b;
      const bar = createMlGlowMesh(new THREE.BoxGeometry(0.76, h, 0.76), col, isFocused ? 0.95 : isRevealed ? 0.55 : 0.1, {
        pulse: isFocused,
      });
      bar.position.set(fmX0 + (c - 1) * fmSpacing, h / 2 + 0.95, (r - 1) * fmSpacing);
      group.add(bar);

      if (isFocused) {
        const kCenter = new THREE.Vector3(
          inX0 + (kernelPos[1] + 1 - 2) * spacing,
          1.4,
          (kernelPos[0] + 1 - 2) * spacing
        );
        const fCenter = new THREE.Vector3(
          fmX0 + (c - 1) * fmSpacing,
          h + 0.95,
          (r - 1) * fmSpacing
        );
        group.add(createEnergyArc(kCenter, fCenter, 1.85, 0xf59e0b, 0.065, 0.92));
      }
    }
  }
  group.add(
    createHudBadge([fmX0, 4.1, 0], {
      text: '卷积特征图 3×3×3',
      subText: 'ReLU(X * W + b)',
      borderColor: '#a855f7',
      scale: [2.4, 0.92],
    })
  );

  // 3. Right: MaxPool 2x2 + Softmax Output Bars
  const poolX0 = 5.4;
  const poolVals = [
    Math.max(fm[0][0], fm[0][1], fm[1][0], fm[1][1]),
    Math.max(fm[0][1], fm[0][2], fm[1][1], fm[1][2]),
    Math.max(fm[1][0], fm[1][1], fm[2][0], fm[2][1]),
    Math.max(fm[1][1], fm[1][2], fm[2][1], fm[2][2]),
  ];
  poolVals.forEach((pv, i) => {
    const r = Math.floor(i / 2);
    const c = i % 2;
    const isPoolActive = step.pooled && i < pooledCount;
    const h = isPoolActive ? 0.45 + (pv / 4.5) * 2.2 : 0.25;
    const col = isPoolActive ? 0x10b981 : 0x334155;
    const pBar = createMlGlowMesh(new THREE.BoxGeometry(0.75, h, 0.75), col, isPoolActive ? 0.75 : 0.12, {
      pulse: Boolean(isPoolActive && !step.classified),
    });
    pBar.position.set(poolX0 + (c - 0.5) * 1.1, h / 2 + 0.15, (r - 0.5) * 1.1);
    group.add(pBar);
    if (isPoolActive) {
      group.add(
        createGlowingBeam(
          new THREE.Vector3(fmX0 + 1.0, 1.8, (r - 0.5) * 0.9),
          new THREE.Vector3(poolX0 + (c - 0.5) * 1.1, h + 0.15, (r - 0.5) * 1.1),
          0.032,
          0x10b981,
          0.7
        )
      );
    }
  });

  if (step.classified) {
    const probs = [0.92, 0.05, 0.03];
    const labels = ['目标A 92%', '干扰B 5%', '背景C 3%'];
    probs.forEach((p, idx) => {
      const ch = 0.4 + p * 3.0;
      const bar = createMlGlowMesh(new THREE.BoxGeometry(0.65, ch, 0.65), idx === 0 ? 0xfbbf24 : 0x38bdf8, idx === 0 ? 0.95 : 0.35, {
        pulse: idx === 0,
      });
      bar.position.set(poolX0 + 2.4, ch / 2 + 0.15, (idx - 1) * 1.35);
      group.add(bar);
      group.add(
        createHudBadge([poolX0 + 2.4, ch + 0.85, (idx - 1) * 1.35], {
          text: labels[idx],
          borderColor: idx === 0 ? '#fbbf24' : '#38bdf8',
          scale: [1.5, 0.68],
        })
      );
    });
  }

  group.add(
    createHudBadge([poolX0, 3.6, 0], {
      text: step.classified ? '2×2 池化 & Softmax' : '2×2 最大池化 MaxPool',
      borderColor: '#10b981',
      scale: [2.45, 0.82],
    })
  );
}

// ============================================================================
// 10. Q-Learning 强化学习迷宫探索与贝尔曼价值曲面更新
// ============================================================================
function genQLearning3DSteps(): VisualizationStep[] {
  const path: Array<{
    stageLabel: string;
    pos: [number, number];
    prev: [number, number] | null;
    tdErr: string;
    reward: string;
    phase: 'init' | 'condition' | 'update' | 'done';
    desc: string;
    vBoost: Record<string, number>;
  }> = [
    // Episode 1: 探索试错与陷阱惩罚 (5 steps)
    { stageLabel: 'Episode 1 · 探索试错与陷阱惩罚', pos: [0, 0], prev: null, tdErr: '0.00', reward: '0', phase: 'init', desc: '初始化 4×4 Q-Table：智能体位于 (0,0)，红色尖峰 (1,1)/(2,2) 为陷阱 (-10)，绿宝石 (3,3) 为宝藏 (+100)', vBoost: {} },
    { stageLabel: 'Episode 1 · 探索试错与陷阱惩罚', pos: [0, 1], prev: [0, 0], tdErr: '-1.00', reward: '-1', phase: 'condition', desc: 'Ep1 [试探]：ε-Greedy 随机探索向右移至 (0,1)，记录步长惩罚 r=-1', vBoost: { '0,1': 0.2 } },
    { stageLabel: 'Episode 1 · 探索试错与陷阱惩罚', pos: [1, 1], prev: [0, 1], tdErr: '-10.0', reward: '-10', phase: 'condition', desc: 'Ep1 [踩入陷阱]：向下试探 (1,1) 误入高危陷阱！收到 -10 强负奖励惩罚', vBoost: { '0,1': 0.12, '1,1': 0.05 } },
    { stageLabel: 'Episode 1 · 探索试错与陷阱惩罚', pos: [0, 1], prev: [1, 1], tdErr: '-2.00', reward: '-1', phase: 'update', desc: 'Ep1 [负向回传]：贝尔曼更新大幅压低 Q((0,1), ↓) 价值，学会避开陷阱 (1,1)', vBoost: { '0,1': 0.15, '1,0': 0.25 } },
    { stageLabel: 'Episode 1 · 探索试错与陷阱惩罚', pos: [0, 0], prev: [0, 1], tdErr: '-0.20', reward: '-1', phase: 'update', desc: 'Ep1 [重启重置]：回到起点 (0,0)，下一轮将优先避开危险右侧转向南下通道', vBoost: { '1,0': 0.32 } },
    // Episode 2: 避障绕行发现宝藏 (7 steps)
    { stageLabel: 'Episode 2 · 避障绕行发现宝藏', pos: [1, 0], prev: [0, 0], tdErr: '-0.70', reward: '-1', phase: 'condition', desc: 'Ep2 [绕行起步]：从 (0,0) 向下安全踏入边缘走廊 (1,0)', vBoost: { '1,0': 0.42 } },
    { stageLabel: 'Episode 2 · 避障绕行发现宝藏', pos: [2, 0], prev: [1, 0], tdErr: '-0.50', reward: '-1', phase: 'condition', desc: 'Ep2 [走廊推进]：继续下探安全格 (2,0)，贴近外缘绕开中路陷阱', vBoost: { '1,0': 0.48, '2,0': 0.55 } },
    { stageLabel: 'Episode 2 · 避障绕行发现宝藏', pos: [2, 1], prev: [2, 0], tdErr: '+4.20', reward: '-1', phase: 'update', desc: 'Ep2 [切入中线]：右转进入 (2,1)，TD 误差由负转正 (+4.20) 嗅到宝藏近邻信号', vBoost: { '1,0': 0.52, '2,0': 0.65, '2,1': 0.95 } },
    { stageLabel: 'Episode 2 · 避障绕行发现宝藏', pos: [3, 1], prev: [2, 1], tdErr: '+12.4', reward: '-1', phase: 'condition', desc: 'Ep2 [底行突破]：向下绕过 (2,2) 陷阱抵达安全底行 (3,1)', vBoost: { '1,0': 0.58, '2,0': 0.72, '2,1': 1.15, '3,1': 1.55 } },
    { stageLabel: 'Episode 2 · 避障绕行发现宝藏', pos: [3, 2], prev: [3, 1], tdErr: '+28.6', reward: '-1', phase: 'update', desc: 'Ep2 [接近终点]：向右踏入 (3,2)，距宝藏 (3,3) 仅一步之遥！', vBoost: { '1,0': 0.62, '2,0': 0.8, '2,1': 1.25, '3,1': 1.85, '3,2': 2.65 } },
    { stageLabel: 'Episode 2 · 避障绕行发现宝藏', pos: [3, 3], prev: [3, 2], tdErr: '+99.0', reward: '+100', phase: 'update', desc: 'Ep2 [首次夺宝]：抵达 (3,3) 斩获 +100 宝藏大奖！高额奖励触发逆向价值传播', vBoost: { '1,0': 0.68, '2,0': 0.9, '2,1': 1.4, '3,1': 2.05, '3,2': 3.1, '3,3': 4.1 } },
    { stageLabel: 'Episode 2 · 避障绕行发现宝藏', pos: [0, 0], prev: [3, 3], tdErr: '+18.5', reward: '0', phase: 'update', desc: 'Ep2 [贝尔曼备份]：沿路径回溯传播折扣回报 γⁿG，整条通道价值台阶初步隆起', vBoost: { '0,0': 0.45, '1,0': 0.75, '2,0': 1.05, '2,1': 1.55, '3,1': 2.2, '3,2': 3.25, '3,3': 4.2 } },
    // Episode 3: 最优确定性策略巡航 (7 steps)
    { stageLabel: 'Episode 3 · 贝尔曼收敛与最优巡航', pos: [1, 0], prev: [0, 0], tdErr: '+0.42', reward: '-1', phase: 'condition', desc: 'Ep3 [贪心巡航 1/6]：按 π*(s)=argmax Q(s,a) 稳定下行至 (1,0)', vBoost: { '0,0': 0.55, '1,0': 0.88, '2,0': 1.18, '2,1': 1.65, '3,1': 2.3, '3,2': 3.3, '3,3': 4.3 } },
    { stageLabel: 'Episode 3 · 贝尔曼收敛与最优巡航', pos: [2, 0], prev: [1, 0], tdErr: '+0.28', reward: '-1', phase: 'condition', desc: 'Ep3 [贪心巡航 2/6]：沿上升价值坡道前进至 (2,0)', vBoost: { '0,0': 0.58, '1,0': 0.9, '2,0': 1.25, '2,1': 1.72, '3,1': 2.35, '3,2': 3.35, '3,3': 4.35 } },
    { stageLabel: 'Episode 3 · 贝尔曼收敛与最优巡航', pos: [2, 1], prev: [2, 0], tdErr: '+0.19', reward: '-1', phase: 'update', desc: 'Ep3 [贪心巡航 3/6]：步步踩在高价值阶梯上向右拐入 (2,1)', vBoost: { '0,0': 0.6, '1,0': 0.92, '2,0': 1.28, '2,1': 1.8, '3,1': 2.4, '3,2': 3.38, '3,3': 4.38 } },
    { stageLabel: 'Episode 3 · 贝尔曼收敛与最优巡航', pos: [3, 1], prev: [2, 1], tdErr: '+0.12', reward: '-1', phase: 'condition', desc: 'Ep3 [贪心巡航 4/6]：越过中线高效切入底行 (3,1)', vBoost: { '0,0': 0.62, '1,0': 0.94, '2,0': 1.3, '2,1': 1.82, '3,1': 2.45, '3,2': 3.4, '3,3': 4.4 } },
    { stageLabel: 'Episode 3 · 贝尔曼收敛与最优巡航', pos: [3, 2], prev: [3, 1], tdErr: '+0.05', reward: '-1', phase: 'update', desc: 'Ep3 [贪心巡航 5/6]：到达 (3,2)，TD 误差趋近 0，说明价值曲面已充分收敛', vBoost: { '0,0': 0.64, '1,0': 0.95, '2,0': 1.32, '2,1': 1.85, '3,1': 2.48, '3,2': 3.45, '3,3': 4.42 } },
    { stageLabel: 'Episode 3 · 贝尔曼收敛与最优巡航', pos: [3, 3], prev: [3, 2], tdErr: '+0.01', reward: '+100', phase: 'update', desc: 'Ep3 [无错抵达 6/6]：零失误冲线抵达宝藏终点 (3,3)！', vBoost: { '0,0': 0.65, '1,0': 0.96, '2,0': 1.34, '2,1': 1.86, '3,1': 2.5, '3,2': 3.48, '3,3': 4.45 } },
    { stageLabel: 'Episode 3 · 贝尔曼收敛与最优巡航', pos: [3, 3], prev: null, tdErr: '0.00', reward: '+100', phase: 'done', desc: 'Q*(s,a) 与最优策略 π*(s) 彻底收敛，全图点亮平滑递升的最优导航高速公路！', vBoost: { '0,0': 0.65, '1,0': 0.96, '2,0': 1.34, '2,1': 1.86, '3,1': 2.5, '3,2': 3.48, '3,3': 4.45, '0,1': 0.3, '0,2': 0.5, '0,3': 1.2, '1,2': 1.1, '1,3': 2.2, '2,3': 3.4 } },
  ];

  return path.map((item, idx) => {
    const curV = item.vBoost[`${item.pos[0]},${item.pos[1]}`] ?? 0;
    return {
      type: 'ml-qlearning',
      stageLabel: item.stageLabel,
      agentPos: item.pos,
      prevPos: item.prev,
      vBoost: item.vBoost,
      converged: idx === path.length - 1,
      tracePhase: item.phase,
      traceVars: [
        { name: '位置 (r, c)', value: `(${item.pos[0]}, ${item.pos[1]})`, highlight: true },
        { name: 'TD 误差 δ', value: item.tdErr, highlight: true },
        { name: '即时奖励 r', value: item.reward },
      ],
      chartMetric: {
        title: '当前状态价值 V(s) 跃迁趋势',
        primaryLabel: 'V(s)',
        primaryValue: Number(curV.toFixed(2)),
      },
      description: item.desc,
      metrics: {
        当前坐标: `(${item.pos[0]}, ${item.pos[1]})`,
        即时奖励: item.reward,
        TD误差δ: item.tdErr,
        折扣因子γ: '0.90',
      },
    };
  });
}

function renderQLearning3D(group: THREE.Group, step: VisualizationStep) {
  const hazards = new Set(['1,1', '2,2']);
  const goalKey = '3,3';
  const optimalRoute: Array<[number, number]> = [
    [0, 0],
    [1, 0],
    [2, 0],
    [2, 1],
    [3, 1],
    [3, 2],
    [3, 3],
  ];
  const vBoost: Record<string, number> = step.vBoost || {};
  const agentPos: [number, number] = step.agentPos || [0, 0];
  const spacing = 2.45;
  const toWorld = (r: number, c: number, y = 0) =>
    new THREE.Vector3((c - 1.5) * spacing, y, (r - 1.5) * spacing);

  for (let r = 0; r < 4; r++) {
    for (let c = 0; c < 4; c++) {
      const key = `${r},${c}`;
      const isHazard = hazards.has(key);
      const isGoal = key === goalKey;
      const isAgent = r === agentPos[0] && c === agentPos[1];
      const v = vBoost[key] ?? (isGoal ? 3.5 : 0.25);
      const h = isHazard ? 1.0 : Math.max(0.35, v);
      const col = isHazard ? 0xf43f5e : isGoal ? 0x10b981 : v > 1.0 ? 0x38bdf8 : 0x334155;

      const tile = createMlGlowMesh(new THREE.BoxGeometry(1.85, h, 1.85), col, isHazard || isGoal || isAgent ? 0.78 : Math.min(0.65, 0.15 + v * 0.15), {
        pulse: isGoal || isAgent,
        phaseOffset: r + c,
      });
      tile.position.copy(toWorld(r, c, h / 2));
      group.add(tile);

      if (isHazard) {
        const spike = createMlGlowMesh(primitive('OctahedronGeometry(0.45, 0)', () => new THREE.OctahedronGeometry(0.45, 0)), 0xfb7185, 0.95);
        spike.position.copy(toWorld(r, c, h + 0.65));
        group.add(spike);
      }
      if (isGoal) {
        const gem = createMlGlowMesh(primitive('OctahedronGeometry(0.62, 0)', () => new THREE.OctahedronGeometry(0.62, 0)), 0xfbbf24, 1.1, { pulse: true });
        gem.position.copy(toWorld(r, c, h + 0.85));
        group.add(gem);
        group.add(
          createHudBadge(toWorld(r, c, h + 1.85), {
            text: '宝藏 +100',
            borderColor: '#10b981',
            scale: [1.8, 0.75],
          })
        );
      }
    }
  }

  // Moving Agent sphere (smoothly tweened from prevPos to agentPos)
  const ah = Math.max(0.35, vBoost[`${agentPos[0]},${agentPos[1]}`] ?? 0.35);
  const toAgentVec = toWorld(agentPos[0], agentPos[1], ah + 0.65);
  const agentGroup = new THREE.Group();
  if (step.prevPos) {
    const [pr, pc] = step.prevPos as [number, number];
    const ph = Math.max(0.35, vBoost[`${pr},${pc}`] ?? 0.35);
    const fromAgentVec = toWorld(pr, pc, ph + 0.65);
    agentGroup.position.copy(fromAgentVec);
    agentGroup.userData.tweenPos = { from: fromAgentVec, to: toAgentVec, duration: 340 };
  } else {
    agentGroup.position.copy(toAgentVec);
  }

  const agent = createMlGlowMesh(primitive('SphereGeometry(0.55, 24, 24)', () => new THREE.SphereGeometry(0.55, 24, 24)), 0xfbbf24, 1.0, { pulse: true });
  agentGroup.add(agent);

  agentGroup.add(
    createHudBadge([0, 1.0, 0], {
      text: `Agent (${agentPos[0]},${agentPos[1]})`,
      subText: `V(s)=${(vBoost[`${agentPos[0]},${agentPos[1]}`] ?? 0).toFixed(2)}`,
      borderColor: '#fbbf24',
      scale: [2.1, 0.9],
    })
  );
  group.add(agentGroup);

  // TD Update Energy Arc from previous position
  if (step.prevPos) {
    const [pr, pc] = step.prevPos as [number, number];
    const ph = Math.max(0.35, vBoost[`${pr},${pc}`] ?? 0.35);
    group.add(
      createEnergyArc(
        toWorld(pr, pc, ph + 0.65),
        toWorld(agentPos[0], agentPos[1], ah + 0.65),
        1.5,
        0x38bdf8,
        0.075,
        0.95
      )
    );
  }

  // Optimal policy highway on convergence
  if (step.converged) {
    for (let i = 0; i < optimalRoute.length - 1; i++) {
      const [r1, c1] = optimalRoute[i];
      const [r2, c2] = optimalRoute[i + 1];
      const h1 = Math.max(0.35, vBoost[`${r1},${c1}`] ?? 0.35) + 0.35;
      const h2 = Math.max(0.35, vBoost[`${r2},${c2}`] ?? 0.35) + 0.35;
      group.add(createGlowingBeam(toWorld(r1, c1, h1), toWorld(r2, c2, h2), 0.08, 0x10b981, 0.92));
    }
  }
}

// ============================================================================
// 11. Diffusion 扩散模型去噪采样 (Gaussian Cloud -> 3D Torus-Ring Manifold)
// ============================================================================
function genDiffusion3DSteps(): VisualizationStep[] {
  const N = 64;
  const targets: Array<[number, number, number]> = [];
  const noises: Array<[number, number, number]> = [];

  for (let i = 0; i < N; i++) {
    const theta = (i / 32) * Math.PI * 2;
    if (i < 32) {
      // Inner tilted cyan halo ring
      const r = 3.2;
      const x = Math.cos(theta) * r;
      const y = 3.2 + Math.sin(theta) * r * 0.42;
      const z = Math.sin(theta) * r * 0.9;
      targets.push([x, y, z]);
    } else {
      // Outer counter-tilted emerald ring
      const r = 5.4;
      const x = Math.cos(theta) * r;
      const y = 3.2 - Math.sin(theta) * r * 0.42;
      const z = Math.sin(theta) * r * 0.9;
      targets.push([x, y, z]);
    }

    const nx = (seededRand(i * 7 + 1) - 0.5) * 14;
    const ny = 0.5 + seededRand(i * 7 + 2) * 7.0;
    const nz = (seededRand(i * 7 + 3) - 0.5) * 14;
    noises.push([nx, ny, nz]);
  }

  const nodes = [
    { t: 900, w: 0.88, snr: '-13 dB', stage: '高温纯噪拆解 (t=900→600)' },
    { t: 750, w: 0.74, snr: '-7 dB', stage: '高温纯噪拆解 (t=900→600)' },
    { t: 600, w: 0.58, snr: '-2 dB', stage: '高温纯噪拆解 (t=900→600)' },
    { t: 450, w: 0.43, snr: '+4 dB', stage: '中温语义轮廓塑形 (t=450→200)' },
    { t: 300, w: 0.28, snr: '+9 dB', stage: '中温语义轮廓塑形 (t=450→200)' },
    { t: 200, w: 0.17, snr: '+14 dB', stage: '中温语义轮廓塑形 (t=450→200)' },
    { t: 100, w: 0.08, snr: '+20 dB', stage: '低温精细对齐收敛 (t=100→0)' },
    { t: 40, w: 0.03, snr: '+28 dB', stage: '低温精细对齐收敛 (t=100→0)' },
  ];

  const makePositions = (w: number) =>
    targets.map((tgt, i) => {
      const n = noises[i];
      return [
        tgt[0] * (1 - w) + n[0] * w,
        tgt[1] * (1 - w) + n[1] * w,
        tgt[2] * (1 - w) + n[2] * w,
      ] as [number, number, number];
    });

  const steps: VisualizationStep[] = [
    {
      type: 'ml-diffusion',
      stageLabel: '高斯白噪声初始化 (t=1000)',
      tVal: 1000,
      noiseWeight: 1.0,
      positions: makePositions(1.0),
      targets,
      tracePhase: 'init',
      traceVars: [
        { name: '时间步 t', value: '1000', highlight: true },
        { name: '噪声比例', value: '100% N(0,I)', highlight: true },
        { name: '信噪比 SNR', value: '-18 dB' },
      ],
      chartMetric: {
        title: '逆向去噪噪声残留比例 (%)',
        primaryLabel: '噪声 %',
        primaryValue: 100,
      },
      description: '步骤 1/19：从标准正态分布采样纯高斯白噪声 x_T ~ N(0,I) (t=1000)，启动逆向扩散',
      metrics: { 时间步t: 1000, 噪声比例: '100%', 信噪比SNR: '-18 dB', 采样粒子: `${N}` },
    },
  ];

  let prevW = 1.0;
  nodes.forEach((nd) => {
    steps.push({
      type: 'ml-diffusion',
      stageLabel: nd.stage,
      tVal: nd.t,
      noiseWeight: prevW,
      positions: makePositions(prevW),
      targets,
      tracePhase: 'condition',
      traceVars: [
        { name: '时间步 t', value: String(nd.t), highlight: true },
        { name: 'U-Net 估计', value: `ε_θ(x_${nd.t}, ${nd.t})`, highlight: true },
        { name: '信噪比 SNR', value: nd.snr },
      ],
      description: `t=${nd.t} [1/2 Score 预测]：U-Net 估计潜空间紫色噪声场 ε_θ(xₜ, t) 指向中心双环流形`,
      metrics: { 时间步t: nd.t, 子阶段: '预测噪声 Score', 信噪比SNR: nd.snr, 采样粒子: `${N}` },
    });

    steps.push({
      type: 'ml-diffusion',
      stageLabel: nd.stage,
      tVal: nd.t,
      noiseWeight: nd.w,
      positions: makePositions(nd.w),
      targets,
      tracePhase: 'update',
      traceVars: [
        { name: '时间步 t', value: String(nd.t), highlight: true },
        { name: '噪声比例', value: `${Math.round(nd.w * 100)}%`, highlight: true },
        { name: '信噪比 SNR', value: nd.snr },
      ],
      chartMetric: {
        title: '逆向去噪噪声残留比例 (%)',
        primaryLabel: '噪声 %',
        primaryValue: Math.round(nd.w * 100),
      },
      description: `t=${nd.t} [2/2 逆向去噪收缩]：沿 -ε_θ 方向迈步 x_{t-1}，噪声比例降至 ${Math.round(nd.w * 100)}%`,
      metrics: { 时间步t: nd.t, 噪声比例: `${Math.round(nd.w * 100)}%`, 信噪比SNR: nd.snr, 采样粒子: `${N}` },
    });
    prevW = nd.w;
  });

  steps.push({
    type: 'ml-diffusion',
    stageLabel: '低温精细对齐收敛 (t=100→0)',
    tVal: 0,
    noiseWeight: 0.0,
    positions: makePositions(0.0),
    targets,
    tracePhase: 'condition',
    traceVars: [
      { name: '时间步 t', value: '0', highlight: true },
      { name: '方差 σ₀', value: '0.00 (锁定)', highlight: true },
    ],
    chartMetric: {
      title: '逆向去噪噪声残留比例 (%)',
      primaryLabel: '噪声 %',
      primaryValue: 0,
    },
    description: 't=0 [拓扑校验]：内外双环几何拓扑误差归零，消除全部残余扰动 σ₀→0',
    metrics: { 时间步t: 0, 噪声比例: '0%', 信噪比SNR: '+∞', 采样粒子: `${N}` },
  });

  steps.push({
    type: 'ml-diffusion',
    stageLabel: '低温精细对齐收敛 (t=100→0)',
    tVal: 0,
    noiseWeight: 0.0,
    positions: makePositions(0.0),
    targets,
    tracePhase: 'done',
    traceVars: [
      { name: '输出流形 x₀', value: '3D 双环流形重构完成', highlight: true },
      { name: '总去噪步数', value: '19 步精细采样' },
    ],
    chartMetric: {
      title: '逆向去噪噪声残留比例 (%)',
      primaryLabel: '噪声 %',
      primaryValue: 0,
    },
    description: 'DDPM 逆向扩散采样彻底完成！从纯高斯噪声精准雕刻出 3D 青绿双环流形 x₀',
    metrics: { 时间步t: 0, 噪声比例: '0%', 信噪比SNR: '+∞ (Clean)', 状态: '收敛完成' },
  });

  return steps;
}

function renderDiffusion3D(group: THREE.Group, step: VisualizationStep) {
  const positions: Array<[number, number, number]> = step.positions || [];
  const targets: Array<[number, number, number]> = step.targets || [];
  const w: number = step.noiseWeight ?? 0;

  // Center holographic U-Net guide ring
  const guide = createMlGlowMesh(primitive('TorusGeometry(4.3, 0.055, 16, 72)', () => new THREE.TorusGeometry(4.3, 0.055, 16, 72)), 0xa855f7, 0.55, {
    opacity: 0.35 + (1 - w) * 0.4,
  });
  guide.rotation.x = Math.PI / 2;
  guide.position.set(0, 3.2, 0);
  group.add(guide);

  positions.forEach((p, idx) => {
    const isInner = idx < 32;
    const cleanCol = isInner ? 0x38bdf8 : 0x10b981;
    const col = w > 0.6 ? 0xf59e0b : cleanCol;
    const particle = createMlGlowMesh(
      new THREE.SphereGeometry(w === 0 ? 0.24 : 0.2, 14, 14),
      col,
      0.45 + (1 - w) * 0.55,
      { pulse: w === 0 || (w > 0.2 && idx % 6 === 0), phaseOffset: idx * 0.4 }
    );
    particle.position.set(p[0], p[1], p[2]);
    group.add(particle);

    // Draw U-Net score velocity vectors for representative sample particles while denoising
    if (w > 0.08 && idx % 5 === 0 && targets[idx]) {
      const curVec = new THREE.Vector3(p[0], p[1], p[2]);
      const tgtVec = new THREE.Vector3(targets[idx][0], targets[idx][1], targets[idx][2]);
      const guideEnd = curVec.clone().lerp(tgtVec, 0.55);
      group.add(createGlowingBeam(curVec, guideEnd, 0.035, 0xa855f7, 0.72));
    }
  });

  group.add(
    createHudBadge([0, 7.2, 0], {
      text: `Diffusion 去噪步 t = ${step.tVal}`,
      subText: w === 0 ? '✓ Clean Manifold x₀' : `Score Field -ε(xₜ, t)`,
      borderColor: w === 0 ? '#10b981' : '#a855f7',
      scale: [2.6, 0.95],
    })
  );
}

// ============================================================================
// 12. RAG 检索增强生成与 3D HNSW 向量分层图检索
// ============================================================================
function genRag3DSteps(): VisualizationStep[] {
  const entries: Array<{
    stageLabel: string;
    phase: string;
    activeLayer: number;
    matchedIds: number[];
    tracePhase: 'init' | 'condition' | 'update' | 'done';
    topCos: number;
    kCount: string;
    desc: string;
  }> = [
    { stageLabel: 'Query 语义编码', phase: 'encode', activeLayer: 2, matchedIds: [], tracePhase: 'init', topCos: 0.0, kCount: '0/3', desc: '步骤 1/16：接收用户提问文本，执行分词与前置 Embedding 语义张量归一化' },
    { stageLabel: 'Query 语义编码', phase: 'encode', activeLayer: 2, matchedIds: [], tracePhase: 'init', topCos: 0.35, kCount: '0/3', desc: '步骤 2/16：生成稠密查询向量 q ∈ ℝ^d，注入 HNSW 向量空间右上角顶层入口' },
    { stageLabel: 'HNSW 分层图下探', phase: 'layer2', activeLayer: 2, matchedIds: [], tracePhase: 'condition', topCos: 0.62, kCount: '0/3', desc: '步骤 3/16：在 Layer 2 稀疏高速跳点层执行大跨度余弦近邻试探，快速缩窄语义象限' },
    { stageLabel: 'HNSW 分层图下探', phase: 'layer2', activeLayer: 2, matchedIds: [1], tracePhase: 'condition', topCos: 0.78, kCount: '1/3', desc: '步骤 4/16：锁定 Layer 2 局部最优导航枢轴节点 (cos=0.78)，垂直下跳进入 Layer 1' },
    { stageLabel: 'HNSW 分层图下探', phase: 'layer1', activeLayer: 1, matchedIds: [1, 4], tracePhase: 'condition', topCos: 0.85, kCount: '1/3', desc: '步骤 5/16：沿 Layer 1 区域聚类小世界边推进搜索，排除无关子图域' },
    { stageLabel: 'HNSW 分层图下探', phase: 'layer1', activeLayer: 0, matchedIds: [1, 4], tracePhase: 'condition', topCos: 0.89, kCount: '2/3', desc: '步骤 6/16：Layer 1 贪心收敛 (cos=0.89)，锁定最邻近桥接点下探至 Layer 0 稠密库' },
    { stageLabel: 'Top-3 切片召回与重排', phase: 'layer0', activeLayer: 0, matchedIds: [2], tracePhase: 'condition', topCos: 0.94, kCount: '1/3', desc: '步骤 7/16：在 Layer 0 稠密文档块中优先命中 Chunk #2（最高余弦相似度 cos = 0.94）' },
    { stageLabel: 'Top-3 切片召回与重排', phase: 'layer0', activeLayer: 0, matchedIds: [2, 5], tracePhase: 'condition', topCos: 0.94, kCount: '2/3', desc: '步骤 8/16：扩展邻接边召回第二条互补证据 Chunk #5（cos = 0.91）' },
    { stageLabel: 'Top-3 切片召回与重排', phase: 'layer0', activeLayer: 0, matchedIds: [2, 5, 7], tracePhase: 'update', topCos: 0.94, kCount: '3/3', desc: '步骤 9/16：召回第三条背景支撑切片 Chunk #7（cos = 0.88），凑齐 Top-3 候选池' },
    { stageLabel: 'Top-3 切片召回与重排', phase: 'layer0', activeLayer: 0, matchedIds: [2, 5, 7], tracePhase: 'update', topCos: 0.96, kCount: '3/3', desc: '步骤 10/16：Cross-Encoder 重排 (Rerank) 交叉打分，过滤冗余句子提纯证据' },
    { stageLabel: 'Top-3 切片召回与重排', phase: 'layer0', activeLayer: 0, matchedIds: [2, 5, 7], tracePhase: 'update', topCos: 0.96, kCount: '3/3', desc: '步骤 11/16：锁定最终 Top-3 高置信引用切片 #2/#5/#7，准备注入模型上下文' },
    { stageLabel: '上下文增强与溯源生成', phase: 'augment', activeLayer: 0, matchedIds: [2, 5, 7], tracePhase: 'update', topCos: 0.96, kCount: '3/3', desc: '步骤 12/16：构造系统提示词骨架，将 3 份切片沿绿色能量拱桥注入 LLM 上下文窗口' },
    { stageLabel: '上下文增强与溯源生成', phase: 'augment', activeLayer: 0, matchedIds: [2, 5, 7], tracePhase: 'update', topCos: 0.96, kCount: '3/3', desc: '步骤 13/16：注入引用约束规则，要求模型严格依据检索证据作答抑制无根据幻觉' },
    { stageLabel: '上下文增强与溯源生成', phase: 'generate', activeLayer: -1, matchedIds: [2, 5, 7], tracePhase: 'update', topCos: 0.97, kCount: '3/3', desc: '步骤 14/16：LLM 生成塔基于 640 增强 tokens 自回归解码核心结论' },
    { stageLabel: '上下文增强与溯源生成', phase: 'generate', activeLayer: -1, matchedIds: [2, 5, 7], tracePhase: 'condition', topCos: 0.97, kCount: '3/3', desc: '步骤 15/16：执行事实一致性与来源角标校验，确保每条论断均精准绑定 Chunk #2/#5/#7' },
    { stageLabel: '上下文增强与溯源生成', phase: 'generate', activeLayer: -1, matchedIds: [2, 5, 7], tracePhase: 'done', topCos: 0.97, kCount: '3/3', desc: '步骤 16/16：RAG 全链路检索增强生成完成！输出带精准知识溯源的 97% 高置信回答' },
  ];

  return entries.map((e, idx) => ({
    type: 'ml-rag',
    stageLabel: e.stageLabel,
    phase: e.phase,
    activeLayer: e.activeLayer,
    matchedIds: e.matchedIds,
    tracePhase: e.tracePhase,
    traceVars: [
      { name: '当前阶段', value: e.stageLabel, highlight: true },
      { name: 'HNSW 层', value: e.activeLayer >= 0 ? `Layer ${e.activeLayer}` : 'LLM 生成', highlight: true },
      { name: '最高余弦', value: e.topCos > 0 ? e.topCos.toFixed(2) : '-' },
    ],
    chartMetric: {
      title: 'RAG 证据匹配度与检索置信曲线',
      primaryLabel: '相似度/置信',
      primaryValue: e.topCos,
    },
    description: e.desc,
    metrics: {
      当前阶段: e.stageLabel,
      HNSW层: e.activeLayer >= 0 ? `Layer ${e.activeLayer}` : 'LLM 输出',
      最高余弦: e.topCos.toFixed(2),
      召回TopK: e.kCount,
      步数: `${idx + 1}/16`,
    },
  }));
}

function renderRag3D(group: THREE.Group, step: VisualizationStep) {
  const layerYs = [0.8, 3.3, 5.8];
  const layerConfigs = [
    { label: 'Layer 0 · 稠密文档块 (8)', nodes: 8, radius: 4.1, color: 0x38bdf8 },
    { label: 'Layer 1 · 语义聚类导航 (5)', nodes: 5, radius: 3.1, color: 0x818cf8 },
    { label: 'Layer 2 · 顶层高速跳点 (3)', nodes: 3, radius: 2.0, color: 0xa855f7 },
  ];
  const matched = new Set<number>(step.matchedIds || []);
  const graphX0 = -2.0;

  const layerNodePositions: THREE.Vector3[][] = [[], [], []];

  layerConfigs.forEach((cfg, lIdx) => {
    const y = layerYs[lIdx];
    const plate = createMlGlowMesh(new THREE.CylinderGeometry(cfg.radius + 0.5, cfg.radius + 0.5, 0.08, 36), cfg.color, 0.2, {
      opacity: 0.2,
    });
    plate.position.set(graphX0, y - 0.12, 0);
    group.add(plate);

    for (let i = 0; i < cfg.nodes; i++) {
      const ang = (i / cfg.nodes) * Math.PI * 2 + lIdx * 0.4;
      const pos = new THREE.Vector3(graphX0 + Math.cos(ang) * cfg.radius, y, Math.sin(ang) * cfg.radius * 0.78);
      layerNodePositions[lIdx].push(pos);
      const isHit = (lIdx === 0 && matched.has(i)) || (lIdx > 0 && i === 0 && step.activeLayer <= lIdx);
      const col = isHit ? 0x10b981 : cfg.color;
      const nodeMesh = createMlGlowMesh(new THREE.SphereGeometry(isHit ? 0.34 : 0.24, 18, 18), col, isHit ? 0.95 : 0.42, {
        pulse: isHit,
      });
      nodeMesh.position.copy(pos);
      group.add(nodeMesh);
    }

    // Intra-layer edges
    for (let i = 0; i < cfg.nodes; i++) {
      const next = (i + 1) % cfg.nodes;
      group.add(createGlowingBeam(layerNodePositions[lIdx][i], layerNodePositions[lIdx][next], 0.02, cfg.color, 0.32));
    }
  });

  // Query origin orb
  const qOrigin = new THREE.Vector3(-8.0, 5.8, 0);
  const queryOrb = createMlGlowMesh(primitive('OctahedronGeometry(0.55, 0)', () => new THREE.OctahedronGeometry(0.55, 0)), 0xfbbf24, 1.0, { pulse: true });
  queryOrb.position.copy(qOrigin);
  group.add(queryOrb);
  group.add(
    createHudBadge([-8.0, 7.0, 0], {
      text: 'Query 向量',
      borderColor: '#fbbf24',
      scale: [1.8, 0.72],
    })
  );

  // Traversal arcs down HNSW layers
  if (layerNodePositions[2][0]) {
    group.add(createEnergyArc(qOrigin, layerNodePositions[2][0], 1.1, 0xfbbf24, 0.06, 0.92));
  }
  if (step.phase !== 'encode' && layerNodePositions[1][0] && layerNodePositions[2][0]) {
    group.add(createEnergyArc(layerNodePositions[2][0], layerNodePositions[1][0], 0.6, 0x38bdf8, 0.065, 0.94));
  }
  if ((step.phase === 'layer0' || step.phase === 'augment' || step.phase === 'generate') && layerNodePositions[1][0]) {
    [2, 5, 7].forEach((idx) => {
      if (layerNodePositions[0][idx]) {
        group.add(createEnergyArc(layerNodePositions[1][0], layerNodePositions[0][idx], 0.5, 0x10b981, 0.055, 0.92));
      }
    });
  }

  // Right: LLM Synthesizer Tower
  const llmPos = new THREE.Vector3(6.2, 2.8, 0);
  const llmActive = step.phase === 'augment' || step.phase === 'generate';
  const llmTower = createMlGlowMesh(
    primitive('CylinderGeometry(1.05, 1.25, 3.8, 24)', () => new THREE.CylinderGeometry(1.05, 1.25, 3.8, 24)),
    step.phase === 'generate' ? 0x10b981 : llmActive ? 0xa855f7 : 0x334155,
    llmActive ? 0.85 : 0.25,
    { pulse: llmActive }
  );
  llmTower.position.copy(llmPos);
  group.add(llmTower);

  group.add(
    createHudBadge([6.2, 5.55, 0], {
      text: 'LLM 生成塔',
      subText: step.phase === 'generate' ? '✓ 溯源输出完成' : llmActive ? '注入 Top-3 Context' : '等待检索上下文',
      borderColor: step.phase === 'generate' ? '#10b981' : '#a855f7',
      scale: [2.25, 0.9],
    })
  );

  if (llmActive) {
    [2, 5, 7].forEach((idx) => {
      if (layerNodePositions[0][idx]) {
        group.add(createEnergyArc(layerNodePositions[0][idx], llmPos.clone().setY(3.0), 1.4, 0x10b981, 0.065, 0.94));
      }
    });
  }
}

// ============================================================================
// 13. MoE 混合专家稀疏门控路由 (Sparse Top-2 Routing out of 8 Experts)
// ============================================================================
function genMoe3DSteps(): VisualizationStep[] {
  const tokens = [
    { token: '矩阵', top2: [1, 4], weights: [0.68, 0.32], logits: 'E2:2.4, E5:1.6' },
    { token: '递归', top2: [0, 6], weights: [0.61, 0.39], logits: 'E1:2.1, E7:1.7' },
    { token: '语义', top2: [2, 7], weights: [0.74, 0.26], logits: 'E3:2.8, E8:1.7' },
    { token: '并发', top2: [3, 5], weights: [0.64, 0.36], logits: 'E4:2.3, E6:1.7' },
  ];

  const steps: VisualizationStep[] = [
    {
      type: 'ml-moe',
      stageLabel: '专家池初始化',
      subStage: 'init',
      tokenIdx: -1,
      tokenLabel: 'Init',
      activeExperts: [],
      expertWeights: [],
      aggregated: false,
      tracePhase: 'init',
      traceVars: [
        { name: '专家总数', value: '8 Experts', highlight: true },
        { name: '稀疏度', value: 'Top-2 (25%)' },
      ],
      description: '步骤 1/16：初始化 8 路 Mixture-of-Experts 专家网络池，设置 Top-2 稀疏门控',
      metrics: { 专家总数: '8 Experts', 每步激活: 'Top-2 (25%)', 路由策略: 'Noisy Top-K' },
    },
  ];

  tokens.forEach((t, idx) => {
    const stageLabel = `Token "${t.token}" 稀疏路由`;
    steps.push({
      type: 'ml-moe',
      stageLabel,
      subStage: 'score',
      tokenIdx: idx,
      tokenLabel: t.token,
      activeExperts: [],
      expertWeights: [],
      aggregated: false,
      tracePhase: 'condition',
      traceVars: [
        { name: 'Token', value: `"${t.token}"`, highlight: true },
        { name: 'Router 打分', value: t.logits, highlight: true },
      ],
      description: `Token "${t.token}" [1/3 门控打分]：Router 计算 8 位专家的亲和度 logits (${t.logits})`,
      metrics: { 当前Token: t.token, 子阶段: 'Router 打分', 计算开销: '极轻量投影' },
    });

    steps.push({
      type: 'ml-moe',
      stageLabel,
      subStage: 'route',
      tokenIdx: idx,
      tokenLabel: t.token,
      activeExperts: t.top2,
      expertWeights: t.weights,
      aggregated: false,
      tracePhase: 'condition',
      traceVars: [
        { name: 'Token', value: `"${t.token}"` },
        { name: 'Top-2 选中', value: `E${t.top2[0] + 1}(${Math.round(t.weights[0] * 100)}%) + E${t.top2[1] + 1}(${Math.round(t.weights[1] * 100)}%)`, highlight: true },
      ],
      description: `Token "${t.token}" [2/3 Top-2 剪枝]：仅唤醒 E${t.top2[0] + 1} 与 E${t.top2[1] + 1}，其余 6 个专家零计算休眠`,
      metrics: { 当前Token: t.token, 激活专家: `E${t.top2[0] + 1}, E${t.top2[1] + 1}`, 计算稀疏度: '25% FLOPs' },
    });

    steps.push({
      type: 'ml-moe',
      stageLabel,
      subStage: 'combine',
      tokenIdx: idx,
      tokenLabel: t.token,
      activeExperts: t.top2,
      expertWeights: t.weights,
      aggregated: true,
      tracePhase: 'update',
      traceVars: [
        { name: 'Token', value: `"${t.token}"` },
        { name: '加权聚合', value: `${Math.round(t.weights[0] * 100)}%·E${t.top2[0] + 1} + ${Math.round(t.weights[1] * 100)}%·E${t.top2[1] + 1}`, highlight: true },
      ],
      description: `Token "${t.token}" [3/3 加权聚合]：按 Softmax 权重合成输出表征 y = ∑ Gᵢ(x)Eᵢ(x)`,
      metrics: { 当前Token: t.token, 激活专家: `E${t.top2[0] + 1} + E${t.top2[1] + 1}`, 计算稀疏度: '25% FLOPs' },
    });
  });

  steps.push({
    type: 'ml-moe',
    stageLabel: '负载均衡与吞吐总结',
    subStage: 'combine',
    tokenIdx: 3,
    tokenLabel: 'Load Balance',
    activeExperts: [0, 1],
    expertWeights: [0.52, 0.48],
    aggregated: true,
    tracePhase: 'condition',
    traceVars: [
      { name: '专家覆盖率', value: '8/8 均衡调用', highlight: true },
      { name: 'Aux Loss', value: '0.012' },
    ],
    description: '步骤 14/16：检验辅助负载均衡损失 (Load Balancing Loss = 0.012)，避免热门专家过载',
    metrics: { 覆盖专家: 'E1~E8 (100%)', 负载均衡损失: '0.012', 稀疏度: '25%' },
  });

  steps.push({
    type: 'ml-moe',
    stageLabel: '负载均衡与吞吐总结',
    subStage: 'combine',
    tokenIdx: 3,
    tokenLabel: 'Throughput',
    activeExperts: [2, 3],
    expertWeights: [0.55, 0.45],
    aggregated: true,
    tracePhase: 'update',
    traceVars: [
      { name: '容量/算力比', value: '8×参数 / 25% FLOPs', highlight: true },
    ],
    description: '步骤 15/16：统计推理效率——总参数规模扩容 8 倍，而单 Token 前向仅触发 2 个 FFN 专家',
    metrics: { 参数容量: '8× 扩容', 推理算力: '25% FLOPs', 状态: '汇总校验' },
  });

  steps.push({
    type: 'ml-moe',
    stageLabel: '负载均衡与吞吐总结',
    subStage: 'combine',
    tokenIdx: 3,
    tokenLabel: 'All Done',
    activeExperts: [1, 4],
    expertWeights: [0.65, 0.35],
    aggregated: true,
    finalComplete: true,
    tracePhase: 'done',
    traceVars: [
      { name: '吞吐状态', value: '完成 (8x容量 / 25%计算)', highlight: true },
    ],
    description: '步骤 16/16：MoE 混合专家稀疏门控推理全部完成！',
    metrics: { 推理加速: '仅激活 25% FFN', 参数扩容: '8x 总容量', 吞吐状态: '完成' },
  });

  return steps;
}

function renderMoe3D(group: THREE.Group, step: VisualizationStep) {
  const activeSet = new Set<number>(step.activeExperts || []);
  const weights: number[] = step.expertWeights || [];
  const activeArr: number[] = step.activeExperts || [];

  // 1. Left: Input Token Cube
  const tokenPos = new THREE.Vector3(-7.0, 2.8, 0);
  const tokenMesh = createMlGlowMesh(primitive('BoxGeometry(1.3, 1.3, 1.3)', () => new THREE.BoxGeometry(1.3, 1.3, 1.3)), 0x38bdf8, 0.85, {
    pulse: step.tokenIdx >= 0,
  });
  tokenMesh.position.copy(tokenPos);
  group.add(tokenMesh);
  group.add(
    createHudBadge([-7.0, 4.35, 0], {
      text: `Token: ${step.tokenLabel || 'Input'}`,
      borderColor: '#38bdf8',
      scale: [2.0, 0.8],
    })
  );

  // 2. Router Prism
  const routerPos = new THREE.Vector3(-2.6, 2.8, 0);
  const routerMesh = createMlGlowMesh(primitive('OctahedronGeometry(1.1, 0)', () => new THREE.OctahedronGeometry(1.1, 0)), 0xfbbf24, 0.95, { pulse: true });
  routerMesh.position.copy(routerPos);
  group.add(routerMesh);
  group.add(
    createHudBadge([-2.6, 4.65, 0], {
      text: 'Gating Router',
      subText: 'Softmax(TopK(x·Wg))',
      borderColor: '#fbbf24',
      scale: [2.35, 0.92],
    })
  );
  group.add(createEnergyArc(tokenPos, routerPos, 0.9, 0x38bdf8, 0.065, 0.9));

  // 3. Eight Expert Towers arranged in a 3D arc/grid
  const outPos = new THREE.Vector3(7.2, 2.8, 0);
  const expertNames = ['算法', '代数', '句法', '并发', '数值', '架构', '栈帧', '记忆'];

  for (let i = 0; i < 8; i++) {
    const colIdx = Math.floor(i / 4);
    const rowIdx = i % 4;
    const ex = 1.6 + colIdx * 2.2;
    const ez = (rowIdx - 1.5) * 2.25;
    const isHit = activeSet.has(i);
    const hitSlot = activeArr.indexOf(i);
    const w = hitSlot >= 0 ? weights[hitSlot] ?? 0.5 : 0;
    const h = isHit ? 2.8 + w * 1.8 : 1.35;
    const col = isHit ? (hitSlot === 0 ? 0xf43f5e : 0x10b981) : 0x334155;

    const tower = createMlGlowMesh(new THREE.CylinderGeometry(0.45, 0.54, h, 20), col, isHit ? 0.92 : 0.14, {
      opacity: isHit ? 0.98 : 0.45,
      pulse: isHit,
      phaseOffset: i,
    });
    const tPos = new THREE.Vector3(ex, h / 2 + 0.1, ez);
    tower.position.copy(tPos);
    group.add(tower);

    group.add(
      createHudBadge([ex, h + 0.72, ez], {
        text: `E${i + 1} ${expertNames[i]}`,
        subText: isHit ? `w=${(w * 100).toFixed(0)}%` : '休眠',
        borderColor: isHit ? (hitSlot === 0 ? '#f43f5e' : '#10b981') : '#475569',
        scale: isHit ? [1.75, 0.8] : [1.3, 0.58],
      })
    );

    if (isHit) {
      const topVec = new THREE.Vector3(ex, h + 0.1, ez);
      const arcCol = hitSlot === 0 ? 0xf43f5e : 0x10b981;
      group.add(createEnergyArc(routerPos, topVec, 1.35, arcCol, 0.06 + w * 0.05, 0.94));
      if (step.subStage !== 'route') {
        group.add(createEnergyArc(topVec, outPos, 1.35, arcCol, 0.055 + w * 0.05, 0.94));
      }
    }
  }

  // 4. Weighted Output Tensor
  const outMesh = createMlGlowMesh(
    primitive('BoxGeometry(1.4, 2.2, 1.4)', () => new THREE.BoxGeometry(1.4, 2.2, 1.4)),
    step.finalComplete ? 0x10b981 : 0xa855f7,
    step.aggregated ? 0.88 : 0.25,
    { pulse: Boolean(step.aggregated) }
  );
  outMesh.position.copy(outPos);
  group.add(outMesh);
  group.add(
    createHudBadge([7.2, 4.7, 0], {
      text: '加权聚合 y',
      subText: '∑ Gᵢ(x) · Eᵢ(x)',
      borderColor: step.finalComplete ? '#10b981' : '#a855f7',
      scale: [2.1, 0.88],
    })
  );
}

// ============================================================================
// 14. LSTM 长短期记忆网络门控单元 (Cell State Highway + 3 Gates)
// ============================================================================
function genLstm3DSteps(): VisualizationStep[] {
  const tokenDefs = [
    { token: 't=1 "我"', stage: 't=1 "我" · 主语注入', ft: 0.92, it: 0.78, ot: 0.65, c0: 0.3, c1: 0.52 },
    { token: 't=2 "非常"', stage: 't=2 "非常" · 程度修饰', ft: 0.88, it: 0.42, ot: 0.58, c0: 0.52, c1: 0.65 },
    { token: 't=3 "喜欢"', stage: 't=3 "喜欢" · 谓词更新', ft: 0.85, it: 0.91, ot: 0.84, c0: 0.65, c1: 0.88 },
    { token: 't=4 "AI!"', stage: 't=4 "AI!" · 语义收束', ft: 0.35, it: 0.86, ot: 0.94, c0: 0.88, c1: 0.95 },
  ];

  const steps: VisualizationStep[] = [
    {
      type: 'ml-lstm',
      stageLabel: '细胞高速路初始化',
      stepIdx: 0,
      token: 'Init',
      ft: 1.0,
      it: 0.0,
      ot: 0.0,
      activeGate: -1,
      cellStrength: 0.25,
      isFinal: false,
      tracePhase: 'init',
      traceVars: [
        { name: '时间步', value: 'Init', highlight: true },
        { name: 'C₀ / h₀', value: '初态就绪' },
        { name: '记忆强度 C_t', value: '25%' },
      ],
      chartMetric: { title: '细胞状态记忆保留度 C_t (%)', primaryLabel: '记忆 %', primaryValue: 25 },
      description: '步骤 1/16：初始化 LSTM 细胞状态高速路 C_{t-1} → C_t 与三路 Sigmoid 门控阀门',
      metrics: { 时间步: 'Init', '遗忘门 f_t': '1.00', '输入门 i_t': '0.00', '输出门 o_t': '0.00' },
    },
  ];

  tokenDefs.forEach((td, tIdx) => {
    steps.push({
      type: 'ml-lstm',
      stageLabel: td.stage,
      stepIdx: tIdx + 1,
      token: td.token,
      ft: td.ft,
      it: td.it,
      ot: td.ot,
      activeGate: 0,
      cellStrength: td.c0,
      isFinal: false,
      tracePhase: 'condition',
      traceVars: [
        { name: '当前门控', value: `遗忘门 f_t = ${td.ft.toFixed(2)}`, highlight: true },
        { name: '时间步', value: td.token },
        { name: '记忆保留', value: `${Math.round(td.c0 * 100)}%` },
      ],
      description: `${td.token} [1/3 遗忘门 f_t]：f_t=${td.ft.toFixed(2)} 控制从前置记忆 C_{t-1} 中保留 ${Math.round(td.ft * 100)}% 语义`,
      metrics: { 时间步: td.token, 激活门控: '遗忘门 f_t', 'f_t 值': td.ft.toFixed(2) },
    });

    steps.push({
      type: 'ml-lstm',
      stageLabel: td.stage,
      stepIdx: tIdx + 1,
      token: td.token,
      ft: td.ft,
      it: td.it,
      ot: td.ot,
      activeGate: 1,
      cellStrength: td.c1,
      isFinal: false,
      tracePhase: 'update',
      traceVars: [
        { name: '当前门控', value: `输入门 i_t = ${td.it.toFixed(2)}`, highlight: true },
        { name: '高速路更新', value: `C_t ← f⊙C + i⊙C̃`, highlight: true },
        { name: '记忆强度', value: `${Math.round(td.c1 * 100)}%` },
      ],
      chartMetric: { title: '细胞状态记忆保留度 C_t (%)', primaryLabel: '记忆 %', primaryValue: Math.round(td.c1 * 100) },
      description: `${td.token} [2/3 输入门与加法更新]：i_t=${td.it.toFixed(2)} 将候选语义 C̃_t 加法写入顶部恒等高速路 C_t`,
      metrics: { 时间步: td.token, 激活门控: '输入门 i_t', 'C_t 强度': `${Math.round(td.c1 * 100)}%` },
    });

    steps.push({
      type: 'ml-lstm',
      stageLabel: td.stage,
      stepIdx: tIdx + 1,
      token: td.token,
      ft: td.ft,
      it: td.it,
      ot: td.ot,
      activeGate: 2,
      cellStrength: td.c1,
      isFinal: false,
      tracePhase: 'update',
      traceVars: [
        { name: '当前门控', value: `输出门 o_t = ${td.ot.toFixed(2)}`, highlight: true },
        { name: '隐藏状态', value: `h_t = o_t ⊙ tanh(C_t)`, highlight: true },
      ],
      description: `${td.token} [3/3 输出门 h_t]：o_t=${td.ot.toFixed(2)} 从当前记忆细胞提取输出表征 h_t`,
      metrics: { 时间步: td.token, 激活门控: '输出门 o_t', 'o_t 值': td.ot.toFixed(2) },
    });
  });

  steps.push({
    type: 'ml-lstm',
    stageLabel: '长程记忆与序列收尾',
    stepIdx: 5,
    token: 'Recall Check',
    ft: 0.92,
    it: 0.85,
    ot: 0.94,
    activeGate: 1,
    cellStrength: 0.97,
    isFinal: false,
    tracePhase: 'condition',
    traceVars: [
      { name: '长程梯度', value: '∂C_t / ∂C_1 ≈ ∏ f_k', highlight: true },
      { name: '首词保留', value: '"我" 语义仍达 97%' },
    ],
    description: '步骤 14/16：校验长程梯度回传通路——由于顶部采用加法而非连乘更新，t=1 主语无损直达结尾',
    metrics: { 时间步: '梯度回溯检验', 记忆保留度: '97%', 梯度状态: '无消失' },
  });

  steps.push({
    type: 'ml-lstm',
    stageLabel: '长程记忆与序列收尾',
    stepIdx: 5,
    token: 'Align',
    ft: 0.9,
    it: 0.85,
    ot: 0.95,
    activeGate: 2,
    cellStrength: 0.99,
    isFinal: false,
    tracePhase: 'update',
    traceVars: [
      { name: '整句置信度', value: '95% (正向情感)', highlight: true },
      { name: '关键支撑词', value: '"喜欢" + "AI!"' },
    ],
    description: '步骤 15/16：输出门融合全句主谓宾特征，生成高置信句向量表征 h_4',
    metrics: { 时间步: '句表征输出', '输出门 o_t': '0.95', 记忆保留度: '99%' },
  });

  steps.push({
    type: 'ml-lstm',
    stageLabel: '长程记忆与序列收尾',
    stepIdx: 5,
    token: 'Complete',
    ft: 0.9,
    it: 0.85,
    ot: 0.96,
    activeGate: 2,
    cellStrength: 1.0,
    isFinal: true,
    tracePhase: 'done',
    traceVars: [
      { name: '状态', value: 'LSTM 序列推演完成', highlight: true },
      { name: '最终记忆强度', value: '100%' },
    ],
    chartMetric: { title: '细胞状态记忆保留度 C_t (%)', primaryLabel: '记忆 %', primaryValue: 100 },
    description: '步骤 16/16：LSTM 三门控协同与长程记忆推演全部完成！',
    metrics: { 时间步: 'Complete', '遗忘门 f_t': '0.90', '输入门 i_t': '0.85', '输出门 o_t': '0.96' },
  });

  return steps;
}

function renderLstm3D(group: THREE.Group, step: VisualizationStep) {
  const ft: number = step.ft ?? 0.5;
  const it: number = step.it ?? 0.5;
  const ot: number = step.ot ?? 0.5;
  const cellStrength: number = step.cellStrength ?? 0.5;
  const activeGate: number = step.activeGate ?? -1;

  // 1. Top Cell State Highway (C_{t-1} -> C_t)
  const cLeft = new THREE.Vector3(-7.0, 5.4, 0);
  const cRight = new THREE.Vector3(7.0, 5.4, 0);
  const highway = createGlowingBeam(cLeft, cRight, 0.14 + cellStrength * 0.12, 0x10b981, 0.85);
  group.add(highway);

  group.add(
    createHudBadge([0, 6.65, 0], {
      text: 'Cell State Highway: Cₜ = fₜ ⊙ Cₜ₋₁ + iₜ ⊙ C̃ₜ',
      subText: `当前时间步: ${step.token || 'Init'} · 记忆保留度 ${Math.round(cellStrength * 100)}%`,
      borderColor: '#10b981',
      scale: [3.6, 0.95],
    })
  );

  // 2. Three Gate Assemblies (Forget, Input, Output)
  const gates = [
    { x: -3.8, label: '遗忘门 fₜ', val: ft, col: 0xf43f5e, formula: 'fₜ = σ(Wf·[h,x])' },
    { x: 0.0, label: '输入门 iₜ', val: it, col: 0x38bdf8, formula: 'iₜ ⊙ C̃ₜ (写入)' },
    { x: 3.8, label: '输出门 oₜ', val: ot, col: 0xf59e0b, formula: 'hₜ = oₜ ⊙ tanh(Cₜ)' },
  ];

  gates.forEach((g, idx) => {
    const isGateFocused = activeGate === idx;
    const h = 0.6 + g.val * 3.0;
    const pillar = createMlGlowMesh(
      new THREE.CylinderGeometry(0.55, 0.68, h, 24),
      g.col,
      isGateFocused ? 1.05 : 0.35 + g.val * 0.7,
      { pulse: isGateFocused || g.val > 0.75, phaseOffset: idx }
    );
    pillar.position.set(g.x, h / 2 + 0.25, 0);
    group.add(pillar);

    // Gate Valve Torus Ring
    const valve = createMlGlowMesh(primitive('TorusGeometry(0.95, 0.08, 12, 32)', () => new THREE.TorusGeometry(0.95, 0.08, 12, 32)), g.col, 0.8);
    valve.rotation.x = Math.PI / 2;
    valve.position.set(g.x, h + 0.35, 0);
    group.add(valve);

    // Connect Gate vertical beam up to Cell State Highway
    group.add(
      createGlowingBeam(
        new THREE.Vector3(g.x, h + 0.35, 0),
        new THREE.Vector3(g.x, 5.4, 0),
        0.045,
        g.col,
        0.4 + g.val * 0.55
      )
    );

    group.add(
      createHudBadge([g.x, h + 1.25, 0], {
        text: `${g.label} = ${g.val.toFixed(2)}`,
        subText: g.formula,
        borderColor: g.col === 0xf43f5e ? '#f43f5e' : g.col === 0x38bdf8 ? '#38bdf8' : '#f59e0b',
        scale: [2.15, 0.88],
      })
    );
  });

  // Output Hidden State h_t sphere on the right
  const htPos = new THREE.Vector3(6.8, 2.0, 0);
  const htSphere = createMlGlowMesh(primitive('SphereGeometry(0.65, 22, 22)', () => new THREE.SphereGeometry(0.65, 22, 22)), 0xa855f7, 0.45 + ot * 0.6, {
    pulse: ot > 0.7,
  });
  htSphere.position.copy(htPos);
  group.add(htSphere);
  group.add(createEnergyArc(new THREE.Vector3(3.8, 1.5, 0), htPos, 0.9, 0xf59e0b, 0.06, 0.92));
  group.add(
    createHudBadge([6.8, 3.15, 0], {
      text: `隐藏状态 hₜ`,
      subText: `置信度 ${Math.round(ot * 100)}%`,
      borderColor: '#a855f7',
      scale: [1.85, 0.82],
    })
  );
}
