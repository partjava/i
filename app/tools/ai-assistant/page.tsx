'use client';

import AiCodeBlock from './AiCodeBlock';
import { extractCodeBlocks, formatRelativeTime, groupConversationsByDate, type ConversationSummary } from './conversations';
import { authHref } from '@shared/lib/auth-return';
import React, { useState, useEffect, useRef, useCallback, useMemo } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useAuth } from '@shared/hooks/useAuth';
import { useAutoScroll } from '@shared/hooks/useAutoScroll';
import { useUser } from '@shared/providers/UserProvider';
import { getAuthHeaders, getStoredUser, getToken } from '@shared/lib/auth-client';
import { streamSsePost } from '@shared/lib/ai-sse-client';
import { getEffectiveVipLevel, openVipModal } from '@shared/lib/vip-tiers';
import SiteFooter from '@shared/components/SiteFooter';
import ReactMarkdown from 'react-markdown';
import remarkGfm from 'remark-gfm';
import remarkMath from 'remark-math';
import rehypeHighlight from 'rehype-highlight';
import rehypeKatex from 'rehype-katex';
import {
  Activity,
  BookmarkPlus,
  Bot,
  Check,
  ChevronDown,
  ChevronRight,
  Clock,
  Code2,
  Copy,
  Crown,
  ExternalLink,
  Globe,
  History,
  Lock,
  MessageSquare,
  PanelRightClose,
  PanelRightOpen,
  Pencil,
  Play,
  Plus,
  Search,
  Send,
  Sparkles,
  Square,
  Terminal,
  Trash2,
  User as UserIcon,
  X,
} from 'lucide-react';
import { message as antdMessage } from 'antd';

interface TraceStep {
  phase: 'plan' | 'act' | 'observe';
  label: string;
  detail?: string;
  tool?: string;
  status: 'running' | 'done' | 'error';
  elapsedMs?: number;
}

interface CitationItem {
  index?: number;
  title: string;
  domain?: string;
  url?: string;
  snippet?: string;
}

interface SiteLinkItem {
  name: string;
  href: string;
  desc?: string;
}

interface ChatMsg {
  id: string;
  role: 'user' | 'assistant';
  content: string;
  createdAt?: string;
  steps?: TraceStep[];
  citations?: CitationItem[];
  siteLinks?: SiteLinkItem[];
  modelLabel?: string;
  offline?: boolean;
  failed?: boolean;
}

type StudioPresetId = 'general' | 'algo' | 'debug' | 'arch';

const STUDIO_PRESETS: Array<{
  id: StudioPresetId;
  label: string;
  prefix: string;
}> = [
  { id: 'general', label: '通用导师', prefix: '' },
  { id: 'algo', label: '算法推导', prefix: '【算法推导模式：请先分析思路与复杂度，再给出清晰可运行代码】\n' },
  { id: 'debug', label: '代码排错', prefix: '【代码排错模式：请逐行定位潜在 bug、边界条件并给出修复后代码】\n' },
  { id: 'arch', label: '架构梳理', prefix: '【架构梳理模式：请拆解模块边界、关键数据流与工程权衡】\n' },
];

const GUEST_STORAGE_KEY = 'hewei_ai_assistant_guest_v1';
const WELCOME_CONTENT =
  '你好！我是 **禾硙（Unolgy）AI 编程工作台**。\n\n你可以选择左侧的场景预设，开启**深度 Agent 执行轨迹**与**联网检索**，或直接在右侧产物台将代码一键送到代码工坊运行、一键存为个人笔记。';

const QUICK_PROMPTS = [
  '用 C++ 写一个快速排序模板，并对比最坏与平均时间复杂度',
  '帮我梳理 Python asyncio 协程常见死锁与事件循环坑点',
  '写一个带边界校验的二分查找模板并解释闭区间不变量',
  '对比 Redis 持久化 RDB 与 AOF 的适用场景与恢复流程',
];

function createWelcomeMessage(): ChatMsg {
  return {
    id: 'welcome',
    role: 'assistant',
    content: WELCOME_CONTENT,
  };
}

// 复用已测量的消息高度，只在视口附近挂载 Markdown 和代码编辑组件。
type RowListener = { enter: (visible: boolean) => void; measure: (height: number) => void };

function createMessageObservers(root: HTMLDivElement) {
  const listeners = new Map<Element, RowListener>();
  const pending = new Set<Element>();
  let frame = 0;
  const drain = () => {
    frame = 0;
    let budget = 4;
    while (pending.size) {
      const node = pending.values().next().value as Element;
      pending.delete(node);
      listeners.get(node)?.enter(true);
      if (--budget === 0) break;
    }
    if (pending.size) frame = requestAnimationFrame(drain);
  };
  const viewport = new IntersectionObserver(entries => {
    for (const entry of entries) {
      if (!listeners.has(entry.target)) continue;
      if (entry.isIntersecting) pending.add(entry.target);
      else {
        pending.delete(entry.target);
        listeners.get(entry.target)?.enter(false);
      }
    }
    if (!frame && pending.size) frame = requestAnimationFrame(drain);
  }, { root, rootMargin: '900px 0px' });
  const sizes = typeof ResizeObserver === 'undefined' ? null : new ResizeObserver(entries => {
    for (const entry of entries) listeners.get(entry.target)?.measure(entry.contentRect.height);
  });
  return {
    watch(node: HTMLDivElement, listener: RowListener) {
      listeners.set(node, listener);
      viewport.observe(node);
      sizes?.observe(node);
      return () => {
        pending.delete(node);
        listeners.delete(node);
        viewport.unobserve(node);
        sizes?.unobserve(node);
        if (!listeners.size) {
          viewport.disconnect();
          sizes?.disconnect();
          if (frame) cancelAnimationFrame(frame);
          messageObservers.delete(root);
        }
      };
    },
  };
}

const messageObservers = new WeakMap<HTMLDivElement, ReturnType<typeof createMessageObservers>>();

function MessageWindow({ root, pinned, estimate, children }: {
  root: { readonly current: HTMLDivElement | null };
  pinned: boolean;
  estimate: number;
  children: () => React.ReactNode;
}) {
  const ref = useRef<HTMLDivElement>(null);
  const [visible, setVisible] = useState(false);
  const height = useRef(estimate);
  const [focused, setFocused] = useState(false);
  const mounted = visible || pinned || focused;
  useEffect(() => {
    const node = ref.current;
    const container = root.current;
    if (!node || !container || typeof IntersectionObserver === 'undefined') {
      setVisible(true);
      return;
    }
    const observers = messageObservers.get(container) ?? createMessageObservers(container);
    messageObservers.set(container, observers);
    return observers.watch(node, {
      enter(next) {
        if (!next && node.firstElementChild) {
          const measured = node.getBoundingClientRect().height;
          if (measured > 0) height.current = measured;
        }
        setVisible(next);
      },
      measure(value) {
        if (value > 0 && node.firstElementChild) height.current = value;
      },
    });
  }, [root]);
  return (
    <div ref={ref} style={mounted ? undefined : { height: height.current }}
      onFocusCapture={() => setFocused(true)}
      onBlurCapture={event => { if (!event.currentTarget.contains(event.relatedTarget)) setFocused(false); }}>
      {mounted ? children() : null}
    </div>
  );
}

const subscribeHydration = () => () => {};
const clientReady = () => true;
const serverReady = () => false;

export default function AIAssistantPage() {
  // 首屏沿用服务端状态，挂载后再读取本机登录信息，避免误加载访客历史。
  const ready = React.useSyncExternalStore(subscribeHydration, clientReady, serverReady);
  const { data: session } = useAuth();
  const identity = ready && getToken() ? String(getStoredUser()?.id ?? session?.user?.id ?? 'pending') : null;
  return <AssistantSession key={identity === null ? 'guest' : 'user:' + identity} ready={ready} identity={identity} />;
}

function AssistantSession({ ready, identity }: { ready: boolean; identity: string | null }) {
  const router = useRouter();
  const { user } = useUser();
  const effectiveVipLevel = identity && String(user?.id) === identity ? getEffectiveVipLevel(user) : 0;

  const [messages, setMessages] = useState<ChatMsg[]>([createWelcomeMessage()]);
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);
  const [streamingId, setStreamingId] = useState<string | null>(null);
  const [conversationId, setConversationId] = useState<number | null>(null);
  const [conversations, setConversations] = useState<ConversationSummary[]>([]);
  const [loadingHistory, setLoadingHistory] = useState(false);
  const [mobileHistoryOpen, setMobileHistoryOpen] = useState(false);
  const [mobileArtifactOpen, setMobileArtifactOpen] = useState(false);
  const [historySearch, setHistorySearch] = useState('');
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [editingConvId, setEditingConvId] = useState<number | null>(null);
  const [editingTitle, setEditingTitle] = useState('');
  const [error, setError] = useState<string | null>(null);

  // 三栏控制 & 模式配置
  const [preset, setPreset] = useState<StudioPresetId>('general');
  const [agentMode, setAgentMode] = useState(false);
  const [enableWebSearch, setEnableWebSearch] = useState(false);
  const [artifactOpen, setArtifactOpen] = useState(true);
  const [focusedMsgId, setFocusedMsgId] = useState<string | null>(null);
  const [activeCodeIdx, setActiveCodeIdx] = useState(0);
  const [savingNote, setSavingNote] = useState(false);
  const [expandedTraces, setExpandedTraces] = useState<Record<string, boolean>>({});

  const { scrollRef, onScroll, scrollToBottom } = useAutoScroll([messages, loading]);
  const streamAbortRef = useRef<AbortController | null>(null);

  const historyRequest = useRef<AbortController | null>(null);
  const messageRequest = useRef<{ id: number; controller: AbortController } | null>(null);
  const activeConversation = useRef(conversationId);
  activeConversation.current = conversationId;
  const cancelConversation = useCallback(() => {
    messageRequest.current?.controller.abort();
    messageRequest.current = null;
    streamAbortRef.current?.abort();
    streamAbortRef.current = null;
  }, []);

  const isAuthenticated = identity !== null;

  useEffect(() => {
    if (effectiveVipLevel >= 1) {
      setAgentMode(true);
    }
  }, [effectiveVipLevel]);

  const fetchConversations = useCallback(async () => {
    const headers = getAuthHeaders();
    if (!headers.Authorization) return;
    historyRequest.current?.abort();
    const controller = new AbortController();
    historyRequest.current = controller;
    setLoadingHistory(true);
    try {
      const res = await fetch('/api/ai/conversations', { headers, signal: controller.signal });
      if (!res.ok) return;
      const json = await res.json();
      if (!controller.signal.aborted && Array.isArray(json?.conversations)) {
        setConversations(json.conversations);
      }
    } catch {
    } finally {
      if (historyRequest.current === controller) {
        historyRequest.current = null;
        setLoadingHistory(false);
      }
    }
  }, []);

  useEffect(() => {
    if (!ready) return;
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
  }, [ready, isAuthenticated, fetchConversations]);

  useEffect(() => {
    if (!ready || isAuthenticated || getToken()) return;
    try {
      const nonWelcome = messages.filter((m) => m.id !== 'welcome');
      if (nonWelcome.length > 0) {
        localStorage.setItem(GUEST_STORAGE_KEY, JSON.stringify(messages.slice(-40)));
      }
    } catch {}
  }, [ready, messages, isAuthenticated]);

  useEffect(() => () => {
    cancelConversation();
    historyRequest.current?.abort();
    historyRequest.current = null;
  }, [cancelConversation]);

  // 自动定位右侧产物预览的焦点消息
  const targetArtifactMsg = useMemo(() => {
    if (focusedMsgId) {
      const found = messages.find((m) => m.id === focusedMsgId && m.role === 'assistant');
      if (found) return found;
    }
    for (let i = messages.length - 1; i >= 0; i--) {
      const m = messages[i];
      if (m.role === 'assistant' && m.id !== 'welcome' && m.content) {
        return m;
      }
    }
    return null;
  }, [messages, focusedMsgId]);

  const codeArtifacts = useMemo(
    () => (targetArtifactMsg ? extractCodeBlocks(targetArtifactMsg.content) : []),
    [targetArtifactMsg]
  );

  useEffect(() => {
    setActiveCodeIdx(0);
  }, [targetArtifactMsg?.id]);

  const activeArtifact = codeArtifacts[activeCodeIdx] || codeArtifacts[0] || null;

  const [older, setOlder] = useState(false);
  const prepend = useRef<{ height: number; top: number } | null>(null);
  React.useLayoutEffect(() => {
    const el = scrollRef.current;
    if (prepend.current && el) {
      el.scrollTop = prepend.current.top + el.scrollHeight - prepend.current.height;
      prepend.current = null;
    }
  }, [messages, scrollRef]);

  const loadConversation = async (convId: number, before?: string) => {
    if (before && (loading || messageRequest.current || streamingId || convId !== conversationId)) return;
    const headers = getAuthHeaders();
    if (!headers.Authorization) return;
    cancelConversation();
    const controller = new AbortController();
    messageRequest.current = { id: convId, controller };
    setLoading(true);
    setStreamingId(null);
    setError(null);
    setMobileHistoryOpen(false);
    try {
      const res = await fetch(`/api/ai/conversations/${convId}/messages` + (before ? '?beforeId=' + encodeURIComponent(before) : ''), { headers, signal: controller.signal });
      if (!res.ok) throw new Error('读取历史对话失败');
      const json = await res.json();
      if (controller.signal.aborted || messageRequest.current?.controller !== controller) return;
      const loaded: ChatMsg[] = Array.isArray(json?.messages)
        ? (json.messages as Array<{ id?: unknown; role?: unknown; content?: unknown; createdAt?: string }>)
            .filter(
              (m): m is { id?: unknown; role: 'user' | 'assistant'; content?: unknown; createdAt?: string } =>
                m?.role === 'user' || m?.role === 'assistant'
            )
            .map((m, idx) => ({
              id: String(m.id ?? `${convId}-${idx}`),
              role: m.role,
              content: String(m.content ?? ''),
              createdAt: m.createdAt,
            }))
        : [];
      setOlder(Boolean(json.hasMore));
      if (before) {
        const el = scrollRef.current;
        if (el) prepend.current = { height: el.scrollHeight, top: el.scrollTop };
        setMessages(prev => [...loaded, ...prev]);
        return;
      }
      setConversationId(convId);
      setMessages(loaded.length > 0 ? loaded : [createWelcomeMessage()]);
      scrollToBottom(true);
      setFocusedMsgId(null);
    } catch (err: unknown) {
      if (!controller.signal.aborted) setError(err instanceof Error ? err.message : '加载历史对话失败');
    } finally {
      if (messageRequest.current?.controller === controller) {
        messageRequest.current = null;
        setLoading(false);
      }
    }
  };

  const handleNewChat = () => {
    cancelConversation();
    setLoading(false);
    setStreamingId(null);
    setConversationId(null);
    setOlder(false);
    setMessages([createWelcomeMessage()]);
    setFocusedMsgId(null);
    setError(null);
    setMobileHistoryOpen(false);
    if (!isAuthenticated) {
      try {
        localStorage.removeItem(GUEST_STORAGE_KEY);
      } catch {}
    }
  };

  const handleStopGeneration = () => {
    cancelConversation();
    setLoading(false);
    setStreamingId(null);
    antdMessage.info('已停止当前生成');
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
      if (messageRequest.current?.id === convId ||
          (!messageRequest.current && activeConversation.current === convId)) {
        handleNewChat();
      }
      antdMessage.success('已删除对话');
    } catch {
      antdMessage.error('删除对话失败');
    }
  };

  const toggleAgentMode = () => {
    if (effectiveVipLevel < 1) {
      openVipModal('开启深度 Agent 执行轨迹规划与工具调用链（体验 VIP 及以上专属）');
      return;
    }
    setAgentMode((v) => !v);
  };

  const toggleWebSearch = () => {
    if (effectiveVipLevel < 1) {
      openVipModal('AI 工作台实时权威技术站点联网检索（体验 VIP 及以上专属）');
      return;
    }
    setEnableWebSearch((v) => {
      const next = !v;
      if (next) setAgentMode(true);
      return next;
    });
  };

  const sendMessage = async (overrideText?: string) => {
    const rawQuestion = (overrideText ?? input).trim();
    if (!rawQuestion || loading) return;

    const presetObj = STUDIO_PRESETS.find((p) => p.id === preset);
    const enrichedQuestion = presetObj?.prefix ? `${presetObj.prefix}${rawQuestion}` : rawQuestion;

    const userMessage: ChatMsg = {
      id: `u-${Date.now()}`,
      role: 'user',
      content: rawQuestion,
    };
    const aiMsgId = `a-${Date.now()}`;
    const startMs = Date.now();

    const historyPayload = messages
      .filter((m) => m.id !== 'welcome' && (m.role === 'user' || m.role === 'assistant'))
      .slice(-12)
      .map((m) => ({ role: m.role, content: m.content }));

    setMessages((prev) => [
      ...prev,
      userMessage,
      { id: aiMsgId, role: 'assistant', content: '', steps: [], citations: [], siteLinks: [] },
    ]);
    setFocusedMsgId(aiMsgId);
    scrollToBottom(true);
    if (!overrideText) setInput('');
    setLoading(true);
    setStreamingId(aiMsgId);
    setError(null);

    const controller = new AbortController();
    streamAbortRef.current = controller;
    let streamedText = '';
    let receivedDone = false;
    let receivedError = false;

    const useAgentEndpoint = (agentMode || enableWebSearch) && effectiveVipLevel >= 1;
    const endpoint = useAgentEndpoint ? '/api/ai/agent/stream' : '/api/ai/assistant/stream';
    const requestBody = useAgentEndpoint
      ? {
          message: enrichedQuestion,
          history: historyPayload,
          pageContext: `当前所在页面：AI 编程三栏工作台；用户选择场景：${presetObj?.label || '通用导师'}`,
          currentPathname: '/tools/ai-assistant',
          enableWebSearch: enableWebSearch && effectiveVipLevel >= 1,
        }
      : {
          question: enrichedQuestion,
          conversationId: conversationId ?? undefined,
          history: historyPayload,
        };

    try {
      const result = await streamSsePost(
        endpoint,
        requestBody,
        getAuthHeaders(),
        controller.signal,
        {
          onEvent: (eventName, obj) => {
            if (controller.signal.aborted || !obj) return;
            if (eventName === 'agent_step') {
              const phase = (obj.phase as TraceStep['phase']) || 'act';
              const stepItem: TraceStep = {
                phase,
                label: String(obj.label || '工具执行'),
                detail: obj.detail ? String(obj.detail) : undefined,
                tool: obj.tool ? String(obj.tool) : undefined,
                status: (obj.status as TraceStep['status']) || 'done',
                elapsedMs: Date.now() - startMs,
              };
              setMessages((prev) =>
                prev.map((m) => {
                  if (m.id !== aiMsgId) return m;
                  const existing = m.steps || [];
                  if (stepItem.phase === 'observe' && stepItem.tool) {
                    const replaced = existing.map((s) =>
                      s.phase === 'act' && s.tool === stepItem.tool && s.status === 'running'
                        ? { ...s, status: stepItem.status, detail: stepItem.detail || s.detail, elapsedMs: stepItem.elapsedMs }
                        : s
                    );
                    const matched = existing.some(
                      (s) => s.phase === 'act' && s.tool === stepItem.tool && s.status === 'running'
                    );
                    return { ...m, steps: matched ? replaced : [...existing, stepItem] };
                  }
                  return { ...m, steps: [...existing, stepItem] };
                })
              );
              setExpandedTraces((prev) => ({ ...prev, [aiMsgId]: true }));
            } else if (eventName === 'agent_meta') {
              setMessages((prev) =>
                prev.map((m) =>
                  m.id === aiMsgId
                    ? {
                        ...m,
                        modelLabel: obj.model ? String(obj.model) : undefined,
                        offline: Boolean(obj.offline),
                      }
                    : m
                )
              );
            } else if (eventName === 'site_links' && Array.isArray(obj.links)) {
              const links = obj.links as SiteLinkItem[];
              setMessages((prev) =>
                prev.map((m) => (m.id === aiMsgId ? { ...m, siteLinks: links } : m))
              );
            } else if (eventName === 'citations' && Array.isArray(obj.citations)) {
              const citations = obj.citations as CitationItem[];
              setMessages((prev) =>
                prev.map((m) => (m.id === aiMsgId ? { ...m, citations } : m))
              );
            }
          },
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
              prev.map((m) =>
                m.id === aiMsgId
                  ? {
                      ...m,
                      content: finalContent,
                      steps: (m.steps || []).map((s) =>
                        s.status === 'running' ? { ...s, status: 'done' as const } : s
                      ),
                    }
                  : m
              )
            );
            // 成功完成后默认收起轨迹，保持中栏对话清爽可读
            setExpandedTraces((prev) => ({ ...prev, [aiMsgId]: false }));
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
            setExpandedTraces((prev) => ({ ...prev, [aiMsgId]: true }));
            setMessages((prev) =>
              prev.map((m) => (m.id === aiMsgId ? { ...m, failed: true } : m))
            );
            if (!streamedText) {
              setMessages((prev) => prev.filter((m) => m.id !== aiMsgId));
            }
          },
        }
      );

      if (
        !controller.signal.aborted &&
        !result.receivedDone &&
        !result.receivedError &&
        !receivedDone &&
        !receivedError
      ) {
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

  const handleSendToCodeStudio = () => {
    if (!activeArtifact) {
      antdMessage.info('当前选中回答中没有可运行的代码块');
      return;
    }
    if (effectiveVipLevel < 2) {
      openVipModal('AI 产物代码一键送入极客代码工坊编译运行（进阶 VIP 专属）');
      return;
    }
    try {
      sessionStorage.setItem(
        'hewei_ai_handoff_code',
        JSON.stringify({ code: activeArtifact.code, lang: activeArtifact.lang })
      );
      router.push('/code/editor');
    } catch {
      antdMessage.error('写入代码交接状态失败');
    }
  };

  const handleSaveAsNote = async () => {
    if (!targetArtifactMsg?.content) return;
    if (!isAuthenticated) {
      router.push(authHref());
      return;
    }
    if (effectiveVipLevel < 2) {
      openVipModal('AI 回答与代码产物一键保存为个人笔记（进阶 VIP 专属）');
      return;
    }
    setSavingNote(true);
    try {
      const firstLine = targetArtifactMsg.content
        .split('\n')
        .map((l) => l.replace(/[#*`>\s]+/g, ' ').trim())
        .find((l) => l.length > 0);
      const title = `[AI工作台] ${(firstLine || '技术问答与代码整理').slice(0, 42)}`;
      const res = await fetch('/api/notes', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', ...getAuthHeaders() },
        body: JSON.stringify({
          title,
          content: targetArtifactMsg.content,
          category: 'AI工作台',
          technology: activeArtifact?.lang || '通用',
          isPublic: false,
          tags: ['AI助手', '工作台归档'],
        }),
      });
      const json = await res.json().catch(() => null);
      if (!res.ok) {
        throw new Error(json?.message || json?.error || '保存笔记失败');
      }
      antdMessage.success('已保存为您的私人笔记！可前往笔记中心查看');
    } catch (err) {
      antdMessage.error(err instanceof Error ? err.message : '保存笔记失败');
    } finally {
      setSavingNote(false);
    }
  };

  const filteredConversations = useMemo(() => {
    const q = historySearch.trim().toLowerCase();
    if (!q) return conversations;
    return conversations.filter((c) => (c.title || '').toLowerCase().includes(q));
  }, [conversations, historySearch]);

  const groupedConversations = useMemo(
    () => groupConversationsByDate(filteredConversations),
    [filteredConversations]
  );

  const historyListContent = (
    <div className="flex flex-col h-full">
      <div className="p-3 border-b border-line-subtle flex items-center justify-between gap-2">
        <span className="text-xs font-semibold text-content-secondary flex items-center gap-1.5">
          <History className="w-3.5 h-3.5 text-brand-primary" />
          <span>会话档案</span>
        </span>
        <button
          type="button"
          onClick={handleNewChat}
          className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-xs font-semibold bg-brand-soft text-brand-primary hover:opacity-90 transition-[opacity,transform] duration-150 active:scale-[0.97]"
        >
          <Plus className="w-3.5 h-3.5" />
          <span>新对话</span>
        </button>
      </div>

      {/* 场景预设 & VIP 能力开关 */}
      <div className="p-3 border-b border-line-subtle space-y-2.5">
        <div>
          <div className="text-[11px] font-semibold text-content-muted mb-1.5">回答场景预设</div>
          <div className="grid grid-cols-2 gap-1.5">
            {STUDIO_PRESETS.map((item) => (
              <button
                key={item.id}
                type="button"
                onClick={() => setPreset(item.id)}
                className={`px-2 py-1.5 rounded-lg text-xs font-medium border transition-[background-color,color,border-color,transform] duration-150 active:scale-[0.97] ${
                  preset === item.id
                    ? 'bg-brand-primary text-content-inverse border-transparent shadow-xs'
                    : 'bg-surface-muted/75 text-content-secondary border-line-subtle hover:text-content-primary'
                }`}
              >
                {item.label}
              </button>
            ))}
          </div>
        </div>

        <div className="space-y-1.5 pt-1">
          <button
            type="button"
            onClick={toggleAgentMode}
            className={`w-full px-2.5 py-1.5 rounded-xl text-xs font-medium border flex items-center justify-between gap-2 transition-[background-color,border-color,transform] duration-150 active:scale-[0.97] ${
              agentMode && effectiveVipLevel >= 1
                ? 'bg-emerald-500/12 border-emerald-500/35 text-emerald-700 dark:text-emerald-300'
                : 'bg-surface-muted/75 border-line-subtle text-content-secondary hover:border-[#D4AD72]/50'
            }`}
          >
            <span className="inline-flex items-center gap-1.5">
              <Activity className="w-3.5 h-3.5 shrink-0" />
              <span>深度 Agent 轨迹</span>
            </span>
            {effectiveVipLevel >= 1 ? (
              <span className="text-[10px] font-mono">{agentMode ? 'ON' : 'OFF'}</span>
            ) : (
              <span className="inline-flex items-center gap-0.5 text-[10px] text-[#9A7234] dark:text-[#D4AD72]">
                <Lock className="w-3 h-3" />
                <span>Lv.1</span>
              </span>
            )}
          </button>

          <button
            type="button"
            onClick={toggleWebSearch}
            className={`w-full px-2.5 py-1.5 rounded-xl text-xs font-medium border flex items-center justify-between gap-2 transition-[background-color,border-color,transform] duration-150 active:scale-[0.97] ${
              enableWebSearch && effectiveVipLevel >= 1
                ? 'bg-sky-500/12 border-sky-500/35 text-sky-700 dark:text-sky-300'
                : 'bg-surface-muted/75 border-line-subtle text-content-secondary hover:border-[#D4AD72]/50'
            }`}
          >
            <span className="inline-flex items-center gap-1.5">
              <Globe className="w-3.5 h-3.5 shrink-0" />
              <span>实时联网检索</span>
            </span>
            {effectiveVipLevel >= 1 ? (
              <span className="text-[10px] font-mono">{enableWebSearch ? 'ON' : 'OFF'}</span>
            ) : (
              <span className="inline-flex items-center gap-0.5 text-[10px] text-[#9A7234] dark:text-[#D4AD72]">
                <Lock className="w-3 h-3" />
                <span>Lv.1</span>
              </span>
            )}
          </button>
        </div>

        {isAuthenticated && conversations.length > 0 && (
          <div className="relative pt-1">
            <Search className="w-3.5 h-3.5 text-content-muted absolute left-2.5 top-1/2 -translate-y-1/2 mt-0.5 pointer-events-none" />
            <input
              type="text"
              value={historySearch}
              onChange={(e) => setHistorySearch(e.target.value)}
              placeholder="筛选历史会话..."
              className="w-full pl-8 pr-7 py-1.5 rounded-lg bg-surface-muted/75 border border-line-subtle text-base sm:text-xs text-content-primary placeholder:text-content-muted focus:outline-none focus:border-[#D4AD72]"
            />
            {historySearch && (
              <button
                type="button"
                onClick={() => setHistorySearch('')}
                className="absolute right-2 top-1/2 -translate-y-1/2 mt-0.5 text-content-muted hover:text-content-primary"
                aria-label="清空搜索"
              >
                <X className="w-3 h-3" />
              </button>
            )}
          </div>
        )}
      </div>

      <div className="flex-1 overflow-y-auto p-2 space-y-3">
        {!isAuthenticated ? (
          <div className="p-3 rounded-xl bg-surface-muted/70 text-xs text-content-muted leading-relaxed">
            访客对话缓存在本地浏览器；登录后可云端同步、关键词检索、重命名或管理会话历史。
          </div>
        ) : loadingHistory ? (
          <div className="p-4 text-center text-xs text-content-muted">正在加载历史记录...</div>
        ) : groupedConversations.length === 0 ? (
          <div className="p-4 text-center text-xs text-content-muted">
            {historySearch.trim() ? '未找到匹配的会话标题' : '暂无历史对话'}
          </div>
        ) : (
          groupedConversations.map((group) => (
            <div key={group.label} className="space-y-1">
              <div className="px-2.5 py-0.5 flex items-center justify-between text-[10.5px] font-semibold text-content-muted tracking-wider">
                <span>{group.label}</span>
                <span className="font-mono tabular-nums">{group.items.length}</span>
              </div>
              {group.items.map((conv) => {
                const active = conv.id === conversationId;
                const isEditing = editingConvId === conv.id;
                const relTime = formatRelativeTime(conv.updatedAt);
                return (
                  <div
                    key={conv.id}
                    className={`group rounded-xl text-xs transition flex items-center gap-1 pr-1 ${
                      active
                        ? 'bg-brand-soft text-brand-primary font-semibold border border-[#D4AD72]/45 border-l-[3px] border-l-[#D4AD72]'
                        : 'text-content-secondary hover:bg-surface-muted hover:text-content-primary border border-transparent'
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
                          className="flex-1 min-w-0 px-2 py-1 rounded bg-surface-page border border-line-strong text-base sm:text-xs text-content-primary outline-none"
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
                          className="flex-1 min-w-0 text-left px-2.5 py-2 flex items-start gap-2"
                        >
                          <MessageSquare className="w-3.5 h-3.5 shrink-0 mt-0.5 opacity-75" />
                          <div className="min-w-0 flex-1">
                            <div className="line-clamp-2 break-all leading-snug">
                              {conv.title || `对话 #${conv.id}`}
                            </div>
                            {relTime && (
                              <div className="mt-0.5 inline-flex items-center gap-1 text-[10px] font-mono text-content-muted">
                                <Clock className="w-2.5 h-2.5" />
                                <span>{relTime}</span>
                              </div>
                            )}
                          </div>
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
                          >
                            <Trash2 className="w-3 h-3" />
                          </button>
                        </div>
                      </>
                    )}
                  </div>
                );
              })}
            </div>
          ))
        )}
      </div>
    </div>
  );

  const artifactBodyContent = (
    <div className="flex-1 min-h-0 overflow-y-auto p-4 space-y-4">
      {!targetArtifactMsg ? (
        <div className="rounded-2xl border border-dashed border-line-strong p-6 text-center space-y-2">
          <Code2 className="w-8 h-8 mx-auto text-content-muted opacity-60" />
          <p className="text-xs font-semibold text-content-primary">暂无代码与结构化产物</p>
          <p className="text-xs text-content-muted leading-relaxed">
            向中栏发送任意算法、调试或设计问题后，提取的代码块和回答将在此自动汇总，支持一键送到代码工坊运行或存入笔记库。
          </p>
        </div>
      ) : (
        <>
          {codeArtifacts.length > 0 ? (
            <div className="space-y-2.5">
              <div className="flex items-center justify-between gap-2 flex-wrap">
                <span className="text-xs font-semibold text-content-secondary">
                  提取到 {codeArtifacts.length} 段代码
                </span>
                <div className="flex flex-wrap gap-1">
                  {codeArtifacts.map((art, i) => (
                    <button
                      key={i}
                      type="button"
                      onClick={() => setActiveCodeIdx(i)}
                      className={`px-2 py-0.5 rounded-md text-[11px] font-mono border transition-colors ${
                        activeCodeIdx === i
                          ? 'bg-[#0F1D33] text-[#E8CA96] border-[#D4AD72]/50'
                          : 'bg-surface-muted text-content-muted border-line-subtle hover:text-content-primary'
                      }`}
                    >
                      #{i + 1} {art.lang}
                    </button>
                  ))}
                </div>
              </div>

              {activeArtifact && (
                <pre className="rounded-xl bg-[#0E1116] text-[#F2EDE4] p-3 text-xs font-mono overflow-x-auto max-h-[320px] border border-white/10 leading-relaxed">
                  <code>{activeArtifact.code}</code>
                </pre>
              )}
            </div>
          ) : (
            <div className="rounded-xl bg-surface-muted/75 border border-line-subtle p-3.5 text-xs text-content-secondary leading-relaxed">
              当前聚焦回答为纯文字解析（未含代码块），你仍可一键将其整理保存到个人笔记库。
            </div>
          )}

          {targetArtifactMsg.siteLinks && targetArtifactMsg.siteLinks.length > 0 && (
            <div className="space-y-2">
              <div className="text-xs font-semibold text-content-secondary">关联学习路径</div>
              <div className="space-y-1.5">
                {targetArtifactMsg.siteLinks.map((lnk, i) => (
                  <Link
                    key={i}
                    href={lnk.href}
                    className="block p-2.5 rounded-xl bg-surface-muted/75 hover:bg-brand-soft border border-line-subtle text-xs transition-colors"
                  >
                    <div className="font-semibold text-content-primary flex items-center justify-between">
                      <span>{lnk.name}</span>
                      <ExternalLink className="w-3 h-3 text-brand-primary" />
                    </div>
                    {lnk.desc && (
                      <p className="text-[11px] text-content-muted mt-0.5 line-clamp-2">{lnk.desc}</p>
                    )}
                  </Link>
                ))}
              </div>
            </div>
          )}
        </>
      )}
    </div>
  );

  const artifactActionsContent = (
    <div className="p-4 border-t border-line-subtle space-y-2 shrink-0">
      <button
        type="button"
        disabled={!activeArtifact}
        onClick={handleSendToCodeStudio}
        className="w-full py-2.5 px-3 rounded-xl bg-[#0F1D33] hover:bg-[#1B3B6F] text-[#F7F4EE] text-xs font-bold flex items-center justify-center gap-1.5 transition-[background-color,transform] duration-150 active:scale-[0.97] disabled:opacity-45"
      >
        <Play className="w-3.5 h-3.5 text-[#D4AD72]" />
        <span>送到代码工坊运行{effectiveVipLevel < 2 ? '（进阶 VIP）' : ''}</span>
      </button>

      <div className="grid grid-cols-2 gap-2">
        <button
          type="button"
          disabled={!activeArtifact}
          onClick={() => activeArtifact && copyMessage('artifact-code', activeArtifact.code)}
          className="py-2 px-2.5 rounded-xl bg-surface-muted hover:bg-control-fill-hover border border-line-subtle text-xs font-semibold text-content-primary inline-flex items-center justify-center gap-1 transition-[background-color,transform] duration-150 active:scale-[0.97] disabled:opacity-45"
        >
          <Copy className="w-3.5 h-3.5" />
          <span>复制代码</span>
        </button>
        <button
          type="button"
          disabled={!targetArtifactMsg || savingNote}
          onClick={() => void handleSaveAsNote()}
          className="py-2 px-2.5 rounded-xl bg-[#D4AD72]/[0.18] hover:bg-[#D4AD72]/[0.28] border border-[#D4AD72]/40 text-xs font-semibold text-[#9A7234] dark:text-[#E8CA96] inline-flex items-center justify-center gap-1 transition-[background-color,transform] duration-150 active:scale-[0.97] disabled:opacity-45"
        >
          <BookmarkPlus className="w-3.5 h-3.5" />
          <span>{savingNote ? '保存中...' : '存为笔记'}</span>
        </button>
      </div>
    </div>
  );

  return (
    <div className="flex flex-col h-[calc(100dvh-64px-76px-env(safe-area-inset-bottom,0px))] lg:h-[calc(100dvh-70px)] bg-transparent text-content-primary overflow-hidden">
      <div className="flex-1 min-h-0 flex overflow-hidden">
        {/* 左栏：会话与场景控制 */}
        <aside className="hidden md:flex w-64 shrink-0 flex-col bg-white/[0.86] dark:bg-[#151921]/85 border-r border-line-subtle">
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
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
              <div className="flex-1 min-h-0">{historyListContent}</div>
            </div>
          </div>
        )}

        {/* 中栏：可审计 Agent 执行流与对话区 */}
        <div className="flex-1 min-w-0 flex flex-col">
          <header className="shrink-0 bg-white/[0.86] dark:bg-[#151921]/85 border-b border-line-subtle px-3 sm:px-5 py-2.5 flex items-center justify-between gap-2">
            <div className="flex items-center gap-2.5 min-w-0">
              <button
                type="button"
                onClick={() => setMobileHistoryOpen(true)}
                className="md:hidden p-1.5 rounded-lg bg-surface-muted text-content-secondary hover:text-content-primary shrink-0"
                aria-label="打开对话历史"
              >
                <History className="w-4 h-4" />
              </button>
              <div className="w-8 h-8 rounded-xl bg-[#0F1D33] text-[#D4AD72] border border-[#D4AD72]/35 flex items-center justify-center shrink-0">
                <Bot className="w-4 h-4" />
              </div>
              <div className="min-w-0">
                <div className="flex items-center gap-2">
                  <h1 className="text-sm sm:text-base font-bold text-content-primary truncate">
                    禾硙（Unolgy）AI 透明工作台
                  </h1>
                  <span className="hidden sm:inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-mono bg-surface-muted border border-line-subtle text-content-secondary">
                    {agentMode && effectiveVipLevel >= 1 ? 'Agent 轨迹流' : '基础对话流'}
                  </span>
                </div>
                <div className="text-[11px] text-content-muted truncate">
                  支持代码解析、实时工具轨迹审计与一键产物落库{conversationId ? ` · 会话 #${conversationId}` : ''}
                </div>
              </div>
            </div>

            <div className="flex items-center gap-1.5 shrink-0">
              <button
                type="button"
                onClick={handleNewChat}
                disabled={loading}
                className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-xs font-medium bg-surface-muted hover:bg-control-fill-hover text-content-secondary hover:text-content-primary transition-[background-color,transform] duration-150 active:scale-[0.97] disabled:opacity-50"
              >
                <Plus className="w-3.5 h-3.5" />
                <span className="hidden sm:inline">新对话</span>
              </button>
              <button
                type="button"
                onClick={() => setMobileArtifactOpen(true)}
                className="lg:hidden inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-xs font-medium bg-surface-muted text-content-primary border border-line-subtle"
              >
                <Terminal className="w-3.5 h-3.5 text-[#D4AD72]" />
                <span>产物台</span>
                {codeArtifacts.length > 0 && (
                  <span className="px-1.5 py-0.2 rounded-full bg-[#0F1D33] text-[#E8CA96] font-mono text-[10px]">
                    {codeArtifacts.length}
                  </span>
                )}
              </button>
              <button
                type="button"
                onClick={() => setArtifactOpen((v) => !v)}
                className="hidden lg:inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-xs font-medium bg-surface-muted hover:bg-brand-soft text-content-primary border border-line-subtle transition-[background-color,transform] duration-150 active:scale-[0.97]"
                title={artifactOpen ? '收起右侧产物台' : '展开右侧产物台'}
              >
                {artifactOpen ? <PanelRightClose className="w-3.5 h-3.5" /> : <PanelRightOpen className="w-3.5 h-3.5" />}
                <span>产物台</span>
              </button>
            </div>
          </header>

          {/* 对话流 */}
          <div
            ref={scrollRef}
            onScroll={event => {
              onScroll();
              if (event.currentTarget.scrollTop < 60 && older && conversationId && messages[0]) {
                void loadConversation(conversationId, messages[0].id);
              }
            }}
            className="flex-1 min-h-0 overflow-y-auto px-3 sm:px-6 py-4 space-y-4"
          >
            <div className="max-w-3xl mx-auto space-y-4">
              {older && conversationId && messages[0] && (
                <button type="button" className="block mx-auto text-sm text-brand-primary" disabled={loading}
                  onClick={() => loadConversation(conversationId, messages[0].id)}>加载更早消息</button>
              )}
              {messages.map((msg, index) => (
                <MessageWindow key={msg.id} root={scrollRef}
                  estimate={Math.min(1600, (msg.role === 'user' ? 64 : 128) + Math.ceil(msg.content.length / 38) * 24)}
                  pinned={messages.length <= 12 || streamingId === msg.id || index >= messages.length - 5}>
                  {() => {
                const isUser = msg.role === 'user';
                const isStreamingThis = streamingId === msg.id;
                const steps = msg.steps || [];
                const isTraceOpen = expandedTraces[msg.id] ?? (Boolean(msg.failed) || isStreamingThis);
                const msgCodeCount = !isUser ? extractCodeBlocks(msg.content).length : 0;

                return (
                  <div className={`flex ${isUser ? 'justify-end' : 'justify-start'}`}>
                    <div
                      className={`max-w-[94%] sm:max-w-[88%] rounded-2xl px-4 py-3 shadow-sm ${
                        isUser
                          ? 'bg-brand-primary text-content-inverse rounded-tr-sm'
                          : 'bg-surface-raised border border-line-subtle text-content-primary rounded-tl-sm'
                      }`}
                    >
                      <div className="flex items-center justify-between gap-3 mb-2">
                        <span className="inline-flex items-center gap-1.5 text-[11px] opacity-85 font-semibold">
                          {isUser ? (
                            <UserIcon className="w-3.5 h-3.5" />
                          ) : (
                            <Sparkles className="w-3.5 h-3.5 text-[#D4AD72]" />
                          )}
                          <span>{isUser ? '我' : '禾硙 AI'}</span>
                          {!isUser && msg.modelLabel && (
                            <span className="px-1.5 py-0.2 rounded bg-surface-muted text-content-muted font-mono text-[10px]">
                              {msg.offline ? '离线降级' : msg.modelLabel}
                            </span>
                          )}
                        </span>

                        {!isUser && msg.id !== 'welcome' && msg.content && (
                          <div className="flex items-center gap-2 shrink-0">
                            {msgCodeCount > 0 && (
                              <button
                                type="button"
                                onClick={() => {
                                  setFocusedMsgId(msg.id);
                                  setArtifactOpen(true);
                                  setMobileArtifactOpen(true);
                                }}
                                className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-[#D4AD72]/15 text-[11px] font-medium text-[#9A7234] dark:text-[#E8CA96] hover:bg-[#D4AD72]/25 transition-colors"
                              >
                                <Code2 className="w-3 h-3" />
                                <span>{msgCodeCount} 段代码</span>
                              </button>
                            )}
                            <button
                              type="button"
                              onClick={() => copyMessage(msg.id, msg.content)}
                              className="inline-flex items-center gap-1 text-[11px] text-content-muted hover:text-brand-primary transition-colors"
                            >
                              {copiedId === msg.id ? <Check className="w-3 h-3 text-emerald-500" /> : <Copy className="w-3 h-3" />}
                              <span>{copiedId === msg.id ? '已复制' : '复制'}</span>
                            </button>
                          </div>
                        )}
                      </div>

                      {/* 可折叠 Agent 执行轨迹时间线 */}
                      {!isUser && steps.length > 0 && (
                        <div className="mb-3 rounded-xl border border-line-subtle bg-surface-muted/70 overflow-hidden">
                          <button
                            type="button"
                            onClick={() =>
                              setExpandedTraces((prev) => ({ ...prev, [msg.id]: !isTraceOpen }))
                            }
                            className="w-full px-3 py-1.5 flex items-center justify-between text-[11px] font-semibold text-content-secondary hover:text-content-primary"
                          >
                            <span className="inline-flex items-center gap-1.5">
                              <Activity className="w-3.5 h-3.5 text-emerald-500" />
                              <span>执行轨迹 · {steps.length} 步</span>
                            </span>
                            {isTraceOpen ? (
                              <ChevronDown className="w-3.5 h-3.5" />
                            ) : (
                              <ChevronRight className="w-3.5 h-3.5" />
                            )}
                          </button>
                          {isTraceOpen && (
                            <div className="px-3 pb-2.5 pt-1 space-y-1.5 border-t border-line-subtle">
                              {steps.map((st, idx) => (
                                <div key={idx} className="flex items-start justify-between gap-2 text-[11px] leading-snug">
                                  <div className="flex items-start gap-2 min-w-0">
                                    <span
                                      className={`mt-1 w-2 h-2 rounded-full shrink-0 ${
                                        st.status === 'running'
                                          ? 'bg-amber-400 animate-pulse'
                                          : st.status === 'error'
                                          ? 'bg-rose-500'
                                          : 'bg-emerald-500'
                                      }`}
                                    />
                                    <div className="min-w-0">
                                      <span className="font-semibold text-content-primary">{st.label}</span>
                                      {st.detail && (
                                        <span className="text-content-muted ml-1.5 break-all">{st.detail}</span>
                                      )}
                                    </div>
                                  </div>
                                  {typeof st.elapsedMs === 'number' && (
                                    <span className="font-mono text-[10px] text-content-muted shrink-0 tabular-nums">
                                      {(st.elapsedMs / 1000).toFixed(1)}s
                                    </span>
                                  )}
                                </div>
                              ))}
                            </div>
                          )}
                        </div>
                      )}

                      {isUser ? (
                        <div className="text-sm whitespace-pre-wrap break-words leading-relaxed">{msg.content}</div>
                      ) : !msg.content && isStreamingThis ? (
                        <div className="text-xs text-content-muted flex items-center gap-2 py-1">
                          <Sparkles className="w-3.5 h-3.5 text-brand-primary animate-spin" />
                          <span>正在规划工具链路并生成回答...</span>
                        </div>
                      ) : (
                        <div className="prose dark:prose-invert prose-sm max-w-none text-content-primary leading-relaxed [&_code]:before:content-none [&_code]:after:content-none [&_blockquote_p]:before:content-none [&_blockquote_p]:after:content-none [&_h1]:text-base [&_h1]:my-2 [&_h2]:text-[15px] [&_h2]:my-2 [&_h3]:text-sm [&_h3]:my-1.5 [&_p]:my-2 [&_ul]:my-2 [&_ol]:my-2 [&_li]:my-0.5 [&_blockquote]:border-l-2 [&_blockquote]:border-[#D4AD72] [&_blockquote]:bg-[#D4AD72]/[0.07] [&_blockquote]:rounded-r-xl [&_blockquote]:px-3 [&_blockquote]:py-1.5 [&_blockquote]:not-italic">
                          <ReactMarkdown
                            remarkPlugins={[remarkGfm, remarkMath]}
                            rehypePlugins={[rehypeHighlight, rehypeKatex]}
                            components={{
                              code({ className, children }) {
                                return <AiCodeBlock className={className}>{children}</AiCodeBlock>;
                              },
                              table({ children }) {
                                return (
                                  <div className="my-2.5 overflow-x-auto rounded-xl border border-line-subtle bg-surface-page/60">
                                    <table className="w-full text-xs border-collapse">{children}</table>
                                  </div>
                                );
                              },
                            }}
                          >
                            {msg.content}
                          </ReactMarkdown>
                          {isStreamingThis && (
                            <span className="inline-block w-1.5 h-4 ml-1 align-middle bg-brand-primary animate-pulse rounded-xs" />
                          )}
                        </div>
                      )}

                      {/* 站内课程联动胶囊 */}
                      {!isUser && msg.siteLinks && msg.siteLinks.length > 0 && (
                        <div className="mt-3 pt-2.5 border-t border-line-subtle flex flex-wrap gap-1.5">
                          {msg.siteLinks.map((lnk, i) => (
                            <Link
                              key={i}
                              href={lnk.href}
                              className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-surface-muted hover:bg-brand-soft border border-line-subtle text-[11px] font-medium text-brand-primary dark:text-[#D4AD72] transition-colors"
                            >
                              <span>{lnk.name}</span>
                              <ExternalLink className="w-3 h-3" />
                            </Link>
                          ))}
                        </div>
                      )}

                      {/* 权威引用来源 */}
                      {!isUser && msg.citations && msg.citations.length > 0 && (
                        <div className="mt-2.5 space-y-1">
                          <div className="text-[10.5px] font-semibold text-content-muted">权威参考来源</div>
                          <div className="flex flex-wrap gap-1.5">
                            {msg.citations.slice(0, 4).map((cit, i) => (
                              <a
                                key={i}
                                href={cit.url || '#'}
                                target="_blank"
                                rel="noreferrer"
                                className="inline-flex items-center gap-1 px-2 py-1 rounded-lg bg-sky-500/10 border border-sky-500/25 text-[11px] text-sky-700 dark:text-sky-300 hover:underline max-w-[260px] truncate"
                              >
                                <Globe className="w-3 h-3 shrink-0" />
                                <span className="truncate">{cit.title}</span>
                              </a>
                            ))}
                          </div>
                        </div>
                      )}
                    </div>
                  </div>
                );
                  }}
                </MessageWindow>
              ))}
            </div>
          </div>

          {error && (
            <div className="px-3 sm:px-6 pb-2">
              <div className="max-w-3xl mx-auto px-3 py-2 rounded-xl bg-rose-500/10 border border-rose-500/30 text-xs text-rose-500 flex items-center justify-between gap-2">
                <span>{error}</span>
                <button type="button" onClick={() => setError(null)} className="p-0.5 hover:opacity-80">
                  <X className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>
          )}

          {messages.length <= 1 && (
            <div className="px-3 sm:px-6 pb-2 shrink-0">
              <div className="max-w-3xl mx-auto flex flex-wrap gap-1.5">
                {QUICK_PROMPTS.map((q) => (
                  <button
                    key={q}
                    type="button"
                    onClick={() => void sendMessage(q)}
                    disabled={loading}
                    className="text-xs px-3 py-1.5 rounded-full bg-surface-raised border border-line-subtle text-content-secondary hover:border-brand-primary hover:text-brand-primary transition-[border-color,color,transform] duration-150 active:scale-[0.97]"
                  >
                    {q}
                  </button>
                ))}
              </div>
            </div>
          )}

          {/* 输入区 + 常驻一键停止按钮 */}
          <div className="shrink-0 bg-white/[0.86] dark:bg-[#151921]/85 border-t border-line-subtle px-3 sm:px-6 py-2.5 sm:py-3">
            <div className="max-w-3xl mx-auto flex items-end gap-2">
              <textarea
                rows={1}
                value={input}
                onChange={(e) => setInput(e.target.value)}
                onKeyDown={handleKeyDown}
                placeholder="输入编程问题或粘贴报错代码（Shift + Enter 换行，Enter 发送）..."
                disabled={loading}
                className="flex-1 min-w-0 max-h-32 resize-y rounded-xl border border-line-strong bg-surface-page px-3.5 py-2.5 text-base sm:text-sm text-content-primary placeholder:text-content-muted focus:outline-none focus:border-brand-primary touch-manipulation"
              />
              {loading ? (
                <button
                  type="button"
                  onClick={handleStopGeneration}
                  className="h-10 px-4 rounded-xl bg-rose-600 hover:bg-rose-500 text-white text-xs font-semibold inline-flex items-center gap-1.5 transition-[background-color,transform] duration-150 active:scale-[0.97] shrink-0"
                >
                  <Square className="w-3.5 h-3.5 fill-current" />
                  <span>停止生成</span>
                </button>
              ) : (
                <button
                  type="button"
                  onClick={() => void sendMessage()}
                  disabled={!input.trim()}
                  aria-label="发送消息"
                  className="h-10 px-4 rounded-xl bg-brand-primary hover:bg-brand-hover text-content-inverse text-xs font-semibold inline-flex items-center gap-1.5 transition-[background-color,transform] duration-150 active:scale-[0.97] disabled:opacity-45 shrink-0"
                >
                  <Send className="w-3.5 h-3.5" />
                  <span className="hidden sm:inline">发送</span>
                </button>
              )}
            </div>
          </div>
        </div>

        {/* 右栏：实时产物与操作工作台 */}
        {artifactOpen && (
          <aside className="hidden lg:flex w-80 xl:w-96 shrink-0 flex-col bg-white/85 dark:bg-[#151921]/90 border-l border-line-subtle">
            <div className="px-4 py-3 border-b border-line-subtle flex items-center justify-between gap-2">
              <div className="flex items-center gap-2 text-xs font-bold text-content-primary">
                <Terminal className="w-4 h-4 text-[#D4AD72]" />
                <span>实时产物工作台</span>
              </div>
              {effectiveVipLevel < 2 && (
                <button
                  type="button"
                  onClick={() => openVipModal('解锁 AI 代码一键入工坊运行与一键存为正式笔记（进阶 VIP 专属）')}
                  className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-[#D4AD72]/15 text-[#9A7234] dark:text-[#E8CA96] border border-[#D4AD72]/35 text-[10.5px] font-semibold"
                >
                  <Crown className="w-3 h-3" />
                  <span>Lv.2 落库</span>
                </button>
              )}
            </div>
            {artifactBodyContent}
            {artifactActionsContent}
          </aside>
        )}

        {/* 移动端产物台底部抽屉（<lg） */}
        {mobileArtifactOpen && (
          <div className="fixed inset-0 z-[1200] lg:hidden flex flex-col justify-end">
            <div
              className="fixed inset-0 bg-black/55 backdrop-blur-xs"
              onClick={() => setMobileArtifactOpen(false)}
            />
            <div className="relative z-10 max-h-[82dvh] rounded-t-3xl bg-surface-raised border-t border-line-subtle flex flex-col shadow-2xl overflow-hidden pb-[env(safe-area-inset-bottom,0px)]">
              <div className="px-4 py-3 border-b border-line-subtle flex items-center justify-between gap-2 shrink-0">
                <div className="flex items-center gap-2 text-xs font-bold text-content-primary">
                  <Terminal className="w-4 h-4 text-[#D4AD72]" />
                  <span>实时产物工作台</span>
                  {effectiveVipLevel < 2 && (
                    <button
                      type="button"
                      onClick={() =>
                        openVipModal('解锁 AI 代码一键入工坊运行与一键存为正式笔记（进阶 VIP 专属）')
                      }
                      className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-[#D4AD72]/15 text-[#9A7234] dark:text-[#E8CA96] border border-[#D4AD72]/35 text-[10px] font-semibold"
                    >
                      <Crown className="w-3 h-3" />
                      <span>Lv.2</span>
                    </button>
                  )}
                </div>
                <button
                  type="button"
                  onClick={() => setMobileArtifactOpen(false)}
                  className="p-1.5 rounded-lg text-content-muted hover:bg-surface-muted"
                  aria-label="关闭产物抽屉"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
              {artifactBodyContent}
              {artifactActionsContent}
            </div>
          </div>
        )}
      </div>
      <SiteFooter className="shrink-0 !py-1.5 !mt-0 bg-transparent text-[11px] hidden lg:block border-t border-line-subtle" />
    </div>
  );
}
