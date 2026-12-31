'use client';

/**
 * FetchInterceptor.tsx
 * 全局 fetch 拦截器：自动为所有 /api/ 请求注入 Authorization: Bearer <token>。
 * 使用 monkey-patch 方式，所有现有组件的 fetch('/api/...') 调用无需修改。
 * 同时处理 401 响应自动登出并跳转登录页。
 */

import { authHref } from '@shared/lib/auth-return';
import { useEffect } from 'react';
import { getToken, logout } from '@shared/lib/auth-client';

// 保存原始 fetch 函数，避免重复 patch
const originalFetch = typeof window !== 'undefined' ? window.fetch.bind(window) : fetch;
let isPatched = false;

export default function FetchInterceptor() {
  useEffect(() => {
    if (isPatched || typeof window === 'undefined') return;
    isPatched = true;

    window.fetch = async (input: RequestInfo | URL, init?: RequestInit): Promise<Response> => {
      const url = new URL(input instanceof Request ? input.url : String(input), window.location.href);
      const api = (url.origin === window.location.origin || url.origin === 'http://localhost:8080')
        && url.pathname.startsWith('/api/');
      if (!api) return originalFetch(input, init);
      const token = getToken();
      const headers = new Headers(init?.headers ?? (input instanceof Request ? input.headers : undefined));
      if (token && !headers.has('Authorization')) headers.set('Authorization', `Bearer ${token}`);
      const usesSession = token && headers.get('Authorization') === `Bearer ${token}`;
      const response = await originalFetch(input, token ? { ...init, headers } : init);

      // 旧会话的响应不得改变当前登录状态，也不能交给新账号的页面处理。
      if (usesSession && token !== getToken()) {
        throw new DOMException('登录状态已变更', 'AbortError');
      }
      if (response.status === 401 && usesSession) {
        if (!['/api/auth/login', '/api/auth/register'].includes(url.pathname)) {
          logout();
          if (typeof window !== 'undefined' && !window.location.pathname.startsWith('/auth/login')) {
            window.location.href = authHref('/auth/login', { expired: 'true' });
          }
        }
      }

      return response;
    };

    return () => {
      // 组件卸载时恢复原始 fetch（开发环境 HMR 用）
      window.fetch = originalFetch;
      isPatched = false;
    };
  }, []);

  return null; // 无 UI 输出
}
