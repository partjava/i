'use client';

import { useEffect, useRef, useState } from 'react';
import ReactMarkdown from 'react-markdown';
import SyntaxHighlighter from 'react-syntax-highlighter';
// eslint-disable-next-line @typescript-eslint/no-var-requires
const vscDarkPlus =
  require('react-syntax-highlighter/dist/styles/vs2015').default ||
  require('react-syntax-highlighter/dist/styles/vs2015');
import remarkGfm from 'remark-gfm';
import remarkMath from 'remark-math';
import rehypeKatex from 'rehype-katex';
import { Check, Copy, Sparkles, User } from 'lucide-react';
import { useAutoScroll } from '../../hooks/useAutoScroll';
import styles from '../AI3DRobot.module.css';
import TracePanel from './TracePanel';
import type { BubbleSide, Message } from './types';

export interface ChatPanelProps {
  bubbleBoxRef: React.RefObject<HTMLDivElement>;
  messagesEndRef?: React.RefObject<HTMLDivElement>;
  bubbleSide: BubbleSide;
  isTyping: boolean;
  showHistoryMode: boolean;
  messages: Message[];
  latestAiMessage?: Message;
  latestUserMessage?: Message;
  searchStatusText: string | null;
  savingNote: boolean;
  savedNoteTip: string | null;
  onToggleHistory: () => void;
  onRetry: (text: string) => void;
  onToggleSide: () => void;
  onCollapse: () => void;
  onNavigate: (href: string) => void;
  onPreviewNote: (note: any) => void;
}

function RobotCodeBlock({
  className,
  children,
}: {
  className?: string;
  children?: React.ReactNode;
}) {
  const [copied, setCopied] = useState(false);
  const match = /language-(\w+)/.exec(className || '');
  const codeText = String(children).replace(/\n$/, '');

  if (!match && !codeText.includes('\n')) {
    return (
      <code className={`px-1.5 py-0.5 rounded text-xs font-mono ${styles.bubbleInlineCode}`}>
        {children}
      </code>
    );
  }

  const lang = match?.[1] || 'text';
  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(codeText);
      setCopied(true);
      setTimeout(() => setCopied(false), 1500);
    } catch {}
  };

  return (
    <div className={`my-2 rounded-xl overflow-hidden border ${styles.codeBox}`}>
      <div className="h-7 px-2.5 bg-[#161B22] border-b border-white/10 flex items-center justify-between text-[10px] font-mono text-slate-300 select-none">
        <span className="uppercase tracking-wider text-[#E8CA96] font-semibold">{lang}</span>
        <button
          type="button"
          onClick={() => void handleCopy()}
          className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded hover:bg-white/10 text-slate-300 hover:text-white transition-colors"
        >
          {copied ? <Check className="w-3 h-3 text-emerald-400" /> : <Copy className="w-3 h-3" />}
          <span>{copied ? '已复制' : '复制'}</span>
        </button>
      </div>
      <SyntaxHighlighter
        style={vscDarkPlus}
        language={lang}
        PreTag="div"
        customStyle={{
          margin: 0,
          background: '#0E1116',
          padding: '0.68rem 0.75rem',
          fontSize: '12px',
        }}
      >
        {codeText}
      </SyntaxHighlighter>
    </div>
  );
}

function RobotMarkdown({
  content,
  onNavigate,
}: {
  content: string;
  onNavigate: (href: string) => void;
}) {
  return (
    <ReactMarkdown
      remarkPlugins={[remarkGfm, remarkMath]}
      rehypePlugins={[rehypeKatex]}
      components={{
        a({ href, children, ...props }: any) {
          const isInternal = href && href.startsWith('/');
          return (
            <a
              href={href}
              onClick={(e) => {
                if (isInternal) {
                  e.preventDefault();
                  onNavigate(href);
                }
              }}
              target={isInternal ? undefined : '_blank'}
              rel={isInternal ? undefined : 'noopener noreferrer'}
              className={`underline font-medium ${styles.bubbleLink}`}
              {...props}
            >
              {children}
            </a>
          );
        },
        table({ children }: any) {
          return (
            <div className="my-2 overflow-x-auto rounded-lg border border-white/15">
              <table className="w-full text-xs border-collapse">{children}</table>
            </div>
          );
        },
        blockquote({ children }: any) {
          return (
            <blockquote className="my-1.5 border-l-2 border-[#D4AD72] bg-[#D4AD72]/10 rounded-r-lg px-2.5 py-1 text-xs leading-relaxed not-italic">
              {children}
            </blockquote>
          );
        },
        code({ className, children }: any) {
          return <RobotCodeBlock className={className}>{children}</RobotCodeBlock>;
        },
      }}
    >
      {content}
    </ReactMarkdown>
  );
}

/**
 * 从奶牛猫嘴巴放射出的半透明暖金毛玻璃对话窗
 * （最新放射模式 / 完整历史模式，含站内胶囊、引证卡片、笔记草稿卡）
 */
export default function ChatPanel(props: ChatPanelProps) {
  const {
    bubbleBoxRef,
    bubbleSide,
    isTyping,
    showHistoryMode,
    messages,
    latestAiMessage,
    searchStatusText,
    savingNote,
    savedNoteTip,
    onToggleHistory,
    onRetry,
    onToggleSide,
    onCollapse,
    onNavigate,
    onPreviewNote,
  } = props;
  const [copiedMsgId, setCopiedMsgId] = useState<string | null>(null);
  const { scrollRef, onScroll, scrollToBottom } = useAutoScroll([messages, searchStatusText, isTyping, showHistoryMode]);
  const prevLenRef = useRef(messages.length);

  useEffect(() => {
    if (messages.length > prevLenRef.current) {
      scrollToBottom(true);
    }
    prevLenRef.current = messages.length;
  }, [messages.length, scrollToBottom]);

  const handleCopyReply = async (id: string, text: string) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedMsgId(id);
      setTimeout(() => setCopiedMsgId(null), 1500);
    } catch {}
  };

  return (
    <div
      ref={bubbleBoxRef}
      data-no-gesture="true"
      onWheel={(e) => e.stopPropagation()}
      onPointerDown={(e) => e.stopPropagation()}
      onTouchMove={(e) => e.stopPropagation()}
      className={`${styles.bubble} absolute top-2.5 sm:top-5 ${
        bubbleSide === 'right' ? 'right-2 sm:right-5' : 'left-2 sm:left-5'
      } z-10 w-[calc(100%-1rem)] sm:w-[390px] md:w-[420px] max-h-[min(62dvh,calc(100%-156px))] sm:max-h-[min(68%,calc(100%-164px))] overflow-hidden flex flex-col backdrop-blur-xl rounded-2xl border transition-all duration-300`}
    >
      {/* 顶部栏：状态灯 + 标题 + 模式按钮 */}
      <div className={styles.bubbleHeader}>
        <div className="flex items-center space-x-2 min-w-0">
          <span className="relative flex h-2.5 w-2.5 flex-shrink-0">
            <span
              className={`${isTyping ? 'animate-ping' : 'hidden'} absolute inline-flex h-full w-full rounded-full opacity-40 ${
                isTyping ? 'bg-amber-500' : 'bg-emerald-500'
              }`}
            />
            <span
              className={`relative inline-flex rounded-full h-2.5 w-2.5 ${
                isTyping ? 'bg-amber-500' : 'bg-emerald-500'
              }`}
            />
          </span>
          <span className={`text-xs sm:text-sm font-bold truncate ${styles.bubbleTitle}`}>
            禾硙 · 学习助手
          </span>
        </div>

        <div className="flex items-center space-x-1.5 flex-shrink-0">
          <button
            onClick={onToggleHistory}
            className={`px-2 py-0.5 rounded text-[11px] border transition-all ${
              showHistoryMode ? `font-semibold ${styles.bubbleBtnActive}` : styles.bubbleBtn
            }`}
            title="查看最新回复或完整对话"
          >
            对话历史
          </button>
          <button
            onClick={onToggleSide}
            className={`hidden sm:inline-flex px-1.5 py-0.5 rounded text-[11px] border transition-all ${styles.bubbleBtn}`}
            title="调整聊天窗位置"
          >
            {bubbleSide === 'right' ? '◀左' : '右▶'}
          </button>
          <button
            onClick={onCollapse}
            className={`px-1.5 py-0.5 rounded text-[11px] border transition-all ${styles.bubbleBtn}`}
            title="收起对话"
          >
            ─
          </button>
        </div>
      </div>

      {/* 内容区（始终展示完整上下文流，思考中与回复后均可自由上下滚动） */}
      <div
        ref={scrollRef}
        onScroll={onScroll}
        className={`flex-1 min-h-0 overflow-y-auto overscroll-contain touch-pan-y p-3 space-y-3 text-xs sm:text-[13px] custom-scrollbar ${styles.bubbleBody}`}
        style={{ WebkitOverflowScrolling: 'touch' }}
      >
        {messages.map((msg) => {
          const isUser = msg.sender === 'user';
          const isLatestAi = !isUser && latestAiMessage?.id === msg.id;
          const isStreamingThis = isLatestAi && isTyping;
          const timeStr = msg.timestamp
            ? new Date(msg.timestamp).toLocaleTimeString('zh-CN', {
                hour: '2-digit',
                minute: '2-digit',
              })
            : '';

          if (isUser) {
            return (
              <div key={msg.id} className="flex justify-end">
                <div className={`max-w-[88%] px-3 py-1.5 rounded-xl border text-xs ${styles.userPill}`}>
                  <span className="inline-flex items-center gap-1 opacity-70 mr-1">
                    <User className="w-3 h-3" />
                    <span>你:</span>
                  </span>
                  {msg.text}
                </div>
              </div>
            );
          }

          return (
            <div key={msg.id} className="space-y-2.5">
              {/* 工具执行状态提示（仅挂载到当前正在生成的这轮回复上方） */}
              {isStreamingThis && searchStatusText && (
                <div className={`flex items-center space-x-2 px-3 py-2 rounded-xl border text-xs animate-pulse ${styles.statusPill}`}>
                  <span>⚡</span>
                  <span>{searchStatusText}</span>
                </div>
              )}

              {(msg.text || isStreamingThis || (msg.agentSteps && msg.agentSteps.length > 0)) && (
                <div className="space-y-2.5">
                  {msg.text && !isStreamingThis && (
                    <div className="flex items-center justify-between gap-2 text-[11px] opacity-80">
                      <span className="inline-flex items-center gap-1 font-semibold">
                        <Sparkles className="w-3 h-3 text-[#D4AD72]" />
                        <span>禾硙回答</span>
                        {timeStr && <span className="font-mono opacity-75 ml-1">{timeStr}</span>}
                      </span>
                      <button
                        type="button"
                        onClick={() => void handleCopyReply(msg.id, msg.text)}
                        className={`inline-flex items-center gap-1 px-1.5 py-0.5 rounded border text-[10.5px] ${styles.bubbleBtn}`}
                      >
                        {copiedMsgId === msg.id ? (
                          <Check className="w-3 h-3 text-emerald-500" />
                        ) : (
                          <Copy className="w-3 h-3" />
                        )}
                        <span>{copiedMsgId === msg.id ? '已复制' : '复制'}</span>
                      </button>
                    </div>
                  )}

                  {msg.notice && (
                    <p role="status" className={`text-xs ${styles.noticeText}`}>
                      {msg.notice}
                    </p>
                  )}
                  {msg.failed && msg.retryText && (
                    <button
                      disabled={isTyping}
                      onClick={() => onRetry(msg.retryText!)}
                      className={`px-3 py-1 rounded-lg border ${styles.retryBtn}`}
                    >
                      重试这次提问
                    </button>
                  )}

                  <TracePanel steps={msg.agentSteps || []} offline={msg.offline} />

                  <div
                    className={`prose prose-sm max-w-none leading-relaxed ${styles.bubbleProse} ${
                      isStreamingThis ? styles.streamingText : ''
                    }`}
                  >
                    <RobotMarkdown
                      content={msg.text || (isStreamingThis ? '喵呜~ 正在思考中...' : '')}
                      onNavigate={onNavigate}
                    />
                    {isStreamingThis && msg.text && (
                      <span className={styles.inkCaret} aria-hidden="true" />
                    )}
                  </div>

                  {/* 站内课程直达胶囊 */}
                  {msg.siteLinks && msg.siteLinks.length > 0 && (
                    <div className={`pt-2 border-t ${styles.bubbleDivider}`}>
                      <div className={`text-[11px] font-semibold mb-1.5 flex items-center gap-1 ${styles.bubbleAccent}`}>
                        <span>相关课程</span>
                      </div>
                      <div className="flex flex-wrap gap-1.5">
                        {msg.siteLinks.map((lnk, i) => (
                          <button
                            key={i}
                            onClick={() => onNavigate(lnk.href)}
                            className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-xs border transition-all font-medium ${styles.coursePill}`}
                          >
                            <span>📖 {lnk.name}</span>
                            <span className="opacity-75">→</span>
                          </button>
                        ))}
                      </div>
                    </div>
                  )}

                  {/* 联网深搜引证卡片 */}
                  {msg.citations && msg.citations.length > 0 && (
                    <div className={`pt-2 border-t ${styles.bubbleDivider}`}>
                      <div className={`text-[11px] font-semibold mb-1.5 flex items-center gap-1 ${styles.citationHeading}`}>
                        <span>
                          {msg.citations.every((cite) => cite.source === 'recommended')
                            ? '推荐文档（非实时搜索）'
                            : '搜索参考资料'}
                        </span>
                      </div>
                      <div className="space-y-1.5">
                        {msg.citations.map((cite) => (
                          <a
                            key={cite.index}
                            href={cite.url}
                            target="_blank"
                            rel="noopener noreferrer"
                            className={`block p-2 rounded-xl border transition-all group ${styles.citationCard}`}
                          >
                            <div className="flex items-center justify-between gap-2">
                              <span className={`text-xs font-semibold group-hover:underline truncate ${styles.citationTitle}`}>
                                [{cite.index}] {cite.title}
                                <small className="ml-1 opacity-75">
                                  {cite.source === 'recommended'
                                    ? '推荐链接'
                                    : cite.contentFetched
                                    ? '已读取正文'
                                    : '搜索摘要'}
                                </small>
                              </span>
                              <span className={`text-[10px] px-1.5 py-0.5 rounded font-mono flex-shrink-0 ${styles.citationBadge}`}>
                                {cite.domain} ↗
                              </span>
                            </div>
                            {cite.snippet && (
                              <p className={`text-[11px] line-clamp-2 mt-1 ${styles.citationSnippet}`}>
                                {cite.snippet}
                              </p>
                            )}
                          </a>
                        ))}
                      </div>
                    </div>
                  )}

                  {/* 笔记草稿卡片 */}
                  {msg.noteDraft && (
                    <div className={`p-3 rounded-xl border space-y-2 ${styles.draftCard}`}>
                      <div className="flex items-center justify-between">
                        <span className={`text-xs font-bold ${styles.bubbleAccent}`}>笔记草稿</span>
                        <span className={`text-[10px] px-2 py-0.5 rounded-full ${styles.draftBadge}`}>
                          {msg.noteDraft.category} · {msg.noteDraft.technology}
                        </span>
                      </div>
                      <div className={`text-xs font-semibold truncate ${styles.draftTitle}`}>
                        《{msg.noteDraft.title}》
                      </div>
                      <div className="flex flex-wrap items-center gap-2 pt-1">
                        <button
                          onClick={() => onPreviewNote(msg.noteDraft)}
                          disabled={savingNote}
                          className={styles.previewButton}
                        >
                          预览并保存
                        </button>
                        <span className={`text-xs ${styles.draftHint}`}>确认内容后，再保存到我的笔记。</span>
                      </div>
                      {savedNoteTip && isLatestAi && (
                        <div className={`flex items-center justify-between text-xs pt-1 ${styles.savedTip}`}>
                          <span>{savedNoteTip}</span>
                          <button onClick={() => onNavigate('/notes')} className="underline hover:opacity-80">
                            前往笔记中心查看 →
                          </button>
                        </div>
                      )}
                    </div>
                  )}
                </div>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}
