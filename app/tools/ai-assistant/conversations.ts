export interface ConversationSummary {
  id: number;
  title: string;
  updatedAt?: string;
}

interface CodeArtifact {
  lang: string;
  code: string;
  index: number;
}

export function extractCodeBlocks(markdown: string): CodeArtifact[] {
  const blocks: CodeArtifact[] = [];
  const regex = /```([a-zA-Z0-9_+#.-]*)\n([\s\S]*?)```/g;
  let match: RegExpExecArray | null;
  let idx = 0;
  while ((match = regex.exec(markdown)) !== null) {
    const code = (match[2] || '').trimEnd();
    if (code) {
      blocks.push({
        lang: (match[1] || 'text').trim() || 'text',
        code,
        index: idx++,
      });
    }
  }
  return blocks;
}

export function formatRelativeTime(iso?: string): string {
  if (!iso) return '';
  const ts = new Date(iso).getTime();
  if (Number.isNaN(ts)) return '';
  const diffMin = Math.floor((Date.now() - ts) / 60000);
  if (diffMin < 1) return '刚刚';
  if (diffMin < 60) return `${diffMin} 分钟前`;
  const diffHr = Math.floor(diffMin / 60);
  if (diffHr < 24) return `${diffHr} 小时前`;
  const d = new Date(ts);
  const mm = String(d.getMonth() + 1).padStart(2, '0');
  const dd = String(d.getDate()).padStart(2, '0');
  const hh = String(d.getHours()).padStart(2, '0');
  const mi = String(d.getMinutes()).padStart(2, '0');
  return `${mm}-${dd} ${hh}:${mi}`;
}

export function groupConversationsByDate(
  list: ConversationSummary[]
): Array<{ label: string; items: ConversationSummary[] }> {
  const startOfToday = new Date();
  startOfToday.setHours(0, 0, 0, 0);
  const todayMs = startOfToday.getTime();
  const weekMs = todayMs - 6 * 86400 * 1000;

  const buckets: Record<string, ConversationSummary[]> = {
    今天: [],
    '近 7 天': [],
    更早: [],
  };
  list.forEach((conv) => {
    const ts = conv.updatedAt ? new Date(conv.updatedAt).getTime() : NaN;
    if (Number.isNaN(ts) || ts >= todayMs) {
      buckets['今天'].push(conv);
    } else if (ts >= weekMs) {
      buckets['近 7 天'].push(conv);
    } else {
      buckets['更早'].push(conv);
    }
  });

  return Object.entries(buckets)
    .filter(([, items]) => items.length > 0)
    .map(([label, items]) => ({ label, items }));
}
