'use client';

import React, { useState, useEffect, useCallback } from 'react';
import { Card, Table, Tag, Popconfirm, Button, Input, message } from 'antd';
import { SearchOutlined } from '@ant-design/icons';
import { Trash2, ExternalLink } from 'lucide-react';
import { adminApi, unwrap } from '../lib/adminApi';

interface CommentRecord {
  id: number;
  noteId: number;
  noteTitle?: string;
  userId: number;
  username?: string;
  nickname?: string;
  content: string;
  parentId?: number | null;
  createdAt: string;
}

interface CommentTabProps {
  onLogAdd?: (msg: string, type: 'INFO' | 'WARN' | 'SUCCESS') => void;
  onStatsDirty?: () => void;
}

export default function CommentTab({ onLogAdd, onStatsDirty }: CommentTabProps) {
  const [records, setRecords] = useState<CommentRecord[]>([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);
  const [loading, setLoading] = useState(false);

  const [searchInput, setSearchInput] = useState('');
  const [searchQuery, setSearchQuery] = useState('');

  useEffect(() => {
    const t = setTimeout(() => {
      setPage(1);
      setSearchQuery(searchInput.trim());
    }, 280);
    return () => clearTimeout(t);
  }, [searchInput]);

  const fetchComments = useCallback(async () => {
    setLoading(true);
    try {
      const qs = new URLSearchParams({
        page: String(page),
        limit: String(pageSize),
      });
      if (searchQuery) qs.set('search', searchQuery);
      const res = await adminApi(`/api/admin/comments?${qs.toString()}`);
      const data = unwrap(res);
      setRecords(data?.records || []);
      setTotal(Number(data?.total || 0));
    } catch (e: any) {
      message.error(e?.message || '加载评论列表失败');
    } finally {
      setLoading(false);
    }
  }, [page, pageSize, searchQuery]);

  useEffect(() => {
    void fetchComments();
  }, [fetchComments]);

  const handleDelete = async (record: CommentRecord) => {
    try {
      await adminApi(`/api/admin/comments/${record.id}`, { method: 'DELETE' });
      message.success(`已删除评论 #${record.id}`);
      onLogAdd?.(`删除评论 #${record.id}（笔记 #${record.noteId}）`, 'WARN');
      onStatsDirty?.();
      await fetchComments();
    } catch (e: any) {
      message.error(e?.message || '删除评论失败');
    }
  };

  return (
    <Card
      title={<span className="text-content-primary font-bold">💬 全站社区评论流与违规清理</span>}
      extra={
        <div className="flex flex-wrap items-center gap-2">
          <Input
            prefix={<SearchOutlined />}
            placeholder="搜索评论内容 / 用户名 / 笔记..."
            value={searchInput}
            onChange={e => setSearchInput(e.target.value)}
            allowClear
            size="small"
            className="w-44 sm:w-60"
          />
          <button
            onClick={() => void fetchComments()}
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
          showTotal: t => `共 ${t} 条评论`,
          onChange: (p, ps) => {
            setPage(p);
            setPageSize(ps);
          },
        }}
        columns={[
          { title: 'ID', dataIndex: 'id', key: 'id', width: 68, render: v => <span className="font-mono text-brand-primary">#{v}</span> },
          {
            title: '层级',
            dataIndex: 'parentId',
            key: 'parentId',
            width: 82,
            render: (pid: number | null) => (
              <Tag color={pid ? 'purple' : 'blue'}>{pid ? `回复#${pid}` : '主评论'}</Tag>
            )
          },
          {
            title: '评论正文',
            dataIndex: 'content',
            key: 'content',
            render: (text: string) => (
              <div className="max-w-md text-xs text-content-primary whitespace-pre-wrap break-words line-clamp-3">
                {text}
              </div>
            )
          },
          {
            title: '评论者',
            key: 'user',
            render: (_: any, r: CommentRecord) => (
              <span className="text-xs text-content-secondary">
                {r.username ? `@${r.username}` : `UID-${r.userId}`}
              </span>
            )
          },
          {
            title: '所属笔记',
            key: 'note',
            render: (_: any, r: CommentRecord) => (
              <a
                href={`/notes/${r.noteId}`}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1 text-xs text-brand-primary hover:underline max-w-[200px] truncate"
              >
                <span className="truncate">{r.noteTitle || `笔记 #${r.noteId}`}</span>
                <ExternalLink size={11} className="shrink-0" />
              </a>
            )
          },
          {
            title: '时间',
            dataIndex: 'createdAt',
            key: 'createdAt',
            render: v => v ? new Date(v).toLocaleString('zh-CN', { month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit' }) : '—'
          },
          {
            title: '操作',
            key: 'actions',
            render: (_: any, r: CommentRecord) => (
              <Popconfirm
                title={r.parentId ? '确认删除这条回复？' : '确认删除该评论及名下所有子回复？'}
                onConfirm={() => void handleDelete(r)}
                okText="确认删除"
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
                  删除
                </Button>
              </Popconfirm>
            )
          }
        ]}
      />
    </Card>
  );
}
