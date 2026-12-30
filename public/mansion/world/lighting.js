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

function updateLightingHudLabel(){
  const mode=STATE.lightMode;
  const label=STATE.isManualTimePreview
    ? '预览 · '+skyPeriodName()
    : calendar.names[calendar.season]+' · '+skyPeriodName();
  const txtEl=document.getElementById('lighting-text');
  const btnEl=document.getElementById('btn-lighting');
  const iconEl=document.getElementById('lighting-icon');
  if(txtEl)txtEl.textContent=label;
  if(btnEl){
    btnEl.title='光影与季节 · '+label;
    btnEl.setAttribute('aria-label','光影与季节，当前为'+label);
    btnEl.classList.toggle('is-preview',Boolean(STATE.isManualTimePreview));
  }
  if(iconEl && typeof symbol==='function')iconEl.innerHTML=symbol(['day','dusk','night'][mode]);
}

// Only move the daylight key between presets. Leave weather and particles intact.
function daylightHeight() {
  const now = new Date();
  const time = now.getHours() + now.getMinutes() / 60;
  const phase = Math.max(0, Math.min(1, (time - 9) / 8));
  return 30 + 16 * Math.sin(Math.PI * phase);
}

function refreshDaylight() {
  if (calendar.hour !== 1) return;
  const height = daylightHeight();
  if (Math.abs(keyLight.position.y - height) < .01) return;
  keyLight.position.y = height;
  renderer.shadowMap.needsUpdate = true;
}

function applyLightingState(opts={}){
  const instant=Boolean(opts.instant)||STATE.reducedMotion;
  const mode=STATE.lightMode, day=mode===0;
  document.body.classList.toggle('twilight-ui',!day);
  const effect=coast.effect.value;
  updateLightingHudLabel();
  if(effect===1 && !coast.fleet)coast.fleet=balloonFleet();
  if(coast.fleet)coast.fleet.visible=effect===1 && calendar.season===1;
  coast.mode.value=mode;drawCoast(mode);

  const fogColor=new THREE.Color(['#b8cfdc','#87788a','#11213b'][mode]);
  const targetHemiColor=new THREE.Color(['#cbe3ff','#a5c7ff','#7896ce'][mode]);
  const targetHemiGround=new THREE.Color(day?'#827264':'#544451');
  let targetHemiIntensity=[1.24,.65,.34][mode];
  const targetKeyPos=new THREE.Vector3(-32,day?42:17,16);
  const targetKeyColor=new THREE.Color(['#fff3da','#ffba8a','#a4cfff'][mode]);
  let targetKeyIntensity=[3.2,1.91,.48][mode];
  let targetFillIntensity=[.58,.61,.39][mode];
  const targetRimColor=new THREE.Color(day?'#fafaff':'#ffac79');
  let targetRimIntensity=[.8,0.52,.3][mode];
  const targetExposure=[.95,1.08,1.16][mode];

  if (calendar.hour === 1 && STATE.syncRealTime) targetKeyPos.y = daylightHeight();

  fillLight.color.set('#8bcbff');
  fillLight.position.set(36,25,12);
  rimLight.position.set(-36,24,-12);

  if(effect===1){
    targetKeyColor.set('#ffbe86');
    targetKeyPos.set(14,22,-38);
    targetKeyIntensity=2.45;
    targetFillIntensity=.88;
    fogColor.set('#eac1ae');
  }else if(effect===2){
    targetKeyColor.set('#aebaff');
    targetRimColor.set('#66ffda');
    targetRimIntensity=1.12;
    targetHemiColor.set('#75d7ed');
    targetHemiIntensity=.48;
    fogColor.set('#12324a');
  }

  if(!scene.fog || !scene.fog.isFog){
    scene.fog=new THREE.Fog(fogColor.getHex(),43,324);
  }
  const fromFog=scene.fog.color.clone();
  changeSeason();
  const targetFog=scene.fog.color.clone();
  renderer.shadowMap.needsUpdate=true;

  if(instant){
    STATE.lightTransition=null;
    hemiLight.color.copy(targetHemiColor);
    hemiLight.groundColor.copy(targetHemiGround);
    hemiLight.intensity=targetHemiIntensity;
    keyLight.position.copy(targetKeyPos);
    keyLight.color.copy(targetKeyColor);
    keyLight.intensity=targetKeyIntensity;
    fillLight.intensity=targetFillIntensity;
    rimLight.color.copy(targetRimColor);
    rimLight.intensity=targetRimIntensity;
    renderer.toneMappingExposure=targetExposure;
    scene.fog.color.copy(targetFog);
  }else{
    scene.fog.color.copy(fromFog);
    STATE.lightTransition={
      startTime:performance.now(),
      duration:720,
      from:{
        hemiColor:hemiLight.color.clone(),
        hemiGround:hemiLight.groundColor.clone(),
        hemiIntensity:hemiLight.intensity,
        keyPos:keyLight.position.clone(),
        keyColor:keyLight.color.clone(),
        keyIntensity:keyLight.intensity,
        fillIntensity:fillLight.intensity,
        rimColor:rimLight.color.clone(),
        rimIntensity:rimLight.intensity,
        exposure:renderer.toneMappingExposure,
        fogColor:fromFog
      },
      to:{
        hemiColor:targetHemiColor,
        hemiGround:targetHemiGround,
        hemiIntensity:targetHemiIntensity,
        keyPos:targetKeyPos,
        keyColor:targetKeyColor,
        keyIntensity:targetKeyIntensity,
        fillIntensity:targetFillIntensity,
        rimColor:targetRimColor,
        rimIntensity:targetRimIntensity,
        exposure:targetExposure,
        fogColor:targetFog
      }
    };
  }

  for(const {light,day:d,night:n} of interiorLights){
    light.intensity=day?d*1.9:n*(light.position.y>7.7?1.89:4.14);
    if(light.position.y<7.7)light.color.set('#ffb570');
    light.distance=Math.min(7,light.distance);light.userData.base=light.intensity;
  }
  for(const {mat,day:d,night:n} of emissiveAccents){
    const val=day?d*.72:n*.85;
    mat.emissiveIntensity=val;
    if(!mat.userData)mat.userData={};
    mat.userData.litIntensity=val;
  }
}

function tickLightTransition(now){
  const tr=STATE.lightTransition;
  if(!tr)return;
  const raw=Math.min(1,(now-tr.startTime)/tr.duration);
  const e=raw*raw*(3-2*raw);
  hemiLight.color.lerpColors(tr.from.hemiColor,tr.to.hemiColor,e);
  hemiLight.groundColor.lerpColors(tr.from.hemiGround,tr.to.hemiGround,e);
  hemiLight.intensity=tr.from.hemiIntensity+(tr.to.hemiIntensity-tr.from.hemiIntensity)*e;
  keyLight.position.lerpVectors(tr.from.keyPos,tr.to.keyPos,e);
  keyLight.color.lerpColors(tr.from.keyColor,tr.to.keyColor,e);
  keyLight.intensity=tr.from.keyIntensity+(tr.to.keyIntensity-tr.from.keyIntensity)*e;
  fillLight.intensity=tr.from.fillIntensity+(tr.to.fillIntensity-tr.from.fillIntensity)*e;
  rimLight.color.lerpColors(tr.from.rimColor,tr.to.rimColor,e);
  rimLight.intensity=tr.from.rimIntensity+(tr.to.rimIntensity-tr.from.rimIntensity)*e;
  renderer.toneMappingExposure=tr.from.exposure+(tr.to.exposure-tr.from.exposure)*e;
  if(scene.fog)scene.fog.color.lerpColors(tr.from.fogColor,tr.to.fogColor,e);
  if(raw>=1){
    STATE.lightTransition=null;
    renderer.shadowMap.needsUpdate=true;
  }
}
