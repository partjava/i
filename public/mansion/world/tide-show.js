'use strict';

// A moving light sculpture projected from the aquarium's oculus.
function buildTideShow(root){
  const T=THREE,points=[],colors=[];
  const rnd=randomStream(824);
  const color=new T.Color();
  function dot(x,y,z,k){
    points.push(x,y,z);
    color.setHSL(.495+.151*k,.92,.57+.27*rnd());
    colors.push(color.r,color.g,color.b);
  }
  for(let i=-94;i<=94;i++){
    const span=i/94,s=Math.abs(span),width=1-s;
    const lead=3.65-4.7*s-1.25*s*s;
    const chord=7.85*Math.pow(width,.83)*(1-.26*Math.sin(s*Math.PI));
    for(let j=0;j<=44;j++){
      const u=j/44;
      const y=Math.sin(Math.PI*u)*(.58+1.09*width**5)-.9*s;
      if(j>0&&j<44&&i%9&&rnd()>.57)continue;
      dot(span*11.8,y,lead-u*chord,u);
    }
  }
  for(let i=0;i<225;i++){
    const u=i/225;
    dot(.16*Math.sin(u*8),-.1-u*.62,-4-5.5*u,u);
    for(const s of [-1,1])dot(s*(1.2+.34*Math.sin(4*u)),.4*Math.sin(6*u),2.78+2.17*u,u);
  }
  const geo=new T.BufferGeometry();
  geo.setAttribute('position',new T.Float32BufferAttribute(points,3));
  geo.setAttribute('color',new T.Float32BufferAttribute(colors,3));
  const time={value:0},power={value:0};
  const mat=new T.ShaderMaterial({
    uniforms:{time,power},vertexColors:true,transparent:true,depthWrite:false,blending:T.AdditiveBlending,
    vertexShader:`uniform float time; varying vec3 glow;
    void main(){
      vec3 p=position;
      float wing=abs(p.x)/11.8;
      p.y+=wing*wing*4.7*sin(time*1.7-wing*1.8+p.z*.18);
      p.x+=smoothstep(3.,12.,-p.z)*sin(time*1.7+p.z*.42)*1.6;
      float wave=.5+.5*cos(p.z*1.38-time*3.);
      glow=color*(.62+.98*wave);
      vec4 mv=modelViewMatrix*vec4(p,1.);
      gl_PointSize=clamp(132./max(1.,-mv.z),1.26,6.);
      gl_Position=projectionMatrix*mv;
    }`,
    fragmentShader:`uniform float power;varying vec3 glow;
    void main(){gl_FragColor=vec4(glow,power*(1.-smoothstep(.18,.5,length(gl_PointCoord-.5))));}`
  });
  const ray=new T.Points(geo,mat);root.add(ray);
  const rays=new T.Mesh(new T.CylinderGeometry(8,.85,9,64,1,true),new T.ShaderMaterial({
    uniforms:{time,power},side:T.DoubleSide,transparent:true,depthWrite:false,blending:T.AdditiveBlending,
    vertexShader:`varying vec2 v;void main(){v=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
    fragmentShader:`uniform float power,time;varying vec2 v;void main(){
      float k=.04+.085*pow(.5+.5*cos(v.x*113.097+time),8.);
      gl_FragColor=vec4(.12,.82,1.,k*power*(1.-v.y));
    }`
  }));
  root.add(rays);rays.position.set(17,21.8,0);
  return t=>{
    time.value=t;
    power.value=[0,.82,1][STATE.lightMode];
    rays.visible=ray.visible=power.value>0;
    ray.position.set(17+3*Math.sin(t*.27),25.4+.67*Math.sin(t*.93),Math.sin(t*.39)*1.6);
    ray.rotation.set(.4+.09*Math.sin(t*.66),.42*Math.sin(t*.35),.2*Math.cos(t*.43),'YXZ');
  };
}
