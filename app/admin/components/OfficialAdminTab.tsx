'use client';

import React, { useCallback, useEffect, useState } from 'react';
import { Button, Card, Empty, Input, Modal, Popconfirm, Space, Table, Tag, Tooltip, message } from 'antd';
import { Crown, ShieldCheck, UserPlus, UserMinus, Search, Sparkles, UserCheck } from 'lucide-react';
import { adminApi, unwrap } from '../lib/adminApi';
import type { OfficialAdminApplicationItem } from '@shared/lib/video-courses';

interface OfficialUser {
  id: number;
  username: string;
  nickname?: string;
  email: string;
  role: string;
  status: string;
  underlyingVipLevel?: number;
  hasPermanentVip?: boolean;
  createdAt?: string;
}

interface CandidateUser {
  id: number;
  username: string;
  nickname?: string;
  email: string;
  vipLevel?: number;
}

interface OfficialAdminTabProps {
  onLogAdd?: (msg: string, type: 'INFO' | 'WARN' | 'SUCCESS') => void;
  onStatsDirty?: () => void;
  onPendingAdminAppsChange?: (count: number) => void;
}

const APP_STATUS_TAG: Record<string, { label: string; color: string }> = {
  PENDING: { label: '待 CEO 审批', color: 'processing' },
  APPROVED: { label: '已同意并任命', color: 'success' },
  REJECTED: { label: '已驳回', color: 'error' },
};

export default function OfficialAdminTab({
  onLogAdd,
  onStatsDirty,
  onPendingAdminAppsChange,
}: OfficialAdminTabProps) {
  const [loading, setLoading] = useState(true);
  const [ceo, setCeo] = useState<OfficialUser | null>(null);
  const [admins, setAdmins] = useState<OfficialUser[]>([]);
  const [applications, setApplications] = useState<OfficialAdminApplicationItem[]>([]);
  const [pendingAppsCount, setPendingAppsCount] = useState(0);
  const [canManage, setCanManage] = useState(false);

  const [appointModalOpen, setAppointModalOpen] = useState(false);
  const [candidateSearch, setCandidateSearch] = useState('');
  const [candidates, setCandidates] = useState<CandidateUser[]>([]);
  const [searching, setSearching] = useState(false);
  const [actingId, setActingId] = useState<number | null>(null);

  const [reviewApp, setReviewApp] = useState<OfficialAdminApplicationItem | null>(null);
  const [reviewAction, setReviewAction] = useState<'approve' | 'reject'>('approve');
  const [reviewNote, setReviewNote] = useState('');
  const [reviewSubmitting, setReviewSubmitting] = useState(false);

  const loadAll = useCallback(async () => {
    setLoading(true);
    try {
      const [officialRes, appsRes] = await Promise.all([
        adminApi('/api/admin/officials'),
        adminApi('/api/admin/officials/applications'),
      ]);
      const officialData = unwrap(officialRes) || {};
      const appsData = unwrap(appsRes) || {};

      setCeo(officialData.ceo || null);
      setAdmins(Array.isArray(officialData.admins) ? officialData.admins : []);
      setCanManage(Boolean(officialData.canManage));

      setApplications(Array.isArray(appsData.records) ? appsData.records : []);
      const pCount = Number(appsData.pendingCount || 0);
      setPendingAppsCount(pCount);
      onPendingAdminAppsChange?.(pCount);
    } catch (e: unknown) {
      message.error(e instanceof Error ? e.message : '加载官方管理团队失败');
    } finally {
      setLoading(false);
    }
  }, [onPendingAdminAppsChange]);

  useEffect(() => {
    void loadAll();
  }, [loadAll]);

  const loadCandidates = useCallback(async (kw: string) => {
    setSearching(true);
    try {
      const res = await adminApi(`/api/admin/officials/candidates?search=${encodeURIComponent(kw.trim())}`);
      const list = unwrap(res);
      setCandidates(Array.isArray(list) ? list : []);
    } catch (e: unknown) {
      message.error(e instanceof Error ? e.message : '检索账号失败');
    } finally {
      setSearching(false);
    }
  }, []);

  useEffect(() => {
    if (!appointModalOpen || !canManage) return;
    const t = setTimeout(() => {
      void loadCandidates(candidateSearch);
    }, 240);
    return () => clearTimeout(t);
  }, [appointModalOpen, canManage, candidateSearch, loadCandidates]);

  const handleAppoint = async (user: CandidateUser) => {
    setActingId(user.id);
    try {
      await adminApi(`/api/admin/officials/${user.id}/appoint`, { method: 'POST' });
      message.success(`已特别任命 @${user.username} 为官方管理员（在任共享顶级权益）`);
      onLogAdd?.(`CEO 特别任命 @${user.username} (${user.email}) 为官方管理员`, 'SUCCESS');
      await loadAll();
      await loadCandidates(candidateSearch);
      onStatsDirty?.();
    } catch (e: unknown) {
      message.error(e instanceof Error ? e.message : '任命失败');
    } finally {
      setActingId(null);
    }
  };

  const handleRevoke = async (admin: OfficialUser) => {
    const hasPermVip = Boolean(admin.hasPermanentVip || (admin.underlyingVipLevel ?? 0) >= 3);
    setActingId(admin.id);
    try {
      await adminApi(`/api/admin/officials/${admin.id}`, { method: 'DELETE' });
      message.success(
        hasPermVip
          ? `已撤销 @${admin.username} 的官方管理员职务（其永久共创 VIP 标志与权益仍完整保留）`
          : `已开除并撤销 @${admin.username} 的官方管理员身份，共享顶级权限已立即收回`
      );
      onLogAdd?.(
        hasPermVip
          ? `CEO 撤销 @${admin.username} 官方管理员职务（保留永久共创 VIP3）`
          : `CEO 撤销 @${admin.username} 官方管理员权限（收回共享顶级权益）`,
        'WARN'
      );
      await loadAll();
      onStatsDirty?.();
    } catch (e: unknown) {
      message.error(e instanceof Error ? e.message : '撤销失败');
    } finally {
      setActingId(null);
    }
  };

  const openAppReview = (app: OfficialAdminApplicationItem, action: 'approve' | 'reject') => {
    setReviewApp(app);
    setReviewAction(action);
    setReviewNote(action === 'approve' ? 'CEO 已审核通过并任命为官方管理员' : '');
  };

  const handleSubmitAppReview = async () => {
    if (!reviewApp) return;
    setReviewSubmitting(true);
    try {
      if (reviewAction === 'approve') {
        await adminApi(`/api/admin/officials/applications/${reviewApp.id}/approve`, {
          method: 'POST',
          body: JSON.stringify({ reviewNote: reviewNote.trim() }),
        });
        message.success(`已批准 @${reviewApp.username} 成为官方管理员`);
        onLogAdd?.(`CEO 审批通过顶级会员 @${reviewApp.username} 官方管理员申请`, 'SUCCESS');
      } else {
        await adminApi(`/api/admin/officials/applications/${reviewApp.id}/reject`, {
          method: 'POST',
          body: JSON.stringify({ reviewNote: reviewNote.trim() || '暂未通过官方管理员申请' }),
        });
        message.info(`已驳回 @${reviewApp.username} 的官方管理员申请`);
        onLogAdd?.(`CEO 驳回 @${reviewApp.username} 官方管理员申请`, 'WARN');
      }
      setReviewApp(null);
      await loadAll();
      onStatsDirty?.();
    } catch (e: unknown) {
      message.error(e instanceof Error ? e.message : '审批操作失败');
    } finally {
      setReviewSubmitting(false);
    }
  };

  return (
    <div className="space-y-4">
      {/* 唯一官方顶级管理员 (CEO) 名片 */}
      <Card
        loading={loading}
        className="border border-[#D4AD72]/45 rounded-2xl shadow-sm bg-gradient-to-br from-[#0F1D33] via-[#132645] to-[#1A3561] text-[#F7F4EE]"
      >
        <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4">
          <div className="space-y-2">
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-[#D4AD72]/20 border border-[#D4AD72]/45 text-[#E8CA96] text-xs font-mono font-bold">
              <Crown className="w-3.5 h-3.5" />
              <span>SOLE TOP AUTHORITY · 全站唯一官方顶级管理员</span>
            </div>
            <div className="flex flex-wrap items-center gap-3">
              <h2 className="text-xl sm:text-2xl font-bold text-white m-0">
                CEO：{ceo ? (ceo.nickname || ceo.username) : 'example@qq.com'}
              </h2>
              <Tag color="gold" className="!font-mono !font-bold">CEO / OWNER</Tag>
            </div>
            <p className="text-xs sm:text-sm text-slate-300 m-0">
              绑定官方账号：<span className="font-mono text-[#E8CA96]">{ceo?.email || 'example@qq.com'}</span>
              {' · '}独立于普通会员体系之外，掌管官方管理员特任/开除与顶级会员申请审批。
            </p>
          </div>

          {canManage ? (
            <Button
              type="primary"
              size="large"
              icon={<UserPlus size={16} />}
              onClick={() => setAppointModalOpen(true)}
              className="!bg-[#D4AD72] !text-[#0E1116] !border-0 !font-bold hover:!bg-[#e4be83]"
            >
              直接任命官方管理员
            </Button>
          ) : (
            <div className="px-3.5 py-2 rounded-xl bg-white/10 border border-white/15 text-xs text-slate-200">
              当前为官方管理员视角（仅 CEO 可任免管理员）
            </div>
          )}
        </div>
      </Card>

      {/* 顶级会员 -> 官方管理员申请审批队列 */}
      <Card
        title={
          <div className="flex items-center gap-2">
            <UserCheck size={17} className="text-[#D4AD72]" />
            <span className="font-bold text-content-primary">顶级会员申请成为官方管理员队列</span>
            {pendingAppsCount > 0 && <Tag color="processing">{pendingAppsCount} 待审批</Tag>}
          </div>
        }
        className="bg-surface-raised border border-line-subtle rounded-2xl shadow-sm"
      >
        <div className="mb-3 px-3.5 py-2.5 rounded-xl bg-surface-muted/70 border border-line-subtle text-xs text-content-secondary">
          权限规则：<strong>永久共创 VIP（顶级会员）默认不是管理员</strong>，只有顶级会员可在前台提交管理员申请；普通/低阶用户不可主动申请，只能由 CEO 直接特别任命。
        </div>

        <Table
          size="small"
          rowKey="id"
          dataSource={applications}
          scroll={{ x: 800 }}
          pagination={{ pageSize: 6 }}
          columns={[
            {
              title: '申请人 (顶级会员)',
              key: 'applicant',
              render: (_: unknown, r: OfficialAdminApplicationItem) => (
                <div>
                  <div className="font-semibold text-xs sm:text-sm text-content-primary">
                    {r.nickname || r.username}
                    <span className="ml-1.5 text-xs font-mono text-content-muted">@{r.username}</span>
                    <Tag color="volcano" className="ml-2">{r.vipLevel ? `VIP ${r.vipLevel}` : '普通用户'}</Tag>
                  </div>
                  <div className="text-xs text-content-muted">{r.email}</div>
                </div>
              ),
            },
            {
              title: '申请理由与联系方式',
              key: 'reason',
              render: (_: unknown, r: OfficialAdminApplicationItem) => (
                <div className="text-xs space-y-0.5">
                  <div className="text-content-primary">{r.reason}</div>
                  {r.contact && <div className="text-content-muted font-mono">联系：{r.contact}</div>}
                  {r.reviewNote && r.status !== 'PENDING' && (
                    <div className="text-brand-primary dark:text-[#E8CA96]">批注：{r.reviewNote}</div>
                  )}
                </div>
              ),
            },
            {
              title: '状态',
              dataIndex: 'status',
              width: 120,
              render: (st: string) => {
                const meta = APP_STATUS_TAG[st] || { label: st, color: 'default' };
                return <Tag color={meta.color}>{meta.label}</Tag>;
              },
            },
            {
              title: 'CEO 审批',
              key: 'actions',
              width: 170,
              render: (_: unknown, r: OfficialAdminApplicationItem) => {
                if (r.status !== 'PENDING') {
                  return <span className="text-xs text-content-muted">{r.reviewerName || '已处理'}</span>;
                }
                if (!canManage) {
                  return <span className="text-xs text-content-muted">待 CEO 审批</span>;
                }
                return (
                  <Space size="small">
                    <Button type="primary" size="small" onClick={() => openAppReview(r, 'approve')}>
                      同意任命
                    </Button>
                    <Button danger size="small" onClick={() => openAppReview(r, 'reject')}>
                      驳回
                    </Button>
                  </Space>
                );
              },
            },
          ]}
        />
      </Card>

      {/* 官方管理员团队列表 */}
      <Card
        title={
          <div className="flex items-center gap-2">
            <ShieldCheck size={17} className="text-brand-primary dark:text-[#D4AD72]" />
            <span className="font-bold text-content-primary">官方管理员团队（双轨区分：永久 VIP 申请保留标志 · 特任撤销即收回）</span>
            <Tag color="red">{admins.length} 名</Tag>
          </div>
        }
        className="bg-surface-raised border border-line-subtle rounded-2xl shadow-sm"
      >
        <div className="mb-4 px-3.5 py-2.5 rounded-xl bg-surface-muted/70 border border-line-subtle text-xs text-content-secondary flex items-center gap-2">
          <Sparkles size={14} className="text-[#D4AD72] shrink-0" />
          <span>
            双轨规则：① <strong>永久共创 VIP 申请获批者</strong> 同时保留永久共创 VIP 标志，即使日后被撤销管理员职务，其永久共创 VIP 身份仍保留不取消；② <strong>CEO 直接特别任命的非顶级用户</strong> 仅在任期间共享顶级权限，一旦被开除撤销，共享权限立即收回。
          </span>
        </div>

        {admins.length === 0 ? (
          <Empty description="当前暂无其他官方管理员，可由 CEO 直接任命或通过顶级会员申请后任命" />
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-3">
            {admins.map((ad) => {
              const hasPermVip = Boolean(ad.hasPermanentVip || (ad.underlyingVipLevel ?? 0) >= 3);
              return (
              <div
                key={ad.id}
                className="p-4 rounded-2xl border border-line-subtle bg-surface-page flex flex-col justify-between gap-3"
              >
                <div className="space-y-1.5">
                  <div className="flex items-center justify-between gap-2 flex-wrap">
                    <span className="font-bold text-sm text-content-primary truncate">
                      {ad.nickname || ad.username}
                    </span>
                    <div className="flex items-center gap-1 flex-wrap">
                      <Tag color="red">🛡️ 官方管理员</Tag>
                      {hasPermVip && <Tag color="volcano">🔥 永久共创 VIP</Tag>}
                    </div>
                  </div>
                  <div className="text-xs font-mono text-content-muted">@{ad.username} · #{ad.id}</div>
                  <div className="text-xs text-content-secondary truncate">{ad.email}</div>
                </div>

                <div className="pt-2.5 border-t border-line-subtle flex items-center justify-between gap-2">
                  <Tag color={hasPermVip ? 'volcano' : 'gold'}>
                    {hasPermVip ? '永久共创 VIP · 撤职保留' : 'CEO 特任共享顶级权益 · 撤职收回'}
                  </Tag>
                  {canManage ? (
                    <Popconfirm
                      title={`确定撤销 @${ad.username} 的官方管理员身份吗？`}
                      description={
                        hasPermVip
                          ? '撤销管理员后将收回后台管理权限，但其原本持有的「永久共创 VIP」标志与权益将完整保留。'
                          : '开除撤销后将立即收回其共享的顶级会员权益，恢复为普通用户。'
                      }
                      onConfirm={() => void handleRevoke(ad)}
                      okText="确认撤销"
                      cancelText="取消"
                    >
                      <Button
                        size="small"
                        danger
                        loading={actingId === ad.id}
                        icon={<UserMinus size={13} />}
                      >
                        开除/撤销
                      </Button>
                    </Popconfirm>
                  ) : (
                    <Tooltip title="仅官方顶级管理员 (CEO) 可执行此操作">
                      <span className="text-[11px] text-content-muted">受 CEO 管辖</span>
                    </Tooltip>
                  )}
                </div>
              </div>
              );
            })}
          </div>
        )}
      </Card>

      {/* CEO 直接特别任命官方管理员弹窗（支持普通用户与非顶级会员） */}
      <Modal
        open={appointModalOpen}
        onCancel={() => setAppointModalOpen(false)}
        footer={null}
        title="👑 CEO 直接任命官方管理员（可任免非顶级会员与普通用户）"
        width={620}
      >
        <div className="space-y-4 pt-2">
          <div className="px-3 py-2 rounded-xl bg-surface-muted/70 border border-line-subtle text-xs text-content-secondary">
            非顶级会员与普通用户不可主动申请管理员，但 CEO 可在此直接特别任命；任命后其在任期间与顶级会员共享权限，一旦撤销立即失效。
          </div>
          <Input
            prefix={<Search size={14} className="text-gray-400" />}
            placeholder="输入用户名、邮箱、昵称或用户 ID 搜索活跃账号..."
            value={candidateSearch}
            onChange={(e) => setCandidateSearch(e.target.value)}
            allowClear
          />

          <div className="space-y-2 max-h-80 overflow-y-auto pr-1">
            {searching ? (
              <div className="py-8 text-center text-xs text-content-muted">正在检索账号...</div>
            ) : candidates.length === 0 ? (
              <Empty description="未找到符合条件的活跃用户" />
            ) : (
              candidates.map((c) => (
                <div
                  key={c.id}
                  className="px-3.5 py-2.5 rounded-xl border border-line-subtle bg-surface-muted/40 flex items-center justify-between gap-3"
                >
                  <div className="min-w-0">
                    <div className="text-sm font-semibold text-content-primary truncate">
                      {c.nickname || c.username}
                      <span className="ml-2 text-xs font-mono text-content-muted">@{c.username} #{c.id}</span>
                      <Tag color={c.vipLevel === 3 ? 'volcano' : 'default'} className="ml-2">
                        {c.vipLevel ? `原VIP${c.vipLevel}` : '普通用户'}
                      </Tag>
                    </div>
                    <div className="text-xs text-content-muted truncate">{c.email}</div>
                  </div>
                  <Button
                    type="primary"
                    size="small"
                    loading={actingId === c.id}
                    onClick={() => void handleAppoint(c)}
                  >
                    特任管理员
                  </Button>
                </div>
              ))
            )}
          </div>
        </div>
      </Modal>

      {/* CEO 审批顶级会员管理员申请弹窗 */}
      <Modal
        open={Boolean(reviewApp)}
        onCancel={() => setReviewApp(null)}
        onOk={() => void handleSubmitAppReview()}
        confirmLoading={reviewSubmitting}
        okText={reviewAction === 'approve' ? '同意并任命管理员' : '确认驳回'}
        okButtonProps={{ danger: reviewAction === 'reject' }}
        title={reviewAction === 'approve' ? `👑 任命顶级会员 @${reviewApp?.username} 为官方管理员` : `驳回 @${reviewApp?.username} 的管理员申请`}
      >
        {reviewApp && (
          <div className="space-y-3 pt-2 text-xs sm:text-sm">
            <div className="p-3 rounded-xl bg-surface-muted/70 border border-line-subtle space-y-1">
              <div>申请人：<strong>@{reviewApp.username}</strong>（{reviewApp.vipLevel ? `VIP ${reviewApp.vipLevel}` : '普通用户'}）</div>
              <div>申请理由：{reviewApp.reason}</div>
            </div>
            <div>
              <div className="mb-1.5 font-medium text-content-secondary">审批备注：</div>
              <Input.TextArea
                rows={3}
                value={reviewNote}
                onChange={(e) => setReviewNote(e.target.value)}
                placeholder="填写备注说明"
              />
            </div>
          </div>
        )}
      </Modal>
    </div>
  );
}
