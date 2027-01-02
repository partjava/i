import { batchStaticMeshes } from './StaticBatches';
import { retainAssets, releaseAssets, sharedShape } from './HudSpriteCache';
import { renderLoop } from '@shared/lib/render-loop';
import * as THREE from 'three';
import { CameraPreset } from '../types';

export class SceneManager {
  public scene: THREE.Scene;
  public camera: THREE.PerspectiveCamera;
  public renderer: THREE.WebGLRenderer;
  public contentGroup: THREE.Group;

  private canvas: HTMLCanvasElement;
  private stopLoop?: ReturnType<typeof renderLoop>;
  private resizeObserver: ResizeObserver | null = null;

  // Spherical orbit camera state
  private target = new THREE.Vector3(0, 2.5, 0);
  private desiredTarget = new THREE.Vector3(0, 2.5, 0);
  private spherical = new THREE.Spherical(20, Math.PI * 0.36, 0);
  private desiredSpherical = new THREE.Spherical(20, Math.PI * 0.36, 0);
  private activePreset: CameraPreset = {
    position: [0, 6.2, 20.5],
    target: [0, 3.0, 0],
    autoOrbitSpeed: 0.12,
  };

  private isDragging = false;
  private dragMode: 'rotate' | 'pan' = 'rotate';
  private prevPointer = { x: 0, y: 0 };
  private userInteractedRecently = false;
  private interactionTimer: ReturnType<typeof setTimeout> | null = null;
  private orbit = false;
  get autoOrbitEnabled() { return this.orbit; }
  set autoOrbitEnabled(enabled: boolean) {
    this.orbit = enabled;
    this.invalidate();
  }
  private frameBounds = new THREE.Box3();
  private fitRadius = 1;
  private zoom = 1;

  private frameScene() {
    if (this.frameBounds.isEmpty()) return;
    const center = this.frameBounds.getCenter(new THREE.Vector3());
    const direction = new THREE.Vector3(...this.activePreset.position)
      .sub(new THREE.Vector3(...this.activePreset.target)).normalize();
    const right = new THREE.Vector3().crossVectors(this.camera.up, direction).normalize();
    const up = new THREE.Vector3().crossVectors(direction, right);
    const tangent = Math.tan(THREE.MathUtils.degToRad(this.camera.fov / 2));
    const half = this.frameBounds.getSize(new THREE.Vector3()).multiplyScalar(0.5);
    let distance = 4;
    for (const x of [-half.x, half.x]) for (const y of [-half.y, half.y]) for (const z of [-half.z, half.z]) {
      const v = new THREE.Vector3(x,y,z);
      distance = Math.max(distance, v.dot(direction) + Math.max(
        Math.abs(v.dot(right)) / (this.camera.aspect * 0.92),
        Math.abs(v.dot(up)) / 0.72
      ) / tangent);
    }
    this.fitRadius = distance;
    this.desiredTarget.copy(center);
    this.target.copy(center);
    this.spherical.radius = this.desiredSpherical.radius = distance * this.zoom;
    this.camera.far = Math.max(300, distance * 6);
    this.camera.updateProjectionMatrix();
    if (this.scene.fog instanceof THREE.FogExp2) this.scene.fog.density = Math.min(0.015, 0.27 / distance);
    this.updateCameraFromSpherical();
  }

  private pointLight1: THREE.PointLight;
  private pointLight2: THREE.PointLight;
  private starField: THREE.Points | null = null;
  private stepEnterTime = 0;
  private tweenStartTime = 0;
  private stepTransitionDone = true;
  private dirty = true;
  private moving = false;
  private disposed = false;
  private readonly offset = new THREE.Vector3();
  private animated: THREE.Object3D[] = [];
  private motion = window.matchMedia('(prefers-reduced-motion: reduce)');
  private playback = false;
  get playing() { return this.playback; }
  set playing(enabled: boolean) {
    this.playback = enabled;
    this.invalidate();
  }
  public arraySignature = "";
  private invalidate = () => {
    this.dirty = true;
    this.stopLoop?.wake();
  };

  private settling() {
    return Math.abs(this.spherical.radius - this.desiredSpherical.radius) > 0.001 ||
      Math.abs(this.spherical.theta - this.desiredSpherical.theta) > 0.0001 ||
      Math.abs(this.spherical.phi - this.desiredSpherical.phi) > 0.0001 ||
      this.target.distanceToSquared(this.desiredTarget) > 0.000001;
  }

  private needsFrame = (now: number) => this.dirty || this.moving || !this.stepTransitionDone ||
    this.orbit || this.settling() || (!this.motion.matches && (this.playing || now - this.tweenStartTime < 650));

  constructor(canvas: HTMLCanvasElement) {
    this.canvas = canvas;

    this.scene = new THREE.Scene();
    this.scene.background = new THREE.Color(0x070c18);
    this.scene.fog = new THREE.FogExp2(0x070c18, 0.015);

    const w = Math.max(canvas.clientWidth, 320);
    const h = Math.max(canvas.clientHeight, 240);

    this.camera = new THREE.PerspectiveCamera(50, w / h, 0.1, 300);

    this.renderer = new THREE.WebGLRenderer({
      canvas,
      antialias: true,
      alpha: false,
      powerPreference: 'high-performance',
    });
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    this.renderer.setSize(w, h, false);
    this.renderer.shadowMap.enabled = true;
    this.renderer.shadowMap.autoUpdate = false;
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.15;

    // Studio lighting
    const ambient = new THREE.AmbientLight(0xdbeafe, 0.72);
    this.scene.add(ambient);

    const hemi = new THREE.HemisphereLight(0x93c5fd, 0x0f172a, 0.45);
    this.scene.add(hemi);

    const dirLight = new THREE.DirectionalLight(0xffffff, 1.15);
    dirLight.position.set(12, 22, 15);
    dirLight.castShadow = true;
    dirLight.shadow.mapSize.width = 1024;
    dirLight.shadow.mapSize.height = 1024;
    this.scene.add(dirLight);
    const rim = new THREE.DirectionalLight(0xa5b4fc, 0.72);
    rim.position.set(-6, 9, -8);
    this.scene.add(rim);

    this.pointLight1 = new THREE.PointLight(0x38bdf8, 0.85, 65);
    this.pointLight1.position.set(-12, 8, 8);
    this.scene.add(this.pointLight1);

    this.pointLight2 = new THREE.PointLight(0x818cf8, 0.85, 65);
    this.pointLight2.position.set(12, 8, -8);
    this.scene.add(this.pointLight2);

    // Subtle holographic stage grid
    const grid = new THREE.GridHelper(32, 32, 0x1e293b, 0x0f172a);
    grid.position.y = -0.05;
    const gridMat = grid.material as THREE.Material;
    if (gridMat) {
      gridMat.transparent = true;
      gridMat.opacity = 0.38;
    }
    this.scene.add(grid);

    // Ambient volumetric starfield around the holographic stage
    const starCount = 160;
    const starPos = new Float32Array(starCount * 3);
    const starCol = new Float32Array(starCount * 3);
    const palette = [
      new THREE.Color(0x38bdf8),
      new THREE.Color(0x818cf8),
      new THREE.Color(0xa855f7),
      new THREE.Color(0x34d399),
    ];
    for (let i = 0; i < starCount; i++) {
      const seed = i + 1;
      const angle = ((seed * 137.5) % 360) * (Math.PI / 180);
      const radius = 16 + ((seed * 19.3) % 24);
      const y = -1.5 + ((seed * 7.7) % 22);
      starPos[i * 3] = Math.cos(angle) * radius;
      starPos[i * 3 + 1] = y;
      starPos[i * 3 + 2] = Math.sin(angle) * radius;
      const c = palette[i % palette.length];
      starCol[i * 3] = c.r;
      starCol[i * 3 + 1] = c.g;
      starCol[i * 3 + 2] = c.b;
    }
    const starGeo = new THREE.BufferGeometry();
    starGeo.setAttribute('position', new THREE.BufferAttribute(starPos, 3));
    starGeo.setAttribute('color', new THREE.BufferAttribute(starCol, 3));
    const starMat = new THREE.PointsMaterial({
      size: 0.16,
      vertexColors: true,
      transparent: true,
      opacity: 0.42,
      depthWrite: false,
    });
    this.starField = new THREE.Points(starGeo, starMat);
    this.scene.add(this.starField);

    // Dedicated group for algorithm content
    this.contentGroup = new THREE.Group();
    this.scene.add(this.contentGroup);

    this.applyCameraPreset(this.activePreset, true);
    retainAssets();
    this.bindEvents();
    this.startLoop();
  }

  public applyCameraPreset(preset: CameraPreset, immediate = false) {
    this.invalidate();
    this.activePreset = preset;
    this.zoom = 1;
    this.frameBounds.makeEmpty();
    this.arraySignature = "";
    this.camera.fov = preset.fov ?? 50;
    this.desiredTarget.set(preset.target[0], preset.target[1], preset.target[2]);

    const offset = new THREE.Vector3(
      preset.position[0] - preset.target[0],
      preset.position[1] - preset.target[1],
      preset.position[2] - preset.target[2]
    );
    this.desiredSpherical.setFromVector3(offset);

    if (immediate) {
      this.target.copy(this.desiredTarget);
      this.spherical.copy(this.desiredSpherical);
      this.updateCameraFromSpherical();
    }
  }

  public resetCamera() {
    this.userInteractedRecently = false;
    const bounds = this.frameBounds.clone();
    this.applyCameraPreset(this.activePreset, true);
    this.frameBounds.copy(bounds);
    this.frameScene();
  }

  public zoomBy(deltaFactor: number) {
    this.invalidate();
    this.zoom = THREE.MathUtils.clamp(this.zoom * deltaFactor, 0.25, 3);
    this.desiredSpherical.radius = this.fitRadius * this.zoom;
  }

  public clearContent() {
    this.animated.length = 0;
    this.disposeObject(this.contentGroup);
    this.contentGroup.clear();
    this.contentGroup.userData.arrayStage = false;
    this.dirty = true;
  }

  private disposeObject(obj: THREE.Object3D) {
    const geometries = new Set<THREE.BufferGeometry>();
    const materials = new Set<THREE.Material>();
    obj.traverse(node => {
      if (node instanceof THREE.InstancedMesh) node.dispose();
      if (node instanceof THREE.Mesh || node instanceof THREE.Line || node instanceof THREE.Points) {
        if (!sharedShape(node.geometry)) geometries.add(node.geometry);
      }
      if ('material' in node) {
        const list = Array.isArray(node.material) ? node.material : [node.material];
        for (const material of list) if (material instanceof THREE.Material) materials.add(material);
      }
    });
    geometries.forEach(geometry => geometry.dispose());
    materials.forEach(material => material.dispose());
  }

  private updateCameraFromSpherical() {
    const offset = this.offset.setFromSpherical(this.spherical);
    this.camera.position.copy(this.target).add(offset);
    this.camera.lookAt(this.target);
  }

  private markUserInteraction() {
    this.invalidate();
    this.userInteractedRecently = true;
    if (this.interactionTimer) clearTimeout(this.interactionTimer);
    this.interactionTimer = setTimeout(() => {
      this.userInteractedRecently = false;
    }, 4500);
  }

  private onPointerDown = (e: PointerEvent) => {
    this.isDragging = true;
    this.dragMode = e.button === 2 || e.shiftKey ? 'pan' : 'rotate';
    this.prevPointer = { x: e.clientX, y: e.clientY };
    this.canvas.setPointerCapture?.(e.pointerId);
    this.markUserInteraction();
  };

  private onPointerMove = (e: PointerEvent) => {
    if (!this.isDragging) return;
    const dx = e.clientX - this.prevPointer.x;
    const dy = e.clientY - this.prevPointer.y;
    this.prevPointer = { x: e.clientX, y: e.clientY };

    if (this.dragMode === 'rotate') {
      this.desiredSpherical.theta -= dx * 0.0065;
      this.desiredSpherical.phi = THREE.MathUtils.clamp(
        this.desiredSpherical.phi - dy * 0.006,
        0.15,
        Math.PI * 0.48
      );
    } else {
      const panSpeed = this.desiredSpherical.radius * 0.0015;
      this.desiredTarget.x -= dx * panSpeed;
      this.desiredTarget.y = THREE.MathUtils.clamp(
        this.desiredTarget.y + dy * panSpeed,
        -2,
        10
      );
    }
    this.markUserInteraction();
  };

  private onPointerUp = (e: PointerEvent) => {
    this.isDragging = false;
    if (this.canvas.hasPointerCapture?.(e.pointerId)) this.canvas.releasePointerCapture(e.pointerId);
  };

  private onWheel = (e: WheelEvent) => {
    e.preventDefault();
    const factor = e.deltaY > 0 ? 1.08 : 0.92;
    this.zoomBy(factor);
    this.markUserInteraction();
  };

  private onContextMenu = (e: MouseEvent) => {
    e.preventDefault();
  };

  public resize = () => {
    if (!this.canvas) return;
    const w = this.canvas.clientWidth;
    const h = this.canvas.clientHeight;
    if (!w || !h) return;
    this.invalidate();
    this.camera.aspect = w / h;
    this.camera.updateProjectionMatrix();
    this.renderer.setSize(w, h, false);
    this.frameScene();
  };

  private handleResize = () => {
    this.resize();
  };

  private bindEvents() {
    this.motion.addEventListener('change', this.invalidate);
    this.canvas.addEventListener('webglcontextrestored', this.invalidate);
    window.addEventListener('pointercancel', this.onPointerUp);
    this.canvas.addEventListener('pointerdown', this.onPointerDown);
    window.addEventListener('pointermove', this.onPointerMove);
    window.addEventListener('pointerup', this.onPointerUp);
    this.canvas.addEventListener('wheel', this.onWheel, { passive: false });
    this.canvas.addEventListener('contextmenu', this.onContextMenu);

    this.resizeObserver = new ResizeObserver(this.handleResize);
    this.resizeObserver.observe(this.canvas);
    window.addEventListener('resize', this.handleResize);
  }

  public triggerStepTransition(animateEntrance = false, duration = 360) {
    this.invalidate();
    if (!animateEntrance) batchStaticMeshes(this.contentGroup);
    this.renderer.shadowMap.enabled = !!this.contentGroup.userData.arrayStage;
    this.renderer.shadowMap.needsUpdate = this.renderer.shadowMap.enabled;
    this.moving = false;
    this.animated.length = 0;
    this.contentGroup.traverse(node => {
      const { tweenArc, tweenPos, pulseGlow, orbitCurve } = node.userData;
      if (tweenArc || tweenPos) {
        if (duration > 0) {
          const tween = tweenArc ?? tweenPos;
          tween.duration = Math.min(tween.duration ?? duration, duration);
          this.moving = true;
        } else {
          if (tweenArc) {
            node.position.x = tweenArc.toX;
            node.position.z = 0;
          }
          if (tweenPos?.to) node.position.copy(tweenPos.to);
          delete node.userData.tweenArc;
          delete node.userData.tweenPos;
        }
      }
      if (tweenArc || tweenPos || pulseGlow || orbitCurve) this.animated.push(node);
    });
    // Freeze only local matrices. Children still inherit animated parent transforms.
    this.contentGroup.traverse(node => {
      if (node === this.contentGroup || (animateEntrance && node.parent === this.contentGroup)) return;
      const { tweenArc, tweenPos, orbitCurve } = node.userData;
      if (node.matrixAutoUpdate && !tweenArc && !tweenPos && !orbitCurve) {
        node.updateMatrix();
        node.matrixAutoUpdate = false;
      }
    });
    const bounds = new THREE.Box3().setFromObject(this.contentGroup);
    if (this.contentGroup.userData.arrayStage) {
      // Reserve the comparison label and both swap arcs from the first step.
      bounds.expandByPoint(new THREE.Vector3(0, 9.25, 2.6));
      bounds.expandByPoint(new THREE.Vector3(0, -1.1, -2.6));
    }
    for (const node of this.animated) {
      const destination = node.userData.tweenPos?.to;
      if (destination && node.parent) bounds.expandByPoint(node.parent.localToWorld(destination.clone()));
    }
    if (!bounds.isEmpty() && !this.frameBounds.containsBox(bounds)) {
      this.frameBounds.union(bounds);
      this.frameScene();
    }
    this.tweenStartTime = performance.now();
    if (!animateEntrance) {
      this.stepTransitionDone = true;
      return;
    }
    this.contentGroup.children.forEach((child) => {
      if (child.userData.baseY === undefined) {
        child.userData.baseY = child.position.y;
      }
      if (!child.userData.baseScale) {
        child.userData.baseScale = child.scale.clone();
      }
      child.scale.copy(child.userData.baseScale).multiplyScalar(0.88);
      child.position.y = child.userData.baseY - 0.16;
    });
    this.stepEnterTime = performance.now();
    this.stepTransitionDone = false;
  }

  private startLoop() {
    let time = 0;
    let previous = 0;
    const animate = (now: number) => {
      const ambient = !this.motion.matches && (this.playing || now - this.tweenStartTime < 650);
      this.dirty = false;
      const delta = Math.min(now - previous, 50);
      if (ambient || this.autoOrbitEnabled) time += delta * 0.0003;
      previous = now;

      // Gentle ambient orbit when user isn't actively dragging
      if (this.autoOrbitEnabled && !this.isDragging && !this.userInteractedRecently) {
        const speed = this.activePreset.autoOrbitSpeed ?? 0.12;
        this.desiredSpherical.theta =
          Math.sin(time * speed * 2.5) * 0.18;
      }

      // Smooth damping towards desired spherical & target
      this.spherical.radius += (this.desiredSpherical.radius - this.spherical.radius) * 0.12;
      this.spherical.phi += (this.desiredSpherical.phi - this.spherical.phi) * 0.12;
      this.spherical.theta += (this.desiredSpherical.theta - this.spherical.theta) * 0.12;
      this.target.lerp(this.desiredTarget, 0.12);

      this.updateCameraFromSpherical();

      if (this.renderer.shadowMap.enabled && (this.moving || !this.stepTransitionDone)) {
        this.renderer.shadowMap.needsUpdate = true;
      }

      // Smooth 320ms cubic-out entrance transition on step change
      if (!this.stepTransitionDone && this.stepEnterTime > 0) {
        const elapsed = performance.now() - this.stepEnterTime;
        const t = Math.min(1, elapsed / 320);
        const ease = 1 - Math.pow(1 - t, 3);
        const scaleFactor = 0.88 + 0.12 * ease;
        const yOffset = -0.16 * (1 - ease);
        this.contentGroup.children.forEach((child) => {
          const baseScale = child.userData.baseScale as THREE.Vector3 | undefined;
          const baseY = child.userData.baseY as number | undefined;
          if (baseScale) {
            child.scale.copy(baseScale).multiplyScalar(scaleFactor);
          }
          if (typeof baseY === 'number') {
            child.position.y = baseY + yOffset;
          }
        });
        if (t >= 1) {
          this.stepTransitionDone = true;
        }
      }

      // Ambient volumetric starfield rotation
      if (this.starField && ambient) {
        this.starField.rotation.y += delta * 0.000015;
      }

      // Traveling energy photons, active glow modulation & smooth arc/position tweens
      const nowMs = performance.now();
      this.moving = false;
      for (const node of this.animated as any[]) {
        if (node.userData?.tweenArc) {
          const tw = node.userData.tweenArc as {
            fromX: number;
            toX: number;
            arcZ: number;
            duration?: number;
          };
          const dur = tw.duration || 360;
          const rawT = Math.min(1, Math.max(0, (nowMs - this.tweenStartTime) / dur));
          const ease =
            rawT < 0.5
              ? 4 * rawT * rawT * rawT
              : 1 - Math.pow(-2 * rawT + 2, 3) / 2;
          node.position.x = tw.fromX + (tw.toX - tw.fromX) * ease;
          node.position.z = Math.sin(rawT * Math.PI) * tw.arcZ;
          if (rawT < 1) this.moving = true;
          if (rawT >= 1) {
            node.position.x = tw.toX;
            node.position.z = 0;
            delete node.userData.tweenArc;
          }
        }
        if (node.userData?.tweenPos) {
          const tw = node.userData.tweenPos as {
            from?: THREE.Vector3;
            to?: THREE.Vector3;
            duration?: number;
          };
          if (!tw || !tw.from || !tw.to) {
            delete node.userData.tweenPos;
          } else {
            const dur = tw.duration || 360;
            const rawT = Math.min(1, Math.max(0, (nowMs - this.tweenStartTime) / dur));
            const ease = 1 - Math.pow(1 - rawT, 3);
            node.position.lerpVectors(tw.from, tw.to, ease);
            if (rawT < 1) this.moving = true;
              if (rawT >= 1) {
              node.position.copy(tw.to);
              delete node.userData.tweenPos;
            }
          }
        }
        if (node.userData?.orbitCurve) {
          const curve = node.userData.orbitCurve as THREE.Curve<THREE.Vector3>;
          const u =
            (((time * (node.userData.orbitSpeed || 0.75) * 3.2 +
              (node.userData.orbitOffset || 0)) %
              1) +
              1) %
            1;
          curve.getPointAt(u, node.position);
        }
        if (node.userData?.pulseGlow && node.material?.emissiveIntensity !== undefined) {
          const base = node.userData.baseEmissive ?? 0.8;
          const phase = node.userData.phaseOffset ?? 0;
          node.material.emissiveIntensity = base * (0.78 + 0.35 * Math.sin(time * 18 + phase));
        }
      }

      // Dynamic lights
      this.pointLight1.position.x = Math.sin(time) * 12;
      this.pointLight1.position.z = Math.cos(time) * 12;
      this.pointLight2.position.x = Math.cos(time) * 12;
      this.pointLight2.position.z = Math.sin(time) * 12;

      this.renderer.render(this.scene, this.camera);
    };
    this.stopLoop = renderLoop(this.renderer, animate, 'algorithm',
      () => this.playing || this.autoOrbitEnabled || this.moving || this.isDragging ||
        this.userInteractedRecently || this.settling() || !this.stepTransitionDone,
      { needsFrame: this.needsFrame, fixedResolution: true });
  }

  public dispose() {
    if (this.disposed) return;
    this.disposed = true;
    this.stopLoop?.();
    this.motion.removeEventListener('change', this.invalidate);
    this.canvas.removeEventListener('webglcontextrestored', this.invalidate);
    window.removeEventListener('pointercancel', this.onPointerUp);
    if (this.interactionTimer) clearTimeout(this.interactionTimer);
    this.resizeObserver?.disconnect();
    window.removeEventListener('resize', this.handleResize);
    this.canvas.removeEventListener('pointerdown', this.onPointerDown);
    window.removeEventListener('pointermove', this.onPointerMove);
    window.removeEventListener('pointerup', this.onPointerUp);
    this.canvas.removeEventListener('wheel', this.onWheel);
    this.canvas.removeEventListener('contextmenu', this.onContextMenu);
    this.clearContent();
    if (this.starField) {
      this.scene.remove(this.starField);
      this.disposeObject(this.starField);
      this.starField = null;
    }
    this.disposeObject(this.scene);
    this.scene.traverse(node => {
      if (node instanceof THREE.DirectionalLight) node.shadow.dispose();
    });
    this.scene.clear();
    releaseAssets();
    this.renderer.dispose();
  }
}
