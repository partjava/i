'use client';

import { useEffect, useMemo, useRef, useState } from 'react';
import Link from 'next/link';
import AuthLink from '@shared/components/AuthLink';
import {
  ArrowLeft,
  BookOpen,
  Check,
  Database,
  ExternalLink,
  Eye,
  FilePlus2,
  FolderPlus,
  Layers,
  Loader2,
  LogIn,
  PencilLine,
  Plus,
  Save,
  Sparkles,
  Tag,
  Trash2,
  Crown,
  Lock,
} from 'lucide-react';
import { useAuth } from '@shared/hooks/useAuth';
import { useUser } from '@shared/providers/UserProvider';
import { getEffectiveVipLevel, openVipModal } from '@shared/lib/vip-tiers';
import {
  BUILTIN_CATEGORIES,
  COURSE_THEMES,
  DEFAULT_SPREADS,
  createCourseChapter,
  createCustomCategory,
  createCustomCourse,
  deleteCourseChapter,
  deleteCustomCategory,
  deleteCustomCourse,
  fetchCustomCategories,
  fetchCustomChapter,
  fetchCustomCourses,
  parseSpreadsJson,
  updateCourseChapter,
  updateCustomCourse,
  type CourseSpreadItem,
  type CustomCourseCategory,
  type CustomCourseSummary,
} from '@shared/lib/custom-courses';
import MarkdownBookPage from '@shared/components/ui/book/MarkdownBookPage';
import SiteFooter from '@shared/components/SiteFooter';

const DEMO_COURSE_TEMPLATE: CourseSpreadItem[] = [
  {
    label: '核心概念',
    leftMarkdown: `## 本讲核心原理\n\n这里可以书写系统原理、数学推导与工程背景，完全采用 **Markdown** 排版。\n\n> **提示**：右侧双页视图会自动匹配当前学科的主题色，并无缝接入 AI 伴学助手与本页大纲。`,
    rightMarkdown: `## 典型代码实战\n\n\`\`\`python\ndef fibonacci(n: int) -> int:\n    a, b = 0, 1\n    for _ in range(n):\n        a, b = b, a + b\n    return a\n\nprint([fibonacci(i) for i in range(6)])\n\`\`\`\n\n### 知识点对照表\n\n| 维度 | 说明 |\n| --- | --- |\n| 时间复杂度 | $O(n)$ |\n| 空间复杂度 | $O(1)$ |`,
  },
  {
    label: '进阶拓展',
    leftMarkdown: `## 常见坑点与最佳实践\n\n1. 先梳理边界条件，再补充异常兜底逻辑。\n2. 用简短可复现的代码片段验证每个核心结论。`,
    rightMarkdown: `## 思考与小测\n\n尝试修改下方代码并对照「极客代码工坊」运行结果：\n\n\`\`\`cpp\n#include <iostream>\nint main() {\n    std::cout << "Hello Custom Course!" << std::endl;\n    return 0;\n}\n\`\`\``,
  },
];

export default function CourseManagePage() {
  const { data: session, status } = useAuth();
  const { user } = useUser();
  const isAdmin = session?.user?.role === 'ADMIN' || session?.user?.role === 'OWNER';
  const canManageCustomCourses = isAdmin || getEffectiveVipLevel(user) >= 3;

  const [courses, setCourses] = useState<CustomCourseSummary[]>([]);
  const [customCategories, setCustomCategories] = useState<CustomCourseCategory[]>([]);
  const [loading, setLoading] = useState(true);
  const [notice, setNotice] = useState<{ type: 'ok' | 'err'; text: string } | null>(null);

  const [selectedCourseId, setSelectedCourseId] = useState<number | null>(null);
  const [activePanel, setActivePanel] = useState<'meta' | 'chapters'>('chapters');

  // 新建学科弹窗状态
  const [creatingCat, setCreatingCat] = useState(false);
  const [catName, setCatName] = useState('');
  const [catIcon, setCatIcon] = useState('📐');
  const [catThemeKey, setCatThemeKey] = useState<string>('cyan');
  const [catDesc, setCatDesc] = useState('');
  const [catModalErr, setCatModalErr] = useState<string | null>(null);
  const [submittingCat, setSubmittingCat] = useState(false);

  // 新建课程弹窗状态
  const [creatingCourse, setCreatingCourse] = useState(false);
  const [newTitle, setNewTitle] = useState('');
  const [newSubtitle, setNewSubtitle] = useState('');
  const [newCode, setNewCode] = useState('');
  const [newCategory, setNewCategory] = useState('计算机');
  const [quickNewCategory, setQuickNewCategory] = useState('');
  const [newThemeKey, setNewThemeKey] = useState<string>('computer');
  const [newIcon, setNewIcon] = useState('📘');
  const [newHours, setNewHours] = useState(12);
  const [newDesc, setNewDesc] = useState('');
  const [newIsPublic, setNewIsPublic] = useState(true);
  const [newCreateStarterChapter, setNewCreateStarterChapter] = useState(true);
  const [courseModalErr, setCourseModalErr] = useState<string | null>(null);
  const [submittingNew, setSubmittingNew] = useState(false);

  // 编辑课程信息表单
  const [editTitle, setEditTitle] = useState('');
  const [editSubtitle, setEditSubtitle] = useState('');
  const [editCode, setEditCode] = useState('');
  const [editCategory, setEditCategory] = useState('计算机');
  const [editThemeKey, setEditThemeKey] = useState<string>('computer');
  const [editIcon, setEditIcon] = useState('📘');
  const [editHours, setEditHours] = useState(10);
  const [editDesc, setEditDesc] = useState('');
  const [editIsPublic, setEditIsPublic] = useState(true);
  const [savingMeta, setSavingMeta] = useState(false);

  // 章节与双页 Markdown 编辑
  const [selectedChapterId, setSelectedChapterId] = useState<number | null>(null);
  const [chTitle, setChTitle] = useState('');
  const [chDesc, setChDesc] = useState('');
  const [chOrder, setChOrder] = useState(1);
  const [spreads, setSpreads] = useState<CourseSpreadItem[]>(DEFAULT_SPREADS);
  const [activeSpreadIdx, setActiveSpreadIdx] = useState(0);
  const [previewMode, setPreviewMode] = useState(false);
  const [loadingChapter, setLoadingChapter] = useState(false);
  const [savingChapter, setSavingChapter] = useState(false);
  const chapterRequest = useRef<{ courseId: number; requestId: string; pending: boolean } | null>(null);
  const skipNextChapterFetchIdRef = useRef<number | null>(null);

  const allCategoryNames = useMemo(() => {
    const seen = new Set<string>();
    const list: string[] = [];
    for (const c of BUILTIN_CATEGORIES) {
      if (!seen.has(c)) {
        seen.add(c);
        list.push(c);
      }
    }
    for (const c of customCategories) {
      if (c.name && !seen.has(c.name)) {
        seen.add(c.name);
        list.push(c.name);
      }
    }
    for (const course of courses) {
      if (course.category && !seen.has(course.category)) {
        seen.add(course.category);
        list.push(course.category);
      }
    }
    return list;
  }, [customCategories, courses]);

  const editableCourses = useMemo(() => {
    if (!session?.user) return [];
    if (isAdmin) return courses;
    return courses.filter((c) => String(c.authorId) === String(session.user.id));
  }, [courses, session?.user, isAdmin]);

  const activeCourse = useMemo(
    () => editableCourses.find((c) => c.id === selectedCourseId) || null,
    [editableCourses, selectedCourseId]
  );

  const loadAllData = async (
    preferCourseId?: number | null,
    opts?: { silent?: boolean }
  ) => {
    if (!opts?.silent) setLoading(true);
    try {
      const [list, cats] = await Promise.all([
        fetchCustomCourses(),
        fetchCustomCategories().catch(() => [] as CustomCourseCategory[]),
      ]);
      setCourses(Array.isArray(list) ? list : []);
      setCustomCategories(Array.isArray(cats) ? cats : []);
      const filtered = isAdmin
        ? list
        : list.filter((c) => session?.user && String(c.authorId) === String(session.user.id));
      const targetId =
        preferCourseId === null
          ? filtered[0]?.id ?? null
          : preferCourseId && filtered.some((c) => c.id === preferCourseId)
          ? preferCourseId
          : selectedCourseId && filtered.some((c) => c.id === selectedCourseId)
          ? selectedCourseId
          : filtered[0]?.id ?? null;
      setSelectedCourseId(targetId);
    } catch (err: unknown) {
      setNotice({ type: 'err', text: (err instanceof Error && err.message) || '读取自定义课程与学科失败' });
    } finally {
      if (!opts?.silent) setLoading(false);
    }
  };

  useEffect(() => {
    if (status === 'loading') return;
    let urlCourseId: number | null = null;
    let urlCat: string | null = null;
    if (typeof window !== 'undefined') {
      const sp = new URLSearchParams(window.location.search);
      const raw = sp.get('course');
      if (raw && Number.isFinite(Number(raw))) urlCourseId = Number(raw);
      urlCat = sp.get('category');
    }
    if (status === 'authenticated') {
      loadAllData(urlCourseId).then(() => {
        if (urlCat && urlCat.trim()) {
          setNewCategory(urlCat.trim());
          setCreatingCourse(true);
        }
      });
    } else {
      setLoading(false);
    }
  }, [status]);

  // 同步当前选中课程的信息；若没有章节则清空章节选择并重置编辑态
  useEffect(() => {
    const resetChapterEditor = () => {
      setSelectedChapterId(null);
      setChTitle('');
      setChDesc('');
      setChOrder(1);
      setSpreads(DEFAULT_SPREADS);
      setActiveSpreadIdx(0);
    };

    if (!activeCourse) {
      resetChapterEditor();
      return;
    }
    setEditTitle(activeCourse.title || '');
    setEditSubtitle(activeCourse.subtitle || '');
    setEditCode(activeCourse.code || '新');
    setEditCategory(activeCourse.category || '计算机');
    setEditThemeKey(activeCourse.themeKey || 'computer');
    setEditIcon(activeCourse.icon || '📘');
    setEditHours(activeCourse.totalHours || 10);
    setEditDesc(activeCourse.description || '');
    setEditIsPublic(activeCourse.isPublic);

    const chs = activeCourse.chapters || [];
    if (chs.length > 0) {
      setSelectedChapterId((prev) => (prev && chs.some((c) => c.id === prev) ? prev : chs[0].id));
    } else {
      resetChapterEditor();
    }
  }, [activeCourse?.id, activeCourse?.chapters?.length]);

  // 拉取选中章节的正文 Spreads
  useEffect(() => {
    if (!activeCourse || !selectedChapterId) return;
    if (skipNextChapterFetchIdRef.current === selectedChapterId) {
      skipNextChapterFetchIdRef.current = null;
      return;
    }
    const ch = (activeCourse.chapters || []).find((c) => c.id === selectedChapterId);
    if (!ch) return;

    let cancelled = false;
    setLoadingChapter(true);
    setChTitle(ch.title);
    setChDesc(ch.description || '');
    setChOrder(ch.sortOrder || 1);
    fetchCustomChapter(activeCourse.slug, ch.slug)
      .then((res) => {
        if (cancelled) return;
        const parsed = parseSpreadsJson(res.chapter?.spreadsJson);
        setSpreads(parsed);
        setActiveSpreadIdx(0);
      })
      .catch((err: unknown) => {
        if (!cancelled) setNotice({ type: 'err', text: (err instanceof Error && err.message) || '读取章节内容失败' });
      })
      .finally(() => {
        if (!cancelled) setLoadingChapter(false);
      });
    return () => {
      cancelled = true;
    };
  }, [activeCourse?.slug, selectedChapterId]);

  const handleCreateCategory = async (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = catName.trim();
    if (!trimmed) {
      setCatModalErr('请输入新学科名称（例如：数学、物理、金融）');
      return;
    }
    setSubmittingCat(true);
    setCatModalErr(null);
    try {
      const created = await createCustomCategory({
        name: trimmed,
        themeKey: catThemeKey,
        icon: catIcon.trim() || '📚',
        description: catDesc.trim(),
      });
      setCreatingCat(false);
      setCatName('');
      setCatDesc('');
      setNewCategory(created.name);
      setNewThemeKey(created.themeKey || 'cyan');
      setNotice({
        type: 'ok',
        text: `已新增学科「${created.name}」并持久化保存到 MySQL！现在可以直接在此学科下开课。`,
      });
      await loadAllData(undefined, { silent: true });
    } catch (err: unknown) {
      setCatModalErr((err instanceof Error && err.message) || '创建学科失败');
    } finally {
      setSubmittingCat(false);
    }
  };

  const handleDeleteCategory = async (cat: CustomCourseCategory) => {
    if (!window.confirm(`确定删除自定义学科「${cat.name}」吗？（需先确保该学科下无课程）`)) return;
    try {
      await deleteCustomCategory(cat.id);
      setNotice({ type: 'ok', text: `已删除学科「${cat.name}」` });
      await loadAllData(undefined, { silent: true });
    } catch (err: unknown) {
      setNotice({ type: 'err', text: (err instanceof Error && err.message) || '删除学科失败' });
    }
  };

  const handleQuickAddDisciplineInModal = async () => {
    const trimmed = quickNewCategory.trim();
    if (!trimmed) return;
    setCourseModalErr(null);
    if (allCategoryNames.includes(trimmed)) {
      setNewCategory(trimmed);
      setQuickNewCategory('');
      return;
    }
    try {
      const created = await createCustomCategory({
        name: trimmed,
        themeKey: newThemeKey,
        icon: newIcon.trim() || '📚',
      });
      setNewCategory(created.name);
      setQuickNewCategory('');
      await loadAllData(undefined, { silent: true });
    } catch (err: unknown) {
      setCourseModalErr((err instanceof Error && err.message) || '新增学科失败');
    }
  };

  const handleCreateCourse = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newTitle.trim()) {
      setCourseModalErr('请先输入课程名称');
      return;
    }
    setSubmittingNew(true);
    setCourseModalErr(null);
    setNotice(null);
    try {
      const effectiveCategory = quickNewCategory.trim() || newCategory.trim() || '计算机';
      const created = await createCustomCourse({
        title: newTitle.trim(),
        subtitle: newSubtitle.trim() || undefined,
        code: newCode.trim() || undefined,
        category: effectiveCategory,
        themeKey: newThemeKey,
        icon: newIcon.trim() || '📘',
        totalHours: newHours,
        description: newDesc.trim() || undefined,
        isPublic: newIsPublic,
        chapters: newCreateStarterChapter
          ? [
              {
                title: '第 1 讲：课程导学与核心脉络',
                description: '快速建立本课程知识地图与学习思路',
                sortOrder: 1,
                spreadsJson: JSON.stringify(DEMO_COURSE_TEMPLATE),
              },
            ]
          : [],
      });
      setCreatingCourse(false);
      setNewTitle('');
      setNewSubtitle('');
      setNewCode('');
      setNewDesc('');
      setQuickNewCategory('');
      setNotice({
        type: 'ok',
        text: `已将《${created.title}》（所属学科：${created.category}）保存到 MySQL！`,
      });
      await loadAllData(created.id, { silent: true });
      setActivePanel('chapters');
    } catch (err: unknown) {
      setCourseModalErr((err instanceof Error && err.message) || '创建课程失败');
    } finally {
      setSubmittingNew(false);
    }
  };

  const handleSaveMeta = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeCourse) return;
    setSavingMeta(true);
    setNotice(null);
    try {
      const updated = await updateCustomCourse(activeCourse.id, {
        title: editTitle.trim(),
        subtitle: editSubtitle.trim(),
        code: editCode.trim(),
        category: editCategory.trim() || '计算机',
        themeKey: editThemeKey,
        icon: editIcon.trim(),
        totalHours: editHours,
        description: editDesc.trim(),
        isPublic: editIsPublic,
      });
      setNotice({ type: 'ok', text: `课程《${updated.title}》信息已保存至 MySQL` });
      await loadAllData(activeCourse.id, { silent: true });
    } catch (err: unknown) {
      setNotice({ type: 'err', text: (err instanceof Error && err.message) || '保存课程失败' });
    } finally {
      setSavingMeta(false);
    }
  };

  const handleDeleteCourse = async () => {
    if (!activeCourse) return;
    if (!window.confirm(`确定删除课程《${activeCourse.title}》及其所有章节吗？此操作不可撤销。`)) return;
    try {
      await deleteCustomCourse(activeCourse.id);
      setNotice({ type: 'ok', text: `已从 MySQL 删除课程《${activeCourse.title}》` });
      setSelectedCourseId(null);
      await loadAllData(null, { silent: true });
    } catch (err: unknown) {
      setNotice({ type: 'err', text: (err instanceof Error && err.message) || '删除课程失败' });
    }
  };

  const handleAddChapter = async () => {
    if (!activeCourse || chapterRequest.current?.pending) return;
    const request = chapterRequest.current?.courseId === activeCourse.id ? chapterRequest.current : {
      courseId: activeCourse.id,
      requestId: Array.from(crypto.getRandomValues(new Uint8Array(16)),
        byte => byte.toString(16).padStart(2, '0')).join(''),
      pending: false,
    };
    request.pending = true;
    chapterRequest.current = request;
    const nextNum = (activeCourse.chapters?.length || 0) + 1;
    try {
      const created = await createCourseChapter(activeCourse.id, {
        title: `第 ${nextNum} 讲：新章节讲义`,
        description: '在此补充本节学习目标与重点',
        requestId: request.requestId,
        spreadsJson: JSON.stringify(DEFAULT_SPREADS),
      });
      chapterRequest.current = null;
      // 立即更新本地课程列表并切换到新章节编辑状态，避免刷新闪烁或旧 state 阻塞
      setCourses((prev) =>
        prev.map((c) =>
          c.id === activeCourse.id && !c.chapters?.some(item => item.id === created.id)
            ? {
                ...c,
                chapterCount: (c.chapters?.length || 0) + 1,
                chapters: [
                  ...(c.chapters || []),
                  {
                    id: created.id,
                    courseId: activeCourse.id,
                    slug: created.slug,
                    title: created.title,
                    description: created.description,
                    sortOrder: created.sortOrder,
                  },
                ],
              }
            : c
        )
      );
      setChTitle(created.title);
      setChDesc(created.description || '');
      setChOrder(created.sortOrder || nextNum);
      setSpreads(parseSpreadsJson(created.spreadsJson));
      setActiveSpreadIdx(0);
      skipNextChapterFetchIdRef.current = created.id;
      setSelectedChapterId(created.id);
      setActivePanel('chapters');
      setNotice({ type: 'ok', text: `已新增章节「${created.title}」并保存到 MySQL` });
    } catch (err: unknown) {
      request.pending = false;
      setNotice({ type: 'err', text: (err instanceof Error && err.message) || '新增章节失败' });
    }
  };

  const handleSaveChapter = async () => {
    if (!activeCourse || !selectedChapterId) return;
    setSavingChapter(true);
    setNotice(null);
    try {
      await updateCourseChapter(activeCourse.id, selectedChapterId, {
        title: chTitle.trim() || '未命名章节',
        description: chDesc.trim(),
        sortOrder: chOrder,
        spreadsJson: JSON.stringify(spreads),
      });
      setNotice({ type: 'ok', text: `章节「${chTitle.trim()}」已保存到 MySQL 并同步至双页阅读器` });
      await loadAllData(activeCourse.id, { silent: true });
    } catch (err: unknown) {
      setNotice({ type: 'err', text: (err instanceof Error && err.message) || '保存章节失败' });
    } finally {
      setSavingChapter(false);
    }
  };

  const handleDeleteChapter = async (chapterId: number, title: string) => {
    if (!activeCourse) return;
    if (!window.confirm(`确定删除章节「${title}」吗？`)) return;
    try {
      await deleteCourseChapter(activeCourse.id, chapterId);
      setNotice({ type: 'ok', text: `已删除章节「${title}」` });
      if (selectedChapterId === chapterId) {
        setSelectedChapterId(null);
        setChTitle('');
        setChDesc('');
        setChOrder(1);
        setSpreads(DEFAULT_SPREADS);
        setActiveSpreadIdx(0);
      }
      await loadAllData(activeCourse.id, { silent: true });
    } catch (err: unknown) {
      setNotice({ type: 'err', text: (err instanceof Error && err.message) || '删除章节失败' });
    }
  };

  const currentSpread = spreads[activeSpreadIdx] || spreads[0] || DEFAULT_SPREADS[0];

  const updateCurrentSpread = (patch: Partial<CourseSpreadItem>) => {
    setSpreads((prev) =>
      prev.map((item, idx) => (idx === activeSpreadIdx ? { ...item, ...patch } : item))
    );
  };

  const addSpreadTab = () => {
    const nextIndex = spreads.length;
    setSpreads((prev) => [
      ...prev,
      {
        label: `跨页 ${prev.length + 1}`,
        leftMarkdown: `## 新增左页知识点\n\n在这里补充概念与图解说明。`,
        rightMarkdown: `## 新增右页案例\n\n\`\`\`python\nprint("Step ${prev.length + 1}")\n\`\`\``,
      },
    ]);
    setActiveSpreadIdx(nextIndex);
  };

  const removeCurrentSpreadTab = () => {
    if (spreads.length <= 1) return;
    const nextLen = spreads.length - 1;
    setSpreads((prev) => prev.filter((_, idx) => idx !== activeSpreadIdx));
    setActiveSpreadIdx((idx) => Math.min(idx, Math.max(0, nextLen - 1)));
  };

  const currentChapterObj = useMemo(
    () => activeCourse?.chapters?.find((c) => c.id === selectedChapterId) || null,
    [activeCourse, selectedChapterId]
  );

  if (status === 'loading' || loading) {
    return (
      <div className="min-h-[calc(100vh-70px)] bg-transparent flex items-center justify-center">
        <div className="flex items-center gap-2 text-sm text-content-secondary">
          <Loader2 className="w-4 h-4 animate-spin text-brand-primary" />
          <span>正在加载课程创作工坊...</span>
        </div>
      </div>
    );
  }

  if (status !== 'authenticated') {
    return (
      <div className="min-h-[calc(100vh-70px)] bg-transparent flex flex-col justify-between">
        <div className="flex-1 flex items-center justify-center px-4 py-12">
          <div className="max-w-lg w-full rounded-3xl bg-white/82 dark:bg-[#151921]/82 backdrop-blur-md border border-line-subtle shadow-lg p-7 sm:p-9 text-center space-y-4">
            <div className="w-12 h-12 rounded-2xl bg-[#1F7A5C]/12 text-[#1F7A5C] flex items-center justify-center mx-auto">
              <BookOpen className="w-6 h-6" />
            </div>
            <h1 className="text-xl sm:text-2xl font-display font-bold text-content-primary">
              禾硙 · 零代码课程创作工坊
            </h1>
            <p className="text-xs sm:text-sm text-content-secondary leading-relaxed">
              内置 467 节默认系统课程保持稳定运行；登录后即可在此自由添加新学科、零代码新增课程与章节，并全部保存到 MySQL 数据库中。
            </p>
            <div className="flex flex-wrap items-center justify-center gap-3 pt-2">
              <AuthLink
                href="/auth/login"
                className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-brand-primary hover:bg-brand-hover text-content-inverse text-xs font-semibold shadow-sm transition"
              >
                <LogIn className="w-4 h-4" />
                <span>登录后开始新增学科与课程</span>
              </AuthLink>
              <Link
                href="/study"
                className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-surface-muted text-content-primary border border-line-subtle text-xs font-medium hover:bg-brand-soft transition"
              >
                <ArrowLeft className="w-3.5 h-3.5" />
                <span>返回课程书院</span>
              </Link>
            </div>
          </div>
        </div>
        <SiteFooter className="!py-3" />
      </div>
    );
  }

  return (
    <div className="min-h-[calc(100vh-70px)] bg-transparent flex flex-col justify-between">
      <div className="max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 pt-5 pb-8 space-y-5">
        {/* 顶栏 */}
        <div className="rounded-2xl bg-white/82 dark:bg-[#151921]/82 backdrop-blur-md border border-line-subtle shadow-sm px-5 py-4 flex flex-wrap items-center justify-between gap-3">
          <div className="min-w-0 space-y-1">
            <div className="flex items-center gap-2 flex-wrap">
              <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-[#1F7A5C]/12 text-[#1F7A5C] dark:text-emerald-300 text-[11px] font-mono font-semibold">
                <Sparkles className="w-3 h-3" />
                <span>ZERO-CODE COURSE STUDIO</span>
              </span>
              <h1 className="text-lg sm:text-xl font-display font-bold text-content-primary">
                禾硙 · 零代码学科与课程创作工坊
              </h1>
            </div>
            <p className="text-xs text-content-muted flex items-center gap-1.5 flex-wrap">
              <Database className="w-3.5 h-3.5 text-emerald-500 shrink-0" />
              <span>所有新增学科、课程与章节讲义均直接持久化保存到 MySQL（`custom_course_categories` / `custom_courses` / `custom_course_chapters`），不限制原有四大域</span>
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => {
                if (!canManageCustomCourses) {
                  openVipModal('自建个人专属双页翻书课程与学科体系（永久共创 VIP 专属）');
                  return;
                }
                setCatModalErr(null);
                setCreatingCat(true);
              }}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-semibold bg-brand-primary hover:bg-brand-hover text-content-inverse shadow-sm transition-[background-color,transform] duration-150 active:scale-[0.97] cursor-pointer"
            >
              {canManageCustomCourses ? <Tag className="w-3.5 h-3.5" /> : <Lock className="w-3.5 h-3.5" />}
              <span>+ 新增学科</span>
            </button>
            <button
              type="button"
              onClick={() => {
                if (!canManageCustomCourses) {
                  openVipModal('自建个人专属双页翻书课程与学科体系（永久共创 VIP 专属）');
                  return;
                }
                setCourseModalErr(null);
                setCreatingCourse(true);
              }}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs font-semibold bg-[#1F7A5C] hover:bg-[#19644b] text-white shadow-sm transition-[background-color,transform] duration-150 active:scale-[0.97] cursor-pointer"
            >
              {canManageCustomCourses ? <FolderPlus className="w-4 h-4" /> : <Lock className="w-4 h-4" />}
              <span>+ 新增课程</span>
            </button>
            <Link
              href="/study"
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-medium bg-surface-muted hover:bg-brand-soft text-content-primary border border-line-subtle transition-[background-color,transform] duration-150 active:scale-[0.97]"
            >
              <ArrowLeft className="w-3.5 h-3.5" />
              <span>返回课程书院</span>
            </Link>
          </div>
        </div>

        {!canManageCustomCourses && (
          <div className="rounded-2xl border border-[#D4AD72]/45 bg-gradient-to-r from-[#0F1D33] via-[#152846] to-[#1B3B6F] text-[#F7F4EE] px-5 py-3.5 flex flex-wrap items-center justify-between gap-3 shadow-sm">
            <div className="flex items-center gap-3 min-w-0">
              <div className="w-9 h-9 rounded-xl bg-[#D4AD72]/20 border border-[#D4AD72]/40 flex items-center justify-center shrink-0">
                <Crown className="w-4 h-4 text-[#E8CA96]" />
              </div>
              <div className="min-w-0">
                <p className="text-xs sm:text-sm font-bold">
                  零代码自建双页翻书课程与学科体系属于【永久共创 VIP】专属特权
                </p>
                <p className="text-xs text-slate-300 mt-0.5">
                  开通「永久共创 VIP」即可无限创建个人课程、自定义学科与专属翻书讲义，并刻名共创者荣誉墙。
                </p>
              </div>
            </div>
            <div className="flex items-center gap-2 shrink-0">
              <button
                type="button"
                onClick={() => openVipModal('自建个人专属双页翻书课程与学科体系（永久共创 VIP 专属）')}
                className="px-4 py-1.5 rounded-xl bg-[#D4AD72] hover:bg-[#e2be84] text-[#0E1116] text-xs font-bold transition-[background-color,transform] duration-150 active:scale-[0.97]"
              >
                立即升级解锁
              </button>
              <Link
                href="/vip"
                className="px-3 py-1.5 rounded-xl border border-white/25 text-xs font-medium text-white hover:bg-white/10 transition-colors"
              >
                查看权益
              </Link>
            </div>
          </div>
        )}

        {/* 学科总览条：展示默认4个 + MySQL新增学科 */}
        <div className="rounded-2xl bg-white/75 dark:bg-[#151921]/75 backdrop-blur-md border border-line-subtle px-4 py-3 flex flex-wrap items-center gap-2">
          <span className="text-xs font-semibold text-content-secondary mr-1">已登记学科：</span>
          {BUILTIN_CATEGORIES.map((name) => (
            <span
              key={name}
              className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs bg-surface-muted border border-line-subtle text-content-secondary"
            >
              <span>{name}</span>
              <span className="text-[10px] opacity-60">内置</span>
            </span>
          ))}
          {customCategories.map((cat) => {
            const canDel =
              isAdmin || (session?.user && String(cat.authorId) === String(session.user.id));
            return (
              <span
                key={cat.id}
                className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs bg-[#D4AD72]/15 border border-[#D4AD72]/35 text-[#8A6220] dark:text-[#E8CA96]"
              >
                <span>{cat.icon || '📚'}</span>
                <span className="font-medium">{cat.name}</span>
                <span className="text-[10px] opacity-75">MySQL</span>
                {canDel && (
                  <button
                    type="button"
                    onClick={() => handleDeleteCategory(cat)}
                    title="删除空学科"
                    className="ml-0.5 p-0.5 rounded-full hover:bg-rose-500/20 hover:text-rose-500 transition"
                  >
                    <Trash2 className="w-3 h-3" />
                  </button>
                )}
              </span>
            );
          })}
          <button
            type="button"
            onClick={() => {
              if (!canManageCustomCourses) {
                openVipModal('自建个人专属双页翻书课程与学科体系（永久共创 VIP 专属）');
                return;
              }
              setCatModalErr(null);
              setCreatingCat(true);
            }}
            className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-medium border border-dashed border-brand-primary/50 text-brand-primary hover:bg-brand-soft transition"
          >
            <Plus className="w-3 h-3" />
            <span>添加新学科</span>
          </button>
        </div>

        {notice && (
          <div
            className={`rounded-xl px-4 py-2.5 text-xs font-medium flex items-center justify-between border ${
              notice.type === 'ok'
                ? 'bg-emerald-500/10 border-emerald-500/30 text-emerald-700 dark:text-emerald-300'
                : 'bg-rose-500/10 border-rose-500/30 text-rose-600 dark:text-rose-300'
            }`}
          >
            <span>{notice.text}</span>
            <button
              type="button"
              onClick={() => setNotice(null)}
              className="text-xs opacity-70 hover:opacity-100 ml-4"
            >
              关闭
            </button>
          </div>
        )}

        {/* 主体两栏工作区 */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
          {/* 左侧：我的自建课程列表 */}
          <aside className="lg:col-span-4 xl:col-span-3 rounded-2xl bg-white/82 dark:bg-[#151921]/82 backdrop-blur-md border border-line-subtle shadow-sm p-4 space-y-3">
            <div className="flex items-center justify-between">
              <h2 className="text-sm font-bold text-content-primary flex items-center gap-1.5">
                <Layers className="w-4 h-4 text-brand-primary" />
                <span>{isAdmin ? '全部自建课程' : '我创建的课程'}</span>
              </h2>
              <span className="text-[11px] font-mono text-content-muted">
                {editableCourses.length} 门
              </span>
            </div>

            {editableCourses.length === 0 ? (
              <div className="rounded-xl border border-dashed border-line-strong p-5 text-center space-y-2.5">
                <p className="text-xs text-content-secondary">还没有新建过课程</p>
                <button
                  type="button"
                  onClick={() => {
                    if (!canManageCustomCourses) {
                      openVipModal('自建个人专属双页翻书课程与学科体系（永久共创 VIP 专属）');
                      return;
                    }
                    setCourseModalErr(null);
                    setCreatingCourse(true);
                  }}
                  className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-[#1F7A5C] text-white text-xs font-semibold hover:bg-[#19644b] transition"
                >
                  <Plus className="w-3.5 h-3.5" />
                  <span>创建第 1 门新课程</span>
                </button>
              </div>
            ) : (
              <div className="space-y-1.5 max-h-[62vh] overflow-y-auto pr-1">
                {editableCourses.map((c) => {
                  const selected = c.id === activeCourse?.id;
                  return (
                    <button
                      key={c.id}
                      type="button"
                      onClick={() => setSelectedCourseId(c.id)}
                      className={`w-full text-left p-3 rounded-xl border transition-all ${
                        selected
                          ? 'bg-brand-primary/10 dark:bg-[#D4AD72]/14 border-brand-primary/40 dark:border-[#D4AD72]/45 shadow-xs'
                          : 'bg-surface-muted/50 border-transparent hover:border-line-subtle'
                      }`}
                    >
                      <div className="flex items-center justify-between gap-2">
                        <div className="flex items-center gap-2 min-w-0">
                          <span className="text-base shrink-0">{c.icon || '📘'}</span>
                          <span className="text-xs font-semibold text-content-primary truncate">
                            {c.title}
                          </span>
                        </div>
                        <span className="text-[10px] font-mono text-content-muted shrink-0">
                          {c.chapterCount} 讲
                        </span>
                      </div>
                      <div className="mt-1.5 flex items-center gap-1.5 text-[10px] text-content-muted">
                        <span className="px-1.5 py-0.5 rounded bg-surface-muted border border-line-subtle">
                          {c.category}
                        </span>
                        <span className={c.isPublic ? 'text-emerald-600 dark:text-emerald-400' : 'text-amber-600'}>
                          {c.isPublic ? '已公开' : '仅自己可见'}
                        </span>
                      </div>
                    </button>
                  );
                })}
              </div>
            )}
          </aside>

          {/* 右侧：课程信息 / 章节双页讲义编辑器 */}
          <section className="lg:col-span-8 xl:col-span-9 rounded-2xl bg-white/82 dark:bg-[#151921]/82 backdrop-blur-md border border-line-subtle shadow-sm p-4 sm:p-6 space-y-4">
            {!activeCourse ? (
              <div className="py-16 text-center space-y-3">
                <p className="text-sm text-content-secondary">
                  点击左侧课程进行编辑，或点击右上角「+ 新增学科」「+ 新增课程」创建零代码课程。
                </p>
              </div>
            ) : (
              <>
                <div className="flex flex-wrap items-center justify-between gap-3 pb-3 border-b border-line-subtle">
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => setActivePanel('chapters')}
                      className={`px-3.5 py-1.5 rounded-xl text-xs font-semibold transition ${
                        activePanel === 'chapters'
                          ? 'bg-brand-primary text-content-inverse shadow-xs'
                          : 'bg-surface-muted text-content-secondary hover:text-content-primary'
                      }`}
                    >
                      章节与双页讲义 ({activeCourse.chapters?.length || 0})
                    </button>
                    <button
                      type="button"
                      onClick={() => setActivePanel('meta')}
                      className={`px-3.5 py-1.5 rounded-xl text-xs font-semibold transition ${
                        activePanel === 'meta'
                          ? 'bg-brand-primary text-content-inverse shadow-xs'
                          : 'bg-surface-muted text-content-secondary hover:text-content-primary'
                      }`}
                    >
                      课程封面设置
                    </button>
                  </div>

                  <div className="flex flex-wrap items-center gap-2">
                    <Link
                      href={`/study/course/${activeCourse.slug}`}
                      className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl text-xs font-medium bg-surface-muted hover:bg-brand-soft text-brand-primary border border-line-subtle transition"
                    >
                      <ExternalLink className="w-3.5 h-3.5" />
                      <span>查看课程封面</span>
                    </Link>
                    {currentChapterObj && (
                      <Link
                        href={`/study/course/${activeCourse.slug}/${currentChapterObj.slug}`}
                        className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl text-xs font-medium bg-[#D4AD72]/15 hover:bg-[#D4AD72]/25 text-[#9A7234] dark:text-[#E8CA96] border border-[#D4AD72]/35 transition"
                      >
                        <BookOpen className="w-3.5 h-3.5" />
                        <span>翻书页阅读</span>
                      </Link>
                    )}
                  </div>
                </div>

                {activePanel === 'meta' ? (
                  <form onSubmit={handleSaveMeta} className="space-y-4">
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                      <div>
                        <label className="block text-xs font-medium text-content-secondary mb-1">
                          课程名称 *
                        </label>
                        <input
                          type="text"
                          required
                          value={editTitle}
                          onChange={(e) => setEditTitle(e.target.value)}
                          className="w-full px-3 py-2 rounded-xl border border-line-strong bg-white/70 dark:bg-black/25 text-sm text-content-primary outline-none focus:border-brand-primary"
                        />
                      </div>
                      <div>
                        <label className="block text-xs font-medium text-content-secondary mb-1">
                          英文/副标题
                        </label>
                        <input
                          type="text"
                          value={editSubtitle}
                          onChange={(e) => setEditSubtitle(e.target.value)}
                          className="w-full px-3 py-2 rounded-xl border border-line-strong bg-white/70 dark:bg-black/25 text-sm text-content-primary outline-none focus:border-brand-primary"
                        />
                      </div>
                      <div className="sm:col-span-2">
                        <label className="block text-xs font-medium text-content-secondary mb-1.5">
                          所属学科（可直接点选或输入任意新学科）
                        </label>
                        <div className="flex flex-wrap gap-1.5 mb-2">
                          {allCategoryNames.map((cat) => (
                            <button
                              key={cat}
                              type="button"
                              onClick={() => setEditCategory(cat)}
                              className={`px-2.5 py-1 rounded-full text-xs border transition ${
                                editCategory === cat
                                  ? 'bg-brand-primary text-content-inverse border-brand-primary font-semibold'
                                  : 'bg-surface-muted/60 border-line-subtle text-content-secondary hover:text-content-primary'
                              }`}
                            >
                              {cat}
                            </button>
                          ))}
                        </div>
                        <input
                          type="text"
                          value={editCategory}
                          onChange={(e) => setEditCategory(e.target.value)}
                          placeholder="也可直接输入新的学科名，保存后自动入库 MySQL"
                          className="w-full px-3 py-2 rounded-xl border border-line-strong bg-white/70 dark:bg-black/25 text-xs text-content-primary outline-none focus:border-brand-primary"
                        />
                      </div>

                      <div className="grid grid-cols-3 gap-2 sm:col-span-2">
                        <div>
                          <label className="block text-xs font-medium text-content-secondary mb-1">
                            徽章缩写
                          </label>
                          <input
                            type="text"
                            maxLength={8}
                            value={editCode}
                            onChange={(e) => setEditCode(e.target.value)}
                            className="w-full px-2.5 py-2 rounded-xl border border-line-strong bg-white/70 dark:bg-black/25 text-sm text-content-primary outline-none"
                          />
                        </div>
                        <div>
                          <label className="block text-xs font-medium text-content-secondary mb-1">
                            图标 Emoji
                          </label>
                          <input
                            type="text"
                            maxLength={8}
                            value={editIcon}
                            onChange={(e) => setEditIcon(e.target.value)}
                            className="w-full px-2.5 py-2 rounded-xl border border-line-strong bg-white/70 dark:bg-black/25 text-sm text-content-primary outline-none"
                          />
                        </div>
                        <div>
                          <label className="block text-xs font-medium text-content-secondary mb-1">
                            预计学时
                          </label>
                          <input
                            type="number"
                            min={1}
                            max={500}
                            value={editHours}
                            onChange={(e) => setEditHours(Number(e.target.value) || 10)}
                            className="w-full px-2.5 py-2 rounded-xl border border-line-strong bg-white/70 dark:bg-black/25 text-sm text-content-primary outline-none"
                          />
                        </div>
                      </div>
                    </div>

                    <div>
                      <label className="block text-xs font-medium text-content-secondary mb-1.5">
                        精装封面配色风格（通用色板）
                      </label>
                      <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
                        {COURSE_THEMES.map((t) => (
                          <button
                            key={t.key}
                            type="button"
                            onClick={() => setEditThemeKey(t.key)}
                            className={`flex items-center gap-2 px-3 py-2 rounded-xl border text-xs font-medium transition ${
                              editThemeKey === t.key
                                ? 'border-brand-primary bg-brand-soft text-content-primary'
                                : 'border-line-subtle bg-surface-muted/50 text-content-secondary'
                            }`}
                          >
                            <span
                              className="w-3 h-3 rounded-full shrink-0"
                              style={{ backgroundColor: t.accent }}
                            />
                            <span className="truncate">{t.label}</span>
                          </button>
                        ))}
                      </div>
                    </div>

                    <div>
                      <label className="block text-xs font-medium text-content-secondary mb-1">
                        课程简介
                      </label>
                      <textarea
                        rows={3}
                        value={editDesc}
                        onChange={(e) => setEditDesc(e.target.value)}
                        className="w-full px-3 py-2 rounded-xl border border-line-strong bg-white/70 dark:bg-black/25 text-sm text-content-primary outline-none focus:border-brand-primary"
                      />
                    </div>

                    <div className="flex flex-wrap items-center justify-between gap-3 pt-2">
                      <label className="inline-flex items-center gap-2 text-xs text-content-secondary cursor-pointer">
                        <input
                          type="checkbox"
                          checked={editIsPublic}
                          onChange={(e) => setEditIsPublic(e.target.checked)}
                          className="rounded"
                        />
                        <span>公开展示在「课程书院」与左侧分类导航中</span>
                      </label>

                      <div className="flex items-center gap-2">
                        <button
                          type="button"
                          onClick={handleDeleteCourse}
                          className="inline-flex items-center gap-1 px-3.5 py-2 rounded-xl text-xs font-medium text-rose-600 bg-rose-500/10 hover:bg-rose-500/20 border border-rose-500/25 transition"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                          <span>删除课程</span>
                        </button>
                        <button
                          type="submit"
                          disabled={savingMeta}
                          className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs font-semibold bg-brand-primary hover:bg-brand-hover text-content-inverse shadow-xs transition disabled:opacity-50"
                        >
                          <Save className="w-3.5 h-3.5" />
                          <span>{savingMeta ? '保存中...' : '保存课程设置'}</span>
                        </button>
                      </div>
                    </div>
                  </form>
                ) : (
                  <div className="space-y-4">
                    {/* 章节切换条 */}
                    <div className="flex flex-wrap items-center gap-2">
                      {(activeCourse.chapters || []).map((ch, idx) => (
                        <div
                          key={ch.id}
                          className={`inline-flex items-center gap-1.5 pl-3 pr-1.5 py-1.5 rounded-xl border text-xs transition ${
                            selectedChapterId === ch.id
                              ? 'bg-brand-primary/12 border-brand-primary/45 text-brand-primary dark:text-[#E8CA96] font-semibold'
                              : 'bg-surface-muted/60 border-line-subtle text-content-secondary'
                          }`}
                        >
                          <button
                            type="button"
                            onClick={() => setSelectedChapterId(ch.id)}
                            className="truncate max-w-[180px]"
                          >
                            {idx + 1}. {ch.title}
                          </button>
                          <button
                            type="button"
                            onClick={() => handleDeleteChapter(ch.id, ch.title)}
                            title="删除该章节"
                            className="p-0.5 rounded hover:bg-rose-500/15 hover:text-rose-500 transition"
                          >
                            <Trash2 className="w-3 h-3" />
                          </button>
                        </div>
                      ))}
                      <button
                        type="button"
                        onClick={handleAddChapter}
                        className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl text-xs font-semibold bg-[#1F7A5C]/12 text-[#1F7A5C] dark:text-emerald-300 border border-[#1F7A5C]/30 hover:bg-[#1F7A5C]/20 transition"
                      >
                        <FilePlus2 className="w-3.5 h-3.5" />
                        <span>+ 新增章节</span>
                      </button>
                    </div>

                    {!selectedChapterId ? (
                      <div className="rounded-xl border border-dashed border-line-strong p-10 text-center space-y-2">
                        <p className="text-xs text-content-secondary">
                          本课程暂无章节，点击上方「+ 新增章节」即可开始编写双页讲义。
                        </p>
                      </div>
                    ) : loadingChapter ? (
                      <div className="py-12 flex items-center justify-center text-xs text-content-secondary gap-2">
                        <Loader2 className="w-4 h-4 animate-spin" />
                        <span>正在读取章节双页内容...</span>
                      </div>
                    ) : (
                      <div className="space-y-4">
                        <div className="grid grid-cols-1 sm:grid-cols-12 gap-3">
                          <div className="sm:col-span-5">
                            <label className="block text-[11px] font-medium text-content-secondary mb-1">
                              章节标题
                            </label>
                            <input
                              type="text"
                              value={chTitle}
                              onChange={(e) => setChTitle(e.target.value)}
                              className="w-full px-3 py-1.5 rounded-xl border border-line-strong bg-white/70 dark:bg-black/25 text-xs text-content-primary outline-none focus:border-brand-primary"
                            />
                          </div>
                          <div className="sm:col-span-5">
                            <label className="block text-[11px] font-medium text-content-secondary mb-1">
                              章节一句话简介
                            </label>
                            <input
                              type="text"
                              value={chDesc}
                              onChange={(e) => setChDesc(e.target.value)}
                              className="w-full px-3 py-1.5 rounded-xl border border-line-strong bg-white/70 dark:bg-black/25 text-xs text-content-primary outline-none focus:border-brand-primary"
                            />
                          </div>
                          <div className="sm:col-span-2">
                            <label className="block text-[11px] font-medium text-content-secondary mb-1">
                              排序
                            </label>
                            <input
                              type="number"
                              min={1}
                              max={999}
                              value={chOrder}
                              onChange={(e) => setChOrder(Number(e.target.value) || 1)}
                              className="w-full px-3 py-1.5 rounded-xl border border-line-strong bg-white/70 dark:bg-black/25 text-xs text-content-primary outline-none"
                            />
                          </div>
                        </div>

                        <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-line-subtle">
                          <div className="flex flex-wrap items-center gap-1.5">
                            {spreads.map((sp, idx) => (
                              <button
                                key={idx}
                                type="button"
                                onClick={() => setActiveSpreadIdx(idx)}
                                className={`px-3 py-1 rounded-full text-xs font-medium transition ${
                                  idx === activeSpreadIdx
                                    ? 'bg-[#1B3B6F] text-white dark:bg-[#D4AD72] dark:text-[#0E1116]'
                                    : 'bg-surface-muted text-content-secondary hover:text-content-primary'
                                }`}
                              >
                                {idx + 1}. {sp.label}
                              </button>
                            ))}
                            <button
                              type="button"
                              onClick={addSpreadTab}
                              className="px-2.5 py-1 rounded-full text-xs font-medium border border-dashed border-line-strong text-content-secondary hover:text-brand-primary hover:border-brand-primary transition"
                            >
                              + 加一页对开
                            </button>
                            {spreads.length > 1 && (
                              <button
                                type="button"
                                onClick={removeCurrentSpreadTab}
                                className="px-2.5 py-1 rounded-full text-xs text-rose-500 hover:bg-rose-500/10 transition"
                              >
                                删除当前页
                              </button>
                            )}
                          </div>

                          <div className="flex items-center gap-2">
                            <button
                              type="button"
                              onClick={() => setPreviewMode((v) => !v)}
                              className={`inline-flex items-center gap-1 px-3 py-1.5 rounded-xl text-xs font-medium border transition ${
                                previewMode
                                  ? 'bg-brand-soft border-brand-primary text-brand-primary'
                                  : 'bg-surface-muted border-line-subtle text-content-secondary'
                              }`}
                            >
                              {previewMode ? (
                                <>
                                  <PencilLine className="w-3.5 h-3.5" />
                                  <span>返回编辑</span>
                                </>
                              ) : (
                                <>
                                  <Eye className="w-3.5 h-3.5" />
                                  <span>双页实时预览</span>
                                </>
                              )}
                            </button>
                            <button
                              type="button"
                              onClick={handleSaveChapter}
                              disabled={savingChapter}
                              className="inline-flex items-center gap-1.5 px-4 py-1.5 rounded-xl text-xs font-semibold bg-brand-primary hover:bg-brand-hover text-content-inverse shadow-xs transition disabled:opacity-50"
                            >
                              <Check className="w-3.5 h-3.5" />
                              <span>{savingChapter ? '保存中...' : '保存章节讲义'}</span>
                            </button>
                          </div>
                        </div>

                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 items-end">
                          <div>
                            <label className="block text-[11px] font-medium text-content-secondary mb-1">
                              当前对开标签名（对应书本顶部圆胶囊Tab）
                            </label>
                            <input
                              type="text"
                              value={currentSpread.label}
                              onChange={(e) => updateCurrentSpread({ label: e.target.value })}
                              className="w-full px-3 py-1.5 rounded-xl border border-line-strong bg-white/70 dark:bg-black/25 text-xs text-content-primary outline-none"
                            />
                          </div>
                          <div className="flex justify-end">
                            <button
                              type="button"
                              onClick={() =>
                                updateCurrentSpread({
                                  leftMarkdown: DEMO_COURSE_TEMPLATE[0].leftMarkdown,
                                  rightMarkdown: DEMO_COURSE_TEMPLATE[0].rightMarkdown,
                                })
                              }
                              className="text-[11px] text-brand-primary hover:underline"
                            >
                              填入示例讲义排版模板
                            </button>
                          </div>
                        </div>

                        {previewMode ? (
                          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 rounded-2xl p-4 bg-[#192231] border border-[#D4AD72]/35">
                            <div className="rounded-xl p-5 bg-[#F4F7FA] text-[#1E293B] min-h-[340px] max-h-[540px] overflow-y-auto">
                              <MarkdownBookPage markdown={currentSpread.leftMarkdown} />
                            </div>
                            <div className="rounded-xl p-5 bg-[#F4F7FA] text-[#1E293B] min-h-[340px] max-h-[540px] overflow-y-auto">
                              <MarkdownBookPage markdown={currentSpread.rightMarkdown} />
                            </div>
                          </div>
                        ) : (
                          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                            <div>
                              <label className="block text-[11px] font-medium text-content-secondary mb-1">
                                左侧书页（Markdown / 公式 / 引用）
                              </label>
                              <textarea
                                rows={14}
                                value={currentSpread.leftMarkdown}
                                onChange={(e) => updateCurrentSpread({ leftMarkdown: e.target.value })}
                                className="w-full p-3 rounded-xl border border-line-strong bg-white/75 dark:bg-black/30 font-mono text-xs text-content-primary leading-relaxed outline-none focus:border-brand-primary"
                              />
                            </div>
                            <div>
                              <label className="block text-[11px] font-medium text-content-secondary mb-1">
                                右侧书页（Markdown / 代码块自动高亮）
                              </label>
                              <textarea
                                rows={14}
                                value={currentSpread.rightMarkdown}
                                onChange={(e) => updateCurrentSpread({ rightMarkdown: e.target.value })}
                                className="w-full p-3 rounded-xl border border-line-strong bg-white/75 dark:bg-black/30 font-mono text-xs text-content-primary leading-relaxed outline-none focus:border-brand-primary"
                              />
                            </div>
                          </div>
                        )}
                      </div>
                    )}
                  </div>
                )}
              </>
            )}
          </section>
        </div>
      </div>

      {/* 新增学科弹窗 */}
      {creatingCat && (
        <div className="fixed inset-0 z-[1300] bg-black/55 backdrop-blur-xs flex items-center justify-center p-4">
          <form
            onSubmit={handleCreateCategory}
            className="w-full max-w-md rounded-2xl bg-white dark:bg-[#151921] border border-line-subtle shadow-2xl p-5 sm:p-6 space-y-4"
          >
            <div className="flex items-center justify-between pb-2 border-b border-line-subtle">
              <h2 className="text-base font-bold text-content-primary">新增自定义学科（存入 MySQL）</h2>
              <button
                type="button"
                onClick={() => setCreatingCat(false)}
                className="text-xs text-content-muted hover:text-content-primary"
              >
                取消
              </button>
            </div>

            {catModalErr && (
              <div className="px-3 py-2 rounded-xl bg-rose-500/10 border border-rose-500/30 text-xs text-rose-600 dark:text-rose-300">
                {catModalErr}
              </div>
            )}

            <div className="grid grid-cols-4 gap-3">
              <div className="col-span-3">
                <label className="block text-xs font-medium text-content-secondary mb-1">
                  学科名称 *
                </label>
                <input
                  type="text"
                  required
                  placeholder="例如：数学、物理、金融工程"
                  value={catName}
                  onChange={(e) => setCatName(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl border border-line-strong bg-surface-page text-sm text-content-primary outline-none focus:border-brand-primary"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-content-secondary mb-1">
                  图标
                </label>
                <input
                  type="text"
                  maxLength={6}
                  value={catIcon}
                  onChange={(e) => setCatIcon(e.target.value)}
                  className="w-full px-2.5 py-2 rounded-xl border border-line-strong bg-surface-page text-sm text-content-primary outline-none"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-medium text-content-secondary mb-1.5">
                学科代表色板
              </label>
              <div className="grid grid-cols-2 gap-2">
                {COURSE_THEMES.map((t) => (
                  <button
                    key={t.key}
                    type="button"
                    onClick={() => setCatThemeKey(t.key)}
                    className={`flex items-center gap-2 px-3 py-1.5 rounded-xl border text-xs transition ${
                      catThemeKey === t.key
                        ? 'border-brand-primary bg-brand-soft text-content-primary font-semibold'
                        : 'border-line-subtle bg-surface-muted/50 text-content-secondary'
                    }`}
                  >
                    <span className="w-2.5 h-2.5 rounded-full shrink-0" style={{ backgroundColor: t.accent }} />
                    <span className="truncate">{t.label}</span>
                  </button>
                ))}
              </div>
            </div>

            <div>
              <label className="block text-xs font-medium text-content-secondary mb-1">
                学科说明（可选）
              </label>
              <input
                type="text"
                placeholder="例如：高等数学、线性代数与概率统计专栏"
                value={catDesc}
                onChange={(e) => setCatDesc(e.target.value)}
                className="w-full px-3 py-2 rounded-xl border border-line-strong bg-surface-page text-xs text-content-primary outline-none"
              />
            </div>

            <div className="flex justify-end gap-2 pt-2 border-t border-line-subtle">
              <button
                type="button"
                onClick={() => setCreatingCat(false)}
                className="px-4 py-2 rounded-xl text-xs bg-surface-muted text-content-secondary"
              >
                取消
              </button>
              <button
                type="submit"
                disabled={submittingCat}
                className="px-5 py-2 rounded-xl text-xs font-semibold bg-brand-primary hover:bg-brand-hover text-content-inverse shadow-sm transition disabled:opacity-50"
              >
                {submittingCat ? '保存中...' : '确认添加学科'}
              </button>
            </div>
          </form>
        </div>
      )}

      {/* 新增课程弹窗 */}
      {creatingCourse && (
        <div className="fixed inset-0 z-[1300] bg-black/55 backdrop-blur-xs flex items-center justify-center p-4">
          <form
            onSubmit={handleCreateCourse}
            className="w-full max-w-lg rounded-2xl bg-white dark:bg-[#151921] border border-line-subtle shadow-2xl p-5 sm:p-6 space-y-4 max-h-[90vh] overflow-y-auto"
          >
            <div className="flex items-center justify-between pb-2 border-b border-line-subtle">
              <h2 className="text-base font-bold text-content-primary">新增零代码课程（存入 MySQL）</h2>
              <button
                type="button"
                onClick={() => setCreatingCourse(false)}
                className="text-xs text-content-muted hover:text-content-primary"
              >
                取消
              </button>
            </div>

            {courseModalErr && (
              <div className="px-3 py-2 rounded-xl bg-rose-500/10 border border-rose-500/30 text-xs text-rose-600 dark:text-rose-300">
                {courseModalErr}
              </div>
            )}

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div className="sm:col-span-2">
                <label className="block text-xs font-medium text-content-secondary mb-1">
                  课程名称 *
                </label>
                <input
                  type="text"
                  required
                  placeholder="例如：高等数学（微积分） / Rust 系统编程实战"
                  value={newTitle}
                  onChange={(e) => setNewTitle(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl border border-line-strong bg-surface-page text-sm text-content-primary outline-none focus:border-brand-primary"
                />
              </div>

              <div className="sm:col-span-2 space-y-2">
                <label className="block text-xs font-medium text-content-secondary">
                  所属学科分类（点选已有学科，或直接在下方添加新学科）
                </label>
                <div className="flex flex-wrap gap-1.5">
                  {allCategoryNames.map((cat) => (
                    <button
                      key={cat}
                      type="button"
                      onClick={() => {
                        setNewCategory(cat);
                        setQuickNewCategory('');
                      }}
                      className={`px-2.5 py-1 rounded-full text-xs border transition ${
                        newCategory === cat && !quickNewCategory.trim()
                          ? 'bg-brand-primary text-content-inverse border-brand-primary font-semibold'
                          : 'bg-surface-muted/60 border-line-subtle text-content-secondary hover:text-content-primary'
                      }`}
                    >
                      {cat}
                    </button>
                  ))}
                </div>
                <div className="flex items-center gap-2">
                  <input
                    type="text"
                    placeholder="或输入新学科名（如 数学 / 物理 / 设计）"
                    value={quickNewCategory}
                    onChange={(e) => setQuickNewCategory(e.target.value)}
                    className="flex-1 px-3 py-1.5 rounded-xl border border-line-strong bg-surface-page text-xs text-content-primary outline-none focus:border-brand-primary"
                  />
                  <button
                    type="button"
                    onClick={handleQuickAddDisciplineInModal}
                    disabled={!quickNewCategory.trim()}
                    className="px-3 py-1.5 rounded-xl text-xs font-medium bg-surface-muted hover:bg-brand-soft border border-line-subtle text-brand-primary disabled:opacity-45 shrink-0"
                  >
                    + 设为新学科
                  </button>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="block text-xs font-medium text-content-secondary mb-1">
                    徽章缩写
                  </label>
                  <input
                    type="text"
                    placeholder="如 高数"
                    maxLength={6}
                    value={newCode}
                    onChange={(e) => setNewCode(e.target.value)}
                    className="w-full px-2.5 py-2 rounded-xl border border-line-strong bg-surface-page text-xs text-content-primary outline-none"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-content-secondary mb-1">
                    图标
                  </label>
                  <input
                    type="text"
                    maxLength={6}
                    value={newIcon}
                    onChange={(e) => setNewIcon(e.target.value)}
                    className="w-full px-2.5 py-2 rounded-xl border border-line-strong bg-surface-page text-xs text-content-primary outline-none"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="block text-xs font-medium text-content-secondary mb-1">
                    英文/副标题
                  </label>
                  <input
                    type="text"
                    placeholder="如 CALCULUS"
                    value={newSubtitle}
                    onChange={(e) => setNewSubtitle(e.target.value)}
                    className="w-full px-3 py-2 rounded-xl border border-line-strong bg-surface-page text-xs text-content-primary outline-none"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-content-secondary mb-1">
                    预计学时
                  </label>
                  <input
                    type="number"
                    min={1}
                    max={500}
                    value={newHours}
                    onChange={(e) => setNewHours(Number(e.target.value) || 10)}
                    className="w-full px-3 py-2 rounded-xl border border-line-strong bg-surface-page text-xs text-content-primary outline-none"
                  />
                </div>
              </div>
            </div>

            <div>
              <label className="block text-xs font-medium text-content-secondary mb-1.5">
                封面配色风格（通用色板，任意学科可选）
              </label>
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
                {COURSE_THEMES.map((t) => (
                  <button
                    key={t.key}
                    type="button"
                    onClick={() => setNewThemeKey(t.key)}
                    className={`flex items-center gap-2 px-3 py-1.5 rounded-xl border text-xs transition ${
                      newThemeKey === t.key
                        ? 'border-brand-primary bg-brand-soft text-content-primary font-semibold'
                        : 'border-line-subtle bg-surface-muted/50 text-content-secondary'
                    }`}
                  >
                    <span className="w-2.5 h-2.5 rounded-full shrink-0" style={{ backgroundColor: t.accent }} />
                    <span className="truncate">{t.label}</span>
                  </button>
                ))}
              </div>
            </div>

            <div>
              <label className="block text-xs font-medium text-content-secondary mb-1">
                课程简介
              </label>
              <textarea
                rows={2}
                placeholder="一句话介绍本课程覆盖的核心知识点与学习目标..."
                value={newDesc}
                onChange={(e) => setNewDesc(e.target.value)}
                className="w-full px-3 py-2 rounded-xl border border-line-strong bg-surface-page text-xs text-content-primary outline-none"
              />
            </div>

            <div className="space-y-2 text-xs text-content-secondary">
              <label className="flex items-center gap-2 cursor-pointer">
                <input
                  type="checkbox"
                  checked={newCreateStarterChapter}
                  onChange={(e) => setNewCreateStarterChapter(e.target.checked)}
                />
                <span>自动创建「第 1 讲」双页示例讲义（创建后即可立刻打开翻书试读）</span>
              </label>
              <label className="flex items-center gap-2 cursor-pointer">
                <input
                  type="checkbox"
                  checked={newIsPublic}
                  onChange={(e) => setNewIsPublic(e.target.checked)}
                />
                <span>公开展示给全站学员</span>
              </label>
            </div>

            <div className="flex justify-end gap-2 pt-2 border-t border-line-subtle">
              <button
                type="button"
                onClick={() => setCreatingCourse(false)}
                className="px-4 py-2 rounded-xl text-xs bg-surface-muted text-content-secondary"
              >
                取消
              </button>
              <button
                type="submit"
                disabled={submittingNew}
                className="px-5 py-2 rounded-xl text-xs font-semibold bg-[#1F7A5C] hover:bg-[#19644b] text-white shadow-sm transition disabled:opacity-50"
              >
                {submittingNew ? '创建中...' : '确认创建课程'}
              </button>
            </div>
          </form>
        </div>
      )}

      <SiteFooter className="!py-3" />
    </div>
  );
}
