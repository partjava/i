# 禾硙 · Unolgy —— AI 伴学与交互式编程平台（PartJava）

![禾硙 Unolgy 平台首页全景](./public/images/images/homepage-overview.png)

> **2026 传智杯 · 全国高校 AI Web 开发挑战赛参赛作品** —— 「如禾生息，如硙精研。让每一行算法立体可见。」  
> 以原生 WebGL / Three.js 构筑 **3D 四幕品牌空间与奶牛猫 AI 伴侣「禾硙」**，融合 Function Calling 自主决策循环、端云协同静态 RAG、全栈 3D PDF 书架、37 种 3D 算法流形演进与 Docker 隔离代码评测沙箱，构建覆盖「**学 · 练 · 测 · 记 · 玩**」全链路的下一代 AI Native 交互式编程伴学平台。

## 团队信息

| 项目 | 内容 |
| :--- | :--- |
| **参赛团队** | **Syntora** |
| **队长** | 贺思涵 |
| **组员** | 宋维维、周子轩 |
| **所属院校** | 武汉晴川学院 |
| **参赛编号** | 1952552 |

## 项目信息

| 项目 | 内容 |
| :--- | :--- |
| **在线地址** | [https://www.partjava.com](https://www.partjava.com) |
| **评审测试账号** | `example@qq.com` / `123456`（已预置学习进度、笔记、书签与徽章） |
| **前端技术栈** | Next.js 14（App Router）· React 18 · TypeScript · Tailwind CSS · Ant Design · Three.js · ECharts |
| **后端技术栈** | Java 21 LTS · Spring Boot 3.3.1 · MyBatis-Plus · Spring Security + JWT · MySQL 8（28 张表）· Redis 7 |
| **AI 微服务** | Python FastAPI · `deepseek-flash` / `deepseek-v4-pro` · 静态特征哈希 RAG · MCP（stdio）协议 |

---

## 📌 Git 提交历史与版本演进说明

> [!IMPORTANT]
> **【特别说明 · 评审专家审阅】**  
> 本代码仓库保留了完整、真实的 Git 提交历史。其中：
> - **2026 年 6 月 21 日（提交 `b2c5183`：`feat: SQL和计算机组成原理转换完毕，使用书本翻页模板`）** 为本届 **2026 传智杯 · 全国高校 AI Web 开发挑战赛** 的**全量推倒重构起点**。
> - **2026 年 6 月 21 日 至今的 120+ 次规范提交**，完整忠实地呈现了本届作品从基础重构到成熟演进的全部核心自研历程：
>   1. **品牌重塑与四幕 3D 开屏体系**：确立原创品牌「禾硙 · Unolgy」，打造 **禾田 → 硙坊 → 登峰 → 合一** 交互式四幕 3D 品牌开屏动画、素笺 / 墨砚双主题与全域流动氛围光带；
>   2. **全栈课程书院与 3D 典籍阅读**：重构 4 大学科 · 41 门课程 · 467 章节典籍双页翻书系统、全栈「我的书架」HTTP 206 分片流式 PDF 3D 阅读器，以及 210 节点 · 346 依赖的 **3D 星环知识宇宙**；
>   3. **后端全量推倒重写**：由旧版架构彻底推倒重构为 **Java 21 LTS + Spring Boot 3.3.1 + MyBatis-Plus + Redis 7.x** 企业级分层架构，并将业务库扩展至 28 张表；
>   4. **AI Native 核心伴侣与智能体**：构建顶点着色器驱动的 **3D 灵动奶牛猫「禾硙」**、按页面隔离记忆的自主决策智能体循环（`Plan → Act → Observe`）、端云同构静态 RAG 与标准 MCP 服务；
>   5. **算法流形、星图沙箱与解压街机**：打造 37 种 **3D 算法流形 + 实时变量监视器 + 同步代码推演实验室**、11 阶段 **215 题隐藏用例星图挑战**、Docker 隔离评测沙箱及 20 款 60FPS 原生小游戏。
> - 2026 年 6 月 21 日之前的早期提交为历史原型探索记录。评审专家在仓库根目录下执行 `git log`，即可直接复现本届作品完整、真实、连续的代码演进轨迹。

---

## 🌾 原创品牌标识与四幕 3D 开屏演绎

**「田 · 坊 · 山 · 智，代码环抱合一」**

| 禾硙 · Unolgy 原创品牌释义 | 3D 四幕品牌开屏交互舞台（全景漫游 / 区域特写） |
| :---: | :---: |
| ![禾硙 Unolgy 原创品牌含义](./public/images/images/logo-meaning.png) | ![3D 四幕品牌开屏交互舞台](./public/images/images/brand-splash-3d.png) |

- **Logo 意象**：左翼金穗「**禾**」象征算法创意与代码萌芽，右廓峻峰与石磨「**硙**」象征经过工具、沙箱与算法推演的反复研磨淬炼，内外圆弧化作代码环抱，寓意「如禾生息，如硙精研」。
- **四幕 3D 品牌开屏**：在用户会话首次进入站点时自动触发，支持顶部 **Logo 悬浮随手重播**、**播放后定格 / 自由旋转 360°**、**进度条暂停/继续** 以及**点击任意 3D 场景区域平滑推镜特写**，立体讲述从 **「01 禾田耕耘 → 02 硙坊淬炼 → 03 登峰求索 → 04 知行合一」** 的工程成长弧线。

---

## 🌟 核心技术亮点

- **🤖 按页隔离记忆的 Function Calling Agent**：3D 奶牛猫「禾硙」由 `Plan → Act → Observe` 自主决策循环驱动，站内 467 章节 RAG 检索 / DeepSeek 联网深搜 / 自动写笔记 / 3D 神态控制四大工具自主调度，对话记忆按页面与书目物理隔离，浅色高对比执行轨迹全透明呈现
- **🔍 端云协同轻量静态 RAG + 标准 MCP 服务**：467 个课程页面构建一致特征哈希空间（TF-IDF + 标题词面混合检索），Next.js 与 Python 双端共享协议与向量空间，并通过 `partjava-ai/mcp_server.py` 对外暴露标准 MCP（stdio）工具
- **📚 全栈「我的书架」3D PDF 立体阅读器**：Spring Boot 基于 HTTP 206 `Byte-Range` 通道支持大体积 PDF 分片流式秒开，预置 7 本经典开源技术教材（`Hello 算法`、`Happy-LLM`、`NNDL`、`OI Wiki` 等），配备 3D 翻页、黄金丝带书签、图钉批注与「仅限本页」AI 识页伴读
- **🌌 3D 星环知识宇宙 & 双页典籍书院**：覆盖计算机、人工智能、网络安全、软件工程 **4 大学科 · 41 门课程 · 467 章节**（210 节点 · 346 依赖关系），支持 3D 球面星环宇宙、2D 力导向拓扑图、进阶闯关路线与双页翻书一键直达
- **🧮 3D 算法流形可视化与极客代码工坊**：集成 **37 种 3D 算法演示** 与 LaTeX 数学公式、C++/Python/Java 三语言同步高亮及「实时帧内变量监视器」；代码工坊采用同源本地托管的 Monaco Editor，经 Docker 隔离沙箱毫秒级评测并支持 JVM 栈帧回放与 AI 诊断修复
- **🏆 11 阶段 AI 闯关星图与 4 组隐藏用例**：共 **215 道实战题目** 贯穿基础语法到大模型工程，每题配备交互式原理可视化器、公开样例推演、**4 组隐藏评测用例**、思考题 AI 导师判卷以及个人出题抽屉
- **📝 多章节知识笔记合集与 3D 记忆闪卡**：支持 `[[双链]]` 笔记关联、拖拽编排多章节合集、自动生成 **力导向知识星系图 / 层级思维导图** 及 **3D 记忆闪卡自测**
- **🧰 213 款开发者工具矩阵 & 全域美学体验**：囊括 AI 工具、编程开发、AI Skills 技能库等 10 大分区共计 213 款工具；支持素笺 / 墨砚双主题、动态流动氛围光带、中英双语即时切换、`Ctrl+K` 全局命令面板与顶栏通知中心
- **🎮 20 款 60FPS 原生编程小游戏**：包含全新重构的 **8 大关卡 × 3 档难度复古打砖块**（激光/火球/护盾/TNT 连锁）、三档地图贪吃蛇、SRS 俄罗斯方块等 20 款零延迟小游戏，兼顾前端手感与战绩存储

---

## 主要功能全景展示

### 1. 首页双维空间、Sanctuary 3D 书房与开发者工具矩阵

首页融汇实时数据概览、交互式二分算法预览卡与嵌入式 **3D 开发者书房（Sanctuary）**：独立 WebGL 场景支持悬停点击显示器、全息手稿与台灯交互，并通过 `postMessage` 与 `IntersectionObserver` 实现滚出视口自动挂起渲染以释放 GPU 算力；下方展开 **213 款开发者工具与 AI Skills 矩阵**，支持拖拽调整卡片列数与悬停翻转直达。

| 平台首页核心视窗与三大模块入口 | 沉浸式 3D 书房（全息手稿与代码实验室） |
| :---: | :---: |
| ![平台首页核心视窗](./public/images/images/homepage-overview.png) | ![沉浸式 3D 书房](./public/images/images/homepage-sanctuary.png) |

| 开发者工具与 AI Skills 矩阵（213 款工具直达） | 拟人化灵宠守护登录 / 注册体验 |
| :---: | :---: |
| ![开发者工具矩阵](./public/images/images/homepage-ecosystem.png) | ![平台登录体验](./public/images/images/auth-login.png) |

> 登录与注册页面常驻自研 `EyePet` 互动灵宠，眼神实时跟随鼠标 NDC 视差移动，输入密码时自动触发「害羞捂眼」情境动效。([注册页效果](./public/images/images/auth-register.png))

---

### 2. 全栈课程书院、3D 星环知识宇宙与全栈 PDF 书架

进入学习空间，彻底重构长文本网页阅读体验：
- **禾硙全栈课程书院**：系统覆盖 **4 大学科（计算机 13 门 · 人工智能 9 门 · 网络安全 9 门 · 软件工程 10 门）共 467 章节**，典籍双页对称排版内嵌章节大纲、例题练习与仅限当前页上下文的 AI 助教；
- **3D 星环知识宇宙 & 进阶路线**：展示 210 个知识节点与 346 条先修依赖，一键切换「3D 宇宙 / 2D 径向 / 力导向 / 闯关路线」；
- **我的书架（3D PDF 阅读器）**：采用后端 **HTTP 206 分片流式读取**，流畅翻阅上百兆开源经典书籍，提供黄金丝带书签、图钉批注与「AI 识页（已同步当前双页正文）」深度问答。

| 禾硙全栈课程书院（4 大学科 · 41 门课） | 沉浸式双页典籍翻页阅读（内嵌 AI 助教） |
| :---: | :---: |
| ![禾硙全栈课程书院](./public/images/images/study-book-view.png) | ![双页典籍翻页阅读](./public/images/images/study-book-flip.png) |

| 3D 星环知识宇宙（210 节点 · 346 依赖） | 星系力导向图与进阶闯关路线 |
| :---: | :---: |
| ![3D 星环知识宇宙](./public/images/images/study-knowledge-graph.png) | ![星系力导向图](./public/images/images/study-force-graph.png) |

| 全栈「我的书架」（7 本开源书目与私有上传） | 3D PDF 立体阅读器（丝带书签 · 图钉批注 · AI 识页） |
| :---: | :---: |
| ![全栈我的书架](./public/images/images/library-bookshelf.png) | ![3D PDF 阅读器](./public/images/images/library-reader.png) |

---

### 3. 3D 奶牛猫伴侣「禾硙」与 Function Calling 透明决策闭环

全站常驻原生 Three.js + GLSL 顶点着色器驱动的 **3D 奶牛猫「禾硙」**（`InstancedMesh` 立体毛发随骨骼与呼吸顶点动画逐帧同步），由 Python FastAPI 与 Next.js 内置 Agent 引擎双端冗余驱动：
- **自主工具调度**：模型根据问题自主触发 `search_site_pages`、`web_search`、`draft_note` 与 `set_companion_state`，所有 `Plan → Act → Observe` 决策细节均以高对比步骤卡片实时展开；
- **联网深搜权威引证**：开启联网搜索后，抓取真实网页正文生成带域名标识与「已读取正文」状态的参考来源卡片，端云同构体验一致。

| 3D 奶牛猫「禾硙」伴学书房与四步透明执行轨迹 | 开启联网深搜：带正文抓取的权威外链卡片 |
| :---: | :---: |
| ![3D 伴学书房与执行轨迹](./public/images/images/robot-3d-room.png) | ![联网深搜权威外链卡片](./public/images/images/robot-3d-chat.png) |

---

### 4. 3D 算法流形可视化实验室 & 极客代码工坊

- **3D 算法流形实验室（37 种算法）**：顶部直观渲染核心 **LaTeX 数学律**，左侧在「3D 空间流形舞台」实时推演神经网络前向/反向传播、梯度下降与空间几何，右侧**同步高亮 C++ / Python / Java 代码与「实时帧内变量监视器」**，并支持一键载入 IDE 实操；
- **Docker 隔离极客代码工坊**：集成同源本地托管 Monaco Editor（零外链超时），后端通过 Docker `cgroups` 资源限额容器隔离编译运行，配备 **控制台输出 / JVM 栈帧回放** 视图、伴学专注计时器与一键 **禾硙 AI 诊断修复**。

| 3D 神经网络前向/反向传播与实时变量监视器 | 3D 算法空间演化（矩阵 / 拓扑 / 机器学习） |
| :---: | :---: |
| ![3D 神经网络前向反向传播](./public/images/images/algorithm-visualizer.png) | ![3D 算法空间演化](./public/images/images/algorithm-visualizer-2.png) |

| Docker 隔离极客代码工坊（Monaco + 伴学专注计时） | 多语言执行结果与诊断视图 |
| :---: | :---: |
| ![Docker 隔离极客代码工坊](./public/images/images/code-editor.png) | ![代码运行输出与诊断](./public/images/images/code-editor-2.png) |

---

### 5. 11 阶段 AI 闯关星图宇宙与智能笔记工作台

- **11 阶段星图宇宙（215 题 · 4 组隐藏用例）**：从「ST-01 基础知识」一路挑战至「ST-11 项目实战」，每道题融合**交互式原理可视化器**（如 2D 卷积核响应对比、SVM、梯度下降等）、公开/隐藏多组评测用例、历史提交对比与右侧**星际 AI 辅导助理**，支持「我要出题」自主创作；
- **知识笔记工作台**：支持 **多章节合集**、拖拽改分类与 `[[双链]]` 知识连接；笔记详情内嵌自动提取的 **36+ 节点实时结构化知识图谱**，一键切换 **3D 记忆闪卡自测**，并支持长图、PDF、Markdown 多格式导出。

| 11 阶段 AI 闯关星图与随堂笔记侧栏 | 闯关核心原理交互可视化与数学推导 | AI 闯关编码工作台与星际辅导助理 |
| :---: | :---: | :---: |
| ![11 阶段 AI 闯关星图](./public/images/images/coding-challenges.png) | ![闯关交互式原理可视化](./public/images/images/challenge-visualizer.png) | ![AI 闯关编码工作台](./public/images/images/ai-challenge.png) |

| 我的知识笔记库（多章合集与双链分类） | 笔记实时知识图谱与 3D 记忆闪卡自测 |
| :---: | :---: |
| ![我的知识笔记库](./public/images/images/notes-management.png) | ![笔记实时知识图谱与闪卡](./public/images/images/notes-detail.png) |

---

### 6. 个人成长大屏、极客解压游戏中心与管理后台

- **个人中心量化大屏**：搭载「禾硙伴学守卫中」眼神跟随萌宠「禾硙 TsuYi」，呈现笔记数、累计学习天数与时分秒切、**2026 全年打卡热力图**、**近 60 天学习成长双轴趋势图**及**五维技能雷达图**；
- **极客解压游戏中心（20 款 60FPS 原生小游戏）**：重构高质感浅色微光街机大厅与 `1040px` 宽幅游乐柜，囊括 **8 关 × 3 档难度复古打砖块**（含装甲/TNT 连锁/精钢/移动/Boss 核心与双激光/火球/护盾胶囊）、多地图尺寸贪吃蛇、SRS 俄罗斯方块、720×520 横屏飞翔小鸟与太空弹球；
- **禾硙管理系统大屏**：管理员专属运维中心，集成活跃度趋势、技术领域覆盖图、**Docker 评测容器 CPU/内存监视器**、**Unolgy Cloud Sandbox 交互终端**及全量代码提交审计。

| 个人中心（3D 萌宠守卫与全年热力图） | 近 60 天学习趋势、技能雷达图与分布统计 |
| :---: | :---: |
| ![个人中心成长大屏](./public/images/images/user-profile.png) | ![个人中心学习趋势与技能雷达图](./public/images/images/user-profile-analytics.png) |

| 极客解压游戏中心（20 款 60FPS 原生游戏） | 禾硙管理系统大屏（Docker 容器监控 & 运维终端） |
| :---: | :---: |
| ![极客解压游戏中心](./public/images/images/learning-arcade-games.png) | ![禾硙管理系统大屏](./public/images/images/admin-dashboard.png) |

([更多后台代码提交与关卡审计界面](./public/images/images/admin-submissions.png) · [全栈进阶闯关路线视图](./public/images/images/study-roadmap.png))

---

## 技术架构

### 总体架构

```text
浏览器（Next.js 14 App Router · React 18 · TypeScript）
 ├─ 视觉与交互层：Three.js 3D 开屏/书房/奶牛猫 · GLSL 顶点着色器 · Monaco（同源托管）· ECharts · KaTeX
 ├─ API 透明网关与双引擎热切（middleware 限流 + /api/* 代理）
 │   ├─ Built-in Agent Engine（TypeScript）：Function Calling 循环 + 静态哈希 RAG（SSE 流式）
 │   └─ Python FastAPI Agent 服务（partjava-ai/，互为热备）+ 标准 MCP Server（stdio）
 └─ Spring Boot 3.3 后端（Java 21 + MyBatis-Plus + Spring Security JWT）
     ├─ MySQL 8.0（partjava_notes，28 张业务表）· Redis 7.x
     ├─ PDF 书架 HTTP 206 Byte-Range 分片流引擎（partjavadata/pdfs）
     └─ Docker 隔离评测沙箱 / Judge0 代理 · DeepSeek AI 判卷引擎
```

### 核心数据层（28 张业务表）

业务库 `partjava_notes` 共维护 **28 张核心数据表**（结构定义于 `scripts/schema.sql`，全量演示数据与增量同步位于配套数据仓库 `partjavadata/mysql/partjava_notes.sql`）：
- **用户与成长体系**：`users`、`user_profiles`、`user_streaks`、`achievements`、`user_achievements`、`learning_sessions`、`learning_stats`、`study_progress`、`study_sessions`
- **笔记与搜索沉淀**：`notes`（支持多章节合集）、`note_images`、`note_likes`、`note_bookmarks`、`comments`、`comment_likes`、`search_history`
- **PDF 立体书架体系**：`pdf_books`、`pdf_bookmarks`、`pdf_annotations`
- **AI 伴学记忆**：`ai_conversations`、`ai_messages`
- **编程挑战与评测**：`challenges`、`challenge_quizzes`、`challenge_submissions`、`challenge_drafts`、`star_challenges`（215 题与 4 组隐藏用例）、`star_challenge_quizzes`、`star_challenge_records`

### 关键依赖与用途

| 依赖 | 在项目中的用途 |
| :--- | :--- |
| `next` / `react` / `typescript` | App Router 全栈框架与严格类型体系 |
| `antd` / `tailwindcss` | 企业级组件 + 原子化样式；素笺 / 墨砚语义色彩令牌与流动氛围主题 |
| `three` | 四幕 3D 开屏、Sanctuary 3D 书房、3D 奶牛猫「禾硙」与 3D 算法流形舞台 |
| `@monaco-editor/react` + 同源静态资产 | 在线多语言代码编辑器与 Atom One 高亮体系 |
| `echarts` | 365 天学习热力图、近 60 天双轴趋势图、五维技能雷达与后台监测图表 |
| `framer-motion` | 页面切换、悬浮微缩预览窗与微交互物理动画 |
| `react-markdown` + `remark-math` + `rehype-katex` | 课程、笔记、题解、AI 对话流的 Markdown 与数学公式渲染 |
| `fastapi` / `uvicorn` / `httpx` / `mcp` | Python 异步智能体服务与标准 MCP 工具服务端 |
| `spring-boot` / `mybatis-plus` / `jjwt` / `spring-security` | Java 21 后端业务底座、JWT 无状态鉴权、HTTP 206 流式 PDF 与沙箱代理 |

---

## 安装与运行

### 前提条件

- **Node.js** 20+、**JDK** 21+、**Maven** 3.8+、**MySQL** 8.0+、**Redis** 7.x
- （可选）**Python** 3.10+ —— FastAPI Agent 服务与 MCP Server

### 快速启动步骤

```bash
# 1. 克隆仓库
git clone https://github.com/partjava/i.git && cd i

# 2. 初始化 MySQL 数据库（推荐使用配套数据仓全量 28 表脚本，或 scripts/schema.sql）
mysql -u root -p -e "CREATE DATABASE partjava_notes DEFAULT CHARACTER SET utf8mb4"
mysql -u root -p partjava_notes < ../partjavadata/mysql/partjava_notes.sql

# 3. 启动后端（Spring Boot，:8080）
cd partjava-backend
DB_USER=root DB_PASSWORD=你的密码 JWT_SECRET=至少32字节随机串 mvn spring-boot:run

# 4. 启动前端（Next.js，:3000）
cd ..
npm install
cp .env.example .env.local   # 填入 DEEPSEEK_API_KEY 等环境变量
npm run dev

# 5.（可选）启动 Python AI Agent 微服务（:8000）或 MCP Server
cd partjava-ai && pip install -r requirements.txt && python main.py
# MCP stdio 模式：python mcp_server.py
```

> 未启动 Python FastAPI 时，前端 API 层会自动无感切换至同构内置 Next.js Agent 引擎，全站功能完整等价。

### 环境变量

完整模板见 [`.env.example`](.env.example)：数据库连接、`JWT_SECRET`、`DEEPSEEK_API_KEY`、`FASTAPI_AGENT_URL`、`JUDGE0_API_KEY` 与 `PDF_STORAGE_DIR` 等。  
**所有真实密钥均严格通过环境变量或私有隔离配置注入，开源工程源码中不含任何明文凭据。**

---

## 测试

项目构建三层自动化测试覆盖：

```bash
# 前端逻辑层（Vitest）：静态 RAG 检索相关性 / 工具参数容错 / 哈希一致性 / Agent 循环端到端测试
npx vitest run

# 前端物理与客户端逻辑（node:test）
node --test scripts/arcade-physics.test.cjs scripts/profile-client.test.cjs

# 后端单元测试（JUnit）：JWT 签发与篡改拒绝、注册防密码泄漏、鉴权流程校验
cd partjava-backend && mvn test
```

---

## API 与工程文档

- **接口契约与错误码规范**：[docs/backend-api.md](docs/backend-api.md)
- **代码沙箱架构与安全隔离**：[docs/code-execution.md](docs/code-execution.md)
- **数据库字段与实体字典**：[docs/database-fields.md](docs/database-fields.md)
- **设计系统与双主题规范**：[docs/frontend-design.md](docs/frontend-design.md) · [docs/COLOR-SYSTEM.md](docs/COLOR-SYSTEM.md)

---

## 版权声明

本项目为 **Syntora 团队私有原创参赛作品**，著作权归 Syntora 团队（Unolgy / PartJava）所有，仅授权本届大赛组委会评审使用。

- **禁止** 复制、转载、搬运本仓库全部或部分内容到任何平台
- **禁止** 对代码与原创视觉资产进行抄袭、二次打包或商业化分发

Copyright © 2024-2026 Syntora · 禾硙 Unolgy · PartJava · All Rights Reserved
