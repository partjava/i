'use strict';
    /**
     * =========================================================================
     * 9. 真实家居比例的两只萌宠：小奶牛（黑白奶牛猫）& 小哈（毛绒哈士奇）
     * =========================================================================
     */
// Plush companions. Generate short tapered fibres in local surface space.
// One buffer per articulated part, with the coat markings shared by skin and fur.
function companion(dog){
  const root=new THREE.Group(), bodyPivot=new THREE.Group(), headG=new THREE.Group(),tailG=new THREE.Group();
  root.add(bodyPivot);bodyPivot.add(headG,tailG);
  const R=randomStream(dog?432:232), V=THREE.Vector3,C=THREE.Color;
  const black=new C(dog?'#545257':'#414046'),cream=new C('#fff8eb'),pink=new C('#ed8999');
  const clamp=t=>Math.min(1,Math.max(0,t));
  const fur=[],ears=[],eyes=[],legs=[];
  function plush(parent,pos,size,mark,count,length,shape=1){
    const [w,h,d]=size,geo=new THREE.SphereGeometry(1,64,40);
    const vert=geo.attributes.position,colors=[],p=new V(),q=new V(),normal=new V(),col=new C();
    const xyz=[],rgb=[];
    function sample(x,y,z){
      const a=Math.pow(Math.max(.00001,1-y*y),(shape-1)*.5);
      p.set(w*x*a,h*y,d*z*a);
      normal.set(x/w,y/h,z/d).normalize();
      col.copy(mark.isColor?mark:mark(x,y,z));
      const light=.46+.47*Math.max(0,.62*y+.59*z-.34*x)+.14*y;
      col.multiplyScalar(light);
    }
    for(let i=0;i<vert.count;i++){
      sample(vert.getX(i),vert.getY(i),vert.getZ(i));
      vert.setXYZ(i,p.x,p.y,p.z);colors.push(col.r,col.g,col.b);
    }
    geo.computeVertexNormals();geo.setAttribute('color',new THREE.Float32BufferAttribute(colors,3));
    const m=new THREE.Mesh(geo,new THREE.MeshBasicMaterial({vertexColors:true}));
    parent.add(m);m.position.set(...pos);
    for(let i=0;i<count;i++){
      let y=R()*2-1,a=R()*Math.PI*2,r=Math.sqrt(1-y*y);
      sample(r*Math.sin(a),y,r*Math.cos(a));
      const l=length*(.45+R()*.7), k=.9+R()*.19;
      q.set(R()-.5,R()-.5,R()-.5).cross(normal).normalize().multiplyScalar(.0028);
      for(const sign of [-1,1]){
        xyz.push(p.x+q.x*sign,p.y+q.y*sign,p.z+q.z*sign);
        rgb.push(col.r*k*.93,col.g*k*.93,col.b*k*.93);
      }
      p.addScaledVector(normal,l*.74);
      xyz.push(p.x+l*(R()-.5)*.7,p.y-l*(.4+R()*.65),p.z+l*(R()-.5)*.6);
      rgb.push(col.r*k*1.12,col.g*k*1.12,col.b*k*1.12);
    }
    const g=new THREE.BufferGeometry();
    g.setAttribute('position',new THREE.Float32BufferAttribute(xyz,3));
    g.setAttribute('color',new THREE.Float32BufferAttribute(rgb,3));
    const hair=new THREE.Mesh(g,new THREE.MeshBasicMaterial({vertexColors:true,side:THREE.DoubleSide}));
    m.add(hair);fur.push(hair);return m;
  }
  function oval(parent,color,x,y,z,w,h,d,lit=false){
    const m=new THREE.Mesh(new THREE.SphereGeometry(1,32,22),lit?new THREE.MeshBasicMaterial({color}):new THREE.MeshStandardMaterial({color,roughness:.37}));
    m.scale.set(w,h,d);m.position.set(x,y,z);parent.add(m);return m;
  }
  function line(parent,pts,color,width){
    const geo=new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts.map(a=>new V(...a))),14,width,6,false);
    parent.add(new THREE.Mesh(geo,new THREE.MeshBasicMaterial({color})));
  }
  headG.position.set(0,.778,.222);
  const blend=new C();
  plush(headG,[0,0,0],[.408,.345,.334],(x,y,z)=>{
    let border=dog?-.13-.18*x*x:-.39+.48*Math.exp(-x*x*10)+.29*Math.exp(-x*x*75);
    let mask=(border-y)*12;
    if(dog)mask=Math.max(mask,(1-((Math.abs(x)-.375)/.235)**2-((y-.214+.23*(Math.abs(x)-.38))/.145)**2)*3);
    return blend.copy(black).lerp(cream,clamp(mask+.5)*clamp(z*3));
  },34000,dog?.032:.021,.81);
  for(const side of [-1,1]){
    const ear=new THREE.Group();headG.add(ear);ears.push(ear);
    ear.position.set(side*.247,.226,-.013);ear.rotation.z=-side*.29;
    // Rounded triangular ear with inset concha
    const path=new THREE.Shape();path.moveTo(-.16,-.06);path.quadraticCurveTo(-.131,.045,-.037,.166);
    path.quadraticCurveTo(.005,.218,.045,.164);path.quadraticCurveTo(.116,.066,.145,-.077);path.closePath();
    for(const inner of [false,true]){
      const g=new THREE.ExtrudeGeometry(path,{depth:inner?.008:.068,bevelSegments:5,bevelSize:inner?.009:.035,bevelThickness:inner?.006:.034});
      const e=new THREE.Mesh(g,new THREE.MeshStandardMaterial({color:inner?(dog?cream:pink):black,roughness:.94}));
      if(inner){e.scale.set(.61,.68,1);e.position.set(0,.002,.072)}else e.position.z=-.034;
      ear.add(e);
    }
    const eye=new THREE.Group();headG.add(eye);eyes.push(eye);
    eye.position.set(side*(dog?.104:.133),dog?-.027:.007,dog?.32:.31);
    eye.rotation.y=side*.23;eye.scale.setScalar(dog?.54:1);
    oval(eye,'#24191a',0,0,0,.079,.074,.041);
    oval(eye,dog?'#734427':'#a2672d',0,-.003,.008,.075,.069,.039,true);
    oval(eye,'#140f14',-side*.006,.004,.022,.059,.063,.033,true);
    oval(eye,'#563222',-side*.006,-.033,.043,.036,.014,.008,true);
    oval(eye,'#fffffa',-.026,.029,.052,.014,.016,.006,true);
    oval(eye,'#e9faff',.026,-.018,.054,.006,.006,.004,true);
    plush(headG,[side*.047,-.103,.318],[.068,.052,.046],cream,800,.009);
    if(!dog)for(let j=0;j<3;j++)line(headG,[[side*.074,-.097,.355],[side*.17,-.083-j*.018,.33],[side*(.297-j*.015),-.072-j*.04,.271]],'#bbb6ad',.00105);
    const hip=new THREE.Group();bodyPivot.add(hip);
    hip.position.set(side*.13,.276,.188);legs.push(hip);
    plush(hip,[0,-.095,0],[.081,.146,.092],black,1450,.016);
    plush(hip,[0,-.208,.026],[.083,.064,.096],cream,1050,.014);
    const back=new THREE.Group();bodyPivot.add(back);back.position.set(-side*.14,.27,-.165);legs.push(back);
    plush(back,[0,-.077,0],[.098,.147,.117],black,1600,.02);
    plush(back,[0,-.202,.026],[.084,.063,.093],cream,950,.013);
  }
  const nose=oval(headG,dog?'#292326':'#fa7d94',0,-.062,.367,dog?.046:.034,dog?.032:.023,.025);
  const v=nose.geometry.attributes.position;
  for(let i=0;i<v.count;i++)v.setX(i,v.getX(i)*(.84+.37*v.getY(i)));
  oval(headG,'#fff1ec',-.009,-.052,.39,.008,.004,.003,true);
  if(dog){
    oval(headG,'#492620',0,-.145,.331,.056,.036,.015);
    oval(headG,'#f28487',0,-.168,.345,.034,.029,.014,true);
  }else for(const s of [-1,1])line(headG,[[0,-.085,.367],[0,-.126,.356],[.032*s,-.146,.343],[.063*s,-.137,.344]],'#533e41',.003);
  plush(bodyPivot,[0,.349,-.028],[.237,.272,.319],(x,y,z)=>blend.copy(black).lerp(cream,clamp((y+.51-Math.abs(x)*1.2)*15)*clamp((z-.48)*8)),9500,.026);
  tailG.position.set(0,.302,-.27);
  for(let i=0;i<9;i++){
    let t=i/8,r=(dog?.076:.049)+.02*t;
    plush(tailG,[.09*t,.30*t,-.23*Math.sin(t*2.1)],[r,r,r],dog&&i>6?cream:black,380,.018);
  }
  const contact=new THREE.Mesh(new THREE.CircleGeometry(.32,36),new THREE.MeshBasicMaterial({color:'#21141a',transparent:true,opacity:.19,depthWrite:false}));
  contact.rotation.x=-Math.PI/2;contact.position.y=.012;root.add(contact);
  const hitMesh=new THREE.Mesh(new THREE.BoxGeometry(.85,1.23,1.03),new THREE.MeshBasicMaterial({visible:false}));
  hitMesh.position.y=.61;hitMesh.userData.petId=dog?'dog':'cat';root.add(hitMesh);
  root.scale.setScalar(dog?.89:.8);
  function pose(t,moving,rest,dt){
    contact.material.opacity=.19*(1-clamp(bodyPivot.position.y*3)); const b=(t+(dog?1.5:0))%4.1;
    const blink=rest?.06:1-.94*Math.exp(-((b-2.1)**2)/.003);
    eyes.forEach(e=>e.scale.y=blink*(dog?.54:1));
    ears[0].rotation.z=.29+.21*Math.exp(-((b-1.18)**2)/.013);
    headG.rotation.z=(moving?.034:.119)*Math.sin(t*(moving?7:1.76));
    const close=camera.position.distanceToSquared(root.position)<65;
    for(const f of fur)f.visible=close;
    if(STATE.camMode===(dog?'dog':'cat')&&!moving){
      const want=Math.atan2(camera.position.x-root.position.x,camera.position.z-root.position.z)-root.rotation.y;
      root.rotation.y+=Math.atan2(Math.sin(want),Math.cos(want))*Math.min(1,dt*5);
      headG.rotation.x=-.12;
    }
    tailG.rotation.y=Math.sin(t*(dog?6:2))*.45;
  }
  return {root,bodyPivot,headG,tailG,legs,hitMesh,pose};
}
