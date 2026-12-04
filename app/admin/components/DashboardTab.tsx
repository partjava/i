'use client';

import React from 'react';
import dynamic from 'next/dynamic';
import { Row, Col, Card, Statistic, Table, Button, Tag } from 'antd';
import { Users, FileText, Cpu, Activity, Database, Server, RefreshCw, GraduationCap, Crown, BookOpen, MessageSquare, Bot } from 'lucide-react';
import TerminalConsole from './TerminalConsole';
import { formatBytes } from '../lib/adminApi';

const ReactECharts = dynamic(() => import('echarts-for-react'), { ssr: false });

interface DashboardTabProps {
  users: Array<{ username: string }>;
  containers: Array<{ id: string; name: string; status: string; cpu: string; memory: string; uptime: string }>;
  logs: Array<{ time: string; type: string; msg: string }>;
  restartingId: string | null;
  onRebootContainer: (id: string) => void;
  onLogAdd: (msg: string, type: 'INFO' | 'WARN' | 'SUCCESS') => void;
  sysInfo: any;
  stats?: any;
  isDark?: boolean;
  onNavigateTab?: (tab: 'dashboard' | 'users' | 'challenges' | 'notes' | 'comments' | 'courses' | 'library' | 'ai') => void;
}

export default function DashboardTab({
  users,
  containers,
  logs,
  restartingId,
  onRebootContainer,
  onLogAdd,
  sysInfo,
  stats,
  isDark = false,
  onNavigateTab,
}: DashboardTabProps) {
  const axisColor = isDark ? '#94A3B8' : '#64748B';
  const gridColor = isDark ? '#252D3A' : '#E2E8F0';
  const primaryChart = isDark ? '#D4AD72' : '#1B3B6F';
  const primaryAreaTop = isDark ? 'rgba(212, 173, 114, 0.34)' : 'rgba(27, 59, 111, 0.28)';
  const secondaryChart = '#2F855A';
  const secondaryAreaTop = 'rgba(47, 133, 90, 0.28)';
  const piePalette = isDark
    ? ['#D4AD72', '#5B8DEF', '#34D399', '#C68B59', '#94A3B8', '#E2B478']
    : ['#1B3B6F', '#2F855A', '#C68B59', '#4A6FA5', '#64748B', '#D4AD72'];

  const hasTrendData = Array.isArray(stats?.weeklyTrend) && stats.weeklyTrend.length > 0;
  const lineOption = {
    backgroundColor: 'transparent',
    tooltip: {
      trigger: 'axis',
      axisPointer: { type: 'cross', label: { backgroundColor: isDark ? '#1C222D' : '#1B3B6F' } }
    },
    legend: {
      top: 0,
      data: ['活跃学员人数', '代码提交评测次数'],
      textStyle: { color: axisColor }
    },
    grid: { top: 36, left: '3%', right: '4%', bottom: '4%', containLabel: true },
    xAxis: [
      {
        type: 'category',
        boundaryGap: false,
        data: hasTrendData ? stats.weeklyTrend.map((t: any) => t.day) : ['周一', '周二', '周三', '周四', '周五', '周六', '今日'],
        axisLabel: { color: axisColor }
      }
    ],
    yAxis: [
      { type: 'value', minInterval: 1, axisLabel: { color: axisColor }, splitLine: { lineStyle: { color: gridColor } } }
    ],
    series: [
      {
        name: '活跃学员人数',
        type: 'line',
        smooth: true,
        areaStyle: {
          color: {
            type: 'linear', x: 0, y: 0, x2: 0, y2: 1,
            colorStops: [{ offset: 0, color: primaryAreaTop }, { offset: 1, color: 'rgba(0, 0, 0, 0)' }]
          }
        },
        itemStyle: { color: primaryChart },
        lineStyle: { width: 2.5, color: primaryChart },
        data: hasTrendData ? stats.weeklyTrend.map((t: any) => Number(t.activeUsers || 0)) : [0, 0, 0, 0, 0, 0, 0]
      },
      {
        name: '代码提交评测次数',
        type: 'line',
        smooth: true,
        areaStyle: {
          color: {
            type: 'linear', x: 0, y: 0, x2: 0, y2: 1,
            colorStops: [{ offset: 0, color: secondaryAreaTop }, { offset: 1, color: 'rgba(0, 0, 0, 0)' }]
          }
        },
        itemStyle: { color: secondaryChart },
        lineStyle: { width: 2.5, color: secondaryChart },
        data: hasTrendData ? stats.weeklyTrend.map((t: any) => Number(t.submissions || 0)) : [0, 0, 0, 0, 0, 0, 0]
      }
    ]
  };

  // ECharts Pie Option — 优先使用真实关卡阶段分布
  const stageDist = Array.isArray(stats?.stageDistribution) ? stats.stageDistribution : [];
  const pieOption = {
    backgroundColor: 'transparent',
    color: piePalette,
    tooltip: { trigger: 'item', formatter: '{a} <br/>{b} : {c} ({d}%)' },
    legend: { bottom: '0', left: 'center', textStyle: { color: axisColor }, type: 'scroll' },
    series: [
      {
        name: '关卡阶段分布',
        type: 'pie',
        radius: ['45%', '70%'],
        avoidLabelOverlap: false,
        itemStyle: { borderRadius: 8, borderColor: isDark ? '#151921' : '#FFFFFF', borderWidth: 2 },
        label: { show: false, position: 'center' },
        emphasis: { label: { show: true, fontSize: 14, fontWeight: 'bold', color: isDark ? '#F2EDE4' : '#0F1D33' } },
        labelLine: { show: false },
        data: stageDist.length > 0
          ? stageDist.map((item: any) => ({ value: Number(item.value || 0), name: item.name || `阶段 ${item.stageId}` }))
          : [{ value: stats?.challenges || 0, name: '暂无阶段分布数据' }]
      }
    ]
  };

  return (
    <div className="flex flex-col gap-5">
      {/* 核心统计指标卡（第一排：用户/内容/PDF/AI） */}
      <Row gutter={[16, 16]}>
        <Col xs={24} sm={12} lg={6}>
          <Card
            bordered={false}
            className="bg-surface-raised border border-line-subtle shadow-sm rounded-2xl cursor-pointer hover:border-line-strong transition-colors"
            onClick={() => onNavigateTab?.('users')}
          >
            <Statistic
              title={<span className="text-content-muted text-xs font-medium">注册学员 / VIP 会员</span>}
              value={stats?.users ?? 0}
              suffix={<span className="text-xs font-medium text-amber-600 dark:text-amber-300 ml-1">/ VIP {stats?.vipTotal ?? 0}</span>}
              prefix={<Users className="text-brand-primary mr-2" size={18} />}
              valueStyle={{ color: isDark ? '#F2EDE4' : '#0F1D33', fontWeight: 800 }}
            />
            <div className="text-[11px] text-content-muted mt-2">
              管理员 {stats?.admins ?? 0} 人 · 7天内到期 {stats?.vipExpiringSoon ?? 0} 人 · 封禁 {stats?.banned ?? 0}
            </div>
          </Card>
        </Col>
        <Col xs={24} sm={12} lg={6}>
          <Card
            bordered={false}
            className="bg-surface-raised border border-line-subtle shadow-sm rounded-2xl cursor-pointer hover:border-line-strong transition-colors"
            onClick={() => onNavigateTab?.('notes')}
          >
            <Statistic
              title={<span className="text-content-muted text-xs font-medium">随堂笔记 / 社区评论</span>}
              value={stats?.notes ?? 0}
              suffix={<span className="text-xs font-medium text-sky-600 dark:text-sky-300 ml-1">/ {stats?.comments ?? 0} 评</span>}
              prefix={<FileText className="text-emerald-600 mr-2" size={18} />}
              valueStyle={{ color: isDark ? '#F2EDE4' : '#0F1D33', fontWeight: 800 }}
            />
            <div className="text-[11px] text-emerald-600 dark:text-emerald-400 mt-2">公开笔记 {stats?.publicNotes ?? 0} 篇</div>
          </Card>
        </Col>
        <Col xs={24} sm={12} lg={6}>
          <Card
            bordered={false}
            className="bg-surface-raised border border-line-subtle shadow-sm rounded-2xl cursor-pointer hover:border-line-strong transition-colors"
            onClick={() => onNavigateTab?.('library')}
          >
            <Statistic
              title={<span className="text-content-muted text-xs font-medium">PDF 图书馆藏书</span>}
              value={stats?.pdfBooks ?? 0}
              suffix={<span className="text-xs font-medium text-content-muted ml-1">本</span>}
              prefix={<BookOpen className="text-[#C68B59] mr-2" size={18} />}
              valueStyle={{ color: isDark ? '#F2EDE4' : '#0F1D33', fontWeight: 800 }}
            />
            <div className="text-[11px] text-content-muted mt-2">
              用户上传 {stats?.pdfUserBooks ?? 0} 本 · 占用 {formatBytes(stats?.pdfTotalBytes)}
            </div>
          </Card>
        </Col>
        <Col xs={24} sm={12} lg={6}>
          <Card
            bordered={false}
            className="bg-surface-raised border border-line-subtle shadow-sm rounded-2xl cursor-pointer hover:border-line-strong transition-colors"
            onClick={() => onNavigateTab?.('ai')}
          >
            <Statistic
              title={<span className="text-content-muted text-xs font-medium">AI 对话与消息总量</span>}
              value={stats?.aiConversations ?? 0}
              suffix={<span className="text-xs font-medium text-content-muted ml-1">会话</span>}
              prefix={<Bot className="text-[#D4AD72] mr-2" size={18} />}
              valueStyle={{ color: isDark ? '#F2EDE4' : '#0F1D33', fontWeight: 800 }}
            />
            <div className="text-[11px] text-content-muted mt-2">
              累计消息 {stats?.aiMessages ?? 0} 条 · 课程 {stats?.customCourses ?? 0} 门
            </div>
          </Card>
        </Col>
      </Row>

      {/* 第二排精简经营快览 */}
      <Row gutter={[16, 16]}>
        <Col xs={12} sm={6}>
          <Card bordered={false} size="small" className="bg-surface-raised border border-line-subtle rounded-xl cursor-pointer hover:border-line-strong" onClick={() => onNavigateTab?.('challenges')}>
            <div className="flex items-center justify-between text-xs text-content-muted">
              <span>已发布关卡</span>
              <Activity size={14} className="text-brand-primary" />
            </div>
            <div className="text-lg font-bold text-content-primary mt-1">{stats?.challenges ?? 0}</div>
          </Card>
        </Col>
        <Col xs={12} sm={6}>
          <Card bordered={false} size="small" className="bg-surface-raised border border-line-subtle rounded-xl cursor-pointer hover:border-line-strong" onClick={() => onNavigateTab?.('courses')}>
            <div className="flex items-center justify-between text-xs text-content-muted">
              <span>自建翻书课程</span>
              <GraduationCap size={14} className="text-emerald-600" />
            </div>
            <div className="text-lg font-bold text-content-primary mt-1">{stats?.customCourses ?? 0} <span className="text-xs font-normal text-content-muted">({stats?.customCategories ?? 0} 学科)</span></div>
          </Card>
        </Col>
        <Col xs={12} sm={6}>
          <Card bordered={false} size="small" className="bg-surface-raised border border-line-subtle rounded-xl cursor-pointer hover:border-line-strong" onClick={() => onNavigateTab?.('comments')}>
            <div className="flex items-center justify-between text-xs text-content-muted">
              <span>社区评论流</span>
              <MessageSquare size={14} className="text-sky-600" />
            </div>
            <div className="text-lg font-bold text-content-primary mt-1">{stats?.comments ?? 0}</div>
          </Card>
        </Col>
        <Col xs={12} sm={6}>
          <Card bordered={false} size="small" className="bg-surface-raised border border-line-subtle rounded-xl cursor-pointer hover:border-line-strong" onClick={() => onNavigateTab?.('users')}>
            <div className="flex items-center justify-between text-xs text-content-muted">
              <span>永久共创 VIP3</span>
              <Crown size={14} className="text-amber-500" />
            </div>
            <div className="text-lg font-bold text-content-primary mt-1">{stats?.vip3Count ?? 0} <span className="text-xs font-normal text-content-muted">(V1:{stats?.vip1Count ?? 0} / V2:{stats?.vip2Count ?? 0})</span></div>
          </Card>
        </Col>
      </Row>

      {/* 数据图表展示 */}
      <Row gutter={[16, 16]}>
        <Col xs={24} lg={16}>
          <Card
            title={
              <div className="flex items-center justify-between gap-2">
                <span className="text-content-primary font-bold flex items-center gap-2"><Activity size={16} className="text-brand-primary" /> 学员活跃度与代码评测频次趋势</span>
                {!hasTrendData && (
                  <span className="text-[11px] font-normal px-2 py-0.5 rounded-full bg-surface-muted text-content-muted border border-line-subtle">
                    等待实时埋点上报
                  </span>
                )}
              </div>
            }
            bordered={false}
            className="bg-surface-raised border border-line-subtle shadow-sm rounded-2xl"
          >
            <ReactECharts option={lineOption} style={{ height: '270px' }} />
          </Card>
        </Col>
        <Col xs={24} lg={8}>
          <Card title={<span className="text-content-primary font-bold flex items-center gap-2"><GraduationCap size={16} className="text-[#D4AD72]" /> 关卡技术类别覆盖图</span>} bordered={false} className="bg-surface-raised border border-line-subtle shadow-sm rounded-2xl">
            <ReactECharts option={pieOption} style={{ height: '270px' }} />
          </Card>
        </Col>
      </Row>

      {/* 沙箱节点监控 & 交互命令终端 */}
      <Row gutter={[16, 16]}>
        <Col xs={24} lg={12}>
          <Card title={<span className="text-content-primary font-bold flex items-center gap-2"><Server size={16} className="text-brand-primary" /> 运行时节点与基础设施遥测</span>} bordered={false} className="bg-surface-raised border border-line-subtle shadow-sm rounded-2xl">
            <Table
              dataSource={containers}
              rowKey="id"
              scroll={{ x: 'max-content' }}
              pagination={false}
              size="small"
              columns={[
                { title: '节点名称', dataIndex: 'name', key: 'name', render: text => <span className="font-mono text-xs text-content-primary">{text}</span> },
                { title: '状态', dataIndex: 'status', key: 'status', render: val => <Tag color={val === 'RUNNING' ? 'green' : 'red'}>{val}</Tag> },
                { title: '负载 / 可用', dataIndex: 'cpu', key: 'cpu', render: val => <span className="font-mono text-xs text-amber-600 dark:text-amber-300">{val}</span> },
                { title: '内存 / 占用', dataIndex: 'memory', key: 'memory', render: val => <span className="font-mono text-xs text-content-secondary">{val}</span> },
                { title: '运行时长 / 规模', dataIndex: 'uptime', key: 'uptime' },
                {
                  title: '运维',
                  key: 'reboot',
                  render: (_, record) => (
                    <Button
                      size="small"
                      icon={<RefreshCw size={10} className={`inline mr-1 ${restartingId === record.id ? 'animate-spin' : ''}`} />}
                      disabled={restartingId !== null}
                      onClick={() => onRebootContainer(record.id)}
                    >
                      {record.id === 'jvm-main' ? 'GC 刷新' : '刷新'}
                    </Button>
                  )
                }
              ]}
            />
          </Card>
        </Col>
        
        <Col xs={24} lg={12}>
          <TerminalConsole users={users} onLogAdd={onLogAdd} sysInfo={sysInfo} stats={stats} logs={logs} containers={containers} />
        </Col>
      </Row>

      {/* 实时滚动审计日志 */}
      <Row gutter={[16, 16]}>
        <Col span={24}>
          <Card title={<span className="text-content-primary font-bold flex items-center gap-2"><Database size={16} className="text-brand-primary" /> 实时系统运行与安全审计日志</span>} bordered={false} className="bg-surface-raised border border-line-subtle shadow-sm rounded-2xl">
            <div className="flex flex-col gap-2 font-mono text-xs max-h-[160px] overflow-y-auto pr-2">
              {logs.map((log, idx) => (
                <div key={idx} className="flex gap-2 items-start border-b border-line-subtle pb-2">
                  <span className="text-content-muted">{log.time}</span>
                  <span className={log.type === 'SUCCESS' ? 'text-emerald-600' : log.type === 'WARN' ? 'text-amber-500' : 'text-brand-primary'}>
                    [{log.type}]
                  </span>
                  <span className="text-content-secondary break-all">{log.msg}</span>
                </div>
              ))}
            </div>
          </Card>
        </Col>
      </Row>
    </div>
  );
}
