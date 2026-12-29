# 禾硙书房·Unolgy AI交互式编程伴学平台

![禾硙书房·Unolgy 平台首页全景](./public/images/images/homepage-overview.png)

> **2026 传智杯 · 全国高校 AI Web 开发挑战赛参赛作品** —— 「如禾生息，如硙精研。让每一行算法立体可见。」  
> 以原生 WebGL / Three.js 构筑 **3D 四幕品牌空间、无裁剪悬浮 3D 书房与 3D 奶牛猫伴侣**，融合 Function Calling 自主决策循环、Java 21 虚拟线程真 SSE、4096 维轻量静态 RAG、全栈 3D PDF 分片书架、B 站 5 门 22 讲动画视频中心、零代码自建翻书课程工坊、**54 种 3D 算法流形**、**一屏三态全景图谱（3D 星环宇宙 × 27 阶成长路线 × IT 发展演进 120）** 与双隔离云端代码沙箱，构建覆盖「**学 · 练 · 测 · 记 · 玩 · 治**」全链路的下一代 AI Native 交互式编程伴学平台。

## 团队信息

| 项目 | 内容 |
| :--- | :--- |
| **参赛团队** | **Syntora** |
| **队长** | 贺思涵 |
| **队员** | 宋维维、周子轩 |
| **所属院校** | 武汉晴川学院 |
| **参赛编号** | 1952552 |

## 项目信息

| 项目 | 内容 |
| :--- | :--- |
| **在线地址** | [https://www.partjava.com](https://www.partjava.com) / [https://partjava.com](https://partjava.com) |
| **评审测试账号** | `example@qq.com` / `123456`（已预置学习进度、笔记、书签与徽章） |
| **前端技术栈** | Next.js 14（App Router）· React 18 · TypeScript（Strict）· Tailwind CSS · Ant Design 5 · Three.js 0.180 · GLSL · ECharts 6 · KaTeX |
| **后端技术栈** | Java 21 LTS · Spring Boot 3.3.1 · MyBatis-Plus 3.5.7 · Spring Security 6 + JWT · MySQL 8.0（**37 张表 · 34 个 REST Controller**）· Redis 7.x |
| **AI 微服务** | Python FastAPI · `deepseek-flash` / `deepseek-v4-pro` · 4096 维静态特征哈希 RAG · MCP（`stdio`）协议 · Java 21 虚拟线程 SSE |

> **品牌与命名说明**：仓库路径、部署域名（`partjava.com`）、部分代码目录（`partjava-backend` / `partjava-ai` / `partjavadata`）及数据库名（`partjava_notes`）中出现的 `partjava` 为作者此前使用的个人旧用户名；目前个人标识与项目品牌已统一更名为 **Unolgy**（**禾硙书房·Unolgy**，“禾硙”读作 `hé wéi`），保留原有路径与配置命名仅用于保障环境脚本与访问链接的兼容性。

---

## 📌 Git 提交历史与版本演进说明

> [!IMPORTANT]
> **【特别说明 · 评审专家审阅】**  
> 本代码仓库保留了完整、真实的 Git 提交历史。其中：
> - **2026 年 6 月 21 日（提交 `b2c5183`：`feat: SQL和计算机组成原理转换完毕，使用书本翻页模板`）** 为本届 **2026 传智杯 · 全国高校 AI Web 开发挑战赛** 的**全量推倒重构起点**。
> - **2026 年 6 月 21 日 至今的 140+ 次规范提交**，完整忠实地呈现了本届作品从基础重构到成熟演进的全部核心自研历程：
>   1. **品牌重塑、无裁剪 3D 空间与双主题美学**：确立原创品牌「禾硙书房·Unolgy（hé wéi）」，打造 **禾田 → 硙坊 → 登峰 → 合一** 四幕 3D 开屏、无裁剪悬浮 3D 书房与 2.5s 五段羽化漫散全屏转场、全站雾蓝玻璃追光（`MistGlassSpotlight`）与 8 层流光背景；
>   2. **全栈书院、零代码建课、PDF 书架与 B 站视频中心**：重构 4 大学科 · 41 门课程 · 467 章节 3D 单页立体翻书系统、MySQL 零代码自建翻书工坊、「我的书架」`FileChannel` HTTP 206 分片流式 PDF 3D 阅读器，以及内置 5 门 22 讲动画拆解的 **B 站视频教程中心**；
>   3. **一屏三态全景图谱与 54 种 3D 算法矩阵**：贯通 **1,500 星点 3D 星环宇宙（210 节点 · 346 依赖）**、**27 阶四阶段开发者成长路线图**与 **IT 发展演进 120 项动态状态机实验室**，并将 3D 算法光影实验室扩充至 **7 大分类 54 项**（重磅新增大模型与 Agent / 系统与并发专题）；
>   4. **企业级后端底座、VIP 审批与 CEO 双轨治理**：全面重构为 **Java 21 LTS + Spring Boot 3.3.1 + MySQL 8.0（37 张表 · 34 个 Controller）** 分层架构，落地三档真实 VIP 申请审批制、CEO 唯一顶权双轨管理员机制与 **11 页签全栈运营后台**；
>   5. **AI Native 核心伴侣与双隔离沙箱测试防线**：构建 GLSL 微绒驱动 **3D 伴学奶牛猫**、Java 21 虚拟线程真 SSE 与全屏三栏透明 AI 工作台、Judge0 CE + OnlineCompiler 双隔离沙箱、20 款 60FPS 纯 Java 服务端防作弊小游戏及六维 AI/图谱自动化测试矩阵。
> - 2026 年 6 月 21 日之前的早期提交为历史原型探索记录。评审专家在仓库根目录下执行 `git log`，即可直接复现本届作品完整、真实、连续的代码演进轨迹。

---

## 🌾 原创品牌标识与四幕 3D 开屏演绎

**「田 · 坊 · 山 · 智，代码环抱合一」**

| 禾硙 · Unolgy 原创品牌释义 | 3D 四幕品牌开屏交互舞台（全景漫游 / 区域特写） |
| :---: | :---: |
| ![禾硙 Unolgy 原创品牌含义](./public/images/images/logo-meaning.png) | ![3D 四幕品牌开屏交互舞台](./public/images/images/brand-splash-3d.png) |

- **Logo 意象**：左翼 11 粒饱满金穗「**禾**」对应 11 阶段闯关星图，右廓峻峰与石磨「**硙**」象征算法创意与代码经工具、沙箱反复研磨淬炼并攀登技术高峰，底端圆弧围合为代码大括号 `{ }`，寓意「如禾生息，如硙精研」。
- **四幕 3D 品牌开屏**：在会话首次进入首页时自动触发，支持左上角品牌 Logo 一键重播、暂停继续、360° 拖拽环视、点击 4 大场景区域平滑推镜特写，以及第四幕 **1,250 枚金银像素粒子**由三维空间螺旋收敛成标。

---

## 🌟 核心技术亮点

- **🤖 自主决策 Agent、虚拟线程 SSE 与全屏三栏 AI 工作台**：基于 `deepseek-flash` / `deepseek-v4-pro` 双模型自适应升阶与 `Plan → Act → Observe` 闭环，Java 21 虚拟线程承载真 SSE 流式输出，按「账号 + 路由」物理隔离记忆；全站接入智能流式跟屏（`useAutoScroll` 贴底滚动、上滑自动暂停）与挑战 AI 导师真 SSE 流式输出，3D 伴学奶牛猫支持 12 轮多轮上下文优先保真与关闭重开自动恢复会话；学习页支持对话总结一键弹窗自动存笔记，全屏三栏工作台支持一键送代码至 IDE。
- **🔍 端云协同 4096 维静态 RAG + 标准 MCP 服务**：课程页面在构建期生成 FNV-1a 4096 维次线性 TF-IDF 静态索引（TypeScript 与 Python 字节级哈希对齐），零向量库常驻内存，并通过 `partjava-ai/mcp_server.py` 对外暴露标准 MCP（`stdio`）四大工具集。
- **📚 立体翻书、零代码建课、HTTP 206 PDF 书架与 B 站视频中心**：41 门学科 467 章节 `requestAnimationFrame` 单页立体翻书 + Canvas 截图标注；支持 MySQL 零代码扩展学科课程；「我的书架」基于 `FileChannel` HTTP 206 分片流秒开 7 本开源教材与 100MB 私有 PDF；全新上线 **B 站 5 门 22 讲动画视频教程中心**与链接智能批量拆解公开共创。
- **🌌 一屏三态全景图谱（3D 星环 × 27 阶成长线 × IT 演进 120）**：`/knowledge-graph` 单屏集成 **1,500 星点 3D 知识宇宙（210 节点 · 346 依赖）**、服务端同步的 **27 阶四阶段开发者成长路线图**，以及 **120 项 2026 前沿 IT 演进交互实验室**（7 大状态机微动画 + 跨卡片血缘流光 + 同屏 PK 对比）。
- **🧮 54 种 3D 算法光影实验室 & 双隔离代码沙箱**：7 大分类 **54 项 3D 算法推演**（新增大模型 KV Cache & FlashAttention、GRPO、LoRA、ReAct+MCP、RoPE、Speculative Decoding 等）配备里程碑进度条与计算量对比折线图；同源本地托管 Monaco Editor 结合 Judge0 CE（10 语言即时执行 + AI Diff 热修复 + **JVM 栈帧逐帧回放**）与 OnlineCompiler（11 阶段 214 题 × **4 组隐藏用例** + MIME Base64 多行输出容错解码与轮询超时加固）。
- **👑 三档真实 VIP 申请审批制与 CEO 唯一顶权 11 页签后台**：`VipAccessUtils` 统一后端硬鉴权与 PDF 配额（`0 / 5 / 50 / 不限量`），推行「个人申请 → CEO 审批」机制与双轨官方管理员体系，管理后台扩充至 **11 大分组运营页签**、审计日志持久化与墨砚黑曜深色双主题适配。
- **🎮 20 款 60FPS 原生游戏 & 个人扫码成长名片**：20 套纯 Java 服务端权威状态机校验防作弊，打砖块重构为 680×520 8 大关卡 × 3 档难度；个人中心集成 365 天点击热力图、60 天双轴图、五维雷达图与「**我的禾硙开发者成长名片**」二维码海报导出。

---

## 主要功能全景展示

### 1. 首页空间叙事、无裁剪悬浮 3D 书房与矢量奶牛猫鉴权

首页采用 8 层低饱和漫游流光背景与 **雾蓝玻璃追光（`MistGlassSpotlight`）** 顶栏，右侧嵌入 **无裁剪透明悬浮 3D 书房**（通过 `SANCTUARY_READY` 握手防隐身，`createPortal` 驱动 2.5s 五段羽化漫散全屏转场并内置 C++ 数据结构实验台）；底部展开 **整数列轨道 213 款开发者工具矩阵**（含 21 项 AI Skills 技能库），登录/注册页由 **矢量重绘高清奶牛猫** 眼神跟随与密码遮眼护航。

| 平台首页主屏与无裁剪悬浮 3D 书房 | 全屏禾硙 3D 数字书房（五段羽化转场） |
| :---: | :---: |
| ![平台首页主屏](./public/images/images/homepage-overview.png) | ![全屏 3D 数字书房](./public/images/images/homepage-sanctuary.png) |

| 整数列轨道 213 工具矩阵与 AI Skills 技能库 | 矢量奶牛猫眼神跟随守护登录体验 |
| :---: | :---: |
| ![开发者工具矩阵](./public/images/images/homepage-ecosystem.png) | ![平台登录体验](./public/images/images/auth-login.png) |

> 登录与注册页面常驻矢量重绘 `EyePet` 守护形象，支持一键访客体验直达全站功能。([注册页效果](./public/images/images/auth-register.png))

---

### 2. 全栈课程书院、3D 翻书、PDF 3D 书架与 B 站视频教程中心

- **全栈课程书院与零代码自建课**：4 大领域 · 41 门学科 · 467 节章节一屏紧凑呈现；3D 绕中脊单页立体翻书集成 Canvas 截图标注画板与「仅限本页」AI 助手（总结后自动弹出 **保存为笔记预览编辑窗**），并支持 MySQL 零代码创建自定义学科与双页 Markdown 讲义。
- **全栈「我的书架」PDF 3D 阅读器**：Java NIO `FileChannel` HTTP 206（8MB 分片 + HMAC 流令牌）秒开 7 本开源教材与 100MB 私有 PDF，内置原生目录、丝带书签、5 色坐标图钉与 AI 识页同步伴读。
- **B 站视频教程中心**：侧边栏一键直达 **5 门 22 讲核心动画拆解课**（数据结构 6 讲 + C++/计网/OS/计组各 4 讲），支持选集连播、「去实验室亲手演练」联动及 VIP3/管理员批量粘贴链接公开共创。

| 禾硙全栈课程书院（4 大学科 · 41 门课） | 3D 单页立体翻书与本页 AI 助教 | 学习页 AI 总结一键自动存笔记 |
| :---: | :---: | :---: |
| ![禾硙全栈课程书院](./public/images/images/study-book-view.png) | ![3D 双页立体翻书](./public/images/images/study-book-flip.png) | ![AI 自动存笔记弹窗](./public/images/images/study-ai-save-note.png) |

| 全栈「我的书架」（7 本开源 + 分级私有上传） | 3D PDF 分片阅读器（目录 · 丝带书签 · AI 识页） |
| :---: | :---: |
| ![全栈我的书架](./public/images/images/library-bookshelf.png) | ![3D PDF 阅读器](./public/images/images/library-reader.png) |

| B 站视频教程中心（5 门 22 讲动画矩阵） | 视频详情页内嵌播放与 3D 实验室联动 |
| :---: | :---: |
| ![B站视频教程中心](./public/images/images/video-courses.png) | ![视频课程详情页](./public/images/images/video-player.png) |

---

### 3. 一屏三态全景图谱：3D 星环宇宙 × 27 阶成长路线 × IT 发展演进 120

`/knowledge-graph` 单屏视口整合三大认知视图并实时同步服务端掌握进度（`/api/study/mastery`）：
- **3D 星环知识宇宙**：1,500 颗四色星点、5 团柔光星云、3 圈反向星环、双层土星环与 3D 贝塞尔脉冲连线呈现 **210 个节点与 346 条依赖边**，右侧透视舱内嵌 88px 动态微实验；
- **27 阶开发者成长路线图**：覆盖 4 大职业方向与 4 大能力阶段 27 个真实课程节点，底部锁定 5 行防抖动学习指挥台；
- **IT 发展演进 120**：扩展至 2026 年前沿 120 项经典里程碑（AI 42 / 系统 30 / 分布式 24 / 安全 24），每张卡片内嵌 7 大确定性状态机实时微动画与跨卡片发光贝塞尔血缘连线。

| 3D 星环知识宇宙（1500 星点 · 210 节点 · 346 依赖） | 27 阶四阶段开发者成长路线图 | IT 发展演进 120 交互实验室 |
| :---: | :---: | :---: |
| ![3D 星环知识宇宙](./public/images/images/study-knowledge-graph.png) | ![27 阶成长路线图](./public/images/images/study-roadmap.png) | ![IT 发展演进 120](./public/images/images/it-atlas-120.png) |

---

### 4. 3D 伴学奶牛猫与自主决策 Agent / MCP

全站常驻原生 Three.js + GLSL 顶点着色器驱动的 **3D 伴学奶牛猫**（数千根 `InstancedMesh` 毛簇零穿模同步与程序化 1024PBR 实木书房 9 件科技配饰），搭配 `Plan → Act → Observe` 自主决策循环、`deepseek-flash`/`v4-pro` 双模型升阶、Java 21 虚拟线程真 SSE 流式推送、全历史可滚动流式气泡、多轮追问上下文锚定（避免背景页面干扰）与关闭重开自动恢复上次会话，以及全屏三栏透明 AI 工作台与标准 `stdio` MCP Server。

| 3D 伴学书房与高对比悬浮交互 | 开启联网深搜：带正文抓取与编号的权威引证卡片 |
| :---: | :---: |
| ![3D 伴学书房与悬浮对话](./public/images/images/robot-3d-room.png) | ![联网深搜权威引证卡片](./public/images/images/robot-3d-chat.png) |

---

### 5. 54 种 3D 算法光影实验室 & 极客代码工坊

- **54 种 3D 算法光影实验室（7 大分类）**：除经典排序/查找/数据结构/数学/机器学习外，新增 **大模型与 Agent（KV Cache+FlashAttention、GRPO、LoRA、ReAct+MCP、RoPE、Speculative Decoding）** 与 **系统与并发（Raft、一致性哈希、B+ 树、Bloom+LRU）**，配备精读/步进切换、阶段里程碑进度条、**实时计算量对比折线图**、三语言源码高亮与 KaTeX 四层原理剖析；
- **Judge0 CE 隔离极客代码工坊**：同源本地托管 Monaco Editor，支持 10 语言隔离编译运行、MIME Base64 多行输出容错解码与轮询超时加固、**AI 逐行 Diff 热修复补丁** 与 **JVM 栈帧与堆内存逐帧回放**。

| 54 种 3D 算法光影实验室（KV Cache & 实时折线） | KaTeX 高清数学方程与四层原理剖析 |
| :---: | :---: |
| ![54 种 3D 算法实验室](./public/images/images/algorithm-visualizer.png) | ![KaTeX 四层算法剖析](./public/images/images/algorithm-visualizer-2.png) |

| 同源本地 Monaco 与 10 语言隔离代码工坊 | JVM 栈帧与堆内存逐帧回放模式 |
| :---: | :---: |
| ![极客代码工坊](./public/images/images/code-editor.png) | ![JVM 栈帧与堆内存回放](./public/images/images/code-editor-2.png) |

---

### 6. 11 阶段 AI 闯关星图宇宙与智能笔记知识工坊

- **11 阶段 214 题（215+ 关）AI 闯关星图**：涵盖 **109 个模块化交互原理可视化器**、OnlineCompiler 批量校验公开与 **4 组隐藏评测用例**、防题解泄露星际 AI 导师及 VIP2+ 「我要出题」个人共创生态；
- **智能笔记工作台**：支持拖拽叠放多章节合集、`[[双向链接]]`、AI 知识图谱（AST + DeepSeek 双引擎 5 类节点）、**3D 记忆闪卡自测**及截图/PDF/Markdown/纯文本导出。

| 11 阶段 AI 闯关星图与随堂笔记抽屉 | 关卡交互式原理可视化演示器 | 三栏实战工作台与隐藏用例判题 |
| :---: | :---: | :---: |
| ![11 阶段 AI 闯关星图](./public/images/images/coding-challenges.png) | ![关卡原理可视化](./public/images/images/challenge-visualizer.png) | ![三栏实战工作台](./public/images/images/ai-challenge.png) |

| 我的知识笔记库（多章合集与双链分类） | 笔记 AI 知识图谱与 3D 记忆闪卡自测 | 笔记沉浸阅读与多格式导出栏 |
| :---: | :---: | :---: |
| ![我的知识笔记库](./public/images/images/notes-management.png) | ![笔记 AI 知识图谱与闪卡](./public/images/images/notes-detail.png) | ![笔记沉浸阅读与导出](./public/images/images/notes-reading.png) |

---

### 7. 成长名片大屏、VIP 审批中心、20 款游戏与 11 页签企业级后台

- **个人成长大屏与开发者名片**：集成 365 天点击热力图、**四阶叠峰「我的禾硙开发者成长名片」（扫码二维码与 PNG 海报导出）**、近 60 天双轴趋势图、五维技能雷达图与三标签 `/profile/bookmarks` 点赞收藏中心；
- **三档真实 VIP 申请审批与 CEO 双轨 11 页签后台**：落地体验/进阶/永久共创三档真实权限与「个人申请 → CEO 审批」流程；管理后台覆盖用户与 VIP 运营、官方团队管理、B 站视频课程管理、自建翻书课程、PDF 图书馆清理、评论审核、AI 对话监控与运维体检终端，全面兼容素笺浅白与墨砚黑曜深色双主题。

| 个人中心 Bento 大屏与 365 天热力图 | 开发者成长名片海报与 60 天趋势洞察 | 我的收藏与点赞中心三标签页 |
| :---: | :---: | :---: |
| ![个人中心成长大屏](./public/images/images/user-profile.png) | ![开发者成长名片与雷达图](./public/images/images/user-profile-analytics.png) | ![收藏与点赞中心](./public/images/images/profile-bookmarks.png) |

| 三档真实 VIP 申请审批中心 | 极客解压游戏中心（20 款 60FPS 游戏） |
| :---: | :---: |
| ![禾硙会员中心](./public/images/images/vip-center.png) | ![极客解压游戏中心](./public/images/images/learning-arcade-games.png) |

| 11 页签企业级运营后台仪表盘（素笺白） | 墨砚黑曜深色主题与 B 站视频管理示例 |
| :---: | :---: |
| ![11 页签企业级运营后台](./public/images/images/admin-dashboard.png) | ![墨砚黑曜深色模式示例](./public/images/images/admin-dark-mode.png) |

---

## 技术架构

<!-- stats -->
当前索引收录 518 个课程页面，算法注册表包含 54 项，MCP 提供 4 个工具。
<!-- stats-end -->


### 总体架构

```text
浏览器（Next.js 14 App Router · React 18 · TypeScript · Three.js 0.180）
 ├─ 视觉与交互层：4幕开屏/无裁剪3D书房/3D奶牛猫 · 54种3D算法/27阶成长线/IT演进120 · 同源Monaco/ECharts/KaTeX
 ├─ API 透明网关与双引擎热切（middleware 11路限流 + 3秒熔断热备 + 全站雾蓝追光）
 │   ├─ Built-in Agent Engine（TypeScript）：Function Calling 循环 + 4096 维静态 RAG
 │   └─ Python FastAPI Agent 服务（partjava-ai/，互为热备）+ 标准 MCP Server（stdio）
 └─ Spring Boot 3.3.1 后端（Java 21 虚拟线程 SSE + MyBatis-Plus + Spring Security 6 JWT）
     ├─ MySQL 8.0（partjava_notes，37 张业务表 · 34 个 REST Controller）· Redis 7.x
     ├─ 零代码自建翻书课 + B站视频中心 + PDF 书架 HTTP 206 Byte-Range 分片流（partjavadata/pdfs）
     └─ Judge0 CE & OnlineCompiler 双隔离沙箱 · 20 套纯 Java 游戏状态机 · 三档 VIP 与 CEO 11 页签后台
```

### 核心数据层（37 张业务表）

业务库 `partjava_notes` 共维护 **37 张核心数据表**（结构自动迁移定义于 `DatabaseMigrationConfig.java` 与 `scripts/schema.sql`，全量演示数据与增量同步位于配套数据仓库 `partjavadata/mysql/partjava_notes.sql`）：
- **用户、会员审批与后台双轨治理（6 张）**：`users`、`user_profiles`、`search_history`、`vip_applications`、`admin_applications`、`admin_audit_logs`
- **学习进度、图谱掌握与成就激励（8 张）**：`study_progress`、`study_sessions`、`learning_sessions`、`learning_stats`、`user_streaks`、`achievements`、`user_achievements`、`user_knowledge_mastery`
- **零代码自建课程与 B 站视频教程（5 张）**：`custom_course_categories`、`custom_courses`、`custom_course_chapters`、`video_courses`、`video_lessons`
- **智能笔记与社区沉淀（6 张）**：`notes`（多章节防环树）、`note_images`、`note_likes`、`note_bookmarks`、`comments`、`comment_likes`
- **PDF 立体书架体系（3 张）**：`pdf_books`、`pdf_bookmarks`、`pdf_annotations`
- **AI 伴学记忆（2 张）**：`ai_conversations`、`ai_messages`
- **编程挑战与评测（7 张）**：`challenges`、`challenge_quizzes`、`challenge_submissions`、`challenge_drafts`、`star_challenges`（214 题与 4 组隐藏用例）、`star_challenge_quizzes`、`star_challenge_records`

### 关键依赖与用途

| 依赖 | 在项目中的用途 |
| :--- | :--- |
| `next` / `react` / `typescript` | App Router 全栈框架、按需动态懒加载与严格类型体系 |
| `antd` / `tailwindcss` / `lucide-react` | 企业级组件、原子化样式、素笺/墨砚双主题 Token、雾蓝追光与统一矢量图标 |
| `three` | 四幕 3D 开屏、无裁剪 3D 书房、1,500 星点知识宇宙、3D 奶牛猫「禾硙」与 54 种 3D 算法舞台 |
| `@monaco-editor/react` + 同源静态资产 | 在线多语言代码编辑器、按需语言高亮与 AI 逐行 Diff 热修复 |
| `echarts` | 365 天点击热力图、近 60 天双轴趋势图、五维技能雷达与后台实时监测图表 |
| `framer-motion` | 卡片切换、微缩预览窗与物理动效 |
| `react-markdown` + `remark-math` + `rehype-katex` | 课程、笔记、自建双页讲义、题解与 AI 对话流的 Markdown 与数学公式渲染 |
| `fastapi` / `uvicorn` / `httpx` / `mcp` | Python 异步智能体服务与标准 `stdio` MCP 工具服务端 |
| `spring-boot` / `mybatis-plus` / `jjwt` / `spring-security` | Java 21 虚拟线程 SSE、34 控制器企业级分层、VIP 审批治理、HTTP 206 流式 PDF 与双沙箱代理 |

---

## 安装与运行

### 前提条件

- **Node.js** 20+、**JDK** 21+、**Maven** 3.8+、**MySQL** 8.0+、**Redis** 7.x
- （可选）**Python** 3.10+ —— FastAPI Agent 服务与 MCP Server

### 快速启动步骤

```bash
# 1. 克隆仓库
git clone https://github.com/partjava/i.git && cd i

# 2. 初始化 MySQL 数据库（推荐使用配套数据仓全量 37 表脚本，或由后端启动自动迁移）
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
# 前端核心引擎与全栈校验（Vitest）：静态 RAG、Agent 循环、120 项 IT 演进编年/防断链、B 站视频拆解、状态机校验
npx vitest run

# 前端物理、上下文隔离与端侧缓存（node:test）
node --test scripts/arcade-physics.test.cjs scripts/profile-client.test.cjs scripts/ai-conversation.test.cjs scripts/ai-page-context.test.cjs scripts/challenge-ai-context.test.cjs scripts/edge-cache.test.cjs

# 后端单元测试（JUnit）：JWT 鉴权、SSE 虚拟线程码点切分、自建课程并发幂等、图谱掌握度同步与双沙箱测试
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

本项目为 **Syntora 团队私有原创参赛作品**，著作权归 Syntora 团队（禾硙书房·Unolgy）所有，仅授权本届大赛组委会评审使用。

- **禁止** 复制、转载、搬运本仓库全部或部分内容到任何平台
- **禁止** 对代码与原创视觉资产进行抄袭、二次打包或商业化分发

Copyright © 2024-2026 Syntora · 禾硙书房·Unolgy · All Rights Reserved
