import type { VisualizationStep } from './types';

// Describe what to follow in the scene. Values come from the displayed snapshot.
const cues: Record<string, string> = {
  bubble: '相邻两项谁更大？每轮最大的未归位元素会移到右端。',
  quick: '看基准两侧，哪些元素已经分到正确的一边？',
  merge: '从两段有序序列的头部选出较小项，写回数组。',
  heap: '比较父节点和子节点，留意堆的边界如何收缩。',
  insertion: '看哪些元素向右移动，给待插入的值让出位置。',
  selection: '跟踪当前最小值，每轮只需把它放到未排序区的开头。',
  binary: '看中点与目标值的关系，灰色区域已经排除。',
  linear: '从左到右检查，找到目标就停止。',
  skiplist: '向右会越过目标时，下降一层继续查找。',
  'hash-table': '先定位初始槽位，再沿探测方向处理冲突。',
  kmp: '失配时看模式串指针如何利用前缀信息回退。',
  astar: '比较候选格子的已走距离和剩余距离估计之和。',
  dijkstra: '沿高亮边尝试更短的路线，观察终点距离是否更新。',
  'bfs-dfs': '左侧按层访问，右侧沿一条路深入，遇到死路再回溯。',
  'avl-tree': '旋转前后对比子树高度，中序顺序保持不变。',
  bst: '小于当前节点时走左边，大于时走右边。',
  'n-queens': '发现同列或斜线冲突时，撤回皇后再试下一格。',
  'knapsack-dp': '沿两条依赖线对比选与不选的价值。',
  'union-find': '跟踪根节点，观察路径压缩如何减少查找次数。',
  'topo-sort': '取出入度为零的节点，再更新相邻节点的入度。',
  fibonacci: '观察前两项如何相加得到当前项。',
  'sine-wave': '看每个谐波怎样改变叠加后的波形。',
  spiral: '沿曲线观察高度和旋转角度如何同时变化。',
  mandelbrot: '对比两条复数轨迹，哪条越过了逃逸边界？',
  lorenz: '对比两条轨迹的间距，观察微小初始差异何时放大。',
  'wave-3d': '同相的波峰会增强，波峰与波谷相遇则相互抵消。',
  torus: '沿曲线看它绕环面两个方向各转了几圈。',
  klein: '沿曲面追踪法向量，留意方向变化。',
  kmeans: '先看样本分组，再看每组中心移动到哪里。',
  'linear-regression': '对照样本到拟合面的距离，观察误差变化。',
  'neural-network': '沿连接观察信号前传和误差反传的方向。',
  'gradient-descent': '比较不同下降路径的步长和损失变化。',
  'decision-tree': '看每次分裂如何改变子节点里的类别分布。',
  svm: '关注离分界面最近的样本，它们决定间隔。',
  pca: '沿主轴看投影后保留了多少变化。',
  transformer: '从当前词元出发，比较它分给其他词元的注意力。',
  cnn: '跟随卷积窗口，观察输入区域对应的输出位置。',
  'q-learning': '观察即时奖励和下一状态的估值怎样影响当前动作。',
  diffusion: '比较相邻步骤中的噪声和样本轮廓。',
  rag: '跟踪问题如何匹配资料，再看哪些内容进入回答上下文。',
  moe: '从路由权重找出本次被选中的专家。',
  lstm: '对比遗忘门和输入门，哪些记忆被保留或写入？',
  'flow-matching': '沿速度场观察样本如何从起始分布移动到目标分布。',
  xgboost: '看新树如何修正前一轮预测留下的误差。',
  'kv-cache': '区分当前词元新增的键值和历史缓存。',
  grpo: '比较同组回答的奖励，再看相对优势如何影响更新。',
  lora: '追踪低秩分支的输出如何与冻结权重的输出合并。',
  'react-mcp': '跟踪工具调用、返回结果和下一次决策之间的联系。',
  rope: '看位置改变时各维度对的旋转角度。',
  'speculative-decoding': '对照草稿与验证结果，找到首个未被接受的词元。',
  raft: '观察任期、投票和日志复制，何时达到多数？',
  'consistent-hash': '沿环顺时针寻找负责节点，观察节点变化后哪些键迁移。',
  'bplus-tree': '沿索引到达叶子，再顺着叶子链表读取范围。',
  'bloom-lru': '先看过滤结果，再观察缓存命中和淘汰顺序。',
};

export function focusDetail(step: VisualizationStep, prev?: VisualizationStep) {
  if (step.queueAfterPop) return 'BFS 出队后、扩展前的队列　' + step.queueAfterPop;
  if (step.activeCell && step.dp) {
    const value = ([r,c]: number[]) => 'dp[' + r + ',' + c + '] = ' + step.dp[r]?.[c];
    return [step.fromSkip, step.fromTake].filter(Boolean).map(value).join(' / ') + ' → ' + value(step.activeCell);
  }
  if (step.type === 'dijkstra-graph' && prev?.dist) {
    const i = step.dist.findIndex((v: number, j: number) => v !== prev.dist[j]);
    if (i >= 0) return step.nodes[i].label + ' 的距离　' + prev.dist[i] + ' → ' + step.dist[i];
  }
  if (step.type === 'astar-grid') return '候选 ' + (step.open?.length ?? 0) + ' 格 · 已检查 ' + (step.closed?.length ?? 0) + ' 格';
  if (step.type === 'array-bars') {
    const [i,j] = step.swapPair ?? [];
    if (i !== undefined && j !== undefined && i !== j) return '交换　' + step.data[j] + ' ↔ ' + step.data[i];
    if (step.range && step.range[0] <= step.range[1]) return '当前区间 [' + step.range.join(', ') + '] · ' + (step.range[1] - step.range[0] + 1) + ' 项';
  }
  const metric = step.chartMetric;
  if (metric) return metric.primaryLabel + '　' +
    (prev?.chartMetric?.primaryLabel === metric.primaryLabel ? prev.chartMetric.primaryValue + ' → ' : '') + metric.primaryValue;
  return step.stageLabel || step.traceVars?.filter(v => v.highlight).slice(0,2).map(v => v.name + ' = ' + v.value).join(' · ');
}

export default function StepFocus({id, step, prev}: {id: string; step: VisualizationStep; prev?: VisualizationStep}) {
  const detail = focusDetail(step, prev);
  return <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs leading-5 text-slate-300">
    <span>{cues[id]}</span>
    {detail && <span className="max-w-full overflow-x-auto whitespace-nowrap font-mono text-cyan-200">{detail}</span>}
    {step.type === 'array-bars' && step.range && step.data.length > 0 &&
      <div className="flex h-1 w-full gap-0.5" aria-hidden>
        {step.data.map((_: number,i: number) => <span key={i} className="flex-1 rounded-full motion-safe:transition-colors"
          style={{background: step.swapping?.includes(i) ? '#f97316' : step.comparing?.includes(i) ? '#fbbf24'
            : step.sorted?.includes(i) ? '#34d399' : i >= step.range[0] && i <= step.range[1] ? '#818cf8' : '#334155'}} />)}
      </div>}
  </div>;
}
