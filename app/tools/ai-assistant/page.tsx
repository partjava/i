'use client';

import React, { useState, useEffect, useRef, useCallback } from 'react';
import { useAuth } from '@shared/hooks/useAuth';
import { getAuthHeaders } from '@shared/lib/auth-client';
import { streamSsePost } from '@shared/lib/ai-sse-client';
import ReactMarkdown from 'react-markdown';
import remarkGfm from 'remark-gfm';
import rehypeHighlight from 'rehype-highlight';
import {
  Bot,
  Send,
  Plus,
  Trash2,
  Copy,
  Check,
  History,
  X,
  MessageSquare,
  Sparkles,
  User as UserIcon,
  Pencil,
} from 'lucide-react';
import { message as antdMessage } from 'antd';

interface ChatMsg {
  id: string;
  role: 'user' | 'assistant';
  content: string;
  createdAt?: string;
}

interface ConversationSummary {
  id: number;
  title: string;
  updatedAt?: string;
}

const GUEST_STORAGE_KEY = 'hewei_ai_assistant_guest_v1';
const WELCOME_CONTENT =
  '你好！我是 **禾硙（Unolgy）AI 编程助手**。\n\n你可以向我提问算法推导、代码调试、架构设计或课程知识点；当前对话会自动保留上下文记忆并支持实时流式响应。';

const QUICK_PROMPTS = [
  '用通俗例子解释动态规划的状态转移方程',
  '对比快速排序与归并排序的时间与空间复杂度',
  '帮我梳理 Python asyncio 协程常见坑点',
  '写一个二分查找边界模板并解释闭区间写法',
];

function createWelcomeMessage(): ChatMsg {
  return {
    id: 'welcome',
    role: 'assistant',
    content: WELCOME_CONTENT,
  };
}

export default function AIAssistantPage() {
  const { data: session } = useAuth();
  const [messages, setMessages] = useState<ChatMsg[]>([createWelcomeMessage()]);
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);
  const [streamingId, setStreamingId] = useState<string | null>(null);
  const [conversationId, setConversationId] = useState<number | null>(null);
  const [conversations, setConversations] = useState<ConversationSummary[]>([]);
  const [loadingHistory, setLoadingHistory] = useState(false);
  const [mobileHistoryOpen, setMobileHistoryOpen] = useState(false);
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [editingConvId, setEditingConvId] = useState<number | null>(null);
  const [editingTitle, setEditingTitle] = useState('');
  const [error, setError] = useState<string | null>(null);
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const streamAbortRef = useRef<AbortController | null>(null);

  const authHeaders = getAuthHeaders();
  const isAuthenticated = Boolean(authHeaders.Authorization || session?.user);

  const fetchConversations = useCallback(async () => {
    const headers = getAuthHeaders();
    if (!headers.Authorization) return;
    setLoadingHistory(true);
    try {
      const res = await fetch('/api/ai/conversations', { headers });
      if (!res.ok) return;
      const json = await res.json();
      if (Array.isArray(json?.conversations)) {
        setConversations(json.conversations);
      }
    } catch {
      // Ignore network hiccup when fetching optional sidebar list
    } finally {
      setLoadingHistory(false);
    }
  }, []);

  useEffect(() => {
    if (isAuthenticated) {
      void fetchConversations();
      return;
    }
    try {
      const raw = localStorage.getItem(GUEST_STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (Array.isArray(parsed) && parsed.length > 0) {
          setMessages(parsed);
        }
      }
    } catch {}
  }, [isAuthenticated, fetchConversations]);

  useEffect(() => {
    if (isAuthenticated) return;
    try {
      const nonWelcome = messages.filter((m) => m.id !== 'welcome');
      if (nonWelcome.length > 0) {
        localStorage.setItem(GUEST_STORAGE_KEY, JSON.stringify(messages.slice(-40)));
      }
    } catch {}
  }, [messages, isAuthenticated]);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, loading]);

  useEffect(() => () => streamAbortRef.current?.abort(), []);

  const loadConversation = async (convId: number) => {
    const headers = getAuthHeaders();
    if (!headers.Authorization) return;
    streamAbortRef.current?.abort();
    setLoading(true);
    setStreamingId(null);
    setError(null);
    setMobileHistoryOpen(false);
    try {
      const res = await fetch(`/api/ai/conversations/${convId}/messages`, { headers });
      if (!res.ok) throw new Error('读取历史对话失败');
      const json = await res.json();
      const loaded: ChatMsg[] = Array.isArray(json?.messages)
        ? (json.messages as Array<{ id?: unknown; role?: unknown; content?: unknown; createdAt?: string }>)
            .filter((m): m is { id?: unknown; role: 'user' | 'assistant'; content?: unknown; createdAt?: string } =>
              m?.role === 'user' || m?.role === 'assistant'
            )
            .map((m, idx) => ({
              id: String(m.id ?? `${convId}-${idx}`),
              role: m.role,
              content: String(m.content ?? ''),
              createdAt: m.createdAt,
            }))
        : [];
      setConversationId(convId);
      setMessages(loaded.length > 0 ? loaded : [createWelcomeMessage()]);
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : '加载历史对话失败');
    } finally {
      setLoading(false);
    }
  };

  const handleNewChat = () => {
    streamAbortRef.current?.abort();
    setLoading(false);
    setStreamingId(null);
    setConversationId(null);
    setMessages([createWelcomeMessage()]);
    setError(null);
    setMobileHistoryOpen(false);
    if (!isAuthenticated) {
      try {
        localStorage.removeItem(GUEST_STORAGE_KEY);
      } catch {}
    }
  };

  const handleRenameConversation = async (convId: number) => {
    const trimmed = editingTitle.trim();
    if (!trimmed) {
      setEditingConvId(null);
      return;
    }
    try {
      const res = await fetch(`/api/ai/conversations/${convId}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json', ...getAuthHeaders() },
        body: JSON.stringify({ title: trimmed }),
      });
      if (!res.ok) throw new Error('重命名失败');
      const json = await res.json();
      const nextTitle = json?.title || trimmed;
      setConversations((prev) => prev.map((c) => (c.id === convId ? { ...c, title: nextTitle } : c)));
      antdMessage.success('会话名称已更新');
    } catch {
      antdMessage.error('重命名会话失败');
    } finally {
      setEditingConvId(null);
    }
  };

  const handleDeleteConversation = async (convId: number) => {
    if (!window.confirm('确定永久删除该对话及全部消息记录？')) return;
    try {
      const res = await fetch(`/api/ai/conversations/${convId}`, {
        method: 'DELETE',
        headers: { ...getAuthHeaders() },
      });
      if (!res.ok) throw new Error('删除失败');
      setConversations((prev) => prev.filter((c) => c.id !== convId));
      if (conversationId === convId) {
        handleNewChat();
      }
      antdMessage.success('已删除对话');
    } catch {
      antdMessage.error('删除对话失败');
    }
  };

  const sendMessage = async (overrideText?: string) => {
    const questionText = (overrideText ?? input).trim();
    if (!questionText || loading) return;

    const userMessage: ChatMsg = {
      id: `u-${Date.now()}`,
      role: 'user',
      content: questionText,
    };
    const aiMsgId = `a-${Date.now()}`;

    const historyPayload = messages
      .filter((m) => m.id !== 'welcome' && (m.role === 'user' || m.role === 'assistant'))
      .slice(-16)
      .map((m) => ({ role: m.role, content: m.content }));

    setMessages((prev) => [...prev, userMessage, { id: aiMsgId, role: 'assistant', content: '' }]);
    if (!overrideText) setInput('');
    setLoading(true);
    setStreamingId(aiMsgId);
    setError(null);

    const controller = new AbortController();
    streamAbortRef.current = controller;
    let streamedText = '';
    let receivedDone = false;
    let receivedError = false;

    try {
      const result = await streamSsePost(
        '/api/ai/assistant/stream',
        {
          question: questionText,
          conversationId: conversationId ?? undefined,
          history: historyPayload,
        },
        getAuthHeaders(),
        controller.signal,
        {
          onToken: (chunk) => {
            if (controller.signal.aborted) return;
            streamedText += chunk;
            setMessages((prev) =>
              prev.map((m) => (m.id === aiMsgId ? { ...m, content: streamedText } : m))
            );
          },
          onDone: (payload) => {
            if (controller.signal.aborted) return;
            receivedDone = true;
            const finalContent = payload.reply || streamedText || '暂未收到有效回复，请稍后重试。';
            setMessages((prev) =>
              prev.map((m) => (m.id === aiMsgId ? { ...m, content: finalContent } : m))
            );
            if (payload.conversationId && Number(payload.conversationId) > 0) {
              const nextId = Number(payload.conversationId);
              if (nextId !== conversationId) {
                setConversationId(nextId);
                if (isAuthenticated) {
                  void fetchConversations();
                }
              }
            }
          },
          onError: (msg) => {
            if (controller.signal.aborted) return;
            receivedError = true;
            setError(msg);
            if (!streamedText) {
              setMessages((prev) => prev.filter((m) => m.id !== aiMsgId));
            }
          },
        }
      );

      if (!controller.signal.aborted && !result.receivedDone && !result.receivedError && !receivedDone && !receivedError) {
        if (!streamedText) {
          setMessages((prev) => prev.filter((m) => m.id !== aiMsgId));
          setError('流式连接意外中断，请重试');
        } else {
          setError('流式输出未完整结束，已保留已接收内容');
        }
      }
    } catch (err: unknown) {
      if (!controller.signal.aborted) {
        const msg = err instanceof Error ? err.message : 'AI 助手服务暂时不可用';
        setError(msg);
        if (!streamedText) {
          setMessages((prev) => prev.filter((m) => m.id !== aiMsgId));
        }
      }
    } finally {
      if (streamAbortRef.current === controller) {
        streamAbortRef.current = null;
        setLoading(false);
        setStreamingId(null);
      }
    }
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === 'Enter' && !e.shiftKey && !e.nativeEvent.isComposing) {
      e.preventDefault();
      void sendMessage();
    }
  };

  const copyMessage = (id: string, text: string) => {
    navigator.clipboard
      .writeText(text)
      .then(() => {
        setCopiedId(id);
        antdMessage.success('已复制到剪贴板');
        setTimeout(() => setCopiedId((curr) => (curr === id ? null : curr)), 1600);
      })
      .catch(() => {});
  };

  const historyListContent = (
    <div className="flex flex-col h-full">
      <div className="p-3 border-b border-line-subtle flex items-center justify-between gap-2">
        <span className="text-xs font-semibold text-content-secondary flex items-center gap-1.5">
          <History className="w-3.5 h-3.5 text-brand-primary" />
          对话历史
        </span>
        <button
          type="button"
          onClick={handleNewChat}
          className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-xs font-medium bg-brand-soft text-brand-primary hover:opacity-90 transition"
        >
          <Plus className="w-3.5 h-3.5" />
          新对话
        </button>
      </div>
      <div className="flex-1 overflow-y-auto p-2 space-y-1">
        {!isAuthenticated ? (
          <div className="p-3 rounded-xl bg-surface-muted/70 text-xs text-content-muted leading-relaxed">
            当前为访客模式，上下文将保留在本地浏览器；登录后可跨设备云端同步、重命名或删除对话记录。
          </div>
        ) : loadingHistory ? (
          <div className="p-4 text-center text-xs text-content-muted">正在加载历史记录...</div>
        ) : conversations.length === 0 ? (
          <div className="p-4 text-center text-xs text-content-muted">暂无历史对话，开始提问即可自动存档</div>
        ) : (
          conversations.map((conv) => {
            const active = conv.id === conversationId;
            const isEditing = editingConvId === conv.id;
            return (
              <div
                key={conv.id}
                className={`group rounded-xl text-xs transition flex items-center gap-1 pr-1 ${
                  active
                    ? 'bg-brand-soft text-brand-primary font-semibold border border-line-strong'
                    : 'text-content-secondary hover:bg-surface-muted hover:text-content-primary'
                }`}
              >
                {isEditing ? (
                  <div className="flex-1 flex items-center gap-1 p-1.5">
                    <input
                      type="text"
                      value={editingTitle}
                      onChange={(e) => setEditingTitle(e.target.value)}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter') void handleRenameConversation(conv.id);
                        if (e.key === 'Escape') setEditingConvId(null);
                      }}
                      autoFocus
                      className="flex-1 min-w-0 px-2 py-1 rounded bg-surface-page border border-line-strong text-xs text-content-primary outline-none"
                    />
                    <button
                      type="button"
                      onClick={() => void handleRenameConversation(conv.id)}
                      className="p-1 rounded text-emerald-500 hover:bg-surface-raised"
                      title="保存"
                    >
                      <Check className="w-3.5 h-3.5" />
                    </button>
                  </div>
                ) : (
                  <>
                    <button
                      type="button"
                      onClick={() => void loadConversation(conv.id)}
                      className="flex-1 min-w-0 text-left px-3 py-2 flex items-start gap-2"
                    >
                      <MessageSquare className="w-3.5 h-3.5 shrink-0 mt-0.5 opacity-75" />
                      <span className="line-clamp-2 break-all">{conv.title || `对话 #${conv.id}`}</span>
                    </button>
                    <div className="flex items-center gap-0.5 opacity-80 sm:opacity-0 sm:group-hover:opacity-100 transition shrink-0">
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          setEditingConvId(conv.id);
                          setEditingTitle(conv.title || '');
                        }}
                        className="p-1 rounded hover:bg-surface-raised text-content-muted hover:text-brand-primary"
                        title="重命名对话"
                        aria-label="重命名对话"
                      >
                        <Pencil className="w-3 h-3" />
                      </button>
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          void handleDeleteConversation(conv.id);
                        }}
                        className="p-1 rounded hover:bg-surface-raised text-content-muted hover:text-rose-500"
                        title="删除对话"
                        aria-label="删除对话"
                      >
                        <Trash2 className="w-3 h-3" />
                      </button>
                    </div>
                  </>
                )}
              </div>
            );
          })
        )}
      </div>
    </div>
  );

  return (
    <div className="flex h-[calc(100dvh-64px-76px-env(safe-area-inset-bottom,0px))] lg:h-[calc(100dvh-70px)] bg-transparent text-content-primary overflow-hidden">
      {/* Desktop Conversation Sidebar */}
      <aside className="hidden md:flex w-64 shrink-0 flex-col bg-white/78 dark:bg-[#151921]/80 backdrop-blur-md border-r border-line-subtle">
        {historyListContent}
      </aside>

      {/* Mobile History Drawer */}
      {mobileHistoryOpen && (
        <div className="fixed inset-0 z-[1200] md:hidden flex">
          <div
            className="fixed inset-0 bg-black/50 backdrop-blur-xs"
            onClick={() => setMobileHistoryOpen(false)}
          />
          <div className="relative z-10 w-[min(84vw,300px)] h-full bg-surface-raised border-r border-line-subtle flex flex-col shadow-2xl">
            <div className="flex items-center justify-between px-3 py-2.5 border-b border-line-subtle">
              <span className="text-sm font-semibold text-content-primary">禾硙 · 会话档案</span>
              <button
                type="button"
                onClick={() => setMobileHistoryOpen(false)}
                className="p-1.5 rounded-lg text-content-muted hover:bg-surface-muted"
                aria-label="关闭历史抽屉"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="flex-1 min-h-0">{historyListContent}</div>
          </div>
        </div>
      )}

      {/* Main Chat Column */}
      <div className="flex-1 min-w-0 flex flex-col">
        <header className="shrink-0 bg-white/78 dark:bg-[#151921]/80 backdrop-blur-md border-b border-line-subtle px-3 sm:px-5 py-3 flex items-center justify-between gap-2">
          <div className="flex items-center gap-2.5 min-w-0">
            <button
              type="button"
              onClick={() => setMobileHistoryOpen(true)}
              className="md:hidden p-1.5 rounded-lg bg-surface-muted text-content-secondary hover:text-content-primary shrink-0"
              aria-label="打开对话历史"
            >
              <History className="w-4 h-4" />
            </button>
            <div className="w-8 h-8 rounded-xl bg-brand-soft border border-line-subtle flex items-center justify-center shrink-0">
              <Bot className="w-4 h-4 text-brand-primary" />
            </div>
            <div className="min-w-0">
              <div className="text-sm sm:text-base font-semibold text-content-primary truncate">
                禾硙（Unolgy）AI 编程助手
              </div>
              <div className="text-[11px] text-content-muted truncate">
                DeepSeek Flash · SSE 流式响应{conversationId ? ` · 会话 #${conversationId}` : ''}
              </div>
            </div>
          </div>

          <div className="flex items-center gap-1.5 shrink-0">
            <button
              type="button"
              onClick={handleNewChat}
              disabled={loading}
              className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-xs font-medium bg-surface-muted hover:bg-control-fill-hover text-content-secondary hover:text-content-primary transition disabled:opacity-50"
              title="新建或清空当前对话"
            >
              <Trash2 className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">新对话</span>
            </button>
          </div>
        </header>

        {/* Messages Area */}
        <div className="flex-1 min-h-0 overflow-y-auto px-3 sm:px-6 py-4 space-y-4">
          <div className="max-w-4xl mx-auto space-y-4">
            {messages.map((msg) => {
              const isUser = msg.role === 'user';
              const isStreamingThis = streamingId === msg.id;
              return (
                <div key={msg.id} className={`flex ${isUser ? 'justify-end' : 'justify-start'}`}>
                  <div
                    className={`max-w-[92%] sm:max-w-[82%] rounded-2xl px-3.5 py-3 shadow-sm ${
                      isUser
                        ? 'bg-brand-primary text-content-inverse rounded-tr-sm'
                        : 'bg-surface-raised border border-line-subtle text-content-primary rounded-tl-sm'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-3 mb-1.5">
                      <span className="inline-flex items-center gap-1.5 text-[11px] opacity-80 font-medium">
                        {isUser ? <UserIcon className="w-3.5 h-3.5" /> : <Sparkles className="w-3.5 h-3.5 text-brand-primary" />}
                        {isUser ? '我' : '禾硙 AI'}
                      </span>
                      {!isUser && msg.id !== 'welcome' && msg.content && (
                        <button
                          type="button"
                          onClick={() => copyMessage(msg.id, msg.content)}
                          className="inline-flex items-center gap-1 text-[11px] text-content-muted hover:text-brand-primary transition"
                          title="复制回答"
                        >
                          {copiedId === msg.id ? <Check className="w-3 h-3" /> : <Copy className="w-3 h-3" />}
                          <span>{copiedId === msg.id ? '已复制' : '复制'}</span>
                        </button>
                      )}
                    </div>

                    {isUser ? (
                      <div className="text-sm whitespace-pre-wrap break-words leading-relaxed">{msg.content}</div>
                    ) : !msg.content && isStreamingThis ? (
                      <div className="text-xs text-content-muted flex items-center gap-2 py-1">
                        <Sparkles className="w-3.5 h-3.5 text-brand-primary animate-spin" />
                        <span>禾硙 AI 正在思考并准备实时输出...</span>
                      </div>
                    ) : (
                      <div className="prose dark:prose-invert prose-sm max-w-none text-content-primary [&_pre]:overflow-x-auto [&_pre]:rounded-xl [&_pre]:p-3 [&_pre]:bg-[#0E1116] [&_pre]:text-[#F2EDE4] [&_code]:break-words">
                        <ReactMarkdown remarkPlugins={[remarkGfm]} rehypePlugins={[rehypeHighlight]}>
                          {msg.content}
                        </ReactMarkdown>
                        {isStreamingThis && (
                          <span className="inline-block w-1.5 h-4 ml-1 align-middle bg-brand-primary animate-pulse rounded-xs" />
                        )}
                      </div>
                    )}
                  </div>
                </div>
              );
            })}
            <div ref={messagesEndRef} />
          </div>
        </div>

        {error && (
          <div className="px-3 sm:px-6 pb-2">
            <div className="max-w-4xl mx-auto px-3 py-2 rounded-xl bg-rose-500/10 border border-rose-500/30 text-xs text-rose-500 flex items-center justify-between gap-2">
              <span>{error}</span>
              <button type="button" onClick={() => setError(null)} className="p-0.5 hover:opacity-80">
                <X className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>
        )}

        {/* Quick Prompts */}
        {messages.length <= 1 && (
          <div className="px-3 sm:px-6 pb-2 shrink-0">
            <div className="max-w-4xl mx-auto flex flex-wrap gap-1.5">
              {QUICK_PROMPTS.map((q) => (
                <button
                  key={q}
                  type="button"
                  onClick={() => void sendMessage(q)}
                  disabled={loading}
                  className="text-xs px-3 py-1.5 rounded-full bg-surface-raised border border-line-subtle text-content-secondary hover:border-brand-primary hover:text-brand-primary transition"
                >
                  {q}
                </button>
              ))}
            </div>
          </div>
        )}

        {/* Composer */}
        <div className="shrink-0 bg-white/78 dark:bg-[#151921]/80 backdrop-blur-md border-t border-line-subtle px-3 sm:px-6 py-2.5 sm:py-3">
          <div className="max-w-4xl mx-auto flex items-end gap-2">
            <textarea
              rows={1}
              value={input}
              onChange={(e) => setInput(e.target.value)}
              onKeyDown={handleKeyDown}
              placeholder="输入你的编程问题（Shift + Enter 换行，Enter 发送）..."
              disabled={loading}
              className="flex-1 min-w-0 max-h-32 resize-y rounded-xl border border-line-strong bg-surface-page px-3.5 py-2.5 text-sm text-content-primary placeholder:text-content-muted focus:outline-none focus:border-brand-primary"
            />
            <button
              type="button"
              onClick={() => void sendMessage()}
              disabled={loading || !input.trim()}
              aria-label="发送消息"
              className="h-10 px-4 rounded-xl bg-brand-primary hover:bg-brand-hover text-content-inverse text-xs font-semibold inline-flex items-center gap-1.5 transition disabled:opacity-45 shrink-0"
            >
              <Send className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">发送</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
