'use strict';
// Shared by water, weather and exterior surfaces. x = snow, y = rain, z = season.
const climate={
  state:{value:new THREE.Vector3()}, sun:{value:1},
  set(q,h){
    this.state.value.set(q===3?1:0,q===0&&h===3?1:0,q);
    this.sun.value=[.78,1,.62,.21][h];
    if(this.ready)return;
    const materials=new Set();
    scene.traverse(o=>{
      if(!o.isMesh)return;
      for(const m of [].concat(o.material)){
        if(m&&!m.transparent&&(m.isMeshStandardMaterial||m.isMeshLambertMaterial||m.isMeshPhongMaterial))materials.add(m);
      }
    });
    for(const m of materials)this.install(m);
    this.ready=true;
  },
  install(m){
    const prior=m.onBeforeCompile,road=m===calendar.road||m.userData.asphalt;
    const key=m.customProgramCacheKey()+'|climate'+(road?'Road':'')+(m.userData.forest?'Forest':'');
    m.customProgramCacheKey=()=>key;
    m.onBeforeCompile=(shader,renderer)=>{
      prior.call(m,shader,renderer);
      shader.uniforms.uClimate=this.state;
      shader.uniforms.uDaylight=this.sun;
      shader.vertexShader='varying vec3 vClimatePos;\n'+shader.vertexShader.replace('#include <project_vertex>',`
        #include <project_vertex>
        vec4 climateP=vec4(transformed,1.);
        #ifdef USE_INSTANCING
          climateP=instanceMatrix*climateP;
        #endif
        vClimatePos=(modelMatrix*climateP).xyz;
      `);
      shader.fragmentShader='varying vec3 vClimatePos; uniform vec3 uClimate; uniform float uDaylight;\n'+shader.fragmentShader.replace('#include <tonemapping_fragment>',`
        vec3 cp=vClimatePos;
        bool sheltered=(abs(cp.x)<10.9 && cp.z> -6.5 && cp.z<5.95 && cp.y<11.5)
          || (distance(cp.xz,vec2(-17.,93.))<12.05 && cp.y<9.25);
        if(!sheltered && cp.y>-.73 && (uClimate.x+uClimate.y)>0.){
          float up=inverseTransformDirection(normal,viewMatrix).y;
          float drift=sin(cp.x*2.2+sin(cp.z*3.))*cos(cp.z*1.7+cp.x*.5);
          float cover=smoothstep(.27,.86,up+drift*.105);
          ${road?`
          float lane=min(min(abs(cp.x+38.),abs(cp.x-32.5)),min(abs(cp.z+33.9),abs(cp.z-7.05)));
          cover*=.12+.41*smoothstep(.15,.39,abs(abs(lane-1.9)-.8)+drift*.056);
          `:''}
          vec3 snow=vec3(.77,.88,1.)*uDaylight*(.76+.15*up+.04*drift)+.16*gl_FragColor.rgb;
          gl_FragColor.rgb=mix(gl_FragColor.rgb,snow,cover*uClimate.x*.94);
          gl_FragColor.rgb=mix(gl_FragColor.rgb,gl_FragColor.rgb*.68+vec3(.006,.018,.032),cover*uClimate.y);
        }
        #include <tonemapping_fragment>
      `);
      if(m.userData.forest)shader.fragmentShader=shader.fragmentShader.replace('#include <fog_fragment>',
        THREE.ShaderChunk.fog_fragment.replace('fogFar,','(fogFar+165.),'));
    };
    m.needsUpdate=true;
  }
};
