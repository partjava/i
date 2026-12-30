'use strict';
/**
 * 浮光屿 13 处交互点位配置与宿主通信路由映射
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

const F1_Y = 0.0;
const F2_Y = 3.85;
const F3_Y = 7.7;

const NAV_OBJECTS = [
  {
    id: 'home',
    navTitle: '首页',
    route: '/?classic=1',
    floor: 1,
    floorLabel: '一层',
    roomName: '海景客厅',
    objectName: '客厅大屏',
    ctaLabel: '返回首页',
    accent: '#D4AD72',
    desc: '回到书房首页，看看有什么值得学习的新内容。',
    targetPos: new THREE.Vector3(-6.0, F1_Y + 1.95, -5.65),
    pinPos: new THREE.Vector3(-7.6, F1_Y + 1.95, -1.8),
    camOffset: new THREE.Vector3(0.2, 0.35, 5.1),
    secondaryActions: [
      { label: '常用工具', route: '/?classic=1#developer-arsenal' }
    ],
    cards: [
      { tag: '首页', title: '禾硙书房', desc: '浏览课程入口、平台动态与常用学习工具。' },
      { tag: '工具', title: '常用软件导航', desc: '整理了开发、数据库与效率工具的直达入口。' },
      { tag: '空间', title: '自由往返', desc: '随时可以回到浮光屿，继续在这里探索与学习。' }
    ]
  },
  {
    id: 'game',
    navTitle: '游戏',
    route: '/tools/game',
    floor: 1,
    floorLabel: '一层',
    roomName: '海景客厅',
    objectName: '游戏角',
    ctaLabel: '玩一会儿',
    accent: '#8FA7D6',
    desc: '学累了？放下手里的事情，来一局小游戏吧。',
    targetPos: new THREE.Vector3(-5.6, F1_Y + 0.65, -0.35),
    pinPos: new THREE.Vector3(-4.2, F1_Y + 0.95, 1.8),
    camOffset: new THREE.Vector3(2.4, 1.85, 3.6),
    cards: [
      { tag: '放松', title: '多款休闲小游戏', desc: '贪吃蛇、2048、打砖块等经典玩法，随时开一局。' },
      { tag: '排行', title: '好友积分榜', desc: '轻松比拼成绩，记录每次休息时刻。' },
      { tag: '轻盈', title: '打开就能玩', desc: '不需要复杂准备，适合学习间隙放空几分钟。' }
    ]
  },
  {
    id: 'hub',
    navTitle: '搜索',
    route: '/tools/search',
    action: 'open-palette',
    floor: 1,
    floorLabel: '一层',
    roomName: '玄关',
    objectName: '岛屿导航台',
    ctaLabel: '打开搜索',
    shortcutHint: 'Ctrl+K',
    accent: '#78B6D9',
    desc: '搜索课程、工具和知识点，快速找到想去的地方。',
    targetPos: new THREE.Vector3(0.1, F1_Y + 1.15, 2.5),
    pinPos: new THREE.Vector3(0.1, F1_Y + 1.55, 3.0),
    camOffset: new THREE.Vector3(1.65, 1.86, 3.6),
    secondaryActions: [
      { label: '全站搜索', route: '/tools/search' },
      { label: '离线阅读', route: '/tools/offline' }
    ],
    cards: [
      { tag: '快捷键', title: '随时唤起搜索', desc: '按下 Ctrl+K，直接输入想找的课程或工具名称。' },
      { tag: '内容', title: '跨页面查找', desc: '同时查找课程章节、学习笔记与练习题目。' },
      { tag: '离线', title: '弱网也能看', desc: '在离线中心浏览已缓存的学习资料。' }
    ]
  },
  {
    id: 'data',
    navTitle: '学习记录',
    route: '/profile',
    floor: 1,
    floorLabel: '一层',
    roomName: '餐厅',
    objectName: '学习日历',
    ctaLabel: '查看学习记录',
    accent: '#6DB89C',
    desc: '回顾最近的学习记录，看看自己每天都有哪些收获。',
    targetPos: new THREE.Vector3(2.35, F1_Y + 1.75, 1.35),
    pinPos: new THREE.Vector3(4.2, F1_Y + 1.95, 1.35),
    camOffset: new THREE.Vector3(5.84, 0.68, 0.63),
    secondaryActions: [
      { label: '我的收藏', route: '/profile/bookmarks' }
    ],
    cards: [
      { tag: '日历', title: '每日学习足迹', desc: '按天记录你的阅读与练习时长，看见持续积累。' },
      { tag: '成长', title: '能力分布', desc: '从各个学科维度了解自己更熟悉和待加强的方向。' },
      { tag: '徽章', title: '阶段纪念', desc: '随着学习与练习推进，解锁一枚枚专属徽章。' }
    ]
  },
  {
    id: 'study',
    navTitle: '课程',
    route: '/study',
    floor: 2,
    floorLabel: '二层',
    roomName: '临海书房',
    objectName: '我的书架',
    ctaLabel: '浏览课程',
    accent: '#C9A063',
    desc: '挑一门感兴趣的课程，或者翻开上次还没读完的那本书。',
    targetPos: new THREE.Vector3(-6.1, F2_Y + 1.72, -5.5),
    pinPos: new THREE.Vector3(-7.5, F2_Y + 2.85, -4.8),
    camOffset: new THREE.Vector3(0.4, 0.65, 5.2),
    secondaryActions: [
      { label: '我的藏书', route: '/study/library' },
      { label: '创建课程', route: '/study/manage' }
    ],
    cards: [
      { tag: '课程', title: '双页翻书阅读', desc: '像翻开纸质书一样阅读计算机、人工智能与工程基础内容。' },
      { tag: '藏书', title: '个人 PDF 书架', desc: '导入自己的电子教材，自动保存上次读到的页码与书签。' },
      { tag: '整理', title: '编写专属课程', desc: '把零散知识整理成有章节的翻书课程。' }
    ]
  },
  {
    id: 'code',
    navTitle: '编程',
    route: '/code/editor',
    floor: 2,
    floorLabel: '二层',
    roomName: '临海书房',
    objectName: '编程工作台',
    ctaLabel: '开始编程',
    accent: '#68B4DA',
    desc: '写几行代码，运行看看结果。遇到报错，也可以让禾硙帮你分析。',
    targetPos: new THREE.Vector3(-5.8, F2_Y + 1.45, -2.55),
    pinPos: new THREE.Vector3(-3.2, F2_Y + 2.25, -1.8),
    camOffset: new THREE.Vector3(2.1, 1.72, 5.2),
    secondaryActions: [
      { label: '算法演示', route: '/code/editor?tab=visualizer' }
    ],
    cards: [
      { tag: '编写', title: '多语言在线编辑', desc: '支持常见编程语言高亮、输入测试与运行输出。' },
      { tag: '调试', title: '清晰的报错提示', desc: '区分编译、运行与超时问题，方便一步步排查。' },
      { tag: '演示', title: '立体算法演练', desc: '把抽象的排序、树与图变成看得见的动态过程。' }
    ]
  },
  {
    id: 'notes',
    navTitle: '笔记',
    route: '/notes',
    floor: 2,
    floorLabel: '二层',
    roomName: '临海书房',
    objectName: '随手记',
    ctaLabel: '打开笔记',
    accent: '#D4A15A',
    desc: '记下刚刚想明白的知识点，也留住那些一闪而过的灵感。',
    targetPos: new THREE.Vector3(-8.2, F2_Y + 1.0, -1.35),
    pinPos: new THREE.Vector3(-8.5, F2_Y + 1.55, -0.9),
    camOffset: new THREE.Vector3(1.56, 1.67, 1.49),
    secondaryActions: [
      { label: '进入阅读空间', action: 'open-sanctuary' }
    ],
    cards: [
      { tag: '记录', title: '图文与公式笔记', desc: '支持分类整理、Markdown 排版与随时回看。' },
      { tag: '梳理', title: '知识点回顾', desc: '把重点内容提炼成卡片，方便考前快速复习。' },
      { tag: '专注', title: '安静的小书桌', desc: '切换进书房场景，开启计时和环境声音安心阅读。' }
    ]
  },
  {
    id: 'videos',
    navTitle: '视频',
    route: '/study/videos',
    floor: 2,
    floorLabel: '二层',
    roomName: '海景卧室',
    objectName: '私人影院',
    ctaLabel: '观看视频',
    accent: '#DF8B9B',
    desc: '找一段视频，跟着讲解慢慢学。',
    targetPos: new THREE.Vector3(2.42, F2_Y + 1.92, -3.85),
    pinPos: new THREE.Vector3(4.8, F2_Y + 2.35, -3.4),
    camOffset: new THREE.Vector3(4.2, 0.35, 1.4),
    cards: [
      { tag: '讲解', title: '动画视频课程', desc: '把难懂的数据结构与底层原理拆解得直观易懂。' },
      { tag: '节奏', title: '按分集慢慢看', desc: '随时切换章节，配合随堂笔记整理重点。' },
      { tag: '提问', title: '边看边问', desc: '遇到没听明白的地方，随时呼出禾硙帮忙解释。' }
    ]
  },
  {
    id: 'challenge',
    navTitle: '挑战',
    route: '/challenges',
    floor: 2,
    floorLabel: '二层',
    roomName: '观海露台',
    objectName: '露台挑战区',
    ctaLabel: '开始挑战',
    accent: '#DB7F8E',
    desc: '做几道练习题，试试刚学会的方法。',
    targetPos: new THREE.Vector3(-3.3, F2_Y + 1.3, 3.15),
    pinPos: new THREE.Vector3(-4.6, F2_Y + 1.25, 4.1),
    camOffset: new THREE.Vector3(-3.1, 2.15, 6.34),
    cards: [
      { tag: '关卡', title: '循序渐进的练习', desc: '从基础概念到综合应用，一步一步解锁新主题。' },
      { tag: '测试', title: '真实用例检验', desc: '提交代码后即时查看通过情况与具体失败原因。' },
      { tag: '点评', title: '思路启发', desc: '做完主观题后获得细致的讲解与改进建议。' }
    ]
  },
  {
    id: 'vip',
    navTitle: '会员',
    route: '/vip',
    floor: 2,
    floorLabel: '二层',
    roomName: '海景卧室',
    objectName: '会员礼盒',
    ctaLabel: '查看权益',
    accent: '#D9B467',
    desc: '查看会员权益，了解更多学习功能。',
    targetPos: new THREE.Vector3(3.85, F2_Y + 1.12, 2.75),
    pinPos: new THREE.Vector3(5.2, F2_Y + 1.45, 2.9),
    camOffset: new THREE.Vector3(-1.48, 1.88, 3.35),
    cards: [
      { tag: '权益', title: '多档会员说明', desc: '按需了解不同档位对应的学习空间与助手能力。' },
      { tag: '礼盒', title: '随身份变换光影', desc: '礼盒会根据你的当前会员状态呈现不同色调。' },
      { tag: '进度', title: '申请状态透明', desc: '可随时查看申请审核结果与有效期提醒。' }
    ]
  },
  {
    id: 'graph',
    navTitle: '图谱',
    route: '/knowledge-graph',
    floor: 3,
    floorLabel: '三层',
    roomName: '星海阁',
    objectName: '知识沙盘',
    ctaLabel: '探索知识图谱',
    accent: '#68B4DA',
    desc: '看看知识点之间的联系，找到自己接下来想学的方向。',
    targetPos: new THREE.Vector3(-4.5, F3_Y + 1.45, -0.5),
    pinPos: new THREE.Vector3(-4.6, F3_Y + 2.55, -0.5),
    camOffset: new THREE.Vector3(2.65, 2.05, 5.35),
    secondaryActions: [
      { label: '查看成长路线', route: '/study/atlas' },
      { label: '切换沙盘内容', action: 'toggle-holo-mode' }
    ],
    cards: [
      { tag: '脉络', title: '立体知识关系', desc: '直观查看各学科概念之间的先后联系，点击直达对应课程。' },
      { tag: '路线', title: '学习方向参考', desc: '帮你梳理前置知识，少走弯路。' },
      { tag: '切换', title: '沙盘双模式', desc: '就在桌面上一键切换知识脉络与算法演示投影。' }
    ]
  },
  {
    id: 'ai',
    navTitle: '禾硙',
    route: '/tools/ai-assistant',
    floor: 3,
    floorLabel: '三层',
    roomName: '星海阁',
    objectName: '禾硙 AI 助手',
    ctaLabel: '打开 AI 工作台',
    accent: '#64C2CC',
    desc: '遇到不懂的知识点，或是写不出来的代码，都可以来问问禾硙。',
    targetPos: new THREE.Vector3(0.0, F3_Y + 1.55, -0.6),
    pinPos: new THREE.Vector3(0.3, F3_Y + 2.85, -0.4),
    camOffset: new THREE.Vector3(-2.9, 1.52, 5.79),
    secondaryActions: [
      { label: '和小猫聊聊', action: 'open-robot' }
    ],
    cards: [
      { tag: '答疑', title: '随时陪你思考', desc: '结合站内课程和你的问题，一步步梳理思路。' },
      { tag: '整理', title: '协助写笔记', desc: '聊明白之后，可以直接帮你整理成简洁的学习记录。' },
      { tag: '陪伴', title: '海景书房舱', desc: '呼出可爱的禾硙奶牛猫，在窗边一边看海一边对话。' }
    ]
  },
  {
    id: 'admin',
    navTitle: '管理中心',
    route: '/admin',
    floor: 3,
    floorLabel: '三层',
    roomName: '星海阁',
    objectName: '管理中心',
    ctaLabel: '进入管理中心',
    accent: '#D4AD72',
    adminOnly: true,
    desc: '管理用户、课程、内容和平台运行情况。',
    targetPos: new THREE.Vector3(-3.35, F3_Y + 1.5, -4.5),
    pinPos: new THREE.Vector3(-3.2, F3_Y + 2.85, -4.4),
    camOffset: new THREE.Vector3(0.8, 0.9, 4.4),
    cards: [
      { tag: '权限', title: '仅管理员可见', desc: '保障平台用户、内容与配置安全。' },
      { tag: '审核', title: '会员与内容管理', desc: '集中处理申请审批、课程维护与视频目录。' },
      { tag: '总览', title: '运行与访客情况', desc: '随时查看平台访问数据与服务状态。' }
    ]
  }
];
