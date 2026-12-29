'use strict';
function balloonFleet(){
  const fleet=new THREE.Group();scene.add(fleet);
  const cloth=new THREE.MeshStandardMaterial({vertexColors:true,roughness:.88});
  const wicker=new THREE.MeshStandardMaterial({color:'#83432a'});
  const cord=new THREE.MeshBasicMaterial({color:'#53342a'});
  const profile=[[.18,-1.17],[.22,-1.05],[.48,-.78],[.77,-.45],[.94,-.12],[1,.21],[.96,.5],[.82,.76],[.61,.96],[.32,1.09],[0,1.13]];
  for(const [x,y,z,r,color] of [[-56,20,-40,2.86,'#e75530'],[-118,24,-55,2.65,'#138b99'],[12,18,-66,2.22,'#e59b25'],[52,23,-91,3.3,'#bd4457'],[88,22,36,4,'#da6036'],[-29,26,98,4,'#378aaa']]){
    const group=new THREE.Group(), geo=new THREE.LatheGeometry(profile.map(p=>new THREE.Vector2(...p)),96).toNonIndexed();
    const pos=geo.attributes.position, colors=[];
    for(let i=0;i<pos.count;i++){
      const a=Math.atan2(pos.getX(i),pos.getZ(i)), b=1-.039*Math.pow(Math.cos(a*8),6);
      pos.setXYZ(i,pos.getX(i)*b,pos.getY(i),pos.getZ(i)*b);
      const stripe=Math.floor(i/(6*(profile.length-1)*6));
      const tint=new THREE.Color(stripe%2?'#fff2cf':color);
      colors.push(tint.r,tint.g,tint.b);
    }
    geo.setAttribute('color',new THREE.Float32BufferAttribute(colors,3));geo.computeVertexNormals();
    group.add(new THREE.Mesh(geo,cloth));
    const basket=new THREE.Mesh(new THREE.CylinderGeometry(.145,.12,.21,8),wicker);
    basket.position.y=-1.54;group.add(basket);
    for(const side of [-1,1]){
      const line=new THREE.Mesh(new THREE.CylinderGeometry(.012,.009,.35,5),cord);
      line.position.set(side*.13,-1.3,0);group.add(line);
    }
    group.scale.setScalar(r);group.position.set(x,y,z);group.userData.origin=[x,y];fleet.add(group);
  }
  return fleet;
}
function applyLightingState(){
  const mode=STATE.lightMode, night=mode===2, day=mode===0;
  document.body.classList.toggle('twilight-ui',!day);
  const effect=coast.effect.value;
  const label=calendar.names[calendar.season]+' · '+calendar.times[calendar.hour];
  document.getElementById('lighting-text').textContent=label;
  document.getElementById('btn-lighting').setAttribute('aria-label','选择场景，当前为'+label);
  if(effect===1 && !coast.fleet)coast.fleet=balloonFleet();
  if(coast.fleet)coast.fleet.visible=effect===1 && calendar.season===1;
  document.getElementById("lighting-icon").innerHTML=symbol(['day','dusk','night'][mode]);
  coast.mode.value=mode;drawCoast(mode);
  scene.fog=new THREE.Fog(['#b8cfdc','#87788a','#11213b'][mode],43,324);renderer.shadowMap.needsUpdate=true;
  hemiLight.color.set(['#cbe3ff','#a5c7ff','#7896ce'][mode]);
  hemiLight.groundColor.set(day?'#827264':'#544451');
  hemiLight.intensity=[1.24,.65,.34][mode];
  keyLight.position.set(-32,day?42:17,16);
  keyLight.color.set(['#fff3da','#ffba8a','#a4cfff'][mode]);
  keyLight.intensity=[3.2,1.91,.48][mode];
  fillLight.color.set('#8bcbff');fillLight.position.set(36,25,12);
  fillLight.intensity=[.58,.61,.39][mode];
  rimLight.color.set(day?'#fafaff':'#ffac79');rimLight.position.set(-36,24,-12);
  rimLight.intensity=[.8,0.52,.3][mode];
  renderer.toneMappingExposure=[.95,1.08,1.16][mode];
  if(effect===1){
    keyLight.color.set('#ffbe86');keyLight.position.set(14,22,-38);keyLight.intensity=2.45;
    fillLight.intensity=.88;scene.fog.color.set('#eac1ae');
  }else if(effect===2){
    keyLight.color.set('#aebaff');rimLight.color.set('#66ffda');rimLight.intensity=1.12;
    hemiLight.color.set('#75d7ed');hemiLight.intensity=.48;scene.fog.color.set('#12324a');
  }
  changeSeason();
  for(const {light,day:d,night:n} of interiorLights){
    light.intensity=day?d*1.9:n*(light.position.y>7.7?1.89:4.14);
    if(light.position.y<7.7)light.color.set('#ffb570');
    light.distance=Math.min(7,light.distance);light.userData.base=light.intensity;
  }
  for(const {mat,day:d,night:n} of emissiveAccents)mat.emissiveIntensity=day?d*.72:n*.85;
}
