'use client';

import { authHref } from '@shared/lib/auth-return';
import { useState, useEffect, useRef } from 'react';
import Link from 'next/link';
import { compressAvatar, readProfileResponse, saveProfileAvatar, getAchievementSummary } from './profile-client';
import styles from './page.module.css';
import { calendarKey, studyDay } from '@shared/lib/study-day';
import { getToken, matchesSession, setToken } from '@shared/lib/auth-client';
import { useAuth } from '@shared/hooks/useAuth';
import { useRouter } from 'next/navigation';
import { useUser } from '@shared/providers/UserProvider';
import { getEffectiveVipLevel, getVipTierLabel, openVipModal } from '@shared/lib/vip-tiers';
import {
  Input,
  Button,
  Form,
  Avatar,
  Progress,
  Row,
  Col,
  Space,
  Typography,
  Divider,
  Select,
  message
} from 'antd';
import {
  UserOutlined,
  EditOutlined,
  GithubOutlined,
  GlobalOutlined,
  EnvironmentOutlined,
} from '@ant-design/icons';
import LearningHeatmap from '@shared/components/LearningHeatmap';
import DataVisualization from '@shared/components/DataVisualization';
import SiteFooter from '@shared/components/SiteFooter';
import EyePet from '@shared/components/EyePet';
import {
  ArrowUpRight,
  BarChart3,
  BookOpen,
  Calendar,
  Clock,
  Crown,
  Download,
  Edit3,
  Flame,
  Heart,
  Layers,
  LogOut,
  MapPin,
  Maximize2,
  Minimize2,
  RefreshCw,
  ShieldCheck,
  Sparkles,
  Trophy,
} from 'lucide-react';
import AchievementsSection from './components/AchievementsSection';
import RecentActivityTimeline from './components/RecentActivityTimeline';
import PersonalTrajectoryCard from './components/PersonalTrajectoryCard';
import type { Achievement as AchievementType } from '@shared/types/achievement';

const { Title, Text, Paragraph } = Typography;

// ─── 统一数据结构（原 dataAdapter.ts 内联）──────────────────────────

interface UnifiedUserStats {
  notes: { total: number; public: number; private: number; firstNoteDate: string; lastActivityDate: string };
  engagement: { likesReceived: number; bookmarksReceived: number; commentsReceived: number };
  learning: { categoriesStudied: number; technologiesStudied: number; totalStudyTime: number; studyDays: number; studyDaysTotal: number };
  achievements: { total: number; earned: number };
  recentActivity: Array<{ id: string; type: string; title: string; content: string; date: string }>;
  monthlyStats: Array<{ month: string; notes: number; studyTime: number }>;
}

interface UnifiedHeatmapData {
  date: string;
  count: number;
  level: 0 | 1 | 2 | 3 | 4;
  duration?: number;
}

interface ProfileFormData {
  name: string;
  jobTitle: string;
  company: string;
  bio: string;
  location: string;
  github: string;
  website: string;
  image: string;
  skills: string[];
  username?: string;
  vip?: boolean;
  vipLevel?: number;
  vipExpireTime?: string | null;
  socialLinks: {
    wechat?: string;
    weibo?: string;
    linkedin?: string;
    twitter?: string;
  };
}

// 使用从dataAdapter导入的统一接口
type UserStats = UnifiedUserStats;

export default function ProfilePage() {
  const { data: session, status, update, signOut } = useAuth();
  const router = useRouter();
  const { user, refreshUser, updateUser } = useUser();
  const [form] = Form.useForm();
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [profileForm, setProfileForm] = useState<ProfileFormData>({
    name: '',
    jobTitle: '',
    company: '',
    bio: '',
    location: '',
    github: '',
    website: '',
    image: '',
    skills: [],
    username: '',
    socialLinks: {}
  });
  const [saving, setSaving] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [stats, setStats] = useState<UserStats | null>(null);
  const [statsLoading, setStatsLoading] = useState(true);
  const [editMode, setEditMode] = useState(false);
  const [heatmapData, setHeatmapData] = useState<UnifiedHeatmapData[]>([]);
  const [heatmapLoading, setHeatmapLoading] = useState(true);
  const [achievements, setAchievements] = useState<AchievementType[]>([]);
  const [refreshing, setRefreshing] = useState(false);
  const [isGuest, setIsGuest] = useState(false);

  const effectiveVipLevel = getEffectiveVipLevel(
    user ?? session?.user
  );

  const exporting = useRef<AbortController | null>(null);
  const [exportProgress, setExportProgress] = useState('');
  useEffect(() => () => exporting.current?.abort(), []);
  const handleExportData = async () => {
    if (exporting.current) { exporting.current.abort(); return; }
    if (isGuest) {
      router.push(authHref());
      return;
    }
    if (effectiveVipLevel < 1) {
      openVipModal('全量导出个人学习记录、笔记与挑战档案 JSON（体验 VIP 及以上专属）');
      return;
    }
    const controller = new AbortController();
    exporting.current = controller;
    setExportProgress('准备中');
    try {
      const filename = 'partjava-data-' + studyDay() + '.json';
      type Picker = (options: { suggestedName: string }) => Promise<{
        createWritable(): Promise<WritableStream<Uint8Array>>;
      }>;
      const picker = (window as Window & { showSaveFilePicker?: Picker }).showSaveFilePicker;
      const target = picker ? await picker.call(window, { suggestedName: filename }) : null;
      const res = await fetch('/api/user/export-data', { cache: 'no-store', signal: controller.signal });
      if (!res.ok) {
        const errJson = await res.json().catch(() => null);
        if (res.status === 403) {
          message.destroy('export_data');
          openVipModal(errJson?.message || '全量导出个人学习数据需要【体验 VIP】及以上会员');
          return;
        }
        throw new Error(errJson?.message || '导出失败');
      }
      if (!res.body) throw new Error('没有收到导出数据');
      let received = 0;
      let notified = 0;
      const stream = res.body.pipeThrough(new TransformStream<Uint8Array, Uint8Array>({
        transform(chunk, sink) {
          received += chunk.byteLength;
          if (received - notified >= 262144) {
            setExportProgress((received / 1048576).toFixed(1) + ' MiB');
            notified = received;
          }
          sink.enqueue(chunk);
        },
      }));
      if (target) {
        await stream.pipeTo(await target.createWritable(), { signal: controller.signal });
      } else {
        const blob = await new Response(stream, { headers: { 'Content-Type': 'application/json' } }).blob();
        if (controller.signal.aborted) return;
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = filename;
        document.body.appendChild(a);
        a.click();
        a.remove();
        window.setTimeout(() => URL.revokeObjectURL(url), 30000);
      }
      message.success({ content: '学习档案已导出为 JSON 文件', key: 'export_data' });
    } catch (err) {
      if (controller.signal.aborted || (err instanceof Error && err.name === 'AbortError')) return;
      message.error({
        content: err instanceof Error ? err.message : '导出失败，请稍后重试',
        key: 'export_data',
      });
    } finally {
      exporting.current = null;
      setExportProgress('');
    }
  };
  const [showAllAch, setShowAllAch] = useState(false);
  const [showTotalMinutes, setShowTotalMinutes] = useState(false);
  const [activeTab, setActiveTab] = useState<'analytics' | 'achievements' | 'activity' | 'all'>('analytics');
  const [isFullscreen, setIsFullscreen] = useState(false);
  const timeToggleTimerRef = useRef<NodeJS.Timeout | null>(null);

  useEffect(() => {
    const onFullscreenChange = () => {
      if (typeof document !== 'undefined') {
        setIsFullscreen(Boolean(document.fullscreenElement));
      }
    };
    document.addEventListener('fullscreenchange', onFullscreenChange);
    return () => {
      document.removeEventListener('fullscreenchange', onFullscreenChange);
    };
  }, []);

  const toggleFullscreen = async () => {
    try {
      if (!document.fullscreenElement) {
        await document.documentElement.requestFullscreen();
      } else {
        await document.exitFullscreen();
      }
    } catch {}
  };

  useEffect(() => {
    return () => {
      if (timeToggleTimerRef.current) {
        clearTimeout(timeToggleTimerRef.current);
      }
    };
  }, []);

  const handleToggleStudyTime = () => {
    if (timeToggleTimerRef.current) {
      clearTimeout(timeToggleTimerRef.current);
      timeToggleTimerRef.current = null;
    }
    setShowTotalMinutes((prev) => {
      const next = !prev;
      if (next) {
        timeToggleTimerRef.current = setTimeout(() => {
          setShowTotalMinutes(false);
        }, 4000);
      }
      return next;
    });
  };

  const refreshInFlight = useRef(false);
  const editingRef = useRef(false);
  editingRef.current = editMode || saving || uploading;

  // 添加刷新数据的函数
  const refreshData = async (notify = false) => {
    // 只有已登录用户才刷新数据
    if (status !== 'authenticated' || editingRef.current || refreshInFlight.current) {
      return;
    }
    
    refreshInFlight.current = true;
    setRefreshing(true);
    try {
      // 并行加载所有数据
      const results = await Promise.allSettled([
        loadUserProfile(),
        loadUserStats(),
        loadHeatmapData(),
      ]);
      
      // 检查结果
      const hasErrors = results.some(result => result.status === 'rejected');
      
      if (hasErrors) {
        console.warn('部分数据加载失败:', results);
        message.warning('部分数据加载失败，请稍后再试');
      } else if (notify) {
        message.success('数据已刷新');
      }
    } catch (error) {
      console.error('刷新数据失败:', error);
      message.error('刷新数据失败');
    } finally {
      refreshInFlight.current = false;
      setRefreshing(false);
    }
  };

  // 检查登录状态（基于 JWT token）
  const checkSession = async () => {
    if (status === 'unauthenticated') return true;
    return !!getToken();
  };

  // 加载平台总体统计数据（未登录用户）
  const loadPlatformStats = async () => {
    try {
      
      const response = await fetch('/api/stats/platform', {
        method: 'GET',
        headers: {
          'Content-Type': 'application/json',
        },
        cache: 'no-store'
      });
      
      if (!response.ok) {
        throw new Error(`API错误: ${response.status}`);
      }
      
      const data = await response.json();
      
      // 如果有真实数据，使用真实数据
      if (data && data.totalUsers > 0) {
        const platformStats: UserStats = {
          notes: {
            total: data.totalNotes || 0,
            public: data.publicNotes || 0,
            private: data.privateNotes || 0,
            firstNoteDate: data.firstNoteDate || '',
            lastActivityDate: data.lastActivityDate || new Date().toISOString()
          },
          engagement: {
            likesReceived: data.totalLikes || 0,
            bookmarksReceived: data.totalBookmarks || 0,
            commentsReceived: data.totalComments || 0
          },
          learning: {
            categoriesStudied: data.totalCategories || 0,
            technologiesStudied: data.totalTechnologies || 0,
            totalStudyTime: data.totalStudyTime || 0,
            studyDays: data.totalStudyDays || 0,
            studyDaysTotal: data.totalStudyDays || 0
          },
          achievements: {
            total: 10,
            earned: Math.floor((data.totalUsers || 0) * 0.6) // 平均60%的成就完成率
          },
          recentActivity: data.recentActivity || [],
          monthlyStats: data.monthlyStats || []
        };
        
        setStats(platformStats);
        
        // 设置平台热力图数据
        if (data.heatmapData && Array.isArray(data.heatmapData)) {
          setHeatmapData(data.heatmapData);
        } else {
          setHeatmapData([]);
        }
        
        // 设置平台信息
        const platformProfile = {
          name: '平台总览',
          jobTitle: '',
          company: '',
          bio: `${data.totalUsers || 0} 位学习者正在使用本平台，共创建了 ${data.totalNotes || 0} 篇学习笔记，累计学习 ${Math.floor((data.totalStudyTime || 0) / 3600)} 小时。${data.todayNotes > 0 ? `今日新增 ${data.todayNotes} 篇笔记，` : ''}${data.weeklyActiveUsers > 0 ? `本周 ${data.weeklyActiveUsers} 位用户活跃。` : ''}加入我们，开始你的学习之旅！`,
          location: '全球',
          github: '',
          website: '',
          image: '',
          skills: [],
          socialLinks: {}
        };
        
        setProfileForm(platformProfile);
        form.setFieldsValue(platformProfile);
        
        setHeatmapLoading(false);
        setStatsLoading(false);
        return;
      }
      
      // 如果没有数据，使用示例数据
      throw new Error('暂无平台数据');
      
    } catch (error) {
      console.error('获取平台统计数据失败，使用示例数据:', error);
      generateDemoData();
    }
  };

  // 生成示例数据供未登录用户查看 - 当平台还没有真实数据时使用
  const generateDemoData = () => {
    
    // 生成过去一年的学习热力图数据 - 模拟真实学习模式
    const demoHeatmap: UnifiedHeatmapData[] = [];
    const today = new Date();
    const oneYearAgo = new Date(today.getFullYear() - 1, today.getMonth(), today.getDate());
    
    // 模拟学习习惯：工作日学习多，周末少，有学习周期和间断期
    let studyStreak = 0;
    let breakDays = 0;
    
    for (let d = new Date(oneYearAgo); d <= today; d.setDate(d.getDate() + 1)) {
      const dateStr = calendarKey(d);
      const dayOfWeek = d.getDay();
      const isWeekend = dayOfWeek === 0 || dayOfWeek === 6;
      
      // 模拟学习周期：连续学习后会有休息期
      if (breakDays > 0) {
        breakDays--;
        if (Math.random() > 0.8) breakDays = 0; // 有20%概率提前结束休息
        continue;
      }
      
      // 工作日学习概率80%，周末40%
      const studyProbability = isWeekend ? 0.4 : 0.8;
      
      if (Math.random() < studyProbability) {
        studyStreak++;
        
        // 工作日学习强度更高
        const maxCount = isWeekend ? 8 : 15;
        
        // 模拟学习强度波动
        const intensity = Math.random();
        let count: number;
        if (intensity < 0.3) {
          count = Math.floor(Math.random() * 3) + 1; // 轻度学习 1-3
        } else if (intensity < 0.7) {
          count = Math.floor(Math.random() * 5) + 4; // 中度学习 4-8
        } else {
          count = Math.floor(Math.random() * 7) + 9; // 高强度学习 9-15
        }
        
        count = Math.min(count, maxCount);
        
        let level: 0 | 1 | 2 | 3 | 4 = 0;
        if (count <= 2) level = 1;
        else if (count <= 5) level = 2;
        else if (count <= 10) level = 3;
        else level = 4;
        
        demoHeatmap.push({ date: dateStr, count, level });
        
        // 连续学习7-14天后，有概率进入休息期
        if (studyStreak >= 7 && Math.random() > 0.7) {
          breakDays = Math.floor(Math.random() * 4) + 2; // 休息2-5天
          studyStreak = 0;
        }
      } else {
        studyStreak = 0;
      }
    }
    
    // 计算真实的学习天数
    const totalStudyDays = demoHeatmap.length;
    const totalStudyCount = demoHeatmap.reduce((sum, day) => sum + day.count, 0);
    
    // 生成示例统计数据 - 基于热力图数据计算
    const demoStats: UserStats = {
      notes: {
        total: 87,
        public: 63,
        private: 24,
        firstNoteDate: new Date(today.getFullYear() - 1, 8, 15).toISOString(), // 去年9月开始
        lastActivityDate: new Date(Date.now() - Math.floor(Math.random() * 3) * 24 * 60 * 60 * 1000).toISOString()
      },
      engagement: {
        likesReceived: 234,
        bookmarksReceived: 156,
        commentsReceived: 67
      },
      learning: {
        categoriesStudied: 6,
        technologiesStudied: 15,
        totalStudyTime: Math.floor(totalStudyCount * 25), // 每次学习约25分钟
        studyDays: totalStudyDays,
        studyDaysTotal: totalStudyDays
      },
      achievements: {
        total: 10,
        earned: 6
      },
      recentActivity: [
        {
          id: '1',
          type: 'note',
          title: 'React性能优化',
          content: '创建了新笔记：React性能优化最佳实践 - useMemo和useCallback的使用场景',
          date: new Date(Date.now() - 1 * 24 * 60 * 60 * 1000).toISOString()
        },
        {
          id: '2',
          type: 'note',
          title: 'Next.js服务端渲染',
          content: '创建了新笔记：Next.js 14 App Router完全指南',
          date: new Date(Date.now() - 3 * 24 * 60 * 60 * 1000).toISOString()
        },
        {
          id: '3',
          type: 'study',
          title: '算法练习',
          content: '完成了LeetCode动态规划专题 - 背包问题系列',
          date: new Date(Date.now() - 5 * 24 * 60 * 60 * 1000).toISOString()
        },
        {
          id: '4',
          type: 'note',
          title: 'TypeScript泛型',
          content: '创建了新笔记：TypeScript高级泛型技巧与实战',
          date: new Date(Date.now() - 8 * 24 * 60 * 60 * 1000).toISOString()
        },
        {
          id: '5',
          type: 'study',
          title: '数据库优化',
          content: '学习了MongoDB索引优化和查询性能调优',
          date: new Date(Date.now() - 12 * 24 * 60 * 60 * 1000).toISOString()
        },
        {
          id: '6',
          type: 'note',
          title: 'Tailwind CSS',
          content: '创建了新笔记：Tailwind CSS响应式设计实践',
          date: new Date(Date.now() - 15 * 24 * 60 * 60 * 1000).toISOString()
        },
        {
          id: '7',
          type: 'study',
          title: '系统设计',
          content: '完成了分布式系统设计课程 - CAP理论与一致性',
          date: new Date(Date.now() - 20 * 24 * 60 * 60 * 1000).toISOString()
        }
      ],
      monthlyStats: [
        { month: '2025-12', notes: 15, studyTime: 1680 },
        { month: '2026-01', notes: 18, studyTime: 2040 },
        { month: '2026-02', notes: 21, studyTime: 2280 },
        { month: '2026-03', notes: 12, studyTime: 1560 }
      ]
    };
    
    setHeatmapData(demoHeatmap);
    setStats(demoStats);
    setHeatmapLoading(false);
    setStatsLoading(false);
    
    // 设置示例用户资料 - 说明这是示例数据
    const demoProfile = {
      name: '功能演示',
      jobTitle: '',
      company: '',
      bio: '这是示例数据，用于展示平台的学习追踪和数据可视化功能。注册登录后，您可以记录自己的学习历程，查看个性化的学习统计和热力图。',
      location: '示例数据',
      github: '',
      website: '',
      image: '',
      skills: [],
      socialLinks: {}
    };
    
    setProfileForm(demoProfile);
    form.setFieldsValue(demoProfile);
  };

  // 初始加载数据
  useEffect(() => {
    
    if (status === 'unauthenticated') {
      // 未登录用户显示平台总体数据
      setIsGuest(true);
      loadPlatformStats();
      return;
    }
    
    if (status === 'authenticated') {
      setIsGuest(false);
      // 先检查会话状态
      checkSession().then(isAuthenticated => {
        if (isAuthenticated) {
          refreshData();
        } else {
          // 会话无效，尝试重新登录
          router.push(authHref());
        }
      });
    }
  }, [status, router]);
  
  // 每次页面获得焦点时刷新数据
  useEffect(() => {
    // 只有已登录用户才监听焦点事件
    if (typeof window !== 'undefined' && status === 'authenticated' && !isGuest) {
      const handleFocus = () => {
        refreshData();
      };
      
      window.addEventListener('focus', handleFocus);
      return () => {
        window.removeEventListener('focus', handleFocus);
      };
    }
  }, [status, isGuest]);
  
  // 同步笔记数量


  const loadUserProfile = async () => {
    try {
      const timestamp = new Date().getTime();
      const res = await fetch(`/api/user/profile?t=${timestamp}`, {
        method: 'GET',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'include',
        cache: 'no-store',
      });
      const profileData = await readProfileResponse<ProfileFormData & { avatar?: string }>(res);
        
        const formData = {
          name: profileData.name || session?.user?.name || '',
          jobTitle: profileData.jobTitle || '',
          company: profileData.company || '',
          bio: profileData.bio || '',
          location: profileData.location || '',
          github: profileData.github || '',
          website: profileData.website || '',
          image: profileData.image ?? profileData.avatar ?? session?.user?.image ?? '',
          skills: profileData.skills || [],
          username: profileData.username || session?.user?.username || '',
          vip: profileData.vip || false,
          vipLevel: profileData.vipLevel || 0,
          vipExpireTime: profileData.vipExpireTime || null,
          socialLinks: profileData.socialLinks || {}
        };
        
        if (!editingRef.current) {
          setProfileForm(formData);
          form.setFieldsValue(formData);
        }
        return profileData;
      } catch (fetchError) {
        throw fetchError;
      }
    };

    const loadUserStats = async () => {
      try {
        const res = await fetch('/api/user/stats', {
          method: 'GET',
          headers: { 'Content-Type': 'application/json' },
          credentials: 'include',
          cache: 'no-store',
        });
        const statsData = await readProfileResponse<UserStats & {
          totalStudyTime?: number;
          achievementList?: Array<Omit<AchievementType, 'unlockedAt'> & { unlockedAt?: string }>;
          achievements: UserStats['achievements'] & {
            list?: Array<Omit<AchievementType, 'unlockedAt'> & { unlockedAt?: string }>;
          };
        }>(res);
        // 补充真实学习时间
        try {
          const sr = await fetch('/api/study/stats', { headers: { 'Content-Type': 'application/json' } });
          const sj = await sr.json();
          if (sj.success && sj.data) statsData.totalStudyTime = sj.data.totalStudyTime ?? statsData.learning?.totalStudyTime ?? statsData.totalStudyTime ?? 0;
        } catch {}
        if (!statsData.learning) statsData.learning = { categoriesStudied: 0, technologiesStudied: 0, totalStudyTime: 0, studyDays: 0, studyDaysTotal: 0 };
        statsData.learning.totalStudyTime = statsData.totalStudyTime ?? statsData.learning.totalStudyTime ?? 0;
        setStats(statsData);
        // 从 stats 响应中提取成就列表（后端已返回 achievementList）
        const rawList = statsData?.achievementList || statsData?.achievements?.list;
        if (rawList && Array.isArray(rawList)) {
          setAchievements(rawList.map(a => ({
            id: String(a.id),
            name: a.name || '',
            description: a.description || '',
            icon: a.icon || '🏆',
            category: a.category || 'learning',
            unlocked: !!a.unlocked,
            unlockedAt: a.unlockedAt ? new Date(a.unlockedAt) : undefined,
            progress: a.progress ?? (a.unlocked ? (a.maxProgress ?? 1) : 0),
            maxProgress: a.maxProgress || 1,
          })));
        } else {
          setAchievements([]);
        }
        return statsData;
      } finally {
        setStatsLoading(false);
      }
    };

    const loadHeatmapData = async () => {
    try {
      const response = await fetch('/api/user/learning-stats', {
        method: 'GET',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'include',
        cache: 'no-store'
      });
      
      const data = await readProfileResponse<{ heatmapData?: UnifiedHeatmapData[] }>(response);
      const hd = data.heatmapData;
      if (Array.isArray(hd)) {
        setHeatmapData(hd);
        return hd;
      } else {
        setHeatmapData([]);
        return [];
      }
    } finally {
      setHeatmapLoading(false);
    }
  };

  // 从数据库加载真实成就数据

  const handleFormSubmit = async (values: ProfileFormData) => {
    if (uploading || saving || !session?.user) return;
    const token = getToken();
    if (!matchesSession(session.user.id, token)) return;
    setSaving(true);
    try {
      // 处理技能标签 - 确保是数组格式
      const submitData = {
        ...values,
        image: profileForm.image,
        skills: Array.isArray(values.skills) ? values.skills : []
      };
      
      const response = await fetch('/api/user/profile', {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(submitData),
        credentials: 'include',
        cache: 'no-store'
      });

      const updatedProfile = await readProfileResponse<{ user?: Partial<ProfileFormData>; token?: string }>(response);

      if (!matchesSession(session.user.id, token)) return;
      if (updatedProfile.token) {
        setToken(updatedProfile.token);
      }

      // 立即更新本地状态
      setProfileForm(submitData);
      form.setFieldsValue(submitData);
      
      // 更新本地缓存的用户状态
      update({
        name: updatedProfile.user?.name || submitData.name,
        image: updatedProfile.user?.image || submitData.image,
        username: updatedProfile.user?.username || submitData.username,
      });

      // 刷新全局用户状态
      await refreshUser();
      
      // 当前表单已经保存；避免刷新覆盖随后输入的内容。

      message.success('个人资料更新成功');
      setEditMode(false);
    } catch (error) {
      message.error(error instanceof Error ? error.message : '更新失败，请重试');
    } finally {
      setSaving(false);
    }
  };

  const handleAvatarUpload = async (event: React.ChangeEvent<HTMLInputElement>) => {
    const input = event.currentTarget;
    const file = input.files?.[0];
    input.value = ''; // 允许失败后重新选择同一张图片
    if (!file || uploading || saving) return;
    if (!file.type.startsWith('image/')) {
      message.error('请上传图片文件');
      return;
    }
    if (file.size > 5 * 1024 * 1024) {
      message.error('图片大小不能超过5MB');
      return;
    }
    if (!session?.user) return;
    const token = getToken();
    const current = () => matchesSession(session.user.id, token);
    if (!current()) return;
    setUploading(true);
    try {
      const image = await saveProfileAvatar(await compressAvatar(file), async (input, init) => {
        if (!current()) throw new DOMException('登录状态已变更', 'AbortError');
        return fetch(input, init);
      });
      if (!current()) return;
      // 头像独立保存，保留表单中未提交的文字和技能。
      setProfileForm(previous => ({ ...previous, image }));
      form.setFieldValue('image', image);
      updateUser({ image });
      update({ image });
      message.success('头像上传成功');
    } catch (error) {
      message.error(error instanceof Error ? error.message : '头像上传失败，请重试');
    } finally {
      setUploading(false);
    }
  };

  const handleSignOut = async () => {
    try {
      message.loading('正在退出登录...', 1);
      
      // 使用 JWT 认证方式退出：清除 localStorage 中的 token
      signOut({ redirect: false });
      
      // 4. 强制刷新页面，完全重新加载
      message.success('已成功退出登录', 1);
      
      // 添加延迟确保消息显示
      setTimeout(() => {
        // 使用window.location而不是router，确保完全刷新
        window.location.href = authHref('/auth/login', { logout: String(Date.now()) });
      }, 1000);
    } catch (error) {
      console.error('退出失败', error);
      message.error('退出登录失败', 1);
      
      // 出错时仍然尝试强制刷新
      setTimeout(() => {
        window.location.href = authHref('/auth/login', { error: 'logout', time: String(Date.now()) });
      }, 1000);
    }
  };

  const getSafeStudyMinutes = (minutes?: number) => {
    if (!minutes || minutes <= 0) return 0;
    return minutes > 86400 ? Math.round(minutes / 60) : Math.round(minutes);
  };

  const formatStudyTime = (minutes: number) => {
    const safeMinutes = getSafeStudyMinutes(minutes);
    if (safeMinutes <= 0) return '0分钟';
    if (safeMinutes < 60) return `${safeMinutes}分钟`;
    
    const hours = Math.floor(safeMinutes / 60);
    const remainingMinutes = safeMinutes % 60;
    
    if (remainingMinutes === 0) {
      return `${hours}小时`;
    }
    return `${hours}小时${remainingMinutes}分`;
  };

  const achievementSummary = getAchievementSummary(achievements, stats?.achievements);

  if (status === 'loading' || (statsLoading && !isGuest)) {
    return (
      <div className={`${styles.page} min-h-[calc(100vh-70px)] bg-transparent pt-5 sm:pt-6`}>
        <div className={styles.shell}>
          <div className="space-y-5 animate-pulse">
            <div className="h-64 rounded-3xl bg-slate-200/80 dark:bg-[#151921] border border-line-subtle" />
            <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
              {[0, 1, 2, 3].map((i) => (
                <div key={i} className="h-32 rounded-2xl bg-slate-200/75 dark:bg-[#151921] border border-line-subtle" />
              ))}
            </div>
            <div className="grid grid-cols-1 xl:grid-cols-12 gap-5">
              <div className="xl:col-span-5 h-80 rounded-2xl bg-slate-200/75 dark:bg-[#151921] border border-line-subtle" />
              <div className="xl:col-span-7 h-80 rounded-2xl bg-slate-200/75 dark:bg-[#151921] border border-line-subtle" />
            </div>
          </div>
        </div>
      </div>
    );
  }


  return (
    <div className={`${styles.page} min-h-[calc(100vh-70px)] bg-transparent pt-5 sm:pt-6 flex flex-col`}>
      <div className="flex-1 w-full">
      <div className={styles.shell}>
      {/* 未登录演示态引导条（素笺磨砂质地 + 完整登录/注册/VIP直达，顶部呼吸留白充足） */}
      {isGuest && (
        <div className={`${styles.revealItem} mb-5 rounded-2xl border border-line-subtle dark:border-[#D4AD72]/30 bg-white/88 dark:bg-[#151921]/92 backdrop-blur-md shadow-sm px-4 sm:px-5 py-3.5 flex flex-wrap items-center justify-between gap-3`}>
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-10 h-10 rounded-xl bg-[#1B3B6F]/10 dark:bg-[#D4AD72]/15 text-[#1B3B6F] dark:text-[#D4AD72] flex items-center justify-center shrink-0">
              <BarChart3 className="w-5 h-5" />
            </div>
            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-2">
                <p className="font-bold text-sm text-content-primary mb-0">
                  {(stats?.notes?.total || 0) > 0 ? '平台数据总览（访客预览）' : '禾硙学习驾驶舱 · 功能演示'}
                </p>
                <span className="px-2 py-0.5 rounded-full text-[11px] font-mono bg-[#D4AD72]/15 text-[#9A7234] dark:text-[#E8CA96] border border-[#D4AD72]/35">
                  演示数据预览
                </span>
              </div>
              <p className="text-xs text-content-secondary mt-0.5 mb-0">
                {(stats?.notes?.total || 0) > 0
                  ? '展示全站脱敏学习数据汇总 · 登录后自动切换为您的专属学习热力图、笔记与成就档案'
                  : '当前为示例学习指标 · 注册登录后实时追踪编码时长、热力图、成就勋章与 VIP 权益容量'}
              </p>
            </div>
          </div>
          <div className="flex flex-wrap items-center gap-2 shrink-0">
            <Link
              href="/vip"
              className="px-3.5 py-2 rounded-xl border border-line-subtle bg-surface-muted/80 hover:border-[#D4AD72]/55 text-xs font-semibold text-content-primary inline-flex items-center gap-1.5 transition-[border-color,transform] duration-150 active:scale-[0.97]"
            >
              <Crown className="w-3.5 h-3.5 text-[#D4AD72]" />
              <span>了解三阶会员权益</span>
            </Link>
            <button
              type="button"
              onClick={() => router.push(authHref('/auth/register'))}
              className="px-4 py-2 rounded-xl border border-line-subtle bg-white dark:bg-white/10 hover:bg-surface-muted text-xs font-semibold text-content-primary transition-[background-color,transform] duration-150 active:scale-[0.97]"
            >
              免费注册
            </button>
            <button
              type="button"
              onClick={() => router.push(authHref())}
              className="px-5 py-2 rounded-xl font-semibold text-xs text-white bg-[#1B3B6F] hover:bg-[#234987] border border-[#D4AD72]/40 shadow-sm transition-[background-color,transform] duration-150 active:scale-[0.97]"
            >
              立即登录
            </button>
          </div>
        </div>
      )}

        {/* 主要个人信息卡片 - 深墨青 Bento 主驾驶舱 */}
        <section
          className={`${styles.hero} ${styles.revealItem} mb-6 rounded-3xl p-6 sm:p-8`}
          style={{
            background: 'linear-gradient(135deg, #0D1B30 0%, #16315D 58%, #1B3B6F 100%)',
            color: 'white'
          }}
        >
          <div className="relative">
            <div className="relative z-10 flex flex-col lg:flex-row items-center lg:items-center justify-between gap-8">
              <div className={`${styles.identity} flex-1 min-w-0 w-full`}>
              {/* 头像区域 */}
              <div className={styles.avatar}>
                <div className="relative inline-block">
                  <div className="w-28 h-28 sm:w-32 sm:h-32 mx-auto mb-4 rounded-full border-[3px] border-[#D4AD72]/75 ring-4 ring-white/10 shadow-2xl overflow-hidden bg-[#0F1D33]/60">
                    <Avatar
                      size={120}
                      style={{ backgroundColor: 'transparent' }}
                      src={profileForm.image || session?.user?.image || ''}
                      icon={<UserOutlined />}
                      className="w-full h-full"
                    />
                  </div>
                  {editMode && !isGuest && (
                    <div className="absolute bottom-1 right-1">
                      <input
                        ref={fileInputRef}
                        type="file"
                        accept="image/*"
                        className="sr-only"
                        onChange={handleAvatarUpload}
                      />
                      <Button
                        type="primary"
                        shape="circle"
                        size="large"
                        icon={<EditOutlined />}
                        loading={uploading}
                        disabled={saving}
                        className="shadow-lg bg-[#D4AD72] text-[#0F1D33] border-2 border-[#0F1D33] hover:opacity-90"
                        onClick={() => fileInputRef.current?.click()}
                      />
                    </div>
                  )}
                </div>
              </div>
              
              {/* 用户信息 */}
              <div className={styles.details}>
                <div className="flex items-center justify-center lg:justify-start gap-3 mb-1.5 flex-wrap">
                  <Title level={1} className="mb-0" style={{ color: '#F7F4EE', margin: 0, fontSize: '2.25rem' }}>
                    {profileForm.name || session?.user?.name || '未设置用户名'}
                  </Title>
                  {isGuest && (stats?.notes?.total || 0) > 0 && (
                    <span className="px-2.5 py-0.5 bg-white/12 border border-white/20 text-[#F2EDE4] rounded-full text-xs font-semibold backdrop-blur-xs">
                      平台数据
                    </span>
                  )}
                  {isGuest && (stats?.notes?.total || 0) === 0 && (
                    <span className="px-2.5 py-0.5 bg-[#D4AD72]/20 border border-[#D4AD72]/45 text-[#F6DFAF] rounded-full text-xs font-semibold">
                      演示数据
                    </span>
                  )}
                </div>

                {/* 登录账户展示 */}
                {profileForm.username && (
                  <div className="text-[#D4AD72] font-mono text-sm opacity-95 mb-2.5 flex items-center justify-center lg:justify-start gap-0.5 font-semibold">
                    <span>@</span>
                    <span>{profileForm.username}</span>
                  </div>
                )}

                {/* VIP 会员徽章 & 直达会员中心入口 */}
                <div className="flex flex-wrap items-center justify-center lg:justify-start gap-2 mb-3">
                  {effectiveVipLevel > 0 ? (
                    <>
                      <Link
                        href="/vip"
                        className="inline-flex items-center gap-1.5 px-3.5 py-1 rounded-full bg-gradient-to-r from-[#B88E52] via-[#D4AD72] to-[#E8CA96] text-[#0F1D33] text-xs font-bold shadow-md hover:opacity-95 transition-[opacity,transform] duration-150 active:scale-[0.97]"
                      >
                        <Crown className="w-3.5 h-3.5" />
                        <span>{getVipTierLabel(effectiveVipLevel)}</span>
                      </Link>
                      <span className="text-xs text-slate-300/85 font-mono">
                        {effectiveVipLevel === 3
                          ? '永久有效'
                          : profileForm.vipExpireTime
                          ? `有效至 ${new Date(profileForm.vipExpireTime).toLocaleDateString('zh-CN')}`
                          : '权益生效中'}
                      </span>
                    </>
                  ) : (
                    !isGuest && (
                      <Link
                        href="/vip"
                        className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-white/10 hover:bg-[#D4AD72]/20 border border-[#D4AD72]/40 text-[#F6DFAF] text-xs font-semibold transition-[background-color,transform] duration-150 active:scale-[0.97]"
                      >
                        <Sparkles className="w-3.5 h-3.5 text-[#D4AD72]" />
                        <span>免费学员 · 升级解锁个人 PDF 导入与深度 AI</span>
                      </Link>
                    )
                  )}
                </div>
                
                {/* 职位和公司 */}
                {(profileForm.jobTitle || profileForm.company) && (
                  <Text className="block mb-1.5 text-base opacity-90" style={{ color: '#E8EDF5' }}>
                    {profileForm.jobTitle && <span>{profileForm.jobTitle}</span>}
                    {profileForm.jobTitle && profileForm.company && <span> @ </span>}
                    {profileForm.company && <span>{profileForm.company}</span>}
                  </Text>
                )}
                
                {!isGuest && session?.user?.email && (
                  <Text className="block mb-3 text-sm opacity-75 font-mono" style={{ color: '#CBD5E1' }}>
                    {session.user.email}
                  </Text>
                )}
                
                {profileForm.bio && (
                  <Paragraph className="mb-5 text-sm sm:text-[15px] max-w-2xl leading-relaxed" style={{ color: 'rgba(236, 241, 248, 0.86)' }}>
                    {profileForm.bio}
                  </Paragraph>
                )}

                {/* 个人信息标签 */}
                <div className="flex flex-wrap justify-center lg:justify-start gap-2 mb-5">
                  {profileForm.location && (
                    <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs sm:text-sm bg-white/10 text-[#F2EDE4] border border-white/20">
                      <MapPin className="w-3.5 h-3.5 text-[#D4AD72]" />
                      <span>{profileForm.location}</span>
                    </span>
                  )}
                  {profileForm.github && (
                    <button
                      type="button"
                      onClick={() => window.open(`https://github.com/${profileForm.github}`, '_blank')}
                      className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs sm:text-sm bg-white/10 hover:bg-white/20 text-[#F2EDE4] border border-white/20 transition-[background-color,transform] duration-150 active:scale-[0.97]"
                    >
                      <GithubOutlined />
                      <span>{profileForm.github}</span>
                    </button>
                  )}
                  {profileForm.website && (
                    <button
                      type="button"
                      onClick={() => window.open(profileForm.website, '_blank')}
                      className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs sm:text-sm bg-white/10 hover:bg-white/20 text-[#F2EDE4] border border-white/20 transition-[background-color,transform] duration-150 active:scale-[0.97]"
                    >
                      <GlobalOutlined />
                      <span>个人网站</span>
                    </button>
                  )}
                </div>
                
                {/* 技能标签 */}
                {profileForm.skills && profileForm.skills.length > 0 && (
                  <div className="flex flex-wrap justify-center lg:justify-start gap-1.5 mb-5">
                    {profileForm.skills.map((skill: string, index: number) => (
                      <span
                        key={index}
                        className="inline-flex items-center px-3 py-1 rounded-full text-xs font-medium bg-white/10 border border-[#D4AD72]/30 text-[#F7F4EE] backdrop-blur-xs hover:bg-white/18 transition-colors"
                      >
                        {skill}
                      </span>
                    ))}
                  </div>
                )}

                {/* 操作按钮 */}
                {!isGuest && (
                  <div className="flex flex-wrap items-center gap-2.5">
                    <button
                      type="button"
                      disabled={saving || uploading || refreshing}
                      onClick={() => {
                        if (editMode) form.setFieldsValue(profileForm);
                        setEditMode(!editMode);
                      }}
                      className={`inline-flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs sm:text-sm font-semibold border transition-[background-color,transform] duration-150 active:scale-[0.97] ${
                        editMode
                          ? 'bg-[#D4AD72] text-[#0F1D33] border-[#D4AD72]'
                          : 'bg-white/14 hover:bg-white/20 text-white border-white/25'
                      }`}
                    >
                      <Edit3 className="w-3.5 h-3.5" />
                      <span>{editMode ? '收起编辑' : '编辑资料'}</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => refreshData(true)}
                      disabled={editMode || saving || uploading || refreshing}
                      className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs sm:text-sm font-semibold bg-[#D4AD72]/18 hover:bg-[#D4AD72]/28 text-[#F6DFAF] border border-[#D4AD72]/35 transition-[background-color,transform] duration-150 active:scale-[0.97]"
                    >
                      <RefreshCw className={`w-3.5 h-3.5 ${refreshing ? 'animate-spin' : ''}`} />
                      <span>刷新数据</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => void handleExportData()}
                      className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs sm:text-sm font-semibold bg-white/10 hover:bg-white/18 text-[#F7F4EE] border border-white/20 transition-[background-color,transform] duration-150 active:scale-[0.97]"
                    >
                      <Download className="w-3.5 h-3.5 text-[#D4AD72]" />
                      <span>{exportProgress ? '取消导出 · ' + exportProgress : '导出学习档案 JSON'}</span>
                    </button>
                    <button
                      type="button"
                      onClick={handleSignOut}
                      className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs sm:text-sm font-semibold bg-rose-500/18 hover:bg-rose-500/28 text-rose-200 border border-rose-500/35 transition-[background-color,transform] duration-150 active:scale-[0.97]"
                    >
                      <LogOut className="w-3.5 h-3.5" />
                      <span>退出登录</span>
                    </button>
                  </div>
                )}
              </div>
            </div>

            {/* 右侧：禾硙灵宠伴学互动舞台 */}
            <div className="hidden lg:flex flex-col items-center justify-center flex-shrink-0 self-center my-auto">
              <div className="relative flex flex-col items-center justify-center bg-white/[0.08] backdrop-blur-md pt-9 pb-3 px-5 rounded-3xl border border-white/[0.18] shadow-[0_14px_38px_rgba(6,13,26,0.34)] hover:border-[#D4AD72]/45 transition-[border-color] duration-200 select-none">
                <div className="absolute top-3 left-4 flex items-center gap-1.5 text-[11px] font-mono text-[#F2EDE4]/85">
                  <ShieldCheck className="w-3.5 h-3.5 text-emerald-400" />
                  <span>禾硙伴学守卫中</span>
                </div>
                <div className="absolute top-3 right-4 text-[11px] text-[#D4AD72] font-medium">
                  眼神跟随
                </div>
                <div className="mt-2">
                  <EyePet 
                    customBubble={saving ? '正在保存你的新资料喵~' : editMode ? '正在用心编辑个人名片喵~' : undefined}
                  />
                </div>
              </div>
            </div>
          </div>
          </div>
        </section>

        {/* 编辑资料嵌入式面板 */}
        {editMode && !isGuest && (
          <section className={`${styles.revealItem} mb-6 rounded-2xl bg-white/88 dark:bg-[#151921]/92 backdrop-blur-md border border-line-subtle shadow-sm overflow-hidden`}>
            <div className="px-6 py-4 border-b border-line-subtle flex items-center justify-between">
              <div className="flex items-center gap-2 text-base font-bold text-content-primary">
                <Edit3 className="w-4 h-4 text-[#1B3B6F] dark:text-[#D4AD72]" />
                <span>编辑个人资料</span>
              </div>
              <span className="text-xs text-content-muted">
                修改后即时同步全站个人名片
              </span>
            </div>
            <div className="p-6">
            <Form
              form={form}
              layout="vertical"
              onFinish={handleFormSubmit}
              initialValues={profileForm}
              className="max-w-3xl mx-auto"
            >
              <Form.Item
                label={<span className="text-sm font-semibold">登录账号 (5~16位字母、数字或下划线)</span>}
                name="username"
                rules={[
                  { required: true, message: '请输入登录账号' },
                  { pattern: /^[a-zA-Z0-9_]{5,16}$/, message: '登录账号需为 5~16 位字母、数字或下划线' }
                ]}
              >
                <Input 
                  placeholder="请输入 5~16 位登录账号" 
                  maxLength={16}
                  size="large"
                  className="rounded-xl font-sans"
                />
              </Form.Item>

              <Form.Item
                label={<span className="text-sm font-semibold">显示名称</span>}
                name="name"
                rules={[{ required: true, message: '请输入显示名称' }]}
              >
                <Input 
                  placeholder="请输入您的显示名称" 
                  size="large"
                  className="rounded-xl"
                />
              </Form.Item>

              <Row gutter={16}>
                <Col xs={24} sm={12}>
                  <Form.Item label={<span className="text-sm font-semibold">职位</span>} name="jobTitle">
                    <Input 
                      placeholder="如：全栈工程师" 
                      size="large"
                      className="rounded-xl"
                    />
                  </Form.Item>
                </Col>
                <Col xs={24} sm={12}>
                  <Form.Item label={<span className="text-sm font-semibold">公司/学校</span>} name="company">
                    <Input 
                      placeholder="如：某某科技公司" 
                      size="large"
                      className="rounded-xl"
                    />
                  </Form.Item>
                </Col>
              </Row>

              <Form.Item label={<span className="text-sm font-semibold">个人简介</span>} name="bio">
                <Input.TextArea 
                  rows={4} 
                  placeholder="介绍一下自己..." 
                  maxLength={500}
                  showCount
                  className="rounded-xl"
                />
              </Form.Item>

              <Row gutter={16}>
                <Col xs={24} sm={12}>
                  <Form.Item label={<span className="text-sm font-semibold">所在地</span>} name="location">
                    <Input 
                      prefix={<EnvironmentOutlined className="text-gray-400" />}
                      placeholder="如：中国 安徽省 合肥市" 
                      size="large"
                      className="rounded-xl"
                    />
                  </Form.Item>
                </Col>
                <Col xs={24} sm={12}>
                  <Form.Item label={<span className="text-sm font-semibold">GitHub</span>} name="github">
                    <Input 
                      prefix={<GithubOutlined className="text-gray-400" />}
                      placeholder="GitHub用户名" 
                      size="large"
                      className="rounded-xl"
                    />
                  </Form.Item>
                </Col>
              </Row>

              <Form.Item label={<span className="text-sm font-semibold">个人网站</span>} name="website">
                <Input 
                  prefix={<GlobalOutlined className="text-gray-400" />}
                  placeholder="https://yourwebsite.com" 
                  size="large"
                  className="rounded-xl"
                />
              </Form.Item>

              <Form.Item 
                label={<span className="text-sm font-semibold">技能标签</span>} 
                name="skills"
              >
                <Select
                  mode="tags"
                  size="large"
                  placeholder="输入技能后按回车添加，如：Python、React、Node.js"
                  className="rounded-xl"
                  tokenSeparators={[',']}
                />
              </Form.Item>

              <Form.Item className="mb-0 text-right">
                <Space size="middle">
                  <Button 
                    disabled={saving || uploading}
                    onClick={() => { form.setFieldsValue(profileForm); setEditMode(false); }}
                    size="large"
                    className="rounded-xl px-6 py-2 h-auto"
                  >
                    取消
                  </Button>
                  <Button 
                    type="primary" 
                    htmlType="submit" 
                    loading={saving}
                    disabled={uploading}
                    size="large"
                    style={{ backgroundColor: '#1B3B6F' }}
                    className="border-0 rounded-xl px-7 py-2 h-auto font-semibold"
                  >
                    保存更改
                  </Button>
                </Space>
              </Form.Item>
            </Form>
            </div>
          </section>
        )}

        {/* 主体 Bento 数据与洞察工作台 */}
        <div className={styles.panels}>
            {/* 4 张高信息密度 KPI 指标卡 */}
            {!statsLoading && stats && (
              <div className={`${styles.metrics} ${styles.revealItem} grid grid-cols-2 lg:grid-cols-4 gap-4`} style={{ animationDelay: '40ms' }}>
                <div
                  className={`rounded-2xl bg-white/88 dark:bg-[#151921]/92 backdrop-blur-md border border-line-subtle p-5 shadow-sm transition-[border-color,transform,box-shadow] duration-150 ${!isGuest ? 'cursor-pointer hover:border-[#D4AD72]/55 hover:-translate-y-0.5 active:scale-[0.98]' : ''}`}
                  onClick={() => !isGuest && router.push('/notes')}
                >
                  <div className="flex items-start justify-between gap-2 mb-3">
                    <span className="text-xs font-medium text-content-muted">笔记总数</span>
                    <span className="w-8 h-8 rounded-xl bg-[#1B3B6F]/10 dark:bg-sky-500/15 text-[#1B3B6F] dark:text-sky-300 flex items-center justify-center">
                      <BookOpen className="w-4 h-4" />
                    </span>
                  </div>
                  <div className="text-3xl font-bold text-content-primary font-mono tabular-nums mb-2">
                    {stats?.notes?.total || 0}
                  </div>
                  <div className="flex items-center justify-between text-xs text-content-muted tabular-nums">
                    <span>公开 {stats?.notes?.public || 0} · 私密 {stats?.notes?.private || 0}</span>
                    {!isGuest && <ArrowUpRight className="w-3.5 h-3.5 opacity-60" />}
                  </div>
                </div>

                <div
                  className={`rounded-2xl bg-white/88 dark:bg-[#151921]/92 backdrop-blur-md border border-line-subtle p-5 shadow-sm transition-[border-color,transform,box-shadow] duration-150 ${!isGuest ? 'cursor-pointer hover:border-[#D4AD72]/55 hover:-translate-y-0.5 active:scale-[0.98]' : ''}`}
                  onClick={() => !isGuest && router.push('/study')}
                >
                  <div className="flex items-start justify-between gap-2 mb-3">
                    <span className="text-xs font-medium text-content-muted">学习天数</span>
                    <span className="w-8 h-8 rounded-xl bg-emerald-500/10 dark:bg-emerald-500/15 text-emerald-600 dark:text-emerald-300 flex items-center justify-center">
                      <Calendar className="w-4 h-4" />
                    </span>
                  </div>
                  <div className="text-3xl font-bold text-emerald-600 dark:text-emerald-300 font-mono tabular-nums mb-2">
                    {stats?.learning?.studyDaysTotal || 0}
                  </div>
                  <div className="flex items-center justify-between text-xs text-content-muted tabular-nums">
                    <span>累计学习 {formatStudyTime(stats?.learning?.totalStudyTime || 0)}</span>
                    {!isGuest && <ArrowUpRight className="w-3.5 h-3.5 opacity-60" />}
                  </div>
                </div>

                <div
                  className={`rounded-2xl bg-white/88 dark:bg-[#151921]/92 backdrop-blur-md border border-line-subtle p-5 shadow-sm transition-[border-color,transform,box-shadow] duration-150 ${!isGuest ? 'cursor-pointer hover:border-[#D4AD72]/55 hover:-translate-y-0.5 active:scale-[0.98]' : ''}`}
                  onClick={() => !isGuest && router.push('/profile/bookmarks?tab=received')}
                >
                  <div className="flex items-start justify-between gap-2 mb-3">
                    <span className="text-xs font-medium text-content-muted">获得点赞</span>
                    <span className="w-8 h-8 rounded-xl bg-rose-500/10 dark:bg-rose-500/15 text-rose-500 dark:text-rose-300 flex items-center justify-center">
                      <Heart className="w-4 h-4" />
                    </span>
                  </div>
                  <div className="text-3xl font-bold text-rose-600 dark:text-rose-300 font-mono tabular-nums mb-2">
                    {stats?.engagement?.likesReceived || 0}
                  </div>
                  <div className="flex items-center justify-between text-xs text-content-muted tabular-nums">
                    <span>收到评论 {stats?.engagement?.commentsReceived || 0} 条</span>
                    {!isGuest && <ArrowUpRight className="w-3.5 h-3.5 opacity-60" />}
                  </div>
                </div>

                <div
                  className={`rounded-2xl bg-white/88 dark:bg-[#151921]/92 backdrop-blur-md border border-line-subtle p-5 shadow-sm transition-[border-color,transform,box-shadow] duration-150 ${!isGuest ? 'cursor-pointer hover:border-[#D4AD72]/55 hover:-translate-y-0.5 active:scale-[0.98]' : ''}`}
                  onClick={() => !isGuest && router.push('/study')}
                >
                  <div className="flex items-start justify-between gap-2 mb-3">
                    <span className="text-xs font-medium text-content-muted">技术栈</span>
                    <span className="w-8 h-8 rounded-xl bg-[#D4AD72]/15 text-[#9A7234] dark:text-[#E8CA96] flex items-center justify-center">
                      <Flame className="w-4 h-4" />
                    </span>
                  </div>
                  <div className="text-3xl font-bold text-[#9A7234] dark:text-[#E8CA96] font-mono tabular-nums mb-2">
                    {stats?.learning?.technologiesStudied || 0}
                  </div>
                  <div className="flex items-center justify-between text-xs text-content-muted tabular-nums">
                    <span>覆盖 {stats?.learning?.categoriesStudied || 0} 大知识领域</span>
                    {!isGuest && <ArrowUpRight className="w-3.5 h-3.5 opacity-60" />}
                  </div>
                </div>
              </div>
            )}

            {/* 学习进度 */}
            {!statsLoading && stats && (
              <section
                className={`${styles.learning} ${styles.revealItem} rounded-2xl bg-white/88 dark:bg-[#151921]/92 backdrop-blur-md border border-line-subtle shadow-sm overflow-hidden`}
                style={{ animationDelay: '80ms' }}
              >
                <div className="px-6 py-4 border-b border-line-subtle flex items-center text-base font-bold text-content-primary">
                  <BarChart3 className="w-4 h-4 mr-2.5 text-[#1B3B6F] dark:text-[#D4AD72]" />
                  <span>学习进度</span>
                </div>
                <div className="p-5 sm:p-6">
                <Row gutter={[14, 14]}>
                  <Col xs={12} sm={12}>
                    <div className="text-center p-3.5 bg-surface-muted/75 dark:bg-white/[0.03] border border-line-subtle rounded-2xl">
                      <Progress
                        type="circle"
                        percent={Math.min(100, ((stats?.notes?.public || 0) / Math.max(1, stats?.notes?.total || 1)) * 100)}
                        format={() => `${stats?.notes?.public || 0}/${stats?.notes?.total || 0}`}
                        strokeColor={{
                          '0%': '#059669',
                          '100%': '#10B981',
                        }}
                        strokeWidth={7}
                        size={96}
                      />
                      <p className="mt-2.5 text-sm font-semibold text-content-primary mb-0">公开笔记</p>
                    </div>
                  </Col>
                  <Col xs={12} sm={12}>
                    <div className="text-center p-3.5 bg-surface-muted/75 dark:bg-white/[0.03] border border-line-subtle rounded-2xl">
                      <Progress
                        type="circle"
                        percent={Math.min(100, (stats?.learning?.categoriesStudied || 0) * 10)}
                        format={() => `${stats?.learning?.categoriesStudied || 0}`}
                        strokeColor={{
                          '0%': '#1B3B6F',
                          '100%': '#D4AD72',
                        }}
                        strokeWidth={7}
                        size={96}
                      />
                      <p className="mt-2.5 text-sm font-semibold text-content-primary mb-0">学习领域</p>
                    </div>
                  </Col>
                </Row>

                <Divider style={{ margin: '14px 0' }} />

                <Row gutter={[12, 12]}>
                  {/* 左侧长方形卡片：总学习时间 */}
                  <Col xs={24} sm={12}>
                    <div 
                      className="group relative p-3.5 bg-surface-muted/75 dark:bg-white/[0.03] rounded-2xl flex items-center gap-3 cursor-pointer border border-line-subtle hover:border-[#D4AD72]/50 transition-[border-color,transform] duration-150 active:scale-[0.98] select-none h-full"
                      onClick={handleToggleStudyTime}
                      title="点击切换显示格式（小时/纯分钟）"
                    >
                      <div className="w-9 h-9 rounded-xl bg-[#1B3B6F]/10 dark:bg-[#D4AD72]/15 flex items-center justify-center text-[#1B3B6F] dark:text-[#D4AD72] flex-shrink-0 group-hover:scale-105 transition-transform">
                        <Clock className="w-4 h-4" />
                      </div>
                      <div className="min-w-0 flex-1">
                        <div className="flex items-center justify-between gap-1 mb-0.5">
                          <span className="text-xs text-content-muted whitespace-nowrap">总学习时间</span>
                          <span className="text-[10px] px-1.5 py-0.2 rounded-full bg-[#1B3B6F]/10 dark:bg-[#D4AD72]/20 text-[#1B3B6F] dark:text-[#E8CA96] font-medium whitespace-nowrap">
                            {showTotalMinutes ? '纯分钟' : '切分钟'}
                          </span>
                        </div>
                        <div className="text-base sm:text-lg font-bold text-content-primary whitespace-nowrap tracking-tight font-mono tabular-nums">
                          {showTotalMinutes 
                            ? `${getSafeStudyMinutes(stats?.learning?.totalStudyTime).toLocaleString()} 分钟`
                            : formatStudyTime(stats?.learning?.totalStudyTime || 0)}
                        </div>
                      </div>
                    </div>
                  </Col>

                  {/* 右侧长方形卡片：收藏与点赞 */}
                  <Col xs={24} sm={12}>
                    <div className="p-2 bg-surface-muted/75 dark:bg-white/[0.03] rounded-2xl flex items-center justify-around border border-line-subtle select-none h-full gap-1">
                      <div
                        className={`group flex items-center gap-2 flex-1 justify-center min-w-0 py-1.5 px-2 rounded-xl transition-[background-color,transform] duration-150 ${
                          !isGuest ? 'cursor-pointer hover:bg-white dark:hover:bg-white/[0.06] active:scale-[0.97]' : ''
                        }`}
                        onClick={() => !isGuest && router.push('/profile/bookmarks?tab=bookmarks')}
                        title="点击查看我的收藏"
                      >
                        <div className="w-8 h-8 rounded-xl bg-[#D4AD72]/15 flex items-center justify-center text-[#9A7234] dark:text-[#D4AD72] flex-shrink-0 group-hover:scale-105 transition-transform">
                          <BookOpen className="w-4 h-4" />
                        </div>
                        <div className="min-w-0">
                          <div className="text-base sm:text-lg font-bold text-content-primary leading-tight font-mono tabular-nums">
                            {stats?.engagement?.bookmarksReceived || 0}
                          </div>
                          <div className="text-[11px] text-content-muted whitespace-nowrap">我的收藏</div>
                        </div>
                      </div>

                      <div className="h-6 w-[1px] bg-line-subtle flex-shrink-0" />

                      <div
                        className={`group flex items-center gap-2 flex-1 justify-center min-w-0 py-1.5 px-2 rounded-xl transition-[background-color,transform] duration-150 ${
                          !isGuest ? 'cursor-pointer hover:bg-white dark:hover:bg-white/[0.06] active:scale-[0.97]' : ''
                        }`}
                        onClick={() => !isGuest && router.push('/profile/bookmarks?tab=received')}
                        title="点击查看点赞中心"
                      >
                        <div className="w-8 h-8 rounded-xl bg-rose-500/10 flex items-center justify-center text-rose-500 dark:text-rose-300 flex-shrink-0 group-hover:scale-105 transition-transform">
                          <Heart className="w-4 h-4" />
                        </div>
                        <div className="min-w-0">
                          <div className="text-base sm:text-lg font-bold text-content-primary leading-tight font-mono tabular-nums">
                            {stats?.engagement?.likesReceived || 0}
                          </div>
                          <div className="text-[11px] text-content-muted whitespace-nowrap">获得点赞</div>
                        </div>
                      </div>
                    </div>
                  </Col>
                </Row>
                </div>
              </section>
            )}

            {/* 学习热力图 */}
            {!heatmapLoading && (
              <section
                className={`${styles.heatmap} ${styles.revealItem} rounded-2xl bg-white/88 dark:bg-[#151921]/92 backdrop-blur-md border border-line-subtle shadow-sm overflow-hidden`}
                style={{ animationDelay: '120ms' }}
              >
                <div className="px-6 py-4 border-b border-line-subtle flex items-center text-base font-bold text-content-primary">
                  <Flame className="w-4 h-4 mr-2.5 text-emerald-500" />
                  <span>学习热力图</span>
                </div>
                <div className="p-5 sm:p-6">
                  <LearningHeatmap
                    data={heatmapData}
                    year={new Date().getFullYear()}
                    hideTitle={true}
                    seamless={true}
                  />
                </div>
              </section>
            )}

            {/* 我的禾硙开发者跃迁名片 */}
            <PersonalTrajectoryCard
              displayName={profileForm.name || session?.user?.name || '禾硙学友'}
              className={`${styles.revealItem}`}
            />

            {/* 下半屏分段导航工作台 */}
            {!statsLoading && stats && (
              <div className="col-span-full space-y-5 mt-1">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div className={styles.tabBar} role="tablist" aria-label="学习档案详情视图">
                    <button
                      type="button"
                      role="tab"
                      aria-selected={activeTab === 'analytics'}
                      onClick={() => setActiveTab('analytics')}
                      className={`${styles.tabBtn} ${activeTab === 'analytics' ? styles.tabBtnActive : ''}`}
                    >
                      <BarChart3 className="w-4 h-4" />
                      <span>数据洞察</span>
                      <span className="text-[11px] px-1.5 py-0.2 rounded-full bg-slate-200/75 dark:bg-white/10 text-content-secondary tabular-nums">
                        3
                      </span>
                    </button>
                    <button
                      type="button"
                      role="tab"
                      aria-selected={activeTab === 'achievements'}
                      onClick={() => setActiveTab('achievements')}
                      className={`${styles.tabBtn} ${activeTab === 'achievements' ? styles.tabBtnActive : ''}`}
                    >
                      <Trophy className="w-4 h-4" />
                      <span>成就勋章</span>
                      <span className="text-[11px] px-1.5 py-0.2 rounded-full bg-[#D4AD72]/18 text-[#8A662E] dark:text-[#E8CA96] tabular-nums">
                        {achievementSummary.earned}/{achievementSummary.total}
                      </span>
                    </button>
                    <button
                      type="button"
                      role="tab"
                      aria-selected={activeTab === 'activity'}
                      onClick={() => setActiveTab('activity')}
                      className={`${styles.tabBtn} ${activeTab === 'activity' ? styles.tabBtnActive : ''}`}
                    >
                      <Calendar className="w-4 h-4" />
                      <span>最近足迹</span>
                      <span className="text-[11px] px-1.5 py-0.2 rounded-full bg-slate-200/75 dark:bg-white/10 text-content-secondary tabular-nums">
                        {stats?.recentActivity?.length || 0}
                      </span>
                    </button>
                  </div>

                  <div className="inline-flex items-center p-1 rounded-xl border border-line-subtle bg-white dark:bg-[#151921] shadow-sm">
                    <button
                      type="button"
                      onClick={() => setActiveTab(activeTab === 'all' ? 'analytics' : 'all')}
                      className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium transition-[background-color,color,transform] duration-150 active:scale-[0.97] ${
                        activeTab === 'all'
                          ? 'bg-[#1B3B6F] text-white dark:bg-[#D4AD72] dark:text-[#0F1D33] shadow-sm'
                          : 'text-content-secondary hover:bg-surface-muted'
                      }`}
                    >
                      <Layers className="w-3.5 h-3.5" />
                      <span>{activeTab === 'all' ? '已展开全部' : '全部展开'}</span>
                    </button>
                    {(activeTab === 'analytics' || activeTab === 'all') && (
                      <>
                        <span className="h-4 w-[1px] bg-line-subtle mx-1" />
                        <button
                          type="button"
                          onClick={toggleFullscreen}
                          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium text-content-secondary hover:bg-surface-muted hover:text-brand-primary dark:hover:text-[#D4AD72] transition-[background-color,color,transform] duration-150 active:scale-[0.97]"
                        >
                          {isFullscreen ? <Minimize2 className="w-3.5 h-3.5" /> : <Maximize2 className="w-3.5 h-3.5" />}
                          <span>{isFullscreen ? '退出全屏' : '全屏展示'}</span>
                        </button>
                      </>
                    )}
                  </div>
                </div>

                {(activeTab === 'analytics' || activeTab === 'all') && (
                  <div className={styles.revealItem}>
                    <DataVisualization stats={stats} isGuest={isGuest} hideFullscreenButton={true} />
                  </div>
                )}

                {(activeTab === 'achievements' || activeTab === 'all') && (
                  <div className={styles.revealItem}>
                    <AchievementsSection
                      achievements={achievements}
                      summary={achievementSummary}
                      showAll={showAllAch}
                      onToggleShowAll={() => setShowAllAch(!showAllAch)}
                    />
                  </div>
                )}

                {(activeTab === 'activity' || activeTab === 'all') && (
                  <div className={styles.revealItem}>
                    <RecentActivityTimeline activities={stats?.recentActivity} />
                  </div>
                )}
              </div>
            )}
          </div>
      </div>
      </div>

      {/* 网站合规备案与页脚 */}
      <SiteFooter className="mt-auto" />
    </div>
  );
} 