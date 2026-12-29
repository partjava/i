'use strict';
    function buildHoloShieldAndScan() {
      shieldGroup = new THREE.Group();
      const domeGeo = new THREE.SphereGeometry(18.6, 26, 18, 0, Math.PI * 2, 0, Math.PI * 0.56);
      shieldShellMat = new THREE.MeshBasicMaterial({
        color: '#38bdf8', wireframe: true, transparent: true, opacity: 0.0, depthWrite: false
      });
      const domeWire = new THREE.Mesh(domeGeo, shieldShellMat);
      domeWire.position.set(-0.3, -0.35, 1.0);
      domeWire.scale.set(1.06, 0.86, 0.92);

      const domeGlass = new THREE.Mesh(
        domeGeo,
        new THREE.MeshBasicMaterial({
          color: '#0ea5e9', transparent: true, opacity: 0.055, side: THREE.DoubleSide, depthWrite: false
        })
      );
      domeGlass.position.copy(domeWire.position);
      domeGlass.scale.copy(domeWire.scale);
      shieldGroup.add(domeWire, domeGlass);
      shieldGroup.visible = false;
      scene.add(shieldGroup);

      // Subtle Dual Laser Scan Wave Ring sweeping from plinth to penthouse (triggered by shield)
      scanRingMesh = new THREE.Group();
      const sOuter = new THREE.Mesh(
        new THREE.TorusGeometry(16.6, 0.032, 8, 96),
        new THREE.MeshBasicMaterial({ color: '#7dd3fc', transparent: true, opacity: 0.85, depthWrite: false })
      );
      sOuter.rotation.x = Math.PI / 2;
      const sInner = new THREE.Mesh(
        new THREE.TorusGeometry(15.9, 0.018, 6, 96),
        new THREE.MeshBasicMaterial({ color: '#38bdf8', transparent: true, opacity: 0.55, depthWrite: false })
      );
      sInner.rotation.x = Math.PI / 2;
      const sDisc = new THREE.Mesh(
        new THREE.CircleGeometry(16.5, 64),
        new THREE.MeshBasicMaterial({ color: '#38bdf8', transparent: true, opacity: 0.045, side: THREE.DoubleSide, depthWrite: false })
      );
      sDisc.rotation.x = -Math.PI / 2;
      scanRingMesh.add(sOuter, sInner, sDisc);
      scanRingMesh.position.set(-0.3, 0.0, 0.6);
      scanRingMesh.visible = false;
      scene.add(scanRingMesh);
    }
