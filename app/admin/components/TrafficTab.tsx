'use client';

import React, { useState, useEffect, useCallback } from 'react';
import dynamic from 'next/dynamic';
import {
  Card,
  Table,
  Tag,
  Button,
  Input,
  Select,
  Popconfirm,
  Space,
  Tooltip,
  message,
} from 'antd';
import { SearchOutlined } from '@ant-design/icons';
import {
  Activity,
  Ban,
  RefreshCw,
  ShieldAlert,
  ShieldCheck,
  Globe,
  Bot,
  HardDriveDownload,
  UserX,
} from 'lucide-react';
import { adminApi, unwrap, formatBytes } from '../lib/adminApi';

const ReactECharts = dynamic(() => import('echarts-for-react'), { ssr: false });

interface TrafficTabProps {
  isDark?: boolean;
  onLogAdd?: (msg: string, type: 'INFO' | 'WARN' | 'SUCCESS') => void;
  onStatsDirty?: () => void;
}

const FILTER_OPTIONS = [
  { key: 'all', label: '全部记录' },
  { key: 'guest', label: '未登录访客' },
  { key: 'page', label: '仅页面浏览' },
  { key: 'bot', label: '仅爬虫' },
  { key: 'error', label: '异常 4xx/5xx' },
  { key: 'blocked', label: '已拦截 403' },
] as const;

const DURATION_OPTIONS = [
  { value: 1, label: '1 小时' },
  { value: 24, label: '24 小时' },
  { value: 168, label: '7 天' },
  { value: 0, label: '永久封禁' },
];

export default function TrafficTab({ isDark = false, onLogAdd, onStatsDirty }: TrafficTabProps) {
  const [days, setDays] = useState<number>(7);
  const [filter, setFilter] = useState<string>('all');
  const [keywordInput, setKeywordInput] = useState<string>('');
  const [keyword, setKeyword] = useState<string>('');

  const [overview, setOverview] = useState<any>({});
  const [blockedList, setBlockedList] = useState<any[]>([]);
  const [loading, setLoading] = useState<boolean>(false);
  const [banLoading, setBanLoading] = useState<boolean>(false);

  const [banIpInput, setBanIpInput] = useState<string>('');
  const [banReasonInput, setBanReasonInput] = useState<string>('');
  const [banDuration, setBanDuration] = useState<number>(24);

  useEffect(() => {
    const timer = setTimeout(() => {
      setKeyword(keywordInput.trim());
    }, 280);
    return () => clearTimeout(timer);
  }, [keywordInput]);

  const fetchAll = useCallback(async () => {
    setLoading(true);
    try {
      const qs = new URLSearchParams({
        days: String(days),
        filter,
      });
      if (keyword) qs.set('keyword', keyword);
      const [ovRes, blRes] = await Promise.all([
        adminApi(`/api/admin/traffic/overview?${qs.toString()}`),
        adminApi('/api/admin/traffic/blocked-ips'),
      ]);
      setOverview(unwrap(ovRes) || {});
      setBlockedList(unwrap(blRes) || []);
    } catch (e: any) {
      message.error(e?.message || '加载访客与流量监控数据失败');
    } finally {
      setLoading(false);
    }
  }, [days, filter, keyword]);

  useEffect(() => {
    void fetchAll();
  }, [fetchAll]);

  const handleBanIp = async (ip: string, reason: string, durationHours: number) => {
    const cleanIp = ip.trim();
    if (!cleanIp) {
      message.warning('请输入要封禁的 IP 地址');
      return;
    }
    setBanLoading(true);
    try {
      await adminApi('/api/admin/traffic/blocked-ips', {
        method: 'POST',
        body: JSON.stringify({
          ip: cleanIp,
          reason: reason.trim() || '异常高频或爬虫抓取',
          durationHours: durationHours > 0 ? durationHours : null,
        }),
      });
      const durLabel = durationHours > 0 ? `${durationHours} 小时` : '永久';
      message.success(`已封禁 IP ${cleanIp}（${durLabel}）`);
      onLogAdd?.(`封禁 IP ${cleanIp}（${durLabel}）`, 'WARN');
      onStatsDirty?.();
      setBanIpInput('');
      setBanReasonInput('');
      await fetchAll();
    } catch (e: any) {
      message.error(e?.message || '封禁 IP 失败');
    } finally {
      setBanLoading(false);
    }
  };

  const handleUnbanIp = async (record: any) => {
    try {
      await adminApi(`/api/admin/traffic/blocked-ips/${record.id}`, {
        method: 'DELETE',
      });
      message.success(`已解封 IP ${record.ip}`);
      onLogAdd?.(`解封 IP ${record.ip}`, 'SUCCESS');
      onStatsDirty?.();
      await fetchAll();
    } catch (e: any) {
      message.error(e?.message || '解封 IP 失败');
    }
  };

  const summary = overview?.summary || {};
  const dailyTrend: any[] = Array.isArray(overview?.dailyTrend) ? overview.dailyTrend : [];
  const topPaths: any[] = Array.isArray(overview?.topPaths) ? overview.topPaths : [];
  const topIps: any[] = Array.isArray(overview?.topIps) ? overview.topIps : [];
  const botBreakdown: any[] = Array.isArray(overview?.botBreakdown) ? overview.botBreakdown : [];
  const recentLogs: any[] = Array.isArray(overview?.recentLogs) ? overview.recentLogs : [];

  const axisColor = isDark ? '#94A3B8' : '#64748B';
  const gridColor = isDark ? '#252D3A' : '#E2E8F0';
  const cardText = isDark ? '#E2E8F0' : '#0F172A';

  const trendOption = {
    backgroundColor: 'transparent',
    tooltip: { trigger: 'axis' },
    legend: {
      top: 0,
      textStyle: { color: axisColor, fontSize: 12 },
      data: ['页面 PV', '独立 IP', '爬虫请求', '流量 (MB)'],
    },
    grid: { top: 38, left: '3%', right: '4%', bottom: '4%', containLabel: true },
    xAxis: {
      type: 'category',
      data: dailyTrend.map(d => String(d.date || '').slice(5)),
      axisLabel: { color: axisColor },
    },
    yAxis: [
      {
        type: 'value',
        name: '次数',
        minInterval: 1,
        axisLabel: { color: axisColor },
        nameTextStyle: { color: axisColor },
        splitLine: { lineStyle: { color: gridColor } },
      },
      {
        type: 'value',
        name: 'MB',
        axisLabel: { color: axisColor },
        nameTextStyle: { color: axisColor },
        splitLine: { show: false },
      },
    ],
    series: [
      {
        name: '页面 PV',
        type: 'line',
        smooth: true,
        itemStyle: { color: isDark ? '#D4AD72' : '#1B3B6F' },
        lineStyle: { width: 2.5, color: isDark ? '#D4AD72' : '#1B3B6F' },
        data: dailyTrend.map(d => Number(d.pageViews || 0)),
      },
      {
        name: '独立 IP',
        type: 'line',
        smooth: true,
        itemStyle: { color: '#0EA5E9' },
        lineStyle: { width: 2, color: '#0EA5E9' },
        data: dailyTrend.map(d => Number(d.uniqueIps || 0)),
      },
      {
        name: '爬虫请求',
        type: 'line',
        smooth: true,
        itemStyle: { color: '#F97316' },
        lineStyle: { width: 2, type: 'dashed', color: '#F97316' },
        data: dailyTrend.map(d => Number(d.botRequests || 0)),
      },
      {
        name: '流量 (MB)',
        type: 'bar',
        yAxisIndex: 1,
        barMaxWidth: 22,
        itemStyle: { color: isDark ? 'rgba(47,133,90,0.65)' : 'rgba(47,133,90,0.55)', borderRadius: [4, 4, 0, 0] },
        data: dailyTrend.map(d => Number((Number(d.totalBytes || 0) / (1024 * 1024)).toFixed(2))),
      },
    ],
  };

  const botPieOption = {
    backgroundColor: 'transparent',
    tooltip: { trigger: 'item', formatter: '{b}: {c} 次 ({d}%)' },
    legend: {
      bottom: 0,
      type: 'scroll',
      textStyle: { color: axisColor, fontSize: 11 },
    },
    series: [
      {
        name: '访问来源类型',
        type: 'pie',
        radius: ['42%', '68%'],
        center: ['50%', '43%'],
        avoidLabelOverlap: true,
        itemStyle: {
          borderRadius: 6,
          borderColor: isDark ? '#141922' : '#FFFFFF',
          borderWidth: 2,
        },
        label: {
          show: true,
          color: cardText,
          fontSize: 11,
          formatter: '{b}\n{d}%',
        },
        data:
          botBreakdown.length > 0
            ? botBreakdown.map(b => ({ name: b.name, value: Number(b.hits || 0) }))
            : [{ name: '暂无数据', value: 1 }],
      },
    ],
  };

  return (
    <div className="space-y-4">
      {/* 顶部控制栏 */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2">
          <div className="flex items-center rounded-xl bg-surface-raised border border-line-subtle p-1">
            {[
              { value: 1, label: '近 24 小时' },
              { value: 7, label: '近 7 天' },
              { value: 30, label: '近 30 天' },
            ].map(opt => (
              <button
                key={opt.value}
                type="button"
                onClick={() => setDays(opt.value)}
                className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors ${
                  days === opt.value
                    ? 'bg-brand-primary text-white dark:text-[#11151D]'
                    : 'text-content-secondary hover:text-content-primary'
                }`}
              >
                {opt.label}
              </button>
            ))}
          </div>
          <Tag color={summary.activeBlockedIps > 0 ? 'red' : 'default'} className="!m-0 !px-2.5 !py-0.5 rounded-lg">
            生效封禁 IP：{summary.activeBlockedIps ?? 0}
          </Tag>
        </div>

        <Button
          icon={<RefreshCw size={14} className={loading ? 'animate-spin' : ''} />}
          onClick={() => void fetchAll()}
          loading={loading}
        >
          刷新监控
        </Button>
      </div>

      {/* 5 张核心 KPI 卡片 */}
      <div className="grid grid-cols-2 md:grid-cols-3 xl:grid-cols-5 gap-3">
        <Card bordered={false} size="small" className="bg-surface-raised border border-line-subtle rounded-xl">
          <div className="flex items-center justify-between text-xs text-content-muted">
            <span>今日 PV / 独立 IP</span>
            <Globe size={14} className="text-sky-500" />
          </div>
          <div className="text-xl font-extrabold font-mono mt-1 text-brand-primary">
            {summary.todayPv ?? 0} <span className="text-sm font-semibold text-content-muted">/ {summary.todayUv ?? 0}</span>
          </div>
          <div className="text-[11px] text-content-muted mt-0.5">
            期内总请求 {summary.totalRequests ?? 0} · 独立访客 {summary.uniqueVisitors ?? 0}
          </div>
        </Card>

        <Card bordered={false} size="small" className="bg-surface-raised border border-line-subtle rounded-xl">
          <div className="flex items-center justify-between text-xs text-content-muted">
            <span>未登录访客占比</span>
            <UserX size={14} className="text-amber-500" />
          </div>
          <div className="text-xl font-extrabold font-mono mt-1 text-amber-600 dark:text-amber-300">
            {summary.guestRatio ?? 0}%
          </div>
          <div className="text-[11px] text-content-muted mt-0.5">
            未登录请求 {summary.guestRequests ?? 0} 次
          </div>
        </Card>

        <Card bordered={false} size="small" className="bg-surface-raised border border-line-subtle rounded-xl">
          <div className="flex items-center justify-between text-xs text-content-muted">
            <span>爬虫 / 自动化占比</span>
            <Bot size={14} className="text-orange-500" />
          </div>
          <div className="text-xl font-extrabold font-mono mt-1 text-orange-600 dark:text-orange-300">
            {summary.botRatio ?? 0}%
          </div>
          <div className="text-[11px] text-content-muted mt-0.5">
            识别爬虫请求 {summary.botRequests ?? 0} 次
          </div>
        </Card>

        <Card bordered={false} size="small" className="bg-surface-raised border border-line-subtle rounded-xl">
          <div className="flex items-center justify-between text-xs text-content-muted">
            <span>期内 API 估算流量</span>
            <HardDriveDownload size={14} className="text-emerald-500" />
          </div>
          <div className="text-xl font-extrabold font-mono mt-1 text-emerald-600 dark:text-emerald-400">
            {formatBytes(summary.totalBytes)}
          </div>
          <div className="text-[11px] text-content-muted mt-0.5">
            今日已计 {formatBytes(summary.todayBytes)}（不含 CDN/Nginx 静态直出）
          </div>
        </Card>

        <Card bordered={false} size="small" className="bg-surface-raised border border-line-subtle rounded-xl">
          <div className="flex items-center justify-between text-xs text-content-muted">
            <span>已拦截 403 / 封禁</span>
            <ShieldAlert size={14} className="text-rose-500" />
          </div>
          <div className="text-xl font-extrabold font-mono mt-1 text-rose-600 dark:text-rose-400">
            {summary.blockedRequests ?? 0} <span className="text-sm font-semibold text-content-muted">/ {summary.activeBlockedIps ?? 0} IP</span>
          </div>
          <div className="text-[11px] text-content-muted mt-0.5">
            黑名单毫秒级内存拦截
          </div>
        </Card>
      </div>

      {/* 趋势图表区 */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-4">
        <Card
          title={
            <span className="text-content-primary font-bold flex items-center gap-2">
              <Activity size={16} className="text-brand-primary" /> 访问趋势与带宽消耗
            </span>
          }
          bordered={false}
          className="xl:col-span-8 bg-surface-raised border border-line-subtle rounded-2xl shadow-sm"
        >
          <ReactECharts option={trendOption} style={{ height: 280 }} notMerge />
        </Card>

        <Card
          title={
            <span className="text-content-primary font-bold flex items-center gap-2">
              <Bot size={16} className="text-orange-500" /> 访客 / 爬虫构成
            </span>
          }
          bordered={false}
          className="xl:col-span-4 bg-surface-raised border border-line-subtle rounded-2xl shadow-sm"
        >
          <ReactECharts option={botPieOption} style={{ height: 280 }} notMerge />
        </Card>
      </div>

      {/* Top 路径与 Top IP */}
      <div className="grid grid-cols-1 xl:grid-cols-2 gap-4">
        <Card
          title={<span className="text-content-primary font-bold">Top 耗流量路径 / 接口</span>}
          bordered={false}
          className="bg-surface-raised border border-line-subtle rounded-2xl shadow-sm"
        >
          <Table
            rowKey={r => `${r.source}:${r.path}`}
            size="small"
            loading={loading}
            dataSource={topPaths}
            pagination={{ pageSize: 8, hideOnSinglePage: true }}
            scroll={{ x: 520 }}
            columns={[
              {
                title: '路径',
                dataIndex: 'path',
                ellipsis: true,
                render: (v: string) => <span className="font-mono text-xs">{v}</span>,
              },
              {
                title: '来源',
                dataIndex: 'source',
                width: 68,
                render: (s: string) => (
                  <Tag color={s === 'page' ? 'blue' : 'geekblue'} className="!m-0">
                    {s === 'page' ? '页面' : 'API'}
                  </Tag>
                ),
              },
              { title: '请求', dataIndex: 'hits', width: 64, align: 'right' as const },
              { title: '未登录', dataIndex: 'guestHits', width: 68, align: 'right' as const },
              {
                title: '爬虫',
                dataIndex: 'botHits',
                width: 60,
                align: 'right' as const,
                render: (n: number) => (n > 0 ? <span className="text-orange-500 font-semibold">{n}</span> : 0),
              },
              {
                title: '流量',
                dataIndex: 'totalBytes',
                width: 88,
                align: 'right' as const,
                render: (b: number) => <span className="font-mono text-xs font-semibold">{formatBytes(b)}</span>,
              },
            ]}
          />
        </Card>

        <Card
          title={<span className="text-content-primary font-bold">Top 高频访问 IP</span>}
          bordered={false}
          className="bg-surface-raised border border-line-subtle rounded-2xl shadow-sm"
        >
          <Table
            rowKey="ip"
            size="small"
            loading={loading}
            dataSource={topIps}
            pagination={{ pageSize: 8, hideOnSinglePage: true }}
            scroll={{ x: 560 }}
            columns={[
              {
                title: 'IP 地址',
                dataIndex: 'ip',
                width: 138,
                render: (ip: string, r: any) => (
                  <div className="flex flex-col">
                    <span className="font-mono text-xs font-semibold">{ip}</span>
                    {r.topBotName ? (
                      <span className="text-[10px] text-orange-500">{r.topBotName}</span>
                    ) : r.isLoopback ? (
                      <span className="text-[10px] text-content-muted">本地回环</span>
                    ) : null}
                  </div>
                ),
              },
              { title: '请求', dataIndex: 'hits', width: 60, align: 'right' as const },
              { title: 'PV', dataIndex: 'pageViews', width: 52, align: 'right' as const },
              {
                title: '流量',
                dataIndex: 'totalBytes',
                width: 84,
                align: 'right' as const,
                render: (b: number) => <span className="font-mono text-xs">{formatBytes(b)}</span>,
              },
              {
                title: '操作',
                key: 'action',
                width: 150,
                render: (_: any, r: any) => {
                  if (r.isLoopback) {
                    return <Tag className="!m-0">本机保护</Tag>;
                  }
                  if (r.isBlocked) {
                    return <Tag color="red" className="!m-0">已封禁</Tag>;
                  }
                  return (
                    <Space size={4}>
                      <Popconfirm
                        title={`封禁 ${r.ip} 24 小时？`}
                        onConfirm={() => void handleBanIp(r.ip, r.topBotName ? `疑似爬虫 ${r.topBotName}` : '高频异常访问', 24)}
                      >
                        <Button size="small" danger type="link" className="!px-1">
                          封24h
                        </Button>
                      </Popconfirm>
                      <Popconfirm
                        title={`永久封禁 ${r.ip}？`}
                        onConfirm={() => void handleBanIp(r.ip, r.topBotName ? `爬虫封禁 ${r.topBotName}` : '高频异常永久封禁', 0)}
                      >
                        <Button size="small" danger type="text" className="!px-1">
                          永久
                        </Button>
                      </Popconfirm>
                    </Space>
                  );
                },
              },
            ]}
          />
        </Card>
      </div>

      {/* IP 黑名单管理 */}
      <Card
        title={
          <span className="text-content-primary font-bold flex items-center gap-2">
            <Ban size={16} className="text-rose-500" /> IP 黑名单管理
          </span>
        }
        bordered={false}
        className="bg-surface-raised border border-line-subtle rounded-2xl shadow-sm"
      >
        <div className="flex flex-wrap items-center gap-2 mb-3">
          <Input
            placeholder="输入 IP，例如 203.0.113.10"
            value={banIpInput}
            onChange={e => setBanIpInput(e.target.value)}
            style={{ width: 220 }}
            allowClear
          />
          <Input
            placeholder="封禁原因（可选）"
            value={banReasonInput}
            onChange={e => setBanReasonInput(e.target.value)}
            style={{ width: 240 }}
            allowClear
          />
          <Select
            value={banDuration}
            onChange={setBanDuration}
            options={DURATION_OPTIONS}
            style={{ width: 120 }}
          />
          <Button
            type="primary"
            danger
            loading={banLoading}
            icon={<Ban size={14} />}
            onClick={() => void handleBanIp(banIpInput, banReasonInput, banDuration)}
          >
            立即封禁
          </Button>
        </div>

        <Table
          rowKey="id"
          size="small"
          dataSource={blockedList}
          pagination={{ pageSize: 8, hideOnSinglePage: true }}
          locale={{ emptyText: '当前没有封禁中的 IP' }}
          scroll={{ x: 640 }}
          columns={[
            {
              title: 'IP 地址',
              dataIndex: 'ip',
              width: 150,
              render: (ip: string) => <span className="font-mono text-xs font-semibold">{ip}</span>,
            },
            {
              title: '状态',
              dataIndex: 'active',
              width: 78,
              render: (active: boolean) =>
                active ? <Tag color="red" className="!m-0">生效中</Tag> : <Tag className="!m-0">已过期</Tag>,
            },
            { title: '原因', dataIndex: 'reason', ellipsis: true },
            { title: '操作人', dataIndex: 'operator', width: 100 },
            {
              title: '已拦截',
              dataIndex: 'hitCount',
              width: 80,
              align: 'right' as const,
              render: (n: number) => <span className="font-mono text-xs">{n} 次</span>,
            },
            {
              title: '到期时间',
              dataIndex: 'expiresAt',
              width: 158,
              render: (v: string | null) => <span className="font-mono text-xs">{v || '永久封禁'}</span>,
            },
            {
              title: '操作',
              key: 'unban',
              width: 90,
              render: (_: any, r: any) => (
                <Popconfirm title={`确认解封 ${r.ip}？`} onConfirm={() => void handleUnbanIp(r)}>
                  <Button size="small" type="link" icon={<ShieldCheck size={13} />}>
                    解封
                  </Button>
                </Popconfirm>
              ),
            },
          ]}
        />
      </Card>

      {/* 实时访客与请求明细 */}
      <Card
        title={
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="text-content-primary font-bold">最近访客与请求明细（最新 80 条）</span>
            <Input
              placeholder="搜索 IP / 路径 / 爬虫名"
              prefix={<SearchOutlined className="text-content-muted" />}
              value={keywordInput}
              onChange={e => setKeywordInput(e.target.value)}
              style={{ width: 220 }}
              allowClear
            />
          </div>
        }
        bordered={false}
        className="bg-surface-raised border border-line-subtle rounded-2xl shadow-sm"
      >
        <div className="flex flex-wrap gap-1.5 mb-3">
          {FILTER_OPTIONS.map(opt => (
            <button
              key={opt.key}
              type="button"
              onClick={() => setFilter(opt.key)}
              className={`px-2.5 py-1 rounded-lg text-xs font-medium border transition-colors ${
                filter === opt.key
                  ? 'bg-brand-primary text-white dark:text-[#11151D] border-transparent'
                  : 'border-line-subtle text-content-secondary hover:text-content-primary'
              }`}
            >
              {opt.label}
            </button>
          ))}
        </div>

        <Table
          rowKey="id"
          size="small"
          loading={loading}
          dataSource={recentLogs}
          pagination={{ pageSize: 12, showSizeChanger: true }}
          scroll={{ x: 920 }}
          columns={[
            {
              title: '时间',
              dataIndex: 'createdAt',
              width: 148,
              render: (v: string) => <span className="font-mono text-[11px] text-content-muted">{v}</span>,
            },
            {
              title: 'IP',
              dataIndex: 'ip',
              width: 126,
              render: (ip: string) => <span className="font-mono text-xs">{ip}</span>,
            },
            {
              title: '身份',
              key: 'auth',
              width: 90,
              render: (_: any, r: any) =>
                r.isAuthenticated ? (
                  <Tag color="green" className="!m-0">UID {r.userId ?? ''}</Tag>
                ) : (
                  <Tag color="gold" className="!m-0">未登录</Tag>
                ),
            },
            {
              title: '类型',
              dataIndex: 'source',
              width: 64,
              render: (s: string) => (
                <Tag color={s === 'page' ? 'blue' : 'default'} className="!m-0">
                  {s === 'page' ? '页面' : 'API'}
                </Tag>
              ),
            },
            {
              title: '路径',
              dataIndex: 'path',
              ellipsis: true,
              render: (v: string, r: any) => (
                <Tooltip title={`${r.method} ${v}${r.userAgent ? `\nUA: ${r.userAgent}` : ''}`}>
                  <span className="font-mono text-xs">
                    <span className="text-content-muted mr-1">{r.method}</span>
                    {v}
                  </span>
                </Tooltip>
              ),
            },
            {
              title: '状态',
              dataIndex: 'statusCode',
              width: 68,
              align: 'center' as const,
              render: (code: number) => (
                <Tag color={code >= 500 ? 'red' : code >= 400 ? 'orange' : 'success'} className="!m-0">
                  {code}
                </Tag>
              ),
            },
            {
              title: '流量',
              dataIndex: 'bytesSent',
              width: 82,
              align: 'right' as const,
              render: (b: number) => <span className="font-mono text-xs">{b > 0 ? formatBytes(b) : '-'}</span>,
            },
            {
              title: '设备 / 爬虫',
              key: 'ua',
              width: 120,
              render: (_: any, r: any) =>
                r.isBot ? (
                  <Tag color="volcano" className="!m-0">{r.botName || 'Bot'}</Tag>
                ) : (
                  <span className="text-xs text-content-muted">{r.deviceType || 'desktop'}</span>
                ),
            },
            {
              title: '操作',
              key: 'op',
              width: 72,
              render: (_: any, r: any) => {
                if (r.isLoopback) return <span className="text-[11px] text-content-muted">本机</span>;
                if (r.isBlocked) return <Tag color="red" className="!m-0">已封</Tag>;
                return (
                  <Popconfirm
                    title={`封禁 ${r.ip} 24 小时？`}
                    onConfirm={() => void handleBanIp(r.ip, r.botName ? `爬虫 ${r.botName}` : '手动封禁', 24)}
                  >
                    <Button size="small" type="link" danger className="!px-0">
                      封禁
                    </Button>
                  </Popconfirm>
                );
              },
            },
          ]}
        />
      </Card>
    </div>
  );
}
