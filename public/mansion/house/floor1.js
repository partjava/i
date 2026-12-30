'use strict';
    /**
     * =========================================================================
     * 1F 一层：主玄关悬浮楼梯 + 阳光下沉大客厅 + 开放式大理石岛台厨餐区
     * =========================================================================
     */
    function buildFloor1(g) {
      // Architectural 1F Foundation Slab + Pearl-White Aerospace Fascia + Cyan Edge Strips
      const slab = new THREE.Mesh(new THREE.BoxGeometry(20.4, 0.3, 12.6), MATS.aeroPearlSlab);
      slab.position.set(0, -0.15, -0.2);
      slab.receiveShadow = true; slab.castShadow = true;
      g.add(slab);
      addCoveStrip(g, 0, -0.02, 6.12, 20.2, 0.04, 0.05, '#38bdf8', 0.65, 2.2);

      // Architectural Corner Aero-Fins framing exterior silhouette
      [[-10.22, -0.2], [10.22, -0.2]].forEach(([fx, fz]) => {
        const fin = new THREE.Mesh(new THREE.BoxGeometry(0.18, 3.68, 0.65), MATS.aeroPearlSlab);
        fin.position.set(fx, 1.84, 5.55); fin.castShadow = true;
        g.add(fin);
        addCoveStrip(g, fx + (fx < 0 ? -0.1 : 0.1), 1.84, 5.75, 0.05, 3.3, 0.06, '#ffb66c', 0.75, 2.1);
      });

      // Zone Flooring: Living Room (Warm Oak), Foyer (Carrara Marble), Kitchen/Dining (Light Oak)
      const fLiving = new THREE.Mesh(new THREE.BoxGeometry(7.9, 0.05, 11.8), MATS.oakFloor);
      fLiving.position.set(-6.0, 0.025, -0.2); fLiving.receiveShadow = true;
      const fFoyer = new THREE.Mesh(new THREE.BoxGeometry(4.2, 0.05, 11.8), MATS.marble);
      fFoyer.position.set(0.0, 0.025, -0.2); fFoyer.receiveShadow = true;
      const fKitchen = new THREE.Mesh(new THREE.BoxGeometry(7.9, 0.05, 11.8), MATS.oakFloor);
      fKitchen.position.set(6.0, 0.025, -0.2); fKitchen.receiveShadow = true;
      g.add(fLiving, fFoyer, fKitchen);

      // Exterior & Structural Architectural Walls
      addArchWall(g, 0, 0, -6.2, 20.4, 3.65, 0.32, MATS.whiteArch);         // Back structural spine
      // Left living room wall split around panoramic picture window + lit display niches
      addArchWall(g, -10.05, 0, -4.45, 0.32, 3.65, 3.5, MATS.whiteArch);
      addArchWall(g, -10.05, 0, 1.35, 0.32, 3.65, 1.3, MATS.whiteArch);
      addArchWall(g, -10.05, 0, -0.8, 0.32, 0.72, 3.8, MATS.whiteArch);
      addArchWall(g, -10.05, 2.95, -0.8, 0.32, 0.7, 3.8, MATS.whiteArch);
      addGlassCurtainWall(g, -10.05, 0.72, -0.8, 3.8, 2.23, true, 2);
      // Twin illuminated architectural display niches + framed ink landscape art on left living room wall
      [-4.9, -3.5].forEach((nz) => {
        const niche = new THREE.Mesh(new RoundedBoxGeometry(0.16, 1.65, 0.92, 2, 0.02), MATS.warmPlaster);
        niche.position.set(-9.84, 1.72, nz);
        addCoveStrip(g, -9.82, 2.48, nz, 0.06, 0.03, 0.82, '#ffdfb3', 0.65, 2.0);
        const shelf = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.04, 0.86), MATS.oakFloor);
        shelf.position.set(-9.82, 1.48, nz);
        const vase = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.11, 0.34, 12), MATS.travertine);
        vase.position.set(-9.8, 1.68, nz);
        g.add(niche, shelf, vase);
      });
      // New-Chinese ink misty mountain artwork in slim walnut frame
      const livArt = new THREE.Group();
      const artFrame = new THREE.Mesh(new RoundedBoxGeometry(0.06, 1.56, 1.18, 2, 0.015), MATS.walnutWood);
      const artCanvas = new THREE.Mesh(
        new THREE.PlaneGeometry(1.06, 1.44),
        new THREE.MeshStandardMaterial({ map: makeInkLandscapeArtTexture(0), roughness: 0.72, metalness: 0.02 })
      );
      artCanvas.rotation.y = Math.PI / 2; artCanvas.position.x = 0.034;
      livArt.add(artFrame, artCanvas);
      livArt.position.set(-9.85, 1.88, 1.38);
      g.add(livArt);
      addArchWall(g, 10.05, 0, -3.2, 0.32, 3.65, 6.0, MATS.concreteGrey);   // Right kitchen back armor wall
      addCoveStrip(g, 10.23, 1.9, -3.2, 0.04, 0.05, 5.8, '#38bdf8', 0.85, 2.3);
      addGlassCurtainWall(g, 10.05, 0, 2.8, 5.8, 3.6, true, 3);             // Right dining floor-to-ceiling glass
      addGlassCurtainWall(g, 6.2, 0, 5.75, 7.6, 3.6, false, 3);             // Front dining glass opening to patio
      addGlassCurtainWall(g, -6.2, 0, 5.75, 7.6, 3.6, false, 3);            // Front living glass wall

      // Sleek Front Cantilever Corner Support Columns
      [-9.95, 9.95].forEach((cx) => {
        const col = new THREE.Mesh(new RoundedBoxGeometry(0.32, 3.65, 0.32, 2, 0.04), MATS.aeroPearlSlab);
        col.position.set(cx, 1.825, 5.75); col.castShadow = true;
        g.add(col);
        addCoveStrip(g, cx, 1.825, 5.92, 0.04, 3.3, 0.04, '#ffb66c', 0.75, 2.1);
      });

      // Architectural Slate Column between Living & Foyer + Grand Biometric Pivot Glass Front Door
      addArchWall(g, -2.05, 0, 5.65, 0.55, 3.65, 0.55, MATS.concreteGrey);
      addArchWall(g, 2.15, 0, 5.65, 0.55, 3.65, 0.55, MATS.concreteGrey);
      addGlassCurtainWall(g, -1.35, 0, 5.75, 0.9, 3.55, false, 1);
      addGlassCurtainWall(g, 1.45, 0, 5.75, 0.9, 3.55, false, 1);
      // Cantilevered Entry Canopy with Welcome Warm LED
      const eCanopy = new THREE.Mesh(new RoundedBoxGeometry(4.6, 0.18, 1.7, 2, 0.03), MATS.aeroPearlSlab);
      eCanopy.position.set(0.05, 3.58, 6.28); eCanopy.castShadow = true;
      addCoveStrip(floor2Group, 0.05, 3.48, 6.65, 3.8, 0.03, 0.06, '#ffdfb3', 0.7, 2.4);
      floor2Group.add(eCanopy);
      // Smart Pivot Glass Door Leaf (pivoted gently open 0.38 rad)
      const doorPivot = new THREE.Group();
      doorPivot.position.set(-0.88, 0, 5.75);
      const dLeaf = new THREE.Mesh(new THREE.BoxGeometry(1.78, 3.42, 0.06), MATS.smokedGlass);
      dLeaf.position.set(0.89, 1.71, 0);
      const dFrameL = new THREE.Mesh(new THREE.BoxGeometry(0.08, 3.44, 0.09), MATS.brushedTitanium);
      dFrameL.position.set(0.04, 1.72, 0);
      const dFrameR = dFrameL.clone(); dFrameR.position.x = 1.74;
      const dTop = new THREE.Mesh(new THREE.BoxGeometry(1.78, 0.09, 0.09), MATS.brushedTitanium);
      dTop.position.set(0.89, 3.40, 0);
      const dBot = dTop.clone(); dBot.position.y = 0.05;
      const dHandle = new THREE.Mesh(new THREE.BoxGeometry(0.04, 1.35, 0.12), MATS.brushedBrass);
      dHandle.position.set(1.52, 1.35, 0.08);
      const dBio = new THREE.Mesh(new THREE.BoxGeometry(0.024, 0.65, 0.024), MATS.plasmaCyan);
      dBio.position.set(1.52, 1.35, 0.145);
      doorPivot.add(dLeaf, dFrameL, dFrameR, dTop, dBot, dHandle, dBio);
      doorPivot.rotation.y = 0.38;
      g.add(doorPivot);architectural.glazing.push(doorPivot,eCanopy);

      // Inlaid Circular Marble & Brass Foyer Medallion + Built-in Entry Bench
      const medOuter = new THREE.Mesh(new THREE.RingGeometry(1.15, 1.24, 48), MATS.brushedBrass);
      medOuter.rotation.x = -Math.PI / 2; medOuter.position.set(0.1, 0.054, 2.5);
      const medInner = new THREE.Mesh(new THREE.CircleGeometry(1.15, 48), MATS.travertine);
      medInner.rotation.x = -Math.PI / 2; medInner.position.set(0.1, 0.053, 2.5);
      g.add(medOuter, medInner);
      const entryBench = new THREE.Group();
      const ebBase = new THREE.Mesh(new RoundedBoxGeometry(1.32, 0.34, 0.48, 2, 0.03), MATS.oakFloor);
      ebBase.position.y = 0.22; ebBase.castShadow = true;
      const ebCush = new THREE.Mesh(new RoundedBoxGeometry(1.26, 0.1, 0.44, 2, 0.035), MATS.boucleCream);
      ebCush.position.y = 0.43;
      entryBench.add(ebBase, ebCush);
      entryBench.position.set(1.48, 0.03, -0.5); entryBench.rotation.y = -Math.PI / 2;
      g.add(entryBench);
      // Tall travertine foyer vase with slender dried branches
      const fVase = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.17, 0.72, 16), MATS.travertine);
      fVase.position.set(1.52, 0.4, -1.55); fVase.castShadow = true;
      g.add(fVase);
      [[0.08, 0.2], [-0.07, -0.18], [0.02, -0.1]].forEach(([rx, rz]) => {
        const branch = new THREE.Mesh(new THREE.CylinderGeometry(0.008, 0.014, 0.92, 6), MATS.walnutWood);
        branch.position.set(1.52 + rx * 0.6, 1.05, -1.55 + rz * 0.4);
        branch.rotation.set(rx * 1.4, 0, rz * 1.4);
        g.add(branch);
      });


      addWarmLight(g, -5.8, 3.25, -0.6, '#ffcf96', 0.9, 2.2, 12);
      addWarmLight(g, 0.2, 3.25, 1.5, '#dbeafe', 0.75, 1.8, 10);
      addWarmLight(g, 6.0, 3.25, -0.4, '#ffc882', 1.0, 2.4, 12);


      addCoveStrip(g, -6.0, 3.45, -5.95, 7.0, 0.04, 0.06, '#38bdf8', 0.55, 1.5);
      addCoveStrip(g, 6.0, 3.45, -5.95, 7.0, 0.04, 0.06, '#ffcf88', 0.65, 1.7);

      // (A) 1F MAIN FOYER — REAL NAV OBJECT: 玄关全息智控中枢 (首页 /home)
      const foyerConsole = new THREE.Group();
      const foyerPad = new THREE.Mesh(new THREE.RingGeometry(0.75, 0.92, 32), new THREE.MeshBasicMaterial({ color: '#38bdf8', transparent: true, opacity: 0.45, side: THREE.DoubleSide }));
      foyerPad.rotation.x = -Math.PI / 2; foyerPad.position.y = 0.06;
      const marbleSlab = new THREE.Mesh(new RoundedBoxGeometry(1.86, 0.11, 0.72, 3, 0.025), MATS.marble);
      marbleSlab.position.y = 0.92; marbleSlab.castShadow = true; marbleSlab.receiveShadow = true;
      const slabEdge = new THREE.Mesh(new THREE.BoxGeometry(1.88, 0.022, 0.74), MATS.plasmaCyan);
      slabEdge.position.y = 0.92;
      const legL = new THREE.Mesh(new RoundedBoxGeometry(0.11, 0.88, 0.54, 2, 0.02), MATS.brushedTitanium);
      legL.position.set(-0.74, 0.44, 0);
      const legR = legL.clone(); legR.position.x = 0.74;
      const panelStand = new THREE.Mesh(new RoundedBoxGeometry(0.72, 0.46, 0.055, 2, 0.018), MATS.darkAlum);
      panelStand.position.set(-0.34, 1.24, -0.02); panelStand.rotation.x = -0.25;
      const foyerScrMat = createScreenMaterial(makeFoyerHomePanelTexture(), { day: 0.94, night: 0.98 });
      const foyerScr = new THREE.Mesh(new THREE.PlaneGeometry(0.64, 0.39), foyerScrMat);
      foyerScr.position.z = 0.03;
      panelStand.add(foyerScr);

      // Hovering 3D Layered Architectural Citadel Hologram + Warm-Gold Accent Ring
      const miniHouseHolo = new THREE.Group();
      miniHouseHolo.position.set(0.42, 1.38, 0.0);
      const holoWireMat = new THREE.MeshBasicMaterial({ color: '#7dd3fc', wireframe: true, transparent: true, opacity: 0.68 });
      const holoSlabMat = new THREE.MeshBasicMaterial({ color: '#0ea5e9', transparent: true, opacity: 0.18 });
      [0, 0.16, 0.32].forEach((hy, idx) => {
        const w = 0.56 - idx * 0.06;
        const wire = new THREE.Mesh(new THREE.BoxGeometry(w, 0.12, 0.32), holoWireMat);
        wire.position.y = hy;
        const plate = new THREE.Mesh(new THREE.BoxGeometry(w + 0.02, 0.018, 0.34), holoSlabMat);
        plate.position.y = hy - 0.06;
        miniHouseHolo.add(wire, plate);
      });
      const miniPad = new THREE.Mesh(new THREE.TorusGeometry(0.065, 0.008, 6, 18), MATS.plasmaCyan);
      miniPad.rotation.x = Math.PI / 2; miniPad.position.set(-0.26, 0.28, 0.08);
      const miniRing = new THREE.Mesh(new THREE.TorusGeometry(0.38, 0.01, 6, 36), MATS.brushedBrass);
      miniRing.rotation.x = Math.PI / 2; miniRing.position.y = -0.14;
      miniHouseHolo.add(miniPad, miniRing);

      foyerConsole.add(foyerPad, marbleSlab, slabEdge, legL, legR, panelStand, miniHouseHolo);
      foyerConsole.position.set(0.1, 0, 2.5);
      g.add(foyerConsole);
      registerRealNavObject('hub', g, foyerConsole, new THREE.Vector3(2.2, 1.9, 1.3), new THREE.Vector3(), (t, h) => {
        miniHouseHolo.rotation.y = t * (0.55 + h * 1.4);
        miniHouseHolo.position.y = 1.38 + Math.sin(t * 2.4) * 0.03 + h * 0.08;
      });

      // -----------------------------------------------------------------------
      // (B) 1F SUNKEN LUXURY LIVING ROOM — REAL NAV OBJECT: 次世代游戏主机与 OLED 巨幕 (游戏 /game)
      // -----------------------------------------------------------------------
      // Large Rounded Woven Oatmeal Area Rug
      const rug = new THREE.Mesh(new RoundedBoxGeometry(6.2, 0.035, 5.8, 2, 0.015), MATS.boucleCream);
      rug.position.set(-6.0, 0.055, -0.2); rug.receiveShadow = true;
      g.add(rug);

      // Deep Modular Rounded L-Shaped Italian Bouclé Sectional Sofa
      const sofa = new THREE.Group();
      const baseLong = new THREE.Mesh(new RoundedBoxGeometry(4.45, 0.44, 1.16, 4, 0.09), MATS.boucleCream);
      baseLong.position.set(-5.8, 0.28, 1.9); baseLong.castShadow = true; baseLong.receiveShadow = true;
      const backLong = new THREE.Mesh(new RoundedBoxGeometry(4.45, 0.54, 0.3, 4, 0.08), MATS.boucleCream);
      backLong.position.set(-5.8, 0.66, 2.34); backLong.castShadow = true;
      const chaise = new THREE.Mesh(new RoundedBoxGeometry(1.26, 0.44, 2.38, 4, 0.09), MATS.boucleCream);
      chaise.position.set(-8.0, 0.28, 0.55); chaise.castShadow = true; chaise.receiveShadow = true;
      const backSide = new THREE.Mesh(new RoundedBoxGeometry(0.3, 0.54, 3.04, 4, 0.08), MATS.boucleCream);
      backSide.position.set(-8.52, 0.66, 0.9); backSide.castShadow = true;
      // Plush Accent Pillows
      [[-4.2, 0.66, 2.08, MATS.terracottaLinen, 0.14], [-6.8, 0.66, 2.08, MATS.slateFabric, -0.12], [-8.18, 0.66, 0.4, MATS.terracottaLinen, 0.1]].forEach(([px, py, pz, mat, rz]) => {
        const pil = new THREE.Mesh(new RoundedBoxGeometry(0.52, 0.42, 0.18, 3, 0.06), mat);
        pil.position.set(px, py, pz); pil.rotation.z = rz; pil.castShadow = true;
        sofa.add(pil);
      });
      // Soft folded terracotta/oatmeal cashmere throw blanket draped over chaise arm
      const throwTop = new THREE.Mesh(new RoundedBoxGeometry(0.76, 0.055, 0.68, 3, 0.022), MATS.terracottaLinen);
      throwTop.position.set(-8.02, 0.515, -0.35); throwTop.rotation.y = 0.14; throwTop.castShadow = true;
      const throwDrop = new THREE.Mesh(new RoundedBoxGeometry(0.74, 0.34, 0.06, 3, 0.022), MATS.terracottaLinen);
      throwDrop.position.set(-8.02, 0.34, -0.66); throwDrop.rotation.set(0.08, 0.14, 0);
      sofa.add(throwTop, throwDrop);
      sofa.add(baseLong, backLong, chaise, backSide);
      g.add(sofa);
      // Small travertine cylindrical side table & warm glass candle beside sofa
      const sideTbl = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.25, 0.46, 20), MATS.travertine);
      sideTbl.position.set(-3.28, 0.26, 1.88); sideTbl.castShadow = true;
      const candleJar = new THREE.Mesh(
        new THREE.CylinderGeometry(0.065, 0.065, 0.11, 14),
        new THREE.MeshStandardMaterial({ color: '#fde68a', emissive: '#f59e0b', emissiveIntensity: 0.95, transparent: true, opacity: 0.85, roughness: 0.25 })
      );
      candleJar.position.set(-3.28, 0.54, 1.88);
      emissiveAccents.push({ mat: candleJar.material, day: 0.4, night: 1.45 });
      g.add(sideTbl, candleJar);

      // Sculptural Chamfered Glass & Pearl-White Coffee Table + Dual Wireless Controllers + Tea Tray & Art Books
      const gameLoungeGroup = new THREE.Group(); g.add(gameLoungeGroup);
      const cTable = new THREE.Mesh(new RoundedBoxGeometry(2.38, 0.32, 1.4, 3, 0.05), MATS.aeroPearlSlab);
      cTable.position.set(-5.7, 0.24, -0.35); cTable.castShadow = true; cTable.receiveShadow = true;
      const cTableTop = new THREE.Mesh(new RoundedBoxGeometry(2.28, 0.035, 1.3, 2, 0.012), MATS.smokedGlass);
      cTableTop.position.set(-5.7, 0.42, -0.35);
      addCoveStrip(g, -5.7, 0.06, -0.35, 2.15, 0.025, 1.2, '#d4ad72', 0.35, 1.15);
      const tacOrb = new THREE.Mesh(
        new THREE.OctahedronGeometry(0.15, 1),
        new THREE.MeshBasicMaterial({ color: '#7dd3fc', wireframe: true, transparent: true, opacity: 0.65 })
      );
      tacOrb.position.set(-5.7, 0.72, -0.35);
      const tacHalo = new THREE.Mesh(new THREE.TorusGeometry(0.24, 0.01, 8, 32), MATS.brushedBrass);
      tacHalo.rotation.x = Math.PI / 2 + 0.28; tacHalo.position.set(-5.7, 0.72, -0.35);
      // Wooden tea tray + 2 ceramic cups + 2 staggered art books
      const tray = new THREE.Mesh(new RoundedBoxGeometry(0.56, 0.024, 0.38, 2, 0.01), MATS.walnutWood);
      tray.position.set(-6.18, 0.448, -0.68);
      [[-6.3, -0.68], [-6.05, -0.68]].forEach(([cx, cz]) => {
        const cup = new THREE.Mesh(new THREE.CylinderGeometry(0.052, 0.04, 0.08, 14), MATS.boucleCream);
        cup.position.set(cx, 0.495, cz);
        gameLoungeGroup.add(cup);
      });
      const bk1 = new THREE.Mesh(new RoundedBoxGeometry(0.36, 0.036, 0.26, 2, 0.006), MATS.charcoalCab);
      bk1.position.set(-5.12, 0.456, -0.72); bk1.rotation.y = 0.12;
      const bk2 = new THREE.Mesh(new RoundedBoxGeometry(0.32, 0.032, 0.22, 2, 0.006), MATS.warmPlaster);
      bk2.position.set(-5.12, 0.49, -0.72); bk2.rotation.y = -0.06;
      gameLoungeGroup.add(tray, bk1, bk2, tacHalo);
      // Two sculpted dual-grip wireless gamepads resting on coffee table
      [[-6.35, -0.18, 0.35], [-5.02, -0.28, -0.42]].forEach(([gx, gz, ry]) => {
        const pad = new THREE.Group();
        const body = new THREE.Mesh(new RoundedBoxGeometry(0.24, 0.04, 0.13, 2, 0.016), MATS.whiteArch);
        const gripL = new THREE.Mesh(new RoundedBoxGeometry(0.06, 0.038, 0.16, 2, 0.015), MATS.charcoalCab);
        gripL.position.set(-0.09, -0.005, 0.05); gripL.rotation.y = 0.28;
        const gripR = gripL.clone(); gripR.position.x = 0.09; gripR.rotation.y = -0.28;
        const led = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.012, 0.018), MATS.plasmaCyan);
        led.position.set(0, 0.022, -0.05);
        pad.add(body, gripL, gripR, led);
        pad.position.set(gx, 0.46, gz); pad.rotation.y = ry;
        gameLoungeGroup.add(pad);
      });
      gameLoungeGroup.add(cTable, cTableTop, tacOrb);
      registerRealNavObject('game', g, gameLoungeGroup, new THREE.Vector3(2.8, 1.1, 1.8), new THREE.Vector3(), (t, h) => {
        tacOrb.rotation.y = t * (0.7 + h * 1.5);
        tacHalo.rotation.z = -t * (0.55 + h * 1.2);
        tacOrb.position.y = 0.72 + Math.sin(t * 2.2) * 0.04 + h * 0.14;
        tacHalo.position.y = tacOrb.position.y;
      });

      // Warm Arching Metallic Designer Floor Lamp
      const lampG = new THREE.Group();
      const lBase = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.3, 0.12, 18), MATS.marble);
      lBase.position.y = 0.06;
      const lArc = new THREE.CatmullRomCurve3([
        new THREE.Vector3(0, 0.1, 0), new THREE.Vector3(0, 2.25, 0), new THREE.Vector3(0.95, 2.45, -0.55)
      ]);
      const lStem = new THREE.Mesh(new THREE.TubeGeometry(lArc, 18, 0.025, 8, false), MATS.brushedBrass);
      const lShadeMat = new THREE.MeshStandardMaterial({ color: '#fff4df', emissive: '#ffcf86', emissiveIntensity: 1.0, roughness: 0.3 });
      emissiveAccents.push({ mat: lShadeMat, day: 0.85, night: 2.5 });
      const lGlobe = new THREE.Mesh(new THREE.SphereGeometry(0.22, 16, 14), lShadeMat);
      lGlobe.position.set(0.95, 2.3, -0.55);
      lampG.add(lBase, lStem, lGlobe);
      lampG.position.set(-9.1, 0.05, 2.1);
      g.add(lampG);

      // Indoor Sculptural Potted Ficus
      const livPot = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.26, 0.55, 16), MATS.travertine);
      livPot.position.set(-9.1, 0.3, -4.7);
      const livTree = createRealisticOliveTree(0.92);
      livTree.position.set(-9.1, 0.5, -4.7);
      g.add(livPot, livTree);

      // Fluted Oak Acoustic Media Wall + Backlight Halo + 85" Quantum OLED + Speaker Towers (Nav: 游戏 /game)
      const mediaWall = new THREE.Mesh(new THREE.BoxGeometry(5.4, 3.45, 0.18), MATS.flutedWalnut);
      mediaWall.position.set(-6.0, 1.72, -5.94); mediaWall.receiveShadow = true;
      g.add(mediaWall);
      addCoveStrip(g, -8.62, 1.72, -5.82, 0.05, 3.2, 0.05, '#818cf8', 0.9, 2.8);
      addCoveStrip(g, -3.38, 1.72, -5.82, 0.05, 3.2, 0.05, '#38bdf8', 0.9, 2.8);

      const gameSetup = new THREE.Group();
      const credenza = new THREE.Mesh(new RoundedBoxGeometry(4.65, 0.42, 0.74, 3, 0.045), MATS.aeroPearlSlab);
      credenza.position.set(-6.0, 0.38, -5.42); credenza.castShadow = true; credenza.receiveShadow = true;
      // Recessed Linear Amber Bio-Flame Glass Fireplace inside media credenza
      const fpSlot = new THREE.Mesh(new THREE.BoxGeometry(1.75, 0.16, 0.08), MATS.charcoalCab);
      fpSlot.position.set(-6.0, 0.42, -5.06);
      const fpFlameMat = new THREE.MeshStandardMaterial({ color: '#fef3c7', emissive: '#f97316', emissiveIntensity: 1.5, roughness: 0.12 });
      emissiveAccents.push({ mat: fpFlameMat, day: 0.9, night: 2.5 });
      const fpFlame = new THREE.Mesh(new THREE.BoxGeometry(1.48, 0.075, 0.04), fpFlameMat);
      fpFlame.position.set(-6.0, 0.42, -5.025);
      gameSetup.add(fpSlot, fpFlame);
      addCoveStrip(gameSetup, -6.0, 0.16, -5.06, 4.4, 0.028, 0.04, '#6366f1', 0.65, 2.0);
      const tvBezel = new THREE.Mesh(new RoundedBoxGeometry(3.68, 2.1, 0.065, 2, 0.02), MATS.darkAlum);
      tvBezel.position.set(-6.0, 2.0, -5.8); tvBezel.castShadow = true;
      const tvScrMat = createScreenMaterial(makeHomeHeroScreenTexture(), { day: 0.94, night: 0.98, roughness: 0.72, metalness: 0.0 });
      const tvScr = new THREE.Mesh(new THREE.PlaneGeometry(3.52, 1.96), tvScrMat);
      tvScr.position.z = 0.036;
      tvBezel.add(tvScr);

      // Twin Audiophile Floorstanding Speaker Towers with Brushed Silver/Brass Woofer Cones
      [-8.18, -3.82].forEach((sx) => {
        const spk = new THREE.Mesh(new RoundedBoxGeometry(0.32, 1.92, 0.34, 3, 0.04), MATS.brushedTitanium);
        spk.position.set(sx, 0.98, -5.42); spk.castShadow = true;
        const sStrip = new THREE.Mesh(new THREE.BoxGeometry(0.025, 1.68, 0.025), MATS.plasmaCyan);
        sStrip.position.set(sx + (sx < -6 ? 0.16 : -0.16), 0.98, -5.25);
        [0.52, 0.96, 1.4].forEach((wy, idx) => {
          const rim = new THREE.Mesh(new THREE.TorusGeometry(idx === 2 ? 0.065 : 0.095, 0.014, 8, 20), MATS.brushedTitanium);
          rim.position.set(sx, wy, -5.245);
          const cone = new THREE.Mesh(new THREE.ConeGeometry(idx === 2 ? 0.06 : 0.09, 0.05, 18), idx === 1 ? MATS.brushedBrass : MATS.charcoalCab);
          cone.rotation.x = -Math.PI / 2; cone.position.set(sx, wy, -5.27);
          gameSetup.add(rim, cone);
        });
        gameSetup.add(spk, sStrip);
      });

      const soundbar = new THREE.Mesh(new THREE.BoxGeometry(1.9, 0.1, 0.14), MATS.darkAlum);
      soundbar.position.set(-6.0, 0.65, -5.35);
      const consoleUnit = new THREE.Group();
      const cCore = new THREE.Mesh(new THREE.BoxGeometry(0.2, 0.58, 0.38), MATS.smokedGlass);
      const cWingL = new THREE.Mesh(new THREE.BoxGeometry(0.035, 0.62, 0.41), MATS.brushedTitanium);
      cWingL.position.x = -0.11;
      const cWingR = cWingL.clone(); cWingR.position.x = 0.11;
      const cLedMat = new THREE.MeshStandardMaterial({ color: '#818cf8', emissive: '#6366f1', emissiveIntensity: 2.4 });
      const cLed = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.44, 0.04), cLedMat);
      cLed.position.z = 0.185;
      consoleUnit.add(cCore, cWingL, cWingR, cLed);
      consoleUnit.position.set(-4.55, 0.88, -5.36); consoleUnit.rotation.y = -0.22;
      gameSetup.add(credenza, tvBezel, soundbar, consoleUnit);
      g.add(gameSetup);
      registerRealNavObject('home', g, gameSetup, new THREE.Vector3(4.6, 2.7, 1.6), new THREE.Vector3(0, 0.0, 0.0), (t, h) => {
        fpFlame.scale.y = 0.95 + Math.sin(t * 6.0) * 0.08 + h * 0.12;
      });

      // -----------------------------------------------------------------------
      // (C) 1F OPEN KITCHEN & DESIGNER DINING + SMART DATA GLASS WALL (数据 /data)
      // -----------------------------------------------------------------------
      // Back Pearl-White Cabinetry + Illuminated Glass Wine & Hydroponic Bio-Cabinet
      const cabBack = new THREE.Mesh(new RoundedBoxGeometry(5.1, 3.2, 0.72, 2, 0.03), MATS.whiteArch);
      cabBack.position.set(5.4, 1.62, -5.65); cabBack.castShadow = true;
      const cabCounter = new THREE.Mesh(new RoundedBoxGeometry(3.6, 0.88, 0.78, 2, 0.03), MATS.marble);
      cabCounter.position.set(4.8, 0.46, -5.62);
      const fridge = new THREE.Mesh(new RoundedBoxGeometry(1.55, 2.85, 0.82, 2, 0.035), MATS.brushedTitanium);
      fridge.position.set(8.85, 1.45, -5.58); fridge.castShadow = true;
      const fridgeSeam = new THREE.Mesh(new THREE.BoxGeometry(0.03, 2.85, 0.84), MATS.darkAlum);
      fridgeSeam.position.set(8.85, 1.45, -5.58);
      // Built-in lit smoked-glass wine/bio display showcase next to fridge
      const wineGlass = new THREE.Mesh(new THREE.BoxGeometry(1.2, 2.1, 0.04), MATS.smokedGlass);
      wineGlass.position.set(7.35, 1.85, -5.26);
      [1.2, 1.75, 2.3].forEach((sy, sIdx) => {
        addCoveStrip(g, 7.35, sy, -5.32, 1.12, 0.024, 0.25, sIdx === 1 ? '#7dd3fc' : '#ffcf88', 0.5, 1.35);
        for (let b = 0; b < 4; b++) {
          const item = new THREE.Mesh(
            new THREE.CylinderGeometry(0.042, 0.045, 0.28, 10),
            sIdx === 1 ? MATS.foliageOlive : MATS.brushedBrass
          );
          item.position.set(6.95 + b * 0.26, sy + 0.16, -5.42);
          g.add(item);
        }
      });
      g.add(cabBack, cabCounter, fridge, fridgeSeam, wineGlass);
      addCoveStrip(g, 4.9, 1.52, -5.26, 3.4, 0.03, 0.03, '#ffe0b3', 1.2, 2.8);

      // Large Waterfall Island (White Carrara Marble Top + Pearl-White Base + Underglow)
      const island = new THREE.Mesh(new THREE.BoxGeometry(4.2, 0.9, 1.38), MATS.aeroPearlSlab);
      island.position.set(5.9, 0.48, -2.55); island.castShadow = true; island.receiveShadow = true;
      const islandTop = new THREE.Mesh(new THREE.BoxGeometry(4.26, 0.07, 1.44), MATS.marble);
      islandTop.position.set(5.9, 0.955, -2.55); islandTop.receiveShadow = true;
      addCoveStrip(g, 5.9, 0.05, -2.55, 4.0, 0.03, 1.2, '#38bdf8', 0.55, 1.85);
      [6.45, 7.05].forEach((ix) => {
        const ring = new THREE.Mesh(new THREE.TorusGeometry(0.18, 0.015, 6, 20), MATS.plasmaCyan);
        ring.rotation.x = Math.PI / 2; ring.position.set(ix, 1.0, -2.55);
        g.add(ring);
      });
      const sinkBasin = new THREE.Mesh(new THREE.BoxGeometry(0.86, 0.05, 0.56), MATS.charcoalCab);
      sinkBasin.position.set(5.1, 0.98, -2.55);
      const faucet = new THREE.Mesh(new THREE.TorusGeometry(0.14, 0.02, 8, 16, Math.PI), MATS.brushedTitanium);
      faucet.position.set(5.1, 1.25, -2.8);
      const pendantBar = new THREE.Mesh(new THREE.BoxGeometry(2.9, 0.06, 0.08), MATS.brushedTitanium);
      pendantBar.position.set(5.9, 2.65, -2.55);
      addCoveStrip(floor2Group, 5.9, 2.61, -2.55, 2.75, 0.025, 0.05, '#ffe0ad', 1.5, 3.0);
      // Floating Dual Orbital Halo Ring with Brushed-Silver Canopy & Suspension Cables
      const dCanopy = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.32, 0.06, 20), MATS.brushedTitanium);
      dCanopy.position.set(6.5, 3.48, 2.35);
      const cableMat = new THREE.MeshBasicMaterial({ color: '#94a3b8' });
      [0, (Math.PI * 2) / 3, (Math.PI * 4) / 3].forEach((a) => {
        const cab = new THREE.Mesh(new THREE.CylinderGeometry(0.008, 0.008, 0.92, 6), cableMat);
        cab.position.set(6.5 + Math.cos(a) * 0.22, 3.02, 2.35 + Math.sin(a) * 0.22);
        floor2Group.add(cab);
      });
      // Warm Champagne-Gold & Alabaster Dual Halo Chandelier over Dining Table
      const dHalo1Mat = new THREE.MeshStandardMaterial({ color: '#f6d399', emissive: '#e8b86d', emissiveIntensity: 0.95, roughness: 0.25 });
      const dHalo2Mat = new THREE.MeshStandardMaterial({ color: '#fff8eb', emissive: '#f5d59c', emissiveIntensity: 1.05, roughness: 0.28 });
      emissiveAccents.push({ mat: dHalo1Mat, day: 0.6, night: 1.35 }, { mat: dHalo2Mat, day: 0.65, night: 1.45 });
      const dHalo1 = new THREE.Mesh(new THREE.TorusGeometry(0.88, 0.024, 10, 40), dHalo1Mat);
      dHalo1.rotation.x = Math.PI / 2 + 0.12; dHalo1.position.set(6.5, 2.55, 2.35);
      const dHalo2 = new THREE.Mesh(new THREE.TorusGeometry(0.56, 0.022, 10, 36), dHalo2Mat);
      dHalo2.rotation.x = Math.PI / 2 - 0.15; dHalo2.position.set(6.5, 2.68, 2.35);
      // Kitchen Countertop Lifestyle Details (Espresso Machine, Smart Recipe Tablet, Fruit Bowl)
      const espMachine = new THREE.Group();
      const espBody = new THREE.Mesh(new RoundedBoxGeometry(0.38, 0.42, 0.34, 2, 0.03), MATS.brushedTitanium);
      const espHead = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.12, 0.18), MATS.darkAlum);
      espHead.position.set(0, 0.08, 0.16);
      const cup = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.032, 0.07, 10), MATS.whiteArch);
      cup.position.set(0, -0.14, 0.18);
      espMachine.add(espBody, espHead, cup);
      espMachine.position.set(4.15, 1.12, -5.52);
      const recTablet = new THREE.Mesh(new RoundedBoxGeometry(0.28, 0.18, 0.02, 2, 0.008), MATS.plasmaCyan);
      recTablet.position.set(5.45, 1.1, -2.92); recTablet.rotation.x = -0.35;
      const fruitBowl = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.12, 0.1, 16), MATS.travertine);
      fruitBowl.position.set(4.4, 1.04, -2.42);
      [['#ef4444', -0.06, 0.03], ['#f59e0b', 0.06, -0.02], ['#84cc16', 0.0, 0.05]].forEach(([fc, fx, fz]) => {
        const fr = new THREE.Mesh(new THREE.SphereGeometry(0.055, 10, 8), new THREE.MeshStandardMaterial({ color: fc, roughness: 0.45 }));
        fr.position.set(4.4 + fx, 1.12, -2.42 + fz);
        g.add(fr);
      });
      // Circular woven rug under dining table
      const dRug = new THREE.Mesh(new THREE.CylinderGeometry(2.35, 2.35, 0.028, 40), MATS.boucleCream);
      dRug.position.set(6.5, 0.048, 2.35); dRug.receiveShadow = true;
      g.add(island, islandTop, sinkBasin, faucet, espMachine, recTablet, fruitBowl, dRug);
      floor2Group.add(pendantBar,dCanopy,dHalo1,dHalo2);
      for(const x of [4.8,7])block(floor2Group,MATS.darkAlum,x,3.09,-2.55,.018,.86,.018);

      [4.7, 5.9, 7.1].forEach((sx) => {
        const stool = new THREE.Group();
        const seat = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.22, 0.08, 16), MATS.terracottaLinen);
        seat.position.y = 0.7; seat.castShadow = true;
        const back = new THREE.Mesh(new RoundedBoxGeometry(0.36, 0.18, 0.07, 2, 0.025), MATS.terracottaLinen);
        back.position.set(0, 0.84, 0.19); back.rotation.x = 0.16;
        const footRing = new THREE.Mesh(new THREE.TorusGeometry(0.16, 0.012, 6, 18), MATS.brushedBrass);
        footRing.rotation.x = Math.PI / 2; footRing.position.y = 0.26;
        const stem = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, 0.68, 8), MATS.brushedTitanium);
        stem.position.y = 0.34;
        const base = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.22, 0.03, 14), MATS.brushedTitanium);
        base.position.y = 0.02;
        stool.add(seat, back, footRing, stem, base);
        stool.position.set(sx, 0.03, -1.55);
        g.add(stool);
      });

      // Designer Round Oak Dining Table with 6 Sculpted Chairs overlooking Patio
      const dTableTop = new THREE.Mesh(new THREE.CylinderGeometry(1.32, 1.32, 0.08, 32), MATS.walnutWood);
      dTableTop.position.set(6.5, 0.82, 2.35); dTableTop.castShadow = true; dTableTop.receiveShadow = true;
      const dTablePed = new THREE.Mesh(new THREE.CylinderGeometry(0.26, 0.42, 0.78, 18), MATS.darkAlum);
      dTablePed.position.set(6.5, 0.41, 2.35); dTablePed.castShadow = true;
      // Sculpted ceramic wide vase with foliage twigs
      const vaseBody = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.2, 0.28, 18), MATS.boucleCream);
      vaseBody.position.set(6.5, 0.99, 2.35);
      const vaseNeck = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.14, 0.12, 16), MATS.boucleCream);
      vaseNeck.position.set(6.5, 1.18, 2.35);
      g.add(dTableTop, dTablePed, vaseBody, vaseNeck);
      [[0.12, 0.08], [-0.1, 0.1], [0.02, -0.12]].forEach(([dx, dz]) => {
        const stem = new THREE.Mesh(new THREE.CylinderGeometry(0.008, 0.012, 0.56, 6), MATS.walnutWood);
        stem.position.set(6.5 + dx * 0.5, 1.42, 2.35 + dz * 0.5);
        stem.rotation.set(dz * 1.4, 0, -dx * 1.4);
        const leafCluster = new THREE.Mesh(new THREE.DodecahedronGeometry(0.09, 0), MATS.foliageOlive);
        leafCluster.scale.set(1.2, 0.7, 1.0);
        leafCluster.position.set(6.5 + dx * 1.3, 1.66, 2.35 + dz * 1.3);
        g.add(stem, leafCluster);
      });

      for (let i = 0; i < 6; i++) {
        const a = (i / 6) * Math.PI * 2 + 0.3;
        // Ceramic dinner plate & slim brass cutlery along table edge
        const plate = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.14, 0.018, 20), MATS.boucleCream);
        plate.position.set(6.5 + Math.cos(a) * 0.92, 0.87, 2.35 + Math.sin(a) * 0.92);
        const fork = new THREE.Mesh(new THREE.BoxGeometry(0.016, 0.008, 0.2), MATS.brushedBrass);
        fork.position.set(6.5 + Math.cos(a + 0.21) * 0.92, 0.87, 2.35 + Math.sin(a + 0.21) * 0.92);
        fork.rotation.y = -a - Math.PI / 2;
        g.add(plate, fork);

        const ch = new THREE.Group();
        const seat = new THREE.Mesh(new RoundedBoxGeometry(0.54, 0.09, 0.52, 3, 0.03), MATS.boucleCream);
        seat.position.y = 0.48; seat.castShadow = true;
        const back = new THREE.Mesh(new RoundedBoxGeometry(0.52, 0.42, 0.075, 3, 0.025), MATS.walnutWood);
        back.position.set(0, 0.72, -0.22); back.castShadow = true;
        [[-0.2, -0.2], [0.2, -0.2], [-0.2, 0.2], [0.2, 0.2]].forEach(([lx, lz]) => {
          const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.015, 0.46, 6), MATS.darkAlum);
          leg.position.set(lx, 0.23, lz);
          ch.add(leg);
        });
        ch.add(seat, back);
        ch.position.set(6.5 + Math.cos(a) * 1.62, 0.03, 2.35 + Math.sin(a) * 1.62);
        ch.rotation.y = -a - Math.PI / 2;
        g.add(ch);
      }

      // REAL NAV OBJECT: Slim-Bezel Smart Learning Calendar Display (记录 /profile)
      const dataWall = new THREE.Group();
      const frame = new THREE.Mesh(new RoundedBoxGeometry(0.11, 2.02, 2.62, 2, 0.025), MATS.darkAlum);
      frame.position.set(2.35, 1.75, 1.35); frame.castShadow = true;
      const dataBezelTrim = new THREE.Mesh(new THREE.BoxGeometry(0.12, 2.04, 2.64), MATS.brushedTitanium);
      dataBezelTrim.position.set(2.35, 1.75, 1.35);
      dataBezelTrim.scale.set(0.5, 0.995, 0.995);
      const dataScrMat = createScreenMaterial(makeSmartDataGlassTexture(), { day: 0.92, night: 0.96, roughness: 0.65, metalness: 0.0 });
      const dataScrR = new THREE.Mesh(new THREE.PlaneGeometry(2.45, 1.85), dataScrMat);
      dataScrR.rotation.y = Math.PI / 2; dataScrR.position.set(2.412, 1.75, 1.35);
      const dataScrL = new THREE.Mesh(new THREE.PlaneGeometry(2.45, 1.85), dataScrMat);
      dataScrL.rotation.y = -Math.PI / 2; dataScrL.position.set(2.288, 1.75, 1.35);
      dataWall.add(frame, dataBezelTrim, dataScrR, dataScrL);
      g.add(dataWall);
      registerRealNavObject('data', g, dataWall, new THREE.Vector3(0.9, 2.5, 2.8));
    }
