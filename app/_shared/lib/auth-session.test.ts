import { afterEach, expect, it, vi } from 'vitest';
import { matchesSession, watchSession } from './auth-client';
import { getEffectiveVipLevel } from './vip-tiers';

afterEach(() => {
  vi.useRealTimers();
  vi.unstubAllGlobals();
});

it('coalesces cross-tab login, ignores unrelated settings and removes listeners', () => {
  vi.useFakeTimers();
  const events = new EventTarget();
  const data = new Map<string, string>();
  const storage = {
    getItem: (key: string) => data.get(key) ?? null,
    removeItem: (key: string) => data.delete(key),
  };
  vi.stubGlobal('window', Object.assign(events, { setTimeout, clearTimeout }));
  vi.stubGlobal('localStorage', storage);
  vi.stubGlobal('sessionStorage', storage);
  const changed = vi.fn();
  const stop = watchSession(changed);
  const notify = (key: string) => events.dispatchEvent(Object.assign(new Event('storage'), {
    key, storageArea: storage,
  }));
  data.set('jwt_token', 'first');
  notify('jwt_token');
  data.set('jwt_user', JSON.stringify({ id: '1' }));
  notify('jwt_user');
  vi.runAllTimers();
  expect(changed).toHaveBeenCalledTimes(1);
  expect(matchesSession('1', 'first')).toBe(true);
  data.set('jwt_token', 'second');
  data.set('jwt_user', JSON.stringify({ id: '2' }));
  notify('jwt_user');
  vi.runAllTimers();
  expect(matchesSession('1', 'first')).toBe(false);
  expect(matchesSession('1', 'second')).toBe(false);
  expect(changed).toHaveBeenCalledTimes(2);
  notify('theme');
  vi.runAllTimers();
  expect(changed).toHaveBeenCalledTimes(2);
  data.clear();
  events.dispatchEvent(new Event('pageshow'));
  expect(changed).toHaveBeenCalledTimes(3);
  stop();
  data.set('jwt_token', 'third');
  data.set('jwt_user', JSON.stringify({ id: '3' }));
  notify('jwt_user');
  vi.runAllTimers();
  expect(changed).toHaveBeenCalledTimes(3);
});

it('respects expiry and privileged roles on fallback', () => {
  expect(getEffectiveVipLevel({ vip: true, vipLevel: 2 })).toBe(2);
  expect(getEffectiveVipLevel({ vip: true, vipLevel: 3, vipExpireTime: '2001-01-01' })).toBe(0);
  expect(getEffectiveVipLevel({ vip: false, role: 'OWNER' })).toBe(3);
  expect(getEffectiveVipLevel({ vip: false, role: 'ADMIN' })).toBe(3);
});
