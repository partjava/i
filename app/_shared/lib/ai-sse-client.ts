export interface SseStreamCallbacks {
  onToken?: (text: string) => void;
  onDone?: (payload: { reply?: string; conversationId?: number }) => void;
  onError?: (message: string) => void;
  onEvent?: (eventName: string, data: Record<string, unknown> | null) => void;
}

export interface SseStreamResult {
  receivedDone: boolean;
  receivedError: boolean;
}

/**
 * Stream SSE events (`token`, `done`, `error`) from a POST endpoint using ReadableStream.
 */
export async function streamSsePost(
  url: string,
  body: unknown,
  headers: Record<string, string>,
  signal: AbortSignal | undefined,
  callbacks: SseStreamCallbacks
): Promise<SseStreamResult> {
  const response = await fetch(url, {
    method: 'POST',
    signal,
    headers: {
      'Content-Type': 'application/json',
      Accept: 'text/event-stream',
      ...headers,
    },
    body: JSON.stringify(body),
  });

  if (!response.ok || !response.body) {
    throw new Error(`流式请求失败 (${response.status})`);
  }

  const reader = response.body.getReader();
  const decoder = new TextDecoder('utf-8');
  let buffer = '';
  let receivedDone = false;
  let receivedError = false;

  const dispatchEvent = (rawBlock: string) => {
    const lines = rawBlock.split(/\r?\n/);
    let eventName = 'message';
    const dataLines: string[] = [];

    for (const line of lines) {
      if (line.startsWith('event:')) {
        eventName = line.slice(6).trim();
      } else if (line.startsWith('data:')) {
        // SSE spec: strip at most one leading space after "data:" without trimming payload spaces
        dataLines.push(line.startsWith('data: ') ? line.slice(6) : line.slice(5));
      }
    }

    if (dataLines.length === 0) return;
    const rawData = dataLines.join('\n');

    let parsed: unknown = rawData;
    try {
      parsed = JSON.parse(rawData.trim());
    } catch {
      // Keep plain text payload if non-JSON
    }

    const obj = typeof parsed === 'object' && parsed !== null ? (parsed as Record<string, unknown>) : null;
    callbacks.onEvent?.(eventName, obj);

    if (eventName === 'token') {
      const chunk = obj ? String(obj.text ?? '') : String(parsed);
      if (chunk) callbacks.onToken?.(chunk);
    } else if (eventName === 'done') {
      if (obj?.ok === false) {
        receivedError = true;
        callbacks.onError?.('连接中断，已保留已接收内容');
        return;
      }
      receivedDone = true;
      callbacks.onDone?.(
        obj
          ? {
              reply: typeof obj.reply === 'string' ? obj.reply : undefined,
              conversationId: typeof obj.conversationId === 'number' ? obj.conversationId : undefined,
            }
          : { reply: String(parsed) }
      );
    } else if (eventName === 'error') {
      receivedError = true;
      const msg = obj ? String(obj.message ?? 'AI 服务暂不可用') : String(parsed);
      callbacks.onError?.(msg);
    }
  };

  while (true) {
    const { done, value } = await reader.read();
    if (value) {
      buffer += decoder.decode(value, { stream: true });
      let sepIndex = buffer.indexOf('\n\n');
      let crlfIndex = buffer.indexOf('\r\n\r\n');
      while (sepIndex !== -1 || crlfIndex !== -1) {
        const useCrlf = crlfIndex !== -1 && (sepIndex === -1 || crlfIndex < sepIndex);
        const idx = useCrlf ? crlfIndex : sepIndex;
        const step = useCrlf ? 4 : 2;
        const block = buffer.slice(0, idx);
        buffer = buffer.slice(idx + step);
        if (block.trim()) dispatchEvent(block);
        sepIndex = buffer.indexOf('\n\n');
        crlfIndex = buffer.indexOf('\r\n\r\n');
      }
    }
    if (done) {
      buffer += decoder.decode();
      if (buffer.trim()) dispatchEvent(buffer);
      break;
    }
  }

  return { receivedDone, receivedError };
}
