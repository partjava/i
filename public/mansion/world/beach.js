'use strict';

function beachVisitors({island,fixed,bake,put,box,bar,paint,pearl,steel,ink,deck,wood,flame,height}){
  const T=THREE,V=T.Vector3,blue=paint('#087a9a'),sun=paint('#f4b430'),red=paint('#d05347');
  const ticks=[],summer=new T.Group(),props=new T.Group(),winter=new T.Group(),pier=new T.Group();
  island.add(summer,winter,pier);summer.add(props);
  let parent=summer;
  function person(x,y,z,shirt,yaw=0){
    const g=new T.Group();parent.add(g);g.position.set(x,y,z);g.rotation.y=yaw;
    const skin=paint(x%2?'#b47350':'#e3ab78');
    function ball(parent,m,x,y,z,r){
      return put(new T.SphereGeometry(r,12,8),m,x,y,z,parent);
    }
    put(new T.CapsuleGeometry(.204,.335,4,10),shirt,0,1.13,0,g).scale.z=.78;
    ball(g,skin,0,1.63,0,.176);ball(g,wood,0,1.71,-.03,.18).scale.y=.73;
    const arms=[],legs=[];
    for(const side of [-1,1]){
      const arm=new T.Group(),leg=new T.Group();g.add(arm,leg);
      arm.position.set(side*.215,1.34,0);leg.position.set(side*.114,.83,0);
      put(new T.CapsuleGeometry(.065,.47,3,8),skin,0,-.265,0,arm);
      ball(arm,skin,0,-.56,0,.07);
      put(new T.CapsuleGeometry(.097,.64,3,8),skin,0,-.39,0,leg);
      put(new T.CapsuleGeometry(.108,.21,3,8),ink,0,-.126,0,leg);
      ball(leg,skin,0,-.765,.048,.089).scale.z=1.48;
      arms.push(arm);legs.push(leg);
    }
    if(parent!==summer){
      const hat=ball(g,shirt,0,1.77,0,.206);
      const pom=ball(g,pearl,0,1.987,0,.066);
      const scarf=ball(g,red,0,1.454,0,.215);scarf.scale.y=.39;
      ticks.push(()=>{
        const cold=calendar.season===3;
        hat.visible=pom.visible=scarf.visible=cold;
        for(const arm of arms)arm.children[0].material=cold?shirt:skin;
        for(const leg of legs){
          leg.children[0].material=cold?ink:skin;
          leg.children[2].material=cold?wood:skin;
        }
      });
    }
    return {g,arms,legs};
  }
  // Loungers and striped parasols above the high tide line
  for(const [x,z,m] of [[-17,14,blue],[-12,15,flame],[13,14,sun],[18,13,blue]]){
    const y=height(x,z);
    for(let j=0;j<12;j++){
      const canopy=new T.ConeGeometry(2.03,.73,3,1,true,j*Math.PI/6,Math.PI/6);
      put(canopy,j%2?pearl:m,x,y+2.84,z-1.44,props);
    }
    bar(wood,new V(x,height(x,z-1.44)-.2,z-1.44),new V(x,y+3.23,z-1.44),.048,props);
    for(const side of [-1,1]){
      const u=x+side*.86,top=height(u,z);
      box(deck,u,top+.32,z,1.08,.16,2.56,props,.075);
      box(pearl,u,top+.44,z,1.03,.12,2.48,props,.05);
      box(m,u,top+.53,z-.79,.81,.13,.44,props,.05);
      for(const k of [-1,1])box(wood,u,top+.12,z+.95*k,.85,.28,.11,props);
      if(side===1){
        const {g,arms}=person(u,top+.7,z+.87,m);
        g.rotation.x=-Math.PI/2;arms[0].rotation.z=-.28;arms[1].rotation.z=.33;
        ticks.push(t=>g.position.y=top+.7+.012*Math.sin(t*2+x));
      }
    }
  }
  // Rally across a low net
  const center=3,z0=17,base=height(center,z0);
  for(const z of [z0-3.3,z0+3.3])bar(blue,new V(center,base,z),new V(center,base+2.56,z),.063,props);
  for(let i=0;i<6;i++)box(pearl,center,base+2.39-i*.154,z0,.03,i===0?.067:.017,6.6,props);
  for(let i=0;i<34;i++)box(pearl,center,base+2.01,z0-3.3+i*.2,.015,.78,.016,props);
  const ball=put(new T.SphereGeometry(.192,16,12),sun,0,0,0,summer);
  ticks.push(t=>{
    const a=t*1.65;ball.position.set(center+4.13*Math.cos(a),base+2.27+2.86*Math.abs(Math.sin(a)),z0+.44*Math.sin(2*a));
  });
  for(const side of [-1,1]){
    const x=center+4.5*side,y=height(x,z0);
    const {g,arms,legs}=person(x,y,z0,side===1?flame:blue,-side*Math.PI/2);
    ticks.push(t=>{
      const a=t*1.65,jump=Math.max(0,side*Math.cos(a))**12;
      g.position.y=y+.31*jump;g.position.z=z0+.44*Math.sin(2*a);
      arms.forEach((arm,i)=>{arm.rotation.x=-.33-2.33*jump;arm.rotation.z=(i?1:-1)*.23});
      legs[0].rotation.x=.31;legs[1].rotation.x=-.29;
    });
  }
  // Front crawl with alternating arm recovery, bubbles and trailing ripples
  for(let i=0;i<4;i++){
    const {g,arms,legs}=person(0,0,0,i%2?red:blue);
    const waterline=new T.Group();summer.add(waterline);
    for(let j=0;j<3;j++){
      const ripple=put(new T.TorusGeometry(.72,.019,5,30),pearl,0,0,-.73*j,waterline);
      ripple.rotation.x=-Math.PI/2;
    }
    ticks.push(t=>{
      const a=t*.19+i*1.56,yaw=Math.atan2(Math.cos(a)*6,-Math.sin(a)*1.72);
      g.position.set(-11+i*5+6*Math.sin(a),-.82+.041*Math.sin(4*t+i),31.9+i*1.42+1.36*Math.cos(a));
      g.rotation.set(1.46,yaw,.18*Math.sin(4*t),'YXZ');
      arms[0].rotation.x=4.3*t+i;arms[1].rotation.x=arms[0].rotation.x+Math.PI;
      legs[0].rotation.x=.17*Math.cos(t*7);legs[1].rotation.x=-legs[0].rotation.x;
      waterline.position.copy(g.position);waterline.position.y=-.744;waterline.rotation.y=yaw;
      waterline.children.forEach((c,j)=>{const u=(t*.74+j/3)%1;c.scale.set(.47+u,.63+u,1);c.position.y=-.032*u});
    });
  }
  bake(props);
  parent=winter;
  for(const side of [-1,1]){
    const {g,legs,arms}=person(0,0,0,side>0?blue:sun);
    ticks.push(t=>{
      const a=.127*t, z=16+side*.72,x=12*Math.sin(a)+side*.53;
      g.position.set(x,height(x,z),z);g.rotation.y=Math.PI/2+Math.PI*(.5-.5*Math.tanh(Math.cos(a)*10));
      legs[0].rotation.x=.41*Math.cos(x*3.6);legs[1].rotation.x=-legs[0].rotation.x;
      arms[0].rotation.x=legs[1].rotation.x;arms[1].rotation.x=legs[0].rotation.x;
    });
  }
  // Separate fishing pier
  parent=pier;
  const x=23;
  for(let k=0;k<6;k++)box(deck,x,.97-k*.09,15.15+k*.44,3.11,.19,.46,fixed);
  box(deck,x,.43,25,3.1,.32,15.2,fixed);
  for(let j=0;j<6;j++)for(const s of [-1,1]){
    bar(wood,new V(x+s*1.31,-1.6,19+j*2.6),new V(x+s*1.31,.8,19+j*2.6),.134,fixed);
  }
  for(const side of [-1,1]){
    const {arms}=person(x+side*.82,.59,31.95,side===1?blue:sun);
    arms.forEach(arm=>arm.rotation.x=-1.15);
    const rod=new T.Group();pier.add(rod);rod.position.set(x+side*.82,1.7,32.45);
    bar(ink,new V(),new V(0,4,0),.027,rod);
    const line=put(new T.CylinderGeometry(.009,.009,1,5),pearl,0,0,0,pier);
    const float=put(new T.SphereGeometry(.099,8,6),flame,0,0,0,pier);
    ticks.push(t=>{
      const a=1.2-.59*Math.max(0,Math.sin(.72*t+side))**14;
      rod.rotation.x=a;
      const length=2.45+4*Math.cos(a);
      line.position.set(rod.position.x,-.75+length/2,rod.position.z+4*Math.sin(a));line.scale.y=length;
      float.position.set(line.position.x,-.744+.047*Math.cos(4*t),line.position.z);
    });
  }
  return t=>{
    const rain=calendar.season===0&&calendar.hour===3;
    winter.visible=calendar.season===3;
    pier.visible=!rain;
    summer.visible=!winter.visible&&!rain;
    ticks.forEach(fn=>fn(t));
  };
}
