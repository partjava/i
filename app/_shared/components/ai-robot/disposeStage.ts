import * as THREE from 'three';

/** Release per-stage resources, including meshes detached during posture changes. */
export function disposeStage(...roots: (THREE.Object3D | undefined)[]) {
  const resources = new Set<{ dispose(): void }>();
  const collect = (value: unknown) => {
    if (value instanceof THREE.Texture) resources.add(value);
  };
  for (const root of roots) root?.traverse(object => {
    if (object instanceof THREE.Light && 'shadow' in object) {
      const shadow = object.shadow as THREE.LightShadow | undefined;
      if (shadow) resources.add(shadow);
    }
    if (object instanceof THREE.SkinnedMesh && object.skeleton) resources.add(object.skeleton);
    const mesh = object as THREE.Mesh;
    if (mesh.geometry) resources.add(mesh.geometry);
    for (const material of Array.isArray(mesh.material) ? mesh.material : [mesh.material]) {
      if (!material || resources.has(material)) continue;
      resources.add(material);
      Object.values(material).forEach(collect);
      if (material instanceof THREE.ShaderMaterial) {
        for (const uniform of Object.values(material.uniforms)) collect(uniform.value);
      }
    }
  });
  resources.forEach(resource => resource.dispose());
}
