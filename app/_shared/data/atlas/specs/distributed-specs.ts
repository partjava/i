import type { AtlasMilestoneSpec } from '../types';

export const DISTRIBUTED_MILESTONE_SPECS: Record<string, AtlasMilestoneSpec> = {
  'dist-01-lamport-clock': {
    tag: '因果偏序',
    painPoint:
      '跨机器石英钟存在毫秒级晶振漂移，NTP 同步无法消除网络抖动误差，单靠物理挂钟无法判定跨节点事件的真实先后因果。',
    formulaLatex: 'a \\to b \\implies L(a) < L(b), \\quad L_j = \\max(L_j, t_m) + 1',
    mechSteps: [
      'Node A 发生本地事件并递增逻辑时钟 L=1，随消息附带时间戳 send(1) 发往 Node B',
      'Node B 收到消息后取本地时钟与消息时间戳最大值再加一：L = max(0, 1) + 1 = 2',
      'Node B 触发下游调用并将更新后的逻辑时钟随消息 send(2) 传递至 Node C',
      'Node C 原本地时钟已推进至 4，接收后算得 max(4, 2) + 1 = 5，严格确立 A ≺ B ≺ C 因果序',
    ],
    advantage: '无需任何昂贵原子钟硬件，仅凭单调递增整数捎带即可建立全集群统一的因果偏序（Happens-Before）与确定性全序。',
    pitfall: 'L(a) < L(b) 不能反推出 a → b（单标量无法区分因果先后与真正并发），检测并发写冲突需升级为向量时钟（Vector Clock）。',
    sim: {
      family: 'protocol_ladder',
      lanes: ['Node A', 'Node B', 'Node C'],
      messages: [
        { from: 0, to: 1, label: 'A: L=1 send(1)', state: 'active' },
        { from: 1, to: 0, label: 'B: max(0,1)+1=2', state: 'done' },
        { from: 1, to: 2, label: 'B send(2)', state: 'active' },
        { from: 2, to: 1, label: 'C: max(4,2)+1=5', state: 'done' },
      ],
      steps: [
        {
          status: 'Step 1 · Node A 递增本地时钟 L=1，向 Node B 发送携带时间戳消息 send(1)',
          messageIdx: 0,
        },
        {
          status: 'Step 2 · Node B 按规则对齐时钟：L_B = max(0, 1) + 1 = 2',
          messageIdx: 1,
        },
        {
          status: 'Step 3 · Node B 继续向外传播因果链，发送携带时间戳消息 B send(2)',
          messageIdx: 2,
        },
        {
          status: 'Step 4 · Node C(L=4) 融合消息得 max(4, 2) + 1 = 5，锁定跨节点因果偏序',
          messageIdx: 3,
        },
      ],
    },
  },

  'dist-02-two-phase': {
    tag: '原子两阶段',
    painPoint:
      '跨库拆分后单机 ACID 事务边界失效，若网络半途超时导致一端扣款成功、另一端入账失败，账务数据将发生永久性不一致。',
    formulaLatex: '\\text{Commit} \\iff \\bigwedge_{i=1}^{N} \\text{Vote}_i = \\text{YES}',
    mechSteps: [
      '投票阶段开启：Coordinator 向所有参与者分片广播 1. Prepare? 询问能否提交并预留锁资源',
      'DB Shard 1 执行本地事务并刷盘 Undo/Redo 日志，锁定行记录后回复 Shard1 Vote YES',
      'DB Shard 2 同样完成预写日志持久化与资源锁定，向协调者返回 Shard2 Vote YES',
      '提交阶段裁决：全票通过后 Coordinator 持久化决定并下发 2. Global COMMIT，各分片释放锁完成原子提交',
    ],
    advantage: '语义直观严谨，强力保证跨节点分布式事务“要么全提交、要么全回滚”的强原子性，成为 XA 事务标准基石。',
    pitfall: '属于同步阻塞协议，持有数据库行锁跨越两次网络 RTT；若 Coordinator 在发 Commit 前宕机，参与者将陷入长时锁死阻塞。',
    sim: {
      family: 'protocol_ladder',
      lanes: ['Coordinator', 'DB Shard 1', 'DB Shard 2'],
      messages: [
        { from: 0, to: 2, label: '1. Prepare?', state: 'active' },
        { from: 1, to: 0, label: 'Shard1 Vote YES', state: 'done' },
        { from: 2, to: 0, label: 'Shard2 Vote YES', state: 'done' },
        { from: 0, to: 2, label: '2. Global COMMIT', state: 'done' },
      ],
      steps: [
        {
          status: 'Step 1 · 准备阶段：Coordinator 向各数据分片广播 1. Prepare? 预提交请求',
          messageIdx: 0,
        },
        {
          status: 'Step 2 · DB Shard 1 刷盘 Redo/Undo 日志并锁定记录，回复 Shard1 Vote YES',
          messageIdx: 1,
        },
        {
          status: 'Step 3 · DB Shard 2 校验约束无冲突并写妥预备日志，回复 Shard2 Vote YES',
          messageIdx: 2,
        },
        {
          status: 'Step 4 · 全票达成一致，Coordinator 下发 2. Global COMMIT 完成跨库原子提交',
          messageIdx: 3,
        },
      ],
    },
  },

  'dist-03-paxos': {
    tag: '多数派共识',
    painPoint:
      '异步网络中消息可能无限延迟、重复或乱序且节点随时崩溃，主从硬切换极易出现双主“脑裂”写入两份冲突历史。',
    formulaLatex: '|Q_1| + |Q_2| > N \\implies Q_1 \\cap Q_2 \\neq \\emptyset \\;(|Q| = \\lfloor N/2 \\rfloor + 1)',
    mechSteps: [
      'Phase 1a：Proposer 生成全局递增提案号 n=8，向多数派 Acceptor 发送 Prepare(n=8) 抢占轮次',
      'Phase 1b：Acceptor Q1/Q2 承诺不再响应小于 8 的旧提案，并返回已接受的最大编号值 Promise(n=8)',
      'Phase 2a：收齐多数派承诺后，Proposer 按最高历史值约束锁定提案内容并发出 Accept(8, v)',
      'Phase 2b：多数派校验未见更高提案号后落盘批准，达成 Accepted 多数派选定，决议值永久不可篡改',
    ],
    advantage: '利用任意两个多数派必有交集的鸽巢原理，在容忍少数节点宕机与网络乱序下严密证明了安全性（Safety）。',
    pitfall: '多 Proposer 并发抢占提案号易陷入活锁（Livelock），且 Basic Paxos 到工程级 Multi-Paxos 日志连续复制存在巨大实现鸿沟。',
    sim: {
      family: 'protocol_ladder',
      lanes: ['Proposer', 'Acceptor Q1', 'Acceptor Q2'],
      messages: [
        { from: 0, to: 2, label: 'Prepare(n=8)', state: 'active' },
        { from: 1, to: 0, label: 'Promise(n=8)', state: 'done' },
        { from: 0, to: 2, label: 'Accept(8, v)', state: 'active' },
        { from: 2, to: 0, label: 'Accepted 多数派选定', state: 'done' },
      ],
      steps: [
        {
          status: 'Step 1 · Phase 1a：Proposer 携带递增提案号广播 Prepare(n=8)',
          messageIdx: 0,
        },
        {
          status: 'Step 2 · Phase 1b：多数派封存旧轮次并返回 Promise(n=8) 承诺',
          messageIdx: 1,
        },
        {
          status: 'Step 3 · Phase 2a：Proposer 依据历史最高值约束发起 Accept(8, v)',
          messageIdx: 2,
        },
        {
          status: 'Step 4 · Phase 2b：多数派落盘确认，达成 Accepted 多数派选定',
          messageIdx: 3,
        },
      ],
    },
  },

  'dist-04-cap': {
    tag: '不可能三角',
    painPoint:
      '早期分布式设计常幻想同时拥有单机强一致、100% 读写可用与跨机房断网容错，缺乏数学边界指导架构取舍。',
    formulaLatex: '\\text{Partition}(P) \\implies \\neg\\big(\\text{Linearizability}(C) \\land \\text{Availability}(A)\\big)',
    mechSteps: [
      '光纤链路完好时，Node C、Node A 与 Replica B 实时同步心跳与状态，强一致与可用性兼得',
      '跨机房光缆中断触发网络分区 P（Node A ↔ Replica B 失联），写请求打入主侧后无法同步至隔离副本',
      '选择 CP 路线（如 ZooKeeper/etcd）：隔离侧与未达多数派分区拒写保一致，宁可报错也不返回脏旧数据',
      '选择 AP 路线（如 Dynamo/Cassandra）：允许分区两侧各自接单写入产生短暂分叉，待网络恢复后再行合并',
    ],
    advantage: '一针见血划定分布式容错理论上限，促使工业界清晰分化出 CP 强一致底座与 AP 最终一致高可用存储两大流派。',
    pitfall: '切忌误读为“平时也要三选二”——无网络分区时 C 与 A 完全可以兼顾，真正日常权衡的是延迟与一致性（PACELC）。',
    sim: {
      family: 'ring_cluster',
      nodes: [
        { id: 'c', x: 0.5, y: 0.18, label: 'Node C', sub: '协调仲裁节点', shape: 'circle' },
        { id: 'a', x: 0.2, y: 0.76, label: 'Node A', sub: 'CP/AP 写入端', shape: 'circle' },
        { id: 'b', x: 0.8, y: 0.76, label: 'Replica B', sub: '分区隔离副本', shape: 'circle' },
      ],
      edges: [
        { from: 'c', to: 'a', label: '多数派连通' },
        { from: 'a', to: 'b', label: '跨机房光纤' },
        { from: 'b', to: 'c', label: '副本复制链路', dashed: true },
      ],
      steps: [
        {
          status: 'Step 1 · 网络健康态：Node C / Node A / Replica B 全互联同步',
          activeNodes: ['c', 'a', 'b'],
          activeEdges: [
            ['c', 'a'],
            ['a', 'b'],
            ['b', 'c'],
          ],
        },
        {
          status: 'Step 2 · 网络分区 P 发生：Node A ↔ Replica B 链路中断，状态同步受阻',
          activeNodes: ['c', 'a'],
          warnNodes: ['b'],
          activeEdges: [['c', 'a']],
          cutEdge: ['a', 'b'],
        },
        {
          status: 'Step 3 · CP 拒写保一致：阻断失联副本服务，确保全局线性一致性零脏读',
          doneNodes: ['c', 'a'],
          warnNodes: ['b'],
          activeEdges: [['c', 'a']],
          cutEdge: ['a', 'b'],
        },
        {
          status: 'Step 4 · AP 允许短暂分叉：分区两侧同时放行读写保可用，恢复后异步收敛',
          activeNodes: ['a', 'b'],
          doneNodes: ['c'],
          cutEdge: ['a', 'b'],
        },
      ],
    },
  },

  'dist-05-consistent-hash': {
    tag: '虚拟节点环',
    painPoint:
      '传统 hash(key) mod N 在增删任意一台缓存节点时会导致近乎 100% 映射失效，瞬间引发穿透到底层数据库的缓存雪崩。',
    formulaLatex: 'h(k) \\in [0, 2^{32}-1), \\quad \\mathbb{E}[\\Delta \\text{Keys}] = \\frac{K}{N + 1}',
    mechSteps: [
      '将物理节点 N1(0°)、N2(110°)、N3(220°) 经哈希函数映射至首尾闭合的 2^32 整数圆环空间',
      '读写请求计算 Key K 哈希位置后，沿圆环顺时针查找首个落点节点 N2(110°) 完成确定性路由',
      '集群扩容插入虚拟节点 VNode N4(300°)，精准接管 N3(220°) 至 N4(300°) 弧段内的局部键空间',
      '仅需迁移约 1/N 比例相邻切片数据，其余弧段（如 Key K → N2）映射丝毫不变，平滑消除扩缩容抖动',
    ],
    advantage: '将节点变动的数据搬迁代价从全量级 O(K) 压缩至理论下界 O(K/N)，配合虚拟节点彻底抹平数据倾斜热点。',
    pitfall: '物理节点较少且未配置足够多虚拟节点（VNodes）时，圆环弧长分布不均仍会导致个别实例负载翻倍甚至级联过载。',
    sim: {
      family: 'ring_cluster',
      nodes: [
        { id: 'n1', x: 0.5, y: 0.16, label: 'N1(0°)', sub: '环起点分片', shape: 'circle' },
        { id: 'k', x: 0.79, y: 0.32, label: 'Key K', sub: '顺时针寻址', shape: 'rect' },
        { id: 'n2', x: 0.82, y: 0.65, label: 'N2(110°)', sub: '命中目标节点', shape: 'circle' },
        { id: 'n3', x: 0.28, y: 0.79, label: 'N3(220°)', sub: '存量分片节点', shape: 'circle' },
        { id: 'n4', x: 0.19, y: 0.36, label: 'VNode N4(300°)', sub: '新扩容虚拟节点', shape: 'circle' },
      ],
      edges: [
        { from: 'n1', to: 'k', label: 'hash(K)' },
        { from: 'k', to: 'n2', label: '顺时针路由' },
        { from: 'n2', to: 'n3' },
        { from: 'n3', to: 'n4', label: '扩容插入', dashed: true },
        { from: 'n4', to: 'n1', label: '仅迁 1/N 键' },
      ],
      steps: [
        {
          status: 'Step 1 · 构建哈希环：N1(0°)、N2(110°)、N3(220°) 均匀锚定圆环空间',
          doneNodes: ['n1', 'n2', 'n3'],
        },
        {
          status: 'Step 2 · 顺时针寻址：Key K 落入 (0°, 110°) 区间，顺时针命中 N2(110°)',
          activeNodes: ['k', 'n2'],
          doneNodes: ['n1', 'n3'],
          activeEdges: [
            ['n1', 'k'],
            ['k', 'n2'],
          ],
        },
        {
          status: 'Step 3 · 节点扩容：VNode N4(300°) 切入 N3 与 N1 之间分担负载',
          activeNodes: ['n4', 'n1'],
          doneNodes: ['n2', 'n3', 'k'],
          activeEdges: [
            ['n3', 'n4'],
            ['n4', 'n1'],
          ],
        },
        {
          status: 'Step 4 · 最小化迁移完成：仅 1/N 邻域键重平衡，Key K → N2 缓存保持零失效',
          doneNodes: ['n1', 'k', 'n2', 'n3', 'n4'],
          activeEdges: [
            ['k', 'n2'],
            ['n4', 'n1'],
          ],
        },
      ],
    },
  },

  'dist-06-gfs': {
    tag: '分块三副本',
    painPoint:
      '早期存储依赖天价小型机 RAID 磁盘阵列，面对数千台廉价服务器每日必发的硬盘损坏与大文件高并发吞吐束手无策。',
    formulaLatex: '\\text{Chunk} = 64\\text{ MB}, \\quad R_{\\text{replicas}} = 3, \\quad \\text{Meta} \\perp \\text{DataFlow}',
    mechSteps: [
      '控制流解耦：Client 仅向单 Master(元数据) 请求文件名对应的 64MB Chunk 句柄与三副本节点清单并缓存在本地',
      '数据流直连：Client 绕开 Master，将 64MB 数据块沿最近网络拓扑直推 ChunkSrv 1 → ChunkSrv 2 → ChunkSrv 3 链式流水线',
      '主副本定序：持有租约（Lease）的 Primary ChunkSrv 1 分配确定性追加偏移，通知从副本按完全一致顺序落盘',
      '软件自愈容错：三副本全部校验和确认后返回成功；一旦某台机器掉线，Master 自动调度后台重复制补齐三副本',
    ],
    advantage: '控制面与数据面彻底分离消除单点带宽瓶颈，利用链式全双工流水线跑满网卡，让廉价商用硬件承载 EB 级数据。',
    pitfall: '单 Master 内存维护全量元数据限制了海量小文件数目，且宽松的追加一致性下客户端需自行处理重复记录与填充块。',
    sim: {
      family: 'tree_graph',
      nodes: [
        { id: 'client', x: 0.22, y: 0.24, label: 'Client', sub: '控制/数据分流', shape: 'rect' },
        { id: 'master', x: 0.76, y: 0.24, label: 'Master(元数据)', sub: '命名空间与租约', shape: 'rect' },
        { id: 'cs1', x: 0.2, y: 0.76, label: 'ChunkSrv 1', sub: 'Primary 64MB', shape: 'rect' },
        { id: 'cs2', x: 0.5, y: 0.76, label: 'ChunkSrv 2', sub: '链式副本 #2', shape: 'rect' },
        { id: 'cs3', x: 0.8, y: 0.76, label: 'ChunkSrv 3', sub: '链式副本 #3', shape: 'rect' },
      ],
      edges: [
        { from: 'client', to: 'master', label: '轻量查元数据', dashed: true },
        { from: 'client', to: 'cs1', label: '64MB 直连数据流' },
        { from: 'cs1', to: 'cs2', label: '流水线转发' },
        { from: 'cs2', to: 'cs3', label: '链式三副本' },
        { from: 'master', to: 'cs1', label: 'Lease 授权', dashed: true },
      ],
      steps: [
        {
          status: 'Step 1 · 控制面寻址：Client 向 Master(元数据) 获取 Chunk 位置与主副本租约',
          activeNodes: ['client', 'master'],
          activeEdges: [
            ['client', 'master'],
            ['master', 'cs1'],
          ],
        },
        {
          status: 'Step 2 · 数据面直推：64MB 分块沿 ChunkSrv 1 → ChunkSrv 2 → ChunkSrv 3 全速流水线传输',
          activeNodes: ['client', 'cs1', 'cs2', 'cs3'],
          doneNodes: ['master'],
          activeEdges: [
            ['client', 'cs1'],
            ['cs1', 'cs2'],
            ['cs2', 'cs3'],
          ],
        },
        {
          status: 'Step 3 · 顺序追加写：Primary ChunkSrv 1 排定写入序号，驱动从副本原子落盘',
          activeNodes: ['cs1', 'cs2', 'cs3'],
          doneNodes: ['client', 'master'],
          activeEdges: [
            ['cs1', 'cs2'],
            ['cs2', 'cs3'],
          ],
        },
        {
          status: 'Step 4 · 三副本持久化完成：校验和就绪，单盘损坏由 Master 后台自动重复制修复',
          doneNodes: ['client', 'master', 'cs1', 'cs2', 'cs3'],
          activeEdges: [['client', 'cs1']],
        },
      ],
    },
  },

  'dist-07-mapreduce': {
    tag: '算力追数据',
    painPoint:
      'PB 级原始网页若经网络拉取到集中式计算集群，千兆交换机带宽瞬间打满，且手写跨千台机器的重试与聚合极易出错。',
    formulaLatex: '\\text{Map}(k_1, v_1) \\to \\text{list}(k_2, v_2) \\xrightarrow{\\text{Shuffle}} \\text{Reduce}(k_2, \\text{list}(v_2))',
    mechSteps: [
      '本地切片调度：将大文件切分为 Input Splits，优先把计算任务调度到存有该 GFS 分块的同机节点就近读取',
      '并行映射阶段：数千个 Worker 并发执行无共享 Map(k,v) 函数，提取中间键值对并在本地环形缓冲区预排序合并',
      '跨网洗牌分区：Shuffle 按键分区（hash(k) mod R）将相同 Key 的中间数据远程拉取并外排归并到对应 Reducer',
      '汇总容错落盘：Reduce 聚合遍历同键列表生成最终结果写入 HDFS/GFS 输出；慢节点自动触发推测执行（Speculative Execution）',
    ],
    advantage: '确立“移动计算比移动数据更划算”铁律，以两个纯函数原语彻底屏蔽了分布式分片、容错重跑与负载均衡细节。',
    pitfall: '每轮 MapReduce 中间结果均需强制刷写本地磁盘与 HDFS，面对多轮迭代机器学习与低延迟交互查询时 I/O 开销沉重。',
    sim: {
      family: 'tree_graph',
      nodes: [
        { id: 'input', x: 0.16, y: 0.28, label: 'Input Splits', sub: '本地数据分片', shape: 'rect' },
        { id: 'map', x: 0.48, y: 0.24, label: 'Map(k,v)', sub: '就近并行提取', shape: 'rect' },
        { id: 'shuffle', x: 0.32, y: 0.74, label: 'Shuffle 按键分区', sub: 'hash(k) 排序拉取', shape: 'rect' },
        { id: 'reduce', x: 0.64, y: 0.74, label: 'Reduce 聚合', sub: '同 Key 归并计算', shape: 'rect' },
        { id: 'output', x: 0.84, y: 0.32, label: 'HDFS/GFS 输出', sub: '全局持久化结果', shape: 'rect' },
      ],
      edges: [
        { from: 'input', to: 'map', label: '本地零跨网读' },
        { from: 'map', to: 'shuffle', label: '溢写分区排序' },
        { from: 'shuffle', to: 'reduce', label: '网络拉取同键' },
        { from: 'reduce', to: 'output', label: '原子重命名输出' },
      ],
      steps: [
        {
          status: 'Step 1 · 数据本地性调度：Input Splits 在存储同机拉起计算任务',
          activeNodes: ['input'],
        },
        {
          status: 'Step 2 · Map 并行映射：各节点独立执行 Map(k,v) 输出中间键值对',
          activeNodes: ['map'],
          doneNodes: ['input'],
          activeEdges: [['input', 'map']],
        },
        {
          status: 'Step 3 · Shuffle 按键分区：按 hash(k) 跨节点洗牌归拢相同 Key 数据流',
          activeNodes: ['shuffle'],
          doneNodes: ['input', 'map'],
          activeEdges: [['map', 'shuffle']],
        },
        {
          status: 'Step 4 · Reduce 聚合落盘：汇总结果安全写入 HDFS/GFS 输出目录',
          activeNodes: ['reduce', 'output'],
          doneNodes: ['input', 'map', 'shuffle'],
          activeEdges: [
            ['shuffle', 'reduce'],
            ['reduce', 'output'],
          ],
        },
      ],
    },
  },

  'dist-08-dynamo': {
    tag: '无主高可用',
    painPoint:
      '电商大促洪峰下传统主从数据库一旦主节点抖动或跨机房网络闪断便拒绝加购写入，直接造成巨额订单流失。',
    formulaLatex: 'R + W > N \\implies \\text{Read Quorum} \\cap \\text{Write Quorum} \\neq \\emptyset',
    mechSteps: [
      '无主对等路由：任意节点可充当 Coordinator，按一致性哈希顺时针选出 N=3 个偏好列表副本发起并行写',
      '可调写法定数：只要收到 W=2 个副本落盘确认即刻向客户端返回写入成功，故障节点由 Hinted Handoff 临时托管',
      '读写交集保鲜：读取时并行查询 R=2 个副本，因 R + W > N（2 + 2 > 3）必与最新写入集合相交，获知最新数据版本',
      '向量时钟收敛：网络分区引发的并发多版本由 Vector Clock 保留因果分支交客户端合并，后台以 Merkle 树反熵对齐',
    ],
    advantage: '全对称去中心化架构实现“永远可写（Always-Writable）”极致可用性，支持业务按需灵活调节 N/W/R 延迟与一致性配比。',
    pitfall: '将多版本并发冲突消解（如购物车并集合并）上推给业务层或采用简单 LWW（最后写入胜出），存在静默覆盖风险。',
    sim: {
      family: 'ring_cluster',
      nodes: [
        { id: 'coord', x: 0.5, y: 0.17, label: 'Coord N1', sub: '协调写副本 #1', shape: 'circle' },
        { id: 'rep2', x: 0.82, y: 0.43, label: 'Replica N2', sub: '顺时针副本 #2', shape: 'circle' },
        { id: 'rep3', x: 0.69, y: 0.8, label: 'Replica N3', sub: '顺时针副本 #3', shape: 'circle' },
        { id: 'hint', x: 0.31, y: 0.8, label: 'Hinted N4', sub: '临时兜底移交', shape: 'circle' },
        { id: 'vclock', x: 0.18, y: 0.43, label: 'Quorum 仲裁', sub: 'W=2, R=2 (N=3)', shape: 'rect' },
      ],
      edges: [
        { from: 'vclock', to: 'coord', label: 'Put/Get(k)' },
        { from: 'coord', to: 'rep2', label: '顺时针复制 #2' },
        { from: 'rep2', to: 'rep3', label: '顺时针复制 #3' },
        { from: 'rep3', to: 'hint', label: 'Hinted Handoff', dashed: true },
        { from: 'rep2', to: 'vclock', label: 'Quorum 交集', dashed: true },
      ],
      steps: [
        {
          status: 'Step 1 · 偏好列表定位：Coordinator 沿哈希环顺时针锁定 N=3 副本集合',
          activeNodes: ['coord', 'rep2', 'rep3'],
          activeEdges: [
            ['coord', 'rep2'],
            ['rep2', 'rep3'],
          ],
        },
        {
          status: 'Step 2 · 写入法定人数达成：Coord N1 + Replica N2 落盘即满足 W=2 极速返回',
          doneNodes: ['coord', 'rep2'],
          warnNodes: ['rep3'],
          activeNodes: ['hint'],
          activeEdges: [
            ['coord', 'rep2'],
            ['rep3', 'hint'],
          ],
        },
        {
          status: 'Step 3 · 读取法定人数交叉：R=2 命中最新副本 N2，R+W>N 确保读到最新写入',
          activeNodes: ['vclock', 'coord', 'rep2'],
          doneNodes: ['hint'],
          activeEdges: [
            ['vclock', 'coord'],
            ['rep2', 'vclock'],
          ],
        },
        {
          status: 'Step 4 · 向量时钟合并与反熵：Vector Clock 归并并发分支，Merkle 树后台修复 N3',
          doneNodes: ['coord', 'rep2', 'rep3', 'hint', 'vclock'],
          activeEdges: [
            ['coord', 'rep2'],
            ['rep2', 'rep3'],
          ],
        },
      ],
    },
  },

  'dist-09-bigtable': {
    tag: '日志结构树',
    painPoint:
      '传统 B+ 树面对每秒百万级随机键值写入会触发频繁页分裂与磁盘磁头随机寻道，写吞吐骤降一至两个数量级。',
    formulaLatex: '\\text{Write}: \\text{WAL} + \\text{MemTable} \\xrightarrow{\\text{Flush}} L_0 \\xrightarrow{\\text{Compact}} L_k \\;\\text{SSTable}',
    mechSteps: [
      '预写日志防丢：随机变更先顺序追加写入磁盘 WAL 预写日志，保障节点断电重启后内存状态可无损重放',
      '内存跳表吸收：键值同步插入有序内存 MemTable（SkipList/BTree），将昂贵随机磁盘 I/O 转化为微秒级内存操作',
      '批量冻结刷盘：MemTable 达到阈值后切换为 Immutable 状态，后台顺序刷写生成不可变有序块文件 Flush SSTable',
      '分层归并瘦身：后台 Compaction 归并线程多路合并多层 SSTable，清理覆盖旧版本与删除墓碑，配合布隆过滤器加速点查',
    ],
    advantage: '化随机写为纯顺序写，吃满 SSD/HDD 顺序带宽上限，奠定 HBase、RocksDB 及现代分布式宽表与时序引擎标准内核。',
    pitfall: '存在固有的读放大（需跨多层查找）与后台 Compaction 写放大毛刺，高负载下若归并跟不上写入将触发 Write Stall 限速。',
    sim: {
      family: 'pipeline_lanes',
      stages: [
        { label: 'WAL 预写日志', sub: '磁盘顺序追加防崩' },
        { label: '内存 MemTable', sub: '跳表有序高速写入' },
        { label: 'Flush SSTable', sub: '不可变有序块落盘' },
        { label: '后台 Compaction 归并', sub: '多路合并回收墓碑' },
      ],
      branchLabel: 'BloomFilter + 稀疏索引拦截无效磁盘读',
      steps: [
        {
          status: 'Step 1 · 崩溃恢复保障：写请求首先顺序追加至 WAL 预写日志',
          activeStage: 0,
        },
        {
          status: 'Step 2 · 内存高速写入：键值有序写入内存 MemTable 跳表结构',
          activeStage: 1,
        },
        {
          status: 'Step 3 · 顺序刷盘：冻结满额内存表，整批顺序写出不可变 Flush SSTable',
          activeStage: 2,
        },
        {
          status: 'Step 4 · 后台 Compaction 归并多层文件，配合布隆过滤器维持高速读取',
          activeStage: 3,
          bypassActive: true,
        },
      ],
    },
  },

  'dist-10-kafka': {
    tag: '顺序追加流',
    painPoint:
      '传统消息中间件为每条消息维护复杂内存索引与消费状态删除逻辑，堆积百万消息后随机磁盘读写与 JVM GC 令吞吐断崖下跌。',
    formulaLatex: 'T_{\\text{append}} = O(1), \\quad \\text{Throughput} = \\min(\\text{Disk}_{\\text{seq}}, \\text{NIC}_{\\text{zero-copy}})',
    mechSteps: [
      '分区顺序日志：每个 Topic Partition 抽象为只追加不可变日志序列，已有消息按偏移量 off=0..3 紧密顺序排列',
      '尾部常数追加：Producer Append 批量压缩消息仅在日志末尾 off=4(New) 顺序写入 OS PageCache，时间复杂度恒为 O(1)',
      '消费位点解耦：Broker 不删除已读数据，Consumer A 仅维护自身 Offset 游标推进，天然支持多消费组独立回放历史流',
      '内核级零拷贝：通过 sendfile 系统调用将 PageCache 页直接 DMA 传输至网卡缓冲区，彻底省去用户态内存拷贝与切换',
    ],
    advantage: '顺序磁盘写叠加操作系统页缓存与零拷贝网络栈，单机即可压榨出每秒百万级事件吞吐，成为实时数据流大动脉。',
    pitfall: '仅保证单 Partition 内部严格有序，跨分区无全局顺序；且 Partition 数量过多会使底层刷盘退化为随机 I/O 并拖慢重平衡。',
    sim: {
      family: 'cell_strip',
      stripLabel: 'Partition-0 顺序追加日志 (OS PageCache → sendfile 零拷贝)',
      steps: [
        {
          status: 'Step 1 · 分区日志就绪：Consumer A 正在消费 off=1，Producer 对准日志末尾',
          cells: [
            { label: 'off=0', state: 'done' },
            { label: 'off=1', state: 'active', ptr: 'Consumer A' },
            { label: 'off=2', state: 'done' },
            { label: 'off=3', state: 'done', ptr: 'LEO=3' },
            { label: 'off=4(New)', state: 'normal', ptr: 'Producer Append' },
          ],
        },
        {
          status: 'Step 2 · 顺序批量追加：Producer Append 以 O(1) 顺序写入尾部槽位 off=4(New)',
          cells: [
            { label: 'off=0', state: 'done' },
            { label: 'off=1', state: 'done' },
            { label: 'off=2', state: 'active', ptr: 'Consumer A' },
            { label: 'off=3', state: 'done' },
            { label: 'off=4(New)', state: 'swap', ptr: 'Producer Append' },
          ],
          arc: [3, 4],
        },
        {
          status: 'Step 3 · ISR 副本同步推进高水位 HW=4，Consumer A 游标顺序滑向新批次',
          cells: [
            { label: 'off=0', state: 'done' },
            { label: 'off=1', state: 'done' },
            { label: 'off=2', state: 'done' },
            { label: 'off=3', state: 'active', ptr: 'Consumer A' },
            { label: 'off=4(New)', state: 'done', ptr: 'HW=4 可见' },
          ],
          arc: [2, 3],
        },
        {
          status: 'Step 4 · sendfile 零拷贝投递：Consumer A 直接从内核页缓存拉取 off=4(New)',
          cells: [
            { label: 'off=0', state: 'done' },
            { label: 'off=1', state: 'done' },
            { label: 'off=2', state: 'done' },
            { label: 'off=3', state: 'done' },
            { label: 'off=4(New)', state: 'active', ptr: 'Consumer A · 零拷贝' },
          ],
          arc: [3, 4],
        },
      ],
    },
  },

  'dist-11-spanner': {
    tag: '全球强一致',
    painPoint:
      'NoSQL 虽能跨洲扩展却丢失了跨分片事务与强一致语义，而传统分布式数据库因节点时钟偏差无法实现无锁快照外部一致读。',
    formulaLatex: 'e_1 <_{\\text{real}} e_2 \\implies s_1 < s_2 \\;\\big(\\text{TrueTime } [t - \\varepsilon, t + \\varepsilon],\\; \\Delta t_{\\text{wait}} = 2\\varepsilon\\big)',
    mechSteps: [
      '分布式锁与复制：Coord Leader 通过两阶段锁 Acquire Locks 协调跨分片读写，并在分片内依托 Paxos Group 保障高可用',
      '物理时钟定界：调用机房 GPS 与铷原子钟驱动的 TrueTime API，获取带有严格物理误差上界的时间区间 TT.now() = [t-ε, t+ε]',
      '提交等待消解不确定性：选定提交时间戳 s ≥ t+ε 后执行 Commit Wait 2ε，静默等待真实物理时间绝对跨过 s',
      '外部一致性达成：复制提交日志至 Paxos Group 后对外释放结果，全球任意地区只读事务按时间戳快照即可无锁读取强一致最新态',
    ],
    advantage: '用硬件原子钟将时钟误差显式量化进协议（ε 通常仅 1~7ms），在横跨大洲规模上首次统一了关系型 SQL 与外部线性一致性。',
    pitfall: '强依赖定制 GPS/原子钟机房设施；开源 NewSQL（如 CockroachDB/TiDB）改用混合逻辑时钟 HLC 时需面对更大时钟偏斜读重试。',
    sim: {
      family: 'protocol_ladder',
      lanes: ['Coord Leader', 'TrueTime GPS/原子钟', 'Paxos Group'],
      messages: [
        { from: 0, to: 2, label: 'Acquire Locks', state: 'active' },
        { from: 1, to: 0, label: 'TT.now() = [t-ε, t+ε]', state: 'done' },
        { from: 0, to: 1, label: 'Commit Wait 2ε', state: 'warn' },
        { from: 0, to: 2, label: '外部强一致可见', state: 'done' },
      ],
      steps: [
        {
          status: 'Step 1 · 事务协调开启：Coord Leader 在参与分片 Paxos Group 上获取读写锁 Acquire Locks',
          messageIdx: 0,
        },
        {
          status: 'Step 2 · 原子钟授时：TrueTime 返回有界误差时间窗 TT.now() = [t-ε, t+ε]',
          messageIdx: 1,
        },
        {
          status: 'Step 3 · 提交等待：Coord Leader 执行 Commit Wait 2ε 熬过时钟不确定窗口',
          messageIdx: 2,
        },
        {
          status: 'Step 4 · Paxos 日志提交落盘：全球只读快照立享无锁外部强一致可见',
          messageIdx: 3,
        },
      ],
    },
  },

  'dist-12-raft': {
    tag: '状态机复制',
    painPoint:
      'Paxos 论文证明优雅却难以直接转化为连续日志状态机代码，不同工程师的魔改实现常暗藏幽灵选主与边界丢数缺陷。',
    formulaLatex: '\\text{Committed}(idx, T) \\implies \\forall T\' > T,\\; \\text{Leader}_{T\'} \\text{ holds } \\text{Log}[idx]',
    mechSteps: [
      '强领导人模型：利用随机化选举超时选出唯一权威 Leader (Term 4)，一切客户端写操作均由 Leader 单向对外复制',
      '并行日志广播：Leader 将新指令追加至本地日志，并发向所有从节点发送带有前序索引校验的 AppendEntries RPC',
      '多数派提交跃迁：Follower 1 与 Follower 2 校验匹配并持久化返回 ACK（多数派达成），即使 Follower 3 慢滞也立即 Commit!',
      '落后节点追赶：Leader 在后续心跳递减探测 Follower 3 的 nextIndex 并补发缺失日志，使全集群状态机严格收敛一致',
    ],
    advantage: '将共识正交拆解为选主、日志复制与选举完备性三大清晰模块，直接孕育了 etcd、TiKV、Consul 等云原生基石。',
    pitfall: '强单 Leader 承担全部读写心跳流量存在单分片吞吐上限，工业生产必须进一步演进为成百上千组 Multi-Raft 分片架构。',
    sim: {
      family: 'tree_graph',
      nodes: [
        { id: 'leader', x: 0.5, y: 0.2, label: 'Leader (Term 4)', sub: '唯一日志复制源', shape: 'rect' },
        { id: 'f1', x: 0.2, y: 0.76, label: 'Follower 1', sub: '日志匹配 ACK ✓', shape: 'rect' },
        { id: 'f2', x: 0.5, y: 0.76, label: 'Follower 2', sub: '日志匹配 ACK ✓', shape: 'rect' },
        { id: 'f3', x: 0.8, y: 0.76, label: 'Follower 3', sub: '网络滞后补齐', shape: 'rect' },
      ],
      edges: [
        { from: 'leader', to: 'f1', label: 'AppendEntries' },
        { from: 'leader', to: 'f2', label: 'AppendEntries' },
        { from: 'leader', to: 'f3', label: '回退 nextIndex 追赶', dashed: true },
      ],
      steps: [
        {
          status: 'Step 1 · 任期确立：随机超时选出唯一合法 Leader (Term 4) 接管写入',
          activeNodes: ['leader'],
        },
        {
          status: 'Step 2 · 日志复制广播：Leader 并行下发 AppendEntries，Follower 3 网络延迟滞后',
          activeNodes: ['leader', 'f1', 'f2'],
          warnNodes: ['f3'],
          activeEdges: [
            ['leader', 'f1'],
            ['leader', 'f2'],
          ],
        },
        {
          status: 'Step 3 · 多数派 ACK 达成（2/3 Follower 响应）：推进 commitIndex 安全提交状态机!',
          doneNodes: ['leader', 'f1', 'f2'],
          warnNodes: ['f3'],
          activeEdges: [
            ['leader', 'f1'],
            ['leader', 'f2'],
          ],
        },
        {
          status: 'Step 4 · 滞后节点自愈：Follower 3 接收重传日志追平进度，全副本严格一致',
          doneNodes: ['leader', 'f1', 'f2', 'f3'],
          activeEdges: [['leader', 'f3']],
        },
      ],
    },
  },

  'dist-13-spark-flink': {
    tag: '流批一体',
    painPoint:
      'MapReduce 每步算完必写磁盘导致多轮迭代慢如蜗牛，而早期 Lambda 架构被迫维护离线批处理与实时流两套割裂代码。',
    formulaLatex: '\\text{DAG}(V, E_{\\text{narrow}} \\cup E_{\\text{shuffle}}), \\quad t_{\\text{event}} \\le \\text{Watermark}(t) \\implies \\text{Trigger}',
    mechSteps: [
      '统一事件源接入：从 Kafka 实时流或数据湖分片统一摄取 Source 流/批事件，绑定真实事件时间（Event Time）与水位线',
      '窄依赖内存流水线：连续的 Map/Filter 窄依赖算子在同一线程内存缓冲区内链式流水执行（Operator Chaining），零落盘损耗',
      '宽依赖按键重分区：遇到聚合与关联时触发 KeyBy Shuffle 宽依赖，通过异步反压（Backpressure）网络通道重分布状态',
      '分布式快照精确一次：注入 Chandy-Lamport 屏障协同落盘 Window Checkpoint 状态输出，机器崩溃后按血缘/快照无重无漏恢复',
    ],
    advantage: '内存 DAG 与原生流式引擎将迭代与实时计算提速百倍，一套 SQL/DataStream 逻辑同时搞定毫秒级风控与历史回刷。',
    pitfall: '热点 Key 数据倾斜会卡死单个长尾 SubTask 触发全链路反压，且超大窗口有状态算子需精细调优 RocksDB 状态后端内存。',
    sim: {
      family: 'pipeline_lanes',
      stages: [
        { label: 'Source 流/批', sub: '事件时间 + Watermark' },
        { label: 'Map/Filter 窄依赖', sub: '内存算子链零落盘' },
        { label: 'KeyBy Shuffle 宽依赖', sub: '跨节点哈希重分区' },
        { label: 'Window Checkpoint 状态输出', sub: 'Exactly-Once 快照' },
      ],
      branchLabel: 'RDD 血缘重算 / Barrier 异步状态快照容错',
      steps: [
        {
          status: 'Step 1 · 数据接入：Source 流/批算子读取事件流并生成乱序容忍 Watermark',
          activeStage: 0,
        },
        {
          status: 'Step 2 · 窄依赖融合：Map/Filter 窄依赖在单节点内存流水线内极速穿行',
          activeStage: 1,
        },
        {
          status: 'Step 3 · 宽依赖洗牌：KeyBy Shuffle 宽依赖跨网络重分区并实施流控反压',
          activeStage: 2,
        },
        {
          status: 'Step 4 · 状态快照落盘：Window Checkpoint 状态输出达成端到端精确一次语义',
          activeStage: 3,
          bypassActive: true,
        },
      ],
    },
  },

  'dist-14-ray-distributed': {
    tag: '算力编排',
    painPoint:
      '传统大数据引擎只擅长同构 CPU 静态批算子，面对大模型训练、强化学习采样与推理混部所需的异构有状态 GPU 协同力不从心。',
    formulaLatex: '\\text{Ref} = f.\\text{remote}(x), \\quad A.\\text{step.remote}(\\text{Ref}) \\;(\\text{Zero-Copy Plasma})',
    mechSteps: [
      '细粒度动态调度：Global Scheduler 采用自底向上分布式调度器，毫秒级编排无状态函数 Task 与常驻显存的有状态 Actor',
      '异构数据流水线：CPU 侧 Data Worker 并行执行样本解码与增强，异步产出批次张量引用 ObjectRef 不阻塞训练流',
      '共享内存零拷贝：大数据块与权重张量直接驻留 Object Store 零拷贝共享（Plasma/RDMA），避免 Python 进程间序列化开销',
      '分布式 GPU 协同：GPU Actor 1 与 GPU Actor 2 持模型分片并行执行梯度通信或 vLLM 分页推理，单卡故障按对象血缘局部重建',
    ],
    advantage: '一套 Python 原生 Future/Actor 抽象打通数据预处理、分布式训练、RLHF 多模型博弈与高吞吐在线推理全栈算力池。',
    pitfall: '高频传递海量微小 Python 对象会使 GCS 控制面元数据膨胀，且跨节点大张量传输若未对齐拓扑易受 PCIe/网络带宽掣肘。',
    sim: {
      family: 'tree_graph',
      nodes: [
        { id: 'sched', x: 0.5, y: 0.18, label: 'Global Scheduler', sub: 'Task/Actor 动态调度', shape: 'rect' },
        { id: 'data', x: 0.18, y: 0.52, label: 'Data Worker', sub: 'CPU 异步预处理', shape: 'rect' },
        { id: 'gpu1', x: 0.5, y: 0.52, label: 'GPU Actor 1', sub: '常驻显存模型分片 #0', shape: 'rect' },
        { id: 'gpu2', x: 0.82, y: 0.52, label: 'GPU Actor 2', sub: '常驻显存模型分片 #1', shape: 'rect' },
        { id: 'store', x: 0.5, y: 0.84, label: 'Object Store 零拷贝共享', sub: 'Plasma 共享内存 / RDMA', shape: 'rect' },
      ],
      edges: [
        { from: 'sched', to: 'data', label: '派发无状态 Task' },
        { from: 'sched', to: 'gpu1', label: '编排有状态 Actor' },
        { from: 'sched', to: 'gpu2', label: '编排有状态 Actor' },
        { from: 'data', to: 'store', label: '写入张量 ObjectRef' },
        { from: 'store', to: 'gpu1', label: '零拷贝映射读' },
        { from: 'store', to: 'gpu2', label: '权重/KV 共享' },
      ],
      steps: [
        {
          status: 'Step 1 · 异构资源编排：Global Scheduler 解析 ObjectRef 依赖图并分配 CPU/GPU 槽位',
          activeNodes: ['sched'],
          activeEdges: [
            ['sched', 'data'],
            ['sched', 'gpu1'],
            ['sched', 'gpu2'],
          ],
        },
        {
          status: 'Step 2 · 异步数据供给：Data Worker 批量增强样本并写入 Object Store 零拷贝共享池',
          activeNodes: ['data', 'store'],
          doneNodes: ['sched'],
          activeEdges: [['data', 'store']],
        },
        {
          status: 'Step 3 · 零拷贝张量直读：GPU Actor 1 / GPU Actor 2 共享内存指针免反序列化加载',
          activeNodes: ['store', 'gpu1', 'gpu2'],
          doneNodes: ['sched', 'data'],
          activeEdges: [
            ['store', 'gpu1'],
            ['store', 'gpu2'],
          ],
        },
        {
          status: 'Step 4 · 多卡并行计算完成：模型分片协同训练/推理，异常节点按血缘自动重放恢复',
          doneNodes: ['sched', 'data', 'gpu1', 'gpu2', 'store'],
          activeEdges: [
            ['store', 'gpu1'],
            ['store', 'gpu2'],
          ],
        },
      ],
    },
  },

  'dist-15-microservice': {
    tag: '微服务治理',
    painPoint:
      '百万行级巨石单体应用编译部署动辄数小时，任意边缘模块内存泄漏都会拖垮整个核心交易进程，百人研发团队合并代码冲突不断。',
    formulaLatex: 'A_{\\text{chain}} = \\prod_{i=1}^{k} A_i \\xrightarrow{\\text{CircuitBreaker}} R_{\\text{fallback}} \\;(\\text{Fail-Fast})',
    mechSteps: [
      '统一南北向入口：外部流量首先经 API 网关完成身份鉴权、SSL 卸载、协议转换与灰度路由分发',
      '动态服务寻址：调用方订阅注册发现中心实时实例健康列表，通过客户端负载均衡直连可用节点',
      '领域边界解耦：按 DDD 限界上下文拆分的订单/库存服务各自独占数据库，通过 RPC 或异步事件协作',
      '韧性防雪崩治理：下游慢调用超阈值时立即触发熔断限流保护快速失败降级，全过程注入链路追踪 TraceID 定位瓶颈',
    ],
    advantage: '赋予各业务域独立技术选型、独立扩缩容与高频敏捷发布自由，通过舱壁隔离将局部故障锁死在单一子域内。',
    pitfall: '过度拆分会引入高昂的跨网序列化延迟、分布式一致性难题与级联超时风险，团队规模不足时盲目上微服务反成运维灾难。',
    sim: {
      family: 'pipeline_lanes',
      stages: [
        { label: 'API 网关', sub: '统一鉴权与路由入口' },
        { label: '注册发现', sub: '动态健康实例寻址' },
        { label: '订单/库存服务', sub: 'DDD 自治独立库表' },
        { label: '熔断限流保护', sub: '快速降级阻断雪崩' },
      ],
      branchLabel: '链路追踪 TraceID',
      steps: [
        {
          status: 'Step 1 · 入口治理：API 网关校验令牌并生成全局唯一链路追踪 TraceID',
          activeStage: 0,
          bypassActive: true,
        },
        {
          status: 'Step 2 · 服务寻址：通过注册发现中心拉取健康端点并剔除失联实例',
          activeStage: 1,
        },
        {
          status: 'Step 3 · 业务域调用：订单/库存服务经 gRPC/HTTP 协同并透传 TraceID 上下文',
          activeStage: 2,
          bypassActive: true,
        },
        {
          status: 'Step 4 · 韧性兜底：下游异常抖动时熔断限流保护瞬时切流降级，守护核心链路',
          activeStage: 3,
          bypassActive: true,
        },
      ],
    },
  },

  'dist-16-kubernetes': {
    tag: '声明式自愈',
    painPoint:
      '传统运维靠手工脚本逐台 SSH 部署进程，面对数百微服务扩缩容、宿主机宕机迁移、端口冲突与配置漂移疲于奔命。',
    formulaLatex: '\\lim_{t \\to \\infty} S_{\\text{actual}}(t) = S_{\\text{desired}} \\;\\big(\\Delta = S_{\\text{desired}} - S_{\\text{actual}}\\big)',
    mechSteps: [
      '声明期望终态：工程师不再编写命令式部署步骤，仅提交 YAML 期望副本=3 清单写入 API Server / etcd 真相源',
      '故障偏离感知：某台宿主机崩溃导致 Pod 3 失联（运行态跌至 2/3），etcd 通过 Watch 事件流即时唤醒控制器',
      '调谐循环纠偏：Controller 巡检持续对比期望状态与实际状态差值（Δ = 1），联动 Scheduler 在健康节点拉起替代容器',
      '自动收敛自愈：新建 Pod 3 通过就绪探针挂载进入 Service 转发池，集群无需人工介入自动恢复至 3/3 Running',
    ],
    advantage: '以负反馈调谐控制循环（Reconciliation Loop）把不可靠硬件封装成自愈弹性算力池，统一了全球混合云交付标准 API。',
    pitfall: '引入 CNI 网络插件、CRI 运行时、RBAC 与多层 CRD 状态机，控制面心智负担与排障陡峭度显著高于传统虚拟机部署。',
    sim: {
      family: 'tree_graph',
      nodes: [
        { id: 'yaml', x: 0.18, y: 0.24, label: 'YAML 期望副本=3', sub: 'replicas: 3 声明终态', shape: 'rect' },
        { id: 'api', x: 0.5, y: 0.24, label: 'API Server / etcd', sub: 'Raft 强一致状态库', shape: 'rect' },
        { id: 'ctrl', x: 0.82, y: 0.24, label: 'Controller 巡检', sub: 'Reconcile 调谐循环', shape: 'rect' },
        { id: 'podsOk', x: 0.32, y: 0.76, label: 'Pod 1 & Pod 2', sub: '2/3 Healthy Running', shape: 'rect' },
        { id: 'pod3', x: 0.72, y: 0.76, label: 'Pod 3', sub: '3/3 Running 自愈重建', shape: 'rect' },
      ],
      edges: [
        { from: 'yaml', to: 'api', label: '声明终态写入' },
        { from: 'api', to: 'ctrl', label: 'Watch 状态变更' },
        { from: 'ctrl', to: 'podsOk', label: '健康探针巡检', dashed: true },
        { from: 'ctrl', to: 'pod3', label: '调度重建新副本' },
        { from: 'pod3', to: 'api', label: '上报 Ready 终态', dashed: true },
      ],
      steps: [
        {
          status: 'Step 1 · 声明式提交：YAML 期望副本=3 持久化写入 API Server / etcd',
          activeNodes: ['yaml', 'api'],
          doneNodes: ['podsOk', 'pod3'],
          activeEdges: [['yaml', 'api']],
        },
        {
          status: 'Step 2 · 异常漂移检测：Pod 3 意外崩溃（2/3），Watch 机制触发 Controller 巡检告警',
          activeNodes: ['api', 'ctrl'],
          doneNodes: ['yaml', 'podsOk'],
          warnNodes: ['pod3'],
          activeEdges: [['api', 'ctrl']],
        },
        {
          status: 'Step 3 · 调谐循环纠偏：Controller 计算副本缺口 Δ=1，跨节点重新调度拉起 Pod 3',
          activeNodes: ['ctrl', 'pod3'],
          doneNodes: ['yaml', 'api', 'podsOk'],
          activeEdges: [['ctrl', 'pod3']],
        },
        {
          status: 'Step 4 · 闭环自愈收敛：新 Pod 3 通过探针并注册就绪，集群自动回到 3/3 Running',
          doneNodes: ['yaml', 'api', 'ctrl', 'podsOk', 'pod3'],
          activeEdges: [['pod3', 'api']],
        },
      ],
    },
  },

  'dist-17-service-mesh': {
    tag: '零信任网格',
    painPoint:
      '多语言微服务栈（Java/Go/Python/Node）各自重复维护一套熔断、重试与证书轮换 SDK，每次升级框架都逼迫全公司重编业务镜像。',
    formulaLatex: '\\text{App}_A \\xrightarrow{\\text{localhost}} \\text{Sidecar}_A \\xrightarrow{\\text{mTLS + xDS}} \\text{Sidecar}_B \\xrightarrow{\\text{localhost}} \\text{App}_B',
    mechSteps: [
      '无侵入流量接管：Service A 仅发送纯粹本地请求，同 Pod 伴生 Envoy Sidecar 通过 iptables/eBPF 透明劫持出站流量',
      '控制面动态下发：Istio 控制面通过 xDS 协议实时推送金丝雀权重、超时重试策略与短周期身份证书至全部代理',
      '零信任加密传输：源端与目标端代理自动完成 SPIFFE 身份校验并建立双向 mTLS 加密网格隧道，防内网窃听与伪造',
      '入站治理与遥测：对端 Envoy Sidecar 解密验签并执行细粒度鉴权后转交 Service B，同步上报全套指标、日志与调用链',
    ],
    advantage: '将通信治理与安全能力彻底下沉为基础设施层，实现跨语言零代码改动的全网 mTLS 零信任安全与精细流量编排。',
    pitfall: '双跳 Sidecar 代理带来额外 CPU/内存底噪与毫秒级长尾延迟，促使新一代架构向基于 eBPF 的无 Sidecar（Ambient Mesh）演进。',
    sim: {
      family: 'pipeline_lanes',
      stages: [
        { label: 'Service A', sub: '纯业务代码零 SDK' },
        { label: 'Envoy Sidecar', sub: '出站透明劫持路由' },
        { label: 'mTLS 加密网格', sub: '双向证书零信任隧道' },
        { label: 'Envoy Sidecar', sub: '入站验签限流遥测' },
        { label: 'Service B', sub: '本地回环明文接收' },
      ],
      branchLabel: 'Istio 控制面下发策略',
      steps: [
        {
          status: 'Step 1 · 控制面就绪：Istio 控制面下发策略与证书，Service A 发起普通业务调用',
          activeStage: 0,
          bypassActive: true,
        },
        {
          status: 'Step 2 · 出站代理劫持：源端 Envoy Sidecar 透明接管流量并匹配灰度路由规则',
          activeStage: 1,
          bypassActive: true,
        },
        {
          status: 'Step 3 · 零信任传输：跨节点通信全程走双向认证 mTLS 加密网格安全通道',
          activeStage: 2,
        },
        {
          status: 'Step 4 · 入站卸载交付：目标 Envoy Sidecar 验签限流后投递至 Service B 并汇总遥测',
          activeStage: 4,
          bypassActive: true,
        },
      ],
    },
  },

  'dist-18-serverless-edge': {
    tag: '边缘无服务',
    painPoint:
      '常驻容器集群在夜间低谷期白白空烧算力账单，而突发百倍流量洪峰时传统 VM/容器数秒至分钟级扩容远赶不上请求涌入速度。',
    formulaLatex: '\\text{Instances}(t) = \\lceil \\lambda(t) \\cdot W \\rceil \\in [0, N_{\\max}], \\quad \\text{Cost}_{\\text{idle}} = 0',
    mechSteps: [
      '零常驻静默待命：无业务流量时工作负载保持空闲 Scale=0 状态，不占用任何常驻计算内存，闲置资源开销严格为零',
      '边缘就近唤醒：全球用户请求到达! 经 Anycast 路由命中最近城市边缘节点网关，即时触发函数调度事件',
      '轻量沙箱瞬启：依托 V8 Isolate 或 Firecracker MicroVM 快照恢复实现 5ms 极速冷启，兼具强安全隔离与亚毫秒内存开销',
      '瞬时弹性与归零：随流量陡增按需水平复制并发弹性×N 隔离实例，执行完毕即刻冻结回收，真正达成按毫秒用毕归零计费',
    ],
    advantage: '彻底消灭容量规划心智与空转浪费，将计算与 AI 智能体工具沙箱推至离用户 10ms 以内的全球边缘网络。',
    pitfall: '函数实例无状态且生命周期短暂，直连传统数据库连接池易引发连接风暴，且重型运行时首次冷启动与跨态存储仍需专门优化。',
    sim: {
      family: 'cell_strip',
      stripLabel: 'Serverless Function / Edge Isolate 按需弹性生命周期',
      steps: [
        {
          status: 'Step 1 · 静默待机态：无流量期间保持空闲 Scale=0，边缘网关监听新事件',
          cells: [
            { label: '空闲 Scale=0', state: 'active', ptr: '0 常驻成本' },
            { label: '请求到达!', state: 'swap', ptr: 'Anycast 触发' },
            { label: '5ms 极速冷启', state: 'normal' },
            { label: '并发弹性×N', state: 'normal' },
            { label: '用毕归零计费', state: 'normal' },
          ],
        },
        {
          status: 'Step 2 · 毫秒级唤醒：请求到达! 驱动 V8 Isolate / MicroVM 完成 5ms 极速冷启',
          cells: [
            { label: '空闲 Scale=0', state: 'done' },
            { label: '请求到达!', state: 'done' },
            { label: '5ms 极速冷启', state: 'active', ptr: '沙箱瞬时拉起' },
            { label: '并发弹性×N', state: 'normal' },
            { label: '用毕归零计费', state: 'normal' },
          ],
          arc: [1, 2],
        },
        {
          status: 'Step 3 · 洪峰水平伸缩：随并发流量脉冲无缝裂变出并发弹性×N 隔离沙箱',
          cells: [
            { label: '空闲 Scale=0', state: 'done' },
            { label: '请求到达!', state: 'done' },
            { label: '5ms 极速冷启', state: 'done' },
            { label: '并发弹性×N', state: 'active', ptr: '按请求线性扩容' },
            { label: '用毕归零计费', state: 'normal' },
          ],
          arc: [2, 3],
        },
        {
          status: 'Step 4 · 精细计量回收：响应完毕即刻销毁沙箱，达成毫秒级用毕归零计费',
          cells: [
            { label: '空闲 Scale=0', state: 'done' },
            { label: '请求到达!', state: 'done' },
            { label: '5ms 极速冷启', state: 'done' },
            { label: '并发弹性×N', state: 'done' },
            { label: '用毕归零计费', state: 'active', ptr: '归零释放 → ¥0' },
          ],
          arc: [4, 0],
        },
      ],
    },
  },
  'dist-19-crdt': {
    tag: '无锁收敛',
    painPoint: '多人协同编辑或离线文档每次改字都要强一致锁会卡顿到无法打字，而传统覆盖写会丢弃同伴修改。',
    formulaLatex: 'S_A \\sqcup S_B = S_B \\sqcup S_A, \\quad S \\sqcup S = S \\implies \\text{SEC}',
    mechSteps: [
      '客户端 A 与 B 在完全断网的环境下各自基于唯一全序节点 ID 本地修改状态',
      '所有并发写入被构造为满足交换律、结合律与幂等律的半格结构操作',
      '网络恢复后双方乱序甚至重复广播本地增量状态，互不加锁',
      '合并算子 ⊔ 在所有设备上以任意抵达顺序运行，数学上必然收敛到完全一致状态',
    ],
    advantage: '既拥有本地内存写入般的零延迟体验，又从数学上根治离线合并脑裂冲突。',
    pitfall: '长期运行会累积墓碑标记（Tombstone）元膨胀，且不适用于银行扣款等强全局唯一性业务。',
    sim: {
      family: 'protocol_ladder',
      lanes: ['本地端 A', '异步弱网', '远端 B'],
      messages: [
        { from: 0, to: 0, label: 'A 离线插入 "X" → 状态 Sₐ', state: 'active' },
        { from: 2, to: 2, label: 'B 并发插入 "Y" → 状态 S_b', state: 'active' },
        { from: 0, to: 2, label: '异步乱序互换状态增量 ⊔', state: 'active' },
        { from: 2, to: 0, label: '满足交换幂等律 → 全端收敛一致 ✓', state: 'done' },
      ],
      steps: [
        { status: '离线无锁写: 端 A 与端 B 在断网条件下零等待本地即时写入状态', messageIdx: 0 },
        { status: '并发分叉: 双方各自附带唯一因果逻辑时钟标识（如 Lamport 序）', messageIdx: 1 },
        { status: '恢复同步: 经弱网异步乱序或重复交换各自的增量更新消息', messageIdx: 2 },
        { status: '强最终一致: 半格并集满足 Sₐ⊔S_b = S_b⊔Sₐ，全员屏幕瞬间同步 ✓', messageIdx: 3 },
      ],
    },
  },
  'dist-20-lakehouse': {
    tag: '存算分离',
    painPoint: '早期数仓昂贵封闭、数据湖又缺 ACID 事务与并发治理，二者之间不得不跑冗长易坏的 ETL 倒腾。',
    formulaLatex: '\\text{Table}_v = \\text{Snapshot}_{v-1} \\oplus \\Delta\\text{Manifest}(\\text{Parquet}@\\text{S3})',
    mechSteps: [
      '底层列式数据统一落盘于低成本无限扩展的对象存储（S3/OSS Parquet）',
      '引入开放表格式元数据树（Iceberg/Delta Snapshot），将多文件写入包装成原子事务',
      '计算侧 Spark / Trino / 弹性流引擎保持无状态，按需独立水平扩缩算力',
      'AI 训练与 BI 报表在同一份真实数据源上实现并发隔离读写与时光穿梭回溯',
    ],
    advantage: '一份数据免迁移同时服务批处理、实时分析与 AI 多模态训练，打破数仓与湖孤岛。',
    pitfall: '高频流写入若产生大量碎片小 Parquet 文件会拖慢查询，需配合后台异步 Compaction 合并。',
    sim: {
      family: 'tree_graph',
      nodes: [
        { id: 'spark', x: 0.16, y: 0.24, label: 'Spark 算力', sub: '弹性无状态', shape: 'rect' },
        { id: 'trino', x: 0.16, y: 0.76, label: 'AI / BI 查算', sub: '并发零锁', shape: 'rect' },
        { id: 'ice', x: 0.52, y: 0.5, label: 'Iceberg 表层', sub: 'ACID 快照', shape: 'rect' },
        { id: 's3', x: 0.86, y: 0.5, label: '对象存储 S3', sub: 'Parquet', shape: 'rect' },
      ],
      edges: [
        { from: 'spark', to: 'ice', label: '原子提交' },
        { from: 'trino', to: 'ice', label: '快照读' },
        { from: 'ice', to: 's3', label: '清单指针' },
      ],
      steps: [
        {
          status: 'Step 1/4 · 无状态计算引擎写入新 Parquet 数据块到对象存储而不影响旧读视图',
          activeNodes: ['spark', 's3'],
          activeEdges: [['ice', 's3']],
        },
        {
          status: 'Step 2/4 · 元数据清单列表生成新原子快照版本 Snapshot v，完成 ACID 提交',
          activeNodes: ['ice'],
          doneNodes: ['spark', 's3'],
          activeEdges: [['spark', 'ice']],
        },
        {
          status: 'Step 3/4 · 下游分析或大模型训练按指定历史/最新快照零阻塞读取同一份底层数据',
          activeNodes: ['trino', 'ice'],
          doneNodes: ['s3'],
          activeEdges: [['trino', 'ice']],
        },
        {
          status: 'Step 4/4 · 计算资源弹性回收归零，底层数据长期稳固沉淀在低成本对象存储中',
          doneNodes: ['spark', 'trino', 'ice', 's3'],
          activeEdges: [['ice', 's3']],
        },
      ],
    },
  },
  'dist-21-opentelemetry': {
    tag: '统一观测',
    painPoint: '微服务与多步智能体链路错综复杂，日志、监控指标与调用链各自孤立，出故障时大海捞针难以关联。',
    formulaLatex: '\\text{Context} = \\langle \\text{TraceID}, \\text{SpanID}\\rangle \\implies \\text{Traces} \\bowtie \\text{Metrics} \\bowtie \\text{Logs}',
    mechSteps: [
      '应用与智能体框架通过厂商中立的 OTel SDK 自动透传唯一 TraceID 与 Span 父子关系',
      'Traces、Metrics 与结构化 Logs 经同一标准 OTLP 协议汇入 Collector 采集管道',
      'GenAI 语义拓展精准标注每次大模型调用的 Token 消耗、检索命中与工具异常',
      '实时聚合生成全景服务拓扑热力图与精确到代码/Span 级的根因定位视图',
    ],
    advantage: '避免监控系统供应商锁定，让后端链路与大模型黑盒思考过程同等透明可审计。',
    pitfall: '高 QPS 下全量采样 Trace 成本惊人，需在 Collector 端启用尾部智能采样（Tail Sampling）。',
    sim: {
      family: 'pipeline_lanes',
      stages: [
        { label: 'Span 埋点', sub: 'TraceID 透传' },
        { label: 'OTLP 采集', sub: '统一数据面' },
        { label: '三信号关联', sub: 'Trace+Metric' },
        { label: '根因告警台', sub: 'GenAI 审计' },
      ],
      steps: [
        { status: 'Step 1/4 · 入口请求注入 TraceID 沿 HTTP/RPC 与 Agent 工具链透传', activeStage: 0 },
        { status: 'Step 2/4 · Collector 按统一 OTLP 协议汇流并做脱敏与尾部采样', activeStage: 1 },
        { status: 'Step 3/4 · 将慢查询链路、显存峰值指标与异常堆栈 日志用 TraceID 三位一体对齐', activeStage: 2 },
        { status: 'Step 4/4 · 实时渲染跨微服务与大模型 Agent 的故障拓扑定位视图', activeStage: 3 },
      ],
    },
  },
  'dist-22-vector-hnsw': {
    tag: '图跳索引',
    painPoint: '千万乃至十亿级 1536 维语义向量的暴力余弦计算消耗几秒钟且极耗算力，根本无法支持实时 RAG 对话。',
    formulaLatex: 'P(\\text{level}=l) \\propto e^{-l / m_L}, \\quad \\arg\\min_{v \\in \\mathcal{G}_0} \\|q - v\\|_2',
    mechSteps: [
      '将全部向量按指数衰减概率建为多层“小世界图”：顶层稀疏长跳、底层稠密互连',
      '查询向量 q 从最顶层入口跳出，沿贪心最近距离大跨步快速空降目标大区',
      '逐层下降并收紧探索半径 efSearch，将局部候选集迅速逼近向量稠密簇心',
      '抵达 L0 底层进行精细邻域扫掠并融合标量条件，在毫秒内返回高精度 Top-K 记忆',
    ],
    advantage: '把十亿级近邻检索压缩进几毫秒并保持 95%+ 召回率，是 RAG 生态关键高速路。',
    pitfall: '纯内存 HNSW 图极其吃内存（向量体积 1.5 倍+），超大规模须切分片或转 DiskANN 磁盘融合索引。',
    sim: {
      family: 'tree_graph',
      nodes: [
        { id: 'q', x: 0.12, y: 0.5, label: 'Query q', shape: 'circle' },
        { id: 'l2', x: 0.36, y: 0.2, label: 'Layer 2', sub: '稀疏大跨步', shape: 'rect' },
        { id: 'l1', x: 0.56, y: 0.5, label: 'Layer 1', sub: '局部渐进', shape: 'rect' },
        { id: 'l0', x: 0.74, y: 0.8, label: 'Layer 0', sub: '稠密细搜', shape: 'rect' },
        { id: 'topk', x: 0.9, y: 0.5, label: 'Top-K', sub: '<5ms', shape: 'rect' },
      ],
      edges: [
        { from: 'q', to: 'l2', label: '入口' },
        { from: 'l2', to: 'l1', label: '降层' },
        { from: 'l1', to: 'l0', label: '收敛' },
        { from: 'l0', to: 'topk', label: '重排' },
      ],
      steps: [
        {
          status: 'Step 1/4 · 检索向量进入最顶层稀疏跳表网 L2，大跨度跨越无关语义大陆',
          activeNodes: ['q', 'l2'],
          activeEdges: [['q', 'l2']],
        },
        {
          status: 'Step 2/4 · 锁定顶层局部最优点后沉降进入 L1 中层网络继续收窄探索范围',
          activeNodes: ['l1'],
          doneNodes: ['q', 'l2'],
          activeEdges: [['l2', 'l1']],
        },
        {
          status: 'Step 3/4 · 进入最底层高连通邻域图 L0 执行贪心波束搜索（Beam Search）',
          activeNodes: ['l0'],
          doneNodes: ['q', 'l2', 'l1'],
          activeEdges: [['l1', 'l0']],
        },
        {
          status: 'Step 4/4 · 混合标量过滤与 BM25 精排输出毫秒级 Top-K 语义上下文块',
          doneNodes: ['q', 'l2', 'l1', 'l0', 'topk'],
          activeEdges: [['l0', 'topk']],
        },
      ],
    },
  },
  'dist-23-vllm-paged': {
    tag: '分页缓存',
    painPoint: '传统大模型服务必须按最大上下文长度静态预留整块连续显存，导致超 60% 宝贵 HBM 在碎片中白白浪费。',
    formulaLatex: '\\text{KV}_{\\text{seq}} = \\bigcup_{b} \\text{BlockTable}[b] \\implies \\text{Waste} < 4\\%',
    mechSteps: [
      '把巨块连续 GPU 显存划分为固定容量的小物理块（KV Blocks，如每块存 16 个 Token）',
      '请求进入时无需预留冗余空间，逻辑页面通过页表映射零散填入任意空闲物理块',
      '多用户的相同系统提示词与长文档前缀块通过写时复制与 Radix 前缀树共享只读块',
      '搭配连续批处理（Continuous Batching），请求随来随走不互相卡批，吞吐翻倍',
    ],
    advantage: '把显存碎片压到 4% 以下且实现跨请求前缀缓存零重复计算，成为主流推理标配。',
    pitfall: '物理块非连续分布使注意力访存更依赖专门的 PagedAttention 分块内核协同优化。',
    sim: {
      family: 'grid_matrix',
      rowHeaders: ['H0', 'H1', 'H2', 'H3'],
      colHeaders: ['B0', 'B1', 'B2', 'B3'],
      matrix: [
        ['Sys', 'Sys', '空闲', 'A₁'],
        ['B₀', 'A₂', 'B₁', '空闲'],
        ['A₀', 'C₀', 'A₃', 'B₂'],
        ['C₁', '空闲', 'C₂', 'C₃'],
      ],
      outLabels: ['按需分块', '离散映射', '共享系统前缀', '碎片<4%'],
      steps: [
        {
          status: 'Step 1/4 · 多个新请求无需连续整块显存，首先零拷贝共享顶行 Sys 提示词物理块',
          matrixFocus: [0, 0, 0, 1],
          highlightCells: [[0, 0, 'done'], [0, 1, 'done']],
          outActiveIdx: 0,
        },
        {
          status: 'Step 2/4 · 请求 A/B 各自增长时按需从散落物理块填表映射，物理地址无需连续',
          matrixFocus: [0, 3, 2, 2],
          highlightCells: [[2, 0, 'active'], [0, 3, 'active'], [1, 1, 'active']],
          outActiveIdx: 1,
        },
        {
          status: 'Step 3/4 · 连续批处理中某个旧请求一结束立刻释放物理块供新并发无缝插队',
          matrixFocus: [1, 0, 2, 3],
          highlightCells: [[1, 0, 'done'], [1, 2, 'done'], [2, 3, 'done']],
          outActiveIdx: 2,
        },
        {
          status: 'Step 4/4 · 物理显存利用率拉升至 96%+，集群吞吐与高并发响应成倍跃升',
          matrixFocus: [2, 1, 3, 3],
          highlightCells: [[2, 1, 'done'], [3, 0, 'done'], [3, 2, 'done'], [3, 3, 'done']],
          outActiveIdx: 3,
        },
      ],
    },
  },
  'dist-24-pd-disagg': {
    tag: 'PD 解耦',
    painPoint: '首字输入评估（Prefill）吃算力，逐词生成（Decode）吃显存带宽；混部在同一张卡上必然引发首字毛刺与吞吐剧跌。',
    formulaLatex: '\\text{Cluster} = \\mathcal{P}_{\\text{Compute}}(\\text{TTFT}) \\xrightarrow{\\text{RDMA KV}} \\mathcal{D}_{\\text{MemoryBW}}(\\text{TPOT})',
    mechSteps: [
      '将请求前置的提示词并行计算阶段精准路由到算力密集优化的 Prefill 节点池',
      'Prefill 算出完整上下文的 KV Cache 后，直接绕过 CPU 经高速 RDMA 网络推给下游',
      'Decode 节点池专注于极高大 Batch 显存带宽利用，稳定平稳逐字流式生成 Token',
      '集群结合 3D 张量/流水线与 MoE 专家并行动态扩缩两类节点配比，实现双 SLA 达标',
    ],
    advantage: '彻底消除长 prompt 插入对在线流式输出用户的“卡顿抖动（Jitter）”，最大化集群 ROI。',
    pitfall: '极度依赖网卡 RDMA 点对点高带宽互联与极轻量化路由调度器，中小尺度集群收益不如单池直连。',
    sim: {
      family: 'tree_graph',
      nodes: [
        { id: 'req', x: 0.14, y: 0.5, label: '并发请求', shape: 'rect' },
        { id: 'pre', x: 0.44, y: 0.25, label: 'Prefill 池', sub: '计算密集', shape: 'rect' },
        { id: 'dec', x: 0.56, y: 0.76, label: 'Decode 池', sub: '带宽密集', shape: 'rect' },
        { id: 'tok', x: 0.88, y: 0.5, label: '稳态吐字流', sub: 'TTFT+TPOT', shape: 'rect' },
      ],
      edges: [
        { from: 'req', to: 'pre', label: '长Prompt' },
        { from: 'pre', to: 'dec', label: 'RDMA直传KV' },
        { from: 'dec', to: 'tok', label: '高并发Decode' },
      ],
      steps: [
        {
          status: 'Step 1/4 · 大输入请求专属派往高 FLOPS Prefill 池，绝不阻塞正在吐字的通道',
          activeNodes: ['req', 'pre'],
          activeEdges: [['req', 'pre']],
        },
        {
          status: 'Step 2/4 · Prefill 并行算出首字及全量 KV，经万兆/400G RDMA 直接灌入 Decode 显存',
          activeNodes: ['pre', 'dec'],
          doneNodes: ['req'],
          activeEdges: [['pre', 'dec']],
        },
        {
          status: 'Step 3/4 · Decode 池把不同请求的增量步骤合并成高利用大 Batch 稳速推进',
          activeNodes: ['dec'],
          doneNodes: ['req', 'pre'],
          activeEdges: [['dec', 'tok']],
        },
        {
          status: 'Step 4/4 · 首字极快与吐字丝滑兼得，万卡智算集群按 SLA 独立弹性配比两类节点',
          doneNodes: ['req', 'pre', 'dec', 'tok'],
          activeEdges: [['dec', 'tok']],
        },
      ],
    },
  },
};
