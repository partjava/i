'use strict';
    /**
     * =========================================================================
     * 6. 场景初始化：影棚级无边背景、RoomEnvironment 环境反射与光影对比
     * =========================================================================
     */
    function pixelRatio(){
      const budget=matchMedia('(pointer:coarse)').matches?1350000:3620000;
      return Math.min(Math.max(devicePixelRatio,matchMedia("(pointer:coarse)").matches?1:1.32),1.8,Math.sqrt(budget/(innerWidth*innerHeight)));
    }
    function initScene() {
      // Prevent ceiling fixtures from lighting the floor above.
      const pointEval='getPointLightInfo( pointLight, geometryPosition, directLight );';
      THREE.ShaderChunk.lights_fragment_begin=THREE.ShaderChunk.lights_fragment_begin.replace(pointEval,
        pointEval+' directLight.color *= smoothstep(-.44,-.10,dot(viewMatrix[1].xyz,pointLight.position-geometryPosition));');
      scene = new THREE.Scene();

      camera = new THREE.PerspectiveCamera(35, window.innerWidth / window.innerHeight, 0.06, 420);
      camera.position.copy(GOD_CAM_POS);

      renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' });
      renderer.setSize(window.innerWidth, window.innerHeight);
      renderer.setPixelRatio(pixelRatio());
      renderer.shadowMap.enabled = true;renderer.shadowMap.autoUpdate=false;renderer.shadowMap.needsUpdate=true;
      renderer.shadowMap.type = THREE.PCFSoftShadowMap;
      renderer.toneMapping = THREE.ACESFilmicToneMapping;
      renderer.toneMappingExposure = 1.06;
      canvasContainer.appendChild(renderer.domElement);


      // High-contrast custom sci-fi horizon reflection environment (warm interior bounce + cool rim)
      try {
        scene.environment = buildCustomSciFiEnvironment(renderer);
      } catch (e) {
        console.warn(e);
      }
      scene.fog = new THREE.FogExp2('#bfd8f2', 0.0014);

      controls = new OrbitControls(camera, renderer.domElement);
      controls.target.copy(GOD_CAM_TARGET);
      controls.enableDamping = !STATE.reducedMotion;
      controls.dampingFactor = 0.065;


      controls.autoRotate = false;

      controls.minDistance = 1.15;
      controls.maxDistance = Math.max(108, GOD_CAM_POS.length()*2.2);
      controls.minPolarAngle = 0.2;
      controls.maxPolarAngle = Math.PI * .495;
      controls.rotateSpeed = 0.68;
      controls.zoomSpeed = 0.85;
      controls.addEventListener('start', () => {
        STATE.cameraTween = null;
        if (STATE.autoOrbit) toggleAutoOrbit(false);
        if(!['pair','god'].includes(STATE.camMode))setCameraMode('god');
        STATE.place=null;STATE.manualView=true;
      });

      clock = new THREE.Clock();

      initMaterials();
      buildStudioCycloramaAndLights();
      buildBay();
      composer=buildLens();
      buildPlinthAndForecourt();
      buildThreeStoryMansion();
      refinePavilion();
      buildLagoon();
      buildHoloShieldAndScan();
      buildPetsAndBall();
      buildBottomModuleDock();
      applyLightingState();
      bindEvents();connectPanel();
    }

    function buildStudioCycloramaAndLights() {

      // Bright Daylight Key + Sky Hemisphere + Soft Rim Fill
      hemiLight = new THREE.HemisphereLight('#f4f9ff', '#b8c7d9', 1.18);
      scene.add(hemiLight);

      keyLight = new THREE.DirectionalLight('#fff9ef', 1.95);
      keyLight.position.set(32, 46, 28);
      keyLight.castShadow = true;
      keyLight.shadow.mapSize.set(2048, 2048);
      keyLight.shadow.camera.near = 10;
      keyLight.shadow.camera.far = 150;
      const d = 28; keyLight.shadow.normalBias=.026;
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
