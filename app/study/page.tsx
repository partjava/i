'use client';
import Link from 'next/link';
import { useParams } from 'next/navigation';
import { ArrowRight, Plus, Sparkles } from 'lucide-react';
import CategoryDisplay from '../_shared/components/CategoryDisplay';
import SiteFooter from '../_shared/components/SiteFooter';
import { DomainIcon } from '../_shared/components/DomainIcon';
import MistGlassSpotlight from '../_shared/components/effects/MistGlassSpotlight';

const ATLAS_SHORTCUTS = [
  {
    id: 'ai',
    label: 'AI 演进 42 篇',
    span: '1943–2026',
    iconBg: 'bg-violet-500/12 text-violet-600 dark:bg-violet-400/15 dark:text-violet-300',
    accent: 'text-violet-700 dark:text-violet-300',
  },
  {
    id: 'systems',
    label: '计算机系统 30 篇',
    span: '1936–2026',
    iconBg: 'bg-sky-500/12 text-sky-600 dark:bg-sky-400/15 dark:text-sky-300',
    accent: 'text-sky-700 dark:text-sky-300',
  },
  {
    id: 'distributed',
    label: '分布式架构 24 篇',
    span: '1978–2026',
    iconBg: 'bg-emerald-500/12 text-emerald-600 dark:bg-emerald-400/15 dark:text-emerald-300',
    accent: 'text-emerald-700 dark:text-emerald-300',
  },
  {
    id: 'security',
    label: '密码与安全 24 篇',
    span: '1949–2026',
    iconBg: 'bg-amber-500/12 text-amber-600 dark:bg-[#D4AD72]/18 dark:text-[#E8CA96]',
    accent: 'text-amber-700 dark:text-[#E8CA96]',
  },
] as const;

export default function StudyPage() {
  const params = useParams();
  const category = params?.category as string;
  const topic = params?.topic as string;

  return (
    <div className="min-h-[calc(100vh-70px)] bg-transparent flex flex-col justify-between">
      <div className="max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 pt-3 pb-2 space-y-2.5">
        {category && topic ? (
          <div className="bg-white/85 dark:bg-[#151921]/85 backdrop-blur-md shadow-sm rounded-2xl px-6 py-4 sm:px-7 border border-line-subtle">
            <h1 className="text-2xl font-bold font-display text-content-primary mb-2">
              {category} - {topic}
            </h1>
            <div className="prose max-w-none">
              <p className="text-content-secondary">
                这里是 {category} 分类下 {topic} 的学习内容。
              </p>
            </div>
          </div>
        ) : (
          <MistGlassSpotlight variant="header" className="rounded-2xl px-4 sm:px-5 py-2.5">
            <div className="flex flex-wrap items-center justify-between gap-2.5">
              <div className="flex flex-wrap items-center gap-2.5 min-w-0">
                <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-surface-muted/85 border border-line-subtle text-brand-primary text-[11px] font-mono font-semibold shrink-0">
                  <span className="w-1.5 h-1.5 rounded-full bg-[#D4AD72]" />
                  <span>UNOLGY · 课程书院</span>
                </span>
                <h1 className="text-base sm:text-lg font-display font-bold text-content-primary shrink-0">
                  禾硙全栈课程书院
                </h1>
                <p className="hidden xl:block text-content-muted text-xs truncate">
                  点击下方学科专题直达双页翻书讲义与配套笔记，或前往知识图谱串联全栈路线
                </p>
              </div>
              <div className="flex flex-wrap items-center gap-2 shrink-0">
                <Link prefetch={false}
                  href="/knowledge-graph?mode=atlas"
                  className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl font-semibold text-xs bg-brand-primary text-content-inverse hover:bg-brand-hover shadow-sm transition-all"
                >
                  <Sparkles className="w-3.5 h-3.5 text-[#D4AD72]" />
                  <span>IT 发展演进</span>
                </Link>
                <Link prefetch={false}
                  href="/study/manage"
                  className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl font-semibold text-xs text-white bg-emerald-600/90 hover:bg-emerald-600 shadow-sm transition-all"
                >
                  <Plus className="w-3.5 h-3.5" />
                  <span>新增课程</span>
                </Link>
                <Link prefetch={false}
                  href="/knowledge-graph"
                  className="px-3 py-1.5 rounded-xl font-semibold text-xs text-content-primary bg-white/80 dark:bg-white/10 hover:border-[#D4AD72]/60 border border-line-subtle backdrop-blur-sm transition-all"
                >
                  全栈知识图谱
                </Link>
                <Link prefetch={false}
                  href="/code/editor"
                  className="px-3 py-1.5 rounded-xl font-semibold text-xs text-content-secondary hover:text-content-primary bg-white/80 dark:bg-white/10 hover:border-[#D4AD72]/60 border border-line-subtle backdrop-blur-sm transition-all"
                >
                  极客代码工坊 & 3D 算法
                </Link>
              </div>
            </div>
          </MistGlassSpotlight>
        )}

        {/* 四域技术演进图鉴快捷导览条（融合素笺/墨砚毛玻璃质感） */}
        {!(category && topic) && (
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-2.5">
            {ATLAS_SHORTCUTS.map((item) => (
              <Link prefetch={false}
                key={item.id}
                href={`/knowledge-graph?mode=atlas&domain=${item.id}`}
                className="group px-3 py-2 rounded-xl bg-white/85 dark:bg-[#151921]/85 backdrop-blur-md border border-line-subtle hover:border-[#D4AD72]/65 hover:bg-white dark:hover:bg-[#192234] shadow-xs transition-all flex items-center justify-between gap-2"
              >
                <div className="flex items-center gap-2.5 min-w-0">
                  <span
                    className={`w-7 h-7 rounded-lg flex items-center justify-center shrink-0 ${item.iconBg}`}
                  >
                    <DomainIcon domainKey={item.id} className="w-3.5 h-3.5" />
                  </span>
                  <div className="min-w-0">
                    <div className={`text-xs sm:text-[13px] font-bold truncate ${item.accent}`}>
                      {item.label}
                    </div>
                    <div className="text-[10.5px] font-mono text-content-muted leading-tight">
                      {item.span}
                    </div>
                  </div>
                </div>
                <ArrowRight className="w-3.5 h-3.5 text-content-muted group-hover:text-brand-primary dark:group-hover:text-[#D4AD72] group-hover:translate-x-0.5 transition-all shrink-0" />
              </Link>
            ))}
          </div>
        )}

        <CategoryDisplay />
      </div>
      <SiteFooter className="!py-2" />
    </div>
  );
}
