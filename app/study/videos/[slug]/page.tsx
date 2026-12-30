'use client';

import React, { useCallback, useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import { useParams } from 'next/navigation';
import {
  ArrowLeft,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Clock,
  Code2,
  ExternalLink,
  Layers,
  Play,
  PlaySquare,
  Plus,
  Settings2,
  Sparkles,
} from 'lucide-react';
import { useAuth } from '@shared/hooks/useAuth';
import { useUser } from '@shared/providers/UserProvider';
import { getEffectiveVipLevel, isAdminRole } from '@shared/lib/vip-tiers';
import { recordLastVideo } from '@shared/lib/world-activity';
import {
  buildBilibiliEmbedUrl,
  buildBilibiliWatchUrl,
  fetchPublishedVideoCourseDetail,
  normalizeCoverUrl,
  VIDEO_COURSES_UPDATED_EVENT,
  type VideoCourse,
  type VideoLesson,
} from '@shared/lib/video-courses';
import BilibiliQuickImportModal from '@shared/components/video/BilibiliQuickImportModal';
import SiteFooter from '@shared/components/SiteFooter';

export default function VideoCourseDetailPage() {
  const params = useParams<{ slug: string }>();
  const slug = Array.isArray(params?.slug) ? params.slug[0] : params?.slug || '';
  const { data: session } = useAuth();
  const { user } = useUser();
  const effectiveUser = user || session?.user;
  const isOfficial = isAdminRole(effectiveUser?.role);
  const canAddPublicVideos = isOfficial || getEffectiveVipLevel(effectiveUser) >= 3;

  const [course, setCourse] = useState<VideoCourse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [activeLessonId, setActiveLessonId] = useState<number | null>(null);
  const [watchedIds, setWatchedIds] = useState<number[]>([]);
  const [appendOpen, setAppendOpen] = useState(false);

  const storageKey = `video_watched_${slug}`;

  const loadDetail = useCallback(async () => {
    if (!slug) return;
    setLoading(true);
    setError(null);
    try {
      const detail = await fetchPublishedVideoCourseDetail(slug);
      setCourse(detail);
      const lessons = detail.lessons || [];
      setActiveLessonId((prev) => {
        if (prev && lessons.some((l) => l.id === prev)) return prev;
        return lessons[0]?.id ?? null;
      });
    } catch (e: unknown) {
      setError(e instanceof Error ? e.message : '课程不存在或尚未发布');
    } finally {
      setLoading(false);
    }
  }, [slug]);

  useEffect(() => {
    void loadDetail();
    const handler = () => void loadDetail();
    window.addEventListener(VIDEO_COURSES_UPDATED_EVENT, handler);
    return () => window.removeEventListener(VIDEO_COURSES_UPDATED_EVENT, handler);
  }, [loadDetail]);

  useEffect(() => {
    if (typeof window === 'undefined' || !slug) return;
    try {
      const raw = localStorage.getItem(storageKey);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (Array.isArray(parsed)) setWatchedIds(parsed.map(Number));
      }
    } catch {
      // ignore
    }
  }, [slug, storageKey]);

  const lessons: VideoLesson[] = useMemo(() => course?.lessons || [], [course]);
  const activeIdx = useMemo(
    () => Math.max(0, lessons.findIndex((l) => l.id === activeLessonId)),
    [lessons, activeLessonId]
  );
  const activeLesson = lessons[activeIdx] || lessons[0] || null;

  useEffect(() => {
    if (!course?.title || !activeLesson?.title || !slug) return;
    recordLastVideo(course.title, activeLesson.title, `/study/videos/${slug}`);
  }, [course?.title, activeLesson?.title, slug]);

  const toggleWatched = (lessonId: number) => {
    setWatchedIds((prev) => {
      const next = prev.includes(lessonId)
        ? prev.filter((id) => id !== lessonId)
        : [...prev, lessonId];
      try {
        localStorage.setItem(storageKey, JSON.stringify(next));
      } catch {
        // ignore
      }
      return next;
    });
  };

  if (loading) {
    return (
      <div className="min-h-[calc(100vh-70px)] max-w-[1380px] mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-6">
        <div className="h-10 w-64 rounded-xl bg-surface-muted animate-pulse" />
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          <div className="lg:col-span-8 aspect-video rounded-3xl bg-surface-muted animate-pulse" />
          <div className="lg:col-span-4 h-[460px] rounded-3xl bg-surface-muted animate-pulse" />
        </div>
      </div>
    );
  }

  if (error || !course) {
    return (
      <div className="min-h-[calc(100vh-70px)] max-w-3xl mx-auto px-4 py-16 text-center space-y-4">
        <PlaySquare className="w-12 h-12 text-[#D4AD72] mx-auto" />
        <h1 className="text-2xl font-bold text-content-primary">找不到该视频课程</h1>
        <p className="text-sm text-content-muted">{error || '请确认访问地址或返回视频课程大厅'}</p>
        <Link
          href="/study/videos"
          className="inline-flex items-center gap-1.5 px-5 py-2.5 rounded-xl bg-[#0F1D33] text-[#F7F4EE] text-xs font-bold"
        >
          <ArrowLeft className="w-4 h-4" />
          <span>返回视频课程中心</span>
        </Link>
      </div>
    );
  }

  const prevLesson = activeIdx > 0 ? lessons[activeIdx - 1] : null;
  const nextLesson = activeIdx < lessons.length - 1 ? lessons[activeIdx + 1] : null;

  return (
    <div className="min-h-[calc(100vh-70px)] bg-transparent text-content-primary flex flex-col pt-3">
      <div className="flex-1 w-full max-w-[1440px] mx-auto px-4 sm:px-6 lg:px-8 pb-10 space-y-5">
        {/* 顶部面包屑与课程头 */}
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-2.5">
            <Link
              href="/study/videos"
              className="inline-flex items-center gap-1 px-3 py-1.5 rounded-full bg-white/80 dark:bg-white/[0.07] border border-line-subtle text-xs font-medium text-content-secondary hover:text-content-primary"
            >
              <ArrowLeft className="w-3.5 h-3.5" />
              <span>视频课程</span>
            </Link>
            <span className="px-2.5 py-1 rounded-full bg-[#0F1D33] text-[#E8CA96] text-xs font-semibold">
              {course.category || '计算机'}
            </span>
            <h1 className="text-xl sm:text-2xl font-display font-bold text-content-primary">
              《{course.title}》
            </h1>
            <span className="text-xs font-mono text-content-muted">
              {lessons.length} 讲{course.totalDurationText ? ` · 共 ${course.totalDurationText}` : ''}
            </span>
          </div>

          {canAddPublicVideos && (
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => setAppendOpen(true)}
                className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl bg-[#0F1D33] hover:bg-[#1B3B6F] text-[#F7F4EE] text-xs font-bold shadow-sm"
              >
                <Plus className="w-3.5 h-3.5 text-[#D4AD72]" />
                <span>粘贴链接加课</span>
              </button>
              {isOfficial && (
                <Link
                  href="/admin?tab=videos"
                  className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl bg-white/80 dark:bg-white/[0.06] border border-line-subtle text-xs font-medium text-content-secondary hover:text-content-primary"
                >
                  <Settings2 className="w-3.5 h-3.5 text-[#D4AD72]" />
                  <span>管理课时</span>
                </Link>
              )}
            </div>
          )}
        </div>

        {/* 公开视频提示 */}
        <div className="rounded-xl border border-[#D4AD72]/30 bg-white/75 dark:bg-[#151921]/80 px-3.5 py-2 text-xs text-content-secondary flex items-center gap-2">
          <Sparkles className="w-3.5 h-3.5 text-[#D4AD72] shrink-0" />
          <span>
            公开共创说明：本页所有视频教程均为<strong className="text-content-primary">全站公开可见（无私密视频）</strong>，永久共创 VIP 与官方管理员可点击右上角快速追加新章节。
          </span>
        </div>

        {/* 主播放区 + 右侧选集目录 */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          {/* 左侧主播放器 */}
          <div className="lg:col-span-8 space-y-4">
            <div className="relative aspect-video w-full rounded-3xl overflow-hidden border border-[#D4AD72]/35 bg-[#090D16] shadow-2xl">
              {activeLesson ? (
                <iframe
                  key={`${activeLesson.id}-${activeLesson.bvid}-${activeLesson.pageNum}`}
                  src={buildBilibiliEmbedUrl(activeLesson.bvid, activeLesson.pageNum)}
                  title={activeLesson.title}
                  className="w-full h-full border-0"
                  allowFullScreen
                  referrerPolicy="no-referrer"
                />
              ) : (
                <div className="w-full h-full flex items-center justify-center text-slate-300 text-sm">
                  当前课程暂未添加任何视频课时
                </div>
              )}
            </div>

            {activeLesson && (
              <div className="rounded-2xl bg-white/88 dark:bg-[#151921]/92 backdrop-blur-md border border-line-subtle p-4 sm:p-5 space-y-3 shadow-sm">
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div className="space-y-1">
                    <div className="flex items-center gap-2 text-xs font-mono text-[#B8862E] dark:text-[#E8CA96]">
                      <span className="px-2 py-0.5 rounded bg-[#D4AD72]/15 border border-[#D4AD72]/30">
                        第 {String(activeLesson.lessonOrder).padStart(2, '0')} 讲
                      </span>
                      {activeLesson.durationText && (
                        <span className="inline-flex items-center gap-1 text-content-muted">
                          <Clock className="w-3 h-3" />
                          {activeLesson.durationText}
                        </span>
                      )}
                      <span className="text-content-muted">{activeLesson.bvid}</span>
                    </div>
                    <h2 className="text-lg sm:text-xl font-bold text-content-primary">
                      {activeLesson.title}
                    </h2>
                    {course.subtitle && (
                      <p className="text-xs text-content-muted">{course.subtitle}</p>
                    )}
                  </div>

                  <div className="flex flex-wrap items-center gap-2">
                    <button
                      type="button"
                      onClick={() => toggleWatched(activeLesson.id)}
                      className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-semibold border transition-colors ${
                        watchedIds.includes(activeLesson.id)
                          ? 'bg-emerald-500/15 border-emerald-500/35 text-emerald-700 dark:text-emerald-300'
                          : 'bg-surface-muted border-line-subtle text-content-secondary hover:text-content-primary'
                      }`}
                    >
                      <CheckCircle2 className="w-3.5 h-3.5" />
                      <span>{watchedIds.includes(activeLesson.id) ? '已学完打卡' : '标记学完'}</span>
                    </button>

                    {activeLesson.linkedPath && (
                      <Link
                        href={activeLesson.linkedPath}
                        className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl bg-[#0F1D33] hover:bg-[#1B3B6F] text-[#F7F4EE] text-xs font-semibold"
                      >
                        <Code2 className="w-3.5 h-3.5 text-[#D4AD72]" />
                        <span>去实验室亲手演练</span>
                      </Link>
                    )}

                    <a
                      href={buildBilibiliWatchUrl(activeLesson.bvid, activeLesson.pageNum)}
                      target="_blank"
                      rel="noreferrer noopener"
                      className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl border border-line-subtle bg-surface-raised hover:border-[#D4AD72]/60 text-xs font-medium text-content-secondary hover:text-content-primary"
                    >
                      <span>去 B 站看 1080P 原画</span>
                      <ExternalLink className="w-3 h-3" />
                    </a>
                  </div>
                </div>

                {/* 上一讲 / 下一讲导航 */}
                <div className="pt-3 border-t border-line-subtle flex items-center justify-between gap-3">
                  <button
                    type="button"
                    disabled={!prevLesson}
                    onClick={() => prevLesson && setActiveLessonId(prevLesson.id)}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl border border-line-subtle text-xs font-medium text-content-secondary hover:text-content-primary disabled:opacity-40"
                  >
                    <ChevronLeft className="w-4 h-4" />
                    <span className="truncate max-w-[180px]">
                      {prevLesson ? `上一讲：${prevLesson.title}` : '已是第一讲'}
                    </span>
                  </button>
                  <button
                    type="button"
                    disabled={!nextLesson}
                    onClick={() => nextLesson && setActiveLessonId(nextLesson.id)}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl border border-line-subtle text-xs font-medium text-content-secondary hover:text-content-primary disabled:opacity-40"
                  >
                    <span className="truncate max-w-[180px]">
                      {nextLesson ? `下一讲：${nextLesson.title}` : '已是最后一讲'}
                    </span>
                    <ChevronRight className="w-4 h-4" />
                  </button>
                </div>
              </div>
            )}
          </div>

          {/* 右侧选集目录（带 16:9 封面预览图） */}
          <aside className="lg:col-span-4 rounded-3xl bg-white/88 dark:bg-[#151921]/92 backdrop-blur-md border border-line-subtle p-4 space-y-3 shadow-sm">
            <div className="flex items-center justify-between pb-2 border-b border-line-subtle">
              <div className="flex items-center gap-2 font-bold text-sm text-content-primary">
                <Layers className="w-4 h-4 text-[#D4AD72]" />
                <span>课程选集目录</span>
              </div>
              <span className="text-xs font-mono text-content-muted">
                已学 {watchedIds.length} / {lessons.length}
              </span>
            </div>

            <div className="space-y-2 max-h-[560px] overflow-y-auto pr-1">
              {lessons.map((ls) => {
                const active = activeLesson?.id === ls.id;
                const watched = watchedIds.includes(ls.id);
                const cover = normalizeCoverUrl(ls.coverUrl);
                return (
                  <button
                    key={ls.id}
                    type="button"
                    onClick={() => setActiveLessonId(ls.id)}
                    className={`w-full text-left p-2.5 rounded-2xl border flex items-center gap-3 transition-all ${
                      active
                        ? 'border-[#D4AD72] bg-[#0F1D33] text-[#F7F4EE] shadow-md'
                        : 'border-line-subtle bg-surface-raised/80 hover:border-[#D4AD72]/50 text-content-primary'
                    }`}
                  >
                    {/* 小尺寸 16:9 封面预览 */}
                    <div className="relative w-24 aspect-video rounded-xl overflow-hidden bg-[#0F1D33] shrink-0">
                      {cover ? (
                        <img
                          src={cover}
                          alt={ls.title}
                          referrerPolicy="no-referrer"
                          className="w-full h-full object-cover"
                        />
                      ) : (
                        <div className="w-full h-full flex items-center justify-center text-[#E8CA96] font-mono text-xs">
                          P{String(ls.lessonOrder).padStart(2, '0')}
                        </div>
                      )}
                      {active && (
                        <div className="absolute inset-0 bg-black/35 flex items-center justify-center">
                          <Play className="w-4 h-4 text-[#D4AD72] fill-current" />
                        </div>
                      )}
                      {ls.durationText && (
                        <span className="absolute bottom-1 right-1 px-1 py-0.2 rounded bg-black/70 text-[9px] font-mono text-white">
                          {ls.durationText}
                        </span>
                      )}
                    </div>

                    <div className="min-w-0 flex-1 space-y-1">
                      <div className="flex items-center justify-between gap-1.5">
                        <span
                          className={`text-[10px] font-mono px-1.5 py-0.5 rounded ${
                            active
                              ? 'bg-[#D4AD72]/20 text-[#E8CA96]'
                              : 'bg-surface-muted text-content-muted'
                          }`}
                        >
                          第 {String(ls.lessonOrder).padStart(2, '0')} 讲
                        </span>
                        {watched && (
                          <CheckCircle2 className={`w-3.5 h-3.5 shrink-0 ${active ? 'text-emerald-400' : 'text-emerald-500'}`} />
                        )}
                      </div>
                      <div className="text-xs font-semibold line-clamp-2 leading-snug">
                        {ls.title}
                      </div>
                    </div>
                  </button>
                );
              })}
            </div>
          </aside>
        </div>
      </div>

      <SiteFooter className="mt-auto" />

      <BilibiliQuickImportModal
        open={appendOpen}
        onClose={() => setAppendOpen(false)}
        targetCourseId={course.id}
        targetCourseTitle={course.title}
        onSuccess={() => void loadDetail()}
      />
    </div>
  );
}
