'use client';

import React, { useCallback, useEffect, useState } from 'react';
import { Button, Card, Input, InputNumber, Modal, Select, Space, Table, Tag, message } from 'antd';
import { SearchOutlined } from '@ant-design/icons';
import { CheckCircle2, Clock, Crown, ShieldAlert, XCircle } from 'lucide-react';
import { adminApi, unwrap } from '../lib/adminApi';
import type { VipApplicationItem } from '@shared/lib/video-courses';

interface VipApplicationTabProps {
  onLogAdd?: (msg: string, type: 'INFO' | 'WARN' | 'SUCCESS') => void;
  onStatsDirty?: () => void;
  onPendingCountChange?: (count: number) => void;
}

const LEVEL_META: Record<number, { label: string; color: string }> = {
  1: { label: '体验 VIP (Lv.1)', color: 'gold' },
  2: { label: '进阶 VIP (Lv.2)', color: 'purple' },
  3: { label: '永久共创 VIP (Lv.3)', color: 'volcano' },
};

const STATUS_META: Record<string, { label: string; color: string }> = {
  PENDING: { label: '待 CEO 审批', color: 'processing' },
  APPROVED: { label: '已同意', color: 'success' },
  REJECTED: { label: '已驳回', color: 'error' },
};

export default function VipApplicationTab({
  onLogAdd,
  onStatsDirty,
  onPendingCountChange,
}: VipApplicationTabProps) {
  const [records, setRecords] = useState<VipApplicationItem[]>([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);
  const [statusFilter, setStatusFilter] = useState<string>('');
  const [searchInput, setSearchInput] = useState('');
  const [searchQuery, setSearchQuery] = useState('');
  const [loading, setLoading] = useState(false);

  const [pendingCount, setPendingCount] = useState(0);
  const [approvedCount, setApprovedCount] = useState(0);
  const [rejectedCount, setRejectedCount] = useState(0);
  const [canApprove, setCanApprove] = useState(false);

  const [reviewTarget, setReviewTarget] = useState<VipApplicationItem | null>(null);
  const [reviewAction, setReviewAction] = useState<'approve' | 'reject'>('approve');
  const [approveDays, setApproveDays] = useState<number>(90);
  const [reviewNote, setReviewNote] = useState('');
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    const t = setTimeout(() => {
      setPage(1);
      setSearchQuery(searchInput.trim());
    }, 260);
    return () => clearTimeout(t);
  }, [searchInput]);

  const fetchList = useCallback(async () => {
    setLoading(true);
    try {
      const qs = new URLSearchParams({
        page: String(page),
        limit: String(pageSize),
      });
      if (statusFilter) qs.set('status', statusFilter);
      if (searchQuery) qs.set('search', searchQuery);

      const res = await adminApi(`/api/admin/vip-applications?${qs.toString()}`);
      const data = unwrap(res) || {};
      setRecords(Array.isArray(data.records) ? data.records : []);
      setTotal(Number(data.total || 0));
      const pCount = Number(data.pendingCount || 0);
      setPendingCount(pCount);
      setApprovedCount(Number(data.approvedCount || 0));
      setRejectedCount(Number(data.rejectedCount || 0));
      setCanApprove(Boolean(data.canApprove));
      onPendingCountChange?.(pCount);
    } catch (e: unknown) {
      message.error(e instanceof Error ? e.message : '加载会员申请列表失败');
    } finally {
      setLoading(false);
    }
  }, [page, pageSize, statusFilter, searchQuery, onPendingCountChange]);

  useEffect(() => {
    void fetchList();
  }, [fetchList]);

  const openReviewModal = (item: VipApplicationItem, action: 'approve' | 'reject') => {
    setReviewTarget(item);
    setReviewAction(action);
    setApproveDays(item.requestedDays || 90);
    setReviewNote(action === 'approve' ? 'CEO 已审核通过，会员权益立即生效' : '');
  };

  const handleSubmitReview = async () => {
    if (!reviewTarget) return;
    setSubmitting(true);
    try {
      if (reviewAction === 'approve') {
        await adminApi(`/api/admin/vip-applications/${reviewTarget.id}/approve`, {
          method: 'POST',
          body: JSON.stringify({
            days: reviewTarget.targetLevel === 3 ? undefined : approveDays,
            reviewNote: reviewNote.trim(),
          }),
        });
        message.success(`已同意 @${reviewTarget.username} 的会员申请并开通权益`);
        onLogAdd?.(`CEO 审批通过 @${reviewTarget.username} 会员申请 (#${reviewTarget.id})`, 'SUCCESS');
      } else {
        await adminApi(`/api/admin/vip-applications/${reviewTarget.id}/reject`, {
          method: 'POST',
          body: JSON.stringify({
            reviewNote: reviewNote.trim() || '暂未通过审批',
          }),
        });
        message.info(`已驳回 @${reviewTarget.username} 的会员申请`);
        onLogAdd?.(`CEO 驳回 @${reviewTarget.username} 会员申请 (#${reviewTarget.id})`, 'WARN');
      }
      setReviewTarget(null);
      await fetchList();
      onStatsDirty?.();
    } catch (e: unknown) {
      message.error(e instanceof Error ? e.message : '审批提交失败');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="space-y-4">
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
        <button
          type="button"
          onClick={() => { setPage(1); setStatusFilter(statusFilter === 'PENDING' ? '' : 'PENDING'); }}
          className={`text-left p-4 rounded-2xl border transition-all ${
            statusFilter === 'PENDING' ? 'border-brand-primary bg-brand-soft' : 'border-line-subtle bg-surface-raised'
          }`}
        >
          <div className="flex items-center justify-between text-xs text-content-muted">
            <span>待 CEO 审批</span>
            <Clock size={15} className="text-amber-500" />
          </div>
          <div className="text-2xl font-black font-mono mt-1 text-amber-600 dark:text-amber-300">{pendingCount}</div>
        </button>
        <button
          type="button"
          onClick={() => { setPage(1); setStatusFilter(statusFilter === 'APPROVED' ? '' : 'APPROVED'); }}
          className={`text-left p-4 rounded-2xl border transition-all ${
            statusFilter === 'APPROVED' ? 'border-brand-primary bg-brand-soft' : 'border-line-subtle bg-surface-raised'
          }`}
        >
          <div className="flex items-center justify-between text-xs text-content-muted">
            <span>已批准生效</span>
            <CheckCircle2 size={15} className="text-emerald-500" />
          </div>
          <div className="text-2xl font-black font-mono mt-1 text-emerald-600 dark:text-emerald-300">{approvedCount}</div>
        </button>
        <button
          type="button"
          onClick={() => { setPage(1); setStatusFilter(statusFilter === 'REJECTED' ? '' : 'REJECTED'); }}
          className={`text-left p-4 rounded-2xl border transition-all ${
            statusFilter === 'REJECTED' ? 'border-brand-primary bg-brand-soft' : 'border-line-subtle bg-surface-raised'
          }`}
        >
          <div className="flex items-center justify-between text-xs text-content-muted">
            <span>已驳回记录</span>
            <XCircle size={15} className="text-rose-500" />
          </div>
          <div className="text-2xl font-black font-mono mt-1 text-rose-600 dark:text-rose-300">{rejectedCount}</div>
        </button>
      </div>

      {!canApprove && (
        <div className="px-4 py-3 rounded-2xl border border-amber-500/35 bg-amber-500/10 text-xs text-amber-800 dark:text-amber-200 flex items-center gap-2">
          <ShieldAlert size={16} className="shrink-0" />
          <span>当前为「官方管理员」只读视图：仅唯一官方顶级管理员 (CEO · example@qq.com) 可审批同意或驳回会员申请。</span>
        </div>
      )}

      <Card
        title={
          <div className="flex items-center gap-2">
            <Crown size={17} className="text-[#D4AD72]" />
            <span className="font-bold text-content-primary">会员申请审批台</span>
          </div>
        }
        extra={
          <Space wrap>
            <Input
              prefix={<SearchOutlined />}
              placeholder="用户名 / 邮箱 / 理由 / 联系方式..."
              value={searchInput}
              onChange={(e) => setSearchInput(e.target.value)}
              allowClear
              size="small"
              className="w-44 sm:w-60"
            />
            <Select
              size="small"
              value={statusFilter}
              style={{ width: 130 }}
              onChange={(v) => { setPage(1); setStatusFilter(v); }}
              options={[
                { value: '', label: '全部状态' },
                { value: 'PENDING', label: '待 CEO 审批' },
                { value: 'APPROVED', label: '已同意' },
                { value: 'REJECTED', label: '已驳回' },
              ]}
            />
            <Button size="small" onClick={() => void fetchList()}>刷新</Button>
          </Space>
        }
        className="bg-surface-raised border border-line-subtle rounded-2xl shadow-sm"
      >
        <Table
          rowKey="id"
          loading={loading}
          dataSource={records}
          scroll={{ x: 900 }}
          pagination={{
            current: page,
            pageSize,
            total,
            showSizeChanger: true,
            showTotal: (t) => `共 ${t} 条申请`,
            onChange: (p, ps) => {
              setPage(p);
              setPageSize(ps);
            },
          }}
          columns={[
            {
              title: '申请人',
              key: 'applicant',
              width: 210,
              render: (_: unknown, r: VipApplicationItem) => (
                <div>
                  <div className="font-semibold text-sm text-content-primary">
                    {r.nickname || r.username}
                    <span className="ml-1.5 text-xs font-mono text-content-muted">@{r.username}</span>
                  </div>
                  <div className="text-xs text-content-muted truncate">{r.email}</div>
                </div>
              ),
            },
            {
              title: '申请等级',
              dataIndex: 'targetLevel',
              width: 170,
              render: (lvl: number) => {
                const meta = LEVEL_META[lvl] || { label: `VIP ${lvl}`, color: 'default' };
                return <Tag color={meta.color}>{meta.label}</Tag>;
              },
            },
            {
              title: '申请理由与联系方式',
              key: 'reason',
              render: (_: unknown, r: VipApplicationItem) => (
                <div className="space-y-1 text-xs">
                  <div className="text-content-primary">{r.reason}</div>
                  {r.contact && <div className="text-content-muted font-mono">联系：{r.contact}</div>}
                  {r.reviewNote && r.status !== 'PENDING' && (
                    <div className="text-brand-primary dark:text-[#E8CA96]">批注：{r.reviewNote}</div>
                  )}
                </div>
              ),
            },
            {
              title: '审批状态',
              dataIndex: 'status',
              width: 130,
              render: (st: string) => {
                const meta = STATUS_META[st] || { label: st, color: 'default' };
                return <Tag color={meta.color}>{meta.label}</Tag>;
              },
            },
            {
              title: '申请时间',
              dataIndex: 'createdAt',
              width: 160,
              render: (v: string) => (
                <span className="text-xs font-mono text-content-muted">
                  {v ? new Date(v).toLocaleString('zh-CN', { hour12: false }) : '—'}
                </span>
              ),
            },
            {
              title: 'CEO 操作',
              key: 'actions',
              width: 170,
              fixed: 'right' as const,
              render: (_: unknown, r: VipApplicationItem) => {
                if (r.status !== 'PENDING') {
                  return (
                    <span className="text-xs text-content-muted">
                      {r.reviewerName ? `由 ${r.reviewerName} 处理` : '已处理'}
                    </span>
                  );
                }
                if (!canApprove) {
                  return <span className="text-xs text-content-muted">等待 CEO 审批</span>;
                }
                return (
                  <Space size="small">
                    <Button type="primary" size="small" onClick={() => openReviewModal(r, 'approve')}>
                      同意
                    </Button>
                    <Button danger size="small" onClick={() => openReviewModal(r, 'reject')}>
                      驳回
                    </Button>
                  </Space>
                );
              },
            },
          ]}
        />
      </Card>

      <Modal
        open={Boolean(reviewTarget)}
        onCancel={() => setReviewTarget(null)}
        onOk={() => void handleSubmitReview()}
        confirmLoading={submitting}
        okText={reviewAction === 'approve' ? '确认同意并授予权益' : '确认驳回申请'}
        okButtonProps={{ danger: reviewAction === 'reject' }}
        title={
          reviewAction === 'approve'
            ? `👑 同意 @${reviewTarget?.username} 的会员申请`
            : `驳回 @${reviewTarget?.username} 的会员申请`
        }
      >
        {reviewTarget && (
          <div className="space-y-4 pt-2 text-xs sm:text-sm">
            <div className="p-3 rounded-xl bg-surface-muted/70 border border-line-subtle space-y-1">
              <div>申请档位：<strong>{LEVEL_META[reviewTarget.targetLevel]?.label}</strong></div>
              <div>申请理由：{reviewTarget.reason}</div>
            </div>

            {reviewAction === 'approve' && reviewTarget.targetLevel !== 3 && (
              <div>
                <div className="mb-1.5 font-medium text-content-secondary">授予有效天数：</div>
                <InputNumber
                  min={1}
                  max={3650}
                  value={approveDays}
                  onChange={(v) => setApproveDays(Number(v) || 90)}
                  addonAfter="天"
                />
              </div>
            )}

            <div>
              <div className="mb-1.5 font-medium text-content-secondary">审批备注：</div>
              <Input.TextArea
                rows={3}
                value={reviewNote}
                onChange={(e) => setReviewNote(e.target.value)}
                placeholder={reviewAction === 'approve' ? '可选：给学员的通过提示' : '请填写驳回原因'}
              />
            </div>
          </div>
        )}
      </Modal>
    </div>
  );
}
