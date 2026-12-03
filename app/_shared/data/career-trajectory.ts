export type CareerTrackId =
  | 'ai-agent'
  | 'java-architect'
  | 'fullstack-ai'
  | 'security-ai';

export type CareerStageId =
  | 'foundations'
  | 'university'
  | 'engineering'
  | 'ai-shift'
  | 'ai-engineer';

export interface CareerTrackMeta {
  id: CareerTrackId;
  title: string;
  shortTitle: string;
  subtitle: string;
  accent: string;
}

export interface CareerStageMeta {
  id: CareerStageId;
  label: string;
  caption: string;
  focusPhase: 'curve1' | 'shift' | 'curve2';
}

export interface CareerNode {
  id: string;
  nodeId: string;
  name: string;
  shortLabel: string;
  phase: 'curve1' | 'shift' | 'curve2';
  stage: CareerStageId;
  x: number;
  y: number;
  tag: string;
  summary: string;
  keyPoints: string[];
  prerequisites: string[];
  nextSteps: string[];
  tracks: CareerTrackId[];
  studyHref: string;
  atlasHref?: string;
}

export const CAREER_TRACKS: CareerTrackMeta[] = [
  {
    id: 'ai-agent',
    title: 'AI 智能体工程师',
    shortTitle: 'AI 智能体',
    subtitle: '从 Python、算法与网络根基出发，全面掌握提示词、RAG、MCP 与运行体系工程',
    accent: '#8b5cf6',
  },
  {
    id: 'java-architect',
    title: 'Java 分布式与 AI 架构师',
    shortTitle: 'Java + AI 架构',
    subtitle: '打通 JVM、OS、MySQL、Spring 微服务与容器云原生，并融合企业级智能体网关',
    accent: '#0ea5e9',
  },
  {
    id: 'fullstack-ai',
    title: '全栈 AI 应用工程师',
    shortTitle: '全栈 AI',
    subtitle: 'Web 工程化、数据库与云部署打底，直接打造流式 AI Native 交互式产品',
    accent: '#10b981',
  },
  {
    id: 'security-ai',
    title: '网络安全与 AI 攻防',
    shortTitle: '安全 + AI 治理',
    subtitle: '筑牢密码学、操作系统安全与容器隔离底座，守住大模型提示词注入与沙箱防线',
    accent: '#f59e0b',
  },
];

export const CAREER_STAGES: CareerStageMeta[] = [
  {
    id: 'foundations',
    label: '入门学习',
    caption: '从离散数学、Linux 与第一门编程语言起步，搭建工程思维的地基。',
    focusPhase: 'curve1',
  },
  {
    id: 'university',
    label: '大学',
    caption: '死磕算法与 CS 核心三大件（计组、操作系统、计网），这是不被 AI 替代的硬核杠杆。',
    focusPhase: 'curve1',
  },
  {
    id: 'engineering',
    label: '第一份工作 / 资深',
    caption: '从数据库索引、Web 全栈到分布式微服务与云原生，我以为自己已不可替代。',
    focusPhase: 'curve1',
  },
  {
    id: 'ai-shift',
    label: 'AI 编程冲击',
    caption: '只做表层胶水代码会被工具压缩；唯有用底层功底驾驭 AI，才能跃上第二曲线！',
    focusPhase: 'shift',
  },
  {
    id: 'ai-engineer',
    label: 'AI 工程师',
    caption: '提示词 → 上下文 → 混合 RAG → MCP 协议 → 多智能体 → 安全沙箱与运行体系工程。',
    focusPhase: 'curve2',
  },
];

export interface AiCodingToolItem {
  name: string;
  color: string;
  region: 'cn' | 'global';
}

export const AI_CODING_TOOL_ITEMS: readonly AiCodingToolItem[] = [
  { name: 'DeepSeek', color: '#4F46E5', region: 'cn' },
  { name: '通义千问', color: '#6366F1', region: 'cn' },
  { name: '豆包 Trae', color: '#0EA5E9', region: 'cn' },
  { name: 'GLM 智谱', color: '#10B981', region: 'cn' },
  { name: 'Claude', color: '#D97706', region: 'global' },
  { name: 'ChatGPT', color: '#059669', region: 'global' },
  { name: 'Gemini', color: '#3B82F6', region: 'global' },
  { name: 'Cursor', color: '#64748B', region: 'global' },
] as const;

export const AI_CODING_TOOLS = AI_CODING_TOOL_ITEMS.map((item) => item.name);

export const CAREER_NODES: CareerNode[] = [
  {
    id: 'c1-math',
    nodeId: 'subj_数据结构与算法',
    name: '数学与逻辑地基',
    shortLabel: '数学基础',
    phase: 'curve1',
    stage: 'foundations',
    x: 126,
    y: 448,
    tag: '第一曲线 · 起点',
    summary: '概率论、线性代数与离散数学构成算法分析与机器学习模型的共同语言。',
    keyPoints: ['矩阵特征分解与梯度推导', '时间/空间复杂度渐近分析', '逻辑命题与图论建模'],
    prerequisites: [],
    nextSteps: ['Linux 系统', 'Python'],
    tracks: ['ai-agent', 'java-architect', 'fullstack-ai', 'security-ai'],
    studyHref: '/study/computer/ds/basic',
    atlasHref: '/knowledge-graph?mode=atlas&domain=systems&item=sys-01-turing-machine',
  },
  {
    id: 'c1-linux',
    nodeId: 'subj_Linux系统',
    name: 'Linux 与命令行',
    shortLabel: 'Linux',
    phase: 'curve1',
    stage: 'foundations',
    x: 156,
    y: 426,
    tag: '系统入口',
    summary: '理解文件权限、进程信号、管道重定向与 Shell 自动化，打通服务端与 AI 集群日常运维。',
    keyPoints: ['POSIX 文件权限与用户体系', '进程监控与日志排查', 'Shell 脚本自动化'],
    prerequisites: ['数学与逻辑地基'],
    nextSteps: ['C++', 'Python'],
    tracks: ['ai-agent', 'java-architect', 'fullstack-ai', 'security-ai'],
    studyHref: '/study/computer/linux/intro',
    atlasHref: '/knowledge-graph?mode=atlas&domain=systems&item=sys-19-linux',
  },
  {
    id: 'c1-cpp',
    nodeId: 'subj_C++',
    name: 'C++ 与内存指针',
    shortLabel: 'C++',
    phase: 'curve1',
    stage: 'foundations',
    x: 185,
    y: 398,
    tag: '底层语言',
    summary: '直面栈/堆内存生命周期、指针与 STL 容器，建立性能与硬件成本的真实直觉。',
    keyPoints: ['指针、引用与智能指针 RAII', 'STL 容器复杂度与迭代器', '多线程与内存模型'],
    prerequisites: ['Linux 与命令行'],
    nextSteps: ['数据结构与算法', '计算机组成原理'],
    tracks: ['ai-agent', 'security-ai'],
    studyHref: '/study/computer/cpp/pointers',
    atlasHref: '/knowledge-graph?mode=atlas&domain=systems&item=sys-11-stl-cpp',
  },
  {
    id: 'c1-python',
    nodeId: 'subj_Python',
    name: 'Python 工程与科学计算',
    shortLabel: 'Python',
    phase: 'curve1',
    stage: 'foundations',
    x: 216,
    y: 367,
    tag: 'AI 通用语',
    summary: '掌握异步协程、装饰器与数据科学工具链，直接驱动后端脚本、RAG 与智能体微服务。',
    keyPoints: ['asyncio 异步并发', '类型注解与 Pydantic 契约', 'NumPy 向量计算与 FastAPI'],
    prerequisites: ['Linux 与命令行'],
    nextSteps: ['机器学习', '提示词工程与结构化输出'],
    tracks: ['ai-agent', 'fullstack-ai', 'security-ai'],
    studyHref: '/study/computer/python/intro',
    atlasHref: '/knowledge-graph?mode=atlas&domain=ai&item=ai-25-rag',
  },
  {
    id: 'c1-java',
    nodeId: 'subj_Java',
    name: 'Java 核心与并发编程',
    shortLabel: 'Java',
    phase: 'curve1',
    stage: 'university',
    x: 246,
    y: 331,
    tag: '企业主力',
    summary: '深入面向对象、集合源码、JUC 并发工具与 Java 21 虚拟线程，铸就高可靠服务端底座。',
    keyPoints: ['集合框架与并发安全容器', 'JVM 内存布局与 GC 调优', 'Java 21 虚拟线程高并发'],
    prerequisites: ['C++ 与内存指针'],
    nextSteps: ['数据结构与算法', 'Java EE'],
    tracks: ['java-architect', 'fullstack-ai'],
    studyHref: '/study/computer/java/thread',
    atlasHref: '/knowledge-graph?mode=atlas&domain=systems&item=sys-20-jvm',
  },
  {
    id: 'c1-ds-algo',
    nodeId: 'subj_数据结构与算法',
    name: '数据结构与算法核心',
    shortLabel: '算法 & DS',
    phase: 'curve1',
    stage: 'university',
    x: 276,
    y: 293,
    tag: 'CS 四大件',
    summary: '打通树、图、哈希、分治与动态规划，训练分解复杂问题与复杂度评估的硬核思维。',
    keyPoints: ['二叉树、平衡树与 B+ 树结构', '图搜索（BFS/DFS/A*）与最短路', '动态规划状态转移建模'],
    prerequisites: ['Java 核心与并发编程', 'C++ 与内存指针'],
    nextSteps: ['操作系统', '数据库索引与事务'],
    tracks: ['ai-agent', 'java-architect', 'fullstack-ai', 'security-ai'],
    studyHref: '/study/computer/ds/sort',
    atlasHref: '/knowledge-graph?mode=atlas&domain=systems&item=sys-07-quicksort',
  },
  {
    id: 'c1-os-net',
    nodeId: 'subj_操作系统',
    name: '计组 · 操作系统 · 计网',
    shortLabel: 'OS / 计网 / 计组',
    phase: 'curve1',
    stage: 'university',
    x: 307,
    y: 252,
    tag: 'CS 四大件',
    summary: '彻底搞懂进程调度、虚拟内存、epoll 多路复用与 TCP/IP/TLS 协议栈，建立不可替代的系统观。',
    keyPoints: ['CPU 流水线与局部性缓存', '虚拟地址页表与调度锁', 'TCP 三次握手、HTTP 与 TLS 安全'],
    prerequisites: ['数据结构与算法核心'],
    nextSteps: ['数据库索引与事务', '密码学与零信任'],
    tracks: ['ai-agent', 'java-architect', 'fullstack-ai', 'security-ai'],
    studyHref: '/study/computer/os/memory',
    atlasHref: '/knowledge-graph?mode=atlas&domain=systems&item=sys-06-virtual-mem',
  },
  {
    id: 'c1-db-sql',
    nodeId: 'subj_SQL学习',
    name: 'SQL 与存储引擎内核',
    shortLabel: 'MySQL / 存储',
    phase: 'curve1',
    stage: 'engineering',
    x: 338,
    y: 209,
    tag: '数据底座',
    summary: '掌握关系代数、B+ 树聚簇索引、MVCC 快照读与慢查询调优，让数据持久化既快又稳。',
    keyPoints: ['索引最左前缀与执行计划 EXPLAIN', '事务隔离级别与 MVCC 版本链', 'WAL 日志与崩溃恢复'],
    prerequisites: ['数据结构与算法核心'],
    nextSteps: ['Java EE 微服务', 'RAG 与混合检索'],
    tracks: ['ai-agent', 'java-architect', 'fullstack-ai'],
    studyHref: '/study/computer/sql/index-optimize',
    atlasHref: '/knowledge-graph?mode=atlas&domain=systems&item=sys-13-btree',
  },
  {
    id: 'c1-frontend',
    nodeId: 'subj_Web前端开发',
    name: 'TS / React / Next.js 全栈',
    shortLabel: 'TS / React / Next',
    phase: 'curve1',
    stage: 'engineering',
    x: 369,
    y: 165,
    tag: '交互呈现',
    summary: '精通 TypeScript 类型系统、React 并发渲染与 SSR/SSE 流式 UI，把复杂能力化为极佳交互体验。',
    keyPoints: ['TypeScript 泛型与类型体操', 'Next.js App Router 与流式渲染', '前端 XSS/CSP 安全与 WebGL 可视化'],
    prerequisites: ['计组 · 操作系统 · 计网'],
    nextSteps: ['Spring / 分布式后端', '上下文工程'],
    tracks: ['fullstack-ai', 'security-ai'],
    studyHref: '/study/computer/frontend/react',
  },
  {
    id: 'c1-distributed',
    nodeId: 'subj_JavaEE',
    name: '分布式架构与微服务',
    shortLabel: 'Spring / 分布式',
    phase: 'curve1',
    stage: 'engineering',
    x: 399,
    y: 121,
    tag: '后端架构',
    summary: '驾驭 CAP 权衡、一致性哈希、消息队列解耦与高并发微服务治理，扛住生产级流量洪峰。',
    keyPoints: ['CAP/Paxos/Raft 共识权衡', 'Redis 缓存与 Kafka 异步削峰', '服务限流熔断与分布式追踪'],
    prerequisites: ['SQL 与存储引擎内核'],
    nextSteps: ['Docker & K8s 云原生', 'AI 编程时代分水岭'],
    tracks: ['java-architect', 'fullstack-ai'],
    studyHref: '/study/se/javaee/microservice',
    atlasHref: '/knowledge-graph?mode=atlas&domain=distributed&item=dist-15-microservice',
  },
  {
    id: 'c1-cloud-sec',
    nodeId: 'subj_云计算',
    name: 'Docker · K8s · 网络安全',
    shortLabel: 'K8s / 安全底座',
    phase: 'curve1',
    stage: 'engineering',
    x: 430,
    y: 76,
    tag: '第一曲线巅峰',
    summary: '掌握容器隔离、Kubernetes 编排与密码学/零信任防护，完成传统全栈架构闭环。',
    keyPoints: ['Namespaces/cgroups 容器隔离', 'K8s 声明式控制器编排', 'JWT/TLS 与零信任访问控制'],
    prerequisites: ['分布式架构与微服务'],
    nextSteps: ['AI 编程时代分水岭'],
    tracks: ['java-architect', 'fullstack-ai', 'security-ai'],
    studyHref: '/study/se/cloud/container',
    atlasHref: '/knowledge-graph?mode=atlas&domain=distributed&item=dist-16-kubernetes',
  },
  {
    id: 'shift-ai-era',
    nodeId: 'shift_ai_coding',
    name: 'AI 编程时代分水岭',
    shortLabel: 'AI 编程冲击',
    phase: 'shift',
    stage: 'ai-shift',
    x: 522,
    y: 318,
    tag: '时代转折点',
    summary: '编码生成速度提升 10 倍后，纯靠语法熟练度与浅层 CRUD 的壁垒迅速瓦解；真正懂体系结构、权衡与验证的人将借力工具完成跃迁。',
    keyPoints: [
      '危险分支：仅停留在语法搬砖与单文件补全，易被 AI 编码工具替代',
      '跃迁杠杆：把 CS 底层与工程规范变成向 AI 下达精确指令与验收的标准',
      '从“手写每一行代码”转向“架构设计 + 智能体协作 + 严格验证”',
    ],
    prerequisites: ['Docker · K8s · 网络安全', '计组 · 操作系统 · 计网'],
    nextSteps: ['提示词工程与结构化输出', '上下文工程与记忆治理'],
    tracks: ['ai-agent', 'java-architect', 'fullstack-ai', 'security-ai'],
    studyHref: '/study/course/ai-native-agent-engineering/prompt-structured-output',
    atlasHref: '/knowledge-graph?mode=atlas&domain=ai&item=ai-32-react',
  },
  {
    id: 'c2-prompt',
    nodeId: 'curve2_prompt',
    name: '提示词与结构化输出',
    shortLabel: '提示词工程',
    phase: 'curve2',
    stage: 'ai-engineer',
    x: 612,
    y: 354,
    tag: '第二曲线 · 第 1 阶',
    summary: '将自然语言指令升级为可版本化、带 JSON Schema 契约与容错解析的确定性软件接口。',
    keyPoints: ['System / Context / Schema 三层指令隔离', '思维链（CoT）激发分步推理', 'JSON Schema 严格解析与兜底'],
    prerequisites: ['AI 编程时代分水岭'],
    nextSteps: ['上下文工程与记忆治理'],
    tracks: ['ai-agent', 'java-architect', 'fullstack-ai'],
    studyHref: '/study/course/ai-native-agent-engineering/prompt-structured-output',
    atlasHref: '/knowledge-graph?mode=atlas&domain=ai&item=ai-31-cot',
  },
  {
    id: 'c2-context',
    nodeId: 'curve2_context',
    name: '上下文工程与记忆治理',
    shortLabel: '上下文工程',
    phase: 'curve2',
    stage: 'ai-engineer',
    x: 638,
    y: 318,
    tag: '第二曲线 · 第 2 阶',
    summary: '在有限上下文窗口内精准编排高信噪比信息、按页面隔离记忆，并隔绝外部网页文本的提示词注入。',
    keyPoints: ['按路由与账户隔离会话记忆', '滑动窗口预算与高价值代码片段保留', '指令区与不可信参考资料严格边界'],
    prerequisites: ['提示词与结构化输出'],
    nextSteps: ['RAG 与混合检索实战'],
    tracks: ['ai-agent', 'fullstack-ai', 'security-ai'],
    studyHref: '/study/course/ai-native-agent-engineering/context-engineering',
  },
  {
    id: 'c2-rag',
    nodeId: 'curve2_rag',
    name: 'RAG 与混合检索实战',
    shortLabel: 'RAG 混合检索',
    phase: 'curve2',
    stage: 'ai-engineer',
    x: 665,
    y: 264,
    tag: '第二曲线 · 第 3 阶',
    summary: '结合稀疏特征哈希、稠密语义向量与关键词重排，消除模型知识过期与目录幻觉，让每条回答有据可查。',
    keyPoints: ['文档切片（Chunking）与元数据索引', 'FNV-1a 稀疏特征哈希 + 余弦检索', '证据溯源胶囊与端云双降级'],
    prerequisites: ['上下文工程与记忆治理', 'SQL 与存储引擎内核'],
    nextSteps: ['Function Calling & MCP 协议'],
    tracks: ['ai-agent', 'java-architect', 'fullstack-ai'],
    studyHref: '/study/course/ai-native-agent-engineering/rag-hybrid-retrieval',
    atlasHref: '/knowledge-graph?mode=atlas&domain=ai&item=ai-25-rag',
  },
  {
    id: 'c2-mcp',
    nodeId: 'curve2_mcp',
    name: 'Function Calling & MCP',
    shortLabel: 'MCP 工具协议',
    phase: 'curve2',
    stage: 'ai-engineer',
    x: 697,
    y: 202,
    tag: '第二曲线 · 第 4 阶',
    summary: '通过标准 Tool Schema 与 Model Context Protocol 让大模型安全、统一地读写知识库、检索网页与控制外部状态。',
    keyPoints: ['工具 Schema 边界与参数校验', 'MCP Tools / Resources 标准协议', '工具返回精简化与权限最小化'],
    prerequisites: ['RAG 与混合检索实战'],
    nextSteps: ['多智能体 Plan-Act-Observe'],
    tracks: ['ai-agent', 'java-architect', 'fullstack-ai'],
    studyHref: '/study/course/ai-native-agent-engineering/function-calling-mcp',
    atlasHref: '/knowledge-graph?mode=atlas&domain=ai&item=ai-36-mcp',
  },
  {
    id: 'c2-agent',
    nodeId: 'curve2_agent',
    name: '多智能体协作与流式闭环',
    shortLabel: '智能体编排',
    phase: 'curve2',
    stage: 'ai-engineer',
    x: 733,
    y: 139,
    tag: '第二曲线 · 第 5 阶',
    summary: '构建 Plan → Act → Observe 自主决策循环、路由专精子智能体与 SSE 实时透明执行轨迹。',
    keyPoints: ['ReAct 思考-行动-观测状态机', '多专精 Agent 意图路由与协作', 'Java 虚拟线程 SSE 流式与断连防护'],
    prerequisites: ['Function Calling & MCP'],
    nextSteps: ['Evals 与安全运行体系工程'],
    tracks: ['ai-agent', 'java-architect', 'fullstack-ai'],
    studyHref: '/study/course/ai-native-agent-engineering/multi-agent-orchestration',
    atlasHref: '/knowledge-graph?mode=atlas&domain=ai&item=ai-32-react',
  },
  {
    id: 'c2-harness',
    nodeId: 'curve2_harness',
    name: 'Evals 与安全运行体系工程',
    shortLabel: '运行体系工程',
    phase: 'curve2',
    stage: 'ai-engineer',
    x: 776,
    y: 86,
    tag: '第二曲线 · 终极壁垒',
    summary: '把自动评测回归（Evals）、可观测链路追踪、提示词注入防线与强隔离安全沙箱融为生产级 AI 运行体系（Harness Engineering）。',
    keyPoints: ['自动化 Evals 回归与幻觉拦截', '提示词注入防御与权限审计', 'Docker / seccomp 代码运行安全沙箱'],
    prerequisites: ['多智能体协作与流式闭环', 'Docker · K8s · 网络安全'],
    nextSteps: [],
    tracks: ['ai-agent', 'java-architect', 'fullstack-ai', 'security-ai'],
    studyHref: '/study/course/ai-native-agent-engineering/evals-harness-security',
    atlasHref: '/knowledge-graph?mode=atlas&domain=security&item=sec-18-ai-governance',
  },
];

export function getTrackProgressSummary(
  trackId: CareerTrackId,
  masteryMap: Record<string, string>
): {
  total: number;
  mastered: number;
  learning: number;
  currentNode: CareerNode;
  remainingSecondCurve: number;
} {
  const trackNodes = CAREER_NODES.filter((n) => n.tracks.includes(trackId));
  const masteredNodes = trackNodes.filter((n) => masteryMap[n.nodeId] === 'mastered');
  const learningNodes = trackNodes.filter((n) => masteryMap[n.nodeId] === 'learning');
  const currentNode =
    learningNodes[learningNodes.length - 1] ||
    masteredNodes[masteredNodes.length - 1] ||
    trackNodes[0];
  const remainingSecondCurve = trackNodes.filter(
    (n) => n.phase === 'curve2' && masteryMap[n.nodeId] !== 'mastered'
  ).length;

  return {
    total: trackNodes.length,
    mastered: masteredNodes.length,
    learning: learningNodes.length,
    currentNode,
    remainingSecondCurve,
  };
}
