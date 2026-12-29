import { afterEach, expect, it, vi } from 'vitest';
import { execFileSync } from 'node:child_process';
import { createRequire } from 'node:module';
import { ragSearch } from './agent/stream/lib';
import { withBudget } from './budget';
import { clientAddress } from '@shared/lib/client-address';
import { streamSsePost } from '@shared/lib/ai-sse-client';

afterEach(() => { vi.unstubAllGlobals(); vi.unstubAllEnvs(); });

it('matches Python top results on the shared course index', () => {
  const queries = ['Java 虚拟线程','垃圾回收','Transformer 注意力机制','SQL 索引','Python 装饰器'];
  const py = [
    'import sys, json, types, pathlib',
    "sys.path.insert(0,'partjava-ai')",
    "sys.modules['config']=types.SimpleNamespace(settings=types.SimpleNamespace(NAVIGATION_TS_PATH=pathlib.Path('app/_shared/data/navigation.ts')))",
    'from agents.rag_index import rag_index',
    "print(json.dumps([[hit['href'] for hit in rag_index.search(q)] for q in json.load(sys.stdin)]))",
  ].join('\n');
  const result = execFileSync('python3', ['-Bu', '-c', py], {
    input: JSON.stringify(queries), encoding: 'utf8', env: { ...process.env, PYTHONUTF8: '1' },
  });
  expect(queries.map(q => ragSearch(q).map(hit => hit.href))).toEqual(JSON.parse(result));
});

it('honors the trusted proxy chain', () => {
  const headers = new Headers({'x-forwarded-for':'203.0.113.8, 192.0.2.3'});
  vi.stubEnv('TRUSTED_PROXY_HOPS', '1');
  expect(clientAddress(headers)).toBe('192.0.2.3');
  vi.stubEnv('TRUSTED_PROXY_HOPS', '0');
  expect(clientAddress(headers, '127.0.0.1')).toBe('127.0.0.1');
});

it('limits the home rewrite to the challenge domains before filesystem routing', async () => {
  const config = createRequire(import.meta.url)('../../../next.config.js');
  const { beforeFiles, afterFiles } = await config.rewrites();
  const host = new RegExp('^' + beforeFiles[0].has[0].value + '$');
  expect(['pyigpt.com','www.pyigpt.com','partjava.com','pyigpt.com.example'].map(h => host.test(h)))
    .toEqual([true,true,false,false]);
  expect(beforeFiles[0]).toMatchObject({ source: '/', destination: '/challenges' });
  expect(afterFiles[0].source).toBe('/api/:path*');
});

it('releases a shared lease once and cancels upstream when the user stops', async () => {
  vi.stubEnv('AI_INTERNAL_TOKEN', 'test');
  vi.stubEnv('AI_SHARED_BUDGET', '1');
  const fetcher = vi.fn(async () => new Response(null, {status:204}));
  vi.stubGlobal('fetch', fetcher);
  const cancel = vi.fn();
  const response = await withBudget(new Request('http://localhost/test'), {}, async () =>
    new Response(new ReadableStream({cancel}), { headers: {'content-type':'text/event-stream'} }));
  await response.body!.cancel();
  expect(cancel).toHaveBeenCalledOnce();
  expect(fetcher).toHaveBeenCalledTimes(2);
});

it('keeps partial tokens without a successful completion after interruption', async () => {
  const token = vi.fn(), done = vi.fn(), error = vi.fn();
  vi.stubGlobal('fetch', async () => new Response('event: token\ndata: {"text":"abc"}\n\nevent: done\ndata: {"ok":false}\n\n',
    { headers: {'Content-Type':'text/event-stream'} }));
  await streamSsePost('/test', {}, {}, undefined, {onDone:done,onToken:token,onError:error});
  expect(token).toHaveBeenCalledWith('abc');
  expect(done).not.toHaveBeenCalled();
  expect(error).toHaveBeenCalledOnce();
});

it('limits concurrent streams and immediately admits after cancellation', async () => {
  const start = () => withBudget(new Request('http://localhost/test', {
    headers: { Authorization: 'Bearer concurrency-fixture' },
  }), {}, async () => new Response(new ReadableStream(), {headers: {'content-type':'text/event-stream'}}));
  const streams = await Promise.all([start(),start(),start(),start()]);
  try {
    expect((await start()).status).toBe(429);
    await streams.pop()!.body!.cancel();
    streams.push(await start());
    expect(streams[3].status).toBe(200);
  } finally { await Promise.all(streams.map(s => s.body!.cancel())); }
});
