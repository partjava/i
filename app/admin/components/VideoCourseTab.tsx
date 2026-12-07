'use client';

import React, { useCallback, useEffect, useState } from 'react';
import Link from 'next/link';
import { Button, Card, Empty, Input, Modal, Popconfirm, Switch, Tag, message } from 'antd';
import { ExternalLink, Eye, Film, Layers, PlaySquare, Plus, Trash2 } from 'lucide-react';
import {
  buildBilibiliEmbedUrl,
  deleteAdminVideoCourse,
  deleteAdminVideoLesson,
  fetchAdminVideoCourses,
  normalizeCoverUrl,
  updateAdminVideoCourse,
  type VideoCourse,
  type VideoLesson,
} from '@shared/lib/video-courses';
import BilibiliQuickImportModal from '@shared/components/video/BilibiliQuickImportModal';

interface VideoCourseTabProps {
  onLogAdd?: (msg: string, type: 'INFO' | 'WARN' | 'SUCCESS') => void;
  onStatsDirty?: () => void;
}

export default function VideoCourseTab({ onLogAdd, onStatsDirty }: VideoCourseTabProps) {
  const [courses, setCourses] = useState<VideoCourse[]>([]);
  const [loading, setLoading] = useState(true);
  const [selectedCourseId, setSelectedCourseId] = useState<number | null>(null);

  const [importOpen, setImportOpen] = useState(false);
  const [appendTarget, setAppendTarget] = useState<VideoCourse | null>(null);
  const [previewLesson, setPreviewLesson] = useState<VideoLesson | null>(null);
  const [editingTitle, setEditingTitle] = useState<Record<number, string>>({});

  const loadCourses = useCallback(async () => {
    setLoading(true);
    try {
      const list = await fetchAdminVideoCourses();
      const safeList = Array.isArray(list) ? list : [];
      setCourses(safeList);
      setSelectedCourseId((prev) => {
        if (prev && safeList.some((c) => c.id === prev)) return prev;
        return safeList[0]?.id ?? null;
      });
    } catch (e: unknown) {
      message.error(e instanceof Error ? e.message : '加载视频课程失败');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadCourses();
  }, [loadCourses]);

  const selectedCourse = courses.find((c) => c.id === selectedCourseId) || courses[0] || null;

  const handleTogglePublished = async (course: VideoCourse, checked: boolean) => {
    try {
      await updateAdminVideoCourse(course.id, { isPublished: checked });
      message.success(checked ? `课程《${course.title}》已上线` : `课程《${course.title}》已设为草稿`);
      onLogAdd?.(`视频课程《${course.title}》状态 -> ${checked ? '已发布' : '草稿'}`, 'INFO');
      await loadCourses();
    } catch (e: unknown) {
      message.error(e instanceof Error ? e.message : '更新发布状态失败');
    }
  };

  const handleRenameCourse = async (course: VideoCourse) => {
    const nextTitle = (editingTitle[course.id] ?? course.title).trim();
    if (!nextTitle || nextTitle === course.title) return;
    try {
      await updateAdminVideoCourse(course.id, { title: nextTitle });
      message.success('课程标题已更新');
      await loadCourses();
    } catch (e: unknown) {
      message.error(e instanceof Error ? e.message : '修改标题失败');
    }
  };

  const handleDeleteCourse = async (course: VideoCourse) => {
    try {
      await deleteAdminVideoCourse(course.id);
      message.success(`已删除视频课程《${course.title}》`);
      onLogAdd?.(`删除视频课程《${course.title}》`, 'WARN');
      await loadCourses();
      onStatsDirty?.();
    } catch (e: unknown) {
      message.error(e instanceof Error ? e.message : '删除课程失败');
    }
  };

  const handleDeleteLesson = async (lesson: VideoLesson) => {
    try {
      await deleteAdminVideoLesson(lesson.id);
      message.success(`已删除课时「${lesson.title}」`);
      onLogAdd?.(`删除视频课时 #${lesson.id} (${lesson.title})`, 'WARN');
      await loadCourses();
      onStatsDirty?.();
    } catch (e: unknown) {
      message.error(e instanceof Error ? e.message : '删除课时失败');
    }
  };

  return (
    <div className="space-y-4">
      <Card
        title={
          <div className="flex items-center gap-2">
            <PlaySquare size={17} className="text-[#D4AD72]" />
            <span className="font-bold text-content-primary">B 站视频课程管理（智能拆解 · 预览校验 · 零代码上新）</span>
          </div>
        }
        extra={
          <div className="flex items-center gap-2">
            <Link href="/study/videos" target="_blank">
              <Button size="small" icon={<ExternalLink size={13} />}>打开前台视频中心</Button>
            </Link>
            <Button
              type="primary"
              size="small"
              icon={<Plus size={14} />}
              onClick={() => {
                setAppendTarget(null);
                setImportOpen(true);
              }}
            >
              新建课程 / 批量粘贴 B 站链接
            </Button>
          </div>
        }
        className="bg-surface-raised border border-line-subtle rounded-2xl shadow-sm"
      >
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
          {/* 左侧课程列表 */}
          <div className="lg:col-span-4 space-y-2.5">
            {loading ? (
              <div className="py-10 text-center text-xs text-content-muted">加载课程中...</div>
            ) : courses.length === 0 ? (
              <Empty description="暂无视频课程" />
            ) : (
              courses.map((course) => {
                const active = selectedCourse?.id === course.id;
                const cover = normalizeCoverUrl(course.coverUrl || course.lessons?.[0]?.coverUrl);
                return (
                  <div
                    key={course.id}
                    onClick={() => setSelectedCourseId(course.id)}
                    className={`p-3 rounded-2xl border cursor-pointer transition-all space-y-2 ${
                      active
                        ? 'border-[#D4AD72] bg-brand-soft/60 shadow-sm'
                        : 'border-line-subtle bg-surface-page hover:border-[#D4AD72]/50'
                    }`}
                  >
                    <div className="flex items-center gap-3">
                      <div className="w-20 aspect-video rounded-xl overflow-hidden bg-[#0F1D33] shrink-0">
                        {cover ? (
                          <img src={cover} alt={course.title} referrerPolicy="no-referrer" className="w-full h-full object-cover" />
                        ) : (
                          <div className="w-full h-full flex items-center justify-center text-[#D4AD72]">
                            <Film size={16} />
                          </div>
                        )}
                      </div>
                      <div className="min-w-0 flex-1">
                        <div className="flex items-center gap-1.5">
                          <span className="font-bold text-sm text-content-primary truncate">{course.title}</span>
                          <Tag color={course.isPublished ? 'success' : 'default'}>
                            {course.isPublished ? '已发布' : '草稿'}
                          </Tag>
                        </div>
                        <div className="text-xs text-content-muted mt-0.5">
                          {course.category} · {course.lessonCount ?? course.lessons?.length ?? 0} 讲
                          {course.totalDurationText ? ` · ${course.totalDurationText}` : ''}
                        </div>
                        <div className="text-[11px] font-mono text-content-muted truncate">
                          发布者：{course.authorEmail || 'example@qq.com'}
                        </div>
                      </div>
                    </div>
                  </div>
                );
              })
            )}
          </div>

          {/* 右侧课程详情与课时列表 */}
          <div className="lg:col-span-8">
            {selectedCourse ? (
              <div className="p-4 rounded-2xl border border-line-subtle bg-surface-page space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-3 pb-3 border-b border-line-subtle">
                  <div className="flex items-center gap-2 flex-wrap">
                    <Input
                      size="small"
                      className="w-48 font-bold"
                      value={editingTitle[selectedCourse.id] ?? selectedCourse.title}
                      onChange={(e) =>
                        setEditingTitle((prev) => ({ ...prev, [selectedCourse.id]: e.target.value }))
                      }
                    />
                    <Button size="small" onClick={() => void handleRenameCourse(selectedCourse)}>
                      保存标题
                    </Button>
                    <Switch
                      size="small"
                      checked={Boolean(selectedCourse.isPublished)}
                      onChange={(chk) => void handleTogglePublished(selectedCourse, chk)}
                      checkedChildren="上线"
                      unCheckedChildren="草稿"
                    />
                  </div>

                  <div className="flex items-center gap-2">
                    <Button
                      size="small"
                      type="primary"
                      icon={<Plus size={13} />}
                      onClick={() => {
                        setAppendTarget(selectedCourse);
                        setImportOpen(true);
                      }}
                    >
                      粘贴链接批量加课
                    </Button>
                    <Popconfirm
                      title={`确认删除课程《${selectedCourse.title}》及其全部课时？`}
                      onConfirm={() => void handleDeleteCourse(selectedCourse)}
                    >
                      <Button size="small" danger icon={<Trash2 size={13} />}>删课</Button>
                    </Popconfirm>
                  </div>
                </div>

                <div className="space-y-2 max-h-[460px] overflow-y-auto pr-1">
                  {(selectedCourse.lessons || []).length === 0 ? (
                    <Empty description="暂无课时，点击右上角“粘贴链接批量加课”导入" />
                  ) : (
                    (selectedCourse.lessons || []).map((ls) => {
                      const cover = normalizeCoverUrl(ls.coverUrl);
                      return (
                        <div
                          key={ls.id}
                          className="p-2.5 rounded-xl border border-line-subtle bg-surface-raised flex items-center justify-between gap-3"
                        >
                          <div className="flex items-center gap-3 min-w-0">
                            <div className="w-24 aspect-video rounded-lg overflow-hidden bg-[#0F1D33] shrink-0 relative">
                              {cover ? (
                                <img src={cover} alt={ls.title} referrerPolicy="no-referrer" className="w-full h-full object-cover" />
                              ) : (
                                <div className="w-full h-full flex items-center justify-center text-[#E8CA96] text-xs font-mono">
                                  P{String(ls.lessonOrder).padStart(2, '0')}
                                </div>
                              )}
                              {ls.durationText && (
                                <span className="absolute bottom-0.5 right-0.5 px-1 bg-black/70 text-white text-[9px] font-mono rounded">
                                  {ls.durationText}
                                </span>
                              )}
                            </div>

                            <div className="min-w-0">
                              <div className="flex items-center gap-2">
                                <Tag color="blue" className="!m-0 !font-mono">
                                  第 {String(ls.lessonOrder).padStart(2, '0')} 讲
                                </Tag>
                                <span className="font-semibold text-xs sm:text-sm text-content-primary truncate">
                                  {ls.title}
                                </span>
                              </div>
                              <div className="text-[11px] font-mono text-content-muted mt-1 truncate">
                                {ls.bvid}{ls.pageNum > 1 ? ` · P${ls.pageNum}` : ''}
                                {ls.rawTitle && ls.rawTitle !== ls.title ? ` · 原题：${ls.rawTitle}` : ''}
                              </div>
                            </div>
                          </div>

                          <div className="flex items-center gap-1.5 shrink-0">
                            <Button
                              size="small"
                              icon={<Eye size={13} />}
                              onClick={() => setPreviewLesson(ls)}
                            >
                              预览播放
                            </Button>
                            <Popconfirm
                              title={`删除课时「${ls.title}」？`}
                              onConfirm={() => void handleDeleteLesson(ls)}
                            >
                              <Button size="small" danger icon={<Trash2 size={13} />} />
                            </Popconfirm>
                          </div>
                        </div>
                      );
                    })
                  )}
                </div>
              </div>
            ) : (
              <div className="p-10 rounded-2xl border border-dashed border-line-strong text-center text-xs text-content-muted">
                <Layers className="w-8 h-8 mx-auto mb-2 text-[#D4AD72]" />
                <span>请从左侧选择一门视频课程或新建课程</span>
              </div>
            )}
          </div>
        </div>
      </Card>

      <BilibiliQuickImportModal
        open={importOpen}
        onClose={() => setImportOpen(false)}
        targetCourseId={appendTarget?.id ?? null}
        targetCourseTitle={appendTarget?.title}
        onSuccess={() => {
          void loadCourses();
          onStatsDirty?.();
        }}
      />

      <Modal
        open={Boolean(previewLesson)}
        onCancel={() => setPreviewLesson(null)}
        footer={null}
        width={820}
        title={previewLesson ? `📺 预览：第 ${String(previewLesson.lessonOrder).padStart(2, '0')} 讲 · ${previewLesson.title}` : ''}
      >
        {previewLesson && (
          <div className="aspect-video w-full rounded-2xl overflow-hidden bg-black mt-2">
            <iframe
              src={buildBilibiliEmbedUrl(previewLesson.bvid, previewLesson.pageNum)}
              title={previewLesson.title}
              className="w-full h-full border-0"
              allowFullScreen
              referrerPolicy="no-referrer"
            />
          </div>
        )}
      </Modal>
    </div>
  );
}
