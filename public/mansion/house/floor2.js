'use strict';
    /**
     * =========================================================================
     * 2F 二层：暖木主卧套房 + 胡桃木极客书房 + 景观木露台与智能体能区
     * =========================================================================
     */
    function buildFloor2(g) {
      // Cantilevered Pearl-White 2F Slabs including rear stairwell/elevator landing
      const slabs2F = [
        [-5.7, -0.2, 8.9, 12.6],  // Left wing (Study + Terrace)
        [6.1, -0.2, 8.4, 12.6],   // Right wing (Master Suite + Balcony)
        [0.4, 2.6, 3.6, 7.0],     // Central 2F bridge landing
        [0.32, -5.25, 3.25, 2.1]  // Rear stairwell & mag-lev elevator landing
      ];
      slabs2F.forEach(([sx, sz, sw, sd]) => {
        const s = new THREE.Mesh(new THREE.BoxGeometry(sw, 0.34, sd), MATS.aeroPearlSlab);
        s.position.set(sx, F2_Y - 0.17, sz);
        s.castShadow = true; s.receiveShadow = true;
        g.add(s);
      });
      addCoveStrip(g, -0.1, F2_Y - 0.17, 6.12, 20.1, 0.05, 0.06, '#38bdf8', 0.9, 2.4);
      addCoveStrip(g, 10.32, F2_Y - 0.17, -0.2, 0.06, 0.05, 12.5, '#38bdf8', 0.9, 2.4);

      // Floor Surfaces (including marble bridge & elevator landing!)
      const fMaster = new THREE.Mesh(new THREE.BoxGeometry(8.0, 0.05, 10.6), MATS.oakFloor);
      fMaster.position.set(6.0, F2_Y + 0.025, -0.9); fMaster.receiveShadow = true;
      const fStudy = new THREE.Mesh(new THREE.BoxGeometry(8.5, 0.05, 6.8), MATS.oakFloor);
      fStudy.position.set(-5.7, F2_Y + 0.025, -2.7); fStudy.receiveShadow = true;
      const fBridge2F = new THREE.Mesh(new THREE.BoxGeometry(3.5, 0.05, 6.8), MATS.marble);
      fBridge2F.position.set(0.4, F2_Y + 0.025, 2.5); fBridge2F.receiveShadow = true;
      const fLand2F = new THREE.Mesh(new THREE.BoxGeometry(3.2, 0.05, 2.0), MATS.marble);
      fLand2F.position.set(0.32, F2_Y + 0.025, -5.2); fLand2F.receiveShadow = true;
      const fTerrace = new THREE.Mesh(new THREE.BoxGeometry(8.5, 0.06, 5.2), MATS.teakDeck);
      fTerrace.position.set(-5.7, F2_Y + 0.03, 3.4); fTerrace.receiveShadow = true;
      const fBalconyR = new THREE.Mesh(new THREE.BoxGeometry(8.0, 0.05, 1.5), MATS.teakDeck);
      fBalconyR.position.set(6.0, F2_Y + 0.025, 5.25); fBalconyR.receiveShadow = true;
      g.add(fMaster, fStudy, fBridge2F, fLand2F, fTerrace, fBalconyR);

      // Architectural 2F Back, Side & Cantilever Fascia Walls
      addArchWall(g, 0, F2_Y, -6.2, 20.4, 3.6, 0.32, MATS.whiteArch);
      addArchWall(g, -10.05, F2_Y, -2.5, 0.32, 3.6, 7.4, MATS.whiteArch);
      // 2F Left Study Acoustic Ribbed Wall + Illuminated System Architecture Schematic Glass Board
      for (let i = 0; i < 6; i++) {
        const rib = new THREE.Mesh(new THREE.BoxGeometry(0.05, 2.6, 0.24), MATS.oakFloor);
        rib.position.set(-9.86, F2_Y + 1.8, -0.15 - i * 0.42); g.add(rib);
      }
      const schFrame = new THREE.Mesh(new THREE.BoxGeometry(0.06, 1.45, 2.55), MATS.brushedTitanium);
      schFrame.position.set(-9.84, F2_Y + 2.02, -3.65);
      const schScrMat = createScreenMaterial(makeArchitectureBoardTexture(), { day: 0.9, night: 0.95 });
      const schScr = new THREE.Mesh(new THREE.PlaneGeometry(2.4, 1.32), schScrMat);
      schScr.rotation.y = Math.PI / 2; schScr.position.set(-9.8, F2_Y + 2.02, -3.65);
      g.add(schFrame, schScr);

      addArchWall(g, 10.05, F2_Y, -1.6, 0.32, 3.6, 9.2, MATS.flutedWalnut);
      for (let i = 0; i < 4; i++) {
        addCoveStrip(g, 10.24, F2_Y + 1.8, -4.6 + i * 2.0, 0.04, 3.2, 0.04, '#38bdf8', 0.9, 2.6);
      }
      addArchWall(g, 2.2, F2_Y, -3.5, 0.22, 3.5, 5.2, MATS.whiteArch);   // Master suite interior divider
      // 65" Video Theater TV + Floating Walnut Shelf facing Master Bed (Nav: 视频 /study/videos)
      const masterTvGroup = new THREE.Group();
      const mTv = new THREE.Mesh(new RoundedBoxGeometry(0.06, 1.42, 2.45, 2, 0.02), MATS.darkAlum);
      mTv.position.set(2.35, F2_Y + 1.92, -3.85);
      const mTvScrMat = createScreenMaterial(makeVideoTheaterScreenTexture(), { day: 0.92, night: 0.96 });
      const mTvScr = new THREE.Mesh(new THREE.PlaneGeometry(2.34, 1.32), mTvScrMat);
      mTvScr.rotation.y = Math.PI / 2; mTvScr.position.set(2.39, F2_Y + 1.92, -3.85);
      const mShelf = new THREE.Mesh(new RoundedBoxGeometry(0.32, 0.12, 2.75, 2, 0.02), MATS.oakFloor);
      mShelf.position.set(2.45, F2_Y + 0.92, -3.85);
      masterTvGroup.add(mTv, mTvScr, mShelf);
      g.add(masterTvGroup);
      registerRealNavObject('videos', g, masterTvGroup, new THREE.Vector3(0.7, 1.85, 2.75));
      // Master bedroom framed ink bamboo artwork on divider wall facing lounge
      const bedArt = new THREE.Group();
      const bArtFrame = new THREE.Mesh(new RoundedBoxGeometry(0.055, 1.48, 1.08, 2, 0.015), MATS.walnutWood);
      const bArtCanvas = new THREE.Mesh(
        new THREE.PlaneGeometry(0.96, 1.36),
        new THREE.MeshStandardMaterial({ map: makeInkLandscapeArtTexture(1), roughness: 0.72, metalness: 0.02 })
      );
      bArtCanvas.rotation.y = Math.PI / 2; bArtCanvas.position.x = 0.032;
      bedArt.add(bArtFrame, bArtCanvas);
      bedArt.position.set(2.34, F2_Y + 1.96, -1.55);
      g.add(bedArt);

      // Front-left 2F corner support column
      const col2L = new THREE.Mesh(new RoundedBoxGeometry(0.28, 3.55, 0.28, 2, 0.04), MATS.aeroPearlSlab);
      col2L.position.set(-9.9, F2_Y + 1.775, 5.75); col2L.castShadow = true;
      g.add(col2L);

      addGlassCurtainWall(g, -5.7, F2_Y, 0.72, 8.2, 3.5, false, 3);
      addGlassCurtainWall(g, 6.0, F2_Y, 4.42, 7.6, 3.5, false, 3);

      // Frameless Glass Balustrades wrapping Front Terrace, Master Balcony & Stairwell Opening
      addGlassBalustrade(g, -5.7, F2_Y, 5.95, 8.6, false);
      addGlassBalustrade(g, -10.0, F2_Y, 3.55, 4.9, true);
      addGlassBalustrade(g, 6.0, F2_Y, 5.95, 8.0, false);
      addGlassBalustrade(g, 1.28, F2_Y, -2.55, 3.3, true);

      // 1F -> 2F Floating Staircase (owned by 2F so 1F cutaway stays completely clean!)
      addFloatingStaircase(g, 0.4, 0, -0.9, F2_Y, 11);

      // Warm Architectural Interior Lights on 2F
      addWarmLight(g, 6.2, F2_Y + 3.2, -1.2, '#ffc987', 1.1, 2.8, 12);
      addWarmLight(g, -5.8, F2_Y + 3.2, -2.4, '#ffd49b', 1.05, 2.6, 11);
      addWarmLight(g, -5.6, F2_Y + 2.8, 3.2, '#ffdfb3', 0.65, 2.0, 9);



      // -----------------------------------------------------------------------
      // (A) 2F MASTER BEDROOM SUITE — REAL NAV OBJECT: 黑金尊享智能礼盒 (VIP /vip)
      // -----------------------------------------------------------------------
      // Vertical Fluted Walnut Headboard Wall with Twin Vertical Cove LEDs
      const headWall = new THREE.Mesh(new THREE.BoxGeometry(4.8, 3.45, 0.18), MATS.flutedWalnut);
      headWall.position.set(6.0, F2_Y + 1.72, -5.94);
      g.add(headWall);
      addCoveStrip(g, 3.55, F2_Y + 1.72, -5.84, 0.05, 3.2, 0.05, '#ffcf88', 1.4, 3.2);
      addCoveStrip(g, 8.45, F2_Y + 1.72, -5.84, 0.05, 3.2, 0.05, '#ffcf88', 1.4, 3.2);

      // Plush Oversized Ivory Rug under Bed
      const bedRug = new THREE.Mesh(new RoundedBoxGeometry(4.4, 0.032, 4.1, 2, 0.015), MATS.boucleCream);
      bedRug.position.set(6.0, F2_Y + 0.056, -3.7); bedRug.receiveShadow = true;
      g.add(bedRug);

      // Levitating Smart Sleep Pod Bed with Rounded Upholstery & Underglow Halo
      const bed = new THREE.Group();
      const bedFrame = new THREE.Mesh(new RoundedBoxGeometry(2.98, 0.32, 3.38, 3, 0.06), MATS.aeroPearlSlab);
      bedFrame.position.set(6.0, F2_Y + 0.24, -3.95); bedFrame.castShadow = true; bedFrame.receiveShadow = true;
      addCoveStrip(bed, 6.0, F2_Y + 0.07, -3.95, 2.75, 0.03, 3.15, '#f5b951', 0.65, 1.8);
      const headboard = new THREE.Mesh(new RoundedBoxGeometry(3.25, 1.18, 0.24, 4, 0.07), MATS.boucleCream);
      headboard.position.set(6.0, F2_Y + 0.85, -5.65); headboard.castShadow = true;
      const mattress = new THREE.Mesh(new RoundedBoxGeometry(2.74, 0.28, 3.06, 4, 0.08), MATS.whiteArch);
      mattress.position.set(6.0, F2_Y + 0.50, -3.95); mattress.castShadow = true;
      const throwBlanket = new THREE.Mesh(new RoundedBoxGeometry(2.8, 0.31, 1.2, 4, 0.07), MATS.slateFabric);
      throwBlanket.position.set(6.0, F2_Y + 0.52, -3.02); throwBlanket.castShadow = true;
      [5.15, 5.72, 6.28, 6.85].forEach((px, idx) => {
        const pil = new THREE.Mesh(new RoundedBoxGeometry(0.56, 0.22, 0.44, 3, 0.06), idx % 2 === 0 ? MATS.whiteArch : MATS.boucleCream);
        pil.position.set(px, F2_Y + 0.74, -5.12 + (idx % 2) * 0.14);
        pil.rotation.x = 0.25; pil.castShadow = true;
        bed.add(pil);
      });
      // Soft warm-gold accent throw pillows
      [5.35, 6.65].forEach((px, i) => {
        const accPil = new THREE.Mesh(new RoundedBoxGeometry(0.4, 0.24, 0.14, 3, 0.05), MATS.warmAccent);
        accPil.position.set(px, F2_Y + 0.72, -4.68);
        accPil.rotation.set(0.28, i === 0 ? 0.12 : -0.12, 0);
        bed.add(accPil);
      });
      bed.add(bedFrame, headboard, mattress, throwBlanket);
      g.add(bed);

      // Floating Walnut Nightstands + Frosted-Glass Warm Globe Lamps
      [4.05, 7.95].forEach((nx) => {
        const ns = new THREE.Mesh(new RoundedBoxGeometry(0.76, 0.34, 0.56, 3, 0.04), MATS.walnutWood);
        ns.position.set(nx, F2_Y + 0.46, -5.48); ns.castShadow = true;
        const gMat = new THREE.MeshStandardMaterial({ color: '#fff3dc', emissive: '#ffca7a', emissiveIntensity: 1.0, roughness: 0.25 });
        emissiveAccents.push({ mat: gMat, day: 0.75, night: 2.0 });
        const globe = new THREE.Mesh(new THREE.SphereGeometry(0.15, 16, 14), gMat);
        globe.position.set(nx, F2_Y + 0.78, -5.45);
        g.add(ns, globe);
      });

      // Sleek Walk-in Smoked-Glass Wardrobe with Interior Warm LED & Hanging Garments
      const ward = new THREE.Group();
      const wardBack = new THREE.Mesh(new THREE.BoxGeometry(0.95, 3.15, 4.4), MATS.warmPlaster);
      wardBack.position.set(9.35, F2_Y + 1.6, -1.6); wardBack.castShadow = true;
      const wardGlass = new THREE.Mesh(new THREE.BoxGeometry(0.05, 3.1, 4.35), MATS.smokedGlass);
      wardGlass.position.set(8.85, F2_Y + 1.6, -1.6);
      const rail = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.02, 4.1, 8), MATS.brushedBrass);
      rail.rotation.x = Math.PI / 2; rail.position.set(9.2, F2_Y + 2.65, -1.6);
      // Hanging minimalist clothes silhouettes
      const clothCols = ['#f1f5f9', '#cbd5e1', '#94a3b8', '#c46a4a', '#334155', '#e2e8f0'];
      // Share one unit box per finish, keeping the original dimensions and tint.
      function placeBoxes(parent, items, roughness) {
        const boxes = new THREE.InstancedMesh(new THREE.BoxGeometry(),
          new THREE.MeshStandardMaterial({roughness}), items.length);
        const transform = new THREE.Matrix4(), color = new THREE.Color();
        items.forEach(([x,y,z,w,h,d,tint], i) => {
          boxes.setMatrixAt(i, transform.makeScale(w,h,d).setPosition(x,y,z));
          boxes.setColorAt(i, color.set(tint));
        });
        parent.add(boxes);
      }
      placeBoxes(ward, Array.from({length:10}, (_,i) => [
        9.22, F2_Y + 2.05, -3.3 + i * .36, .46, .95 + (i%3)*.14, .14, clothCols[i%clothCols.length]
      ]), .85);
      addCoveStrip(ward, 9.0, F2_Y + 3.05, -1.6, 0.04, 0.04, 4.1, '#ffd9a0', 1.2, 2.8);
      ward.add(wardBack, wardGlass, rail);
      g.add(ward);

      // Minimalist Marble Vanity Dresser + Backlit Mirror + Pouf Stool + Reading Chaise
      const vanity = new THREE.Mesh(new RoundedBoxGeometry(2.12, 0.82, 0.74, 3, 0.04), MATS.walnutWood);
      vanity.position.set(3.85, F2_Y + 0.44, 2.75); vanity.castShadow = true;
      const vanTop = new THREE.Mesh(new RoundedBoxGeometry(2.18, 0.075, 0.78, 3, 0.025), MATS.marble);
      vanTop.position.set(3.85, F2_Y + 0.88, 2.75);
      const vanMirrorRim = new THREE.Mesh(new THREE.TorusGeometry(0.46, 0.028, 10, 36), MATS.brushedBrass);
      vanMirrorRim.position.set(3.85, F2_Y + 1.56, 2.38);
      const vanMirrorGlow = new THREE.Mesh(new THREE.RingGeometry(0.44, 0.50, 36), MATS.warmAccent);
      vanMirrorGlow.position.set(3.85, F2_Y + 1.56, 2.36);
      const vanPouf = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.3, 0.42, 20), MATS.boucleCream);
      vanPouf.position.set(3.85, F2_Y + 0.24, 3.55); vanPouf.castShadow = true;
      // Curved Designer Bouclé Reading Chaise + Marble Side Table in Front-Right Zone
      const chaiseG = new THREE.Group();
      const chSeat = new THREE.Mesh(new RoundedBoxGeometry(1.48, 0.36, 0.78, 3, 0.09), MATS.boucleCream);
      chSeat.position.y = 0.24; chSeat.castShadow = true;
      const chBack = new THREE.Mesh(new RoundedBoxGeometry(0.28, 0.52, 0.78, 3, 0.08), MATS.boucleCream);
      chBack.position.set(0.62, 0.54, 0); chBack.rotation.z = -0.32;
      const chSideT = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.24, 0.48, 18), MATS.marble);
      chSideT.position.set(-0.98, 0.25, 0.1);
      // Minimalist glass water carafe & tumbler on reading side table
      const carafe = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.062, 0.22, 14), MATS.smokedGlass);
      carafe.position.set(-0.94, 0.6, 0.06);
      const tumbler = new THREE.Mesh(new THREE.CylinderGeometry(0.036, 0.03, 0.09, 12), MATS.smokedGlass);
      tumbler.position.set(-1.05, 0.535, 0.14);
      chaiseG.add(chSeat, chBack, chSideT, carafe, tumbler);
      chaiseG.position.set(7.4, F2_Y + 0.04, 1.85); chaiseG.rotation.y = -0.45;
      g.add(vanity, vanTop, vanMirrorRim, vanMirrorGlow, vanPouf, chaiseG);

      // Watchmaking-grade Obsidian & Brushed-Brass VIP Collector Showcase
      const vipValet = new THREE.Group();
      const walBase = new THREE.Mesh(new THREE.CylinderGeometry(0.39, 0.42, 0.075, 28), MATS.walnutWood);
      walBase.position.y = 0.038; walBase.castShadow = true;
      const octBase = new THREE.Mesh(new THREE.CylinderGeometry(0.34, 0.37, 0.09, 20), MATS.darkAlum);
      octBase.position.y = 0.11; octBase.castShadow = true;
      const goldRim = new THREE.Mesh(new THREE.TorusGeometry(0.335, 0.013, 10, 36), MATS.brushedBrass);
      goldRim.rotation.x = Math.PI / 2; goldRim.position.y = 0.158;
      const baseGlowMat = new THREE.MeshStandardMaterial({ color: '#f5d59c', emissive: '#d4ad72', emissiveIntensity: 0.62, roughness: 0.3 });
      emissiveAccents.push({ mat: baseGlowMat, day: 0.45, night: 0.72 });
      const baseGlow = new THREE.Mesh(new THREE.TorusGeometry(0.24, 0.008, 8, 32), baseGlowMat);
      baseGlow.rotation.x = Math.PI / 2; baseGlow.position.y = 0.162;
      const bellJar = new THREE.Mesh(
        new THREE.CylinderGeometry(0.32, 0.32, 0.50, 28, 1, true),
        new THREE.MeshPhysicalMaterial({ color: '#fffdf7', transparent: true, opacity: 0.10, roughness: 0.04, metalness: 0.06, clearcoat: 0.85, side: THREE.DoubleSide, depthWrite: false })
      );
      bellJar.position.y = 0.41;
      const jarCap = new THREE.Mesh(new THREE.TorusGeometry(0.32, 0.012, 8, 36), MATS.brushedBrass);
      jarCap.rotation.x = Math.PI / 2; jarCap.position.y = 0.66;
      const vipTex = makeVipCardTexture();
      const cardMat = new THREE.MeshStandardMaterial({
        color: '#121824', map: vipTex, emissive: '#ffffff', emissiveMap: vipTex,
        emissiveIntensity: 0.78, metalness: 0.14, roughness: 0.55
      });
      cardMat.userData = { noClone: true, litIntensity: 0.78 };
      const vipCard = new THREE.Group();
      const cardBody = new THREE.Mesh(new RoundedBoxGeometry(0.36, 0.225, 0.014, 2, 0.006), MATS.darkAlum);
      const cardFaceF = new THREE.Mesh(new THREE.PlaneGeometry(0.348, 0.214), cardMat);
      cardFaceF.position.z = 0.0085;
      const cardFaceB = new THREE.Mesh(new THREE.PlaneGeometry(0.348, 0.214), cardMat);
      cardFaceB.rotation.y = Math.PI; cardFaceB.position.z = -0.0085;
      vipCard.add(cardBody, cardFaceF, cardFaceB);
      vipCard.position.set(0, 0.40, 0);
      vipCard.rotation.set(-0.12, -0.38, 0);
      const watchRing = new THREE.Mesh(new THREE.TorusGeometry(0.255, 0.007, 8, 40), MATS.brushedBrass);
      watchRing.position.set(0, 0.40, 0); watchRing.rotation.x = 0.85;
      const watchRing2 = new THREE.Mesh(new THREE.TorusGeometry(0.225, 0.005, 8, 36), MATS.brushedTitanium);
      watchRing2.position.set(0, 0.40, 0); watchRing2.rotation.y = 0.75; watchRing2.rotation.x = -0.78;
      vipValet.add(walBase, octBase, goldRim, baseGlow, bellJar, jarCap, vipCard, watchRing, watchRing2);
      vipValet.position.set(3.85, F2_Y + 0.92, 2.75);
      g.add(vipValet);
      window.__mansionVipRefs = { cardMat, goldRim };
      registerRealNavObject('vip', g, vipValet, new THREE.Vector3(1.2, 1.1, 1.0), new THREE.Vector3(), (t, h) => {
        vipCard.position.y = 0.40 + Math.sin(t * 2.0) * 0.018 + h * 0.04;
        vipCard.rotation.y = -0.38 + Math.sin(t * 0.65) * 0.28;
        watchRing.rotation.y = -t * (0.48 + h * 1.2);
        watchRing2.rotation.z = t * (0.62 + h * 1.4);
      });

      // -----------------------------------------------------------------------
      // (B) 2F HOME OFFICE & TECH STUDY — REAL NAV OBJECTS: 笔记本(笔记) + 双屏工作站(代码)
      // -----------------------------------------------------------------------
      // Floor-to-Ceiling Curated Bookshelf (vertical book clusters + horizontal stacks + brass bookends + ceramic sculptures)
      const shelfGroup = new THREE.Group();
      const shelfUnit = new THREE.Mesh(new THREE.BoxGeometry(6.8, 3.3, 0.56), MATS.walnutWood);
      shelfUnit.position.set(-6.1, F2_Y + 1.68, -5.74); shelfUnit.castShadow = true;
      shelfGroup.add(shelfUnit);
      const stacks = [], upright = [];
      const bookTone = ['#e8e2d8', '#cbd5e1', '#475569', '#1e293b', '#c46a4a', '#94a3b8', '#d4ad72'];
      for (let row = 0; row < 4; row++) {
        const baseY = F2_Y + 0.14 + row * 0.74;
        addCoveStrip(shelfGroup, -6.1, F2_Y + 0.62 + row * 0.74, -5.45, 6.4, 0.022, 0.02, '#ffe0b3', 0.72, 2.0);
        for (let b = 0; b < 14; b++) {
          const slotX = -9.1 + b * 0.45;
          if ((row * 3 + b) % 6 === 2) {
            // Horizontal stacked books
            for (let s = 0; s < 3; s++) {
              stacks.push([slotX, baseY + .04 + s * .07, -5.62, .32 - s * .03, .068, .28,
                bookTone[(row + b + s) % bookTone.length]]);
            }
          } else if ((row * 5 + b) % 7 === 0) {
            // Curated ceramic vase or minimal brass polyhedron accent
            if (b % 2 === 0) {
              const sv = new THREE.Mesh(new THREE.CylinderGeometry(0.065, 0.1, 0.34, 14), MATS.travertine);
              sv.position.set(slotX, baseY + 0.18, -5.6);
              shelfGroup.add(sv);
            } else {
              const orb = new THREE.Mesh(new THREE.OctahedronGeometry(0.11, 0), MATS.brushedBrass);
              orb.position.set(slotX, baseY + 0.16, -5.6);
              shelfGroup.add(orb);
            }
          } else {
            const bkH = 0.4 + (b % 3) * 0.06;
            upright.push([slotX, baseY + bkH * .5, -5.65, .12 + (b%2)*.04, bkH, .34,
              bookTone[(row * 5 + b) % bookTone.length]]);
            if ((b + row) % 5 === 4) {
              const endBook = new THREE.Mesh(new THREE.BoxGeometry(0.02, 0.24, 0.22), MATS.brushedBrass);
              endBook.position.set(slotX + 0.11, baseY + 0.12, -5.64);
              shelfGroup.add(endBook);
            }
          }
        }
      }
      placeBoxes(shelfGroup, stacks, .72);
      placeBoxes(shelfGroup, upright, .7);
      g.add(shelfGroup);
      registerRealNavObject('study', g, shelfGroup, new THREE.Vector3(6.8, 3.25, 0.95));

      // Woven Study Area Rug + Twin Studio Monitor Speakers + Brass Headphone Stand
      const studyRug = new THREE.Mesh(new RoundedBoxGeometry(3.6, 0.03, 2.9, 2, 0.015), MATS.boucleCream);
      studyRug.position.set(-5.9, F2_Y + 0.052, -1.45); studyRug.receiveShadow = true;
      g.add(studyRug);
      [-7.4, -4.2].forEach((sx) => {
        const spk = new THREE.Mesh(new RoundedBoxGeometry(0.2, 0.34, 0.22, 2, 0.02), MATS.darkAlum);
        spk.position.set(sx, F2_Y + 1.15, -2.92);
        const cone = new THREE.Mesh(new THREE.TorusGeometry(0.058, 0.012, 6, 16), MATS.brushedBrass);
        cone.position.set(sx, F2_Y + 1.16, -2.80);
        g.add(spk, cone);
      });
      // Glowing Hex Bio-Sensor Mat + Dark Athletic Deck under Fitness Zone
      const gymFloorMat = new THREE.Mesh(new RoundedBoxGeometry(2.75, 0.02, 2.55, 2, 0.01), MATS.charcoalCab);
      gymFloorMat.position.set(-3.3, F2_Y + 0.052, 3.15);
      addCoveStrip(g, -3.3, F2_Y + 0.066, 4.42, 2.65, 0.014, 0.03, '#38bdf8', 0.45, 1.4);
      g.add(gymFloorMat);
      // Spacious L-Shaped Rounded Solid Walnut Executive Desk
      const deskMain = new THREE.Mesh(new RoundedBoxGeometry(4.42, 0.1, 1.38, 3, 0.025), MATS.walnutWood);
      deskMain.position.set(-6.1, F2_Y + 0.92, -2.55); deskMain.castShadow = true; deskMain.receiveShadow = true;
      const deskWing = new THREE.Mesh(new RoundedBoxGeometry(1.32, 0.1, 2.28, 3, 0.025), MATS.walnutWood);
      deskWing.position.set(-8.15, F2_Y + 0.92, -1.25); deskWing.castShadow = true; deskWing.receiveShadow = true;
      const dLeg1 = new THREE.Mesh(new RoundedBoxGeometry(0.11, 0.9, 1.26, 2, 0.02), MATS.darkAlum);
      dLeg1.position.set(-4.0, F2_Y + 0.46, -2.55);
      const dLeg2 = new THREE.Mesh(new RoundedBoxGeometry(1.22, 0.9, 0.11, 2, 0.02), MATS.darkAlum);
      dLeg2.position.set(-8.15, F2_Y + 0.46, -0.2);
      g.add(deskMain, deskWing, dLeg1, dLeg2);

      // Detailed Ergonomic Mesh Office Chair with Armrests & 5 Casters
      const oChair = new THREE.Group();
      const cSeat = new THREE.Mesh(new RoundedBoxGeometry(0.68, 0.1, 0.64, 3, 0.035), MATS.charcoalCab);
      cSeat.position.y = 0.56; cSeat.castShadow = true;
      const cBack = new THREE.Mesh(new RoundedBoxGeometry(0.62, 0.84, 0.075, 3, 0.03), MATS.slateFabric);
      cBack.position.set(0, 1.02, 0.3); cBack.rotation.x = 0.12;
      const cHead = new THREE.Mesh(new RoundedBoxGeometry(0.32, 0.18, 0.06, 2, 0.025), MATS.charcoalCab);
      cHead.position.set(0, 1.5, 0.34);
      [-0.36, 0.36].forEach((ax) => {
        const post = new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.24, 0.05), MATS.darkAlum);
        post.position.set(ax, 0.68, 0.02);
        const pad = new THREE.Mesh(new RoundedBoxGeometry(0.09, 0.035, 0.28, 2, 0.012), MATS.charcoalCab);
        pad.position.set(ax, 0.81, 0.0);
        oChair.add(post, pad);
      });
      const cPole = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.04, 0.48, 10), MATS.brushedTitanium);
      cPole.position.y = 0.28;
      for (let i = 0; i < 5; i++) {
        const a = (i / 5) * Math.PI * 2;
        const arm = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.04, 0.36), MATS.brushedTitanium);
        arm.position.set(Math.sin(a) * 0.18, 0.07, Math.cos(a) * 0.18);
        arm.rotation.y = a;
        const wheel = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.035, 0.03, 10), MATS.darkAlum);
        wheel.rotation.z = Math.PI / 2;
        wheel.position.set(Math.sin(a) * 0.34, 0.035, Math.cos(a) * 0.34);
        oChair.add(arm, wheel);
      }
      oChair.add(cSeat, cBack, cHead, cPole);
      oChair.position.set(-5.8, F2_Y + 0.04, -1.25); oChair.rotation.y = 0.25;
      g.add(oChair);

      // Minimalist Brass Desk Lamp with glowing warm inner bulb
      const dLampPole = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.02, 0.65, 8), MATS.brushedBrass);
      dLampPole.position.set(-4.3, F2_Y + 1.28, -2.9);
      const dLampHead = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.24, 0.14, 16), MATS.brushedBrass);
      dLampHead.position.set(-4.3, F2_Y + 1.62, -2.9);
      const dLampBulbMat = new THREE.MeshStandardMaterial({ color: '#fff8e1', emissive: '#ffcf86', emissiveIntensity: 1.35, roughness: 0.2 });
      emissiveAccents.push({ mat: dLampBulbMat, day: 0.45, night: 1.65 });
      const dLampBulb = new THREE.Mesh(new THREE.SphereGeometry(0.09, 12, 10), dLampBulbMat);
      dLampBulb.position.set(-4.3, F2_Y + 1.54, -2.9);
      g.add(dLampPole, dLampHead, dLampBulb);

      // REAL NAV OBJECT 1 in Study: Quantum E-Ink Holo Pad & Levitating Stylus (笔记 /notes)
      const noteObj = new THREE.Group();
      const blotter = new THREE.Mesh(new THREE.BoxGeometry(0.98, 0.016, 0.74), MATS.darkAlum);
      const leatherCover = new THREE.Mesh(new THREE.BoxGeometry(0.7, 0.028, 0.52), MATS.carbonWall);
      leatherCover.position.y = 0.024;
      const edgeGlow = new THREE.Mesh(new THREE.BoxGeometry(0.72, 0.012, 0.54), MATS.plasmaCyan);
      edgeGlow.position.y = 0.022;
      const pages = new THREE.Mesh(
        new THREE.BoxGeometry(0.65, 0.032, 0.47),
        new THREE.MeshStandardMaterial({ map: makeNotebookSpreadTexture(), emissive: '#302010', emissiveIntensity: 0.05, roughness: 0.75 })
      );
      pages.position.y = 0.044;
      const pen = new THREE.Mesh(new THREE.CylinderGeometry(0.015, 0.011, 0.38, 10), MATS.brushedBrass);
      pen.rotation.z = Math.PI / 2; pen.rotation.y = 0.35;
      pen.position.set(0.14, 0.11, 0.08);
      const noteHoloRing = new THREE.Mesh(
        new THREE.TorusGeometry(0.24, 0.008, 6, 28),
        new THREE.MeshBasicMaterial({ color: '#f5b951', transparent: true, opacity: 0.65 })
      );
      noteHoloRing.rotation.x = Math.PI / 2; noteHoloRing.position.set(-0.08, 0.24, 0);
      noteObj.add(blotter, leatherCover, edgeGlow, pages, pen, noteHoloRing);
      noteObj.position.set(-8.2, F2_Y + 0.98, -1.35);
      noteObj.rotation.y = Math.PI / 2 - 0.14;
      g.add(noteObj);
      registerRealNavObject('notes', g, noteObj, new THREE.Vector3(1.25, 0.9, 1.25), new THREE.Vector3(), (t, h) => {
        pen.position.y = 0.11 + Math.sin(t * 2.5) * 0.02 + h * 0.08;
        noteHoloRing.rotation.z = t * 0.9;
        noteHoloRing.position.y = 0.24 + Math.sin(t * 2.1) * 0.03 + h * 0.1;
      });

      // REAL NAV OBJECT 2 in Study: Triple Curved Supercomputer Workstation + Lightbar + Desk Props (代码 /code)
      const codeObj = new THREE.Group();
      const ideMat0 = createScreenMaterial(makeIDECodingTexture(0), { day: 0.94, night: 0.98 });
      const ideMat1 = createScreenMaterial(makeIDECodingTexture(1), { day: 0.96, night: 1.0 });
      const ideMat2 = createScreenMaterial(makeIDECodingTexture(2), { day: 0.94, night: 0.98 });

      [[-1.18, 0.28, ideMat0, 1.125, 0.84], [0.0, 0.0, ideMat1, 1.255, 0.9], [1.18, -0.28, ideMat2, 1.125, 0.84]].forEach(([mx, ry, smat, mw, mh]) => {
        const mWrap = new THREE.Group();
        const frame = new THREE.Mesh(new THREE.BoxGeometry(mw, mh, 0.045), MATS.darkAlum);
        frame.position.y = 0.68; frame.castShadow = true;
        const scr = new THREE.Mesh(new THREE.PlaneGeometry(mw - 0.07, mh - 0.07), smat);
        scr.position.z = 0.026;
        frame.add(scr);
        if (mx === 0) {
          // Monitor Lightbar casting warm-white glow atop center coding display
          const lbar = new THREE.Mesh(new RoundedBoxGeometry(0.72, 0.036, 0.06, 2, 0.015), MATS.darkAlum);
          lbar.position.set(0, mh * 0.5 + 0.035, 0.045);
          const lbarLedMat = new THREE.MeshStandardMaterial({ color: '#fff7e0', emissive: '#fde68a', emissiveIntensity: 1.0, roughness: 0.2 });
          emissiveAccents.push({ mat: lbarLedMat, day: 0.55, night: 1.45 });
          const lbarGlow = new THREE.Mesh(new THREE.BoxGeometry(0.66, 0.014, 0.025), lbarLedMat);
          lbarGlow.position.set(0, mh * 0.5 + 0.016, 0.062);
          frame.add(lbar, lbarGlow);
        }
        const stand = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.42, 0.07), MATS.brushedTitanium);
        stand.position.set(0, 0.24, -0.06);
        mWrap.add(frame, stand);
        mWrap.position.set(mx, 0, Math.abs(mx) > 0.1 ? -0.1 : -0.28);
        mWrap.rotation.y = ry;
        codeObj.add(mWrap);
      });
      // Ceramic coffee mug & saucer (left), mini succulent pot (right), titanium headphone stand
      const saucer = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.08, 0.016, 16), MATS.boucleCream);
      saucer.position.set(-1.12, 0.01, 0.36);
      const mug = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.052, 0.1, 14), MATS.boucleCream);
      mug.position.set(-1.12, 0.064, 0.36);
      const deskPot = new THREE.Mesh(new THREE.CylinderGeometry(0.085, 0.068, 0.12, 14), MATS.travertine);
      deskPot.position.set(1.22, 0.062, 0.38);
      const succLeaf = new THREE.Mesh(new THREE.DodecahedronGeometry(0.078, 0), MATS.foliageOlive);
      succLeaf.scale.set(1.15, 0.72, 1.15); succLeaf.position.set(1.22, 0.155, 0.38);
      const hpStand = new THREE.Group();
      const hpBase = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.09, 0.018, 16), MATS.brushedTitanium);
      const hpPole = new THREE.Mesh(new THREE.CylinderGeometry(0.014, 0.014, 0.34, 8), MATS.brushedTitanium);
      hpPole.position.y = 0.17;
      const hpArc = new THREE.Mesh(new THREE.TorusGeometry(0.095, 0.018, 8, 18, Math.PI), MATS.charcoalCab);
      hpArc.position.y = 0.31;
      [-0.095, 0.095].forEach((hx) => {
        const cup = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.045, 0.04, 14), MATS.brushedTitanium);
        cup.rotation.z = Math.PI / 2; cup.position.set(hx, 0.25, 0);
        hpStand.add(cup);
      });
      hpStand.add(hpBase, hpPole, hpArc);
      hpStand.position.set(-1.55, 0.01, 0.18);
      codeObj.add(saucer, mug, deskPot, succLeaf, hpStand);
      // Desk mat + Wireless Mouse + Liquid-Cooled Tempered-Glass Supercomputer Chassis
      const deskPad = new THREE.Mesh(new RoundedBoxGeometry(1.55, 0.012, 0.56, 2, 0.005), MATS.carbonWall);
      deskPad.position.set(0.02, 0.008, 0.34);
      const kb = new THREE.Mesh(new RoundedBoxGeometry(0.76, 0.032, 0.24, 2, 0.01), MATS.darkAlum);
      kb.position.set(-0.08, 0.024, 0.34);
      const kbGlow = new THREE.Mesh(new THREE.BoxGeometry(0.72, 0.01, 0.2), MATS.plasmaCyan);
      kbGlow.position.set(-0.08, 0.036, 0.34);
      const mouse = new THREE.Mesh(new RoundedBoxGeometry(0.11, 0.036, 0.17, 3, 0.016), MATS.darkAlum);
      mouse.position.set(0.48, 0.024, 0.34);

      const serverG = new THREE.Group();
      const chassisFrame = new THREE.Mesh(new RoundedBoxGeometry(0.42, 0.56, 0.46, 2, 0.02), MATS.darkAlum);
      chassisFrame.castShadow = true;
      const sideGlass = new THREE.Mesh(new THREE.BoxGeometry(0.02, 0.48, 0.38), MATS.smokedGlass);
      sideGlass.position.set(-0.21, 0, 0);
      const gpuBlock = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.06, 0.28), MATS.brushedTitanium);
      gpuBlock.position.set(-0.06, -0.05, 0);
      const ramGlow = new THREE.Mesh(new THREE.BoxGeometry(0.02, 0.14, 0.045), MATS.plasmaCyan);
      ramGlow.position.set(-0.02, 0.11, -0.04);
      const srvFan = new THREE.Mesh(new THREE.TorusGeometry(0.11, 0.018, 8, 20), MATS.plasmaCyan);
      srvFan.position.set(0.02, 0.12, 0.225);
      const srvFan2 = srvFan.clone(); srvFan2.position.y = -0.12;
      serverG.add(chassisFrame, sideGlass, gpuBlock, ramGlow, srvFan, srvFan2);
      serverG.position.set(1.65, 0.29, .35);
      codeObj.add(deskPad, kb, kbGlow, mouse, serverG);
      const caps=new THREE.InstancedMesh(new THREE.BoxGeometry(.045,.012,.035),MATS.charcoalCab,70);
      for(let j=0;j<70;j++)caps.setMatrixAt(j,new THREE.Matrix4().makeTranslation(-.407+(j%14)*.05,.048,.26+Math.floor(j/14)*.04));
      codeObj.add(caps);
      codeObj.position.set(-5.8, F2_Y + 0.98, -2.55);
      g.add(codeObj);
      registerRealNavObject('code', g, codeObj, new THREE.Vector3(3.9, 1.55, 1.4), new THREE.Vector3(), (t, h) => {
        srvFan.rotation.z = t * (2.6 + h * 5.0);
        srvFan2.rotation.z = -t * (2.4 + h * 4.5);
      });

// -----------------------------------------------------------------------
      // (C) 2F LANDSCAPED TERRACE & SMART FITNESS NOOK (挑战 /challenge)
      // -----------------------------------------------------------------------
      // Outdoor Lounge Chairs, Low Table with Brass Lantern & Iced Tumblers on Front-Left Terrace
      const terTable = new THREE.Mesh(new THREE.CylinderGeometry(0.45, 0.45, 0.38, 20), MATS.travertine);
      terTable.position.set(-7.6, F2_Y + 0.22, 3.6); terTable.castShadow = true;
      g.add(terTable);
      const tLantern = new THREE.Mesh(
        new THREE.CylinderGeometry(0.08, 0.09, 0.22, 14),
        new THREE.MeshStandardMaterial({ color: '#ffedd5', emissive: '#f59e0b', emissiveIntensity: 1.0, transparent: true, opacity: 0.88 })
      );
      tLantern.position.set(-7.58, F2_Y + 0.52, 3.58);
      emissiveAccents.push({ mat: tLantern.material, day: 0.4, night: 1.5 });
      const tLanternHandle = new THREE.Mesh(new THREE.TorusGeometry(0.085, 0.01, 6, 16, Math.PI), MATS.brushedBrass);
      tLanternHandle.position.set(-7.58, F2_Y + 0.62, 3.58);
      g.add(tLantern, tLanternHandle);
      [[-7.78, 3.68], [-7.42, 3.76]].forEach(([gx, gz]) => {
        const gl = new THREE.Mesh(new THREE.CylinderGeometry(0.042, 0.036, 0.12, 12), MATS.smokedGlass);
        gl.position.set(gx, F2_Y + 0.47, gz);
        g.add(gl);
      });
      [[-8.7, 3.3, 0.55], [-7.2, 4.9, 2.7]].forEach(([lx, lz, ry]) => {
        const ch = new THREE.Group();
        const f = new THREE.Mesh(new THREE.BoxGeometry(0.8, 0.34, 0.8), MATS.teakDeck);
        f.position.y = 0.2; f.castShadow = true;
        const c = new THREE.Mesh(new THREE.BoxGeometry(0.74, 0.14, 0.74), MATS.boucleCream);
        c.position.y = 0.42;
        const b = new THREE.Mesh(new THREE.BoxGeometry(0.74, 0.52, 0.14), MATS.boucleCream);
        b.position.set(0, 0.68, -0.32); b.rotation.x = -0.18;
        ch.add(f, c, b); ch.position.set(lx, F2_Y + 0.04, lz); ch.rotation.y = ry;
        g.add(ch);
      });
      // Terrace Ornamental Grass Planter Box

      // REAL NAV OBJECT: Smart Interactive Fitness Mirror + Carbon Exercise Bike + Yoga Mat (挑战 /challenge)
      const fitObj = new THREE.Group();
      const mirFrame = new THREE.Mesh(new THREE.BoxGeometry(0.95, 2.15, 0.09), MATS.darkAlum);
      mirFrame.position.set(0, 1.12, -0.95); mirFrame.castShadow = true;
      const mirScrMat = createScreenMaterial(makeFitnessMirrorTexture(), { day: 0.94, night: 0.98, roughness: 0.1, metalness: 0.22 });
      const mirScr = new THREE.Mesh(new THREE.PlaneGeometry(0.86, 2.04), mirScrMat);
      mirScr.position.z = 0.05;
      mirFrame.add(mirScr);

      // Sleek Matte-Black Carbon Exercise Bike with Glowing Mag-Ring Flywheel
      const bike = new THREE.Group();
      const bikeBase = new THREE.Mesh(new THREE.BoxGeometry(1.18, 0.08, 0.52), MATS.darkAlum);
      bikeBase.position.y = 0.05;
      const flywheel = new THREE.Mesh(new THREE.TorusGeometry(0.3, 0.045, 10, 26), MATS.charcoalCab);
      flywheel.position.set(0.36, 0.48, 0); flywheel.castShadow = true;
      const wheelGlow = new THREE.Mesh(
        new THREE.TorusGeometry(0.25, 0.016, 6, 24),
        new THREE.MeshStandardMaterial({ color: '#fda4af', emissive: '#f43f5e', emissiveIntensity: 1.9 })
      );
      wheelGlow.position.set(0.36, 0.48, 0);
      const frameDiag = new THREE.Mesh(new THREE.BoxGeometry(0.86, 0.1, 0.12), MATS.darkAlum);
      frameDiag.position.set(-0.02, 0.62, 0); frameDiag.rotation.z = 0.35;
      const saddlePost = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, 0.68, 8), MATS.brushedTitanium);
      saddlePost.position.set(-0.36, 0.62, 0);
      const saddle = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.07, 0.16), MATS.charcoalCab);
      saddle.position.set(-0.36, 0.98, 0);
      const handlePost = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, 0.72, 8), MATS.brushedTitanium);
      handlePost.position.set(0.32, 0.78, 0);
      const handleBar = new THREE.Mesh(new THREE.CylinderGeometry(0.024, 0.024, 0.5, 8), MATS.darkAlum);
      handleBar.rotation.x = Math.PI / 2; handleBar.position.set(0.32, 1.12, 0);
      const bikeDash = new THREE.Mesh(new RoundedBoxGeometry(0.16, 0.11, 0.02, 2, 0.006), MATS.plasmaCyan);
      bikeDash.position.set(0.32, 1.2, 0); bikeDash.rotation.z = -0.35;
      const crank = new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.24, 0.16), MATS.brushedTitanium);
      crank.position.set(-0.06, 0.34, 0);
      bike.add(bikeBase, flywheel, wheelGlow, frameDiag, saddlePost, saddle, handlePost, handleBar, bikeDash, crank);
      bike.position.set(0.75, 0.02, 0.35); bike.rotation.y = -0.65;

      // Glowing Hex Bio-Sensor Mat + Compact Dumbbell Rack with 3 Pairs of Hex Dumbbells
      const yogaMat = new THREE.Mesh(new RoundedBoxGeometry(0.88, 0.026, 1.78, 2, 0.01), MATS.charcoalCab);
      yogaMat.position.set(-0.55, 0.024, 0.45);
      addCoveStrip(fitObj, -0.55, 0.008, 0.45, 0.94, 0.012, 1.84, '#f4a261', 0.42, 0.85);
      const dbRack = new THREE.Mesh(new RoundedBoxGeometry(0.58, 0.42, 0.26, 2, 0.02), MATS.darkAlum);
      dbRack.position.set(-0.85, 0.22, -0.82);
      [-1.02, -0.85, -0.68].forEach((dx) => {
        const bar = new THREE.Mesh(new THREE.CylinderGeometry(0.015, 0.015, 0.16, 6), MATS.brushedTitanium);
        bar.rotation.x = Math.PI / 2; bar.position.set(dx, 0.46, -0.82);
        const w1 = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.045, 0.04, 6), MATS.charcoalCab);
        w1.rotation.x = Math.PI / 2; w1.position.set(dx, 0.46, -0.89);
        const w2 = w1.clone(); w2.position.z = -0.75;
        fitObj.add(bar, w1, w2);
      });

      fitObj.add(mirFrame, bike, yogaMat, dbRack);
      fitObj.position.set(-3.3, F2_Y + 0.05, 3.15);
      g.add(fitObj);
      registerRealNavObject('challenge', g, fitObj, new THREE.Vector3(2.8, 2.3, 2.6), new THREE.Vector3(), (t, h) => {
        flywheel.rotation.z = t * (0.9 + h * 5.0);
        wheelGlow.rotation.z = -t * (1.2 + h * 5.5);
      });
    }
