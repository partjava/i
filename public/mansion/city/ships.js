'use strict';

function buildPassengerShips({root,put,box,disc,bar,bake,paint,pearl,steel,ink,aqua,warm,orange,deck}){
  const T=THREE;
  const ships=[];
  const wakeMat=new T.MeshBasicMaterial({color:0xc1fbff,transparent:true,opacity:.34,depthWrite:false});
  for(let i=0;i<3;i++){
    const ship=new T.Group();root.add(ship);ships.push(ship);
    const hull=paint(['#164776','#317e95','#223043'][i]);
    const stripe=[orange,aqua,warm][i];
    // Flared bow with a tapered waterline. The hull extends below the water.
    function shell(mat,y,h,scale){
      const shape=new T.Shape();
      shape.moveTo(-3.5,-14);shape.lineTo(3.5,-14);shape.lineTo(3.5,6);
      shape.quadraticCurveTo(3.3,12,0,16);shape.quadraticCurveTo(-3.3,12,-3.5,6);shape.closePath();
      const geo=new T.ExtrudeGeometry(shape,{depth:h,bevelEnabled:false});
      geo.rotateX(Math.PI/2);
      const p=geo.attributes.position;
      for(let j=0;j<p.count;j++)p.setX(j,p.getX(j)*(1+p.getY(j)*.056)*scale);
      geo.computeVertexNormals();put(geo,mat,0,y,0,ship);
    }
    shell(hull,2.4,3.48,1);shell(stripe,.43,.18,.926);shell(pearl,2.7,.31,1.012);
    box(deck,0,2.72,-2,6.71,.09,23.8,ship);
    const levels=i===0?4:i===1?2:3;
    for(let j=0;j<levels;j++){
      const len=21-j*2.1,y=3.39+j*1.4,w=6-j*.32;
      box(ink,0,y,-.6,w,1.34,len,ship,.49);
      box(pearl,0,y+.66,-.6,w+.5,.33,len+.7,ship,.16);
      for(const s of [-1,1]){
        box(stripe,s*(w/2+.17),y+.58,-.6,.066,.087,len,ship);
        for(let k=1;k<len-1;k+=1.32)box((k+j)%4<2?warm:steel,s*w*.502,y,-.6-len/2+k,.06,.51,.86,ship);
      }
    }
    const top=2.78+levels*1.4;
    box(ink,0,top+.45,3,4.57,.96,4,ship,.35);
    box(pearl,0,top+1.02,3,5.1,.22,4.6,ship);
    disc(pearl,0,top+2,3,.076,2.17,ship);
    disc(warm,0,top+3.11,3,.136,.23,ship);
    for(const z of [-4.5,-1.7]){
      box(hull,0,top+.9,z,2.18,2,1.75,ship,.37).rotation.x=-.21;
      box(stripe,0,top+1.61,z-.15,2.24,.3,1.78,ship);
    }
    for(const s of [-1,1]){
      for(const z of [-7,-3,1])box(orange,s*3.16,3.2,z,.78,.66,3.1,ship,.3);
      bar(pearl,new T.Vector3(s*3.21,3.24,6),new T.Vector3(0,3.24,15.86),.074,ship);
      if(i!==2)box(wakeMat,s*3.38,.09,-19.2,.69,.027,13,ship).rotation.y=-s*.22;
    }
    bake(ship);
  }
  ships[2].position.set(49,-.77,0);ships[2].scale.setScalar(.91);
  return t=>ships.forEach((ship,i)=>{
    ship.position.y=-.77+.075*Math.sin(t*.92+i);ship.rotation.z=.012*Math.sin(t+i);
    if(i===2)return;
    const a=t*.033+i*Math.PI+.42;
    ship.position.x=66*Math.cos(a);ship.position.z=-50+15*Math.sin(a);
    ship.rotation.order='YXZ';ship.rotation.y=Math.atan2(-66*Math.sin(a),15*Math.cos(a));
  });
}
