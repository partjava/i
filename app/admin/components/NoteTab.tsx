'use client';

import React, { useState, useEffect, useCallback } from 'react';
import { Card, Table, Tag, Popconfirm, Button, Input, Modal, Space, Select, message } from 'antd';
import { Trash2, Eye } from 'lucide-react';
import { SearchOutlined } from '@ant-design/icons';
import { adminApi, unwrap } from '../lib/adminApi';

interface NoteRecord {
  id: number;
  title: string;
  content: string;
  category: string;
  technology?: string;
  isPublic?: boolean;
  authorId: number;
  authorName?: string;
  author_name?: string;
  createdAt: string;
  updatedAt: string;
}

interface NoteTabProps {
  onLogAdd?: (msg: string, type: 'INFO' | 'WARN' | 'SUCCESS') => void;
  onStatsDirty?: () => void;
}

function getAuthorDisplay(record: NoteRecord) {
  const name = record.authorName || record.author_name;
  return name ? `@${name}` : `UID-${record.authorId}`;
}

export default function NoteTab({ onLogAdd, onStatsDirty }: NoteTabProps) {
  const [notes, setNotes] = useState<NoteRecord[]>([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);
  const [loading, setLoading] = useState(false);

  const [searchInput, setSearchInput] = useState('');
  const [searchQuery, setSearchQuery] = useState('');
  const [visibility, setVisibility] = useState<string>('');
  const [previewNote, setPreviewNote] = useState<NoteRecord | null>(null);

  useEffect(() => {
    const t = setTimeout(() => {
      setPage(1);
      setSearchQuery(searchInput.trim());
    }, 280);
    return () => clearTimeout(t);
  }, [searchInput]);

  const fetchNotes = useCallback(async () => {
    setLoading(true);
    try {
      const qs = new URLSearchParams({
        page: String(page),
        limit: String(pageSize),
      });
      if (searchQuery) qs.set('search', searchQuery);
      if (visibility) qs.set('visibility', visibility);
      const res = await adminApi(`/api/admin/notes?${qs.toString()}`);
      const pageData = unwrap(res);
      setNotes(pageData?.records || []);
      setTotal(Number(pageData?.total || 0));
    } catch (e: any) {
      message.error(e?.message || '加载笔记列表失败');
    } finally {
      setLoading(false);
    }
  }, [page, pageSize, searchQuery, visibility]);

  useEffect(() => {
    void fetchNotes();
  }, [fetchNotes]);

  const handleDeleteNote = async (record: NoteRecord) => {
    try {
      await adminApi(`/api/admin/notes/${record.id}`, { method: 'DELETE' });
      message.success(`笔记 #${record.id} 已删除`);
      onLogAdd?.(`删除笔记 ID: ${record.id}《${record.title}》`, 'WARN');
      onStatsDirty?.();
      await fetchNotes();
    } catch (e: any) {
      message.error(e?.message || '删除笔记失败');
    }
  };

  const handleToggleNotePublic = async (record: NoteRecord) => {
    const nextPublic = !record.isPublic;
    try {
      await adminApi(`/api/admin/notes/${record.id}/visibility`, {
        method: 'PUT',
        body: JSON.stringify({ isPublic: nextPublic }),
      });
      setNotes(prev => prev.map(n => (n.id === record.id ? { ...n, isPublic: nextPublic } : n)));
      message.success(`笔记已设为${nextPublic ? '公开共享' : '私人笔记'}`);
      onLogAdd?.(`切换笔记 #${record.id} 可见性 -> ${nextPublic ? '公开' : '私有'}`, 'INFO');
      onStatsDirty?.();
    } catch (e: any) {
      message.error(e?.message || '修改笔记可见性失败');
    }
  };

  return (
    <Card
      title={<span className="text-content-primary font-bold">📝 全站随堂笔记内容与分享合规性审核</span>}
      extra={
        <div className="flex flex-wrap items-center gap-2">
          <Input
            prefix={<SearchOutlined />}
            placeholder="标题 / 分类 / 笔记ID / 作者ID..."
            value={searchInput}
            onChange={e => setSearchInput(e.target.value)}
            allowClear
            size="small"
            className="w-40 sm:w-56"
          />
          <Select
            size="small"
            value={visibility}
            style={{ width: 112 }}
            onChange={v => { setPage(1); setVisibility(v); }}
            options={[
              { value: '', label: '全部状态' },
              { value: 'public', label: '🌐 公开共享' },
              { value: 'private', label: '🔒 私人笔记' },
            ]}
          />
          <button
            onClick={() => void fetchNotes()}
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
        dataSource={notes}
        rowKey="id"
        scroll={{ x: 'max-content' }}
        pagination={{
          current: page,
          pageSize,
          total,
          showSizeChanger: true,
          pageSizeOptions: ['10', '20', '50'],
          showTotal: t => `共 ${t} 篇笔记`,
          onChange: (p, ps) => {
            setPage(p);
            setPageSize(ps);
          },
        }}
        columns={[
          { title: '笔记ID', dataIndex: 'id', key: 'id', width: 72, render: (val: number) => <span className="font-mono text-brand-primary">#{val}</span> },
          { title: '笔记标题', dataIndex: 'title', key: 'title', render: (text: string) => <span className="font-semibold text-content-primary">{text}</span> },
          { title: '作者', key: 'author', render: (_: any, record: NoteRecord) => <span className="text-content-secondary">{getAuthorDisplay(record)}</span> },
          { title: '所属分类', dataIndex: 'category', key: 'category', render: (text: string) => text || '—' },
          { title: '更新日期', dataIndex: 'updatedAt', key: 'updatedAt', render: (val: string) => val ? new Date(val).toLocaleDateString('zh-CN') : '—' },
          {
            title: '共享类型',
            dataIndex: 'isPublic',
            key: 'isPublic',
            render: (isPublic: boolean, record: NoteRecord) => (
              <Tag
                color={isPublic ? 'blue' : 'default'}
                style={{ cursor: 'pointer' }}
                onClick={() => void handleToggleNotePublic(record)}
              >
                {isPublic ? '🌐 公开共享' : '🔒 私人笔记'}
              </Tag>
            )
          },
          {
            title: '审核控制',
            key: 'actions',
            render: (_: any, record: NoteRecord) => (
              <Space size="small">
                <Button
                  size="small"
                  icon={<Eye size={12} className="inline mr-1" />}
                  onClick={() => setPreviewNote(record)}
                >
                  预览内容
                </Button>
                <Popconfirm
                  title="确定要物理删除该学员的这篇随堂笔记吗？删除后将无法恢复。"
                  onConfirm={() => void handleDeleteNote(record)}
                  okText="确认下架删除"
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
                    违规下架
                  </Button>
                </Popconfirm>
              </Space>
            )
          }
        ]}
      />
      <Modal
        title={previewNote ? `笔记预览 #${previewNote.id}: ${previewNote.title}` : ''}
        open={previewNote !== null}
        onCancel={() => setPreviewNote(null)}
        footer={[
          <Button key="close" type="primary" onClick={() => setPreviewNote(null)}>关闭</Button>
        ]}
        width={680}
      >
        {previewNote && (
          <div className="space-y-3 text-content-secondary text-sm">
            <div className="flex flex-wrap items-center gap-2 text-xs text-content-muted">
              <span>作者: {getAuthorDisplay(previewNote)}</span>
              <span>•</span>
              <span>分类: {previewNote.category || '—'}</span>
              {previewNote.technology && (
                <>
                  <span>•</span>
                  <span>技术栈: {previewNote.technology}</span>
                </>
              )}
              <Tag color={previewNote.isPublic ? 'blue' : 'default'}>
                {previewNote.isPublic ? '公开' : '私有'}
              </Tag>
            </div>
            <div className="p-3 rounded-xl bg-surface-muted border border-line-subtle text-content-primary whitespace-pre-wrap max-h-[380px] overflow-y-auto leading-relaxed">
              {previewNote.content || '(无正文内容)'}
            </div>
          </div>
        )}
      </Modal>
    </Card>
  );
}
