'use client';
import React, { useState, useEffect, useRef, useCallback } from 'react';
import { useRouter, usePathname } from 'next/navigation';
import { createPortal } from 'react-dom';
import * as THREE from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import {
  SITTING_CAT_PROFILE,
  UPRIGHT_CAT_PROFILE,
  CatFaceTuning
} from './cat/catProfiles';
import {
  buildRiggedCatFromGLB,
  RiggedCatController
} from './cat/catShaderAndRig';
import {
  subscribePetCompanionEvent,
  subscribePetSpeakingState
} from '@shared/lib/pet-companion-bus';
import NotePreviewModal from './ai/NotePreviewModal';
import dynamic from 'next/dynamic';
const CatStage = dynamic(() => import('./ai-robot/CatStage'), { ssr: false });
import { preloadCat } from './ai-robot/catAssets';
import { disposeStage } from './ai-robot/disposeStage';
import ChatPanel from './ai-robot/ChatPanel';
import Composer from './ai-robot/Composer';
import HistoryPanel from './ai-robot/HistoryPanel';
import { useHeweiArchive } from './ai-robot/useHeweiArchive';
import { useAuth } from '../hooks/useAuth';
import { useUser } from '../providers/UserProvider';
import { getAuthHeaders } from '../lib/auth-client';
import { getEffectiveVipLevel, openVipModal } from '../lib/vip-tiers';
import { streamSsePost } from '../lib/ai-sse-client';
import { conversationHistory, cacheScope } from './ai/conversation';
import styles from './AI3DRobot.module.css';
import {
  Message,
  CatPosture,
  BubbleSide,
  StageMood,
  ThoughtBubbleState,
  collectCurrentPageContext,
  buildQuickActions
} from './ai-robot/types';

// 工具名 → 思维气泡图标（B5）
const TOOL_THOUGHT_ICON: Record<string, string> = {
  search_site_pages: '🧭',
  web_search: '🌐',
  draft_note: '📝',
  set_companion_state: '🐾',
};

// 亲密度持久化（A4 情绪记忆）
const AFFECTION_KEY = 'heju-affection-v1';
interface AffectionRecord { score: number; lastSeen: number }
function loadAffection(): AffectionRecord {
  try {
    const raw = window.localStorage.getItem(AFFECTION_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (typeof parsed?.score === 'number' && typeof parsed?.lastSeen === 'number') {
        return parsed;
      }
    }
  } catch {}
  return { score: 50, lastSeen: Date.now() };
}
function saveAffection(rec: AffectionRecord) {
  try {
    window.localStorage.setItem(AFFECTION_KEY, JSON.stringify(rec));
  } catch {}
}

interface NotePreviewData {
  title?: string;
  content?: string;
  category?: string;
  technology?: string;
  subcategory?: string;
  tags?: string[] | string;
  isPublic?: boolean;
}

interface SpeechRecognitionResultEvent {
  resultIndex: number;
  results: ArrayLike<ArrayLike<{ transcript: string }>>;
}

interface SpeechRecognitionInstance {
  lang: string;
  interimResults: boolean;
  continuous: boolean;
  onresult: ((event: SpeechRecognitionResultEvent) => void) | null;
  onend: (() => void) | null;
  onerror: (() => void) | null;
  start: () => void;
  stop: () => void;
  abort?: () => void;
}

type SpeechRecognitionWindow = Window & {
  SpeechRecognition?: new () => SpeechRecognitionInstance;
  webkitSpeechRecognition?: new () => SpeechRecognitionInstance;
};

export default function AI3DRobot({ onClose }: { onClose: () => void }) {
  const router = useRouter();
  const pathname = usePathname();
  const quickActions = buildQuickActions(pathname || '');
  const bubbleBoxRef = useRef<HTMLDivElement>(null);
  const stageContainerRef = useRef<HTMLDivElement>(null);
  const messagesEndRef = useRef<HTMLDivElement>(null);

  // 3D 挂载点与双形态猫控制器（传递给 CatStage 使用）
  const robotAnchorRef = useRef<THREE.Group>();
  const virtualPropsRef = useRef<THREE.Group>();
  const riggedCatsRef = useRef<{
    standing?: RiggedCatController;
    crouching?: RiggedCatController;
    custom?: RiggedCatController;
  }>({});
  const pendingPose = useRef<CatPosture | null>(null);
  const activeCatRef = useRef<RiggedCatController | undefined>();

  // ===== 舞台与展示状态 =====
  const [isLoading, setIsLoading] = useState(true);
  const [stageAttempt, retryStage] = useState(0);
  const [textOnly, setTextOnly] = useState(false);
  useEffect(() => {
    if (!textOnly && isLoading) return preloadCat();
  }, [stageAttempt, textOnly, isLoading]);
  const [stageError, setStageError] = useState('');
  useEffect(() => {
    if (!isLoading || stageError) return;
    const timer = window.setTimeout(() => setStageError('书房加载较慢，可以先聊天'), 18000);
    return () => window.clearTimeout(timer);
  }, [stageAttempt, isLoading, stageError]);
  const reloadStage = () => {
    setStageError(''); setLoadingProgress(0); setIsLoading(true); setTextOnly(false);
    retryStage(n => n + 1);
  };
  const overlay = useRef<HTMLDivElement>(null);
  const layout = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const root = overlay.current, area = layout.current;
    if (!root || !area) return;
    const viewport = window.visualViewport;
    const composer = area.querySelector<HTMLElement>('[data-composer]');
    const update = () => {
      if (viewport && viewport.scale === 1) {
        root.style.top = viewport.offsetTop + 'px';
        root.style.height = viewport.height + 'px';
        area.dataset.keyboard = String(window.innerHeight - viewport.height > 100);
      }
      if (composer) area.style.setProperty('--composer-space', (composer.offsetHeight + 24) + 'px');
    };
    const observer = new ResizeObserver(update);
    if (composer) observer.observe(composer);
    update();
    viewport?.addEventListener('resize', update);
    viewport?.addEventListener('scroll', update);
    return () => {
      observer.disconnect();
      viewport?.removeEventListener('resize', update);
      viewport?.removeEventListener('scroll', update);
    };
  }, [isLoading]);
  const [loadingProgress, setLoadingProgress] = useState(0);
  const [posture, setPosture] = useState<CatPosture>('standing');
  const [showVirtualProps, setShowVirtualProps] = useState(true);
  const [showTuningPanel, setShowTuningPanel] = useState(false);
  const [showSettings, setShowSettings] = useState(false);
  const [rimStrength, setRimStrength] = useState(0.48);
  const [whiteTipStrength, setWhiteTipStrength] = useState(0.25);
  const [showFurTufts, setShowFurTufts] = useState(true);
  const shaderOptsRef = useRef({ rimStrength: 0.48, whiteTipStrength: 0.25, showFurTufts: true });
  const [faceTuning, setFaceTuning] = useState<CatFaceTuning>(SITTING_CAT_PROFILE.face);
  const [isDraggingOver, setIsDraggingOver] = useState(false);
  const [errorBanner, setErrorBanner] = useState<string | null>(null);
  const [bubbleSide, setBubbleSide] = useState<BubbleSide>('right');
  const [readingMode, setReadingMode] = useState<'compact' | 'wide' | 'focus'>('compact');
  const [showBubble, setShowBubble] = useState(true);
  const [showHistoryMode, setShowHistoryMode] = useState(true);
  const [currentModelName, setCurrentModelName] = useState('deepseek-flash');
  // C10 宣纸暖光主题：让对话 UI 与主站纸墨风视觉连续
  const [paperTheme, setPaperTheme] = useState(false);

  // ===== 灵气系统：灯光情绪 / 思维气泡 / 亲密度 / 用户输入 =====
  const [stageMood, setStageMood] = useState<StageMood>('idle');
  const [thought, setThought] = useState<ThoughtBubbleState | null>(null);
  const [affection, setAffection] = useState(50);
  const welcomeBackRef = useRef(false);
  const [userTyping, setUserTyping] = useState(false);
  const userTypingTimerRef = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  const stageMoodRevertRef = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);

  // ===== 笔记弹窗 =====
  const [previewNote, setPreviewNote] = useState<NotePreviewData | null>(null);
  const noteFromReply = useRef(false);
  const [showNotePreview, setShowNotePreview] = useState(false);
  const [savingNote, setSavingNote] = useState(false);
  const [savedNoteTip, setSavedNoteTip] = useState<string | null>(null);

  // ===== 对话与多模态 =====
  const [messages, setMessages] = useState<Message[]>([
    {
      id: 'welcome-1',
      text: '我是禾硙，陪你一起学习。\n\n可以帮你解释知识点、找站内课程，或把对话整理成笔记。',
      sender: 'ai',
      timestamp: new Date(),
    }
  ]);
  const { data: session, status: authStatus } = useAuth();
  const { user: profileUser } = useUser();
  const effectiveVipLevel = getEffectiveVipLevel(profileUser ?? session?.user);
  const effectiveVipLevelRef = useRef(effectiveVipLevel);
  effectiveVipLevelRef.current = effectiveVipLevel;
  const account = authStatus === 'authenticated' && session?.user?.id != null ? String(session.user.id) : null;
  const archive = useHeweiArchive(account, authStatus !== 'loading', setMessages);
  const messagesRef = useRef<Message[]>(messages);
  messagesRef.current = messages;
  const [showArchive, setShowArchive] = useState(false);
  const accountRef = useRef(account);
  accountRef.current = account;
  const uploadId = useRef(0);
  const speech = useRef<SpeechSynthesisUtterance | null>(null);
  const bannerTimer = useRef<number>();
  const requestRef = useRef<AbortController | null>(null);
  const activeReply = useRef<{id: string; question: string} | null>(null);
  const dispatchLock = useRef(false);
  const dispatchGeneration = useRef(0);
  useEffect(() => {
    requestRef.current?.abort();
    dispatchGeneration.current++;
    dispatchLock.current = false;
    setIsTyping(false);
    setSearchStatusText(null);
    setThought(null);
    fullAnswerRef.current = "";
    setShowArchive(false);
    setShowNotePreview(false);
    setPreviewNote(null);
    setSavedNoteTip(null);
    setInputValue('');
    setEnableWebSearch(false);
    activeReply.current = null;
    setMicListening(false);
    setUserTyping(false);
    setErrorBanner(null);
    setStageMood('idle');
    return () => {
      requestRef.current?.abort();
      window.clearTimeout(micTimeout.current);
      const mic = recognitionRef.current;
      if (mic) {
        mic.onend = mic.onerror = mic.onresult = null;
        recognitionRef.current = null;
        try { if (mic.abort) mic.abort(); else mic.stop(); } catch { /* already stopped */ }
      }
      if (speech.current) { speech.current = null; window.speechSynthesis?.cancel(); }
      activeCatRef.current?.setTalking(false);
      clearTimeout(stageMoodRevertRef.current);
      clearTimeout(userTypingTimerRef.current);
      window.clearTimeout(bannerTimer.current);
    };
  }, [account]);
  const [inputValue, setInputValue] = useState('');
  const [isTyping, setIsTyping] = useState(false);
  const [searchStatusText, setSearchStatusText] = useState<string | null>(null);
  const [micListening, setMicListening] = useState(false);
  const [ttsOn, setTtsOn] = useState(false);
  const micTimeout = useRef<number>();
  const recognitionRef = useRef<SpeechRecognitionInstance | null>(null);
  const notifyErrorRef = useRef<((msg: string) => void) | null>(null);

  useEffect(() => {
    if (authStatus === 'unauthenticated' && !account && !isTyping) {
      archive.persistGuestMessages(messages);
    }
  }, [authStatus, account, isTyping, messages, archive]);

  // ===== 端云协同：端侧语义缓存 =====
  const [edgeAiOn, setEdgeAiOn] = useState(false);
  const [edgeStatus, setEdgeStatus] = useState<'idle' | 'loading' | 'ready' | 'error'>('idle');
  const [edgeProgress, setEdgeProgress] = useState(0);
  const fullAnswerRef = useRef<string>('');

  useEffect(() => {
    window.dispatchEvent(new CustomEvent('study-room-visibility', { detail: true }));
    return () => { window.dispatchEvent(new CustomEvent('study-room-visibility', { detail: false })); };
  }, []);

  // ===== A4 情绪记忆：挂载时读取，久别重逢会降亲密度并唤醒特殊反应 =====
  useEffect(() => {
    try {
      setTtsOn(window.localStorage.getItem('partjava-tts-on') === '1');
      setEdgeAiOn(window.localStorage.getItem('partjava-edge-ai') === '1');
      setPaperTheme(!document.body.classList.contains('dark'));
    } catch {}
    const syncGlobalTheme = () => {
      setPaperTheme(!document.body.classList.contains('dark'));
    };
    const bodyObserver = new MutationObserver(syncGlobalTheme);
    bodyObserver.observe(document.body, { attributes: true, attributeFilter: ['class'] });
    window.addEventListener('partjava-settings-change', syncGlobalTheme);
    const rec = loadAffection();
    const days = (Date.now() - rec.lastSeen) / 86400000;
    if (days > 1.5) {
      welcomeBackRef.current = days > 2; // 超过两天算久别重逢
      rec.score = Math.max(20, rec.score - 15);
    }
    rec.lastSeen = Date.now();
    saveAffection(rec);
    setAffection(rec.score);
    // 模型就绪后来一个「想念你」的开场反应
    const welcome = window.setTimeout(() => {
      if (welcomeBackRef.current) {
        activeCatRef.current?.setMood('curious');
        activeCatRef.current?.triggerHappyJump();
      }
    }, 5200);
    // 页面关闭时持久化最近陪伴时间
    const onHide = () => saveAffection({ score: affectionRef.current, lastSeen: Date.now() });
    window.addEventListener('beforeunload', onHide);
    return () => {
      window.removeEventListener('beforeunload', onHide);
      window.clearTimeout(welcome);
      bodyObserver.disconnect();
      window.removeEventListener('partjava-settings-change', syncGlobalTheme);
    };
  }, []);

  const affectionRef = useRef(affection);
  affectionRef.current = affection;

  const bumpAffection = useCallback((delta: number) => {
    setAffection(prev => {
      const next = Math.max(0, Math.min(100, prev + delta));
      saveAffection({ score: next, lastSeen: Date.now() });
      return next;
    });
  }, []);

  /** 给后端的伴侣状态提示（A4：影响回复语气） */
  const companionHint = useCallback((): string => {
    const score = affectionRef.current;
    if (welcomeBackRef.current) return '用户离开了好几天刚回来，可以自然地表达一点想念';
    if (score >= 75) return '用户与你是熟识伙伴，语气可以更亲昵放松';
    if (score < 30) return '你与用户还比较陌生，保持友好但稍微矜持';
    return '';
  }, []);

  // ===== 舞台情绪调度（B5/B8 的状态机） =====
  const setStageMoodTemp = useCallback((mood: StageMood, revertMs?: number) => {
    setStageMood(mood);
    if (stageMoodRevertRef.current) clearTimeout(stageMoodRevertRef.current);
    if (revertMs) {
      stageMoodRevertRef.current = setTimeout(() => setStageMood('idle'), revertMs);
    }
  }, []);

  // ===== B6 产出物飞行动画：从猫的位置抛出 emoji 到对话气泡 =====
  const spawnFlyEmojis = useCallback((emoji: string, count: number) => {
    const stage = stageContainerRef.current;
    const bubble = bubbleBoxRef.current;
    if (!stage || !bubble || typeof document === 'undefined') return;
    const sRect = stage.getBoundingClientRect();
    const bRect = bubble.getBoundingClientRect();
    for (let i = 0; i < count; i++) {
      const el = document.createElement('span');
      el.textContent = emoji;
      el.style.cssText = `position:fixed;z-index:2100;font-size:${18 + Math.random() * 10}px;pointer-events:none;left:0;top:0;filter:drop-shadow(0 2px 6px rgba(0,0,0,.5));`;
      document.body.appendChild(el);
      const sx = sRect.left + sRect.width * 0.42 + (Math.random() - 0.5) * 60;
      const sy = sRect.top + sRect.height * 0.55 + (Math.random() - 0.5) * 40;
      const ex = bRect.left + bRect.width * 0.3 + (Math.random() - 0.5) * 80;
      const ey = bRect.top + bRect.height * 0.35;
      const midX = (sx + ex) / 2 + (Math.random() - 0.5) * 120;
      const midY = Math.min(sy, ey) - 60 - Math.random() * 50;
      const anim = el.animate(
        [
          { transform: `translate(${sx}px, ${sy}px) scale(0.4)`, opacity: 0 },
          { transform: `translate(${midX}px, ${midY}px) scale(1.15)`, opacity: 1, offset: 0.55 },
          { transform: `translate(${ex}px, ${ey}px) scale(0.75)`, opacity: 0 },
        ],
        { duration: 620 + Math.random() * 220, delay: i * 90, easing: 'cubic-bezier(.22,.68,.44,1)' }
      );
      anim.onfinish = () => el.remove();
      anim.oncancel = () => el.remove();
    }
  }, []);

  const notifyError = useCallback((msg: string) => {
    setErrorBanner(msg);
    window.clearTimeout(bannerTimer.current);
    bannerTimer.current = window.setTimeout(() => setErrorBanner(null), 4500);
  }, []);
  useEffect(() => { notifyErrorRef.current = notifyError; }, [notifyError]);

  // ===== 多模态开关 =====
  const toggleTts = useCallback(() => {
    setTtsOn(prev => {
      const next = !prev;
      try { window.localStorage.setItem('partjava-tts-on', next ? '1' : '0'); } catch {}
      if (!next && speech.current && typeof window !== 'undefined' && window.speechSynthesis) {
        window.speechSynthesis.cancel();
      }
      return next;
    });
  }, []);

  const toggleEdgeAi = useCallback(async () => {
    const next = !edgeAiOn;
    setEdgeAiOn(next);
    try { window.localStorage.setItem('partjava-edge-ai', next ? '1' : '0'); } catch {}
    if (next && edgeStatus === 'idle') {
      setEdgeStatus('loading');
      try {
        const { getEmbedder } = await import('@shared/lib/edge-ai');
        await getEmbedder(pct => setEdgeProgress(pct));
        setEdgeStatus('ready');
      } catch {
        setEdgeStatus('error');
      }
    }
  }, [edgeAiOn, edgeStatus]);

  const toggleMic = useCallback(() => {
    if (typeof window === 'undefined') return;
    const speechWindow = window as SpeechRecognitionWindow;
    const SpeechRecognitionCtor = speechWindow.SpeechRecognition || speechWindow.webkitSpeechRecognition;
    if (!SpeechRecognitionCtor) {
      notifyErrorRef.current?.('当前浏览器不支持语音识别，推荐使用 Chrome / Edge');
      return;
    }
    const current = recognitionRef.current;
    if (current) {
      window.clearTimeout(micTimeout.current);
      try { current.stop(); } catch { current.onend?.(); }
      if (recognitionRef.current === current) {
        micTimeout.current = window.setTimeout(() => current.onend?.(), 1200);
      }
      return;
    }
    const recognition = new SpeechRecognitionCtor();
    recognition.lang = 'zh-CN';
    recognition.interimResults = true;
    recognition.continuous = false;
    const finish = () => {
      if (recognitionRef.current !== recognition) return;
      window.clearTimeout(micTimeout.current);
      recognition.onend = recognition.onerror = recognition.onresult = null;
      recognitionRef.current = null;
      setMicListening(false);
    };
    const watch = () => {
      window.clearTimeout(micTimeout.current);
      micTimeout.current = window.setTimeout(() => {
        if (recognitionRef.current !== recognition) return;
        finish();
        try { if (recognition.abort) recognition.abort(); else recognition.stop(); } catch { /* ended */ }
        notifyErrorRef.current?.('未收到语音输入，请检查麦克风权限后重试');
      }, 15000);
    };
    recognition.onresult = (event) => {
      if (recognitionRef.current !== recognition) return;
      watch();
      let transcript = '';
      for (let i = 0; i < event.results.length; i++) transcript += event.results[i][0].transcript;
      if (transcript) setInputValue(inputValue + transcript);
    };
    recognition.onend = finish;
    recognition.onerror = () => {
      if (recognitionRef.current !== recognition) return;
      finish();
      notifyErrorRef.current?.('语音识别未完成，请检查麦克风权限或改用键盘输入');
    };
    recognitionRef.current = recognition;
    setMicListening(true);
    watch();
    try { recognition.start(); } catch {
      finish();
      notifyErrorRef.current?.('无法启动语音输入，请检查麦克风权限');
    }
  }, [inputValue]);

  const speakAnswer = useCallback((text: string) => {
    if (typeof window === 'undefined' || !window.speechSynthesis) {
      notifyErrorRef.current?.('当前浏览器不支持朗读');
      return;
    }
    const plain = text
      .replace(/```[\s\S]*?```/g, ' 代码块 ')
      .replace(/`([^`]+)`/g, '$1')
      .replace(/!\[[^\]]*\]\([^)]*\)/g, '')
      .replace(/\[([^\]]+)\]\([^)]*\)/g, '$1')
      .replace(/[#>*_~|-]+/g, ' ')
      .replace(/\s{2,}/g, ' ')
      .trim()
      .slice(0, 600);
    if (!plain) return;
    const utterance = new SpeechSynthesisUtterance(plain);
    utterance.lang = 'zh-CN';
    utterance.rate = 1.05;
    utterance.onstart = () => {
      if (speech.current === utterance) activeCatRef.current?.setTalking(true);
    };
    const finish = () => {
      if (speech.current !== utterance) return;
      speech.current = null;
      activeCatRef.current?.setTalking(false);
    };
    utterance.onend = finish;
    utterance.onerror = event => {
      if (speech.current === utterance && event.error !== 'canceled' && event.error !== 'interrupted') {
        notifyErrorRef.current?.('朗读不可用，请检查系统语音包或浏览器设置');
      }
      finish();
    };
    if (speech.current) window.speechSynthesis.cancel();
    speech.current = utterance;
    try { window.speechSynthesis.speak(utterance); } catch {
      finish();
      notifyErrorRef.current?.('当前无法朗读，请检查系统语音包');
    }
  }, []);

  // 订阅全站「禾硙」伴学事件总线与语音口型律动状态
  useEffect(() => {
    const unsubSpeak = subscribePetSpeakingState(speaking => {
      activeCatRef.current?.setTalking(speaking);
    });
    const unsubEvent = subscribePetCompanionEvent(ev => {
      if (ev.mood === 'happy' || ev.type === 'celebrate') {
        activeCatRef.current?.setMood('happy');
        activeCatRef.current?.triggerHappyJump();
        spawnFlyEmojis('🎉', 4);
      } else if (ev.mood === 'curious' || ev.type === 'error_diagnosis' || ev.type === 'stuck_hint') {
        activeCatRef.current?.setMood('curious');
      }
    });
    return () => {
      unsubSpeak();
      unsubEvent();
    };
  }, [spawnFlyEmojis]);

  // ===== 3D 控制回调 =====
  const activatePostureModel = useCallback((targetPosture: CatPosture, automatic = false) => {
    if (!automatic) pendingPose.current = targetPosture;
    const anchor = robotAnchorRef.current;
    const catCtrl = riggedCatsRef.current[targetPosture];
    if (!anchor || !catCtrl) return;
    while (anchor.children.length > 0) {
      anchor.remove(anchor.children[0]);
    }
    anchor.add(catCtrl.root);
    activeCatRef.current = catCtrl;
    catCtrl.updateRimAndFur(shaderOptsRef.current);
    catCtrl.triggerHappyJump(false);
    setPosture(targetPosture);
    setFaceTuning({ ...catCtrl.profile.face });
  }, []);

  const handlePetCat = () => {
    activeCatRef.current?.triggerHappyJump();
    bumpAffection(1);
  };

  const toggleVirtualProps = () => {
    const next = !showVirtualProps;
    setShowVirtualProps(next);
    if (virtualPropsRef.current) {
      virtualPropsRef.current.visible = next;
    }
  };

  const handleFaceTuningChange = (patch: Partial<CatFaceTuning>) => {
    const next = { ...faceTuning, ...patch };
    setFaceTuning(next);
    activeCatRef.current?.updateFaceTuning(patch);
  };

  const handleShaderChange = (opts: { rim?: number; whiteTip?: number; tufts?: boolean }) => {
    if (opts.rim !== undefined) {
      setRimStrength(opts.rim);
      shaderOptsRef.current.rimStrength = opts.rim;
    }
    if (opts.whiteTip !== undefined) {
      setWhiteTipStrength(opts.whiteTip);
      shaderOptsRef.current.whiteTipStrength = opts.whiteTip;
    }
    if (opts.tufts !== undefined) {
      setShowFurTufts(opts.tufts);
      shaderOptsRef.current.showFurTufts = opts.tufts;
    }
    activeCatRef.current?.updateRimAndFur({
      rimStrength: opts.rim,
      whiteTipStrength: opts.whiteTip,
      showFurTufts: opts.tufts
    });
  };

  // ===== GLB 拖入 =====
  const handleDropGLB = (e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    setIsDraggingOver(false);
    const file = e.dataTransfer.files?.[0];
    if (!file || !/\.glb$/i.test(file.name)) {
      notifyError('请拖入 .glb 模型文件');
      return;
    }
    const anchor = robotAnchorRef.current;
    if (!anchor) { notifyError('请先打开 3D 书房'); return; }
    const version = ++uploadId.current;
    const url = URL.createObjectURL(file);
    const loader = new GLTFLoader();
    loader.load(
      url,
      gltf => {
        URL.revokeObjectURL(url);
        if (anchor !== robotAnchorRef.current || version !== uploadId.current) { disposeStage(gltf.scene); return; }
        const lowerName = file.name.toLowerCase();
        const preset = lowerName.includes('fluffy')
          ? UPRIGHT_CAT_PROFILE
          : lowerName.includes('plush')
          ? SITTING_CAT_PROFILE
          : undefined;
        const rigged = buildRiggedCatFromGLB(gltf.scene, preset, 2.18);
        disposeStage(riggedCatsRef.current.custom?.root);
        riggedCatsRef.current.custom = rigged;
        activatePostureModel('custom');
        setShowTuningPanel(true);
      },
      undefined,
      () => {
        if (version === uploadId.current && anchor === robotAnchorRef.current) notifyError('GLB 无法读取，请检查文件是否完整。');
        URL.revokeObjectURL(url);
      }
    );
  };

  // ===== 笔记保存 =====
  const handleDirectSaveNote = async (noteData: NotePreviewData | null) => {
    if (!noteData || savingNote) return;
    if (noteFromReply.current && effectiveVipLevelRef.current < 2) {
      openVipModal('保存 AI 回答为笔记需要进阶 VIP 及以上会员');
      return;
    }
    setSavingNote(true);
    setSavedNoteTip(null);
    try {
      const payload = {
        title: noteData.title || `禾硙提炼笔记 - ${new Date().toLocaleString()}`,
        content: noteData.content || '',
        category: noteData.category || '后端',
        technology: noteData.technology || 'Java',
        subcategory: noteData.subcategory || '',
        tags: Array.isArray(noteData.tags)
          ? noteData.tags
          : String(noteData.tags || '').split(/[,，\s]+/).filter(Boolean),
        isPublic: !!noteData.isPublic
      };
      const res = await fetch('/api/notes', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload)
      });
      const result = await res.json().catch(() => null);
      if (!res.ok || result?.success === false) {
        throw new Error(result?.message || '保存笔记请求失败');
      }
      activeCatRef.current?.triggerHappyJump();
      setStageMoodTemp('celebrate', 1300);
      setSavedNoteTip('已保存到我的笔记。');
      setShowNotePreview(false);
      bumpAffection(2);
    } catch (err: unknown) {
      const message = err instanceof Error ? err.message : '请检查登录状态';
      notifyError(`保存笔记失败：${message}`);
    } finally {
      setSavingNote(false);
    }
  };

  // ============================================================
  // 核心：Agent SSE 流式调度（驱动猫嘴 / 执行轨迹 / 思维气泡 / 灯光）
  // ============================================================
  const stopReply = () => {
    const current = activeReply.current;
    requestRef.current?.abort();
    dispatchGeneration.current++;
    dispatchLock.current = false;
    activeReply.current = null;
    const partial = fullAnswerRef.current;
    if (current) setMessages(prev => prev.map(m => m.id === current.id ? {
      ...m, text: partial || '已停止生成。', failed: true, retryText: current.question,
      notice: partial ? '已停止生成，以上为部分回答。' : undefined,
      agentSteps: m.agentSteps?.filter(step => step.status !== 'running'),
    } : m));
    setIsTyping(false);
    setSearchStatusText(null);
    setThought(null);
    setStageMoodTemp('idle');
    if (speech.current) { speech.current = null; window.speechSynthesis?.cancel(); }
    activeCatRef.current?.setTalking(false);
    activeCatRef.current?.setMood('normal');
  };

  const dispatchAgentMessage = async (text: string, opts?: { explicitAgent?: string; forceSearch?: boolean }) => {
    if (dispatchLock.current || authStatus === 'loading' || archive.loading) return;
    const generation = ++dispatchGeneration.current;
    dispatchLock.current = true;
    try { await performAgentMessage(text, opts); }
    finally { if (generation === dispatchGeneration.current) dispatchLock.current = false; }
  };

  const performAgentMessage = async (
    rawText: string,
    opts?: { explicitAgent?: string; forceSearch?: boolean }
  ) => {
    const text = rawText.trim();
    if (!text || isTyping) return;
    const useSearch = opts?.forceSearch ?? enableWebSearchProxyRef.current;
    if ((useSearch || opts?.explicitAgent === 'search') && effectiveVipLevelRef.current < 1) {
      openVipModal('AI 实时权威技术站点联网检索（体验 VIP 及以上专属）');
      return;
    }
    const owner = account;
    const request = new AbortController();
    requestRef.current = request;
    const historySnapshot = conversationHistory(messagesRef.current.map(m => ({
      id: m.id,
      role: m.sender === 'user' ? 'user' as const : 'assistant' as const,
      content: m.text.replace(/^⚡ \*\*端侧缓存命中\*\*[^\n]*\n\n/, ''),
      failed: m.failed,
    })));
    const { pathname, contextText } = collectCurrentPageContext();
    let scope = '';
    try { scope = await cacheScope(owner || 'guest', pathname, contextText, historySnapshot); } catch { /* cache unavailable */ }
    if (request.signal.aborted || accountRef.current !== owner) return;

    setShowBubble(true);
    setShowHistoryMode(true);
    setSavedNoteTip(null);
    fullAnswerRef.current = '';

    // A4：夸奖关键词提升亲密度
    if (/谢谢|爱你|可爱|真棒|厉害|摸摸|好猫|喜欢你/.test(text)) {
      bumpAffection(3);
    }

    // 端云协同：端侧语义缓存命中 → 离线秒回
    if (edgeAiOn && !opts?.explicitAgent && !useSearch) {
      try {
        const { embedText, findSemanticMatch } = await import('@shared/lib/edge-ai');
        if (request.signal.aborted || accountRef.current !== owner) return;
        if (edgeStatus !== 'ready') setEdgeStatus('loading');
        const qVec = await embedText(text, pct => setEdgeProgress(pct));
        if (request.signal.aborted || accountRef.current !== owner) return;
        setEdgeStatus('ready');
        if (qVec) {
          const hit = findSemanticMatch(qVec, scope);
          if (hit && Date.now() - hit.ts < 7 * 24 * 3600 * 1000) {
            const now = Date.now();
            setMessages(prev => [
              ...prev,
              { id: `u-${now}`, text, sender: 'user', timestamp: new Date() },
              {
                id: `ai-${now + 1}`,
                text: `⚡ **端侧缓存命中**（浏览器本地语义匹配，未请求云端）\n\n${hit.a}`,
                sender: 'ai',
                timestamp: new Date(),
                activeAgents: ['⚡ 端侧语义缓存·Transformers.js'],
                modelUsed: 'edge-cache'
              }
            ]);
            setInputValue(prev => prev.trim() === text ? '' : prev);
            activeCatRef.current?.triggerHappyJump?.();
            setStageMoodTemp('celebrate', 1200);
            if (ttsOn) speakAnswer(hit.a);
            try { await archive.save(text, hit.a); } catch {
          if (!request.signal.aborted && accountRef.current === owner) notifyError('回答已显示，但未能保存到历史记录');
        }
            return;
          }
        }
      } catch {
        /* 端侧不可用时静默走云端 */
      }
    }

    if (request.signal.aborted || accountRef.current !== owner) return;
    const userMsg: Message = { id: `u-${Date.now()}`, text, sender: 'user', timestamp: new Date() };
    const aiMsgId = `ai-${Date.now() + 1}`;
    const placeholderAiMsg: Message = {
      id: aiMsgId, text: '', sender: 'ai', timestamp: new Date(),
      siteLinks: [], citations: [], activeAgents: []
    };


    activeReply.current = { id: aiMsgId, question: text };
    let frame = 0;
    const cancelFrame = () => {
      if (frame) cancelAnimationFrame(frame);
      frame = 0;
    };
    request.signal.addEventListener('abort', cancelFrame, { once: true });
    const flush = () => {
      cancelFrame();
      if (request.signal.aborted || accountRef.current !== owner) return;
      const answer = fullAnswerRef.current;
      if (answer) setMessages(prev => prev.map(m => m.id === aiMsgId ? { ...m, text: answer } : m));
    };
    const queueText = () => { if (!frame) frame = requestAnimationFrame(flush); };
    setMessages(prev => [...prev, userMsg, placeholderAiMsg]);
    setInputValue(prev => prev.trim() === text ? '' : prev);
    setIsTyping(true);
    setSearchStatusText('正在整理回答…');
    setStageMoodTemp('thinking');
    setThought({ phase: 'thinking', icon: '💭', label: '思考中' });

    activeCatRef.current?.setMood('curious');

    const requestedPosture = /站起来|爬起来|站姿/.test(text) ? 'crouching'
      : /坐下|蹲下|坐姿/.test(text) ? 'standing' : undefined;
    let lastReaction = '';
    const reactToCat = (reaction: { posture?: string; mood?: string; action?: string }) => {
      const pose = requestedPosture ?? reaction.posture;
      const signature = [pose, reaction.mood, reaction.action].join('/');
      if (signature === lastReaction) return;
      lastReaction = signature;
      if (pose === 'standing' || pose === 'crouching') pendingPose.current = pose;
      if ((pose === 'standing' || pose === 'crouching') && activeCatRef.current !== riggedCatsRef.current[pose]) {
        activatePostureModel(pose);
      }
      const cat = activeCatRef.current;
      if (!cat) return;
      if (reaction.mood === 'happy' || reaction.mood === 'curious' || reaction.mood === 'normal') cat.setMood(reaction.mood);
      if (reaction.action === 'jump') cat.triggerHappyJump();
      if (reaction.action === 'wag_tail') cat.triggerTailWag();
      if (reaction.action === 'tilt_head') cat.setMood('curious');
      if (reaction.action === 'talk') cat.setTalking(true);
    };
    let streamCompleted = false;
    let responseFailed = false;
    let preventReplay = false;
    let cacheable = true;
    const hint = companionHint();

    try {
      const response = await fetch('/api/ai/agent/stream', {
        signal: request.signal,
        method: 'POST',
        headers: { 'Content-Type': 'application/json', ...getAuthHeaders() },
        body: JSON.stringify({
          message: text,
          history: historySnapshot,
          pageContext: hint ? `${contextText}\n\n[伴侣状态提示：${hint}]` : contextText,
          currentPathname: pathname,
          enableWebSearch: useSearch,
          explicitAgent: opts?.explicitAgent
        })
      });

      if (!response.ok || !response.body) {
        preventReplay = response.status < 500 || response.status === 504;
        if (response.status === 403) {
          const errJson = await response.json().catch(() => null);
          if (request.signal.aborted || accountRef.current !== owner) return;
          openVipModal(
            errJson?.message || 'AI 实时权威技术站点联网检索需要【体验 VIP】及以上会员权限'
          );
          throw new Error(errJson?.message || '该能力需要体验 VIP 及以上会员解锁');
        }
        throw new Error('回答服务暂时不可用，请稍后重试');
      }

      preventReplay = true;
      const reader = response.body.getReader();
      const decoder = new TextDecoder('utf-8');
      let buffer = '';
      let firstTokenSeen = false;

      while (true) {
        const { value, done } = await reader.read();
        if (request.signal.aborted || accountRef.current !== owner) return;
        if (done) {
          buffer += decoder.decode();
          if (!buffer.trim()) break;
          buffer += '\n\n';
        } else {
          buffer += decoder.decode(value, { stream: true });
        }
        buffer = buffer.replace(/\r\n/g, '\n');
        const blocks = buffer.split('\n\n');
        buffer = blocks.pop() || '';

        for (const block of blocks) {
          const lines = block.split('\n');
          let eventName = 'message';
          let dataRaw = '';
          for (const ln of lines) {
            if (ln.startsWith('event:')) eventName = ln.slice(6).trim();
            else if (ln.startsWith('data:')) dataRaw += ln.slice(5).trim();
          }
          if (!dataRaw) continue;

          try {
            const payload = JSON.parse(dataRaw);

            if (eventName === 'agent_meta') {
              if (payload.offline) cacheable = false;
              if (payload.reaction) reactToCat(payload.reaction);
              if (payload.model) {
                setCurrentModelName(payload.model);
              }
              setMessages(prev =>
                prev.map(m =>
                  m.id === aiMsgId
                    ? { ...m, activeAgents: payload.activeAgents, modelUsed: payload.model, offline: !!payload.offline }
                    : m
                )
              );
            } else if (eventName === 'search_status') {
              setSearchStatusText(payload.text
                ? String(payload.text).replace(/DeepSeek[-\w.]*/gi, '搜索服务').replace(/\bPro\b\s*/gi, '')
                : null);
              if (payload.stage === 'searching') {
                setStageMoodTemp('searching');
                setThought({ phase: 'tool', icon: '🌐', label: '联网检索' });
              } else if (payload.stage === 'writing_note') {
                setThought({ phase: 'tool', icon: '📝', label: '提炼笔记' });
              }
            } else if (eventName === 'site_links') {
              setMessages(prev =>
                prev.map(m => (m.id === aiMsgId ? { ...m, siteLinks: payload.links || [] } : m))
              );
              if ((payload.links || []).length > 0) {
                spawnFlyEmojis('📖', Math.min(3, payload.links.length));
              }
            } else if (eventName === 'citations') {
              setSearchStatusText(null);
              setMessages(prev =>
                prev.map(m => (m.id === aiMsgId ? { ...m, citations: payload.citations || [] } : m))
              );
              if ((payload.citations || []).length > 0) {
                spawnFlyEmojis('🌐', 2);
              }
            } else if (eventName === 'note_draft') {
              setSearchStatusText(null);
              activeCatRef.current?.triggerHappyJump();
              if (payload.note) {
                noteFromReply.current = false;
                setPreviewNote(payload.note);
                setShowNotePreview(true);
              }
              setMessages(prev =>
                prev.map(m => (m.id === aiMsgId ? { ...m, noteDraft: payload.note } : m))
              );
              spawnFlyEmojis('📝', 1);
            } else if (eventName === 'agent_step') {
              const step = {
                phase: payload.phase || 'act',
                tool: payload.tool,
                label: payload.label || payload.tool || '执行工具',
                detail: payload.detail,
                status: payload.status
              };
              setMessages(prev =>
                prev.map(m =>
                  m.id === aiMsgId ? { ...m, agentSteps: [
                    ...(m.agentSteps || []).filter(old => !(step.tool && old.tool === step.tool &&
                      old.status === 'running' && (step.status === 'done' || step.status === 'error'))), step
                  ] } : m
                )
              );
              if (step.phase === 'act' && step.status !== 'error' && step.status !== 'done') {
                setSearchStatusText(`正在执行 ${step.label}…`);
                setThought({
                  phase: 'tool',
                  icon: TOOL_THOUGHT_ICON[step.tool || ''] || '⚙️',
                  label: step.label.replace(/^\S+\s/, '') || '执行工具',
                });
              } else if (step.phase === 'observe' || step.status === 'error' || step.status === 'done') {
                setSearchStatusText(null);
              }
            } else if (eventName === 'cat_command') {
              reactToCat(payload);
            } else if (eventName === 'token') {
              setSearchStatusText(null);
              const tokenText = payload.text || '';
              if (tokenText) {
                if (!firstTokenSeen) {
                  firstTokenSeen = true;
                  setStageMoodTemp('speaking');
                  setThought({ phase: 'speaking', icon: '🗣', label: '回答中' });
                }
                fullAnswerRef.current += tokenText;
                activeCatRef.current?.setTalking(true);
                queueText();
              }
            } else if (eventName === 'done') {
              setSearchStatusText(null);
              activeCatRef.current?.setTalking(false);
              setThought(null);
              streamCompleted = payload.ok !== false;
              if (streamCompleted) setStageMoodTemp('celebrate', 1300);
              if (streamCompleted && fullAnswerRef.current && ttsOn) speakAnswer(fullAnswerRef.current);
            }
          } catch {
            // ignore malformed chunk
          }
        }
        if (done) break;
      }
      if (!streamCompleted || !fullAnswerRef.current.trim()) throw new Error('回答连接中断');
    } catch (err) {
      if (request.signal.aborted || accountRef.current !== owner) return;
      cacheable = false;
      if (preventReplay || fullAnswerRef.current.trim()) {
        responseFailed = true;
        const partial = fullAnswerRef.current;
        setMessages(prev => prev.map(m => m.id === aiMsgId ? {
          ...m, text: partial || (err instanceof Error ? err.message : '回答未完成'),
          notice: partial ? '连接中断，已保留部分回答。' : undefined, failed: true, retryText: text,
        } : m));
        return;
      }
      console.error('流式回答不可用，尝试普通流式或同步接口:', err);
      setThought({ phase: 'speaking', icon: '🗣', label: '恢复回答中' });
      try {
        let fallbackStreamed = '';
        await streamSsePost(
          '/api/ai/chat/stream',
          { message: text, pageContext: contextText, history: historySnapshot },
          getAuthHeaders(),
          request.signal,
          {
            onToken: (chunk) => {
              if (request.signal.aborted || accountRef.current !== owner) return;
              if (!fallbackStreamed && chunk) {
                setStageMoodTemp('speaking');
                activeCatRef.current?.setTalking(true);
              }
              fallbackStreamed += chunk;
              fullAnswerRef.current = fallbackStreamed;
              setSearchStatusText(null);
              queueText();
            },
            onDone: (payload) => {
              if (request.signal.aborted || accountRef.current !== owner) return;
              const finalReply = payload.reply || fallbackStreamed;
              if (finalReply) {
                fallbackStreamed = finalReply;
                fullAnswerRef.current = finalReply;
                setMessages(prev => prev.map(m => (m.id === aiMsgId ? { ...m, text: finalReply } : m)));
              }
            },
          }
        );
        if (!fallbackStreamed.trim()) {
          const fallbackRes = await fetch('/api/ai/chat', {
            signal: request.signal,
            method: 'POST',
            headers: { 'Content-Type': 'application/json', ...getAuthHeaders() },
            body: JSON.stringify({ message: text, pageContext: contextText, history: historySnapshot })
          });
          const data = await fallbackRes.json();
          if (!fallbackRes.ok || data.success === false) throw new Error('普通回答接口失败');
          if (request.signal.aborted || accountRef.current !== owner) return;
          const reply = data?.reply || data?.answer;
          if (typeof reply !== 'string' || !reply.trim()) throw new Error('回答为空');
          fullAnswerRef.current = reply;
          setMessages(prev => prev.map(m => (m.id === aiMsgId ? { ...m, text: reply, notice: '已通过备用通道恢复回答。' } : m)));
        }
      } catch {
        if (request.signal.aborted || accountRef.current !== owner) return;
        responseFailed = true;
        const partial = fullAnswerRef.current;
        setMessages(prev =>
          prev.map(m =>
            m.id === aiMsgId
              ? { ...m, text: partial || '这次回答未完成，请重新生成。', failed: true, retryText: text,
                  notice: partial ? '连接中断，已保留部分回答。' : undefined }
              : m
          )
        );
      }
    } finally {
      if (frame && !responseFailed) flush();
      cancelFrame();
      request.signal.removeEventListener('abort', cancelFrame);
      if (request.signal.aborted || accountRef.current !== owner) return;
      activeReply.current = null;
      const completedAnswer = fullAnswerRef.current;
      if (responseFailed || !streamCompleted) setStageMoodTemp('idle');
      setMessages(prev => prev.map(m => {
        if (m.id !== aiMsgId || !m.agentSteps?.some(step => step.status === 'running')) return m;
        return { ...m, agentSteps: m.agentSteps.map(step => step.status !== 'running' ? step :
          { ...step, status: responseFailed ? 'error' as const : 'done' as const }) };
      }));
      if (!request.signal.aborted && accountRef.current === owner && !responseFailed && completedAnswer.trim()) {
        try { await archive.save(text, completedAnswer); } catch {
          if (!request.signal.aborted && accountRef.current === owner) notifyError('回答已显示，但未能保存到历史记录');
        }
        if (edgeAiOn && cacheable && scope && completedAnswer.length > 12) {
          // Capture the completed response; never read a mutable answer ref in a later promise.
          import('@shared/lib/edge-ai').then(async ({embedText, saveEdgeCacheEntry}) => {
            const vec = await embedText(text);
            if (vec && !request.signal.aborted && accountRef.current === owner) saveEdgeCacheEntry(text, completedAnswer, vec, scope);
          }).catch(() => {});
        }
      }
      if (request.signal.aborted || accountRef.current !== owner) return;
      setIsTyping(false);
      setSearchStatusText(null);
      setThought(null);
      if (!speech.current) activeCatRef.current?.setTalking(false);
    }
  };

  // enableWebSearch 在 dispatch 闭包里的最新值
  const [enableWebSearch, setEnableWebSearch] = useState(false);
  const enableWebSearchProxyRef = useRef(enableWebSearch);
  enableWebSearchProxyRef.current = enableWebSearch && effectiveVipLevel >= 1;
  useEffect(() => {
    if (effectiveVipLevel < 1) setEnableWebSearch(false);
  }, [effectiveVipLevel]);

  // 用户输入活动（驱动猫看输入框）
  const handleInputChange = useCallback((val: string) => {
    const mic = recognitionRef.current;
    if (mic) {
      mic.onend?.();
      try { if (mic.abort) mic.abort(); else mic.stop(); } catch { /* ended */ }
    }
    setInputValue(val);
    setUserTyping(true);
    if (userTypingTimerRef.current) clearTimeout(userTypingTimerRef.current);
    userTypingTimerRef.current = setTimeout(() => setUserTyping(false), 2200);
  }, []);

  const latestAiMessage = [...messages].reverse().find(m => m.sender === 'ai') || messages[0];
  const latestUserMessage = [...messages].reverse().find(m => m.sender === 'user');

  const handleNavigate = useCallback((href: string) => {
    onClose();
    router.push(href);
  }, [onClose, router]);

  return createPortal(
    <div
      ref={overlay}
      role="dialog"
      aria-modal="true"
      aria-label="禾硙 · 伴学书房"
      style={{ zIndex: 2000, paddingBottom: 'max(8px, env(safe-area-inset-bottom))', paddingTop: 'max(8px, env(safe-area-inset-top))' }}
      className="fixed inset-0 z-[2000] bg-black/65 backdrop-blur-sm flex items-center justify-center p-2 sm:p-4 animate-fadeIn"
    >
      <div
        className={`${styles.dialog} ${paperTheme ? styles.paperTheme : ''} bg-[#0E1116] rounded-2xl shadow-2xl animate-slideUp w-full h-full max-w-6xl max-h-[92dvh] sm:max-h-[95vh] flex flex-col overflow-hidden border border-[#D4AD72]/30`}
        onDragOver={e => { e.preventDefault(); setIsDraggingOver(true); }}
        onDragLeave={e => { if (!e.relatedTarget) setIsDraggingOver(false); }}
        onDrop={handleDropGLB}
      >
        {/* 顶部栏 + 外观设置 */}
        <div className={styles.header}>
          <div className={styles.brand}>
            <span aria-hidden="true" className={styles.brandDot} />
            <span>禾硙 · 伴学书房</span>
            <span className={styles.affectionMeter} title={`亲密度 ${affection}/100：常来陪禾硙、夸夸它会让它更活泼`}>
              {'❤'.repeat(Math.max(1, Math.round(affection / 25)))}
              <span className={styles.affectionNum}>{affection}</span>
            </span>
          </div>
          <div className={styles.headerActions}>
            {textOnly && <button type="button" onClick={reloadStage}>返回 3D</button>}
            <button type="button" aria-expanded={showSettings} aria-controls="study-room-settings"
              onClick={() => { setShowSettings(value => !value); setShowTuningPanel(false); }}>
              外观设置
            </button>
            <button type="button" onClick={onClose}>关闭</button>
          </div>
          {showSettings && (
            <div id="study-room-settings" className={styles.settings} role="region" aria-label="书房设置">
              <div className={styles.settingsTitle}>书房与禾硙</div>
              <div className={`flex items-center p-0.5 rounded-lg border ${paperTheme ? 'bg-[#F4F5F7] border-[#D0D7E3]' : 'bg-[#0E1116]/90 border-[#D4AD72]/30'}`}>
                <button
                  onClick={() => activatePostureModel('standing')}
                  className={`px-2.5 py-1 rounded-md text-xs font-medium transition-[transform,background-color,color] duration-150 active:scale-[0.97] ${
                    posture === 'standing'
                      ? (paperTheme ? 'bg-[#1B3B6F] !text-white shadow-sm font-semibold' : 'bg-[#D4AD72] !text-[#0E1116] shadow-sm font-semibold')
                      : (paperTheme ? '!bg-transparent !text-[#42526B] hover:!text-[#0F1D33]' : '!bg-transparent !text-[#CBD5E1] hover:!text-white')
                  }`}
                >
                  🐱 乖巧坐姿
                </button>
                <button
                  onClick={() => activatePostureModel('crouching')}
                  className={`px-2.5 py-1 rounded-md text-xs font-medium transition-[transform,background-color,color] duration-150 active:scale-[0.97] ${
                    posture === 'crouching'
                      ? (paperTheme ? 'bg-[#1B3B6F] !text-white shadow-sm font-semibold' : 'bg-[#D4AD72] !text-[#0E1116] shadow-sm font-semibold')
                      : (paperTheme ? '!bg-transparent !text-[#42526B] hover:!text-[#0F1D33]' : '!bg-transparent !text-[#CBD5E1] hover:!text-white')
                  }`}
                >
                  🐾 爬起站姿
                </button>
              </div>

              <button
                onClick={() => { setShowBubble(true); setBubbleSide(prev => (prev === 'right' ? 'left' : 'right')); }}
                className={`inline-flex items-center px-2.5 py-1 rounded-lg text-xs border transition-[transform,background-color,color] duration-150 active:scale-[0.97] ${
                  paperTheme
                    ? '!border-[#D0D7E3] !bg-[#F4F5F7] !text-[#0F1D33] hover:!bg-[#EBEEF3]'
                    : '!border-[#D4AD72]/40 !bg-[#1C222D] !text-[#F2EDE4] hover:!bg-[#D4AD72]/20'
                }`}
                title="调整聊天窗位置"
              >
                {bubbleSide === 'right' ? '聊天窗移到左侧' : '聊天窗移到右侧'}
              </button>

              <button
                onClick={handlePetCat}
                className={`inline-flex items-center px-2.5 py-1 rounded-lg text-xs border font-medium transition-[transform,background-color,color] duration-150 active:scale-[0.97] ${
                  paperTheme
                    ? '!border-[#D4AD72] !bg-[#FDF6E9] !text-[#7A5418] hover:!bg-[#FAECD2]'
                    : '!border-[#D4AD72]/50 !bg-[#1C222D] !text-[#F2EDE4] hover:!bg-[#D4AD72]/25'
                }`}
                title="点击触发 ^ ^ 眯眼笑跳跃互动"
              >
                摸摸禾硙
              </button>

              <button
                onClick={() => { setShowTuningPanel(!showTuningPanel); setShowSettings(false); }}
                className={`inline-flex items-center px-2.5 py-1 rounded-lg text-xs border transition-[transform,background-color,color] duration-150 active:scale-[0.97] ${
                  showTuningPanel
                    ? (paperTheme ? '!bg-[#1B3B6F] !text-white !border-[#1B3B6F] font-semibold' : '!bg-[#D4AD72] !text-[#0E1116] !border-[#D4AD72] font-semibold')
                    : (paperTheme ? '!bg-[#F4F5F7] !border-[#D0D7E3] !text-[#0F1D33] hover:!bg-[#EBEEF3]' : '!bg-[#1C222D] !border-white/15 !text-[#F2EDE4] hover:!bg-[#252D3B]')
                }`}
              >
                五官与毛色微调
              </button>

              <button
                onClick={toggleVirtualProps}
                className={`inline-flex items-center px-2.5 py-1 rounded-lg text-xs border font-medium transition-[transform,background-color,color] duration-150 active:scale-[0.97] ${
                  showVirtualProps
                    ? (paperTheme ? '!bg-[#E6F4EF] !border-[#1F7A5C]/40 !text-[#145841] hover:!bg-[#D5ECE4]' : '!bg-[#1E2A38] !border-[#67D9D2]/50 !text-[#9BECE6] hover:!bg-[#243445]')
                    : (paperTheme ? '!bg-[#F4F5F7] !border-[#D0D7E3] !text-[#42526B] hover:!text-[#0F1D33]' : '!bg-[#1C222D] !border-white/15 !text-[#CBD5E1] hover:!text-[#F2EDE4]')
                }`}
                title="显示或隐藏猫身边的配饰"
              >
                {showVirtualProps ? '✨ 隐藏配饰' : '✨ 显示配饰'}
              </button>

              <button
                onClick={() => {
                  setPaperTheme(p => {
                    const next = !p;
                    try { window.localStorage.setItem('heju-paper-theme', next ? '1' : '0'); } catch {}
                    return next;
                  });
                }}
                className={`inline-flex items-center px-2.5 py-1 rounded-lg text-xs border font-semibold transition-[transform,background-color,color] duration-150 active:scale-[0.97] ${
                  paperTheme
                    ? '!bg-[#FDF6E9] !text-[#7A5418] !border-[#D4AD72] hover:!bg-[#FAECD2]'
                    : '!bg-[#D4AD72] !text-[#0E1116] !border-[#D4AD72] hover:!bg-[#E0BD86]'
                }`}
                title="切换伴学书房弹窗面板风格（素笺浅色 / 墨砚深色）"
              >
                {paperTheme ? '📄 素笺浅色面板' : '🪨 墨砚深色面板'}
              </button>

              <div className={styles.modelInfo}>
                当前服务：{currentModelName}
                {currentModelName === 'offline-smart-fallback' && (
                  <span className="ml-1.5 px-1.5 py-0.5 rounded bg-amber-500/20 text-amber-300 text-[10px] font-semibold border border-amber-400/40">
                    离线降级模式
                  </span>
                )}
              </div>
            </div>
          )}
        </div>

        {/* 3D 舞台 + 对话气泡 + 输入坞 */}
        <div ref={layout} className="min-h-0 flex-1 relative bg-[#0E1116] overflow-hidden">
          <div ref={stageContainerRef} className="absolute inset-0">
            {!textOnly && <CatStage key={stageAttempt} showBubble={showBubble}
              onFailure={() => setStageError('暂时无法打开 3D 书房')}
              containerRef={stageContainerRef}
              bubbleBoxRef={bubbleBoxRef}
              robotAnchorRef={robotAnchorRef}
              virtualPropsRef={virtualPropsRef}
              riggedCatsRef={riggedCatsRef}
              activeCatRef={activeCatRef}
              pendingPose={pendingPose}
              activatePostureModel={activatePostureModel}
              isLoading={isLoading}
              loadingProgress={loadingProgress}
              isTyping={isTyping}
              userTyping={userTyping}
              micListening={micListening}
              stageMood={stageMood}
              thought={thought}
              affection={affection}
              bubbleSide={bubbleSide}
              onCatClick={() => { setShowBubble(true); bumpAffection(1); }}
              onPetRegion={() => bumpAffection(2)}
              onProgress={pct => setLoadingProgress(prev => Math.max(prev, Math.min(99, Math.round(pct))))}
              onModelReady={() => { setLoadingProgress(100); setIsLoading(false); }}
              showTuningPanel={showTuningPanel}
              rimStrength={rimStrength}
              whiteTipStrength={whiteTipStrength}
              faceTuning={faceTuning}
              showFurTufts={showFurTufts}
              onShaderChange={handleShaderChange}
              onFaceTuningChange={handleFaceTuningChange}
              onCloseTuning={() => setShowTuningPanel(false)}
              isDraggingOver={isDraggingOver}
              errorBanner={errorBanner}
            />}
          </div>
          {isLoading && <div className={styles.arrival} role="status">
            <svg viewBox="0 0 100 100" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true">
              <path d="M12 90V46a38 38 0 0 1 76 0v44M5 90h90M62 20a12 12 0 1 0 14 16A15 15 0 0 1 62 20Z"/>
              <path d="M32 89q-6-16 4-27l-3-17 12 8q5-2 11 0l11-8-3 17q10 12 4 27M67 86q16 2 12-12M41 63l3 1m12 0 3-1"/>
            </svg>
            <strong>{stageError || '正在准备书房…'}</strong>
            {!stageError && <progress max={100} value={loadingProgress || undefined} aria-label="加载模型" />}
            <div>{stageError && <button onClick={reloadStage}>重新加载</button>}
              <button onClick={() => {setTextOnly(true); setIsLoading(false); setShowBubble(true);}}>先聊聊</button></div>
          </div>}
          {textOnly && errorBanner && <div className={styles.textError} role="alert">{errorBanner}</div>}

          {!isLoading && (
            <ChatPanel hidden={!showBubble}
              mode={readingMode}
              onMode={setReadingMode}
              onRead={speakAnswer}
              bubbleBoxRef={bubbleBoxRef}
              messagesEndRef={messagesEndRef}
              bubbleSide={bubbleSide}
              isTyping={isTyping}
              showHistoryMode={showHistoryMode}
              messages={messages}
              latestAiMessage={latestAiMessage}
              latestUserMessage={latestUserMessage}
              searchStatusText={searchStatusText}
              savingNote={savingNote}
              savedNoteTip={savedNoteTip}
              onToggleHistory={() => { setShowArchive(true); void archive.refresh(); }}
              onToggleSide={() => setBubbleSide(prev => (prev === 'right' ? 'left' : 'right'))}
              onCollapse={() => { setReadingMode('compact'); setShowBubble(false); }}
              onNavigate={handleNavigate}
              onRetry={(text) => { void dispatchAgentMessage(text); }}
              onPreviewNote={(note, fromReply) => {
                if (fromReply && effectiveVipLevelRef.current < 2) {
                  openVipModal('保存 AI 回答为笔记需要进阶 VIP 及以上会员'); return;
                }
                noteFromReply.current = !!fromReply;
                setPreviewNote(note); setShowNotePreview(true); }}
            />
          )}

          {archive.error && !showArchive && <div role="alert" className="absolute top-2 left-1/2 -translate-x-1/2 z-30 max-w-md px-3 py-2 rounded-lg bg-[#1C222D] border border-[#D4AD72]/40 text-[#F2EDE4] text-xs">{archive.error}</div>}
          {showArchive && <HistoryPanel
            sessions={archive.sessions} loading={archive.loading} error={archive.error} signedIn={!!account}
            disabled={isTyping || authStatus === 'loading'} activeId={archive.activeId} paperTheme={paperTheme}
            onClose={() => setShowArchive(false)} onRefresh={() => { void archive.refresh(); }}
            onNew={() => { if (dispatchLock.current) return; archive.newChat(); setShowArchive(false); setShowHistoryMode(true); setShowBubble(true); }}
            onCurrent={() => { setShowArchive(false); setShowHistoryMode(true); setShowBubble(true); }}
            onChoose={async id => { if (dispatchLock.current) return; if (await archive.choose(id)) { setShowArchive(false); setShowHistoryMode(true); setShowBubble(true); } }}
          />}

          {/* 气泡收起时的一键唤起 */}
          {!isLoading && !showBubble && (
            <button
              onClick={() => setShowBubble(true)}
              className="absolute top-4 right-4 z-10 px-3.5 py-2 rounded-full bg-[#151921]/90 border border-[#D4AD72]/50 text-[#F2EDE4] text-xs shadow-xl hover:bg-[#D4AD72] hover:text-[#0E1116] transition-all font-semibold"
            >
              打开对话
            </button>
          )}

          {!isLoading && (
            <Composer
              onStop={stopReply}
              isTyping={isTyping}
              inputValue={inputValue}
              setInputValue={handleInputChange}
              onSend={dispatchAgentMessage}
              onShortcut={(t, o) => dispatchAgentMessage(t, o)}
              quickActions={quickActions}
              enableWebSearch={enableWebSearch && effectiveVipLevel >= 1}
              onToggleSearch={() => {
                if (!enableWebSearch && effectiveVipLevel < 1) {
                  openVipModal('AI 实时权威技术站点联网检索（体验 VIP 及以上专属）');
                  return;
                }
                setEnableWebSearch(!enableWebSearch);
              }}
              ttsOn={ttsOn}
              onToggleTts={toggleTts}
              edgeAiOn={edgeAiOn}
              edgeStatus={edgeStatus}
              edgeProgress={edgeProgress}
              onToggleEdge={toggleEdgeAi}
              micListening={micListening}
              onToggleMic={toggleMic}
            />
          )}
        </div>
      </div>

      {/* 笔记预览与微调弹窗 */}
      {showNotePreview && previewNote && (
        <NotePreviewModal
          note={previewNote}
          onChange={setPreviewNote}
          onClose={() => setShowNotePreview(false)}
          onSave={() => handleDirectSaveNote(previewNote)}
          loading={savingNote}
        />
      )}
    </div>,
    document.body
  );
}
