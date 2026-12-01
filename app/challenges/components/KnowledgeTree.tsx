'use client';

import React, { useState, useEffect } from 'react';
import { motion } from 'framer-motion';
import { BookOpen, Settings, ChevronRight, ArrowLeft, Sparkles, Loader } from 'lucide-react';
import { Stage } from './data';
import { findChallengeVisualizer } from './visualizers';
import ReactMarkdown from 'react-markdown';
import remarkGfm from 'remark-gfm';
import rehypeHighlight from 'rehype-highlight';
import remarkMath from 'remark-math';
import rehypeKatex from 'rehype-katex';
import 'katex/dist/katex.min.css';

// 小节折叠组件（独立管理展开/收起状态）
function SubtopicSection({ child, isSelected, selectedLevelIndex = 0, onSelectNode, challenges, totalLevels, passedLevels, allPassed }: {
  child: string; isSelected: boolean; selectedLevelIndex?: number; onSelectNode: (n: string, levelIndex?: number) => void;
  challenges: any[]; totalLevels: number; passedLevels: number; allPassed: boolean;
}) {
  const [expanded, setExpanded] = useState(isSelected);
  useEffect(() => {
    if (isSelected) setExpanded(true);
  }, [isSelected]);

  return (
    <div className="mb-1">
      <button
        onClick={() => { setExpanded(!expanded); onSelectNode(child, 0); }}
        className={`w-full text-left px-3 py-2 rounded-lg text-xs flex justify-between items-center transition ${
          isSelected ? 'bg-[#D4AD72]/15 text-[#F2EDE4] border border-[#D4AD72]/35' : 'text-slate-400 hover:text-[#F2EDE4] hover:bg-white/5'
        }`}
      >
        <div className="flex items-center gap-1.5 min-w-0 w-[75%]">
          <ChevronRight className={`w-3 h-3 shrink-0 text-[#D4AD72]/80 transition-transform ${expanded ? 'rotate-90' : ''}`} />
          <span className="truncate font-medium">{child}</span>
          {allPassed && <span className="text-emerald-400 font-bold text-[10px] shrink-0">✓</span>}
        </div>
        <div className="flex items-center gap-2 shrink-0">
          {totalLevels > 0 && (
            <span className={`text-[10px] font-mono px-1.5 py-0.5 rounded ${allPassed ? 'bg-emerald-900/40 text-emerald-400' : passedLevels > 0 ? 'bg-amber-900/30 text-amber-400' : 'bg-slate-800 text-slate-500'}`}>
              {passedLevels}/{totalLevels}
            </span>
          )}
        </div>
      </button>
      {expanded && (
        <div className="pl-4 mt-1 space-y-0.5 border-l border-white/10 ml-2">
          {challenges.map((lv: any, lIdx: number) => {
            const lvPassed = Boolean(lv.completed || lv.record?.codePassed || lv.record?.isPassed || lv.userRecord?.codePassed);
            return (
              <button key={lIdx} onClick={() => onSelectNode(child, lIdx)}
                className={`w-full text-left px-2.5 py-1.5 rounded-lg text-[11px] flex justify-between items-center transition ${isSelected && selectedLevelIndex === lIdx ? 'bg-[#D4AD72]/15 text-[#D4AD72]' : 'text-slate-400 hover:text-[#F2EDE4] hover:bg-white/5'}`}
              >
                <div className="flex items-center gap-1.5 min-w-0 w-[85%]">
                  <span className="text-[9px] text-[#D4AD72]/75 font-mono shrink-0">{lv.authorId ? `unolgy-${lv.levelIndex || '?'}` : '官方'}</span>
                  <span className="truncate text-[11px]">{lv.levelTitle || lv.title || '未命名'}</span>
                </div>
                {lvPassed && <span className="text-emerald-400 text-[10px] shrink-0">✓</span>}
              </button>
            );
          })}
          <div className="px-2.5 py-1 text-[10px] text-slate-500 italic">更多关卡筹备中...</div>
        </div>
      )}
    </div>
  );
}

interface KnowledgeTreeProps {
  selectedStage: Stage;
  selectedNodeName: string;
  selectedLevelIndex?: number;
  onSelectNode: (nodeName: string, levelIndex?: number) => void;
  onSelectLevel: (levelIndex: number) => void;
  onBackToUniverse: () => void;
  onStartQuiz: () => void;
  dbChallenges?: any[];
}

export const KnowledgeTree: React.FC<KnowledgeTreeProps> = ({
  selectedStage,
  selectedNodeName,
  selectedLevelIndex = 0,
  onSelectNode,
  onSelectLevel,
  onBackToUniverse,
  onStartQuiz,
  dbChallenges = []
}) => {
  const [allLevels, setAllLevels] = useState<any[]>([]);
  const [previewIdx, setPreviewIdx] = useState<number>(0);
  const [loadError, setLoadError] = useState(false);
  const [loading, setLoading] = useState<boolean>(true);
  const [mobileTreeOpen, setMobileTreeOpen] = useState<boolean>(false);

  const detail = allLevels[previewIdx] || null;
  const Visualizer = findChallengeVisualizer(
    selectedStage.id,
    selectedNodeName,
    detail?.levelTitle,
    detail?.levelIndex ?? (previewIdx + 1)
  );

  // 动态加载子话题所有关卡
  useEffect(() => {
    const request = new AbortController();
    const fetchDetail = async () => {
      setLoading(true);
      setLoadError(false);
      try {
        const res = await fetch(`/api/star-challenges/levels?subtopicName=${encodeURIComponent(selectedNodeName)}`, { signal: request.signal });
        if (!res.ok) throw new Error(`HTTP ${res.status}`);
        const data = await res.json();
        if (request.signal.aborted) return;
        if (!data.success || !Array.isArray(data.levels)) throw new Error("Invalid challenge response");
        if (data.levels.length > 0) {
          setAllLevels(data.levels);
          setPreviewIdx(Math.min(selectedLevelIndex || 0, data.levels.length - 1));
        } else {
          setAllLevels([]);
          setPreviewIdx(0);
        }
      } catch (err) {
        if (request.signal.aborted) return;
        setLoadError(true);
        console.error('获取知识树看板数据失败:', err);
        setAllLevels([]);
        setPreviewIdx(0);
      } finally {
        if (!request.signal.aborted) setLoading(false);
      }
    };

    fetchDetail();
    return () => request.abort();
  }, [selectedNodeName]);

  // 切换关卡序号时直接同步预览索引，避免重复请求闪烁
  useEffect(() => {
    if (allLevels.length > 0) {
      setPreviewIdx(Math.min(selectedLevelIndex || 0, allLevels.length - 1));
    } else {
      setPreviewIdx(selectedLevelIndex || 0);
    }
  }, [selectedLevelIndex, allLevels.length]);

  // 当用户在侧边栏点击关卡时切换预览
  const handleLevelClick = (child: string, levelIdx: number = 0) => {
    onSelectNode(child, levelIdx);
    setPreviewIdx(levelIdx);
    setMobileTreeOpen(false);
  };

  const renderTheoryMarkdown = (text: string) => {
    if (!text) return null;
    return (
      <div className="prose prose-invert prose-xs max-w-none text-slate-300 space-y-2 leading-relaxed text-xs">
        <ReactMarkdown
          remarkPlugins={[remarkGfm, remarkMath]}
          rehypePlugins={[rehypeHighlight, rehypeKatex]}
        >
          {text}
        </ReactMarkdown>
      </div>
    );
  };

  return (
    <motion.div
      initial={{ opacity: 0, x: 20 }}
      animate={{ opacity: 1, x: 0 }}
      exit={{ opacity: 0, x: -20 }}
      transition={{ duration: 0.3 }}
      className="w-full h-full flex flex-col lg:flex-row overflow-hidden p-3 sm:p-6 gap-3 sm:gap-6 relative"
    >
      {/* 移动端知识点目录切换栏 */}
      <div className="flex lg:hidden items-center justify-between gap-2 px-3 py-2 rounded-xl border border-white/10 bg-[#12161F]/90 shrink-0">
        <button
          type="button"
          onClick={() => setMobileTreeOpen((v) => !v)}
          className="inline-flex items-center gap-1.5 text-xs font-medium text-[#D4AD72]"
        >
          <BookOpen className="w-3.5 h-3.5" />
          <span className="truncate max-w-[180px]">{selectedStage.name} · {selectedNodeName}</span>
          <span className="px-1.5 py-0.5 rounded bg-[#D4AD72]/15 text-[10px]">
            {mobileTreeOpen ? '收起目录' : '切换题目'}
          </span>
        </button>
        <button
          type="button"
          onClick={onBackToUniverse}
          className="inline-flex items-center gap-1 text-[11px] text-slate-300 hover:text-white shrink-0"
        >
          <ArrowLeft className="w-3 h-3" /> 返回星图
        </button>
      </div>

      {mobileTreeOpen && (
        <div
          className="fixed inset-0 bg-black/55 backdrop-blur-xs z-30 lg:hidden"
          onClick={() => setMobileTreeOpen(false)}
        />
      )}

      {/* 左侧折叠菜单 */}
      <div
        className={`${
          mobileTreeOpen ? 'flex fixed inset-x-3 top-28 bottom-24 z-40 shadow-2xl' : 'hidden'
        } lg:static lg:flex lg:w-80 border border-white/10 bg-[#12161F]/95 lg:bg-[#12161F]/88 backdrop-blur-md rounded-2xl flex-col p-4 overflow-y-auto shrink-0`}
      >
        <div className="flex items-center gap-2 mb-4 pb-3 border-b border-white/10">
          <BookOpen className="w-4 h-4 text-[#D4AD72]" />
          <span className="text-sm font-semibold text-[#F2EDE4]">当前阶段：{selectedStage.name}</span>
        </div>

        <div className="space-y-4 flex-1">
          {selectedStage.topics.map((topic, tIdx) => (
            <div key={tIdx} className="space-y-1.5">
              <h4 className="text-xs font-bold text-[#D4AD72] uppercase tracking-wider px-2">
                {topic.name}
              </h4>
              <div className="space-y-1 pl-1">
                {/* 1. 官方题目（示例题 + 关卡列表） */}
                {topic.children.map((child, cIdx) => {
                  const isSelected = selectedNodeName === child;
                  const isPassedFn = (c: any) => Boolean(c?.completed === true || c?.record?.codePassed === true || c?.record?.isPassed === true || c?.userRecord?.codePassed === true);
                  const childChallenges = dbChallenges.filter(c => c.subtopicName === child && c.stageId === selectedStage.id)
                    .sort((a, b) => a.levelIndex - b.levelIndex);
                  const resolvedChallenges = isSelected && childChallenges.length === 0 ? allLevels : childChallenges;
                  const resolvedTotalLevels = resolvedChallenges.length;
                  const resolvedPassedLevels = resolvedChallenges.filter(isPassedFn).length;
                  const resolvedAllPassed = resolvedTotalLevels > 0 && resolvedPassedLevels === resolvedTotalLevels;
                  return (
                    <SubtopicSection
                      key={`official-${cIdx}`}
                      child={child}
                      isSelected={isSelected}
                      selectedLevelIndex={previewIdx}
                      onSelectNode={handleLevelClick}
                      challenges={resolvedChallenges}
                      totalLevels={resolvedTotalLevels}
                      passedLevels={resolvedPassedLevels}
                      allPassed={resolvedAllPassed}
                    />
                  );
                })}

                {/* 2. 官方新增题目（subtopicName 不在预设 children 列表中的官方题） */}
                {dbChallenges
                  .filter(c => {
                    if (c.stageId !== selectedStage.id || c.topicName !== topic.name) return false;
                    if (c.authorId && c.authorId !== 1) return false; // 不是官方
                    if (c.isPublic === false) return false;           // 私有
                    // 排除已在 children 中显示的
                    return !topic.children.includes(c.subtopicName);
                  })
                  .map((custom, cIdx) => {
                    const isSelected = selectedNodeName === custom.subtopicName;
                    const isPassed = Boolean(custom.completed || custom.record?.isPassed || custom.record?.codePassed || custom.userRecord?.codePassed);
                    return (
                      <button
                        key={`extra-${cIdx}`}
                        onClick={() => onSelectNode(custom.subtopicName)}
                        className={`w-full text-left px-3 py-2 rounded-xl text-[11px] flex justify-between items-center transition ${isSelected ? 'bg-cyan-600/25 text-cyan-300 border border-cyan-500/30' : 'text-slate-400 hover:text-slate-200 hover:bg-slate-900/50'}`}
                      >
                        <div className="flex flex-col min-w-0 items-start w-[85%]">
                          <div className="flex items-center gap-1.5 min-w-0 w-full">
                            <span className="text-[9px] text-[#D4AD72]/75 font-mono shrink-0">{custom.authorId ? `unolgy-${custom.levelIndex || '?'}` : '官方'}</span>
                            <span className="truncate flex-1 shrink-0 font-medium text-[11px]">{custom.title || custom.subtopicName}</span>
                            {isPassed && <span className="text-emerald-400 font-bold text-[10px] shrink-0" title="已通过">✓</span>}
                          </div>
                        </div>
                        <ChevronRight className={`w-3.5 h-3.5 opacity-60 transition ${isSelected ? 'rotate-90' : ''} shrink-0`} />
                      </button>
                    );
                  })}

                {/* 3. 社区/VIP 共创题（公开的非官方题目） */}
                {dbChallenges
                  .filter(c => c.stageId === selectedStage.id && c.topicName === topic.name && c.isPublic !== false && c.authorId && c.authorId !== 1)
                  .map((custom, cIdx) => {
                    const isSelected = selectedNodeName === custom.subtopicName;
                    const isPassed = Boolean(custom.completed || custom.record?.isPassed || custom.record?.codePassed || custom.userRecord?.codePassed);
                    return (
                      <button
                        key={`custom-${cIdx}`}
                        onClick={() => onSelectNode(custom.subtopicName)}
                        className={`w-full text-left px-3 py-2 rounded-xl text-[11px] flex justify-between items-center transition ${isSelected ? 'bg-purple-600/35 text-purple-300 border border-purple-500/30' : 'text-slate-400 hover:text-slate-200 hover:bg-slate-900/50'}`}
                      >
                        <div className="flex flex-col min-w-0 items-start w-[85%]">
                          <div className="flex items-center gap-1.5 min-w-0 w-full">
                            <span className="text-[9px] text-purple-400/80 font-mono shrink-0">#{custom.levelIndex || '?'}</span>
                            <span className="truncate flex-1 shrink-0 font-medium text-[11px]">{custom.title || custom.subtopicName}</span>
                            {isPassed && <span className="text-emerald-400 font-bold text-[10px] shrink-0" title="已通过">✓</span>}
                          </div>
                          <span className="text-[9px] text-purple-400/60 font-medium shrink-0">
                            👤 @{custom.authorName || (custom.authorId ? 'UID-'+custom.authorId : '匿名极客')}
                          </span>
                        </div>
                        <ChevronRight className={`w-3.5 h-3.5 opacity-60 transition ${isSelected ? 'rotate-90' : ''} shrink-0`} />
                      </button>
                    );
                  })}
              </div>
            </div>
          ))}
        </div>

        <button 
          onClick={onBackToUniverse}
          className="w-full mt-4 py-2.5 rounded-xl border border-white/10 bg-[#181D27] text-xs text-slate-300 hover:bg-white/10 hover:text-[#F2EDE4] transition flex items-center justify-center gap-1 font-semibold"
        >
          <ArrowLeft className="w-3.5 h-3.5" /> 返回星空宇宙
        </button>
      </div>

      {/* 右侧核心知识看板展示区 */}
      <div className="min-w-0 flex-1 border border-white/10 bg-[#12161F]/82 backdrop-blur-md rounded-2xl p-4 sm:p-8 overflow-y-auto flex flex-col z-10">
        {loading ? (
          <div className="flex-1 flex flex-col items-center justify-center text-[#D4AD72] gap-2">
            <Loader className="w-6 h-6 animate-spin" />
            <span className="text-[10px] font-mono tracking-widest uppercase">Fetching node specifications...</span>
          </div>
        ) : (
          <div className="mx-auto w-full max-w-6xl space-y-6">
            <div className="flex flex-wrap items-end justify-between gap-4 border-b border-white/10 pb-5">
              <div className="min-w-0 space-y-2">
                <div className="flex items-center gap-2">
                  <span className="text-xs uppercase text-[#D4AD72] font-bold tracking-widest font-mono">SELECTED NODE</span>
                  <ChevronRight className="w-3 h-3 text-slate-600" />
                  <span className="text-xs text-slate-400">{selectedStage.name}</span>
                  {detail?.isOfficial === false && (
                    <>
                      <ChevronRight className="w-3 h-3 text-slate-600" />
                      <span className="px-2 py-0.5 rounded bg-[#D4AD72]/10 border border-[#D4AD72]/30 text-[#D4AD72] text-[9px] font-mono">
                        VIP 共创
                      </span>
                    </>
                  )}
                </div>
                <h2 className="text-xl sm:text-3xl font-extrabold text-[#F2EDE4] break-words">{selectedNodeName}</h2>
              </div>
              <div className="flex flex-wrap items-center gap-3">
                <div className="text-xs text-slate-400">
                  通过本关将获得 <strong className="text-[#D4AD72] font-bold">{selectedStage.id * 10} 分</strong> 探索积分
                </div>
                <button
                  onClick={onStartQuiz}
                  className="px-6 py-2.5 rounded-xl bg-gradient-to-r from-[#D4AD72] to-[#B88E52] hover:from-[#E0BD86] hover:to-[#C89C5E] text-xs font-bold text-[#0E1116] tracking-wider flex items-center gap-1.5 shadow-lg shadow-[#D4AD72]/20 hover:scale-[1.03] transition duration-200"
                >
                  开始实战闯关 <ChevronRight className="w-4 h-4" />
                </button>
              </div>
            </div>

            {allLevels.length > 1 && (
              <div className="flex flex-wrap items-center gap-2">
                {allLevels.map((lv: any, idx: number) => {
                  const active = idx === previewIdx;
                  const passed = Boolean(lv.completed || lv.record?.codePassed || lv.record?.isPassed || lv.userRecord?.codePassed);
                  return (
                    <button
                      key={lv.id ?? idx}
                      type="button"
                      onClick={() => {
                        setPreviewIdx(idx);
                        onSelectLevel(idx);
                      }}
                      className={`px-3 py-1.5 rounded-xl text-xs font-medium border transition flex items-center gap-1.5 ${
                        active
                          ? 'border-[#D4AD72]/50 bg-[#D4AD72]/18 text-[#F2EDE4] shadow-sm'
                          : 'border-white/10 bg-[#181D27]/70 text-slate-400 hover:border-white/20 hover:text-[#F2EDE4]'
                      }`}
                    >
                      <span>⭐ 第 {lv.levelIndex || idx + 1} 关：{lv.levelTitle || lv.title || `Level ${idx + 1}`}</span>
                      {passed && <span className="text-emerald-400 text-[10px]">✓</span>}
                    </button>
                  );
                })}
              </div>
            )}

            {/* 看板文字简介区（如果有后台数据库内容就用数据库的，否则使用动态生成的模版以防写死成 SVM） */}
            <div className="grid items-start gap-6 [grid-template-columns:repeat(auto-fit,minmax(min(100%,22rem),1fr))]">
            <div className={`min-w-0 space-y-5 text-sm leading-relaxed text-slate-300 ${Visualizer ? '' : 'mx-auto w-full max-w-3xl'}`}>
              {detail?.theory ? (
                <div className="min-w-0 max-w-3xl [overflow-wrap:anywhere]">
                  {renderTheoryMarkdown(detail.theory)}
                </div>
              ) : (
                <p className="text-slate-500 text-xs italic">{loadError ? "题目加载失败，请重新选择关卡" : "暂无理论内容"}</p>
              )}
              
              {(detail?.latexFormulas?.length > 0 || detail?.expectedOutput) && (
                <div className="min-w-0 overflow-x-auto bg-[#0E1116]/65 border border-[#D4AD72]/25 rounded-xl p-4 space-y-2">
                  <h4 className="text-xs font-bold text-[#D4AD72] flex items-center gap-1">
                  <Settings className="w-3.5 h-3.5" /> 核心考核指标与公式
                  </h4>

                  <ul className="list-disc list-inside text-xs text-slate-400 space-y-1.5 pl-1.5">
                    {detail.latexFormulas?.map((formula: string, fIdx: number) => (
                      <li key={fIdx} className="flex items-center gap-1.5 flex-wrap">
                        <span className="text-[#D4AD72] font-mono inline-block">
                          <ReactMarkdown remarkPlugins={[remarkMath]} rehypePlugins={[rehypeKatex]}>
                            {`$${formula}$`}
                          </ReactMarkdown>
                        </span>
                      </li>
                    ))}
                    {detail.expectedOutput && <li>预期输出: <code className="px-1 py-0.5 rounded bg-slate-950 text-cyan-400">{detail.expectedOutput}</code></li>}
                  </ul>
                </div>
              )}
            </div>

            {Visualizer && <Visualizer />}
            </div>
          </div>
        )}
      </div>
    </motion.div>
  );
};
