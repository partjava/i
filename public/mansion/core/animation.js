'use strict';
    /**
     * =========================================================================
     * 12. 3D 空间微光锚点投影 & 主渲染循环
     * =========================================================================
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
      const visible = Boolean(STATE.showPins && STATE.mode === 'explore');
      pinOverlay.classList.toggle('is-visible', visible);
      if (!visible) return;
      const w = window.innerWidth;
      const h = window.innerHeight;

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
        obj.pinEl.style.transform = `translate3d(${x}px, ${y}px, 0)`;
        obj.pinEl.style.opacity = STATE.mode === 'focus' && STATE.focusedItem?.id !== obj.item.id ? '0.35' : '1';
        obj.pinEl.style.pointerEvents = 'auto';
        obj.pinEl.classList.toggle('is-hovered', STATE.hoveredId === obj.item.id || STATE.focusedItem?.id === obj.item.id);
      });
    }

    let worldTime=0;
    function animate() {
      requestAnimationFrame(animate);
      if (STATE.pageHidden||STATE.mode==='preview'&&modulePreview.classList.contains('opacity-0')===false)return;
      // Advance all ambient loops together; suspended tabs must not skip a whole route.
      const step=Math.min(.12,clock.getDelta());
      const dt=Math.min(.05,step);
      const elapsed=worldTime+=step;
      const animScale = STATE.reducedMotion ? 0.15 : 1.0;
      const now = performance.now();

      if(coast.fleet?.visible && !STATE.reducedMotion){
        for(const g of coast.fleet.children){
          const [x,y]=g.userData.origin;
          g.position.x=x+4*Math.sin(.075*elapsed+y);
          g.position.y=y+.83*Math.sin(.25*elapsed+x);
          g.rotation.z=.043*Math.sin(.33*elapsed+y);
        }
      }
      // Keep the sky and water on the same clock.
      if (skyMat && skyMat.uniforms) skyMat.uniforms.uTime.value = elapsed * animScale;


      // Holo-shield shimmer & vertical laser scan wave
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

      // Quantum Mag-Lev Elevator traveling smoothly across active visible floors
      if(['cat','dog'].includes(STATE.camMode)){
        const y=(STATE.camMode==='cat'?catPet:dogPet).rig.root.position.y;
        const floor=y<.5?'1':y<F2_Y+.5?'2':'3';
        if(STATE.floorCutaway!==floor)setFloorCutaway(floor,false);
      }
      const liftMaxH = STATE.floorCutaway === '1' ? 1.8 : STATE.floorCutaway === '2' ? F2_Y + 0.5 : F3_Y - 0.12;
      if (maglevCar) {
        const wave = (Math.sin(elapsed * 0.48) + 1) * 0.5;
        maglevCar.position.y = 0.18 + wave * liftMaxH;
      }

      // Hide drone neatly when viewing 1F/2F cutaway so nothing floats awkwardly above cut
      if (droneGroup) {
        droneGroup.visible = STATE.f3Lift < 0.35;
      }

      // Autonomous VTOL Recon Drone gentle figure-8 patrol + high-speed spinning blades
      if (droneGroup) {
        const dt8 = elapsed * 0.42 * animScale;
        const dx = -9.7 + Math.sin(dt8) * 3.2;
        const dz = 3.6 + Math.sin(dt8 * 2.0) * 2.0;
        const dy = F3_Y + 1.5 + Math.sin(elapsed * 2.2) * 0.18;
        droneGroup.position.set(dx, dy, dz);
        droneGroup.rotation.y = Math.atan2(Math.cos(dt8) * 3.2, Math.cos(dt8 * 2.0) * 4.0);
        droneGroup.rotation.z = Math.sin(dt8) * 0.06;
      }
      droneRotors.forEach((r, idx) => { r.rotation.y = elapsed * (idx % 2 === 0 ? 36 : -36); });


      // Rotating Sat-Com Dish & Aviation Beacon Strobe
      if (satDish) satDish.rotation.y = Math.sin(elapsed * 0.35) * 0.9;
      if (beaconLightMat) {
        const strobe = Math.pow(Math.max(0, Math.sin(elapsed * 3.6)), 6.0);
        beaconLightMat.emissiveIntensity = 0.6 + strobe * 2.8;
      }

      // Wireless EV Charge Pad breathing pulse
      chargePads.forEach((m, idx) => {
        const base = STATE.isTwilight ? 1.55 : 0.7;
        m.emissiveIntensity = base + Math.sin(elapsed * 2.4 + idx * 1.4) * 0.45;
      });

      // Flowing Data Pulses inside 3F Hologram Graph
      holoPulses.forEach((hp) => {
        const u = (elapsed * hp.speed + hp.phase) % 1.0;
        hp.mesh.position.lerpVectors(hp.a, hp.b, u);
      });

      advanceTraffic(step * animScale);

      // 楼层丝滑抬升隐藏（基于真实墙钟时间，确保快速切换零滞后穿帮）
      if (STATE.liftTween) {
        const lt = STATE.liftTween;
        const p = Math.min(1, (now - lt.startTime) / lt.duration);
        const e = 1 - Math.pow(1 - p, 3);
        STATE.f2Lift = lt.f2From + (lt.f2To - lt.f2From) * e;
        STATE.f3Lift = lt.f3From + (lt.f3To - lt.f3From) * e;
        if (p >= 1){STATE.liftTween = null;renderer.shadowMap.needsUpdate=true;}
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
        const offset = onF2 ? floor2Group.position.y : onF3 ? floor3Group.position.y : 0;
        pet.rig.root.userData.cutawayOffset = offset;
      });

      // 更新 9 大交互物品微动画与悬停高亮
      interactiveObjs.forEach((obj) => {
        const targetH = (STATE.hoveredId === obj.item.id || STATE.focusedItem?.id === obj.item.id) ? 1 : 0;
        obj.hoverAmt += (targetH - obj.hoverAmt) * Math.min(1, dt * 8);
        if (obj.animFn) obj.animFn(elapsed, obj.hoverAmt);
        obj.highlightMats.forEach((hm) => {
          hm.mat.emissiveIntensity = hm.baseIntensity + obj.hoverAmt * 0.55;
        });
      });

      // 新能源轿跑大灯与轮毂能量环脉冲彩蛋衰减
      evCars.forEach((ev) => {
        if (ev.flashTimer > 0) {
          ev.flashTimer = Math.max(0, ev.flashTimer - dt);
          const pulse = 1.8 + Math.sin(ev.flashTimer * 26) * 2.4;
          ev.headMat.emissiveIntensity = Math.max(1.4, pulse);
          if (ev.ringMat) ev.ringMat.emissiveIntensity = Math.max(1.4, pulse * 0.9);
        }
      });

      // 两只萌宠定时相约一起玩球
      if(STATE.camMode!=='pair')STATE.playTogetherTimer -= dt;
      if (STATE.playTogetherTimer <= 0) {
        STATE.playTogetherTimer = 26 + Math.random() * 12;
        const playSpots = ['living_rug', 'patio_1f', 'terrace_2f', 'ai_center_3f'];
        const spot = playSpots[Math.floor(Math.random() * playSpots.length)];
        catPet.goTo(spot, 'play', 7.5);
        dogPet.goTo(spot, 'play', 7.5);
      }

      // 更新小奶牛、小哈与玩具球
      catPet.update(dt, elapsed);
      dogPet.update(dt, elapsed);
      if (petBall) {
        petBall.visible=petBall.position.y<(STATE.floorCutaway==='1'?F2_Y:STATE.floorCutaway==='2'?F3_Y:20);
        petBall.position.addScaledVector(petBall.userData.vel, dt);
        petBall.userData.vel.multiplyScalar(Math.pow(0.15, dt));
        petBall.rotation.x += petBall.userData.vel.z * dt * 4;
        petBall.rotation.z -= petBall.userData.vel.x * dt * 4;
      }

      // 更新右上角萌宠实时位置播报
      if (petStatusText) {
        if(!document.getElementById("settings").hidden) petStatusText.textContent = `禾硙猫在${catPet.getRoomLabel()} · 小哈在${dogPet.getRoomLabel()}`;
      }

      // 相机镜头补间或跟随萌宠视角
      bayLine.tick(step*(STATE.reducedMotion&&STATE.camMode!=='rail'?0:1));
      if(STATE.camMode==='rail' && STATE.cameraTween){
        STATE.cameraTween.endPos.copy(bayLine.eye);
        STATE.cameraTween.endTarget.copy(bayLine.focus);
      }
      if (STATE.cameraTween) {
        updateCameraTween(now);
      } else if(STATE.camMode==='rail'){
        const railAlpha = 1 - Math.exp(-step * 4.5);
        camera.position.lerp(bayLine.eye, railAlpha);
        controls.target.lerp(bayLine.focus, railAlpha);
      } else if(STATE.camMode==='drone'){
        STATE.droneTourTime += step * (STATE.reducedMotion ? 0.25 : 1.0);
        const pose = getDroneTourPose(STATE.droneTourTime);
        const droneAlpha = 1 - Math.exp(-step * 3.8);
        camera.position.lerp(pose.pos, droneAlpha);
        controls.target.lerp(pose.target, droneAlpha);
      } else if (STATE.camMode === 'cat' || STATE.camMode === 'dog') {
        const targetPet = STATE.camMode === 'cat' ? catPet : dogPet;
        const pPos=targetPet.rig.root.position.clone().add(new THREE.Vector3(0,.52,0));
        controls.target.lerp(pPos, Math.min(1, dt * 5));
        const desiredCam = pPos.clone().add(new THREE.Vector3(STATE.camMode==='cat'?-.73:.48, targetPet.state==="walk"&&performance.now()>targetPet.greet?1.84:.41,2.68).multiplyScalar(Math.max(1,.68/camera.aspect)));
        camera.position.lerp(desiredCam, Math.min(1, dt * 3.5));
      }

      controls.update(dt);
      // Preserve the foreground contrast when framing the villa on portrait screens.
      const fogShift=Math.max(0,camera.position.distanceTo(controls.target)-42);
      scene.fog.near=43+fogShift;scene.fog.far=calendar.fogRange+fogShift;
      if(STATE.mode==='focus'||STATE.mode==='explore'){
        const shift=STATE.mode==='focus'?Math.min(.2,(innerWidth<720?52:127)/innerHeight):0;
        camera.projectionMatrix.elements[9]=THREE.MathUtils.lerp(camera.projectionMatrix.elements[9],-shift,Math.min(1,dt*9));
        camera.projectionMatrixInverse.copy(camera.projectionMatrix).invert();
      }
      updateSections();updateOverlayPins();
      for(const {light} of interiorLights){
        const g=light.userData.floor;
        if(light.userData.base===undefined)light.userData.base=light.intensity;
        light.intensity=light.userData.base*(g===floor3Group?1-STATE.f3Lift:g===floor2Group?1-STATE.f2Lift:1);
      }
      calendar.effects.tick(STATE.reducedMotion?1.8:elapsed);
      animateLagoon(STATE.reducedMotion?0:elapsed);
      harborMotion?.(elapsed*animScale);coast.reflect(elapsed);
      if (composer) composer.render();
      else renderer.render(scene, camera);
    }
