'use client';

import React, { useState, useEffect, useCallback } from 'react';
import { Card, Table, Tag, Button, Space, Input, Select, Tooltip, Modal, InputNumber, Radio, message } from 'antd';
import { SearchOutlined } from '@ant-design/icons';
import { Crown, Award, CalendarClock } from 'lucide-react';
import { hasOwnPermanentVip } from '@shared/lib/vip-tiers';
import { adminApi, unwrap } from '../lib/adminApi';

interface UserRecord {
  id: number;
  username: string;
  nickname?: string;
  email: string;
  role: string;
  status: string;
  createdAt: string;
  vip?: number;
  vipLevel?: number;
  vipExpireTime?: string | null;
}

interface VipSummary {
  totalUsers: number;
  vipTotal: number;
  vip1: number;
  vip2: number;
  vip3: number;
  expiringSoon: number;
  expired: number;
  founders: Array<{
    id: number;
    username: string;
    nickname?: string;
    email?: string;
    role?: string;
    updatedAt?: string;
  }>;
}

interface UserTabProps {
  currentUserRole?: string;
  currentUserId?: number | string;
  onLogAdd?: (msg: string, type: 'INFO' | 'WARN' | 'SUCCESS') => void;
  onStatsDirty?: () => void;
}

const ROLE_TAG: Record<string, { color: string; label: string }> = {
  OWNER: { color: 'gold', label: '👑 CEO' },
  ADMIN: { color: 'red', label: '🛡️ 官方管理员' },
  USER: { color: 'blue', label: '👤 普通用户' },
};

const VIP_LEVEL_MAP: Record<number, { label: string; color: string }> = {
  0: { label: '普通用户', color: 'default' },
  1: { label: '👑 体验会员', color: 'gold' },
  2: { label: '🌟 进阶会员', color: 'purple' },
  3: { label: '🔥 永久共创', color: 'volcano' },
};

export default function UserTab({ currentUserRole, currentUserId, onLogAdd, onStatsDirty }: UserTabProps) {
  const isCeo = currentUserRole === 'OWNER';
  const [users, setUsers] = useState<UserRecord[]>([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);
  const [loading, setLoading] = useState(false);

  const [searchInput, setSearchInput] = useState('');
  const [searchQuery, setSearchQuery] = useState('');
  const [roleFilter, setRoleFilter] = useState<string>('');
  const [statusFilter, setStatusFilter] = useState<string>('');
  const [vipFilter, setVipFilter] = useState<string>('');

  const [vipSummary, setVipSummary] = useState<VipSummary | null>(null);
  const [foundersOpen, setFoundersOpen] = useState(false);

  // 自定义 VIP 天数与续期弹窗状态
  const [vipModalUser, setVipModalUser] = useState<UserRecord | null>(null);
  const [modalLevel, setModalLevel] = useState<number>(1);
  const [modalMode, setModalMode] = useState<'set' | 'extend'>('set');
  const [modalDays, setModalDays] = useState<number>(90);
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    const t = setTimeout(() => {
      setPage(1);
      setSearchQuery(searchInput.trim());
    }, 280);
    return () => clearTimeout(t);
  }, [searchInput]);

  const fetchUsers = useCallback(async () => {
    setLoading(true);
    try {
      const qs = new URLSearchParams({
        page: String(page),
        limit: String(pageSize),
      });
      if (searchQuery) qs.set('search', searchQuery);
      if (roleFilter) qs.set('role', roleFilter);
      if (statusFilter) qs.set('status', statusFilter);
      if (vipFilter) qs.set('vipFilter', vipFilter);

      const res = await adminApi(`/api/admin/users?${qs.toString()}`);
      const pageData = unwrap(res);
      setUsers(pageData?.records || []);
      setTotal(Number(pageData?.total || 0));
    } catch (e: unknown) {
      message.error((e instanceof Error && e.message) || '加载用户列表失败');
    } finally {
      setLoading(false);
    }
  }, [page, pageSize, searchQuery, roleFilter, statusFilter, vipFilter]);

  const fetchVipSummary = useCallback(async () => {
    try {
      const res = await adminApi('/api/admin/users/vip-summary');
      setVipSummary(unwrap(res));
    } catch {
      // 统计卡片降级
    }
  }, []);

  useEffect(() => {
    void fetchUsers();
  }, [fetchUsers]);

  useEffect(() => {
    void fetchVipSummary();
  }, [fetchVipSummary]);

  const refreshAll = async () => {
    await Promise.all([fetchUsers(), fetchVipSummary()]);
    onStatsDirty?.();
  };

  const handleToggleUserStatus = async (record: UserRecord) => {
    if (record.role === 'OWNER') {
      message.warning('CEO 账号受系统最高保护，不可封禁');
      return;
    }
    if (currentUserId !== undefined && Number(record.id) === Number(currentUserId)) {
      message.warning('不可封禁当前登录的自己');
      return;
    }
    if (!isCeo && record.role === 'ADMIN') {
      message.warning('仅 CEO 可封禁或解封官方管理员账号');
      return;
    }
    const nextStatus = record.status === 'ACTIVE' ? 'BANNED' : 'ACTIVE';
    try {
      await adminApi(`/api/admin/users/${record.id}/role`, {
        method: 'PUT',
        body: JSON.stringify({ status: nextStatus }),
      });
      message.success(`账号 @${record.username} 已${nextStatus === 'ACTIVE' ? '解封恢复' : '封禁'}`);
      onLogAdd?.(`用户 ${record.username} 状态 -> ${nextStatus}`, 'WARN');
      await refreshAll();
    } catch (e: unknown) {
      message.error((e instanceof Error && e.message) || '修改状态失败');
    }
  };

  const handleChangeRole = async (record: UserRecord) => {
    if (record.role === 'OWNER') {
      message.warning('站长账号受系统保护，不可降权');
      return;
    }
    const nextRole = record.role === 'ADMIN' ? 'USER' : 'ADMIN';
    try {
      await adminApi(`/api/admin/users/${record.id}/role`, {
        method: 'PUT',
        body: JSON.stringify({ role: nextRole }),
      });
      message.success(`账号 @${record.username} 角色已变更为 ${nextRole}`);
      onLogAdd?.(`用户 ${record.username} 角色 -> ${nextRole}`, 'INFO');
      await refreshAll();
    } catch (e: unknown) {
      message.error((e instanceof Error && e.message) || '调整角色失败');
    }
  };

  const handleQuickVip = async (record: UserRecord, level: number) => {
    try {
      await adminApi(`/api/admin/users/${record.id}/role`, {
        method: 'PUT',
        body: JSON.stringify({ vipLevel: level }),
      });
      message.success(level === 0 ? `已取消 @${record.username} 的会员资格` : `已将 @${record.username} 设为 VIP${level}`);
      onLogAdd?.(`调整用户 ${record.username} VIP 等级 -> ${level}`, 'SUCCESS');
      await refreshAll();
    } catch (e: unknown) {
      message.error((e instanceof Error && e.message) || '调整会员等级失败');
    }
  };

  const openVipModal = (record: UserRecord) => {
    setVipModalUser(record);
    const curLevel = record.vipLevel || 0;
    setModalLevel(curLevel > 0 ? curLevel : 1);
    setModalMode(curLevel === 1 || curLevel === 2 ? 'extend' : 'set');
    setModalDays(90);
  };

  const handleSubmitVipModal = async () => {
    if (!vipModalUser) return;
    setSubmitting(true);
    try {
      const payload: Record<string, unknown> = {};
      if (modalLevel === 0 || modalLevel === 3) {
        payload.vipLevel = modalLevel;
      } else if (modalMode === 'extend' && (vipModalUser.vipLevel === 1 || vipModalUser.vipLevel === 2)) {
        payload.vipLevel = modalLevel;
        payload.extendDays = modalDays;
      } else {
        payload.vipLevel = modalLevel;
        payload.vipDays = modalDays;
      }
      await adminApi(`/api/admin/users/${vipModalUser.id}/role`, {
        method: 'PUT',
        body: JSON.stringify(payload),
      });
      message.success(`已更新 @${vipModalUser.username} 的会员配置`);
      onLogAdd?.(
        `管理员更新 @${vipModalUser.username} VIP${modalLevel}${
          modalLevel === 1 || modalLevel === 2 ? ` (${modalMode === 'extend' ? '顺延' : '重设'} ${modalDays} 天)` : ''
        }`,
        'SUCCESS'
      );
      setVipModalUser(null);
      await refreshAll();
    } catch (e: unknown) {
      message.error((e instanceof Error && e.message) || '更新会员期限失败');
    } finally {
      setSubmitting(false);
    }
  };

  const toggleVipCardFilter = (key: string) => {
    setPage(1);
    setVipFilter(prev => (prev === key ? '' : key));
  };

  return (
    <div className="space-y-4">
      {/* VIP 专项运营看板（点击即可一键联动下方表格筛选） */}
      <Card
        bordered={false}
        size="small"
        className="bg-surface-raised border border-line-subtle rounded-2xl shadow-sm"
      >
        <div className="flex flex-wrap items-center justify-between gap-3 mb-3">
          <div className="flex items-center gap-2">
            <Crown size={16} className="text-amber-500" />
            <span className="font-bold text-sm text-content-primary">VIP 会员专项看板</span>
            <span className="text-xs text-content-muted">点击下方卡片可快速筛选对应人群</span>
          </div>
          <Button
            size="small"
            icon={<Award size={13} className="inline mr-1 text-amber-500" />}
            onClick={() => setFoundersOpen(true)}
          >
            共创荣誉墙名单 ({vipSummary?.vip3 ?? 0})
          </Button>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-5 gap-2.5">
          {[
            { key: 'VIP', label: '当前有效 VIP', count: vipSummary?.vipTotal ?? 0, tone: 'text-brand-primary' },
            { key: 'VIP1', label: '👑 体验会员', count: vipSummary?.vip1 ?? 0, tone: 'text-amber-600 dark:text-amber-300' },
            { key: 'VIP2', label: '🌟 进阶会员', count: vipSummary?.vip2 ?? 0, tone: 'text-purple-600 dark:text-purple-300' },
            { key: 'VIP3', label: '🔥 永久共创', count: vipSummary?.vip3 ?? 0, tone: 'text-rose-600 dark:text-rose-300' },
            { key: 'EXPIRING_SOON', label: '⏳ 7天内到期', count: vipSummary?.expiringSoon ?? 0, tone: 'text-orange-600 dark:text-orange-300' },
          ].map(card => {
            const active = vipFilter === card.key;
            return (
              <button
                key={card.key}
                type="button"
                onClick={() => toggleVipCardFilter(card.key)}
                className={`text-left px-3 py-2.5 rounded-xl border transition-all ${
                  active
                    ? 'border-brand-primary bg-brand-soft shadow-xs'
                    : 'border-line-subtle bg-surface-muted/50 hover:border-line-strong'
                }`}
              >
                <div className="text-[11px] text-content-muted">{card.label}</div>
                <div className={`text-lg font-extrabold font-mono mt-0.5 ${card.tone}`}>{card.count}</div>
              </button>
            );
          })}
        </div>
      </Card>

      {/* 用户服务端分页列表 */}
      <Card
        title={<span className="text-content-primary font-bold">👥 全站用户账户及权限控制</span>}
        extra={
          <div className="flex flex-wrap items-center gap-2">
            <Input
              prefix={<SearchOutlined />}
              placeholder="用户名 / 昵称 / 邮箱 / ID..."
              value={searchInput}
              onChange={e => setSearchInput(e.target.value)}
              allowClear
              size="small"
              className="w-40 sm:w-52"
            />
            <Select
              size="small"
              value={roleFilter}
              style={{ width: 100 }}
              onChange={v => { setPage(1); setRoleFilter(v); }}
              options={[
                { value: '', label: '全部角色' },
                { value: 'OWNER', label: '👑 CEO' },
                { value: 'ADMIN', label: '🛡️ 官方管理员' },
                { value: 'USER', label: '👤 普通用户' },
              ]}
            />
            <Select
              size="small"
              value={statusFilter}
              style={{ width: 100 }}
              onChange={v => { setPage(1); setStatusFilter(v); }}
              options={[
                { value: '', label: '全部状态' },
                { value: 'ACTIVE', label: '正常' },
                { value: 'BANNED', label: '已封禁' },
              ]}
            />
            <Select
              size="small"
              value={vipFilter}
              style={{ width: 122 }}
              onChange={v => { setPage(1); setVipFilter(v); }}
              options={[
                { value: '', label: '全部会员态' },
                { value: 'VIP', label: '全部有效VIP' },
                { value: 'FREE', label: '非VIP/已过期' },
                { value: 'VIP1', label: '体验 VIP1' },
                { value: 'VIP2', label: '进阶 VIP2' },
                { value: 'VIP3', label: '永久共创 VIP3' },
                { value: 'EXPIRING_SOON', label: '7天内即将到期' },
              ]}
            />
            <button
              onClick={() => void refreshAll()}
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
          dataSource={users}
          rowKey="id"
          scroll={{ x: 'max-content' }}
          pagination={{
            current: page,
            pageSize,
            total,
            showSizeChanger: true,
            pageSizeOptions: ['10', '20', '50'],
            showTotal: t => `共 ${t} 位账号`,
            onChange: (p, ps) => {
              setPage(p);
              setPageSize(ps);
            },
          }}
          columns={[
            { title: 'ID', dataIndex: 'id', key: 'id', width: 72, render: (val: number) => <span className="font-mono text-brand-primary">#{val}</span> },
            { title: '用户名', dataIndex: 'username', key: 'username', render: (text: string) => <span className="font-semibold text-content-primary">{text}</span> },
            { title: '昵称', dataIndex: 'nickname', key: 'nickname', render: (text: string) => text || '—' },
            { title: '注册邮箱', dataIndex: 'email', key: 'email', render: (text: string) => <span className="text-content-secondary text-xs">{text || '—'}</span> },
            { title: '注册日期', dataIndex: 'createdAt', key: 'createdAt', render: (val: string) => val ? new Date(val).toLocaleDateString('zh-CN') : '—' },
            {
              title: '角色',
              dataIndex: 'role',
              key: 'role',
              render: (role: string) => {
                const info = ROLE_TAG[role] || { color: 'default', label: role };
                return <Tag color={info.color}>{info.label}</Tag>;
              }
            },
            {
              title: '状态',
              dataIndex: 'status',
              key: 'status',
              render: (status: string) => (
                <Tag color={status === 'ACTIVE' ? 'green' : 'default'} className="flex items-center gap-1 w-fit">
                  <span className={`w-1.5 h-1.5 rounded-full ${status === 'ACTIVE' ? 'bg-emerald-400 animate-pulse' : 'bg-slate-400'}`} />
                  {status === 'ACTIVE' ? '正常' : '封禁'}
                </Tag>
              )
            },
            {
              title: '会员状态',
              key: 'vip',
              render: (_: unknown, record: UserRecord) => {
                if (record.role === 'OWNER') {
                  return (
                    <div className="flex flex-col gap-0.5">
                      <Tag color="gold" className="w-fit">
                        CEO · 全站最高权益
                      </Tag>
                      <span className="text-[11px] text-content-muted">与普通会员独立</span>
                    </div>
                  );
                }
                if (record.role === 'ADMIN') {
                  const hasPermVip3 = hasOwnPermanentVip(record);
                  if (hasPermVip3) {
                    return (
                      <div className="flex flex-col gap-0.5">
                        <div className="flex flex-wrap gap-1">
                          <Tag color="volcano" className="w-fit">🔥 永久共创 VIP</Tag>
                          <Tag color="red" className="w-fit">官方管理员</Tag>
                        </div>
                        <span className="text-[11px] text-content-muted">原顶级会员申请 · 撤职保留 VIP3</span>
                      </div>
                    );
                  }
                  return (
                    <div className="flex flex-col gap-0.5">
                      <Tag color="cyan" className="w-fit">
                        官方管理员 · 共享顶级权益
                      </Tag>
                      <span className="text-[11px] text-content-muted">CEO 特任 · 撤职收回共享权限</span>
                    </div>
                  );
                }
                const level = record.vip === 1 ? record.vipLevel || 0 : 0;
                const info = VIP_LEVEL_MAP[level] || VIP_LEVEL_MAP[0];
                const expTime = record.vipExpireTime ? new Date(record.vipExpireTime) : null;
                const expired = Boolean(expTime && expTime.getTime() <= Date.now() && level > 0);
                return (
                  <div className="flex flex-col gap-0.5">
                    <Tag color={expired ? 'default' : info.color} className="w-fit">
                      {expired ? `${info.label}(已过期)` : info.label}
                    </Tag>
                    {level === 3 && <span className="text-[11px] text-content-muted">永久有效</span>}
                    {expTime && level > 0 && level < 3 && (
                      <span className="text-[11px] text-content-muted">
                        至 {expTime.toLocaleDateString('zh-CN')}
                      </span>
                    )}
                  </div>
                );
              }
            },
            {
              title: '管理操作',
              key: 'actions',
              render: (_: unknown, record: UserRecord) => {
                const isOwner = record.role === 'OWNER';
                const isOfficial = record.role === 'OWNER' || record.role === 'ADMIN';
                const isSelf = currentUserId !== undefined && Number(record.id) === Number(currentUserId);
                const cannotToggleStatus = isOwner || isSelf || (!isCeo && record.role === 'ADMIN');
                const banTooltip = isOwner
                  ? 'CEO 账号受系统最高保护'
                  : isSelf
                  ? '不可封禁当前登录的自己'
                  : (!isCeo && record.role === 'ADMIN')
                  ? '仅 CEO 可管控官方管理员账号'
                  : '';
                return (
                  <Space size="small" wrap>
                    <Tooltip title={banTooltip}>
                      <Button
                        type="primary"
                        danger={record.status === 'ACTIVE'}
                        ghost
                        size="small"
                        disabled={cannotToggleStatus}
                        onClick={() => void handleToggleUserStatus(record)}
                      >
                        {record.status === 'ACTIVE' ? '封禁' : '解封'}
                      </Button>
                    </Tooltip>
                    <Tooltip title={!isCeo ? '仅 CEO 可任免官方管理员' : isOwner ? 'CEO 账号不可降权' : ''}>
                      <Button
                        size="small"
                        disabled={!isCeo || isOwner}
                        onClick={() => void handleChangeRole(record)}
                      >
                        {record.role === 'ADMIN' ? '撤销管理员' : '设为管理员'}
                      </Button>
                    </Tooltip>
                    {!isOfficial && isCeo && (
                      <>
                        <Select
                          size="small"
                          value={record.vipLevel || 0}
                          style={{ width: 118 }}
                          onChange={(lvl: number) => void handleQuickVip(record, lvl)}
                          options={[
                            { value: 0, label: '取消会员 (0)' },
                            { value: 1, label: '👑 体验(90天)' },
                            { value: 2, label: '🌟 进阶(90天)' },
                            { value: 3, label: '🔥 永久共创' },
                          ]}
                        />
                        <Button
                          size="small"
                          icon={<CalendarClock size={12} className="inline mr-1" />}
                          onClick={() => openVipModal(record)}
                        >
                          期限/续期
                        </Button>
                      </>
                    )}
                  </Space>
                );
              }
            }
          ]}
        />
      </Card>

      {/* VIP 自定义期限与续期弹窗 */}
      <Modal
        title={vipModalUser ? `调整 @${vipModalUser.username} 的会员期限` : '调整会员期限'}
        open={vipModalUser !== null}
        onCancel={() => setVipModalUser(null)}
        onOk={() => void handleSubmitVipModal()}
        confirmLoading={submitting}
        okText="保存配置"
        cancelText="取消"
      >
        {vipModalUser && (
          <div className="space-y-4 py-2 text-sm text-content-primary">
            <div>
              <div className="text-xs text-content-muted mb-1.5">目标会员档位</div>
              <Select
                className="w-full"
                value={modalLevel}
                onChange={v => setModalLevel(v)}
                options={[
                  { value: 0, label: '0 - 取消会员（恢复普通学员）' },
                  { value: 1, label: '1 - 👑 体验 VIP' },
                  { value: 2, label: '2 - 🌟 进阶 VIP' },
                  { value: 3, label: '3 - 🔥 永久共创 VIP（免期限）' },
                ]}
              />
            </div>

            {(modalLevel === 1 || modalLevel === 2) && (
              <>
                <div>
                  <div className="text-xs text-content-muted mb-1.5">有效期计算方式</div>
                  <Radio.Group value={modalMode} onChange={e => setModalMode(e.target.value)}>
                    <Radio value="set">从今日起重新计算天数</Radio>
                    <Radio
                      value="extend"
                      disabled={vipModalUser.vipLevel !== 1 && vipModalUser.vipLevel !== 2}
                    >
                      在当前到期时间基础上顺延
                    </Radio>
                  </Radio.Group>
                </div>

                <div>
                  <div className="text-xs text-content-muted mb-1.5">自定义天数（1 ~ 3650 天）</div>
                  <div className="flex flex-wrap items-center gap-2">
                    <InputNumber
                      min={1}
                      max={3650}
                      value={modalDays}
                      onChange={v => setModalDays(Number(v || 30))}
                    />
                    {[30, 90, 180, 365].map(d => (
                      <Button key={d} size="small" onClick={() => setModalDays(d)}>
                        {d}天
                      </Button>
                    ))}
                  </div>
                </div>
              </>
            )}
          </div>
        )}
      </Modal>

      {/* VIP3 荣誉墙名单管理弹窗 */}
      <Modal
        title="🔥 永久共创 VIP3 荣誉墙名单管理"
        open={foundersOpen}
        onCancel={() => setFoundersOpen(false)}
        footer={[
          <Button key="close" type="primary" onClick={() => setFoundersOpen(false)}>关闭</Button>
        ]}
        width={680}
      >
        <p className="text-xs text-content-muted mb-3">
          以下账号当前持有 VIP 3（永久共创），将自动公开刻名展示在「会员中心 /vip 荣誉墙」中；降级后立即移出。
        </p>
        <Table
          size="small"
          rowKey="id"
          pagination={false}
          dataSource={vipSummary?.founders || []}
          columns={[
            { title: 'ID', dataIndex: 'id', width: 64, render: v => <span className="font-mono text-brand-primary">#{v}</span> },
            { title: '用户名', dataIndex: 'username', render: v => <span className="font-semibold text-content-primary">@{v}</span> },
            { title: '展示昵称', dataIndex: 'nickname', render: v => v || '—' },
            { title: '邮箱', dataIndex: 'email', render: v => <span className="text-xs text-content-muted">{v || '—'}</span> },
            {
              title: '移出荣誉墙',
              key: 'remove',
              render: (_: unknown, f: VipSummary["founders"][number]) => (
                <Button
                  size="small"
                  danger
                  onClick={async () => {
                    try {
                      await adminApi(`/api/admin/users/${f.id}/role`, {
                        method: 'PUT',
                        body: JSON.stringify({ vipLevel: 2, vipDays: 90 }),
                      });
                      message.success(`已将 @${f.username} 调整为进阶 VIP2（移出共创墙）`);
                      onLogAdd?.(`将 @${f.username} 从永久共创 VIP3 调整为 VIP2`, 'WARN');
                      await refreshAll();
                    } catch (e: unknown) {
                      message.error((e instanceof Error && e.message) || '操作失败');
                    }
                  }}
                >
                  降为 VIP2
                </Button>
              )
            }
          ]}
        />
      </Modal>
    </div>
  );
}
