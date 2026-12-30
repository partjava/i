'use strict';
    /**
     * =========================================================================
     * 8. 构建三层现代悬挑豪宅 (1F 生活社交层 | 2F 私享书房主卧层 | 3F AI顶层全景舱)
     * =========================================================================
     */
    function addArchWall(parent, x, y, z, w, h, d, mat = MATS.whiteArch) {
      const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat);
      m.position.set(x, y + h / 2, z);
      m.castShadow = true;
      m.receiveShadow = true;
      m.userData.staticBox = true;
      parent.add(m);
      return m;
    }

    function addGlassCurtainWall(parent, x, y, z, len, h, isZAligned = false, mullions = 3) {
      const g = new THREE.Group();
      if(!isZAligned)architectural.glazing.push(g);
      const pane = new THREE.Mesh(
        new THREE.BoxGeometry(isZAligned ? 0.045 : len, h, isZAligned ? len : 0.045),
        MATS.archGlass
      );
      pane.position.y = h / 2;
      g.add(pane);

      // Champagne-silver brushed titanium tracks + slim inner gasket
      const trackT = new THREE.Mesh(new THREE.BoxGeometry(isZAligned ? 0.11 : len, 0.08, isZAligned ? len : 0.11), MATS.brushedTitanium);
      trackT.position.y = h - 0.04;
      const trackB = trackT.clone(); trackB.position.y = 0.04;
      const gasketT = new THREE.Mesh(new THREE.BoxGeometry(isZAligned ? 0.06 : len, 0.02, isZAligned ? len : 0.06), MATS.darkAlum);
      gasketT.position.y = h - 0.085;

      g.add(trackT, trackB, gasketT);

      // Vertical brushed-silver mullions with thin dark gasket + spider clamps
      for (let i = 0; i <= mullions; i++) {
        const offset = -len / 2 + (i / mullions) * len;
        const mul = new THREE.Mesh(new THREE.BoxGeometry(0.068, h, 0.068), MATS.brushedTitanium);
        mul.position.set(isZAligned ? 0 : offset, h / 2, isZAligned ? offset : 0);
        const gk = new THREE.Mesh(new THREE.BoxGeometry(isZAligned ? 0.08 : 0.02, h, isZAligned ? 0.02 : 0.08), MATS.darkAlum);
        gk.position.set(isZAligned ? 0 : offset, h / 2, isZAligned ? offset : 0);
        g.add(mul, gk);

      }
      g.position.set(x, y, z);
      for (const child of g.children) child.userData.staticBox = true;
      batchDistrictBoxes(g, true);
      parent.add(g);
      return g;
    }

    function addGlassBalustrade(parent, x, y, z, len, isZAligned = false) {
      const g = new THREE.Group();
      const glass = new THREE.Mesh(
        new THREE.BoxGeometry(isZAligned ? 0.05 : len, 0.94, isZAligned ? len : 0.05),
        MATS.archGlass
      );
      glass.position.y = 0.47;
      const cap = new THREE.Mesh(
        new THREE.BoxGeometry(isZAligned ? 0.08 : len, 0.045, isZAligned ? len : 0.08),
        MATS.brushedTitanium
      );
      cap.position.y = 0.955;

      g.add(glass, cap);
      g.position.set(x, y, z);
      parent.add(g);
    }

    function addFloatingStaircase(parent, baseX, baseY, startZ, riseH, steps = 11) {
      const sg = new THREE.Group();
      const stepH = riseH / steps;
      const stepD = 0.34;
      for (let i = 0; i < steps; i++) {
        const tread = new THREE.Mesh(new THREE.BoxGeometry(1.55, 0.075, 0.36), MATS.oakFloor);
        tread.position.set(baseX, baseY + (i + 1) * stepH, startZ - i * stepD);
        tread.castShadow = true; tread.receiveShadow = true;
        tread.userData.staticBox = true;
        sg.add(tread);
        addCoveStrip(sg, baseX, baseY + (i + 1) * stepH - 0.042, startZ - i * stepD + 0.145, 1.38, 0.02, 0.025, '#38bdf8', 0.6, 2.2);
      }
      const run = steps * stepD;
      const beamLen = Math.hypot(run, riseH);
      const beam = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.22, beamLen), MATS.brushedTitanium);
      beam.position.set(baseX, baseY + riseH / 2 - 0.14, startZ - run / 2 + stepD);
      beam.rotation.x = Math.atan2(riseH, run);
      sg.add(beam);

      const railGeo = new THREE.BoxGeometry(0.05, 0.95, beamLen);
      const rail = new THREE.Mesh(railGeo, MATS.archGlass);
      rail.position.set(baseX - 0.8, baseY + riseH / 2 + 0.48, startZ - run / 2 + stepD);
      rail.rotation.x = Math.atan2(riseH, run);
      sg.add(rail);
      const hand=block(sg,MATS.brushedBrass,baseX-.8,baseY+riseH/2+.92,startZ-run/2+stepD,.062,.08,beamLen);
      hand.rotation.x=rail.rotation.x;

      batchDistrictBoxes(sg, true);
      parent.add(sg);
    }

    /**
     * 三层分体式全景量子磁浮观光电梯井 (Per-Floor Segments — clean cutaway!)
     */
    function addElevatorSegment(parent, baseY, segH, isTop = false) {
      const seg = new THREE.Group();
      const shaftGlass = new THREE.Mesh(
        new THREE.CylinderGeometry(0.76, 0.76, segH, 24, 1, true),
        MATS.archGlass
      );
      shaftGlass.position.y = baseY + segH / 2;
      seg.add(shaftGlass);

      // 3 Vertical brushed-silver & cyan maglev guide rails (rear + sides)
      [Math.PI, Math.PI * 1.45, Math.PI * 0.55].forEach((a) => {
        const rail = new THREE.Mesh(new THREE.BoxGeometry(0.05, segH, 0.05), MATS.brushedTitanium);
        rail.position.set(Math.sin(a) * 0.74, baseY + segH / 2, Math.cos(a) * 0.74);
        const fiber = new THREE.Mesh(new THREE.BoxGeometry(0.022, segH, 0.022), MATS.plasmaCyan);
        fiber.position.set(Math.sin(a) * 0.71, baseY + segH / 2, Math.cos(a) * 0.71);
        seg.add(rail, fiber);
      });

      // Floor & ceiling brushed-titanium collar rings
      const botRing = new THREE.Mesh(new THREE.TorusGeometry(0.78, 0.048, 8, 28), MATS.brushedTitanium);
      botRing.rotation.x = Math.PI / 2; botRing.position.y = baseY + 0.06;
      const topRing = botRing.clone(); topRing.position.y = baseY + segH - 0.04;
      seg.add(botRing, topRing);

      // Front brushed-silver portal doorway frame facing +z
      const doorH = Math.min(2.25, segH - 0.2);
      const jL = new THREE.Mesh(new THREE.BoxGeometry(0.07, doorH, 0.09), MATS.brushedTitanium);
      jL.position.set(-0.42, baseY + doorH / 2, 0.76);
      const jR = jL.clone(); jR.position.x = 0.42;
      const hdr = new THREE.Mesh(new THREE.BoxGeometry(0.92, 0.08, 0.09), MATS.brushedTitanium);
      hdr.position.set(0, baseY + doorH + 0.02, 0.76);
      const hdrLed = new THREE.Mesh(new THREE.BoxGeometry(0.68, 0.024, 0.03), MATS.plasmaCyan);
      hdrLed.position.set(0, baseY + doorH + 0.02, 0.815);
      seg.add(jL, jR, hdr, hdrLed);

      if (isTop) {
        const capDome = new THREE.Mesh(new THREE.CylinderGeometry(0.56, 0.8, 0.34, 24), MATS.aeroPearlSlab);
        capDome.position.y = baseY + segH + 0.16;
        const capGlow = new THREE.Mesh(new THREE.TorusGeometry(0.62, 0.022, 8, 24), MATS.plasmaCyan);
        capGlow.rotation.x = Math.PI / 2; capGlow.position.y = baseY + segH + 0.31;
        seg.add(capDome, capGlow);
      }

      seg.position.set(-1.55, 0, -5.35);
      parent.add(seg);
    }

    function buildMaglevElevatorShaft() {
      addElevatorSegment(floor1Group, 0.0, F2_Y, false);
      addElevatorSegment(floor2Group, F2_Y, F3_Y - F2_Y, false);
      addElevatorSegment(floor3Group, F3_Y, 3.48, true);

      // Moving illuminated glass maglev cabin (lives in scene directly)
      maglevCar = new THREE.Group();
      const carBase = new THREE.Mesh(new THREE.CylinderGeometry(0.62, 0.58, 0.22, 20), MATS.aeroPearlSlab);
      const carBody = new THREE.Mesh(new THREE.CylinderGeometry(0.58, 0.58, 1.85, 20), MATS.smokedGlass);
      carBody.position.y = 1.02;
      const handRail = new THREE.Mesh(new THREE.TorusGeometry(0.46, 0.018, 6, 20, Math.PI * 1.3), MATS.brushedBrass);
      handRail.rotation.x = Math.PI / 2; handRail.rotation.z = Math.PI * 0.85; handRail.position.y = 0.92;
      const carCap = new THREE.Mesh(new THREE.CylinderGeometry(0.62, 0.62, 0.14, 20), MATS.brushedTitanium);
      carCap.position.y = 1.98;
      const carGlowBot = new THREE.Mesh(new THREE.TorusGeometry(0.61, 0.03, 8, 24), MATS.plasmaCyan);
      carGlowBot.rotation.x = Math.PI / 2; carGlowBot.position.y = -0.02;
      const carGlowTop = carGlowBot.clone(); carGlowTop.position.y = 2.02;
      maglevCar.add(carBase, carBody, handRail, carCap, carGlowBot, carGlowTop);
      maglevCar.position.set(-1.55, 0.2, -5.35);
      scene.add(maglevCar);
    }
