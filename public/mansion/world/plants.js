'use strict';
// Small compound leaves and branching trunks. Each canopy is drawn in one batch.
const sprout=randomStream(853);
// Preserve all four outline vertices. At subpixel scale only the central fold
// is omitted; the instance transforms and seasonal colour buffers never change.
const foliageLevels = [];
const foliageCenter = new THREE.Vector3();
function updateFoliageDetail() {
  const projectionScale = renderer.domElement.height * camera.projectionMatrix.elements[5] * .5;
  for (const level of foliageLevels) {
    const { mesh, near, far, span } = level;
    mesh.updateWorldMatrix(true, false);
    const scale = mesh.matrixWorld.getMaxScaleOnAxis();
    const center = foliageCenter.copy(mesh.boundingSphere.center).applyMatrix4(mesh.matrixWorld);
    const nearest = Math.max(.01, camera.position.distanceTo(center) - mesh.boundingSphere.radius * scale);
    const pixels = projectionScale * span * scale / nearest;
    const simplify = STATE.qualityTier !== 'high' && pixels < (mesh.geometry === far ? 1.65 : 1.25);
    mesh.geometry = simplify ? far : near;
  }
}
function leaves(g,count,place,scale,grass=false){
  const geo=new THREE.BufferGeometry();
  geo.setAttribute('position',new THREE.Float32BufferAttribute([0,0,0,-.36,.43,.12,0,1,.28,.36,.43,.12,0,.48,0],3));
  geo.setIndex([0,4,1,1,4,2,2,4,3,3,4,0]);geo.computeVertexNormals();
  const m=new THREE.InstancedMesh(geo,new THREE.MeshLambertMaterial({side:THREE.DoubleSide,emissive:'#202615'}),count);
  const p=new THREE.Object3D(), c=new THREE.Color(), R=sprout;
  for(let i=0;i<count;i++){
    place(p.position,i);
    const k=scale*(.52+.86*R());
    p.rotation.set(0,6.283*R(),(grass?.86:2.2)*R(),'YXZ');
    p.scale.set(k*(grass?.28:.71),k,k);p.updateMatrix();
    m.setMatrixAt(i,p.matrix);m.setColorAt(i,c.setHSL(.188+R()*.08,.31+R()*.19,(grass?.18:.11)+R()*.27));
  }
  m.computeBoundingSphere();
  const far = new THREE.BufferGeometry();
  far.setAttribute('position', geo.getAttribute('position'));
  far.setAttribute('normal', geo.getAttribute('normal'));
  far.setIndex([0,2,1,0,3,2]);
  foliageLevels.push({ mesh:m, near:geo, far, span:scale * 1.5 });
  m.userData.grass=grass;calendar.greens.push(m);
  m.receiveShadow=true;m.castShadow=!grass;g.add(m);
}
const stemGeometry = new THREE.CylinderGeometry(.62,1,1,6);
const stemWood = new THREE.MeshStandardMaterial({color:'#655044',roughness:.9});
function createRealisticOliveTree(scale=1){
  const g=new THREE.Group(),R=sprout;
  const limbs=new THREE.InstancedMesh(stemGeometry,stemWood,1+9*(2+5));
  const limb=new THREE.Object3D();
  let index=0;
  limbs.castShadow=true;
  g.add(limbs);
  const V=THREE.Vector3, up=new V(0,1,0);
  function stem(a,b,r){
    const delta=b.clone().sub(a);
    limb.scale.set(r,delta.length()+.025,r);
    limb.position.lerpVectors(a,b,.5);limb.quaternion.setFromUnitVectors(up,delta.normalize());
    limb.updateMatrix();limbs.setMatrixAt(index++,limb.matrix);
  }
  const centers=[],root=new V(.08,.87,-.05);stem(new V(),root,.095);
  for(let i=0;i<9;i++){
    const a=i*2.398, r=i===8?.08:.48+R()*.39;
    const mid=new V(Math.cos(a)*r*.52,1.27+R()*.32,Math.sin(a)*r*.43);
    const end=new V(r*Math.cos(a),1.55+i*.112+r*.13,Math.sin(a)*r);
    stem(root,mid,.044);stem(mid,end,.026);
    for(let j=0;j<5;j++){
      const pt=end.clone().add(new V((R()-.5)*.58,R()*.28,(R()-.5)*.58));
      stem(end,pt,.012);centers.push(pt);
    }
  }
  leaves(g,scale>1?2800:1350,(p,i)=>{
    const a=R()*6.283,r=Math.sqrt(R())*.36;
    p.copy(centers[i%centers.length]);p.x+=Math.sin(a)*r;p.z+=Math.cos(a)*r;p.y+=(R()-.36)*.36;
  },.188);
  g.scale.setScalar(scale);g.rotation.y=R()*6;
  return g;
}
architectural.garden=(paint,white,graphite,brass)=>{
  const R=sprout,soil=paint('#251f1d'),stone=paint('#565859',.65,.14);
  function bed(g,x,y,z,w,d,h){
    block(g,stone,x,y+h*.5,z,w,h,d,.055);
    block(g,soil,x,y+h,z,w-.1,.025,d-.1);
    block(g,white,x,y+.079,z+d/2,w-.18,.028,.02);
    leaves(g,Math.round(w*d*240),(p,i)=>{
      p.set(x+(R()-.5)*(w-.18),y+h,z+(R()-.5)*(d-.18));
      p.y+=.05*Math.sin(p.x*6);
    },.36,true);
  }
  const s=siteGroup;
  // West perimeter beds split cleanly to open the 4.6m vehicular driveway gate (z: 5.05..9.75)
  bed(s,-12.44,-.09,-1.67,1.22,13.34,.38);
  bed(s,-12.44,-.09,10.45,1.22,1.35,.38);
  for(const z of [-6.85,-1,2,4.75,10.45]){
    block(s,graphite,-12.44,.6,z,.16,.82,.16);
    block(s,white,-12.44,1.04,z,.164,.13,.164);
    block(s,brass,-12.44,1.14,z,.19,.072,.19);
  }
  // East perimeter beds split cleanly to open the 2.7m pedestrian garden gateway (z: 5.40..8.20)
  bed(s,11.73,-.09,-1.50,1.22,13.68,.38);
  bed(s,11.73,-.09,9.65,1.22,2.75,.38);
  for(const z of [-6.85,-1,2,5.15,8.5,10.35]){
    block(s,graphite,11.73,.6,z,.16,.82,.16);
    block(s,white,11.73,1.04,z,.164,.13,.164);
    block(s,brass,11.73,1.14,z,.19,.072,.19);
  }
  // Flush threshold aprons linking villa forecourt & patio directly onto both bridges
  block(s,stone,-12.95,-.075,7.43,2.45,.05,4.55);
  block(s,MATS.teakDeck,12.05,-.085,6.8,2.55,.09,2.65);
  bed(floor3Group,-.6,F3_Y+.015,-5.85,15.2,.78,.4);
  for(const x of [-6.36,5.82])bed(s,x,-.09,-8.66,7.16,.83,.42);
  bed(s,-6.36,-.09,11.15,10,.89,.32);
  bed(s,6.68,-.09,11.16,8.64,.9,.34);
  bed(floor2Group,-6.92,F2_Y+.06,5.61,5.5,.53,.32);
  bed(floor2Group,5.34,F2_Y+.06,5.59,5.2,.54,.26);
  bed(floor3Group,5.9,F3_Y+.05,4.56,5.53,.61,.26);
  bed(floor3Group,-5.29,F3_Y+.05,4.56,4.98,.61,.26);
  bed(floor2Group,-7.8,F2_Y+.05,1.35,3.2,.64,.48);
  for(const [g,x,y,z,sc] of [[s,-12.45,.26,4.25,1.46],[s,11.7,.26,8.82,1.27],[floor2Group,-9.48,4.04,2.35,.82],[floor2Group,9.34,4.1,3.65,.78]]){
    const t=createRealisticOliveTree(sc);
    t.position.set(x,y,z);g.add(t);
    if(g!==s)block(g,stone,x,y-.01,z,.62,.37,.61,.07);
  }
  for(const x of [-11.36,-5.7,-.64,3.29,10.55]){
    block(s,graphite,x,.33,11.13,.22,.82,.22);
    block(s,white,x,.77,11.13,.19,.17,.19);
    block(s,brass,x,.886,11.13,.24,.06,.24);
  }
  // Pale limestone paving, dark joints and soft contact underneath the cars
  for(let i=0;i<9;i++)for(let j=0;j<4;j++){
    block(s,stone,-11.22+i*1.39,-.078,6.65+j*1.134,1.374,.033,1.119);
  }
  const cv=document.createElement('canvas');cv.width=cv.height=128;
  const ctx=cv.getContext('2d'), grad=ctx.createRadialGradient(64,64,10,64,64,64);
  grad.addColorStop(0,'#000e');grad.addColorStop(.55,'#0009');grad.addColorStop(1,'#0000');
  ctx.fillStyle=grad;ctx.fillRect(0,0,128,128);
  const mat=new THREE.MeshBasicMaterial({map:new THREE.CanvasTexture(cv),transparent:true,depthWrite:false});
  for(const {group} of evCars){
    const shadow=new THREE.Mesh(new THREE.PlaneGeometry(6.74,3.6),mat);
    shadow.rotation.x=-Math.PI/2;shadow.position.y=.012;group.add(shadow);
  }
};
