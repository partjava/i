'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { useParams } from 'next/navigation';
import { ArrowLeft, Pencil, PlusCircle } from 'lucide-react';
import BookCover from '@shared/components/ui/book/BookCover';
import { THEMES } from '@shared/components/ui/book/theme';
import { fetchCustomCourse, type CustomCourseSummary } from '@shared/lib/custom-courses';
import { useUser } from '@shared/providers/UserProvider';

export default function CustomCourseCoverPage() {
  const params = useParams();
  const slug = String(params?.slug || '');
  const { user } = useUser();

  const [course, setCourse] = useState<CustomCourseSummary | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!slug) return;
    let cancelled = false;
    setLoading(true);
    setError(null);
    fetchCustomCourse(slug)
      .then((data) => {
        if (!cancelled) setCourse(data);
      })
      .catch((err: unknown) => {
        if (!cancelled) setError(err instanceof Error ? err.message : '未找到该课程');
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [slug]);

  if (loading) {
    return (
      <div className="min-h-[70vh] flex items-center justify-center text-sm text-content-secondary">
        正在加载课程封面...
      </div>
    );
  }

  if (error || !course) {
    return (
      <div className="min-h-[70vh] flex flex-col items-center justify-center gap-4 px-4 text-center">
        <div className="rounded-2xl bg-white/82 dark:bg-[#151921]/82 backdrop-blur-md border border-line-subtle p-7 max-w-md shadow-sm space-y-3">
          <h1 className="text-lg font-bold text-content-primary">课程暂不可用</h1>
          <p className="text-xs text-content-secondary">{error || '未找到对应的自定义课程'}</p>
          <div className="flex items-center justify-center gap-2 pt-2">
            <Link
              href="/study"
              className="px-4 py-2 rounded-xl text-xs font-semibold bg-surface-muted text-content-primary border border-line-subtle"
            >
              返回课程书院
            </Link>
            <Link
              href="/study/manage"
              className="px-4 py-2 rounded-xl text-xs font-semibold bg-brand-primary text-content-inverse"
            >
              前往创作工坊
            </Link>
          </div>
        </div>
      </div>
    );
  }

  const baseTheme = THEMES[course.themeKey] || THEMES.computer;
  const theme = {
    ...baseTheme,
    name: course.category || baseTheme.name,
  };
  const chapters = (course.chapters || []).map((ch, idx) => ({
    number: idx + 1,
    title: ch.title,
    description: ch.description || `第 ${idx + 1} 讲核心知识`,
    href: `/study/course/${course.slug}/${ch.slug}`,
  }));
  const canEdit =
    user &&
    (String(user.id) === String(course.authorId) ||
      user.role === 'ADMIN' ||
      user.role === 'OWNER');

  return (
    <div className="min-h-[calc(100vh-70px)]">
      <div className="max-w-5xl mx-auto px-4 sm:px-6 pt-4 flex flex-wrap items-center justify-between gap-2">
        <Link
          href="/study"
          className="inline-flex items-center gap-1.5 text-xs font-medium text-content-secondary hover:text-brand-primary transition-colors"
        >
          <ArrowLeft className="w-3.5 h-3.5" />
          <span>返回课程书院</span>
        </Link>
        {canEdit && (
          <Link
            href={`/study/manage?course=${course.id}`}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-semibold bg-white/80 dark:bg-[#151921]/80 backdrop-blur-md border border-line-subtle text-content-primary hover:border-[#D4AD72]/60 shadow-xs transition-all"
          >
            <Pencil className="w-3.5 h-3.5 text-[#D4AD72]" />
            <span>管理本课程 / 新增章节</span>
          </Link>
        )}
      </div>

      <BookCover
        title={course.title}
        subtitle={course.subtitle}
        description={course.description}
        chapterCount={chapters.length}
        totalHours={course.totalHours || 10}
        chapters={chapters}
        theme={theme}
        icon={course.icon || '📘'}
        startHref={
          chapters.length > 0
            ? chapters[0].href
            : canEdit
            ? `/study/manage?course=${course.id}`
            : undefined
        }
      />

      {chapters.length === 0 && (
        <div className="max-w-3xl mx-auto px-4 pb-10">
          <div className="rounded-2xl bg-white/82 dark:bg-[#151921]/82 backdrop-blur-md border border-line-subtle p-6 text-center space-y-3 shadow-sm">
            {canEdit ? (
              <>
                <p className="text-sm font-medium text-content-primary">
                  该课程已建立封面，还没有添加具体章节讲义。
                </p>
                <Link
                  href={`/study/manage?course=${course.id}`}
                  className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs font-semibold bg-brand-primary text-content-inverse hover:bg-brand-hover transition"
                >
                  <PlusCircle className="w-3.5 h-3.5" />
                  <span>立即在工坊中添加第 1 章</span>
                </Link>
              </>
            ) : (
              <>
                <p className="text-sm font-medium text-content-primary">
                  作者正在编写首章讲义，敬请期待。
                </p>
                <Link
                  href="/study"
                  className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs font-semibold bg-surface-muted text-content-primary border border-line-subtle hover:border-[#D4AD72]/50 transition"
                >
                  <ArrowLeft className="w-3.5 h-3.5" />
                  <span>返回课程书院</span>
                </Link>
              </>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
