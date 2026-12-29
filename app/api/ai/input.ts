// Bound the stream before parsing, including requests without Content-Length.
const MAX_BYTES = 512 * 1024;
const limits = {
  agent: { message: 64000, pageContext: 64000, currentPathname: 4096, explicitAgent: 64 },
  patch: { code: 128000, language: 64, errorOutput: 64000, problemTitle: 4096, solutionCode: 64000 },
  note: { title: 4096, content: 128000, category: 1024, technology: 1024 },
};

export async function readAiInput(req: Request, kind: keyof typeof limits) {
  const reject = (status: number) => Response.json({
    success: false, message: status === 413 ? '内容过长，请缩短后重试' : '请求格式有误',
  }, { status });
  if (Number(req.headers.get('content-length')) > MAX_BYTES) return reject(413);
  if (!req.body) return reject(400);
  const reader = req.body.getReader();
  const decoder = new TextDecoder('utf-8', { fatal: true });
  let bytes = 0;
  let text = '';
  try {
    while (true) {
      const { done, value } = await reader.read();
      if (done) break;
      bytes += value.byteLength;
      if (bytes > MAX_BYTES) {
        void reader.cancel().catch(() => {});
        return reject(413);
      }
      text += decoder.decode(value, { stream: true });
    }
    const body = JSON.parse(text + decoder.decode()) as Record<string, any>;
    if (!body || typeof body !== 'object' || Array.isArray(body)) return reject(400);
    for (const [key, max] of Object.entries(limits[kind])) {
      const value = body[key];
      if (value == null) { delete body[key]; continue; }
      if (typeof value !== 'string') return reject(400);
      if (value.length > max) return reject(413);
    }
    if (kind === 'agent') {
      if (!body.message?.trim() ||
          (body.enableWebSearch !== undefined && typeof body.enableWebSearch !== 'boolean')) return reject(400);
      const history = body.history ?? [];
      if (!Array.isArray(history)) return reject(400);
      if (history.length > 64) return reject(413);
      if (history.some(h => !h || typeof h.content !== 'string' ||
          !['user', 'assistant', 'ai'].includes(h.role))) return reject(400);
      body.history = history.filter(h => h.content.trim()).slice(-12);
      if (body.history.reduce((n: number, h: {content: string}) => n + h.content.length, 0) > 96000) return reject(413);
    }
    if (kind === 'note' && body.tags != null) {
      if (!Array.isArray(body.tags) || body.tags.some(t => typeof t !== 'string')) return reject(400);
      if (body.tags.length > 128 || body.tags.some((t: string) => t.length > 256)) return reject(413);
    }
    return body;
  } catch {
    return reject(400);
  } finally {
    reader.releaseLock();
  }
}
