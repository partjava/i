'use client';

import React, { useCallback, useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import {
  ArrowLeft,
  ArrowRight,
  Clock,
  Film,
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
import {
  fetchPublishedVideoCourses,
  normalizeCoverUrl,
  VIDEO_COURSES_UPDATED_EVENT,
  type VideoCourse,
} from '@shared/lib/video-courses';
import BilibiliQuickImportModal from '@shared/components/video/BilibiliQuickImportModal';
import MistGlassSpotlight from '@shared/components/effects/MistGlassSpotlight';
import SiteFooter from '@shared/components/SiteFooter';

export default function VideoCoursesHubPage() {
  const { data: session } = useAuth();
  const { user } = useUser();
  const effectiveUser = user || session?.user;
  const isOfficial = isAdminRole(effectiveUser?.role);
  const canAddPublicVideos = isOfficial || getEffectiveVipLevel(effectiveUser) >= 3;

  const [courses, setCourses] = useState<VideoCourse[]>([]);
  const [loading, setLoading] = useState(true);
  const [selectedCategory, setSelectedCategory] = useState<string>('全部');
  const [importOpen, setImportOpen] = useState(false);

  const loadCourses = useCallback(async () => {
    setLoading(true);
    try {
      const list = await fetchPublishedVideoCourses();
      setCourses(Array.isArray(list) ? list : []);
    } catch {
      setCourses([]);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadCourses();
    const handler = () => void loadCourses();
    window.addEventListener(VIDEO_COURSES_UPDATED_EVENT, handler);
    return () => window.removeEventListener(VIDEO_COURSES_UPDATED_EVENT, handler);
  }, [loadCourses]);

  const categories = useMemo(() => {
    const cats = Array.from(new Set(courses.map((c) => c.category || '计算机')));
    return ['全部', ...cats];
  }, [courses]);

  const filtered = useMemo(() => {
    if (selectedCategory === '全部') return courses;
    return courses.filter((c) => (c.category || '计算机') === selectedCategory);
  }, [courses, selectedCategory]);

  return (
    <div className="min-h-[calc(100vh-70px)] bg-transparent text-content-primary flex flex-col pt-4">
      <div className="flex-1 w-full max-w-[1360px] mx-auto px-4 sm:px-6 lg:px-8 pb-10 space-y-6">
        <MistGlassSpotlight variant="header" className="rounded-3xl p-6 sm:p-8 shadow-sm">
          <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-5">
            <div className="space-y-2.5 max-w-2xl">
              <div className="flex items-center gap-2 flex-wrap">
                <Link
                  href="/study"
                  className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-surface-muted text-content-secondary hover:text-content-primary text-xs font-medium"
                >
                  <ArrowLeft className="w-3.5 h-3.5" />
                  <span>课程书院</span>
                </Link>
                <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#0F1D33] text-[#E8CA96] text-xs font-mono font-semibold">
                  <PlaySquare className="w-3.5 h-3.5" />
                  <span>VIDEO SANCTUARY · B站高清合集</span>
                </span>
              </div>

              <h1 className="text-2xl sm:text-4xl font-display font-bold tracking-tight text-content-primary">
                视频教程中心
              </h1>
              <p className="text-sm sm:text-base text-content-secondary leading-relaxed">
                以「课程合集 → 多讲动画拆解」组织核心算法与开发专题。每门课自带封面预览、选集连播与站内代码/3D 实验室联动入口。
              </p>
            </div>

            {canAddPublicVideos && (
              <div className="flex flex-wrap items-center gap-2.5 shrink-0">
                <button
                  type="button"
                  onClick={() => setImportOpen(true)}
                  className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-[#0F1D33] hover:bg-[#1B3B6F] text-[#F7F4EE] border border-[#D4AD72]/45 text-xs sm:text-sm font-bold shadow-md transition-all active:scale-[0.97]"
                >
                  <Plus className="w-4 h-4 text-[#D4AD72]" />
                  <span>添加公开视频 / 粘贴 B 站链接</span>
                </button>
                {isOfficial && (
                  <Link
                    href="/admin?tab=videos"
                    className="inline-flex items-center gap-1.5 px-3.5 py-2.5 rounded-xl bg-surface-raised border border-line-subtle hover:border-[#D4AD72]/60 text-xs sm:text-sm font-medium text-content-primary"
                  >
                    <Settings2 className="w-4 h-4 text-[#D4AD72]" />
                    <span>后台课程管理</span>
                  </Link>
                )}
              </div>
            )}
          </div>
        </MistGlassSpotlight>

        {/* 全站公开声明与共创权限提示 */}
        <div className="rounded-2xl border border-[#D4AD72]/35 bg-white/80 dark:bg-[#151921]/85 backdrop-blur-md px-4 py-3 flex flex-wrap items-center justify-between gap-3 text-xs sm:text-sm shadow-xs">
          <div className="flex items-center gap-2 text-content-secondary">
            <Sparkles className="w-4 h-4 text-[#D4AD72] shrink-0" />
            <span>
              <strong className="text-content-primary">公开共创声明：</strong>
              视频教程中心所有课程与章节均为<strong className="text-content-primary">全站公开学习资源（不设私密视频）</strong>。永久共创 VIP 与官方管理员均可直接粘贴 B 站分享链接共创添加公开视频。
            </span>
          </div>
          {!canAddPublicVideos && (
            <Link
              href="/vip"
              className="shrink-0 inline-flex items-center gap-1 px-3 py-1 rounded-full bg-[#0F1D33] text-[#E8CA96] text-xs font-semibold hover:bg-[#1B3B6F] transition-colors"
            >
              <span>升级永久共创 VIP 参与添课</span>
              <ArrowRight className="w-3 h-3" />
            </Link>
          )}
        </div>

        {/* 学科筛选条 */}
        <div className="flex flex-wrap items-center gap-2">
          {categories.map((cat) => (
            <button
              key={cat}
              type="button"
              onClick={() => setSelectedCategory(cat)}
              className={`px-3.5 py-1.5 rounded-full text-xs font-semibold transition-colors ${
                selectedCategory === cat
                  ? 'bg-[#0F1D33] text-[#E8CA96] shadow-xs'
                  : 'bg-white/75 dark:bg-white/[0.06] text-content-secondary border border-line-subtle hover:border-[#D4AD72]/50'
              }`}
            >
              {cat}
            </button>
          ))}
        </div>

        {/* 课程卡片网格 */}
        {loading ? (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {[1, 2, 3].map((n) => (
              <div key={n} className="h-80 rounded-3xl bg-white/50 dark:bg-white/[0.04] border border-line-subtle animate-pulse" />
            ))}
          </div>
        ) : filtered.length === 0 ? (
          <div className="rounded-3xl border border-dashed border-line-strong bg-white/70 dark:bg-[#151921]/80 p-12 text-center space-y-3">
            <Film className="w-10 h-10 text-[#D4AD72] mx-auto" />
            <h2 className="text-lg font-bold text-content-primary">当前分类暂无已发布视频课程</h2>
            <p className="text-xs sm:text-sm text-content-muted">
              {canAddPublicVideos ? '点击右上角“添加公开视频 / 粘贴 B 站链接”，1 秒拆解分享文案即可公开上架。' : '课程正在陆续更新中，敬请期待。'}
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {filtered.map((course) => {
              const cover = normalizeCoverUrl(course.coverUrl || course.previewLessons?.[0]?.coverUrl);
              const previewList = course.previewLessons || [];
              return (
                <Link
                  key={course.id}
                  href={`/study/videos/${course.slug}`}
                  className="group rounded-3xl bg-white/88 dark:bg-[#151921]/92 backdrop-blur-md border border-line-subtle hover:border-[#D4AD72]/65 overflow-hidden shadow-sm hover:shadow-xl transition-[transform,border-color,box-shadow] duration-200 hover:-translate-y-1 flex flex-col"
                >
                  {/* 16:9 视频封面预览 */}
                  <div className="relative aspect-video w-full overflow-hidden bg-gradient-to-br from-[#0F1D33] via-[#172B4D] to-[#1B3B6F]">
                    {cover ? (
                      <img
                        src={cover}
                        alt={course.title}
                        referrerPolicy="no-referrer"
                        className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-105"
                      />
                    ) : (
                      <div className="w-full h-full flex flex-col items-center justify-center text-[#E8CA96] p-6">
                        <Sparkles className="w-8 h-8 mb-2 opacity-80" />
                        <span className="text-lg font-display font-bold">{course.title}</span>
                      </div>
                    )}
                    <div className="absolute inset-0 bg-gradient-to-t from-black/75 via-black/15 to-transparent" />

                    <div className="absolute top-3 left-3 flex items-center gap-1.5">
                      <span className="px-2.5 py-0.5 rounded-full bg-black/60 backdrop-blur text-[11px] font-semibold text-[#E8CA96] border border-[#D4AD72]/40">
                        {course.category || '计算机'}
                      </span>
                    </div>

                    <div className="absolute top-3 right-3 flex items-center gap-1.5">
                      <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-black/60 backdrop-blur text-[11px] font-mono text-white">
                        <Layers className="w-3 h-3 text-[#D4AD72]" />
                        <span>{course.lessonCount ?? 0} 讲</span>
                      </span>
                      {course.totalDurationText && (
                        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-black/60 backdrop-blur text-[11px] font-mono text-slate-200">
                          <Clock className="w-3 h-3 text-[#67D9D2]" />
                          <span>{course.totalDurationText}</span>
                        </span>
                      )}
                    </div>

                    <div className="absolute bottom-3 left-3 right-3 flex items-end justify-between gap-3">
                      <h2 className="text-lg sm:text-xl font-bold text-white leading-tight drop-shadow">
                        {course.title}
                      </h2>
                      <span className="w-9 h-9 rounded-full bg-[#D4AD72] text-[#0E1116] flex items-center justify-center shrink-0 shadow-lg transition-transform duration-200 group-hover:scale-110">
                        <Play className="w-4 h-4 fill-current ml-0.5" />
                      </span>
                    </div>
                  </div>

                  {/* 课程摘要与前三讲预览 */}
                  <div className="p-5 flex-1 flex flex-col justify-between gap-4">
                    <div className="space-y-2">
                      {course.subtitle && (
                        <p className="text-xs font-medium text-brand-primary dark:text-[#E8CA96]">
                          {course.subtitle}
                        </p>
                      )}
                      {course.description && (
                        <p className="text-xs text-content-secondary line-clamp-2 leading-relaxed">
                          {course.description}
                        </p>
                      )}
                    </div>

                    {previewList.length > 0 && (
                      <div className="space-y-1.5 pt-2 border-t border-line-subtle">
                        {previewList.map((ls) => (
                          <div key={ls.id} className="flex items-center justify-between gap-2 text-xs text-content-secondary">
                            <div className="flex items-center gap-2 min-w-0">
                              <span className="font-mono text-[10px] px-1.5 py-0.5 rounded bg-surface-muted text-content-primary shrink-0">
                                {String(ls.lessonOrder).padStart(2, '0')}
                              </span>
                              <span className="truncate">{ls.title}</span>
                            </div>
                            {ls.durationText && (
                              <span className="text-[11px] font-mono text-content-muted shrink-0">
                                {ls.durationText}
                              </span>
                            )}
                          </div>
                        ))}
                      </div>
                    )}

                    <div className="flex items-center justify-between pt-2 text-xs font-semibold text-brand-primary dark:text-[#D4AD72]">
                      <span>开始系统学习</span>
                      <ArrowRight className="w-4 h-4 transition-transform group-hover:translate-x-1" />
                    </div>
                  </div>
                </Link>
              );
            })}
          </div>
        )}
      </div>

      <SiteFooter className="mt-auto" />

      <BilibiliQuickImportModal
        open={importOpen}
        onClose={() => setImportOpen(false)}
        onSuccess={() => void loadCourses()}
      />
    </div>
  );
}
