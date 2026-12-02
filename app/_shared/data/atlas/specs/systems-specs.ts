import type { AtlasMilestoneSpec } from '../types';

export const SYSTEMS_MILESTONE_SPECS: Record<string, AtlasMilestoneSpec> = {
  'sys-01-turing-machine': {
    tag: '可计算边界',
    painPoint:
      '1930 年代前缺乏“机械可计算过程”的严格数学定义，学界无法判定哪些数学命题存在通用算法解、哪些本质不可判定。',
    formulaLatex:
      '\\delta(q_i, s) = (q_j, s\', D), \\quad D \\in \\{\\text{L}, \\text{R}, \\text{H}\\}',
    mechSteps: [
      '读写头停在纸带格 [1]，控制状态机处于 q₁ 并读入当前格符号 1',
      '查状态转移表执行 δ(q₁, 1) → (q₂, 0, R)，原地将比特 1 翻转为 0',
      '读写头右移一格到达 [2] 切换至状态 q₂，继续扫描纸带符号 1',
      '读写头右移至 [3] 读入 0，命中终止规则进入 q_halt 停机并输出纸带结果',
    ],
    advantage:
      '仅凭无限一维纸带、有限符号集与状态转移表，即可等价模拟一切现代通用计算机的可计算逻辑（邱奇-图灵论题）。',
    pitfall:
      '图灵完备只刻画“能否算出”而不保证多项式时间效率，且停机问题严格证明不存在预判任意程序是否死循环的通用判定器。',
    sim: {
      family: 'cell_strip',
      stripLabel: '无限纸带 Tape · 状态机 δ(q, s)',
      steps: [
        {
          status: 'Step 1 · 状态 q₁ 定位纸带格 [1] 读取符号 1',
          cells: [
            { label: '0', state: 'normal' },
            { label: '1', state: 'active', ptr: '▲q₁' },
            { label: '1', state: 'normal' },
            { label: '0', state: 'normal' },
            { label: '1', state: 'normal' },
            { label: '0', state: 'normal' },
          ],
        },
        {
          status: 'Step 2 · 执行转移规则翻转当前比特 1 → 0',
          cells: [
            { label: '0', state: 'normal' },
            { label: '0', state: 'swap', ptr: '▲q₁→q₂' },
            { label: '1', state: 'normal' },
            { label: '0', state: 'normal' },
            { label: '1', state: 'normal' },
            { label: '0', state: 'normal' },
          ],
        },
        {
          status: 'Step 3 · 读写头右移至 [2]，状态 q₂ 扫描符号 1',
          arc: [1, 2],
          cells: [
            { label: '0', state: 'normal' },
            { label: '0', state: 'done' },
            { label: '1', state: 'active', ptr: '▲q₂' },
            { label: '0', state: 'normal' },
            { label: '1', state: 'normal' },
            { label: '0', state: 'normal' },
          ],
        },
        {
          status: 'Step 4 · 右移至 [3] 读 0 触发终止转移，进入 q_halt 停机',
          arc: [2, 3],
          cells: [
            { label: '0', state: 'done' },
            { label: '0', state: 'done' },
            { label: '1', state: 'done' },
            { label: '0', state: 'done', ptr: '▲q_halt' },
            { label: '1', state: 'normal' },
            { label: '0', state: 'normal' },
          ],
        },
      ],
    },
  },

  'sys-02-von-neumann': {
    tag: '存储程序',
    painPoint:
      'ENIAC 等早期计算机靠人工插拔数千根物理电缆硬连线编程，切换一道计算任务往往需要停机重连数天。',
    formulaLatex:
      '\\text{IR} \\leftarrow \\text{Mem}[\\text{PC}], \\quad \\text{PC} \\leftarrow \\text{PC} + \\Delta, \\quad R_d \\leftarrow \\text{ALU}(R_s, R_t)',
    mechSteps: [
      '取指（Fetch）：控制器 CU 按程序计数器 PC 地址从统一主存读取二进制指令字',
      '译码取数（Decode）：CU 解析操作码，同时从同一块主存加载源操作数送往寄存器',
      '执行（Execute）：运算器 ALU 在 CU 控制信号驱动下完成算术与逻辑计算',
      '写回输出（Writeback / I/O）：运算结果回写主存数据区或经系统总线输出至 I/O 设备',
    ],
    advantage:
      '将指令与数据以无差别的二进制字存入同一线性编址内存，使编译器生成程序与操作系统动态加载成为现实。',
    pitfall:
      '取指与读写数据共享同一条主存总线带宽，处理器算力增速远超DRAM延迟演进后形成了著名的“冯·诺依曼存储墙”。',
    sim: {
      family: 'tree_graph',
      nodes: [
        { id: 'mem', x: 0.2, y: 0.36, label: '内存指令+数据', sub: 'Unified RAM', shape: 'rect' },
        { id: 'cu', x: 0.54, y: 0.24, label: '控制器 CU', sub: 'PC / IR 译码', shape: 'rect' },
        { id: 'alu', x: 0.54, y: 0.74, label: '运算器 ALU', sub: '寄存器 + 算术', shape: 'rect' },
        { id: 'io', x: 0.85, y: 0.52, label: 'I/O 设备', sub: '外设输入输出', shape: 'rect' },
      ],
      edges: [
        { from: 'cu', to: 'mem', label: 'PC 寻址', curved: -0.16, dashed: true },
        { from: 'mem', to: 'cu', label: '取指 IR', curved: -0.16 },
        { from: 'mem', to: 'alu', label: '读取数据' },
        { from: 'cu', to: 'alu', label: '控制信号' },
        { from: 'alu', to: 'mem', label: '结果写回', curved: 0.18, dashed: true },
        { from: 'alu', to: 'io', label: '驱动外设' },
      ],
      steps: [
        {
          status: 'Fetch · 控制器 CU 按 PC 寻址统一主存，取回当前指令',
          activeNodes: ['cu', 'mem'],
          activeEdges: [
            ['cu', 'mem'],
            ['mem', 'cu'],
          ],
        },
        {
          status: 'Decode · CU 译码操作码，主存向 ALU 输送源操作数',
          doneNodes: ['mem'],
          activeNodes: ['cu', 'alu'],
          activeEdges: [
            ['cu', 'alu'],
            ['mem', 'alu'],
          ],
        },
        {
          status: 'Execute · 运算器 ALU 在控制信号驱动下执行算术逻辑运算',
          doneNodes: ['cu'],
          activeNodes: ['alu'],
          activeEdges: [['cu', 'alu']],
        },
        {
          status: 'Writeback · 运算结果回写主存并驱动 I/O 设备输出',
          doneNodes: ['cu', 'alu'],
          activeNodes: ['mem', 'io'],
          activeEdges: [
            ['alu', 'mem'],
            ['alu', 'io'],
          ],
        },
      ],
    },
  },

  'sys-03-shannon': {
    tag: '香农极限',
    painPoint:
      '早期通信工程普遍认为物理信道一旦混入热噪声就必然产生误码，只能靠盲目提高发射功率或低效重复发送换取可靠性。',
    formulaLatex:
      'H(X) = -\\sum_{i} p_i \\log_2 p_i, \\quad C = B \\log_2\\!\\left(1 + \\frac{S}{N}\\right)',
    mechSteps: [
      '信源熵度量：当二元符号偏置分布（p=0.15）时不确定度较低，存在大量可无损压缩冗余',
      '最大信息熵峰值：当符号等概分布（p=0.50）时 H(p)=1 bit，单符号承载最大信息量',
      '有噪信道建模：依据物理带宽 B 与信噪比 S/N 计算理论最大无差错传输容量上界 C',
      '信道编码逼近极限：只要实际码率 R < C，通过纠错编码即可将误码率压低至任意接近零',
    ],
    advantage:
      '用“比特”统一量化一切信息的统计不确定性，同时划定了无损数据压缩的理论下界与有噪信道可靠通信的速率天花板。',
    pitfall:
      '香农有噪信道编码定理仅做存在性证明而未给出低复杂度译码构造，工程界历经数十年才凭 Turbo、LDPC 与 Polar 码逼近极限。',
    sim: {
      family: 'plane_curve',
      curveKind: 'entropy',
      curveLabels: ['分布概率 p / 信噪比 SNR', '信息熵 H(p) · 信道容量 C'],
      steps: [
        {
          status: '信源偏置区 · p = 0.15 低熵态，可通过霍夫曼/算术编码无损压缩',
          curvePhase: 0,
          cursor: [0.18, 0.42],
        },
        {
          status: '最大熵极值 · p = 0.50 对称等概分布达到 1.0 bit 峰值',
          curvePhase: 1,
          cursor: [0.5, 0.82],
        },
        {
          status: '信道容量评估 · 结合带宽 B 与信噪比 S/N 测定容量边界 C',
          curvePhase: 2,
          cursor: [0.68, 0.72],
        },
        {
          status: '纠错编码收敛 · 码率 R < C 注入校验冗余，有噪信道趋近零误码',
          curvePhase: 3,
          cursor: [0.85, 0.86],
        },
      ],
    },
  },

  'sys-04-transistor': {
    tag: '固态开关',
    painPoint:
      '真空电子管体积庞大、灯丝高达数百摄氏度且平均每隔数小时就会烧断一根，无法支撑大规模集成逻辑电路。',
    formulaLatex:
      'I_D = \\frac{1}{2}\\mu_n C_{\\text{ox}}\\frac{W}{L}(V_{GS} - V_{\\text{th}})^2, \\quad P_{\\text{dyn}} = \\alpha C V_{DD}^2 f',
    mechSteps: [
      '栅极电压偏置：向绝缘栅极施加电压 Vg 跨过开启阈值 V_th，在氧化层下方建立垂直电场',
      '反型导电沟道：垂直电场吸引载流子在硅衬底表面聚集，打通连接源极与漏极的反型导电沟道',
      '源漏导通切换：电子高速穿过纳米沟道形成漏极电流，完成纳秒级无机械磨损的 0→1 状态翻转',
      'CMOS 逻辑门合成：PMOS 上拉网与 NMOS 下拉网互补配对，零静态功耗构建与非门/或非门与寄存器',
    ],
    advantage:
      '纯固态半导体无灯丝发热与机械触点损耗，配合光刻微缩工艺在指甲盖大小硅片上集成上千亿颗高速逻辑开关。',
    pitfall:
      '制程微缩至纳米极限后量子隧穿漏电剧增，且动态功耗与电压平方及频率成正比（功耗墙），终结了单核主频无上限暴涨时代。',
    sim: {
      family: 'pipeline_lanes',
      stages: [
        { label: '栅极电压 Vg', sub: 'V_GS > V_th' },
        { label: '反型导电沟道', sub: '硅表面载流子层' },
        { label: '源漏导通 0→1', sub: '纳秒固态开关' },
        { label: 'CMOS 逻辑门', sub: '互补零静态功耗' },
      ],
      steps: [
        {
          status: '栅极加压 · 施加栅极电压 Vg 跨越半导体开启阈值 V_th',
          activeStage: 0,
        },
        {
          status: '沟道成型 · 电场感应出电子反型导电沟道连接源极与漏极',
          activeStage: 1,
        },
        {
          status: '高速导通 · 源漏极导通完成 0 → 1 数字电平快速翻转',
          activeStage: 2,
        },
        {
          status: '逻辑门级联 · 互补 CMOS 结构合成通用布尔逻辑门电路',
          activeStage: 3,
        },
      ],
    },
  },

  'sys-05-pipeline': {
    tag: '重叠流水',
    painPoint:
      '串行多周期 CPU 必须等当前指令走完取指、译码、执行、写回全流程才启动下一条，四分之三的硬件单元时刻处于闲置等待。',
    formulaLatex:
      '\\text{Speedup}_{k} = \\frac{n \\cdot k}{k + (n - 1)} \\xrightarrow{n \\to \\infty} k, \\quad \\text{CPI}_{\\text{ideal}} = 1',
    mechSteps: [
      '阶梯重叠填充（C1–C2）：I₁ 进入译码 ID 的同一时钟周期，I₂ 立即重叠进入取指 IF 单元',
      '数据冒险侦测（C3）：I₁ 在 EX 算出新值尚未写回寄存器，紧随的 I₂ 在 ID 阶段急需读取该寄存器',
      '旁路转发化解（Forwarding）：硬件直接将 I₁ 的 EX 运算结果拉线直馈 C4 周期 I₂ 的 EX 输入端，免除停顿气泡',
      '流水线满载吞吐（C4）：四条指令同时占满 IF / ID / EX / WB 四级流水段，每周期稳定退役一条指令',
    ],
    advantage:
      '在不缩短单条指令绝对执行延迟的前提下，利用硬件级时间重叠将指令吞吐率（IPC）成倍拉升并奠定超标量微架构根基。',
    pitfall:
      '流水线级数越深，条件分支预测失败清空（Pipeline Flush）的周期惩罚越惨重，且乱序推测执行会引入 Spectre 等侧信道风险。',
    sim: {
      family: 'grid_matrix',
      rowHeaders: ['I₁ ADD', 'I₂ SUB', 'I₃ AND', 'I₄ OR'],
      colHeaders: ['C1', 'C2', 'C3', 'C4'],
      matrix: [
        ['IF', 'ID', 'EX', 'WB'],
        ['·', 'IF', 'ID', 'EX'],
        ['·', '·', 'IF', 'ID'],
        ['·', '·', '·', 'IF'],
      ],
      outLabels: ['阶梯填充', 'RAW 冒险', 'EX→EX 旁路', 'IPC=1 满载'],
      steps: [
        {
          status: 'C1–C2 重叠启动 · I₁ 推进至 ID 译码，I₂ 紧随进入 IF 取指',
          matrixFocus: [0, 0, 1, 1],
          highlightCells: [
            [0, 0, 'done'],
            [0, 1, 'active'],
            [1, 1, 'active'],
          ],
          outActiveIdx: 0,
        },
        {
          status: 'C3 侦测 RAW 依赖 · I₂(ID) 读取目标与 I₁(EX) 未写回结果冲突',
          matrixFocus: [0, 2, 2, 2],
          highlightCells: [
            [0, 2, 'active'],
            [1, 2, 'warn'],
            [2, 2, 'active'],
          ],
          outActiveIdx: 1,
        },
        {
          status: 'Forwarding 旁路转发 · I₁(EX) 输出直通 C4 的 I₂(EX) 消除气泡',
          matrixFocus: [0, 2, 1, 3],
          highlightCells: [
            [0, 2, 'done'],
            [0, 3, 'done'],
            [1, 3, 'active'],
          ],
          outActiveIdx: 2,
        },
        {
          status: 'C4 四级满载 · IF / ID / EX / WB 全线并行，单周期完成一条指令',
          matrixFocus: [0, 3, 3, 3],
          highlightCells: [
            [0, 3, 'done'],
            [1, 3, 'active'],
            [2, 3, 'active'],
            [3, 3, 'active'],
          ],
          outActiveIdx: 3,
        },
      ],
    },
  },

  'sys-06-virtual-mem': {
    tag: '分页映射',
    painPoint:
      '早期多任务直接裸读写物理内存，不仅连续大块内存碎片化严重，任意进程一个野指针越界就能瞬间覆写内核与其他进程。',
    formulaLatex:
      '\\text{VA} = \\langle \\text{VPN}, \\text{Offset} \\rangle \\xrightarrow{\\text{TLB / PT}} \\text{PFN} \\cdot 2^{12} + \\text{Offset}',
    mechSteps: [
      '虚拟地址切分：CPU 访存发出虚拟地址 VA，硬件 MMU 提取高位虚拟页号 VPN 并保留 12-bit 页内偏移',
      'TLB 快表旁路查询：优先检索片上相联缓存 TLB，命中（>99%）则单周期直达物理页框号 PFN 跳过查表',
      '多级页表漫游：若 TLB 未命中，硬件按页表基址寄存器逐级检索多级页表 PT，缺页则陷入 OS 按需调页',
      '物理页框合成：校验 R/W/X 页权限位通过后，将物理页框 PFN 拼接页内 Offset 访问真实物理 DRAM',
    ],
    advantage:
      '赋予每个进程独占连续大内存的抽象视图与硬件级地址空间隔离，并原生支撑写时复制（fork CoW）、共享库映射与内存超分。',
    pitfall:
      '超大规模随机访存工作集容易击穿有限的 TLB 容量，一次四级页表未命中会将单次内存读取放大为 5 次访存，常需大页（HugePage）优化。',
    sim: {
      family: 'pipeline_lanes',
      branchLabel: 'TLB Hit 旁路直达',
      stages: [
        { label: '虚拟页号 VPN', sub: 'VA 高位提取' },
        { label: 'TLB 快表查询', sub: '片上相联缓存' },
        { label: '多级页表 PT', sub: '硬件页表漫游' },
        { label: '物理页框 PFN', sub: '拼接 Offset 访存' },
      ],
      steps: [
        {
          status: '地址拆分 · MMU 将虚拟地址拆解为虚拟页号 VPN 与页内偏移',
          activeStage: 0,
          bypassActive: false,
        },
        {
          status: 'TLB Hit 快速路径 · 快表命中直接旁路多级页表输出 PFN',
          activeStage: 1,
          bypassActive: true,
        },
        {
          status: 'TLB Miss 慢速查表 · 硬件逐级遍历多级页表 PT 并回填快表项',
          activeStage: 2,
          bypassActive: false,
        },
        {
          status: '权限校验与访存 · PFN 拼接原始 Offset 定位物理页框数据',
          activeStage: 3,
          bypassActive: true,
        },
      ],
    },
  },

  'sys-07-quicksort': {
    tag: '原地分治',
    painPoint:
      '冒泡与插入排序在大数据量下受困于 O(n²) 比较次数，而归并排序虽达 O(n log n) 却被迫额外开辟等长 O(n) 辅助内存数组。',
    formulaLatex:
      'T(n) = 2T\\!\\left(\\frac{n}{2}\\right) + \\Theta(n) = \\Theta(n \\log n), \\quad S_{\\text{stack}} = \\mathcal{O}(\\log n)',
    mechSteps: [
      '选定末尾枢轴 pivot = 5，左指针 L 扫描停在 8(>5)，右指针 R 向左扫描停在 2(<5)',
      '原地对调逆序元素 8 ↔ 2，使小于枢轴的 2 落入左区、大于枢轴的 8 移入右区',
      '双指针相向推进并在索引 [2] 处交汇于元素 7(>5)，小于区与大于区分割边界正式确立',
      '执行枢轴交换 7 ↔ 5 将基准值 5 永久锚定于最终有序槽位 [2]，左右子区间独立递归分治',
    ],
    advantage:
      '双指针顺序扫描极度契合 CPU 缓存行空间局部性，原地交换零堆内存分配且内层循环常数因子极小。',
    pitfall:
      '朴素固定选首尾枢轴在面对已排好序或大量重复元素输入时会退化至 O(n²) 与栈溢出，工业标准库均采用三数取中与三路/内省排序（Introsort）。',
    sim: {
      family: 'cell_strip',
      stripLabel: 'Quicksort 原地双指针分区 · pivot = 5',
      steps: [
        {
          status: '指针扫描 · pivot=5，L 停在 [0]=8(>5)，R 停在 [3]=2(<5)',
          cells: [
            { label: '8', state: 'active', ptr: 'L(>5)' },
            { label: '3', state: 'normal' },
            { label: '7', state: 'normal' },
            { label: '2', state: 'active', ptr: 'R(<5)' },
            { label: '9', state: 'normal' },
            { label: '5', state: 'active', ptr: 'pivot' },
          ],
        },
        {
          status: '逆序对调 · 原地交换 8 ↔ 2，维护左小右大分区不变式',
          arc: [0, 3],
          cells: [
            { label: '2', state: 'swap', ptr: 'L' },
            { label: '3', state: 'normal' },
            { label: '7', state: 'normal' },
            { label: '8', state: 'swap', ptr: 'R' },
            { label: '9', state: 'normal' },
            { label: '5', state: 'active', ptr: 'pivot' },
          ],
        },
        {
          status: '指针交汇 · L 越过 3(<5) 与 R 同停在 [2]=7(>5) 分割点',
          cells: [
            { label: '2', state: 'done' },
            { label: '3', state: 'done' },
            { label: '7', state: 'active', ptr: 'L=R' },
            { label: '8', state: 'normal' },
            { label: '9', state: 'normal' },
            { label: '5', state: 'active', ptr: 'pivot' },
          ],
        },
        {
          status: '枢轴归位 · 交换 7 ↔ 5，基准值 5 锁定最终有序位置 [2]',
          arc: [2, 5],
          cells: [
            { label: '2', state: 'done', ptr: '<5' },
            { label: '3', state: 'done', ptr: '<5' },
            { label: '5', state: 'done', ptr: '★归位' },
            { label: '8', state: 'normal', ptr: '>5' },
            { label: '9', state: 'normal', ptr: '>5' },
            { label: '7', state: 'swap', ptr: '>5' },
          ],
        },
      ],
    },
  },

  'sys-08-unix': {
    tag: '管道文件',
    painPoint:
      '早期大型机操作系统为不同磁盘、终端与外设设计截然不同的专有访问接口，臃肿的单体工具程序之间无法直接传递数据协作。',
    formulaLatex:
      '\\text{stdout}_{i}\\;(\\text{fd}=1) \\xrightarrow{\\text{pipe() RingBuf}} \\text{stdin}_{i+1}\\;(\\text{fd}=0)',
    mechSteps: [
      '统一文件流输入（cat access）：一切皆文件抽象通过 read(fd) 将访问日志读取为纯文本字节流推向标准输出',
      '匿名管道过滤（grep 500）：经内核环形缓冲区无落盘接力，流式筛选出包含 500 状态码的异常记录行',
      '行流排序聚拢（sort）：对上游吐出的异常行执行归并重排，使相同故障接口记录在流中紧邻排列',
      '归约频次统计（uniq -c）：线性折叠相邻重复行并计数，四个微型正交进程零临时文件拼装出故障报表',
    ],
    advantage:
      '“一切皆文件 + 只做好一件事的小程序 + 文本流管道组合”确立了极具生命力的模块化工程文化与 POSIX 操作系统标准。',
    pitfall:
      '无结构纯字节流缺乏字段类型元数据，复杂嵌套数据在跨进程管道间频繁做文本序列化与正则切分既脆弱又损耗 CPU。',
    sim: {
      family: 'pipeline_lanes',
      stages: [
        { label: 'cat access', sub: 'fd=1 字节流输出' },
        { label: 'grep 500', sub: 'pipe 过滤异常行' },
        { label: 'sort', sub: '字典序聚拢归并' },
        { label: 'uniq -c', sub: '折叠计数汇总' },
      ],
      steps: [
        {
          status: '流式读取 · cat 通过统一文件描述符将日志转为标准输出流',
          activeStage: 0,
        },
        {
          status: '管道过滤 · 内核 pipe 缓冲区桥接 grep 500 实时筛出报错行',
          activeStage: 1,
        },
        {
          status: '字典序重排 · sort 将离散报错请求按接口文本顺序归拢',
          activeStage: 2,
        },
        {
          status: '折叠输出 · uniq -c 统计相邻重复行频次完成组合流水线',
          activeStage: 3,
        },
      ],
    },
  },

  'sys-09-c-lang': {
    tag: '指针直控',
    painPoint:
      '1970 年前操作系统内核几乎全部用特定机器汇编指令绑定编写，每换一款硬件架构就不得不耗费数年重写整套系统。',
    formulaLatex:
      '*(p + i) \\equiv \\text{Mem}\\big[\\text{addr}(p) + i \\cdot \\text{sizeof}(T)\\big]',
    mechSteps: [
      '确定性内存映像：进程线性地址空间清晰划分为 Code 代码段、Static 静态区、向上增长 Heap↑ 与向下增长 ↓Stack',
      '指针保存裸地址：在 ↓Stack 局部栈帧声明类型化指针 *ptr，直接存放 Heap↑ 分配块的起始虚拟地址',
      '零开销解引用寻址：按 sizeof(T) 步长计算精确字节偏移，编译为单条机器 Load/Store 指令直读写目标内存',
      '栈帧即时弹出回收：函数退出只需上移栈指针 SP 并按需显式 free()，全程无运行时垃圾回收器介入',
    ],
    advantage:
      '以跨平台可移植的高级结构化语法保留对硬件地址、位运算与结构体内存布局的精确控制，成为系统软件与 ABI 通用基石。',
    pitfall:
      '完全信任程序员手工管理内存边界与生命周期，数组越界、悬空指针与 Use-After-Free 成为困扰计算机工业半个世纪的安全顽疾。',
    sim: {
      family: 'cell_strip',
      stripLabel: 'C 进程内存映像 · 指针算术与零开销解引用',
      steps: [
        {
          status: '内存分段布局 · Code/Static 固定，Heap↑ 与 ↓Stack 相向伸展',
          cells: [
            { label: 'Code', state: 'done', ptr: '只读指令' },
            { label: 'Static', state: 'done' },
            { label: 'Heap↑', state: 'normal', ptr: 'malloc' },
            { label: '···', state: 'normal' },
            { label: '↓Stack', state: 'active', ptr: '栈帧' },
            { label: '*ptr', state: 'normal' },
          ],
        },
        {
          status: '取址绑定 · 栈变量 *ptr 直接持有 Heap↑ 目标结构体首地址',
          arc: [5, 2],
          cells: [
            { label: 'Code', state: 'normal' },
            { label: 'Static', state: 'normal' },
            { label: 'Heap↑', state: 'active', ptr: '0x2A00' },
            { label: '···', state: 'normal' },
            { label: '↓Stack', state: 'active' },
            { label: '*ptr', state: 'active', ptr: '=0x2A00' },
          ],
        },
        {
          status: '指针解引用 · *ptr 单条机器访存指令直达 Heap↑ 零运行时开销',
          arc: [5, 2],
          cells: [
            { label: 'Code', state: 'normal' },
            { label: 'Static', state: 'normal' },
            { label: 'Heap↑', state: 'swap', ptr: '直写内存' },
            { label: '···', state: 'normal' },
            { label: '↓Stack', state: 'normal' },
            { label: '*ptr', state: 'active', ptr: 'deref' },
          ],
        },
        {
          status: '确定性回收 · 显式释放 Heap↑ 且函数返回即刻弹出栈帧与 *ptr',
          cells: [
            { label: 'Code', state: 'done' },
            { label: 'Static', state: 'done' },
            { label: 'Heap↑', state: 'done', ptr: 'free()' },
            { label: '···', state: 'normal' },
            { label: '↓Stack', state: 'done', ptr: 'SP 回退' },
            { label: '*ptr', state: 'pruned' },
          ],
        },
      ],
    },
  },

  'sys-10-semaphore': {
    tag: '原子同步',
    painPoint:
      '多进程与多线程并发修改共享变量时因时钟中断交错产生致命竞态条件（Race Condition），而纯循环忙等又白白耗尽 CPU。',
    formulaLatex:
      'P(S): \\langle S \\leftarrow S - 1;\\; \\text{if } S < 0 \\text{ block}\\rangle, \\quad V(S): \\langle S \\leftarrow S + 1;\\; \\text{wakeup}\\rangle',
    mechSteps: [
      '并发进入申请：多个线程同时调用原子原语 P(S)，争抢进入共享数据结构临界区的通行许可',
      '计数器原子分流：硬件原子指令执行 S--；首个线程获准直通，其余线程见 S < 0 主动让出 CPU 挂入等待队列 BlockQueue',
      '互斥临界区执行：持锁线程独占更新共享账户或队列指针，确保复合状态修改对外部具备原子不变性',
      '释放 V(S) 唤醒：持锁线程退出临界区执行 S++，若仍有等待者则从 BlockQueue 队首精准唤醒下一线程接力',
    ],
    advantage:
      '以极简的 P/V 整数原子原语统一解决互斥访问（二元信号量）与有界缓冲区生产者-消费者同步（计数信号量）两大并发难题。',
    pitfall:
      '跨多个信号量加锁顺序不一致极易诱发循环等待死锁（Deadlock），高并发争抢同一把粗粒度锁也会导致阿姆达尔串行瓶颈。',
    sim: {
      family: 'pipeline_lanes',
      branchLabel: '等待队列 BlockQueue',
      stages: [
        { label: '线程请求 P(S)', sub: '并发争用入口' },
        { label: '计数器 S--', sub: 'S<0 阻塞让权' },
        { label: '互斥临界区', sub: '独占安全读写' },
        { label: '释放 V(S) 唤醒', sub: 'S++ 唤醒队首' },
      ],
      steps: [
        {
          status: '并发到达 · 多个工作线程同时发起原子 P(S) 通行申请',
          activeStage: 0,
          bypassActive: false,
        },
        {
          status: '原子递减分流 · 首线程获锁通行，后续线程 S<0 挂入等待队列',
          activeStage: 1,
          bypassActive: true,
        },
        {
          status: '临界区保护 · 持锁线程安全修改共享状态，等待线程零功耗休眠',
          activeStage: 2,
          bypassActive: false,
        },
        {
          status: 'V(S) 释放交接 · S++ 从 BlockQueue 唤醒队首线程恢复调度',
          activeStage: 3,
          bypassActive: true,
        },
      ],
    },
  },

  'sys-11-stl-cpp': {
    tag: '零开销泛型',
    painPoint:
      '传统 C 语言若想写通用容器与算法只能退化为不安全的宏或慢速 void* 函数指针回调，抽象复用性与极致硬件性能长期水火不容。',
    formulaLatex:
      'M \\text{ Containers} + N \\text{ Algorithms} \\xrightarrow{\\text{Iterator}} \\mathcal{O}(M + N) \\text{ Templates}',
    mechSteps: [
      'RAII 泛型容器：vector<T> 在构造时托管连续类型化堆数组，离开作用域析构函数确定性自动释放资源',
      '迭代器正交抽象：提供轻量指针语义的 RandomIter，将容器底层物理存储与通用算法完全解耦',
      '编译期模板单态化：std::sort<T> 针对实参类型 T 生成专属内省排序实例，彻底消除运行时类型擦除与间接跳转',
      '优化器内联收敛：经 -O3 内联比较算子与循环向量化展开，产出与手写专属底层 C 代码等速的零开销机器码',
    ],
    advantage:
      '兑现“零开销抽象”承诺，以容器-迭代器-算法正交泛型与 RAII 机制撑起数据库内核、浏览器引擎与 AI 推理框架底座。',
    pitfall:
      '深度模板实例化会显著拉长大型工程全量编译耗时、造成目标二进制代码膨胀（Code Bloat），并产生晦涩难读的嵌套模板报错。',
    sim: {
      family: 'pipeline_lanes',
      stages: [
        { label: 'vector<T>', sub: 'RAII 连续内存' },
        { label: 'RandomIter', sub: '容器算法解耦桥' },
        { label: 'std::sort<T>', sub: '编译期模板展开' },
        { label: '-O3 零开销机器码', sub: '内联无虚表开销' },
      ],
      steps: [
        {
          status: '容器就绪 · vector<T> 以 RAII 托管缓存友好的连续对象内存',
          activeStage: 0,
        },
        {
          status: '迭代器桥接 · 暴露 RandomIter 统一区间契约连接上层泛型算法',
          activeStage: 1,
        },
        {
          status: '模板单态化 · 编译器为具体类型 T 展开专属 std::sort<T> 实现',
          activeStage: 2,
        },
        {
          status: '极致机器码 · -O3 内联比较谓词，零函数指针跳转满速运行',
          activeStage: 3,
        },
      ],
    },
  },

  'sys-12-relational': {
    tag: '关系代数',
    painPoint:
      '网状与层次数据库迫使业务代码手写物理磁道与记录指针导航路径，一旦底层增删索引或调整存储布局，所有查询程序全部瘫痪。',
    formulaLatex:
      'Q = \\pi_{\\text{name, amt}}\\!\\left(\\sigma_{\\text{amt} > 100}(\\text{Users} \\bowtie_{\\text{uid}} \\text{Orders})\\right)',
    mechSteps: [
      '关系连接（Users ⋈ Orders）：按外键 uid 关联用户与订单集合，在逻辑视图中拼装规范化二维元组表',
      '选择过滤（σ_{amt>100}）：关系代数谓词下推扫描各元组，精准筛除不达标的低额行 t₂(amt=45)',
      '属性投影（π_{name,amt}）：纵向裁剪无关列 uid 与 state，仅提取上层业务声明所需的姓名与金额属性',
      '优化器物理执行：查询优化器（CBO）自动挑选最优索引连接路径，应用层无需感知任何底层磁盘寻址细节',
    ],
    advantage:
      '建立严密集合论与关系代数基础，用声明式 SQL 彻底解耦“逻辑上查什么”与“物理上怎么查”，守护企业核心数据资产数十年。',
    pitfall:
      '固定二维表 Schema 面对高频演变的半结构化 JSON 或超大规模跨节点多表 Join 时扩展受限，需权衡反范式冗余或分布式 NewSQL 拆分。',
    sim: {
      family: 'grid_matrix',
      rowHeaders: ['t₁', 't₂', 't₃', 't₄'],
      colHeaders: ['uid', 'name', 'amt', 'state'],
      matrix: [
        ['u1', 'Alice', '260', 'PAID'],
        ['u2', 'Bob', '45', 'PAID'],
        ['u3', 'Carol', '580', 'PAID'],
        ['u1', 'Alice', '190', 'PAID'],
      ],
      outLabels: ['⋈ 连接视图', 'σ 谓词过滤', 'π 属性投影', '声明式结果'],
      steps: [
        {
          status: '关系连接 Users ⋈ Orders · 按关联键 uid 生成逻辑二维关系表',
          matrixFocus: [0, 0, 3, 3],
          highlightCells: [
            [0, 0, 'active'],
            [1, 0, 'active'],
            [2, 0, 'active'],
            [3, 0, 'active'],
          ],
          outActiveIdx: 0,
        },
        {
          status: '选择算子 σ(amt > 100) · 保留 t₁/t₃/t₄，过滤剔除 t₂(45)',
          matrixFocus: [0, 2, 3, 2],
          highlightCells: [
            [0, 2, 'done'],
            [1, 2, 'warn'],
            [2, 2, 'done'],
            [3, 2, 'done'],
          ],
          outActiveIdx: 1,
        },
        {
          status: '投影算子 π(name, amt) · 纵向裁剪冗余字段保留目标属性列',
          matrixFocus: [0, 1, 3, 2],
          highlightCells: [
            [0, 1, 'active'],
            [0, 2, 'active'],
            [2, 1, 'active'],
            [2, 2, 'active'],
            [3, 1, 'active'],
            [3, 2, 'active'],
          ],
          outActiveIdx: 2,
        },
        {
          status: 'CBO 执行完成 · 物理路径透明输出 3 条满足约束的关系元组',
          matrixFocus: [0, 1, 3, 2],
          highlightCells: [
            [0, 1, 'done'],
            [0, 2, 'done'],
            [2, 1, 'done'],
            [2, 2, 'done'],
            [3, 1, 'done'],
            [3, 2, 'done'],
          ],
          outActiveIdx: 3,
        },
      ],
    },
  },

  'sys-13-btree': {
    tag: '矮胖多叉',
    painPoint:
      '红黑树等二叉查找树在亿级数据下树高达 27 层，每次节点跳转都触发昂贵的磁盘随机寻道，且区间查询需要频繁中序回溯。',
    formulaLatex:
      'h = \\lceil \\log_{B} N \\rceil \\le 4 \\quad (B \\approx 10^3,\\; N = 10^8), \\quad T_{\\text{range}} = \\mathcal{O}(\\log_B N + K/B)',
    mechSteps: [
      '常驻根页路由：执行范围查询 [20, 60]，首先在内存缓冲池读取根页 [20|50] 二分锁定右分支',
      '高扇出内节点下探：非叶节点不存行数据、仅存紧凑键与页号使扇出 B 超千，单次 I/O 直达内节点 [20|50]',
      'O(log_B N) 命中起始叶页：仅经 3 层树高即精准着陆有序叶子数据页 [20, 35] 定位首条记录',
      '双向叶链顺序横扫：顺着叶子页间双向链表 [20,35] ↔ [50,62] 顺序滑行读取区间全量记录，零树回溯',
    ],
    advantage:
      '节点大小对齐磁盘/OS 页框（4KB/16KB）将亿级索引压扁至 3~4 层，同时把等值点查与有序范围扫描双双推向 I/O 极限。',
    pitfall:
      '高频无序随机主键插入（如随机 UUID）会不断触发满叶子页分裂（Page Split）、页空间碎片化与随机磁盘写放大。',
    sim: {
      family: 'tree_graph',
      nodes: [
        { id: 'root', x: 0.5, y: 0.18, label: 'Root [20|50]', sub: '常驻根索引页', shape: 'rect' },
        { id: 'intL', x: 0.27, y: 0.48, label: '内节点 [<20]', sub: '高扇出路由页', shape: 'rect' },
        { id: 'intR', x: 0.73, y: 0.48, label: '内节点 [20|50]', sub: '高扇出路由页', shape: 'rect' },
        { id: 'leaf1', x: 0.18, y: 0.8, label: '[10, 18]', sub: 'Leaf 页 #1', shape: 'rect' },
        { id: 'leaf2', x: 0.5, y: 0.8, label: '[20, 35]', sub: 'Leaf 页 #2', shape: 'rect' },
        { id: 'leaf3', x: 0.82, y: 0.8, label: '[50, 62]', sub: 'Leaf 页 #3', shape: 'rect' },
      ],
      edges: [
        { from: 'root', to: 'intL', label: '<20' },
        { from: 'root', to: 'intR', label: '≥20' },
        { from: 'intL', to: 'leaf1' },
        { from: 'intR', to: 'leaf2', label: '[20,50)' },
        { from: 'intR', to: 'leaf3', label: '≥50' },
        { from: 'leaf1', to: 'leaf2', label: '↔', dashed: true },
        { from: 'leaf2', to: 'leaf3', label: '↔ 范围链', dashed: true },
      ],
      steps: [
        {
          status: '根页二分 · 查询区间 [20, 60]，命中常驻内存根页 [20|50]',
          activeNodes: ['root'],
        },
        {
          status: '多叉下探 · 沿 ≥20 指针经单次页寻址跳入右内节点 [20|50]',
          doneNodes: ['root'],
          activeNodes: ['intR'],
          activeEdges: [['root', 'intR']],
        },
        {
          status: '定位叶页 · O(log_B N) 着陆叶子页 [20, 35] 取出区间起点',
          doneNodes: ['root', 'intR'],
          activeNodes: ['leaf2'],
          activeEdges: [['intR', 'leaf2']],
        },
        {
          status: '叶链横扫 · 沿双向链表 [20,35] ↔ [50,62] 顺序读取无需回溯',
          doneNodes: ['root', 'intR', 'leaf2'],
          activeNodes: ['leaf3'],
          activeEdges: [['leaf2', 'leaf3']],
        },
      ],
    },
  },

  'sys-14-risc': {
    tag: '定长精简',
    painPoint:
      '早期 CISC 处理器塞满数百条 1~15 字节变长复杂指令与微码 ROM，编译器极少生成冷门指令，却拖累了全部高频简单指令的译码时钟。',
    formulaLatex:
      'T_{\\text{prog}} = N_{\\text{inst}} \\times \\text{CPI} \\times T_{\\text{clk}}, \\quad \\text{Mem} \\leftrightarrow \\text{Regs only via } \\texttt{LD/ST}',
    mechSteps: [
      '定长规整译码：32-bit 固定长度指令字按对齐位域切分 Opcode / rd / rs1 / rs2 / Imm，硬连线单周期并行译码',
      'Load 独立加载：严格实行 Load-Store 解耦，唯独加载指令可按 rs1 + Imm 访存将数据装入目标寄存器 rd',
      'Compute 纯寄存器运算：算术逻辑指令只在片上高速通用寄存器 rs1、rs2 与 rd 之间单周期流转',
      'Store 独立写回：计算完成后由专属存储指令将 rs2 寄存器结果按基址偏移写回外部缓存与主存',
    ],
    advantage:
      '砍掉微码包袱换来超低译码功耗、充裕的通用寄存器堆与规整超标量流水线，成就 ARM 移动霸权与 RISC-V 开放芯片生态。',
    pitfall:
      '定长精简指令表达同等复杂逻辑的代码密度略低，曾增加指令缓存（I-Cache）取指带宽压力，现代架构引入 16-bit 压缩扩展予以平衡。',
    sim: {
      family: 'cell_strip',
      stripLabel: 'RISC 32-bit 定长指令字 · Load-Compute-Store',
      steps: [
        {
          status: '规整译码 · 固定位宽并行提取 Opcode / rd / rs1 / rs2 / Imm',
          cells: [
            { label: 'Opcode', state: 'active', ptr: '[6:0]' },
            { label: 'rd', state: 'active', ptr: '[11:7]' },
            { label: 'rs1', state: 'normal', ptr: '[19:15]' },
            { label: 'rs2', state: 'normal', ptr: '[24:20]' },
            { label: 'Imm', state: 'normal', ptr: '[31:25]' },
          ],
        },
        {
          status: 'Load 访存 · LW rd, Imm(rs1) 将主存数据装入通用寄存器 rd',
          arc: [2, 1],
          cells: [
            { label: 'Opcode', state: 'done', ptr: 'LOAD' },
            { label: 'rd', state: 'swap', ptr: '←Mem' },
            { label: 'rs1', state: 'active', ptr: 'Base' },
            { label: 'rs2', state: 'pruned' },
            { label: 'Imm', state: 'active', ptr: '+Offset' },
          ],
        },
        {
          status: 'Compute 运算 · ADD rd, rs1, rs2 纯寄存器单周期极速执行',
          arc: [3, 1],
          cells: [
            { label: 'Opcode', state: 'done', ptr: 'ALU' },
            { label: 'rd', state: 'active', ptr: '←rs1+rs2' },
            { label: 'rs1', state: 'active', ptr: 'OpA' },
            { label: 'rs2', state: 'active', ptr: 'OpB' },
            { label: 'Imm', state: 'pruned' },
          ],
        },
        {
          status: 'Store 写回 · SW rs2, Imm(rs1) 将寄存器结果写回目标内存',
          arc: [3, 4],
          cells: [
            { label: 'Opcode', state: 'done', ptr: 'STORE' },
            { label: 'rd', state: 'pruned' },
            { label: 'rs1', state: 'done', ptr: 'Base' },
            { label: 'rs2', state: 'done', ptr: '→Mem' },
            { label: 'Imm', state: 'done', ptr: '+Offset' },
          ],
        },
      ],
    },
  },

  'sys-15-tcpip': {
    tag: '可靠传输',
    painPoint:
      '跨异构广域网的分组交换随时面临路由器队列溢出丢包、多路径乱序与链路拥塞瘫痪，裸分组无法直接支撑可靠应用通信。',
    formulaLatex:
      '\\text{Rate} \\approx \\frac{\\min(\\text{cwnd}, \\text{rwnd})}{\\text{RTT}}, \\quad \\text{AIMD}: w \\leftarrow w + \\frac{1}{w} \\;\\big|\\; \\frac{w}{2}',
    mechSteps: [
      'SYN 同步探测：客户端生成随机初始序列号 seq=x 发出建连段，验证正向信道可达',
      'SYN+ACK 双向应答：服务端分配连接控制块，回送 seq=y 与确认号 ack=x+1 同步反向序列号',
      'ACK 握手确立：客户端回传 ack=y+1 完成三次握手，全双工可靠字节流会话正式就绪',
      '滑动窗口与拥塞控制：在 cwnd 拥塞窗口与 rwnd 接收窗口约束下并发传输数据段，按 ACK/丢包动态调速重传',
    ],
    advantage:
      '以无连接 IP 细腰屏蔽物理链路差异、端到端 TCP 提供按序不丢不重字节流与自适应拥塞控制，支撑全球互联网平滑演进五十年。',
    pitfall:
      '三次握手叠加 TLS 带来建连往返延迟，且内核单流按序交付在弱网丢包时引发队头阻塞（HOL Blocking），促生了基于 UDP 的 HTTP/3 QUIC。',
    sim: {
      family: 'protocol_ladder',
      lanes: ['Client', 'Server'],
      messages: [
        { from: 0, to: 1, label: 'SYN seq=x', state: 'active' },
        { from: 1, to: 0, label: 'SYN+ACK (seq=y, ack=x+1)', state: 'active' },
        { from: 0, to: 1, label: 'ACK (ack=y+1) · 会话建立', state: 'done' },
        { from: 0, to: 1, label: 'Data + cwnd 拥塞控制流水传输', state: 'done' },
      ],
      steps: [
        {
          status: '第一次握手 · Client 发送 SYN seq=x 请求同步初始序列号',
          messageIdx: 0,
        },
        {
          status: '第二次握手 · Server 响应 SYN+ACK 确认客户端发送能力',
          messageIdx: 1,
        },
        {
          status: '第三次握手 · Client 回复 ACK，全双工可靠传输通道就绪',
          messageIdx: 2,
        },
        {
          status: '可靠流传输 · 滑动窗口批量发送 Data 并动态调节 cwnd 窗口',
          messageIdx: 3,
        },
      ],
    },
  },

  'sys-16-ethernet': {
    tag: '分层转发',
    painPoint:
      '早期同轴电缆共享总线一旦多机同时发包就会碰撞退避，而平面交换网也无法直接寻址全球跨自治域的数十亿终端节点。',
    formulaLatex:
      '\\text{NextHop} = \\arg\\max_{p \\in \\text{FIB}} \\big\\{|p| : (\\text{DstIP} \\,\\&\\, \\text{Mask}_p) = \\text{Net}_p\\big\\}',
    mechSteps: [
      '主机帧封装：源主机将三层 IP 包套上二层以太网帧头，目的 MAC 填写本网段默认网关硬件地址',
      '二层 MAC 表线速交换：全双工交换机查硬件 CAM 表按目的 MAC 端口直通转发，彻底隔离同网段冲突域',
      '三层最长前缀匹配：路由器剥去二层帧头，提取目的 IP 在 CIDR 路由转发表（FIB）中检索掩码最长的网段条目',
      '重写帧头下一跳转发：路由器将 IP 头 TTL 减 1，源目 IP 保持不变而将源目 MAC 替换为下一跳链路地址发出',
    ],
    advantage:
      '二层即插即用硬件高速交换与三层 CIDR 分级聚合路由完美配合，既隔离局域网广播风暴又将全球核心网路由表压缩在可控规模。',
    pitfall:
      '二层物理环路若配置失误将瞬间引发广播风暴瘫痪整网，传统逐跳内核协议栈与以太网有损丢包在 AI 算力集群中也需 RoCEv2 无损改造。',
    sim: {
      family: 'pipeline_lanes',
      stages: [
        { label: '主机帧封装', sub: 'IP 载荷 + 网关 MAC' },
        { label: '二层 MAC 交换表', sub: 'L2 端口无碰撞交换' },
        { label: '三层最长前缀路由', sub: 'CIDR 掩码查 FIB' },
        { label: '下一跳转发', sub: 'TTL-- 重封二层帧' },
      ],
      steps: [
        {
          status: '帧封装 · 主机经 ARP 获取网关 MAC 并封装标准以太网帧',
          activeStage: 0,
        },
        {
          status: '二层直通 · 交换机查 MAC 地址表点对点线速送达网关接口',
          activeStage: 1,
        },
        {
          status: '三层选路 · 路由器解封装后按目的 IP 执行最长前缀匹配查表',
          activeStage: 2,
        },
        {
          status: '跨网段转发 · 递减 TTL 并重写下一跳二层 MAC 地址发往干线',
          activeStage: 3,
        },
      ],
    },
  },

  'sys-17-http-web': {
    tag: '超文本网',
    painPoint:
      '1990 年前全球科研与商业文档孤立困在各自专有的协议与目录树下，无法用一个通用地址直接链接与跨平台图文阅读。',
    formulaLatex:
      '\\text{URI} = \\texttt{scheme://host/path}, \\quad \\text{HTTP}: \\text{Req}(M, U, H) \\mapsto \\text{Resp}(S, H, B)',
    mechSteps: [
      '域名解析与建连（DNS + TCP）：浏览器解析 URL 域名获取源站 IP，建立底层可靠字节流与安全传输连接',
      '无状态请求（GET /index.html）：发送包含方法、路径与首部元数据的自包含请求，源站无需保存客户端连接状态',
      '标准资源响应（200 OK + HTML）：源站返回语义状态码、缓存策略头与超文本标记语言 HTML 正文负载',
      'DOM 构建与超链接漫游：渲染引擎解析构建 DOM 树呈现页面，点击内嵌超链接即可无缝跳转全球任意 URI 节点',
    ],
    advantage:
      'URI 统一标识、HTTP 无状态请求响应与 HTML 超链接三大极简开放标准，支撑 CDN 多级缓存与全球万维网应用生态爆发。',
    pitfall:
      '无状态本质迫使业务额外叠加上层会话与权限校验（Cookie/JWT），明文 HTTP/1.1 也在安全与并发压力下全面演进至 HTTPS 与 H2/H3。',
    sim: {
      family: 'protocol_ladder',
      lanes: ['Browser', 'Origin Server'],
      messages: [
        { from: 0, to: 1, label: 'DNS + TCP 寻址建连', state: 'active' },
        { from: 0, to: 1, label: 'GET /index.html', state: 'active' },
        { from: 1, to: 0, label: '200 OK + HTML 文档流', state: 'done' },
        { from: 0, to: 1, label: 'DOM 超链接跳转新 URI 资源', state: 'done' },
      ],
      steps: [
        {
          status: '寻址建连 · Browser 完成 DNS 解析并与 Origin Server 建立连接',
          messageIdx: 0,
        },
        {
          status: '发起请求 · 发送无状态自描述报文 GET /index.html',
          messageIdx: 1,
        },
        {
          status: '源站响应 · 返回 200 OK 状态码、响应头与 HTML 超文本正文',
          messageIdx: 2,
        },
        {
          status: '超文本漫游 · 渲染 DOM 树并顺着 <a href> 超链接跨站跳转',
          messageIdx: 3,
        },
      ],
    },
  },

  'sys-18-acid-mvcc': {
    tag: '读写不塞',
    painPoint:
      '传统读写互斥锁下任何统计读查询都会阻塞核心写交易（反之亦然），且直接随机刷写脏数据页一旦遭遇断电就会导致账本损坏。',
    formulaLatex:
      '\\text{LSN}_{\\text{WAL}} \\ge \\text{PageLSN}, \\quad \\text{Visible}(v) \\iff \\text{trx}(v) < \\text{min\\_active\\_trx}',
    mechSteps: [
      'WAL 预写日志落盘：写事务 trx=9 先将变更顺序追加写入 WAL 日志保障崩溃持久性，再生成内存页最新版本',
      'ReadView 快照创建：并发读事务生成活跃事务水位快照，检查行最新版本 trx=9 发现其未提交不可见，全程不加锁',
      '顺 Undo 链回溯：读事务沿着数据行隐藏回滚指针 roll_pointer 向旧版本链检索历史前像',
      '非阻塞快照读命中：定位到已提交历史版本 trx=6 满足可见性条件，立即无锁返回一致性快照结果',
    ],
    advantage:
      '写操作仅追加顺序日志 + 读操作走历史版本链快照，使高并发 OLTP 数据库同时兼顾崩溃零丢账（Durability）与读写互不阻塞吞吐。',
    pitfall:
      '快照隔离在默认可重复读级别下仍需间隙锁或可串行化检测防范写偏斜（Write Skew），且长事务未关闭会阻碍旧 Undo 版本清理回收。',
    sim: {
      family: 'tree_graph',
      nodes: [
        { id: 'wal', x: 0.22, y: 0.24, label: 'WAL 顺序日志', sub: 'Redo 持久落盘', shape: 'rect' },
        { id: 'rv', x: 0.78, y: 0.24, label: 'ReadView 快照', sub: '可见水位 < 8', shape: 'rect' },
        { id: 'v9', x: 0.42, y: 0.56, label: '最新版本 trx=9', sub: '活跃写未提交', shape: 'rect' },
        { id: 'v6', x: 0.68, y: 0.82, label: 'Undo 链 trx=6', sub: '已提交一致前像', shape: 'rect' },
      ],
      edges: [
        { from: 'wal', to: 'v9', label: '先写日志再改页' },
        { from: 'rv', to: 'v9', label: '校验不可见', dashed: true },
        { from: 'v9', to: 'v6', label: '回滚指针链' },
        { from: 'rv', to: 'v6', label: '无锁快照读', curved: 0.16 },
      ],
      steps: [
        {
          status: 'WAL 预写 · 写事务 trx=9 顺序追加日志落盘并写入最新版本',
          activeNodes: ['wal', 'v9'],
          activeEdges: [['wal', 'v9']],
        },
        {
          status: 'ReadView 判定 · 并发读携带快照检测 trx=9 未提交，无需等待锁',
          doneNodes: ['wal'],
          activeNodes: ['rv', 'v9'],
          warnNodes: ['v9'],
          activeEdges: [['rv', 'v9']],
        },
        {
          status: '版本链回溯 · 沿隐藏回滚指针从 trx=9 跳转至历史 Undo 链 trx=6',
          doneNodes: ['wal'],
          activeNodes: ['v9', 'v6'],
          activeEdges: [['v9', 'v6']],
        },
        {
          status: '无锁快照命中 · trx=6 对当前 ReadView 可见，读写并发零阻塞返回',
          doneNodes: ['wal', 'rv', 'v6'],
          activeNodes: ['v6'],
          activeEdges: [['rv', 'v6']],
        },
      ],
    },
  },

  'sys-19-linux': {
    tag: '宏内核栈',
    painPoint:
      '1990 年初商用 Unix 许可昂贵且各厂商闭源碎片化，个人电脑与互联网服务器迫切需要一套自由开放、稳定强劲的工业级内核。',
    formulaLatex:
      '\\text{Ring 3 (User)} \\xrightarrow{\\texttt{syscall / iret}} \\text{Ring 0 (Kernel)}, \\quad v_{\\text{runtime}} += \\frac{\\Delta t \\cdot w_0}{w_i}',
    mechSteps: [
      '用户态触发请求：应用进程在受保护的 Ring 3 用户态执行计算，需访问文件或网络时准备好系统调用号与参数',
      'Syscall 陷入内核：执行硬件 syscall 指令保存用户态寄存器上下文，原子切换栈指针并跃迁至 Ring 0 特权态',
      '核心子系统调度协同：请求在宏内核单地址空间内高效流转于 CFS 调度器、VFS 虚拟文件系统与 TCP/IP 网络栈',
      '驱动中断完成返回：底层驱动配合硬件 DMA 与下半部软中断收发数据，随后降权恢复现场返回用户态继续运行',
    ],
    advantage:
      '宏内核紧密集成架构叠加全球开源社区演进，以一套代码库横跨嵌入式手表、Android 手机、公有云容器底座与全球 TOP500 超算。',
    pitfall:
      '庞大内核与设备驱动同处 Ring 0 特权空间缺乏硬件边界隔离，高频小粒度 syscall 在幽灵/熔断页表隔离（KPTI）补丁下开销亦显著上升。',
    sim: {
      family: 'pipeline_lanes',
      stages: [
        { label: '用户态触发', sub: 'Ring 3 应用代码' },
        { label: 'Syscall 陷入', sub: '原子切入 Ring 0' },
        { label: 'CFS/VFS/Net 子系统', sub: '内核态高效协同' },
        { label: '驱动中断返回', sub: 'DMA 完成回用户态' },
      ],
      steps: [
        {
          status: '用户态调用 · 应用进程在 Ring 3 准备寄存器发起 I/O 请求',
          activeStage: 0,
        },
        {
          status: '特权级陷入 · syscall 指令保存现场并切换至 Ring 0 内核栈',
          activeStage: 1,
        },
        {
          status: '子系统分发 · VFS / 网络栈与 CFS 完全公平调度器协同处理',
          activeStage: 2,
        },
        {
          status: '中断返回 · 设备驱动处理完 DMA 中断，安全降权回到用户态',
          activeStage: 3,
        },
      ],
    },
  },

  'sys-20-jvm': {
    tag: '三色回收',
    painPoint:
      '大型服务端软件用手工管理内存极易因一处漏释放或野指针造成线上宕机，而纯解释型跨平台脚本又慢得无法承担核心交易。',
    formulaLatex:
      '\\text{Live} = \\{o \\in \\text{Heap} \\mid \\text{Roots} \\xrightarrow{*} o\\}, \\quad \\text{Dead} = \\text{Heap} \\setminus \\text{Live}',
    mechSteps: [
      '枚举根集（GC Root）：从活跃线程栈帧引用与类静态变量出发，定位所有直接可达的起始对象',
      '三色标记推进：将自身与子引用全扫完的对象标为“黑(存活)”，正待扫描成员引用的波前对象标为“灰(扫描)”',
      '锁定不可达垃圾：待灰色队列清空，堆中仍保持未染色状态的孤立对象即被确认为“白(可回收/垃圾)”',
      '空间清扫与分代晋升：批量回收白色死对象内存，并将多次存活的长寿对象紧凑整理“晋升老年代”消除外碎片',
    ],
    advantage:
      '平台无关字节码配合运行期 Profile 引导的 JIT 即时编译与现代并发低延迟 GC（ZGC/G1），兼顾工程开发生产力与高吞吐稳定性。',
    pitfall:
      '托管对象头与引用对齐显著抬高内存占用（常为原生数据 2~3 倍），冷启动预热期性能爬坡较慢且极端分配速率下仍有 GC 抖动尾延迟。',
    sim: {
      family: 'cell_strip',
      stripLabel: 'JVM 托管堆 · 三色标记-清除-整理与分代晋升',
      steps: [
        {
          status: '根集扫描 · 从线程栈 GC Root 出发标记首层直接存活对象',
          arc: [0, 1],
          cells: [
            { label: 'GC Root', state: 'active', ptr: '线程栈' },
            { label: '黑(存活)', state: 'active', ptr: '根可达' },
            { label: '灰(扫描)', state: 'normal' },
            { label: '白(可回收)', state: 'normal' },
            { label: '白(垃圾)', state: 'normal' },
            { label: '晋升老年代', state: 'normal' },
          ],
        },
        {
          status: '三色波前扩散 · 黑节点确认存活，灰节点并发追踪下游引用链',
          arc: [1, 2],
          cells: [
            { label: 'GC Root', state: 'done' },
            { label: '黑(存活)', state: 'done', ptr: '已扫完' },
            { label: '灰(扫描)', state: 'active', ptr: '写屏障护航' },
            { label: '白(可回收)', state: 'normal' },
            { label: '白(垃圾)', state: 'normal' },
            { label: '晋升老年代', state: 'normal' },
          ],
        },
        {
          status: '可达性判定完毕 · 灰集合清零，未触达白色块确认为死亡垃圾',
          cells: [
            { label: 'GC Root', state: 'done' },
            { label: '黑(存活)', state: 'done' },
            { label: '灰(扫描)', state: 'done', ptr: '标黑存活' },
            { label: '白(可回收)', state: 'pruned', ptr: '无引用' },
            { label: '白(垃圾)', state: 'pruned', ptr: '无引用' },
            { label: '晋升老年代', state: 'normal' },
          ],
        },
        {
          status: '清扫整理 · 释放白色垃圾块，长寿存活对象紧凑复制晋升老年代',
          arc: [1, 5],
          cells: [
            { label: 'GC Root', state: 'done' },
            { label: '黑(存活)', state: 'done' },
            { label: '灰(扫描)', state: 'done' },
            { label: '白(可回收)', state: 'pruned', ptr: '已回收' },
            { label: '白(垃圾)', state: 'pruned', ptr: '已回收' },
            { label: '晋升老年代', state: 'swap', ptr: 'Compact↑' },
          ],
        },
      ],
    },
  },

  'sys-21-containers': {
    tag: '内核隔离',
    painPoint:
      '传统重量级虚拟机为跑一个微服务也要额外捆绑数 GB 的独立 Guest OS 内核与硬件模拟层，而宿主机裸跑又极易爆发依赖库冲突与资源抢占。',
    formulaLatex:
      '\\text{Container} = \\text{OverlayFS}(\\text{RO}_{1..k}, \\text{RW}) \\cap \\text{NS}_{\\text{pid,net,mnt}} \\cap \\text{cgroups}_{\\text{cpu,mem}}',
    mechSteps: [
      'OverlayFS 镜像挂载：多容器共享不可变只读基础镜像层，仅在顶层挂载轻量写时复制（CoW）可写层实现环境一致交付',
      'Namespaces 视图隔离：为进程组创建独立 PID、网络栈、挂载点与主机名空间，使其无法窥探宿主机其他进程',
      'cgroups 资源配额：通过内核控制组严格限制容器的 CPU 时间片配额、最大物理内存水位与块设备 I/O 带宽',
      '共享宿主机内核直跑：无需 Hypervisor 指令虚拟化，容器进程作为受控原生 Linux 进程在百毫秒内满速拉起',
    ],
    advantage:
      '以“一次构建不可变镜像、随处毫秒级轻量隔离运行”重塑全球云原生微服务编排、Serverless 与自动化代码沙箱架构。',
    pitfall:
      '共享内核意味着内核级零日漏洞可能导致跨容器逃逸，无法直接运行异构操作系统内核，强多租户场景需加固 seccomp/AppArmor 或微虚机。',
    sim: {
      family: 'pipeline_lanes',
      stages: [
        { label: 'OverlayFS 镜像层', sub: '只读层共享 + CoW' },
        { label: 'Namespaces 视图隔离', sub: '独立 PID/Net 视角' },
        { label: 'cgroups 配额限制', sub: 'CPU/内存硬栅栏' },
        { label: '共享宿主机内核运行', sub: '零虚拟化损耗执行' },
      ],
      steps: [
        {
          status: '联合挂载 · OverlayFS 秒级拼装只读依赖层与容器专属可写层',
          activeStage: 0,
        },
        {
          status: '空间隔离 · Namespaces 赋予进程独立 PID=1、网卡与根文件系统视图',
          activeStage: 1,
        },
        {
          status: '配额封顶 · cgroups 锁定内存与 CPU 上限防止单容器拖垮整机',
          activeStage: 2,
        },
        {
          status: '原生运行 · 容器进程直接在宿主机 Linux 内核上零转译高速执行',
          activeStage: 3,
        },
      ],
    },
  },

  'sys-22-epoll': {
    tag: '事件驱动',
    painPoint:
      '面对 C10K 乃至百万长连接时，一连接一线程会耗尽内存与上下文切换算力，而 select/poll 每次调用都要重复拷贝并 O(N) 线性遍历全部十万个空闲句柄。',
    formulaLatex:
      'T_{\\text{select}} = \\mathcal{O}(N_{\\text{total}}), \\quad T_{\\text{epoll\\_wait}} = \\mathcal{O}(k_{\\text{active}}) \\ll N_{\\text{total}}',
    mechSteps: [
      '红黑树增量登记：调用 epoll_ctl 将监听 fd 插入内核态常驻红黑树并挂载回调，后续等待无需重复跨态拷贝全量集合',
      '网卡 DMA 异步收包：海量空闲连接静默不占 CPU，网卡通过 DMA 将新到达的网络报文写入内核接收缓冲并触发中断',
      '回调精准推入 rdlist：协议栈软中断触发对应 socket 上的 ep_poll_callback，仅把真正就绪的 fd 节点链入 rdlist 就绪队列',
      'epoll_wait O(1) 收割：用户态事件循环调用 epoll_wait 直接取回非空 rdlist 中的少量活跃 fd，单线程轻松驾驭十万并发',
    ],
    advantage:
      '彻底消除对海量空闲连接的无意义轮询，使系统开销仅与瞬时活跃事件数成正比，奠定现代异步 Reactor 高性能网络服务基石。',
    pitfall:
      '若事件循环线程内混入耗时同步磁盘 I/O 或重度 CPU 计算，将瞬间卡死其托管的全部数万连接；边缘触发（ET）读写不彻底亦会导致事件饥饿。',
    sim: {
      family: 'tree_graph',
      nodes: [
        { id: 'rbtree', x: 0.24, y: 0.25, label: 'epoll_ctl 红黑树', sub: '常驻监听 100K fd', shape: 'rect' },
        { id: 'nic', x: 0.24, y: 0.75, label: '网卡 DMA 中断', sub: '少量连接到达数据', shape: 'rect' },
        { id: 'rdlist', x: 0.56, y: 0.5, label: '回调推入 rdlist', sub: '双向就绪事件链表', shape: 'rect' },
        { id: 'wait', x: 0.85, y: 0.5, label: 'epoll_wait O(1) 返回活跃 fd', sub: 'Reactor 零空扫收割', shape: 'rect' },
      ],
      edges: [
        { from: 'rbtree', to: 'rdlist', label: '绑定唤醒钩子', dashed: true },
        { from: 'nic', to: 'rdlist', label: '中断回调入链' },
        { from: 'rdlist', to: 'wait', label: '仅拷贝就绪集' },
      ],
      steps: [
        {
          status: '增量挂载 · epoll_ctl 在内核红黑树注册监听 fd 与事件回调钩子',
          activeNodes: ['rbtree'],
          activeEdges: [['rbtree', 'rdlist']],
        },
        {
          status: '异步到达 · 10 万长连接中 3 个套接字收到网卡 DMA 数据帧中断',
          doneNodes: ['rbtree'],
          activeNodes: ['nic'],
        },
        {
          status: '回调入链 · 内核触发 ep_poll_callback 将活跃 fd 精准推入 rdlist',
          doneNodes: ['rbtree', 'nic'],
          activeNodes: ['rdlist'],
          activeEdges: [['nic', 'rdlist']],
        },
        {
          status: 'O(1) 探活返回 · epoll_wait 直接取走 rdlist 活跃连接，零全表扫描',
          doneNodes: ['rbtree', 'nic', 'rdlist'],
          activeNodes: ['wait'],
          activeEdges: [['rdlist', 'wait']],
        },
      ],
    },
  },

  'sys-23-gpu-cuda': {
    tag: '众核并行',
    painPoint:
      '传统多核 CPU 为降低单线程串行分支延迟耗费绝大部分芯片面积在缓存与控制逻辑上，面对数十亿次同构矩阵乘加吞吐捉襟见肘。',
    formulaLatex:
      'C_{i,j} = \\sum_{k=1}^{K} A_{i,k} B_{k,j}, \\quad \\text{Intensity} = \\frac{2MNK}{\\text{Bytes}_{\\text{HBM}}} \\;(\\text{FLOP/Byte})',
    mechSteps: [
      '二维线程网格映射：CUDA 核函数启动 4×4 线程块（Block），将输出矩阵每个元素 C[i,j] 映射给独立轻量硬件线程',
      'HBM 合并加载至 SharedMem：线程束（Warp）合并访存从高带宽显存 HBM 预取输入分块至片上高速共享内存复用',
      'SIMT 锁步齐射计算：单条控制指令广播至整个 Warp，驱动所有流处理器与 Tensor Core 锁步并行算出点积 A·B',
      '零开销切束写回：硬件寄存器堆支撑微秒内零成本切换就绪 Warp 掩盖访存延迟，全块 16 路结果并行写回 HBM',
    ],
    advantage:
      '将硅片面积极致倾斜给海量算术核与 TB/s 级显存带宽，配合通用 CUDA 编程生态引爆科学计算与现代深度学习大模型浪潮。',
    pitfall:
      'SIMT 架构畏惧同一 Warp 内线程走向不同条件分支（分支发散串行化），且算术强度过低的访存密集算子仍会被 HBM 带宽墙卡住。',
    sim: {
      family: 'grid_matrix',
      rowHeaders: ['T₀*', 'T₁*', 'T₂*', 'T₃*'],
      colHeaders: ['c₀', 'c₁', 'c₂', 'c₃'],
      matrix: [
        ['C₀₀', 'C₀₁', 'C₀₂', 'C₀₃'],
        ['C₁₀', 'C₁₁', 'C₁₂', 'C₁₃'],
        ['C₂₀', 'C₂₁', 'C₂₂', 'C₂₃'],
        ['C₃₀', 'C₃₁', 'C₃₂', 'C₃₃'],
      ],
      outLabels: ['线程块映射', 'SharedMem 分块', 'SIMT 锁步乘加', 'HBM 合并写回'],
      steps: [
        {
          status: '网格划分 · 4×4 CUDA 线程块一对一接管目标矩阵单元 C[i,j]',
          matrixFocus: [0, 0, 3, 3],
          highlightCells: [
            [0, 0, 'active'],
            [0, 3, 'active'],
            [3, 0, 'active'],
            [3, 3, 'active'],
          ],
          outActiveIdx: 0,
        },
        {
          status: '片上分块预取 · Warp 合并读取 HBM 数据块载入片上 SharedMem',
          matrixFocus: [0, 0, 1, 3],
          highlightCells: [
            [0, 0, 'active'],
            [0, 1, 'active'],
            [0, 2, 'active'],
            [0, 3, 'active'],
            [1, 0, 'active'],
            [1, 1, 'active'],
            [1, 2, 'active'],
            [1, 3, 'active'],
          ],
          outActiveIdx: 1,
        },
        {
          status: 'SIMT 锁步执行 · 单指令驱动全块线程同拍并行计算 C[i,j]=A·B',
          matrixFocus: [0, 0, 3, 3],
          highlightCells: [
            [0, 0, 'done'],
            [0, 1, 'done'],
            [0, 2, 'done'],
            [0, 3, 'done'],
            [1, 0, 'done'],
            [1, 1, 'done'],
            [1, 2, 'done'],
            [1, 3, 'done'],
            [2, 0, 'active'],
            [2, 1, 'active'],
            [2, 2, 'active'],
            [2, 3, 'active'],
            [3, 0, 'active'],
            [3, 1, 'active'],
            [3, 2, 'active'],
            [3, 3, 'active'],
          ],
          outActiveIdx: 2,
        },
        {
          status: '高吞吐收敛 · 全块 16 个 C[i,j] 结果单元合并事务写回 HBM 显存',
          matrixFocus: [0, 0, 3, 3],
          highlightCells: [
            [0, 0, 'done'],
            [0, 1, 'done'],
            [0, 2, 'done'],
            [0, 3, 'done'],
            [1, 0, 'done'],
            [1, 1, 'done'],
            [1, 2, 'done'],
            [1, 3, 'done'],
            [2, 0, 'done'],
            [2, 1, 'done'],
            [2, 2, 'done'],
            [2, 3, 'done'],
            [3, 0, 'done'],
            [3, 1, 'done'],
            [3, 2, 'done'],
            [3, 3, 'done'],
          ],
          outActiveIdx: 3,
        },
      ],
    },
  },

  'sys-24-rust': {
    tag: '所有权安全',
    painPoint:
      '系统底层开发长期困在“C/C++ 无 GC 高性能却难以根除悬垂指针与并发数据竞争”和“托管语言安全却背负运行时 GC 停顿”的两难困局。',
    formulaLatex:
      '\\forall r:\\; (|\\{\\&\\text{mut } T\\}| = 1 \\land |\\{\\&T\\}| = 0) \\;\\lor\\; (|\\{\\&\\text{mut } T\\}| = 0 \\land |\\{\\&T\\}| \\ge 0)',
    mechSteps: [
      '唯一所有者创建：执行 let s1(Own) 绑定堆内存资源，编译器静态追踪确保任意时刻每个值有且仅有一个所有者',
      '所有权移动（move→s2）：赋值给 s2 后堆资源归属权转移，原变量 s1 在编译期即被标记为失效，任何后续读取直接报错拦截',
      '借用规则静态校验：允许创建多个只读共享借用 &s2（或唯一可变借用 &mut），编译期证明引用生命周期绝不越过所有者且无数据竞争',
      '作用域确定性 Drop：当所有者 s2 走出词法作用域终点时，编译器自动织入释放指令回收内存，全程零垃圾回收器开销',
    ],
    advantage:
      '用编译期所有权、借用与生命周期类型系统在不引入任何运行时 GC 的前提下，从根源消灭悬空指针、双重释放与并发数据竞争。',
    pitfall:
      '严格的编译期借用检查拉高了学习门槛，表达环形图、侵入式双向链表等共享可变拓扑时需借助索引池、智能指针或显式隔离的 unsafe 块。',
    sim: {
      family: 'cell_strip',
      stripLabel: 'Rust 借用检查器 · 编译期所有权与生命周期契约',
      steps: [
        {
          status: '独占绑定 · let s1(Own) 获得堆缓冲区唯一所有权',
          cells: [
            { label: 'let s1(Own)', state: 'active', ptr: 'Owner' },
            { label: 'move→s2', state: 'normal' },
            { label: 's1 失效!', state: 'normal' },
            { label: '&s2 只读借用', state: 'normal' },
            { label: '作用域 Drop', state: 'normal' },
          ],
        },
        {
          status: '所有权转移 · move→s2 接管所有权，原 s1 被编译器静态置为失效',
          arc: [0, 1],
          cells: [
            { label: 'let s1(Own)', state: 'done' },
            { label: 'move→s2', state: 'swap', ptr: 'NewOwn' },
            { label: 's1 失效!', state: 'pruned', ptr: '禁止访问' },
            { label: '&s2 只读借用', state: 'normal' },
            { label: '作用域 Drop', state: 'normal' },
          ],
        },
        {
          status: '借用检查 · 派生不可变引用 &s2，编译期禁止并发可变别名修改',
          arc: [1, 3],
          cells: [
            { label: 'let s1(Own)', state: 'done' },
            { label: 'move→s2', state: 'active', ptr: '冻结写' },
            { label: 's1 失效!', state: 'pruned' },
            { label: '&s2 只读借用', state: 'active', ptr: '共享读' },
            { label: '作用域 Drop', state: 'normal' },
          ],
        },
        {
          status: '确定性析构 · 借用结束且 s2 离开作用域，自动插入 Drop 零开销释放',
          arc: [1, 4],
          cells: [
            { label: 'let s1(Own)', state: 'done' },
            { label: 'move→s2', state: 'done' },
            { label: 's1 失效!', state: 'pruned' },
            { label: '&s2 只读借用', state: 'done', ptr: '生命周期毕' },
            { label: '作用域 Drop', state: 'done', ptr: 'drop(s2)' },
          ],
        },
      ],
    },
  },
  'sys-25-riscv': {
    tag: '开源指令集',
    painPoint: 'x86 与 ARM 指令集受限于闭源商业授权与几十年历史包袱，自研芯片与学术微架构难以自由定制扩展。',
    formulaLatex: '\\text{ISA} = \\text{RV64I}_{\\text{base}} \\cup \\{\\text{M}, \\text{A}, \\text{F}, \\text{D}, \\text{V}, \\text{X}_{\\text{AI}}\\}',
    mechSteps: [
      '采用极其克制的 RV64I 精简整数基底作为不可删减的核心解码标准',
      '按芯片场景像乐高一样按需叠加乘除(M)、原子并发(A)等模块',
      '接入 RVV 可变长向量扩展（V），无须重写代码即可扩展至不同硬件位宽',
      '叠加定制 AI 矩阵加速扩展（X_AI），统一嵌入端侧设备与智算服务器生态',
    ],
    advantage: '彻底免专利授权、规范干净正交，极大加速定制芯片与开源芯片教学工具链迭代。',
    pitfall: '扩展组合碎片化可能导致二进制通用性挑战，需依靠 RVA 标准 Profile 约束生态碎片。',
    sim: {
      family: 'cell_strip',
      stripLabel: 'RISC-V 模块化指令集组合（Base + Standard Extensions）',
      steps: [
        {
          status: 'Step 1/4 · 锁定极简定长基础整数集 RV64I（仅约 40+ 核心指令）',
          cells: [
            { label: 'RV64I 基础', state: 'active', ptr: 'Base ISA' },
            { label: '+M 乘除', state: 'normal' },
            { label: '+A 原子', state: 'normal' },
            { label: '+V 向量', state: 'normal' },
            { label: '+X_AI 矩阵', state: 'normal' },
          ],
        },
        {
          status: 'Step 2/4 · 按芯片算力等级拼装硬件乘法(M)与多核原子指令(A)',
          arc: [0, 2],
          cells: [
            { label: 'RV64I 基础', state: 'done' },
            { label: '+M 乘除', state: 'active', ptr: 'ALU扩展' },
            { label: '+A 原子', state: 'active', ptr: '多核同步' },
            { label: '+V 向量', state: 'normal' },
            { label: '+X_AI 矩阵', state: 'normal' },
          ],
        },
        {
          status: 'Step 3/4 · 接入长度无关向量扩展 RVV，一份编译兼容多种矢量位宽',
          arc: [2, 3],
          cells: [
            { label: 'RV64I 基础', state: 'done' },
            { label: '+M 乘除', state: 'done' },
            { label: '+A 原子', state: 'done' },
            { label: '+V 向量', state: 'active', ptr: 'SIMD/Vector' },
            { label: '+X_AI 矩阵', state: 'normal' },
          ],
        },
        {
          status: 'Step 4/4 · 自定义 AI 张量指令协同合规 Profile，构建完整开放处理器生态',
          cells: [
            { label: 'RV64I 基础', state: 'done' },
            { label: '+M 乘除', state: 'done' },
            { label: '+A 原子', state: 'done' },
            { label: '+V 向量', state: 'done' },
            { label: '+X_AI 矩阵', state: 'done', ptr: 'Full SoC' },
          ],
        },
      ],
    },
  },
  'sys-26-npu-systolic': {
    tag: '脉动矩阵',
    painPoint: '大模型矩阵乘法反复从寄存器/缓存读写中间结果导致能效崩溃，“搬数功耗远大于计算功耗”。',
    formulaLatex: 'C_{i,j} = \\sum_{k} A_{i,k} B_{k,j} \\xrightarrow{\\text{Systolic PE}} \\text{Data Reuse } \\mathcal{O}(\\sqrt{M})',
    mechSteps: [
      '将权重块 W 预先固定（Weight-Stationary）装载进二维 PE 脉动计算阵列网格',
      '激活输入 X 从左边界按拍倾斜流入，每穿透一个 PE 即执行一次原位乘加 MAC',
      '部分和沿纵向相邻 PE 引脚直接“接力”向下流动，零中间 SRAM 往返开销',
      '阵波扫过整个阵列后在底边汇聚导出完整的低精度张量乘积矩阵结果',
    ],
    advantage: '用近邻互连彻底压低片上数据搬运能耗，算力密度与每瓦算力数十倍超越通用 CPU。',
    pitfall: '仅擅长规则稠密张量运算，遇到动态分支、稀疏不规则索引或小 Batch 时硬件利用率骤降。',
    sim: {
      family: 'grid_matrix',
      rowHeaders: ['R0', 'R1', 'R2', 'R3'],
      colHeaders: ['PE0', 'PE1', 'PE2', 'PE3'],
      matrix: [
        ['w₀₀', 'w₀₁', 'w₀₂', 'w₀₃'],
        ['w₁₀', 'w₁₁', 'w₁₂', 'w₁₃'],
        ['w₂₀', 'w₂₁', 'w₂₂', 'w₂₃'],
        ['Σ₀', 'Σ₁', 'Σ₂', 'Σ₃'],
      ],
      outLabels: ['波前激活', '斜向接力', '原位MAC', 'GEMM输出'],
      steps: [
        {
          status: 'Step 1/4 · 权重块常驻二维阵列，激活数据波从左上角首批脉冲注入',
          matrixFocus: [0, 0, 1, 1],
          highlightCells: [[0, 0, 'active']],
          outActiveIdx: 0,
        },
        {
          status: 'Step 2/4 · 计算波阵面斜向扩散至对角 PE，部分和直接接力传递免回写内存',
          matrixFocus: [0, 1, 2, 2],
          highlightCells: [[0, 2, 'active'], [1, 1, 'active'], [2, 0, 'active']],
          outActiveIdx: 1,
        },
        {
          status: 'Step 3/4 · 后半矩阵单元齐步乘加累积，每周期产出成百上千次原位 MAC',
          matrixFocus: [1, 2, 3, 3],
          highlightCells: [[1, 3, 'active'], [2, 2, 'active'], [2, 3, 'done']],
          outActiveIdx: 2,
        },
        {
          status: 'Step 4/4 · 阵列底部汇总寄存器导出完整低精度矩阵乘法结果',
          matrixFocus: [3, 0, 3, 3],
          highlightCells: [[3, 0, 'done'], [3, 1, 'done'], [3, 2, 'done'], [3, 3, 'done']],
          outActiveIdx: 3,
        },
      ],
    },
  },
  'sys-27-wasm-wasi': {
    tag: '轻量沙箱',
    painPoint: '容器虽然比虚拟机轻，但启动仍需百毫秒且绑定 Linux 内核，在边缘端与插件扩展中依然过重且难跨平台。',
    formulaLatex: '\\text{Addr}_{\\text{phys}} = \\text{Base}_{\\text{sandbox}} + \\text{clamp}(i + \\text{offset},\\; 0,\\; \\text{MemSize})',
    mechSteps: [
      '将 C/Rust/Go/Python 编译为指令紧凑且可校验的 Wasm 平台无关二进制模块',
      '运行时极速 JIT/AOT 加载并分配独立连续的线性内存（Linear Memory）沙箱',
      '任何越界读写与控制流篡改在硬件防护区和边界校验下瞬间安全拦截',
      '外部文件、网络与模型接口须通过 WASI 显式授予的能力句柄按需放行',
    ],
    advantage: '毫秒级冷启、默认无特权隔离且跨浏览器/边缘服务器/数据库插件通吃。',
    pitfall: '频繁跨越宿主与沙箱边界传递复杂大对象会产生序列化拷贝成本，需借助 Component Model。',
    sim: {
      family: 'pipeline_lanes',
      branchLabel: '基于能力的 WASI 零信任边界',
      stages: [
        { label: '多语言源码', sub: 'Rust/C/Py' },
        { label: 'Wasm 校验', sub: 'AOT 字节码' },
        { label: '线性内存箱', sub: '越界硬隔离' },
        { label: 'WASI 句柄', sub: '按授权运行' },
      ],
      steps: [
        { status: 'Step 1/4 · 多语言前端编译出确定性类型的 Wasm 通用模块', activeStage: 0, bypassActive: false },
        { status: 'Step 2/4 · 运行时毫秒级验证控制流完整性并生成本地安全机器码', activeStage: 1, bypassActive: true },
        { status: 'Step 3/4 · 程序严格困守独立线性内存地址空间，无法触碰宿主堆指针', activeStage: 2, bypassActive: true },
        { status: 'Step 4/4 · 仅凭显式注入的 WASI Capability 句柄合规访问指定目录或端口', activeStage: 3, bypassActive: true },
      ],
    },
  },
  'sys-28-io-uring': {
    tag: '双环零拷',
    painPoint: 'epoll 只告知就绪，每次真正读写仍须一次昂贵的系统调用跨越用户/内核边界，且文件异步支持薄弱。',
    formulaLatex: '\\text{User} \\xrightarrow{\\text{SQ Ring (无锁写)}} \\text{Kernel SQPOLL} \\xrightarrow{\\text{DMA}} \\text{CQ Ring (直读)}',
    mechSteps: [
      '应用启动时在用户态与内核态间 mmap 共享两片连续无锁环形缓冲区：SQ 与 CQ',
      '用户态批量将成百个网络或 NVMe 磁盘请求描述子（SQE）直接填入提交环 SQ',
      '内核 SQPOLL 线程自动轮询 SQ 并由硬件 DMA 完成异步 I/O，几乎零 syscall 切换',
      '完成状态（CQE）回写进 CQ 环，用户程序直接从共享内存零拷贝收割结果',
    ],
    advantage: '统一磁盘与网络真异步，用批处理共享环彻底突破高吞吐下的系统调用天花板。',
    pitfall: '早期内核版本的 io_uring 暴露出较多复杂内核安全面，生产环境常限制容器非特权启用或锁定现代内核。',
    sim: {
      family: 'ring_cluster',
      nodes: [
        { id: 'app', x: 0.16, y: 0.5, label: '用户态 App', sub: '批量提交', shape: 'rect' },
        { id: 'sq', x: 0.48, y: 0.2, label: 'SQ 提交环', sub: 'mmap共享', shape: 'rect' },
        { id: 'kern', x: 0.84, y: 0.5, label: '内核 / NVMe', sub: 'DMA 轮询', shape: 'rect' },
        { id: 'cq', x: 0.48, y: 0.8, label: 'CQ 完成环', sub: 'mmap共享', shape: 'rect' },
      ],
      edges: [
        { from: 'app', to: 'sq', label: '填 SQE' },
        { from: 'sq', to: 'kern', label: '免 syscall 轮询' },
        { from: 'kern', to: 'cq', label: '投递 CQE' },
        { from: 'cq', to: 'app', label: '无锁收割' },
      ],
      steps: [
        {
          status: 'Step 1/4 · 用户态无锁批量向共享提交环 SQ 写入多条 I/O 请求',
          activeNodes: ['app', 'sq'],
          activeEdges: [['app', 'sq']],
        },
        {
          status: 'Step 2/4 · 内核 SQPOLL 后台线程主动取走 SQE 并交由网卡或 NVMe 执行',
          activeNodes: ['kern'],
          doneNodes: ['app', 'sq'],
          activeEdges: [['sq', 'kern']],
        },
        {
          status: 'Step 3/4 · 异步 I/O 就绪后，内核把完成事件批量压入完成环 CQ',
          activeNodes: ['cq'],
          doneNodes: ['app', 'sq', 'kern'],
          activeEdges: [['kern', 'cq']],
        },
        {
          status: 'Step 4/4 · 应用直接读取共享内存中的 CQ 环头尾指针零拷贝收获结果',
          doneNodes: ['app', 'sq', 'kern', 'cq'],
          activeEdges: [['cq', 'app']],
        },
      ],
    },
  },
  'sys-29-mlir-triton': {
    tag: 'AI 编译栈',
    painPoint: '新算子每次都要靠顶尖专家用 CUDA C++ 手工手写微调共享内存，一旦换颗国产或新款芯片全部推倒重来。',
    formulaLatex: '\\text{Python/PyTorch} \\xrightarrow{\\text{Tile IR}} \\text{MLIR Dialect} \\xrightarrow{\\text{Coalesce + SharedMem}} \\text{PTX/NPU}',
    mechSteps: [
      '开发者用高层 Python / Triton 按二维数据分块（Block Tile）语义表达算子意图',
      '编译器下沉进入 MLIR 多层级中间表示，逐层展开张量算子融合（Kernel Fusion）',
      '编译后端自动规划硬件寄存器分块、共享内存无冲突排布（Swizzling）与矢量加载',
      '跨厂商生成直逼手写汇编水准的 GPU PTX 或各型 NPU 原生机器代码',
    ],
    advantage: '用数十行高层代码实现算子融合，大大降低对单一封闭算子库的绑定依赖。',
    pitfall: '针对高度奇异访存或全新片上异步拷贝指令时，仍需人工介入调优分块参数 Tile Size。',
    sim: {
      family: 'pipeline_lanes',
      stages: [
        { label: 'Triton DSL', sub: '块语义描述' },
        { label: 'MLIR IR', sub: '算子融合优化' },
        { label: '内存调度', sub: '防 Bank 冲突' },
        { label: '异构机器码', sub: 'GPU / NPU' },
      ],
      steps: [
        { status: 'Step 1/4 · 开发者以清晰分块语义编写高层融合计算核心代码', activeStage: 0 },
        { status: 'Step 2/4 · MLIR 多级方言管线消去多余 HBM 写回中间张量（Fusion）', activeStage: 1 },
        { status: 'Step 3/4 · 后端自动合并线程束访存并规划共享内存片上重排调度', activeStage: 2 },
        { status: 'Step 4/4 · 自动吐出媲美顶尖手调汇编的多种架构高精度二进制', activeStage: 3 },
      ],
    },
  },
  'sys-30-hbm-cxl': {
    tag: '破存储墙',
    painPoint: '大模型 Token 解码每生成一个字都要扫一遍全部参数，传统平面内存条位宽完全喂不饱恐怖的算力核心。',
    formulaLatex: '\\text{BW}_{\\text{HBM}} \\propto W_{\\text{1024-bit/stack}} \\times f_{\\text{TSV}}, \\quad \\text{Pool}_{\\text{CXL}} = \\bigcup_i \\text{Mem}_i',
    mechSteps: [
      '算力裸片正旁垂直堆叠多层 DRAM 晶圆，通过上千根 TSV 硅通孔互联（HBM）',
      '通过超宽 1024-bit 硅中介层通道向算力核以 TB/s 速率稳定泵送热点模型权重',
      '单卡显存容量逼近上限时，跨 PCIe 总线接入高速一致性协议 CXL 扩展内存池',
      '计算核、近存 HBM 与远端 CXL 池构成分层协同存储金字塔，彻底重塑体系边界',
    ],
    advantage: '从物理封装与总线协议两头夹击“冯·诺依曼存储墙”，支撑超大上下文并发服务。',
    pitfall: 'TSV 封装与良率成本极为高昂，且跨 CXL 访问仍存在数百纳秒微延迟须软件预取掩盖。',
    sim: {
      family: 'tree_graph',
      nodes: [
        { id: 'core', x: 0.16, y: 0.5, label: 'Tensor 核心', sub: '算力吞吐', shape: 'rect' },
        { id: 'hbm', x: 0.48, y: 0.24, label: 'HBM3E 堆叠', sub: 'TSV TB/s', shape: 'rect' },
        { id: 'cxl', x: 0.48, y: 0.78, label: 'CXL 3.0 交换', sub: '一致性总线', shape: 'rect' },
        { id: 'pool', x: 0.84, y: 0.65, label: '集群内存池', sub: '海量容量', shape: 'rect' },
      ],
      edges: [
        { from: 'hbm', to: 'core', label: '1024b 超宽' },
        { from: 'core', to: 'cxl', label: 'PCIe 6.0' },
        { from: 'cxl', to: 'pool', label: 'KV 分层卸载' },
      ],
      steps: [
        {
          status: 'Step 1/4 · 热点模型权重驻留近邻 3D 堆叠 HBM，经超宽位宽总线高速喂给算力核',
          activeNodes: ['hbm', 'core'],
          activeEdges: [['hbm', 'core']],
        },
        {
          status: 'Step 2/4 · 突发并发导致本地显存吃紧，通过 CXL 协议一致性访问总线外延',
          activeNodes: ['core', 'cxl'],
          doneNodes: ['hbm'],
          activeEdges: [['core', 'cxl']],
        },
        {
          status: 'Step 3/4 · 将冷 KV Cache 与大型嵌入表无拷贝透明卸载到共享集群内存池',
          activeNodes: ['cxl', 'pool'],
          doneNodes: ['hbm', 'core'],
          activeEdges: [['cxl', 'pool']],
        },
        {
          status: 'Step 4/4 · 高带宽近存 + 大容量池化内存协同，打破 AI 时代存储墙瓶颈',
          doneNodes: ['core', 'hbm', 'cxl', 'pool'],
          activeEdges: [['hbm', 'core'], ['cxl', 'pool']],
        },
      ],
    },
  },
};
