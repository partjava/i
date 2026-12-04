'use client';

import React, { useState, useEffect, useCallback } from 'react';
import { Card, Table, Tag, Popconfirm, Button, Input, Select, message } from 'antd';
import { SearchOutlined } from '@ant-design/icons';
import { Trash2 } from 'lucide-react';
import { adminApi, unwrap, formatBytes, formatDurationSeconds } from '../lib/adminApi';

interface PdfLibraryTabProps {
  onLogAdd?: (msg: string, type: 'INFO' | 'WARN' | 'SUCCESS') => void;
  onStatsDirty?: () => void;
}

export default function PdfLibraryTab({ onLogAdd, onStatsDirty }: PdfLibraryTabProps) {
  const [records, setRecords] = useState<any[]>([]);
  const [stats, setStats] = useState<any>({});
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);
  const [loading, setLoading] = useState(false);

  const [searchInput, setSearchInput] = useState('');
  const [searchQuery, setSearchQuery] = useState('');
  const [scope, setScope] = useState('all');

  useEffect(() => {
    const t = setTimeout(() => {
      setPage(1);
      setSearchQuery(searchInput.trim());
    }, 280);
    return () => clearTimeout(t);
  }, [searchInput]);

  const fetchBooks = useCallback(async () => {
    setLoading(true);
    try {
      const qs = new URLSearchParams({
        page: String(page),
        limit: String(pageSize),
        scope,
      });
      if (searchQuery) qs.set('search', searchQuery);
      const res = await adminApi(`/api/admin/pdf-books?${qs.toString()}`);
      const data = unwrap(res);
      setRecords(data?.records || []);
      setTotal(Number(data?.total || 0));
      setStats(data?.stats || {});
    } catch (e: any) {
      message.error(e?.message || '加载全站 PDF 图书失败');
    } finally {
      setLoading(false);
    }
  }, [page, pageSize, scope, searchQuery]);

  useEffect(() => {
    void fetchBooks();
  }, [fetchBooks]);

  const handleDelete = async (book: any) => {
    const isDemo = Boolean(book.isDemo);
    try {
      await adminApi(`/api/admin/pdf-books/${book.id}?allowDemo=${isDemo ? 'true' : 'false'}`, {
        method: 'DELETE',
      });
      message.success(`已下架并清理 PDF 磁盘文件《${book.title}》`);
      onLogAdd?.(`下架 PDF #${book.id}《${book.title}》`, 'WARN');
      onStatsDirty?.();
      await fetchBooks();
    } catch (e: any) {
      message.error(e?.message || '下架失败');
    }
  };

  return (
    <div className="space-y-4">
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
        {[
          { label: '全站 PDF 总藏书', val: stats?.totalBooks ?? 0, tone: 'text-brand-primary' },
          { label: '用户自传书目', val: stats?.userBooks ?? 0, tone: 'text-amber-600 dark:text-amber-300' },
          { label: '官方开源演示书', val: stats?.demoBooks ?? 0, tone: 'text-emerald-600 dark:text-emerald-400' },
          { label: '磁盘存储总占用', val: formatBytes(stats?.totalBytes), sub: `用户占 ${formatBytes(stats?.userBytes)}`, tone: 'text-sky-600 dark:text-sky-300' },
        ].map(item => (
          <Card key={item.label} bordered={false} size="small" className="bg-surface-raised border border-line-subtle rounded-xl">
            <div className="text-xs text-content-muted">{item.label}</div>
            <div className={`text-xl font-extrabold font-mono mt-1 ${item.tone}`}>{item.val}</div>
            {item.sub && <div className="text-[11px] text-content-muted mt-0.5">{item.sub}</div>}
          </Card>
        ))}
      </div>

      <Card
        title={<span className="text-content-primary font-bold">📚 全站 PDF 图书馆与磁盘存储监管</span>}
        extra={
          <div className="flex flex-wrap items-center gap-2">
            <Input
              prefix={<SearchOutlined />}
              placeholder="书名 / 文件名 / 分类 / 用户名..."
              value={searchInput}
              onChange={e => setSearchInput(e.target.value)}
              allowClear
              size="small"
              className="w-40 sm:w-56"
            />
            <Select
              size="small"
              value={scope}
              style={{ width: 120 }}
              onChange={v => { setPage(1); setScope(v); }}
              options={[
                { value: 'all', label: '全部来源' },
                { value: 'user', label: '仅用户自传' },
                { value: 'demo', label: '仅官方演示书' },
              ]}
            />
            <button
              onClick={() => void fetchBooks()}
              className="text-xs text-brand-primary bg-brand-soft hover:bg-surface-muted border border-line-subtle px-3 py-1 rounded-lg transition-colors"
            >
              刷新
            </button>
          </div>
        }
        bordered={false}
        className="bg-surface-raised border border-line-subtle rounded-2xl shadow-sm"
      >
        <Table
          loading={loading}
          dataSource={records}
          rowKey="id"
          scroll={{ x: 'max-content' }}
          pagination={{
            current: page,
            pageSize,
            total,
            showSizeChanger: true,
            pageSizeOptions: ['10', '20', '50'],
            showTotal: t => `共 ${t} 本书`,
            onChange: (p, ps) => {
              setPage(p);
              setPageSize(ps);
            },
          }}
          columns={[
            { title: 'ID', dataIndex: 'id', width: 64, render: v => <span className="font-mono text-brand-primary">#{v}</span> },
            {
              title: '书名 / 原始文件',
              key: 'title',
              render: (_: any, r: any) => (
                <div className="max-w-xs">
                  <div className="font-semibold text-content-primary truncate">{r.title}</div>
                  <div className="text-[11px] font-mono text-content-muted truncate">{r.originalFilename}</div>
                </div>
              )
            },
            {
              title: '来源类型',
              dataIndex: 'isDemo',
              render: (demo: any) => (
                <Tag color={demo ? 'green' : 'gold'}>{demo ? '官方演示' : '用户上传'}</Tag>
              )
            },
            {
              title: '上传者',
              key: 'user',
              render: (_: any, r: any) => (
                <span className="text-xs text-content-secondary">
                  {r.isDemo ? '平台内置' : (r.username ? `@${r.username}` : `UID-${r.userId}`)}
                </span>
              )
            },
            { title: '分类', dataIndex: 'category', render: v => <Tag>{v || '未分类'}</Tag> },
            { title: '体积', dataIndex: 'fileSize', render: v => <span className="font-mono text-xs">{formatBytes(v)}</span> },
            { title: '页数', dataIndex: 'pageCount', render: v => <span className="font-mono text-xs">{v || 1}p</span> },
            { title: '累计阅读', dataIndex: 'readingSeconds', render: v => <span className="text-xs text-content-muted">{formatDurationSeconds(v)}</span> },
            { title: '上传时间', dataIndex: 'createdAt', render: v => v ? new Date(v).toLocaleDateString('zh-CN') : '—' },
            {
              title: '合规操作',
              key: 'actions',
              render: (_: any, r: any) => (
                <Popconfirm
                  title={
                    r.isDemo
                      ? `「${r.title}」为官方演示书目，强制下架也会一并删除磁盘文件，确定继续吗？`
                      : `确认下架《${r.title}》？将同步删除服务器磁盘 PDF 与该书全部批注/书签。`
                  }
                  onConfirm={() => void handleDelete(r)}
                  okText="确认下架清理"
                  cancelText="取消"
                  okButtonProps={{ danger: true }}
                >
                  <Button
                    type="primary"
                    danger
                    ghost
                    size="small"
                    icon={<Trash2 size={12} className="inline mr-1" />}
                  >
                    {r.isDemo ? '强制下架' : '下架清理'}
                  </Button>
                </Popconfirm>
              )
            }
          ]}
        />
      </Card>
    </div>
  );
}
