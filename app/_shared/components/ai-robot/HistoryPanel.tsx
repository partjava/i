'use client';

import { useMemo, useState } from 'react';
import { Clock, History, MessageSquare, Plus, RefreshCw, Search, X } from 'lucide-react';
import type { ArchivedConversation } from './archive-client';

function formatRobotTime(iso?: string): string {
  if (!iso) return '';
  const ts = new Date(iso).getTime();
  if (Number.isNaN(ts)) return '';
  const diffMin = Math.floor((Date.now() - ts) / 60000);
  if (diffMin < 1) return '刚刚';
  if (diffMin < 60) return `${diffMin} 分钟前`;
  const diffHr = Math.floor(diffMin / 60);
  if (diffHr < 24) return `${diffHr} 小时前`;
  return new Date(ts).toLocaleString('zh-CN', {
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
  });
}

function groupSessions(list: ArchivedConversation[]) {
  const startOfToday = new Date();
  startOfToday.setHours(0, 0, 0, 0);
  const todayMs = startOfToday.getTime();
  const weekMs = todayMs - 6 * 86400 * 1000;
  const groups: Record<string, ArchivedConversation[]> = {
    今天: [],
    '近 7 天': [],
    更早: [],
  };
  list.forEach((item) => {
    const ts = new Date(item.updatedAt).getTime();
    if (Number.isNaN(ts) || ts >= todayMs) groups['今天'].push(item);
    else if (ts >= weekMs) groups['近 7 天'].push(item);
    else groups['更早'].push(item);
  });
  return Object.entries(groups)
    .filter(([, items]) => items.length > 0)
    .map(([label, items]) => ({ label, items }));
}

export default function HistoryPanel({
  sessions,
  loading,
  error,
  signedIn,
  disabled,
  activeId,
  paperTheme = false,
  onChoose,
  onRefresh,
  onNew,
  onCurrent,
  onClose,
}: {
  sessions: ArchivedConversation[];
  loading: boolean;
  error: string | null;
  signedIn: boolean;
  disabled: boolean;
  activeId: number | null;
  paperTheme?: boolean;
  onChoose: (id: number) => void;
  onRefresh: () => void;
  onNew: () => void;
  onCurrent: () => void;
  onClose: () => void;
}) {
  const [keyword, setKeyword] = useState('');

  const filtered = useMemo(() => {
    const q = keyword.trim().toLowerCase();
    if (!q) return sessions;
    return sessions.filter((s) => (s.title || '未命名对话').toLowerCase().includes(q));
  }, [sessions, keyword]);

  const grouped = useMemo(() => groupSessions(filtered), [filtered]);

  return (
    <section
      role="dialog"
      aria-label="禾硙对话历史"
      data-no-gesture="true"
      onWheel={(e) => e.stopPropagation()}
      onTouchMove={(e) => e.stopPropagation()}
      className={`absolute inset-x-2.5 sm:inset-x-auto sm:right-5 top-2.5 sm:top-5 sm:w-[400px] md:w-[420px] z-40 max-h-[calc(100%-156px)] sm:max-h-[calc(100%-164px)] flex flex-col rounded-2xl border backdrop-blur-xl overflow-hidden ${
        paperTheme
          ? 'border-[#1B3B6F]/20 bg-white/[0.97] text-[#0F1D33] shadow-[0_18px_48px_rgba(15,29,51,0.18)]'
          : 'border-[#D4AD72]/45 bg-[#121722]/[0.97] text-[#F2EDE4] shadow-2xl'
      }`}
    >
      <div
        className={`flex items-center justify-between gap-2 px-4 py-3 border-b shrink-0 ${
          paperTheme ? 'border-slate-200/90' : 'border-white/10'
        }`}
      >
        <div className="flex items-center gap-2">
          <History className={`w-4 h-4 ${paperTheme ? 'text-[#1B3B6F]' : 'text-[#D4AD72]'}`} />
          <strong className="text-sm font-bold tracking-tight">对话历史</strong>
          {signedIn && sessions.length > 0 && (
            <span
              className={`px-1.5 py-0.5 rounded-full text-[10px] font-mono tabular-nums ${
                paperTheme
                  ? 'bg-[#EDF2FA] text-[#1B3B6F]'
                  : 'bg-white/10 text-[#E8CA96]'
              }`}
            >
              {sessions.length}
            </span>
          )}
        </div>
        <button
          type="button"
          onClick={onClose}
          aria-label="关闭对话历史"
          className={`p-1.5 rounded-lg transition-colors ${
            paperTheme
              ? 'text-slate-500 hover:text-[#0F1D33] hover:bg-slate-100'
              : 'text-slate-300 hover:text-white hover:bg-white/10'
          }`}
        >
          <X className="w-4 h-4" />
        </button>
      </div>

      <div
        className={`px-3 py-2.5 border-b space-y-2 shrink-0 ${
          paperTheme ? 'border-slate-200/90' : 'border-white/10'
        }`}
      >
        <div className="flex items-center gap-2 text-xs">
          <button
            type="button"
            disabled={disabled || loading}
            onClick={onNew}
            className={`inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg font-semibold disabled:opacity-50 transition-colors ${
              paperTheme
                ? 'bg-[#1B3B6F] text-white hover:bg-[#275091]'
                : 'bg-[#D4AD72] text-[#0E1116] hover:bg-[#e1bd82]'
            }`}
          >
            <Plus className="w-3.5 h-3.5" />
            <span>新对话</span>
          </button>
          <button
            type="button"
            onClick={onCurrent}
            className={`px-2.5 py-1.5 rounded-lg border transition-colors ${
              paperTheme
                ? 'bg-slate-100 hover:bg-slate-200/80 text-[#0F1D33] border-slate-200'
                : 'bg-white/10 hover:bg-white/15 text-[#F2EDE4] border-white/10'
            }`}
          >
            当前对话
          </button>
          {signedIn && (
            <button
              type="button"
              disabled={loading || disabled}
              onClick={onRefresh}
              className={`ml-auto inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border disabled:opacity-50 transition-colors ${
                paperTheme
                  ? 'bg-slate-50 hover:bg-slate-100 text-slate-700 border-slate-200'
                  : 'bg-white/5 hover:bg-white/10 text-slate-300 border-white/10'
              }`}
            >
              <RefreshCw className={`w-3 h-3 ${loading ? 'animate-spin' : ''}`} />
              <span>刷新</span>
            </button>
          )}
        </div>

        {signedIn && sessions.length > 0 && (
          <div className="relative">
            <Search
              className={`w-3.5 h-3.5 absolute left-2.5 top-1/2 -translate-y-1/2 pointer-events-none ${
                paperTheme ? 'text-slate-400' : 'text-slate-400'
              }`}
            />
            <input
              type="text"
              value={keyword}
              onChange={(e) => setKeyword(e.target.value)}
              placeholder="搜索历史会话标题..."
              className={`w-full pl-8 pr-7 py-1.5 rounded-lg border text-base sm:text-xs focus:outline-none ${
                paperTheme
                  ? 'bg-[#F4F5F7] border-slate-200 text-[#0F1D33] placeholder:text-slate-500 focus:border-[#1B3B6F]'
                  : 'bg-white/5 border-white/15 text-[#F2EDE4] placeholder:text-slate-400 focus:border-[#D4AD72]'
              }`}
            />
            {keyword && (
              <button
                type="button"
                onClick={() => setKeyword('')}
                className={`absolute right-2 top-1/2 -translate-y-1/2 ${
                  paperTheme ? 'text-slate-400 hover:text-[#0F1D33]' : 'text-slate-400 hover:text-white'
                }`}
                aria-label="清除搜索"
              >
                <X className="w-3 h-3" />
              </button>
            )}
          </div>
        )}
      </div>

      <div
        className="flex-1 min-h-0 overflow-y-auto overscroll-contain touch-pan-y p-3 space-y-3 text-xs sm:text-sm custom-scrollbar"
        style={{ WebkitOverflowScrolling: 'touch' }}
      >
        {!signedIn && (
          <p
            className={`p-3 rounded-xl border text-xs leading-relaxed ${
              paperTheme
                ? 'bg-slate-50 border-slate-200 text-slate-600'
                : 'bg-white/5 border-white/10 text-slate-300'
            }`}
          >
            登录后可以保存和查看该账号的历史会话。游客对话只保留在当前窗口。
          </p>
        )}
        {error && (
          <p
            role="alert"
            className={`p-2.5 rounded-xl border text-xs ${
              paperTheme
                ? 'bg-amber-50 border-amber-300 text-amber-800'
                : 'bg-amber-500/15 border-amber-400/30 text-amber-200'
            }`}
          >
            {error}
          </p>
        )}
        {loading && (
          <p
            role="status"
            className={`py-4 text-center text-xs ${paperTheme ? 'text-slate-500' : 'text-slate-300'}`}
          >
            正在加载对话…
          </p>
        )}
        {signedIn && !loading && !error && grouped.length === 0 && (
          <p
            className={`py-4 text-center text-xs ${paperTheme ? 'text-slate-500' : 'text-[#c8bba9]'}`}
          >
            {keyword.trim()
              ? '未找到匹配的会话记录'
              : '暂无已保存的会话。以前未保存的窗口对话无法从服务器恢复。'}
          </p>
        )}
        {grouped.map((group) => (
          <div key={group.label} className="space-y-1.5">
            <div
              className={`px-1 flex items-center justify-between text-[11px] font-semibold ${
                paperTheme ? 'text-slate-500' : 'text-slate-400'
              }`}
            >
              <span>{group.label}</span>
              <span className="font-mono tabular-nums">{group.items.length}</span>
            </div>
            {group.items.map((item) => {
              const isActive = activeId === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  disabled={disabled || loading}
                  onClick={() => onChoose(item.id)}
                  className={`block w-full text-left rounded-xl p-2.5 border transition-colors ${
                    paperTheme
                      ? isActive
                        ? 'border-[#1B3B6F] bg-[#EDF2FA] text-[#0F1D33]'
                        : 'border-slate-200/90 bg-[#F8FAFC] hover:bg-[#EDF2FA] text-[#0F1D33]'
                      : isActive
                        ? 'border-[#D4AD72] bg-[#D4AD72]/[0.16] text-white'
                        : 'border-white/10 bg-white/[0.03] hover:bg-white/[0.08] text-[#F2EDE4]'
                  }`}
                >
                  <div className="flex items-start gap-2">
                    <MessageSquare
                      className={`w-3.5 h-3.5 shrink-0 mt-0.5 ${
                        paperTheme ? 'text-[#1B3B6F]' : 'text-[#D4AD72]'
                      }`}
                    />
                    <div className="min-w-0 flex-1">
                      <span className="block truncate text-xs sm:text-[13px] font-medium">
                        {item.title || '未命名对话'}
                      </span>
                      <time
                        className={`mt-1 inline-flex items-center gap-1 text-[11px] font-mono ${
                          paperTheme ? 'text-slate-500' : 'text-[#c8bba9]'
                        }`}
                      >
                        <Clock className="w-3 h-3" />
                        <span>{formatRobotTime(item.updatedAt)}</span>
                      </time>
                    </div>
                  </div>
                </button>
              );
            })}
          </div>
        ))}
      </div>
    </section>
  );
}
