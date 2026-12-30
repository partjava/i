'use strict';
    /**
     * =========================================================================
     * 3F 三层：未来感 AI 顶层全景舱与空中花园 (Dedicated AI Floor!)
     * =========================================================================
     */
    function buildFloor3AIPenthouse(g) {
      // 3F Slabs split around stairwell opening (x: 0.2..1.85, z: -5.0..-1.35)
      const slabs3F = [
        [-4.8, -0.6, 10.0, 11.4],   // Left wing (-9.8..+0.2)
        [5.825, -0.6, 7.95, 11.4],  // Right wing (+1.85..+9.8)
        [1.025, 1.875, 1.65, 6.45], // Front stairwell bridge (z: -1.35..+5.1)
        [1.025, -5.65, 1.65, 1.3]   // Rear stairwell rim (z: -6.3..-5.0)
      ];
      slabs3F.forEach(([sx, sz, sw, sd]) => {
        const s = new THREE.Mesh(new THREE.BoxGeometry(sw, 0.34, sd), MATS.aeroPearlSlab);
        s.position.set(sx, F3_Y - 0.17, sz);
        s.castShadow = true; s.receiveShadow = true;
        g.add(s);
      });
      addCoveStrip(g, 0, F3_Y - 0.17, 5.14, 19.4, 0.05, 0.06, '#38bdf8', 1.0, 2.7);
      addCoveStrip(g, 9.84, F3_Y - 0.17, -0.6, 0.06, 0.05, 11.3, '#38bdf8', 1.0, 2.7);

      // 2F -> 3F Floating Staircase (owned by 3F so 2F cutaway stays clean!)
      addFloatingStaircase(g, 1.0, F2_Y, -1.4, F3_Y - F2_Y, 11);

      // Polished Pearl-White Terrazzo Interior Floor (split cleanly around stairwell opening)
      const fIntL = new THREE.Mesh(new THREE.BoxGeometry(8.4, 0.06, 8.8), MATS.terrazzo3F);
      fIntL.position.set(-4.0, F3_Y + 0.03, -0.6); fIntL.receiveShadow = true;
      const fIntR = new THREE.Mesh(new THREE.BoxGeometry(5.15, 0.06, 8.8), MATS.terrazzo3F);
      fIntR.position.set(4.425, F3_Y + 0.03, -0.6); fIntR.receiveShadow = true;
      const fIntF = new THREE.Mesh(new THREE.BoxGeometry(1.65, 0.06, 5.15), MATS.terrazzo3F);
      fIntF.position.set(1.025, F3_Y + 0.03, 1.225); fIntF.receiveShadow = true;
      const waterBasin = new THREE.Mesh(new THREE.BoxGeometry(2.1, 0.08, 8.6), MATS.waterMirror);
      waterBasin.position.set(8.25, F3_Y + 0.05, -0.6);
      addCoveStrip(g, 8.25, F3_Y + 0.095, -0.6, 0.06, 0.015, 8.2, '#7dd3fc', 1.2, 2.8);
      // Floating travertine stepping pads across infinity water edge
      [-2.8, -1.2, 0.4, 2.0].forEach((wz) => {
        const pad = new THREE.Mesh(new RoundedBoxGeometry(0.95, 0.07, 0.72, 2, 0.02), MATS.travertine);
        pad.position.set(7.45, F3_Y + 0.08, wz);
        g.add(pad);
      });
      // Safety glass balustrades around 3F stairwell opening
      addGlassBalustrade(g, 0.18, F3_Y, -3.15, 3.6, true);
      addGlassBalustrade(g, 1.88, F3_Y, -3.15, 3.6, true);
      g.add(fIntL, fIntR, fIntF, waterBasin);

      // Poolside White & Teak Sun Loungers + Smart Refreshment Bar
      [-2.7, -0.5].forEach((lz) => {
        const lng = new THREE.Group();
        const frame = new THREE.Mesh(new RoundedBoxGeometry(0.76, 0.22, 1.95, 2, 0.04), MATS.aeroPearlSlab);
        frame.position.y = 0.16; frame.castShadow = true;
        const pad = new THREE.Mesh(new RoundedBoxGeometry(0.68, 0.08, 1.84, 2, 0.03), MATS.boucleCream);
        pad.position.y = 0.3;
        const head = new THREE.Mesh(new RoundedBoxGeometry(0.68, 0.08, 0.56, 2, 0.03), MATS.boucleCream);
        head.position.set(0, 0.44, -0.68); head.rotation.x = 0.42;
        lng.add(frame, pad, head);
        lng.position.set(6.45, F3_Y + 0.04, lz);
        g.add(lng);
      });
      const skyBar = new THREE.Mesh(new RoundedBoxGeometry(2.1, 0.96, 0.62, 2, 0.04), MATS.aeroPearlSlab);
      skyBar.position.set(5.7, F3_Y + 0.52, -3.7); skyBar.castShadow = true;
      const barTop = new THREE.Mesh(new RoundedBoxGeometry(2.16, 0.07, 0.68, 2, 0.02), MATS.marble);
      barTop.position.set(5.7, F3_Y + 1.02, -3.7);
      addCoveStrip(g, 5.7, F3_Y + 0.14, -3.38, 1.95, 0.028, 0.03, '#38bdf8', 0.65, 2.0);
      g.add(skyBar, barTop);

      // Cantilevered Left-Front Circular Drone VTOL Pad with 1024px Tactical Deck & Truss Bracing
      const padG = new THREE.Group();
      const padDeck = new THREE.Mesh(new THREE.CylinderGeometry(1.9, 1.62, 0.22, 32), MATS.aeroPearlSlab);
      const padSurface = new THREE.Mesh(
        new THREE.CircleGeometry(1.86, 36),
        new THREE.MeshStandardMaterial({ map: makeVTOLPadTexture(), roughness: 0.55, metalness: 0.35 })
      );
      padSurface.rotation.x = -Math.PI / 2; padSurface.position.y = 0.115;
      const padRing = new THREE.Mesh(new THREE.TorusGeometry(1.86, 0.032, 8, 40), MATS.plasmaCyan);
      padRing.rotation.x = Math.PI / 2; padRing.position.y = 0.12;
      // Structural diagonal titanium truss struts bracing pad back to 3F floor slab
      [[-0.85, -0.9], [0.85, -0.9]].forEach(([bx, bz]) => {
        const brace = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.075, 2.8, 8), MATS.brushedTitanium);
        brace.position.set(bx + 1.15, -0.92, bz + 0.15);
        brace.rotation.z = 0.72; brace.rotation.x = -0.18;
        padG.add(brace);
      });
      padG.add(padDeck, padSurface, padRing);
      padG.position.set(-9.7, F3_Y - 0.12, 3.6);
      g.add(padG);

      // Architectural Framing Walls (rear wall split around Mag-Lev elevator portal x: -2.35..-0.75)
      addArchWall(g, -5.375, F3_Y, -5.1, 6.05, 3.45, 0.28, MATS.concreteGrey);
      addArchWall(g, 3.225, F3_Y, -5.1, 7.95, 3.45, 0.28, MATS.concreteGrey);
      addArchWall(g, -1.55, F3_Y + 2.35, -5.1, 1.6, 1.1, 0.28, MATS.concreteGrey);
      addArchWall(g, -8.3, F3_Y, -2.1, 0.28, 3.45, 6.2, MATS.aeroPearlSlab);
      addGlassCurtainWall(g, 7.1, F3_Y, -0.6, 8.6, 3.4, true, 4);
      addGlassBalustrade(g, -0.6, F3_Y, 4.95, 19.2, false);
      addGlassBalustrade(g, 9.55, F3_Y, -0.6, 11.0, true);

      const rimFront = new THREE.Mesh(new RoundedBoxGeometry(16.2, 0.26, 0.56, 3, 0.05), MATS.aeroPearlSlab);
      rimFront.position.set(-0.6, F3_Y + 3.48, 3.8); rimFront.castShadow = true;
      const rimBack = new THREE.Mesh(new RoundedBoxGeometry(16.2, 0.28, 0.48, 2, 0.04), MATS.aeroPearlSlab);
      rimBack.position.set(-0.6, F3_Y + 3.48, -5.0);
      const rimLeft = new THREE.Mesh(new RoundedBoxGeometry(0.48, 0.28, 9.3, 2, 0.04), MATS.aeroPearlSlab);
      rimLeft.position.set(-8.4, F3_Y + 3.48, -0.6);
      const rimRight = rimLeft.clone(); rimRight.position.x = 7.2;
      g.add(architectural.roof);architectural.roof.add(rimFront,rimBack,rimLeft,rimRight);

      // Architectural Obsidian-Brass Data Monoliths on 3F Rear Wall (Admin-only Nav: 管理 /admin)
      const adminRackGroup = new THREE.Group();
      g.add(adminRackGroup);
      [-7.55, -3.35, 2.75, 4.05].forEach((rx) => {
        const rack = new THREE.Group();
        const cab = new THREE.Mesh(new RoundedBoxGeometry(1.06, 2.72, 0.56, 2, 0.03), MATS.darkAlum);
        cab.position.y = 1.38; cab.castShadow = true;
        const door = new THREE.Mesh(new THREE.BoxGeometry(0.92, 2.48, 0.03), MATS.smokedGlass);
        door.position.set(0, 1.38, 0.285);
        // Slim vertical brass fins & warm-gold crown cap aligning 3F with 1F/2F aesthetic
        const finL = new THREE.Mesh(new THREE.BoxGeometry(0.032, 2.66, 0.05), MATS.brushedBrass);
        finL.position.set(-0.48, 1.38, 0.282);
        const finR = finL.clone(); finR.position.x = 0.48;
        const crown = new THREE.Mesh(new THREE.BoxGeometry(1.08, 0.048, 0.58), MATS.brushedBrass);
        crown.position.y = 2.75;
        rack.add(cab, door, finL, finR, crown);
        for (let row = 0; row < 6; row++) {
          const ledCol = row % 3 === 0 ? '#d4ad72' : '#7dd3fc';
          const ledMat = new THREE.MeshStandardMaterial({ color: ledCol, emissive: ledCol, emissiveIntensity: 0.68, roughness: 0.2 });
          emissiveAccents.push({ mat: ledMat, day: 0.45, night: 0.78 });
          const led = new THREE.Mesh(new THREE.BoxGeometry(0.72, 0.016, 0.016), ledMat);
          led.position.set(0, 0.62 + row * 0.34, 0.27);
          rack.add(led);
        }
        rack.position.set(rx, F3_Y + 0.04, -4.68);
        adminRackGroup.add(rack);
      });
      registerRealNavObject('admin', g, adminRackGroup, new THREE.Vector3(1.3, 2.7, 0.9));
      const ribFrame = new THREE.Mesh(new RoundedBoxGeometry(3.0, 1.55, 0.08, 2, 0.02), MATS.darkAlum);
      ribFrame.position.set(-5.45, F3_Y + 1.92, -4.90);
      const ribScrMat = createScreenMaterial(makeKnowledgeWallTexture(), { day: 0.92, night: 0.96 });
      const ribScr = new THREE.Mesh(new THREE.PlaneGeometry(2.84, 1.40), ribScrMat);
      ribScr.position.set(-5.45, F3_Y + 1.92, -4.85);
      g.add(ribFrame, ribScr);

      // Panoramic Skylight Glass Canopy + 5 Sculpted Aero Ribs + Circular Oculus Dome above AI Reactor
      const skyCanopy = new THREE.Mesh(new THREE.BoxGeometry(10.6, 0.06, 8.7), MATS.archGlass);
      skyCanopy.position.set(-3.0, F3_Y + 3.50, -0.6);
      architectural.roof.add(skyCanopy);
      [-6.8, -4.7, -2.6, 2.0].forEach((bx) => {
        const rib = new THREE.Mesh(new RoundedBoxGeometry(0.24, 0.2, 8.85, 2, 0.03), MATS.aeroPearlSlab);
        rib.position.set(bx, F3_Y + 3.48, -0.6); rib.castShadow = true;
        architectural.roof.add(rib);
      });
      const ocCollar = new THREE.Mesh(new THREE.TorusGeometry(1.75, 0.12, 10, 48), MATS.brushedTitanium);
      ocCollar.rotation.x = Math.PI / 2; ocCollar.position.set(0.0, F3_Y + 3.53, -0.6);
      const ocDome = new THREE.Mesh(
        new THREE.SphereGeometry(1.72, 32, 12, 0, Math.PI * 2, 0, Math.PI * 0.5),
        MATS.smokedGlass
      );
      ocDome.scale.set(1, 0.24, 1);
      ocDome.position.set(0.0, F3_Y + 3.50, -0.6);
      const ocHalo = new THREE.Mesh(new THREE.TorusGeometry(1.66, 0.024, 8, 48), MATS.plasmaCyan);
      ocHalo.rotation.x = Math.PI / 2; ocHalo.position.set(0.0, F3_Y + 3.47, -0.6);
      architectural.roof.add(ocCollar, ocDome, ocHalo);

      // Solar Photovoltaic Glass Array Louvers with Titanium Busbars
      for (let i = 0; i < 6; i++) {
        const lx = 2.4 + i * 0.85;
        const louver = new THREE.Mesh(new THREE.BoxGeometry(0.68, 0.08, 8.5), MATS.solarGlass);
        louver.position.set(lx, F3_Y + 3.52, -0.6); louver.rotation.z = -0.14; louver.castShadow = true;
        const rail = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.14, 8.55), MATS.brushedTitanium);
        rail.position.set(lx - 0.34, F3_Y + 3.48, -0.6);
        architectural.roof.add(louver, rail);
      }

      // Rotating Phased-Array Sat-Com Dish & Aviation Beacon Spire on Roofline
      const mast = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.09, 2.25, 10), MATS.brushedTitanium);
      mast.position.set(-7.9, F3_Y + 4.72, -4.6);
      beaconLightMat = new THREE.MeshStandardMaterial({ color: '#fda4af', emissive: '#f43f5e', emissiveIntensity: 2.2 });
      const beacon = new THREE.Mesh(new THREE.SphereGeometry(0.11, 12, 10), beaconLightMat);
      beacon.position.set(-7.9, F3_Y + 5.9, -4.6);
      satDish = new THREE.Group();
      const dishBowl = new THREE.Mesh(new THREE.SphereGeometry(0.75, 18, 12, 0, Math.PI * 2, 0, 0.9), MATS.brushedTitanium);
      dishBowl.material.side = THREE.DoubleSide;
      dishBowl.rotation.x = Math.PI * 0.72;
      const dishTip = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.02, 0.65, 6), MATS.plasmaCyan);
      dishTip.position.set(0, 0.25, 0.35); dishTip.rotation.x = Math.PI / 3;
      satDish.add(dishBowl, dishTip);
      satDish.position.set(-6.5, F3_Y + 3.95, -4.85);
      architectural.roof.add(mast, beacon, satDish);

      // Futuristic Recessed Ice-Cyan & Warm-White Architectural Linear Ceiling Strips
      addCoveStrip(architectural.roof, -0.6, F3_Y + 3.3, -4.85, 14.8, 0.045, 0.06, '#38bdf8', 1.4, 3.2);
      addCoveStrip(architectural.roof, -0.6, F3_Y + 3.3, 3.68, 14.8, 0.045, 0.06, '#e0f2fe', 1.0, 2.4);
      addWarmLight(g, 0.0, F3_Y + 3.0, -0.4, '#bce8ff', 1.5, 4.2, 13);
      addWarmLight(g, 4.8, F3_Y + 2.9, 0.4, '#ffdfb3', 1.3, 3.6, 10);
      addWarmLight(g, -4.6, F3_Y + 2.9, -0.4, '#a5f3fc', 1.2, 3.4, 10);

      // Rooftop Sky Garden Linear Planters with Ornamental Grasses & Sculptural Trees (clear of walls!)
      const roofTree1 = createRealisticOliveTree(0.72);
      roofTree1.position.set(-9.55, F3_Y + 0.05, 1.85);
      const roofTree2 = createRealisticOliveTree(0.8);
      roofTree2.position.set(8.3, F3_Y + 0.05, -5.2);
      g.add(roofTree1, roofTree2);

      // Livable Curved Lounge Sofa on round oatmeal rug + accent pillows + glass tea set & warm lamp
      const lounge3F = new THREE.Group();
      const rug3F = new THREE.Mesh(new THREE.CylinderGeometry(2.55, 2.55, 0.03, 40), MATS.boucleCream);
      rug3F.position.set(4.5, F3_Y + 0.06, -0.3); rug3F.receiveShadow = true;
      lounge3F.add(rug3F);
      for (let i = 0; i < 5; i++) {
        const a = -0.6 + i * 0.3;
        const seg = new THREE.Mesh(new RoundedBoxGeometry(0.95, 0.42, 0.92, 3, 0.08), MATS.boucleCream);
        seg.position.set(4.5 + Math.cos(a) * 1.65, F3_Y + 0.26, -0.3 + Math.sin(a) * 1.65);
        seg.rotation.y = -a + Math.PI / 2; seg.castShadow = true;
        const bk = new THREE.Mesh(new RoundedBoxGeometry(0.95, 0.46, 0.24, 3, 0.07), MATS.boucleCream);
        bk.position.set(4.5 + Math.cos(a) * 2.02, F3_Y + 0.6, -0.3 + Math.sin(a) * 2.02);
        bk.rotation.y = -a + Math.PI / 2; bk.castShadow = true;
        lounge3F.add(seg, bk);
        if (i === 0 || i === 2 || i === 4) {
          const pil = new THREE.Mesh(
            new RoundedBoxGeometry(0.38, 0.28, 0.14, 3, 0.05),
            i === 2 ? MATS.slateFabric : MATS.terracottaLinen
          );
          pil.position.set(4.5 + Math.cos(a) * 1.72, F3_Y + 0.58, -0.3 + Math.sin(a) * 1.72);
          pil.rotation.y = -a + Math.PI / 2;
          lounge3F.add(pil);
        }
      }
      const t3F = new THREE.Mesh(new THREE.CylinderGeometry(0.82, 0.82, 0.06, 28), MATS.smokedGlass);
      t3F.position.set(4.5, F3_Y + 0.46, -0.3);
      const t3FBase = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.36, 0.4, 20), MATS.brushedTitanium);
      t3FBase.position.set(4.5, F3_Y + 0.23, -0.3);
      // Glass teapot, 2 teacups & low warm ambient lamp
      const teaPot = new THREE.Mesh(new THREE.SphereGeometry(0.11, 14, 12), MATS.smokedGlass);
      teaPot.scale.set(1, 0.82, 1); teaPot.position.set(4.36, F3_Y + 0.57, -0.36);
      const teaLid = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.045, 0.02, 12), MATS.brushedBrass);
      teaLid.position.set(4.36, F3_Y + 0.66, -0.36);
      [[4.6, -0.2], [4.5, -0.06]].forEach(([cx, cz]) => {
        const cup = new THREE.Mesh(new THREE.CylinderGeometry(0.042, 0.036, 0.06, 12), MATS.boucleCream);
        cup.position.set(cx, F3_Y + 0.52, cz);
        lounge3F.add(cup);
      });
      const tLamp = new THREE.Mesh(
        new THREE.CylinderGeometry(0.09, 0.11, 0.18, 16),
        new THREE.MeshStandardMaterial({ color: '#fff3d6', emissive: '#f5b951', emissiveIntensity: 0.95, roughness: 0.25 })
      );
      tLamp.position.set(4.68, F3_Y + 0.58, -0.52);
      emissiveAccents.push({ mat: tLamp.material, day: 0.4, night: 1.4 });
      lounge3F.add(t3F, t3FBase, teaPot, teaLid, tLamp);
      g.add(lounge3F);

      // (A) 3F CENTERPIECE — PRECISION QUANTUM NEURAL REACTOR & SEGMENTED BIOMIMETIC AI DRONE
      const aiHub = new THREE.Group();
      // Multi-tiered Machined Titanium Reactor Well with Cooling Louvers & Smoked Glass Deck
      const daisOuter = new THREE.Mesh(new THREE.CylinderGeometry(1.88, 2.04, 0.24, 48), MATS.aeroPearlSlab);
      daisOuter.position.y = 0.12; daisOuter.receiveShadow = true; daisOuter.castShadow = true;
      const daisBrassTrim = new THREE.Mesh(new THREE.TorusGeometry(2.01, 0.022, 10, 56), MATS.brushedBrass);
      daisBrassTrim.rotation.x = Math.PI / 2; daisBrassTrim.position.y = 0.06;
      aiHub.add(daisBrassTrim);
      const daisBevel = new THREE.Mesh(new THREE.CylinderGeometry(1.66, 1.84, 0.08, 48), MATS.brushedTitanium);
      daisBevel.position.y = 0.26;
      const daisGlass = new THREE.Mesh(new THREE.CylinderGeometry(1.48, 1.48, 0.04, 40), MATS.smokedGlass);
      daisGlass.position.y = 0.31;
      const cyanRingMat = new THREE.MeshStandardMaterial({ color: '#7dd3fc', emissive: '#0ea5e9', emissiveIntensity: 1.25, roughness: 0.15 });
      emissiveAccents.push({ mat: cyanRingMat, day: 0.65, night: 1.45 });
      const daisRing = new THREE.Mesh(new THREE.TorusGeometry(1.68, 0.022, 10, 56), cyanRingMat);
      daisRing.rotation.x = Math.PI / 2; daisRing.position.y = 0.3;
      // 12 radial cooling fins around reactor well
      for (let f = 0; f < 12; f++) {
        const fa = (f / 12) * Math.PI * 2;
        const fin = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.2, 0.32), MATS.brushedTitanium);
        fin.position.set(Math.cos(fa) * 1.84, 0.14, Math.sin(fa) * 1.84);
        fin.rotation.y = -fa + Math.PI / 2;
        aiHub.add(fin);
      }
      aiHub.add(daisOuter, daisBevel, daisGlass, daisRing);

      // Subtle Energy Field Cylinder + Machined Ceiling Projector Ring
      const beamCyl = new THREE.Mesh(
        new THREE.CylinderGeometry(0.76, 0.96, 3.18, 28, 1, true),
        new THREE.MeshBasicMaterial({ color: '#38bdf8', transparent: true, opacity: 0.055, side: THREE.DoubleSide, depthWrite: false })
      );
      beamCyl.position.y = 1.84;
      const ceilEmitter = new THREE.Mesh(new THREE.TorusGeometry(1.22, 0.06, 12, 48), MATS.brushedTitanium);
      ceilEmitter.rotation.x = Math.PI / 2; ceilEmitter.position.y = 3.38;
      const ceilGlow = new THREE.Mesh(new THREE.TorusGeometry(1.16, 0.02, 8, 48), cyanRingMat);
      ceilGlow.rotation.x = Math.PI / 2; ceilGlow.position.y = 3.33;
      aiHub.add(beamCyl);
      architectural.roof.add(ceilEmitter,ceilGlow);
      for(const m of [ceilGlow,ceilEmitter]){m.position.y+=F3_Y+.05;m.position.z=-.6}

      // High-Detail Quantum Core: Translucent Sapphire Glass Shell + 24 Synapse Micro-Nodes + 3 Thick Titanium Gimbal Rings
      const neuralCore = new THREE.Group();
      neuralCore.position.y = 1.62;
      const innerSphere = new THREE.Mesh(
        new THREE.IcosahedronGeometry(0.42, 3),
        new THREE.MeshPhysicalMaterial({
          color: '#0369a1', emissive: '#0284c7', emissiveIntensity: 0.65,
          roughness: 0.08, metalness: 0.15, transparent: true, opacity: 0.72, clearcoat: 1.0
        })
      );
      // Inner radiant neural spark lattice (visible through sapphire crystal — zero blown-out white blob!)
      const coreSpark = new THREE.Mesh(
        new THREE.OctahedronGeometry(0.18, 1),
        new THREE.MeshStandardMaterial({ color: '#e0f2fe', emissive: '#38bdf8', emissiveIntensity: 1.55 })
      );
      const synMat = new THREE.MeshStandardMaterial({ color: '#bae6fd', emissive: '#38bdf8', emissiveIntensity: 1.4 });
      const dots = new THREE.InstancedMesh(new THREE.SphereGeometry(.028,8,8), synMat, 20);
      neuralCore.add(dots);
      for (let i = 0; i < 20; i++) {
        const phi = Math.acos(1 - 2 * (i + 0.5) / 20);
        const theta = Math.PI * (1 + Math.sqrt(5)) * i;
        const p = new THREE.Vector3(Math.sin(phi) * Math.cos(theta) * 0.54, Math.cos(phi) * 0.54, Math.sin(phi) * Math.sin(theta) * 0.54);
        dots.setMatrixAt(i, new THREE.Matrix4().makeTranslation(p.x,p.y,p.z));
      }
      const outerCage = new THREE.Mesh(
        new THREE.IcosahedronGeometry(0.62, 1),
        new THREE.MeshBasicMaterial({ color: '#38bdf8', wireframe: true, transparent: true, opacity: 0.34 })
      );
      // Thick machined brushed-titanium gyroscope gimbals with sensor lugs
      function makeMachinedGimbal(radius, tube, mat, lugs = 4) {
        const gg = new THREE.Group();
        gg.add(new THREE.Mesh(new THREE.TorusGeometry(radius, tube, 12, 64), mat));
        for (let k = 0; k < lugs; k++) {
          const ka = (k / lugs) * Math.PI * 2;
          const lug = new THREE.Mesh(new RoundedBoxGeometry(0.1, tube * 2.8, tube * 2.6, 2, 0.015), MATS.darkAlum);
          lug.position.set(Math.cos(ka) * radius, Math.sin(ka) * radius, 0);
          lug.rotation.z = ka;
          gg.add(lug);
        }
        return gg;
      }
      const orbit1 = makeMachinedGimbal(0.88, 0.032, MATS.brushedTitanium, 4);
      orbit1.rotation.x = 1.05;
      const orbit2 = makeMachinedGimbal(1.06, 0.026, MATS.darkAlum, 6);
      orbit2.rotation.y = 0.85; orbit2.rotation.x = -0.58;
      const orbit3 = new THREE.Mesh(new THREE.TorusGeometry(1.22, 0.014, 8, 64), cyanRingMat);
      orbit3.rotation.x = 0.32; orbit3.rotation.z = 0.78;
      neuralCore.add(innerSphere, coreSpark, outerCage, orbit1, orbit2, orbit3);
      aiHub.add(neuralCore);

      // Curved Glass AI Terminal Console beside Dais
      const aiTerm = new THREE.Group();
      const termStand = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.16, 0.94, 16), MATS.brushedTitanium);
      termStand.position.y = 0.47;
      const termScrMat = createScreenMaterial(makeAICoreScreenTexture(), { day: 0.94, night: 0.98, transparent: true, opacity: 0.96 });
      const termScr = new THREE.Mesh(new THREE.BoxGeometry(1.42, 0.7, 0.036), termScrMat);
      termScr.position.set(0, 1.12, 0); termScr.rotation.x = -0.22;
      aiTerm.add(termStand, termScr);
      aiTerm.position.set(0, 0.16, 1.74);
      aiHub.add(aiTerm);

      // Precision Segmented Ceramic-Titanium AI Companion Bot (Optical Visor + Side Thruster Pods!)
      const aiBot = new THREE.Group();
      const botHead = new THREE.Mesh(new THREE.SphereGeometry(0.3, 28, 22), MATS.whiteArch);
      botHead.scale.set(1.02, 1.08, 0.96); botHead.castShadow = true;
      const botSeam = new THREE.Mesh(new THREE.TorusGeometry(0.302, 0.012, 8, 32), MATS.darkAlum);
      botSeam.rotation.x = Math.PI / 2; botSeam.position.y = -0.05;
      const botVisor = new THREE.Mesh(new RoundedBoxGeometry(0.42, 0.2, 0.18, 4, 0.08), MATS.charcoalCab);
      botVisor.position.set(0, 0.06, 0.22);
      // Recessed glowing OLED eyes + central micro optical camera ring
      const botEyeL = new THREE.Mesh(new THREE.BoxGeometry(0.085, 0.03, 0.02), MATS.plasmaCyan);
      botEyeL.position.set(-0.095, 0.06, 0.312);
      const botEyeR = botEyeL.clone(); botEyeR.position.x = 0.095;
      const botLens = new THREE.Mesh(new THREE.TorusGeometry(0.026, 0.008, 6, 16), MATS.brushedTitanium);
      botLens.position.set(0, 0.06, 0.312);
      // Articulated Twin Side Thruster Wing Pods
      [-0.4, 0.4].forEach((wx) => {
        const strut = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.045, 0.08), MATS.brushedTitanium);
        strut.position.set(wx * 0.78, -0.04, 0);
        const pod = new THREE.Mesh(new RoundedBoxGeometry(0.11, 0.28, 0.2, 3, 0.04), MATS.brushedTitanium);
        pod.position.set(wx, -0.06, 0); pod.castShadow = true;
        const nozzle = new THREE.Mesh(new THREE.TorusGeometry(0.055, 0.012, 6, 16), cyanRingMat);
        nozzle.rotation.x = Math.PI / 2; nozzle.position.set(wx, -0.2, 0);
        aiBot.add(strut, pod, nozzle);
      });
      const botHalo = new THREE.Mesh(new THREE.TorusGeometry(0.24, 0.014, 8, 32), cyanRingMat);
      botHalo.rotation.x = Math.PI / 2; botHalo.position.y = -0.34;
      aiBot.add(botHead, botSeam, botVisor, botEyeL, botEyeR, botLens, botHalo);
      aiBot.position.set(1.36, 1.46, 0.68);
      aiHub.add(aiBot);

      aiHub.position.set(0.0, F3_Y + 0.05, -0.6);
      g.add(aiHub);
      window.__mansionAiCore = { boostUntil: 0 };
      registerRealNavObject('ai', g, aiHub, new THREE.Vector3(3.8, 2.7, 3.8), new THREE.Vector3(), (t, h) => {
        const boost = performance.now() < (window.__mansionAiCore?.boostUntil || 0) ? 1.8 : 0;
        const speedMul = 1 + h * 1.2 + boost;
        innerSphere.rotation.y = t * 0.45 * speedMul;
        outerCage.rotation.y = -t * 0.32 * speedMul;
        outerCage.rotation.x = t * 0.22 * speedMul;
        orbit1.rotation.z = t * 0.65 * speedMul;
        orbit2.rotation.z = -t * 0.5 * speedMul;
        orbit3.rotation.y = t * 0.42 * speedMul;
        neuralCore.position.y = 1.58 + Math.sin(t * (2.0 + boost)) * (0.07 + boost * 0.03) + h * 0.16;
        aiBot.position.y = 1.42 + Math.sin(t * 2.8 + 1.0) * 0.1 + h * 0.18;
        aiBot.rotation.y = Math.sin(t * 1.1) * 0.35;
      });

      // (B) 3F LEFT WING — PRECISION HOLOGRAPHIC CONSTELLATION TABLE (图谱 /graph)
      const graphObj = new THREE.Group();
      const tblTop = new THREE.Mesh(new RoundedBoxGeometry(2.9, 0.08, 1.8, 3, 0.025), MATS.smokedGlass);
      tblTop.position.y = 0.88; tblTop.castShadow = true;
      const tblFrame = new THREE.Mesh(new RoundedBoxGeometry(2.8, 0.06, 1.7, 3, 0.02), MATS.brushedTitanium);
      tblFrame.position.y = 0.83;
      const tblBase = new THREE.Mesh(new RoundedBoxGeometry(1.68, 0.8, 0.88, 3, 0.045), MATS.aeroPearlSlab);
      tblBase.position.y = 0.42; tblBase.castShadow = true;
      // Central optical projector well & 4 corner laser emitter nozzles
      const wellRing = new THREE.Mesh(new THREE.TorusGeometry(0.46, 0.025, 8, 32), MATS.plasmaCyan);
      wellRing.rotation.x = Math.PI / 2; wellRing.position.y = 0.925;
      [[-1.18, -0.68], [1.18, -0.68], [-1.18, 0.68], [1.18, 0.68]].forEach(([ex, ez]) => {
        const em = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.055, 0.07, 10), MATS.brushedTitanium);
        em.position.set(ex, 0.94, ez);
        graphObj.add(em);
      });
      graphObj.add(tblTop, tblFrame, tblBase, wellRing);

      // Intricate Floating 3D Constellation Knowledge Hologram above Tabletop
      const holoGroup = new THREE.Group();
      holoGroup.position.y = 1.62;
      const nodePositions = [
        new THREE.Vector3(0, 0.15, 0),
        new THREE.Vector3(-0.85, 0.35, -0.35),
        new THREE.Vector3(0.85, 0.28, -0.38),
        new THREE.Vector3(-0.68, -0.22, 0.45),
        new THREE.Vector3(0.72, -0.18, 0.42),
        new THREE.Vector3(0.05, 0.52, -0.45),
        new THREE.Vector3(-0.12, -0.32, -0.42),
        new THREE.Vector3(0.18, 0.45, 0.48),
        new THREE.Vector3(-1.05, -0.05, 0.05),
        new THREE.Vector3(1.08, 0.06, 0.02)
      ];
      const edges = [[0,1],[0,2],[0,3],[0,4],[0,5],[0,6],[0,7],[1,5],[1,8],[2,5],[2,9],[3,6],[3,8],[4,7],[4,9],[5,7]];
      const lineCoords = [];
      edges.forEach(([a, b]) => {
        const pa = nodePositions[a], pb = nodePositions[b];
        lineCoords.push(pa.x, pa.y, pa.z, pb.x, pb.y, pb.z);
      });
      const lineGeo = new THREE.BufferGeometry();
      lineGeo.setAttribute('position', new THREE.Float32BufferAttribute(lineCoords, 3));
      holoGroup.add(new THREE.LineSegments(lineGeo, new THREE.LineBasicMaterial({ color: '#38bdf8', transparent: true, opacity: 0.78 })));

      // Animated data pulse packets flowing along hologram edges
      const pulseGeo = new THREE.SphereGeometry(0.036, 8, 8);
      const pulseMat = new THREE.MeshBasicMaterial({ color: '#e0f2fe' });
      edges.slice(0, 10).forEach(([a, b], idx) => {
        const pm = new THREE.Mesh(pulseGeo, pulseMat);
        holoGroup.add(pm);
        holoPulses.push({ mesh: pm, a: nodePositions[a], b: nodePositions[b], phase: idx * 0.23, speed: 0.45 + (idx % 3) * 0.18 });
      });

      nodePositions.forEach((p, idx) => {
        const rad = idx === 0 ? 0.14 : 0.072;
        const col = idx === 0 ? '#e5c38a' : idx % 3 === 0 ? '#38bdf8' : idx % 3 === 1 ? '#818cf8' : '#2dd4bf';
        const nodeMat = new THREE.MeshStandardMaterial({ color: col, emissive: col, emissiveIntensity: idx === 0 ? 0.72 : 0.58, roughness: 0.25 });
        emissiveAccents.push({ mat: nodeMat, day: 0.42, night: 0.68 });
        const node = new THREE.Mesh(
          new THREE.OctahedronGeometry(rad, 1),
          nodeMat
        );
        node.position.copy(p);
        holoGroup.add(node);
      });
      const holoRing = new THREE.Mesh(
        new THREE.TorusGeometry(1.12, 0.012, 8, 48),
        new THREE.MeshBasicMaterial({ color: '#38bdf8', transparent: true, opacity: 0.45 })
      );
      holoRing.rotation.x = Math.PI / 2; holoRing.position.y = -0.38;
      const holoGoldRing = new THREE.Mesh(
        new THREE.TorusGeometry(0.86, 0.014, 8, 48),
        MATS.brushedBrass
      );
      holoGoldRing.rotation.x = Math.PI / 2 + 0.34; holoGoldRing.position.y = 0.06;
      holoGroup.add(holoRing, holoGoldRing);
      graphObj.add(holoGroup);

      // Sculpted Pod Accent Chairs flanking the Knowledge Table
      [[-4.5, -2.18, 0], [-4.5, 1.18, Math.PI]].forEach(([cx, cz, ry]) => {
        const ch = new THREE.Group();
        const ped = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.28, 0.28, 18), MATS.brushedTitanium);
        ped.position.y = 0.14;
        const seat = new THREE.Mesh(new RoundedBoxGeometry(0.62, 0.14, 0.58, 3, 0.05), MATS.boucleCream);
        seat.position.y = 0.36; seat.castShadow = true;
        const back = new THREE.Mesh(new RoundedBoxGeometry(0.62, 0.4, 0.14, 3, 0.05), MATS.boucleCream);
        back.position.set(0, 0.58, -0.22); back.castShadow = true;
        ch.add(ped, seat, back);
        ch.position.set(cx, F3_Y + 0.04, cz); ch.rotation.y = ry;
        g.add(ch);
      });

      // Mode 0 extra star-ring orbital halo colored across 4 academic domains
      const domainColors = ['#38bdf8', '#a855f7', '#f43f5e', '#10b981'];
      for (let d = 0; d < 12; d++) {
        const ang = (d / 12) * Math.PI * 2;
        const ringR = d % 2 === 0 ? 1.12 : 0.86;
        const sNode = new THREE.Mesh(
          new THREE.SphereGeometry(0.042, 10, 10),
          new THREE.MeshStandardMaterial({ color: domainColors[d % 4], emissive: domainColors[d % 4], emissiveIntensity: 1.3 })
        );
        sNode.position.set(Math.cos(ang) * ringR, d % 2 === 0 ? -0.38 : 0.24, Math.sin(ang) * ringR);
        holoGroup.add(sNode);
      }

      // Mode 1: Live 3D Algorithm Manifold (16 animated sorting bars + 3-5-3 neural lattice)
      const algoHoloGroup = new THREE.Group();
      algoHoloGroup.position.y = 1.05;
      algoHoloGroup.visible = false;
      const algoBars = [];
      const barBaseH = [0.42, 0.78, 0.28, 0.94, 0.56, 0.36, 0.86, 0.62, 0.48, 0.98, 0.32, 0.72, 0.54, 0.82, 0.40, 0.66];
      barBaseH.forEach((bh, i) => {
        const col = i % 4 === 0 ? '#38bdf8' : i % 4 === 1 ? '#D4AD72' : i % 4 === 2 ? '#34d399' : '#818cf8';
        const bm = new THREE.Mesh(
          new THREE.BoxGeometry(0.085, 1.0, 0.12),
          new THREE.MeshStandardMaterial({ color: col, emissive: col, emissiveIntensity: 1.05, roughness: 0.2, transparent: true, opacity: 0.88 })
        );
        bm.position.set(-0.98 + i * 0.13, bh * 0.5, -0.18);
        bm.scale.y = bh;
        algoHoloGroup.add(bm);
        algoBars.push({ mesh: bm, base: bh, idx: i });
      });
      // Mini 3-5-3 neural network nodes hovering behind sorting bars
      const nnLayers = [[-0.65, 3], [0.0, 5], [0.65, 3]];
      const nnNodes = [];
      nnLayers.forEach(([lx, cnt], li) => {
        const layerPts = [];
        for (let k = 0; k < cnt; k++) {
          const ly = 0.62 + (k - (cnt - 1) / 2) * 0.18;
          const p = new THREE.Vector3(lx, ly, 0.42);
          layerPts.push(p);
          const nm = new THREE.Mesh(
            new THREE.SphereGeometry(0.036, 8, 8),
            new THREE.MeshStandardMaterial({ color: li === 1 ? '#D4AD72' : '#7dd3fc', emissive: li === 1 ? '#D4AD72' : '#38bdf8', emissiveIntensity: 1.4 })
          );
          nm.position.copy(p);
          algoHoloGroup.add(nm);
        }
        nnNodes.push(layerPts);
      });
      const nnLinePos = [];
      for (let li = 0; li < nnNodes.length - 1; li++) {
        nnNodes[li].forEach((a) => nnNodes[li + 1].forEach((b) => nnLinePos.push(a.x, a.y, a.z, b.x, b.y, b.z)));
      }
      const nnGeo = new THREE.BufferGeometry();
      nnGeo.setAttribute('position', new THREE.Float32BufferAttribute(nnLinePos, 3));
      algoHoloGroup.add(new THREE.LineSegments(nnGeo, new THREE.LineBasicMaterial({ color: '#7dd3fc', transparent: true, opacity: 0.45 })));
      graphObj.add(algoHoloGroup);

      let holoMode = 0;
      window.toggleFloor3HoloMode = function() {
        holoMode = holoMode === 0 ? 1 : 0;
        holoGroup.visible = holoMode === 0;
        algoHoloGroup.visible = holoMode === 1;
        if (typeof showToast === 'function') {
          showToast(holoMode === 0 ? '已切换：立体知识星环' : '已切换：算法排序与神经网络演示');
        }
      };

      graphObj.position.set(-4.5, F3_Y + 0.05, -0.5);
      g.add(graphObj);
      registerRealNavObject('graph', g, graphObj, new THREE.Vector3(3.0, 2.2, 2.0), new THREE.Vector3(), (t, h) => {
        if (holoGroup.visible) {
          holoGroup.rotation.y = t * (0.38 + h * 1.1);
          holoGroup.position.y = 1.62 + Math.sin(t * 1.9) * 0.06 + h * 0.15;
        }
        if (algoHoloGroup.visible) {
          algoHoloGroup.rotation.y = Math.sin(t * 0.45) * 0.25;
          algoBars.forEach(({ mesh, base, idx }) => {
            const val = Math.max(0.14, base + Math.sin(t * 2.8 + idx * 0.55) * 0.24);
            mesh.scale.y = val;
            mesh.position.y = val * 0.5;
          });
        }
      });
    }
