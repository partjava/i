import { FormulaSymbolItem, TracePhase, VisualizationStep } from './types';
import {
  buildRunnableCodeForLanguage,
  CodeLanguage,
  getAlgorithmCodeTemplate,
} from './codeTemplates';

export type { CodeLanguage };

export interface AlgorithmFormulaDetail {
  latex: string;
  secondaryLatex?: string;
  symbols: FormulaSymbolItem[];
}

export interface StepCodeTraceResult {
  language: CodeLanguage;
  lines: string[];
  activeLines: number[]; // 1-based line numbers
  phaseBadge: string;
  phaseColor: string;
  branchResult?: { expr: string; passed: boolean };
  arraySnapshot?: {
    data: number[];
    comparing: number[];
    swapping: number[];
    sorted: number[];
  };
  variables: Array<{
    name: string;
    value: string;
    highlight?: boolean;
  }>;
  runnableCode: string;
}

/**
 * 31 种算法的高清 LaTeX 数学建模公式与符号释义字典
 */
export const ALGORITHM_LATEX_MAP: Record<string, AlgorithmFormulaDetail> = {
  bubble: {
    latex: String.raw`C(n) = \frac{n(n-1)}{2}, \quad \mathbb{E}[S(n)] = \frac{n(n-1)}{4} = \sum_{i < j} \mathbb{I}(A_i > A_j)`,
    secondaryLatex: String.raw`\text{Invariant: } A[n-i \dots n-1] \text{ 恒为全局最大的 } i \text{ 个有序元素}`,
    symbols: [
      { sym: 'C(n)', desc: '最坏总比较次数' },
      { sym: 'S(n)', desc: '期望相邻交换次数（逆序对数）' },
      { sym: 'A_i > A_j', desc: '逆序对判定条件 (i < j)' },
    ],
  },
  quick: {
    latex: String.raw`T(n) = T(k) + T(n-k-1) + \Theta(n) \implies \mathbb{E}[T(n)] = 2n \ln n \approx 1.39\,n\log_2 n`,
    secondaryLatex: String.raw`\forall x \in A[l..p-1] \le \text{ pivot } = A[p] \le \forall y \in A[p+1..r]`,
    symbols: [
      { sym: 'p', desc: '基准值 Pivot 最终归位下标' },
      { sym: 'k', desc: '左子区间元素个数' },
      { sym: '1.39 n\\log_2 n', desc: '随机枢轴期望比较上界' },
    ],
  },
  merge: {
    latex: String.raw`T(n) = 2T\!\left(\frac{n}{2}\right) + \Theta(n) \implies T(n) = \Theta(n \log_2 n)`,
    secondaryLatex: String.raw`C[k] = \min\big(L[i],\, R[j]\big), \quad \text{若 } L[i] = R[j] \text{ 优先取 } L[i] \text{ 保证稳定性}`,
    symbols: [
      { sym: '\\lceil \\log_2 n \\rceil', desc: '分治递归树高度' },
      { sym: 'L[i], R[j]', desc: '左右有序子区间双指针' },
      { sym: '\\Theta(n)', desc: '单层线性归并时间与辅助空间' },
    ],
  },
  heap: {
    latex: String.raw`T_{\text{build}}(n) = \sum_{h=0}^{\lfloor \log_2 n \rfloor} \left\lceil \frac{n}{2^{h+1}} \right\rceil \mathcal{O}(h) = \mathcal{O}(n), \quad T_{\text{sort}}(n) = \Theta(n \log_2 n)`,
    secondaryLatex: String.raw`\text{Parent}(i) = \left\lfloor \frac{i-1}{2} \right\rfloor, \quad \text{Left}(i) = 2i+1, \quad \text{Right}(i) = 2i+2`,
    symbols: [
      { sym: 'A[0]', desc: '大顶堆堆顶全局最大值' },
      { sym: 'h', desc: '节点在完全二叉树中的高度' },
      { sym: '\\text{SiftDown}', desc: 'O(log n) 向下调整修复堆序' },
    ],
  },
  insertion: {
    latex: String.raw`T(n) = \Theta\big(n + I(A)\big), \quad I(A) = \big|\{(i, j) \mid 1 \le i < j \le n,\, A[i] > A[j]\}\big|`,
    secondaryLatex: String.raw`\text{Invariant: } A[0 \dots i-1] \text{ 保持升序，将 } \text{key} = A[i] \text{ 插入有序槽位}`,
    symbols: [
      { sym: 'I(A)', desc: '输入序列的初始逆序对总数' },
      { sym: '\\text{key}', desc: '当前待插入的目标元素' },
      { sym: '\\mathcal{O}(n)', desc: '基本有序序列的最优线性耗时' },
    ],
  },
  selection: {
    latex: String.raw`C(n) \equiv \sum_{i=0}^{n-2} (n - 1 - i) = \frac{n(n-1)}{2} = \Theta(n^2), \quad S_{\text{swap}}(n) \le n - 1`,
    secondaryLatex: String.raw`\text{minIdx} = \operatorname*{arg\,min}_{j \in [i,\, n-1]} A[j], \quad \text{Swap}(A[i],\, A[\text{minIdx}])`,
    symbols: [
      { sym: '\\text{minIdx}', desc: '未排序后缀区间的最小值下标' },
      { sym: 'S_{\\text{swap}}', desc: '最多 n-1 次交换（零写放大）' },
      { sym: 'A[0..i-1]', desc: '已锁定的全局最小有序前缀' },
    ],
  },
  binary: {
    latex: String.raw`\text{mid} = \text{left} + \left\lfloor \frac{\text{right} - \text{left}}{2} \right\rfloor, \quad L_{k} = \left\lfloor \frac{n}{2^k} \right\rfloor \implies k_{\max} = \lfloor \log_2 n \rfloor + 1`,
    secondaryLatex: String.raw`A[\text{mid}] < \text{target} \implies \text{left} = \text{mid}+1 \,;\quad A[\text{mid}] > \text{target} \implies \text{right} = \text{mid}-1`,
    symbols: [
      { sym: '[\\text{left}, \\text{right}]', desc: '当前有效闭区间搜索范围' },
      { sym: '\\text{mid}', desc: '防整型溢出的折半探测中点' },
      { sym: '\\mathcal{O}(\\log_2 n)', desc: '每次比较将搜索空间折半' },
    ],
  },
  linear: {
    latex: String.raw`\mathbb{E}[C_{\text{hit}}] = \frac{1}{n} \sum_{k=1}^{n} k = \frac{n + 1}{2}, \quad C_{\text{miss}} = n`,
    secondaryLatex: String.raw`\text{find}(A, \text{target}) = \min \{ i \in [0, n-1] \mid A[i] == \text{target} \}`,
    symbols: [
      { sym: '\\mathbb{E}[C_{\\text{hit}}]', desc: '等概率命中时的期望比较次数' },
      { sym: 'i', desc: '从左至右顺序扫描游标指针' },
      { sym: '\\mathcal{O}(1)', desc: '原地扫描零额外内存开销' },
    ],
  },
  astar: {
    latex: String.raw`f(n) = g(n) + h(n), \quad 0 \le h(n) \le h^*(n), \quad h(u) \le w(u, v) + h(v)`,
    secondaryLatex: String.raw`h_{\text{Manhattan}}(n) = |x_n - x_{\text{goal}}| + |y_n - y_{\text{goal}}|`,
    symbols: [
      { sym: 'g(n)', desc: '起点到当前节点 n 的精确累计代价' },
      { sym: 'h(n)', desc: '当前节点到终点的启发式预估下界' },
      { sym: 'f(n)', desc: '小顶堆优先扩展的综合评估值' },
    ],
  },
  dijkstra: {
    latex: String.raw`\text{dist}[v] \leftarrow \min\Big(\text{dist}[v],\; \text{dist}[u] + w(u, v)\Big), \quad \forall (u, v) \in E,\; w(u, v) \ge 0`,
    secondaryLatex: String.raw`u^* = \operatorname*{arg\,min}_{u \in V \setminus S} \text{dist}[u], \quad S \leftarrow S \cup \{u^*\}`,
    symbols: [
      { sym: '\\text{dist}[v]', desc: '源点到节点 v 的当前最短距离上界' },
      { sym: 'w(u, v)', desc: '非负有向/无向边权重' },
      { sym: 'S', desc: '已永久锁定最短路径的收敛节点集' },
    ],
  },
  'bfs-dfs': {
    latex: String.raw`\text{BFS (Queue): } d(s, u_k) \le d(s, u_{k+1}) \;\Big|\; \text{DFS (Stack): } [d[u], f[u]] \text{ 括号化嵌套}`,
    secondaryLatex: String.raw`T(V, E) = \mathcal{O}(|V| + |E|), \quad S_{\text{BFS}} = \mathcal{O}(W_{\max}), \quad S_{\text{DFS}} = \mathcal{O}(H_{\max})`,
    symbols: [
      { sym: '\\text{FIFO Queue}', desc: 'BFS 先进先出队列保证无权图最短路' },
      { sym: '\\text{LIFO Stack}', desc: 'DFS 后进先出调用栈深入纵深与回溯' },
      { sym: '|V| + |E|', desc: '每个顶点和每条边均访问常数次' },
    ],
  },
  'avl-tree': {
    latex: String.raw`\text{BF}(u) = h(\text{left}(u)) - h(\text{right}(u)) \in \{-1, 0, +1\}, \quad H(n) < 1.4404 \log_2(n+2)`,
    secondaryLatex: String.raw`N(h) = N(h-1) + N(h-2) + 1 \implies N(h) = F_{h+2} - 1 \approx \frac{\varphi^{h+2}}{\sqrt{5}}`,
    symbols: [
      { sym: '\\text{BF}(u)', desc: '左右子树高度差（平衡因子）' },
      { sym: '\\text{LL / RR / LR / RL}', desc: '当 |BF|=2 时触发的四种自平衡旋转' },
      { sym: '1.44 \\log_2 n', desc: '严格最坏树高上界，保证极速查询' },
    ],
  },
  bst: {
    latex: String.raw`\forall u \in T:\; \Big(\forall x \in \text{Left}(u),\; \text{key}(x) < \text{key}(u)\Big) \;\wedge\; \Big(\forall y \in \text{Right}(u),\; \text{key}(y) > \text{key}(u)\Big)`,
    secondaryLatex: String.raw`\mathbb{E}[H_{\text{rand}}] = 4.311 \ln n = \mathcal{O}(\log n), \quad \text{Succ}(u) = \min(\text{Right}(u))`,
    symbols: [
      { sym: '\\text{Left}(u) < u < \\text{Right}(u)', desc: '二叉搜索树全局有序不变量' },
      { sym: '\\text{Succ}(u)', desc: 'Hibbard 删除时的右子树最小中序后继' },
      { sym: '[L, R]', desc: '支持 O(log n + k) 区间剪枝检索' },
    ],
  },
  'n-queens': {
    latex: String.raw`\forall i \neq j:\; c_i \neq c_j \;\wedge\; (r_i - c_i) \neq (r_j - c_j) \;\wedge\; (r_i + c_i) \neq (r_j + c_j)`,
    secondaryLatex: String.raw`\text{availMask} = \sim(\text{cols} \mid \text{diag}_1 \mid \text{diag}_2) \ \& \ ((1 \ll N) - 1)`,
    symbols: [
      { sym: 'c_i', desc: '第 i 行皇后所在的列坐标' },
      { sym: 'r - c,\\; r + c', desc: '主对角线与副对角线常数不变量' },
      { sym: '\\text{Backtrack}', desc: '冲突剪枝并回退至上一行恢复状态' },
    ],
  },
  'knapsack-dp': {
    latex: String.raw`dp[i][w] = \max\Big( dp[i-1][w],\; dp[i-1][w - \text{wt}_i] + \text{val}_i \Big), \quad \forall w \ge \text{wt}_i`,
    secondaryLatex: String.raw`\text{一维滚动优化: } dp[w] \leftarrow \max\big(dp[w],\; dp[w - \text{wt}_i] + \text{val}_i\big) \quad (w = W \downarrow \text{wt}_i)`,
    symbols: [
      { sym: 'dp[i][w]', desc: '前 i 件物品在容量 w 下的最大价值' },
      { sym: '\\text{wt}_i, \\text{val}_i', desc: '第 i 件物品的重量与价值' },
      { sym: '\\Theta(N \\times W)', desc: '动态规划状态网格时空复杂度' },
    ],
  },
  fibonacci: {
    latex: String.raw`F(n) = F(n-1) + F(n-2) = \frac{\varphi^n - \psi^n}{\sqrt{5}}, \quad \lim_{n \to \infty} \frac{F(n)}{F(n-1)} = \varphi = \frac{1+\sqrt{5}}{2} \approx 1.61803`,
    secondaryLatex: String.raw`\begin{bmatrix} F(n+1) \\ F(n) \end{bmatrix} = \begin{bmatrix} 1 & 1 \\ 1 & 0 \end{bmatrix}^n \begin{bmatrix} 1 \\ 0 \end{bmatrix}`,
    symbols: [
      { sym: '\\varphi', desc: '黄金分割常数 (1+√5)/2 ≈ 1.618034' },
      { sym: '\\psi', desc: '共轭特征根 (1-√5)/2 ≈ -0.618034' },
      { sym: '\\mathcal{O}(\\log n)', desc: '二阶矩阵特征幂对数级加速' },
    ],
  },
  'sine-wave': {
    latex: String.raw`f(t) = \frac{4}{\pi} \sum_{k=1}^{N} \frac{\sin\!\big((2k-1)\omega_0 t\big)}{2k-1}, \quad c_n = \frac{1}{T}\int_0^T f(t)e^{-in\omega_0 t}\,dt`,
    secondaryLatex: String.raw`e^{i\omega t} = \cos(\omega t) + i\sin(\omega t), \quad \text{Gibbs Overshoot} \approx 8.95\%`,
    symbols: [
      { sym: '(2k-1)\\omega_0', desc: '第 k 阶奇次正弦谐波角频率' },
      { sym: '4 / ((2k-1)\\pi)', desc: '频域离散谐波振幅（按 1/n 衰减）' },
      { sym: 'e^{i\\omega t}', desc: '左侧复平面旋转相量本轮圆' },
    ],
  },
  spiral: {
    latex: String.raw`\mathbf{r}(t) = \big(R\cos t,\; ct,\; R\sin t\big), \quad \kappa = \frac{R}{R^2+c^2}, \quad \tau = \frac{c}{R^2+c^2}`,
    secondaryLatex: String.raw`\frac{d\mathbf{T}}{ds} = \kappa\mathbf{N}, \quad \frac{d\mathbf{N}}{ds} = -\kappa\mathbf{T} + \tau\mathbf{B}, \quad \theta_{\text{gold}} = \frac{2\pi}{\varphi^2} \approx 137.508^\circ`,
    symbols: [
      { sym: '\\mathbf{T}, \\mathbf{N}, \\mathbf{B}', desc: 'Frenet-Serret 切向/主法向/副法向正交标架' },
      { sym: '\\kappa, \\tau', desc: '空间螺旋线常曲率与常挠率' },
      { sym: '137.508^\\circ', desc: '底部向日葵叶序黄金发散角' },
    ],
  },
  mandelbrot: {
    latex: String.raw`z_{n+1} = z_n^2 + c \quad (z_0 = 0,\; c \in \mathbb{C}), \qquad \mathcal{M} = \left\{ c \in \mathbb{C} \;\middle|\; \sup_{n \in \mathbb{N}} |z_n| \le 2 \right\}`,
    secondaryLatex: String.raw`\nu(c) = n + 1 - \frac{\ln \ln |z_n|}{\ln 2}, \quad \dim_H(\partial \mathcal{M}) = 2.0`,
    symbols: [
      { sym: 'c = x + iy', desc: '复平面参数坐标点' },
      { sym: '|z_n| > 2', desc: '严格发散逃逸半径阈值' },
      { sym: '\\nu(c)', desc: '平滑连续势能逃逸时间着色函数' },
    ],
  },
  lorenz: {
    latex: String.raw`\begin{cases} \dfrac{dx}{dt} = \sigma(y - x) \\[4pt] \dfrac{dy}{dt} = x(\rho - z) - y \\[4pt] \dfrac{dz}{dt} = xy - \beta z \end{cases} \quad \left(\sigma=10,\; \rho=28,\; \beta=\frac{8}{3}\right)`,
    secondaryLatex: String.raw`\|\delta \mathbf{r}(t)\| \approx \|\delta \mathbf{r}_0\|\,e^{\lambda_1 t}\; (\lambda_1 \approx +0.9056 > 0), \quad \nabla \cdot \mathbf{V} = -(\sigma + 1 + \beta) = -13.67`,
    symbols: [
      { sym: '\\lambda_1 > 0', desc: '最大李雅普诺夫指数（蝴蝶效应指数发散）' },
      { sym: '\\nabla \\cdot \\mathbf{V} < 0', desc: '相空间体积耗散收缩形成奇异吸引子' },
      { sym: 'C^+, C^-', desc: '双翼鞍焦平衡点跃迁中心' },
    ],
  },
  'wave-3d': {
    latex: String.raw`\frac{\partial^2 u}{\partial t^2} = c^2 \left(\frac{\partial^2 u}{\partial x^2} + \frac{\partial^2 u}{\partial z^2}\right), \quad u(x,z,t) = \sum_{i=1}^2 \frac{A_0}{\sqrt{r_i}}\sin(kr_i - \omega t)`,
    secondaryLatex: String.raw`A_{\text{total}} = 2A\,\left|\cos\!\left(\frac{\pi \Delta r}{\lambda}\right)\right|, \quad \Delta r = |r_1 - r_2| = \begin{cases} m\lambda & \text{相长加强} \\ (m+\tfrac{1}{2})\lambda & \text{相消节线} \end{cases}`,
    symbols: [
      { sym: '\\Delta r = |r_1 - r_2|', desc: '空间点到两相干波源的波程差' },
      { sym: 'k = 2\\pi/\\lambda', desc: '空间波数与波长关系' },
      { sym: 'A_{\\text{total}}', desc: '双曲线干涉包络振幅分布' },
    ],
  },
  torus: {
    latex: String.raw`\mathbf{r}(u,v) = \Big((R + r\cos v)\cos u,\; r\sin v,\; (R + r\cos v)\sin u\Big), \quad T^2 \cong S^1 \times S^1`,
    secondaryLatex: String.raw`K(v) = \frac{\cos v}{r(R + r\cos v)}, \quad \iint_{T^2} K\,dA = 2\pi \chi(T^2) = 0, \quad \text{Knot}(p,q): (u,v)=(pt, qt)`,
    symbols: [
      { sym: 'R, r', desc: '环面主半径与管道截面半径' },
      { sym: 'K(v)', desc: '高斯曲率（外侧 >0，内侧 <0，积分为 0）' },
      { sym: '(p, q) = (3, 5)', desc: '互质环面纽结绕行周数' },
    ],
  },
  klein: {
    latex: String.raw`\chi(\mathcal{K}) = 2 - k = 0, \quad H_1(\mathcal{K}; \mathbb{Z}) \cong \mathbb{Z} \oplus \mathbb{Z}_2, \quad H_2(\mathcal{K}; \mathbb{Z}) = 0`,
    secondaryLatex: String.raw`\mathbf{n}(u + 2\pi, v) = -\mathbf{n}(u, v) \quad (\text{沿莫比乌斯测地环绕行一周法向量反向})`,
    symbols: [
      { sym: '\\mathbb{Z}_2', desc: '一阶同调群二阶挠元（不可定向特征）' },
      { sym: '\\mathbf{n} \\to -\\mathbf{n}', desc: '法向量连续反转，不分内部与外部' },
      { sym: '\\mathbb{R}^4 \\to \\mathbb{R}^3', desc: '四维无自交嵌入在三维中的浸入投影' },
    ],
  },
  kmeans: {
    latex: String.raw`J(c, \mu) = \sum_{i=1}^{N} \left\| \mathbf{x}^{(i)} - \boldsymbol{\mu}_{c^{(i)}} \right\|_2^2, \quad c^{(i)} = \operatorname*{arg\,min}_{k \in \{1..K\}} \left\| \mathbf{x}^{(i)} - \boldsymbol{\mu}_k \right\|_2^2`,
    secondaryLatex: String.raw`\text{M-Step 质心更新: }\quad \boldsymbol{\mu}_k \leftarrow \frac{1}{|C_k|} \sum_{\mathbf{x}^{(i)} \in C_k} \mathbf{x}^{(i)} \quad \left(\frac{\partial J}{\partial \boldsymbol{\mu}_k} = 0\right)`,
    symbols: [
      { sym: 'J(c, \\mu)', desc: '簇内平方误差和 (SSE / Inertia)' },
      { sym: 'c^{(i)}', desc: 'E步：样本 i 归属的最近 Voronoi 簇索引' },
      { sym: '\\boldsymbol{\\mu}_k', desc: 'M步：第 k 簇样本的三维几何算术重心' },
    ],
  },
  'linear-regression': {
    latex: String.raw`\hat{y} = w_1 x_1 + w_2 x_2 + b, \quad \mathcal{L}(\mathbf{w}, b) = \frac{1}{2N} \sum_{i=1}^{N} \left( y^{(i)} - (\mathbf{w}^\top \mathbf{x}^{(i)} + b) \right)^2`,
    secondaryLatex: String.raw`\nabla_{\mathbf{w}} \mathcal{L} = \frac{1}{N} \mathbf{X}^\top (\mathbf{X}\mathbf{w} - \mathbf{y}), \qquad \mathbf{w}^* = (\mathbf{X}^\top \mathbf{X} + \lambda \mathbf{I})^{-1} \mathbf{X}^\top \mathbf{y}`,
    symbols: [
      { sym: 'w_1, w_2, b', desc: '三维回归超平面的法向斜率权重与截距' },
      { sym: 'e_i = y_i - \\hat{y}_i', desc: '样本点到超平面的垂直残差柱长度' },
      { sym: '\\mathbf{w}^*', desc: '最小二乘正规方程 / 岭回归闭式最优解' },
    ],
  },
  'neural-network': {
    latex: String.raw`\mathbf{a}^{(l)} = \sigma\!\left(\mathbf{W}^{(l)} \mathbf{a}^{(l-1)} + \mathbf{b}^{(l)}\right), \quad \hat{p}_k = \text{Softmax}(z_k) = \frac{e^{z_k}}{\sum_{j} e^{z_j}}`,
    secondaryLatex: String.raw`\boldsymbol{\delta}^{(L)} = \hat{\mathbf{p}} - \mathbf{y}, \quad \boldsymbol{\delta}^{(l)} = \left((\mathbf{W}^{(l+1)})^\top \boldsymbol{\delta}^{(l+1)}\right) \odot \sigma'\!\left(\mathbf{z}^{(l)}\right), \quad \frac{\partial \mathcal{L}}{\partial \mathbf{W}^{(l)}} = \boldsymbol{\delta}^{(l)} (\mathbf{a}^{(l-1)})^\top`,
    symbols: [
      { sym: '\\mathbf{a}^{(l)}', desc: '第 l 层神经元的非线性激活输出张量' },
      { sym: '\\boldsymbol{\\delta}^{(l)}', desc: '反向传播链式法则回传的局部误差梯度' },
      { sym: '\\hat{\\mathbf{p}} - \\mathbf{y}', desc: 'Softmax + 交叉熵损失的顶层梯度优雅闭式' },
    ],
  },
  'gradient-descent': {
    latex: String.raw`m_t = \beta_1 m_{t-1} + (1-\beta_1) g_t, \quad v_t = \beta_2 v_{t-1} + (1-\beta_2) g_t^2, \quad \theta_{t+1} = \theta_t - \eta \frac{\hat{m}_t}{\sqrt{\hat{v}_t} + \varepsilon}`,
    secondaryLatex: String.raw`\hat{m}_t = \frac{m_t}{1 - \beta_1^t}, \quad \hat{v}_t = \frac{v_t}{1 - \beta_2^t}, \quad \text{SGD: } \theta_{t+1} = \theta_t - \eta \nabla \mathcal{L}(\theta_t)`,
    symbols: [
      { sym: 'g_t = \\nabla \\mathcal{L}(\\theta_t)', desc: '损失曲面当前位置的局部梯度向量' },
      { sym: '\\hat{m}_t', desc: '偏差校正后的一阶动量（消除山谷横向震荡）' },
      { sym: '\\sqrt{\\hat{v}_t}', desc: '二阶梯度平方自适应步长缩放（加速平缓谷底）' },
    ],
  },
  'decision-tree': {
    latex: String.raw`\text{Gini}(D) = 1 - \sum_{k=1}^{K} p_k^2, \qquad (j^*, s^*) = \operatorname*{arg\,min}_{j,\, s} \left[ \frac{|D_L|}{|D|}\text{Gini}(D_L) + \frac{|D_R|}{|D|}\text{Gini}(D_R) \right]`,
    secondaryLatex: String.raw`\Delta \text{Gini}(D, j, s) = \text{Gini}(D) - \text{Gini}_{\text{split}}(D; j, s), \quad \mathcal{L}_{\text{prune}}(T) = R(T) + \alpha |T_{\text{leaf}}|`,
    symbols: [
      { sym: '\\text{Gini}(D)', desc: '节点样本集合的基尼不纯度（越小越纯）' },
      { sym: 'X_j \\le s', desc: '特征空间轴平行正交分裂超平面阈值' },
      { sym: '|T_{\\text{leaf}}|', desc: '叶节点总数（用于代价复杂度剪枝 CCP）' },
    ],
  },
  svm: {
    latex: String.raw`\min_{\mathbf{w}, b, \boldsymbol{\xi}} \frac{1}{2}\|\mathbf{w}\|_2^2 + C \sum_{i=1}^{N} \xi_i \quad \text{s.t. } y_i\big(\mathbf{w}^\top \phi(\mathbf{x}_i) + b\big) \ge 1 - \xi_i`,
    secondaryLatex: String.raw`K(\mathbf{x}, \mathbf{z}) = \langle \phi(\mathbf{x}), \phi(\mathbf{z}) \rangle = \exp\!\left(-\gamma \|\mathbf{x} - \mathbf{z}\|_2^2\right), \quad \text{Margin } \gamma_{\text{geom}} = \frac{2}{\|\mathbf{w}\|_2}`,
    symbols: [
      { sym: '\\phi(\\mathbf{x})', desc: '将低维非线性数据顶起至高维可分空间的核映射' },
      { sym: '2 / \\|\\mathbf{w}\\|_2', desc: '正负类支持向量之间的几何最大间隔宽度' },
      { sym: '\\alpha_i > 0', desc: '紧贴间隔边界的稀疏支持向量 (Support Vectors)' },
    ],
  },
  pca: {
    latex: String.raw`\boldsymbol{\Sigma} = \frac{1}{N}\mathbf{X}^\top \mathbf{X} = \mathbf{U}\boldsymbol{\Lambda}\mathbf{U}^\top, \quad \mathbf{u}_k = \operatorname*{arg\,max}_{\|\mathbf{u}\|=1} \mathbf{u}^\top \boldsymbol{\Sigma} \mathbf{u} \implies \boldsymbol{\Sigma}\mathbf{u}_k = \lambda_k \mathbf{u}_k`,
    secondaryLatex: String.raw`\mathbf{Z} = \mathbf{X}\mathbf{U}_{1:K}, \qquad \text{累计方差贡献率 } \eta_K = \frac{\sum_{k=1}^{K} \lambda_k}{\sum_{j=1}^{d} \lambda_j}`,
    symbols: [
      { sym: '\\boldsymbol{\\Sigma}', desc: '零均值化后的 d×d 样本协方差矩阵' },
      { sym: '\\mathbf{u}_1, \\mathbf{u}_2', desc: '正交主成分特征向量轴 (PC₁ ⊥ PC₂)' },
      { sym: '\\lambda_k', desc: '第 k 主成分轴方向上的投影方差大小' },
    ],
  },
  transformer: {
    latex: String.raw`\text{Attention}(\mathbf{Q}, \mathbf{K}, \mathbf{V}) = \text{softmax}\!\left(\frac{\mathbf{Q}\mathbf{K}^\top}{\sqrt{d_k}}\right)\mathbf{V}, \qquad \alpha_{ij} = \frac{\exp(\mathbf{q}_i \cdot \mathbf{k}_j / \sqrt{d_k})}{\sum_{m=1}^{L} \exp(\mathbf{q}_i \cdot \mathbf{k}_m / \sqrt{d_k})}`,
    secondaryLatex: String.raw`\text{MultiHead}(\mathbf{X}) = \text{Concat}(\text{head}_1, \dots, \text{head}_h)\mathbf{W}^O, \quad \mathbf{Q}=\mathbf{X}\mathbf{W}_Q,\; \mathbf{K}=\mathbf{X}\mathbf{W}_K,\; \mathbf{V}=\mathbf{X}\mathbf{W}_V`,
    symbols: [
      { sym: '\\mathbf{Q}, \\mathbf{K}, \\mathbf{V}', desc: 'Query 查询、Key 键索引、Value 语义值张量' },
      { sym: '1/\\sqrt{d_k}', desc: '防止点积方差膨胀导致 Softmax 梯度饱和的缩放因子' },
      { sym: '\\alpha_{ij}', desc: 'Token i 对 Token j 的归一化自注意力语义权重' },
    ],
  },
  cnn: {
    latex: String.raw`Y(i,j) = \text{ReLU}\!\left(\sum_{m=0}^{K-1}\sum_{n=0}^{K-1} X(i+m, j+n)\,W(m,n) + b\right)`,
    secondaryLatex: String.raw`\text{MaxPool}_{2\times 2}(F)_{u,v} = \max_{(p,q)\in [0,1]^2} F(2u+p, 2v+q)`,
    symbols: [
      { sym: 'W(m, n)', desc: '3×3 空间共享卷积核权重参数矩阵' },
      { sym: '\\text{ReLU}(z)', desc: '修正线性单元激活函数 max(0, z)' },
      { sym: '\\text{MaxPool}', desc: '2×2 最大池化降采样，提供局部平移不变性' },
    ],
  },
  'q-learning': {
    latex: String.raw`Q(s_t, a_t) \leftarrow Q(s_t, a_t) + \alpha \Big[ r_{t+1} + \gamma \max_{a'} Q(s_{t+1}, a') - Q(s_t, a_t) \Big]`,
    secondaryLatex: String.raw`\pi^*(s) = \operatorname*{arg\,max}_{a \in \mathcal{A}} Q^*(s, a), \qquad \delta_t = r_{t+1} + \gamma \max_{a'} Q(s_{t+1}, a') - Q(s_t, a_t)`,
    symbols: [
      { sym: '\\alpha, \\gamma', desc: '学习步长 α 与未来奖励折扣因子 γ ∈ [0,1)' },
      { sym: '\\delta_t', desc: '时序差分误差 (TD Error) 驱动贝尔曼更新' },
      { sym: '\\pi^*(s)', desc: '收敛后的全局最优贪心决策策略' },
    ],
  },
  diffusion: {
    latex: String.raw`q(\mathbf{x}_t \mid \mathbf{x}_0) = \mathcal{N}\!\big(\mathbf{x}_t;\, \sqrt{\bar{\alpha}_t}\mathbf{x}_0,\, (1 - \bar{\alpha}_t)\mathbf{I}\big)`,
    secondaryLatex: String.raw`\mathbf{x}_{t-1} = \frac{1}{\sqrt{\alpha_t}}\!\left(\mathbf{x}_t - \frac{1 - \alpha_t}{\sqrt{1 - \bar{\alpha}_t}}\boldsymbol{\epsilon}_\theta(\mathbf{x}_t, t)\right) + \sigma_t \mathbf{z}`,
    symbols: [
      { sym: '\\bar{\\alpha}_t', desc: '时间步 t 保留原始信号比例的累计噪声调度系数' },
      { sym: '\\boldsymbol{\\epsilon}_\\theta(\\mathbf{x}_t, t)', desc: 'U-Net / DiT 估计的潜空间随机噪声与得分场梯度' },
      { sym: '\\sigma_t \\mathbf{z}', desc: '逆向随机微分采样的受控高斯扰动项' },
    ],
  },
  rag: {
    latex: String.raw`\operatorname{TopK}(\mathbf{q}) = \mathcal{D}_K = \operatorname*{arg\,max}_{\mathbf{d} \in \mathcal{D}}^{(K)} \frac{\mathbf{q} \cdot \mathbf{d}}{\|\mathbf{q}\|_2 \|\mathbf{d}\|_2}, \qquad \text{sim}(\mathbf{q}, \mathbf{d}_i) = \frac{\mathbf{q} \cdot \mathbf{d}_i}{\|\mathbf{q}\|_2 \|\mathbf{d}_i\|_2}`,
    secondaryLatex: String.raw`P(y \mid x) \approx \sum_{\mathbf{d} \in \mathcal{D}_K} P(\mathbf{d} \mid x)\, P(y \mid x, \mathbf{d})`,
    symbols: [
      { sym: '\\mathbf{q}, \\mathbf{d}_i', desc: '用户查询与向量库文档切片的高维语义嵌入' },
      { sym: '\\mathcal{D}_K', desc: '经 HNSW 多层图 O(log N) 召回的 Top-K 证据切片' },
      { sym: 'P(y \\mid x, \\mathbf{d})', desc: '融合外部知识证据后的大模型有据生成概率' },
    ],
  },
  moe: {
    latex: String.raw`\mathbf{y} = \sum_{i \in \mathcal{T}_K} G_i(\mathbf{x}) \cdot E_i(\mathbf{x}), \qquad G(\mathbf{x}) = \text{Softmax}\!\big(\text{TopK}(\mathbf{x}\mathbf{W}_g, K)\big)`,
    secondaryLatex: String.raw`\text{TopK}(\mathbf{v}, K)_i = \begin{cases} v_i & \text{if } v_i \text{ 在前 } K \text{ 大} \\ -\infty & \text{otherwise} \end{cases}`,
    symbols: [
      { sym: 'G_i(\\mathbf{x})', desc: '门控路由网络分配给第 i 位专家的条件概率权重' },
      { sym: 'E_i(\\mathbf{x})', desc: '8 位独立前馈专家子网络中的第 i 个专家' },
      { sym: '\\mathcal{T}_K', desc: '仅被稀疏唤醒执行的 Top-2 专家索引集合' },
    ],
  },
  lstm: {
    latex: String.raw`\mathbf{C}_t = \mathbf{f}_t \odot \mathbf{C}_{t-1} + \mathbf{i}_t \odot \tilde{\mathbf{C}}_t, \qquad \mathbf{h}_t = \mathbf{o}_t \odot \tanh(\mathbf{C}_t)`,
    secondaryLatex: String.raw`\mathbf{f}_t = \sigma(\mathbf{W}_f[\mathbf{h}_{t-1}, \mathbf{x}_t]),\;\; \mathbf{i}_t = \sigma(\mathbf{W}_i[\mathbf{h}_{t-1}, \mathbf{x}_t]),\;\; \mathbf{o}_t = \sigma(\mathbf{W}_o[\mathbf{h}_{t-1}, \mathbf{x}_t])`,
    symbols: [
      { sym: '\\mathbf{C}_t', desc: '贯穿时间步的加法记忆细胞高速路（缓解梯度消失）' },
      { sym: '\\mathbf{f}_t, \\mathbf{i}_t', desc: '遗忘门与输入门共同掌控旧记忆保留与新信息写入' },
      { sym: '\\mathbf{o}_t, \\mathbf{h}_t', desc: '输出门筛选细胞状态并生成对外输出的隐藏表征' },
    ],
  },
  skiplist: {
    latex: String.raw`p_{\text{promote}} = \frac{1}{2}, \quad \mathbb{E}[\text{Height}] = \mathcal{O}(\log n), \quad \mathbb{E}[\text{Search Hops}] \le \frac{1}{p}\log_{1/p} n`,
    secondaryLatex: String.raw`\text{while } \text{cur.forward}[i].\text{val} < x:\; \text{cur} \leftarrow \text{cur.forward}[i];\;\; \text{else } i \leftarrow i - 1`,
    symbols: [
      { sym: 'p_{\\text{promote}}', desc: '节点向上晋升到更高索引层的抛硬币概率' },
      { sym: '\\text{forward}[i]', desc: '第 i 层快车道指向右侧后继节点的跳跃指针' },
      { sym: 'L_3 \\to L_0', desc: '自顶向下先跨步右移再落层逼近的两段状态机' },
    ],
  },
  'hash-table': {
    latex: String.raw`\text{slot}(k) = h(k) \bmod M, \qquad \alpha = \frac{n}{M}, \qquad \text{LinearProbe}(k, i) = \big(h(k) + i\big) \bmod M`,
    secondaryLatex: String.raw`\mathbb{E}[\text{Probe}_{\text{hit}}] \approx \frac{1}{2}\!\left(1 + \frac{1}{1-\alpha}\right), \qquad \mathbb{E}[\text{Probe}_{\text{miss}}] \approx \frac{1}{2}\!\left(1 + \frac{1}{(1-\alpha)^2}\right)`,
    symbols: [
      { sym: 'h(k) \\bmod M', desc: '将任意键散列压缩至 [0, M-1] 桶槽下标' },
      { sym: '\\alpha = n/M', desc: '决定哈希冲突频率与探测长度的负载因子' },
      { sym: '\\text{LinearProbe}', desc: '开放寻址冲突时沿环形数组顺延查找空槽位' },
    ],
  },
  kmp: {
    latex: String.raw`\text{next}[k] = \max\{\, L < k \mid P[0..L-1] = P[k-L+1..k] \,\}, \qquad \mathcal{O}(n + m)`,
    secondaryLatex: String.raw`\text{Mismatch at } T[i] \neq P[j]: \quad j \leftarrow \text{next}[j - 1]\;\;(i \text{ 保持单调不回退})`,
    symbols: [
      { sym: '\\text{next}[j-1]', desc: '已匹配前缀 P[0..j-1] 的最长相等真前后缀长度' },
      { sym: 'i', desc: '主串线性前向扫描游标（全程只增不减）' },
      { sym: 'j', desc: '模式串在失配时免暴力归零的智能回退位置' },
    ],
  },
  'union-find': {
    latex: String.raw`\text{find}(x): \; \text{parent}[x] \leftarrow \text{find}(\text{parent}[x]), \qquad \mathcal{T}(m, n) = \mathcal{O}\big(m \cdot \alpha(n)\big)`,
    secondaryLatex: String.raw`\text{Union by Rank}: \quad \text{rank}[r_a] < \text{rank}[r_b] \implies \text{parent}[r_a] \leftarrow r_b`,
    symbols: [
      { sym: '\\text{parent}[x]', desc: '节点指向父代表元的森林数组，根满足 parent[r]=r' },
      { sym: '\\text{rank}[r]', desc: '记录树高上界，按秩矮树挂高树抑制链式退化' },
      { sym: '\\alpha(n)', desc: '阿克曼反函数（宇宙规模下恒 ≤ 5 的近常数复杂度）' },
    ],
  },
  'topo-sort': {
    latex: String.raw`\forall (u \to v) \in E,\; \text{pos}(u) < \text{pos}(v), \qquad \text{inDeg}[v] = |\{\, u \mid (u \to v) \in E \,\}|`,
    secondaryLatex: String.raw`\text{Kahn Loop}: \; u \leftarrow Q.\text{pop}(),\; \forall v \in \text{Adj}[u]:\; \text{if } (\text{-}\text{-}\text{inDeg}[v] == 0)\; Q.\text{push}(v)`,
    symbols: [
      { sym: '\\text{inDeg}[v]', desc: '节点 v 尚未完成的前置依赖边数量' },
      { sym: 'Q', desc: '存放所有入度为 0 就绪可调度任务的 BFS 队列' },
      { sym: '|\\text{Order}| < |V|', desc: '队列提前清空即证明 DAG 中存在依赖环死锁' },
    ],
  },
  'flow-matching': {
    latex: String.raw`\mathbf{x}_t = (1 - t)\mathbf{x}_0 + t\mathbf{x}_1, \qquad \mathcal{L}_{\text{CFM}}(\theta) = \mathbb{E}_{t, \mathbf{x}_0, \mathbf{x}_1}\!\left[\big\|\mathbf{v}_\theta(\mathbf{x}_t, t) - (\mathbf{x}_1 - \mathbf{x}_0)\big\|_2^2\right]`,
    secondaryLatex: String.raw`\text{Euler ODE Step}: \quad \mathbf{x}_{t+\Delta t} = \mathbf{x}_t + \Delta t \cdot \mathbf{v}_\theta(\mathbf{x}_t, t), \qquad t \in [0, 1]`,
    symbols: [
      { sym: '\\mathbf{x}_0 \\sim \\mathcal{N}(0,I)', desc: '初始标准高斯先验噪声分布' },
      { sym: '\\mathbf{v}_\\theta(\\mathbf{x}_t, t)', desc: '神经网络拟合的直线常速度输运矢量场' },
      { sym: '\\Delta t', desc: '确定性 ODE 少量几步大跨步积分即可收敛生成' },
    ],
  },
  xgboost: {
    latex: String.raw`\hat{y}_i^{(m)} = \hat{y}_i^{(m-1)} + \eta\, f_m(\mathbf{x}_i), \qquad w_j^* = -\frac{\sum_{i\in I_j} g_i}{\sum_{i\in I_j} h_i + \lambda}`,
    secondaryLatex: String.raw`\text{Gain} = \frac{1}{2}\!\left[\frac{G_L^2}{H_L+\lambda} + \frac{G_R^2}{H_R+\lambda} - \frac{(G_L+G_R)^2}{H_L+H_R+\lambda}\right] - \gamma`,
    symbols: [
      { sym: 'g_i, h_i', desc: '损失函数关于当前预测值的一阶梯度与二阶海森曲率' },
      { sym: '\\lambda, \\gamma', desc: '惩罚叶权膨胀与分裂树深度的 L2/结构正则系数' },
      { sym: '\\eta', desc: '防止单棵树步子迈太大的学习率缩减因子 (Shrinkage)' },
    ],
  },
  'kv-cache': {
    latex: String.raw`\mathbf{K}_{1:t} = [\mathbf{K}_{1:t-1};\, \mathbf{k}_t], \quad \mathbf{V}_{1:t} = [\mathbf{V}_{1:t-1};\, \mathbf{v}_t], \quad \text{Decode}: \mathcal{O}(N^2) \to \mathcal{O}(N)`,
    secondaryLatex: String.raw`\text{Online Softmax}: \; m' = \max(m, \tilde{m}), \;\; \ell' = e^{m - m'}\ell + e^{\tilde{m} - m'}\tilde{\ell}, \;\; \text{HBM } \mathcal{O}\!\left(\frac{N^2 d^2}{M}\right)`,
    symbols: [
      { sym: '\\mathbf{K}_{1:t}, \\mathbf{V}_{1:t}', desc: '追加复用历史 Token 的键值显存缓存张量' },
      { sym: 'm, \\ell', desc: 'FlashAttention 片上 SRAM 分块归约维护的最大值与缩放分母' },
      { sym: 'M', desc: 'GPU 高速片上 SRAM 容量（分块计算零物化 N×N HBM 矩阵）' },
    ],
  },
  grpo: {
    latex: String.raw`A_i = \frac{r_i - \mu_{\text{group}}}{\sigma_{\text{group}} + \varepsilon}, \qquad \mu_{\text{group}} = \frac{1}{G}\sum_{j=1}^G r_j \quad (\text{无需 Critic 网络})`,
    secondaryLatex: String.raw`\mathcal{J}_{\text{GRPO}}(\theta) = \frac{1}{G}\sum_{i=1}^G \Big[\min\!\big(\rho_i A_i, \operatorname{clip}(\rho_i, 1-\epsilon, 1+\epsilon)A_i\big) - \beta\, D_{\text{KL}}(\pi_\theta \| \pi_{\text{ref}})\Big]`,
    symbols: [
      { sym: 'G', desc: '针对同一道题并行采样生成的思维链 CoT 组规模' },
      { sym: 'A_i', desc: '组内标准化相对优势：答对链为正增强、答错链为负抑制' },
      { sym: '\\beta D_{\\text{KL}}', desc: '防止策略模型在强化刷分时偏离参考底座的散度惩罚' },
    ],
  },
  lora: {
    latex: String.raw`\mathbf{h} = \mathbf{W}_0 \mathbf{x} + \frac{\alpha}{r}\,\mathbf{B}\mathbf{A}\mathbf{x}, \qquad \mathbf{W}_0 \in \mathbb{R}^{d\times d}\;(\text{冻结}),\;\; \mathbf{A}\in\mathbb{R}^{r\times d},\;\mathbf{B}\in\mathbb{R}^{d\times r}`,
    secondaryLatex: String.raw`\text{Params Ratio} = \frac{2 d r}{d^2} = \frac{2r}{d}, \qquad \text{Inference Merge}: \mathbf{W}_{\text{merged}} = \mathbf{W}_0 + \frac{\alpha}{r}\mathbf{B}\mathbf{A}`,
    symbols: [
      { sym: '\\mathbf{W}_0', desc: '完全冻结参数梯度与优化器状态的主干大矩阵' },
      { sym: 'r \\ll d', desc: '控制旁路通道自由度与参数压缩率的核心低秩瓶颈' },
      { sym: '\\mathbf{B}\\mathbf{A}', desc: '上线前可直接折叠加回主权重实现推理零延迟的增量' },
    ],
  },
  'react-mcp': {
    latex: String.raw`\tau_t = \big(\text{Thought}_t,\; \text{Action}_t^{\text{MCP}},\; \text{Observation}_t\big), \qquad \text{Context}_{t+1} = \text{Context}_t \oplus o_t`,
    secondaryLatex: String.raw`a_t = \operatorname{Route}_{\text{MCP}}\!\big(\pi_\theta(\text{Intent}, \mathcal{M}_t),\, \mathcal{T}_{\text{schema}}\big) \xrightarrow{\text{Sandbox}} o_t \xrightarrow{\text{Reflect}} y^*`,
    symbols: [
      { sym: '\\text{Thought}_t', desc: '大模型显式规划推理并确定参数结构' },
      { sym: '\\text{Action}_t^{\\text{MCP}}', desc: '经标准 MCP 协议调用外部检索/数据库/代码沙箱' },
      { sym: '\\text{Observation}_t', desc: '真实环境反馈写入长期上下文，支持出错反思自愈闭环' },
    ],
  },
  rope: {
    latex: String.raw`\mathbf{R}_m^{(2i)}\begin{pmatrix} x_{2i} \\ x_{2i+1} \end{pmatrix} = \begin{pmatrix} \cos m\theta_i & -\sin m\theta_i \\ \sin m\theta_i & \cos m\theta_i \end{pmatrix}\begin{pmatrix} x_{2i} \\ x_{2i+1} \end{pmatrix}, \quad \theta_i = 10000^{-2i/d}`,
    secondaryLatex: String.raw`\langle \mathbf{R}_m \mathbf{q},\; \mathbf{R}_n \mathbf{k} \rangle = \mathbf{q}^\top \big(\mathbf{R}_m^\top \mathbf{R}_n\big) \mathbf{k} = \mathbf{q}^\top \mathbf{R}_{n - m} \mathbf{k}`,
    symbols: [
      { sym: 'm\\theta_i', desc: '绝对位置 m 在第 i 复平面频率子空间积累的旋转相角' },
      { sym: 'n - m', desc: '正交矩阵叠加使内积天然仅取决于两词相对位置差' },
      { sym: 'b = 10^4 \\to 10^6', desc: '调大旋转基数底（ABF/YaRN）解锁超长百万上下文外推' },
    ],
  },
  'speculative-decoding': {
    latex: String.raw`\text{Accept } x_t \text{ w.p. } \min\!\left(1,\, \frac{p(x_t)}{q(x_t)}\right); \qquad \text{Resample } x \sim \text{norm}\!\big(\max(0, p(x)-q(x))\big)`,
    secondaryLatex: String.raw`\mathbb{E}[\text{Tokens / Step}] = \frac{1 - \alpha^{K+1}}{1 - \alpha}, \qquad \text{无损分布等价}: \mathbb{P}_{\text{spec}}(x) \equiv p(x)`,
    symbols: [
      { sym: 'q(x), p(x)', desc: '极速小草稿模型分布 q 与大模型目标精确分布 p' },
      { sym: 'K', desc: '草稿模型单轮前向预生成的连续候选词窗口长度' },
      { sym: '(p - q)_+', desc: '一旦某位触发拒绝即刻从残差正部无偏重采样兜底保证无损' },
    ],
  },
  raft: {
    latex: String.raw`|Q_{\text{elect}}| \ge \left\lfloor\frac{N}{2}\right\rfloor + 1, \quad |Q_{\text{commit}}| \ge \left\lfloor\frac{N}{2}\right\rfloor + 1 \implies Q_1 \cap Q_2 \neq \emptyset`,
    secondaryLatex: String.raw`\text{Log Matching}: \; (\text{idx}, \text{term}) \text{ 一致} \implies \text{前驱全缀完全相同}, \quad \text{commitIndex} \le \text{majority}(\text{matchIndex})`,
    symbols: [
      { sym: '\\text{Term } T', desc: '单调递增的逻辑任期时钟，天然拒绝过期僵尸 Leader' },
      { sym: '\\lfloor N/2 \\rfloor + 1', desc: '任何选主与日志提交都必须集齐的严格过半数法定人数' },
      { sym: '\\text{commitIndex}', desc: '已在多数派节点安全落盘并允许提交应用到状态机的最高索引' },
    ],
  },
  'consistent-hash': {
    latex: String.raw`\text{Target}(k) = \min \big\{\, v \in \mathcal{V} \mid v \ge h(k) \pmod{2^{32}} \,\big\}, \qquad \text{Migrate Ratio} \approx \frac{1}{M}`,
    secondaryLatex: String.raw`\text{vNodes per Physical} = V \implies \text{负载标准差 } \sigma \propto \frac{1}{\sqrt{V}}`,
    symbols: [
      { sym: '\\mathcal{V}', desc: '物理节点分裂为 V 个虚拟节点均匀挂载在 32 位哈希圆环上' },
      { sym: 'h(k)', desc: '数据请求 Key 的圆环映射方位角坐标' },
      { sym: '1 / M', desc: '单节点下线或扩容时仅需平滑重映射的局部流量比例' },
    ],
  },
  'bplus-tree': {
    latex: String.raw`\left\lceil \frac{M}{2} \right\rceil \le \text{keys}(u) \le M - 1, \qquad H_{\text{B+}} = \left\lceil \log_{M/2} N \right\rceil \approx 3\;\text{(千万行)}`,
    secondaryLatex: String.raw`\text{Page Split}: \; \text{Leaf}[0..M-1] \to \text{Left}[0..\lfloor M/2\rfloor-1] \leftrightarrow \text{Right}[\lfloor M/2\rfloor..M-1], \; K_{\text{mid}} \uparrow \text{Parent}`,
    symbols: [
      { sym: 'M', desc: '单 16KB 磁盘页的节点最大扇出分支数（可达上千）' },
      { sym: 'K_{\\text{mid}}', desc: '叶页插满分裂时保留于右叶并复制提拔至父路由页的分割键' },
      { sym: '\\text{prev} \\leftrightarrow \\text{next}', desc: '底层全部叶子串联成双向链表，支持顺序 Range Scan 零回溯' },
    ],
  },
  'bloom-lru': {
    latex: String.raw`P_{\text{fp}} \approx \left(1 - e^{-kn/m}\right)^k, \quad k^* = \frac{m}{n}\ln 2 \approx 0.693\frac{m}{n}`,
    secondaryLatex: String.raw`\text{LRU}: \; \text{get}(k) \xrightarrow{\text{HashMap }\mathcal{O}(1)} \text{node} \xrightarrow{\text{MoveToHead }\mathcal{O}(1)} \text{Head},\quad \text{Cap满淘汰 Tail}`,
    symbols: [
      { sym: 'm, n, k', desc: '布隆位图长度 m、已写入元素数 n 与独立哈希函数个数 k' },
      { sym: 'P_{\\text{fp}}', desc: '布隆过滤器“可能存在”的可控误判率（绝无漏报假阴性）' },
      { sym: '\\text{Head} \\leftrightarrow \\text{Tail}', desc: 'LRU 双向链表 O(1) 置顶热数据并摘除最久未用冷尾' },
    ],
  },
};


const PHASE_META: Record<TracePhase, { badge: string; color: string }> = {
  init: { badge: '初始化 Init', color: '#818cf8' },
  'loop-outer': { badge: '外层循环 Outer Loop', color: '#38bdf8' },
  'loop-inner': { badge: '内层循环 Inner Loop', color: '#60a5fa' },
  condition: { badge: '条件判定 Probe', color: '#f59e0b' },
  swap: { badge: '元素交换 Swap', color: '#f43f5e' },
  assign: { badge: '写入 / 收缩 Assign', color: '#ec4899' },
  pivot: { badge: '基准划分 Pivot', color: '#a855f7' },
  recurse: { badge: '分治递归 Recurse', color: '#a855f7' },
  forward: { badge: '前向计算 Forward', color: '#38bdf8' },
  loss: { badge: '误差 / 归一化 Eval', color: '#f59e0b' },
  backward: { badge: '梯度 / 动量 Grad', color: '#f97316' },
  update: { badge: '状态 / 参数更新 Update', color: '#f43f5e' },
  done: { badge: '归位 / 收敛 Done', color: '#10b981' },
};

function inferPhaseFallback(
  step: VisualizationStep | undefined,
  stepIndex: number,
  totalSteps: number
): TracePhase {
  const desc = step?.description || '';
  if (
    stepIndex === 0 ||
    desc.includes('初始化') ||
    desc.includes('初始') ||
    desc.includes('注入')
  ) {
    return 'init';
  }
  if (
    stepIndex >= totalSteps - 1 ||
    desc.includes('完成') ||
    desc.includes('收敛') ||
    desc.includes('命中') ||
    desc.includes('完美') ||
    desc.includes('成功')
  ) {
    return 'done';
  }
  // 修复：必须检查 length > 0，避免空数组 [] 被 JS 判真而锁死在交换行
  if (Array.isArray(step?.swapping) && step.swapping.length > 0) {
    return 'swap';
  }
  if (
    desc.includes('交换') ||
    desc.includes('M步') ||
    desc.includes('质心漂移') ||
    desc.includes('反向传播') ||
    desc.includes('旋转') ||
    desc.includes('装入') ||
    desc.includes('顶起') ||
    desc.includes('投影压缩') ||
    desc.includes('去噪') ||
    desc.includes('路由') ||
    desc.includes('池化') ||
    desc.includes('贝尔曼') ||
    desc.includes('门控') ||
    desc.includes('检索') ||
    desc.includes('更新')
  ) {
    return 'update';
  }
  return 'condition';
}

function resolvePhaseActiveLines(
  phase: TracePhase,
  phaseLines: ReturnType<typeof getAlgorithmCodeTemplate>['phaseLines'],
  langIdx: number,
  maxLine: number
): number[] {
  const candidate =
    phaseLines[phase]?.[langIdx] ||
    (phase === 'swap' || phase === 'assign' || phase === 'backward'
      ? phaseLines.update[langIdx]
      : phase === 'forward' || phase === 'loss' || phase === 'loop-outer' || phase === 'loop-inner' || phase === 'pivot' || phase === 'recurse'
      ? phaseLines.condition[langIdx]
      : phaseLines.condition[langIdx]);

  const valid = (candidate || [1])
    .map((line) => Math.max(1, Math.min(maxLine, line)));
  return valid.length > 0 ? valid : [1];
}

/**
 * 根据当前算法、步骤帧对象、帧索引以及所选编程语言，计算同步高亮代码行与实时变量表
 */
export function resolveStepCodeTrace(
  algorithm: string,
  step: VisualizationStep | undefined,
  stepIndex: number,
  totalSteps: number,
  language: CodeLanguage
): StepCodeTraceResult {
  const tpl = getAlgorithmCodeTemplate(algorithm);
  const langIdx = language === 'java' ? 0 : language === 'python' ? 1 : 2;
  const lines = tpl[language];

  const phase: TracePhase =
    step?.tracePhase || inferPhaseFallback(step, stepIndex, totalSteps);
  const meta = PHASE_META[phase] || PHASE_META.condition;
  const activeLines = resolvePhaseActiveLines(
    phase,
    tpl.phaseLines,
    langIdx,
    lines.length
  );

  // 优先展示步骤内置的结构化真实变量快照
  const variables: Array<{ name: string; value: string; highlight?: boolean }> = [
    {
      name: 'step',
      value: `${stepIndex + 1} / ${Math.max(totalSteps, 1)}`,
      highlight: false,
    },
  ];

  const seenNames = new Set<string>(['step']);

  if (Array.isArray(step?.traceVars) && step.traceVars.length > 0) {
    for (const tv of step.traceVars) {
      if (!seenNames.has(tv.name)) {
        seenNames.add(tv.name);
        variables.push({
          name: tv.name,
          value: tv.value,
          highlight: Boolean(tv.highlight),
        });
      }
    }
  } else {
    if (Array.isArray(step?.comparing) && step.comparing.length > 0) {
      seenNames.add('comparing idx');
      variables.push({
        name: 'comparing idx',
        value: `[${step.comparing.join(', ')}]`,
        highlight: true,
      });
    }
    if (Array.isArray(step?.swapping) && step.swapping.length > 0) {
      seenNames.add('swap idx');
      variables.push({
        name: 'swap idx',
        value: `[${step.swapping.join(' ↔ ')}]`,
        highlight: true,
      });
    }
    if (typeof step?.pivotIndex === 'number' && step.pivotIndex >= 0) {
      seenNames.add('pivotIdx');
      variables.push({
        name: 'pivotIdx',
        value: String(step.pivotIndex),
        highlight: true,
      });
    }
  }

  if (step?.metrics) {
    Object.entries(step.metrics).forEach(([k, v], idx) => {
      if (!seenNames.has(k)) {
        seenNames.add(k);
        variables.push({
          name: k,
          value: String(v),
          highlight: idx === 0 && !step?.traceVars?.length,
        });
      }
    });
  }

  const arrData = Array.isArray(step?.data)
    ? (step.data as number[])
    : Array.isArray(step?.array)
    ? (step.array as number[])
    : null;

  const arraySnapshot =
    arrData && arrData.length > 0 && arrData.length <= 16
      ? {
          data: arrData,
          comparing: Array.isArray(step?.comparing) ? (step.comparing as number[]) : [],
          swapping: Array.isArray(step?.swapping) ? (step.swapping as number[]) : [],
          sorted: Array.isArray(step?.sorted) ? (step.sorted as number[]) : [],
        }
      : undefined;

  return {
    language,
    lines,
    activeLines,
    phaseBadge: meta.badge,
    phaseColor: meta.color,
    branchResult: step?.branchResult,
    arraySnapshot,
    variables: variables.slice(0, 8),
    runnableCode: buildRunnableCodeForLanguage(algorithm, language, lines),
  };
}
