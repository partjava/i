'use strict';
// A distant shoreline, rendered once per lighting preset. The wrap is continuous
// in azimuth and the horizon stays level when the camera orbits the villa.
const coast = { effect:{value:0}, time: {value:0}, mode: {value:1}, waterY:-.77, cache:new Map() };
function randomStream(seed){
  return ()=>((seed=Math.imul(1664525,seed)+1013904223>>>0)/4294967296);
}
function trimSkylineCache(limit) {
  while (coast.cache.size > limit) {
    const oldest = coast.cache.keys().next().value;
    const texture = coast.cache.get(oldest);
    coast.cache.delete(oldest);
    texture.dispose();
  }
}
function drawCoast(mode){
  const snow=calendar.season===3, slot=mode+(snow?3:0);
  if(coast.cache.has(slot)){
    coast.city=coast.cache.get(slot);
    coast.cache.delete(slot);
    coast.cache.set(slot,coast.city);
    if(skyMat)skyMat.uniforms.city.value=coast.city;
    return;
  }
  const c=document.createElement('canvas');c.width=4096;c.height=512;
  const ctx=c.getContext('2d'), R=randomStream(324);
  ctx.scale(0.5,0.8);
  const W=8192,H=640;
  ctx.clearRect(0,0,W,H);
  const palettes=[
    ['#bbcfd8','#9ebac9','#82a3b5','#6e93a5'],
    ['#b398a0','#807e96','#495e79','#263e59'],
    ['#384967','#273954','#14243f','#0a162c']
  ][mode];
  for(let layer=0;layer<4;layer++){
    for(let x=0;x<W;){
      const a=x*2*Math.PI/W-Math.PI;
      const hot=Math.pow(.5+.5*Math.cos(a*5-.35),6);
      const w=Math.round((8+R()*21)*(.63+layer*.23));
      const h=12+Math.floor((18+R()**2*115+hot*R()*130)*[.8,1.07,.75,.24][layer]);
      const y=H-h;
      ctx.fillStyle=palettes[layer];ctx.fillRect(x,y,w,h);
      ctx.fillRect(x+2,y-4,w-5,5);
      const style=R();
      if(style<.28){ctx.fillRect(x+w*.22,y-h*.12,w*.56,h*.14);ctx.fillRect(x+w*.5,y-h*.24,1,h*.23)}
      if(snow){
        ctx.fillStyle=['#edf7ff','#d8dbea','#758ba9'][mode];
        ctx.fillRect(x+2,y-4,w-5,2);
        if(style<.28)ctx.fillRect(x+w*.22,y-h*.12,w*.56,1.5);
      }
      ctx.fillStyle='rgba(9,23,46,.2)';ctx.fillRect(x,y,w*.29,h);
      ctx.fillStyle='rgba(245,202,167,.15)';ctx.fillRect(x+w*.29,y,1,h);
      const windows=R()<.55?'#ffd59e':'#ace5ff';
      for(let yy=y+3; yy<H; yy+=4){
        for(let xx=x+2;xx<x+w-2;xx+=3){
          let t=R(); if(t>.37)continue;
          ctx.globalAlpha=(.15+t*1.85)*(mode===0?.16:layer===0?.46:1);
          ctx.fillStyle=windows;ctx.fillRect(xx,yy,2.0,1.5);
        }
      }
      ctx.globalAlpha=1;
      if(h>65 && mode){
        ctx.fillStyle=windows;
        if(style>.8) ctx.fillRect(x+2,y,w-4,1.3);
        if(style>.62&&style<.75)ctx.fillRect(x+w-3,y,1.3,h*.94);
        if(style<.28){ctx.fillStyle='#ff665d';ctx.fillRect(x+w*.5,y-h*.24,2,2)}
      }
      x+=w+Math.round(R()*16)-6;
    }
  }
  ctx.fillStyle=palettes[3];ctx.fillRect(0,H-8,W,8);
  if(mode)for(let x=1;x<W;x+=5){
    ctx.fillStyle=R()<.6?'#ffc790':'#abe8ff';ctx.fillRect(x,H-6,1+R()*2,1.5);
  }
  const tex=new THREE.CanvasTexture(c);
  tex.wrapS=THREE.RepeatWrapping;
  coast.cache.set(slot,tex);
  trimSkylineCache(3);
  coast.city=tex;
  if(skyMat)skyMat.uniforms.city.value=tex;
}
// Shared world radius of the glass skyline and the back of the quay.
