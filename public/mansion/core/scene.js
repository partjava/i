'use strict';
/**
 * 场景初始化：影棚级反射环境、光照与质量分级
 */
function emitLoadStage(stageText, progress) {
  if (typeof dispatchHostMessage === 'function') {
    dispatchHostMessage({ type: 'MANSION_LOAD_STAGE', stageText, progress });
  }
}

function pixelRatio() {
  const mobile = matchMedia('(pointer:coarse)').matches;
  const native = devicePixelRatio || 1;
  const tier = STATE.qualityTier;
  // Physical pixel budgets apply even to 4K displays and fractional browser zoom.
  const [budget, ratio] = {
    eco: [mobile ? 900000 : 1500000, Math.min(native, 1)],
    standard: [mobile ? 1200000 : 2400000, Math.min(Math.max(native, 1), 1.35)],
    auto: [mobile ? 1350000 : 3620000, Math.min(Math.max(native, mobile ? 1 : 1.32), 1.8)],
    high: [mobile ? 1800000 : 4200000, Math.min(Math.max(native, 1.25), 1.85)]
  }[tier || 'auto'];
  const capped = Math.min(ratio, Math.sqrt(budget / Math.max(1, innerWidth * innerHeight)));
  return tier === 'auto' ? capped * STATE.autoDprScale : capped;
}

function syncRenderSize() {
  const w = innerWidth, h = innerHeight;
  if (!renderer || STATE.pageHidden || w < 1 || h < 1) return;
  const ratio = pixelRatio();
  const size = renderer.getSize(new THREE.Vector2());
  if (size.x !== w || size.y !== h || renderer.getPixelRatio() !== ratio) {
    renderer.setDrawingBufferSize(w, h, ratio);
    renderer.domElement.style.width = w + 'px';
    renderer.domElement.style.height = h + 'px';
  }
  if (STATE.qualityTier === 'eco') composer?.release();
  else composer?.setSize();
}

function adaptResolution(step) {
  if (STATE.qualityTier !== 'auto' || !STATE.firstFrameEmitted || step < .004) return;
  STATE.fpsAvgMs += (Math.min(step * 1000, 120) - STATE.fpsAvgMs) * .08;
  const slow = STATE.fpsAvgMs > 38;
  const fast = STATE.fpsAvgMs < 22;
  const direction = slow ? -1 : fast ? 1 : 0;
  if (!direction || STATE.scaleDirection !== direction) STATE.fpsSampleCount = 0;
  STATE.scaleDirection = direction;
  if (!direction || ++STATE.fpsSampleCount < (slow ? 60 : 240)) return;
  STATE.fpsSampleCount = 0;
  const next = Math.max(.85, Math.min(1, STATE.autoDprScale + direction * .05));
  if (next === STATE.autoDprScale) return;
  STATE.autoDprScale = next;
  syncRenderSize();
}

function applyQualityTier(tier) {
  const valid = tier === 'eco' || tier === 'standard' || tier === 'high' ? tier : 'auto';
  STATE.qualityTier = valid;
  if (valid === 'auto') {
    STATE.fpsAvgMs = 16.7;
    STATE.autoDprScale = 1.0;
    STATE.fpsSampleCount = 0;
  }
  try {
    localStorage.setItem('hewei_world_quality', valid);
  } catch {}
  if (renderer) {
    syncRenderSize();
    renderer.shadowMap.needsUpdate = true;
  }

}

function initScene() {
  // Prevent ceiling fixtures from lighting the floor above.
  const pointEval = 'getPointLightInfo( pointLight, geometryPosition, directLight );';
  THREE.ShaderChunk.lights_fragment_begin = THREE.ShaderChunk.lights_fragment_begin.replace(
    pointEval,
    pointEval + ' directLight.color *= smoothstep(-.44,-.10,dot(viewMatrix[1].xyz,pointLight.position-geometryPosition));'
  );
  scene = new THREE.Scene();

  camera = new THREE.PerspectiveCamera(35, window.innerWidth / window.innerHeight, 0.06, 420);
  camera.position.copy(GOD_CAM_POS);

  renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' });
  renderer.setDrawingBufferSize(innerWidth, innerHeight, pixelRatio());
  renderer.domElement.style.width = innerWidth + 'px';
  renderer.domElement.style.height = innerHeight + 'px';
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.autoUpdate = false;
  renderer.shadowMap.needsUpdate = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.06;
  canvasContainer.appendChild(renderer.domElement);
  let restoreTimeout;
  window.addEventListener('pagehide', event => {
    if (!event.persisted) clearTimeout(restoreTimeout);
  });
  const reportLoss = () => dispatchHostMessage({
    type: 'MANSION_ERROR', message: '图形资源暂时不可用，请重新加载浮光屿。'
  });
  renderer.domElement.addEventListener('webglcontextlost', event => {
    event.preventDefault();
    if (STATE.frozen) return;
    STATE.contextLost = true;
    window.syncWorldVisibility();
    clearTimeout(restoreTimeout);
    restoreTimeout = setTimeout(reportLoss, 12000);
  });
  renderer.domElement.addEventListener('webglcontextrestored', () => {
    if (!STATE.contextLost) return;
    clearTimeout(restoreTimeout);
    try {
      const environment = buildCustomSciFiEnvironment(renderer);
      scene.environment?.dispose();
      scene.environment = environment;
      renderer.shadowMap.needsUpdate = true;
      refreshAllLiveScreens(null, true);
      coast.releaseReflection?.();
      STATE.contextLost = false;
      STATE.firstFrameEmitted = false;
      STATE.hasInitialUrlFocus = true;
      window.syncWorldVisibility();
    } catch {
      reportLoss();
    }
  });

  try {
    scene.environment = buildCustomSciFiEnvironment(renderer);
  } catch (e) {
    console.warn(e);
  }
  scene.fog = new THREE.Fog('#11213b', 43, 324);

  controls = new OrbitControls(camera, renderer.domElement);
  controls.target.copy(GOD_CAM_TARGET);
  controls.enableDamping = !STATE.reducedMotion;
  controls.dampingFactor = 0.065;
  controls.autoRotate = false;
  controls.minDistance = 1.15;
  controls.maxDistance = Math.max(108, GOD_CAM_POS.length() * 2.2);
  controls.minPolarAngle = 0.2;
  controls.maxPolarAngle = Math.PI * .495;
  controls.rotateSpeed = 0.68;
  controls.zoomSpeed = 0.85;
  controls.addEventListener('start', () => {
    STATE.cameraTween = null;
    if (STATE.autoOrbit) toggleAutoOrbit(false);
    if (!['pair', 'god'].includes(STATE.camMode)) setCameraMode('god');
    STATE.place = null;
    STATE.manualView = true;
  });

  clock = new THREE.Clock();

  initMaterials();
  buildStudioCycloramaAndLights();
  buildBay();
  composer = buildLens();
  emitLoadStage('正在准备海岛', 28);

  buildPlinthAndForecourt();
  buildThreeStoryMansion();
  refinePavilion();
  // Batch only direct static siblings. Doors, glass, pick targets and animated groups stay independent.
  for (const group of [floor1Group, floor2Group, floor3Group, siteGroup, architectural.roof, ...architectural.screens]) {
    batchDistrictBoxes(group, true);
  }
  buildLagoon();
  buildHoloShieldAndScan();
  buildPetsAndBall();
  emitLoadStage('正在布置房间', 62);

  emitLoadStage('正在点亮灯光', 84);
  if (typeof syncClockAndSeason === 'function') {
    syncClockAndSeason({ instant: true, forceBoth: true });
  } else {
    applyLightingState({ instant: true });
  }
  bindEvents();
  connectPanel();
}

function buildStudioCycloramaAndLights() {
  hemiLight = new THREE.HemisphereLight('#f4f9ff', '#b8c7d9', 1.18);
  scene.add(hemiLight);

  keyLight = new THREE.DirectionalLight('#fff9ef', 1.95);
  keyLight.position.set(32, 46, 28);
  keyLight.castShadow = true;
  keyLight.shadow.mapSize.set(2048, 2048);
  keyLight.shadow.camera.near = 10;
  keyLight.shadow.camera.far = 150;
  const d = 28;
  keyLight.shadow.normalBias = .026;
  keyLight.shadow.camera.left = -d;
  keyLight.shadow.camera.right = d;
  keyLight.shadow.camera.top = d;
  keyLight.shadow.camera.bottom = -d;
  keyLight.shadow.bias = -0.0004;
  scene.add(keyLight);

  fillLight = new THREE.DirectionalLight('#93c5fd', 0.62);
  fillLight.position.set(-34, 22, -24);
  scene.add(fillLight);

  rimLight = new THREE.DirectionalLight('#fde68a', 0.28);
  rimLight.position.set(18, 16, -38);
  scene.add(rimLight);
}
