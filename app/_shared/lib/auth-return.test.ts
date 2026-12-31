import { expect, it } from 'vitest';
import { authHref, loginDestination } from './auth-return';

const origin = 'https://example.test';
it.each(['/profile?tab=bookmarks#likes', '/notes/12/edit?next=a%26b', '/world?focus=desk', '/'])(
  'preserves %s through login and recovery', path => {
    const login = new URL(authHref('/auth/login', { expired: 'true' }, new URL(path, origin)), origin);
    expect(login.searchParams.get('expired')).toBe('true');
    for (const page of ['/auth/register', '/auth/forgot-password'] as const) {
      const next = new URL(authHref(page, {}, login), origin);
      expect(loginDestination(new URL(authHref('/auth/login', {}, next), origin).search)).toBe(path);
    }
  });

it.each(['//other.test', 'https://other.test', '/%2Fother.test', '/a/..//other.test',
  '/auth/login', '/auth/register', '/api/user/profile', '/%ZZ', '/\\other.test'])(
  'rejects invalid destination %s', path => {
    expect(loginDestination('?callbackUrl=' + encodeURIComponent(path))).toBe('/');
  });

it('keeps the legacy redirect option and defaults to home', () => {
  expect(loginDestination('?redirect=/profile')).toBe('/profile');
  expect(loginDestination('')).toBe('/');
});
