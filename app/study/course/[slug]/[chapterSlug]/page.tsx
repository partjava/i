'use client';

import { useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import { useParams } from 'next/navigation';
import LessonLayout, { type LessonMeta } from '@shared/components/ui/book/LessonLayout';
import { THEMES } from '@shared/components/ui/book/theme';
import MarkdownBookPage from '@shared/components/ui/book/MarkdownBookPage';
import {
  fetchCustomChapter,
  parseSpreadsJson,
  type CustomCourseChapterPagePayload,
} from '@shared/lib/custom-courses';

export default function CustomCourseChapterPage() {
  const params = useParams();
  const courseSlug = String(params?.slug || '');
  const chapterSlug = String(params?.chapterSlug || '');

  const [payload, setPayload] = useState<CustomCourseChapterPagePayload | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!courseSlug || !chapterSlug) return;
    let cancelled = false;
    setLoading(true);
    setError(null);
    fetchCustomChapter(courseSlug, chapterSlug)
      .then((res) => {
        if (!cancelled) setPayload(res);
      })
      .catch((err: any) => {
        if (!cancelled) setError(err?.message || '未找到对应章节讲义');
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [courseSlug, chapterSlug]);

  const spreads = useMemo(() => {
    if (!payload?.chapter) return [];
    return parseSpreadsJson(payload.chapter.spreadsJson).map((item) => ({
      label: item.label,
      left: <MarkdownBookPage markdown={item.leftMarkdown} />,
      right: <MarkdownBookPage markdown={item.rightMarkdown} />,
    }));
  }, [payload]);

  if (loading) {
    return (
      <div className="min-h-[70vh] flex items-center justify-center text-sm text-content-secondary">
        正在展开双页课程讲义...
      </div>
    );
  }

  if (error || !payload) {
    return (
      <div className="min-h-[70vh] flex flex-col items-center justify-center px-4 text-center">
        <div className="rounded-2xl bg-white/82 dark:bg-[#151921]/82 backdrop-blur-md border border-line-subtle p-7 max-w-md shadow-sm space-y-3">
          <h1 className="text-lg font-bold text-content-primary">无法打开该章节</h1>
          <p className="text-xs text-content-secondary">{error || '章节内容不存在'}</p>
          <div className="flex items-center justify-center gap-2 pt-2">
            <Link
              href={courseSlug ? `/study/course/${courseSlug}` : '/study'}
              className="px-4 py-2 rounded-xl text-xs font-semibold bg-brand-primary text-content-inverse"
            >
              返回课程目录
            </Link>
          </div>
        </div>
      </div>
    );
  }

  const { course, chapter, chapterNumber, totalChapters, prevChapter, nextChapter } = payload;
  const meta: LessonMeta = {
    subject: course.title,
    chapterTitle: chapter.title,
    chapterNumber: chapterNumber || 1,
    totalChapters: totalChapters || 1,
    subjectHref: `/study/course/${course.slug}`,
    prevChapter,
    nextChapter,
    theme: THEMES[course.themeKey] || THEMES.computer,
  };

  return <LessonLayout meta={meta} spreads={spreads} />;
}
