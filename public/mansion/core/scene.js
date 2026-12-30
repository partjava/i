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
  const isCoarse = matchMedia('(pointer:coarse)').matches;
  const nativeDpr = devicePixelRatio || 1;
  const tier = STATE.qualityTier || 'auto';
  if (tier === 'eco') {
    return Math.min(nativeDpr, 1.0);
  }
  if (tier === 'standard') {
    return Math.min(Math.max(nativeDpr, 1.0), 1.35);
  }
  if (tier === 'high') {
    const budget = isCoarse ? 1800000 : 4200000;
    return Math.min(Math.max(nativeDpr, 1.25), 1.85, Math.sqrt(budget / Math.max(1, innerWidth * innerHeight)));
  }
  // auto
  const budget = isCoarse ? 1350000 : 3620000;
  const base = Math.min(Math.max(nativeDpr, isCoarse ? 1 : 1.32), 1.8, Math.sqrt(budget / Math.max(1, innerWidth * innerHeight)));
  return Math.max(0.85, base * (STATE.autoDprScale || 1.0));
}

function applyQualityTier(tier) {
  const valid = tier === 'eco' || tier === 'standard' || tier === 'high' ? tier : 'auto';
  STATE.qualityTier = valid;
  if (valid === 'auto') {
    STATE.autoDprScale = 1.0;
    STATE.fpsSampleCount = 0;
  }
  try {
    localStorage.setItem('hewei_world_quality', valid);
  } catch {}
  if (renderer) {
    renderer.setPixelRatio(pixelRatio());
    renderer.setSize(window.innerWidth, window.innerHeight);
    renderer.shadowMap.needsUpdate = true;
  }
  if (composer) {
    composer.setSize(window.innerWidth, window.innerHeight);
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
  renderer.setSize(window.innerWidth, window.innerHeight);
  renderer.setPixelRatio(pixelRatio());
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.autoUpdate = false;
  renderer.shadowMap.needsUpdate = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.06;
  canvasContainer.appendChild(renderer.domElement);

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
