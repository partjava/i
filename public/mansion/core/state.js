'use strict';
    /**
     * =========================================================================
     * 全局状态与渲染引用
     * =========================================================================
     */
    const savedQualityTier = (() => {
      try {
        const q = localStorage.getItem('hewei_world_quality');
        if (q === 'auto' || q === 'eco' || q === 'standard' || q === 'high') return q;
      } catch {}
      return 'auto';
    })();

    const savedReducedMotion = (() => {
      try {
        const v = localStorage.getItem('hewei_world_reduced_motion');
        if (v === 'true') return true;
        if (v === 'false') return false;
      } catch {}
      return Boolean(window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches);
    })();

    const STATE = {
      mode: 'explore',          // 'explore' | 'focus' | 'transition' | 'preview'
      floorCutaway: 'all',      // 'all' | '1' | '2' | '3'
      camMode: 'god',           // 'god' | 'cat' | 'dog' | 'rail' | 'drone' | 'pair'
      isTwilight: true, lightMode: 1,
      showPins: true,
      pinsPinnedManual: false,
      pinHoverCount: 0,
      pinHideTimer: null,
      shieldActive: false,
      autoOrbit: false,
      scanProgress: 0.0,        // 0..1 vertical laser scan wave
      scanActive: false,
      contextLost: false,
      frozen: false,
      scaleDirection: 0,
      hostHidden: false,
      pageHidden: document.hidden,
      isAdmin: false,
      defaultWorldHome: false,
      syncRealTime: true,
      syncRealSeason: true,
      isManualTimePreview: false,
      immersiveMode: false,
      qualityTier: savedQualityTier,
      autoDprScale: 1.0,
      fpsAvgMs: 16.7,
      fpsSampleCount: 0,
      droneTourTime: 0,
      reducedMotion: savedReducedMotion,
      hoveredId: null,
      focusedItem: null,
      userData: null,
      pointerNDC: new THREE.Vector2(),
      pointerDown: { x: 0, y: 0, active: false },
      place: null, manualView: false,
      cameraTween: null,
      liftTween: null,
      lightTransition: null,
      f2LiftTarget: 0, f2Lift: 0,
      f3LiftTarget: 0, f3Lift: 0,
      playTogetherTimer: 14,
      rafId: null,
      clockSyncTimer: null,
      firstFrameEmitted: false,
      introCamDone: false,
      hasInitialUrlFocus: false
    };

    const GOD_CAM_POS = new THREE.Vector3();
    const GOD_CAM_TARGET = new THREE.Vector3(0, 4.15, 1.9);

    function frameHome(){
      const aspect = innerWidth / innerHeight;
      const distance = Math.max(41.9, 9.7 + 49.6 / aspect);
      GOD_CAM_POS.set(.375, aspect < .9 ? .24 : .14, .929).normalize().multiplyScalar(distance).add(GOD_CAM_TARGET);
    }
    frameHome();
    let scene, camera, renderer, composer, controls, clock;
    const raycaster = new THREE.Raycaster();

    // Scene Hierarchy
    let skyMat, shieldGroup, shieldShellMat, scanRingMesh;
    let keyLight, fillLight, rimLight, hemiLight;
    let siteGroup, districtGroup = null, floor1Group, floor2Group, floor3Group;
    let maglevCar = null, droneGroup = null, droneRotors = [], satDish = null, beaconLightMat = null;
    let advanceTraffic;

    const interiorLights = [];   // { light, day, night }
    const emissiveAccents = [];  // { mat, day, night }
    const interactiveObjs = [];  // { item, rootGroup, hitMesh, highlightMats, animFn, pinEl, hoverAmt }
    const evCars = [];           // { group, hitMesh, headMat, tailMat, ringMat, flashTimer }
    const chargePads = [];       // wireless induction pad pulse mats
    const holoPulses = [];       // animated data pulse nodes along graph edges
    let petBall = null;
    let catPet = null;
    let dogPet = null;

    // DOM Elements
    const canvasContainer = document.getElementById('canvas-container');
    const pinOverlay = document.getElementById('pin-overlay');
    const inspectCard = document.getElementById('inspect-card');
    const transitionVeil = document.getElementById('transition-veil');
    const modulePreview = document.getElementById('module-preview');
    const petStatusText = document.getElementById('pet-status-text');
    const studioToast = document.getElementById('studio-toast');

    let toastTimer = null;
    let lastToastMsg = '';
    let lastToastAt = 0;
    function showToast(msg, tone = 'info') {
      if (!studioToast || !msg) return;
      const now = performance.now();
      if (msg === lastToastMsg && now - lastToastAt < 900) return;
      lastToastMsg = msg;
      lastToastAt = now;
      studioToast.textContent = msg;
      studioToast.dataset.tone = tone;
      studioToast.classList.add('is-visible');
      clearTimeout(toastTimer);
      toastTimer = setTimeout(() => {
        studioToast.classList.remove('is-visible');
      }, tone === 'warn' ? 2800 : 2100);
    }
