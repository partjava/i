"use client";

import React, { useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { usePathname } from 'next/navigation';
import { UserOutlined } from '@ant-design/icons';
import { Trash2, X } from 'lucide-react';
import StitchLogo from './StitchLogo';
import mobileStyles from './AiChat.mobile.module.css';
import ReactMarkdown from 'react-markdown';
import remarkGfm from 'remark-gfm';
import rehypeHighlight from 'rehype-highlight';
import { useStudyContentPage } from './StudyContentPageContext';
import { useAutoScroll } from '../hooks/useAutoScroll';
import { useAiChat } from './ai/useAiChat';
import NotePreviewModal from './ai/NotePreviewModal';

export default function AiChat() {
  const { isContentPage } = useStudyContentPage();
  const pathname = usePathname() || '';
  const [mounted, setMounted] = useState(false);

  useEffect(() => setMounted(true), []);

  // 学习内容页由右栏 AiChatPanel 承载；全屏 AI 助手页、闯关页和登录页隐藏悬浮球
  const likelyContentPage = pathname.startsWith('/study/') && pathname.split('/').length >= 5;
  const hiddenRoute =
    pathname.startsWith('/tools/ai-assistant') ||
    pathname.startsWith('/challenges') ||
    pathname.startsWith('/auth/');
  if (!mounted || isContentPage || likelyContentPage || hiddenRoute) return null;

  return <FloatingAiChat />;
}

function FloatingAiChat() {
  const ai = useAiChat();
  const [open, setOpen] = useState(false);
  const [studyRoomOpen, setStudyRoomOpen] = useState(false);
  const [introActive, setIntroActive] = useState(false);
  useEffect(() => {
    const onVisibility = (event: Event) => setStudyRoomOpen(Boolean((event as CustomEvent<boolean>).detail));
    const onIntroVisibility = (event: Event) => setIntroActive(Boolean((event as CustomEvent<boolean>).detail));
    setIntroActive(document.documentElement.hasAttribute('data-hewei-intro-active'));
    window.addEventListener('study-room-visibility', onVisibility);
    window.addEventListener('hewei-intro-visibility', onIntroVisibility);
    return () => {
      window.removeEventListener('study-room-visibility', onVisibility);
      window.removeEventListener('hewei-intro-visibility', onIntroVisibility);
    };
  }, []);

  const [pos, setPos] = useState<{ x: number; y: number } | null>(null);
  const posRef = useRef(pos);
  const draggingRef = useRef(false);
  const pendingDragRef = useRef(false);

  const getDefaultPos = () => {
    if (typeof window === 'undefined') return { x: 220, y: 76 };
    if (window.innerWidth < 768) {
      return { x: 12, y: Math.max(76, window.innerHeight - 520 - 96) };
    }
    const searchIsland =
      (document.querySelector('.liquid-glass-search')?.closest('.max-w-lg') as HTMLElement | null) ||
      (document.querySelector('.liquid-glass-search')?.parentElement as HTMLElement | null) ||
      (document.querySelector('.liquid-glass-search') as HTMLElement | null);
    if (searchIsland) {
      const rect = searchIsland.getBoundingClientRect();
      const left = Math.max(16, Math.min(window.innerWidth - 392, Math.floor(rect.left)));
      return { x: left, y: 76 };
    }
    const fallbackLeft = Math.max(16, Math.min(window.innerWidth - 392, Math.floor((window.innerWidth - 376) / 2)));
    return { x: fallbackLeft, y: 76 };
  };

  // 手机端悬浮球固定避让底部导航栏与右缘「更多」按钮
  const getMobileFloatingPos = () => {
    if (typeof window === 'undefined') return { x: 20, y: 100 };
    return {
      x: Math.max(12, window.innerWidth - 48 - 14),
      y: Math.max(76, window.innerHeight - 48 - 88),
    };
  };

  useEffect(() => {
    const handleToggle = (ev: Event) => {
      const customEv = ev as CustomEvent<{ prompt?: string; forceOpen?: boolean }>;
      const promptText = customEv?.detail?.prompt;
      const forceOpen = customEv?.detail?.forceOpen;
      setOpen((prev) => {
        const next = forceOpen || promptText ? true : !prev;
        if (next && !posRef.current) {
          setPos(getDefaultPos());
        }
        return next;
      });
      setShowHint(false);
      if (promptText) {
        setTimeout(() => {
          void ai.sendMessage(promptText);
        }, 120);
      }
    };
    window.addEventListener('toggle-ai-chat', handleToggle);
    return () => window.removeEventListener('toggle-ai-chat', handleToggle);
  }, [ai]);

  const dragStartPosRef = useRef({ x: 0, y: 0 });
  const dragStartRef = useRef<{ mx: number; my: number; ox: number; oy: number }>({ mx: 0, my: 0, ox: 0, oy: 0 });
  const containerRef = useRef<HTMLDivElement | null>(null);
  const { scrollRef, onScroll, scrollToBottom } = useAutoScroll([ai.messages, ai.loading, open]);
  const DRAG_THRESHOLD = 5;

  const [showHint, setShowHint] = useState(false);

  useEffect(() => {
    const dismissed = localStorage.getItem('ai_hint_dismissed');
    if (!dismissed) {
      const t = setTimeout(() => setShowHint(true), 2000);
      return () => clearTimeout(t);
    }
  }, []);

  useEffect(() => { posRef.current = pos; }, [pos]);

  useEffect(() => {
    const onMove = (e: MouseEvent | TouchEvent) => {
      if (!draggingRef.current) {
        if (pendingDragRef.current) {
          let mx: number;
          let my: number;
          if ('touches' in e && e.touches.length > 0) {
            e.preventDefault();
            mx = e.touches[0].clientX;
            my = e.touches[0].clientY;
          } else if ('clientX' in e) {
            mx = e.clientX;
            my = e.clientY;
          } else {
            return;
          }
          const dx = mx - dragStartPosRef.current.x;
          const dy = my - dragStartPosRef.current.y;
          if (Math.abs(dx) > DRAG_THRESHOLD || Math.abs(dy) > DRAG_THRESHOLD) {
            pendingDragRef.current = false;
            draggingRef.current = true;
            document.body.style.userSelect = 'none';
            const rect = containerRef.current?.getBoundingClientRect();
            const curPos = posRef.current || (rect ? { x: rect.left, y: rect.top } : getDefaultPos());
            dragStartRef.current = { mx, my, ox: curPos.x, oy: curPos.y };
          }
        }
        return;
      }
      let mx: number;
      let my: number;
      if ('touches' in e && e.touches.length > 0) {
        e.preventDefault();
        const t = e.touches[0];
        mx = t.clientX;
        my = t.clientY;
      } else if ('clientX' in e) {
        mx = e.clientX;
        my = e.clientY;
      } else {
        return;
      }
      const { mx: startMx, my: startMy, ox, oy } = dragStartRef.current;
      const mobile = window.innerWidth < 768;
      if (mobile && open) return;
      const rect = containerRef.current?.getBoundingClientRect();
      const nx = Math.max(8, Math.min(window.innerWidth - (mobile ? (rect?.width || 48) + 8 : 40), ox + (mx - startMx)));
      const ny = Math.max(8, Math.min(window.innerHeight - (mobile ? (rect?.height || 48) + 88 : 40), oy + (my - startMy)));
      setPos({ x: nx, y: ny });
    };

    const onUp = () => {
      draggingRef.current = false;
      pendingDragRef.current = false;
      document.body.style.userSelect = '';
    };

    window.addEventListener('mousemove', onMove);
    window.addEventListener('touchmove', onMove, { passive: false });
    window.addEventListener('mouseup', onUp);
    window.addEventListener('touchend', onUp);
    return () => {
      window.removeEventListener('mousemove', onMove);
      window.removeEventListener('touchmove', onMove);
      window.removeEventListener('mouseup', onUp);
      window.removeEventListener('touchend', onUp);
    };
  }, [open]);

  const startDrag = (clientX: number, clientY: number) => {
    pendingDragRef.current = true;
    dragStartPosRef.current = { x: clientX, y: clientY };
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Enter' && !e.shiftKey && !e.nativeEvent.isComposing) {
      e.preventDefault();
      ai.sendMessage();
    }
  };

  if (studyRoomOpen || introActive) return null;

  const isDesktop = typeof window !== 'undefined' ? window.innerWidth >= 768 : true;
  if (!open && isDesktop) return null;

  const activePos = pos || (open ? getDefaultPos() : getMobileFloatingPos());

  const panel = (
    <div
      ref={containerRef}
      className={`${mobileStyles.chatShell} ${open ? mobileStyles.chatShellOpen : ''}`}
      style={{
        left: activePos.x,
        top: activePos.y,
      }}
    >
      {!open && (
        <div className="md:hidden relative">
          {showHint && (
            <div
              data-mobile-onboarding="" className="absolute bottom-14 right-0 w-48 rounded-xl p-3 text-xs leading-relaxed shadow-xl border border-line-strong bg-surface-raised text-content-primary z-[11001]"
              style={{ animation: 'aiHintFade 0.4s ease' }}
            >
              <div className="flex items-center gap-2 mb-1.5">
                <StitchLogo size={18} />
                <span className="font-semibold">禾硙 AI 助手</span>
              </div>
              <div className="text-content-secondary text-[11px] leading-relaxed">
                💬 问我任何编程问题<br />
                📝 对话总结 → 创建笔记<br />
                📄 识别当前页面内容
              </div>
              <button
                type="button"
                onClick={() => { setShowHint(false); localStorage.setItem('ai_hint_dismissed', '1'); }}
                className="mt-2 px-2 py-0.5 rounded bg-surface-muted text-content-muted text-[11px]"
              >
                知道了
              </button>
            </div>
          )}

          <button
            type="button"
            onClick={() => { setOpen(true); setShowHint(false); localStorage.setItem('ai_hint_dismissed', '1'); }}
            aria-label="打开AI助手"
            onMouseDown={(e) => startDrag(e.clientX, e.clientY)}
            onTouchStart={(e) => {
              const t = e.touches[0];
              startDrag(t.clientX, t.clientY);
            }}
            className={`${mobileStyles.launcherBtn} flex items-center justify-center shadow-lg border border-line-strong bg-surface-raised/90 backdrop-blur-md`}
          >
            <StitchLogo size={30} />
          </button>
        </div>
      )}

      {open && (
        <div className={mobileStyles.chatPanel}>
          {/* 头部（适配素笺 × 墨砚双态书院风） */}
          <div
            onMouseDown={(e) => startDrag(e.clientX, e.clientY)}
            onTouchStart={(e) => {
              const t = e.touches[0];
              startDrag(t.clientX, t.clientY);
            }}
            className="flex items-center gap-1.5 px-3 py-2.5 shrink-0 cursor-grab select-none border-b border-white/10"
            style={{ background: 'linear-gradient(90deg, #1B3B6F 0%, #192231 100%)', color: '#F2EDE4' }}
          >
            <div className="w-7 h-7 rounded-full bg-white/15 border border-white/30 flex items-center justify-center shrink-0">
              <StitchLogo size={20} />
            </div>
            <div className="font-semibold text-sm whitespace-nowrap shrink-0">禾硙 AI 助手</div>
            <div className="flex-1 min-w-0" />
            <div className="flex items-center gap-1.5 flex-nowrap shrink-0">
              <button
                type="button"
                onClick={() => { if (window.confirm('确定清空当前对话？')) ai.clearConversation(); }}
                disabled={ai.loading}
                title="清空对话"
                className="w-7 h-7 rounded-md bg-white/15 hover:bg-white/25 text-white flex items-center justify-center transition disabled:opacity-50 shrink-0"
              >
                <Trash2 className="w-3.5 h-3.5" />
              </button>
              <button
                type="button"
                onClick={ai.summarizeAndCreateNote}
                disabled={ai.loading}
                title="总结并保存为笔记"
                className="px-2 py-1 rounded-md bg-white/15 hover:bg-white/25 text-white text-[11px] whitespace-nowrap transition disabled:opacity-50 shrink-0"
              >
                总结
              </button>
              <button
                type="button"
                onClick={ai.createNoteFromConversation}
                disabled={ai.loading}
                title="直接保存为笔记"
                className="px-2 py-1 rounded-md bg-white/15 hover:bg-white/25 text-white text-[11px] whitespace-nowrap transition disabled:opacity-50 shrink-0"
              >
                存笔记
              </button>
              <button
                type="button"
                onClick={() => { setOpen(false); setPos(null); }}
                aria-label="关闭AI助手"
                className="w-7 h-7 rounded-md hover:bg-white/15 text-white flex items-center justify-center transition shrink-0"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
          </div>

          {/* 消息滚动区 */}
          <div
            ref={scrollRef}
            onScroll={onScroll}
            className="flex-1 min-h-0 overflow-y-auto p-3 space-y-2.5"
            style={{ background: 'var(--surface-page)' }}
          >
            {ai.messages.map((m) => (
              <div
                key={m.id}
                className={`flex ${m.role === 'user' ? 'justify-end' : 'justify-start'}`}
              >
                <div className="max-w-[85%] min-w-0">
                  <div
                    className={`flex items-center mb-1 gap-1.5 ${
                      m.role === 'user' ? 'flex-row-reverse' : 'flex-row'
                    }`}
                  >
                    <div
                      className="w-6 h-6 rounded-full flex items-center justify-center shrink-0"
                      style={{
                        background: m.role === 'assistant' ? 'var(--brand-primary)' : 'var(--accent-gold)',
                        color: 'var(--content-inverse)',
                      }}
                    >
                      {m.role === 'assistant' ? <StitchLogo size={16} /> : <UserOutlined style={{ fontSize: 12 }} />}
                    </div>
                    <div className="text-[11px]" style={{ color: 'var(--content-muted)' }}>
                      {m.role === 'assistant' ? '禾硙 AI' : '我'}
                    </div>
                  </div>
                  <div
                    className="px-3 py-2 rounded-xl text-[13px] leading-relaxed border"
                    style={{
                      background: m.role === 'assistant' ? 'var(--surface-raised)' : 'var(--brand-primary)',
                      color: m.role === 'assistant' ? 'var(--content-primary)' : 'var(--content-inverse)',
                      borderColor: m.role === 'assistant' ? 'var(--line-subtle)' : 'transparent',
                      boxShadow: '0 2px 8px rgba(0, 0, 0, 0.06)',
                    }}
                  >
                    {m.role === 'assistant' ? (
                      <div className="prose dark:prose-invert prose-sm max-w-none [&_pre]:overflow-x-auto [&_pre]:rounded-lg [&_pre]:p-2.5 [&_pre]:bg-[#0E1116] [&_pre]:text-[#F2EDE4]">
                        <ReactMarkdown remarkPlugins={[remarkGfm]} rehypePlugins={[rehypeHighlight]}>
                          {m.content}
                        </ReactMarkdown>
                      </div>
                    ) : (
                      <div className="whitespace-pre-wrap break-words">{m.content}</div>
                    )}
                  </div>
                </div>
              </div>
            ))}
            {ai.loading && (
              <div className="text-xs px-1" style={{ color: 'var(--content-muted)' }}>
                AI 正在思考...
              </div>
            )}
          </div>

          {/* 输入区 */}
          <div
            className="p-2.5 border-t shrink-0"
            style={{ background: 'var(--surface-raised)', borderColor: 'var(--line-subtle)' }}
          >
            <div className="flex gap-2 items-center">
              <input
                value={ai.input}
                onChange={(e) => ai.setInput(e.target.value)}
                onKeyDown={handleKeyDown}
                placeholder="输入你的问题..."
                disabled={ai.loading}
                className="flex-1 min-w-0 px-3 py-2 rounded-lg text-sm border focus:outline-none"
                style={{
                  background: 'var(--surface-page)',
                  color: 'var(--content-primary)',
                  borderColor: 'var(--line-strong)',
                }}
              />
              <button
                type="button"
                onClick={() => { scrollToBottom(true); ai.sendMessage(); }}
                disabled={ai.loading || !ai.input.trim()}
                className="px-3.5 py-2 rounded-lg text-xs font-semibold border-none cursor-pointer disabled:opacity-45 shrink-0 transition"
                style={{
                  background: 'var(--brand-primary)',
                  color: 'var(--content-inverse)',
                }}
              >
                发送
              </button>
            </div>
          </div>
        </div>
      )}

      {ai.showPreview && ai.previewNote && (
        <NotePreviewModal
          note={ai.previewNote}
          onChange={ai.setPreviewNote}
          onClose={ai.closePreview}
          onSave={() => ai.savePreviewNote(ai.previewNote)}
          loading={ai.loading}
        />
      )}
    </div>
  );

  return createPortal(panel, document.body);
}
