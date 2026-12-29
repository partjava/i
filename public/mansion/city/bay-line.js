'use strict';

let bayLine;
function buildBayLine({put,box,disc,bar,bake,paint,pearl,steel,ink,aqua,warm,deck}){
  const T=THREE,V=T.Vector3,stationary=new T.Group();
  scene.add(stationary);
  const seaGlass=paint('#17506a',.6,.19),gold=paint('#d99d5b',.52),porcelain=paint('#eafcff',.29);
  const path=new T.CatmullRomCurve3([
    [-60,6,-18],[-49,6,-18],[-36,6,-18],[-17,6.7,-18],
    [5,7,-18],[16,7,-14],[22,7,-3],[22,7,13],[24,7.9,29],
    [36,8.4,51],[39,7,69],[39,6,81],[39,6,91],[39,6,103]
  ].map(x=>new V(...x)));
  path.arcLengthDivisions=750;
  const length=path.getLength();
  const pos=(s,dy=0,side=0)=>{
    const u=T.MathUtils.clamp(s/length,0,1),p=path.getPointAt(u),d=path.getTangentAt(u);
    return p.add(new V(-side*d.z,dy,side*d.x));
  };
  // Sweep a continuous guide beam so joints do not flash as the train passes.
  function beam(m,y,x,w,h){
    const pts=[],indices=[];
    for(let j=0;j<=240;j++){
      for(const [a,b] of [[-1,-1],[-1,1],[1,1],[1,-1]]){
        const p=pos(j*length/240,y+a*h/2,x+b*w/2);pts.push(p.x,p.y,p.z);
      }
      if(j)for(let i=0;i<4;i++){
        const a=(j-1)*4+i,b=(j-1)*4+(i+1)%4;
        indices.push(a,a+4,b,b,a+4,b+4);
      }
    }
    const geo=new T.BufferGeometry();geo.setAttribute('position',new T.Float32BufferAttribute(pts,3));geo.setIndex(indices);
    geo.computeVertexNormals();put(geo,m,0,0,0,stationary);
  }
  beam(steel,-.42,0,1.22,.76);beam(pearl,-.1,0,1.84,.25);
  for(const s of [-1,1])beam(aqua,-.31,s*.64,.064,.069);
  for(let i=6;i<length-3;i+=14){
    const p=pos(i);
    if(Math.abs(p.x+38)<5||Math.abs(p.x)<2.5||Math.abs(p.z-6.8)<2.3||Math.abs(p.x-30)<2.3)continue;
    const joint=pos(i,-2.7);
    disc(steel,p.x,-.52,p.z,1.01,1.71,stationary);
    disc(pearl,p.x,.3,p.z,.85,.19,stationary);
    bar(pearl,new V(p.x,0,p.z),joint,.39,stationary);
    for(const s of [-1,1])bar(pearl,joint,pos(i+s*2.7,-.68),.25,stationary);
  }
  function station(x,z,rot){
    const g=new T.Group();scene.add(g);g.position.set(x,0,z);g.rotation.y=rot;
    box(ink,0,5.39,0,9.3,.65,21,g,.3);
    box(deck,0,5.78,0,9.1,.13,20.8,g);
    for(const s of [-1,1]){
      box(warm,4.63*s,5.49,0,.08,.09,20.6,g);
      for(const k of [-7,7]){
        disc(steel,s*3.65,2,k,.39,6.85,g);
        bar(pearl,new V(3.7*s,5.8,k),new V(4.8*s,11.2,k),.13,g);
      }
      box(steel,4*s,6.41,0,.092,.095,20,g);
    }
    box(seaGlass,2.82,2.96,0,2.3,6.09,3.2,g,.35);
    for(const k of [-1.4,1.4])box(aqua,3.99,3,k,.08,5.8,.09,g);
    // Passengers wait behind a tactile strip on either platform.
    const coats=[gold,ink,pearl,seaGlass],face=paint('#c48d68');
    for(const side of [-1,1]){
      box(gold,side*1.87,5.866,0,.16,.026,19.7,g);
      for(const z of [-5,5]){
        box(deck,side*3.46,6.25,z,.58,.16,2.58,g,.07);
        for(const dz of [-.94,.94])box(steel,side*3.46,6,z+dz,.45,.46,.13,g);
      }
      for(let k=0;k<5;k++){
        const z=[-8,-5.8,-2.5,4,7.7][k]+side*.31;
        const x=side*(2.46+.19*Math.sin(7*k)),h=k===2?.83:1;
        for(const l of [-1,1])bar(ink,new V(x,5.86,z+l*.12),new V(x,5.86+h*.88,z+l*.091),.081,g);
        put(new T.CapsuleGeometry(.181,.36*h,3,8),coats[(k+(side>0?2:0))%4],x,5.86+h*1.12,z,g);
        put(new T.SphereGeometry(.157,10,8),face,x,5.86+h*1.59,z,g);
        put(new T.SphereGeometry(.164,10,8),ink,x+.031*side,5.86+h*1.66,z,g).scale.y=.72;
      }
    }
    // Paired membranes, high at the wing tips and pinched along the ridge.
    const sail=paint('#e7eee8',.22);sail.side=T.DoubleSide;
    for(const s of [-1,1]){
      function point(a,b){
        return new V(s*(.11+5.85*a),10.03+2.78*a*a+1.65*b*b-.87*a*b*s,b*(11.8-3.8*a*a));
      }
      const pts=[],index=[];
      for(let j=0;j<=24;j++)for(let k=0;k<=12;k++){
        const v=point(k/12,j/12-1);pts.push(...v.toArray());
        if(k&&j){const c=j*13+k;index.push(c-14,c-1,c,c-14,c,c-13)}
      }
      const geo=new T.BufferGeometry();geo.setAttribute('position',new T.Float32BufferAttribute(pts,3));geo.setIndex(index);geo.computeVertexNormals();
      put(geo,sail,0,0,0,g);
      for(const a of [0,.3,.62,.98]){
        const spine=Array.from({length:25},(_,j)=>point(a,j/12-1));
        put(new T.TubeGeometry(new T.CatmullRomCurve3(spine),32,.079,6),a>.9?aqua:gold,0,0,0,g);
      }
      for(const b of [-1,1]){
        const lip=Array.from({length:13},(_,j)=>point(j/12,b));
        put(new T.TubeGeometry(new T.CatmullRomCurve3(lip),16,.113,8),pearl,0,0,0,g);
      }
    }
    bake(g);
  }
  station(-49,-18,Math.PI/2);station(39,91,0);
  box(steel,37,.04,91,9,.86,6,stationary);
  box(deck,37,.52,91,9,.17,6,stationary);
  bake(stationary);
  const cars=[];
  for(let j=-1;j<=1;j++){
    const g=new T.Group();scene.add(g);
    if(j!==1)box(steel,0,1.25,3.23,1.88,1.81,.44,g,.17);
    box(ink,0,.29,0,1.64,.58,5.84,g,.22);
    box(porcelain,0,1.41,0,2.6,2.45,6.32,g,.85);
    box(seaGlass,0,1.71,0,2.67,1.37,6.33,g,.58);
    box(steel,0,2.65,0,1.66,.115,4.32,g,.055);
    for(const side of [-1,1]){
      box(aqua,1.29*side,.87,0,.075,.09,5.4,g);
      for(let i=-2;i<=2;i++){
        box(ink,1.33*side,1.7,i,.04,1.16,.083,g);
        box(warm,1.338*side,2.065,i+.31,.04,.092,.47,g);
      }
    }
    for(const side of [-1,1]){
      for(const k of [-1,1]){
        box(steel,side*1.318,1.38,k*1.57,.087,1.83,.91,g,.04);
        box(ink,side*1.37,1.67,k*1.57,.034,.88,.73,g,.015);
        box(gold,side*1.39,1.36,k*1.57,.025,1.77,.037,g);
      }
      box(steel,side*1.27,.56,0,.046,.065,4.71,g);
      for(let k=-3;k<=3;k++)box(ink,side*.52,2.713,k*.54,.48,.02,.062,g);
    }
    if(j){
      box(ink,0,1.47,j*2.77,2.29,1.55,1.24,g,.57);
      box(warm,0,1.16,j*3.4,1.53,.103,.064,g);
    }
    bake(g);cars.push(g);
  }
  const focus=new V(),eye=new V();
  let clockTime=4.8;
  function tick(dt){
    clockTime+=dt;
    const phase=clockTime%56,local=phase<28?phase:56-phase;
    const u=T.MathUtils.clamp((local-2)/24,0,1);
    const distance=11+(length-23)*(.5-.5*Math.cos(Math.PI*u));
    cars.forEach((car,i)=>{
      const s=distance+(i-1)*6.48;
      car.position.copy(pos(s));car.lookAt(pos(s+1.5).sub(pos(s-1.5)).add(car.position));
    });
    const dir=phase<28?1:-1;
    const sEye=T.MathUtils.clamp(distance+dir*10.7,1.2,length-1.2);
    const uEye=sEye/length;
    const tan=path.getTangentAt(uEye);
    eye.copy(pos(sEye,2.45,0));

    // Look smoothly ahead along the viaduct; extend along tangent near track ends so view never degenerates
    const sAhead=T.MathUtils.clamp(sEye+dir*24,0,length);
    if(Math.abs(sAhead-sEye)>=10){
      focus.copy(pos(sAhead,1.65,0));
    }else{
      focus.copy(eye).addScaledVector(tan,dir*24);
      focus.y=Math.max(4.5,eye.y-0.85);
    }

    // Gentle scenic glance toward the coastal villa when gliding past the mid-bay curve
    const villaWeight=T.MathUtils.smoothstep(uEye,0.14,0.34)*(1-T.MathUtils.smoothstep(uEye,0.56,0.78));
    if(villaWeight>0.001){
      focus.lerp(new V(0,5.2,0),villaWeight*0.22);
    }
    // Keep camera pitch slightly downward so OrbitControls maxPolarAngle never clamps/jitters
    if(focus.y>eye.y-0.55)focus.y=eye.y-0.55;
  }
  tick(0);
  return {tick,eye,focus};
}
