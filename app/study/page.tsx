'use client';
import Link from 'next/link';
import { useParams } from 'next/navigation';
import { Sparkles } from 'lucide-react';
import CategoryDisplay from '../_shared/components/CategoryDisplay';
import SiteFooter from '../_shared/components/SiteFooter';

const ATLAS_SHORTCUTS = [
  { id: 'ai', label: 'AI 演进 42 篇', span: '1943–2026', icon: '🧠', accent: 'text-violet-600 dark:text-violet-300' },
  { id: 'systems', label: '计算机系统 30', span: '1936–2026', icon: '💻', accent: 'text-sky-600 dark:text-sky-300' },
  { id: 'distributed', label: '分布式架构 24', span: '1978–2026', icon: '🏗️', accent: 'text-emerald-600 dark:text-emerald-300' },
  { id: 'security', label: '密码与安全 24', span: '1949–2026', icon: '🛡️', accent: 'text-amber-600 dark:text-[#E8CA96]' },
] as const;

export default function StudyPage() {
  const params = useParams();
  const category = params?.category as string;
  const topic = params?.topic as string;

  return (
    <div className="min-h-[calc(100vh-70px)] bg-transparent flex flex-col justify-between">
      <div className="max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 pt-5 pb-6 space-y-5">
        <div className="bg-white/85 dark:bg-[#151921]/85 backdrop-blur-md shadow-sm rounded-2xl px-6 py-4 sm:px-7 border border-line-subtle">
          {category && topic ? (
            <>
              <h1 className="text-2xl font-bold font-display text-content-primary mb-2">
                {category} - {topic}
              </h1>
              <div className="prose max-w-none">
                <p className="text-content-secondary">
                  这里是 {category} 分类下 {topic} 的学习内容。
                </p>
              </div>
            </>
          ) : (
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex flex-wrap items-center gap-3 min-w-0">
                <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-surface-muted border border-line-subtle text-brand-primary text-[11px] font-mono font-semibold shrink-0">
                  <span className="w-1.5 h-1.5 rounded-full bg-[#D4AD72]" />
                  <span>UNOLGY · 课程书院</span>
                </span>
                <h1 className="text-lg sm:text-xl font-display font-bold text-content-primary shrink-0">
                  禾硙全栈课程书院
                </h1>
                <p className="hidden xl:block text-content-muted text-xs truncate">
                  点击下方学科专题直达双页翻书讲义与配套笔记，或前往知识图谱串联全栈路线
                </p>
              </div>
              <div className="flex flex-wrap items-center gap-2 shrink-0">
                <Link
                  href="/study/atlas"
                  className="inline-flex items-center gap-1 px-3.5 py-1.5 rounded-xl font-semibold text-xs text-[#9A7234] dark:text-[#E8CA96] bg-[#D4AD72]/15 hover:bg-[#D4AD72]/25 border border-[#D4AD72]/40 shadow-sm transition-all"
                >
                  <Sparkles className="w-3.5 h-3.5" />
                  <span>IT 发展演进</span>
                </Link>
                <Link
                  href="/study/manage"
                  className="px-3.5 py-1.5 rounded-xl font-semibold text-xs text-white bg-[#1F7A5C] hover:bg-[#19644b] shadow-sm transition-all"
                >
                  + 新增课程
                </Link>
                <Link
                  href="/knowledge-graph"
                  className="px-3.5 py-1.5 rounded-xl font-semibold text-xs text-content-inverse bg-brand-primary hover:bg-brand-hover shadow-sm transition-all"
                >
                  进入全栈知识图谱
                </Link>
                <Link
                  href="/code/editor"
                  className="px-3.5 py-1.5 rounded-xl font-semibold text-xs text-content-primary bg-surface-muted hover:bg-brand-soft border border-line-strong transition-all"
                >
                  极客代码工坊 & 3D 算法
                </Link>
              </div>
            </div>
          )}
        </div>

        {/* 四域技术演进图鉴快捷导览条 */}
        {!(category && topic) && (
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
            {ATLAS_SHORTCUTS.map((item) => (
              <Link
                key={item.id}
                href={`/study/atlas?domain=${item.id}`}
                className="group rounded-2xl bg-white/80 dark:bg-[#151921]/80 backdrop-blur-md border border-line-subtle hover:border-[#D4AD72]/60 px-4 py-3 shadow-xs hover:shadow-md transition-all flex items-center justify-between gap-2"
              >
                <div className="flex items-center gap-2.5 min-w-0">
                  <span className="text-lg shrink-0">{item.icon}</span>
                  <div className="min-w-0">
                    <div className={`text-xs sm:text-sm font-bold truncate ${item.accent}`}>
                      {item.label}
                    </div>
                    <div className="text-[10px] font-mono text-content-muted">
                      {item.span} · 微图谱系
                    </div>
                  </div>
                </div>
                <span className="text-xs font-semibold text-content-muted group-hover:text-brand-primary dark:group-hover:text-[#D4AD72] transition-colors shrink-0">
                  →
                </span>
              </Link>
            ))}
          </div>
        )}

        <CategoryDisplay />
      </div>
      <SiteFooter className="!py-2.5" />
    </div>
  );
} 