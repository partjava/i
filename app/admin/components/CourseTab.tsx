'use client';

import React, { useState, useEffect, useCallback } from 'react';
import { Card, Table, Tag, Popconfirm, Button, Input, Select, Tabs, Space, message } from 'antd';
import { SearchOutlined } from '@ant-design/icons';
import { Trash2, ExternalLink, BookMarked, Layers } from 'lucide-react';
import { adminApi, unwrap } from '../lib/adminApi';

interface CourseTabProps {
  onLogAdd?: (msg: string, type: 'INFO' | 'WARN' | 'SUCCESS') => void;
  onStatsDirty?: () => void;
}

export default function CourseTab({ onLogAdd, onStatsDirty }: CourseTabProps) {
  const [courses, setCourses] = useState<any[]>([]);
  const [categories, setCategories] = useState<any[]>([]);
  const [stats, setStats] = useState<any>({});
  const [loading, setLoading] = useState(false);

  const [searchInput, setSearchInput] = useState('');
  const [searchQuery, setSearchQuery] = useState('');
  const [visibility, setVisibility] = useState('all');

  useEffect(() => {
    const t = setTimeout(() => setSearchQuery(searchInput.trim()), 250);
    return () => clearTimeout(t);
  }, [searchInput]);

  const fetchCourses = useCallback(async () => {
    setLoading(true);
    try {
      const qs = new URLSearchParams({ visibility });
      if (searchQuery) qs.set('search', searchQuery);
      const res = await adminApi(`/api/admin/courses?${qs.toString()}`);
      const data = unwrap(res);
      setCourses(data?.courses || []);
      setCategories(data?.categories || []);
      setStats(data?.stats || {});
    } catch (e: any) {
      message.error(e?.message || '加载自建课程失败');
    } finally {
      setLoading(false);
    }
  }, [searchQuery, visibility]);

  useEffect(() => {
    void fetchCourses();
  }, [fetchCourses]);

  const handleToggleVisibility = async (record: any) => {
    const nextPublic = !record.isPublic;
    try {
      await adminApi(`/api/admin/courses/${record.id}/visibility`, {
        method: 'PUT',
        body: JSON.stringify({ isPublic: nextPublic }),
      });
      message.success(`课程《${record.title}》已${nextPublic ? '恢复公开' : '下架设为私密'}`);
      onLogAdd?.(`切换课程 #${record.id} 可见性 -> ${nextPublic ? '公开' : '私密'}`, 'INFO');
      onStatsDirty?.();
      await fetchCourses();
    } catch (e: any) {
      message.error(e?.message || '修改课程状态失败');
    }
  };

  const handleDeleteCourse = async (record: any) => {
    try {
      await adminApi(`/api/admin/courses/${record.id}`, { method: 'DELETE' });
      message.success(`已删除自建课程《${record.title}》`);
      onLogAdd?.(`删除自建课程 #${record.id}《${record.title}》`, 'WARN');
      onStatsDirty?.();
      await fetchCourses();
    } catch (e: any) {
      message.error(e?.message || '删除课程失败');
    }
  };

  const handleDeleteCategory = async (cat: any) => {
    try {
      await adminApi(`/api/admin/courses/categories/${cat.id}`, { method: 'DELETE' });
      message.success(`已删除空学科「${cat.name}」`);
      onLogAdd?.(`删除自定义学科 #${cat.id}「${cat.name}」`, 'WARN');
      onStatsDirty?.();
      await fetchCourses();
    } catch (e: any) {
      message.error(e?.message || '删除学科失败（请先清理该学科下的课程）');
    }
  };

  return (
    <div className="space-y-4">
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
        {[
          { label: '自建翻书课程', val: stats?.totalCourses ?? 0, tone: 'text-brand-primary' },
          { label: '已公开展示', val: stats?.publicCourses ?? 0, tone: 'text-emerald-600 dark:text-emerald-400' },
          { label: '累计双页讲义章', val: stats?.totalChapters ?? 0, tone: 'text-amber-600 dark:text-amber-300' },
          { label: '自定义学科数', val: stats?.totalCategories ?? 0, tone: 'text-sky-600 dark:text-sky-300' },
        ].map(item => (
          <Card key={item.label} bordered={false} size="small" className="bg-surface-raised border border-line-subtle rounded-xl">
            <div className="text-xs text-content-muted">{item.label}</div>
            <div className={`text-xl font-extrabold font-mono mt-1 ${item.tone}`}>{item.val}</div>
          </Card>
        ))}
      </div>

      <Card
        title={<span className="text-content-primary font-bold">📖 自建双页翻书课程与学科分类管理</span>}
        extra={
          <div className="flex flex-wrap items-center gap-2">
            <Input
              prefix={<SearchOutlined />}
              placeholder="课程标题 / slug / 作者 / 学科..."
              value={searchInput}
              onChange={e => setSearchInput(e.target.value)}
              allowClear
              size="small"
              className="w-40 sm:w-56"
            />
            <Select
              size="small"
              value={visibility}
              style={{ width: 108 }}
              onChange={setVisibility}
              options={[
                { value: 'all', label: '全部状态' },
                { value: 'public', label: '🌐 已公开' },
                { value: 'private', label: '🔒 已私密' },
              ]}
            />
            <button
              onClick={() => void fetchCourses()}
              className="text-xs text-brand-primary bg-brand-soft hover:bg-surface-muted border border-line-subtle px-3 py-1 rounded-lg transition-colors"
            >
              刷新
            </button>
          </div>
        }
        bordered={false}
        className="bg-surface-raised border border-line-subtle rounded-2xl shadow-sm"
      >
        <Tabs
          items={[
            {
              key: 'courses',
              label: (
                <span className="inline-flex items-center gap-1.5">
                  <BookMarked size={14} /> 自建课程列表 ({courses.length})
                </span>
              ),
              children: (
                <Table
                  loading={loading}
                  dataSource={courses}
                  rowKey="id"
                  scroll={{ x: 'max-content' }}
                  pagination={{ pageSize: 10 }}
                  columns={[
                    { title: 'ID', dataIndex: 'id', width: 64, render: v => <span className="font-mono text-brand-primary">#{v}</span> },
                    {
                      title: '课程',
                      key: 'title',
                      render: (_: any, r: any) => (
                        <div>
                          <div className="font-semibold text-content-primary">
                            <span className="mr-1.5">{r.icon || '📘'}</span>
                            {r.title}
                          </div>
                          <div className="text-[11px] font-mono text-content-muted">{r.slug}</div>
                        </div>
                      )
                    },
                    { title: '所属学科', dataIndex: 'category', render: v => <Tag color="blue">{v || '未分类'}</Tag> },
                    {
                      title: '创作者',
                      key: 'author',
                      render: (_: any, r: any) => (
                        <span className="text-xs text-content-secondary">
                          {r.authorName || `UID-${r.authorId}`}
                        </span>
                      )
                    },
                    { title: '章节数', dataIndex: 'chapterCount', render: v => <span className="font-mono">{v ?? 0} 讲</span> },
                    {
                      title: '可见性',
                      dataIndex: 'isPublic',
                      render: (pub: boolean, r: any) => (
                        <Tag
                          color={pub ? 'green' : 'default'}
                          style={{ cursor: 'pointer' }}
                          onClick={() => void handleToggleVisibility(r)}
                        >
                          {pub ? '🌐 公开中' : '🔒 私密/下架'}
                        </Tag>
                      )
                    },
                    {
                      title: '操作',
                      key: 'actions',
                      render: (_: any, r: any) => (
                        <Space size="small">
                          <a
                            href={`/study/course/${r.slug}`}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="inline-flex items-center gap-1 px-2 py-1 rounded border border-line-subtle text-xs text-brand-primary hover:bg-surface-muted"
                          >
                            预览 <ExternalLink size={11} />
                          </a>
                          <Button size="small" onClick={() => void handleToggleVisibility(r)}>
                            {r.isPublic ? '设为私密' : '设为公开'}
                          </Button>
                          <Popconfirm
                            title={`确认永久删除课程《${r.title}》及全部分页讲义？`}
                            onConfirm={() => void handleDeleteCourse(r)}
                            okText="确认删除"
                            cancelText="取消"
                            okButtonProps={{ danger: true }}
                          >
                            <Button type="primary" danger ghost size="small" icon={<Trash2 size={12} className="inline mr-1" />}>
                              删除
                            </Button>
                          </Popconfirm>
                        </Space>
                      )
                    }
                  ]}
                />
              )
            },
            {
              key: 'categories',
              label: (
                <span className="inline-flex items-center gap-1.5">
                  <Layers size={14} /> 自定义学科分类 ({categories.length})
                </span>
              ),
              children: (
                <Table
                  loading={loading}
                  dataSource={categories}
                  rowKey="id"
                  scroll={{ x: 'max-content' }}
                  pagination={{ pageSize: 10 }}
                  columns={[
                    { title: 'ID', dataIndex: 'id', width: 64, render: v => <span className="font-mono text-brand-primary">#{v}</span> },
                    {
                      title: '学科名称',
                      key: 'name',
                      render: (_: any, c: any) => (
                        <span className="font-semibold text-content-primary">
                          <span className="mr-1.5">{c.icon || '📚'}</span>{c.name}
                        </span>
                      )
                    },
                    { title: '主题色', dataIndex: 'themeKey', render: v => <Tag>{v}</Tag> },
                    { title: '排序', dataIndex: 'sortOrder', width: 72 },
                    { title: '简介', dataIndex: 'description', render: v => <span className="text-xs text-content-muted">{v || '—'}</span> },
                    {
                      title: '清理',
                      key: 'del',
                      render: (_: any, c: any) => (
                        <Popconfirm
                          title="仅支持删除名下无任何课程的空学科，确认清理？"
                          onConfirm={() => void handleDeleteCategory(c)}
                          okText="确认删除"
                          cancelText="取消"
                          okButtonProps={{ danger: true }}
                        >
                          <Button type="primary" danger ghost size="small" icon={<Trash2 size={12} className="inline mr-1" />}>
                            删除空学科
                          </Button>
                        </Popconfirm>
                      )
                    }
                  ]}
                />
              )
            }
          ]}
        />
      </Card>
    </div>
  );
}
