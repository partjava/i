'use client';

import React, { useState, useEffect, useCallback } from 'react';
import {
  Globe,
  Compass,
  Award,
  BarChart2,
  FileText,
  Trophy,
  ArrowLeft,
  Zap,
  CheckCircle,
  Send
} from 'lucide-react';
import { SpaceDust } from './components/SpaceDust';
import SpaceUniverse from './components/SpaceUniverse';
import { KnowledgeTree } from './components/KnowledgeTree';
import { QuizWorkspace } from './components/QuizWorkspace';
import { NotesDrawer } from './components/NotesDrawer';
import { LeaderboardDrawer } from './components/LeaderboardDrawer';
import { AchievementsDrawer } from './components/AchievementsDrawer';
import { MyChallengesDrawer } from './components/MyChallengesDrawer';
import { AnimatePresence } from 'framer-motion';
import { STAGES, Stage } from './components/data';
import MistGlassSpotlight from '../_shared/components/effects/MistGlassSpotlight';

interface ChallengeItem {
  stageId?: number;
  completed?: boolean;
  record?: { codePassed?: boolean; isPassed?: boolean };
  userRecord?: { codePassed?: boolean; isPassed?: boolean };
}

export default function UniversePage() {
  // 核心层级切换状态: 
  // 'universe' -> 宇宙探索星球图层
  // 'tree' -> 知识节点树图层
  // 'quiz' -> 编程练习和AI答疑层
  // 首帧与服务端保持完全一致，挂载后再从 URL 与本地缓存同步，避免 React SSR 水合报错
  const defaultStage = STAGES[0];
  const defaultNode = defaultStage?.topics[0]?.children[0] || '计算机组成原理';

  const [currentLayer, setCurrentLayerState] = useState<'universe' | 'tree' | 'quiz'>('universe');
  const [selectedStage, setSelectedStageState] = useState<Stage>(defaultStage);
  const [selectedNodeName, setSelectedNodeNameState] = useState<string>(defaultNode);
  const [selectedLevelIndex, setSelectedLevelIndexState] = useState<number>(0);

  useEffect(() => {
    const p = new URLSearchParams(window.location.search);
    const l = p.get('layer');
    const layer: 'universe' | 'tree' | 'quiz' = (l === 'tree' || l === 'quiz') ? l : 'universe';

    const stageParam = p.get('stage') || sessionStorage.getItem('star_challenge_stage_id');
    const stageId = stageParam ? parseInt(stageParam, 10) : 1;
    const stage = STAGES.find(s => s.id === stageId) || defaultStage;

    const nodeParam = p.get('node') || sessionStorage.getItem('star_challenge_node');
    const stageDefaultNode = stage?.topics[0]?.children[0] || '';
    let nodeName = stageDefaultNode;
    if (nodeParam) {
      try {
        nodeName = decodeURIComponent(nodeParam);
      } catch {
        nodeName = nodeParam;
      }
    }

    const levelParam = p.get('level');
    const levelIndex = levelParam ? Math.max(0, parseInt(levelParam, 10)) : 0;

    setCurrentLayerState(layer);
    setSelectedStageState(stage);
    setSelectedNodeNameState(nodeName);
    setSelectedLevelIndexState(levelIndex);
  }, [defaultStage]);

  // 统一同步 URL 与浏览器历史记录
  const syncNavigation = useCallback((
    layer: 'universe' | 'tree' | 'quiz',
    stage: Stage,
    node: string,
    level: number
  ) => {
    setCurrentLayerState(layer);
    setSelectedStageState(stage);
    setSelectedNodeNameState(node);
    setSelectedLevelIndexState(level);

    if (typeof window !== 'undefined') {
      const url = new URL(window.location.href);
      if (layer === 'universe') {
        url.searchParams.delete('layer');
        url.searchParams.delete('stage');
        url.searchParams.delete('node');
        url.searchParams.delete('level');
      } else {
        url.searchParams.set('layer', layer);
        url.searchParams.set('stage', String(stage.id));
        if (node) url.searchParams.set('node', node);
        url.searchParams.set('level', String(level));
      }
      window.history.replaceState({}, '', url.toString());
      try {
        sessionStorage.setItem('star_challenge_stage_id', String(stage.id));
        if (node) sessionStorage.setItem('star_challenge_node', node);
      } catch {}
    }
  }, []);

  const setCurrentLayer = useCallback((layer: 'universe' | 'tree' | 'quiz') => {
    syncNavigation(layer, selectedStage, selectedNodeName, selectedLevelIndex);
  }, [syncNavigation, selectedStage, selectedNodeName, selectedLevelIndex]);

  const handleSelectStage = useCallback((stage: Stage) => {
    const firstNode = stage.topics[0]?.children[0] || '';
    syncNavigation('tree', stage, firstNode, 0);
  }, [syncNavigation]);

  const handleSelectNode = useCallback((node: string, level: number = 0) => {
    syncNavigation(currentLayer === 'universe' ? 'tree' : currentLayer, selectedStage, node, level);
  }, [syncNavigation, currentLayer, selectedStage]);

  const handleSelectLevel = useCallback((level: number) => {
    setSelectedNodeNameState(currNode => {
      syncNavigation(currentLayer === 'universe' ? 'tree' : currentLayer, selectedStage, currNode, level);
      return currNode;
    });
  }, [syncNavigation, currentLayer, selectedStage]);

  const handleStartQuiz = useCallback(() => {
    syncNavigation('quiz', selectedStage, selectedNodeName, selectedLevelIndex);
  }, [syncNavigation, selectedStage, selectedNodeName, selectedLevelIndex]);

  const handleBackToUniverse = useCallback(() => {
    syncNavigation('universe', selectedStage, selectedNodeName, selectedLevelIndex);
  }, [syncNavigation, selectedStage, selectedNodeName, selectedLevelIndex]);

  const [showNotesDrawer, setShowNotesDrawer] = useState<boolean>(false);
  const [showLeaderboardDrawer, setShowLeaderboardDrawer] = useState<boolean>(false);
  const [showAchievementsDrawer, setShowAchievementsDrawer] = useState<boolean>(false);
  const [showMyChallenges, setShowMyChallenges] = useState<boolean>(false);

  const [dbChallenges, setDbChallenges] = useState<ChallengeItem[]>([]);

  // 加载全站挑战题库进度
  const loadChallenges = async () => {
    try {
      const res = await fetch('/api/star-challenges');
      const data = await res.json();
      if (data.success && data.challenges) {
        setDbChallenges(data.challenges);
      }
    } catch (e) {
      console.error('加载挑战题库失败:', e);
    }
  };

  useEffect(() => {
    loadChallenges();
  }, [currentLayer]); // 当切层时重新刷新进度（如做完题返回时）

  // 判定关卡是否通过的统一函数，多重兼容前后端各类字段命名
  const isChallengePassed = (c: ChallengeItem) => Boolean(
    c?.completed === true ||
    c?.record?.codePassed === true ||
    c?.record?.isPassed === true ||
    c?.userRecord?.codePassed === true ||
    c?.userRecord?.isPassed === true
  );

  // 动态计算成就指标
  const passedChallengesCount = dbChallenges.filter(isChallengePassed).length;
  
  // 计算通关阶段数量
  const allStages = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11];
  let completedStagesCount = 0;
  allStages.forEach(stageId => {
    const stageChallenges = dbChallenges.filter(c => c.stageId === stageId);
    if (stageChallenges.length > 0 && stageChallenges.every(isChallengePassed)) {
      completedStagesCount++;
    }
  });

  return (
    <div className="relative w-full h-[calc(100dvh-64px-76px-env(safe-area-inset-bottom,0px))] lg:h-[calc(100dvh-4.5rem)] lg:min-h-[650px] overflow-hidden bg-[#0B0E14] text-[#F2EDE4] flex flex-col md:flex-row font-sans antialiased">
      {/* 粒子背景 */}
      <SpaceDust />

      {/* 🌌 主视图区 */}
      <div className="flex-1 min-w-0 flex flex-col overflow-hidden relative z-10">
        
        {/* 顶部通栏雾蓝玻璃态 Header - 放在全局导航栏下方 */}
        <MistGlassSpotlight variant="header" forceDark fullBleed className="z-10 shrink-0">
          <header className="min-h-12 sm:h-14 px-3 sm:px-6 py-2 flex justify-between items-center gap-2">
          <div className="flex items-center gap-2 sm:gap-3 min-w-0">
            {currentLayer !== 'universe' && (
              <button 
                onClick={() => {
                  if (currentLayer === 'quiz') setCurrentLayer('tree');
                  else if (currentLayer === 'tree') setCurrentLayer('universe');
                }}
                className="p-1.5 rounded-lg bg-white/5 border border-white/10 text-slate-300 hover:text-[#D4AD72] hover:border-[#D4AD72]/40 transition shrink-0"
              >
                <ArrowLeft className="w-4 h-4" />
              </button>
            )}
            <h1 className="text-sm sm:text-base font-bold tracking-wider text-[#F2EDE4] flex items-center gap-2 truncate">
              <span className="truncate">禾硙 · AI 闯关星图</span>
              <span className="hidden sm:inline-block text-[11px] font-mono px-2 py-0.5 border border-[#D4AD72]/35 rounded-full bg-[#D4AD72]/10 text-[#D4AD72] font-medium shrink-0">
                11 STAGES
              </span>
            </h1>
          </div>

          <div className="flex items-center gap-2.5 sm:gap-6 text-xs text-slate-400 shrink-0">
            <span className="hidden md:flex items-center gap-1.5"><Zap className="w-3.5 h-3.5 text-[#D4AD72]" /> 探索进度: <strong className="text-white font-mono">{completedStagesCount}/11 阶段</strong></span>
            <span className="flex items-center gap-1 text-[11px] sm:text-xs"><CheckCircle className="w-3.5 h-3.5 text-emerald-400" /> <span className="hidden sm:inline">已做通关:</span> <strong className="text-white font-mono">{passedChallengesCount} 题</strong></span>
            <span className="hidden sm:inline-block w-px h-4 bg-white/10" />
            <button
              onClick={() => setShowMyChallenges(true)}
              className="flex items-center gap-1.5 px-2.5 sm:px-3.5 py-1.5 rounded-lg text-[11px] sm:text-xs font-semibold bg-[#D4AD72] hover:bg-[#e0bd86] text-[#0E1116] shadow-md transition-all hover:scale-[1.02]"
            >
              <Send className="w-3.5 h-3.5" /> 我要出题
            </button>
          </div>
          </header>
        </MistGlassSpotlight>

        {/* 主视口 */}
        <main className="flex-1 min-h-0 overflow-hidden relative">
          {currentLayer === 'universe' && (
            <SpaceUniverse onSelectStage={handleSelectStage} dbChallenges={dbChallenges} />
          )}

          {currentLayer === 'tree' && (
            <KnowledgeTree
              selectedStage={selectedStage}
              selectedNodeName={selectedNodeName}
              selectedLevelIndex={selectedLevelIndex}
              onSelectNode={handleSelectNode}
              onSelectLevel={handleSelectLevel}
              onBackToUniverse={handleBackToUniverse}
              onStartQuiz={handleStartQuiz}
              dbChallenges={dbChallenges}
            />
          )}

          {currentLayer === 'quiz' && (
            <QuizWorkspace
              selectedNodeName={selectedNodeName}
              initialLevelIndex={selectedLevelIndex}
              onLevelChange={handleSelectLevel}
              onChallengePassed={loadChallenges}
            />
          )}
        </main>
      </div>

      {/* 🌐 手机端底部快捷栏 (<md) */}
      <div className="flex md:hidden items-center justify-around border-t border-white/10 bg-[#12161F]/95 backdrop-blur-md px-2 py-1.5 z-10 shrink-0">
        <button
          onClick={() => { setCurrentLayer('universe'); }}
          className={`px-3 py-1 rounded-lg flex flex-col items-center gap-0.5 text-[10px] ${currentLayer === 'universe' ? 'bg-[#D4AD72]/15 text-[#D4AD72]' : 'text-slate-400'}`}
        >
          <Globe className="w-4 h-4" />
          <span>星空</span>
        </button>
        <button
          onClick={() => { setCurrentLayer('tree'); }}
          className={`px-3 py-1 rounded-lg flex flex-col items-center gap-0.5 text-[10px] ${currentLayer === 'tree' ? 'bg-[#D4AD72]/15 text-[#D4AD72]' : 'text-slate-400'}`}
        >
          <Compass className="w-4 h-4" />
          <span>知识</span>
        </button>
        <button
          onClick={() => {
            setShowAchievementsDrawer(!showAchievementsDrawer);
            setShowNotesDrawer(false);
            setShowLeaderboardDrawer(false);
          }}
          className={`px-3 py-1 rounded-lg flex flex-col items-center gap-0.5 text-[10px] ${showAchievementsDrawer ? 'bg-[#D4AD72]/15 text-[#D4AD72]' : 'text-slate-400'}`}
        >
          <Award className="w-4 h-4" />
          <span>成就</span>
        </button>
        <button
          onClick={() => {
            setShowLeaderboardDrawer(!showLeaderboardDrawer);
            setShowNotesDrawer(false);
            setShowAchievementsDrawer(false);
          }}
          className={`px-3 py-1 rounded-lg flex flex-col items-center gap-0.5 text-[10px] ${showLeaderboardDrawer ? 'bg-[#D4AD72]/15 text-[#D4AD72]' : 'text-slate-400'}`}
        >
          <BarChart2 className="w-4 h-4" />
          <span>排行</span>
        </button>
        <button
          onClick={() => {
            setShowNotesDrawer(!showNotesDrawer);
            setShowAchievementsDrawer(false);
            setShowLeaderboardDrawer(false);
          }}
          className={`px-3 py-1 rounded-lg flex flex-col items-center gap-0.5 text-[10px] ${showNotesDrawer ? 'bg-[#D4AD72]/15 text-[#D4AD72]' : 'text-slate-400'}`}
        >
          <FileText className="w-4 h-4" />
          <span>笔记</span>
        </button>
      </div>

      {/* 🌐 导航 Sidebar（桌面端贴合右边缘） */}
      <div className="hidden md:flex w-16 border-l border-white/10 bg-[#12161F]/92 backdrop-blur-md flex-col items-center py-6 gap-6 z-10 shrink-0">
        <div className="w-9 h-9 rounded-xl bg-[#D4AD72]/15 border border-[#D4AD72]/40 flex items-center justify-center shadow-[0_0_12px_rgba(212,173,114,0.2)]">
          <Trophy className="w-4 h-4 text-[#D4AD72]" />
        </div>
        
        <div className="flex-1 flex flex-col gap-5 w-full px-1.5">
          <button 
            onClick={() => { setCurrentLayer('universe'); }}
            className={`w-full py-2.5 rounded-xl flex flex-col items-center gap-1 group transition-all ${currentLayer === 'universe' ? 'bg-[#D4AD72]/15 border-r-2 border-[#D4AD72] text-[#D4AD72]' : 'text-slate-400 hover:text-[#F2EDE4] hover:bg-white/5'}`}
          >
            <Globe className="w-4.5 h-4.5 group-hover:scale-110 transition-transform" />
            <span className="text-[9px] font-medium tracking-wider">星空</span>
          </button>
          
          <button 
            onClick={() => { setCurrentLayer('tree'); }}
            className={`w-full py-2.5 rounded-xl flex flex-col items-center gap-1 group transition-all ${currentLayer === 'tree' ? 'bg-[#D4AD72]/15 border-r-2 border-[#D4AD72] text-[#D4AD72]' : 'text-slate-400 hover:text-[#F2EDE4] hover:bg-white/5'}`}
          >
            <Compass className="w-4.5 h-4.5 group-hover:scale-110 transition-transform" />
            <span className="text-[9px] font-medium tracking-wider">知识</span>
          </button>

          <button 
            onClick={() => {
              setShowAchievementsDrawer(!showAchievementsDrawer);
              setShowNotesDrawer(false);
              setShowLeaderboardDrawer(false);
            }}
            className={`w-full py-2.5 rounded-xl flex flex-col items-center gap-1 group transition-all ${showAchievementsDrawer ? 'bg-[#D4AD72]/15 border-r-2 border-[#D4AD72] text-[#D4AD72]' : 'text-slate-400 hover:text-[#F2EDE4] hover:bg-white/5'}`}
          >
            <Award className="w-4.5 h-4.5 group-hover:scale-110 transition-transform" />
            <span className="text-[9px] font-medium tracking-wider">成就</span>
          </button>

          <button 
            onClick={() => {
              setShowLeaderboardDrawer(!showLeaderboardDrawer);
              setShowNotesDrawer(false);
              setShowAchievementsDrawer(false);
            }}
            className={`w-full py-2.5 rounded-xl flex flex-col items-center gap-1 group transition-all ${showLeaderboardDrawer ? 'bg-[#D4AD72]/15 border-r-2 border-[#D4AD72] text-[#D4AD72]' : 'text-slate-400 hover:text-[#F2EDE4] hover:bg-white/5'}`}
          >
            <BarChart2 className="w-4.5 h-4.5 group-hover:scale-110 transition-transform" />
            <span className="text-[9px] font-medium tracking-wider">排行</span>
          </button>

          <button 
            onClick={() => {
              setShowNotesDrawer(!showNotesDrawer);
              setShowAchievementsDrawer(false);
              setShowLeaderboardDrawer(false);
            }}
            className={`w-full py-2.5 rounded-xl flex flex-col items-center gap-1 group transition-all ${showNotesDrawer ? 'bg-[#D4AD72]/15 border-r-2 border-[#D4AD72] text-[#D4AD72]' : 'text-slate-400 hover:text-[#F2EDE4] hover:bg-white/5'}`}
          >
            <FileText className="w-4.5 h-4.5 group-hover:scale-110 transition-transform" />
            <span className="text-[9px] font-medium tracking-wider">笔记</span>
          </button>

        </div>

        <div className="w-8 h-8 rounded-full bg-[#181D27] border border-white/10 flex items-center justify-center text-[10px] text-[#D4AD72] font-mono">
          AI
        </div>
      </div>

      <AnimatePresence>
        {showNotesDrawer && (
          <NotesDrawer onClose={() => setShowNotesDrawer(false)} />
        )}
        {showLeaderboardDrawer && (
          <LeaderboardDrawer onClose={() => setShowLeaderboardDrawer(false)} />
        )}
        {showAchievementsDrawer && (
          <AchievementsDrawer onClose={() => setShowAchievementsDrawer(false)} dbChallenges={dbChallenges} />
        )}
        {showMyChallenges && (
          <MyChallengesDrawer onClose={() => setShowMyChallenges(false)} />
        )}
      </AnimatePresence>
    </div>
  );
}
