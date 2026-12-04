'use client';

import React, { useState, useEffect, useCallback } from 'react';
import dynamic from 'next/dynamic';
import { Card, Table, Tag, Popconfirm, Button, Input, Modal, Space, message } from 'antd';
import { SearchOutlined } from '@ant-design/icons';
import { Trash2, Eye, Bot, User } from 'lucide-react';
import { adminApi, unwrap } from '../lib/adminApi';

const ReactECharts = dynamic(() => import('echarts-for-react'), { ssr: false });

interface AiUsageTabProps {
  isDark?: boolean;
  onLogAdd?: (msg: string, type: 'INFO' | 'WARN' | 'SUCCESS') => void;
  onStatsDirty?: () => void;
}

export default function AiUsageTab({ isDark = false, onLogAdd, onStatsDirty }: AiUsageTabProps) {
  const [summary, setSummary] = useState<any>({});
  const [records, setRecords] = useState<any[]>([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);
  const [loading, setLoading] = useState(false);

  const [searchInput, setSearchInput] = useState('');
  const [searchQuery, setSearchQuery] = useState('');

  const [viewConv, setViewConv] = useState<any | null>(null);
  const [viewMessages, setViewMessages] = useState<any[]>([]);
  const [viewLoading, setViewLoading] = useState(false);

  useEffect(() => {
    const t = setTimeout(() => {
      setPage(1);
      setSearchQuery(searchInput.trim());
    }, 280);
    return () => clearTimeout(t);
  }, [searchInput]);

  const fetchUsage = useCallback(async () => {
    setLoading(true);
    try {
      const qs = new URLSearchParams({
        page: String(page),
        limit: String(pageSize),
      });
      if (searchQuery) qs.set('search', searchQuery);
      const res = await adminApi(`/api/admin/ai-usage?${qs.toString()}`);
      const data = unwrap(res);
      setSummary(data?.summary || {});
      setRecords(data?.conversations?.records || []);
      setTotal(Number(data?.conversations?.total || 0));
    } catch (e: any) {
      message.error(e?.message || '加载 AI 用量统计失败');
    } finally {
      setLoading(false);
    }
  }, [page, pageSize, searchQuery]);

  useEffect(() => {
    void fetchUsage();
  }, [fetchUsage]);

  const openMessagesModal = async (conv: any) => {
    setViewConv(conv);
    setViewMessages([]);
    setViewLoading(true);
    try {
      const res = await adminApi(`/api/admin/ai-usage/conversations/${conv.id}/messages`);
      setViewMessages(unwrap(res) || []);
    } catch (e: any) {
      message.error(e?.message || '加载对话详情失败');
    } finally {
      setViewLoading(false);
    }
  };

  const handleDeleteConv = async (conv: any) => {
    try {
      await adminApi(`/api/admin/ai-usage/conversations/${conv.id}`, { method: 'DELETE' });
      message.success(`已删除 AI 会话 #${conv.id}`);
      onLogAdd?.(`删除 AI 对话归档 #${conv.id}《${conv.title}》`, 'WARN');
      onStatsDirty?.();
      await fetchUsage();
    } catch (e: any) {
      message.error(e?.message || '删除会话失败');
    }
  };

  const axisColor = isDark ? '#94A3B8' : '#64748B';
  const gridColor = isDark ? '#252D3A' : '#E2E8F0';
  const dailyTrend = Array.isArray(summary?.dailyTrend) ? summary.dailyTrend : [];

  const trendOption = {
    backgroundColor: 'transparent',
    tooltip: { trigger: 'axis' },
    legend: {
      top: 0,
      data: ['新增会话数', 'AI 交互消息数'],
      textStyle: { color: axisColor },
    },
    grid: { top: 32, left: '3%', right: '3%', bottom: '4%', containLabel: true },
    xAxis: {
      type: 'category',
      data: dailyTrend.map((d: any) => d.day),
      axisLabel: { color: axisColor },
    },
    yAxis: {
      type: 'value',
      minInterval: 1,
      axisLabel: { color: axisColor },
      splitLine: { lineStyle: { color: gridColor } },
    },
    series: [
      {
        name: '新增会话数',
        type: 'bar',
        barMaxWidth: 28,
        itemStyle: { color: isDark ? '#D4AD72' : '#1B3B6F', borderRadius: [6, 6, 0, 0] },
        data: dailyTrend.map((d: any) => Number(d.conversations || 0)),
      },
      {
        name: 'AI 交互消息数',
        type: 'line',
        smooth: true,
        itemStyle: { color: '#2F855A' },
        lineStyle: { width: 2.5, color: '#2F855A' },
        data: dailyTrend.map((d: any) => Number(d.messages || 0)),
      },
    ],
  };

  return (
    <div className="space-y-4">
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
        {[
          { label: '累计归档会话', val: summary?.totalConversations ?? 0, tone: 'text-brand-primary' },
          {
            label: '累计对话消息',
            val: summary?.totalMessages ?? 0,
            sub: `提问 ${summary?.userMessages ?? 0} / 回答 ${summary?.assistantMessages ?? 0}`,
            tone: 'text-emerald-600 dark:text-emerald-400',
          },
          { label: '今日新增消息', val: summary?.todayMessages ?? 0, tone: 'text-amber-600 dark:text-amber-300' },
          { label: '近7日活跃 AI 学员', val: summary?.activeAiUsers7d ?? 0, tone: 'text-sky-600 dark:text-sky-300' },
        ].map(item => (
          <Card key={item.label} bordered={false} size="small" className="bg-surface-raised border border-line-subtle rounded-xl">
            <div className="text-xs text-content-muted">{item.label}</div>
            <div className={`text-xl font-extrabold font-mono mt-1 ${item.tone}`}>{item.val}</div>
            {item.sub && <div className="text-[11px] text-content-muted mt-0.5">{item.sub}</div>}
          </Card>
        ))}
      </div>

      <Card
        title={<span className="text-content-primary font-bold flex items-center gap-2"><Bot size={16} className="text-[#D4AD72]" /> 近 7 天 AI 会话与消息调用趋势</span>}
        bordered={false}
        className="bg-surface-raised border border-line-subtle rounded-2xl shadow-sm"
      >
        <ReactECharts option={trendOption} style={{ height: '220px' }} />
      </Card>

      <Card
        title={<span className="text-content-primary font-bold">🤖 全站 AI 对话归档审计列表</span>}
        extra={
          <div className="flex flex-wrap items-center gap-2">
            <Input
              prefix={<SearchOutlined />}
              placeholder="搜索会话标题 / 用户名..."
              value={searchInput}
              onChange={e => setSearchInput(e.target.value)}
              allowClear
              size="small"
              className="w-40 sm:w-56"
            />
            <button
              onClick={() => void fetchUsage()}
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
            showTotal: t => `共 ${t} 条归档会话`,
            onChange: (p, ps) => {
              setPage(p);
              setPageSize(ps);
            },
          }}
          columns={[
            { title: 'ID', dataIndex: 'id', width: 64, render: v => <span className="font-mono text-brand-primary">#{v}</span> },
            {
              title: '会话标题与首问摘要',
              key: 'title',
              render: (_: any, r: any) => (
                <div className="max-w-md">
                  <div className="font-semibold text-content-primary truncate">{r.title || '未命名会话'}</div>
                  {r.firstPrompt && (
                    <div className="text-[11px] text-content-muted truncate">{r.firstPrompt}</div>
                  )}
                </div>
              )
            },
            {
              title: '学员',
              key: 'user',
              render: (_: any, r: any) => (
                <span className="text-xs text-content-secondary">
                  {r.username ? `@${r.username}` : `UID-${r.userId}`}
                </span>
              )
            },
            {
              title: '消息数',
              dataIndex: 'messageCount',
              render: v => <Tag color="blue">{v ?? 0} 条</Tag>
            },
            {
              title: '最后活跃',
              dataIndex: 'updatedAt',
              render: v => v ? new Date(v).toLocaleString('zh-CN', { month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit' }) : '—'
            },
            {
              title: '审核操作',
              key: 'actions',
              render: (_: any, r: any) => (
                <Space size="small">
                  <Button
                    size="small"
                    icon={<Eye size={12} className="inline mr-1" />}
                    onClick={() => void openMessagesModal(r)}
                  >
                    查看对话
                  </Button>
                  <Popconfirm
                    title={`确认删除 AI 会话 #${r.id} 及其全部消息记录？`}
                    onConfirm={() => void handleDeleteConv(r)}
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
      </Card>

      <Modal
        title={viewConv ? `AI 对话记录 #${viewConv.id}: ${viewConv.title || '未命名会话'}` : '对话记录'}
        open={viewConv !== null}
        onCancel={() => setViewConv(null)}
        footer={[
          <Button key="close" type="primary" onClick={() => setViewConv(null)}>关闭</Button>
        ]}
        width={720}
      >
        {viewLoading ? (
          <div className="py-8 text-center text-xs text-content-muted">正在加载消息记录...</div>
        ) : viewMessages.length === 0 ? (
          <div className="py-8 text-center text-xs text-content-muted">该会话暂无消息记录</div>
        ) : (
          <div className="space-y-3 max-h-[420px] overflow-y-auto pr-1">
            {viewMessages.map(m => {
              const isUser = m.role === 'user';
              return (
                <div
                  key={m.id}
                  className={`p-3 rounded-xl border text-xs leading-relaxed ${
                    isUser
                      ? 'bg-brand-soft/60 border-line-strong text-content-primary'
                      : 'bg-surface-muted border-line-subtle text-content-primary'
                  }`}
                >
                  <div className="flex items-center justify-between text-[11px] text-content-muted mb-1.5">
                    <span className="inline-flex items-center gap-1 font-semibold">
                      {isUser ? <User size={12} /> : <Bot size={12} className="text-[#D4AD72]" />}
                      {isUser ? '学员提问' : '禾硙回答'}
                    </span>
                    <span>{m.createdAt ? new Date(m.createdAt).toLocaleString('zh-CN') : ''}</span>
                  </div>
                  <div className="whitespace-pre-wrap break-words">{m.content}</div>
                </div>
              );
            })}
          </div>
        )}
      </Modal>
    </div>
  );
}
