'use client';

import { useEffect, useState, type ReactNode } from 'react';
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
  const [target, setTarget] = useState<string>(href);
  useEffect(() => { setTarget(authHref(href)); }, [href, pathname]);

  return <Link href={target} className={className} onClick={event => {
    if (event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
    // 页内切换标签或锚点时 pathname 可能不变，点击时再取一次完整地址。
    event.preventDefault();
    router.push(authHref(href));
  }}>{children}</Link>;
}
