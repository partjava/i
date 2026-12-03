# 禾硙 Unolgy · 设计系统规范（DESIGN.md）

本文档定义 **禾硙（PartJava / Unolgy）** 全站通用的视觉骨架、语义色彩体系、字阶排版与微交互准则，确保跨页面（门户、知识图谱、代码工坊、资料驾驶舱、AI 工作台、会员中心）维持统一的工程书院质感。

---

## 一、核心设计人格：素笺纸墨 × 墨砚鎏金

1. **双态主题真相源**
   - 浅色模式（默认「素笺」）：冷白纸面（`#F4F5F7` / `#FAFBFD`）搭配深藏青文字（`#0F1D33`）与克制暖金点缀（`#D4AD72`）。
   - 深色模式（`body.dark`「墨砚」）：深墨碳黑画布（`#0E1116`）搭配层级碳灰面板（`#151921` / `#1E2430`）、宣纸象牙白文字（`#F2EDE4`）与暖金主点缀（`#D4AD72`）。
   - **单一主题源规则**：禁止绕过语义 Token 在新组件中硬编码对比度冲突的 `bg-white` / `text-gray-*`；独立翻书阅读纸面除外（`#study-book-root [data-physical-book-shell]` 保持护眼浅色纸页隔离）。

2. **页面角色分区**
   - **门面展示页**（`/`、`/auth/login`）：保留仪式感与 3D/空间互动主角。
   - **效率工作台**（`/knowledge-graph`、`/code/editor`、`/profile`、`/notes`、`/vip`）：1px 细线边框、Bento 网格卡片、`tabular-nums` 等宽对齐、零花哨杂色。
   - **AI 委托工作台**（`/tools/ai-assistant`）：以可审计的执行轨迹、耗时标注、常驻停止按钮与可流转产物面板建立可信度。

---

## 二、语义色彩与历史兼容说明

- **新代码优先使用语义 Tailwind 类**：
  - 表面色：`bg-surface-page`、`bg-surface-raised`、`bg-surface-muted`、`bg-surface-inverse`
  - 文字色：`text-content-primary`、`text-content-secondary`、`text-content-muted`、`text-content-inverse`
  - 边框与分割线：`border-line-subtle`、`border-line-strong`
  - 品牌与状态：`brand-primary`（浅色深藏青 `#1B3B6F` / 深色暖金 `#D4AD72`）、`state-success`、`state-warning`、`state-danger`
- **历史 Token 兼容性标注**：
  - [tailwind.config.js](./tailwind.config.js) 中的 `amber`（实际为 `#6366f1`）与 `rust`（实际为 `#8b5cf6`）仅作早期页面兼容保留，**所有新建或重构组件禁止继续新增 `amber-*`/`rust-*` 别名依赖**。

---

## 三、排版与圆角阶梯

- **字体栈**：
  - 正文无衬线：`Inter`, `-apple-system`, `PingFang SC`, `Microsoft YaHei`
  - 展示衬线：`Noto Serif SC`, `Source Han Serif SC`, `Georgia`（用于 `font-display` 书院主标题）
  - 等宽数字/代码：`JetBrains Mono`, `Fira Code`, `ui-monospace`（凡计数、页码、价格、耗时统一附加 `tabular-nums`）
- **圆角尺度**：
  - 芯片/小标签：`rounded-lg`（8px）或 `rounded-full`
  - 常规按钮/输入框：`rounded-xl`（12px）
  - 主容器 Bento 卡片：`rounded-2xl`（16px） / 焦点专题面板：`rounded-3xl`（24px）

---

## 四、微交互与性能曲线（Emil Craft 准则）

1. **高频操作零延迟**：`Ctrl+K` / `Cmd+K` 全局命令面板直接瞬时开关，不叠加冗余阻塞进场动画。
2. **禁止 `transition: all`**：交互组件统一显式声明过渡属性：
   - 按钮按压：`transition-[transform,background-color,border-color,color] duration-150 active:scale-[0.97]`
   - 下拉/浮层：`150–250ms cubic-bezier(0.23, 1, 0.32, 1)`，从 `scale(0.95) + opacity: 0` 展开（绝不从 `scale(0)` 突兀弹出）。
3. **矢量图标统一**：全站界面图标统一使用 `lucide-react` 线性矢量图标，禁止在卡片标题或分类标签内使用系统原生 Emoji 替代工程图标。
