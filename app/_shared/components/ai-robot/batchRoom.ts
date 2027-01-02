import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';

/** Called once before either cat is attached. Keep transparent objects and interactive groups independent. */
export function batchRoom(scene: THREE.Scene, anchor: THREE.Group, props: THREE.Group) {
  scene.updateMatrixWorld(true);
  const groups = new Map<string, THREE.Mesh[]>();
  for (const root of scene.children) {
    if (root === anchor || root === props) continue;
    root.traverseVisible(node => {
      if (!(node instanceof THREE.Mesh) || node.children.length || node instanceof THREE.InstancedMesh ||
          node instanceof THREE.SkinnedMesh || Array.isArray(node.material) || node.material.transparent ||
          node.matrixWorld.determinant() <= 0) return;
      const geometry = node.geometry;
      const key = [node.material.uuid, node.castShadow, node.receiveShadow, node.renderOrder,
        !!geometry.index, ...Object.keys(geometry.attributes).sort()].join('/');
      const batch = groups.get(key) ?? [];
      batch.push(node);
      groups.set(key, batch);
    });
  }
  for (const batch of Array.from(groups.values())) {
    if (batch.length < 2) continue;
    const first = batch[0];
    const parts = batch.map(mesh => mesh.geometry.clone().applyMatrix4(mesh.matrixWorld));
    const geometry = mergeGeometries(parts, false);
    if (!geometry) continue;
    const mesh = new THREE.Mesh(geometry, first.material);
    mesh.castShadow = first.castShadow;
    mesh.receiveShadow = first.receiveShadow;
    mesh.renderOrder = first.renderOrder;
    mesh.matrixAutoUpdate = false;
    for (const part of batch) part.removeFromParent();
    scene.add(mesh);
  }
}
