'use strict';
const skylineRadius=206.5;
let harborMotion;function buildBay(){
  const R=randomStream(384), bytes=new Uint8Array(256*256);
  for(let i=0;i<bytes.length;i++)bytes[i]=R()*256;
  const noise=new THREE.DataTexture(bytes,256,256,THREE.RedFormat);
  noise.wrapS=noise.wrapT=THREE.RepeatWrapping;
  noise.magFilter=noise.minFilter=THREE.LinearFilter;noise.needsUpdate=true;
  const shaderBase=`
    varying vec3 wp;
    uniform sampler2D field;
    uniform float uTime, mode, effect;
    float n(vec2 p){return texture2D(field,p/256.).r;}
    float detail(vec2 p){
      return .48*n(p)+.26*n(p*2.07)+.14*n(p*4.23)+.08*n(p*8.6)+.04*n(p*17.31);
    }
    vec3 mood(vec3 a,vec3 b,vec3 c){return mode<.5?a:(mode<1.5?b:c);}
  `;
  const vertexShader=skyPass=>`
    varying vec3 wp;
    void main(){
      wp=${skyPass?'cameraPosition+position':'(modelMatrix*vec4(position,1.)).xyz'};
      gl_Position=projectionMatrix*viewMatrix*vec4(wp,1.);
    }`;
  const common={weather:climate.state,islandFrame:{value:new THREE.Vector4(reserveOrigin.x,reserveOrigin.z,Math.cos(reserveYaw),Math.sin(reserveYaw))},field:{value:noise},uTime:coast.time,mode:coast.mode,effect:coast.effect};
  skyMat=new THREE.ShaderMaterial({
    uniforms:{...common,rimRadius:{value:skylineRadius},portrait:{value:innerWidth/innerHeight<.9?1:0},city:{value:coast.city||null}},
    vertexShader:vertexShader(true),side:THREE.BackSide,depthWrite:false,
    fragmentShader:shaderBase+`
      uniform sampler2D city;uniform float portrait,rimRadius;
      void main(){
        vec3 d=normalize(wp-cameraPosition);
        float az=atan(d.x,-d.z);
        float h=max(0.,d.y);
        float horizontal=length(d.xz);
        float a=az/6.2831853+.5;
        vec3 sun=normalize(vec3(mix(-.922,-.522,portrait),mode<.5?.46:mix(.1,.108,portrait),-1.));
        if(effect>.5 && effect<1.5) sun=normalize(vec3(.015,.105,-1.));
        float sep=distance(sun,d);
        float halo=exp(-sep*4.);
        vec3 low=mood(vec3(.95,.95,.88),vec3(1.,.55,.34),vec3(.29,.38,.57));
        vec3 mid=mood(vec3(.57,.77,.92),vec3(.48,.48,.61),vec3(.105,.19,.36));
        vec3 high=mood(vec3(.18,.40,.67),vec3(.06,.21,.42),vec3(.02,.05,.13));
        vec3 sky=mix(low,mid,smoothstep(-.02,.17,h));
        sky=mix(sky,high,smoothstep(.078,.265,h));
        sky*=1.-.45*smoothstep(.27,.9,h);
        vec2 p=d.xz/(h+.045)*vec2(1.,3.4)+vec2(.006*uTime,18.);
        float cloud=detail(p+detail(p*1.7)*.48);
        float mist=smoothstep(.47,.73,cloud)*smoothstep(.02,.14,h)*(1.-smoothstep(.27,.65,h));
        sky+=mist*mood(vec3(.33),vec3(.29,.15,.115),vec3(.05,.04,.065));
        sky+=halo*mood(vec3(.2),vec3(.46,.28,.125),vec3(.03,.07,.12));
        sky+=exp(-sep*18.)*mood(vec3(.25),vec3(.48,.32,.15),vec3(.11,.13,.18));
        if(effect>.5 && effect<1.5){
          sky=mix(vec3(1.,.70,.49),vec3(.38,.69,.91),smoothstep(.01,.215,h))
             +mist*vec3(.42,.26,.21)+halo*vec3(.39,.20,.07);
        }
        if(effect>1.5){
          sky*=vec3(.45,.65,.83);
          float t=uTime*.12;
          for(int i=0;i<2;i++){
            float k=float(i);
            float x=az*3.+k*2.2;
            float fold=sin(x+t)+.36*sin(3.*x-t)+.13*sin(7.*x+t);
            float y=h-.088-.042*k-.027*fold;
            float rays=.62+.38*n(vec2(sin(az)*195.+t,cos(az)*195.+k*7.));
            float band=smoothstep(-.014,.009,y)*exp(-max(0.,y)*21.);
            vec3 hue=mix(vec3(.04,.92,.64),vec3(.49,.24,.94),smoothstep(.008,.082,y+.018*k));
            sky+=hue*band*rays*(.68+.28*sin(x*2.+t))*(1.-.35*k);
          }
        }
        float disk=1.-smoothstep(.018,.0193,sep);
        sky=mix(sky,mode>1.5?vec3(.86,.95,1.):vec3(1.5,1.23,.89),disk);
        if(mode>1.5){
          vec2 st=vec2(az,h)*260.;
          sky+=smoothstep(.958,1.,n(floor(st)+.5))*(1.-smoothstep(.025,.24,length(fract(st)-.5)))*.81;
        }
        vec2 hDir=d.xz/max(.0001,horizontal);
        float cb=dot(cameraPosition.xz,hDir);
        float cc=dot(cameraPosition.xz,cameraPosition.xz)-rimRadius*rimRadius;;
        float distToRim=max(25.,-cb+sqrt(max(0.,cb*cb-cc)));
        // Project the intersection height, including the mirrored camera below water.
        float v=(cameraPosition.y+.14+d.y*distToRim/max(.001,horizontal))/94.;
        vec2 rim=cameraPosition.xz+hDir*distToRim;
        vec4 shore=texture2D(city,vec2(atan(rim.x,-rim.y)/6.2831853+.5,clamp(v,.001,.999)));
        shore.rgb=mix(shore.rgb,sky,.19+halo*.48);
        sky=mix(sky,shore.rgb,shore.a*(1.-step(1.,v)));
        if(v<0.)sky=mix(sky,mood(vec3(.44,.62,.74),vec3(.22,.32,.46),vec3(.12,.18,.27)),smoothstep(-.002,.025,-v));
        sky+=.007*(fract(sin(dot(gl_FragCoord.xy,vec2(18.74,52.11)))*4968.23)-.5);
        gl_FragColor=vec4(pow(max(vec3(0.),sky),vec3(2.2)),1.);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`
  });
  const sky=new THREE.Mesh(new THREE.SphereGeometry(285,64,32),skyMat);
  sky.frustumCulled=false;sky.renderOrder=-10;scene.add(sky);
  const rt=new THREE.WebGLRenderTarget(innerWidth<720?448:1024,innerWidth<720?680:576,{type:renderer.extensions.has('EXT_color_buffer_float')?THREE.HalfFloatType:THREE.UnsignedByteType});
  const mirror=new THREE.PerspectiveCamera(), vp=new THREE.Matrix4();
  const sea=new THREE.Mesh(new THREE.CircleGeometry(192.5,96),new THREE.ShaderMaterial({
    uniforms:{...common,reflection:{value:rt.texture},vp:{value:vp}},
    vertexShader:vertexShader(false),fragmentShader:shaderBase+`
      uniform vec4 islandFrame;uniform vec3 weather;
      uniform sampler2D reflection;
      uniform mat4 vp;
      void main(){
        vec4 t=vp*vec4(wp,1.);
        vec2 uv=t.xy/t.w*.5+.5;
        float dist=length(cameraPosition-wp);
        vec2 p1=wp.xz*.55;
        vec2 p2=vec2(wp.x*.72-wp.z*.52,wp.x*.52+wp.z*.72)*1.15;
        float w1=detail(p1*3.8+vec2(uTime*.48,uTime*.34));
        float w2=detail(p2*4.6+vec2(-uTime*.42,uTime*.51));
        float w3=n(wp.xz*7.5+vec2(uTime*.9,-uTime*.65));
        float wave=(w1+w2-1.)*.78+(w3-.5)*.28;
        float fade=1.-smoothstep(45.,185.,dist);
        vec2 uvPert=clamp(uv+vec2((w1-.5)*.008,wave*.024)*(.16+.84*fade),vec2(.002),vec2(.998));
        vec3 r=texture2D(reflection,uvPert).rgb*.4;
        for(int i=1;i<4;i++){
          vec2 smear=vec2(.0006,.0019)*float(i);
          r+=.1*(texture2D(reflection,clamp(uvPert+smear,vec2(.002),vec2(.998))).rgb+texture2D(reflection,clamp(uvPert-smear,vec2(.002),vec2(.998))).rgb);
        }
        vec3 base=mood(vec3(.04,.18,.23),vec3(.013,.068,.088),vec3(.009,.026,.05));
        float f=pow(1.-abs(normalize(cameraPosition-wp).y),3.);
        vec3 c=mix(base,r,.28+.57*f);
        c+=base*wave*.42;
        if(effect>1.5)c+=vec3(.001,.044,.034)*f*(.72+wave);
        if(effect>.5 && effect<1.5){
          vec3 view=normalize(wp-cameraPosition);
          float shine=max(0.,dot(normalize(view.xz),normalize(vec2(.015,-1.))));
          c+=vec3(1.,.56,.23)*pow(shine,245.)*smoothstep(.085,.29,wave)*f;
        }
        if(weather.x>0.)c=mix(c,vec3(.052,.105,.164)+r*.34,.31*weather.x);
        if(weather.y>0.){
          vec2 cell=wp.xz*1.64;
          float age=fract(n(floor(cell))*15.+uTime*1.65);
          float drops=abs(length(fract(cell)-.5)-age*.43);
          c+=vec3(.16,.25,.36)*(1.-smoothstep(.003,.038,drops))*(1.-age)*(1.-smoothstep(9.,68.,dist));
        }
        float rimMist=smoothstep(125.,192.,length(wp.xz))*.36;
        vec3 mistCol=mood(vec3(.50,.66,.75),vec3(.24,.26,.34),vec3(.035,.065,.12));
        c=mix(c,mistCol,rimMist);
        vec2 q=mat2(islandFrame.z,islandFrame.w,-islandFrame.w,islandFrame.z)*(wp.xz-islandFrame.xy);
        if(abs(q.x)<58. && abs(q.y)<49.){
          float shore=length(q/vec2(37.,29.))+.048*sin(q.x*.24)*cos(q.y*.15)+.024*sin(.46*q.y+.37*q.x);
          float reef=1.-smoothstep(1.,1.48,shore);
          float edge=shore+.026*wave+.014*sin(uTime*1.6+q.x*.38);
          float foam=1.-smoothstep(.001,.022,abs(edge-1.026));
          float lines=pow(max(0.,cos(shore*107.+uTime*2.2+wave*4.)),8.)*reef;
          c=mix(c,mood(vec3(.012,.71,.64),vec3(.02,.39,.41),vec3(.001,.12,.21))*(.89+.42*wave),reef*.82);
          c+=mood(vec3(.84,1.,1.),vec3(.8,.97,1.),vec3(.03,1.,.87))*(foam*.66+lines*.16);
        }
        gl_FragColor=vec4(c,1.);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`
  }));
  sea.rotation.x=-Math.PI/2;sea.position.y=coast.waterY;scene.add(sea);
  const waterClip=new THREE.Plane(new THREE.Vector3(0,1,0),-coast.waterY);
  const at=new THREE.Vector3(),previousEye=new THREE.Vector3(),previousAim=new THREE.Vector3();
  let last=-10;
  const clip = [waterClip];
  const view = new THREE.Frustum(), projection = new THREE.Matrix4();
  const waterBounds = new THREE.Box3(
    new THREE.Vector3(-192.5,coast.waterY-2,-192.5),
    new THREE.Vector3(192.5,coast.waterY+2,192.5)
  );
  coast.releaseReflection=()=>{rt.dispose();last=-10;};
  coast.reflect=(sec)=>{
    const still=!STATE.cameraTween && !STATE.liftTween &&
      previousEye.distanceToSquared(camera.position)<.0004 &&
      previousAim.distanceToSquared(controls.target)<.0004 && mirror.aspect===camera.aspect;
    const eco=STATE.qualityTier==='eco';
    const interval=still ? (eco ? .16 : .095) : (eco ? .06 : 0);
    if(sec-last<interval)return;
    camera.updateMatrixWorld();
    projection.multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse);
    view.setFromProjectionMatrix(projection);
    if(!view.intersectsBox(waterBounds)){last=-10;return;}
    const narrow=innerWidth<720;
    rt.setSize(narrow?448:1024,narrow?680:576);
    last=sec;previousEye.copy(camera.position);previousAim.copy(controls.target);
    mirror.copy(camera);mirror.position.y=2*coast.waterY-camera.position.y;
    at.copy(controls.target);at.y=2*coast.waterY-at.y;
    mirror.up.set(0,-1,0);mirror.lookAt(at);mirror.updateMatrixWorld();
    vp.multiplyMatrices(mirror.projectionMatrix,mirror.matrixWorldInverse);
    const target=renderer.getRenderTarget(), planes=renderer.clippingPlanes;
    sea.visible=false;
    renderer.clippingPlanes=clip;
    try {
      renderer.setRenderTarget(rt);
      renderer.render(scene,mirror);
    } finally {
      renderer.setRenderTarget(target);
      renderer.clippingPlanes=planes;
      sea.visible=true;
    }
  };
}