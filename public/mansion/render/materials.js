'use strict';
    /**
     * 自建高动态科幻反射环境 (PMREMGenerator) — 让钛金属/超跑清漆/玻璃呈现真实冷暖高光层次
     */
    function buildCustomSciFiEnvironment(r) {
      const envScene = new THREE.Scene();
      envScene.background = new THREE.Color('#243447');
      const topPanel = new THREE.Mesh(
        new THREE.PlaneGeometry(46, 46),
        new THREE.MeshBasicMaterial({ color: new THREE.Color(.32, .45, .62), side: THREE.DoubleSide })
      );
      topPanel.position.set(0, 14, 0); topPanel.rotation.x = Math.PI / 2;
      envScene.add(topPanel);
      const warmStrip = new THREE.Mesh(
        new THREE.PlaneGeometry(28, 10),
        new THREE.MeshBasicMaterial({ color: new THREE.Color(.52,.32,.18), side: THREE.DoubleSide })
      );
      warmStrip.position.set(16, 5, 12); warmStrip.lookAt(0, 0, 0);
      envScene.add(warmStrip);
      const cyanStrip = new THREE.Mesh(
        new THREE.PlaneGeometry(36, 6),
        new THREE.MeshBasicMaterial({ color: new THREE.Color(0.12,.26,.46), side: THREE.DoubleSide })
      );
      cyanStrip.position.set(-16, 3, -12); cyanStrip.lookAt(0, 0, 0);
      envScene.add(cyanStrip);
      const groundBounce = new THREE.Mesh(
        new THREE.PlaneGeometry(60, 60),
        new THREE.MeshBasicMaterial({ color: new THREE.Color(0.044,.036,.042), side: THREE.DoubleSide })
      );
      groundBounce.position.set(0, -10, 0); groundBounce.rotation.x = -Math.PI / 2;
      envScene.add(groundBounce);

      const pmrem = new THREE.PMREMGenerator(r);
      try {
        return pmrem.fromScene(envScene, 0.04).texture;
      } finally {
        pmrem.dispose();
        envScene.traverse(node => {
          node.geometry?.dispose();
          node.material?.dispose();
        });
      }
    }


    // Shared Bright Futuristic Material Palette (calibrated for crisp daylight contrast)
    let MATS = {};
    function initMaterials() {
      const oak = makeWoodPlankTextures('#b88e63', '#8c653e', '#a37a50', 3, 3);
      const walnut = makeWoodPlankTextures('#946b45', '#69482b', '#805a38', 2.5, 2.5);
      const teakDeck = makeWoodPlankTextures('#a67e57', '#7a5a3c', '#916c49', 2.5, 2.5);
      const fluted = makeFlutedSlatTextures('#b38d68', '#78593c');
      const boucle = makeBoucleTextures('#e6e1d8');
      const marbleTex = makeCarraraMarbleTexture();
      const plasterTex = makeFineGrainTexture('#e5ebf2', 5, 5);
      const panelPearl = makeArchPanelTextures('#dce4ee', '#94a3b8', 4, 2, 2, 1);
      const panelSilver = makeArchPanelTextures('#b8c5d6', '#7a8a9e', 4, 4, 2, 2);
      const panelStone = makeArchPanelTextures('#cfd8e3', '#94a3b8', 3, 3, 2, 2);
      const panelSlate = makeArchPanelTextures('#283446', '#161e2b', 4, 2, 2, 1);
      const plushBump = makeBoucleTextures('#808080').bumpMap;

      MATS = {
        aeroPearlSlab: new THREE.MeshStandardMaterial({
          map: panelPearl.map, bumpMap: panelPearl.bumpMap, bumpScale: 0.025,
          color: '#e2e9f1', roughness: 0.34, metalness: 0.16
        }),
        whiteArch: new THREE.MeshStandardMaterial({ map: plasterTex, color: '#e6ecf3', roughness: 0.52, metalness: 0.06 }),
        warmPlaster: new THREE.MeshStandardMaterial({ map: plasterTex, color: '#dfd8cc', roughness: 0.58, metalness: 0.04 }),
        concreteGrey: new THREE.MeshStandardMaterial({
          map: panelStone.map, bumpMap: panelStone.bumpMap, bumpScale: 0.032,
          color: '#cfd8e3', roughness: 0.56, metalness: 0.12
        }),
        basalt: new THREE.MeshStandardMaterial({
          map: panelStone.map, bumpMap: panelStone.bumpMap, bumpScale: 0.028,
          color: '#c2cddb', roughness: 0.50, metalness: 0.18
        }),
        travertine: new THREE.MeshStandardMaterial({ map: makeFineGrainTexture('#dbd2c3', 10, 4), color: '#ded6c8', roughness: 0.54, metalness: 0.05 }),
        oakFloor: new THREE.MeshStandardMaterial({ map: oak.map, bumpMap: oak.bumpMap, bumpScale: 0.022, roughness: 0.38, metalness: 0.05 }),
        walnutWood: new THREE.MeshStandardMaterial({ map: walnut.map, bumpMap: walnut.bumpMap, bumpScale: 0.024, roughness: 0.38, metalness: 0.08 }),
        teakDeck: new THREE.MeshStandardMaterial({ map: teakDeck.map, bumpMap: teakDeck.bumpMap, bumpScale: 0.024, roughness: 0.48, metalness: 0.06 }),
        flutedWalnut: new THREE.MeshStandardMaterial({ map: fluted.map, bumpMap: fluted.bumpMap, bumpScale: 0.075, roughness: 0.42, metalness: 0.12 }),
        marble: new THREE.MeshPhysicalMaterial({ map: marbleTex, color: '#eef2f7', roughness: 0.14, metalness: 0.04, clearcoat: 0.85, clearcoatRoughness: 0.08 }),
        boucleCream: new THREE.MeshStandardMaterial({ map: boucle.map, color: '#eae5dc', bumpMap: boucle.bumpMap, bumpScale: 0.03, roughness: 0.9, metalness: 0.02 }),
        terracottaLinen: new THREE.MeshStandardMaterial({ color: '#d46a4d', bumpMap: boucle.bumpMap, bumpScale: 0.026, roughness: 0.86, metalness: 0.02 }),
        slateFabric: new THREE.MeshStandardMaterial({ color: '#3b82f6', bumpMap: boucle.bumpMap, bumpScale: 0.024, roughness: 0.84, metalness: 0.04 }),
        charcoalCab: new THREE.MeshStandardMaterial({ color: '#334155', roughness: 0.36, metalness: 0.35 }),
        darkAlum: new THREE.MeshStandardMaterial({
          map: panelSlate.map, bumpMap: panelSlate.bumpMap, bumpScale: 0.022,
          color: '#283446', roughness: 0.32, metalness: 0.72
        }),
        brushedTitanium: new THREE.MeshStandardMaterial({
          map: panelSilver.map, bumpMap: panelSilver.bumpMap, bumpScale: 0.02,
          color: '#b8c5d6', roughness: 0.24, metalness: 0.76
        }),
        brushedBrass: new THREE.MeshStandardMaterial({ color: '#d4a14c', roughness: 0.24, metalness: 0.9 }),
        carbonWall: new THREE.MeshStandardMaterial({ map: makeFineGrainTexture('#293548', 10, 6), color: '#293548', roughness: 0.32, metalness: 0.5 }),
        solarGlass: new THREE.MeshPhysicalMaterial({
          color: '#1e3a8a', roughness: 0.12, metalness: 0.6, clearcoat: 1.0, clearcoatRoughness: 0.06
        }),
        archGlass: new THREE.MeshPhysicalMaterial({
          color: '#7dd3fc', transparent: true, opacity: 0.22, roughness: 0.04, metalness: 0.18,
          ior: 1.52, reflectivity: 0.95, clearcoat: 1.0, side: THREE.DoubleSide
        }),
        smokedGlass: new THREE.MeshPhysicalMaterial({
          color: '#38bdf8', transparent: true, opacity: 0.34, roughness: 0.05, metalness: 0.22,
          clearcoat: 1.0, side: THREE.DoubleSide
        }),
        waterMirror: new THREE.MeshPhysicalMaterial({
          color: '#0284c7', emissive: '#0369a1', emissiveIntensity: 0.16, roughness: 0.04, metalness: 0.35,
          clearcoat: 1.0, clearcoatRoughness: 0.02, transparent: true, opacity: 0.84
        }),
        foliageDeep: new THREE.MeshStandardMaterial({ color: '#1e5624', roughness: 0.82, metalness: 0.02 }),
        foliageOlive: new THREE.MeshStandardMaterial({ color: '#3b8233', roughness: 0.78, metalness: 0.02 }),
        terrazzo3F: new THREE.MeshStandardMaterial({ map: makeFineGrainTexture('#d5dde8', 10, 5), color: '#d8e0ea', roughness: 0.22, metalness: 0.12 }),
        plasmaCyan: new THREE.MeshStandardMaterial({ color: '#7dd3fc', emissive: '#0ea5e9', emissiveIntensity: 0.65, roughness: 0.14 }),
        warmAccent: new THREE.MeshStandardMaterial({ color: '#fde68a', emissive: '#f59e0b', emissiveIntensity: 0.65, roughness: 0.2 }),
        plushBump
      };
      emissiveAccents.push({ mat: MATS.plasmaCyan, day: 0.65, night: 1.55 });
      emissiveAccents.push({ mat: MATS.warmAccent, day: 0.65, night: 1.65 });
    }
