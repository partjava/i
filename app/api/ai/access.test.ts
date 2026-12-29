import { afterEach, expect, it, vi } from 'vitest';
import { NextRequest } from 'next/server';
import { POST } from './agent/stream/route';
import { executeTool, type ToolCtx } from './agent/stream/lib';
import { readAiInput } from './input';
import { middleware } from '../../../middleware';

afterEach(() => { vi.unstubAllGlobals(); vi.unstubAllEnvs(); });

function request(body: unknown, auth = true) {
  return new NextRequest('http://localhost/api/ai/agent/stream', {
    method: 'POST', headers: auth ? { Authorization: 'Bearer mock' } : {},
    body: JSON.stringify(body),
  });
}

it.each([1, 2, 3])('allows verified tier %i and forwards only server authorization', async vipLevel => {
  vi.stubEnv('AI_INTERNAL_TOKEN', 'test-only');
  const fetcher = vi.fn().mockResolvedValueOnce(Response.json({ data: { vip: true, vipLevel } }))
    .mockResolvedValueOnce(new Response('stream'));
  vi.stubGlobal('fetch', fetcher);
  const response = await POST(request({ message: 'test', enableWebSearch: true }));
  expect(response.status).toBe(200);
  await response.text();
  expect(fetcher.mock.calls[1][1].headers).toMatchObject({ 'X-Agent-Access': 'vip', 'X-Agent-Token': 'test-only' });
});

it.each([[{ vip: false }, 200, 403], [{ vip: true, vipLevel: 3, vipExpireTime: '2020-01-01' }, 200, 403],
  [{}, 401, 401], [{}, 503, 503]] as const)('denies unauthorized search %j', async (profile, status, expected) => {
  const fetcher = vi.fn().mockResolvedValue(Response.json(profile, { status }));
  vi.stubGlobal('fetch', fetcher);
  expect((await POST(request({ message: 'test', explicitAgent: 'search', canSearch: true }))).status).toBe(expected);
  expect(fetcher).toHaveBeenCalledTimes(1);
});

it('keeps guest chat and blocks guest search even when requested by a tool', async () => {
  const fetcher = vi.fn().mockResolvedValue(new Response('stream'));
  vi.stubGlobal('fetch', fetcher);
  const response = await POST(request({ message: 'test', canSearch: true }, false));
  expect(response.status).toBe(200);
  await response.text();
  expect(fetcher.mock.calls[0][1].headers['X-Agent-Access']).toBe('basic');
  expect((await POST(request({ message: 'test', enableWebSearch: true }, false))).status).toBe(403);
  expect(await executeTool('web_search', { query: 'test' }, {} as ToolCtx)).toMatchObject({ ok: false });
  expect(fetcher).toHaveBeenCalledTimes(1);
});

it('rejects invalid roles, oversized history, streamed bodies and malformed flags', async () => {
  for (const [body, status] of [
    [{ enableWebSearch: 'false' }, 400], [{ history: [{ role: 'system', content: 'test' }] }, 400],
    [{ history: [{ role: 'user', content: 'a'.repeat(96001) }] }, 413],
    [{ message: '学'.repeat(180000) }, 413],
  ] as const) {
    expect((await readAiInput(request({ message: 'test', ...body }), 'agent')).status).toBe(status);
  }
});

it.each(['code-patch', 'note-insights'])('limits %s independently and resets after a minute', async path => {
  vi.useFakeTimers();
  try {
    const req = new NextRequest('http://localhost/api/ai/' + path);
    for (let i = 0; i < 30; i++) expect((await middleware(req)).status).toBe(200);
    expect((await middleware(req)).status).toBe(429);
    vi.advanceTimersByTime(60000);
    expect((await middleware(req)).status).toBe(200);
  } finally { vi.useRealTimers(); }
});

it.each(['ADMIN', 'OWNER'])('retains the %s override', async role => {
  vi.stubEnv('AI_INTERNAL_TOKEN', 'test-only');
  const fetcher = vi.fn().mockResolvedValueOnce(Response.json({ role }))
    .mockResolvedValueOnce(new Response('stream'));
  vi.stubGlobal('fetch', fetcher);
  const response = await POST(request({ message: 'test', explicitAgent: 'search' }));
  expect(response.status).toBe(200);
  await response.text();
});

it('keeps basic chat when profiles are offline and does not replay a worker denial', async () => {
  vi.stubEnv('AI_INTERNAL_TOKEN', 'test-only');
  const fetcher = vi.fn().mockRejectedValueOnce(new Error('offline'))
    .mockResolvedValueOnce(new Response(null, { status: 429 }));
  vi.stubGlobal('fetch', fetcher);
  expect((await POST(request({ message: 'test', canSearch: true }))).status).toBe(429);
  expect(fetcher.mock.calls[1][1].headers['X-Agent-Access']).toBe('basic');
  expect(JSON.parse(fetcher.mock.calls[1][1].body)).not.toHaveProperty('canSearch');
  expect(fetcher).toHaveBeenCalledTimes(2);
});
