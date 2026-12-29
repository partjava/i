'use strict';
    /**
     * =========================================================================
     * 4. 全局状态与渲染引用
     * =========================================================================
     */
    const STATE = {
      mode: 'explore',          // 'explore' | 'focus' | 'transition' | 'preview'
      floorCutaway: 'all',      // 'all' | '1' | '2' | '3'
      camMode: 'god',           // 'god' | 'cat' | 'dog'
      isTwilight: true, lightMode: 1,
      showPins: true,
      pinsPinnedManual: false,
      pinHoverCount: 0,
      pinHideTimer: null,
      shieldActive: false,
      autoOrbit: false,
      scanProgress: 0.0,        // 0..1 vertical laser scan wave
      scanActive: false,
      pageHidden: false,
      isAdmin: false,
      defaultWorldHome: false,
      syncRealTime: false,
      droneTourTime: 0,
      reducedMotion: window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches,
      hoveredId: null,
      focusedItem: null,
      pointerNDC: new THREE.Vector2(),
      pointerDown: { x: 0, y: 0, active: false },
      place:null, manualView:false,
      cameraTween: null,
      liftTween: null,
      f2LiftTarget: 0, f2Lift: 0,
      f3LiftTarget: 0, f3Lift: 0,
      playTogetherTimer: 14
    };

    const GOD_CAM_POS = new THREE.Vector3();
    const GOD_CAM_TARGET = new THREE.Vector3(0, 4.15, 1.9);

    function frameHome(){
      const aspect=innerWidth/innerHeight;
      const distance=Math.max(41.9,9.7+49.6/aspect);
      GOD_CAM_POS.set(.375,aspect<.9?.095:.14,.929).normalize().multiplyScalar(distance).add(GOD_CAM_TARGET);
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
    const moduleDock = document.getElementById('module-dock');
    const bottomDockWrap = document.getElementById('bottom-dock-wrap');
    const inspectCard = document.getElementById('inspect-card');
    const transitionVeil = document.getElementById('transition-veil');
    const modulePreview = document.getElementById('module-preview');
    const petStatusText = document.getElementById('pet-status-text');
    const studioToast = document.getElementById('studio-toast');

    let toastTimer = null;
    function showToast(msg) {
      studioToast.textContent = msg;
      studioToast.classList.remove('opacity-0', '-translate-y-2');
      studioToast.classList.add('opacity-100', 'translate-y-0');
      clearTimeout(toastTimer);
      toastTimer = setTimeout(() => {
        studioToast.classList.add('opacity-0', '-translate-y-2');
        studioToast.classList.remove('opacity-100', 'translate-y-0');
      }, 2400);
    }
