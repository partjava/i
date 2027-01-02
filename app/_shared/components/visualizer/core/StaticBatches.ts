import * as THREE from 'three';
import { sharedShape } from './HudSpriteCache';

type Surface = THREE.MeshBasicMaterial | THREE.MeshStandardMaterial;
type Item = THREE.Mesh<THREE.BufferGeometry, Surface>;

// Only batch the untextured, opaque primitives built by the algorithm modules.
// Keep independent draw order for translucent surfaces and all animated nodes.
function batchKey(mesh: Item) {
  const m = mesh.material;
  if (mesh.children.length || Object.keys(mesh.userData).length || !mesh.visible ||
      mesh instanceof THREE.InstancedMesh || mesh.type !== 'Mesh' || mesh.renderOrder || mesh.layers.mask !== 1 ||
      !mesh.matrixAutoUpdate || mesh.scale.x * mesh.scale.y * mesh.scale.z <= 0 ||
      !(m instanceof THREE.MeshBasicMaterial || m instanceof THREE.MeshStandardMaterial) ||
      !m.visible || m.map || m.alphaMap || m.aoMap || m.lightMap || m.envMap || m.vertexColors ||
      m.transparent || m.opacity !== 1 || !m.depthTest || !m.depthWrite || m.wireframe ||
      m.blending !== THREE.NormalBlending || m.polygonOffset || m.alphaTest ||
      m.onBeforeCompile !== THREE.Material.prototype.onBeforeCompile) return;
  const g = mesh.geometry;
  let shape: string;
  if (sharedShape(g)) shape = g.uuid;
  else if (g instanceof THREE.BoxGeometry) {
    const p = g.parameters;
    shape = ['box', p.width, p.height, p.depth, p.widthSegments, p.heightSegments, p.depthSegments].join('/');
  } else return;
  const values = [shape, mesh.castShadow, mesh.receiveShadow, m.type, m.side, m.toneMapped,
    m.fog, m.color.r, m.color.g, m.color.b, m.depthFunc, m.colorWrite];
  if (m instanceof THREE.MeshStandardMaterial) {
    if (m.normalMap || m.bumpMap || m.roughnessMap || m.metalnessMap || m.emissiveMap || m.displacementMap) return;
    values.push(m.emissive.r, m.emissive.g, m.emissive.b, m.emissiveIntensity, m.roughness,
      m.metalness, m.flatShading, m.envMapIntensity);
  }
  return values.join('|');
}

export function batchStaticMeshes(group: THREE.Group) {
  if (group.children.length < 12) return;
  const buckets = new Map<string, Item[]>();
  for (const child of group.children) {
    if (!(child instanceof THREE.Mesh) || Array.isArray(child.material)) continue;
    const key = batchKey(child);
    if (!key) continue;
    const items = buckets.get(key);
    if (items) items.push(child);
    else buckets.set(key, [child]);
  }
  for (const items of Array.from(buckets.values())) {
    if (items.length < 3) continue;
    const first = items[0];
    const batch = new THREE.InstancedMesh(first.geometry, first.material, items.length);
    batch.castShadow = first.castShadow;
    batch.receiveShadow = first.receiveShadow;
    items.forEach((item, index) => {
      item.updateMatrix();
      batch.setMatrixAt(index, item.matrix);
      group.remove(item);
    });
    // Done before the first upload. Removed duplicates have no GPU allocations.
    group.add(batch);
  }
}
