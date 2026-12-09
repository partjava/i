'use client';

import React from 'react';
import { Sparkles, Send } from 'lucide-react';
import ReactMarkdown from 'react-markdown';
import remarkGfm from 'remark-gfm';
import remarkMath from 'remark-math';
import rehypeHighlight from 'rehype-highlight';
import rehypeKatex from 'rehype-katex';
import { useAutoScroll } from '@shared/hooks/useAutoScroll';

interface AiMessage { sender: 'user' | 'ai'; text: string; }

interface AiTutorPanelProps {
  messages: AiMessage[];
  loading: boolean;
  inputValue: string;
  onInputChange: (val: string) => void;
  onSend: () => void;
  className?: string;
}

export function AiTutorPanel({ messages, loading, inputValue, onInputChange, onSend, className = '' }: AiTutorPanelProps) {
  const { scrollRef, onScroll, scrollToBottom } = useAutoScroll([messages, loading]);
  const lastMsg = messages[messages.length - 1];
  const isWaitingFirstToken = loading && !(lastMsg?.sender === 'ai' && lastMsg.text);

  const sendWithScroll = () => {
    scrollToBottom(true);
    onSend();
  };

  return (
    <div className={`w-full lg:w-[28%] flex-1 lg:flex-none min-h-0 lg:border-l border-slate-900 bg-slate-950/50 backdrop-blur-md flex flex-col overflow-hidden text-slate-300 ${className}`}>
      {/* Header */}
      <div className="h-12 border-b border-slate-900 bg-slate-950/80 px-4 flex items-center gap-2 shrink-0">
        <div className="w-2.5 h-2.5 rounded-full bg-cyan-400 animate-ping" />
        <Sparkles className="w-4 h-4 text-cyan-400" />
        <span className="text-xs font-bold tracking-wider text-slate-300">星际 AI 辅导助理</span>
      </div>

      {/* Messages */}
      <div
        ref={scrollRef}
        onScroll={onScroll}
        className="min-w-0 flex-1 p-4 overflow-x-hidden overflow-y-auto space-y-4 scrollbar-thin"
      >
        {messages.map((msg, idx) => (
          <div key={idx} className={`flex flex-col gap-1 max-w-[88%] ${msg.sender === 'user' ? 'ml-auto items-end' : 'mr-auto items-start'}`}>
            <span className="text-[10px] text-slate-500 font-mono">{msg.sender === 'user' ? 'YOU' : 'AI_ASSISTANT'}</span>
            <div className={`min-w-0 max-w-full [overflow-wrap:anywhere] p-3 rounded-2xl text-xs leading-relaxed ${msg.sender === 'user' ? 'bg-indigo-600 text-white rounded-tr-none' : 'w-full bg-slate-900 border border-slate-800 text-slate-300 rounded-tl-none'}`}>
              {msg.sender === 'user' ? msg.text : (
                <div className="prose prose-invert max-w-none prose-pre:whitespace-pre-wrap [&_.katex-display]:overflow-x-auto [&_.katex]:whitespace-normal [&_.katex_.base]:whitespace-nowrap">
                  <ReactMarkdown remarkPlugins={[remarkGfm, remarkMath]} rehypePlugins={[rehypeHighlight, rehypeKatex]}>
                    {msg.text || (loading && idx === messages.length - 1 ? '正在思考中...' : '')}
                  </ReactMarkdown>
                </div>
              )}
            </div>
          </div>
        ))}
        {isWaitingFirstToken && (
          <div className="flex items-center gap-2 text-xs text-cyan-400 italic">
            <Sparkles className="w-3.5 h-3.5 animate-spin" /> AI 正在分析特征并生成建议...
          </div>
        )}
      </div>

      {/* Input */}
      <div className="p-3 border-t border-slate-900 bg-slate-950 shrink-0">
        <div className="flex gap-2 bg-slate-900/60 border border-slate-850 rounded-xl p-2 items-center">
          <input
            type="text" value={inputValue} onChange={(e) => onInputChange(e.target.value)}
            onKeyDown={(e) => { if (e.key === 'Enter' && !e.nativeEvent.isComposing && !loading) { e.preventDefault(); sendWithScroll(); } }}
            placeholder="问当前题目、代码或运行报错…" disabled={loading}
            className="flex-1 bg-transparent border-none text-xs text-slate-200 placeholder-slate-600 focus:outline-none"
          />
          <button onClick={sendWithScroll} disabled={!inputValue.trim() || loading}
            className="p-1.5 rounded-lg bg-indigo-600 hover:bg-indigo-700 disabled:bg-slate-800 text-white transition shrink-0">
            <Send className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>
    </div>
  );
}
