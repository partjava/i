'use client';

import { useState, useCallback, useRef, useEffect } from 'react';
import { usePathname } from 'next/navigation';
import { useAuth } from '../../hooks/useAuth';
import { conversationText, conversationHistory, buildPageStorageKey, sanitizeLegacyAssistantText } from './conversation';
import { collectCurrentPageContext } from '../ai-robot/types';
import { streamSsePost } from '../../lib/ai-sse-client';

export interface Message {
  id: string;
  role: 'user' | 'assistant';
  content: string;
  failed?: boolean;
}

const STORAGE_KEY = 'ai_chat_messages_v2';

const WELCOME_MESSAGE: Message[] = [
  { id: 'welcome', role: 'assistant', content: '你好！我是禾硙 AI 助手，基于当前页面内容为你解答，有什么我可以帮你的？' },
];

function loadInitialMessages(key: string): Message[] {
  if (typeof window === 'undefined') return WELCOME_MESSAGE;
  try {
    const saved = sessionStorage.getItem(key);
    if (saved) {
      const parsed = JSON.parse(saved);
      if (Array.isArray(parsed) && parsed.length > 0 && parsed.every((m: any) => m && typeof m.content === 'string')) {
        return parsed.map((m: Message) => ({
          ...m,
          content: m.role === 'assistant' ? sanitizeLegacyAssistantText(m.content) : m.content,
        }));
      }
    }
  } catch {}
  return WELCOME_MESSAGE;
}

export function useAiChat() {
  const { data: session, status } = useAuth();
  const pathname = usePathname();
  const userScope = status === 'authenticated' ? session?.user.id : status;
  const storageKey = buildPageStorageKey(STORAGE_KEY, userScope, pathname);
  const ownerRef = useRef(storageKey);
  ownerRef.current = storageKey;
  const requestRef = useRef<AbortController | null>(null);
  const [messages, setMessages] = useState<Message[]>(WELCOME_MESSAGE);
  useEffect(() => {
    requestRef.current?.abort();
    requestRef.current = null;
    setLoading(false);
    setShowPreview(false);
    setPreviewNote(null);
    setMessages(status === 'loading' ? WELCOME_MESSAGE : loadInitialMessages(storageKey));
    return () => { requestRef.current?.abort(); };
  }, [storageKey, status]);
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);
  const [showPreview, setShowPreview] = useState(false);
  const [previewNote, setPreviewNote] = useState<any>(null);

  const persist = useCallback((msgs: Message[]) => {
    try { sessionStorage.setItem(storageKey, JSON.stringify(msgs)); } catch {}
  }, [storageKey]);

  const appendMessage = useCallback((msg: Message) => {
    setMessages(prev => {
      const next = [...prev, msg];
      persist(next);
      return next;
    });
  }, [persist]);

  // 清空对话，回到欢迎语
  const clearConversation = useCallback(() => {
    setMessages(WELCOME_MESSAGE);
    persist(WELCOME_MESSAGE);
  }, [persist]);

  const collectPageContent = () => collectCurrentPageContext().contextText;

  const collectConversationText = () => {
    return conversationText(messages);
  };

  const sendMessage = async (textOverride?: string) => {
    const text = (textOverride ?? input).trim();
    if (!text || requestRef.current || loading || status === 'loading') return;
    const owner = storageKey;
    const request = new AbortController();
    requestRef.current = request;
    const userMsg: Message = { id: Date.now().toString(), role: 'user', content: text };
    const aiMsgId = `${Date.now()}-ai`;
    const historySnapshot = conversationHistory(messages);
    appendMessage(userMsg);
    if (textOverride === undefined) setInput('');
    setLoading(true);
    let streamedReply = '';
    let hasCreatedBubble = false;
    let streamErrorMsg: string | null = null;

    const upsertAiBubble = (content: string, failed = false, shouldPersist = false) => {
      if (request.signal.aborted || ownerRef.current !== owner) return;
      setMessages((prev) => {
        const exists = prev.some((m) => m.id === aiMsgId);
        const next = exists
          ? prev.map((m) => (m.id === aiMsgId ? { ...m, content, failed } : m))
          : [...prev, { id: aiMsgId, role: 'assistant' as const, content, failed }];
        if (shouldPersist) persist(next);
        return next;
      });
    };

    try {
      const rawCtx = collectPageContent();
      const pageCtx = rawCtx
        ? `【作用域约束：仅围绕当前打开页面的知识内容作答，忽略与本页无关的其他页面记忆】\n${rawCtx}`
        : '';
      const body = { message: text, history: historySnapshot, pageContext: pageCtx };

      await streamSsePost('/api/ai/chat/stream', body, {}, request.signal, {
        onToken: (chunk) => {
          streamedReply += chunk;
          hasCreatedBubble = true;
          upsertAiBubble(streamedReply, false, false);
        },
        onDone: (payload) => {
          const finalText = payload.reply || streamedReply;
          if (finalText) {
            hasCreatedBubble = true;
            upsertAiBubble(finalText, false, true);
          }
        },
        onError: (msg) => {
          streamErrorMsg = msg;
        },
      });

      if (streamErrorMsg && !hasCreatedBubble) {
        upsertAiBubble(streamErrorMsg, true, true);
      } else if (!hasCreatedBubble && !request.signal.aborted && ownerRef.current === owner) {
        upsertAiBubble('抱歉，未收到回复', true, true);
      } else if (hasCreatedBubble && streamedReply) {
        upsertAiBubble(streamedReply, false, true);
      }
    } catch {
      if (!request.signal.aborted && ownerRef.current === owner) {
        upsertAiBubble(streamedReply || streamErrorMsg || '请求失败，请稍后重试', !streamedReply, true);
      }
    } finally {
      if (requestRef.current === request) { requestRef.current = null; setLoading(false); }
    }
  };

  // 调用 AI 生成笔记（期望返回 JSON 包含 title 和 content），失败则直接用原文
  const summarizeAndCreateNote = async () => {
    if (loading || requestRef.current || status === 'loading') return;
    const conversationText = collectConversationText();
    const pageContent = collectPageContent();
    const text = conversationText.trim() || pageContent;
    if (!text) {
      appendMessage({ id: 'sys-' + Date.now(), role: 'assistant', content: '当前没有对话内容，也没有检测到学习页面内容，无法生成笔记' });
      return;
    }

    const owner = storageKey;
    const request = new AbortController();
    requestRef.current = request;
    setLoading(true);
    try {
      const hasPage = Boolean(pageContent && pageContent.trim());
      const hasConv = Boolean(conversationText && conversationText.trim());
      const combinedSource =
        hasPage && hasConv
          ? `【第一部分：当前打开页面的正文与代码块（必须重点读取并保留其中的代码框架/实现）】\n${pageContent}\n\n【第二部分：当前AI伴学对话记录】\n${conversationText}`
          : hasPage
          ? pageContent
          : conversationText;

      const contentKind =
        hasPage && hasConv
          ? '当前学习页面内容（含页面代码）与对话记录'
          : hasPage
          ? '当前学习页面内容（含页面代码）'
          : '以下对话内容';

      const prompt = `你是学习笔记助手。请把${contentKind}整理为一条高质量的学习笔记，使用 Markdown 格式，返回严格的JSON对象（不要包含\`\`\`json标记）。

核心排版与内容要求：
1. **必须读取并包含当前页面中的代码块/代码框架**：如果页面或对话中包含代码，请务必在笔记中使用 \`\`\`python 或对应语言代码块完整整理出来（如果是练习题代码框架，可以结合核心原理补全关键实现或加上清晰注释）。
2. **严禁滥用代码块包裹简短变量名**：像 \`v_new\`、\`P(s,a,s')\`、\`-inf\` 这类短变量或行内公式必须直接嵌在句子里作为行内代码，绝不能单独拆成多行代码块。
3. **结构紧凑清晰**：使用 \`##\` 分节、列表与加粗重点。

JSON字段要求：
- title: 精准简短的标题（不超过30字，优先贴合当前打开页面的章节与练习主题）
- content: 结构清晰的笔记正文（Markdown格式）
- category: 分类（如：算法、前端、后端、数据库、AI、工具、安全）
- technology: 涉及的技术（如：React, Java, Python, SQL）
- subcategory: 子分类（可选，留空字符串也行）
- tags: 标签数组（如：["强化学习","MDP","动态规划"]）
- isPublic: 是否公开（true或false）

只返回一个JSON对象，不要extra文字。

待整理的原始内容：
${combinedSource}`;
      const res = await fetch('/api/ai/chat', {
        method: 'POST',
        signal: request.signal,
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ message: prompt }),
      });

      if (!res.ok) throw new Error('摘要请求失败');
      const data = await res.json();
      const reply = data?.reply || '';

      // 解析 JSON，多重容错策略
      let parsed: any = null;
      const tryParseJson = (s: string): any => {
        // 1) 去掉 ```json ... ``` 包裹
        let clean = s;
        const mdJson = s.match(/```(?:json)?\s*\n?([\s\S]*?)```/);
        if (mdJson) clean = mdJson[1].trim();

        // 2) 找到最外层 { 的配对 }
        const start = clean.indexOf('{');
        if (start >= 0) {
          let depth = 0, inStr = false, esc = false;
          for (let i = start; i < clean.length; i++) {
            const ch = clean[i];
            if (esc) { esc = false; continue; }
            if (ch === '\\') { esc = true; continue; }
            if (ch === '"') { inStr = !inStr; continue; }
            if (inStr) continue;
            if (ch === '{') depth++;
            else if (ch === '}') { depth--; if (depth === 0) { clean = clean.slice(start, i + 1); break; } }
          }
        }

        // 3) 尝试直接 parse
        try { return JSON.parse(clean); } catch {}

        // 4) 替换中文引号再试
        try { return JSON.parse(clean.replace(/“/g, '"').replace(/”/g, '"')); } catch {}

        // 5) 修复常见 JSON 瑕疵：尾部多余逗号、未转义换行
        try {
          const fixed = clean
            .replace(/,\s*}/g, '}')
            .replace(/,\s*]/g, ']')
            .replace(/\n/g, '\\n');
          return JSON.parse(fixed);
        } catch {}

        throw new Error('all parse strategies failed');
      };

      try {
        parsed = tryParseJson(reply);
      } catch {
        // 最终兜底：用正则从原始回复中摘字段
        const getStr = (key: string) => {
          const m = reply.match(new RegExp(`"${key}"\\s*:\\s*"((?:[^"\\\\]|\\\\.)*)"`));
          return m ? m[1].replace(/\\"/g, '"').replace(/\\n/g, '\n') : '';
        };
        const getBool = (key: string) => {
          const m = reply.match(new RegExp(`"${key}"\\s*:\\s*(true|false)`));
          return m ? m[1] === 'true' : false;
        };
        const getArr = (key: string) => {
          const m = reply.match(new RegExp(`"${key}"\\s*:\\s*\\[([^\\]]*)\\]`));
          if (!m) return [];
          return m[1].split(',').map((s: string) => s.replace(/["\s]/g, '')).filter(Boolean);
        };
        parsed = {
          title: getStr('title') || `笔记-${new Date().toLocaleString()}`,
          content: getStr('content') || reply,
          category: getStr('category') || '',
          technology: getStr('technology') || '',
          subcategory: getStr('subcategory') || '',
          tags: getArr('tags'),
          isPublic: getBool('isPublic'),
        };
      }

      // 填充默认字段并规范化
      const notePayload = {
        title: (parsed.title && String(parsed.title).trim()) || `笔记-${new Date().toLocaleString()}`,
        content: parsed.content || reply,
        category: parsed.category || '',
        technology: parsed.technology || '',
        subcategory: parsed.subcategory || '',
        tags: Array.isArray(parsed.tags) ? parsed.tags.map(String) : (parsed.tags ? String(parsed.tags).split(/[，,\s]+/).filter(Boolean) : []),
        isPublic: typeof parsed.isPublic === 'boolean' ? parsed.isPublic : (parsed.is_public === true || parsed.isPublic === 'true')
      };

      if (request.signal.aborted || ownerRef.current !== owner) return;
      setPreviewNote(notePayload);
      setShowPreview(true);
      return;
    } catch (err: any) {
      if (request.signal.aborted || ownerRef.current !== owner) return;
      appendMessage({ id: 'sys-' + Date.now(), role: 'assistant', content: `笔记创建失败：${err?.message || String(err)}` });
    } finally {
      if (requestRef.current === request) { requestRef.current = null; setLoading(false); }
    }
  };

  // 直接把当前对话原文作为笔记创建
  const createNoteFromConversation = async () => {
    if (loading || status === 'loading') return;
    const conversationText = collectConversationText();
    const pageContent = collectPageContent();
    const text = conversationText.trim() || pageContent;
    if (!text) {
      appendMessage({ id: 'sys-' + Date.now(), role: 'assistant', content: '当前没有对话内容，也没有检测到学习页面内容，无法创建笔记' });
      return;
    }

    setLoading(true);
    try {
      const fullText = conversationText.trim() && pageContent
        ? `${conversationText}\n\n---\n当前页面内容:\n${pageContent}`
        : text;
      const payload = {
        title: `笔记 - ${new Date().toLocaleString()}`,
        content: fullText
      };

      setPreviewNote(payload);
      setShowPreview(true);
      return;
    } catch (err: any) {
      appendMessage({ id: 'sys-' + Date.now(), role: 'assistant', content: `笔记创建失败：${err?.message || String(err)}` });
    } finally {
      setLoading(false);
    }
  };

  const closePreview = () => {
    setShowPreview(false);
    setPreviewNote(null);
  };

  const savePreviewNote = async (note: any) => {
    if (loading || requestRef.current || status === 'loading') return;
    const owner = storageKey;
    const request = new AbortController();
    requestRef.current = request;
    setLoading(true);
    try {
      const payload = {
        title: note.title || `笔记 - ${new Date().toLocaleString()}`,
        content: note.content || '',
        category: note.category || '',
        technology: note.technology || '',
        subcategory: note.subcategory || '',
        tags: Array.isArray(note.tags) ? note.tags : (typeof note.tags === 'string' ? note.tags.split(/[,，\s]+/).filter(Boolean) : []),
        isPublic: !!note.isPublic
      };

      const res = await fetch('/api/notes', {
        method: 'POST',
        signal: request.signal,
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });

      if (!res.ok) {
        const err = await res.json().catch(() => null);
        throw new Error(err?.message || '创建笔记失败');
      }

      if (request.signal.aborted || ownerRef.current !== owner) return;
      appendMessage({ id: 'sys-' + Date.now(), role: 'assistant', content: '笔记已创建成功' });
      closePreview();
    } catch (err: any) {
      if (request.signal.aborted || ownerRef.current !== owner) return;
      appendMessage({ id: 'sys-' + Date.now(), role: 'assistant', content: `笔记创建失败：${err?.message || err}` });
    } finally {
      if (requestRef.current === request) { requestRef.current = null; setLoading(false); }
    }
  };

  return {
    messages,
    input,
    setInput,
    loading,
    sendMessage,
    clearConversation,
    showPreview,
    previewNote,
    setPreviewNote,
    closePreview,
    savePreviewNote,
    summarizeAndCreateNote,
    createNoteFromConversation,
  };
}
