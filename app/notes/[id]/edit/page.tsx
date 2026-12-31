'use client';
import { authHref } from '@shared/lib/auth-return';
import { useState, useEffect, useRef } from 'react';
import { useAuth } from '@shared/hooks/useAuth';
import { useRouter, useParams } from 'next/navigation';
import MarkdownEditor from '@shared/components/MarkdownEditor';

interface Note {
  _id: string;
  title: string;
  content: string;
  category: string;
  technology: string;
  subcategory: string;
  tags: string[];
  isPublic: boolean;
  parentId?: number | null;
  sortOrder?: number;
  isPinned?: boolean;
}

export default function EditNotePage() {
  const { data: session, status } = useAuth();
  const router = useRouter();
  const params = useParams();
  const [note, setNote] = useState<Note | null>(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [autoSaveEnabled, setAutoSaveEnabled] = useState(true);
  const [draftSavedAt, setDraftSavedAt] = useState<string | null>(null);
  const [pendingDraft, setPendingDraft] = useState<(Partial<Note> & { savedAt?: string }) | null>(null);
  const [linkCandidates, setLinkCandidates] = useState<Array<{ id: number; title: string }>>([]);
  const [selectedLinkTitle, setSelectedLinkTitle] = useState('');
  const dirtyRef = useRef(false);

  useEffect(() => {
    if (!session) return;
    fetch('/api/notes', { credentials: 'include' })
      .then((r) => r.json())
      .then((j) => {
        const list = Array.isArray(j?.data) ? j.data : [];
        setLinkCandidates(
          list
            .filter((item: any) => String(item.id) !== String(params.id) && item.title)
            .slice(0, 50)
            .map((item: any) => ({ id: item.id, title: item.title }))
        );
      })
      .catch(() => {});
  }, [session, params.id]);

  const draftStorageKey = params.id ? `note_draft_edit_${params.id}` : '';

  useEffect(() => {
    setAutoSaveEnabled(localStorage.getItem('autoSave') !== 'false');
    const onSettingsChange = (event: Event) => {
      const detail = (event as CustomEvent<Record<string, any>>).detail || {};
      if (typeof detail.autoSave === 'boolean') {
        setAutoSaveEnabled(detail.autoSave);
      }
    };
    window.addEventListener('partjava-settings-change', onSettingsChange);
    return () => window.removeEventListener('partjava-settings-change', onSettingsChange);
  }, []);

  const rememberReturnToMyNotes = () => {
    try {
      // 编辑页一定属于“我的笔记”语境
      sessionStorage.setItem('notes_view_mode', 'my');
      if (params.id) sessionStorage.setItem('notes_last_note_id_my', String(params.id));
    } catch {}
  };

  // 检查登录状态
  useEffect(() => {
    if (status === 'unauthenticated') {
      router.push(authHref());
    }
  }, [status, router]);

  // 获取笔记数据
  useEffect(() => {
    if (session && params.id) {
      fetchNote();
    }
  }, [session, params.id]);

  const fetchNote = async () => {
    try {
      const response = await fetch(`/api/notes/${params.id}`, {
        credentials: 'include',
      });
      if (response.ok) {
        const noteData = await response.json();
        const loadedNote = noteData.data || noteData.note; // API返回的是{success: true, data: Note}格式
        dirtyRef.current = false;
        setNote(loadedNote);
        if (loadedNote && params.id) {
          try {
            const rawDraft = localStorage.getItem(`note_draft_edit_${params.id}`);
            if (rawDraft) {
              const parsed = JSON.parse(rawDraft);
              if (
                parsed &&
                (parsed.title !== loadedNote.title || parsed.content !== loadedNote.content)
              ) {
                setPendingDraft(parsed);
              }
            }
          } catch {}
        }
      } else {
        setError('笔记不存在或无权限访问');
      }
    } catch (error) {
      setError('获取笔记失败');
      console.error('获取笔记失败:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!note) return;

    setSaving(true);
    setError('');

    try {
      const response = await fetch(`/api/notes/${params.id}`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
        },
        credentials: 'include',
        body: JSON.stringify(note),
      });

      if (response.ok) {
        if (draftStorageKey) {
          localStorage.removeItem(draftStorageKey);
        }
        setDraftSavedAt(null);
        dirtyRef.current = false;
        rememberReturnToMyNotes();
        router.push('/notes');
      } else {
        const data = await response.json();
        setError(data.error || '保存失败');
      }
    } catch (error) {
      setError('保存失败，请稍后重试');
      console.error('保存失败:', error);
    } finally {
      setSaving(false);
    }
  };

  const updateNote = (field: keyof Note, value: any) => {
    if (!note) return;
    dirtyRef.current = true;
    setNote({ ...note, [field]: value });
  };

  useEffect(() => {
    if (!note || !draftStorageKey || !autoSaveEnabled || !dirtyRef.current) return;
    const timer = setTimeout(() => {
      try {
        const savedAt = new Date().toLocaleTimeString('zh-CN', { hour12: false });
        localStorage.setItem(draftStorageKey, JSON.stringify({ ...note, savedAt }));
        setDraftSavedAt(savedAt);
      } catch {}
    }, 800);
    return () => clearTimeout(timer);
  }, [note, draftStorageKey, autoSaveEnabled]);

  if (status === 'loading' || loading) {
    return (
      <div className="p-8 flex justify-center">
        <div className="text-lg">加载中...</div>
      </div>
    );
  }

  if (!session) {
    return null;
  }

  if (error && !note) {
    return (
      <div className="p-8">
        <div className="bg-red-50 border border-red-200 text-red-600 px-4 py-3 rounded">
          {error}
        </div>
        <button
          onClick={() => {
            rememberReturnToMyNotes();
            router.push('/notes');
          }}
          className="mt-4 text-indigo-600 hover:text-indigo-800"
        >
          返回笔记列表
        </button>
      </div>
    );
  }

  if (!note) {
    return (
      <div className="p-8">
        <div className="text-center text-gray-500">笔记不存在</div>
      </div>
    );
  }

  return (
    <div className="p-8">
      <div className="max-w-4xl mx-auto">
        <div className="flex items-center justify-between mb-6">
          <div className="flex items-center gap-3">
            <h1 className="text-3xl font-bold">编辑笔记</h1>
            {autoSaveEnabled && draftSavedAt && (
              <span className="text-xs text-emerald-600 font-medium">
                ✓ 已自动保存草稿 {draftSavedAt}
              </span>
            )}
          </div>
          <button
            onClick={() => {
              rememberReturnToMyNotes();
              router.push('/notes');
            }}
            className="text-gray-600 hover:text-gray-800"
          >
            返回列表
          </button>
        </div>

        {pendingDraft && (
          <div className="mb-4 flex flex-wrap items-center justify-between gap-2 rounded-lg border border-amber-300 bg-amber-50 px-4 py-2.5 text-sm text-amber-800">
            <span>
              检测到本地未提交草稿{pendingDraft.savedAt ? `（${pendingDraft.savedAt}）` : ''}，是否恢复？
            </span>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => {
                  dirtyRef.current = true;
                  setNote((prev) =>
                    prev
                      ? {
                          ...prev,
                          title: pendingDraft.title ?? prev.title,
                          content: pendingDraft.content ?? prev.content,
                          category: pendingDraft.category ?? prev.category,
                          technology: pendingDraft.technology ?? prev.technology,
                          subcategory: pendingDraft.subcategory ?? prev.subcategory,
                          tags: Array.isArray(pendingDraft.tags) ? pendingDraft.tags : prev.tags,
                          isPublic:
                            typeof pendingDraft.isPublic === 'boolean'
                              ? pendingDraft.isPublic
                              : prev.isPublic,
                        }
                      : prev
                  );
                  setPendingDraft(null);
                }}
                className="px-3 py-1 rounded bg-amber-600 text-white hover:bg-amber-700 text-xs font-medium"
              >
                恢复草稿
              </button>
              <button
                type="button"
                onClick={() => {
                  if (draftStorageKey) localStorage.removeItem(draftStorageKey);
                  setPendingDraft(null);
                }}
                className="px-2.5 py-1 rounded border border-amber-400 hover:bg-amber-100 text-xs"
              >
                忽略
              </button>
            </div>
          </div>
        )}

        {error && (
          <div className="mb-6 bg-red-50 border border-red-200 text-red-600 px-4 py-3 rounded">
            {error}
          </div>
        )}

        <form onSubmit={handleSave} className="bg-white rounded-lg shadow-md p-6">
          <div className="space-y-6">
            {/* 标题 */}
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                标题 *
              </label>
              <input
                type="text"
                required
                value={note.title}
                onChange={(e) => updateNote('title', e.target.value)}
                className="w-full border border-gray-300 rounded-md px-3 py-2 focus:outline-none focus:ring-2 focus:ring-indigo-500"
                placeholder="请输入笔记标题"
              />
            </div>

            {/* 分类信息 */}
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  分类
                </label>
                <input
                  type="text"
                  value={note.category}
                  onChange={(e) => updateNote('category', e.target.value)}
                  className="w-full border border-gray-300 rounded-md px-3 py-2 focus:outline-none focus:ring-2 focus:ring-indigo-500"
                  placeholder="如：计算机"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  技术
                </label>
                <input
                  type="text"
                  value={note.technology}
                  onChange={(e) => updateNote('technology', e.target.value)}
                  className="w-full border border-gray-300 rounded-md px-3 py-2 focus:outline-none focus:ring-2 focus:ring-indigo-500"
                  placeholder="如：Python"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  子分类
                </label>
                <input
                  type="text"
                  value={note.subcategory}
                  onChange={(e) => updateNote('subcategory', e.target.value)}
                  className="w-full border border-gray-300 rounded-md px-3 py-2 focus:outline-none focus:ring-2 focus:ring-indigo-500"
                  placeholder="如：基础语法"
                />
              </div>
            </div>

            {/* 标签 */}
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                标签 (用逗号分隔)
              </label>
              <input
                type="text"
                value={(note.tags || []).join(', ')}
                onChange={(e) => updateNote('tags', e.target.value.split(',').map(tag => tag.trim()).filter(tag => tag))}
                className="w-full border border-gray-300 rounded-md px-3 py-2 focus:outline-none focus:ring-2 focus:ring-indigo-500"
                placeholder="如：基础, 语法, 入门"
              />
            </div>

            {/* 内容 */}
            <div>
              <div className="flex flex-wrap items-center justify-between gap-2 mb-2">
                <label className="block text-sm font-medium text-gray-700">
                  内容 * <span className="text-xs font-normal text-gray-400">（支持 [[笔记标题]] 双向链接）</span>
                </label>
                {linkCandidates.length > 0 && (
                  <div className="flex items-center gap-1.5">
                    <select
                      value={selectedLinkTitle}
                      onChange={(e) => {
                        const title = e.target.value;
                        if (!title) return;
                        updateNote('content', `${note.content || ''}\n[[${title}]] `);
                        setSelectedLinkTitle('');
                      }}
                      className="text-xs border border-gray-300 rounded-md px-2 py-1 bg-white text-gray-700"
                    >
                      <option value="">+ 插入 [[双链]] 到正文...</option>
                      {linkCandidates.map((c) => (
                        <option key={c.id} value={c.title}>
                          {c.title}
                        </option>
                      ))}
                    </select>
                  </div>
                )}
              </div>
              <MarkdownEditor 
                value={note.content} 
                onChange={(value) => updateNote('content', value)}
                placeholder="请输入笔记内容..."
                className="border border-gray-300 rounded-md"
              />
            </div>

            {/* 公开设置 */}
            <div className="flex items-center">
              <input
                type="checkbox"
                id="isPublic"
                checked={note.isPublic}
                onChange={(e) => updateNote('isPublic', e.target.checked)}
                className="mr-2 h-4 w-4 text-indigo-600 focus:ring-indigo-500 border-gray-300 rounded"
              />
              <label htmlFor="isPublic" className="text-sm font-medium text-gray-700">
                公开笔记（其他用户可以查看）
              </label>
            </div>

            {/* 操作按钮 */}
            <div className="flex justify-end space-x-4 pt-6 border-t">
              <button
                type="button"
                onClick={() => {
                  rememberReturnToMyNotes();
                  router.push('/notes');
                }}
                className="px-4 py-2 border border-gray-300 rounded-md text-gray-700 hover:bg-gray-50"
              >
                取消
              </button>
              <button
                type="submit"
                disabled={saving}
                className="px-4 py-2 bg-indigo-600 text-white rounded-md hover:bg-indigo-700 disabled:opacity-50"
              >
                {saving ? '保存中...' : '保存修改'}
              </button>
            </div>
          </div>
        </form>
      </div>
    </div>
  );
}