'use client';

import React, { useState } from 'react';
import { Check, Copy } from 'lucide-react';

function extractCodeTextFromChildren(node: React.ReactNode): string {
  if (node == null || typeof node === 'boolean') return '';
  if (typeof node === 'string' || typeof node === 'number') return String(node);
  if (Array.isArray(node)) return node.map(extractCodeTextFromChildren).join('');
  if (typeof node === 'object' && 'props' in node && (node as { props?: { children?: React.ReactNode } }).props) {
    return extractCodeTextFromChildren((node as { props: { children?: React.ReactNode } }).props.children);
  }
  return '';
}

export default function AiCodeBlock({
  className,
  children,
}: {
  className?: string;
  children?: React.ReactNode;
}) {
  const [copied, setCopied] = useState(false);
  const match = /language-([a-zA-Z0-9_+#.-]+)/.exec(className || '');
  const rawCode = extractCodeTextFromChildren(children).replace(/\n$/, '');
  const isMultiline = Boolean(match) || rawCode.includes('\n');

  if (!isMultiline) {
    return (
      <code className="px-1.5 py-0.5 rounded-md bg-[#0F1D33]/[0.07] dark:bg-white/10 text-[#1B3B6F] dark:text-[#E8CA96] font-mono text-[0.86em] break-words">
        {children}
      </code>
    );
  }

  const langLabel = (match?.[1] || 'code').toUpperCase();
  const lineCount = rawCode ? rawCode.split('\n').length : 1;

  const handleCopyCode = async () => {
    try {
      await navigator.clipboard.writeText(rawCode);
      setCopied(true);
      setTimeout(() => setCopied(false), 1600);
    } catch {}
  };

  return (
    <div className="not-prose my-2.5 rounded-xl overflow-hidden border border-slate-200/90 dark:border-white/15 bg-[#0E1116] shadow-xs">
      <div className="h-8 px-3 bg-[#161B22] border-b border-white/10 flex items-center justify-between gap-2 select-none">
        <div className="flex items-center gap-2 min-w-0">
          <span className="px-1.5 py-0.5 rounded bg-white/10 text-[#E8CA96] font-mono text-[10px] font-semibold tracking-wider">
            {langLabel}
          </span>
          <span className="text-[10.5px] font-mono text-slate-400 tabular-nums">
            {lineCount} 行
          </span>
        </div>
        <button
          type="button"
          onClick={() => void handleCopyCode()}
          className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-[11px] font-medium text-slate-300 hover:text-white hover:bg-white/10 transition-colors"
        >
          {copied ? <Check className="w-3 h-3 text-emerald-400" /> : <Copy className="w-3 h-3" />}
          <span>{copied ? '已复制' : '复制'}</span>
        </button>
      </div>
      <pre className="m-0 px-3.5 py-3 overflow-x-auto text-xs font-mono text-[#E6EDF3] leading-relaxed">
        <code className={className}>{children}</code>
      </pre>
    </div>
  );
}
