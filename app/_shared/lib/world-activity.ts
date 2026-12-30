import { getStoredUser } from './auth-client';

const STORAGE_PREFIX = 'hewei_world_activity_v1:';

export interface LastCourseRecord {
  title: string;
  route: string;
  updatedAt: number;
}

export interface LastCodeRecord {
  fileName: string;
  language: string;
  updatedAt: number;
}

export interface LastVideoRecord {
  courseTitle: string;
  lessonTitle: string;
  route: string;
  updatedAt: number;
}

export interface WorldActivitySnapshot {
  lastCourse?: LastCourseRecord;
  lastCode?: LastCodeRecord;
  lastVideo?: LastVideoRecord;
}

function cleanLabel(raw: string, maxLen = 42): string {
  const cleaned = String(raw || '')
    .replace(/\s*[|｜\-–—]\s*(禾硙书房|Unolgy|PartJava|partjava).*$/i, '')
    .replace(/\s+/g, ' ')
    .trim();
  if (!cleaned) return '';
  return cleaned.length > maxLen ? `${cleaned.slice(0, maxLen - 1)}…` : cleaned;
}

export function resolveActivityScope(userId?: string | number | null): string {
  if (userId !== undefined && userId !== null && String(userId).trim() !== '') {
    return `u:${String(userId).trim()}`;
  }
  if (typeof window !== 'undefined') {
    const stored = getStoredUser();
    const sid = stored?.id;
    if (sid !== undefined && sid !== null && String(sid).trim() !== '') {
      return `u:${String(sid).trim()}`;
    }
  }
  return 'guest';
}

function readRaw(scope: string): WorldActivitySnapshot {
  if (typeof window === 'undefined') return {};
  try {
    const text = localStorage.getItem(`${STORAGE_PREFIX}${scope}`);
    if (!text) return {};
    const parsed = JSON.parse(text);
    return parsed && typeof parsed === 'object' ? (parsed as WorldActivitySnapshot) : {};
  } catch {
    return {};
  }
}

function writeRaw(scope: string, snapshot: WorldActivitySnapshot): void {
  if (typeof window === 'undefined') return;
  try {
    localStorage.setItem(`${STORAGE_PREFIX}${scope}`, JSON.stringify(snapshot));
  } catch {
    // 静默忽略存储配额或隐私模式异常
  }
}

export function readWorldActivity(userId?: string | number | null): WorldActivitySnapshot {
  const scope = userId === null ? 'guest' : resolveActivityScope(userId);
  return readRaw(scope);
}

export function recordLastCourse(title: string, route: string): void {
  if (!route || !route.startsWith('/study/')) return;
  const cleanTitle = cleanLabel(title, 42);
  if (!cleanTitle) return;
  const scope = resolveActivityScope();
  const prev = readRaw(scope);
  writeRaw(scope, {
    ...prev,
    lastCourse: { title: cleanTitle, route, updatedAt: Date.now() },
  });
}

export function recordLastCode(fileName: string, language: string): void {
  const cleanFile = cleanLabel(fileName, 36);
  if (!cleanFile) return;
  const scope = resolveActivityScope();
  const prev = readRaw(scope);
  writeRaw(scope, {
    ...prev,
    lastCode: { fileName: cleanFile, language: String(language || '').slice(0, 24), updatedAt: Date.now() },
  });
}

export function recordLastVideo(courseTitle: string, lessonTitle: string, route: string): void {
  if (!route || !route.startsWith('/study/videos/')) return;
  const cleanLesson = cleanLabel(lessonTitle, 42);
  const cleanCourse = cleanLabel(courseTitle, 28);
  if (!cleanLesson) return;
  const scope = resolveActivityScope();
  const prev = readRaw(scope);
  writeRaw(scope, {
    ...prev,
    lastVideo: {
      courseTitle: cleanCourse,
      lessonTitle: cleanLesson,
      route,
      updatedAt: Date.now(),
    },
  });
}
