export interface CachedPageBitmap {
  canvas: HTMLCanvasElement;
  cssWidth: number;
  cssHeight: number;
}

type Job = {
  controller: AbortController;
  users: number;
  promise: Promise<CachedPageBitmap>;
};

function release(bitmap: CachedPageBitmap) {
  // 让本轮同步完成的消费者先把位图复制到可见画布。
  setTimeout(() => { bitmap.canvas.width = bitmap.canvas.height = 0; }, 0);
}

export class PdfPageRenderCache {
  private pdfDoc: any;
  private maxEntries: number;
  private cache = new Map<string, CachedPageBitmap>();
  private inFlight = new Map<string, Job>();
  private prefetchController?: AbortController;
  private bytes = 0;
  private readonly budget: number;
  private active = 0;
  private waiting: Array<() => void> = [];
  private prefetchToken = 0;

  constructor(pdfDoc: any, maxEntries = 20) {
    this.pdfDoc = pdfDoc;
    this.maxEntries = maxEntries;
    const memory = typeof navigator === 'undefined' ? 4 :
      (navigator as Navigator & { deviceMemory?: number }).deviceMemory ?? 4;
    this.budget = (memory <= 2 ? 32 : memory <= 4 ? 64 : 128) * 1024 * 1024;
  }

  private quantizeWidth(targetWidth: number): number {
    return Math.max(192, Math.round(targetWidth / 16) * 16);
  }

  private key(pageNumber: number, targetWidth: number, dpr: number): string {
    return `${pageNumber}@${this.quantizeWidth(targetWidth)}@${dpr.toFixed(2)}`;
  }

  getSync(pageNumber: number, targetWidth: number, dpr: number): CachedPageBitmap | null {
    const k = this.key(pageNumber, targetWidth, dpr);
    const hit = this.cache.get(k);
    if (!hit) return null;
    this.cache.delete(k);
    this.cache.set(k, hit);
    return hit;
  }

  private async acquire(signal: AbortSignal, background: boolean) {
    signal.throwIfAborted();
    if (this.active < 2) { this.active++; return; }
    await new Promise<void>((resolve, reject) => {
      const start = () => {
        signal.removeEventListener('abort', cancel);
        resolve();
      };
      const cancel = () => {
        this.waiting = this.waiting.filter(fn => fn !== start);
        reject(signal.reason);
      };
      signal.addEventListener('abort', cancel, { once: true });
      if (background) this.waiting.push(start);
      else this.waiting.unshift(start);
    });
  }

  private async paint(k: string, number: number, width: number, dpr: number, signal: AbortSignal, background: boolean) {
    await this.acquire(signal, background);
    let page: any;
    let canvas: HTMLCanvasElement | undefined;
    try {
      signal.throwIfAborted();
      page = await this.pdfDoc.getPage(number);
      signal.throwIfAborted();
      const scale = Math.max(0.2, width / Math.max(1, page.getViewport({ scale: 1 }).width));
      const display = page.getViewport({ scale });
      const viewport = page.getViewport({ scale: scale * dpr });
      canvas = document.createElement('canvas');
      canvas.width = Math.max(1, Math.round(viewport.width));
      canvas.height = Math.max(1, Math.round(viewport.height));
      const ctx = canvas.getContext('2d');
      if (!ctx) throw new Error('Canvas 2D context unavailable');
      ctx.fillStyle = '#FFFFFF';
      ctx.fillRect(0, 0, canvas.width, canvas.height);
      const task = page.render({ canvasContext: ctx, viewport, canvas });
      const cancel = () => task.cancel();
      signal.addEventListener('abort', cancel, { once: true });
      try { await task.promise; } finally { signal.removeEventListener('abort', cancel); }
      signal.throwIfAborted();
      const entry = { canvas, cssWidth: Math.round(display.width), cssHeight: Math.round(display.height) };
      const size = canvas.width * canvas.height * 4;
      if (size > this.budget || this.maxEntries <= 0) {
        release(entry);
        return entry;
      }
      while (this.cache.size && (this.cache.size >= this.maxEntries || this.bytes + size > this.budget)) {
        const [key, old] = this.cache.entries().next().value!;
        this.cache.delete(key);
        this.bytes -= old.canvas.width * old.canvas.height * 4;
        release(old);
      }
      this.cache.set(k, entry);
      this.bytes += size;
      return entry;
    } catch (error) {
      if (canvas) canvas.width = canvas.height = 0;
      throw error;
    } finally {
      try { page?.cleanup(); } catch {}
      const next = this.waiting.shift();
      if (next) next();
      else this.active--;
    }
  }

  async renderPage(pageNumber: number, targetWidth: number, dpr: number, signal?: AbortSignal, background = false): Promise<CachedPageBitmap> {
    signal?.throwIfAborted();
    const hit = this.getSync(pageNumber, targetWidth, dpr);
    if (hit) return hit;
    const k = this.key(pageNumber, targetWidth, dpr);
    let job = this.inFlight.get(k);
    if (!job || job.controller.signal.aborted) {
      const controller = new AbortController();
      const promise = this.paint(k, pageNumber, this.quantizeWidth(targetWidth), dpr, controller.signal, background);
      job = { controller, users: 0, promise };
      this.inFlight.set(k, job);
    }
    const current = job;
    current.users++;
    const detach = () => { if (--current.users === 0) current.controller.abort(); };
    signal?.addEventListener('abort', detach, { once: true });
    try {
      const result = await current.promise;
      signal?.throwIfAborted();
      return result;
    } finally {
      signal?.removeEventListener('abort', detach);
      if (!signal?.aborted) current.users--;
      if (this.inFlight.get(k) === current) this.inFlight.delete(k);
    }
  }

  prefetch(pages: number[], targetWidth: number, dpr: number): void {
    this.prefetchController?.abort();
    const controller = new AbortController();
    this.prefetchController = controller;
    const numPages = this.pdfDoc?.numPages || 0;
    if (!numPages || targetWidth <= 120) return;

    const bucketWidth = this.quantizeWidth(targetWidth);
    const myToken = ++this.prefetchToken;
    const uniquePages = Array.from(
      new Set(pages.filter((p) => Number.isInteger(p) && p >= 1 && p <= numPages))
    );

    const runQueue = async () => {
      for (const pageNum of uniquePages) {
        if (document.hidden || this.prefetchToken !== myToken) return;
        if (this.getSync(pageNum, bucketWidth, dpr)) continue;
        try {
          await this.renderPage(pageNum, bucketWidth, dpr, controller.signal, true);
        } catch {
          // 后台预加载失败静默忽略，等待用户实际翻到再渲染
        }
        await new Promise((r) => setTimeout(r, 12));
      }
    };

    void runQueue();
  }

  clear(): void {
    this.prefetchToken++;
    this.prefetchController?.abort();
    this.inFlight.forEach(job => job.controller.abort());
    this.cache.forEach(release);
    this.bytes = 0;
    this.cache.clear();
    this.inFlight.clear();
  }
}
