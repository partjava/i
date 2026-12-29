'use strict';
function makeNeighbors(){
  const walkers=[];
  function actor(x,z,index,angler=false){
    const root=new THREE.Group();districtGroup.add(root);root.position.set(x,-.031,z);
    function piece(parent,geo,c,x,y,z){
      const m=new THREE.Mesh(geo,new THREE.MeshStandardMaterial({color:c}));parent.add(m);m.position.set(x,y,z);return m;
    }
    const coat=['#e79a42','#419d98','#f0dfc0','#b94f46'][index%4],skin='#cf9776';
    const ball=(p,r,c,y)=>piece(p,new THREE.SphereGeometry(r,12,8),c,0,y,0);
    piece(root,new THREE.CapsuleGeometry(.19,.32,4,10),coat,0,1.1,0).scale.z=.76;
    ball(root,.158,skin,1.56);ball(root,.164,'#302322',1.62).scale.y=.72;
    const legs=[],arms=[];
    for(const side of [-1,1]){
      for(const arm of [true,false]){
        const joint=new THREE.Group();root.add(joint);joint.position.set(side*(arm?.212:.099),arm?1.3:.82,0);
        piece(joint,new THREE.CapsuleGeometry(arm?.066:.084,arm?.42:.61,3,8),arm?coat:'#26334b',0,arm?-.225:-.36,0);
        if(arm)ball(joint,.065,skin,-.52);
        else piece(joint,new RoundedBoxGeometry(.16,.12,.29), '#e8dfd4',0,-.75,.052);
        (arm?arms:legs).push(joint);
      }
    }
    const umbrella=piece(root,new THREE.ConeGeometry(.71,.29,16),coat,0,2.07,0);
    const stick=piece(root,new THREE.CylinderGeometry(.013,.013,.88),0x333333,.17,1.56,.12);
    let pole,line;
    if(angler){
      pole=new THREE.Group();root.add(pole);pole.position.set(.14,1.12,.44);
      piece(pole,new THREE.CylinderGeometry(.009,.023,3.5),0x342621,0,1.75,0);
      line=piece(root,new THREE.CylinderGeometry(.006,.006,1),0xd6ebf7,0,0,0);
    }
    const hat=ball(root,.185,coat,1.682),pom=ball(root,.055,'#fff9ed',1.876);
    const scarf=ball(root,.196,'#aa3441',1.41);scarf.scale.y=.38;
    walkers.push(t=>{
      hat.visible=pom.visible=scarf.visible=calendar.season===3;
      const rain=calendar.season===0&&calendar.hour===3;
      umbrella.visible=stick.visible=rain&&!angler;
      if(angler){
        const a=1.19-.66*Math.pow(Math.max(0,Math.cos(t*.69)),12);
        pole.rotation.x=a;arms[0].rotation.x=arms[1].rotation.x=-1.21;
        const y=1.12+3.5*Math.cos(a);
        line.position.set(.14,(y-.77)/2,.44+3.5*Math.sin(a));line.scale.y=y+.77;
      }else{
        const u=(t*(1+index*.065)+index*7)%36;
        root.position.x=x+Math.min(u,36-u);
        root.rotation.y=Math.PI/2+Math.PI*THREE.MathUtils.smoothstep(u,17.55,18.45)-Math.PI*THREE.MathUtils.smoothstep(u,35.3,36);
        const step=Math.sin((t*(1+index*.065)+index)*5.6)*.39;
        legs[0].rotation.x=arms[1].rotation.x=step;legs[1].rotation.x=arms[0].rotation.x=-step;
        if(rain)arms[1].rotation.x=-1.7;
      }
    });
  }
  actor(-22,-24.88,0,true);actor(8,-24.85,1,true);
  for(let i=0;i<6;i++)actor(i<3?-26:5,-25.42-i%3*1.14,i);
  return t=>walkers.forEach(w=>w(t));
}
