export type VipLevel = 0 | 1 | 2 | 3;

export interface VipPlanMeta {
  level: Exclude<VipLevel, 0>;
  price: string;
  duration: string;
  title: string;
  subtitle: string;
  badge: string;
  pdfLimitLabel: string;
  accentHex: string;
  features: string[];
  limitations?: string[];
  warning?: string;
}

export interface VipComparisonRow {
  feature: string;
  category: string;
  href?: string;
  free: string;
  tier1: string;
  tier2: string;
  tier3: string;
}

export const VIP_PLANS: VipPlanMeta[] = [
  {
    level: 1,
    price: '¥1.99',
    duration: '3 个月',
    title: '体验 VIP',
    subtitle: '解锁个人书架导入与深度 AI 检索',
    badge: '入门首选',
    pdfLimitLabel: '最多 5 本个人 PDF',
    accentHex: '#B8862E',
    features: [
      '个人 PDF 书架导入（最多 5 本私人教材）',
      'AI 工作台与伴学助手开启「实时联网检索 / 深度 Agent 轨迹」',
      '一键全量导出个人学习记录与笔记 JSON',
      '全站流金身份徽章与个人名片高亮',
    ],
    limitations: ['一键复用他人笔记', '自主投稿星图关卡', '自建双页翻书课程'],
  },
  {
    level: 2,
    price: '¥9.99',
    duration: '3 个月',
    title: '进阶 VIP',
    subtitle: '大容量私有书架 + 笔记复用 + 出题创作',
    badge: '最受欢迎',
    pdfLimitLabel: '最多 50 本个人 PDF',
    accentHex: '#1B3B6F',
    features: [
      '包含体验 VIP 全部特权',
      '个人 PDF 书架扩容至 50 本私人教材与批注',
      '一键克隆 / 复用社区公开笔记到个人笔记库',
      '自主创作与投稿星图闯关关卡（官方题库共创）',
      'AI 产物一键落库（直达代码工坊 / 存为正式笔记）',
      '进阶流光身份徽章与名片专属标识',
    ],
    limitations: ['自建专属双页翻书课程', '共创者荣誉墙永久刻名'],
  },
  {
    level: 3,
    price: '¥99.99',
    duration: '永久有效',
    title: '永久共创 VIP',
    subtitle: '无限书架 + 零代码建课 + 永久共创权益',
    badge: '永久共创',
    pdfLimitLabel: '个人 PDF 无限导入',
    accentHex: '#D4AD72',
    warning: '永久生效 · 适合深度全栈学习者与长期共建者',
    features: [
      '包含进阶 VIP 全部特权且终身有效',
      '个人 PDF 图书不限量上传与跨端云书架管理',
      '零代码自建专属双页翻书课程与自定义学科体系',
      '全站公开共创视频课程（支持粘贴 B 站链接批量导入，所有视频全站公开无私密）',
      '唯一具备主动申请「官方管理员」资格的会员档位（获批保留永久 VIP 标志，撤职不取消）',
      '永久共创者真实荣誉墙刻名与身份认证',
      '新功能优先内测与作者一对一工程开发指导',
    ],
  },
];

export const VIP_COMPARISON_MATRIX: VipComparisonRow[] = [
  {
    category: '学习资源',
    feature: '41 门全栈课程 · 120 篇 IT 演进 · 星图算法闯关 · 知识图谱',
    href: '/knowledge-graph',
    free: '全部开放',
    tier1: '全部开放',
    tier2: '全部开放',
    tier3: '全部开放',
  },
  {
    category: 'PDF 书架',
    feature: '7 本开源经典示范 PDF 在线精读与图钉批注',
    href: '/study/library',
    free: '免费精读',
    tier1: '免费精读',
    tier2: '免费精读',
    tier3: '免费精读',
  },
  {
    category: 'PDF 书架',
    feature: '导入个人私有 PDF 图书与云端书签管理',
    href: '/study/library',
    free: '暂不可导入',
    tier1: '最多 5 本',
    tier2: '最多 50 本',
    tier3: '不限量',
  },
  {
    category: 'AI 工作台',
    feature: '基础流式问答 & 代码解析',
    href: '/tools/ai-assistant',
    free: '基础可用',
    tier1: '优先响应',
    tier2: '优先响应',
    tier3: '全能力优先',
  },
  {
    category: 'AI 工作台',
    feature: '深度 Agent 思考轨迹 & 全站/伴学实时联网检索',
    href: '/tools/ai-assistant',
    free: '—',
    tier1: '已解锁',
    tier2: '已解锁',
    tier3: '已解锁',
  },
  {
    category: 'AI 工作台',
    feature: 'AI 代码产物直达代码工坊 / 一键存为正式笔记',
    href: '/tools/ai-assistant',
    free: '—',
    tier1: '—',
    tier2: '已解锁',
    tier3: '已解锁',
  },
  {
    category: '个人数据',
    feature: '全量学习记录 / 笔记 / 挑战 JSON 导出',
    href: '/profile',
    free: '—',
    tier1: '已解锁',
    tier2: '已解锁',
    tier3: '已解锁',
  },
  {
    category: '社区与闯关',
    feature: '一键复用 / 克隆他人公开随堂笔记',
    href: '/notes',
    free: '—',
    tier1: '—',
    tier2: '已解锁',
    tier3: '已解锁',
  },
  {
    category: '社区与闯关',
    feature: '自主创作并投稿星图闯关关卡',
    href: '/challenges',
    free: '—',
    tier1: '—',
    tier2: '已解锁',
    tier3: '已解锁',
  },
  {
    category: '内容创作',
    feature: '零代码创建专属双页翻书课程与学科体系',
    href: '/study/manage',
    free: '—',
    tier1: '—',
    tier2: '—',
    tier3: '已解锁（永久）',
  },
  {
    category: '视频教程',
    feature: '共创添加公开视频课程与 B 站章节（全站公开 · 无私密视频）',
    href: '/study/videos',
    free: '免费观看',
    tier1: '免费观看',
    tier2: '免费观看',
    tier3: '可添加公开视频',
  },
  {
    category: '社区治理',
    feature: '主动申请成为「官方管理员」（获批保留永久共创 VIP 标志）',
    href: '/vip',
    free: '—',
    tier1: '—',
    tier2: '—',
    tier3: '可提交申请',
  },
  {
    category: '荣誉与共创',
    feature: '全站永久共创者真实荣誉墙刻名与 1 对 1 指导',
    href: '/vip',
    free: '—',
    tier1: '—',
    tier2: '—',
    tier3: '永久刻名',
  },
];

export interface VipUserLike {
  role?: string | null;
  vip?: boolean | number | null;
  vipLevel?: number | null;
  vipExpireTime?: string | null;
}

export function isCeoRole(role?: string | null): boolean {
  if (!role) return false;
  return role.trim().toUpperCase() === 'OWNER';
}

export function isOfficialAdminRole(role?: string | null): boolean {
  return isAdminRole(role);
}

export function isAdminRole(role?: string | null): boolean {
  if (!role) return false;
  const norm = role.trim().toUpperCase();
  return norm === 'ADMIN' || norm === 'OWNER';
}

export function hasOwnPermanentVip(user?: VipUserLike | null): boolean {
  if (!user || isCeoRole(user.role)) return false;
  const activeFlag = user.vip === true || user.vip === 1;
  return activeFlag && Number(user.vipLevel || 0) >= 3 &&
    (!user.vipExpireTime || Date.parse(user.vipExpireTime) > Date.now());
}

export function getAccountIdentityBadge(user?: VipUserLike | null): {
  label: string;
  fullLabel: string;
  isOfficial: boolean;
  isCeo: boolean;
  hasPermanentVip: boolean;
  secondaryBadge?: string;
} {
  if (isCeoRole(user?.role)) {
    return {
      label: 'CEO',
      fullLabel: 'CEO · 官方顶级管理员',
      isOfficial: true,
      isCeo: true,
      hasPermanentVip: false,
    };
  }
  if (isAdminRole(user?.role)) {
    const permVip = hasOwnPermanentVip(user);
    if (permVip) {
      return {
        label: '官方管理员',
        secondaryBadge: '永久共创 VIP',
        fullLabel: '官方管理员 · 永久共创 VIP（撤职仍保留顶级会员）',
        isOfficial: true,
        isCeo: false,
        hasPermanentVip: true,
      };
    }
    return {
      label: '官方管理员',
      secondaryBadge: 'CEO 特任·共享顶级权益',
      fullLabel: '官方管理员 · CEO 特任共享顶级权益（非永久会员，撤职即收回）',
      isOfficial: true,
      isCeo: false,
      hasPermanentVip: false,
    };
  }
  const lvl = getEffectiveVipLevel(user);
  const label = getVipTierLabel(lvl);
  return {
    label,
    fullLabel: label,
    isOfficial: false,
    isCeo: false,
    hasPermanentVip: lvl >= 3,
  };
}

export function getEffectiveVipLevel(user?: VipUserLike | null): VipLevel {
  if (!user) return 0;
  if (isAdminRole(user.role)) return 3;
  const activeFlag = user.vip === true || user.vip === 1;
  if (!activeFlag) return 0;
  if (user.vipExpireTime) {
    const exp = new Date(user.vipExpireTime).getTime();
    if (!Number.isNaN(exp) && exp <= Date.now()) {
      return 0;
    }
  }
  const lvl = Number(user.vipLevel || 0);
  if (lvl >= 3) return 3;
  if (lvl === 2) return 2;
  if (lvl === 1) return 1;
  return 0;
}

export function getPdfBookLimit(level: VipLevel): number {
  if (level >= 3) return Number.POSITIVE_INFINITY;
  if (level === 2) return 50;
  if (level === 1) return 5;
  return 0;
}

export function getVipTierLabel(level: VipLevel): string {
  if (level >= 3) return '永久共创 VIP';
  if (level === 2) return '进阶 VIP';
  if (level === 1) return '体验 VIP';
  return '免费学员';
}

export function openVipModal(reason?: string) {
  if (typeof window === 'undefined') return;
  window.dispatchEvent(new CustomEvent('open-vip-modal', { detail: { reason } }));
}
