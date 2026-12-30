'use strict';
// Offline geometry & mouse / touch camera controls
class RoundedBoxGeometry extends THREE.BoxGeometry {
  constructor(w=1,h=1,d=1,steps=2,r=.08){
    const n=2*Math.min(steps,3)+1;
    super(w,h,d,n,n,n);
    r=Math.min(r,w*.499,h*.499,d*.499);
    const {position:p,normal:v}=this.attributes;
    const a=new THREE.Vector3(), b=a.clone(), half=new THREE.Vector3(w,h,d).multiplyScalar(.5).addScalar(-r);
    const min=half.clone().negate();
    for(let i=0;i<p.count;i++){
      a.fromBufferAttribute(p,i);
      for(const [k,len] of [['x',w],['y',h],['z',d]]){
        const m=Math.abs(a[k])*n/len;
        a[k]=Math.sign(a[k])*(half[k]+r*(2*m-1)/(n-1));
      }
      b.copy(a).clamp(min,half); a.sub(b).normalize();
      v.setXYZ(i,a.x,a.y,a.z);
      b.addScaledVector(a,r); p.setXYZ(i,b.x,b.y,b.z);
    }
  }
}
class OrbitControls extends THREE.EventDispatcher {
  constructor(camera,dom){
    super();this.target=new THREE.Vector3();
    const points=new Map(), delta=new THREE.Vector2(), diff=new THREE.Vector3(), sph=new THREE.Spherical();
    let zoom=0,prev=0;
    const start=()=>{this.dispatchEvent({type:'start'})};
    const span=()=>{const [a,b]=points.values(); return a&&b?a.distanceTo(b):0};
    dom.style.touchAction='none';
    const events = new AbortController();
    const {signal} = events;
    dom.addEventListener('contextmenu', e=>e.preventDefault(), {signal});
    dom.addEventListener('pointerdown',e=>{
      if(e.button===2 && STATE.mode==='focus')return;
      dom.setPointerCapture(e.pointerId); points.set(e.pointerId,new THREE.Vector2(e.clientX,e.clientY));
      prev=span();start();
    },{signal});
    dom.addEventListener('pointermove',e=>{
      let p=points.get(e.pointerId); if(!p)return;
      const dx=e.clientX-p.x,dy=e.clientY-p.y;
      p.set(e.clientX,e.clientY);
      if(points.size===2){
        const l=span();if(l&&prev)zoom+=Math.log(prev/l);prev=l;
        STATE.pointerDown.active=false;
      } else if(e.buttons===2||e.shiftKey){
        const scale=camera.position.distanceTo(this.target)*.7/dom.clientHeight;
        this.target.addScaledVector(diff.setFromMatrixColumn(camera.matrix,0),-dx*scale);
        this.target.addScaledVector(diff.setFromMatrixColumn(camera.matrix,1),dy*scale);
        this.target.y=THREE.MathUtils.clamp(this.target.y,.3,12);
      }else delta.x-=dx*4*this.rotateSpeed/dom.clientHeight,delta.y-=dy*4*this.rotateSpeed/dom.clientHeight;
    },{signal});
    for(const evt of ['pointerup','pointercancel','lostpointercapture'])dom.addEventListener(evt,e=>points.delete(e.pointerId),{signal});
    dom.addEventListener('wheel',e=>{e.preventDefault();start();zoom+=THREE.MathUtils.clamp(e.deltaY*(e.deltaMode? .035:.0015),-.3,.3)*this.zoomSpeed},{passive:false,signal});
    this.dispose=()=>{
      events.abort();
      for(const id of points.keys()) {
        if(dom.hasPointerCapture(id)) dom.releasePointerCapture(id);
      }
      points.clear();
      delta.set(0,0);
      zoom=prev=0;
    };
    this.update=(dt=.016)=>{
      const f=1-Math.exp(-dt*16);
      if(STATE.cameraTween){zoom=0;delta.set(0,0)}
      sph.setFromVector3(diff.subVectors(camera.position,this.target));
      sph.theta+=delta.x*f-(this.autoRotate&&!STATE.cameraTween?dt*.085:0);
      sph.phi=THREE.MathUtils.clamp(sph.phi+delta.y*f,this.minPolarAngle,this.maxPolarAngle);
      sph.radius=THREE.MathUtils.clamp(sph.radius*Math.exp(zoom*f),this.minDistance,this.maxDistance);
      delta.multiplyScalar(1-f);zoom*=1-f;
      camera.position.copy(this.target).add(diff.setFromSpherical(sph));
      camera.lookAt(this.target);camera.updateMatrixWorld();
    };
  }
}
