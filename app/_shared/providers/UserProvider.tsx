'use client';

import { createContext, useContext, useEffect, useState, useCallback, useRef, ReactNode } from 'react';
import { useAuth } from '@shared/hooks/useAuth';
import { getToken, getStoredUser, matchesSession, updateStoredUser } from '@shared/lib/auth-client';

interface UserData {
  id: string;
  name: string;
  email: string;
  image: string | null;
  bio?: string;
  location?: string;
  github?: string;
  twitter?: string;
  website?: string;
  role?: string;
  username?: string;
  vip?: boolean;       // 是否是 VIP 会员
  vipLevel?: number;   // 会员等级: 1=体验, 2=进阶, 3=永久共创
  vipExpireTime?: string | null; // 会员到期时间
}

interface UserContextType {
  user: UserData | null;
  updateUser: (updates: Partial<UserData>) => void;
  refreshUser: () => Promise<void>;
  loading: boolean;
}

const UserContext = createContext<UserContextType | undefined>(undefined);

export function UserProvider({ children }: { children: ReactNode }) {
  const { data: session, status } = useAuth();
  const [user, setUser] = useState<UserData | null>(null);
  const [loading, setLoading] = useState(true);

  const pending = useRef<AbortController | null>(null);
  const fetchUserData = useCallback(async () => {
    const account = session?.user;
    const token = getToken();
    if (!account || !matchesSession(account.id, token)) return;
    pending.current?.abort();
    const controller = new AbortController();
    pending.current = controller;
    const current = () => !controller.signal.aborted && matchesSession(account.id, token);
    const cached = getStoredUser();
    const fallback = cached?.id === account.id ? cached : account;
    setUser(prev => prev?.id === account.id ? prev : { ...fallback, image: fallback.image ?? null });
    setLoading(true);
    try {
      const response = await fetch('/api/user/profile', {
        cache: 'no-store', signal: controller.signal,
      });
      if (!response.ok) return;
      const raw = await response.json();
      const profile = raw?.data ?? raw;
      if (!current() || raw?.success === false || String(profile?.id) !== String(account.id)) return;
      const userData: UserData = {
        id: account.id,
        name: profile.name || fallback.name || '',
        email: account.email || '',
        image: profile.avatar ?? profile.image ?? fallback.image ?? null,
        bio: profile.bio || '',
        location: profile.location || '',
        website: profile.website || '',
        github: profile.github || '',
        role: profile.role || fallback.role || 'USER',
        username: profile.username || fallback.username || '',
        vip: profile.vip ?? fallback.vip ?? false,
        vipLevel: profile.vipLevel ?? fallback.vipLevel ?? 0,
        vipExpireTime: profile.vipExpireTime === undefined ? fallback.vipExpireTime : profile.vipExpireTime,
      };
      setUser(userData);
      updateStoredUser({
        name: userData.name, image: userData.image, role: userData.role,
        vip: userData.vip, vipLevel: userData.vipLevel, vipExpireTime: userData.vipExpireTime,
      });
    } catch {
      // 网络异常时继续使用同一账号的资料，会员有效期仍由 getEffectiveVipLevel 判断。
    } finally {
      if (pending.current === controller) {
        pending.current = null;
        setLoading(false);
      }
    }
  }, [session]);

  // 刷新用户数据
  const refreshUser = async () => {
    await fetchUserData();
  };

  // 更新用户数据
  const updateUser = (updates: Partial<UserData>) => {
    if (!session?.user || !matchesSession(session.user.id, getToken())) return;
    setUser(prev => prev?.id === session.user.id ? { ...prev, ...updates } : null);
    // 同步到 localStorage（持久化）
    updateStoredUser(updates as any);
  };

  // 监听 session 变化
  useEffect(() => {
    if (status === 'loading') {
      return;
    }

    if (status === 'authenticated' && session?.user) {
      fetchUserData();
    } else {
      // 清除用户数据
      setUser(null);
      setLoading(false);
    }
    return () => {
      pending.current?.abort();
      pending.current = null;
    };
  }, [session, status, fetchUserData]);

  return (
    <UserContext.Provider value={{ user: user?.id === session?.user?.id ? user : null, updateUser, refreshUser, loading }}>
      {children}
    </UserContext.Provider>
  );
}

export function useUser() {
  const context = useContext(UserContext);
  if (context === undefined) {
    throw new Error('useUser must be used within a UserProvider');
  }
  return context;
}