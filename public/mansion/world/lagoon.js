'use strict';

// The island faces the villa. All dimensions below are local metres.
let animateLagoon;
function buildLagoon(){
  const T=THREE,V=T.Vector3,root=new T.Group();
  root.position.z=93;root.rotation.y=Math.PI;scene.add(root);
  const still=new T.Group();root.add(still);
  const paint=(color,metalness=.15,roughness=.36)=>new T.MeshStandardMaterial({color,metalness,roughness});
  const light=color=>new T.MeshBasicMaterial({color});
  const pearl=paint('#f4f6ec'),steel=paint('#3e5968',.53),deck=paint('#cc9869'),ink=paint('#122e46'),
    blue=paint('#078fc0'),orange=paint('#f9713d'),aqua=light('#57f9ff'),warm=light('#ffdc96'),
    glass=new T.MeshPhongMaterial({color:0x29c8ee,emissive:0x147696,transparent:true,opacity:.45,shininess:95,depthWrite:false,side:T.FrontSide});
  aqua.color.multiplyScalar(1.9);warm.color.multiplyScalar(1.65);
  const put=(geo,m,x,y,z,parent=still)=>{
    const obj=new T.Mesh(geo,m);obj.position.set(x,y,z);parent.add(obj);return obj;
  };
  const box=(m,x,y,z,w,h,d,parent,r=0)=>put(r?new RoundedBoxGeometry(w,h,d,2,r):new T.BoxGeometry(w,h,d),m,x,y,z,parent);
  const disc=(m,x,y,z,r,h,parent)=>put(new T.CylinderGeometry(r,r,h,80),m,x,y,z,parent);
  const ring=(m,x,y,z,r,t,parent)=>{const o=put(new T.TorusGeometry(r,t,8,96),m,x,y,z,parent);o.rotation.x=Math.PI/2;return o};
  function bar(m,a,b,r,parent){
    const c=a.clone().lerp(b,.5);
    const rod=put(new T.CylinderGeometry(r,r,a.distanceTo(b),8),m,c.x,c.y,c.z,parent);
    rod.quaternion.setFromUnitVectors(new V(0,1,0),b.clone().sub(a).normalize());return rod;
  }
  function tube(m,path,r,n=90,parent){return put(new T.TubeGeometry(path,n,r,12,false),m,0,0,0,parent)}
  // Consolidate static parts by material. Keep moving parts separate.
  function bake(g){
    const bins=new Map();
    for(const o of g.children){
      o.updateMatrix();
      const raw=o.geometry, geo=raw.index?raw.toNonIndexed():raw;
      geo.applyMatrix4(o.matrix);
      if(!bins.has(o.material))bins.set(o.material,[]);
      bins.get(o.material).push(geo);
    }
    g.clear();
    for(const [m,parts] of bins){
      const geo=new T.BufferGeometry();
      for(const key of ['position','normal']){
        const data=new Float32Array(parts.reduce((n,p)=>n+p.attributes[key].array.length,0));
        let start=0;
        for(const p of parts){data.set(p.attributes[key].array,start);start+=p.attributes[key].array.length}
        geo.setAttribute(key,new T.BufferAttribute(data,3));
      }
      put(geo,m,0,0,0,g);
    }
  }
  function platform(x,z,r){
    disc(ink,x,-.35,z,r,1.5);ring(aqua,x,.12,z,r,.067);
    disc(pearl,x,.48,z,r+.14,.23);disc(deck,x,.61,z,r-.42,.06);
    ring(warm,x,.657,z,r-.62,.04);
  }
  platform(-17,0,17.8);platform(17,0,16.4);platform(0,10,9.8);
  // Promenade and small ferry dock
  function walk(x,z,u,v,w){
    const len=Math.hypot(x-u,z-v),rot=Math.atan2(u-x,v-z);
    const p=(d,h,s)=>new V(x+d*Math.sin(rot)+s*Math.cos(rot),h,z+d*Math.cos(rot)-s*Math.sin(rot));
    for(const [m,y,width,h] of [[steel,.09,w,.48],[deck,.44,w,.24]]){
      box(m,(x+u)/2,y,(z+v)/2,width,h,len).rotation.y=rot;
    }
    for(const side of [-1,1]){
      const s=side*(w/2-.09);
      bar(warm,p(0,1.42,s),p(len,1.42,s),.052);
      bar(pearl,p(0,.97,s),p(len,.97,s),.045);
      for(let j=0;j<=len;j+=2.2)bar(steel,p(j,.53,s),p(j,1.42,s),.048);
      for(let j=2;j<len;j+=8)bar(steel,p(j,-1.2,s*.79),p(j,0,s*.79),.24);
    }
  }
  walk(-32.5,76.5,-27,14,4.3);
  for(let i=0;i<5;i++)box(pearl,-32.5,.04+i*.11,77.85-i*.32,4.2,.14,.34);
  walk(32,0,43,0,3.2);
  box(steel,43,.04,0,3,.94,26);box(deck,43,.56,0,3,.12,26);
  for(let z=-12;z<=12;z+=3)disc(warm,44.35,.88,z,.11,.6);

  // Wave pools and circulating ripples
  const water=new T.ShaderMaterial({uniforms:{frost:climate.state,time:{value:0},day:{value:1}},
    vertexShader:`varying vec3 v;void main(){v=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
    fragmentShader:`varying vec3 v;uniform vec3 frost;uniform float time,day;
    void main(){
      vec2 p=v.xy;float t=time;
      float w=sin(p.x*3.6+sin(p.y*4.+t)+t)+sin(p.y*4.6+sin(p.x*3.-t)-t);
      float ripple=pow(max(0.,1.-abs(w)*.6),6.);
      vec3 base=mix(vec3(.002,.17,.31),vec3(.02,.89,.86),length(p)/8.);
      gl_FragColor=vec4(mix(base+.19*ripple,vec3(.51,.8,.91)+.06*sin(v.x*5.+v.z),frost.x)*day,1.);
      #include <tonemapping_fragment>
      #include <colorspace_fragment>
    }`});
  function pool(x,z,r){
    disc(pearl,x,.82,z,r+.4,.4);
    put(new T.CircleGeometry(r,80),water,x,1.03,z,root).rotation.x=-Math.PI/2;
    ring(aqua,x,1.04,z,r,.068);
  }
  pool(-15,7,7.5);pool(0,10,5.6);
  const rafts=[],jets=[];
  // Double helix slides around a glazed lift tower
  const cx=-19,cz=-4;
  disc(ink,cx,8.2,cz,1.74,15.2);
  for(let i=0;i<12;i++){
    const a=i*Math.PI/6;
    disc(i%3===0?aqua:steel,cx+1.77*Math.cos(a),8.1,cz+1.77*Math.sin(a),.068,15);
  }
  for(const y of [5,10,15.7,18.5]){
    disc(pearl,cx,y,cz,y>15?4.1:2.08,.32);
    ring(aqua,cx,y-.18,cz,y>15?4.05:2,.09);
  }
  box(pearl,cx,15.55,cz+4.74,2.6,.36,3.58);
  disc(glass,cx,17.2,cz,3.64,2.62);
  for(let i=0;i<8;i++){
    const a=i*Math.PI/4;
    disc(steel,cx+3.47*Math.cos(a),17.1,cz+3.47*Math.sin(a),.075,2.8);
  }
  for(const side of [-1,1]){
    const pts=[];
    for(let i=0;i<=84;i++){
      const u=i/84,a=u*3.5*Math.PI+Math.PI/2;
      const rad=3.75+4.9*Math.sin(u*Math.PI*.8)+(side>0?1.85:0);
      pts.push(new V(cx+side*rad*Math.cos(a),16.15-12.35*u,cz+rad*Math.sin(a)));
    }
    pts.push(new V(cx+side*6.4,3.1,cz+4),new V(-15+side*3.5,1.58,5),new V(-15+side*2.3,1.24,8));
    const path=new T.CatmullRomCurve3(pts);
    tube(side===1?orange:blue,path,.79,200);
    const top=pts.map(p=>p.clone().add(new V(0,.65,0)));
    tube(aqua,new T.CatmullRomCurve3(top),.071,200);
    for(let j=4;j<86;j+=5){
      const p=pts[j];
      const collar=put(new T.TorusGeometry(.807,.077,6,24),pearl,p.x,p.y,p.z);
      collar.quaternion.setFromUnitVectors(new V(0,0,1),pts[j+1].clone().sub(pts[j-1]).normalize());
      if(j%15===4)bar(steel,new V(p.x,.64,p.z),p,.106);
    }
    const float=ring(side>0?orange:warm,-15,1.14,10,.65,.146,root);
    rafts.push([float,side]);
  }
  for(let i=0;i<14;i++){
    const a=i*Math.PI/7;
    const path=new T.QuadraticBezierCurve3(new V(4.9*Math.cos(a),0,4.9*Math.sin(a)),new V(3*Math.cos(a),7,3*Math.sin(a)),new V(.85*Math.cos(a),0,.85*Math.sin(a)));
    const stream=tube(aqua,path,.042,25,root);stream.position.set(0,1.04,10);jets.push(stream);
  }
  // Oceanarium: an inhabited blue tank beneath a ribbed glass shell.
  const tank=paint('#065684');tank.emissive.set('#00628c');
  disc(ink,17,1.17,0,13,1.14);disc(tank,17,1.8,0,11.88,.3);
  
  for(const y of [1.74,8.7,9.32]){
    disc(pearl,17,y,0,12.6,.34);
    ring(aqua,17,y-.21,0,12.55,.085);
  }

  const dome=put(new T.SphereGeometry(12.15,64,24,0,Math.PI*2,0,Math.PI/2),glass,17,9.4,0);
  dome.scale.y=.64;
  for(let i=0;i<16;i++){
    const a=i*Math.PI/8;
    const arc=[];
    for(let j=0;j<=16;j++){
      const b=j*Math.PI/32,r=12.21*Math.cos(b);
      arc.push(new V(17+r*Math.cos(a),9.38+7.85*Math.sin(b),r*Math.sin(a)));
    }
    tube(pearl,new T.CatmullRomCurve3(arc),.105,26);
    const x=17+12.15*Math.cos(a),z=12.15*Math.sin(a);
    bar(pearl,new V(x,1.6,z),new V(x,9.34,z),.136);
  }
  for(const b of [.42,.92,1.35])ring(b>1?aqua:pearl,17,9.4+7.84*Math.sin(b),0,12.22*Math.cos(b),.088);
  ring(warm,17,17.25,0,2.05,.13);
  // Sweep two cantilevered fins around the outside, leaving the viewing gallery open.
  for(const side of [-1,1]){
    const spine=[];
    for(let i=0;i<=40;i++){
      const a=i*Math.PI/40;
      spine.push(new V(17+side*14.1*Math.sin(a),.76+12.1*Math.sin(a*.85),14*Math.cos(a)));
    }
    tube(pearl,new T.CatmullRomCurve3(spine),.39);
    tube(aqua,new T.CatmullRomCurve3(spine.map(p=>p.clone().add(new V(0,.36,0)))),.077);
  }
  // Light attenuates through the tank. The back wall masks unrelated scenery.
  function waterWall(back){
    const material=new T.ShaderMaterial({
      uniforms:water.uniforms,side:back?T.BackSide:T.FrontSide,
      transparent:!back,depthWrite:back,
      vertexShader:`varying vec3 v; void main(){v=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
      fragmentShader:`varying vec3 v;uniform float time;
      void main(){
        float h=v.y/6.82+.5;
        float x=atan(v.z,v.x)*12.;
        float w=sin(x*2.5+v.y+time*.63)+.6*sin(x*3.5+v.y*1.6-time*.72);
        float beam=pow(max(0.,.52+.34*w),4.)*.26;
        vec3 c=mix(vec3(.001,.018,.085),vec3(.002,.46,.58),pow(h,1.45));
        c+=vec3(.05,.78,.9)*(beam*h+.22*pow(h,16.));
        gl_FragColor=vec4(c,${back?'1.':'.23+beam'});
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`
    });
    put(new T.CylinderGeometry(12,12,6.82,96,1,true),material,17,5.24,0,root);
  }
  waterWall(true);waterWall(false);
  const coral=[paint('#fd7259'),paint('#feb04f'),paint('#24ae98'),paint('#9250ba')];
  const rand=randomStream(73);
  for(let i=0;i<66;i++){
    const a=i*2.4,r=5+rand()*5.4,x=17+r*Math.cos(a),z=r*Math.sin(a);
    const rock=put(new T.DodecahedronGeometry(.43+rand()*.63),steel,x,2,z);
    rock.scale.y=.47;rock.rotation.y=a;
    const base=new V(x,2,z);
    for(let j=-1;j<=1;j++){
      const mid=base.clone().add(new V(.25*j,.4+rand()*.6,.16*j));
      const end=mid.clone().add(new V(.31*j,.45+rand()*.7,.18*j));
      bar(coral[i%4],base,mid,.087);bar(coral[i%4],mid,end,.059);
      bar(coral[i%4],mid,mid.clone().add(new V(.34,.28,.12)),.044);
    }
  }
  const bubbles=new T.InstancedMesh(new T.SphereGeometry(1,6,5),new T.MeshBasicMaterial({color:0xbefaff,transparent:true,opacity:.6}),180);
  const drop=new T.Object3D();root.add(bubbles);
  function bubbleMotion(t){
    for(let i=0;i<180;i++){
      const a=i%9*2.4,h=(i*.782+t*(.42+i%4*.12))%6.4;
      drop.position.set(17+8.7*Math.cos(a)+.28*Math.sin(i+h),2+h,8.7*Math.sin(a)+.21*Math.cos(i-h));
      drop.scale.setScalar(.018+.044*(i%11)/11);drop.updateMatrix();bubbles.setMatrixAt(i,drop.matrix);
    }
    bubbles.instanceMatrix.needsUpdate=true;
  }
  // Interior gallery with a luminous oculus under the shell.
  disc(ink,17,9.55,0,11.93,.15);
  for(let i=0;i<4;i++){
    const r=9.7-1.66*i;
    ring(aqua,17,9.85+i*.89,0,r,.074);
    disc(glass,17,10.2+i*.89,0,r,.74);
  }
  for(let i=0;i<24;i++){
    const a=i*Math.PI/12;
    bar(pearl,new V(17+9.7*Math.cos(a),9.6,9.7*Math.sin(a)),new V(17+3*Math.cos(a),14.5,3*Math.sin(a)),.092);
  }
  const fishPaint=['#ff962a','#f8d277','#40dae8','#d7effc'].map(color=>{
    const m=paint(color);m.emissive.set(color);m.emissiveIntensity=.36;return m;
  });
  const shoal=[];
  for(let i=0;i<24;i++){
    const fish=new T.Group();root.add(fish);
    const mat=fishPaint[i%4];
    put(new T.SphereGeometry(.045,6,6),ink,.28,.054,.093,fish);
    put(new T.ConeGeometry(.14,.21,4),mat,-.05,.17,0,fish);
    const body=put(new T.SphereGeometry(1,12,8),mat,0,0,0,fish);
    body.scale.set(.47,.163,.124);
    put(new T.ConeGeometry(.24,.3,4),mat,-.5,0,0,fish).rotation.z=-Math.PI/2;
    shoal.push(fish);
  }
  const ray=new T.Group();root.add(ray);
  const skin=paint('#246385');skin.emissive.set('#073d59');
  const body=put(new T.SphereGeometry(1,24,16),skin,0,0,0,ray);
  body.scale.set(1.7,.44,1.12);
  const wings=[];
  for(const side of [-1,1]){
    const wing=put(new T.ConeGeometry(1.14,2.58,4),skin,0,0,0,ray);
    wing.geometry.rotateX(side*Math.PI/2);wing.geometry.translate(-.26,0,side*1.67);
    wing.scale.y=.21;wings.push(wing);
    put(new T.SphereGeometry(.081,8,6),aqua,1.21,.18,side*.59,ray);
  }
  tube(skin,new T.CatmullRomCurve3([new V(-1,0,0),new V(-2.5,.13,0),new V(-4,-.22,.27)]),.054,20,ray);
  // Shade sails, loungers and sculpted fan palms along the outer promenade
  const leaves=[paint("#30896e"),paint("#59aa72")];
  for(const [x,z] of [[-30,5],[-27,10],[-7,-9],[-30,-7],[-5,15],[5,15],[29,8],[30,-7],[8,-11]]){
    const tip=new V(x+.45,5,z);
    bar(deck,new V(x,.6,z),tip,.17);
    for(let i=0;i<9;i++){
      const a=i*2.4,l=2.1+.37*(i%3);
      const points=[];
      for(let k=0;k<=6;k++){
        const u=k/6;
        for(const s of [-1,1]){
          const w=.4*s*Math.sin(Math.PI*u);
          points.push(.45+l*u*Math.cos(a)-w*Math.sin(a),5+3*u-(3.4+i%2)*u*u,l*u*Math.sin(a)+w*Math.cos(a));
        }
      }
      const geo=new T.BufferGeometry();geo.setAttribute('position',new T.Float32BufferAttribute(points,3));
      const idx=[];for(let k=0;k<12;k+=2)idx.push(k,k+1,k+2,k+2,k+1,k+3);
      geo.setIndex(idx);geo.computeVertexNormals();
      const leaf=leaves[i%2];leaf.side=T.DoubleSide;put(geo,leaf,x,0,z);
    }
  }
  for(let i=0;i<5;i++){
    const x=-22+i*2.5,z=14.7+1.2*Math.sin(i*.7);
    box(pearl,x,.94,z,1,.31,2.3);
    box(blue,x,1.17,z+.77,1,.22,.89).rotation.x=-.48;
    if(i%2===0){
      disc(steel,x,2.05,z+1.38,.05,2.92);
      put(new T.ConeGeometry(1.91,.72,12),i===2?orange:pearl,x,3.62,z+1.38);
    }
  }
  const reserve=buildReserve({put,box,bar,bake,paint,pearl,steel,ink,deck,wood:deck,flame:orange});
  const tideShow=buildTideShow(root);
  bayLine=buildBayLine({put,box,disc,bar,bake,paint,pearl,steel,ink,aqua,warm,deck});
  const ships=buildPassengerShips({root,put,box,disc,bar,bake,paint,pearl,steel,ink,aqua,warm,orange,deck});
  // Inlaid perimeter lines and offset service rings
  for(const [x,z,r] of [[-17,0,17.8],[17,0,16.4],[0,10,9.8]]){
    ring(steel,x,.65,z,r-1,.045);
  }
  for(const [x,z,r] of [[-15,7,8.22],[0,10,6.4],[17,0,13.35]]){
    ring(pearl,x,.652,z,r,.09);
  }
  bake(still);
  animateLagoon=t=>{
    bubbleMotion(t);water.uniforms.time.value=t;water.uniforms.day.value=[1,.75,.46][STATE.lightMode];
    const open=calendar.season!==3&&!(calendar.season===0&&calendar.hour===3);
    jets.forEach((jet,i)=>{jet.visible=open;jet.scale.y=.6+.43*Math.sin(t*1.8+i*.9)});
    for(const [o] of rafts)o.visible=open;
    for(const [o,s] of rafts)o.position.set(-15+3.1*s+Math.sin(t*.57+s),1.14+.06*Math.cos(t*2),10+Math.sin(t*.53+s)*1.44);
    shoal.forEach((fish,i)=>{
      const a=t*.24+i*.135+Math.floor(i/8)*1.41,r=9.8+.98*Math.cos(i*12+t*.53);
      fish.position.set(17+r*Math.sin(a),5.1+1.19*Math.cos(i*8)+.4*Math.sin(t+i),r*Math.cos(a));
      fish.rotation.y=a+.19*Math.sin(t*6+i);
    });
    const a=1.15*Math.sin(t*.21);
    ray.position.set(17+8.4*Math.sin(a),5.96+.55*Math.sin(2*a),8.4*Math.cos(a));ray.rotation.y=a+Math.PI*.5*(1-Math.tanh(6*Math.cos(t*.21)));
    wings.forEach((w,i)=>w.rotation.x=(i?1:-1)*Math.sin(t*2)*.33);
    reserve(t);tideShow(t);ships(t);
  };
}
