import type { normalizeAndExtractGeometry } from '../cat/catShaderAndRig';

type Pose = 'standing' | 'crouching';
type Prepared = ReturnType<typeof normalizeAndExtractGeometry>;
type Progress = (percent: number) => void;

// Cache only immutable CPU data for the two bundled assets, never user models or WebGL state.
interface Asset {
  users: number;
  owner: AbortController;
  progress: Set<Progress>;
  bytes?: Promise<ArrayBuffer>;
  prepared?: Promise<Prepared>;
  complete?: boolean;
  expire?: number;
}
const assets = new Map<Pose, Asset>();

async function download(pose: Pose, entry: Asset): Promise<ArrayBuffer> {
  const owner = entry.owner.signal;
  for (let attempt = 0; ; attempt++) {
    owner.throwIfAborted();
    const request = new AbortController();
    const cancel = () => request.abort();
    owner.addEventListener('abort', cancel, { once: true });
    // Time spent compiling WebGL programs cannot service the stream reader.
    // Count only responsive ticks so a long task does not restart a healthy transfer.
    let idle = 0, elapsed = 0, previousTick = performance.now();
    const watchdog = window.setInterval(() => {
      const now = performance.now();
      const active = Math.min(500, now - previousTick);
      previousTick = now;
      idle += active;
      elapsed += active;
      if (idle >= 7000 || elapsed >= 30000) cancel();
    }, 500);
    try {
      const response = await fetch('/models/cat-' + pose + '.glb', {
        signal: request.signal, cache: attempt ? 'reload' : 'default',
        priority: pose === 'standing' ? 'high' : 'auto',
      });
      if (!response.ok || !response.body) throw new Error('Model unavailable');
      const reader = response.body.getReader();
      const header = new Uint8Array(12);
      let output: Uint8Array | undefined;
      let loaded = 0, previous = -1;
      for (;;) {
        const {value, done} = await reader.read();
        if (done) break;
        idle = 0;
        if (!output) {
          const count = Math.min(value.length, 12 - loaded);
          header.set(value.subarray(0, count), loaded);
          if (loaded + count < 12) { loaded += count; continue; }
          const view = new DataView(header.buffer);
          const length = view.getUint32(8, true);
          if (view.getUint32(0, true) !== 0x46546c67 || view.getUint32(4, true) !== 2 ||
              length < 20 || length > 32 * 1024 * 1024) throw new Error('Invalid GLB');
          output = new Uint8Array(length);
          output.set(header);
        }
        output.set(value, loaded);
        loaded += value.length;
        const percent = Math.floor(88 * loaded / output.length);
        if (percent !== previous) {
          previous = percent;
          entry.progress.forEach(fn => fn(percent));
        }
      }
      if (!output || loaded !== output.length) throw new Error('Incomplete GLB');
      return output.buffer as ArrayBuffer;
    } catch (error) {
      cancel();
      if (owner.aborted || attempt > 0) throw error;
    } finally {
      owner.removeEventListener('abort', cancel);
      window.clearInterval(watchdog);
    }
  }
}

function acquire(pose: Pose, report?: Progress) {
  let asset = assets.get(pose);
  if (!asset) {
    asset = {users:0, owner:new AbortController(), progress:new Set()};
    assets.set(pose, asset);
    asset.bytes = download(pose, asset);
    // Preloading may finish before the dynamically imported stage mounts.
    void asset.bytes.catch(() => {
      if (assets.get(pose) === asset) assets.delete(pose);
    });
  }
  const entry = asset;
  entry.users++;
  window.clearTimeout(entry.expire);
  if (report) entry.progress.add(report);
  return {
    prepare(parse: (bytes:ArrayBuffer) => Promise<Prepared>) {
      if (!entry.prepared) {
        entry.prepared = entry.bytes!.then(bytes => {
          entry.owner.signal.throwIfAborted();
          return parse(bytes);
        }).then(result => {
          entry.complete = true;
          return result;
        }).catch(error => {
          if (assets.get(pose) === entry) assets.delete(pose);
          throw error;
        });
        entry.bytes = undefined;
      }
      return entry.prepared;
    },
    release() {
      if (report) entry.progress.delete(report);
      if (--entry.users) return;
      const remove = () => {
        if (entry.users) return;
        entry.owner.abort();
        if (assets.get(pose) === entry) assets.delete(pose);
      };
      if (entry.complete) {
        entry.expire = window.setTimeout(remove, 90000);
      } else queueMicrotask(remove);
    },
  };
}

export function preloadCat() {
  return acquire('standing').release;
}

export function loadCat(pose:Pose, parse:(bytes:ArrayBuffer)=>Promise<Prepared>, report?:Progress) {
  const asset = acquire(pose, report);
  return {ready: asset.prepare(parse), release: asset.release};
}
