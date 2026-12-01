import { getAuthHeaders } from './auth-client';
import type { MasteryStatus } from './global-knowledge-graph';

export const MASTERY_STORAGE_KEY = 'partjava_global_kg_mastery_v1';

export const DEFAULT_MASTERY_SEED: Record<string, MasteryStatus> = {
  subj_Java: 'mastered',
  subj_Python: 'mastered',
  'subj_数据结构与算法': 'learning',
  subj_机器学习: 'learning',
};

const VALID_STATUSES = new Set<MasteryStatus>(['locked', 'learning', 'mastered']);

export function sanitizeMasteryRecord(raw: unknown): Record<string, MasteryStatus> {
  if (!raw || typeof raw !== 'object') return {};
  const result: Record<string, MasteryStatus> = {};
  for (const [key, val] of Object.entries(raw as Record<string, unknown>)) {
    if (typeof key === 'string' && key.trim() && VALID_STATUSES.has(val as MasteryStatus)) {
      result[key] = val as MasteryStatus;
    }
  }
  return result;
}

export function loadLocalMastery(): Record<string, MasteryStatus> {
  if (typeof window === 'undefined') {
    return { ...DEFAULT_MASTERY_SEED };
  }
  try {
    const raw = window.localStorage.getItem(MASTERY_STORAGE_KEY);
    if (!raw) return { ...DEFAULT_MASTERY_SEED };
    return { ...DEFAULT_MASTERY_SEED, ...sanitizeMasteryRecord(JSON.parse(raw)) };
  } catch {
    return { ...DEFAULT_MASTERY_SEED };
  }
}

export function saveLocalMastery(map: Record<string, MasteryStatus>): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(MASTERY_STORAGE_KEY, JSON.stringify(map));
    window.dispatchEvent(new CustomEvent('knowledge-mastery-updated', { detail: map }));
  } catch {
    // Ignore storage quota errors
  }
}

export async function fetchRemoteMastery(): Promise<Record<string, MasteryStatus> | null> {
  if (typeof window === 'undefined') return null;
  const headers = getAuthHeaders();
  if (!headers.Authorization) return null;
  try {
    const res = await fetch('/api/study/mastery', {
      headers,
      cache: 'no-store',
    });
    if (!res.ok) return null;
    const json = await res.json().catch(() => null);
    const data = json?.data ?? json;
    return sanitizeMasteryRecord(data);
  } catch {
    return null;
  }
}

export async function syncMasteryStatus(
  nodeId: string,
  status: MasteryStatus
): Promise<void> {
  if (typeof window === 'undefined') return;
  const headers = getAuthHeaders();
  if (!headers.Authorization) return;
  try {
    await fetch('/api/study/mastery', {
      method: 'PUT',
      headers: {
        'Content-Type': 'application/json',
        ...headers,
      },
      body: JSON.stringify({ nodeId, status }),
    });
  } catch {
    // Keep optimistic local state when offline or transient failure occurs
  }
}
