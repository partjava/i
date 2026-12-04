import { getAuthHeaders } from '@shared/lib/auth-client';

/**
 * 后台管理通用请求封装（自动携带 JWT 并在非 2xx 时提取后端错误说明）
 */
export async function adminApi(url: string, options?: RequestInit) {
  const res = await fetch(url, {
    ...options,
    headers: {
      'Content-Type': 'application/json',
      ...getAuthHeaders(),
      ...(options?.headers || {}),
    },
  });
  const text = await res.text();
  let json: any = null;
  if (text) {
    try {
      json = JSON.parse(text);
    } catch {
      json = null;
    }
  }
  if (!res.ok) {
    const errMsg = json?.message || json?.error || `请求失败 (${res.status})`;
    throw new Error(errMsg);
  }
  if (json && json.success === false) {
    throw new Error(json.message || '操作失败');
  }
  return json;
}

/** 安全解包 ApiResponse：{ success, data, message } -> data */
export function unwrap<T = any>(r: any): T {
  return (r?.data ?? r) as T;
}

/** 格式化文件字节大小 */
export function formatBytes(bytes?: number | null): string {
  const val = Number(bytes || 0);
  if (!Number.isFinite(val) || val <= 0) return '0 B';
  if (val < 1024) return `${val} B`;
  if (val < 1024 * 1024) return `${(val / 1024).toFixed(1)} KB`;
  if (val < 1024 * 1024 * 1024) return `${(val / (1024 * 1024)).toFixed(1)} MB`;
  return `${(val / (1024 * 1024 * 1024)).toFixed(2)} GB`;
}

/** 格式化秒级时长 */
export function formatDurationSeconds(seconds?: number | null): string {
  const total = Math.max(0, Number(seconds || 0));
  if (total < 60) return `${total} 秒`;
  const mins = Math.floor(total / 60);
  if (mins < 60) return `${mins} 分钟`;
  const hrs = Math.floor(mins / 60);
  const remMins = mins % 60;
  return remMins > 0 ? `${hrs} 小时 ${remMins} 分` : `${hrs} 小时`;
}
