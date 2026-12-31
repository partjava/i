import type { Note } from './types';

export const pageSize = 20;
export const noteStorage = {
  getItem(key: string) {
    try { return sessionStorage.getItem(key); } catch { return null; }
  },
  setItem(key: string, value: string) {
    try { sessionStorage.setItem(key, value); } catch { /* 缓存不可写时仍展示服务器数据 */ }
  },
  removeItem(key: string) {
    try { sessionStorage.removeItem(key); } catch { /* 可选缓存 */ }
  },
};

export async function requestNotes(mode: 'my' | 'public', ids: string[] | null, signal?: AbortSignal): Promise<Note[]> {
  const params = new URLSearchParams({ page: '1', limit: String(pageSize) });
  if (mode === 'public') params.set('isPublic', 'true');
  if (ids) params.set('ids', ids.join(','));
  else params.set('catalog', 'true');
  const response = await fetch('/api/notes?' + params, { credentials: 'include', cache: 'no-store', signal });
  if (!response.ok) throw new Error('笔记读取失败');
  const result = await response.json();
  const rows = result?.data?.notes ?? result?.data;
  if (!Array.isArray(rows)) throw new Error('笔记格式异常');
  return rows;
}

export async function readBodies(mode: 'my' | 'public', notes: Note[], signal?: AbortSignal) {
  const result = new Map<string, Note>();
  for (let offset = 0; offset < notes.length; offset += pageSize) {
    const ids = notes.slice(offset, offset + pageSize).map(n => String(n.id ?? n._id));
    const rows = await requestNotes(mode, ids, signal);
    for (const row of rows) result.set(String(row.id ?? row._id), row);
  }
  return notes.map(n => result.get(String(n.id ?? n._id))).filter((n): n is Note => !!n);
}
