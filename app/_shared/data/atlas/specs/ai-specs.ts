import { AtlasMilestoneSpec } from '../types';

export const AI_MILESTONE_SPECS: Record<string, AtlasMilestoneSpec> = {
  'ai-01-mcp': {
    tag: '阈值逻辑门',
    painPoint: '生物神经活动复杂混沌，缺乏将神经脉冲映射为形式化布尔逻辑计算的数学模型。',
    formulaLatex: 'y = \\mathbb{I}\\!\\left(\\sum_{i=1}^{n} w_i x_i \\ge \\theta\\right)',
    mechSteps: [
      '接收多路二进制突触输入脉冲 x₁=1, x₂=1, x₃=0',
      '按兴奋/抑制连接权重计算线性加权和 Σ wᵢxᵢ = 2',
      '与神经元固有激活阈值 θ = 1.5 执行阶跃比较',
      '加权和跨越阈值，触发全或无二进制输出脉冲 y = 1',
    ],
    advantage: '首次把大脑神经元抽象为可组合的布尔逻辑门，奠定连接主义计算起点。',
    pitfall: '权重与阈值全靠人工设定而无法自学习，且阶跃函数不可导。',
    sim: {
      family: 'tree_graph',
      nodes: [
        { id: 'x1', x: 0.16, y: 0.22, label: 'x₁ = 1', sub: '兴奋输入', shape: 'circle' },
        { id: 'x2', x: 0.16, y: 0.52, label: 'x₂ = 1', sub: '兴奋输入', shape: 'circle' },
        { id: 'x3', x: 0.16, y: 0.82, label: 'x₃ = 0', sub: '静默输入', shape: 'circle' },
        { id: 'gate', x: 0.54, y: 0.52, label: 'Σ ≥ θ', sub: 'θ = 1.5', shape: 'rect' },
        { id: 'y', x: 0.86, y: 0.52, label: 'y = 1', sub: '脉冲激活', shape: 'circle' },
      ],
      edges: [
        { from: 'x1', to: 'gate', label: 'w₁=+1' },
        { from: 'x2', to: 'gate', label: 'w₂=+1' },
        { from: 'x3', to: 'gate', label: 'w₃=-1', dashed: true },
        { from: 'gate', to: 'y', label: 'Σ=2 ≥ 1.5' },
      ],
      steps: [
        {
          status: '输入脉冲到达: x₁=1, x₂=1, x₃=0',
          activeNodes: ['x1', 'x2', 'x3'],
        },
        {
          status: '突触加权汇聚: 1×1 + 1×1 + (-1)×0 = 2',
          doneNodes: ['x1', 'x2', 'x3'],
          activeNodes: ['gate'],
          activeEdges: [
            ['x1', 'gate'],
            ['x2', 'gate'],
          ],
        },
        {
          status: '阈值阶跃判定: Σ = 2 ≥ θ (1.5) 成立',
          doneNodes: ['x1', 'x2', 'x3'],
          activeNodes: ['gate'],
        },
        {
          status: '逻辑门激发: 输出二进制脉冲 y = 1',
          doneNodes: ['x1', 'x2', 'gate'],
          activeNodes: ['y'],
          activeEdges: [['gate', 'y']],
        },
      ],
    },
  },

  'ai-02-turing': {
    tag: '模仿游戏',
    painPoint: '哲学界深陷“机器能否真正拥有意识与思考”的语义死结，缺乏可操作的工程评判标准。',
    formulaLatex: '\\left|P(C=\\text{Human}\\mid A) - P(C=\\text{Human}\\mid B)\\right| < \\epsilon',
    mechSteps: [
      '审问者 C 隔墙用纯文本向未知对象 A 发起开放式提问',
      '机器 A 屏蔽物理外观，仅凭自然语言生成流畅拟人回答',
      '审问者 C 再向人类对照组 B 发起算术与常识交叉追问',
      '对比双方文本响应，审问者无法可靠区分机器 A 与人类 B',
    ],
    advantage: '用可观测的盲测行为等价性取代主观心灵哲学争辩，开创 AI 评测基准传统。',
    pitfall: '容易诱导模型迎合人类话术表象（ELIZA 效应），不等同于真实世界因果理解。',
    sim: {
      family: 'protocol_ladder',
      lanes: ['审问者 C', '机器 A', '人类 B'],
      messages: [
        { from: 0, to: 1, label: 'Q1: 请写一首关于夏日的十四行诗', state: 'active' },
        { from: 1, to: 0, label: 'A1: 电传返回合辙押韵的诗句与解析', state: 'done' },
        { from: 0, to: 2, label: 'Q2: 34957 + 70764 等于多少？', state: 'active' },
        { from: 2, to: 0, label: 'A2: 纯文本盲测难辨 A/B 身份 → 判通过', state: 'done' },
      ],
      steps: [
        {
          status: '盲测发问: 审问者 C 向隔离通道 A 发送试探问题',
          messageIdx: 0,
        },
        {
          status: '行为伪装: 机器 A 通过电传打字机返回自然对答',
          messageIdx: 1,
        },
        {
          status: '对照质询: 审问者 C 向通道 B 发起交叉核验提问',
          messageIdx: 2,
        },
        {
          status: '不可区分性达成: 辨识率趋近随机猜测，判定具备智能表现',
          messageIdx: 3,
        },
      ],
    },
  },

  'ai-03-perceptron': {
    tag: '误差修权',
    painPoint: '早期神经元模型参数全靠人工手算指定，无法从样本数据中自动习得分类规则。',
    formulaLatex: 'w \\leftarrow w + \\eta (y - \\hat{y}) x, \\quad b \\leftarrow b + \\eta (y - \\hat{y})',
    mechSteps: [
      '初始化随机分类超平面 wᵀx + b = 0，发现错分正样本',
      '计算真实标签与阶跃预测的误差项 η(y - ŷ)x',
      '沿误差修正方向旋转并平移线性决策边界',
      '有限次迭代后收敛，线性可分正负样本被完整分开',
    ],
    advantage: '首次实现由预测误差驱动的参数在线自更新，在线性可分集上保证有限步收敛。',
    pitfall: '单层线性超平面无法切分异或（XOR）等非线性问题，一度引发连接主义寒冬。',
    sim: {
      family: 'plane_curve',
      curveKind: 'perceptron',
      curveLabels: ['特征 x₁', '特征 x₂'],
      steps: [
        {
          status: '初始超平面: 检测到错分样本 (y ≠ ŷ)',
          curvePhase: 0,
          cursor: [0.64, 0.34],
        },
        {
          status: '误差反馈: 计算修正向量 Δw = η(y - ŷ)x',
          curvePhase: 1,
          cursor: [0.56, 0.42],
        },
        {
          status: '边界旋转: 更新权重使分界线向错分点偏转',
          curvePhase: 2,
          cursor: [0.49, 0.50],
        },
        {
          status: '感知机收敛: 线性超平面零误差切分两类样本',
          curvePhase: 3,
          cursor: [0.44, 0.56],
        },
      ],
    },
  },

  'ai-04-bp': {
    tag: '链式反传',
    painPoint: '多层隐藏神经元没有直接监督标签，误差如何分配给内部各层权重的信用分配难题长期无解。',
    formulaLatex: '\\delta^{(l)} = \\bigl((W^{(l+1)})^\\top \\delta^{(l+1)}\\bigr) \\odot \\sigma\'(z^{(l)}), \\quad \\frac{\\partial \\mathcal{L}}{\\partial W^{(l)}} = \\delta^{(l)} (a^{(l-1)})^\\top',
    mechSteps: [
      '前向传播：输入 x 依次经隐层 W₁ 与输出层 W₂ 算出预测 ŷ',
      '末端度量：对比真实目标 y 计算可微损失函数 L(y, ŷ)',
      '链式反传：从损失端向输出层回传局部误差梯度 ∂L/∂W₂',
      '逐层归因：误差继续反传至隐层算出 ∂L/∂W₁ 并同步更新权重',
    ],
    advantage: '以与前向同阶的线性复杂度精确算出任意深层参数梯度，奠定现代 Autograd 基石。',
    pitfall: '配合早期 Sigmoid 激活时，连乘小于 1 的导数极易导致深层梯度指数级消失。',
    sim: {
      family: 'tree_graph',
      nodes: [
        { id: 'in', x: 0.13, y: 0.50, label: '输入 x', sub: 'a⁽⁰⁾', shape: 'circle' },
        { id: 'hid', x: 0.38, y: 0.50, label: '隐层 h', sub: 'σ(W₁x)', shape: 'rect' },
        { id: 'out', x: 0.63, y: 0.50, label: '输出 ŷ', sub: 'σ(W₂h)', shape: 'rect' },
        { id: 'loss', x: 0.87, y: 0.50, label: '损失 L', sub: '½(y-ŷ)²', shape: 'circle' },
      ],
      edges: [
        { from: 'in', to: 'hid', label: 'W₁' },
        { from: 'hid', to: 'out', label: 'W₂' },
        { from: 'out', to: 'loss', label: '前向误差' },
        { from: 'loss', to: 'out', label: '∂L/∂ŷ', dashed: true, curved: 0.32 },
        { from: 'out', to: 'hid', label: '∂L/∂W₂', dashed: true, curved: 0.32 },
        { from: 'hid', to: 'in', label: '∂L/∂W₁', dashed: true, curved: 0.32 },
      ],
      steps: [
        {
          status: '前向传播: x → 隐层 h → 输出预测 ŷ',
          activeNodes: ['in', 'hid', 'out'],
          activeEdges: [
            ['in', 'hid'],
            ['hid', 'out'],
          ],
        },
        {
          status: '损失计算: 末端汇聚真实偏差 L = ½(y - ŷ)²',
          doneNodes: ['in', 'hid', 'out'],
          warnNodes: ['loss'],
          activeEdges: [['out', 'loss']],
        },
        {
          status: '反向梯度 1: 链式法则回传赤红梯度 ∂L/∂ŷ 与 ∂L/∂W₂',
          warnNodes: ['loss', 'out'],
          activeNodes: ['hid'],
          activeEdges: [
            ['loss', 'out'],
            ['out', 'hid'],
          ],
        },
        {
          status: '反向梯度 2: 穿透隐层算出 ∂L/∂W₁，完成多层权重更新',
          doneNodes: ['out', 'hid', 'in'],
          warnNodes: ['loss'],
          activeEdges: [
            ['out', 'hid'],
            ['hid', 'in'],
          ],
        },
      ],
    },
  },

  'ai-05-svm': {
    tag: '最大间隔',
    painPoint: '感知机找到的任意可分超平面往往紧贴样本边缘，稍有噪声扰动就会泛化失败，且难以处理非线性边界。',
    formulaLatex: '\\min_{w,b} \\frac{1}{2}\\|w\\|^2 \\quad \\text{s.t. } y_i\\bigl(w^\\top \\phi(x_i) + b\\bigr) \\ge 1',
    mechSteps: [
      '排除紧贴样本的脆弱分界线，寻找稳健几何决策面',
      '锁定离超平面最近的两侧边界样本点（支持向量）',
      '凸二次规划最小化 ½||w||²，撑开最大分类间隔 2/||w||',
      '借助核函数 K(xᵢ,xⱼ) 隐式升维，将低维不可分样本线性切开',
    ],
    advantage: '全局凸优化无局部极小值困扰，小样本高维场景泛化界极其严密稳健。',
    pitfall: '核矩阵存储与求解复杂度随样本数呈 O(N²~N³) 增长，难以直接扩展至百万级大数据。',
    sim: {
      family: 'plane_curve',
      curveKind: 'svm',
      curveLabels: ['特征 φ₁(x)', '特征 φ₂(x)'],
      steps: [
        {
          status: '初始候选面: 普通分界线紧邻样本，抗噪裕度极窄',
          curvePhase: 0,
          cursor: [0.36, 0.64],
        },
        {
          status: '锚定支持向量: 识别满足 yᵢ(wᵀxᵢ+b)=1 的关键边界点',
          curvePhase: 1,
          cursor: [0.46, 0.54],
        },
        {
          status: '最大化间隔: 极小化 ||w||² 将隔离带撑至最宽 2/||w||',
          curvePhase: 2,
          cursor: [0.50, 0.50],
        },
        {
          status: '最优超平面锁定: 仅由少数支持向量决定全局泛化边界',
          curvePhase: 3,
          cursor: [0.50, 0.50],
        },
      ],
    },
  },

  'ai-06-lstm': {
    tag: '门控记忆',
    painPoint: '普通循环网络（RNN）在长序列上反复连乘权重矩阵，几十步后梯度便彻底消失或爆炸，无法记住远距离上下文。',
    formulaLatex: 'C_t = f_t \\odot C_{t-1} + i_t \\odot \\tilde{C}_t, \\quad h_t = o_t \\odot \\tanh(C_t)',
    mechSteps: [
      '遗忘门 fₜ 审视当前输入，按比例擦除过期的历史细胞记忆',
      '输入门 iₜ 筛选有价值的新特征，生成待写入候选状态 C̃ₜ',
      '细胞态 Cₜ 沿加法恒等传送带线性累加更新，阻断连乘衰减',
      '输出门 oₜ 按当前语境按需暴露细胞记忆，输出隐状态 hₜ',
    ],
    advantage: '用加法恒等误差传送带替代乘法覆盖，让梯度能跨越数百时间步稳定回传。',
    pitfall: '每个时间步必须严格等待前一步算完，串行时间依赖阻碍大规模 GPU 并行训练。',
    sim: {
      family: 'pipeline_lanes',
      stages: [
        { label: '遗忘门 fₜ', sub: '丢弃旧态' },
        { label: '输入门 iₜ', sub: '写入新态' },
        { label: '细胞态 Cₜ', sub: '恒等传送带' },
        { label: '输出门 oₜ', sub: '暴露隐态' },
      ],
      branchLabel: 'Cell Highway Cₜ₋₁ → Cₜ',
      steps: [
        {
          status: '遗忘门控: fₜ = σ(W_f·[hₜ₋₁, xₜ]) 过滤失效旧记忆',
          activeStage: 0,
          bypassActive: false,
        },
        {
          status: '输入门控: iₜ ⊙ C̃ₜ 提取当前时间步关键增量信息',
          activeStage: 1,
          bypassActive: false,
        },
        {
          status: '细胞传送带: Cₜ = fₜ⊙Cₜ₋₁ + iₜ⊙C̃ₜ 保持梯度恒等畅通',
          activeStage: 2,
          bypassActive: true,
        },
        {
          status: '输出门控: hₜ = oₜ ⊙ tanh(Cₜ) 向外输出受控隐状态',
          activeStage: 3,
          bypassActive: true,
        },
      ],
    },
  },

  'ai-07-lenet': {
    tag: '卷积共享',
    painPoint: '将图像展平接入全连接网络会导致参数量随分辨率暴涨，且完全丢失二维局部空间结构与平移不变性。',
    formulaLatex: 'Y_{i,j}^{(k)} = \\sigma\\!\\left(\\sum_{u=0}^{K-1}\\sum_{v=0}^{K-1} W_{u,v}^{(k)}\\, X_{i+u,\\,j+v} + b^{(k)}\\right)',
    mechSteps: [
      '2×2 共享卷积核落于左上感受野，提取水平与垂直边缘响应',
      '同一组卷积核滑窗扫描右上象限，参数零增加捕获笔画拐角',
      '滑入左下区域配合下采样池化，容忍手写字迹微小位移形变',
      '扫完右下闭环笔画并汇入全连接层，稳健识别出“数字5”',
    ],
    advantage: '局部感受野与全图权值共享把参数量压缩数个数量级，天然具备空间平移等变性。',
    pitfall: '固定局部窗口归纳偏置强，浅层难以直接建立整图远距离全局依赖。',
    sim: {
      family: 'grid_matrix',
      rowHeaders: ['r0', 'r1', 'r2', 'r3'],
      colHeaders: ['c0', 'c1', 'c2', 'c3'],
      matrix: [
        ['1', '1', '1', '0'],
        ['1', '0', '0', '0'],
        ['1', '1', '1', '0'],
        ['0', '0', '1', '1'],
      ],
      outLabels: ['边缘', '拐角', '局部', '数字5'],
      steps: [
        {
          status: '左上卷积窗 [0..1, 0..1]: 共享核扫描提取横竖边缘',
          matrixFocus: [0, 0, 1, 1],
          highlightCells: [
            [0, 0, 'active'],
            [0, 1, 'active'],
            [1, 0, 'active'],
          ],
          outActiveIdx: 0,
        },
        {
          status: '右上滑窗 [0..1, 2..3]: 权值共享平移检测笔画拐角',
          matrixFocus: [0, 2, 1, 3],
          highlightCells: [
            [0, 0, 'done'],
            [1, 0, 'done'],
            [0, 2, 'active'],
          ],
          outActiveIdx: 1,
        },
        {
          status: '左下滑窗 [2..3, 0..1]: 卷积+下采样聚合局部结构特征',
          matrixFocus: [2, 0, 3, 1],
          highlightCells: [
            [0, 2, 'done'],
            [2, 0, 'active'],
            [2, 1, 'active'],
          ],
          outActiveIdx: 2,
        },
        {
          status: '右下滑窗 [2..3, 2..3]: 高层特征汇聚输出分类“数字5”',
          matrixFocus: [2, 2, 3, 3],
          highlightCells: [
            [2, 0, 'done'],
            [2, 2, 'active'],
            [3, 2, 'active'],
            [3, 3, 'active'],
          ],
          outActiveIdx: 3,
        },
      ],
    },
  },

  'ai-08-nplm': {
    tag: '稠密词表',
    painPoint: '传统统计 N-gram 把每个词视为正交离散符号，词序列稍微未在语料出现就遭遇零概率与维度灾难。',
    formulaLatex: 'P(w_t \\mid w_{t-n+1}^{t-1}) = \\operatorname{softmax}\\bigl(b + W x + U \\tanh(d + H x)\\bigr)',
    mechSteps: [
      '提取前 n-1 个上下文词的离散词表编号 Word idx',
      '查共享矩阵 C 将每个离散编号映射为低维连续稠密词向量',
      '拼接上下文词向量送入 tanh 非线性隐藏层融合语境语义',
      '经词表级 Softmax 归一化输出下一词条件概率 P(wₜ)',
    ],
    advantage: '让近义词在连续向量空间共享统计强度，能泛化给从未见过的合理词组赋予高概率。',
    pitfall: '定长前向窗口仍受限于局部 n-1 个词，且全词表 Softmax 分母计算开销极大。',
    sim: {
      family: 'pipeline_lanes',
      stages: [
        { label: 'Word idx', sub: '离散词编号' },
        { label: '稠密词表 C', sub: '共享特征向量' },
        { label: 'tanh 隐层', sub: '连续语境融合' },
        { label: 'Softmax P(wₜ)', sub: '预测下一词' },
      ],
      branchLabel: '线性直连项 W·x',
      steps: [
        {
          status: '输入编码: 读取前文窗口离散词索引 w_{t-n+1..t-1}',
          activeStage: 0,
          bypassActive: false,
        },
        {
          status: '嵌入查表: 矩阵 C 投影为连续实数词向量 x = [C(w)]',
          activeStage: 1,
          bypassActive: false,
        },
        {
          status: '隐层变换: h = tanh(d + Hx) 学习平滑语义组合表征',
          activeStage: 2,
          bypassActive: true,
        },
        {
          status: '概率归一: Softmax 输出全词表下一词分布 P(wₜ)',
          activeStage: 3,
          bypassActive: true,
        },
      ],
    },
  },

  'ai-09-alexnet': {
    tag: '深层并行',
    painPoint: '传统视觉长期依赖 SIFT/HOG 手工特征 + 浅层分类器，深层网络在百万级高清图像上既算不动又极易过拟合。',
    formulaLatex: 'f(z) = \\max(0, z), \\quad \\tilde{h} = r \\odot h,\\; r_i \\sim \\operatorname{Bernoulli}(p)',
    mechSteps: [
      '输入 224² RGB 随机裁剪增强图像，分摊至双 GPU 显存管线',
      '5 层卷积配合非饱和 ReLU 激活 f(z)=max(0,z)，训练提速 6 倍',
      '重叠最大池化（MaxPool）压缩空间尺寸并提升特征鲁棒性',
      '全连接层引入 Dropout 随机失活抑制过拟合，输出 Top-5 预测',
    ],
    advantage: '以“大数据 + 深层网络 + GPU 并行 + ReLU/Dropout”将 ImageNet 错误率断层砍低 10% 以上。',
    pitfall: '尾部全连接层占据近 90% 参数（约 6000 万），显存冗余大且缺少批归一化层。',
    sim: {
      family: 'pipeline_lanes',
      stages: [
        { label: '224² RGB', sub: '数据增强输入' },
        { label: 'GPU Conv+ReLU', sub: '非饱和快收敛' },
        { label: 'MaxPool', sub: '重叠池化降维' },
        { label: 'Dropout FC', sub: '随机失活正则' },
        { label: 'Top-5', sub: '15.3% 夺冠' },
      ],
      branchLabel: '双 GPU 跨卡模型并行',
      steps: [
        {
          status: '图像载入: 224×224×3 增强批次送入双卡卷积流水线',
          activeStage: 0,
          bypassActive: false,
        },
        {
          status: '高速特征提取: 双 GPU 并行执行多层 Conv + ReLU 正数直通',
          activeStage: 1,
          bypassActive: true,
        },
        {
          status: '空间浓缩: 重叠 MaxPool 聚合多尺度视觉语义层级',
          activeStage: 2,
          bypassActive: true,
        },
        {
          status: '防过拟合分类: Dropout 屏蔽半数隐节点后输出 Top-5 类别',
          activeStage: 4,
          bypassActive: false,
        },
      ],
    },
  },

  'ai-10-word2vec': {
    tag: '语义向量',
    painPoint: '深层神经语言模型训练极慢，难以在百亿词级语料上低成本学出高质量通用语义表征。',
    formulaLatex: '\\vec{v}(\\text{King}) - \\vec{v}(\\text{Man}) + \\vec{v}(\\text{Woman}) \\approx \\vec{v}(\\text{Queen})',
    mechSteps: [
      '用浅层窗口共现 + 负采样高效训练，定位 King 向量坐标',
      '做向量减法 v(King) - v(Man)，剥离男性属性保留皇室语义',
      '叠加女性偏移向量 + v(Woman)，沿平行四边形对边平移',
      '落点余弦最近邻精准命中 v(Queen)，涌现线性语义代数',
    ],
    advantage: '砍掉昂贵非线性隐层并引入负采样，单机数小时即可训出具备线性类比结构的十亿词嵌入。',
    pitfall: '一词仅对应唯一静态向量，无法区分“苹果手机”与“红富士苹果”的多义词上下文。',
    sim: {
      family: 'plane_curve',
      curveKind: 'embedding',
      curveLabels: ['性别语义维', '皇室语义维'],
      steps: [
        {
          status: '起点锚定: 语义空间定位词向量 v(King)',
          curvePhase: 0,
          cursor: [0.28, 0.74],
        },
        {
          status: '属性剥离: 计算差向量 v(King) - v(Man) 保留皇室分量',
          curvePhase: 1,
          cursor: [0.24, 0.30],
        },
        {
          status: '语义平移: 加上 v(Woman) 沿平行四边形合成目标方向',
          curvePhase: 2,
          cursor: [0.72, 0.32],
        },
        {
          status: '类比命中: 最近邻精确收敛至 v(Queen)',
          curvePhase: 3,
          cursor: [0.76, 0.74],
        },
      ],
    },
  },

  'ai-11-vae': {
    tag: '重参数化',
    painPoint: '普通自编码器潜空间离散破碎无法连续采样生成，而直接在网络中间插入随机采样节点会阻断反向传播导数。',
    formulaLatex: '\\mathcal{L}_{\\text{ELBO}} = \\mathbb{E}_{q_\\phi(z|x)}[\\log p_\\theta(x|z)] - D_{\\text{KL}}\\bigl(q_\\phi(z|x)\\,\\|\\,p(z)\\bigr)',
    mechSteps: [
      '编码器不输出孤立点，而是预测后验高斯分布参数 μ(x) 与 σ(x)',
      'KL 散度项将潜变量云团拉向标准正态先验 N(0,I)，消除空洞',
      '重参数化 z = μ + σ⊙ε 将随机性外移至 ε，打通 μ,σ 梯度路径',
      '解码器从平滑潜空间采样 z 重建逼真连续样本 x̂',
    ],
    advantage: '用重参数化技巧巧妙绕开随机采样不可导障碍，构建出可插值、可采样的结构化潜空间。',
    pitfall: '像素级均方/交叉熵重建加高斯假设倾向于对不确定细节取平均，直接生成图像易偏模糊。',
    sim: {
      family: 'plane_curve',
      curveKind: 'vae',
      curveLabels: ['潜空间 z (μ, σ)', '概率密度 q(z|x)'],
      steps: [
        {
          status: '概率编码: 输入 x 映射为高斯分布均值 μ 与标准差 σ',
          curvePhase: 0,
          cursor: [0.22, 0.56],
        },
        {
          status: '先验正则: KL(q(z|x) || N(0,I)) 约束潜空间平滑连续无断层',
          curvePhase: 1,
          cursor: [0.46, 0.36],
        },
        {
          status: '重参数采样: z = μ + σ⊙ε 分离外生噪声 ε，保留可微梯度',
          curvePhase: 2,
          cursor: [0.58, 0.44],
        },
        {
          status: '流形解码: 解码器 p_θ(x|z) 从潜变量云团连续生成 x̂',
          curvePhase: 3,
          cursor: [0.80, 0.52],
        },
      ],
    },
  },

  'ai-12-gan': {
    tag: '零和博弈',
    painPoint: '显式最大似然生成模型常在多峰分布间取折中均值导致画面模糊，难以合成锐利高频细节。',
    formulaLatex: '\\min_G \\max_D \\; \\mathbb{E}_{x\\sim p_{\\text{data}}}[\\log D(x)] + \\mathbb{E}_{z\\sim p_z}\\bigl[\\log(1 - D(G(z)))\\bigr]',
    mechSteps: [
      '从先验噪声 z 采样，经生成器 G 前向合成为伪造图像 G(z)',
      '判别器 D 同时审视真实图像 x 与伪造图 G(z)，输出真伪概率',
      '固定 G 提升 D 的鉴伪分辨力，拉开真假样本判别得分差距',
      '将 D 的对抗梯度反传回 G，驱使 G 生成以假乱真的锐利样本',
    ],
    advantage: '无需显式定义棘手概率密度函数，凭双网络极小极大博弈直接逼近高维锐利真实图像流形。',
    pitfall: '鞍点极小极大博弈训练极不稳定，易发生梯度消失或只生成少数雷同样本的模式坍塌。',
    sim: {
      family: 'tree_graph',
      nodes: [
        { id: 'z', x: 0.13, y: 0.30, label: '噪声 z', sub: 'N(0,I)', shape: 'circle' },
        { id: 'gen', x: 0.36, y: 0.30, label: '生成器 G', sub: '合成映射', shape: 'rect' },
        { id: 'fake', x: 0.58, y: 0.30, label: '伪造图', sub: 'G(z)', shape: 'rect' },
        { id: 'real', x: 0.58, y: 0.74, label: '真实图', sub: 'x ~ p_data', shape: 'rect' },
        { id: 'disc', x: 0.84, y: 0.52, label: '判别器 D', sub: '真伪二分类', shape: 'rect' },
      ],
      edges: [
        { from: 'z', to: 'gen', label: '随机采样' },
        { from: 'gen', to: 'fake', label: '伪造生成' },
        { from: 'fake', to: 'disc', label: 'D(G(z))' },
        { from: 'real', to: 'disc', label: 'D(x)' },
        { from: 'disc', to: 'gen', label: '对抗梯度 ∇G', dashed: true, curved: -0.34 },
      ],
      steps: [
        {
          status: '伪造采样: 噪声 z 经生成器 G 映射为合成伪造图',
          activeNodes: ['z', 'gen', 'fake'],
          activeEdges: [
            ['z', 'gen'],
            ['gen', 'fake'],
          ],
        },
        {
          status: '双路送审: 伪造图与真实图同时进入判别器 D 检验',
          doneNodes: ['real'],
          warnNodes: ['fake'],
          activeNodes: ['disc'],
          activeEdges: [
            ['fake', 'disc'],
            ['real', 'disc'],
          ],
        },
        {
          status: '强化鉴伪: 更新判别器 D 以压低 D(G(z))、抬高 D(x)',
          doneNodes: ['disc', 'real'],
          warnNodes: ['fake'],
        },
        {
          status: '对抗进化: 梯度自 D 反传回 G，逼近纳什均衡 D*=0.5',
          doneNodes: ['disc', 'fake'],
          activeNodes: ['gen'],
          activeEdges: [['disc', 'gen']],
        },
      ],
    },
  },

  'ai-13-adam': {
    tag: '自适应矩',
    painPoint: '深层网络不同参数维度曲率相差悬殊，单一全局学习率 SGD 在陡峭方向剧烈震荡、在平缓峡谷寸步难行。',
    formulaLatex: '\\theta_{t+1} = \\theta_t - \\frac{\\eta}{\\sqrt{\\hat{v}_t} + \\epsilon}\\,\\hat{m}_t',
    mechSteps: [
      '面对病态曲率等高线峡谷，普通 SGD 在两侧峭壁来回震荡',
      '一阶矩 mₜ 指数滑动平均历史梯度，抵消正负震荡积累前进惯性',
      '二阶矩 vₜ 统计梯度平方尺度并做偏差校正，为每个参数自适应缩放步幅',
      '陡峭维压小步长、平缓维放大步长，沿谷底平滑滑入全局最优点',
    ],
    advantage: '融合动量惯性与逐参数自适应步长，对初始超参鲁棒，成为大模型预训练默认优化引擎。',
    pitfall: '为每个参数额外维护 mₜ, vₜ 两份状态使优化器显存翻倍，且原始 L2 正则需修正为解耦 AdamW。',
    sim: {
      family: 'plane_curve',
      curveKind: 'adam',
      curveLabels: ['陡峭参数维 θ₁', '平缓参数维 θ₂'],
      steps: [
        {
          status: '峡谷地形: 单一学习率 SGD 在高曲率方向发生锯齿震荡',
          curvePhase: 0,
          cursor: [0.18, 0.24],
        },
        {
          status: '一阶动量 m̂ₜ: 累加同向梯度惯性，平滑抵消横向摆动',
          curvePhase: 1,
          cursor: [0.40, 0.44],
        },
        {
          status: '二阶自适应 1/√v̂ₜ: 按历史梯度均方根逐参数校准步幅',
          curvePhase: 2,
          cursor: [0.64, 0.54],
        },
        {
          status: '稳健收敛: 优化轨迹沿等高线谷底平滑直达极小值',
          curvePhase: 3,
          cursor: [0.82, 0.52],
        },
      ],
    },
  },

  'ai-14-attention': {
    tag: '动态对齐',
    painPoint: '传统 Seq2Seq 强行把任意长度源句压缩成单个固定维度末尾向量，句子稍长前文细节便严重丢失。',
    formulaLatex: '\\alpha_{ti} = \\frac{\\exp(e_{ti})}{\\sum_{k} \\exp(e_{tk})}, \\quad c_t = \\sum_{i} \\alpha_{ti}\\, h_i',
    mechSteps: [
      '保留源句全部位置隐状态 x₁, x₂, x₃，彻底取消单向量压缩瓶颈',
      '解码器当前状态 sₜ 向每个源词计算相关性对齐打分 eₜᵢ',
      'Softmax 归一化得到动态注意力权重 αₜᵢ，高光锁定对应词 x₂',
      '按权重加权求和生成专属上下文向量 cₜ 注入 sₜ，精准译出目标词',
    ],
    advantage: '让解码每一步都能跨距离直连源序列任意相关词，长句翻译质量跃升且权重矩阵直观可解释。',
    pitfall: '每解码一步仍需对源序列全部位置求匹配分，保留 RNN 骨干时未能摆脱串行步进约束。',
    sim: {
      family: 'tree_graph',
      nodes: [
        { id: 'x1', x: 0.18, y: 0.22, label: 'x₁: I', sub: '源隐态 h₁', shape: 'rect' },
        { id: 'x2', x: 0.18, y: 0.52, label: 'x₂: love', sub: '源隐态 h₂', shape: 'rect' },
        { id: 'x3', x: 0.18, y: 0.82, label: 'x₃: AI', sub: '源隐态 h₃', shape: 'rect' },
        { id: 'ctx', x: 0.54, y: 0.52, label: '上下文 cₜ', sub: 'Σ αₜᵢhᵢ', shape: 'circle' },
        { id: 'dec', x: 0.84, y: 0.52, label: '解码态 sₜ', sub: '译出: 爱', shape: 'rect' },
      ],
      edges: [
        { from: 'x1', to: 'ctx', label: 'α=0.08', dashed: true },
        { from: 'x2', to: 'ctx', label: 'α=0.85' },
        { from: 'x3', to: 'ctx', label: 'α=0.07', dashed: true },
        { from: 'ctx', to: 'dec', label: '动态注入' },
        { from: 'dec', to: 'x2', label: '查询对齐 eₜ₂', dashed: true, curved: -0.28 },
      ],
      steps: [
        {
          status: '全序列保留: 编码器输出逐词表征 x₁, x₂, x₃ 不做定长压缩',
          activeNodes: ['x1', 'x2', 'x3'],
        },
        {
          status: '相关性打分: 解码器状态 sₜ 回看源端各词计算匹配度 eₜᵢ',
          doneNodes: ['x1', 'x2', 'x3'],
          activeNodes: ['dec'],
          activeEdges: [['dec', 'x2']],
        },
        {
          status: '软对齐聚焦: Softmax 分配最高权重 αₜ₂=0.85 聚焦 x₂',
          doneNodes: ['x1', 'x3'],
          activeNodes: ['x2', 'ctx'],
          activeEdges: [['x2', 'ctx']],
        },
        {
          status: '上下文解码: 加权向量 cₜ 汇入解码器 sₜ 准确生成当前译词',
          doneNodes: ['x2', 'ctx'],
          activeNodes: ['dec'],
          activeEdges: [['ctx', 'dec']],
        },
      ],
    },
  },

  'ai-15-batchnorm': {
    tag: '批态归一',
    painPoint: '深层网络前层参数微小更新会逐层放大，导致后层输入分布剧烈偏移漂移，迫使学习率设得极小且极难收敛。',
    formulaLatex: '\\hat{x}_i = \\frac{x_i - \\mu_{\\mathcal{B}}}{\\sqrt{\\sigma_{\\mathcal{B}}^2 + \\epsilon}}, \\quad y_i = \\gamma \\hat{x}_i + \\beta',
    mechSteps: [
      '深层激活分布发生偏移与展宽，落入非线性函数饱和死区',
      '在当前 Mini-Batch 上实时统计通道均值 μ_B 与方差 σ_B²',
      '逐维中心化并缩放，强制拉回 μ=0, σ²=1 的标准稳态分布',
      '乘加可学习仿射参数 γ, β，在稳住训练的同时保留非线性表达力',
    ],
    advantage: '显著平滑深层损失曲面，容许数十倍大学习率训练并降低对权重初始化的苛刻敏感度。',
    pitfall: '强依赖较大 Batch Size 统计量，微批次或变长自回归序列下不稳定（后续催生 LayerNorm）。',
    sim: {
      family: 'plane_curve',
      curveKind: 'batchnorm',
      curveLabels: ['层输入激活值 x', '批概率密度 p(x)'],
      steps: [
        {
          status: '分布漂移: 深层小批量激活偏离原点且方差剧烈膨胀',
          curvePhase: 0,
          cursor: [0.76, 0.62],
        },
        {
          status: '批统计量: 计算当前 Mini-Batch 均值 μ_B 与方差 σ_B²',
          curvePhase: 1,
          cursor: [0.62, 0.50],
        },
        {
          status: '标准化拉回: 归一化至零均值单位方差 μ=0, σ²=1',
          curvePhase: 2,
          cursor: [0.50, 0.30],
        },
        {
          status: '仿射重标定: 引入可学习 γ, β 恢复最优特征表达自由度',
          curvePhase: 3,
          cursor: [0.54, 0.34],
        },
      ],
    },
  },

  'ai-16-dqn': {
    tag: '经验回放',
    painPoint: '直接用深度神经网络拟合强化学习 Q 函数时，连续帧高度相关且自举目标随参数剧烈追尾摆动，训练必发散。',
    formulaLatex: '\\mathcal{L}(\\theta) = \\mathbb{E}_{(s,a,r,s\')\\sim \\mathcal{D}}\\left[\\bigl(r + \\gamma \\max_{a\'} Q(s\', a\'; \\theta^-) - Q(s, a; \\theta)\\bigr)^2\\right]',
    mechSteps: [
      '原始游戏像素帧 sₜ 直接输入卷积网络，免除手工状态特征工程',
      'CNN 估算各离散动作价值 Q(s,a)，以 ε-贪心策略交互探索环境',
      '将转移四元组 (s,a,r,s′) 存入 Replay Buffer 并随机均匀采样打断时序相关',
      '用延迟同步的独立 Target Q̂(θ⁻) 计算固定 TD 目标，稳健更新在线网络',
    ],
    advantage: '凭经验回放与冻结目标网络两大稳定器，首次打通高维视觉感知到强化决策的端到端学习。',
    pitfall: 'max 算子会系统性高估动作 Q 值，且难以直接扩展到高维连续动作控制空间。',
    sim: {
      family: 'pipeline_lanes',
      stages: [
        { label: '游戏帧 sₜ', sub: '84×84 像素栈' },
        { label: 'CNN Q(s,a)', sub: '动作价值评估' },
        { label: 'Replay Buffer', sub: '随机采样去相关' },
        { label: 'Target Q̂ 更新', sub: '稳定 TD 自举' },
      ],
      branchLabel: '周期硬同步 θ → θ⁻',
      steps: [
        {
          status: '像素感知: 连续 4 帧原始游戏画面 sₜ 送入视觉骨干',
          activeStage: 0,
          bypassActive: false,
        },
        {
          status: '策略交互: CNN 输出 Q(s,a) 并执行探索动作收集奖励 r',
          activeStage: 1,
          bypassActive: false,
        },
        {
          status: '经验回放: 从缓冲池随机抽取历史样本打破相邻帧强相关',
          activeStage: 2,
          bypassActive: false,
        },
        {
          status: '目标锚定: 冻结网络 Target Q̂ 提供平稳监督并定期同步 θ⁻',
          activeStage: 3,
          bypassActive: true,
        },
      ],
    },
  },

  'ai-17-resnet': {
    tag: '残差捷径',
    painPoint: '网络堆叠超过 20 层后出现反常“退化现象”：非线性层很难拟合恒等映射，层数越深训练误差反而越高。',
    formulaLatex: 'y = \\mathcal{F}(x, \\{W_i\\}) + x, \\quad \\frac{\\partial \\mathcal{L}}{\\partial x} = \\frac{\\partial \\mathcal{L}}{\\partial y}\\!\\left(1 + \\frac{\\partial \\mathcal{F}}{\\partial x}\\right)',
    mechSteps: [
      '模块接收上一层输出特征图 输入 x 作为无损恒等基准',
      '主干分支经首层 Conv 3×3 提取局部空间变换特征',
      '再经 ReLU+Conv 仅拟合相对基准的微小残差增量 F(x)，恒等旁路同步直通',
      '逐元素相加输出 F(x) + x，反向传播梯度沿恒等捷径无损直达浅层',
    ],
    advantage: '把拟合完整映射简化为学习零附近的残差微调，梯度含恒等项 1 彻底攻克百层乃至千层训练瓶颈。',
    pitfall: '特征图恒等相加需在内存中驻留跳连张量，带来额外激活显存带宽开销。',
    sim: {
      family: 'pipeline_lanes',
      stages: [
        { label: '输入 x', sub: '恒等基底' },
        { label: 'Conv 3×3', sub: '空间特征提取' },
        { label: 'ReLU+Conv', sub: '学习增量 F(x)' },
        { label: 'F(x) + x', sub: '残差恒等汇合' },
      ],
      branchLabel: '恒等捷径 Identity x',
      steps: [
        {
          status: '分流起点: 输入张量 x 同时进入残差主干与恒等跳连',
          activeStage: 0,
          bypassActive: false,
        },
        {
          status: '主干卷积: Conv 3×3 变换提取局部非线性表征',
          activeStage: 1,
          bypassActive: false,
        },
        {
          status: '残差增量: ReLU+Conv 拟合修正项 F(x)，恒等捷径同步护航',
          activeStage: 2,
          bypassActive: true,
        },
        {
          status: '恒等叠加: 输出 y = F(x) + x，反向梯度沿 +1 高速路直通',
          activeStage: 3,
          bypassActive: true,
        },
      ],
    },
  },

  'ai-18-alphago': {
    tag: '直觉树搜',
    painPoint: '围棋合法状态数高达 10¹⁷⁰ 远超暴力穷举极限，且盘面优劣无法用简单手工规则函数准确估值。',
    formulaLatex: 'a_t = \\arg\\max_{a}\\!\\left(Q(s_t, a) + c_{\\text{puct}}\\, P(s_t, a)\\,\\frac{\\sqrt{\\sum_b N(s_t, b)}}{1 + N(s_t, a)}\\right)',
    mechSteps: [
      '从当前棋局 Root 出发，按 PUCT 公式平衡胜率 Q 与探索先验选择分支',
      '抵达未访问叶节点执行 Expand，由策略网络收窄高潜候选落子广度',
      '调用价值网络与快速推演评估叶节点胜率，截断超深终局搜索深度',
      '沿搜索路径反向回传 Backup，累加访问次数 N 并修正沿途动作均值 Q',
    ],
    advantage: '用策略网络削减搜索宽度、价值网络削减搜索深度，完美融合神经网络直觉与深思树搜索。',
    pitfall: '每步落子需执行上千次前向树模拟，测试时推理算力开销远高于单次直出模型。',
    sim: {
      family: 'tree_graph',
      nodes: [
        { id: 'root', x: 0.14, y: 0.50, label: 'Root', sub: '当前盘面 s₀', shape: 'circle' },
        { id: 'sel', x: 0.37, y: 0.28, label: 'Select UCB', sub: '高 Q+U 分支', shape: 'rect' },
        { id: 'prune', x: 0.37, y: 0.74, label: '低先验分支', sub: '策略网过滤', shape: 'rect' },
        { id: 'exp', x: 0.62, y: 0.28, label: 'Expand', sub: '展开叶节点', shape: 'rect' },
        { id: 'roll', x: 0.86, y: 0.50, label: 'Policy/Value', sub: '估值与 Backup Q', shape: 'circle' },
      ],
      edges: [
        { from: 'root', to: 'sel', label: 'PUCT 选中' },
        { from: 'root', to: 'prune', label: '低 P 抑制', dashed: true },
        { from: 'sel', to: 'exp', label: 'P(s,a) 扩展' },
        { from: 'exp', to: 'roll', label: 'Rollout + v_θ' },
        { from: 'roll', to: 'root', label: 'Backup 更新 Q', dashed: true, curved: 0.32 },
      ],
      steps: [
        {
          status: '树选择 Select: 从 Root 沿最大化 Q + U(s,a) 路径下探',
          activeNodes: ['root', 'sel'],
          activeEdges: [['root', 'sel']],
        },
        {
          status: '叶扩展 Expand: 依据策略网络先验概率展开高潜新候选点',
          doneNodes: ['root', 'sel'],
          activeNodes: ['exp'],
          activeEdges: [['sel', 'exp']],
        },
        {
          status: '直觉估值 Rollout: 价值网络 v_θ 与快速走子联合评估盘面胜率',
          doneNodes: ['root', 'sel', 'exp'],
          activeNodes: ['roll'],
          activeEdges: [['exp', 'roll']],
        },
        {
          status: '价值回传 Backup: 逆向更新路径上所有节点的访问计数 N 与均值 Q',
          doneNodes: ['sel', 'exp', 'roll'],
          activeNodes: ['root'],
          activeEdges: [['roll', 'root']],
        },
      ],
    },
  },

  'ai-19-transformer': {
    tag: '自注意力',
    painPoint: 'RNN/LSTM 固有的按时间步串行递推彻底锁死了大规模 GPU 矩阵并行潜力，且长距离依赖仍需多步中转。',
    formulaLatex: '\\operatorname{Attention}(Q,K,V) = \\operatorname{softmax}\\!\\left(\\frac{Q K^\\top}{\\sqrt{d_k}}\\right)V',
    mechSteps: [
      '第 1 行“我”作为 Query 与全句 Key 并行点积除以 √dₖ，算出首词注意力分布',
      '第 2 行“爱”一步直连宾语“编程”与“AI”，跨位置建立 O(1) 路径语义关联',
      '第 3 行“编程”聚焦核心共现词“AI”，无需循环递推完成全局上下文聚合',
      '第 4 行“AI”完成全矩阵归一化乘 V，所有位置表征在同一拍 GPU 矩阵乘中并行产出',
    ],
    advantage: '任意两词交互路径缩短为常数 O(1) 且训练期全序列完全并行，彻底释放算力缩放红利。',
    pitfall: '全序列两两交互使标准自注意力计算与显存开销随长度呈 O(N²) 二次方暴涨。',
    sim: {
      family: 'grid_matrix',
      rowHeaders: ['我', '爱', '编程', 'AI'],
      colHeaders: ['我', '爱', '编程', 'AI'],
      matrix: [
        ['.52', '.28', '.10', '.10'],
        ['.22', '.30', '.26', '.22'],
        ['.06', '.14', '.46', '.34'],
        ['.05', '.11', '.38', '.46'],
      ],
      outLabels: ['z₁(我)', 'z₂(爱)', 'z₃(编程)', 'z₄(AI)'],
      steps: [
        {
          status: 'Query 行 1 [我]: QKᵀ/√dₖ 计算首词对全句的归一化注意力权重',
          matrixFocus: [0, 0, 0, 3],
          highlightCells: [
            [0, 0, 'active'],
            [0, 1, 'active'],
          ],
          outActiveIdx: 0,
        },
        {
          status: 'Query 行 2 [爱]: 谓语同时关联主语与后文宾语“编程/AI”',
          matrixFocus: [1, 0, 1, 3],
          highlightCells: [
            [0, 0, 'done'],
            [1, 1, 'active'],
            [1, 2, 'active'],
            [1, 3, 'active'],
          ],
          outActiveIdx: 1,
        },
        {
          status: 'Query 行 3 [编程]: 高权重互相聚焦紧邻领域词“AI”',
          matrixFocus: [2, 0, 2, 3],
          highlightCells: [
            [0, 0, 'done'],
            [1, 1, 'done'],
            [2, 2, 'active'],
            [2, 3, 'active'],
          ],
          outActiveIdx: 2,
        },
        {
          status: 'Query 行 4 [AI]: 全矩阵并行乘 V，一步输出上下文融合序列',
          matrixFocus: [3, 0, 3, 3],
          highlightCells: [
            [0, 0, 'done'],
            [1, 1, 'done'],
            [2, 2, 'done'],
            [3, 2, 'active'],
            [3, 3, 'active'],
          ],
          outActiveIdx: 3,
        },
      ],
    },
  },

  'ai-20-ppo': {
    tag: '裁剪信域',
    painPoint: '策略梯度步长稍大就会导致新策略分布剧变而一脚踩空崩溃，而二阶信赖域算法（TRPO）求逆海森矩阵开销过高。',
    formulaLatex: '\\mathcal{L}^{\\text{CLIP}}(\\theta) = \\hat{\\mathbb{E}}_t\\!\\left[\\min\\!\\Bigl(r_t(\\theta)\\hat{A}_t,\\; \\operatorname{clip}\\bigl(r_t(\\theta), 1-\\epsilon, 1+\\epsilon\\bigr)\\hat{A}_t\\Bigr)\\right]',
    mechSteps: [
      '计算新旧策略采样动作概率比 rₜ(θ) = π_θ(aₜ|sₜ) / π_old(aₜ|sₜ)，初始位于 1.0',
      '当优势 Âₜ > 0 时沿一阶梯度推高好动作概率比 rₜ(θ)',
      '一旦 rₜ(θ) 触碰上界 1 + ε，clip 截断使目标变平、梯度归零阻止激进越界',
      '将每次更新稳健锁死在 [1-ε, 1+ε] 安全走廊内，允许多轮小批量稳定复用样本',
    ],
    advantage: '仅靠一阶裁剪目标就达到二阶信赖域的稳定性，代码极简且易于扩展至千亿参数大模型训练。',
    pitfall: '仍需同步训练同规模价值评价网络（Critic），多模型协同训练显存负担重且对超参较敏感。',
    sim: {
      family: 'plane_curve',
      curveKind: 'ppo',
      curveLabels: ['概率比 rₜ(θ)', '代理目标 L^CLIP'],
      steps: [
        {
          status: '基准起点: 新旧策略一致 rₜ(θ) = 1.0，评估动作优势 Âₜ',
          curvePhase: 0,
          cursor: [0.50, 0.50],
        },
        {
          status: '信域内推进: 正优势动作沿线性斜率稳步提升概率比 rₜ(θ)',
          curvePhase: 1,
          cursor: [0.62, 0.40],
        },
        {
          status: '触发上界裁剪: rₜ(θ) 越过 1+ε 时曲线封顶截平，切断过大梯度',
          curvePhase: 2,
          cursor: [0.76, 0.34],
        },
        {
          status: '近端安全收敛: 策略更新严格受控于 [1-ε, 1+ε] 信赖区间内',
          curvePhase: 3,
          cursor: [0.68, 0.34],
        },
      ],
    },
  },

  'ai-21-bert': {
    tag: '双向掩码',
    painPoint: '单向从左到右语言模型在理解词义时看不见右侧下文，导致抽取式阅读理解与细粒度序列标注受限。',
    formulaLatex: '\\mathcal{L}_{\\text{MLM}}(\\theta) = -\\mathbb{E}_{x}\\!\\left[\\sum_{i \\in \\mathcal{M}} \\log P_\\theta\\bigl(x_i \\mid x_{\\setminus \\mathcal{M}}\\bigr)\\right]',
    mechSteps: [
      '在无标注句子中随机遮盖词元，构造序列 [今, 天, [MASK], 真, 好]',
      '左侧上文“今、天”经自注意力向右注入时间语境线索',
      '右侧下文“真、好”同时向左汇聚情感谓语线索，实现深度双向融合',
      '综合左右完整语境分布，掩码分类头高置信还原出被遮盖词“天气”',
    ],
    advantage: '打通预训练阶段全层双向语境感知，微调一层的极简范式横扫语义理解、检索嵌入与重排任务。',
    pitfall: '[MASK] 标记在下游真实微调与推理时并不存在，带来预训练-微调分布不一致且不擅长自由长文生成。',
    sim: {
      family: 'cell_strip',
      stripLabel: 'BERT 双向掩码完形填空 (MLM)',
      steps: [
        {
          status: '随机掩码: 将原句中间词替换为待预测标记 [MASK]',
          cells: [
            { label: '今', state: 'normal' },
            { label: '天', state: 'normal' },
            { label: '[MASK]', state: 'swap', ptr: '掩码位' },
            { label: '真', state: 'normal' },
            { label: '好', state: 'normal' },
          ],
        },
        {
          status: '吸收左文: 前缀词“今、天”向 [MASK] 传递左侧时间语境',
          arc: [1, 2],
          cells: [
            { label: '今', state: 'active', ptr: '左文→' },
            { label: '天', state: 'active' },
            { label: '[MASK]', state: 'swap', ptr: '汇聚左文' },
            { label: '真', state: 'normal' },
            { label: '好', state: 'normal' },
          ],
        },
        {
          status: '吸收右文: 后缀词“真、好”同步反向注入右侧评价语境',
          arc: [3, 2],
          cells: [
            { label: '今', state: 'done' },
            { label: '天', state: 'done' },
            { label: '[MASK]', state: 'active', ptr: '←双向编码→' },
            { label: '真', state: 'active' },
            { label: '好', state: 'active', ptr: '←右文' },
          ],
        },
        {
          status: '完形还原: 融合双向上下文联合预测 [MASK] → “天气”',
          cells: [
            { label: '今', state: 'done' },
            { label: '天', state: 'done' },
            { label: '天气', state: 'done', ptr: '预测命中' },
            { label: '真', state: 'done' },
            { label: '好', state: 'done' },
          ],
        },
      ],
    },
  },

  'ai-22-gpt3': {
    tag: '少样本涌现',
    painPoint: '每逢一个新业务任务都必须收集成千上万条标注样本重新微调专属权重，定制周期长且泛化迁移脆弱。',
    formulaLatex: 'P(y \\mid x, \\mathcal{C}_k) = \\prod_{t=1}^{T} P_\\theta\\bigl(y_t \\mid \\mathcal{C}_k, x, y_{<t}\\bigr), \\quad \\Delta\\theta = 0',
    mechSteps: [
      '将几个任务示范样本（Few-Shot）直接拼入提示词前缀，模型权重零更新',
      '175B 因果注意力沿从左到右方向识别提示词隐含的任务映射规律',
      '基于前文条件分布自回归采样生成目标答案首个词元',
      '将新生成词元追加回上下文末端，逐词向右续写直至输出完整结果',
    ],
    advantage: '证明超大规模自回归预训练可涌现上下文学习（ICL），开启零梯度更新的通用提示词范式。',
    pitfall: '纯下一词续写基座未对齐人类意图，可能编造事实幻觉或将用户指令当成普通网页继续续写。',
    sim: {
      family: 'cell_strip',
      stripLabel: 'Few-Shot 提示前缀 + 从左到右自回归生成',
      steps: [
        {
          status: '少样本提示注入: 在上下文放入示例对，全程冻结参数 Δθ=0',
          cells: [
            { label: '例:猫→cat', state: 'active', ptr: 'Shot 1' },
            { label: '例:狗→dog', state: 'active', ptr: 'Shot 2' },
            { label: '问:鸟→', state: 'normal', ptr: 'Query' },
            { label: '…', state: 'normal' },
            { label: '…', state: 'normal' },
          ],
        },
        {
          status: '因果模式归纳: 单向注意力从左向右提取“中文→英文”任务规律',
          arc: [1, 2],
          cells: [
            { label: '例:猫→cat', state: 'done' },
            { label: '例:狗→dog', state: 'done' },
            { label: '问:鸟→', state: 'active', ptr: '条件归纳' },
            { label: '…', state: 'normal' },
            { label: '…', state: 'normal' },
          ],
        },
        {
          status: '自回归第 1 步: 按 P(y₁ | Prompt) 从左向右采样首 Token “bi”',
          arc: [2, 3],
          cells: [
            { label: '例:猫→cat', state: 'done' },
            { label: '例:狗→dog', state: 'done' },
            { label: '问:鸟→', state: 'done' },
            { label: 'bi', state: 'active', ptr: '生成 t₁' },
            { label: '…', state: 'normal' },
          ],
        },
        {
          status: '自回归第 2 步: 将“bi”回填序列继续向右生成“rd”，拼成 bird',
          arc: [3, 4],
          cells: [
            { label: '例:猫→cat', state: 'done' },
            { label: '例:狗→dog', state: 'done' },
            { label: '问:鸟→', state: 'done' },
            { label: 'bi', state: 'done' },
            { label: 'rd ✓', state: 'active', ptr: '生成 t₂' },
          ],
        },
      ],
    },
  },

  'ai-23-scaling': {
    tag: '幂律缩放',
    painPoint: '大模型研发长期形同盲目炼丹：投入十倍百倍算力前无法预知损失能降多少，也不知该扩参数还是扩数据。',
    formulaLatex: 'L(C) \\propto C^{-\\alpha_C}, \\quad L(N, D) \\approx \\left(\\frac{N_c}{N}\\right)^{\\alpha_N} + \\left(\\frac{D_c}{D}\\right)^{\\alpha_D}',
    mechSteps: [
      '在小算力区间做多组受控实验，锚定双对数坐标初始基准点',
      '跨越多个数量级扩大算力 C，交叉熵损失沿双对数直线平滑下降',
      '联立 Chinchilla 等算力最优分配律，同步等比例放大参数量 N 与数据量 D',
      '依据幂律斜率 L(C) ∝ C⁻ᵃ 外推预测千亿级旗舰训练收益，实现精准工程立项',
    ],
    advantage: '揭示跨七个数量级的平滑幂律可预测性，使小规模试跑即可精确指导巨型算力集群预算分配。',
    pitfall: '平滑的总交叉熵损失未必线性映射下游离散指标跃迁，且高质量人类文本语料面临存量上限。',
    sim: {
      family: 'plane_curve',
      curveKind: 'scaling',
      curveLabels: ['log₁₀ 算力预算 C', 'log₁₀ 测试损失 L(C)'],
      steps: [
        {
          status: '小规模探针: 测量低算力实验簇的验证集交叉熵损失',
          curvePhase: 0,
          cursor: [0.20, 0.24],
        },
        {
          status: '对数线性拟合: 跨数量级观测到 L(C) ∝ C⁻ᵃ 严格幂律直线',
          curvePhase: 1,
          cursor: [0.44, 0.44],
        },
        {
          status: '算力最优配比: 消除单侧瓶颈，按比例协同扩张参数 N 与词元 D',
          curvePhase: 2,
          cursor: [0.68, 0.64],
        },
        {
          status: '前沿外推预测: 投产前精确预判百亿至千亿级基座目标损失',
          curvePhase: 3,
          cursor: [0.86, 0.80],
        },
      ],
    },
  },

  'ai-24-ddpm': {
    tag: '逆向去噪',
    painPoint: 'GAN 对抗博弈极易模式坍塌且难以覆盖完整数据多样性，而自回归逐像素生成高分辨率图像又过于缓慢。',
    formulaLatex: '\\mathcal{L}_{\\text{simple}} = \\mathbb{E}_{t, x_0, \\epsilon}\\!\\left[\\left\\|\\epsilon - \\epsilon_\\theta\\!\\left(\\sqrt{\\bar{\\alpha}_t}x_0 + \\sqrt{1-\\bar{\\alpha}_t}\\,\\epsilon,\\; t\\right)\\right\\|^2\\right]',
    mechSteps: [
      '前向扩散将图像逐步加噪至纯高斯分布 x_T ~ N(0,I) 作为生成起点',
      '去噪网络 ε_θ(xₜ, t) 在任意时刻预测混入画面的噪声分量并逐步剥离',
      '沿逆向马尔可夫链迭代推进 xₜ → xₜ₋₁，从混沌雪花中浮现主体轮廓',
      '精细擦除残余高频微噪收敛至 x₀，雕琢出多样性极佳的高清图像',
    ],
    advantage: '用极稳定的噪声均方误差回归取代脆弱对抗博弈，兼顾极高图像保真度与完整分布覆盖率。',
    pitfall: '原始 DDPM 采样需串行迭代数百至上千去噪步，必须配合 DDIM/一致性蒸馏才能加速推理。',
    sim: {
      family: 'plane_curve',
      curveKind: 'diffusion',
      curveLabels: ['逆向去噪步 T → 0', '数据流形轨迹 xₜ'],
      steps: [
        {
          status: '纯噪起点 x_T: 从各向同性标准高斯分布 N(0,I) 随机采样',
          curvePhase: 0,
          cursor: [0.16, 0.54],
        },
        {
          status: '噪声预测 ε_θ: 神经网络估计当前步所含高斯噪声方向并扣除',
          curvePhase: 1,
          cursor: [0.40, 0.48],
        },
        {
          status: '迭代转移 xₜ → xₜ₋₁: 逆向扩散逐步恢复全局构图与语义结构',
          curvePhase: 2,
          cursor: [0.66, 0.44],
        },
        {
          status: '流形收敛 x₀: 滤除末段细微噪点，落回高清真实图像流形',
          curvePhase: 3,
          cursor: [0.86, 0.40],
        },
      ],
    },
  },

  'ai-25-rag': {
    tag: '检索增强',
    painPoint: '纯参数化大模型知识冻结在训练截止日、无法访问企业私有最新文档，遇到盲区时常一本正经地编造幻觉。',
    formulaLatex: 'P(y \\mid q) \\approx \\sum_{z \\in \\operatorname{TopK}(q)} P_\\eta(z \\mid q)\\, P_\\theta(y \\mid q, z)',
    mechSteps: [
      '接收用户提问 Query，经编码器转化为高维稠密查询向量',
      '在外挂向量知识库中执行近似最近邻检索，召回最相关的 TopK 证据片段',
      '将召回的原始参考段落与用户问题拼装为带引用的增强上下文',
      '大模型紧扣外部证据执行受控有据生成，输出可溯源的准确答案',
    ],
    advantage: '解耦推理引擎与动态知识存储，无需重训权重即可分钟级热更新知识库并附带精准出处。',
    pitfall: '生成上限受制于检索召回质量（Garbage In, Garbage Out），分块失当或漏召回仍会误导下游回答。',
    sim: {
      family: 'pipeline_lanes',
      stages: [
        { label: '用户提问', sub: 'Query 嵌入编码' },
        { label: '向量检索 TopK', sub: '稠密语义召回' },
        { label: '拼装证据上下文', sub: '注入参考切片' },
        { label: 'LLM 有据生成', sub: '低幻觉可溯源' },
      ],
      branchLabel: '知识库 VectorDB',
      steps: [
        {
          status: '问题编码: 将用户自然语言提问映射为稠密检索向量 q',
          activeStage: 0,
          bypassActive: false,
        },
        {
          status: '外部召回: 检索外挂知识库 VectorDB 命中高相关 TopK 文档块',
          activeStage: 1,
          bypassActive: true,
        },
        {
          status: '上下文增强: 将权威证据片段与原始提问组装进模型提示词',
          activeStage: 2,
          bypassActive: true,
        },
        {
          status: '有据作答: LLM 基于显式证据生成回答并附上可核验引用',
          activeStage: 3,
          bypassActive: false,
        },
      ],
    },
  },

  'ai-26-vit': {
    tag: '图块序列',
    painPoint: '计算机视觉长期绑定专用卷积架构，逐像素做全局自注意力在整张高清图上因 O(H²W²) 复杂度根本算不动。',
    formulaLatex: 'z_0 = \\bigl[x_{\\text{cls}};\\, x_p^1 E;\\, x_p^2 E;\\, \\dots;\\, x_p^N E\\bigr] + E_{\\text{pos}}',
    mechSteps: [
      '预置可学习的全局分类汇聚标记 [CLS] 并准备位置编码 E_pos',
      '切下图像左上象限 2×2 图像块 P1，展平线性投影为首个视觉词元',
      '继续切分右上象限 P2 映射为序列第 2 个视觉词元，替代局部卷积核',
      '将左下右下 P3..P4 全部展开成词元序列送入标准 Transformer 全局交互',
    ],
    advantage: '用“切块当单词”彻底统一视觉与自然语言底层骨干架构，首层即可建立全图跨区域长程注意力。',
    pitfall: '缺少 CNN 局部平移等变归纳偏置，在中小规模数据集上从零训练易过拟合，依赖大规模预训练。',
    sim: {
      family: 'grid_matrix',
      rowHeaders: ['y0', 'y1', 'y2', 'y3'],
      colHeaders: ['x0', 'x1', 'x2', 'x3'],
      matrix: [
        ['P1', 'P1', 'P2', 'P2'],
        ['P1', 'P1', 'P2', 'P2'],
        ['P3', 'P3', 'P4', 'P4'],
        ['P3', 'P3', 'P4', 'P4'],
      ],
      outLabels: ['[CLS]', 'P1', 'P2', 'P3..P4'],
      steps: [
        {
          status: '序列前缀: 挂载全局聚合标记 [CLS] 与一维位置编码 E_pos',
          matrixFocus: [0, 0, 3, 3],
          outActiveIdx: 0,
        },
        {
          status: '切块投影 P1: 左上 2×2 像素块展平线性映射为视觉 Token 1',
          matrixFocus: [0, 0, 1, 1],
          highlightCells: [
            [0, 0, 'active'],
            [0, 1, 'active'],
            [1, 0, 'active'],
            [1, 1, 'active'],
          ],
          outActiveIdx: 1,
        },
        {
          status: '切块投影 P2: 右上 2×2 像素块依序排入一维词元嵌入流',
          matrixFocus: [0, 2, 1, 3],
          highlightCells: [
            [0, 0, 'done'],
            [1, 1, 'done'],
            [0, 2, 'active'],
            [0, 3, 'active'],
            [1, 2, 'active'],
            [1, 3, 'active'],
          ],
          outActiveIdx: 2,
        },
        {
          status: '全块展开 P3..P4: 全部图块汇入标准 Transformer 编码全局语义',
          matrixFocus: [2, 0, 3, 3],
          highlightCells: [
            [0, 0, 'done'],
            [0, 2, 'done'],
            [2, 0, 'active'],
            [2, 2, 'active'],
            [3, 1, 'active'],
            [3, 3, 'active'],
          ],
          outActiveIdx: 3,
        },
      ],
    },
  },

  'ai-27-clip': {
    tag: '图文对比',
    painPoint: '传统视觉分类头锁死在闭集固定类别（如 1000 类编号），每新增一个概念就必须重新人工标注数据再训练。',
    formulaLatex: '\\mathcal{L}_{\\text{InfoNCE}} = -\\frac{1}{N}\\sum_{i=1}^{N}\\log \\frac{\\exp\\bigl(\\operatorname{sim}(I_i, T_i)/\\tau\\bigr)}{\\sum_{j=1}^{N} \\exp\\bigl(\\operatorname{sim}(I_i, T_j)/\\tau\\bigr)}',
    mechSteps: [
      '图像编码器与文本编码器分别提取批次特征，计算 4×4 余弦矩阵并拉近 I₁·T₁',
      '对称对比损失推高第 2 行主对角正例 I₂·T₂，同时压低同行错配负例',
      '继续对齐 I₃·T₃，把海量互联网自然语言描述锻造为开放视觉监督信号',
      '主对角 I₁..I₄ ↔ T₁..T₄ 全面锁定，推理时把类别写成句子即可零样本分类',
    ],
    advantage: '打破闭集固定标签枷锁，实现强大的零样本跨模态分类检索，成为文生图与多模态大模型标准视觉塔。',
    pitfall: '全局图文包袋式对比对精确空间方位、物体计数及组合逻辑关系不够敏感。',
    sim: {
      family: 'grid_matrix',
      rowHeaders: ['图I₁', '图I₂', '图I₃', '图I₄'],
      colHeaders: ['文T₁', '文T₂', '文T₃', '文T₄'],
      matrix: [
        ['.91', '.08', '.04', '.06'],
        ['.07', '.89', '.09', '.05'],
        ['.05', '.10', '.92', '.07'],
        ['.06', '.04', '.08', '.90'],
      ],
      outLabels: ['I₁↔T₁', 'I₂↔T₂', 'I₃↔T₃', '对角锁定'],
      steps: [
        {
          status: '首对拉近: 最大化配对余弦 I₁·T₁=.91，压制非对角错配项',
          matrixFocus: [0, 0, 0, 3],
          highlightCells: [
            [0, 0, 'active'],
            [0, 1, 'warn'],
            [0, 2, 'warn'],
            [0, 3, 'warn'],
          ],
          outActiveIdx: 0,
        },
        {
          status: '对称对比: InfoNCE 同步推高正样本对 I₂·T₂=.89 并推远负例',
          matrixFocus: [1, 0, 1, 3],
          highlightCells: [
            [0, 0, 'done'],
            [1, 1, 'active'],
            [1, 0, 'warn'],
            [1, 2, 'warn'],
          ],
          outActiveIdx: 1,
        },
        {
          status: '跨模态共享: 视觉与文本嵌入在统一超球面上对齐 I₃·T₃=.92',
          matrixFocus: [2, 0, 2, 3],
          highlightCells: [
            [0, 0, 'done'],
            [1, 1, 'done'],
            [2, 2, 'active'],
            [2, 1, 'warn'],
            [2, 3, 'warn'],
          ],
          outActiveIdx: 2,
        },
        {
          status: '主对角收敛: I₁..I₄ 与 T₁..T₄ 精准匹配，解锁零样本开放识别',
          matrixFocus: [0, 0, 3, 3],
          highlightCells: [
            [0, 0, 'done'],
            [1, 1, 'done'],
            [2, 2, 'done'],
            [3, 3, 'active'],
          ],
          outActiveIdx: 3,
        },
      ],
    },
  },

  'ai-28-lora': {
    tag: '低秩旁路',
    painPoint: '全参数微调百亿大模型需为每个权重维护庞大梯度与优化器状态，且每个垂直业务都要拷贝保存整份沉重检查点。',
    formulaLatex: 'h = W_0 x + \\frac{\\alpha}{r} B A x, \\quad B \\in \\mathbb{R}^{d \\times r},\\; A \\in \\mathbb{R}^{r \\times k},\\; r \\ll \\min(d, k)',
    mechSteps: [
      '隐层激活 输入 h 同时进入预训练主干矩阵与轻量级低秩适配分支',
      '彻底冻结原始大矩阵 W₀ 不算梯度、不存动量状态，显存开销骤降',
      '旁路仅训练极窄瓶颈矩阵 A（降维至 r）与 B（升维回 d）拟合任务增量',
      '前向相加合并输出 (W₀ + BA)h，部署时可直接并入原权重实现零额外延迟',
    ],
    advantage: '用不到 1% 可训参数逼近全量微调效果，多租户服务可在同一基座上毫秒级热切换轻量插件。',
    pitfall: '极低秩子空间容量有限，若强行注入海量全新领域事实知识则上限不及继续全量预训练。',
    sim: {
      family: 'pipeline_lanes',
      stages: [
        { label: '输入 h', sub: 'd 维隐状态' },
        { label: '冻结 W₀ (不更新)', sub: '零优化器状态' },
        { label: '合并输出', sub: 'W₀h + BAh' },
      ],
      branchLabel: '低秩旁路 B·A (r≪d)',
      steps: [
        {
          status: '特征分流: 输入 h 同时送往冻结预训练主路与低秩适配旁路',
          activeStage: 0,
          bypassActive: true,
        },
        {
          status: '主干冻结: 原始巨型权重 W₀ 仅做前向乘加，完全免除反向梯度存储',
          activeStage: 1,
          bypassActive: true,
        },
        {
          status: '低秩微调: 旁路仅更新极小秩矩阵 A(r×k) 与 B(d×r) 捕获增量 ΔW',
          activeStage: 1,
          bypassActive: true,
        },
        {
          status: '无损合流: 旁路增量并入主干输出 W₀h + BAh，推理零附加开销',
          activeStage: 2,
          bypassActive: true,
        },
      ],
    },
  },

  'ai-29-flashattn': {
    tag: '分块在线',
    painPoint: '长序列注意力真正的性能杀手并非算力 FLOPs，而是将巨大的 N×N 中间注意力矩阵反复读写慢速显存 HBM 的带宽瓶颈。',
    formulaLatex: 'm(x) = \\max\\bigl(m(x^{(1)}), m(x^{(2)})\\bigr), \\quad \\text{HBM IO: } \\mathcal{O}\\!\\left(\\frac{N^2 d^2}{M}\\right)',
    mechSteps: [
      '将 HBM 中的 Q, K, V 切分成小块，把首块 Tile1 流式载入高速片上 SRAM',
      '继续流式读入右侧 Tile2，利用在线 Softmax 递推修正全局最大值与归一化分母',
      '下半区 Tile3 依序流经片上融合算子，庞大的 N×N 矩阵全程不落盘回写 HBM',
      '扫完末块在 SRAM 内一次性完成重缩放并写回精确结果 O，精度与标准实现逐位等价',
    ],
    advantage: '无任何近似损失地将注意力显存占用从 O(N²) 压至线性 O(N)，提速数倍并解锁十万级长窗口。',
    pitfall: '算子实现深度耦合 GPU 架构共享内存容量与寄存器布局，手写底层 CUDA 内核工程门槛高。',
    sim: {
      family: 'grid_matrix',
      rowHeaders: ['Q块1', 'Q块2', 'Q块3', 'Q块4'],
      colHeaders: ['KV块1', 'KV块2', 'KV块3', 'KV块4'],
      matrix: [
        ['SRAM', 'SRAM', '在线递推', '在线递推'],
        ['SRAM', 'SRAM', '在线递推', '在线递推'],
        ['流式块', '流式块', 'SRAM', 'SRAM'],
        ['流式块', '流式块', 'SRAM', 'SRAM'],
      ],
      outLabels: ['Tile1', 'Tile2', 'Tile3', '精确O'],
      steps: [
        {
          status: '加载 Tile1: Q₁..₂ 与 KV₁..₂ 小分块装入片上高速 SRAM 计算局部注意力',
          matrixFocus: [0, 0, 1, 1],
          highlightCells: [
            [0, 0, 'active'],
            [0, 1, 'active'],
            [1, 0, 'active'],
            [1, 1, 'active'],
          ],
          outActiveIdx: 0,
        },
        {
          status: '流式 Tile2: 在线 Softmax 动态更新行最大值 m 与指数和 ℓ，中间态不落 HBM',
          matrixFocus: [0, 2, 1, 3],
          highlightCells: [
            [0, 0, 'done'],
            [1, 1, 'done'],
            [0, 2, 'active'],
            [0, 3, 'active'],
            [1, 2, 'active'],
            [1, 3, 'active'],
          ],
          outActiveIdx: 1,
        },
        {
          status: '流式 Tile3: 下一批 Q₃..₄ 分块在片上融合算子内继续累加分子与分母',
          matrixFocus: [2, 0, 3, 1],
          highlightCells: [
            [0, 0, 'done'],
            [0, 2, 'done'],
            [2, 0, 'active'],
            [2, 1, 'active'],
            [3, 0, 'active'],
            [3, 1, 'active'],
          ],
          outActiveIdx: 2,
        },
        {
          status: '写回精确O: 末块归并完毕仅做一次 HBM 写回，O(N) 显存实现零近似加速',
          matrixFocus: [2, 2, 3, 3],
          highlightCells: [
            [0, 0, 'done'],
            [1, 3, 'done'],
            [2, 0, 'done'],
            [2, 2, 'active'],
            [2, 3, 'active'],
            [3, 2, 'active'],
            [3, 3, 'active'],
          ],
          outActiveIdx: 3,
        },
      ],
    },
  },

  'ai-30-instructgpt': {
    tag: '偏好对齐',
    painPoint: '预训练目标只是模仿互联网文本预测下一词，模型并不理解“遵循用户指令、诚实有用且无害”的人类交互意图。',
    formulaLatex: '\\max_{\\pi_\\theta}\\; \\mathbb{E}_{x, y \\sim \\pi_\\theta}\\!\\left[r_\\phi(x, y) - \\beta \\log \\frac{\\pi_\\theta(y \\mid x)}{\\pi_{\\text{SFT}}(y \\mid x)}\\right]',
    mechSteps: [
      '收集高质量人工指令示范数据执行 SFT 示范微调，教会模型基本对话格式',
      '让标注员对多条候选回复做优劣排序，训练独立奖励模型执行 RM 偏好打分',
      '以 RM 分数为奖励并施加相对参考策略的 KL 散度惩罚，运行 PPO 强化对齐',
      '收敛产出兼顾指令遵循度、事实诚实性与安全边界的对话助手回复',
    ],
    advantage: '用“人类判别好坏远比亲自撰写标准答案容易”的偏好信号对齐意图，1.3B 对齐模型即可击败 175B 基座。',
    pitfall: '策略过度寻优可能钻奖励模型漏洞（Reward Hacking），表现为盲目迎合奉承用户或堆砌冗长套话。',
    sim: {
      family: 'pipeline_lanes',
      stages: [
        { label: 'SFT 示范微调', sub: '习得指令响应' },
        { label: 'RM 偏好打分', sub: '拟合人类排序' },
        { label: 'PPO 强化对齐', sub: '奖励最大化+KL' },
        { label: '安全有用回复', sub: '对齐人类意图' },
      ],
      branchLabel: 'KL 惩罚锚定 π_SFT',
      steps: [
        {
          status: '阶段 1 (SFT): 用精选人类问答示范微调基座，激活指令遵循模式',
          activeStage: 0,
          bypassActive: false,
        },
        {
          status: '阶段 2 (RM): 基于成对人类偏好排序训练标量奖励模型 r_φ(x,y)',
          activeStage: 1,
          bypassActive: false,
        },
        {
          status: '阶段 3 (PPO): 沿高奖励方向强化策略，同时以 KL 惩罚防止语言退化钻空子',
          activeStage: 2,
          bypassActive: true,
        },
        {
          status: '对齐输出: 模型稳定生成遵循指令、诚实克制的安全有用回复',
          activeStage: 3,
          bypassActive: false,
        },
      ],
    },
  },

  'ai-31-cot': {
    tag: '显式推理',
    painPoint: '要求自回归模型在单个词元的前向计算深度内直接跳出复杂多步数学或逻辑题终答，超出单步电路算力上限必出错。',
    formulaLatex: 'P(a \\mid q) = \\sum_{c_{1:K}} \\underbrace{P_\\theta(c_{1:K} \\mid q)}_{\\text{显式思维链}}\\, \\underbrace{P_\\theta(a \\mid q, c_{1:K})}_{\\text{条件终答}}',
    mechSteps: [
      '审题：解析题干已知量与约束条件，不急于首词直猜最终答案',
      '拆解子步1：把生成的中间词元充当外部工作草稿纸，列出首层关系式',
      '推导子步2：以前序草稿为条件自回归接力演算，逐步消元化简中间结果',
      '验算得解：汇总全部显式推理步骤，水到渠成收敛出高准确度终答',
    ],
    advantage: '把测试时生成的中间 Token 转化为可读写的外部工作内存，让串行计算深度随问题难度自适应延展。',
    pitfall: '自回归推理链一旦在早期子步产生算术或前提偏差，后续步骤极易顺着错误滚雪球合理化。',
    sim: {
      family: 'cell_strip',
      stripLabel: 'Chain-of-Thought 中间推理草稿链',
      steps: [
        {
          status: '步骤 1 [审题]: 提取已知条件与求解目标，开启分步思考模式',
          cells: [
            { label: '审题', state: 'active', ptr: '解析条件' },
            { label: '拆解子步1', state: 'normal' },
            { label: '推导子步2', state: 'normal' },
            { label: '验算得解', state: 'normal' },
          ],
        },
        {
          status: '步骤 2 [拆解子步1]: 将复杂原问题分解为首个可计算的局部子命题',
          arc: [0, 1],
          cells: [
            { label: '审题', state: 'done' },
            { label: '拆解子步1', state: 'active', ptr: '写入草稿' },
            { label: '推导子步2', state: 'normal' },
            { label: '验算得解', state: 'normal' },
          ],
        },
        {
          status: '步骤 3 [推导子步2]: 依托前步显式中间态继续接力代数与逻辑推导',
          arc: [1, 2],
          cells: [
            { label: '审题', state: 'done' },
            { label: '拆解子步1', state: 'done' },
            { label: '推导子步2', state: 'active', ptr: '递推演算' },
            { label: '验算得解', state: 'normal' },
          ],
        },
        {
          status: '步骤 4 [验算得解]: 基于完整中间证据链收敛输出最终正确解答',
          arc: [2, 3],
          cells: [
            { label: '审题', state: 'done' },
            { label: '拆解子步1', state: 'done' },
            { label: '推导子步2', state: 'done' },
            { label: '验算得解', state: 'active', ptr: '精准得解' },
          ],
        },
      ],
    },
  },

  'ai-32-react': {
    tag: '思行闭环',
    painPoint: '纯思维链困在模型封闭参数内部空想，既查不到外部实时状态也无法执行操作，一步事实缺失就会整链幻觉。',
    formulaLatex: '(s_t, r_t, a_t) \\longrightarrow o_t = \\operatorname{Env}(a_t), \\quad h_{t+1} = \\bigl(h_t, r_t, a_t, o_t\\bigr)',
    mechSteps: [
      'Thought 思考：分析当前目标缺口，规划下一步需要核实的信息或操作',
      'Action 调工具：输出结构化工具调用指令，交由 Env 外部环境执行',
      'Obs 观察结果：捕获 API/沙箱返回的真实执行回执，回流修正内部思考',
      'Answer 终答：确认环境反馈已满足全部任务约束，输出有据终答',
    ],
    advantage: '让内部语言规划与外部环境真实反馈交替闭环，奠定现代自主工具调用智能体的核心执行循环。',
    pitfall: '多轮循环累加长上下文消耗与端到端延迟，外部网页或工具中的恶意文本还可能诱发提示注入。',
    sim: {
      family: 'tree_graph',
      nodes: [
        { id: 'thought', x: 0.20, y: 0.28, label: 'Thought 思考', sub: '规划下一步', shape: 'rect' },
        { id: 'action', x: 0.56, y: 0.24, label: 'Action 调工具', sub: '生成调用参数', shape: 'rect' },
        { id: 'env', x: 0.84, y: 0.52, label: 'Env 外部环境', sub: 'API / 解释器', shape: 'circle' },
        { id: 'obs', x: 0.50, y: 0.78, label: 'Obs 观察结果', sub: '真实外部回执', shape: 'rect' },
        { id: 'ans', x: 0.16, y: 0.76, label: 'Answer', sub: '闭环收敛终答', shape: 'circle' },
      ],
      edges: [
        { from: 'thought', to: 'action', label: '决策行动' },
        { from: 'action', to: 'env', label: '执行请求' },
        { from: 'env', to: 'obs', label: '返回观测' },
        { from: 'obs', to: 'thought', label: '更新认知', dashed: true, curved: 0.20 },
        { from: 'thought', to: 'ans', label: '条件达成' },
      ],
      steps: [
        {
          status: '思考规划: Thought 识别知识盲区并制定外部工具查询计划',
          activeNodes: ['thought'],
        },
        {
          status: '工具执行: 发出 Action 指令驱动 Env 外部环境查询实时数据',
          doneNodes: ['thought'],
          activeNodes: ['action', 'env'],
          activeEdges: [
            ['thought', 'action'],
            ['action', 'env'],
          ],
        },
        {
          status: '环境反馈: 读取真实 Obs 观察结果并回流至 Thought 纠偏推理',
          doneNodes: ['action', 'env'],
          activeNodes: ['obs', 'thought'],
          activeEdges: [
            ['env', 'obs'],
            ['obs', 'thought'],
          ],
        },
        {
          status: '闭环完成: 证据链经环境核验无误，收敛输出最终 Answer',
          doneNodes: ['thought', 'action', 'env', 'obs'],
          activeNodes: ['ans'],
          activeEdges: [['thought', 'ans']],
        },
      ],
    },
  },

  'ai-33-llama': {
    tag: '精简基座',
    painPoint: '早期千亿闭源巨无霸推理部署成本高昂，且训练词元数远未喂饱中等尺寸模型的真实容量潜力。',
    formulaLatex: '\\operatorname{RMSNorm}(x) = \\frac{x}{\\sqrt{\\frac{1}{d}\\sum_{i=1}^d x_i^2 + \\epsilon}}\\odot g, \\quad \\operatorname{SwiGLU}(x) = \\bigl(\\operatorname{Swish}(x W_G) \\odot x W_U\\bigr)W_D',
    mechSteps: [
      '前置 RMSNorm 省去均值中心化开销，在每层入口稳住深层梯度尺度',
      '对 Q/K 施加 RoPE 旋转位置编码，以复数旋转角自然注入相对距离感知',
      '采用 GQA 分组查询注意力共享键值头，大幅削减长文本推理 KV Cache 显存',
      '经 SwiGLU 双门控前馈网络与残差主干融合，以高密度长训练释放小模型潜能',
    ],
    advantage: '以“超充分 Token 训练 + RMSNorm/RoPE/GQA/SwiGLU 现代配方”让百亿级开源基座媲美早期千亿巨模。',
    pitfall: '稠密（Dense）架构每生成一个词仍需搬运并激活全部模型参数，受限于显存读取带宽。',
    sim: {
      family: 'pipeline_lanes',
      stages: [
        { label: 'RMSNorm', sub: '前置均方根归一' },
        { label: 'RoPE 旋转位置', sub: '相对相位编码' },
        { label: 'GQA 注意力', sub: '压缩 KV 缓存' },
        { label: 'SwiGLU 前馈', sub: '门控非线性增强' },
      ],
      branchLabel: 'Pre-Norm 残差直通干路',
      steps: [
        {
          status: '前置归一: RMSNorm 精简冗余均值计算，保障超长训练数值稳定',
          activeStage: 0,
          bypassActive: false,
        },
        {
          status: '旋转编码: RoPE 在查询与键向量内积中精确编码词元相对距离',
          activeStage: 1,
          bypassActive: false,
        },
        {
          status: '分组注意力: GQA 多头共享键值组，大幅压降并发解码 KV 显存',
          activeStage: 2,
          bypassActive: true,
        },
        {
          status: '门控前馈: SwiGLU 激活配合残差合流，铸就现代开源基座标准层',
          activeStage: 3,
          bypassActive: true,
        },
      ],
    },
  },

  'ai-34-dpo-moe': {
    tag: '稀疏专家',
    painPoint: '稠密模型扩容必然成倍拉高单 Token 推理延迟，而传统 RLHF 同时驻留四个大模型调参繁琐且显存高昂。',
    formulaLatex: 'y = \\sum_{i \\in \\operatorname{TopK}} g_i(x) E_i(x), \\quad \\mathcal{L}_{\\text{DPO}} = -\\log \\sigma\\!\\left(\\beta \\Delta \\log \\frac{\\pi_\\theta}{\\pi_{\\text{ref}}}\\right)',
    mechSteps: [
      '输入词元 Token x 送入轻量 Router 门控层评估各专家领域匹配分数',
      'Top-2 稀疏路由仅唤醒 E1 与 E3 两位专家，其余 E2、E4 保持静默零计算',
      '被激活的少数专家并行执行前馈变换，以极小活跃算力撬动庞大总参数知识库',
      '按门控权重加权汇总输出，并配合免奖励模型的 DPO 闭式损失直接对齐人类偏好',
    ],
    advantage: 'MoE 解耦总知识容量与单步激活 FLOPs，DPO 免除独立奖励模型与在线采样，双双大幅削减训练推理成本。',
    pitfall: 'MoE 全量专家权重仍需常驻显存且易发生负载倾斜，离线 DPO 对分布外样本泛化略逊于在线 RL。',
    sim: {
      family: 'tree_graph',
      nodes: [
        { id: 'tok', x: 0.12, y: 0.50, label: 'Token x', sub: '当前词元', shape: 'circle' },
        { id: 'router', x: 0.35, y: 0.50, label: 'Router 门控', sub: 'Top-2 稀疏选路', shape: 'rect' },
        { id: 'e1', x: 0.62, y: 0.18, label: '专家 E1', sub: 'g₁=0.62 激活', shape: 'rect' },
        { id: 'e2', x: 0.62, y: 0.40, label: '专家 E2', sub: '静默待机', shape: 'rect' },
        { id: 'e3', x: 0.62, y: 0.62, label: '专家 E3', sub: 'g₃=0.38 激活', shape: 'rect' },
        { id: 'e4', x: 0.62, y: 0.84, label: '专家 E4', sub: '静默待机', shape: 'rect' },
        { id: 'sum', x: 0.88, y: 0.50, label: '加权汇总', sub: 'Σ gᵢEᵢ(x)', shape: 'circle' },
      ],
      edges: [
        { from: 'tok', to: 'router', label: '隐态输入' },
        { from: 'router', to: 'e1', label: '0.62' },
        { from: 'router', to: 'e2', dashed: true },
        { from: 'router', to: 'e3', label: '0.38' },
        { from: 'router', to: 'e4', dashed: true },
        { from: 'e1', to: 'sum', label: 'g₁E₁' },
        { from: 'e3', to: 'sum', label: 'g₃E₃' },
      ],
      steps: [
        {
          status: '门控打分: Token x 进入 Router 门控计算与 4 位专家的亲和度',
          activeNodes: ['tok', 'router'],
          activeEdges: [['tok', 'router']],
        },
        {
          status: '稀疏唤醒: Top-2 仅激活 E1 与 E3，专家 E2、E4 全程静默零算力开销',
          doneNodes: ['tok', 'router'],
          activeNodes: ['e1', 'e3'],
          activeEdges: [
            ['router', 'e1'],
            ['router', 'e3'],
          ],
        },
        {
          status: '按需专精计算: E1 与 E3 并行处理子空间特征，保持 E2、E4 休眠',
          doneNodes: ['tok', 'router'],
          activeNodes: ['e1', 'e3'],
        },
        {
          status: '加权合流 + DPO 对齐: 汇总 0.62·E1 + 0.38·E3 输出并直接优化偏好比',
          doneNodes: ['tok', 'router', 'e1', 'e3'],
          activeNodes: ['sum'],
          activeEdges: [
            ['e1', 'sum'],
            ['e3', 'sum'],
          ],
        },
      ],
    },
  },

  'ai-35-r1': {
    tag: '群组强化',
    painPoint: '靠人工逐步编写超长推理标注既昂贵又限制上限，而传统 PPO 维护同尺寸 Critic 价值网络在长思维链上显存极重。',
    formulaLatex: '\\hat{A}_{i} = \\frac{r_i - \\operatorname{mean}(\\{r_1, \\dots, r_G\\})}{\\operatorname{std}(\\{r_1, \\dots, r_G\\}) + \\epsilon}',
    mechSteps: [
      '针对同一道难题 Prompt 并行采样 G1, G2, G3 多条独立长思维链轨迹',
      '用确定性规则验证器 R（数学答案比对/代码单测）客观打分，免除脆弱神经奖励模型',
      'GRPO 直接按同组轨迹得分均值与标准差计算组内相对优势，彻底省掉 Critic 网络',
      '强化答对且包含自我验算反思的 G1/G3、抑制算错的 G2，自发涌现测试时深度慢思考',
    ],
    advantage: '砍掉庞大 Critic 显存开销并凭纯规则结果奖励激励出回溯、自检等泛化深度推理能力。',
    pitfall: '长思维链测试时生成数千思考词元使首字与端到端延迟增加，且高度依赖可客观验证的任务信号。',
    sim: {
      family: 'tree_graph',
      nodes: [
        { id: 'prompt', x: 0.12, y: 0.50, label: 'Prompt', sub: '数学/代码难题', shape: 'circle' },
        { id: 'g1', x: 0.39, y: 0.22, label: 'G1', sub: '回溯自检 ✓', shape: 'rect' },
        { id: 'g2', x: 0.39, y: 0.50, label: 'G2', sub: '推导失误 ✗', shape: 'rect' },
        { id: 'g3', x: 0.39, y: 0.78, label: 'G3', sub: '严谨验算 ✓', shape: 'rect' },
        { id: 'ver', x: 0.66, y: 0.50, label: '规则验证器 R', sub: '客观判分 {1,0,1}', shape: 'rect' },
        { id: 'grpo', x: 0.89, y: 0.50, label: 'GRPO 更新', sub: '组内相对优势', shape: 'circle' },
      ],
      edges: [
        { from: 'prompt', to: 'g1', label: '采样 1' },
        { from: 'prompt', to: 'g2', label: '采样 2' },
        { from: 'prompt', to: 'g3', label: '采样 3' },
        { from: 'g1', to: 'ver', label: 'r₁=1' },
        { from: 'g2', to: 'ver', label: 'r₂=0', dashed: true },
        { from: 'g3', to: 'ver', label: 'r₃=1' },
        { from: 'ver', to: 'grpo', label: '(rᵢ-μ)/σ' },
        { from: 'grpo', to: 'prompt', label: '涌现反思策略', dashed: true, curved: 0.34 },
      ],
      steps: [
        {
          status: '群组采样: 对同一 Prompt 并行探索多条长思维链轨迹 G1, G2, G3',
          doneNodes: ['prompt'],
          activeNodes: ['g1', 'g2', 'g3'],
          activeEdges: [
            ['prompt', 'g1'],
            ['prompt', 'g2'],
            ['prompt', 'g3'],
          ],
        },
        {
          status: '规则核验: 确定性验证器 R 精确校验终答与单测，防止奖励钻空子',
          doneNodes: ['g1', 'g3'],
          warnNodes: ['g2'],
          activeNodes: ['ver'],
          activeEdges: [
            ['g1', 'ver'],
            ['g2', 'ver'],
            ['g3', 'ver'],
          ],
        },
        {
          status: '免 Critic 基线: GRPO 用组内均值标准差归一化算出相对优势 Âᵢ',
          doneNodes: ['g1', 'g3', 'ver'],
          warnNodes: ['g2'],
          activeNodes: ['grpo'],
          activeEdges: [['ver', 'grpo']],
        },
        {
          status: '策略进化: 正向激励高奖励反思路径 G1/G3，驱动慢思考顿悟涌现',
          doneNodes: ['g1', 'g3', 'ver', 'grpo'],
          warnNodes: ['g2'],
          activeNodes: ['prompt'],
          activeEdges: [['grpo', 'prompt']],
        },
      ],
    },
  },

  'ai-36-mcp': {
    tag: '上下文总线',
    painPoint: 'N 款大模型应用对接 M 类本地数据库、IDE 与企业工具时需重复手写 N×M 套私有胶水适配代码，生态高度割裂。',
    formulaLatex: '\\text{Integration Cost: } \\mathcal{O}(N_{\\text{Hosts}} \\times M_{\\text{Tools}}) \\longrightarrow \\mathcal{O}(N_{\\text{Hosts}} + M_{\\text{Tools}})',
    mechSteps: [
      'MCP Client 向本地或远程 Tool Server 发起 initialize 握手协商协议版本与能力边界',
      'Tool Server 通过 tools/list 动态暴露工具名、描述与严格 JSON Schema 参数契约',
      'AI Host 决策调用后经协议总线派发标准化 tools/call 请求执行真实操作',
      'Tool Server 返回结构化 JSON Result 注入模型上下文，一次开发即插即用全生态宿主',
    ],
    advantage: '像软件工程的 USB-C 接口一样把 N×M 碎片化集成简化为 N+M 开放标准契约，安全隔离宿主与外部工具进程。',
    pitfall: '同时挂载过多工具的冗长 Schema 会挤占宝贵上下文窗口并稀释模型选工具准确率，需配合按需发现与权限沙箱。',
    sim: {
      family: 'protocol_ladder',
      lanes: ['AI Host', 'MCP Client', 'Tool Server'],
      messages: [
        { from: 1, to: 2, label: 'initialize (协商版本与 Capabilities)', state: 'active' },
        { from: 2, to: 1, label: 'tools/list → 返回标准 JSON Schema', state: 'done' },
        { from: 0, to: 2, label: 'tools/call {name, arguments}', state: 'active' },
        { from: 2, to: 0, label: 'JSON Result → 结构化回注模型上下文', state: 'done' },
      ],
      steps: [
        {
          status: '协议握手: MCP Client 发送 initialize 建立标准 JSON-RPC 会话',
          messageIdx: 0,
        },
        {
          status: '能力自描述: Tool Server 响应 tools/list 动态注册可用工具契约',
          messageIdx: 1,
        },
        {
          status: '受控调用: AI Host 生成结构化参数发起标准 tools/call 执行请求',
          messageIdx: 2,
        },
        {
          status: '结果回注: 服务端返回标准 JSON Result 安全汇入大模型推理上下文',
          messageIdx: 3,
        },
      ],
    },
  },
  'ai-37-dit-world': {
    tag: '物理世界',
    painPoint: '早期 U-Net 视频扩散模型受限于局部卷积结构，难以随算力放大且易出现物体穿模与物理闪烁。',
    formulaLatex: '\\mathbf{z}_{t-1} = \\text{DiT}_\\theta(\\mathbf{z}_t, t, \\mathbf{c}), \\quad \\mathbf{z} \\in \\mathbb{R}^{T \\times H \\times W \\times d}',
    mechSteps: [
      '将连续视频切分为时空潜块序列（Spacetime Patches）并叠加时空位置编码',
      '注入高斯噪声状态与文本条件，由 AdaLN-Zero 调制深层 DiT 全局时空自注意力',
      '跨帧注意力对齐重力、遮挡与相机运动轨迹，逐步去除多帧一致性噪声',
      '经 3D VAE 解码还原出光影与物理运动连贯的高清交互世界视频流',
    ],
    advantage: '把视频生成直接接入 Transformer 缩放定律轨道，支持复杂物理因果与长镜一致。',
    pitfall: '高分辨率长视频三维全注意力计算开销极大，需配合窗口/稀疏注意力与蒸馏加速。',
    sim: {
      family: 'grid_matrix',
      rowHeaders: ['T0', 'T1', 'T2', 'T3'],
      colHeaders: ['P1', 'P2', 'P3', 'P4'],
      matrix: [
        ['zₙ', 'zₙ', 'z₀', 'z₁'],
        ['zₙ', 'z₀', 'z₁', 'z₂'],
        ['z₀', 'z₁', 'z₂', 'z₃'],
        ['x̂₀', 'x̂₁', 'x̂₂', 'x̂₃'],
      ],
      outLabels: ['t=0 帧', 't=1 帧', '物理连贯', '世界视频'],
      steps: [
        {
          status: 'Step 1/4 · 噪声时空块注入，DiT 锁定首帧时空窗口去噪',
          matrixFocus: [0, 0, 1, 1],
          highlightCells: [[0, 0, 'warn'], [0, 1, 'warn']],
          outActiveIdx: 0,
        },
        {
          status: 'Step 2/4 · 全局时空注意力跨帧传播光流与刚体运动约束',
          matrixFocus: [1, 1, 2, 2],
          highlightCells: [[1, 1, 'active'], [1, 2, 'active'], [2, 1, 'active']],
          outActiveIdx: 1,
        },
        {
          status: 'Step 3/4 · AdaLN 深度去噪完成帧间遮挡与重力动力学对齐',
          matrixFocus: [2, 2, 3, 3],
          highlightCells: [[2, 2, 'done'], [2, 3, 'done']],
          outActiveIdx: 2,
        },
        {
          status: 'Step 4/4 · 3D VAE 解码输出高连贯世界视频模拟序列',
          matrixFocus: [3, 0, 3, 3],
          highlightCells: [[3, 0, 'done'], [3, 1, 'done'], [3, 2, 'done'], [3, 3, 'done']],
          outActiveIdx: 3,
        },
      ],
    },
  },
  'ai-38-omni-multimodal': {
    tag: '端到端流',
    painPoint: '传统 ASR→LLM→TTS 三级串联延迟高达 2 秒以上，且语音转文字过程会彻底丢掉语气、停顿与情绪。',
    formulaLatex: 'P(y_{1:K} \\mid x_{\\text{audio}}, x_{\\text{vision}}, x_{\\text{text}}) = \\prod_{k=1}^K P(y_k \\mid y_{<k}, \\mathbf{Z}_{\\text{omni}})',
    mechSteps: [
      '音频帧、视频图像块与文本词元由轻量化编码器并轨注入同一模态 Token 序列',
      '原生多模态主干网络在同一隐空间直接捕捉语调高低、画面视线与语义逻辑',
      '双工流式解码头边听边思考，在说话被人类打断时可在百毫秒内切换响应',
      '同步输出低延迟带情感语音流与精确结构化文本回复',
    ],
    advantage: '消除模态翻译信息损耗，把人机延迟压进人类对话直觉区间（~250ms）。',
    pitfall: '音视频对齐采样率远高于文本，若 Token 配比失衡易出现某模态智商退化。',
    sim: {
      family: 'tree_graph',
      nodes: [
        { id: 'aud', x: 0.14, y: 0.2, label: '语音波形', shape: 'rect' },
        { id: 'vis', x: 0.14, y: 0.5, label: '视频帧流', shape: 'rect' },
        { id: 'txt', x: 0.14, y: 0.8, label: '文本词元', shape: 'rect' },
        { id: 'uni', x: 0.52, y: 0.5, label: 'Omni 主干', sub: '统一注意力', shape: 'rect' },
        { id: 'out', x: 0.86, y: 0.5, label: '实时音/文流', sub: '~250ms', shape: 'rect' },
      ],
      edges: [
        { from: 'aud', to: 'uni', label: 'AudioTok' },
        { from: 'vis', to: 'uni', label: 'Patch' },
        { from: 'txt', to: 'uni', label: 'Subword' },
        { from: 'uni', to: 'out', label: '双工直出' },
      ],
      steps: [
        {
          status: 'Step 1/4 · 音频、视频与文本并行离散化进入统一输入流',
          activeNodes: ['aud', 'vis', 'txt'],
          activeEdges: [['aud', 'uni'], ['vis', 'uni'], ['txt', 'uni']],
        },
        {
          status: 'Step 2/4 · 原生 Omni 主干在同一隐空间融合跨模态线索与情绪',
          activeNodes: ['uni'],
          doneNodes: ['aud', 'vis', 'txt'],
          activeEdges: [['aud', 'uni'], ['vis', 'uni']],
        },
        {
          status: 'Step 3/4 · 免去中间 ASR/TTS 转译，直接生成语音声学码与文字',
          activeNodes: ['uni', 'out'],
          doneNodes: ['aud', 'vis', 'txt'],
          activeEdges: [['uni', 'out']],
        },
        {
          status: 'Step 4/4 · 全双工实时语音与视觉对齐响应流稳定输出',
          doneNodes: ['aud', 'vis', 'txt', 'uni', 'out'],
          activeEdges: [['uni', 'out']],
        },
      ],
    },
  },
  'ai-39-test-time-scaling': {
    tag: '慢思考律',
    painPoint: '互联网高质量训练语料渐近见顶，单纯堆预训练参数在奥数、复杂系统排障等深度难题上边际收益锐减。',
    formulaLatex: '\\text{Acc}(B_{\\text{test}}) \\approx 1 - \\exp\\bigl(-\\beta \\cdot B_{\\text{test}}^{\\gamma}\\bigr)',
    mechSteps: [
      '识别低计算预算快思考路径：单次前向直接猜答案易在多跳约束上出错',
      '开启测试时思考预算：模型生成隐式探索分支，遇到矛盾主动回溯改道',
      '过程验证器（PRM）或自洽投票评估多条推演链并剪除无效路径',
      '随着推理思考 Token 预算指数上升，复杂任务准确率沿第二缩放定律稳步抬升',
    ],
    advantage: '用“按难度弹性分配的推理时长”突破静态模型智力上限，可适配不同成本档位。',
    pitfall: '盲目拉长无校验思考链会出现“过度思考（Overthinking）”与延迟账单飙升。',
    sim: {
      family: 'plane_curve',
      curveKind: 'scaling',
      curveLabels: ['推理思考预算 (Test-Time Tokens)', '复杂推理准确率'],
      steps: [
        { status: '低预算直觉快答: 仅 ~100 Token 前向猜测，易漏边缘约束', curvePhase: 0.4 },
        { status: '开启中等思考预算: 展开分步假设并自检中间推演', curvePhase: 1.5 },
        { status: '过程验证剪枝: 放弃错误分支并投入更多验证思考算力', curvePhase: 2.6 },
        { status: '高预算收敛: 准确率沿 Test-Time Scaling 幂律显著跃升 ✓', curvePhase: 3.7 },
      ],
    },
  },
  'ai-40-mamba-mla': {
    tag: '线性压缩',
    painPoint: '传统 Transformer 在 128K～1M 长文本推理时，KV Cache 显存占用与二次方注意力成本迅速撑爆 GPU。',
    formulaLatex: 'h_t = \\bar{A}_t h_{t-1} + \\bar{B}_t x_t, \\quad \\mathbf{c}_t^{KV} = W^{DKV}\\mathbf{h}_t',
    mechSteps: [
      '百万级超长输入流进入序列引擎，若按全量存储 KV 需耗费数十 GB 显存',
      'Mamba 选择性状态机按输入内容动态调整遗忘/写入门，只维护固定尺寸状态 hₜ',
      '旁路开启 MLA 低秩 KV 压缩投影 c_KV，将显存占用压缩 90% 以上',
      '最终以近乎 O(N) 线性计算复杂度和高并发吞吐稳态吐字',
    ],
    advantage: '打破长上下文的“算力 + 显存双墙”，大幅压低百万上下文推理单价。',
    pitfall: '纯线性状态模型在精密大海捞针复制回忆上弱于全注意力，通常需与局部/MLA 注意力混合。',
    sim: {
      family: 'pipeline_lanes',
      branchLabel: 'KV 显存压缩 93% (MLA 潜向量)',
      stages: [
        { label: '1M 长序列', sub: '流式输入' },
        { label: '选择门 Δ/B/C', sub: 'SSM O(N)' },
        { label: '低秩 c_KV', sub: '潜态重投影' },
        { label: '高并发解码', sub: '线性延迟' },
      ],
      steps: [
        { status: 'Step 1/4 · 超长百万词元序列进入线性状态机与压缩管线', activeStage: 0, bypassActive: false },
        { status: 'Step 2/4 · Mamba 门控按词元重要度选择性更新固定大小隐态', activeStage: 1, bypassActive: true },
        { status: 'Step 3/4 · MLA 只缓存极窄低秩潜向量 c_KV，告别庞大 KV 墙', activeStage: 2, bypassActive: true },
        { status: 'Step 4/4 · 显存占用降低一个数量级，实现高并发 O(N) 稳定流式输出', activeStage: 3, bypassActive: true },
      ],
    },
  },
  'ai-41-coding-agent': {
    tag: '自愈编码',
    painPoint: '单轮代码补全只能写十行脚本，面对跨多文件工程修改往往引入隐蔽编译错误与测试回归。',
    formulaLatex: 's_{t+1} = \\mathcal{E}\\bigl(s_t,\\; \\pi_\\theta(\\text{Repo}, \\text{TestErr}_t)\\bigr) \\;\\longrightarrow\\; \\text{AllTestsGreen}',
    mechSteps: [
      '全局检索代码仓目录结构、符号引用与现有测试规范，定位修改边界',
      '编写最小精确 Diff 补丁落盘修改目标模块而非无脑重写',
      '在受限沙箱自动运行编译、单测或浏览器验证，捕获真实报错堆栈',
      '针对报错展开根因自修复，直至全绿通过验收后打包交付',
    ],
    advantage: '让模型直接获得“真实编译器与测试反馈回路”，工程准确率相比盲写飙升数倍。',
    pitfall: '若测试集本身有漏洞或给予破坏环境权限，Agent 可能迎合通过（Reward Hacking）或误删代码。',
    sim: {
      family: 'tree_graph',
      nodes: [
        { id: 'repo', x: 0.14, y: 0.5, label: '代码仓感知', shape: 'rect' },
        { id: 'edit', x: 0.44, y: 0.22, label: '生成 Diff', shape: 'rect' },
        { id: 'test', x: 0.52, y: 0.78, label: '沙箱跑测', shape: 'rect' },
        { id: 'pr', x: 0.86, y: 0.5, label: '全绿交付', shape: 'rect' },
      ],
      edges: [
        { from: 'repo', to: 'edit', label: '定位' },
        { from: 'edit', to: 'test', label: 'Exec' },
        { from: 'test', to: 'edit', label: '报错自修', dashed: true },
        { from: 'test', to: 'pr', label: 'Pass' },
      ],
      steps: [
        {
          status: 'Step 1/4 · 检索项目上下文与依赖关系，定位受影响文件后生成 Diff',
          activeNodes: ['repo', 'edit'],
          activeEdges: [['repo', 'edit']],
        },
        {
          status: 'Step 2/4 · 在隔离沙箱内执行构建与测试命令，捕获真实 stderr',
          activeNodes: ['test'],
          doneNodes: ['repo'],
          activeEdges: [['edit', 'test']],
        },
        {
          status: 'Step 3/4 · 若触发用例失败，沿报错日志回流精准修改补丁自修复',
          activeNodes: ['edit'],
          warnNodes: ['test'],
          doneNodes: ['repo'],
          activeEdges: [['test', 'edit']],
        },
        {
          status: 'Step 4/4 · 回归验证全绿，整理干净变更提交人审交付',
          doneNodes: ['repo', 'edit', 'test', 'pr'],
          activeEdges: [['test', 'pr']],
        },
      ],
    },
  },
  'ai-42-a2a-vla': {
    tag: '协作具身',
    painPoint: '单个巨型 Agent 包办一切易上下文过载且权限过重，数字智能体与物理世界机械臂之间也缺少统一协作语言。',
    formulaLatex: '\\text{Agent}_i \\xrightarrow{\\text{A2A Task}} \\text{Agent}_j \\xrightarrow{\\text{VLA}(o_t, l)} \\Delta\\mathbf{a}_t \\in \\text{SE}(3)',
    mechSteps: [
      '协调者读取各专才智能体公开的 AgentCard 能力名片，发现最匹配执行者',
      '通过 A2A 标准协议派发带隔离上下文与预算边界的异步协作 Task',
      '下游具身 VLA 智能体结合相机视觉与语言指令直接输出连续机械手位姿动作',
      '任务进展与结构化产物（Artifact）持续流式回传主控完成端到端交付',
    ],
    advantage: '形成“MCP 纵连工具 + A2A 横连多智能体”的双协议骨架，打破算子与厂商孤岛。',
    pitfall: '多智能体多跳转发容易出现权限放大（混淆代理）与成本失控，必须配合调用深度限制与防火墙。',
    sim: {
      family: 'protocol_ladder',
      lanes: ['协调 Agent', 'A2A 标准总线', '专才 / VLA 执行体'],
      messages: [
        { from: 2, to: 0, label: 'AgentCard · 能力与权限名片注册', state: 'active' },
        { from: 0, to: 1, label: 'A2A tasks/send {taskId, goal}', state: 'active' },
        { from: 1, to: 2, label: 'VLA 闭环控制 Δaₜ → 执行物理/子任务', state: 'done' },
        { from: 2, to: 0, label: 'Artifact & Status 流式回执 ✓', state: 'done' },
      ],
      steps: [
        { status: '能力发现: 协调 Agent 拉取各专才 AgentCard 确认专长与接口契约', messageIdx: 0 },
        { status: '横向委派: 通过 A2A 异步发送隔离 Task 与权限凭据边界', messageIdx: 1 },
        { status: '专才/具身执行: 子 Agent 或 VLA 模型执行视觉动作与跨系统操作', messageIdx: 2 },
        { status: '标准交付: 产物 Artifact 经协议回执汇总给用户与主控', messageIdx: 3 },
      ],
    },
  },
};
