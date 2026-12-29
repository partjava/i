'use strict';
    function createModernEVSedan(paintHex = '#f8fafc', isMetallic = false) {
      const car = new THREE.Group();
      const paintMat = new THREE.MeshPhysicalMaterial({
        color: paintHex,
        metalness: isMetallic ? 0.82 : 0.32,
        roughness: isMetallic ? 0.34 : 0.27,
        clearcoat: 1.0,
        clearcoatRoughness: 0.22
      });
      const carbonMat = MATS.carbonWall;
      const darkTrim = new THREE.MeshStandardMaterial({ color: '#111827', roughness: 0.34, metalness: 0.65 });
      const glassCabinMat = new THREE.MeshPhysicalMaterial({
        color: '#071426', roughness: 0.03, metalness: 0.42, transparent: true, opacity: 0.84,
        clearcoat: 1.0, clearcoatRoughness: 0.02
      });
      const tireMat = new THREE.MeshStandardMaterial({ color: '#14171c', roughness: 0.88 });
      const rimMat = new THREE.MeshStandardMaterial({ color: '#d8e0e8', metalness: 0.94, roughness: 0.16 });
      const discMat = new THREE.MeshStandardMaterial({ color: '#64748b', metalness: 0.92, roughness: 0.35 });
      const caliperMat = new THREE.MeshStandardMaterial({ color: '#ef4444', roughness: 0.28, metalness: 0.48 });
      const headMat = new THREE.MeshStandardMaterial({
        color: '#f0f9ff', emissive: '#7dd3fc', emissiveIntensity: 1.6, roughness: 0.08
      });
      const tailMat = new THREE.MeshStandardMaterial({
        color: '#fb7185', emissive: '#e11d48', emissiveIntensity: 1.5, roughness: 0.12
      });
      const ringMat = new THREE.MeshStandardMaterial({
        color: '#7dd3fc', emissive: '#0284c7', emissiveIntensity: 0.8, roughness: 0.15
      });
      emissiveAccents.push({ mat: headMat, day: 0.75, night: 2.0 });
      emissiveAccents.push({ mat: tailMat, day: 0.7, night: 1.9 });
      emissiveAccents.push({ mat: ringMat, day: 0.25, night: 1.0 });

      // 1) Carbon Fiber Front Splitter, Side Skirts & Quad-Strake Rear Diffuser
      const floorPan = new THREE.Mesh(new RoundedBoxGeometry(4.46, 0.09, 1.92, 2, 0.025), carbonMat);
      floorPan.position.set(0, 0.23, 0); floorPan.castShadow = true;
      car.add(floorPan);
      const splitter = new THREE.Mesh(new RoundedBoxGeometry(0.46, 0.04, 1.98, 2, 0.015), carbonMat);
      splitter.position.set(2.14, 0.21, 0);
      car.add(splitter);
      [-0.45, -0.15, 0.15, 0.45].forEach((dz) => {
        const strake = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.18, 0.03), darkTrim);
        strake.position.set(-2.16, 0.30, dz);
        car.add(strake);
      });

      // 2) True Continuous Aerodynamic Wedge Coupe Body (ExtrudeGeometry)
      const bodyShape = new THREE.Shape();
      bodyShape.moveTo(2.24, 0.25);
      bodyShape.lineTo(2.22, 0.50);
      bodyShape.quadraticCurveTo(1.88, 0.68, 0.96, 0.76);
      bodyShape.lineTo(-0.88, 0.86);
      bodyShape.quadraticCurveTo(-1.72, 0.90, -2.18, 0.80);
      bodyShape.lineTo(-2.22, 0.42);
      bodyShape.lineTo(-2.08, 0.25);
      bodyShape.closePath();
      const bodyGeo = new THREE.ExtrudeGeometry(bodyShape, {
        depth: 1.66, bevelEnabled: true, bevelThickness: 0.08, bevelSize: 0.04, bevelSegments: 4
      });
      bodyGeo.translate(0, 0, -0.83);
      const bodyMesh = new THREE.Mesh(bodyGeo, paintMat);
      bodyMesh.castShadow = true; bodyMesh.receiveShadow = true;
      car.add(bodyMesh);

      // 3) Sculpted Wheel-Arch Flares + Carbon Side Air-Intake Blades
      [[1.36, 0.89], [1.36, -0.89], [-1.36, 0.89], [-1.36, -0.89]].forEach(([fx, fz]) => {
        const arch = new THREE.Mesh(new THREE.TorusGeometry(0.41, 0.075, 8, 20, Math.PI), paintMat);
        arch.position.set(fx, 0.38, fz);
        arch.scale.set(1.12, 1.0, 1.45);
        arch.castShadow = true;
        car.add(arch);
      });
      [-0.90, 0.90].forEach((sz) => {
        const vent = new THREE.Mesh(new THREE.BoxGeometry(0.86, 0.22, 0.08), darkTrim);
        vent.position.set(0.18, 0.48, sz); vent.rotation.z = -0.06;
        const blade = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.3, 0.11), carbonMat);
        blade.position.set(-0.34, 0.56, sz); blade.rotation.z = 0.24;
        car.add(vent, blade);
      });

      // 4) Low-Slung Wraparound Glass Fastback Canopy + Visible Bucket Seats & HUD
      const seatMat = new THREE.MeshStandardMaterial({ color: '#1e293b', roughness: 0.7 });
      [-0.35, 0.35].forEach((sz) => {
        const seatBack = new THREE.Mesh(new RoundedBoxGeometry(0.13, 0.38, 0.32, 2, 0.04), seatMat);
        seatBack.position.set(-0.26, 0.86, sz); seatBack.rotation.z = 0.32;
        car.add(seatBack);
      });
      const dashStrip = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.032, 1.06), MATS.plasmaCyan);
      dashStrip.position.set(0.62, 0.82, 0);
      car.add(dashStrip);

      const glassShape = new THREE.Shape();
      glassShape.moveTo(0.92, 0.74);
      glassShape.quadraticCurveTo(0.32, 1.24, -0.32, 1.22);
      glassShape.quadraticCurveTo(-1.18, 1.18, -1.86, 0.86);
      glassShape.lineTo(-1.72, 0.76);
      glassShape.closePath();
      const glassGeo = new THREE.ExtrudeGeometry(glassShape, {
        depth: 1.44, bevelEnabled: true, bevelThickness: 0.06, bevelSize: 0.03, bevelSegments: 4
      });
      glassGeo.translate(0, 0, -0.72);
      const canopy = new THREE.Mesh(glassGeo, glassCabinMat);
      canopy.castShadow = true;
      car.add(canopy);

      // Painted roof spine + aerodynamic side mirrors
      const roofCap = new THREE.Mesh(new RoundedBoxGeometry(1.06, 0.045, 1.14, 3, 0.02), paintMat);
      roofCap.position.set(-0.34, 1.21, 0);
      car.add(roofCap);
      [-0.99, 0.99].forEach((mz) => {
        const arm = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.032, 0.14), darkTrim);
        arm.position.set(0.66, 0.84, mz);
        const cap = new THREE.Mesh(new RoundedBoxGeometry(0.2, 0.07, 0.13, 2, 0.02), paintMat);
        cap.position.set(0.64, 0.86, mz * 1.04);
        car.add(arm, cap);
      });

      // 5) Twin-Pylon Active Carbon Rear GT Wing
      [-0.48, 0.48].forEach((pz) => {
        const pylon = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.24, 0.04), darkTrim);
        pylon.position.set(-2.02, 0.96, pz);
        car.add(pylon);
      });
      const wingBlade = new THREE.Mesh(new RoundedBoxGeometry(0.42, 0.04, 1.84, 2, 0.015), carbonMat);
      wingBlade.position.set(-2.12, 1.10, 0); wingBlade.rotation.z = 0.14; wingBlade.castShadow = true;
      const endPlateL = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.18, 0.03), darkTrim);
      endPlateL.position.set(-2.12, 1.10, -0.92);
      const endPlateR = endPlateL.clone(); endPlateR.position.z = 0.92;
      car.add(wingBlade, endPlateL, endPlateR);

      // 6) Matrix Quad-Projector LED Headlights + Full-Width Smoked Taillight Bar
      [-0.64, -0.44, 0.44, 0.64].forEach((lz) => {
        const lens = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.04, 0.14), headMat);
        lens.position.set(2.22, 0.48, lz);
        car.add(lens);
      });
      const drlBar = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.026, 1.56), headMat);
      drlBar.position.set(2.25, 0.51, 0);
      const tailHousing = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.085, 1.66), darkTrim);
      tailHousing.position.set(-2.19, 0.72, 0);
      const tailBar = new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.04, 1.58), tailMat);
      tailBar.position.set(-2.24, 0.72, 0);
      car.add(drlBar, tailHousing, tailBar);

      // 7) 4 Detailed 5-Spoke Turbine Wheels with Drilled Brake Rotors & Red Calipers
      [[1.36, 0.95], [1.36, -0.95], [-1.36, 0.95], [-1.36, -0.95]].forEach(([wx, wz]) => {
        const wg = new THREE.Group();
        wg.position.set(wx, 0.36, wz);
        const sideSign = wz > 0 ? 1 : -1;
        const tire = new THREE.Mesh(new THREE.CylinderGeometry(0.36, 0.36, 0.28, 28), tireMat);
        tire.rotation.x = Math.PI / 2; tire.castShadow = true;
        const barrel = new THREE.Mesh(new THREE.CylinderGeometry(0.255, 0.255, 0.285, 22), darkTrim);
        barrel.rotation.x = Math.PI / 2;
        const disc = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.2, 0.04, 18), discMat);
        disc.rotation.x = Math.PI / 2; disc.position.z = sideSign * 0.04;
        const cal = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.16, 0.09), caliperMat);
        cal.position.set(-0.11, 0.04, sideSign * 0.075);
        wg.add(tire, barrel, disc, cal);
        for (let s = 0; s < 5; s++) {
          const sa = (s / 5) * Math.PI * 2;
          const spoke = new THREE.Mesh(new THREE.BoxGeometry(0.048, 0.24, 0.03), rimMat);
          spoke.position.set(Math.sin(sa) * 0.125, Math.cos(sa) * 0.125, sideSign * 0.13);
          spoke.rotation.z = -sa + 0.22;
          wg.add(spoke);
        }
        const hub = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.055, 0.04, 12), rimMat);
        hub.rotation.x = Math.PI / 2; hub.position.z = sideSign * 0.135;
        const rimEdge = new THREE.Mesh(new THREE.TorusGeometry(0.245, 0.012, 8, 28), ringMat);
        rimEdge.position.z = sideSign * 0.145;
        wg.add(hub, rimEdge);
        car.add(wg);
      });

      const hitMesh = new THREE.Mesh(new THREE.BoxGeometry(4.65, 1.45, 2.25), new THREE.MeshBasicMaterial({ visible: false }));
      hitMesh.position.y = 0.72;
      hitMesh.userData = { evIndex: evCars.length };
      car.add(hitMesh);

      evCars.push({ group: car, hitMesh, headMat, tailMat, ringMat, flashTimer: 0 });
      return car;
    }

    function createWirelessChargePad(x, z, rotY = 0) {
      const pg = new THREE.Group();
      const base = new THREE.Mesh(new THREE.CylinderGeometry(2.15, 2.3, 0.04, 6), MATS.brushedTitanium);
      base.scale.set(1.22, 1, 0.62);
      const padMat = new THREE.MeshStandardMaterial({
        color: '#7dd3fc', emissive: '#0ea5e9', emissiveIntensity: 1.4, roughness: 0.15
      });
      chargePads.push(padMat);
      emissiveAccents.push({ mat: padMat, day: 0.7, night: 1.8 });
      const ring = new THREE.Mesh(new THREE.TorusGeometry(1.45, 0.032, 8, 6), padMat);
      ring.rotation.x = Math.PI / 2; ring.scale.set(1.25, 0.68, 1); ring.position.y = 0.03;
      const core = new THREE.Mesh(new THREE.TorusGeometry(0.75, 0.024, 8, 6), padMat);
      core.rotation.x = Math.PI / 2; core.scale.set(1.25, 0.68, 1); core.position.y = 0.03;
      pg.add(base, ring, core);
      pg.position.set(x, -0.055, z);
      pg.rotation.y = rotY;
      return pg;
    }

function fitTrafficCar(g,paint,glass,head,tail,suv){
  const part=(shape,mat,x,y,z)=>{
    const m=new THREE.Mesh(shape,mat);m.position.set(x,y,z);g.add(m);return m;
  };
  part(new RoundedBoxGeometry(1.84,.62,4.26,2,.24),paint,0,.59,0);
  const roof=new RoundedBoxGeometry(1.62,suv?.77:.58,suv?2.81:2.46,2,.22);
  const p=roof.attributes.position;
  for(let i=0;i<p.count;i++)p.setZ(i,p.getZ(i)*(1-p.getY(i)*(suv?.32:.68)));
  roof.computeVertexNormals();
  part(roof,glass,0,1.02,-.21);
  part(new RoundedBoxGeometry(1.31,.065,suv?2.05:1.58),paint,0,suv?1.4:1.31,-.23);
  const tire=new THREE.MeshStandardMaterial({color:0x131722});
  for(const side of [-1,1]){
    part(new RoundedBoxGeometry(.6,.082,.11),head,side*.51,.68,2.1);
    for(const z of [-1.36,1.36]){
      part(new THREE.CylinderGeometry(.315,.315,.21,14),tire,.86*side,.313,z).rotation.z=Math.PI/2;
      part(new THREE.CylinderGeometry(.18,.18,.025,12),paint,.97*side,.313,z).rotation.z=Math.PI/2;
    }
  }
  part(new THREE.BoxGeometry(1.55,.072,.08),tail,0,.68,-2.12);

  const amber=new THREE.MeshBasicMaterial({color:0xff920a});
  amber.color.multiplyScalar(3);
  const blink=g.userData.blink=new THREE.Group();
  g.add(blink);
  for(const z of [-2.07,2.07]){
    const lamp=new THREE.Mesh(new THREE.BoxGeometry(.21,.093,.12),amber);
    lamp.position.set(0,.68,z);blink.add(lamp);
  }
  const red=new THREE.MeshBasicMaterial({color:0xff1806});
  red.color.multiplyScalar(4);
  g.userData.brakes=part(new THREE.BoxGeometry(1.52,.086,.033),red,0,.68,-2.166);
}
