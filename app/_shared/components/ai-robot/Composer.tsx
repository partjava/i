'use client';

import { useEffect, useRef, useState } from 'react';
import { SendOutlined } from '@ant-design/icons';
import styles from '../AI3DRobot.module.css';
import type { QuickAction } from './types';

export interface ComposerProps {
  isTyping: boolean;
  onStop: () => void;
  inputValue: string;
  setInputValue: (v: string) => void;
  onSend: (text: string) => void;
  onShortcut: (text: string, opts?: { explicitAgent?: string }) => void;
  /** 按当前路由动态生成的上下文快捷操作 */
  quickActions: QuickAction[];
  // 联网深搜
  enableWebSearch: boolean;
  onToggleSearch: () => void;
  // TTS 朗读
  ttsOn: boolean;
  onToggleTts: () => void;
  // 端侧语义缓存
  edgeAiOn: boolean;
  edgeStatus: 'idle' | 'loading' | 'ready' | 'error';
  edgeProgress: number;
  onToggleEdge: () => void;
  // 语音输入
  micListening: boolean;
  onToggleMic: () => void;
}

/**
 * 底部常驻直聊输入坞（Chat Dock）：快捷操作 + 开关组 + 输入 + 语音 + 发送
 */
export default function Composer(props: ComposerProps) {
  const {
    isTyping,
    inputValue,
    setInputValue,
    onSend,
    onShortcut,
    quickActions,
    enableWebSearch,
    onToggleSearch,
    ttsOn,
    onToggleTts,
    edgeAiOn,
    edgeStatus,
    edgeProgress,
    onToggleEdge,
    micListening,
    onToggleMic,
  } = props;

  const field = useRef<HTMLTextAreaElement>(null);
  const [tools, setTools] = useState(false);
  const draft = inputValue;
  useEffect(() => {
    const node = field.current;
    if (!node) return;
    node.style.height = 'auto';
    node.style.height = Math.min(node.scrollHeight + 2, 140, window.innerHeight * .25) + 'px';
  }, [draft]);
  const submit = () => {
    if (isTyping || !draft.trim()) return;
    onSend(draft);
    setTools(false);
  };

  return (
    <div
      data-composer=""
      className={`${styles.dock} absolute bottom-2 sm:bottom-4 left-1/2 -translate-x-1/2 w-full max-w-3xl px-2 sm:px-4 z-20`}
    >
      <div className={styles.composer}>
        <div className={styles.shortcuts} aria-label="学习快捷操作">
          {quickActions.map((action) => (
            <button
              key={action.label === '解释当前页' ? '讲解本页' : action.label === '找课程' ? '查找课程' : action.label}
              disabled={isTyping}
              onClick={() => onShortcut(action.text, action.opts)}
            >
              {action.label === '解释当前页' ? '讲解本页' : action.label === '找课程' ? '查找课程' : action.label}
            </button>
          ))}
        </div>

        <div className={styles.inputRow}>
          {/* 联网深搜开关 */}
          <button
            type="button"
            onClick={onToggleSearch}
            className={`px-2 py-1 sm:px-2.5 sm:py-2 rounded-lg sm:rounded-xl text-[11px] sm:text-xs font-semibold border transition-all flex items-center gap-1 flex-shrink-0 ${
              enableWebSearch ? styles.dockToggleSearchActive : styles.dockToggle
            }`}
            title="开启后可联网查找相关资料"
            aria-label={enableWebSearch ? '联网搜索：开' : '联网搜索：关'}
            aria-pressed={enableWebSearch}
          >
            <span>🌐</span>
            <span className="sm:hidden">{enableWebSearch ? '联网开' : '联网'}</span>
            <span className="hidden sm:inline">
              {enableWebSearch ? '联网搜索：开' : '联网搜索：关'}
            </span>
          </button>

          <div className={styles.moreTools} onBlur={event => {
            if (!event.currentTarget.contains(event.relatedTarget)) setTools(false);
          }}>
          <button className={styles.dockToggle} aria-label="更多工具" aria-expanded={tools} onClick={() => setTools(!tools)}><span className="hidden sm:inline">更多</span><span className="sm:hidden" aria-hidden>•••</span></button>
          {tools && <div className={styles.toolMenu}>
          {/* TTS 朗读开关（多模态输出） */}
          <button
            type="button"
            onClick={onToggleTts}
            className={`px-2 py-1 sm:px-2.5 sm:py-2 rounded-lg sm:rounded-xl text-[11px] sm:text-xs font-semibold border transition-all flex items-center gap-1 flex-shrink-0 ${
              ttsOn ? styles.dockToggleTtsActive : styles.dockToggle
            }`}
            title={ttsOn ? '语音朗读：开（回答完成后自动朗读）' : '语音朗读：关'}
            aria-pressed={ttsOn}
          >
            <span>{ttsOn ? '🔊' : '🔈'}</span>
            <span>朗读</span>
          </button>

          {/* 端侧语义缓存开关（Transformers.js，端云协同） */}
          <button
            type="button"
            onClick={onToggleEdge}
            disabled={edgeStatus === 'loading'}
            className={`px-2 py-1 sm:px-2.5 sm:py-2 rounded-lg sm:rounded-xl text-[11px] sm:text-xs font-semibold border transition-all flex items-center gap-1 flex-shrink-0 ${
              edgeAiOn ? styles.dockToggleEdgeActive : styles.dockToggle
            }`}
            title={
              edgeStatus === 'loading'
                ? `端侧模型下载中 ${edgeProgress}%（首次约120MB，之后本地缓存）`
                : '浏览器本地语义缓存（Transformers.js）：相似问题离线秒回'
            }
            aria-pressed={edgeAiOn}
          >
            <span>{edgeStatus === 'loading' ? '⏳' : '📦'}</span>
            <span>{edgeStatus === 'loading' ? `${edgeProgress}%` : '本地模型'}</span>
          </button>

          </div>}
          </div>
          <textarea
            ref={field}
            rows={1}
            aria-label="输入问题，Shift 加回车换行"
            value={draft}
            onChange={(e) => {
              setInputValue(e.target.value);
            }}
            onKeyDown={(e) => {
              if (e.key === 'Enter' && !e.shiftKey && !e.nativeEvent.isComposing && e.nativeEvent.keyCode !== 229 && !window.matchMedia('(pointer: coarse)').matches) {
                e.preventDefault();
                submit();
              }
            }}
            placeholder={
              enableWebSearch
                ? '输入问题，查找相关资料…'
                : '今天想学点什么？'
            }
            className={`flex-1 min-w-0 h-9 sm:h-10 text-sm px-3 sm:px-3.5 py-1.5 sm:py-2 rounded-xl border focus:outline-none transition-colors ${styles.dockInput}`}
          />

          {/* 语音输入麦克风（Web Speech API，多模态输入） */}
          <button
            type="button"
            onClick={onToggleMic}
            disabled={isTyping}
            className={`h-9 sm:h-10 px-2.5 sm:px-3 rounded-xl text-xs border transition-all flex-shrink-0 ${
              micListening ? `${styles.dockToggleMicActive} animate-pulse` : styles.dockToggle
            }`}
            title={micListening ? '正在聆听，点击停止' : '语音输入（普通话）'}
            aria-label={micListening ? '停止语音输入' : '开始语音输入'}
            aria-pressed={micListening}
          >
            <span>🎤</span>
          </button>

          <button
            type="button"
            aria-label={isTyping ? '停止生成' : '发送'}
            onClick={isTyping ? props.onStop : submit}
            disabled={!isTyping && !draft.trim()}
            className={`h-9 sm:h-10 px-3 sm:px-4 rounded-xl font-bold text-xs sm:text-sm shadow-md transition-all disabled:opacity-45 flex items-center gap-1 flex-shrink-0 ${styles.dockSend}`}
          >
            {isTyping ? <span aria-hidden>■</span> : <SendOutlined />}
            <span>{isTyping ? '停止' : '发送'}</span>
          </button>
        </div>
      </div>
    </div>
  );
}
