type AuthPage = '/auth/login' | '/auth/register' | '/auth/forgot-password';

export function loginDestination(search: string): string {
  const params = new URLSearchParams(search);
  const raw = params.get('callbackUrl') || params.get('redirect') || '/';
  if (!raw.startsWith('/') || raw.startsWith('//') || raw.includes('\\')) return '/';
  try {
    const url = new URL(raw, 'https://local.invalid');
    const path = decodeURIComponent(url.pathname);
    if (url.origin !== 'https://local.invalid' || path.startsWith('//') || path.includes('\\') ||
        /^\/(auth|api|_next)(\/|$)/i.test(path)) return '/';
    return url.pathname + url.search + url.hash;
  } catch {
    return '/';
  }
}

export function authHref(page: AuthPage = '/auth/login', extra: Record<string, string> = {},
  location: Pick<Location, 'pathname' | 'search' | 'hash'> = window.location) {
  const { pathname, search, hash } = location;
  const target = pathname.startsWith('/auth/') ? loginDestination(search) : pathname + search + hash;
  return page + '?' + new URLSearchParams({ ...extra, callbackUrl: target });
}
