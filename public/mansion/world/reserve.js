'use strict';

const reserveOrigin=new THREE.Vector3(-104,0,65);
const reserveYaw=Math.atan2(-reserveOrigin.x,-reserveOrigin.z);
function reservePoint(x,y,z){
  return new THREE.Vector3(x,y,z).applyAxisAngle(new THREE.Vector3(0,1,0),reserveYaw).add(reserveOrigin).toArray();
}
// Rain forest reserve, west of the lagoon. Local +Z faces the swimming cove.
function buildReserve({put,box,bar,bake,paint,pearl,steel,ink,deck}){
  const T=THREE,V=T.Vector3,rand=randomStream(5071),tau=2*Math.PI;
  const island=new T.Group(),fixed=new T.Group();
  island.position.copy(reserveOrigin);island.rotation.y=reserveYaw;scene.add(island);island.add(fixed);
  const sand=paint('#f3ce92',0,.92),wood=paint('#56392e'),fern=paint('#27814e'),rock=paint('#35504d'),vine=paint('#235d43');
  const jade=paint('#48d9b4'),lilac=paint('#af66f4'),flame=paint('#f5844d');
  const shore=(x,z)=>Math.hypot(x/37,z/29)+.048*Math.sin(x*.24)*Math.cos(z*.15)+.024*Math.sin(.46*z+.37*x);
  const smooth=T.MathUtils.smoothstep;
  const height=(x,z)=>{
    const r=shore(x,z);
    return -.77+Math.min(1.79,(1-r)*7.4)+
      (1-smooth(r,.61,.95))*(1-smooth(z,0,13))*(2.25+1.17*Math.sin(.19*x+.29*z)+.65*Math.cos(.43*x-.17*z));
  };
  const terrain=new T.PlaneGeometry(88,70,178,140);terrain.rotateX(-Math.PI/2);
  const p=terrain.attributes.position,colors=[],tint=new T.Color();
  const green=new T.Color('#44713d'),dry=new T.Color('#f5d6a1'),wet=new T.Color('#bf935f');
  for(let i=0;i<p.count;i++){
    const x=p.getX(i),z=p.getZ(i),r=shore(x,z),y=height(x,z);
    p.setY(i,y);
    const forest=(1-smooth(z+Math.sin(x*.48)*1.7,6,13))*(1-smooth(r,.74,.92));
    tint.copy(dry).lerp(wet,smooth(r,.84,1)).lerp(green,forest).multiplyScalar(.88+.18*rand()+.055*Math.cos(x*.86+z*.65));
    // Diffuse contact shadows beneath loungers, parasols and the edge of the grove.
    let shade=0;
    for(const [sx,sz] of [[-17,14],[-12,15],[13,14],[18,13]]){
      const dx=x-sx,dz=z-sz;
      shade+=.27*Math.exp(-.38*(dx*dx+(dz+1.2)**2))+.28*Math.exp(-2*((Math.abs(dx)-.86)**2+dz*dz*.28));
    }
    shade+=.29*Math.exp(-.09*(z-9-Math.cos(x)*1.1)**2)*(.64+.3*Math.cos(x*.83));
    tint.multiplyScalar(1-shade);
    colors.push(tint.r,tint.g,tint.b);
  }
  terrain.setAttribute('color',new T.Float32BufferAttribute(colors,3));terrain.computeVertexNormals();
  const ground=new T.MeshLambertMaterial({vertexColors:true,emissive:'#211812'});
  put(terrain,ground,0,0,0,island);
  // Reuse one mesh per family of foliage, rocks and petals.
  const groups=[],marker=new T.Object3D();
  function batch(shape,material){
    const list=[];groups.push({shape,material,list});
    return (x,y,z,w,h,d,color,ry=0,rz=0,rx=0)=>{
      marker.position.set(x,y,z);marker.scale.set(w,h,d);marker.rotation.set(rx,ry,rz,'YXZ');marker.updateMatrix();
      list.push([marker.matrix.clone(),new T.Color(color)]);
    };
  }
  const matte=new T.MeshLambertMaterial({side:T.DoubleSide});
  ground.userData.forest=matte.userData.forest=true;
  const stone=batch(new T.DodecahedronGeometry(1,0),matte);
  const crown=batch(new T.IcosahedronGeometry(1,1),matte);
  const luminous=new T.MeshBasicMaterial();
  const bud=batch(new T.IcosahedronGeometry(1,0),luminous);
  const blade=new T.BufferGeometry(),vertices=[],faces=[];
  for(let i=0;i<=9;i++){
    const u=i/9,w=Math.pow(Math.sin(u*Math.PI),.7)*(.86+rand()*.22);
    for(const s of [-1,0,1])vertices.push(u,1.7*u-2.07*u*u-.16*Math.abs(s)*w,s*w*.19);
    if(i)for(const j of [0,1]){const k=i*3+j;faces.push(k-3,k,k-2,k,k+1,k-2)}
  }
  blade.setAttribute('position',new T.Float32BufferAttribute(vertices,3));blade.setIndex(faces);blade.computeVertexNormals();
  const leaf=batch(blade,matte);
  const greens=['#155340','#267149','#39894f','#116055','#648d3b','#559957'];
  function rosette(x,y,z,size,n,flower=false){
    for(let i=0;i<n;i++){
      const a=i*2.4+size,r=size*(.62+rand()*.61);
      leaf(x,y,z,r,r,r,flower&&i%4===0?'#dd6957':greens[i%6],a,rand()*.83-.19);
    }
    if(flower)bud(x,y+size*.72,z,.17,.36,.17,rand()<.5?'#64ffe9':'#ff8bd9');
  }
  function palm(x,z,h,lean){
    const y=height(x,z);
    const a=new V(x,y-.34,z),mid=new V(x+lean*.26,y+h*.52,z),b=new V(x+lean,y+h,z+.4);
    bar(wood,a,mid,h*.035,fixed);bar(wood,mid,b,h*.024,fixed);
    rosette(b.x,b.y,b.z,h*.49,16);
    rosette(x,y,z,h*.17,10,true);
  }
  for(const [x,z,h,l] of [[-25,11,10,2],[-18,9,8,-2],[-27,6,12,-3],[16,10,9,1.6],[23,13,11,-2],[28,8,7,2],[-9,9,6,-2]])palm(x,z,h,l);
  // Wind-carved basalt spires with shelves of moss.
  for(const [x,z,h,w] of [[-24,-7,15,5],[-15,-13,21,7],[-8,-11,13,6],[1,-15,17,7],[12,-10,24,6],[19,-8,17,5],[26,-5,12,4]]){
    for(let j=0;j<8;j++){
      const a=j*2.4,dx=x+Math.cos(a)*w*.58,dz=z+Math.sin(a)*w*.61;
      const top=h*(.62+rand()*.46),r=w*(.42+rand()*.32);
      stone(dx,top*.44,dz,r,top*.59,r,'#384d51',a,.11*Math.cos(a));
      crown(dx,top*.95,dz,r*.86,1.24,r*.86,greens[j%6],a);
      for(let k=0;k<3;k++)rosette(dx+rand()*2,top,dz+rand(),1.9,8);
    }
  }
  for(let i=0;i<210;i++){
    const x=rand()*66-33,z=rand()*34-23;
    if(Math.abs(x-3)<4&&z>7||shore(x,z)>.88||Math.abs(x+4)<5&&z>-10)continue;
    const y=height(x,z),h=3+rand()*6;
    if(z<4){
      bar(wood,new V(x,y-.4,z),new V(x,y+h,z),.21,fixed);
      for(let k=0;k<5;k++)crown(x+rand()*3-1.5,y+h-rand()*2,z+rand()*3-1.5,2.61,1.77,2.4,greens[(i+k)%6],k);
    }
    rosette(x,y,z,1.9+rand()*1.16,12,i%3===0);
  }
  // Giant umbrella tree with pendant seed lights
  const trunk=new V(8,17,1);
  for(let i=0;i<11;i++){
    const a=i*tau/11,dx=Math.cos(a),dz=Math.sin(a);
    const knee=new V(8+dx,9,1+dz),tip=new V(8+10*dx,21+2*Math.sin(3*a),1+9*dz);
    bar(wood,new V(8+4*dx,.5,1+4*dz),knee,.58,fixed);
    bar(wood,knee,trunk,.67,fixed);
    bar(wood,trunk,tip,.46,fixed);
    for(let j=0;j<7;j++){
      const u=.45+.55*rand();
      crown(8+dx*u*11+rand()*3-1.5,tip.y+2.1*(1-u)+rand(),1+dz*u*10,4.85,1.62,4.14,greens[j%4],a);
    }
    for(let j=0;j<5;j++){
      const end=tip.clone().add(new V(rand()*3-1.5,-2-rand()*6,rand()*3-1.5));
      bar(vine,tip,end,.049,fixed);
      bud(end.x,end.y,end.z,.12,.42,.12,j%2?'#6dfbff':'#eb79ff');
    }
  }
  // A small freshwater pool below the cascade.
  const lake=put(new T.CylinderGeometry(1,1,.7,64),paint('#159ba3'),-4,4.1,-1,island);
  lake.scale.set(6,1,7.4);
  for(let i=0;i<65;i++){
    const a=i*tau/65,x=-4+6*Math.sin(a),z=-1+7.4*Math.cos(a);
    stone(x,2.43,z,1.8,2.1+rand(),1.98,'#47645d',a,.21*Math.sin(9*a));
    rosette(x,4.29,z,1.43,8,i%3===0);
  }
  const fall=new T.ShaderMaterial({transparent:true,side:T.DoubleSide,uniforms:{time:{value:0},sun:{value:1}},
    vertexShader:`varying vec2 v; void main(){v=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
    fragmentShader:`varying vec2 v;uniform float time,sun;
    void main(){float s=v.y*9.+time*6.;float streak=.5+.5*sin(v.x*133.+2.*sin(v.x*79.+s)+s);
    vec3 c=mix(vec3(.018,.36,.56),vec3(.77,1.,1.),streak*.65+pow(1.-v.y,4.));
    gl_FragColor=vec4(c*sun,.66+.31*streak);}`});
  const sheet=new T.PlaneGeometry(5.7,11,48,24),attr=sheet.attributes.position;
  for(let j=0;j<attr.count;j++){
    const u=sheet.attributes.uv.getY(j);
    attr.setZ(j,2.1*Math.sqrt(1-u)+.24*Math.sin(attr.getX(j)*6));
  }
  put(sheet,fall,-4,9.94,-5.3,island);
  stone(-4,8,-8.8,5,8.57,4,'#364945');
  for(let j=0;j<90;j++)bud(-7+rand()*6,4.4+rand()*.32,-3+rand(),.17,.16,.19,'#c8ffff');
  for(let j=0;j<105;j++){
    const a=rand()*tau,x=Math.sin(a)*35,z=Math.cos(a)*28;
    if(z>8&&Math.abs(x)<26)continue;
    stone(x,.14,z,.55+rand()*2,.4+rand()*1.8,1.03+Math.sin(j*3)*.48,'#455959',a,.53*Math.sin(j*14));
  }
  // Small leaves break the silhouette of the large crowns.
  const tuft=batch(new T.OctahedronGeometry(1,0),matte);
  const detail=randomStream(491);
  for(const [matrix,c] of groups[1].list){
    const m=matrix.elements;
    for(let i=0;i<24;i++){
      const a=detail()*tau,d=detail()*1.64;
      const dx=Math.sin(d)*Math.cos(a),dy=Math.cos(d),dz=Math.sin(d)*Math.sin(a);
      const w=.21+detail()*.54;
      tuft(m[12]+dx*Math.hypot(m[0],m[2]),m[13]+dy*m[5],m[14]+dz*Math.hypot(m[8],m[10]),w*1.37,w*.44,w*.86,c.clone().multiplyScalar(.54+detail()*1.14),a,detail()-.5);
    }
  }
  const dustGeo=new T.BufferGeometry(),seeds=[];
  for(let i=0;i<570;i++){
    const x=detail()*52-26,z=detail()*13;
    seeds.push(x,height(x,z)+detail()**2*12+.4,z);
  }
  dustGeo.setAttribute('position',new T.Float32BufferAttribute(seeds,3));
  const motes=new T.ShaderMaterial({transparent:true,depthWrite:false,blending:T.AdditiveBlending,uniforms:fall.uniforms,
    vertexShader:`uniform float time;varying float f;
    void main(){vec3 p=position;float a=time*.7+p.x*6.;f=pow(.5+.5*sin(a*2.1),3.);
      p+=vec3(sin(a),cos(a+p.y),sin(a+p.z))*.6;
      vec4 mv=modelViewMatrix*vec4(p,1.);gl_Position=projectionMatrix*mv;
      gl_PointSize=clamp(330./max(1.,-mv.z),2.,10.);
    }`,
    fragmentShader:`varying float f;void main(){
      float v=length(gl_PointCoord-.5);
      gl_FragColor=vec4(.3,1.,.87,f*(1.-smoothstep(.015,.46,v)));
    }`});
  const spores=new T.Points(dustGeo,motes);island.add(spores);
  for(const {shape,material,list} of groups){
    const mesh=new T.InstancedMesh(shape,material,list.length);
    list.forEach(([m,c],i)=>{mesh.setMatrixAt(i,m);mesh.setColorAt(i,c)});
    if(material===matte && shape!==groups[0].shape){
      mesh.userData.rainforest=true;calendar.greens.push(mesh);
    }
    island.add(mesh);
  }
  const visitors=beachVisitors({island,fixed,bake,put,box,bar,paint,pearl,steel,ink,deck,wood,flame,height});
  bake(fixed);
  return t=>{
    spores.visible=STATE.lightMode!==0;
    matte.color.set(['#ecffc4','#ffffff','#ffdfb4','#b9daec'][calendar.season]);
    matte.emissive.set(['#2c4236','#30362f','#163443'][STATE.lightMode]);
    visitors(t);fall.uniforms.time.value=calendar.season===3?t*.09:t;fall.uniforms.sun.value=[1,.78,.45][STATE.lightMode];
    luminous.color.setScalar([.61,1.45,4][STATE.lightMode]);
  };
}
