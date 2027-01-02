import type { WebGLRenderer } from 'three';

const active = new Set<HTMLCanvasElement>();

export function renderLoop(renderer: WebGLRenderer, render: (now: number) => void,
  kind: 'graph' | 'algorithm' | 'companion', busy: () => boolean = () => false,
  options?: { needsFrame: (now: number) => boolean; fixedResolution: boolean }) {
  const canvas = renderer.domElement;
  const ceiling = renderer.getPixelRatio();
  const floor = Math.min(1, ceiling);
  let visible = true, disposed = false, frame = 0, previous = 0;
  let elapsed = 0, samples = 0, slow = 0, fast = 0;
  let lastInput = performance.now();
  function interact() { lastInput = performance.now(); if (options) sync(); }
  function tick(now: number) {
    frame = 0;
    if (disposed || !visible || document.hidden) return;
    if (options && !options.needsFrame(now)) {
      previous = 0;
      active.delete(canvas);
      return;
    }
    frame = requestAnimationFrame(tick);
    const interactive = busy() || now - lastInput < 1500;
    const cap = interactive ? 60 : kind === 'companion' ? (active.size > 1 ? 20 : 24) : 30;
    if (now - previous < 1000 / cap - 1) return;
    const interval = now - previous;
    previous = now;
    const start = performance.now();
    render(now);
    if (options?.fixedResolution) return;
    const cost = performance.now() - start;
    elapsed += cost;
    samples++;
    if (cost > 21 || (interval > 1500 / cap && interval < 250)) slow++;
    if (samples < 90) return;
    const dpr = renderer.getPixelRatio();
    const mean = elapsed / samples;
    if (process.env.NEXT_PUBLIC_RENDER_METRICS === '1') {
      console.debug('webgl', { kind, cap, mean, slow, dpr, calls: renderer.info.render.calls,
        textures: renderer.info.memory.textures, geometries: renderer.info.memory.geometries });
    }
    fast = slow < 3 && mean < 10 ? fast + 1 : 0;
    const next = slow > 20 ? Math.max(floor, dpr - 0.25)
      : fast >= 3 ? Math.min(ceiling, dpr + 0.25) : dpr;
    if (next !== dpr) { renderer.setPixelRatio(next); fast = 0; }
    samples = elapsed = slow = 0;
  }
  function sync() {
    if (disposed) return;
    if (!visible || document.hidden) {
      cancelAnimationFrame(frame);
      frame = previous = 0;
      active.delete(canvas);
    } else if (!frame) {
      active.add(canvas);
      frame = requestAnimationFrame(tick);
    }
  }
  const observer = typeof IntersectionObserver === 'undefined' ? null :
    new IntersectionObserver(entries => { visible = entries[entries.length-1].isIntersecting; sync(); });
  observer?.observe(canvas);
  canvas.addEventListener('pointermove', interact);
  canvas.addEventListener('pointerdown', interact);
  canvas.addEventListener('wheel', interact, { passive: true });
  document.addEventListener('visibilitychange', sync);
  sync();
  const stop = () => {
    disposed = true;
    active.delete(canvas);
    cancelAnimationFrame(frame);
    observer?.disconnect();
    canvas.removeEventListener('pointermove', interact);
    canvas.removeEventListener('pointerdown', interact);
    canvas.removeEventListener('wheel', interact);
    document.removeEventListener('visibilitychange', sync);
  };
  return Object.assign(stop, { wake: sync });
}
