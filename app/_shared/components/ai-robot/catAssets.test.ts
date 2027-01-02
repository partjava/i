import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { loadCat, preloadCat } from './catAssets';

function body() {
  const data = new Uint8Array(20);
  data.set([103,108,84,70,2,0,0,0,20,0,0,0]);
  return new Response(new ReadableStream({
    start(c) { c.enqueue(data.slice(0, 3)); c.enqueue(data.slice(3)); c.close(); },
  }));
}
const parse = async () => ({meshList:[],positions:new Float32Array(),normals:new Float32Array()});
beforeEach(() => {
  vi.useFakeTimers();
  vi.stubGlobal('window', globalThis);
});
afterEach(async () => {
  await vi.runAllTimersAsync();
  vi.useRealTimers();
  vi.unstubAllGlobals();
});

it('shares preloads, reuses prepared data and expires it after the last release', async () => {
  const fetch = vi.fn(async () => body());
  vi.stubGlobal('fetch',fetch);
  const prepare = vi.fn(parse);
  const release = preloadCat();
  const a = loadCat('standing',prepare);
  release();
  await a.ready;
  a.release();
  const b = loadCat('standing',prepare);
  await b.ready;
  expect(prepare).toHaveBeenCalledTimes(1);
  expect(fetch).toHaveBeenCalledTimes(1);
  b.release();
  await vi.advanceTimersByTimeAsync(90001);
  const c = loadCat('standing',prepare);
  await c.ready;
  expect(fetch).toHaveBeenCalledTimes(2);
  c.release();
});
it('rejects truncated bytes, retrying only once without caching the failure', async () => {
  const fetch = vi.fn(async () => new Response(new Uint8Array(4)));
  vi.stubGlobal('fetch',fetch);
  const a = loadCat('crouching', parse);
  await expect(a.ready).rejects.toThrow('Incomplete GLB');
  expect(fetch).toHaveBeenCalledTimes(2);
  a.release();
  fetch.mockResolvedValueOnce(body());
  const b = loadCat('crouching', parse);
  await b.ready;
  b.release();
});
function stalled(_:string, {signal}:RequestInit) {
  return new Promise<Response>((_,reject) => signal?.addEventListener('abort',()=>reject(new Error('aborted'))));
}
it('retries a stalled request with cache reload',async () => {
  const fetch = vi.fn(stalled).mockImplementationOnce(stalled).mockResolvedValueOnce(body());
  vi.stubGlobal('fetch',fetch);
  const a = loadCat('standing',parse);
  await vi.advanceTimersByTimeAsync(7100);
  await a.ready;
  expect(fetch.mock.calls[1][1].cache).toBe('reload');
  a.release();
});
it('cancels unfinished work on close without retrying',async () => {
  const fetch = vi.fn(stalled);
  vi.stubGlobal('fetch',fetch);
  const a = loadCat('standing',parse);
  a.release();
  await expect(a.ready).rejects.toThrow('aborted');
  expect(fetch).toHaveBeenCalledTimes(1);
});
