'use strict';

// One continuous circuit. X grows east, Z grows south. All distances are metres.
function coastalCircuit({nw,ea,cs,ws}){
  const points=[],V=THREE.Vector3,flat=(x,z)=>new V(x,-.035,z);
  const last=()=>points[points.length-1];
  const add=p=>{if(!points.length||last().distanceTo(p)>.00001)points.push(p)};
  const turn=(x,z,end)=>addCurve(new THREE.QuadraticBezierCurve3(last(),flat(x,z),end));
  function addCurve(curve){
    for(const p of curve.getPoints(48))add(p);
  }
  function lane(bridge,u,offset){
    const {x,y,z}=bridge.sample(u,offset);
    return new V(x,y,z);
  }
  function bridgeSpan(bridge,offset,inbound){
    for(let j=0;j<=256;j++)add(lane(bridge,.951*(inbound?1-j/256:j/256),offset));
  }
  // The far shore is a real part of the route. Ease onto the ring, then
  // leave it on a tangent matching the next bridge, including its slope.
  function coastArc(next,offset){
    const a=last(),b=lane(next,.951,offset);
    const angle=p=>(Math.atan2(-p.z,p.x)+2*Math.PI)%(2*Math.PI),radius=200.85;
    const start=angle(a)+.042,end=angle(b)-.042;
    const rim=t=>new V(radius*Math.cos(t),-.03,-radius*Math.sin(t));
    const tangent=t=>new V(-Math.sin(t),0,-Math.cos(t));
    const lead=a.clone().sub(points[points.length-2]).normalize();
    const exit=lane(next,.945,offset).sub(b).normalize();
    addCurve(new THREE.CubicBezierCurve3(a,a.clone().addScaledVector(lead,5),rim(start).addScaledVector(tangent(start),-5),rim(start)));
    for(let i=1;i<=320;i++)add(rim(start+(end-start)*i/320));
    addCurve(new THREE.CubicBezierCurve3(last(),rim(end).addScaledVector(tangent(end),5),b.clone().addScaledVector(exit,-5),b));
  }
  // NW bridge -> eastbound waterfront -> east viaduct.
  bridgeSpan(nw,-1.9,true);
  add(flat(-39.9,-40));
  turn(-39.9,-32,flat(-31.9,-32));
  bridgeSpan(ea,1.9,false);
  coastArc(cs,-2.1);
  // Cable bridge -> westbound waterfront -> southbound avenue -> west bridge.
  bridgeSpan(cs,-2.1,true);
  add(flat(30.4,-40.6));
  turn(30.4,-35.8,flat(25.6,-35.8));
  add(flat(-31.9,-35.8));
  turn(-39.9,-35.8,flat(-39.9,-27.8));
  add(flat(-39.9,.35));
  turn(-39.9,5.15,flat(-44.7,5.15));
  bridgeSpan(ws,1.9,false);
  coastArc(nw,-1.9);

  // Resample by distance so Bézier parameterisation cannot change speed.
  const path=new THREE.CurvePath();
  for(let i=1;i<points.length;i++)path.add(new THREE.LineCurve3(points[i-1],points[i]));
  const length=path.getLength(),n=Math.ceil(length*2),ds=length/n;
  const samples=Array.from({length:n},(_,i)=>path.getPoint(i/n));
  const at=i=>samples[(i+n)%n];
  const speed=[],bend=[],signal=[],times=[0];
  for(let i=0;i<n;i++){
    const a=at(i).clone().sub(at(i-4)),b=at(i+4).clone().sub(at(i));
    const k=Math.atan2(a.x*b.z-a.z*b.x,a.dot(b))/(4*ds);
    bend.push(k);
    speed.push(Math.min(Math.hypot(at(i).x,at(i).z)>70?12:8.8,Math.sqrt(3.6/Math.max(.001,Math.abs(k)))));
  }
  // Limit braking and acceleration on both sides of the loop seam.
  for(let j=0;j<2*n;j++){
    const i=n-1-j%n;
    speed[i]=Math.min(speed[i],Math.sqrt(speed[(i+1)%n]**2+5*ds));
  }
  for(let j=0;j<2*n;j++){
    const i=j%n;
    speed[i]=Math.min(speed[i],Math.sqrt(speed[(i+n-1)%n]**2+3.5*ds));
  }
  for(let i=0;i<n;i++){
    times.push(times[i]+2*ds/(speed[i]+speed[(i+1)%n]));
    signal[i]=0;
    for(let j=0;j<26;j++){
      const k=bend[(i+j)%n];
      if(Math.abs(k)>.052){signal[i]=Math.sign(k);break}
    }
  }
  const duration=times[n];
  // Stagger opposing turns at the north-west junction by half a headway.
  // Compare the two turn midpoints, avoiding boundary tests sensitive to rounding.
  function nearestTime(x,z,dx){
    let best=Infinity,time=0;
    samples.forEach((p,i)=>{
      if((at(i+1).x-p.x)*dx<=0)return;
      const d=(p.x-x)**2+(p.z-z)**2;
      if(d<best){best=d;time=times[i]}
    });
    return time;
  }
  const crossings=[nearestTime(-37.9,-34,1),nearestTime(-37.9,-33.8,-1)];
  const phase=(crossings[1]-crossings[0])/duration;
  let count=20,best=-1;
  for(let c=18;c<=26;c++){
    const gap=Math.min(phase*c%1,1-phase*c%1)*duration/c;
    if(gap>best){count=c;best=gap}
  }
  function locate(time){
    const t=time%duration;
    let lo=0,hi=n;
    while(hi-lo>1){const mid=(lo+hi)>>1;if(times[mid]<=t)lo=mid;else hi=mid}
    return lo+(t-times[lo])/(times[hi]-times[lo]);
  }
  function point(s,out){
    const i=Math.floor(s);
    return out.copy(at(i)).lerp(at(i+1),s-i);
  }
  return {duration,count,point,locate,speed,signal,n};
}

function startTraffic(roads,paint,glass,head,tail){
  const route=coastalCircuit(roads);
  const colors=['#edece4','#496680','#913c32','#213449','#c5d1d4','#37675d','#c18a46'];
  const target=new THREE.Vector3(),rear=new THREE.Vector3();
  const cars=Array.from({length:route.count},(_,i)=>{
    const car=new THREE.Group();
    fitTrafficCar(car,paint(colors[i%colors.length],.27,.58),glass,head,tail,i%3===0);
    districtGroup.add(car);return car;
  });
  let time=0;
  function advance(dt){
    time=(time+dt)%route.duration;
    cars.forEach((car,j)=>{
      const s=route.locate(time+route.duration*j/cars.length),i=Math.floor(s);
      route.point(s,car.position);
      route.point(s+2.6,target);route.point(s-2.6,rear);
      target.sub(rear).add(car.position);
      car.lookAt(target);
      const {blink,brakes}=car.userData;
      blink.visible=route.signal[i]!==0&&(time+j*.13)%.8<.42;
      blink.position.x=-route.signal[i]*.79;
      brakes.visible=route.speed[(i+3)%route.n]<route.speed[i]-.08;
    });
  }
  advance(0);
  return advance;
}
