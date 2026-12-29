import { withBudget } from '../../budget';
import { readAiInput } from '../../input';
import { NextRequest } from 'next/server';
import { getEffectiveVipLevel } from '../../../../_shared/lib/vip-tiers';
import { resolveDeepSeekApiKey } from './lib';
import { runAgentStream } from './agent-engine';

export const dynamic = 'force-dynamic';

const FASTAPI_URL = process.env.FASTAPI_AGENT_URL || 'http://127.0.0.1:8000';
const BACKEND_URL = process.env.BACKEND_INTERNAL_URL || 'http://127.0.0.1:8080';

let retryWorkerAt = 0;
const SSE_HEADERS = {
  'X-Accel-Buffering': 'no',
  'Content-Type': 'text/event-stream; charset=utf-8',
  'Cache-Control': 'no-cache, no-transform',
  Connection: 'keep-alive',
};

async function getAgentAccess(authHeader: string | null, signal: AbortSignal): Promise<'vip' | 'basic' | 'expired' | 'unavailable'> {
  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    return 'basic';
  }
  const ac = new AbortController();
  const timer = setTimeout(() => ac.abort(), 3000);
  try {
    const res = await fetch(`${BACKEND_URL}/api/user/profile`, {
      headers: { Authorization: authHeader },
      cache: 'no-store',
      signal: AbortSignal.any([signal, ac.signal]),
    });
    if (res.status === 401) return 'expired';
    if (!res.ok) return 'unavailable';
    const raw = await res.json().catch(() => null);
    const profile =
      raw && typeof raw === 'object' && raw.data && typeof raw.data === 'object'
        ? raw.data
        : raw;
    if (!profile || raw.success === false) return 'unavailable';
    return getEffectiveVipLevel(profile) >= 1 ? 'vip' : 'basic';
  } catch {
    return 'unavailable';
  } finally {
    clearTimeout(timer);
  }
}

export async function POST(req: NextRequest) {
  const body = await readAiInput(req, 'agent');
  if (body instanceof Response) return body;
  return withBudget(req, body, (signal, id) => respond(req, body, signal, id));
}

async function respond(req: NextRequest, body: Record<string, any>, signal: AbortSignal, requestId: string) {
  const wantsWebSearch = Boolean(body?.enableWebSearch) || body?.explicitAgent === 'search';

  const access = await getAgentAccess(req.headers.get('authorization'), signal);
  signal.throwIfAborted();
  const canSearch = access === 'vip';
  if (wantsWebSearch && !canSearch) {
    const [status, code, message] = access === 'unavailable'
      ? [503, 'PROFILE_UNAVAILABLE', '会员服务暂时不可用，请稍后重试'] as const
      : access === 'expired'
        ? [401, 'SESSION_EXPIRED', '登录已过期，请重新登录'] as const
        : [403, 'VIP_REQUIRED', 'AI 实时权威技术站点联网检索需要【体验 VIP】及以上会员权限'] as const;
    return Response.json({ success: false, code, message }, { status });
  }

  const token = process.env.AI_INTERNAL_TOKEN;
  const local = ['localhost', '127.0.0.1', '[::1]'].includes(new URL(FASTAPI_URL).hostname);
  // Without service credentials only basic requests may use the loopback worker.
  if (Date.now() >= retryWorkerAt && (token || (local && !canSearch))) {
    // 1. 优先转发给 Python FastAPI Agent 服务 (http://127.0.0.1:8000/api/ai/agent/stream)
    // 仅对连接建立阶段设置 4 秒超时，连接成功后清除定时器，避免长耗时 SSE 流在中途被掐断
    const connectController = new AbortController();
    const connectTimeout = setTimeout(() => connectController.abort(), 4000);
    try {
      const fastApiResp = await fetch(`${FASTAPI_URL}/api/ai/agent/stream`, {
        method: 'POST',
        redirect: 'error',
        headers: {
          'Content-Type': 'application/json',
          'X-Request-Id': requestId,
          'X-Agent-Access': canSearch ? 'vip' : 'basic',
          ...(token ? { 'X-Agent-Token': token } : {}),
        },
        body: JSON.stringify({
          message: body.message, history: body.history, pageContext: body.pageContext,
          currentPathname: body.currentPathname, enableWebSearch: body.enableWebSearch,
          explicitAgent: body.explicitAgent,
        }),
        signal: AbortSignal.any([signal, connectController.signal]),
      });
      retryWorkerAt = 0;
      if (fastApiResp.status >= 400 && fastApiResp.status < 500) {
        void fastApiResp.body?.cancel();
        return Response.json({ success: false, message: '智能体请求被拒绝' }, { status: fastApiResp.status,
          headers: { 'Retry-After': fastApiResp.headers.get('Retry-After') || '60' } });
      }
      if (fastApiResp.ok && fastApiResp.body) {
        return new Response(fastApiResp.body, { headers: { ...SSE_HEADERS, 'X-Agent-Engine': 'python' } });
      }
      void fastApiResp.body?.cancel();
      if (fastApiResp.status !== 503) return Response.json({ message: '智能体响应异常' }, { status: 502 });
      retryWorkerAt = Date.now() + 10000;
    } catch {
      signal.throwIfAborted();
      retryWorkerAt = Date.now() + 10000;
      if (connectController.signal.aborted) {
        return Response.json({ message: '智能体连接超时，请重试' }, { status: 504 });
      }
    } finally {
      clearTimeout(connectTimeout);
    }
  }

  // 2. 本地 Agent 引擎（与 Python 端行为同构，双链路冗余）
  const apiKey = resolveDeepSeekApiKey();
  const stream = runAgentStream(
    {
      canSearch,
      message: body.message || '',
      history: Array.isArray(body.history) ? body.history : [],
      pageContext: body.pageContext || '',
      currentPathname: body.currentPathname || '',
      enableWebSearch: !!body.enableWebSearch,
      explicitAgent: body.explicitAgent,
    },
    apiKey, signal, requestId
  );

  return new Response(stream, { headers: { ...SSE_HEADERS, 'X-Agent-Engine': 'typescript' } });
}
