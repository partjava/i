'use strict';

// The two waterfront streets share utilities and materials, not building footprints.
function buildHarborHomes({parent,paint,asphalt,paving,grass,curb,stripe,wall,light,trees}){
  const T=THREE,random=randomStream(620),batches=new Map(),dummy=new T.Object3D();
  function slab(m,x,y,z,w,h,d){
    if(!batches.has(m))batches.set(m,[]);
    batches.get(m).push([x,y,z,w,h,d]);
  }
  const chalk=paint('#eee7da',.69,.04),clay=paint('#ad6447',.71,.06),
    silver=paint('#9fb2b7',.46,.23),charcoal=paint('#263745',.55,.25),
    timber=paint('#966446',.6,.08),glass=paint('#24445b',.24,.39),
    hedge=paint('#365e43',.83,.02),slate=paint('#536575',.45,.16);
  const panes=['#ffcf93','#ffe4ba','#a6d5ff','#678694'].map((t,i)=>{
    const m=new T.MeshStandardMaterial({color:i===3?'#386481':'#385268',emissive:t,roughness:.25,metalness:.25});
    emissiveAccents.push({mat:m,day:.075,night:[1.05,.57,.49,.11][i]});return m;
  });
  const cube=new T.BoxGeometry();
  // Faded contact shadow on the lawns, outside the villa's shadow camera.
  const shadow=new T.ShaderMaterial({
    transparent:true,depthWrite:false,
    vertexShader:'varying vec2 v; void main(){v=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
    fragmentShader:'varying vec2 v; void main(){vec2 q=abs(v-.5)*2.;float a=(1.-smoothstep(.54,1.,q.x))*(1.-smoothstep(.54,1.,q.y));gl_FragColor=vec4(.009,.017,.023,.62*a);}'
  });
  const shadowPlane=new T.PlaneGeometry(1,1);
  function shade(x,z,w,d){
    const m=new T.Mesh(shadowPlane,shadow);m.rotation.x=-Math.PI/2;
    m.scale.set(w,d,1);m.position.set(x,-.006,z);parent.add(m);
  }
  function home(x,z,w,d,levels,finish,step){
    const front=z<-111?1:-1,edge=z+front*d/2;
    // Entrance paths meet continuous sidewalks. A transparent lobby replaces solid plinths.
    const walk=-111-front*4.4;
    slab(paving,x,.033,(edge+walk)/2,4,.082,Math.abs(edge-walk)+.28);
    shade(x+1.25,z+1,w+11,d+10);
    slab(curb,x,.035,z,w+.84,.19,d+.84);
    for(const k of [-1,1]){
      slab(paving,x+k*(w/2+1.05),.006,z,1.28,.064,d+3.8);
      slab(hedge,x+k*(w/2+2.18),.41,z,.86,.86,d+1);
      for(let j=0;j<3;j++)trees.push([x+k*(w/2+3.32),z+(j-1)*3.66]);
      slab(paving,x,.01,z+k*(d/2+1.1),w+2.8,.064,1.46);
      slab(charcoal,x+k*1.63,.54,edge+front*3.1,.17,1.13,.17);
      slab(light,x+k*1.63,1.16,edge+front*3.1,.2,.16,.2);
    }
    slab(charcoal,x,1.51,z,w-.6,3,d-.6);
    slab(glass,x,1.52,edge,w-.33,2.94,.16);
    slab(panes[1],x,1.37,edge+front*.13,2.6,2.65,.13);
    slab(charcoal,x,1.4,edge+front*.21,.075,2.72,.09);
    slab(finish,x,2.87,edge+front*1.24,5.8,.28,2.66);
    slab(light,x,2.7,edge+front*2.41,5.3,.068,.09);
    for(const s of [-1,1]){
      slab(finish,x+s*(w/2-.36),1.58,edge,.65,3.16,.82);
      slab(hedge,x+s*w*.32,.4,edge+front*1.6,w*.29,.77,1.5);
      slab(timber,x+s*3.05,1.52,edge+front*.12,.24,2.95,.39);
    }
    const floor=3.08;
    for(let j=0;j<levels;j++){
      const y=3.08+j*floor,cut=j>=levels-2&&levels>=4;
      const W=w-(cut?step:0),D=d-(cut?1.9:0),cx=x+(cut?step*.29:0);
      slab(slate,cx,y+1.45,z,W-.1,2.96,D-.09);
      slab(finish,cx,y,z,W+.55,.26,D+.48);
      for(const s of [-1,1]){
        const face=z+s*D/2;
        for(let k=0;k<5;k++){
          const px=cx+W*((k+.5)/5-.5);
          const m=random()<.35?panes[Math.floor(random()*4)]:glass;
          slab(m,px,y+1.54,face,W/5-.24,2.23,.13);
          slab(charcoal,px,y+1.54,face+s*.091,.074,2.28,.078);
          slab(charcoal,px,y+2.29,face+s*.092,W/5-.21,.074,.079);
          if(k===1||k===4)slab(timber,px+.61,y+1.54,face+s*.13,.19,2.51,.21);
          slab(k===0||k===4?finish:charcoal,px-W/10+.07,y+1.54,face,.15,2.97,.28);
        }
        for(let k=0;k<3;k++){
          slab(random()<.29?panes[1]:glass,cx+s*W/2,y+1.51,z+(k-1)*D*.292,.12,2.13,D*.25);
        }
        for(let k=-1;k<=1;k++)slab(charcoal,cx+s*(W/2+.07),y+1.5,z+k*D*.292,.09,2.22,.073);
        slab(finish,cx+s*(W/2-.18),y+1.54,z-D*.34,.58,3,D*.23);
        if((j+s)%3!==0){
          const bx=cx+s*W*.19;
          slab(chalk,bx,y,face+s*.67,W*.59,.24,1.54);
          slab(charcoal,bx,y+.65,face+s*1.39,W*.58,.76,.085);
          slab(silver,bx,y+1.06,face+s*1.39,W*.58,.072,.09);
          slab(hedge,bx-W*.14,y+.63,face+s*1.16,W*.21,.99,.47);
        }
      }
    }
    const h=3.08+levels*floor,roofW=w-(levels>=4?step:0),rx=x+(levels>=4?step*.29:0);
    slab(chalk,rx,h,z,roofW+.78,.33,d+.3);
    slab(hedge,rx,h+.39,z,roofW-.85,.53,d-1.1);
    slab(charcoal,rx,h+.93,z,roofW*.42,1.2,d*.38);
    for(let k=-2;k<=2;k++)slab(glass,rx+k*1.36,h+1.64,z,1.24,.12,d*.46);
  }
  for(const s of [-1,1]){
    // Breakwater, quay and lawns. The 24 m open span preserves the water channel.
    slab(wall,s*86,-.93,-111,68,1.72,62);
    slab(grass,s*86,-.048,-111,67.85,.065,61.83);
    for(const z of [-81.4,-140.6]){
      slab(paving,s*86,-.007,z,68,.06,2.7);
      slab(light,s*86,-.37,z+(z>-100?1.49:-1.49),67.94,.068,.085);
    }
    const a=s*55.6;
    slab(wall,a,-.52,-68,8.9,.88,24.08);
    for(const k of [-1,1]){
      slab(paving,a+k*3.73,-.005,-68,1.31,.18,24.2);
      slab(charcoal,a+k*4.28,.88,-68,.095,.097,24);
      slab(light,a+k*4.28,.775,-68,.081,.043,24);
      for(let j=0;j<=12;j++)slab(silver,a+k*4.28,.44,-56-j*2,.074,.91,.075);
      for(const z of [-62,-74])slab(wall,a+k*2.4,-1.14,z,1.18,1.35,1.6);
    }
    slab(asphalt,a,-.01,-73.06,6.25,.084,69.6);
    for(const k of [-1,1]){
      slab(stripe,a+k*2.94,.04,-73.05,.077,.012,69.3);
      slab(paving,a+k*3.73,.012,-48,1.29,.09,16);
      slab(paving,a+k*3.73,.012,-94,1.29,.09,27.7);
      slab(curb,a+k*3.15,.081,-94,.14,.17,27.7);
      for(const z of [-48,-61,-74,-86,-99]){
        slab(charcoal,a+k*3.84,1.68,z,.105,3.45,.105);
        slab(light,a+k*3.84,3.44,z,.45,.16,.45);
      }
    }
    for(const z of [-109,-110,-111,-112,-113])slab(stripe,s*61,.048,z,1.44,.012,.39);
    for(let j=-2;j<=2;j++)slab(stripe,a+j*1.13,.047,-106.5,.43,.012,1.32);
    // Pocket garden at the bend and connecting path to the rear quay
    slab(paving,s*57,.003,-126,2.3,.08,27);
    slab(paving,s*87,.003,-137,60,.08,1.8);
    for(const z of [-118,-124,-130]){
      slab(hedge,s*60,.46,z,2.42,.92,4.45);
      trees.push([s*60,z]);shade(s*60,z,4,6);
      slab(timber,s*58.6,.49,z,.52,.36,2.5);
    }
    slab(asphalt,s*84.25,-.01,-111,63.55,.091,6.48);
    slab(asphalt,s*113.5,-.015,-111,8,.09,12);
    for(let z=-44;z>-107;z-=5.3)slab(stripe,a,.043,z,.12,.015,2.57);
    for(let x=62;x<111;x+=5.5)slab(stripe,s*x,.05,-111,2.65,.012,.12);
    for(const k of [-1,1]){
      slab(paving,s*86,.01,-111+k*4.34,55,.1,2.18);
      for(let x=63;x<114;x+=5){
        if([73,102,76,99].every(b=>Math.abs(b-x)>3))trees.push([s*x,-111+k*6.6]);
      }
      for(let x=65;x<116;x+=13){
        slab(charcoal,x*s,1.71,-111+k*3.72,.11,3.43,.11);
        slab(light,x*s,3.45,-111+k*3.72,.46,.14,.46);
      }
      for(let x=62;x<118;x+=4.2)if(Math.abs(x-87.5)>1.65)trees.push([x*s,-111+k*27.25]);
      slab(paving,s*87.5,.009,-111+k*16.82,2.54,.08,24.6);
    }
    for(let k=-2;k<=2;k++)slab(stripe,a+k*1.19,.044,-40.2,.46,.014,1.66);
    for(let z=-85;z>=-137;z-=5)if(Math.abs(z+111)>7)trees.push([s*117,z]);
    if(s===1){
      home(73,-94,14,10,2,chalk,1);
      home(103,-91.5,12,11,4,clay,3);
      home(76,-128,13,12,6,silver,3.4);
      home(101,-126,15,11,3,chalk,2);
    }else{
      home(-73,-95,14,10,2,clay,1);
      home(-101,-94,15,11,3,chalk,2);
      home(-75,-129,12,10,3,silver,2);
      home(-103,-128,14,12,4,chalk,2.8);
    }
  }
  for(const [m,list] of batches){
    const mesh=new T.InstancedMesh(cube,m,list.length);
    list.forEach(([x,y,z,w,h,d],i)=>{
      dummy.position.set(x,y,z);dummy.scale.set(w,h,d);dummy.updateMatrix();
      mesh.setMatrixAt(i,dummy.matrix);
    });
    parent.add(mesh);
  }
}
