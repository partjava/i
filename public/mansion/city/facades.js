'use strict';
function makeNeighborGlassTexture(){
  const R=randomStream(707), W=512, H=256;
  const c=document.createElement('canvas');c.width=W;c.height=H;
  const ctx=c.getContext('2d');
  const e=document.createElement('canvas');e.width=W;e.height=H;
  const ex=e.getContext('2d');
  ctx.fillStyle='#2a3948';ctx.fillRect(0,0,W,H);
  ex.fillStyle='#000000';ex.fillRect(0,0,W,H);
  const cols=8, cw=W/cols;
  for(let col=0;col<cols;col++){
    const x=col*cw;
    const g=ctx.createLinearGradient(x,0,x,H);
    g.addColorStop(0,'#465c72');g.addColorStop(.55,'#354b60');g.addColorStop(1,'#2d4054');
    ctx.fillStyle=g;ctx.fillRect(x+3,8,cw-6,H-16);
    // Crisp cream architectural drapery bands
    ctx.fillStyle='rgba(225,218,205,0.28)';
    ctx.fillRect(x+3,8,cw*.19,H-16);
    ctx.fillRect(x+cw*.81,8,cw*.14,H-16);
    if(R()<.55){
      const a=.32+R()*.32;
      const wg=ctx.createLinearGradient(x,H*.12,x,H);
      wg.addColorStop(0,'rgba(255,220,168,0.14)');
      wg.addColorStop(.52,`rgba(255,204,140,${(a*.88).toFixed(2)})`);
      wg.addColorStop(1,`rgba(242,186,120,${(a*.62).toFixed(2)})`);
      ctx.fillStyle=wg;ctx.fillRect(x+3,8,cw-6,H-16);
      ex.fillStyle=`rgba(255,210,152,${a.toFixed(2)})`;
      ex.fillRect(x+5,H*.12,cw-10,H*.76);
    }
    ctx.fillStyle='#1d252f';ctx.fillRect(x,0,4,H);
  }
  // Subtle horizontal floor lintel & sill
  ctx.fillStyle='#c9c2b5';ctx.fillRect(0,0,W,7);ctx.fillRect(0,H-7,W,7);
  ctx.fillStyle='#242d37';ctx.fillRect(0,7,W,3);ctx.fillRect(0,H-10,W,3);
  const map=new THREE.CanvasTexture(c);
  map.wrapS=map.wrapT=THREE.RepeatWrapping;map.colorSpace=THREE.SRGBColorSpace;map.anisotropy=4;
  const emissiveMap=new THREE.CanvasTexture(e);
  emissiveMap.wrapS=emissiveMap.wrapT=THREE.RepeatWrapping;
  return {map,emissiveMap};
}
function scaleBoxUVs(geo,sx,sy,sz){
  const uv=geo.attributes.uv;
  // BoxGeometry face order: +X, -X, +Y, -Y, +Z, -Z (4 verts per face)
  const scales=[[sz,sy],[sz,sy],[sx,sz],[sx,sz],[sx,sy],[sx,sy]];
  for(let f=0;f<6;f++){
    const [su,sv]=scales[f];
    for(let i=0;i<4;i++){
      const idx=f*4+i;
      uv.setXY(idx,uv.getX(idx)*su,uv.getY(idx)*sv);
    }
  }
  uv.needsUpdate=true;
  return geo;
}
function makeMidRiseTexture(){
  const R=randomStream(733), W=512, H=512;
  const c=document.createElement('canvas');c.width=W;c.height=H;
  const ctx=c.getContext('2d');
  const e=document.createElement('canvas');e.width=W;e.height=H;
  const ex=e.getContext('2d');
  ctx.fillStyle='#2d3947';ctx.fillRect(0,0,W,H);
  ex.fillStyle='#000000';ex.fillRect(0,0,W,H);
  const floors=6, bays=8, fh=H/floors, bw=W/bays;
  for(let r=0;r<floors;r++){
    const y=r*fh;
    const slabH=fh*.20;
    // Fine mist-ivory balcony slab band + subtle shadow lip
    ctx.fillStyle='#cdc9c0';ctx.fillRect(0,y,W,slabH*.80);
    ctx.fillStyle='#3c4856';ctx.fillRect(0,y+slabH*.80,W,slabH*.20);
    for(let b=0;b<bays;b++){
      const x=b*bw;
      const g=ctx.createLinearGradient(x,y+slabH,x,y+fh);
      g.addColorStop(0,'#5c748a');g.addColorStop(1,'#435a70');
      ctx.fillStyle=g;ctx.fillRect(x+1.5,y+slabH,bw-3,fh-slabH);
      const t=R();
      if(t<.34){
        const a=.34+R()*.30;
        ctx.fillStyle='#ffd69e';ctx.globalAlpha=a*.58;
        ctx.fillRect(x+2.5,y+slabH+2.5,bw-5,fh-slabH-5);
        ctx.globalAlpha=1;
        ex.fillStyle='#ffd69e';ex.globalAlpha=a;
        ex.fillRect(x+3,y+slabH+3,bw-6,fh-slabH-6);
        ex.globalAlpha=1;
      }else if(t<.44){
        const a=.28+R()*.26;
        ctx.fillStyle='#b5e3ff';ctx.globalAlpha=a*.48;
        ctx.fillRect(x+2.5,y+slabH+2.5,bw-5,fh-slabH-5);
        ctx.globalAlpha=1;
        ex.fillStyle='#b5e3ff';ex.globalAlpha=a*.72;
        ex.fillRect(x+3,y+slabH+3,bw-6,fh-slabH-6);
        ex.globalAlpha=1;
      }
      ctx.fillStyle='#334150';ctx.fillRect(x,y+slabH,2,fh-slabH);
    }
  }
  const map=new THREE.CanvasTexture(c);
  map.wrapS=map.wrapT=THREE.RepeatWrapping;map.colorSpace=THREE.SRGBColorSpace;map.anisotropy=4;
  const emissiveMap=new THREE.CanvasTexture(e);
  emissiveMap.wrapS=emissiveMap.wrapT=THREE.RepeatWrapping;
  return {map,emissiveMap};
}
