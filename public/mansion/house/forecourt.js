'use strict';
    function buildPlinthAndForecourt() {
      siteGroup = new THREE.Group();

      // Island foundation
      const plinthSub = new THREE.Mesh(new RoundedBoxGeometry(26.4, 0.38, 21.0, 2, 0.08), MATS.aeroPearlSlab);
      plinthSub.position.set(-0.4, -0.28, 1.3);
      plinthSub.receiveShadow = true; plinthSub.castShadow = true;
      siteGroup.add(plinthSub);

      // Chamfered brushed-silver trim collar framing podium
      const collarF = new THREE.Mesh(new THREE.BoxGeometry(26.7, 0.12, 0.22), MATS.brushedTitanium);
      collarF.position.set(-0.4, -0.18, 11.82);
      const collarB = collarF.clone(); collarB.position.z = -9.22;
      const collarL = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.12, 21.2), MATS.brushedTitanium);
      collarL.position.set(-13.68, -0.18, 1.3);
      const collarR = collarL.clone(); collarR.position.x = 12.88;
      siteGroup.add(collarF, collarB, collarL, collarR);


      // Wireless Induction Charge Pads + Two Bright Cyber-Aero GT Sedans + Supercharger Pillar
      siteGroup.add(createWirelessChargePad(-8.6, 7.6, -0.34));
      siteGroup.add(createWirelessChargePad(-2.0, 8.85, 0.08));

      const whiteEV = createModernEVSedan('#f8fafc', false);
      whiteEV.position.set(-8.6, -0.04, 7.6);
      whiteEV.rotation.y = -0.34;
      siteGroup.add(whiteEV);

      const blueEV = createModernEVSedan('#394953', true);
      blueEV.position.set(-2.0, -0.04, 8.85);
      blueEV.rotation.y = 0.08;
      siteGroup.add(blueEV);

      // Vertical Quantum Supercharger Pylon between bays
      const charger = new THREE.Group();
      const chBody = new THREE.Mesh(new THREE.BoxGeometry(0.36, 1.55, 0.26), MATS.aeroPearlSlab);
      chBody.position.y = 0.72; chBody.castShadow = true;
      charger.add(chBody);
      addCoveStrip(charger, 0, 0.78, 0.14, 0.06, 1.15, 0.04, '#ffb66c', 0.85, 2.2);
      charger.position.set(-5.0, -0.04, 6.2);
      siteGroup.add(charger);


      // Waterside teak deck
      const patioSlab = new THREE.Mesh(new THREE.BoxGeometry(7.8, 0.18, 5.2), MATS.teakDeck);
      patioSlab.position.set(6.5, -0.11, 8.6);
      patioSlab.receiveShadow = true;
      siteGroup.add(patioSlab);

      // Illuminated Fire-Pit Patio Table + Rounded Sculpted Pod Chairs
      const pTable = new THREE.Mesh(new RoundedBoxGeometry(1.56, 0.06, 0.98, 2, 0.02), MATS.smokedGlass);
      pTable.position.set(6.1, 0.48, 8.2);
      const pTableFrame = new THREE.Mesh(new RoundedBoxGeometry(1.42, 0.4, 0.86, 2, 0.04), MATS.aeroPearlSlab);
      pTableFrame.position.set(6.1, 0.22, 8.2);
      const fireWell = new THREE.Mesh(new THREE.BoxGeometry(0.68, 0.035, 0.22), MATS.charcoalCab);
      fireWell.position.set(6.1, 0.515, 8.2);
      const flameMat = new THREE.MeshStandardMaterial({ color: '#fef3c7', emissive: '#f97316', emissiveIntensity: 1.65, roughness: 0.1 });
      emissiveAccents.push({ mat: flameMat, day: 1.0, night: 2.8 });
      const flameBar = new THREE.Mesh(new THREE.BoxGeometry(0.54, 0.06, 0.08), flameMat);
      flameBar.position.set(6.1, 0.555, 8.2);
      addCoveStrip(siteGroup, 6.1, 0.43, 8.2, 1.38, 0.025, 0.86, '#38bdf8', 0.55, 2.0);
      // Warm ceramic cups on the patio fire-pit table
      [[5.62, 8.48], [6.56, 7.92]].forEach(([cx, cz]) => {
        const cup = new THREE.Mesh(new THREE.CylinderGeometry(0.052, 0.044, 0.088, 12), MATS.boucleCream);
        cup.position.set(cx, 0.554, cz);
        siteGroup.add(cup);
      });
      siteGroup.add(pTable, pTableFrame, fireWell, flameBar);

      [[4.5, 8.2, Math.PI / 2], [7.7, 8.2, -Math.PI / 2], [6.1, 9.55, Math.PI]].forEach(([cx, cz, ry]) => {
        const ch = new THREE.Group();
        const seat = new THREE.Mesh(new RoundedBoxGeometry(0.86, 0.16, 0.78, 3, 0.05), MATS.boucleCream);
        seat.position.y = 0.42; seat.castShadow = true;
        const back = new THREE.Mesh(new RoundedBoxGeometry(0.86, 0.54, 0.16, 3, 0.05), MATS.boucleCream);
        back.position.set(0, 0.68, -0.34); back.rotation.x = -0.14;
        const base = new THREE.Mesh(new RoundedBoxGeometry(0.92, 0.3, 0.84, 3, 0.04), MATS.aeroPearlSlab);
        base.position.y = 0.17; base.castShadow = true;
        ch.add(base, seat, back);
        ch.position.set(cx, 0, cz);
        ch.rotation.y = ry;
        siteGroup.add(ch);
      });

      // Warm Amber Architectural Patio Beacon
      const lanternBase = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.56, 0.24), MATS.brushedTitanium);
      lanternBase.position.set(4.1, 0.28, 10.2);
      const lanternGlowMat = new THREE.MeshStandardMaterial({ color: '#ffdfa8', emissive: '#ffb85c', emissiveIntensity: 1.0 });
      emissiveAccents.push({ mat: lanternGlowMat, day: 0.55, night: 2.4 });
      const lanternGlow = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.36, 0.16), lanternGlowMat);
      lanternGlow.position.set(4.1, 0.34, 10.2);
      siteGroup.add(lanternBase, lanternGlow);
      addWarmLight(siteGroup, 5.9, 1.54, 8.55, '#ffcb85', 0.35, 1.05, 6.0);

      // Pearl-White Illuminated Planter Pods with Lush Garden Trees
      [[-12.46, 2.8, 1.76], [-12.38, -5.2, 2.08], [11.73, -4.6, 1.92], [11.73, 3.92, 1.58]].forEach(([tx, tz, sc]) => {

        const tree = createRealisticOliveTree(sc);
        tree.position.set(tx, 0.36, tz);
        siteGroup.add(tree);
      });

      scene.add(siteGroup);
    }
