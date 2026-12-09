import { useCallback, useEffect, useRef, useState } from 'react';
import { archiveRequest, type ArchivedConversation, type ArchivedMessage } from './archive-client';
import type { Message } from './types';

const GUEST_MSGS_KEY = 'hewei_robot_guest_msgs_v1';
const activeConvKey = (account: string) => `hewei_robot_active_conv_${account}`;

interface CachedGuestMsg {
  id: string;
  text: string;
  sender: 'user' | 'ai';
  timestamp: string;
}

function readActiveConvPref(account: string): string | null {
  try {
    return typeof window !== 'undefined' ? window.sessionStorage.getItem(activeConvKey(account)) : null;
  } catch {
    return null;
  }
}

function writeActiveConvPref(account: string, val: string): void {
  try {
    if (typeof window !== 'undefined') window.sessionStorage.setItem(activeConvKey(account), val);
  } catch {}
}

function readGuestMsgs(): Message[] | null {
  try {
    if (typeof window === 'undefined') return null;
    const raw = window.sessionStorage.getItem(GUEST_MSGS_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as CachedGuestMsg[];
    if (!Array.isArray(parsed) || parsed.length === 0) return null;
    const valid = parsed
      .filter((item) => item && typeof item.text === 'string' && item.text.trim() && (item.sender === 'user' || item.sender === 'ai'))
      .map((item) => ({
        id: item.id || `guest-${Date.now()}`,
        text: item.text,
        sender: item.sender,
        timestamp: item.timestamp ? new Date(item.timestamp) : new Date(),
      }));
    return valid.length > 0 ? valid : null;
  } catch {
    return null;
  }
}

function writeGuestMsgs(msgs: Message[]): void {
  try {
    if (typeof window === 'undefined') return;
    const clean: CachedGuestMsg[] = msgs
      .filter((m) => m.text.trim() && !m.failed && !/^welcome-/.test(m.id))
      .slice(-24)
      .map((m) => ({
        id: m.id,
        text: m.text,
        sender: m.sender,
        timestamp: m.timestamp instanceof Date ? m.timestamp.toISOString() : new Date().toISOString(),
      }));
    if (clean.length === 0) {
      window.sessionStorage.removeItem(GUEST_MSGS_KEY);
    } else {
      window.sessionStorage.setItem(GUEST_MSGS_KEY, JSON.stringify(clean));
    }
  } catch {}
}

function clearGuestMsgs(): void {
  try {
    if (typeof window !== 'undefined') window.sessionStorage.removeItem(GUEST_MSGS_KEY);
  } catch {}
}

export function welcomeMessages(): Message[] {
  return [{ id: 'welcome-1', text: '我是禾硙，陪你一起学习。\n\n可以帮你解释知识点、找站内课程，或把对话整理成笔记。', sender: 'ai', timestamp: new Date() }];
}

export function useHeweiArchive(
  account: string | null,
  authReady: boolean,
  setMessages: React.Dispatch<React.SetStateAction<Message[]>>
) {
  const [sessions, setSessions] = useState<ArchivedConversation[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [activeId, setActiveId] = useState<number | null>(null);
  const activeRef = useRef<number | null>(null);
  const ownerRef = useRef(account);
  const generation = useRef(0);
  ownerRef.current = account;

  useEffect(() => {
    if (!authReady) return;
    const current = ++generation.current;
    activeRef.current = null;
    setActiveId(null);
    setSessions([]);
    setError(null);

    if (!account) {
      setLoading(false);
      const guest = readGuestMsgs();
      setMessages(guest ?? welcomeMessages());
      return;
    }

    const pref = readActiveConvPref(account);
    if (pref === 'new') {
      setLoading(false);
      setMessages(welcomeMessages());
      return;
    }

    setLoading(true);
    void (async () => {
      try {
        const data = await archiveRequest<{ conversations: ArchivedConversation[] }>('');
        if (current !== generation.current || ownerRef.current !== account) return;
        const list = data.conversations || [];
        setSessions(list);

        let targetId: number | null = null;
        if (pref) {
          const parsedId = Number(pref);
          if (Number.isInteger(parsedId) && parsedId > 0 && list.some((s) => s.id === parsedId)) {
            targetId = parsedId;
          }
        }
        if (targetId == null && list.length > 0) {
          targetId = list[0].id;
        }
        if (targetId == null) {
          setMessages(welcomeMessages());
          return;
        }

        const msgData = await archiveRequest<{ messages: ArchivedMessage[] }>(`/${targetId}/messages`);
        if (current !== generation.current || ownerRef.current !== account) return;
        const restored = (msgData.messages || [])
          .filter((item) => item.role === 'user' || item.role === 'assistant')
          .map((item) => ({
            id: `archive-${item.id}`,
            text: item.content,
            sender: (item.role === 'user' ? 'user' : 'ai') as 'user' | 'ai',
            timestamp: new Date(item.createdAt),
          }));
        if (restored.length > 0) {
          setMessages(restored);
          activeRef.current = targetId;
          setActiveId(targetId);
          writeActiveConvPref(account, String(targetId));
        } else {
          setMessages(welcomeMessages());
        }
      } catch {
        if (current === generation.current && ownerRef.current === account) {
          setMessages(welcomeMessages());
        }
      } finally {
        if (current === generation.current && ownerRef.current === account) {
          setLoading(false);
        }
      }
    })();
  }, [account, authReady, setMessages]);

  useEffect(() => () => { generation.current++; }, []);

  const refresh = useCallback(async () => {
    if (!account) return;
    const current = generation.current;
    setLoading(true); setError(null);
    try {
      const data = await archiveRequest<{conversations: ArchivedConversation[]}>('');
      if (current === generation.current && ownerRef.current === account) setSessions(data.conversations || []);
    } catch (error) {
      if (current === generation.current) setError(error instanceof Error ? error.message : '历史加载失败');
    } finally { if (current === generation.current) setLoading(false); }
  }, [account]);

  const choose = useCallback(async (id: number) => {
    if (!account) return false;
    const current = ++generation.current;
    setLoading(true); setError(null);
    try {
      const data = await archiveRequest<{messages: ArchivedMessage[]}>(`/${id}/messages`);
      if (current !== generation.current || ownerRef.current !== account) return false;
      setMessages(data.messages.filter(item => item.role === 'user' || item.role === 'assistant').map(item => ({
        id: `archive-${item.id}`, text: item.content, sender: item.role === 'user' ? 'user' : 'ai', timestamp: new Date(item.createdAt),
      })));
      activeRef.current = id; setActiveId(id);
      writeActiveConvPref(account, String(id));
      return true;
    } catch (error) {
      if (current === generation.current) setError(error instanceof Error ? error.message : '对话加载失败');
      return false;
    } finally { if (current === generation.current) setLoading(false); }
  }, [account, setMessages]);

  const newChat = useCallback(() => {
    generation.current++;
    if (ownerRef.current) {
      writeActiveConvPref(ownerRef.current, 'new');
    } else {
      clearGuestMsgs();
    }
    activeRef.current = null; setActiveId(null); setError(null); setLoading(false); setMessages(welcomeMessages());
  }, [setMessages]);

  const save = useCallback(async (userMessage: string, assistantMessage: string) => {
    if (!account || ownerRef.current !== account || !assistantMessage.trim()) return;
    const current = generation.current;
    try {
      let id = activeRef.current;
      if (!id) {
        const created = await archiveRequest<{id: number}>('', {method: 'POST'});
        if (current !== generation.current || ownerRef.current !== account) return;
        id = created.id;
        activeRef.current = id; setActiveId(id);
      }
      writeActiveConvPref(account, String(id));
      if (current !== generation.current || ownerRef.current !== account) return;
      await archiveRequest(`/${id}/messages`, {method: 'POST', body: JSON.stringify({userMessage, assistantMessage})});
      if (current === generation.current && ownerRef.current === account) setError(null);
    } catch {
      if (current === generation.current) setError('这轮对话未能保存到账户，当前窗口仍可查看；关闭后可能丢失。');
    }
  }, [account]);

  const persistGuestMessages = useCallback((msgs: Message[]) => {
    if (ownerRef.current) return;
    writeGuestMsgs(msgs);
  }, []);

  return { sessions, loading, error, activeId, refresh, choose, newChat, save, persistGuestMessages };
}
