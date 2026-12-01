export interface SseStreamCallbacks {
  onToken?: (text: string) => void;
  onDone?: (payload: { reply?: string; conversationId?: number }) => void;
  onError?: (message: string) => void;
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
): Promise<void> {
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

  const dispatchEvent = (rawBlock: string) => {
    const lines = rawBlock.split(/\r?\n/);
    let eventName = 'message';
    const dataLines: string[] = [];

    for (const line of lines) {
      if (line.startsWith('event:')) {
        eventName = line.slice(6).trim();
      } else if (line.startsWith('data:')) {
        dataLines.push(line.slice(5).trim());
      }
    }

    if (dataLines.length === 0) return;
    const rawData = dataLines.join('\n');

    let parsed: any = rawData;
    try {
      parsed = JSON.parse(rawData);
    } catch {
      // Keep plain text payload if non-JSON
    }

    if (eventName === 'token') {
      const chunk = typeof parsed === 'object' && parsed !== null ? String(parsed.text ?? '') : String(parsed);
      if (chunk) callbacks.onToken?.(chunk);
    } else if (eventName === 'done') {
      callbacks.onDone?.(typeof parsed === 'object' && parsed !== null ? parsed : { reply: String(parsed) });
    } else if (eventName === 'error') {
      const msg = typeof parsed === 'object' && parsed !== null ? String(parsed.message ?? 'AI 服务暂不可用') : String(parsed);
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
}
