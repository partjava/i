'use strict';
// Scene-linear image pipeline. Depth is measured in metres, so contact
// shading scales down with the subject as the camera backs away.
function buildLens(){
  if(!renderer.capabilities.isWebGL2 || !renderer.extensions.has('EXT_color_buffer_float')) return null;
  const size=new THREE.Vector2();
  const hdr=new THREE.WebGLRenderTarget(1,1,{
    type:THREE.HalfFloatType,samples:Math.min(matchMedia("(pointer:coarse)").matches?0:4,renderer.capabilities.maxSamples),
    depthTexture:new THREE.DepthTexture(1,1,THREE.UnsignedIntType)
  });
  const soft=new THREE.WebGLRenderTarget(1,1,{type:THREE.HalfFloatType,depthBuffer:false});
  const blur=soft.clone();
  const film=new THREE.Scene(), ortho=new THREE.OrthographicCamera(-1,1,1,-1,0,2);
  const quad=new THREE.Mesh(new THREE.PlaneGeometry(2,2));film.add(quad);
  const uniforms={photo:{value:hdr.texture},depthMap:{value:hdr.depthTexture},lightMap:{value:soft.texture},
    axis:{value:new THREE.Vector2()},pixel:{value:size},mode:coast.mode,nearFar:{value:new THREE.Vector2(camera.near,camera.far)}};
  function pass(shader){
    return new THREE.ShaderMaterial({uniforms,depthTest:false,depthWrite:false,
      vertexShader:'varying vec2 v; void main(){v=uv;gl_Position=vec4(position.xy,0.,1.);}',
      fragmentShader:`varying vec2 v;uniform sampler2D photo, depthMap, lightMap;
        uniform vec2 pixel,nearFar,axis;uniform float mode;
      `+shader});
  }
  const lights=pass(`void main(){
    vec3 sum=vec3(0.);
    for(int j=-1;j<=1;j++)for(int i=-1;i<=1;i++){
      vec3 c=texture2D(photo,v+pixel*vec2(float(i),float(j))*1.35).rgb;
      sum+=clamp(c-.74,0.,6.);
    }
    gl_FragColor=vec4(sum/9.,1.);
  }`);
  const spread=pass(`void main(){
    vec3 sum=vec3(0.);float wt=0.;
    for(int i=-3;i<=3;i++){
      float k=float(i),f=exp(-k*k*.22);
      sum+=texture2D(lightMap,v+axis*pixel*k*6.).rgb*f;wt+=f;
    }
    gl_FragColor=vec4(sum/wt,1.);
  }`);
  const grade=pass(`
    float zAt(vec2 uv){
      float z=texture2D(depthMap,uv).x;
      return nearFar.x*nearFar.y/(nearFar.y-z*(nearFar.y-nearFar.x));
    }
    void main(){
      vec3 c=texture2D(photo,v).rgb;
      float z=zAt(v);
      if(z<70.){
        float r=clamp(.47/(z*pixel.y),4.,42.);
        float occlusion=0.;
        float phi=fract(52.982*fract(dot(gl_FragCoord.xy,vec2(.06711,.005837))))*3.14159;
        vec2 dir=vec2(cos(phi),sin(phi));
        for(int i=0;i<10;i++){
          vec2 off=pixel*r*(.055+.095*float(i))*dir;
          vec2 dz=z-vec2(zAt(v+off),zAt(v-off));
          vec2 shade=smoothstep(.005+.00045*z,.062+.003*z,dz)*(1.-smoothstep(.28,1.55,abs(dz)));
          occlusion+=max(0.,shade.x+shade.y-1.+(1.-smoothstep(.05,.55,-min(dz.x,dz.y))));
          dir=mat2(-.737,.676,-.676,-.737)*dir;
        }
        c*=1.-min(.33,occlusion*.048);
      }
      vec3 bloom=texture2D(lightMap,v).rgb;
      c+=bloom*(mode<.5?.13:.39);
      c*=1.-.36*dot(v-.5,v-.5);
      c+=vec3(.005,.008,.012)*(1.-smoothstep(.01,.17,dot(c,vec3(.21,.72,.07))));
      gl_FragColor=vec4(c,1.);
      #include <tonemapping_fragment>
      gl_FragColor.rgb=clamp((gl_FragColor.rgb-.13)*1.026+.13,0.,1.);
      #include <colorspace_fragment>
    }`);
  function setSize(){
    renderer.getDrawingBufferSize(size);
    hdr.setSize(size.x,size.y);
    soft.setSize(Math.ceil(size.x/4),Math.ceil(size.y/4));blur.setSize(soft.width,soft.height);
    size.set(1/size.x,1/size.y);
  }
  setSize();
  return {setSize,release(){hdr.dispose();soft.dispose();blur.dispose();},render(){
    renderer.setRenderTarget(hdr);renderer.render(scene,camera);
    quad.material=lights;renderer.setRenderTarget(soft);renderer.render(film,ortho);
    uniforms.lightMap.value=soft.texture;
    uniforms.axis.value.set(1,0);
    quad.material=spread;renderer.setRenderTarget(blur);renderer.render(film,ortho);
    uniforms.lightMap.value=blur.texture;
    uniforms.axis.value.set(0,1);
    renderer.setRenderTarget(soft);renderer.render(film,ortho);
    uniforms.lightMap.value=soft.texture;
    quad.material=grade;renderer.setRenderTarget(null);renderer.render(film,ortho);
  }};
}