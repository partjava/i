'use strict';
function buildWaterfrontDistrict(paint,ivory,graphite,brass,white,ice){
  districtGroup=new THREE.Group();
  scene.add(districtGroup);
  const dBox=(mat,x,y,z,w,h,d,cast=false,recv=false)=>{
    const m=new THREE.Mesh(new THREE.BoxGeometry(w,h,d),mat);
    m.position.set(x,y,z);m.castShadow=cast;m.receiveShadow=recv;
    districtGroup.add(m);return m;
  };
  const seawallStone=paint('#575d63',.76,.12);
  const promenadeStone=paint('#8f8b82',.74,.08);
  const roadAsphalt=calendar.road=paint('#2a2f36',.84,.08);
  roadAsphalt.userData.asphalt=true;
  const roadMarking=paint('#c3c7c4',.75,.04);
  const parkLawn=calendar.lawn=paint('#364d37',.92,.02);
  const curbStone=paint('#9d988f',.72,.06);
  const courtWallMat=paint('#6e6b64',.80,.06);
  const coreDarkMat=paint('#1f2733',.85,.08);
  const cableMat=paint('#cfd6de',.32,.78);
  const quayGlowMat=new THREE.MeshStandardMaterial({color:'#ffdfb3',emissive:'#ffae5a',emissiveIntensity:1.1,roughness:.25});
  const lampGlowMat=new THREE.MeshStandardMaterial({color:'#fff0d2',emissive:'#ffbe6b',emissiveIntensity:1.5,roughness:.15});
  const beaconMat=new THREE.MeshStandardMaterial({color:'#fda4af',emissive:'#f43f5e',emissiveIntensity:2.0,roughness:.2});
  emissiveAccents.push({mat:quayGlowMat,day:.20,night:1.15});
  emissiveAccents.push({mat:lampGlowMat,day:.38,night:2.2});
  emissiveAccents.push({mat:beaconMat,day:.6,night:2.4});

  const nGlass=makeNeighborGlassTexture();
  const neighborGlassMat=new THREE.MeshStandardMaterial({
    color:'#cfd8e0',map:nGlass.map,emissive:'#ffd49c',emissiveMap:nGlass.emissiveMap,
    emissiveIntensity:.55,roughness:.16,metalness:.42
  });
  emissiveAccents.push({mat:neighborGlassMat,day:.14,night:.78});

  const mrTex=makeMidRiseTexture();
  const midRiseIvoryMat=new THREE.MeshStandardMaterial({
    color:'#ebe4d7',map:mrTex.map,emissive:'#ffd49a',emissiveMap:mrTex.emissiveMap,
    emissiveIntensity:.65,roughness:.30,metalness:.36
  });
  const midRiseSilverMat=new THREE.MeshStandardMaterial({
    color:'#cbd6e0',map:mrTex.map,emissive:'#cfe8ff',emissiveMap:mrTex.emissiveMap,
    emissiveIntensity:.58,roughness:.24,metalness:.48
  });
  emissiveAccents.push({mat:midRiseIvoryMat,day:.08,night:.72});
  emissiveAccents.push({mat:midRiseSilverMat,day:.08,night:.72});

  // Part A: Bridge A — West vehicular causeway + raised teak pedestrian boardwalk (x: -13.9 .. -29.2)
  dBox(roadAsphalt,-21.35,-.105,7.05,15.52,.14,3.7,false,true);
  // Single-lane residential access, with inset edge lights and a raised footpath.
  for(const z of [5.36,8.74]){
    dBox(roadMarking,-21.4,-.03,z,15.15,.008,.068);
    for(let i=0;i<7;i++)dBox(quayGlowMat,-14.25-i*2.37,.023,z===5.36?5.12:8.88,.36,.025,.12);
  }
  for(const z of [4.9,10.02])dBox(quayGlowMat,-21.55,.53,z,15.4,.023,.074);
  dBox(curbStone,-21.55,-.05,5.12,15.6,.12,.22,false,true);
  dBox(curbStone,-21.55,-.05,8.88,15.6,.12,.22,false,true);
  dBox(MATS.teakDeck,-21.35,-.08,9.50,15.52,.12,1.25,false,true);
  dBox(graphite,-21.55,-.35,7.43,15.6,.36,5.3,true,true);
  dBox(quayGlowMat,-21.55,-.52,4.82,15.4,.04,.055);
  dBox(quayGlowMat,-21.55,-.52,10.04,15.4,.04,.055);
  for(const px of [-18.5,-24.5]){
    dBox(seawallStone,px,-1.05,5.65,.95,1.35,.95);
    dBox(seawallStone,px,-1.05,9.25,.95,1.35,.95);
  }
  for(const rz of [4.90,10.02]){
    dBox(brass,-21.55,.56,rz,15.4,.055,.065);
    dBox(MATS.archGlass,-21.55,.26,rz,15.3,.54,.035);
    for(let i=0;i<=6;i++)dBox(brass,-14.1-i*2.45,.26,rz,.09,.62,.09);
  }

  // Part B: Bridge B — East scenic pedestrian footbridge (x: 13.1 .. 29.5)
  dBox(MATS.teakDeck,21.3,-.10,6.8,16.6,.12,2.55,false,true);
  dBox(brass,21.3,-.06,5.52,16.6,.08,.12);
  dBox(brass,21.3,-.06,8.08,16.6,.08,.12);
  dBox(graphite,21.3,-.34,6.8,16.6,.34,2.45,true,true);
  dBox(quayGlowMat,21.3,-.49,5.56,16.4,.04,.055);
  dBox(quayGlowMat,21.3,-.49,8.04,16.4,.04,.055);
  for(const px of [18.0,24.5]){
    dBox(seawallStone,px,-1.05,6.05,.72,1.35,.72);
    dBox(seawallStone,px,-1.05,7.55,.72,1.35,.72);
  }
  for(const rz of [5.58,8.02]){
    dBox(brass,21.3,.52,rz,16.4,.05,.055);
    dBox(MATS.archGlass,21.3,.24,rz,16.3,.50,.035);
    for(let i=0;i<=6;i++)dBox(brass,13.4+i*2.62,.24,rz,.08,.56,.08);
  }

  // Part B2: Bridge C — North rear promenade bridge (3rd direct villa link, x: -0.27, z: -9.5 .. -24.5)
  dBox(promenadeStone,-0.27,-.08,-8.9,3.3,.08,1.6,false,true);
  dBox(MATS.teakDeck,-0.27,-.10,-17.0,3.2,.12,15.2,false,true);
  dBox(brass,-1.86,-.06,-17.0,.12,.08,15.2);
  dBox(brass,1.32,-.06,-17.0,.12,.08,15.2);
  dBox(graphite,-0.27,-.34,-17.0,3.1,.34,15.2,true,true);
  dBox(quayGlowMat,-1.80,-.49,-17.0,.055,.04,15.0);
  dBox(quayGlowMat,1.26,-.49,-17.0,.055,.04,15.0);
  for(const pz of [-14.2,-19.8]){
    dBox(seawallStone,-1.15,-1.05,pz,.72,1.35,.72);
    dBox(seawallStone,0.61,-1.05,pz,.72,1.35,.72);
  }
  for(const rx of [-1.80,1.26]){
    dBox(brass,rx,.52,-17.0,.055,.05,15.0);
    dBox(MATS.archGlass,rx,.24,-17.0,.035,.50,14.9);
    for(let i=0;i<=5;i++)dBox(brass,rx,.24,-10.0-i*2.8,.08,.56,.08);
  }

  // Part C: Landscaped ~30m-wide coastal peninsula strips (non-overlapping seawalls)
  // West Coastal Strip (x: -29.0 .. -60.0, z: -24.5 .. +30.0 — zero overlap with North strip)
  dBox(seawallStone,-44.5,-.95,2.75,31.0,1.74,54.5,false,true);
  dBox(brass,-29.02,-.06,-10.15,.18,.12,28.7);
  dBox(brass,-29.02,-.06,20.1,.18,.12,19.8);
  dBox(brass,-59.98,-.06,-26.4,.18,.12,59.2);
  dBox(brass,-59.98,-.06,20.45,.18,.12,19.1);
  dBox(brass,-44.5,-.06,29.98,31.0,.12,.18);
  dBox(quayGlowMat,-28.92,-.42,2.5,.06,.055,54.0);
  dBox(promenadeStone,-31.3,-.06,-12.625,4.6,.05,33.75,false,true);
  dBox(promenadeStone,-31.3,-.06,19.925,4.6,.05,20.15,false,true);
  dBox(roadAsphalt,-38.0,-.055,-0.75,8.8,.04,57.5,false,true);
  for(let z=-26;z<=25;z+=6.0)if(Math.abs(z-7.05)>6)dBox(roadMarking,-38.0,-.032,z,.14,.012,2.6);
  // T-junction asphalt apron, crosswalk stripes & low architectural gate pillars at Bridge A throat
  dBox(roadAsphalt,-31.5,-.052,7.05,5.2,.04,5.6,false,true);
  for(let i=0;i<4;i++)dBox(roadMarking,-30.2,-.029,5.65+i*.88,1.15,.012,.38);
  for(const gz of [4.35,10.55]){
    dBox(seawallStone,-29.8,.52,gz,.48,1.15,.48);
    dBox(brass,-29.8,1.12,gz,.54,.07,.54);
    dBox(quayGlowMat,-29.55,.52,gz,.04,.72,.08);
  }
  dBox(curbStone,-42.5,-.045,-13.125,.28,.08,32.75);
  dBox(curbStone,-42.5,-.045,20.175,.28,.08,18.65);
  dBox(parkLawn,-51.2,-.05,-13.125,17.2,.07,32.75,false,true);
  dBox(parkLawn,-51.2,-.05,20.175,17.2,.07,18.65,false,true);
  // Flush West connector road directly opposite Bridge A (z=7.05 -> 4-way intersection)
  dBox(roadAsphalt,-51.0,-.055,7.05,18.0,.04,7.6,false,true);
  for(let x=-57.5;x<=-46;x+=4.2)dBox(roadMarking,x,-.032,7.05,2.0,.012,.14);
  dBox(curbStone,-51.0,-.045,3.15,17.6,.08,.24);
  dBox(curbStone,-51.0,-.045,10.95,17.6,.08,.24);
  for(let i=0;i<5;i++)dBox(roadMarking,-43.2,-.030,4.45+i*1.3,1.25,.012,.42);

  // North Bayfront Strip (x: -60.0 .. +59.0, z: -24.5 .. -56.0)
  dBox(seawallStone,-0.5,-.95,-40.25,119.0,1.74,31.5,false,true);
  dBox(brass,.25,-.06,-24.52,58.8,.12,.18);
  dBox(brass,-47.0,-.06,-55.98,10.0,.12,.18);
  dBox(brass,-2.95,-.06,-55.98,62.1,.12,.18);
  dBox(brass,44.4,-.06,-55.98,15.0,.12,.18);
  dBox(quayGlowMat,.25,-.42,-24.42,58.5,.055,.06);
  dBox(promenadeStone,0.95,-.06,-27.0,68.9,.05,5.0,false,true);
  dBox(roadAsphalt,-.1,-.055,-33.9,118.2,.04,8.8,false,true);
  for(let x=-28;x<=56;x+=6.5)if(Math.abs(x-32.5)>7.0&&x<51)dBox(roadMarking,x,-.032,-33.9,2.8,.012,.14);
  // NW approach road (dead-straight continuation of West Boulevard, x=-38.0)
  dBox(roadAsphalt,-38.0,-.055,-47.0,7.6,.04,18.0,false,true);
  for(const z of [-43,-48,-53])dBox(roadMarking,-38.0,-.032,z,.14,.012,2.4);
  dBox(curbStone,-41.9,-.045,-47.1,.24,.08,17.6);
  dBox(curbStone,-34.1,-.045,-47.1,.24,.08,17.6);
  for(let i=0;i<5;i++)dBox(roadMarking,-40.6+i*1.3,-.030,-39.2,.42,.012,1.25);
  // Cross-Sea Bridge approach road (90-degree T-junction aligned with East Promenade, x=32.5)
  dBox(roadAsphalt,32.5,-.055,-47.0,8.4,.04,18.0,false,true);
  for(const z of [-43,-48,-53])dBox(roadMarking,32.5,-.032,z,.14,.012,2.4);
  dBox(curbStone,28.2,-.045,-47.1,.24,.08,17.6);
  dBox(curbStone,36.8,-.045,-47.1,.24,.08,17.6);
  for(let i=0;i<5;i++)dBox(roadMarking,29.5+i*1.5,-.030,-39.2,.46,.012,1.25);
  for(const [l,r] of [[-34,-25.3],[-22.7,-7.3],[-4.7,7.7],[10.3,28.2]])dBox(curbStone,(l+r)/2,-.045,-38.4,r-l,.08,.28);
  dBox(curbStone,40,-.045,-38.4,6.2,.08,.28);dBox(curbStone,48.9,-.045,-38.4,6.1,.08,.28);
  dBox(parkLawn,-50.75,-.05,-47.2,17.5,.07,17.2,false,true);
  dBox(parkLawn,-2.95,-.05,-47.2,62.1,.07,17.2,false,true);
  dBox(parkLawn,47.7,-.05,-47.2,21.6,.07,17.2,false,true);

  // East Waterfront Park & Villa Strip (x: +29.5 .. +59.0, z: -24.5 .. +16.5 — clear of hero camera)
  dBox(seawallStone,44.25,-.95,-4.0,29.5,1.74,41.0,false,true);
  dBox(brass,29.52,-.06,-4.0,.18,.12,41.0);
  dBox(brass,58.98,-.06,-4.0,.18,.12,41.0);
  dBox(brass,44.25,-.06,16.52,29.5,.12,.18);
  dBox(quayGlowMat,29.42,-.42,-4.0,.06,.055,40.8);
  dBox(quayGlowMat,44.25,-.42,16.62,29.2,.055,.06);
  dBox(promenadeStone,32.5,-.06,-4.0,6.0,.05,40.8,false,true);
  dBox(promenadeStone,32.6,-.052,6.8,6.6,.055,6.2,false,true);
  dBox(parkLawn,47.0,-.04,-4.0,23.0,.08,39.5,false,true);

  // Part D: Ring-2 upgraded low-rise sister residences & pavilions (brighter ivory framing, h: 5.4..9.6m)
  function addBoutiquePavilion(x,z,w,h,d,floors=1,rotY=0){
    const pg=new THREE.Group();
    const put=(mat,ox,oy,oz,sw,sh,sd)=>{
      const m=new THREE.Mesh(new THREE.BoxGeometry(sw,sh,sd),mat);
      m.position.set(ox,oy,oz);pg.add(m);return m;
    };
    put(seawallStone,0,.14,0,w+1.1,.28,d+1.1);
    put(coreDarkMat,0,.28+h*.47,0,w-1.2,h*.90,d-1.2);
    put(neighborGlassMat,0,.28+h*.47,d/2-.08,w-.4,h*.88,.08);
    put(neighborGlassMat,0,.28+h*.47,-d/2+.08,w-.4,h*.88,.08);
    put(neighborGlassMat,-w/2+.08,.28+h*.47,0,.08,h*.88,d-.4);
    put(neighborGlassMat,w/2-.08,.28+h*.47,0,.08,h*.88,d-.4);
    // Bright pearl-ivory architectural corner piers & flank panels matching hero villa DNA
    for(const cx of [-w/2+.16,w/2-.16]){
      put(ivory,cx,.28+h*.47,d/2+.02,.65,h*.94,.52);
      put(ivory,cx,.28+h*.47,-d/2-.02,.65,h*.94,.52);
    }
    put(graphite,0,.28+h*.47,d/2+.02,.18,h*.92,.18);
    put(graphite,0,.28+h*.47,-d/2-.02,.18,h*.92,.18);
    // Intermediate ivory balcony floor slabs & glass railings for multi-story residences
    for(let fl=1;fl<floors;fl++){
      const fy=.28+(fl/floors)*h;
      put(ivory,0,fy,0,w+1.05,.24,d+1.05);
      put(brass,0,fy+.13,0,w+1.1,.04,d+1.1);
      put(MATS.archGlass,0,fy+.52,d/2+.48,w+.8,.68,.04);
      put(MATS.archGlass,-w/2-.48,fy+.52,0,.04,.68,d+.8);
    }
    // Overhanging cantilevered ivory roof eave, bronze nosing & warm soffit line
    put(ivory,0,.28+h*.95,0,w+1.5,.34,d+1.5);
    put(brass,0,.28+h*.99,0,w+1.58,.05,d+1.58);
    put(quayGlowMat,0,.28+h*.89,d/2+.44,w+.6,.04,.05);
    put(quayGlowMat,-w/2-.44,.28+h*.89,0,.05,.04,d+.6);
    const slats=Math.max(4,Math.round(d*0.55));
    for(let j=0;j<slats;j++)put(j%4===0?brass:MATS.walnutWood,w/2+.08,.28+h*.47,-d/2+.35+j*(d-.7)/Math.max(1,slats-1),.14,h*.90,.09);
    for(const side of [-1,1])put(courtWallMat,side*(w/4+1.22),.28,d/2+1.7,w/2-.08,.55,.22);
    put(graphite,0,1.35,d/2+.16,2.2,2.36,.24);
    put(quayGlowMat,0,2.6,d/2+.78,2.9,.08,1.52);
    put(promenadeStone,0,.165,d/2+.52,2.45,.14,1.05);
    put(courtWallMat,-w/2-1.1,.28,0,.22,.55,d+3.4);
    pg.position.set(x,-.05,z);pg.rotation.y=rotY;
    districtGroup.add(pg);
  }
  addBoutiquePavilion(48,-7,10,5.4,10,1,-Math.PI/2);
  addBoutiquePavilion(48,9,9,6.7,10,2,-Math.PI/2);
  addBoutiquePavilion(44.5,-47.8,10,6.7,9,2,0);
  addBoutiquePavilion(-6.0,-47.2,14.5,7.4,9.5,2,0);
  addBoutiquePavilion(-52,-5,10,6.9,10,2,Math.PI/2);
  addBoutiquePavilion(-52,20,10,5.6,10,1,Math.PI/2);

  // Helper to construct parametric bay-crossing roadways & bridges with exact tangents
  const upVec=new THREE.Vector3(0,1,0);
  const headStripMat=new THREE.MeshStandardMaterial({color:'#fff6e0',emissive:'#ffe2ad',emissiveIntensity:1.5,roughness:.1});
  const tailStripMat=new THREE.MeshStandardMaterial({color:'#ff6b7a',emissive:'#ef4444',emissiveIntensity:1.4,roughness:.1});
  emissiveAccents.push({mat:headStripMat,day:.45,night:2.3});
  emissiveAccents.push({mat:tailStripMat,day:.45,night:2.2});
  const cabMat=paint('#14202e',.15,.55);
  function buildCurveBridge(pos2D,width,segs,archFn,pierUs,lampStep){
    const tangentAt=(u)=>{
      const du=.002;
      const a=pos2D(Math.max(0,u-du)), b=pos2D(Math.min(1,u+du));
      const dx=b.x-a.x, dz=b.z-a.z;
      const l=Math.hypot(dx,dz)||1;
      const tx=dx/l, tz=dz/l;
      return {tx,tz,px:-tz,pz:tx};
    };
    const pointAt=(u)=>{const p=pos2D(u);return new THREE.Vector3(p.x,archFn(u),p.z);};
    const sample=(u,lane=0)=>{
      const p=pos2D(u), t=tangentAt(u);
      return {x:p.x+t.px*lane,y:archFn(u)+.09,z:p.z+t.pz*lane};
    };
    const lampTransforms=[];
    for(let i=0;i<segs;i++){
      const u0=i/segs, u1=(i+1)/segs, um=(u0+u1)*.5;
      const a=pointAt(u0), b=pointAt(u1);
      const mid=a.clone().add(b).multiplyScalar(.5);
      const chordLen=a.distanceTo(b)+.25;
      const seg=new THREE.Group();
      seg.position.copy(mid);
      seg.lookAt(b);
      const addP=(mat,lx,ly,lz,sw,sh,sd)=>{
        const m=new THREE.Mesh(new THREE.BoxGeometry(sw,sh,sd),mat);
        m.position.set(lx,ly,lz);seg.add(m);
      };
      addP(roadAsphalt,0,0,0,width,.18,chordLen);
      addP(graphite,0,-.38,0,width+.25,.60,chordLen);
      addP(roadMarking,0,.098,0,.16,.014,chordLen*.55);
      // Gate parapets & deck glow strips to over-water spans so nothing juts into outer ring road
      if(Math.hypot(mid.x,mid.z)<=192.0){
        addP(ivory,-width/2-.18,.32,0,.36,.78,chordLen);
        addP(ivory,width/2+.18,.32,0,.36,.78,chordLen);
        addP(quayGlowMat,-width/2-.38,.08,0,.07,.10,chordLen);
        addP(quayGlowMat,width/2+.38,.08,0,.07,.10,chordLen);
        if(lampStep && i%lampStep===1){
          const t=tangentAt(um);
          for(const s of [-1,1]){
            lampTransforms.push(new THREE.Vector3(mid.x+t.px*s*(width/2+.16),mid.y+.72,mid.z+t.pz*s*(width/2+.16)));
          }
        }
      }
      districtGroup.add(seg);
    }
    for(const pu of pierUs){
      const pt=pointAt(pu), t=tangentAt(pu);
      const h=pt.y+2.2;
      dBox(seawallStone,pt.x-t.px*(width*.32),-2.2+h*.5,pt.z-t.pz*(width*.32),1.15,h,1.15);
      dBox(seawallStone,pt.x+t.px*(width*.32),-2.2+h*.5,pt.z+t.pz*(width*.32),1.15,h,1.15);
      const cap=new THREE.Mesh(new THREE.BoxGeometry(width+1.4,1.2,2.6),seawallStone);
      cap.position.set(pt.x,-1.1,pt.z);
      cap.rotation.y=Math.atan2(t.tx,t.tz);
      districtGroup.add(cap);
    }
    if(lampTransforms.length){
      const dm=new THREE.Object3D();
      const lp=new THREE.InstancedMesh(new THREE.BoxGeometry(.11,3.2,.11),graphite,lampTransforms.length);
      const lh=new THREE.InstancedMesh(new THREE.BoxGeometry(.34,.10,.34),lampGlowMat,lampTransforms.length);
      lampTransforms.forEach((v,i)=>{
        dm.position.set(v.x,v.y+1.6,v.z);dm.rotation.set(0,0,0);dm.scale.set(1,1,1);dm.updateMatrix();lp.setMatrixAt(i,dm.matrix);
        dm.position.set(v.x,v.y+3.22,v.z);dm.updateMatrix();lh.setMatrixAt(i,dm.matrix);
      });
      districtGroup.add(lp,lh);
    }
    return {pos2D,tangentAt,archFn,sample};
  }
  const addOuterLanding=(x,z,yaw,w)=>{
    const lg=new THREE.Group();
    lg.position.set(x,0,z);lg.rotation.y=yaw;
    const abut=new THREE.Mesh(new THREE.BoxGeometry(w+6.2,1.44,11.0),seawallStone);
    abut.position.y=-.78;
    const pad=new THREE.Mesh(new THREE.BoxGeometry(w+5.6,.032,10.6),roadAsphalt);
    pad.position.y=-.045;
    lg.add(abut,pad);
    districtGroup.add(lg);
  };
  const makeStraight2D=(x0,z0,x1,z1)=>(u)=>({x:x0+(x1-x0)*u,z:z0+(z1-z0)*u});
  const makeBezier2D=(p0,p1,p2,p3)=>(u)=>{
    const v=1-u, v2=v*v, u2=u*u;
    const b0=v2*v, b1=3*v2*u, b2=3*v*u2, b3=u2*u;
    return {x:b0*p0[0]+b1*p1[0]+b2*p2[0]+b3*p3[0],z:b0*p0[1]+b1*p1[1]+b2*p2[1]+b3*p3[1]};
  };
  const makeArch=(peakH)=>(u)=>-0.125+0.005*u+Math.pow(Math.sin(u*Math.PI),1.65)*peakH;

  // Part E0: Continuous 360° outer city shoreline embankment & ring boulevard (r: 190.5 .. skylineRadius)
  // Only attenuate haze on the physical waterfront. Leave the sky and city panorama unchanged.
  function waterfrontFinish(source){
    const mat=source.clone();
    for(const entry of emissiveAccents)if(entry.mat===source)emissiveAccents.push({...entry,mat});
    mat.onBeforeCompile=shader=>{
      const mist=THREE.ShaderChunk.fog_fragment.replace('fogNear, fogFar, vFogDepth','fogNear, fogFar + 335.0, vFogDepth');
      shader.fragmentShader=shader.fragmentShader.replace('#include <fog_fragment>',mist);
    };
    return mat;
  }
  const outerWallMat=paint('#52585e',.80,.10);
  outerWallMat.side=THREE.BackSide;
  const outerGround=new THREE.Mesh(new THREE.RingGeometry(190.5,skylineRadius,384),waterfrontFinish(seawallStone));
  outerGround.rotation.x=-Math.PI/2;outerGround.position.y=-.06;
  const outerWall=new THREE.Mesh(new THREE.CylinderGeometry(190.5,190.5,1.5,96,1,true),outerWallMat);
  outerWall.position.y=-.81;
  const outerCoping=new THREE.Mesh(new THREE.RingGeometry(190.3,191.2,96),waterfrontFinish(brass));
  outerCoping.rotation.x=-Math.PI/2;outerCoping.position.y=-.045;
  const outerQuayGlow=new THREE.Mesh(new THREE.TorusGeometry(190.35,.14,6,128),waterfrontFinish(quayGlowMat));
  outerQuayGlow.rotation.x=Math.PI/2;outerQuayGlow.position.y=-.26;
  const outerRingRoad=new THREE.Mesh(new THREE.RingGeometry(195.0,203.0,384),waterfrontFinish(roadAsphalt));
  outerRingRoad.rotation.x=-Math.PI/2;outerRingRoad.position.y=-.03;
  districtGroup.add(outerGround,outerWall,outerCoping,outerQuayGlow,outerRingRoad);

  // Low waterfront blocks, planted walk and lane markings. Leave four bridge mouths open.
  {
  const approaches=[[-21,-198.9],[-38,-196.4],[197.1,-33.9],[-199.9,7.05]].map(([x,z])=>Math.atan2(x,z));
  const clear=(a,r)=>approaches.every(b=>Math.cos(a-b)<Math.cos(r/193));
  const jitter=randomStream(693), marker=new THREE.Object3D();
  function repeatAlongRim(geometry,material,placements){
    const batch=new THREE.InstancedMesh(geometry,waterfrontFinish(material),placements.length);
    placements.forEach(([angle,r,y,w,h,d,tint],i)=>{
      marker.position.set(Math.sin(angle)*r,y,Math.cos(angle)*r);
      marker.rotation.y=angle;marker.scale.set(w,h,d);marker.updateMatrix();
      batch.setMatrixAt(i,marker.matrix);
      if(tint)batch.setColorAt(i,new THREE.Color(tint));
    });
    districtGroup.add(batch);
  }
  const trunks=[],trees=[],lights=[],poles=[],dashes=[],buildings=[],eaves=[],shops=[],glazing=[],warmRooms=[],coolRooms=[],roofBoxes=[];
  const tau=2*Math.PI;
  for(let i=0;i<288;i++){
    const a=tau*i/288;
    if(!clear(a,8.6))continue;
    dashes.push([a,199,.012,2.3,.032,.14]);
    if(i%4===0){
      poles.push([a,191.9,1.7,.1,3.5,.1]);
      lights.push([a,191.9,3.5,.54,.26,.48]);
    }else{
      const h=1.1+1.5*jitter(),w=1.15+.82*jitter();
      trunks.push([a,193.2,h/2,.22,h,.22]);
      for(let k=0;k<4;k++){
        const tint=['#245849','#3d694d','#527447','#668453'][k];
        trees.push([a+(k===0?0:(k-2)*.0032),193.2+(k===0?.3:-.28),h+(k===0?1.28:.56),w*.76,w*(.62+jitter()*.38),w*.69,tint]);
      }
    }
  }
  for(let i=0;i<144;i++){
    if(jitter()<.15)continue;
    const a=tau*i/144, floors=2+Math.floor(jitter()*3),h=floors*2.46,w=6.6+jitter()*1.93;
    const facade=['#e9ded1','#a8bcc6','#dbbe9f','#8699a6'][i%4];
    buildings.push([a,204.86,h/2,w,h,3.15,facade]);
    eaves.push([a,204.85,h,w+.27,.24,3.52]);
    roofBoxes.push([a+.004,204.92,h+.51,w*.54,.93,2.25]);
    for(let j=0;j<floors;j++){
      const y=1.17+j*2.46;
      glazing.push([a,203.25,y,w-.54,1.79,.14]);
      eaves.push([a,203.14,y+1.01,w+.08,.15,.55]);
      for(let k=-2;k<=2;k++){
        const angle=a+k*(w-.65)/1015;
        const r=jitter();
        if(r<.36)(r<.28?warmRooms:coolRooms).push([angle,203.155,y,(w-.65)*.16,1.41,.08]);
      }
    }
    if(jitter()<.62)shops.push([a,202.91,2.12,w*.84,.09,.14]);
  }
  const cube=new THREE.BoxGeometry(1,1,1);
  repeatAlongRim(cube,roadMarking,dashes);
  repeatAlongRim(cube,graphite,poles.concat(trunks));
  repeatAlongRim(cube,lampGlowMat,lights);
  repeatAlongRim(new THREE.IcosahedronGeometry(1,1),new THREE.MeshLambertMaterial(),trees);
  repeatAlongRim(cube,paint('#ffffff',.79,.04),buildings);
  repeatAlongRim(cube,paint('#183248',.33,.16),glazing);
  repeatAlongRim(cube,paint('#687681',.6,.12),roofBoxes);
  for(const [rooms,tint] of [[warmRooms,'#ffbf75'],[coolRooms,'#99dafa']]){
    const panes=new THREE.MeshStandardMaterial({color:'#456072',emissive:tint,roughness:.36});
    emissiveAccents.push({mat:panes,day:.12,night:1.12});
    repeatAlongRim(cube,panes,rooms);
  }
  repeatAlongRim(cube,ivory,eaves);
  repeatAlongRim(cube,quayGlowMat,shops);
  }

  // Part E1: Iconic Sweeping Cross-Sea Cable-Stayed Bridge (90° aligned at North Blvd x=32.5 -> radial outer ring)
  const csPos=makeBezier2D([32.5,-56.0],[32.5,-70.0],[-16.0,-148.0],[-21.0,-198.9]);
  const csArch=makeArch(6.8);
  const csRoad=buildCurveBridge(csPos,8.4,28,csArch,[0.12,0.38,0.68,0.84,0.92],3);
  const csEndT=csRoad.tangentAt(1);
  addOuterLanding(-21.0,-198.9,Math.atan2(csEndT.tx,csEndT.tz),8.4);
  const cablePts=[];
  const buildDiamondPylon=(uP,totalH)=>{
    const c=csRoad.pos2D(uP), t=csRoad.tangentAt(uP);
    const deckH=csArch(uP);
    const pg=new THREE.Group();
    pg.position.set(c.x,0,c.z);
    pg.rotation.y=Math.atan2(t.tx,t.tz);
    const cap=new THREE.Mesh(new THREE.BoxGeometry(13.2,2.8,5.0),seawallStone);
    cap.position.y=-.8;pg.add(cap);
    const addLeg=(a,b,radTop,radBot,mat)=>{
      const delta=b.clone().sub(a);
      const m=new THREE.Mesh(new THREE.CylinderGeometry(radTop,radBot,delta.length()+.2,8),mat);
      m.position.lerpVectors(a,b,.5);
      m.quaternion.setFromUnitVectors(upVec,delta.normalize());
      pg.add(m);
    };
    const V=THREE.Vector3;
    for(const s of [-1,1]){
      const bot=new V(s*5.2,.3,0);
      const top=new V(s*.45,totalH,0);
      addLeg(bot,top,.46,.92,ivory);
      // Warm architectural vertical uplight ribbon hugging inner face
      addLeg(new V(s*4.55,deckH+.6,0),new V(s*.42,totalH-.8,0),.08,.10,quayGlowMat);
    }
    // Lower portal beam & upper diamond architectural crossbeam
    const portal=new THREE.Mesh(new THREE.BoxGeometry(10.8,1.1,1.8),ivory);
    portal.position.y=Math.max(1.6,deckH-1.2);pg.add(portal);
    const upperBeam=new THREE.Mesh(new THREE.BoxGeometry(4.4,.95,1.4),ivory);
    upperBeam.position.y=totalH*.70;pg.add(upperBeam);
    // Red aviation beacon atop spire
    const tip=new THREE.Mesh(new THREE.SphereGeometry(.42,10,8),beaconMat);
    tip.position.y=totalH+.55;pg.add(tip);
    districtGroup.add(pg);
    // Collect 32 taut stay cables per pylon (64 total across twin pylons)
    for(const s of [-1,1]){
      for(const spanDir of [-1,1]){
        for(let k=0;k<8;k++){
          const tr=.62+(k/7)*.33;
          const legX=THREE.MathUtils.lerp(s*5.2,s*.45,tr);
          const legY=THREE.MathUtils.lerp(.3,totalH,tr);
          const aW=new V(c.x+t.px*legX,legY,c.z+t.pz*legX);
          const uDeck=Math.max(.03,Math.min(.95,uP+spanDir*(.030+k*.0155)));
          const dp=csRoad.pos2D(uDeck), dt=csRoad.tangentAt(uDeck);
          const bW=new V(dp.x+dt.px*s*4.45,csArch(uDeck)+.38,dp.z+dt.pz*s*4.45);
          cablePts.push([aW,bW]);
        }
      }
    }
  };
  buildDiamondPylon(0.28,21.5);
  buildDiamondPylon(0.56,25.5);
  const cableGeo=new THREE.CylinderGeometry(.055,.055,1,5);
  const cables=new THREE.InstancedMesh(cableGeo,cableMat,cablePts.length);
  const cdm=new THREE.Object3D(), cDelta=new THREE.Vector3(), cQuat=new THREE.Quaternion();
  cablePts.forEach(([a,b],i)=>{
    cDelta.subVectors(b,a);
    const cl=cDelta.length();
    cdm.position.lerpVectors(a,b,.5);
    cQuat.setFromUnitVectors(upVec,cDelta.normalize());
    cdm.quaternion.copy(cQuat);
    cdm.scale.set(1,cl,1);
    cdm.updateMatrix();
    cables.setMatrixAt(i,cdm.matrix);
  });
  districtGroup.add(cables);

  // Part E2: Connector Road 1 — North-West straight bay causeway (aligned with West Blvd x=-38.0)
  const nwArch=makeArch(2.4);
  const nwRoad=buildCurveBridge(makeStraight2D(-38.0,-56.0,-38.0,-196.4),7.6,14,nwArch,[0.12,0.24,0.36,0.48,0.60,0.72,0.84,0.93],2);
  addOuterLanding(-38.0,-196.4,Math.PI,7.6);

  // Part E3: Connector Road 2 — East straight coastal viaduct (aligned with North Blvd z=-33.9)
  const eaArch=makeArch(2.4);
  const eaRoad=buildCurveBridge(makeStraight2D(59.0,-33.9,197.1,-33.9),8.4,12,eaArch,[0.14,0.28,0.42,0.56,0.70,0.84,0.93],2);
  addOuterLanding(197.1,-33.9,Math.PI/2,8.4);

  // Part E3b: Connector Road 3 — West straight bay causeway (aligned with Bridge A axis z=7.05)
  const wsArch=makeArch(2.2);
  const wsRoad=buildCurveBridge(makeStraight2D(-60.0,7.05,-199.9,7.05),7.6,12,wsArch,[0.14,0.28,0.42,0.56,0.70,0.84,0.93],2);
  addOuterLanding(-199.9,7.05,-Math.PI/2,7.6);

  // Walkways cross the former continuous planting strips at each entrance.
  for(const z of [-7,9])dBox(promenadeStone,39.2,.016,z,7.9,.056,2.35);
  for(const z of [-5,20])dBox(promenadeStone,-44.6,.018,z,5,.048,2.4);
  for(const x of [-24,-6,9,44.5])dBox(promenadeStone,x,.017,-41.7,2.35,.052,7.1);
  dBox(promenadeStone,-49,.018,-24.1,2.7,.06,11.4);
  // Cull streets independently so the whole forest is not drawn from every angle.
  function buildBotanicalShoreTrees(spots,R){
    const branchesPerTree=6, leavesPerTree=460;
    const woodMat=paint('#655044',.9,.05);
    const branchGeo=new THREE.CylinderGeometry(.06,.12,1,6);
    const woodBranches=new THREE.InstancedMesh(branchGeo,woodMat,spots.length*branchesPerTree);
    woodBranches.castShadow=false;woodBranches.receiveShadow=true;

    const leafGeo=new THREE.BufferGeometry();
    leafGeo.setAttribute('position',new THREE.Float32BufferAttribute([0,0,0,-.36,.43,.12,0,1,.28,.36,.43,.12,0,.48,0],3));
    leafGeo.setIndex([0,4,1,1,4,2,2,4,3,3,4,0]);leafGeo.computeVertexNormals();
    const leafMat=new THREE.MeshLambertMaterial({side:THREE.DoubleSide,emissive:'#202615'});
    const foliageBlades=new THREE.InstancedMesh(leafGeo,leafMat,spots.length*leavesPerTree);
    foliageBlades.castShadow=false;foliageBlades.receiveShadow=true;

    calendar.greens.push(foliageBlades);
    const up=new THREE.Vector3(0,1,0);
    const aVec=new THREE.Vector3(), bVec=new THREE.Vector3(), dVec=new THREE.Vector3();
    const q=new THREE.Quaternion(), dm=new THREE.Object3D(), col=new THREE.Color();
    let bIdx=0, lIdx=0;
    const addSeg=(p0,p1,rScale)=>{
      dVec.subVectors(p1,p0);
      const len=dVec.length();
      dm.position.lerpVectors(p0,p1,.5);
      q.setFromUnitVectors(up,dVec.normalize());
      dm.quaternion.copy(q);
      dm.scale.set(rScale,len+.04,rScale);
      dm.updateMatrix();
      woodBranches.setMatrixAt(bIdx++,dm.matrix);
    };
    spots.forEach(([tx,tz])=>{
      const sc=.95+R()*.38;
      const baseY=-.03;
      const trunkTop=new THREE.Vector3(tx+(R()-.5)*.18,baseY+2.05*sc,tz+(R()-.5)*.18);
      aVec.set(tx,baseY,tz);
      addSeg(aVec,trunkTop,1.35*sc);
      const tips=[];
      for(let i=0;i<5;i++){
        const ang=i*1.2566+R()*.55;
        const rad=(.95+R()*.55)*sc;
        bVec.set(trunkTop.x+Math.cos(ang)*rad,trunkTop.y+(1.15+R()*.65)*sc,trunkTop.z+Math.sin(ang)*rad);
        addSeg(trunkTop,bVec,.58*sc);
        tips.push(bVec.clone());
      }
      for(let k=0;k<leavesPerTree;k++){
        const cTip=tips[k%tips.length];
        const ang=R()*6.283, rad=Math.sqrt(R())*1.38*sc;
        dm.position.set(cTip.x+Math.cos(ang)*rad,cTip.y+(R()-.38)*1.05*sc,cTip.z+Math.sin(ang)*rad);
        const ls=.23*sc*(.55+.85*R());
        dm.rotation.set(0,6.283*R(),2.2*R(),'YXZ');
        dm.scale.set(ls*.74,ls,ls);
        dm.updateMatrix();
        foliageBlades.setMatrixAt(lIdx,dm.matrix);
        foliageBlades.setColorAt(lIdx++,col.setHSL(.188+R()*.08,.31+R()*.19,.13+R()*.25));
      }
    });
    districtGroup.add(woodBranches,foliageBlades);
  }
  const treeSpots=[
    // West quay & park (clear of Bridge A z: 3.8..11.2)
    [-30.5,-21],[-30.5,-11],[-30.5,-1],[-30.5,14.5],[-30.5,24],
    [-44.2,-24],[-44.2,-14],[-44.2,13.0],[-44.2,24],
    // North quay & park (clear of Bridge C x: -2.5..+2.0 and Cross-Sea ramp x: 16..28)
    [-23,-26.2],[-10,-26.2],[4.5,-26.2],[16,-26.2],[26,-26.2],
    [-29,-40.4],[4.5,-40.4],[20,-40.4],[49,-40.4],
    // East park (clear of Bridge B z: 4.4..9.2 and East Gallery facade z: -9..+2)
    [36.2,-20],[36.2,-13],[36.2,13.0],[45.0,-18],[45.0,14.2]
  ];
  // Three depths of waterfront planting, warm arcades and sheltered ferry stops.
  const rand=randomStream(713);
  const shrubs=[];
  for(const [x,z,w,alongZ] of [[-45,-13,27,true],[-45,19,15,true],[-18,-41,27,false],[14,-41,22,false],[42,-41,8,false],[39,-14,13,true]]){
    for(let i=0;i<w;i+=.54){
      const k=i-w/2;
      const px=x+(alongZ?rand()*1.2:k),pz=z+(alongZ?k:rand()*1.2);
      if(alongZ?[-7,-5,9,20].some(v=>Math.abs(pz-v)<2.65):[-24,-6,9,44.5].some(v=>Math.abs(px-v)<2.7))continue;
      shrubs.push([px,pz]);
      if(i%4<.54)treeSpots.push([px,pz]);
    }
  }
  buildHarborHomes({parent:districtGroup,paint,asphalt:roadAsphalt,paving:promenadeStone,grass:parkLawn,curb:curbStone,stripe:roadMarking,wall:seawallStone,light:quayGlowMat,trees:treeSpots});
  const hedge=new THREE.InstancedMesh(new THREE.IcosahedronGeometry(1,1),new THREE.MeshLambertMaterial(),shrubs.length);
  const bush=new THREE.Object3D();
  calendar.greens.push(hedge);
  shrubs.forEach(([x,z],i)=>{
    bush.scale.set(1+rand(),.49+rand()*.8,1+rand());
    bush.position.set(x,.29,z);bush.rotation.y=rand()*6;bush.updateMatrix();
    hedge.setMatrixAt(i,bush.matrix);hedge.setColorAt(i,new THREE.Color().setHSL(.18+rand()*.11,.32,.16+rand()*.17));
  });
  districtGroup.add(hedge);
  // Stepped light-filled shop fronts break up the continuous retaining walls
  for(const [x,z,w,ry] of [[-24,-48,13,0],[9,-49,14,0]]){
    const strip=new THREE.Group();strip.position.set(x,0,z);strip.rotation.y=ry;districtGroup.add(strip);
    block(strip,neighborGlassMat,0,1.68,0,w,3.36,5.6);
    block(strip,ivory,0,3.43,0,w+1,.32,7.25);
    block(strip,quayGlowMat,0,3.2,3.5,w+.9,.09,.12);
    block(strip,graphite,0,.24,0,w+.85,.48,6.7);
    for(let i=-w/2;i<=w/2;i+=2)block(strip,brass,i,1.72,3.2,.14,3.28,.16);
  }
  // Batch only the fixed, opaque boxes built so far. Birds, traffic, and
  // interactive objects are created after this point and keep separate transforms.
  batchDistrictBoxes(districtGroup);
  // Harbour swifts. A shallow sinusoidal wingbeat and independent banking.
  const birds=Array.from({length:8},(_,i)=>{
    const g=new THREE.Group();districtGroup.add(g);
    const geo=new THREE.BufferGeometry();
    geo.setAttribute('position',new THREE.Float32BufferAttribute([0,0,.12,.34,.08,.04,.75,.06,-.18,.31,0,-.11,0,0,-.18],3));
    geo.setIndex([0,1,3,1,2,3,0,3,4]);
    for(const sign of [-1,1]){
      const wing=new THREE.Mesh(geo,new THREE.MeshBasicMaterial({color:'#3f3540',side:THREE.DoubleSide}));
      wing.scale.x=sign;g.add(wing);
    }
    return g;
  });
  // Passenger launch in the western channel. Low light strips reflect in the bay.
  const launch=new THREE.Group();districtGroup.add(launch);
  block(launch,graphite,0,.02,0,2.2,.66,7,.3);
  block(launch,ivory,0,.37,0,2.26,.33,6.95,.15);
  block(launch,coreDarkMat,0,.87,-.22,1.95,.9,4.26,.22);
  block(launch,ivory,0,1.35,-.22,2.04,.14,4.52,.06);
  for(const side of [-1,1])block(launch,quayGlowMat,side*.98,1.16,-.22,.042,.075,4.02);
  for(let j=0;j<2;j++){
    const wake=new THREE.Mesh(new THREE.PlaneGeometry(.34,10),new THREE.MeshBasicMaterial({color:'#c3e6e8',transparent:true,opacity:.28,depthWrite:false}));
    wake.rotation.order='YXZ';wake.rotation.x=-Math.PI/2;wake.rotation.y=(j?1:-1)*.2;
    wake.position.set(j?-1.97:1.97,.042,-7.9);launch.add(wake);
  }
  harborMotion=t=>{
    const a=t*.083;
    launch.position.set(-78+11*Math.cos(a),-.76+.021*Math.sin(t*2.9),-39+23*Math.sin(a));
    launch.rotation.y=Math.atan2(-11*Math.sin(a),23*Math.cos(a));
    birds.forEach((bird,i)=>{
      const angle=t*.048-1.03-i*.029;
      bird.position.set(86*Math.sin(angle),18+1.35*Math.sin(i*32+t*.56)+i*.36,-84*Math.cos(angle)-i*1.6);
      bird.rotation.y=Math.PI/2-angle;
      bird.children.forEach((wing,j)=>wing.rotation.z=(j?1:-1)*(.22+.62*Math.sin(t*6+i)*Math.max(0,Math.sin(t*1.42+i))));
    });
  };


  const groves=new Map(),treeRandom=randomStream(919);
  for(const spot of treeSpots){
    const cell=spot.map(v=>Math.floor(v/36)).join(',');
    if(!groves.has(cell))groves.set(cell,[]);
    groves.get(cell).push(spot);
  }
  for(const grove of groves.values())buildBotanicalShoreTrees(grove,treeRandom);

  // Part G: Instanced coastal street lamps (2 draw calls)
  const lampSpots=[];
  for(const z of [-24,-12,0,12,24])lampSpots.push([-32.9,z,0]);
  for(const x of [-24,-12,4.5,12,26,44])lampSpots.push([x,-28.9,Math.PI/2]);
  for(const z of [-18,-7,2,11.0])lampSpots.push([31.2,z,Math.PI]);
  const dummy=new THREE.Object3D();
  const poles=new THREE.InstancedMesh(new THREE.BoxGeometry(.12,3.8,.12),graphite,lampSpots.length);
  const heads=new THREE.InstancedMesh(new THREE.BoxGeometry(.55,.08,.18),lampGlowMat,lampSpots.length);
  lampSpots.forEach(([x,z,ry],i)=>{
    dummy.position.set(x,1.84,z);dummy.rotation.set(0,ry,0);dummy.scale.set(1,1,1);dummy.updateMatrix();
    poles.setMatrixAt(i,dummy.matrix);
    dummy.position.set(x+Math.cos(ry)*.26,3.74,z-Math.sin(ry)*.26);dummy.updateMatrix();
    heads.setMatrixAt(i,dummy.matrix);
  });
  districtGroup.add(poles,heads);

  // Keep the north and west junctions clear; batch painted details in one draw call.
  const stripes=[];
  const mark=(x,z,w,d,yaw=0)=>stripes.push([x,z,w,d,yaw]);
  for(const [x,z] of [[-32.5,-33.9],[26.9,-33.9],[38,-33.9]]){
    for(let i=-3;i<=3;i++)mark(x,z+i*1.07,1.62,.45);
  }
  for(const z of [-28.4,1.95,12.15]){
    for(let i=-3;i<=3;i++)mark(-38+i*1.07,z,.45,1.52);
  }
  // Direction arrows in lane-local coordinates. Positive side turns right.
  for(const [x,z,yaw,side] of [[-25,-35.8,Math.PI,-1],[-39.9,-46,Math.PI/2,-1],[-39.9,-4,Math.PI/2,1],[30.4,-46,Math.PI/2,1],[16,-32,0,0],[-50,5.15,Math.PI,0]]){
    const stroke=(u,v,len,angle)=>{
      mark(x+Math.cos(yaw)*u-Math.sin(yaw)*v,z+Math.sin(yaw)*u+Math.cos(yaw)*v,len,.16,-yaw-angle);
    };
    stroke(-.35,0,2.2,0);
    if(side)stroke(.68,.58*side,1.24,side*Math.PI/2);
    for(const k of [-1,1]){
      if(side)stroke(.68+k*.24,.85*side,.91,side*Math.PI/2+k*side*.57);
      else stroke(1.06,k*.24,.99,-k*.57);
    }
  }
  for(const z of [-29.83,-37.97])for(const [x,w] of [[-3,57],[45,11]])mark(x,z,w,.085);
  for(const x of [-42.06,-33.94])mark(x,-13.3,.085,27.8);
  for(const [x,z,angle] of [[-31,-35.8,0],[-39.9,-40.65,1],[-39.9,.65,1],[30.4,-40.65,1]]){
    mark(x,z,angle?3.2:.22,angle?.22:3.3);
  }
  const paintBatch=new THREE.InstancedMesh(new THREE.BoxGeometry(),roadMarking,stripes.length);
  stripes.forEach(([x,z,w,d,yaw],i)=>{
    dummy.position.set(x,-.024,z);dummy.rotation.set(0,yaw,0);dummy.scale.set(w,.008,d);
    dummy.updateMatrix();paintBatch.setMatrixAt(i,dummy.matrix);
  });
  districtGroup.add(paintBatch);
  advanceTraffic=startTraffic({nw:nwRoad,ea:eaRoad,cs:csRoad,ws:wsRoad},paint,cabMat,headStripMat,tailStripMat);
}

function batchDistrictBoxes(root, localOnly=false){
  const sets=new Map(),unit=new THREE.BoxGeometry();
  root.updateWorldMatrix(true,true);
  const inverse=root.matrixWorld.clone().invert();
  const collect=obj=>{
    if(localOnly && (!obj.visible || !obj.userData.staticBox))return;
    if(!obj.isMesh||obj.isInstancedMesh||obj.geometry.constructor!==THREE.BoxGeometry||
       Array.isArray(obj.material)||obj.material.transparent||obj.children.length)return;
    const key=[obj.material.id,obj.castShadow,obj.receiveShadow].join('/');
    if(!sets.has(key))sets.set(key,[]);
    sets.get(key).push(obj);
  };
  if(localOnly) root.children.forEach(collect);
  else root.traverseVisible(collect);
  const scale=new THREE.Vector3(),matrix=new THREE.Matrix4();
  for(const group of sets.values()){
    if(group.length<4)continue;
    const batch=new THREE.InstancedMesh(unit,group[0].material,group.length);
    batch.castShadow=group[0].castShadow;
    batch.receiveShadow=group[0].receiveShadow;
    group.forEach((mesh,i)=>{
      const {width,height,depth}=mesh.geometry.parameters;
      matrix.multiplyMatrices(inverse,mesh.matrixWorld).scale(scale.set(width,height,depth));
      batch.setMatrixAt(i,matrix);
      mesh.removeFromParent();
    });
    batch.computeBoundingSphere();
    root.add(batch);
  }
}
