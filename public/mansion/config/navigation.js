'use strict';
/**
 * =========================================================================
 * 1. 生产环境路由配置 (Production Routing Hook) & 13 大真实互动锚点
 * =========================================================================
 */
const DEMO_MODE = false;

function dispatchHostMessage(payload) {
  try {
    if (window.parent && window.parent !== window) {
      window.parent.postMessage(payload, window.location.origin);
      return true;
    }
  } catch (e) {
    console.warn('[mansion] postMessage failed:', e);
  }
  return false;
}

function navigateToPage(item) {
  if (item.action === 'open-palette') {
    if (dispatchHostMessage({ type: 'MANSION_OPEN_PALETTE' })) {
      exitFocusMode(false);
      return;
    }
  }
  if (item.action === 'open-sanctuary') {
    if (dispatchHostMessage({ type: 'MANSION_OPEN_SANCTUARY' })) {
      exitFocusMode(false);
      return;
    }
  }
  if (item.action === 'open-robot') {
    if (dispatchHostMessage({ type: 'MANSION_OPEN_ROBOT' })) {
      exitFocusMode(false);
      return;
    }
  }

  if (DEMO_MODE) {
    openModulePreview(item);
    return;
  }

  if (item.route && dispatchHostMessage({ type: 'MANSION_NAVIGATE', route: item.route })) {
    return;
  }

  if (window.parent === window && typeof openModulePreview === 'function') {
    openModulePreview(item);
    return;
  }
  if (item.route) {
    window.location.href = item.route;
  }
}

function navigateToRoute(route) {
  if (!route) return;
  if (dispatchHostMessage({ type: 'MANSION_NAVIGATE', route })) {
    return;
  }
  window.location.href = route;
}

/**
 * =========================================================================
 * 2. 建筑楼层高度常量 & 13 大真实家居物品 -> 禾硙书房·Unolgy 真实路由映射
 * =========================================================================
 */
const F1_Y = 0.0;
const F2_Y = 3.85;
const F3_Y = 7.7;

const NAV_OBJECTS = [
  {
    id: 'home',
    navTitle: '首页',
    route: '/?classic=1',
    floor: 1,
    floorLabel: '1F 生活层',
    roomName: '下沉阳光大客厅',
    objectName: '85" OLED 品牌巨幕墙',
    accent: '#D4AD72',
    dock: true,
    desc: '「如禾生息，如硙精研。」实时呈现禾硙书房·Unolgy 平台总览、核心课程资产与常用开发工具箱入口。',
    targetPos: new THREE.Vector3(-6.0, F1_Y + 1.95, -5.65),
    pinPos: new THREE.Vector3(-5.8, F1_Y + 1.85, -4.6),
    camOffset: new THREE.Vector3(0.2, 0.35, 5.1),
    secondaryActions: [
      { label: '查看开发工具箱', route: '/?classic=1#developer-arsenal' }
    ],
    cards: [
      { tag: '品牌门户', title: '禾硙书房·Unolgy 主站', desc: '素笺纸墨 × 墨砚鎏金双态主题，串联学、练、测、记、玩、治全链路。' },
      { tag: '开发工具箱', title: '多分类软件直达矩阵', desc: '涵盖 AI 大模型、IDE、数据库、算法竞赛与前端效率工具。' },
      { tag: '三大引擎', title: '星图闯关 · 3D 算法 · 翻书书院', desc: '一屏洞察平台核心学习资产与实时统计数据。' }
    ]
  },
  {
    id: 'game',
    navTitle: '游戏',
    route: '/tools/game',
    floor: 1,
    floorLabel: '1F 生活层',
    roomName: '下沉阳光大客厅',
    objectName: '次世代游戏主机与茶几双无线手柄',
    accent: '#6366f1',
    dock: true,
    desc: '20 款 60FPS 服务端权威防作弊编程小游戏，覆盖贪吃蛇、2048、打砖块等休闲解压挑战。',
    targetPos: new THREE.Vector3(-5.6, F1_Y + 0.65, -0.35),
    pinPos: new THREE.Vector3(-5.6, F1_Y + 1.45, -0.35),
    camOffset: new THREE.Vector3(2.4, 1.85, 3.6),
    cards: [
      { tag: '服务端权威', title: 'Spring Boot tick 状态机防作弊', desc: '核心物理与得分逻辑运行在服务端，前端只做流畅插值渲染。' },
      { tag: '20 款街机', title: '极客专属课间解压室', desc: '贪吃蛇、2048、扫雷、节奏挑战等 60FPS 原生小游戏即点即玩。' },
      { tag: '排行榜', title: '实时全站积分角逐', desc: '学累了来一局，成绩自动记入个人档案与成就体系。' }
    ]
  },
  {
    id: 'hub',
    navTitle: '中枢',
    route: '/tools/search',
    action: 'open-palette',
    floor: 1,
    floorLabel: '1F 生活层',
    roomName: '主玄关与悬浮楼梯厅',
    objectName: '玄关智能中控台',
    accent: '#0ea5e9',
    dock: false,
    desc: '全局命令面板（Ctrl+K）与极速检索中枢，一键直达任意 3D 算法、课程章节、工具或系统指令。',
    targetPos: new THREE.Vector3(0.1, F1_Y + 1.15, 2.5),
    pinPos: new THREE.Vector3(0.1, F1_Y + 1.9, 2.5),
    camOffset: new THREE.Vector3(1.65, 1.86, 3.6),
    secondaryActions: [
      { label: '全站搜索', route: '/tools/search' },
      { label: '离线学习中心', route: '/tools/offline' }
    ],
    cards: [
      { tag: 'Ctrl+K', title: '全局命令面板', desc: '零延迟检索课程、算法、游戏与平台指令，键盘一气呵成。' },
      { tag: '语义搜索', title: '全站知识与笔记检索', desc: '快速定位相关章节、技术文档与历史笔记片段。' },
      { tag: '离线缓存', title: 'PWA 离线学习中心', desc: '弱网或离线环境下继续浏览缓存内容与本地语义记录。' }
    ]
  },
  {
    id: 'data',
    navTitle: '数据',
    route: '/profile',
    floor: 1,
    floorLabel: '1F 生活层',
    roomName: '开放式岛台厨餐区',
    objectName: '餐厨双面智能数据玻璃屏',
    accent: '#10b981',
    dock: true,
    desc: '实时映射个人学习热力图、连续打卡天数、累计学习时长、笔记统计与事件驱动成就徽章墙。',
    targetPos: new THREE.Vector3(2.35, F1_Y + 1.75, 1.35),
    pinPos: new THREE.Vector3(2.35, F1_Y + 2.75, 1.35),
    camOffset: new THREE.Vector3(5.84, 0.68, 0.63),
    secondaryActions: [
      { label: '点赞收藏中心', route: '/profile/bookmarks' }
    ],
    cards: [
      { tag: '学习热力图', title: '365 天持续成长轨迹', desc: '按日汇总学习活动与编码投入，直观见证每日复利。' },
      { tag: '能力雷达', title: '多维工程素养画像', desc: '以 ECharts 动态绘制计算机、AI、软件工程与安全维度得分。' },
      { tag: '成就系统', title: '15+ 枚事件驱动徽章', desc: '完成学习、笔记、挑战与游戏任务自动解锁荣誉勋章。' }
    ]
  },
  {
    id: 'study',
    navTitle: '书院',
    route: '/study',
    floor: 2,
    floorLabel: '2F 私享层',
    roomName: '胡桃木极客书房',
    objectName: '顶天立地胡桃木大书架',
    accent: '#b88a44',
    dock: true,
    desc: '汇聚 4 大学科 41 门课程 467 章节 3D 单页立体翻书书院，联动个人 3D PDF 分片流式书架与建课工坊。',
    targetPos: new THREE.Vector3(-6.1, F2_Y + 1.72, -5.5),
    pinPos: new THREE.Vector3(-7.2, F2_Y + 3.2, -5.4),
    camOffset: new THREE.Vector3(0.4, 0.65, 5.2),
    secondaryActions: [
      { label: '我的 3D PDF 书架', route: '/study/library' },
      { label: '零代码建课工坊', route: '/study/manage' }
    ],
    cards: [
      { tag: '立体翻书', title: '467 章节双页拟真书院', desc: '覆盖计算机、人工智能、网络安全与软件工程四大专业领域。' },
      { tag: 'PDF 书架', title: 'HTTP 206 流式 3D 阅读器', desc: '支持开源技术书籍与个人教材上传、分片秒开与书签记录。' },
      { tag: '建课工坊', title: '零代码自建翻书课程', desc: '可视化编排章节与 Markdown 正文，即时发布成书。' }
    ]
  },
  {
    id: 'code',
    navTitle: '代码',
    route: '/code/editor',
    floor: 2,
    floorLabel: '2F 私享层',
    roomName: '胡桃木极客书房',
    objectName: '书房三屏开发工作站',
    accent: '#38bdf8',
    dock: true,
    desc: '本地托管 Monaco 编辑器 + Judge0 CE 云端隔离沙箱，右屏实时查看编译输出与 54 种 3D 算法流形。',
    targetPos: new THREE.Vector3(-5.8, F2_Y + 1.45, -2.55),
    pinPos: new THREE.Vector3(-4.1, F2_Y + 2.5, -2.55),
    camOffset: new THREE.Vector3(2.1, 1.72, 5.2),
    secondaryActions: [
      { label: '54 种 3D 算法流形', route: '/code/editor?tab=visualizer' }
    ],
    cards: [
      { tag: '在线 IDE', title: '多语言 Monaco 代码工坊', desc: '支持 Java、Python、C++、Go 等多语言高亮、自动补全与标准输入。' },
      { tag: '隔离沙箱', title: 'Judge0 CE 安全执行', desc: '独立容器限制时间与输出规模，准确区分编译/运行/超时状态。' },
      { tag: '3D 流形', title: '54 种算法三维动态演练', desc: '排序、树图、并发与大模型机制同步单步可视化。' }
    ]
  },
  {
    id: 'notes',
    navTitle: '笔记',
    route: '/notes',
    floor: 2,
    floorLabel: '2F 私享层',
    roomName: '胡桃木极客书房',
    objectName: '书桌量子手稿本与黄铜台灯',
    accent: '#d97706',
    dock: true,
    desc: '支持三级分类、Markdown / KaTeX 公式渲染与知识图谱闪卡提炼；也可一键落座微观 3D 数字书房精读。',
    targetPos: new THREE.Vector3(-8.2, F2_Y + 1.0, -1.35),
    pinPos: new THREE.Vector3(-8.2, F2_Y + 1.75, -1.35),
    camOffset: new THREE.Vector3(1.56, 1.67, 1.49),
    secondaryActions: [
      { label: '落座微观 3D 书房', action: 'open-sanctuary' }
    ],
    cards: [
      { tag: '智能笔记', title: 'Markdown + 公式实时渲染', desc: 'AI 对话草稿与截图标注重点卡片一键归档至笔记中心。' },
      { tag: '主动回忆', title: '知识图谱与 3D 闪卡', desc: '自动分析笔记结构生成思维导图与高频考点闪卡。' },
      { tag: '微观书房', title: '双向穿越 Sanctuary 书案', desc: '落座静谧 3D 书房开启番茄钟与夜雨白噪音精读。' }
    ]
  },
  {
    id: 'videos',
    navTitle: '视频',
    route: '/study/videos',
    floor: 2,
    floorLabel: '2F 私享层',
    roomName: '暖木格栅主卧套房',
    objectName: '主卧 65" 悬空艺术影院',
    accent: '#fb7185',
    dock: true,
    desc: '内置 5 门 22 讲 B 站动画编程视频教程中心，配合课程章节与随堂笔记高效理解抽象机制。',
    targetPos: new THREE.Vector3(2.42, F2_Y + 1.92, -3.85),
    pinPos: new THREE.Vector3(2.42, F2_Y + 2.85, -3.85),
    camOffset: new THREE.Vector3(4.2, 0.35, 1.4),
    cards: [
      { tag: '精选合集', title: '5 门 22 讲动画拆解课程', desc: '覆盖数据结构、Python、Java、SQL 与算法可视化精讲。' },
      { tag: '无缝伴学', title: '边看视频边记笔记', desc: '快速切换分集进度并随时唤起 AI 助手提问答疑。' },
      { tag: '持续更新', title: '与课程书院知识互通', desc: '支持后台课程管理动态扩充新视频系列与分集目录。' }
    ]
  },
  {
    id: 'challenge',
    navTitle: '挑战',
    route: '/challenges',
    floor: 2,
    floorLabel: '2F 私享层',
    roomName: '景观木露台智能体能区',
    objectName: '露台智能体能魔镜与碳纤维单车',
    accent: '#f43f5e',
    dock: true,
    desc: '11 阶段星图闯关试炼场，支持 OnlineCompiler 隐藏用例判题与 AI 导师主观题实时点评。',
    targetPos: new THREE.Vector3(-3.3, F2_Y + 1.3, 3.15),
    pinPos: new THREE.Vector3(-3.0, F2_Y + 1.15, 3.35),
    camOffset: new THREE.Vector3(-3.1, 2.15, 6.34),
    cards: [
      { tag: '三层穿梭', title: '星海宇宙 → 知识树 → 答题台', desc: '循序渐进攻克 11 阶段编程、算法与人工智能进阶挑战。' },
      { tag: '严格判题', title: 'OnlineCompiler 隐藏用例', desc: '区分运行样例与提交全量判题，杜绝结果误判与切题串扰。' },
      { tag: 'AI 导师', title: '主观题评语与一键修复 Diff', desc: '提供采分点分析、思路启发与最小侵入式代码对比补丁。' }
    ]
  },
  {
    id: 'vip',
    navTitle: 'VIP',
    route: '/vip',
    floor: 2,
    floorLabel: '2F 私享层',
    roomName: '暖木格栅主卧套房',
    objectName: '主卧黑金尊享智能礼盒',
    accent: '#eab308',
    dock: true,
    desc: '三档真实 VIP 申请审批制会员体系，解锁 AI 联网权威检索与进阶伴学特权。',
    targetPos: new THREE.Vector3(3.85, F2_Y + 1.12, 2.75),
    pinPos: new THREE.Vector3(3.85, F2_Y + 1.9, 2.75),
    camOffset: new THREE.Vector3(-1.48, 1.88, 3.35),
    cards: [
      { tag: '三档权益', title: '体验 · 进阶 · 旗舰 VIP', desc: '按实际有效会员等级动态控制 AI 联网检索与高阶能力。' },
      { tag: '实时光效', title: '礼盒随会员等级变换光晕', desc: '未开通呈现冰蓝静光，开通后点亮暖金 / 鎏金旋转星环。' },
      { tag: '在线申请', title: '透明审批流与到期提醒', desc: '提交申请后可在个人中心与 VIP 页实时追踪审核进度。' }
    ]
  },
  {
    id: 'graph',
    navTitle: '图谱',
    route: '/knowledge-graph',
    floor: 3,
    floorLabel: '3F AI舱',
    roomName: '未来感 AI 顶层全景舱',
    objectName: '3F 全息知识图谱与算法沙盘桌',
    accent: '#38bdf8',
    dock: true,
    desc: '一屏三态全景图谱（3D 星环知识宇宙 × 27 阶成长路线 × IT 发展演进 120），桌面支持切换 3D 算法流形投影！',
    targetPos: new THREE.Vector3(-4.5, F3_Y + 1.45, -0.5),
    pinPos: new THREE.Vector3(-4.5, F3_Y + 2.65, -0.5),
    camOffset: new THREE.Vector3(2.65, 2.05, 5.35),
    secondaryActions: [
      { label: '54 种 3D 算法流形', route: '/code/editor?tab=visualizer' },
      { label: '成长路线图谱', route: '/study/atlas' },
      { label: '切换桌面全息模式', action: 'toggle-holo-mode' }
    ],
    cards: [
      { tag: '3D 星环', title: '210 节点 · 346 依赖宇宙', desc: '按计算机、AI、安全与软件工程着色，点击节点直达课程。' },
      { tag: '成长路线', title: '27 阶开发者跃迁航图', desc: '梳理前置技能与学习顺序，配合 IT 发展演进 120 动态实验室。' },
      { tag: '双模投影', title: '桌面一键切换知识星图 / 算法流形', desc: '不用离开浮光屿，即可在桌面上预览实时跃动的排序与神经网络。' }
    ]
  },
  {
    id: 'ai',
    navTitle: 'AI舱',
    route: '/tools/ai-assistant',
    floor: 3,
    floorLabel: '3F AI舱',
    roomName: '未来感 AI 顶层全景舱',
    objectName: '3F 量子神经核心与 AI 伴学中枢',
    accent: '#22d3ee',
    dock: true,
    desc: '全屏三栏透明 AI 委托工作台 · 4096 维轻量静态 RAG（509 篇索引）、MCP 协议与 Java 21 虚拟线程真 SSE。',
    targetPos: new THREE.Vector3(0.0, F3_Y + 1.55, -0.6),
    pinPos: new THREE.Vector3(0.0, F3_Y + 3.0, -0.6),
    camOffset: new THREE.Vector3(-2.9, 1.52, 5.79),
    secondaryActions: [
      { label: '唤起 3D 禾硙奶牛猫书房', action: 'open-robot' }
    ],
    cards: [
      { tag: '自主循环', title: 'Plan → Act → Observe 轨迹', desc: '站内课程检索、联网深搜、提炼写笔记与 3D 神态联动全流程透明。' },
      { tag: '双引擎热备', title: 'FastAPI + Next.js 共享契约', desc: '搭载 4096 维静态特征哈希 RAG，外部 Claude/Cursor 可挂载 MCP。' },
      { tag: '海景伴学舱', title: '一键唤起 3D 禾硙奶牛猫', desc: '在全新全景海景书房舱中与禾硙语音/文字互动答疑。' }
    ]
  },
  {
    id: 'admin',
    navTitle: '后台',
    route: '/admin',
    floor: 3,
    floorLabel: '3F AI舱',
    roomName: '未来感 AI 顶层全景舱',
    objectName: '后墙量子刀片服务器机柜',
    accent: '#f59e0b',
    dock: false,
    adminOnly: true,
    desc: 'CEO / 管理员专属 11 页签全栈运营治理后台，统筹用户、课程、VIP 审批、视频教程与系统监控。',
    targetPos: new THREE.Vector3(-3.35, F3_Y + 1.5, -4.5),
    pinPos: new THREE.Vector3(-3.35, F3_Y + 2.85, -4.5),
    camOffset: new THREE.Vector3(0.8, 0.9, 4.4),
    cards: [
      { tag: 'CEO 双轨', title: '分层权限与安全审计', desc: '仅向已认证管理员开放，保障全站内容与会员数据安全。' },
      { tag: '会员审批', title: 'VIP 申请审核与权益管控', desc: '一站式处理三档会员申请、开通周期与状态变更。' },
      { tag: '全栈运营', title: '11 页签综合治理台', desc: '统一管理用户、课程、挑战题库、视频课程与平台数据看板。' }
    ]
  }
];
