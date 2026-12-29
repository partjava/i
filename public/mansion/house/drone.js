'use strict';
    /**
     * 写实四旋翼倾转侦察无人机 (Carbon-Ti Body, EO/IR Gimbal Camera, Spinning Blades, Nav Strobes)
     */
    function buildPatrolDrone() {
      droneGroup = new THREE.Group();
      droneRotors = [];
      const body = new THREE.Mesh(new RoundedBoxGeometry(0.72, 0.16, 0.42, 3, 0.05), MATS.aeroPearlSlab);
      body.castShadow = true;
      const topShell = new THREE.Mesh(new RoundedBoxGeometry(0.54, 0.09, 0.3, 2, 0.03), MATS.brushedTitanium);
      topShell.position.set(-0.04, 0.1, 0);
      // Spherical EO/IR optical gimbal nose pod
      const gimbal = new THREE.Mesh(new THREE.SphereGeometry(0.095, 14, 12), MATS.charcoalCab);
      gimbal.position.set(0.32, -0.06, 0);
      const lens = new THREE.Mesh(new THREE.CircleGeometry(0.05, 12), MATS.plasmaCyan);
      lens.rotation.y = Math.PI / 2; lens.position.set(0.41, -0.06, 0);
      droneGroup.add(body, topShell, gimbal, lens);

      // 4 Carbon arms + Ducted Shrouds + High-Speed Translucent Rotor Discs + Red/Green Nav Lights
      const bladeMat = new THREE.MeshBasicMaterial({ color: '#cbd5e1', transparent: true, opacity: 0.45, side: THREE.DoubleSide });
      [[-0.46, 0.34, '#ef4444'], [0.46, 0.34, '#22c55e'], [-0.46, -0.34, '#ef4444'], [0.46, -0.34, '#22c55e']].forEach(([rx, rz, navCol]) => {
        const arm = new THREE.Mesh(new THREE.BoxGeometry(0.34, 0.038, 0.048), MATS.carbonWall);
        arm.position.set(rx * 0.6, 0.02, rz * 0.6);
        arm.rotation.y = Math.atan2(rz, rx);
        const duct = new THREE.Mesh(new THREE.TorusGeometry(0.19, 0.026, 8, 24), MATS.darkAlum);
        duct.rotation.x = Math.PI / 2; duct.position.set(rx, 0.04, rz);
        const hub = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.04, 0.06, 8), MATS.brushedTitanium);
        hub.position.set(rx, 0.04, rz);
        const rotor = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.008, 0.04), bladeMat);
        rotor.position.set(rx, 0.062, rz);
        droneRotors.push(rotor);
        const disc = new THREE.Mesh(new THREE.CircleGeometry(0.165, 18), new THREE.MeshBasicMaterial({ color: '#7dd3fc', transparent: true, opacity: 0.14, side: THREE.DoubleSide }));
        disc.rotation.x = Math.PI / 2; disc.position.set(rx, 0.055, rz);
        const navLed = new THREE.Mesh(new THREE.SphereGeometry(0.026, 8, 8), new THREE.MeshBasicMaterial({ color: navCol }));
        navLed.position.set(rx + (rx > 0 ? 0.19 : -0.19), 0.04, rz);
        droneGroup.add(arm, duct, hub, rotor, disc, navLed);
      });

      const cone = new THREE.Mesh(
        new THREE.ConeGeometry(0.75, 2.0, 22, 1, true),
        new THREE.MeshBasicMaterial({ color: '#38bdf8', transparent: true, opacity: 0.08, side: THREE.DoubleSide, depthWrite: false })
      );
      cone.position.y = -1.1;
      droneGroup.add(cone);

      droneGroup.position.set(-9.6, F3_Y + 1.45, 3.6);
      scene.add(droneGroup);
    }
