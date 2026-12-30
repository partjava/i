'use strict';
    /**
     * 楼层剖切、镜头漫游与视角控制
     */
    function setFloorCutaway(level, moveCam = true, instant = false) {
      if (moveCam) { setCameraMode('god'); toggleAutoOrbit(false); }
      STATE.floorCutaway = level;
      const newF2 = level === '1' ? 1 : 0;
      const newF3 = (level === '1' || level === '2') ? 1 : 0;
      STATE.f2LiftTarget = newF2;
      STATE.f3LiftTarget = newF3;
      if (instant || STATE.reducedMotion) {
        STATE.f2Lift = newF2;
        STATE.f3Lift = newF3;
        STATE.liftTween = null;
        if (floor2Group) {
          floor2Group.position.y = newF2 * 18;
          floor2Group.visible = newF2 < 0.94;
        }
        if (floor3Group) {
          floor3Group.position.y = newF3 * 24;
          floor3Group.visible = newF3 < 0.94;
        }
      } else {
        STATE.liftTween = {
          f2From: STATE.f2Lift, f3From: STATE.f3Lift,
          f2To: newF2, f3To: newF3,
          startTime: performance.now(), duration: 460
        };
      }
      if (scanRingMesh) scanRingMesh.visible = false;
      STATE.scanActive = false;

      const activeId = level === 'all' ? 'fl-all' : `fl-${level}`;
      ['fl-all', 'fl-1', 'fl-2', 'fl-3'].forEach((id) => {
        const el = document.getElementById(id);
        if (!el) return;
        const isActive = id === activeId;
        el.classList.toggle('active', isActive);
        el.setAttribute('aria-pressed', String(isActive));
      });

      if (moveCam && STATE.mode === 'explore' && STATE.camMode === 'god') {
        if (level === '1') startCameraTween(new THREE.Vector3(12, 20, 27), new THREE.Vector3(0, 1.1, 0.2), 780);
        else if (level === '2') startCameraTween(new THREE.Vector3(12, 24, 27), new THREE.Vector3(0, F2_Y + 1.2, 0.2), 780);
        else if (level === '3') startCameraTween(new THREE.Vector3(11, 26.5, 25), new THREE.Vector3(0, F3_Y + 1.2, -0.5), 780);
        else startCameraTween(GOD_CAM_POS, GOD_CAM_TARGET, 820);
        if (typeof showPinsBriefly === 'function') showPinsBriefly(3000);
      }
    }

    let portraitPositions = null;
    function pairPortrait() {
      if (STATE.mode === 'focus') exitFocusMode(false);
      setCameraMode('god'); toggleAutoOrbit(false); setFloorCutaway('all', false);
      STATE.camMode = 'pair';
      portraitPositions = [catPet, dogPet].map((pet, i) => {
        const { root } = pet.rig;
        const previous = { position: root.position.clone(), yaw: root.rotation.y };
        root.position.set(i ? 2.01 : 1.2, .025, 9.51);
        root.rotation.y = i ? -.13 : .13;
        root.visible = true; pet.jumpT = 0; pet.waveUntil = 0;
        return previous;
      });
      controls.target.set(1.6, .52, 9.51);
      camera.position.copy(controls.target).add(new THREE.Vector3(0, .27, Math.max(2.87, 3.12 / camera.aspect)));
      STATE.cameraTween = null;
    }

    function setCameraMode(mode) {
      if (portraitPositions) {
        [catPet, dogPet].forEach(({ rig }, i) => {
          rig.root.position.copy(portraitPositions[i].position);
          rig.root.rotation.y = portraitPositions[i].yaw;
          rig.headG.rotation.x = 0;
        });
        portraitPositions = null;
      }
      STATE.place = null; STATE.manualView = false;
      STATE.camMode = mode;
      if (mode !== 'god' && mode !== 'rail' && mode !== 'drone') {
        STATE.cameraTween = null; toggleAutoOrbit(false);
        const pet = mode === 'cat' ? catPet : dogPet;
        pet.greet = performance.now() + 5000;
        setFloorCutaway('all', false);
      }
      ['cam-cat', 'cam-dog'].forEach((id) => document.getElementById(id)?.classList.remove('active'));
      if (mode === 'cat') {
        document.getElementById('cam-cat')?.classList.add('active');
        if (STATE.mode === 'focus') exitFocusMode(false);
      } else if (mode === 'dog') {
        document.getElementById('cam-dog')?.classList.add('active');
        if (STATE.mode === 'focus') exitFocusMode(false);
      }
    }

    function toggleHoloShield() {
      STATE.shieldActive = !STATE.shieldActive;
      shieldGroup.visible = STATE.shieldActive;
      if (STATE.shieldActive) {
        STATE.scanProgress = 0.0;
        STATE.scanActive = true;
      } else {
        STATE.scanActive = false;
        if (scanRingMesh) scanRingMesh.visible = false;
      }
      document.getElementById('btn-shield')?.setAttribute('aria-pressed', String(STATE.shieldActive));
      showToast(STATE.shieldActive ? '防护罩已开启' : '防护罩已关闭');
    }

    function toggleAutoOrbit(forceState) {
      if (STATE.camMode !== 'god' && forceState !== false) setCameraMode('god');
      STATE.autoOrbit = typeof forceState === 'boolean' ? forceState : !STATE.autoOrbit;
      document.getElementById('btn-orbit')?.setAttribute('aria-pressed', String(STATE.autoOrbit));
      document.getElementById('cam-orbit')?.setAttribute('aria-pressed', String(STATE.autoOrbit));
      if (controls) controls.autoRotate = STATE.autoOrbit;
      if (typeof forceState !== 'boolean') {
        showToast(STATE.autoOrbit ? '正在环游浮光屿' : '已停止环游');
      }
    }

    function startCameraTween(endPos, endTarget, duration = 840) {
      STATE.cameraTween = {
        startPos: camera.position.clone(),
        endPos: endPos.clone().sub(endTarget).multiplyScalar(
          endPos === GOD_CAM_POS ? 1 : Math.max(1, (STATE.mode === 'focus' ? 1.06 : 1.39) / camera.aspect)
        ).add(endTarget),
        startTarget: controls.target.clone(),
        endTarget: endTarget.clone(),
        startTime: performance.now(),
        duration: STATE.reducedMotion ? 1 : duration
      };
    }

    function updateCameraTween(now) {
      const tw = STATE.cameraTween;
      if (!tw) return;
      const t = Math.min(1, (now - tw.startTime) / tw.duration);
      const ease = t * t * (3 - 2 * t);
      camera.position.lerpVectors(tw.startPos, tw.endPos, ease);
      controls.target.lerpVectors(tw.startTarget, tw.endTarget, ease);
      const span = tw.startTarget.distanceTo(tw.endTarget);
      camera.position.y += Math.min(32, span * .27) * THREE.MathUtils.smoothstep(span, 18, 50) * 4 * ease * (1 - ease);
      if (t >= 1) STATE.cameraTween = null;
    }

    function listDestinations() {
      return Object.fromEntries([
        ['isle', reservePoint(9, 40, 89), reservePoint(0, 7, 8)],
        ['beach', reservePoint(34, 18, 63), reservePoint(4, 1.1, 26)],
        ['park', [-11, 35, 10], [0, 8, 93]],
        ['reef', [-6, 17, 39], [-17, 13.6, 93]]
      ].map(([id, pos, aim]) => [id, { pos, aim }]));
    }

    function frameDestination(duration) {
      let { pos, aim } = listDestinations()[STATE.place];
      if (STATE.place === 'reef') {
        const day = STATE.lightMode === 0;
        pos = day ? [-9, 12, 57] : [-4, 23, 15];
        aim = [-17, day ? 7.7 : 14, 93];
      }
      startCameraTween(new THREE.Vector3(...pos), new THREE.Vector3(...aim), duration);
    }
