'use client';

import { useEffect, useState, type ReactNode, type SyntheticEvent } from 'react';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { authHref } from '@shared/lib/auth-return';

export default function AuthLink({ href, children, className }: {
  href: NonNullable<Parameters<typeof authHref>[0]>;
  children: ReactNode;
  className?: string;
}) {
  const pathname = usePathname();
  const router = useRouter();
  const [target, setTarget] = useState<string | null>(null);
  useEffect(() => {
    const refresh = () => setTarget(authHref(href));
    refresh();
    window.addEventListener('hashchange', refresh);
    window.addEventListener('popstate', refresh);
    return () => {
      window.removeEventListener('hashchange', refresh);
      window.removeEventListener('popstate', refresh);
    };
  }, [href, pathname]);

  // 静态页面还没有当前查询参数时，先占位，避免浏览器提前打开不带回跳地址的链接。
  if (!target) return <span className={className} aria-disabled="true">{children}</span>;

  // replaceState 不触发 popstate，浏览器原生打开新标签和复制链接前也要读取当前地址。
  const refreshLink = (event: SyntheticEvent<HTMLAnchorElement>) => {
    event.currentTarget.href = authHref(href);
  };
  return <Link href={target} className={className} prefetch={false}
    onPointerDown={refreshLink} onAuxClick={refreshLink} onContextMenu={refreshLink}
    onFocus={refreshLink} onClick={event => {
      refreshLink(event);
      if (event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
      event.preventDefault();
      router.push(authHref(href));
    }}>{children}</Link>;
}
