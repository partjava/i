import { afterEach, expect, it, vi } from 'vitest';
import { renderLoop } from './render-loop';
import type { WebGLRenderer } from 'three';

afterEach(() => vi.unstubAllGlobals());

it('suspends invisible scenes, recovers quality and disposes the active frame', () => {
  const canvas = new EventTarget();
  const doc = Object.assign(new EventTarget(), { hidden: false });
  const frames = new Map<number, FrameRequestCallback>();
  let id = 0, now = 0, ratio = 2;
  const step = (ms: number) => {
    now += ms;
    for (const [index, callback] of Array.from(frames)) { frames.delete(index); callback(now); }
  };
  let visibility: (visible: boolean) => void = () => {};
  const disconnect = vi.fn();
  vi.stubGlobal('document', doc);
  vi.stubGlobal('requestAnimationFrame', (cb: FrameRequestCallback) => { frames.set(++id, cb); return id; });
  vi.stubGlobal('cancelAnimationFrame', (index: number) => frames.delete(index));
  vi.stubGlobal('IntersectionObserver', class {
    constructor(cb: (events: {isIntersecting:boolean}[]) => void) {
      visibility = isIntersecting => cb([{isIntersecting}]);
    }
    observe() {}
    disconnect = disconnect;
  });
  const renderer = {domElement:canvas, getPixelRatio: () => ratio, setPixelRatio:(value:number) => { ratio=value; },
    info: {render:{}, memory:{}}} as unknown as WebGLRenderer;
  const draw = vi.fn();
  const stop = renderLoop(renderer, draw, 'algorithm', () => true);
  for (let i=0;i<90;i++) step(40);
  expect(ratio).toBe(1.75);
  for (let i=0;i<270;i++) step(17);
  expect(ratio).toBe(2);
  visibility(false);
  expect(frames.size).toBe(0);
  visibility(true);
  doc.hidden = true;
  doc.dispatchEvent(new Event('visibilitychange'));
  expect(frames.size).toBe(0);
  doc.hidden = false;
  doc.dispatchEvent(new Event('visibilitychange'));
  expect(frames.size).toBe(1);
  stop();
  expect(frames.size).toBe(0);
  expect(disconnect).toHaveBeenCalledOnce();
});

it('parks a static algorithm until explicitly woken and retains its pixel ratio', () => {
  vi.stubGlobal('document', Object.assign(new EventTarget(), { hidden: false }));
  const frames = new Map<number, FrameRequestCallback>();
  let id = 0;
  vi.stubGlobal('requestAnimationFrame', (cb: FrameRequestCallback) => {
    frames.set(++id, cb);
    return id;
  });
  vi.stubGlobal('cancelAnimationFrame', (index: number) => frames.delete(index));
  const tick = (time: number) => {
    for (const [i, cb] of Array.from(frames)) { frames.delete(i); cb(time); }
  };
  const renderer = { domElement: new EventTarget(), getPixelRatio: () => 2,
    setPixelRatio: vi.fn() } as unknown as WebGLRenderer;
  let moving = false;
  const draw = vi.fn();
  const stop = renderLoop(renderer, draw, 'algorithm', () => true,
    { needsFrame: () => moving, fixedResolution: true });
  tick(100);
  expect(frames.size).toBe(0);
  moving = true;
  stop.wake();
  stop.wake();
  for (let i = 0; i < 100; i++) tick(200 + 45 * i);
  expect(draw).toHaveBeenCalledTimes(100);
  expect(renderer.setPixelRatio).not.toHaveBeenCalled();
  moving = false;
  tick(5000);
  expect(frames.size).toBe(0);
  stop();
  stop.wake();
  expect(frames.size).toBe(0);
});
