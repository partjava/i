import * as THREE from 'three';
import { buildSpaceCapsuleRoom } from '../SpaceCapsuleRoom3D';
import { batchRoom } from './batchRoom';
import { disposeStage } from './disposeStage';
import type { RiggedCatController } from '../cat/catShaderAndRig';

function createRoom(renderer: THREE.WebGLRenderer) {
  const scene = new THREE.Scene();
  // 注入海景书房舱实时 IBL 环境反射贴图（PMREM），赋予奶牛猫丝绒、琥珀/琉璃瞳孔清漆层与暖金饰件真实海湾光影
  const pmremGenerator = new THREE.PMREMGenerator(renderer);
  const envScene = new THREE.Scene();
  envScene.background = new THREE.Color('#131d2e');
  const envPanels: { pos: [number, number, number]; size: [number, number, number]; color: string; intensity: number }[] = [
    { pos: [0, 4.2, -9.5], size: [12, 5.5, 1], color: '#a8d8ff', intensity: 2.6 },
    { pos: [5.5, 6.2, 3.2], size: [7, 0.8, 7], color: '#ffe5bc', intensity: 2.1 },
    { pos: [-7.5, 3.8, -2.5], size: [1, 6, 8], color: '#d4ad72', intensity: 1.6 },
    { pos: [0, -4.5, 0], size: [14, 0.6, 14], color: '#8c735b', intensity: 1.05 },
  ];
  const envDisposables: { geo: THREE.BufferGeometry; mat: THREE.Material }[] = [];
  for (const p of envPanels) {
    const geo = new THREE.BoxGeometry(p.size[0], p.size[1], p.size[2]);
    const mat = new THREE.MeshBasicMaterial({
      color: new THREE.Color(p.color).multiplyScalar(p.intensity),
    });
    const mesh = new THREE.Mesh(geo, mat);
    mesh.position.set(p.pos[0], p.pos[1], p.pos[2]);
    envScene.add(mesh);
    envDisposables.push({ geo, mat });
  }
  const envRenderTarget = pmremGenerator.fromScene(envScene, 0.04);
  scene.environment = envRenderTarget.texture;
  scene.environmentIntensity = 0.72;
  for (const item of envDisposables) {
    item.geo.dispose();
    item.mat.dispose();
  }

  // 温暖书房 + 环绕虚拟配饰
  const warmStudyRoom = buildSpaceCapsuleRoom(scene);
  batchRoom(scene, warmStudyRoom.robotAnchor, warmStudyRoom.virtualPropsGroup);
  // 双侧背光轮廓聚光灯（灯光情绪的执行器）
  const rimSpotL = new THREE.SpotLight(0xeef6ff, 9, 8.5, Math.PI / 3, 0.65, 1.6);
  rimSpotL.position.set(-1.6, 3.4, -3.2);
  rimSpotL.target.position.set(0, 1.1, -1.55);
  scene.add(rimSpotL, rimSpotL.target);

  const rimSpotR = new THREE.SpotLight(0xfff2e2, 8, 8.5, Math.PI / 3, 0.65, 1.6);
  rimSpotR.position.set(1.6, 3.4, -3.2);
  rimSpotR.target.position.set(0, 1.1, -1.55);
  scene.add(rimSpotR, rimSpotR.target);

  pmremGenerator.dispose();
  return { scene, renderer, warmStudyRoom, rimSpotL, rimSpotR, envRenderTarget,
    cats: {} as Partial<Record<'standing' | 'crouching', RiggedCatController>> };
}

type Room = ReturnType<typeof createRoom>;
let idle: Room | undefined;
let timer: number | undefined;
function destroy(room: Room) {
  room.envRenderTarget.dispose();
  disposeStage(room.scene, room.cats.standing?.root, room.cats.crouching?.root);
  room.renderer.dispose();
  room.renderer.forceContextLoss();
}
function take() {
  const room = idle;
  idle = undefined;
  window.clearTimeout(timer);
  window.removeEventListener('pagehide', expire);
  document.removeEventListener('visibilitychange', onVisibility);
  return room;
}
function expire() {
  const room = take();
  if (room) destroy(room);
}
function onVisibility() {
  if (document.hidden) expire();
}

export function openRoom(width: number, height: number) {
  const cached = take();
  if (cached && !cached.renderer.getContext().isContextLost()) return cached;
  if (cached) destroy(cached);
  const renderer = new THREE.WebGLRenderer({antialias:true, powerPreference:'high-performance'});
  try {
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 1.5));
    renderer.setSize(width,height,false);
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.08;
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    return createRoom(renderer);
  } catch (error) {
    renderer.dispose();
    renderer.forceContextLoss();
    throw error;
  }
}

// One detached public scene only. No animation loop, React refs, handlers, chat or uploaded assets.
export function closeRoom(room: Room, reuse: boolean) {
  room.renderer.domElement.remove();
  room.warmStudyRoom.robotAnchor.clear();
  room.renderer.renderLists.dispose();
  const memory = (navigator as Navigator & {deviceMemory?:number}).deviceMemory;
  if (!reuse || document.hidden || (memory && memory <= 4) || room.renderer.getContext().isContextLost()) {
    destroy(room);
    return;
  }
  expire();
  idle = room;
  timer = window.setTimeout(expire, 30000);
  window.addEventListener('pagehide', expire);
  document.addEventListener('visibilitychange', onVisibility);
}
