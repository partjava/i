'use strict';
const calendar={
  season:2, hour:2, names:['春','夏','秋','冬'], times:['晨曦','日光','黄昏','夜色'],
  greens:[], fogRange:324
};
function setupSkies(){
  const btn=document.getElementById('btn-lighting'),panel=document.getElementById('skies');
  const show=on=>{panel.hidden=!on;btn.setAttribute('aria-expanded',String(on))};
  const palettes=['#68bde7,#ffcca1','#318ad2,#d8efff','#675a91,#ff9c63','#0b1637,#417aa0'];
  function row(key,labels){
    const group=document.createElement('div');group.className=key;panel.append(group);
    labels.forEach((name,i)=>{
      const item=document.createElement('button');item.textContent=name;
      item.dataset[key]=i;item.style.setProperty('--sky','linear-gradient(155deg,'+palettes[i]+')');
      item.onclick=()=>{
        calendar[key]=i;
        STATE.lightMode=[0,0,1,2][calendar.hour];STATE.isTwilight=STATE.lightMode!==0;
        coast.effect.value=calendar.hour===0?1:calendar.season===3&&calendar.hour===3?2:0;
        applyLightingState();sync();
        if(key==="hour"&&STATE.place==="reef")frameDestination(740);
        if(key==='hour'){show(false);btn.focus()}
      };
      group.append(item);
    })
  }
  function sync(){
    for(const k of ['season','hour'])panel.querySelectorAll('[data-'+k+']').forEach((b,i)=>b.setAttribute('aria-pressed',String(calendar[k]===i)));
    panel.querySelector('[data-hour="3"]').textContent=['夜色 · 春雨','夜色 · 烟花','夜色 · 月夜','夜色 · 极光'][calendar.season];
    panel.querySelector('[data-hour="0"]').textContent=calendar.season===1?'晨曦 · 热气球':'晨曦';
  }
  row('season',calendar.names);row('hour',calendar.times);sync();
  btn.onclick=()=>show(panel.hidden);
  document.addEventListener('pointerdown',e=>{if(!panel.contains(e.target)&&!btn.contains(e.target))show(false)});
  document.addEventListener('keydown',e=>{if(e.key==='Escape'&&!panel.hidden){show(false);btn.focus()}});
}
function changeSeason(){
  const {season:q,hour:h}=calendar;
  if(calendar.previous!==q)for(const mesh of calendar.greens){
    const a=mesh.instanceColor;
    if(!a)continue;
    mesh.userData.summer??=a.array.slice();
    const raw=mesh.userData.summer, c=new THREE.Color();
    for(let i=0;i<a.count;i++){
      c.fromArray(raw,i*3);
      const level=Math.min(1.15,.48+c.g*1.65);
      if(mesh.userData.grass){
        if(q!==1)c.set(['#89b959',null,'#ce944b','#eaf5ff'][q]).multiplyScalar(level);
      }else if(mesh.userData.rainforest){
        // Keep evergreen foliage between clusters of copper and new growth.
        const group=(i*37)%17;
        if(q===0)c.lerp(new THREE.Color(group<3?'#ffacba':'#88ca53'),group<3?.53:.26);
        if(q===2&&group<7)c.lerp(new THREE.Color(group<3?'#dc6132':'#dfad39'),.56);
        if(q===3)c.lerp(new THREE.Color('#538499'),.43);
      }else if(q!==1)c.set([i%4?'#ffacc7':'#fff0ed',null,i%3?'#ee812b':'#b7381a',i%4?'#e2f2ff':'#587389'][q]).multiplyScalar(level);
      mesh.setColorAt(i,c);
    }
    a.needsUpdate=true;
  }
  calendar.previous=q;
  calendar.lawn.color.set(['#578849','#364d37','#98713b','#ecf6ff'][q]);
  calendar.road.roughness=q===0&&h===3?.15:.84;
  scene.fog.color.lerp(new THREE.Color(['#e8b9ce','#8ec9ee','#ffc484','#bcdcff'][q]),h===3?.08:.26);
  scene.fog.far=[420,506,458,395][q];
  if(h===0)scene.fog.far*=.91;
  if(h===3&&q===0)scene.fog.far=355;
  climate.set(q,h);
  calendar.fogRange=scene.fog.far;
  if(!calendar.effects)calendar.effects=createSeasonEffects();
  calendar.effects.reset(q,h);
}
function createSeasonEffects(){
  const random=randomStream(153);
  const geo=new THREE.BufferGeometry(), data=[];
  for(let i=0;i<16000;i++)data.push(random()*166,random()*54,random()*166);
  geo.setAttribute('position',new THREE.Float32BufferAttribute(data,3));
  const mat=new THREE.ShaderMaterial({
    uniforms:{anchor:{value:new THREE.Vector3()},t:{value:0},kind:{value:0}},transparent:true,depthWrite:false,
    vertexShader:`uniform vec3 anchor;uniform float t,kind; varying float fade;
    void main(){
      vec3 p=position;
      bool rain=kind==4.;
      p.y=mod(p.y-t*(rain?13.:kind==3.?1.6:1.),54.);
      p.x+=rain?p.y*.13:sin(p.y*.38+p.z)*1.4;
      p.xz=mod(p.xz-anchor.xz+83.,166.)-83.+anchor.xz;
      fade=(abs(p.x)<11. && p.z> -6.5 && p.z<5.95 && p.y<11.5)|| (distance(p.xz,vec2(-17.,93.))<12.05 && p.y<9.25)?0.:.86;
      fade*=1.-smoothstep(71.,83.,max(abs(p.x-anchor.x),abs(p.z-anchor.z)));
      vec4 mv=modelViewMatrix*vec4(p,1.);
      gl_Position=projectionMatrix*mv;
      gl_PointSize=clamp((rain?480.:kind==3.?82.:147.)/max(1.,-mv.z),1.,rain?28.:9.);
    }`,
    fragmentShader:`uniform float kind;varying float fade;
    void main(){
      vec2 uv=gl_PointCoord-.5;
      if(kind==4.)uv.x=(uv.x+.13*uv.y)*13.;
      else if(kind<3.)uv.x+=.65*uv.y;
      float a=(1.-smoothstep(.21,.5,length(uv)))*fade;
      vec3 color=kind==0.?vec3(1.,.46,.62):kind==2.?vec3(1.,.31,.025):vec3(.8,.94,1.);
      gl_FragColor=vec4(color,a*(kind==4.?.32:1.));
    }`
  });
  const dust=new THREE.Points(geo,mat);dust.frustumCulled=false;scene.add(dust);
  const bursts=[];
  for(let j=0;j<3;j++){
    const pts=new THREE.BufferGeometry(),v=[];
    for(let i=0;i<230;i++){
      const p=new THREE.Vector3().randomDirection().multiplyScalar(.65+.35*random());v.push(...p.toArray())
    }
    pts.setAttribute('position',new THREE.Float32BufferAttribute(v,3));
    const star=new THREE.Points(pts,new THREE.PointsMaterial({size:.21,color:[0xffad53,0xff538c,0x5feaff][j],transparent:true,depthWrite:false,blending:THREE.AdditiveBlending}));
    star.material.color.multiplyScalar(4);scene.add(star);bursts.push(star)
  }
  const people=makeNeighbors();
  return {
    reset(q,h){
      mat.uniforms.kind.value=q===0&&h===3?4:q;
      geo.setDrawRange(0,q===3||q===0&&h===3?16000:2100);
      dust.visible=q!==1;
      bursts.forEach(b=>b.visible=q===1&&h===3);
    },
    tick(t){
      mat.uniforms.t.value=t;
      mat.uniforms.anchor.value.copy(controls.target).lerp(camera.position,.28);
      people(t);
      bursts.forEach((b,i)=>{
        if(!b.visible)return;
        const u=(t*.24+i/3)%1;
        b.position.set([14,-63,-32][i],22+2*i-7*u*u,-89);
        b.scale.setScalar(.15+6*(1-Math.exp(-6*u)));
        b.material.opacity=Math.max(0,1-u*1.45);
      });
    }
  }
}
