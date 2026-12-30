import { getAuthHeaders } from './auth-client';

export interface VideoLesson {
  id: number;
  courseId: number;
  lessonOrder: number;
  title: string;
  rawTitle?: string;
  sourceType?: string;
  bvid: string;
  pageNum: number;
  sourceUrl: string;
  coverUrl?: string;
  durationText?: string;
  linkedPath?: string;
  summary?: string;
  createdAt?: string;
  updatedAt?: string;
}

export interface VideoCourse {
  id: number;
  slug: string;
  title: string;
  subtitle?: string;
  category: string;
  coverUrl?: string;
  description?: string;
  sortOrder: number;
  isPublished: number | boolean;
  authorId?: number;
  authorEmail?: string;
  authorName?: string;
  lessonCount?: number;
  totalDurationText?: string;
  previewLessons?: VideoLesson[];
  lessons?: VideoLesson[];
  createdAt?: string;
  updatedAt?: string;
}

export interface ParsedBilibiliShareItem {
  courseName: string;
  lessonOrder: number;
  title: string;
  rawTitle: string;
  bvid: string;
  pageNum: number;
  sourceUrl: string;
  coverUrl?: string;
  durationText?: string;
}

export interface VipApplicationItem {
  id: number;
  userId: number;
  targetLevel: number;
  requestedDays?: number | null;
  reason: string;
  contact?: string;
  status: 'PENDING' | 'APPROVED' | 'REJECTED' | string;
  reviewerId?: number | null;
  reviewerName?: string | null;
  reviewNote?: string | null;
  reviewedAt?: string | null;
  createdAt?: string;
  updatedAt?: string;
  username?: string;
  nickname?: string;
  email?: string;
  userRole?: string;
  currentVipLevel?: number;
  currentVipExpireTime?: string | null;
}

export const VIDEO_COURSES_UPDATED_EVENT = 'video-courses-updated';

export function notifyVideoCoursesUpdated() {
  if (typeof window !== 'undefined') {
    window.dispatchEvent(new CustomEvent(VIDEO_COURSES_UPDATED_EVENT));
  }
}

export function normalizeCoverUrl(url?: string | null): string {
  if (!url) return '';
  const trimmed = url.trim();
  if (!trimmed) return '';
  if (trimmed.startsWith('http://')) {
    return `https://${trimmed.slice('http://'.length)}`;
  }
  if (trimmed.startsWith('//')) {
    return `https:${trimmed}`;
  }
  return trimmed;
}

export function buildBilibiliEmbedUrl(bvid: string, pageNum = 1): string {
  const cleanBvid = (bvid || '').trim();
  const safePage = Math.max(1, Number(pageNum) || 1);
  return `https://player.bilibili.com/player.html?bvid=${encodeURIComponent(cleanBvid)}&page=${safePage}&high_quality=1&danmaku=0&autoplay=0`;
}

export function buildBilibiliWatchUrl(bvid: string, pageNum = 1): string {
  const cleanBvid = (bvid || '').trim();
  const safePage = Math.max(1, Number(pageNum) || 1);
  return safePage > 1
    ? `https://www.bilibili.com/video/${cleanBvid}?p=${safePage}`
    : `https://www.bilibili.com/video/${cleanBvid}`;
}

export function splitStructuredBilibiliTitle(rawTitle: string): {
  courseName: string;
  lessonOrder: number;
  title: string;
} {
  const cleaned = (rawTitle || '').trim();
  if (!cleaned) {
    return { courseName: '', lessonOrder: 0, title: '' };
  }
  const match = cleaned.match(/^([^_\-—:：]+?)[_\-—]\s*0*(\d+)(?:\s*[：:\-—\s]\s*(.+))?$/);
  if (match) {
    const courseName = (match[1] || '').trim();
    const lessonOrder = Math.max(0, Number.parseInt(match[2], 10) || 0);
    const chapterTitle = (match[3] || '').trim();
    return {
      courseName,
      lessonOrder,
      title: chapterTitle || cleaned,
    };
  }
  return {
    courseName: '',
    lessonOrder: 0,
    title: cleaned,
  };
}

/**
 * 解析单条 B 站“分享 -> 复制链接”文案或纯链接
 * 例：【数据结构_01：8大排序与查找全拆解】 https://www.bilibili.com/video/BV1pZkQzCEEo/?share_source=copy_web...
 */
export function parseBilibiliShareText(raw: string): ParsedBilibiliShareItem | null {
  const text = (raw || '').trim();
  if (!text) return null;

  const bvMatch = text.match(/(BV[0-9A-Za-z]{8,14})/);
  if (!bvMatch) return null;
  const bvid = bvMatch[1];

  const pageMatch = text.match(/[?&](?:p|page)=(\d+)/);
  const pageNum = pageMatch ? Math.max(1, Number.parseInt(pageMatch[1], 10) || 1) : 1;

  let rawTitle = '';
  const bracketMatch = text.match(/[【\[]([^】\]]+)[】\]]/);
  if (bracketMatch?.[1]) {
    rawTitle = bracketMatch[1].trim();
  } else {
    const stripped = text.replace(/https?:\/\/\S+/g, '').trim();
    if (stripped && stripped !== bvid) {
      rawTitle = stripped;
    }
  }

  const split = splitStructuredBilibiliTitle(rawTitle);
  return {
    courseName: split.courseName,
    lessonOrder: split.lessonOrder,
    title: split.title,
    rawTitle,
    bvid,
    pageNum,
    sourceUrl: buildBilibiliWatchUrl(bvid, pageNum),
  };
}

/**
 * 批量解析多行 B 站分享文案并按章节序号升序排列
 */
export function parseBilibiliShareBatch(multiline: string): ParsedBilibiliShareItem[] {
  const lines = (multiline || '').split(/\r?\n/);
  const items: ParsedBilibiliShareItem[] = [];
  let seq = 1;
  for (const line of lines) {
    const parsed = parseBilibiliShareText(line);
    if (!parsed) continue;
    const order = parsed.lessonOrder > 0 ? parsed.lessonOrder : seq;
    items.push({
      ...parsed,
      lessonOrder: order,
      title: parsed.title || `第 ${order} 讲`,
    });
    seq += 1;
  }
  return items.sort((a, b) => a.lessonOrder - b.lessonOrder);
}

async function requestJson<T>(url: string, options?: RequestInit): Promise<T> {
  const res = await fetch(url, {
    ...options,
    headers: {
      'Content-Type': 'application/json',
      ...getAuthHeaders(),
      ...(options?.headers || {}),
    },
  });
  const text = await res.text();
  let json: Record<string, unknown> | null = null;
  if (text) {
    try {
      json = JSON.parse(text) as Record<string, unknown>;
    } catch {
      json = null;
    }
  }
  if (!res.ok) {
    const msg =
      (typeof json?.message === 'string' && json.message) ||
      (typeof json?.error === 'string' && json.error) ||
      `请求失败 (${res.status})`;
    throw new Error(msg);
  }
  if (json && json.success === false) {
    throw new Error((typeof json.message === 'string' && json.message) || '操作失败');
  }
  return (json && 'data' in json ? json.data : json) as T;
}

export async function fetchPublishedVideoCourses(signal?: AbortSignal): Promise<VideoCourse[]> {
  return requestJson<VideoCourse[]>('/api/video-courses', { signal: signal ?? AbortSignal.timeout?.(10000) });
}

export async function fetchPublishedVideoCourseDetail(slug: string): Promise<VideoCourse> {
  return requestJson<VideoCourse>(`/api/video-courses/${encodeURIComponent(slug)}`);
}

export async function fetchAdminVideoCourses(): Promise<VideoCourse[]> {
  return requestJson<VideoCourse[]>('/api/admin/video-courses');
}

export async function resolveBilibiliMetadata(rawText: string): Promise<ParsedBilibiliShareItem & { fetchedRemote?: boolean }> {
  return requestJson('/api/video-courses/resolve-bilibili', {
    method: 'POST',
    body: JSON.stringify({ rawText }),
  });
}

export async function createPublicVideoCourse(payload: {
  title?: string;
  subtitle?: string;
  category?: string;
  coverUrl?: string;
  description?: string;
  sortOrder?: number;
  shareText?: string;
  defaultLinkedPath?: string;
  lessons?: Array<Partial<VideoLesson>>;
}) {
  const res = await requestJson<{ id: number; slug: string; title: string; importedLessons: number; lessons: VideoLesson[] }>(
    '/api/video-courses',
    {
      method: 'POST',
      body: JSON.stringify({ ...payload, isPublished: true }),
    }
  );
  notifyVideoCoursesUpdated();
  return res;
}

export async function batchAddPublicVideoLessons(
  courseId: number,
  payload: { rawText?: string; defaultLinkedPath?: string; lessons?: Array<Partial<VideoLesson>> }
) {
  const res = await requestJson<{ insertedCount: number; lessons: VideoLesson[] }>(
    `/api/video-courses/${courseId}/lessons/batch`,
    {
      method: 'POST',
      body: JSON.stringify(payload),
    }
  );
  notifyVideoCoursesUpdated();
  return res;
}

export async function createAdminVideoCourse(payload: {
  title?: string;
  subtitle?: string;
  category?: string;
  coverUrl?: string;
  description?: string;
  sortOrder?: number;
  isPublished?: boolean;
  shareText?: string;
  defaultLinkedPath?: string;
  lessons?: Array<Partial<VideoLesson>>;
}) {
  const res = await requestJson<{ id: number; slug: string; title: string; importedLessons: number; lessons: VideoLesson[] }>(
    '/api/admin/video-courses',
    {
      method: 'POST',
      body: JSON.stringify(payload),
    }
  );
  notifyVideoCoursesUpdated();
  return res;
}

export async function updateAdminVideoCourse(id: number, payload: Partial<VideoCourse>) {
  const res = await requestJson<VideoCourse>(`/api/admin/video-courses/${id}`, {
    method: 'PUT',
    body: JSON.stringify(payload),
  });
  notifyVideoCoursesUpdated();
  return res;
}

export async function deleteAdminVideoCourse(id: number) {
  await requestJson<void>(`/api/admin/video-courses/${id}`, { method: 'DELETE' });
  notifyVideoCoursesUpdated();
}

export async function batchAddVideoLessons(
  courseId: number,
  payload: { rawText?: string; defaultLinkedPath?: string; lessons?: Array<Partial<VideoLesson>> }
) {
  const res = await requestJson<{ insertedCount: number; lessons: VideoLesson[] }>(
    `/api/admin/video-courses/${courseId}/lessons/batch`,
    {
      method: 'POST',
      body: JSON.stringify(payload),
    }
  );
  notifyVideoCoursesUpdated();
  return res;
}

export async function updateAdminVideoLesson(lessonId: number, payload: Partial<VideoLesson> & { rawText?: string }) {
  const res = await requestJson<VideoLesson>(`/api/admin/video-courses/lessons/${lessonId}`, {
    method: 'PUT',
    body: JSON.stringify(payload),
  });
  notifyVideoCoursesUpdated();
  return res;
}

export async function deleteAdminVideoLesson(lessonId: number) {
  await requestJson<void>(`/api/admin/video-courses/lessons/${lessonId}`, {
    method: 'DELETE',
  });
  notifyVideoCoursesUpdated();
}

export async function submitVipApplication(payload: {
  targetLevel: number;
  reason: string;
  contact?: string;
}): Promise<VipApplicationItem> {
  return requestJson<VipApplicationItem>('/api/vip/applications', {
    method: 'POST',
    body: JSON.stringify(payload),
  });
}

export async function fetchMyVipApplications(): Promise<VipApplicationItem[]> {
  return requestJson<VipApplicationItem[]>('/api/vip/applications/mine');
}

export interface OfficialAdminApplicationItem {
  id: number;
  userId: number;
  reason: string;
  contact?: string;
  status: 'PENDING' | 'APPROVED' | 'REJECTED' | string;
  reviewerId?: number | null;
  reviewerName?: string | null;
  reviewNote?: string | null;
  reviewedAt?: string | null;
  createdAt?: string;
  updatedAt?: string;
  username?: string;
  nickname?: string;
  email?: string;
  userRole?: string;
  vipLevel?: number;
}

export interface MyOfficialApplicationStatusResp {
  eligible: boolean;
  isOfficial: boolean;
  reasonIfIneligible: string;
  applications: OfficialAdminApplicationItem[];
}

export async function fetchMyOfficialApplications(): Promise<MyOfficialApplicationStatusResp> {
  return requestJson<MyOfficialApplicationStatusResp>('/api/official-applications/mine');
}

export async function submitOfficialApplication(payload: {
  reason: string;
  contact?: string;
}): Promise<OfficialAdminApplicationItem> {
  return requestJson<OfficialAdminApplicationItem>('/api/official-applications', {
    method: 'POST',
    body: JSON.stringify(payload),
  });
}
