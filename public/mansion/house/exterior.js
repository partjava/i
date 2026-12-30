'use strict';
const architectural={roof:new THREE.Group(),glazing:[],screens:[]};
function updateSections(){
  const cut=STATE.floorCutaway;
  architectural.roof.visible=cut!=='3';
  for(const panel of architectural.glazing){
    const inside=STATE.mode!=='explore'||STATE.camMode!=='god';
    panel.visible=!(inside||cut==='3'&&panel.parent===floor3Group);
  }
  for(const screen of architectural.screens)screen.visible=STATE.mode==='explore'&&STATE.camMode==='god';
}
function block(group,mat,x,y,z,w,h,d,r=0){
  const m=new THREE.Mesh(r?new RoundedBoxGeometry(w,h,d,2,r):new THREE.BoxGeometry(w,h,d),mat);
  m.position.set(x,y,z);m.castShadow=m.receiveShadow=!mat.isMeshBasicMaterial;
  m.userData.staticBox = !r;
  group.add(m);return m;
}
// A rounded, hollow perimeter, leaving stairwells and the central light well clear.
function fascia(g,x,y,z,w,h,d,r,inset,mat){
  const path=(s,a,b,t)=>{
    s.moveTo(a-t,b);s.lineTo(-a+t,b);s.absarc(-a+t,b-t,t,Math.PI*.5,Math.PI);
    s.lineTo(-a,-b+t);s.absarc(-a+t,-b+t,t,Math.PI,Math.PI*1.5);
    s.lineTo(a-t,-b);s.absarc(a-t,-b+t,t,-Math.PI*.5,0);
    s.lineTo(a,b-t);s.absarc(a-t,b-t,t,0,Math.PI*.5);return s;
  };
  const shape=path(new THREE.Shape(),w/2,d/2,r);
  shape.holes.push(path(new THREE.Path(),w/2-inset,d/2-inset,Math.max(.05,r-inset)));
  const mesh=new THREE.Mesh(new THREE.ExtrudeGeometry(shape,{depth:h,curveSegments:9,bevelEnabled:false}),mat);
  mesh.position.set(x,y-h/2,z);mesh.rotation.x=-Math.PI/2;
  mesh.castShadow=mesh.receiveShadow=!mat.isMeshBasicMaterial;g.add(mesh);
}
function refinePavilion(){
  const paint=(color,roughness=.42,metalness=.26)=>new THREE.MeshStandardMaterial({color,roughness,metalness});
  const ivory=paint('#ebe1cb'),graphite=paint('#24282b',.32,.46),brass=paint('#b0825b',.34,.72);
  const white=new THREE.MeshBasicMaterial({color:new THREE.Color(5.25,2.52,.93)});
  const ice=new THREE.MeshBasicMaterial({color:new THREE.Color(.54,2.03,2.42)});
  MATS.archGlass.color.set('#568695');MATS.archGlass.opacity=.14;
  MATS.archGlass.side=THREE.FrontSide;MATS.archGlass.depthWrite=false;
  MATS.smokedGlass.color.set('#3b5e6a');MATS.smokedGlass.depthWrite=false;
  MATS.brushedTitanium.color.set('#a2998f');MATS.slateFabric.color.set('#32495a');
  MATS.foliageOlive.color.set('#738039');MATS.foliageDeep.color.set('#284136');
  MATS.flutedWalnut.color.set('#b57858');MATS.aeroPearlSlab.color.set('#b9b3ab');
  MATS.plasmaCyan.emissive.set('#40b9c5');MATS.plasmaCyan.color.set('#659ca5');
  const trim=(g,x,y,z,w,d,light)=>{
    fascia(g,x,y-.35,z,w-.34,.23,d-.34,.94,1.06,graphite);
    fascia(g,x,y-.435,z,w-.3,.043,d-.3,.97,.1,light);
    fascia(g,x,y-.164,z,w,.335,d,1.1,1.24,ivory);
    fascia(g,x,y-.085,z,w+.015,.032,d+.015,1.11,.046,brass);
    fascia(g,x,y-.47,z,w-.72,.036,d-.72,.74,.74,MATS.walnutWood);
  };
  trim(floor2Group,0,F2_Y,-.15,22.36,14.28,white);
  trim(floor3Group,0,F3_Y,-.16,21.92,13.02,white);
  trim(architectural.roof,-.56,11.65,-.54,17.85,10.86,ice);
  for(const [g,y,z] of [[floor1Group,0,5.44],[floor2Group,F2_Y,4.98]]){
    for(const x of [-10,10]){
      block(g,graphite,x,y+1.7,z,.37,3.4,.64,.06);
      block(g,brass,x,y+1.7,z+.339,.35,3.37,.04);
      block(g,white,x,y+1.7,z+.363,.044,3.21,.02);
    }
    for(const x of [-8.6,-6.3,-4,-1.7,.6,2.9,5.2,7.5,9.8]){
      block(g===floor1Group?floor2Group:floor3Group,white,x,y+3.358,z+.52,.15,.015,.15);
    }
  }
  for(const side of [-1,1]){
    for(const [g,y,end] of [[floor1Group,0,-.5],[floor2Group,F2_Y,2.9]]){
      const len=end+6.2;
      block(g,graphite,side*10.24,y+1.67,end-len/2,.08,3.34,len);
      for(let j=0;j<len/.245;j++){
        const z=end-j*.245;
        block(g,j%8===0?brass:MATS.walnutWood,side*10.405,y+1.67,z,.31,3.34,.102).rotation.y=side*.38;
      }
      block(g,white,side*10.57,y+3.22,end-len/2,.035,.035,len);
    }
  }
  // Screen flanking the entrance and a sheltered reading nook on the balcony
  for(const [g,x,y,z,n] of [[floor1Group,-2.5,0,5.92,7],[floor1Group,2.1,0,5.92,5],[floor2Group,8.38,F2_Y,5.48,8],[floor2Group,-1.76,F2_Y,1.1,6],[floor3Group,-8.1,F3_Y,3.4,7]]){
    const divider=new THREE.Group();g.add(divider);architectural.screens.push(divider);
    for(let j=0;j<n;j++)block(divider,j===0?brass:MATS.walnutWood,x+j*.208,y+1.72,z,.105,3.44,.35).rotation.y=-.38;
    block(divider,white,x-.05,y+1.7,z+.21,.036,3.28,.03);
  }
  addGlassBalustrade(floor2Group,.4,F2_Y,5.95,3.6);
  addGlassBalustrade(floor2Group,10,F2_Y,4.55,2.8,true);
  addGlassCurtainWall(floor2Group,10,F2_Y,3.72,1.46,3.45,true,1);
  addGlassCurtainWall(floor1Group,-10,0,3.88,3.72,3.45,true,2);
  addGlassCurtainWall(floor3Group,-.42,F3_Y,3.72,14.98,3.43,false,6);
  block(floor3Group,graphite,7.16,9.44,3.74,.22,3.45,.22);
  block(floor3Group,graphite,-8.21,9.44,3.65,.22,3.45,.22);
  // Podium and low bronze nosing
  block(siteGroup,graphite,-.4,-.63,1.3,26.74,.72,21.42,.12);
  fascia(siteGroup,-.4,-.28,1.3,27.4,.42,21.84,.7,.72,graphite);
  fascia(siteGroup,-.4,-.49,1.3,27.31,.055,21.75,.7,.1,white);
  fascia(siteGroup,-.4,-.105,1.3,27.45,.09,21.89,.7,.24,brass);
  for(let i=0;i<7;i++)block(siteGroup,MATS.travertine,1.6,-.036,6.48+i*.76,1.92,.12,.72,.022);
  for(let i=0;i<5;i++)block(siteGroup,white,.7,-.01,6.35+i*1.13,.05,.06,.45);
  // Rear elevation: recessed bands, screens and a full-height lift surround
  for(const [g,y] of [[floor1Group,0],[floor2Group,F2_Y]]){
    block(g,graphite,0,y+1.69,-6.4,20.25,3.38,.16);
    for(const x of [-6.32,5.82]){
      block(g,MATS.walnutWood,x,y+1.62,-6.52,6.69,2.89,.16);
      block(g,graphite,x,y+1.81,-6.63,6.37,1.57,.15);
      block(g,MATS.solarGlass,x,y+1.81,-6.73,6.15,1.43,.06);
      block(g,white,x,y+2.54,-6.77,6.22,.033,.04);
      for(let j=0;j<13;j++){
        block(g,brass,x-3.07+j*.513,y+1.78,-6.79,.065,1.66,.18);
      }
    }
    for(let j=0;j<18;j++)block(g,j%3===0?brass:MATS.walnutWood,-2.5+j*.24,y+1.7,-6.62,.102,3.4,.36);
    block(g,white,-.4,y+3.12,-6.84,4.24,.035,.04);
  }
  block(floor3Group,graphite,-.56,F3_Y+1.7,-5.29,15.34,3.4,.12);
  for(let j=0;j<32;j++)block(floor3Group,brass,-8+j*.48,F3_Y+1.72,-5.41,.064,3.36,.12);
  block(floor3Group,ice,-.56,F3_Y+2.9,-5.49,15.34,.04,.03);
  if(architectural.garden)architectural.garden(paint,white,graphite,brass);
  buildWaterfrontDistrict(paint,ivory,graphite,brass,white,ice);
}
