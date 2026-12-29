import { randomUUID } from 'node:crypto';
import { clientAddress } from '@shared/lib/client-address';

const inflight = new Map<string, number>();
const gateway = process.env.BACKEND_INTERNAL_URL || 'http://127.0.0.1:8080';

export function reportUsage(id: string, usage?: {total_tokens?: number}) {
  if (process.env.AI_METRICS === '1' && Number.isSafeInteger(usage?.total_tokens)) {
    console.info('ai.usage', { id, tokens: usage?.total_tokens });
  }
}

export async function withBudget(req: Request, body: object,
  run: (signal: AbortSignal, id: string) => Promise<Response>) {
  const id = randomUUID();
  const start = Date.now();
  const address = clientAddress(req.headers);
  const token = process.env.AI_INTERNAL_TOKEN;
  const auth = req.headers.get('authorization');
  const bytes = Buffer.byteLength(JSON.stringify(body));
  const control = new AbortController();
  const signal = AbortSignal.any([req.signal, control.signal, AbortSignal.timeout(240000)]);
  const busy = () => Response.json({ message: 'AI 请求过于频繁，请稍后重试' },
    { status: 429, headers: { 'Retry-After': '60' } });
  async function budget(action: 'start' | 'release') {
    return fetch(gateway + '/api/ai/budget', {
      method: 'POST', cache: 'no-store', redirect: 'error', signal: AbortSignal.timeout(1800),
      headers: {
        'X-Agent-Token': token!, 'X-Agent-Client': address, 'X-Request-Id': id,
        'X-Budget-Action': action, 'X-Input-Bytes': String(bytes),
        ...(auth ? { Authorization: auth } : {}),
      },
    });
  }
  // Credentials stay in this process and are never logged or sent to Redis.
  const key = auth || address;
  if ((inflight.get(key) || 0) >= 4 || inflight.size >= 8192) return busy();
  inflight.set(key, (inflight.get(key) || 0) + 1);
  let engine: string | null = null;
  let leased = false, finished = false, firstByte = 0, outputBytes = 0;
  function finish(reason: string) {
    if (finished) return;
    finished = true;
    const left = (inflight.get(key) || 1) - 1;
    if (left) inflight.set(key, left); else inflight.delete(key);
    if (leased) void budget('release').catch(() => {});
    if (process.env.AI_METRICS === '1') console.info('ai.request', {
      id, engine, path: new URL(req.url).pathname, reason, durationMs: Date.now()-start,
      inputBytes: bytes, outputBytes, firstByteMs: firstByte || undefined, leased,
    });
  }
  try {
    if (token && process.env.AI_SHARED_BUDGET === '1') {
      const res = await budget('start').catch(() => null);
      if (res?.status === 429) { finish('limited'); return busy(); }
      leased = res?.status === 204;
      if (!leased && res && res.status < 500) {
        finish('budget-config');
        return Response.json({ message: '服务配置暂不可用' }, { status: 503 });
      }
    }
    signal.throwIfAborted();
    const response = await run(signal, id);
    engine = response.headers.get('X-Agent-Engine');
    response.headers.set('X-Request-Id', id);
    if (!response.body || !response.headers.get('content-type')?.includes('text/event-stream')) {
      finish(String(response.status));
      return response;
    }
    const reader = response.body.getReader();
    const encoder = new TextEncoder();
    let last = Date.now();
    let timer: ReturnType<typeof setInterval>;
    let abort: () => void;
    const cleanup = (reason: string) => {
      clearInterval(timer);
      signal.removeEventListener('abort', abort);
      finish(reason);
    };
    const stream = new ReadableStream<Uint8Array>({
      start(controller) {
        abort = () => {
          cleanup(req.signal.aborted ? 'cancel' : 'timeout');
          void reader.cancel().catch(() => {});
          controller.error(signal.reason);
        };
        timer = setInterval(() => {
          if (Date.now() - last > 60000) control.abort();
          else if ((controller.desiredSize ?? 0) > 0) controller.enqueue(encoder.encode(': heartbeat\n\n'));
        }, 10000);
        signal.addEventListener('abort', abort, { once: true });
        if (signal.aborted) abort();
      },
      async pull(controller) {
        try {
          const chunk = await reader.read();
          if (finished) return;
          if (chunk.done) { cleanup('done'); controller.close(); return; }
          last = Date.now();
          firstByte ||= last-start;
          outputBytes += chunk.value.byteLength;
          controller.enqueue(chunk.value);
        } catch (err) {
          if (!finished) { cleanup('error'); control.abort(); controller.error(err); }
        }
      },
      cancel() {
        cleanup('cancel');
        control.abort();
        return reader.cancel().catch(() => {});
      },
    });
    return new Response(stream, { headers: response.headers, status: response.status });
  } catch (err) {
    finish(signal.aborted ? 'cancel' : 'error');
    throw err;
  }
}
