import { getAuthHeaders, getStoredUser } from './auth-client';
import type { NavigationItems } from '../data/navigation';

export interface CourseSpreadItem {
  label: string;
  leftMarkdown: string;
  rightMarkdown: string;
}

export interface CustomCourseCategory {
  id: number;
  name: string;
  themeKey: string;
  icon: string;
  description: string;
  sortOrder: number;
  authorId: number;
}

export interface CustomCourseChapterSummary {
  id: number;
  courseId: number;
  slug: string;
  title: string;
  description: string;
  sortOrder: number;
}

export interface CustomCourseChapterDetail extends CustomCourseChapterSummary {
  spreadsJson: string;
}

export interface CustomCourseSummary {
  id: number;
  slug: string;
  title: string;
  subtitle: string;
  code: string;
  category: string;
  themeKey: 'computer' | 'ai' | 'software' | 'security' | 'rose' | 'cyan' | string;
  icon: string;
  description: string;
  totalHours: number;
  isPublic: boolean;
  authorId: number;
  authorName: string;
  chapterCount: number;
  chapters: CustomCourseChapterSummary[];
}

export interface CustomCourseChapterPagePayload {
  course: CustomCourseSummary;
  chapter: CustomCourseChapterDetail;
  chapterNumber: number;
  totalChapters: number;
  prevChapter?: { label: string; href: string };
  nextChapter?: { label: string; href: string };
}

export const BUILTIN_CATEGORIES = ['计算机', '人工智能', '软件工程', '网络安全'] as const;

export const COURSE_THEMES = [
  { key: 'computer', label: '深墨鸾尾蓝', accent: '#1B3B6F' },
  { key: 'ai', label: '星曜靛紫', accent: '#4F46E5' },
  { key: 'software', label: '松石青绿', accent: '#0F766E' },
  { key: 'security', label: '鎏金琥珀', accent: '#B45309' },
  { key: 'rose', label: '胭脂绯红', accent: '#BE123C' },
  { key: 'cyan', label: '晴空青岚', accent: '#0284C7' },
] as const;

export const DEFAULT_SPREADS: CourseSpreadItem[] = [
  {
    label: '核心概念',
    leftMarkdown: `## 本节导学\n\n在这里撰写左侧书页内容，支持 **Markdown** 语法、表格与数学公式。\n\n> 提示：你可以通过顶部标签页扩展多个双页跨页讲义，系统会自动渲染为精装翻书阅读器。`,
    rightMarkdown: `## 代码与实战\n\n\`\`\`python\ndef quick_demo(name: str) -> str:\n    return f"Hello, {name}!"\n\nprint(quick_demo("Unolgy"))\n\`\`\`\n\n### 核心要点\n\n- 左侧适合阐述原理与概念\n- 右侧适合放置代码示例与对照练习`,
  },
];

export function parseSpreadsJson(raw?: string | null): CourseSpreadItem[] {
  if (!raw || !raw.trim()) return DEFAULT_SPREADS;
  try {
    const parsed = JSON.parse(raw);
    if (Array.isArray(parsed) && parsed.length > 0) {
      const cleaned = parsed
        .filter((item) => item && typeof item === 'object')
        .map((item: Partial<CourseSpreadItem>, idx: number) => ({
          label: typeof item.label === 'string' && item.label.trim() ? item.label.trim() : `第 ${idx + 1} 节`,
          leftMarkdown: typeof item.leftMarkdown === 'string' ? item.leftMarkdown : '',
          rightMarkdown: typeof item.rightMarkdown === 'string' ? item.rightMarkdown : '',
        }));
      if (cleaned.length > 0) return cleaned;
    }
  } catch {}
  return DEFAULT_SPREADS;
}

export function notifyCustomCoursesUpdated() {
  if (typeof window !== 'undefined') {
    window.dispatchEvent(new CustomEvent('custom-courses-updated'));
  }
}

async function parseApiJson<T>(res: Response): Promise<T> {
  const json = await res.json().catch(() => null);
  if (!res.ok || json?.success === false) {
    throw new Error(json?.message || json?.error || `请求失败 (${res.status})`);
  }
  return (json?.data ?? json) as T;
}

export async function fetchCustomCategories(signal?: AbortSignal): Promise<CustomCourseCategory[]> {
  const res = await fetch('/api/courses/categories', {
    headers: { ...getAuthHeaders() },
    signal: signal ?? AbortSignal.timeout?.(10000),
    cache: 'no-store',
  });
  return parseApiJson<CustomCourseCategory[]>(res);
}

export async function createCustomCategory(payload: {
  name: string;
  themeKey?: string;
  icon?: string;
  description?: string;
}): Promise<CustomCourseCategory> {
  const res = await fetch('/api/courses/categories', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', ...getAuthHeaders() },
    body: JSON.stringify(payload),
  });
  const data = await parseApiJson<CustomCourseCategory>(res);
  notifyCustomCoursesUpdated();
  return data;
}

export async function deleteCustomCategory(categoryId: number): Promise<void> {
  const res = await fetch(`/api/courses/categories/${categoryId}`, {
    method: 'DELETE',
    headers: { ...getAuthHeaders() },
  });
  await parseApiJson<void>(res);
  notifyCustomCoursesUpdated();
}

export async function fetchCustomCourses(signal?: AbortSignal): Promise<CustomCourseSummary[]> {
  const res = await fetch('/api/courses', {
    headers: { ...getAuthHeaders() },
    signal: signal ?? AbortSignal.timeout?.(10000),
    cache: 'no-store',
  });
  return parseApiJson<CustomCourseSummary[]>(res);
}

export async function fetchCustomCourse(slug: string): Promise<CustomCourseSummary> {
  const res = await fetch(`/api/courses/${encodeURIComponent(slug)}`, {
    headers: { ...getAuthHeaders() },
    cache: 'no-store',
  });
  return parseApiJson<CustomCourseSummary>(res);
}

export async function fetchCustomChapter(
  courseSlug: string,
  chapterSlug: string
): Promise<CustomCourseChapterPagePayload> {
  const res = await fetch(
    `/api/courses/${encodeURIComponent(courseSlug)}/chapters/${encodeURIComponent(chapterSlug)}`,
    {
      headers: { ...getAuthHeaders() },
      cache: 'no-store',
    }
  );
  return parseApiJson<CustomCourseChapterPagePayload>(res);
}

export async function createCustomCourse(payload: Record<string, unknown>): Promise<CustomCourseSummary> {
  const res = await fetch('/api/courses', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', ...getAuthHeaders() },
    body: JSON.stringify(payload),
  });
  const data = await parseApiJson<CustomCourseSummary>(res);
  notifyCustomCoursesUpdated();
  return data;
}

export async function updateCustomCourse(
  courseId: number,
  payload: Record<string, unknown>
): Promise<CustomCourseSummary> {
  const res = await fetch(`/api/courses/${courseId}`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json', ...getAuthHeaders() },
    body: JSON.stringify(payload),
  });
  const data = await parseApiJson<CustomCourseSummary>(res);
  notifyCustomCoursesUpdated();
  return data;
}

export async function deleteCustomCourse(courseId: number): Promise<void> {
  const res = await fetch(`/api/courses/${courseId}`, {
    method: 'DELETE',
    headers: { ...getAuthHeaders() },
  });
  await parseApiJson<void>(res);
  notifyCustomCoursesUpdated();
}

const pendingChapters = new Map<string, Promise<CustomCourseChapterDetail>>();

export async function createCourseChapter(
  courseId: number,
  payload: Record<string, unknown>
): Promise<CustomCourseChapterDetail> {
  const key = JSON.stringify([getStoredUser()?.id, courseId, payload]);
  const pending = pendingChapters.get(key);
  if (pending) return pending;
  const requestId = payload.requestId || Array.from(crypto.getRandomValues(new Uint8Array(16)),
    byte => byte.toString(16).padStart(2, '0')).join('');
  const request = postChapter(courseId, { ...payload, requestId })
    .finally(() => pendingChapters.delete(key));
  pendingChapters.set(key, request);
  return request;
}

async function postChapter(courseId: number, payload: Record<string, unknown>): Promise<CustomCourseChapterDetail> {
  const res = await fetch(`/api/courses/${courseId}/chapters`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', ...getAuthHeaders() },
    body: JSON.stringify(payload),
  });
  const data = await parseApiJson<CustomCourseChapterDetail>(res);
  notifyCustomCoursesUpdated();
  return data;
}

export async function updateCourseChapter(
  courseId: number,
  chapterId: number,
  payload: Record<string, unknown>
): Promise<CustomCourseChapterDetail> {
  const res = await fetch(`/api/courses/${courseId}/chapters/${chapterId}`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json', ...getAuthHeaders() },
    body: JSON.stringify(payload),
  });
  const data = await parseApiJson<CustomCourseChapterDetail>(res);
  notifyCustomCoursesUpdated();
  return data;
}

export async function deleteCourseChapter(courseId: number, chapterId: number): Promise<void> {
  const res = await fetch(`/api/courses/${courseId}/chapters/${chapterId}`, {
    method: 'DELETE',
    headers: { ...getAuthHeaders() },
  });
  await parseApiJson<void>(res);
  notifyCustomCoursesUpdated();
}

export function mergeCustomCoursesIntoNavigation(
  baseNav: NavigationItems,
  customCourses: CustomCourseSummary[],
  customCategories: CustomCourseCategory[] = []
): NavigationItems {
  const hasCourses = Array.isArray(customCourses) && customCourses.length > 0;
  const hasCategories = Array.isArray(customCategories) && customCategories.length > 0;
  if (!hasCourses && !hasCategories) return baseNav;

  const merged: NavigationItems = {};
  for (const [cat, items] of Object.entries(baseNav)) {
    merged[cat] = [...items];
  }
  if (hasCategories) {
    for (const cat of customCategories) {
      if (cat?.name && !merged[cat.name]) {
        merged[cat.name] = [];
      }
    }
  }
  if (hasCourses) {
    for (const c of customCourses) {
      const cat = c.category || '计算机';
      if (!merged[cat]) merged[cat] = [];
      merged[cat].push({
        code: c.code || '新',
        name: c.title,
        href: `/study/course/${c.slug}`,
        isCustom: true,
        courseId: c.id,
        subitems: (c.chapters || []).map((ch) => ({
          name: ch.title,
          href: `/study/course/${c.slug}/${ch.slug}`,
        })),
      });
    }
  }
  return merged;
}
