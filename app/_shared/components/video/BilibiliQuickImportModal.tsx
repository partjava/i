'use client';

import React, { useMemo, useState } from 'react';
import { Check, Eye, Loader2, Play, Sparkles, Wand2, X } from 'lucide-react';
import { message } from 'antd';
import {
  batchAddPublicVideoLessons,
  buildBilibiliEmbedUrl,
  createPublicVideoCourse,
  parseBilibiliShareBatch,
  resolveBilibiliMetadata,
  type ParsedBilibiliShareItem,
} from '@shared/lib/video-courses';

interface BilibiliQuickImportModalProps {
  open: boolean;
  onClose: () => void;
  /** 若传入 courseId，则为已有课程批量追加课时；否则创建新视频课程并导入 */
  targetCourseId?: number | null;
  targetCourseTitle?: string;
  onSuccess?: () => void;
}

const SAMPLE_PLACEHOLDER = `可直接整段粘贴 B 站“分享 -> 复制链接”的多行内容，系统会自动识别课程名、序号、章节标题与 BV 号，例如：\n【数据结构_01：8大排序与查找全拆解】 https://www.bilibili.com/video/BV1pZkQzCEEo/\n【数据结构_02：8大线性结构动画】 https://www.bilibili.com/video/BV1AZkQzCE4w/`;

export default function BilibiliQuickImportModal({
  open,
  onClose,
  targetCourseId,
  targetCourseTitle,
  onSuccess,
}: BilibiliQuickImportModalProps) {
  const isAppendMode = Boolean(targetCourseId);
  const [rawText, setRawText] = useState('');
  const [courseTitle, setCourseTitle] = useState('');
  const [subtitle, setSubtitle] = useState('');
  const [category, setCategory] = useState('计算机');
  const [description, setDescription] = useState('');
  const [defaultLinkedPath, setDefaultLinkedPath] = useState('/code/editor');
  const [previewIdx, setPreviewIdx] = useState(0);
  const [resolvedCoverMap, setResolvedCoverMap] = useState<Record<string, { coverUrl?: string; durationText?: string }>>({});
  const [resolving, setResolving] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  const parsedItems: ParsedBilibiliShareItem[] = useMemo(() => {
    const base = parseBilibiliShareBatch(rawText);
    return base.map((item) => ({
      ...item,
      coverUrl: item.coverUrl || resolvedCoverMap[item.bvid]?.coverUrl,
      durationText: item.durationText || resolvedCoverMap[item.bvid]?.durationText,
    }));
  }, [rawText, resolvedCoverMap]);

  const effectiveCourseTitle = courseTitle.trim() || parsedItems.find((i) => i.courseName)?.courseName || '';
  const activePreview = parsedItems[Math.min(previewIdx, Math.max(0, parsedItems.length - 1))] || null;

  if (!open) return null;

  const handleResolveMetadata = async () => {
    if (parsedItems.length === 0) {
      message.warning('请先粘贴包含 BV 号的 B 站视频分享链接');
      return;
    }
    setResolving(true);
    try {
      const nextMap: Record<string, { coverUrl?: string; durationText?: string }> = { ...resolvedCoverMap };
      let remoteHits = 0;
      for (const item of parsedItems.slice(0, 12)) {
        try {
          const res = await resolveBilibiliMetadata(item.sourceUrl);
          if (res.coverUrl || res.durationText) {
            nextMap[item.bvid] = { coverUrl: res.coverUrl, durationText: res.durationText };
            if (res.fetchedRemote) remoteHits += 1;
          }
        } catch {
          // 跳过单条解析失败
        }
      }
      setResolvedCoverMap(nextMap);
      if (remoteHits > 0) {
        message.success(`已自动补全 ${remoteHits} 条视频的真实封面与时长`);
      } else {
        message.info('已完成标题与 BV 号本地拆解（线上如遇 B 站限流，封面将自动使用站点精致默认封面）');
      }
    } finally {
      setResolving(false);
    }
  };

  const handleSubmit = async () => {
    if (!isAppendMode && !effectiveCourseTitle) {
      message.warning('请填写课程标题，或在粘贴内容中包含【课程名_01：章节标题】');
      return;
    }
    if (parsedItems.length === 0) {
      message.warning('未识别到有效 B 站 BV 视频链接');
      return;
    }
    setSubmitting(true);
    try {
      if (isAppendMode && targetCourseId) {
        const res = await batchAddPublicVideoLessons(targetCourseId, {
          lessons: parsedItems.map((it) => ({
            lessonOrder: it.lessonOrder,
            title: it.title,
            rawTitle: it.rawTitle,
            bvid: it.bvid,
            pageNum: it.pageNum,
            sourceUrl: it.sourceUrl,
            coverUrl: it.coverUrl || '',
            durationText: it.durationText || '',
            linkedPath: defaultLinkedPath.trim(),
          })),
        });
        message.success(`已成功追加 ${res.insertedCount} 节公开课时`);
      } else {
        const res = await createPublicVideoCourse({
          title: effectiveCourseTitle,
          subtitle: subtitle.trim() || `${parsedItems.length} 节精品视频讲解`,
          category,
          description: description.trim(),
          defaultLinkedPath: defaultLinkedPath.trim(),
          lessons: parsedItems.map((it) => ({
            lessonOrder: it.lessonOrder,
            title: it.title,
            rawTitle: it.rawTitle,
            bvid: it.bvid,
            pageNum: it.pageNum,
            sourceUrl: it.sourceUrl,
            coverUrl: it.coverUrl || '',
            durationText: it.durationText || '',
            linkedPath: defaultLinkedPath.trim(),
          })),
        });
        message.success(`公开课程《${res.title}》发布成功，已导入 ${res.importedLessons} 讲`);
      }
      setRawText('');
      setCourseTitle('');
      setSubtitle('');
      setDescription('');
      setResolvedCoverMap({});
      onSuccess?.();
      onClose();
    } catch (e: unknown) {
      message.error(e instanceof Error ? e.message : '保存视频课程失败');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-[1000] bg-black/65 backdrop-blur-sm flex items-center justify-center p-3 sm:p-6">
      <div className="w-full max-w-5xl max-h-[90dvh] rounded-3xl border border-[#D4AD72]/35 bg-[#FAFBFD] dark:bg-[#111622] text-content-primary shadow-2xl flex flex-col overflow-hidden">
        <div className="px-5 py-4 border-b border-line-subtle bg-[#0F1D33] text-[#F7F4EE] flex items-center justify-between gap-3">
          <div>
            <div className="inline-flex items-center gap-1.5 text-[11px] font-mono text-[#D4AD72]">
              <Sparkles className="w-3.5 h-3.5" />
              <span>BILIBILI SMART PARSER · ZERO CODE</span>
            </div>
            <h3 className="text-lg font-bold mt-0.5">
              {isAppendMode ? `向《${targetCourseTitle}》批量追加课时` : '新建视频课程并智能导入 B 站章节'}
            </h3>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="关闭导入弹窗"
            className="p-2 rounded-full text-white/75 hover:text-white hover:bg-white/10 transition-colors"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="px-5 py-2.5 bg-amber-500/12 border-b border-amber-500/25 text-xs text-amber-800 dark:text-[#E8CA96] flex items-center gap-2">
          <Sparkles className="w-3.5 h-3.5 shrink-0 text-[#D4AD72]" />
          <span>
            <strong>全站公开视频共创说明：</strong>通过此处添加的课程与章节均为<strong>全站公开可见</strong>，平台不提供私密视频模式。
          </span>
        </div>

        <div className="flex-1 min-h-0 overflow-y-auto p-5 grid grid-cols-1 lg:grid-cols-12 gap-5">
          {/* 左侧：课程基础信息与粘贴区 */}
          <div className="lg:col-span-6 space-y-4">
            {!isAppendMode && (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 p-3.5 rounded-2xl bg-surface-muted/70 border border-line-subtle">
                <div className="sm:col-span-2">
                  <label className="block text-xs font-semibold text-content-secondary mb-1">
                    课程名称（粘贴【课程名_01：...】后会自动提取，可覆盖）
                  </label>
                  <input
                    value={courseTitle}
                    onChange={(e) => setCourseTitle(e.target.value)}
                    placeholder={parsedItems.find((i) => i.courseName)?.courseName || '例如：数据结构 / 操作系统'}
                    className="w-full px-3 py-2 rounded-xl border border-line-subtle bg-surface-raised text-sm text-content-primary focus:outline-none focus:border-[#D4AD72]"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-content-secondary mb-1">所属学科</label>
                  <select
                    value={category}
                    onChange={(e) => setCategory(e.target.value)}
                    className="w-full px-3 py-2 rounded-xl border border-line-subtle bg-surface-raised text-sm text-content-primary focus:outline-none focus:border-[#D4AD72]"
                  >
                    <option value="计算机">计算机</option>
                    <option value="人工智能">人工智能</option>
                    <option value="软件工程">软件工程</option>
                    <option value="网络安全">网络安全</option>
                    <option value="算法与竞赛">算法与竞赛</option>
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-semibold text-content-secondary mb-1">站内联动实践入口</label>
                  <input
                    value={defaultLinkedPath}
                    onChange={(e) => setDefaultLinkedPath(e.target.value)}
                    placeholder="/code/editor"
                    className="w-full px-3 py-2 rounded-xl border border-line-subtle bg-surface-raised text-sm text-content-primary focus:outline-none focus:border-[#D4AD72]"
                  />
                </div>
                <div className="sm:col-span-2">
                  <label className="block text-xs font-semibold text-content-secondary mb-1">课程副标题 / 简介</label>
                  <input
                    value={subtitle}
                    onChange={(e) => setSubtitle(e.target.value)}
                    placeholder="一句话概括这门视频合集的核心内容"
                    className="w-full px-3 py-2 rounded-xl border border-line-subtle bg-surface-raised text-sm text-content-primary focus:outline-none focus:border-[#D4AD72]"
                  />
                </div>
              </div>
            )}

            <div>
              <div className="flex items-center justify-between mb-1.5">
                <label className="text-xs font-semibold text-content-secondary">
                  粘贴 B 站分享文案 / 链接（一行一集，支持一次贴多行）
                </label>
                <button
                  type="button"
                  onClick={() => void handleResolveMetadata()}
                  disabled={resolving || parsedItems.length === 0}
                  className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-brand-primary/10 text-brand-primary dark:bg-[#D4AD72]/15 dark:text-[#E8CA96] text-[11px] font-semibold disabled:opacity-45"
                >
                  {resolving ? <Loader2 className="w-3 h-3 animate-spin" /> : <Wand2 className="w-3 h-3" />}
                  <span>尝试拉取封面与时长</span>
                </button>
              </div>
              <textarea
                rows={7}
                value={rawText}
                onChange={(e) => {
                  setRawText(e.target.value);
                  setPreviewIdx(0);
                }}
                placeholder={SAMPLE_PLACEHOLDER}
                className="w-full px-3.5 py-2.5 rounded-2xl border border-line-subtle bg-surface-raised text-xs font-mono leading-relaxed text-content-primary focus:outline-none focus:border-[#D4AD72]"
              />
            </div>

            {parsedItems.length > 0 && (
              <div className="rounded-2xl border border-line-subtle bg-surface-raised p-3 space-y-2 max-h-56 overflow-y-auto">
                <div className="text-xs font-bold text-content-primary flex items-center justify-between">
                  <span>智能切分结果（共识别 {parsedItems.length} 讲，已按序号排好）</span>
                  <span className="text-[11px] font-normal text-content-muted">点击任意条可右侧实时播片预览</span>
                </div>
                {parsedItems.map((item, idx) => (
                  <button
                    key={`${item.bvid}-${idx}`}
                    type="button"
                    onClick={() => setPreviewIdx(idx)}
                    className={`w-full text-left px-3 py-2 rounded-xl border text-xs flex items-center justify-between gap-2 transition-colors ${
                      previewIdx === idx
                        ? 'border-[#D4AD72] bg-[#D4AD72]/12 text-content-primary font-semibold'
                        : 'border-line-subtle hover:bg-surface-muted/60 text-content-secondary'
                    }`}
                  >
                    <div className="min-w-0 flex items-center gap-2">
                      <span className="px-1.5 py-0.5 rounded bg-[#0F1D33] text-[#E8CA96] font-mono text-[10px] shrink-0">
                        {String(item.lessonOrder).padStart(2, '0')}
                      </span>
                      <span className="truncate">{item.title}</span>
                    </div>
                    <span className="text-[10px] font-mono text-content-muted shrink-0">
                      {item.bvid}{item.pageNum > 1 ? ` P${item.pageNum}` : ''}
                    </span>
                  </button>
                ))}
              </div>
            )}
          </div>

          {/* 右侧：实时 16:9 B 站播放器与封面预览 */}
          <div className="lg:col-span-6 flex flex-col gap-3">
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold text-content-primary flex items-center gap-1.5">
                <Eye className="w-3.5 h-3.5 text-[#D4AD72]" />
                <span>实时播放器预览（保存前直接检验是否贴错集）</span>
              </span>
              {activePreview && (
                <span className="text-[11px] font-mono text-content-muted">
                  第 {String(activePreview.lessonOrder).padStart(2, '0')} 讲 · {activePreview.bvid}
                </span>
              )}
            </div>

            {activePreview ? (
              <div className="space-y-3">
                <div className="relative aspect-video w-full rounded-2xl overflow-hidden border border-[#D4AD72]/35 bg-[#0B0F17] shadow-lg">
                  <iframe
                    src={buildBilibiliEmbedUrl(activePreview.bvid, activePreview.pageNum)}
                    title={activePreview.title}
                    className="w-full h-full border-0"
                    allowFullScreen
                    referrerPolicy="no-referrer"
                  />
                </div>
                <div className="p-3 rounded-xl bg-surface-muted/70 border border-line-subtle text-xs space-y-1">
                  <div className="font-semibold text-content-primary">{activePreview.title}</div>
                  {activePreview.rawTitle && (
                    <div className="text-[11px] text-content-muted">原始分享标题：{activePreview.rawTitle}</div>
                  )}
                </div>
              </div>
            ) : (
              <div className="aspect-video w-full rounded-2xl border border-dashed border-line-strong bg-surface-muted/40 flex flex-col items-center justify-center gap-2 text-content-muted p-6 text-center">
                <Play className="w-8 h-8 text-[#D4AD72]/70" />
                <p className="text-xs sm:text-sm font-medium">粘贴 B 站分享链接后，这里会立刻渲染真实视频预览画面</p>
                <p className="text-[11px] opacity-75">支持 `【课程名_01：章节名】 https://www.bilibili.com/video/BV...` 格式批量解析</p>
              </div>
            )}
          </div>
        </div>

        <div className="px-5 py-3.5 border-t border-line-subtle bg-surface-raised flex items-center justify-between gap-3">
          <span className="text-xs text-content-muted">
            已识别 <strong className="text-content-primary">{parsedItems.length}</strong> 个视频章节
          </span>
          <div className="flex items-center gap-2.5">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 rounded-xl border border-line-subtle text-xs font-medium text-content-secondary hover:bg-surface-muted"
            >
              取消
            </button>
            <button
              type="button"
              disabled={submitting || parsedItems.length === 0}
              onClick={() => void handleSubmit()}
              className="inline-flex items-center gap-1.5 px-5 py-2 rounded-xl bg-[#0F1D33] hover:bg-[#1B3B6F] text-[#F7F4EE] text-xs font-bold disabled:opacity-45 shadow-sm"
            >
              {submitting ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Check className="w-3.5 h-3.5 text-[#D4AD72]" />}
              <span>{isAppendMode ? '确认追加公开课时' : '公开发布课程并上架'}</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
