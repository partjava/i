'use strict';
    /**
     * 3D 空间标记投影与主渲染循环
     */
    const _projVec = new THREE.Vector3();

    // Closed, obstacle-free 6-waypoint aerial sightseeing loop around 浮光屿
    const DRONE_TOUR_PERIOD = 54;
    const DRONE_TOUR_CAM = new THREE.CatmullRomCurve3([
      new THREE.Vector3(24, 15, 34),
      new THREE.Vector3(46, 22, 68),
      new THREE.Vector3(-8, 19, 126),
      new THREE.Vector3(-64, 17, 94),
      new THREE.Vector3(-92, 27, 26),
      new THREE.Vector3(-34, 21, 14),
    ], true, 'centripetal');
    const DRONE_TOUR_LOOK = new THREE.CatmullRomCurve3([
      new THREE.Vector3(0, 5.5, 0),
      new THREE.Vector3(4, 8, 86),
      new THREE.Vector3(-12, 9, 92),
      new THREE.Vector3(-98, 8, 63),
      new THREE.Vector3(-18, 6, 8),
      new THREE.Vector3(2, 5.5, 2),
    ], true, 'centripetal');

    function getDroneTourPose(elapsedSec) {
      const u = (((elapsedSec % DRONE_TOUR_PERIOD) + DRONE_TOUR_PERIOD) % DRONE_TOUR_PERIOD) / DRONE_TOUR_PERIOD;
      return {
        pos: DRONE_TOUR_CAM.getPointAt(u),
        target: DRONE_TOUR_LOOK.getPointAt(u),
      };
    }

    function updateOverlayPins() {
      const visible = Boolean(STATE.showPins && !STATE.immersiveMode && STATE.mode === 'explore');
      pinOverlay.classList.toggle('is-visible', visible);
      if (!visible) return;
      const w = window.innerWidth;
      const h = window.innerHeight;

      const activePins = [];
      interactiveObjs.forEach((obj) => {
        const wrongFloor = STATE.floorCutaway !== 'all' && String(obj.item.floor) !== STATE.floorCutaway;
        const hidden = wrongFloor || (obj.item.adminOnly && !STATE.isAdmin) || (obj.item.floor === 2 && STATE.f2Lift > 0.35) || (obj.item.floor === 3 && STATE.f3Lift > 0.35);
        if (hidden || STATE.mode === 'preview' || STATE.mode === 'transition') {
          obj.pinEl.style.opacity = '0';
          obj.pinEl.style.pointerEvents = 'none';
          return;
        }

        _projVec.copy(obj.item.pinPos).project(camera);
        if (_projVec.z > 1) {
          obj.pinEl.style.opacity = '0';
          obj.pinEl.style.pointerEvents = 'none';
          return;
        }

        const x = (_projVec.x * 0.5 + 0.5) * w;
        const y = (-_projVec.y * 0.5 + 0.5) * h;
        activePins.push({ obj, x, y, ox: 0, oy: 0 });
      });

      // Lightweight 3-pass 2D label repulsion so pin pills never stack while dots remain locked to 3D anchors
      const minW = w < 768 ? 58 : 74;
      const minH = w < 768 ? 26 : 30;
      for (let pass = 0; pass < 3; pass++) {
        for (let i = 0; i < activePins.length; i++) {
          for (let j = i + 1; j < activePins.length; j++) {
            const a = activePins[i];
            const b = activePins[j];
            const dx = (b.x + b.ox) - (a.x + a.ox);
            const dy = (b.y + b.oy) - (a.y + a.oy);
            const absDx = Math.abs(dx);
            const absDy = Math.abs(dy);
            if (absDx < minW && absDy < minH) {
              const overlapX = minW - absDx;
              const overlapY = minH - absDy;
              if (overlapY < overlapX * 0.72) {
                const push = (overlapY * 0.5 + 1) * (dy >= 0 ? 1 : -1);
                a.oy -= push;
                b.oy += push;
              } else {
                const push = (overlapX * 0.5 + 1) * (dx >= 0 ? 1 : -1);
                a.ox -= push;
                b.ox += push;
              }
            }
          }
        }
      }

      activePins.forEach(({ obj, x, y, ox, oy }) => {
        const cox = Math.max(-46, Math.min(46, ox));
        const coy = Math.max(-26, Math.min(26, oy));
        obj.pinEl.style.transform = `translate3d(${x.toFixed(1)}px, ${y.toFixed(1)}px, 0)`;
        obj.pinEl.style.setProperty('--pin-ox', `${cox.toFixed(1)}px`);
        obj.pinEl.style.setProperty('--pin-oy', `${coy.toFixed(1)}px`);
        obj.pinEl.style.opacity = STATE.mode === 'focus' && STATE.focusedItem?.id !== obj.item.id ? '0.35' : '1';
        obj.pinEl.style.pointerEvents = 'auto';
        obj.pinEl.classList.toggle('is-hovered', STATE.hoveredId === obj.item.id || STATE.focusedItem?.id === obj.item.id);
      });
    }

    let worldTime = 0;
    let ecoSkipAccum = 0;
    function animate() {
      STATE.rafId = requestAnimationFrame(animate);
      if (STATE.pageHidden || (STATE.mode === 'preview' && modulePreview.classList.contains('opacity-0') === false)) return;

      const step = Math.min(.12, clock.getDelta());
      if (STATE.qualityTier === 'eco') {
        ecoSkipAccum += step;
        if (STATE.firstFrameEmitted && ecoSkipAccum < 0.031) return;
        ecoSkipAccum = 0;
      }

      // Gentle adaptive DPR scaling in auto quality mode when frames run consistently slow
      if (STATE.qualityTier === 'auto' && STATE.firstFrameEmitted && step > 0.004 && step < 0.1) {
        STATE.fpsAvgMs = STATE.fpsAvgMs * 0.92 + step * 1000 * 0.08;
        STATE.fpsSampleCount++;
        if (STATE.fpsSampleCount >= 90 && STATE.fpsAvgMs > 38 && STATE.autoDprScale > 0.85) {
          STATE.autoDprScale = Math.max(0.85, STATE.autoDprScale - 0.1);
          STATE.fpsSampleCount = 0;
          renderer.setPixelRatio(pixelRatio());
        }
      }

      const dt = Math.min(.05, step);
      const elapsed = worldTime += step;
      const animScale = STATE.reducedMotion ? 0.15 : 1.0;
      const now = performance.now();

      if (typeof tickLightTransition === 'function') tickLightTransition(now);

      if (coast.fleet?.visible && !STATE.reducedMotion) {
        for (const g of coast.fleet.children) {
          const [x, y] = g.userData.origin;
          g.position.x = x + 4 * Math.sin(.075 * elapsed + y);
          g.position.y = y + .83 * Math.sin(.25 * elapsed + x);
          g.rotation.z = .043 * Math.sin(.33 * elapsed + y);
        }
      }
      if (skyMat && skyMat.uniforms) skyMat.uniforms.uTime.value = elapsed * animScale;

      if (shieldGroup && shieldGroup.visible && shieldShellMat) {
        shieldShellMat.opacity = 0.12 + Math.sin(elapsed * 2.2) * 0.045;
      }
      if (scanRingMesh && STATE.scanActive) {
        STATE.scanProgress += dt * 0.48;
        if (STATE.scanProgress >= 1.0) {
          STATE.scanActive = false;
          scanRingMesh.visible = false;
        } else {
          scanRingMesh.visible = true;
          scanRingMesh.position.y = -0.35 + STATE.scanProgress * 13.5;
          const fadeOp = Math.sin(STATE.scanProgress * Math.PI);
          scanRingMesh.children.forEach((ch, idx) => {
            if (ch.material) ch.material.opacity = (idx === 2 ? 0.045 : idx === 1 ? 0.52 : 0.85) * fadeOp;
          });
          const sc = 0.96 + fadeOp * 0.08;
          scanRingMesh.scale.set(sc, 1, sc);
        }
      }

      if (['cat', 'dog'].includes(STATE.camMode)) {
        const y = (STATE.camMode === 'cat' ? catPet : dogPet).rig.root.position.y;
        const floor = y < .5 ? '1' : y < F2_Y + .5 ? '2' : '3';
        if (STATE.floorCutaway !== floor) setFloorCutaway(floor, false);
      }
      const liftMaxH = STATE.floorCutaway === '1' ? 1.8 : STATE.floorCutaway === '2' ? F2_Y + 0.5 : F3_Y - 0.12;
      if (maglevCar) {
        const wave = (Math.sin(elapsed * 0.48) + 1) * 0.5;
        maglevCar.position.y = 0.18 + wave * liftMaxH;
      }

      if (droneGroup) {
        droneGroup.visible = STATE.f3Lift < 0.35;
        const dt8 = elapsed * 0.42 * animScale;
        const dx = -9.7 + Math.sin(dt8) * 3.2;
        const dz = 3.6 + Math.sin(dt8 * 2.0) * 2.0;
        const dy = F3_Y + 1.5 + Math.sin(elapsed * 2.2) * 0.18;
        droneGroup.position.set(dx, dy, dz);
        droneGroup.rotation.y = Math.atan2(Math.cos(dt8) * 3.2, Math.cos(dt8 * 2.0) * 4.0);
        droneGroup.rotation.z = Math.sin(dt8) * 0.06;
      }
      droneRotors.forEach((r, idx) => { r.rotation.y = elapsed * (idx % 2 === 0 ? 36 : -36); });

      if (satDish) satDish.rotation.y = Math.sin(elapsed * 0.35) * 0.9;
      if (beaconLightMat) {
        const strobe = Math.pow(Math.max(0, Math.sin(elapsed * 3.6)), 6.0);
        beaconLightMat.emissiveIntensity = 0.6 + strobe * 2.8;
      }

      chargePads.forEach((m, idx) => {
        const base = STATE.isTwilight ? 1.55 : 0.7;
        m.emissiveIntensity = base + Math.sin(elapsed * 2.4 + idx * 1.4) * 0.45;
      });

      holoPulses.forEach((hp) => {
        const u = (elapsed * hp.speed + hp.phase) % 1.0;
        hp.mesh.position.lerpVectors(hp.a, hp.b, u);
      });

      advanceTraffic(step * animScale);

      if (STATE.liftTween) {
        const lt = STATE.liftTween;
        const p = Math.min(1, (now - lt.startTime) / lt.duration);
        const e = 1 - Math.pow(1 - p, 3);
        STATE.f2Lift = lt.f2From + (lt.f2To - lt.f2From) * e;
        STATE.f3Lift = lt.f3From + (lt.f3To - lt.f3From) * e;
        if (p >= 1) { STATE.liftTween = null; renderer.shadowMap.needsUpdate = true; }
      } else {
        STATE.f2Lift = STATE.f2LiftTarget;
        STATE.f3Lift = STATE.f3LiftTarget;
      }
      floor2Group.position.y = STATE.f2Lift * 18;
      floor2Group.visible = STATE.f2Lift < 0.94;
      floor3Group.position.y = STATE.f3Lift * 24;
      floor3Group.visible = STATE.f3Lift < 0.94;
      [catPet, dogPet].forEach((pet) => {
        if (!pet) return;
        const baseY = pet.rig.root.position.y;
        const onF2 = baseY >= F2_Y - 0.5 && baseY < F3_Y - 0.5;
        const onF3 = baseY >= F3_Y - 0.5;
        pet.rig.root.userData.cutawayOffset = onF2 ? floor2Group.position.y : onF3 ? floor3Group.position.y : 0;
      });

      interactiveObjs.forEach((obj) => {
        const targetH = (STATE.hoveredId === obj.item.id || STATE.focusedItem?.id === obj.item.id) ? 1 : 0;
        obj.hoverAmt += (targetH - obj.hoverAmt) * Math.min(1, dt * 8);
        if (obj.animFn) obj.animFn(elapsed, obj.hoverAmt);
        obj.highlightMats.forEach((hm) => {
          const base = hm.mat.userData && typeof hm.mat.userData.litIntensity === 'number'
            ? hm.mat.userData.litIntensity
            : hm.baseIntensity;
          hm.mat.emissiveIntensity = base + obj.hoverAmt * (hm.isScreen ? 0.14 : 0.42);
        });
      });

      evCars.forEach((ev) => {
        if (ev.flashTimer > 0) {
          ev.flashTimer = Math.max(0, ev.flashTimer - dt);
          const pulse = 1.8 + Math.sin(ev.flashTimer * 26) * 2.4;
          ev.headMat.emissiveIntensity = Math.max(1.4, pulse);
          if (ev.ringMat) ev.ringMat.emissiveIntensity = Math.max(1.4, pulse * 0.9);
        }
      });

      if (STATE.camMode !== 'pair') STATE.playTogetherTimer -= dt;
      if (STATE.playTogetherTimer <= 0) {
        STATE.playTogetherTimer = 26 + Math.random() * 12;
        const isNight = typeof calendar !== 'undefined' && calendar.hour === 3;
        const playSpots = isNight
          ? ['living_rug', 'ai_center_3f']
          : ['living_rug', 'patio_1f', 'terrace_2f', 'ai_center_3f'];
        const spot = playSpots[Math.floor(Math.random() * playSpots.length)];
        catPet.goTo(spot, 'play', 7.5);
        dogPet.goTo(spot, 'play', 7.5);
      }

      catPet.update(dt, elapsed);
      dogPet.update(dt, elapsed);
      if (petBall) {
        petBall.visible = petBall.position.y < (STATE.floorCutaway === '1' ? F2_Y : STATE.floorCutaway === '2' ? F3_Y : 20);
        petBall.position.addScaledVector(petBall.userData.vel, dt);
        petBall.userData.vel.multiplyScalar(Math.pow(0.15, dt));
        petBall.rotation.x += petBall.userData.vel.z * dt * 4;
        petBall.rotation.z -= petBall.userData.vel.x * dt * 4;
      }

      // Refresh live pet status only while roam panel or pet card is open
      const roamPanel = document.getElementById('roam-panel');
      if (petStatusText && roamPanel && !roamPanel.hidden) {
        petStatusText.textContent = `禾硙在${catPet.getRoomLabel()} · 小哈在${dogPet.getRoomLabel()}`;
      }
      const petBar = document.getElementById('pet-action-bar');
      if (petBar && !petBar.hidden) {
        const descEl = document.getElementById('pet-action-desc');
        const activePet = petBar.dataset.pet === 'dog' ? dogPet : catPet;
        if (descEl && activePet) descEl.textContent = activePet.getLiveStatusText();
      }

      bayLine.tick(step * (STATE.reducedMotion && STATE.camMode !== 'rail' ? 0 : 1));
      if (STATE.camMode === 'rail' && STATE.cameraTween) {
        STATE.cameraTween.endPos.copy(bayLine.eye);
        STATE.cameraTween.endTarget.copy(bayLine.focus);
      }
      if (STATE.cameraTween) {
        updateCameraTween(now);
      } else if (STATE.camMode === 'rail') {
        const railAlpha = 1 - Math.exp(-step * 4.5);
        camera.position.lerp(bayLine.eye, railAlpha);
        controls.target.lerp(bayLine.focus, railAlpha);
      } else if (STATE.camMode === 'drone') {
        STATE.droneTourTime += step * (STATE.reducedMotion ? 0.25 : 1.0);
        const pose = getDroneTourPose(STATE.droneTourTime);
        const droneAlpha = 1 - Math.exp(-step * 3.8);
        camera.position.lerp(pose.pos, droneAlpha);
        controls.target.lerp(pose.target, droneAlpha);
      } else if (STATE.camMode === 'cat' || STATE.camMode === 'dog') {
        const targetPet = STATE.camMode === 'cat' ? catPet : dogPet;
        const pPos = targetPet.rig.root.position.clone().add(new THREE.Vector3(0, .52, 0));
        controls.target.lerp(pPos, Math.min(1, dt * 5));
        const desiredCam = pPos.clone().add(
          new THREE.Vector3(
            STATE.camMode === 'cat' ? -.73 : .48,
            targetPet.state === 'walk' && performance.now() > targetPet.greet ? 1.84 : .41,
            2.68
          ).multiplyScalar(Math.max(1, .68 / camera.aspect))
        );
        camera.position.lerp(desiredCam, Math.min(1, dt * 3.5));
      }

      controls.update(dt);
      const fogShift = Math.max(0, camera.position.distanceTo(controls.target) - 42);
      if (scene.fog && scene.fog.isFog) {
        scene.fog.near = 43 + fogShift;
        scene.fog.far = calendar.fogRange + fogShift;
      }
      if (STATE.mode === 'focus' || STATE.mode === 'explore') {
        const shift = STATE.mode === 'focus' ? Math.min(.22, (innerWidth < 768 ? 96 : 122) / innerHeight) : 0;
        camera.projectionMatrix.elements[9] = THREE.MathUtils.lerp(camera.projectionMatrix.elements[9], -shift, Math.min(1, dt * 9));
        camera.projectionMatrixInverse.copy(camera.projectionMatrix).invert();
      }
      updateSections();
      updateOverlayPins();
      for (const { light } of interiorLights) {
        const g = light.userData.floor;
        if (light.userData.base === undefined) light.userData.base = light.intensity;
        light.intensity = light.userData.base * (g === floor3Group ? 1 - STATE.f3Lift : g === floor2Group ? 1 - STATE.f2Lift : 1);
      }
      calendar.effects.tick(STATE.reducedMotion ? 1.8 : elapsed);
      animateLagoon(STATE.reducedMotion ? 0 : elapsed);
      harborMotion?.(elapsed * animScale);
      coast.reflect(elapsed);

      if (composer && STATE.qualityTier !== 'eco') composer.render();
      else renderer.render(scene, camera);

      // Signal host immediately after the first real WebGL panoramic frame finishes painting
      if (!STATE.firstFrameEmitted) {
        STATE.firstFrameEmitted = true;
        document.body.classList.add('mansion-ready');
        if (typeof emitLoadStage === 'function') {
          emitLoadStage('即将进入浮光屿', 100);
        }
        if (STATE.mode === 'explore' && typeof showPinsBriefly === 'function') {
          showPinsBriefly(3000);
        }
        if (!STATE.reducedMotion && !STATE.hasInitialUrlFocus && STATE.mode === 'explore' && STATE.camMode === 'god') {
          STATE.introCamDone = true;
          const startPos = GOD_CAM_POS.clone().sub(GOD_CAM_TARGET).multiplyScalar(1.07).add(GOD_CAM_TARGET);
          camera.position.copy(startPos);
          startCameraTween(GOD_CAM_POS, GOD_CAM_TARGET, 900);
        }
        requestAnimationFrame(() => {
          if (typeof dispatchHostMessage === 'function') {
            dispatchHostMessage({ type: 'MANSION_READY' });
          }
        });
      }
    }
