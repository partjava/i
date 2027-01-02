import * as THREE from 'three';
import { batchStaticMeshes } from './core/StaticBatches';
import { expect, it } from 'vitest';
import { generateDataStructureSteps } from './modules/dataStructures';
import { generateSortingAndSearchingSteps } from './modules/sortingAndSearching';
import { focusDetail } from './StepFocus';

it('BFS highlights a connected shortest path instead of connecting dequeue order', () => {
  const steps = generateDataStructureSteps('bfs-dfs');
  expect(steps.length).toBeGreaterThan(0);
  for (const step of steps) {
    const path: [number, number][] = step.bfsPath;
    expect(path[0]).toEqual(step.start);
    expect(path[path.length - 1]).toEqual(step.bfsCurrent);
    expect(step.metrics?.['BFS 层数']).toMatch(new RegExp('^Layer ' + (path.length - 1) + ' '));
    for (let i = 1; i < path.length; i++) {
      const [r, c] = path[i];
      expect(step.walls).not.toContain(r + ',' + c);
      expect(Math.abs(r - path[i - 1][0]) + Math.abs(c - path[i - 1][1])).toBe(1);
    }
  }
  expect(steps[steps.length - 1].bfsCurrent).toEqual(steps[0].goal);
});

it('describes the original pair while displaying the post-swap array', () => {
  const steps = generateSortingAndSearchingSteps('bubble', [5, 3, 8]);
  const swap = steps.find(step => step.swapPair)!;
  expect(swap.data).toEqual([3, 5, 8]);
  expect(focusDetail(swap)).toContain('5 ↔ 3');
  expect(focusDetail(steps[0]) ?? '').not.toContain('undefined');
});

it('batches only equivalent opaque meshes and preserves local transforms', () => {
  const group = new THREE.Group();
  const items = Array.from({ length: 15 }, (_, i) => {
    const mesh = new THREE.Mesh(new THREE.BoxGeometry(2, 3, 1), new THREE.MeshStandardMaterial());
    mesh.position.set(i, i % 3, 0);
    mesh.rotation.y = 0.3;
    mesh.scale.set(1, 2, 1);
    group.add(mesh);
    return mesh;
  });
  items[12].userData.tweenPos = {};
  items[13].material.transparent = true;
  items[14].material.emissiveIntensity = 2;
  const before = new THREE.Box3().setFromObject(group);
  batchStaticMeshes(group);
  const batch = group.children.find(node => node instanceof THREE.InstancedMesh) as THREE.InstancedMesh;
  expect(batch.count).toBe(12);
  for (let i = 0; i < batch.count; i++) {
    const matrix = new THREE.Matrix4();
    batch.getMatrixAt(i, matrix);
    matrix.elements.forEach((v, j) => expect(v).toBeCloseTo(items[i].matrix.elements[j], 5));
  }
  expect(group.children.slice(0, 3)).toEqual(items.slice(12));
  const after = new THREE.Box3().setFromObject(group);
  expect(before.min.distanceTo(after.min) + before.max.distanceTo(after.max)).toBeLessThan(1e-5);
});
