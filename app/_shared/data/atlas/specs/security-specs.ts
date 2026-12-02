import type { AtlasMilestoneSpec } from '../types';

export const SECURITY_MILESTONE_SPECS: Record<string, AtlasMilestoneSpec> = {
  'sec-01-shannon-secrecy': {
    tag: '一次一密',
    painPoint:
      '古典密码依赖隐藏加密算法本身（隐蔽式安全），一旦密码本规则被逆向或密文积累足够长度，频率统计分析即可还原明文。',
    formulaLatex: 'H(M \\mid C) = H(M) \\iff I(M; C) = 0, \\quad H(K) \\ge H(M)',
    mechSteps: [
      '遵循 Kerckhoffs 原则公开算法逻辑，将全部安全性锚定于密钥熵源并载入明文比特流 M: 10110',
      '从物理真随机源抽取等长、独立均匀分布且仅使用一次的密钥流 K: 01101',
      '执行逐位异或 C = M ⊕ K 生成密文 11011，彻底抹平明文一切统计与语言特征',
      '销毁已用密钥；任意候选明文均有等概率密钥与之映射，达成互信息 I(M;C)=0 的无条件完美保密',
    ],
    advantage:
      '在信息论层面严格证明无条件绝对安全：即便敌手拥有无限算力穷举所有密钥，截获密文也无法获取关于明文的任何一比特信息。',
    pitfall:
      '真随机密钥长度必须不少于明文且严禁二次重用（Two-Time Pad 会令 C₁⊕C₂ = M₁⊕M₂ 直接泄漏两段明文的异或关系）。',
    sim: {
      family: 'cell_strip',
      stripLabel: 'OTP 一次一密异或流 (|K| = |M|, 密钥仅用一次)',
      steps: [
        {
          status: '1. 公开异或算法，载入 5-bit 原始明文 M: 10110',
          cells: [
            { label: 'M: 10110', state: 'active', ptr: '明文 M' },
            { label: '⊕ 真随机 K', state: 'normal' },
            { label: 'K: 01101', state: 'normal' },
            { label: '= 密文 11011', state: 'normal' },
            { label: 'I(M;C)=0', state: 'normal' },
          ],
        },
        {
          status: '2. 注入等长真随机一次性密钥 K: 01101 准备逐位模 2 加',
          cells: [
            { label: 'M: 10110', state: 'done' },
            { label: '⊕ 真随机 K', state: 'active', ptr: 'XOR' },
            { label: 'K: 01101', state: 'active', ptr: '真随机源' },
            { label: '= 密文 11011', state: 'normal' },
            { label: 'I(M;C)=0', state: 'normal' },
          ],
          arc: [0, 2],
        },
        {
          status: '3. 10110 ⊕ 01101 输出均匀分布密文 11011',
          cells: [
            { label: 'M: 10110', state: 'done' },
            { label: '⊕ 真随机 K', state: 'done' },
            { label: 'K: 01101', state: 'done' },
            { label: '= 密文 11011', state: 'swap', ptr: '密文 C' },
            { label: 'I(M;C)=0', state: 'normal' },
          ],
          arc: [1, 3],
        },
        {
          status: '4. 密钥用后即焚，后验 P(M|C)=P(M)，互信息 I(M;C)=0',
          cells: [
            { label: 'M: 10110', state: 'done' },
            { label: '⊕ 真随机 K', state: 'done' },
            { label: 'K: 01101', state: 'pruned', ptr: '用后销毁' },
            { label: '= 密文 11011', state: 'done' },
            { label: 'I(M;C)=0', state: 'active', ptr: '完美保密' },
          ],
          arc: [3, 4],
        },
      ],
    },
  },

  'sec-02-dh': {
    tag: '密钥协商',
    painPoint:
      '对称加密要求通信双方事先通过安全物理渠道秘密传递密钥，无法在素未谋面的互联网节点间直接建立加密会话。',
    formulaLatex: 'K = B^a \\bmod p = A^b \\bmod p = g^{ab} \\bmod p',
    mechSteps: [
      '双方共享公开素数模数 p 与生成元 g；Alice 生成私有随机数 a，向公开信道发送公钥 A = gᵃ mod p',
      'Bob 独立生成私有随机数 b，计算并经公开信道回传公钥 B = gᵇ mod p',
      'Alice 取公开信道收到的 B 与自身私钥 a 做模幂运算，得出共享秘密 Bᵃ = gᵃᵇ mod p',
      'Bob 取公开信道收到的 A 与自身私钥 b 计算 Aᵇ = gᵃᵇ mod p 得同一密钥；窃听者受困于离散对数难题',
    ],
    advantage:
      '终结千年密钥配送困局，允许在全网监听的公开信道上隔空协商对称密钥；临时参数版 ECDHE 更为现代 HTTPS 提供前向保密（PFS）。',
    pitfall:
      '裸 Diffie-Hellman 不验证对端身份，若不绑定数字签名或证书认证，主动中间人（MITM）可截断链路分别与双方协商两把假密钥。',
    sim: {
      family: 'protocol_ladder',
      lanes: ['Alice (私 a)', '公开信道 p,g', 'Bob (私 b)'],
      messages: [
        { from: 0, to: 2, label: 'Alice 发 A=gᵃ mod p', state: 'active' },
        { from: 2, to: 0, label: 'Bob 发 B=gᵇ mod p', state: 'active' },
        { from: 1, to: 0, label: 'Alice 算 Bᵃ=gᵃᵇ', state: 'done' },
        { from: 1, to: 2, label: 'Bob 算 Aᵇ=gᵃᵇ 同密钥!', state: 'done' },
      ],
      steps: [
        {
          status: '1. Alice 保密私钥 a，经公开信道发送公钥 A = gᵃ mod p',
          messageIdx: 0,
        },
        {
          status: '2. Bob 保密私钥 b，经公开信道回传公钥 B = gᵇ mod p',
          messageIdx: 1,
        },
        {
          status: '3. Alice 用私钥 a 计算 K = Bᵃ mod p = gᵃᵇ mod p',
          messageIdx: 2,
        },
        {
          status: '4. Bob 用私钥 b 计算 K = Aᵇ mod p 获得同一密钥，窃听者无法反解 a,b',
          messageIdx: 3,
        },
      ],
    },
  },

  'sec-03-rsa': {
    tag: '公钥签名',
    painPoint:
      'Diffie-Hellman 仅解决在线同步密钥协商，仍缺乏单向离线公钥加密以及“私钥签发、全网公钥可验且不可抵赖”的数字签名机制。',
    formulaLatex: 'c = m^e \\bmod n, \\quad m = c^d \\bmod n, \\quad ed \\equiv 1 \\pmod{\\varphi(n)}',
    mechSteps: [
      '随机选取两个保密大素数 p、q 相乘得公开模数 n = p·q，在 φ(n)=(p-1)(q-1) 上求解模逆元私钥 d',
      '发送方获取全网公开的公钥 (n, e)，执行单向陷门模幂 c = mᵉ mod n 将消息锁入密文',
      '密文 c 在开放公网传输；因大整数质因数分解在经典计算下的难解性，攻击者无法由 n 拆回 p、q 推算 d',
      '唯一持有私钥 d 的接收方计算 cᵈ ≡ mᵉᵈ ≡ m (mod n) 精准还原明文（对调公私钥即可实现数字签名）',
    ],
    advantage:
      '用单组数论陷门同时实现非对称加密与数字签名，奠定 X.509 网站证书、SSH 免密登录与软件供应链代码签名基石。',
    pitfall:
      '确定性裸教科书 RSA 易遭选择密文与共模攻击，工程上必须强制使用 RSA-OAEP（加密）与 RSA-PSS（签名）随机化填充，且需规划向抗量子密码迁移。',
    sim: {
      family: 'pipeline_lanes',
      stages: [
        { label: '大素数 p·q=n', sub: '求 φ(n) 与私钥 d' },
        { label: '公钥加密 mᵉ mod n', sub: '公开 (n, e) 加锁' },
        { label: '密文传输 c', sub: '质因数分解壁垒' },
        { label: '私钥解密 cᵈ mod n', sub: '欧拉定理还原 m' },
      ],
      steps: [
        {
          status: '1. 生成大素数乘积 n=p·q，构造满足 e·d ≡ 1 (mod φ(n)) 的非对称密钥对',
          activeStage: 0,
        },
        {
          status: '2. 发送方使用公开公钥 (n, e) 执行 c = mᵉ mod n 完成单向加密',
          activeStage: 1,
        },
        {
          status: '3. 密文 c 在不可信网络传输，窃听者无法分解大合数 n 推导私钥 d',
          activeStage: 2,
        },
        {
          status: '4. 接收方凭独有私钥 d 计算 cᵈ mod n 还原明文 m',
          activeStage: 3,
        },
      ],
    },
  },

  'sec-04-sha-hash': {
    tag: '默克尔树',
    painPoint:
      '传统 CRC 仅能检测随机信道误码而无法抵御恶意碰撞伪造，且在大规模分布式存储中逐份拉取全量数据验真代价高昂。',
    formulaLatex:
      'H_{\\text{root}} = H\\bigl(H(\\text{Tx}_1 \\parallel \\text{Tx}_2) \\parallel H(\\text{Tx}_3 \\parallel \\text{Tx}_4)\\bigr), \\quad \\text{Proof} = \\mathcal{O}(\\log N)',
    mechSteps: [
      '对底层数据块 Tx1..Tx4 分别执行抗碰撞密码学哈希（SHA-256），生成定长数字指纹',
      '将相邻叶子哈希两两拼接重哈希为父节点 H12 与 H34，递归收敛至唯一顶层锚点 Merkle Root',
      '一旦 Tx2 被篡改哪怕 1 比特，雪崩效应立即沿 Tx2 → H12 → Merkle Root 整条祖先路径级联剧变',
      '验证方仅需索取 O(log N) 个兄弟摘要（Tx1 与 H34）重算比对可信根，即可在微秒级定位并拒绝篡改',
    ],
    advantage:
      '以 32 字节定长根摘要锁定任意体量数据集的完整性，支持对数级轻节点包含性证明，支撑 Git、区块链与证书透明度日志。',
    pitfall:
      'MD5 与 SHA-1 已被碰撞攻破绝不可用于安全验签；拼接哈希验签若直接采用 H(secret ‖ msg) 易受长度扩展攻击，应改用 HMAC 或 SHA-3。',
    sim: {
      family: 'tree_graph',
      nodes: [
        { id: 'root', x: 0.5, y: 0.16, label: 'Merkle Root', sub: 'H(H12‖H34)', shape: 'rect' },
        { id: 'h12', x: 0.28, y: 0.5, label: 'H12', sub: 'H(Tx1‖Tx2)', shape: 'rect' },
        { id: 'h34', x: 0.72, y: 0.5, label: 'H34', sub: 'H(Tx3‖Tx4)', shape: 'rect' },
        { id: 'tx1', x: 0.14, y: 0.84, label: 'Tx1', sub: '9a4f..', shape: 'rect' },
        { id: 'tx2', x: 0.38, y: 0.84, label: 'Tx2', sub: 'b7c1..', shape: 'rect' },
        { id: 'tx3', x: 0.62, y: 0.84, label: 'Tx3', sub: '3e08..', shape: 'rect' },
        { id: 'tx4', x: 0.86, y: 0.84, label: 'Tx4', sub: 'd51a..', shape: 'rect' },
      ],
      edges: [
        { from: 'tx1', to: 'h12' },
        { from: 'tx2', to: 'h12' },
        { from: 'tx3', to: 'h34' },
        { from: 'tx4', to: 'h34' },
        { from: 'h12', to: 'root' },
        { from: 'h34', to: 'root' },
      ],
      steps: [
        {
          status: '1. 底层交易块 Tx1..Tx4 分别计算 SHA-256 叶子摘要',
          activeNodes: ['tx1', 'tx2', 'tx3', 'tx4'],
          activeEdges: [
            ['tx1', 'h12'],
            ['tx2', 'h12'],
            ['tx3', 'h34'],
            ['tx4', 'h34'],
          ],
        },
        {
          status: '2. 两两聚合出 H12、H34，向上收敛锁定唯一 Merkle Root',
          doneNodes: ['tx1', 'tx2', 'tx3', 'tx4', 'h12', 'h34'],
          activeNodes: ['root'],
          activeEdges: [
            ['h12', 'root'],
            ['h34', 'root'],
          ],
        },
        {
          status: '3. 篡改检测：Tx2 单比特被改触发雪崩，级联污染 H12 → Merkle Root!',
          doneNodes: ['tx1', 'tx3', 'tx4', 'h34'],
          warnNodes: ['tx2', 'h12', 'root'],
          activeEdges: [
            ['tx2', 'h12'],
            ['h12', 'root'],
          ],
        },
        {
          status: '4. 仅凭兄弟节点 Tx1 与 H34（O(log N) 证明）核对根指纹，当场识破 Tx2 篡改',
          doneNodes: ['tx1', 'h34'],
          activeNodes: ['tx1', 'h34'],
          warnNodes: ['tx2', 'h12', 'root'],
          activeEdges: [
            ['tx1', 'h12'],
            ['h34', 'root'],
          ],
        },
      ],
    },
  },

  'sec-05-aes': {
    tag: '认证加密',
    painPoint:
      '56 位 DES 在专用硬件穷举下数小时即告破，而传统“先 CBC 加密、漏做完整性认证”的组合屡遭 Padding Oracle 选择密文攻击逐字节破译。',
    formulaLatex:
      '(C, T) = \\text{AES-GCM}_{K}(N, A, P), \\quad T = \\text{GHASH}_{H}(A, C) \\oplus E_K(J_0)',
    mechSteps: [
      'SubBytes：将 16 字节分组排成 4×4 状态矩阵，经 GF(2⁸) 非线性 S-Box 逐字节代换实现强混淆',
      'ShiftRows：第 0..3 行依次循环左移 0..3 个字节，打破列内聚合将字节横向打散至各列',
      'MixColumns：在有限域上对每列执行可逆矩阵线性变换，多轮迭代令 1 比特改动雪崩扩散至全块 128 位',
      'AddRoundKey + GCM Tag：异或轮密钥输出密文流，同步由有限域 GHASH 计算 128-bit 认证标签防篡改',
    ],
    advantage:
      'AEAD 模式原生统一机密性与完整性校验，配合现代 CPU 内置 AES-NI 与 PCLMULQDQ 指令集可达每核数十 Gbps 线速吞吐。',
    pitfall:
      'AES-GCM 在同一密钥下绝对禁止重用 96-bit Nonce（一旦计数器重用将直接泄漏明文异或流并使攻击者伪造任意合法认证标签）。',
    sim: {
      family: 'grid_matrix',
      rowHeaders: ['r0', 'r1', 'r2', 'r3'],
      colHeaders: ['c0', 'c1', 'c2', 'c3'],
      matrix: [
        ['63', '7C', '77', '7B'],
        ['F2', '6B', '6F', 'C5'],
        ['30', '01', '67', '2B'],
        ['FE', 'D7', 'AB', '76'],
      ],
      outLabels: ['SubBytes', 'ShiftRows', 'MixColumns', 'AddRoundKey+GCM Tag'],
      steps: [
        {
          status: '1. SubBytes：4×4 状态矩阵经非线性 S-Box 查表完成字节代换（混淆）',
          matrixFocus: [0, 0, 3, 3],
          highlightCells: [
            [0, 0, 'active'],
            [1, 1, 'active'],
            [2, 2, 'active'],
            [3, 3, 'active'],
          ],
          outActiveIdx: 0,
        },
        {
          status: '2. ShiftRows：第 r 行循环左移 r 字节，使同列字节跨列错位分布',
          matrixOverride: [
            ['63', '7C', '77', '7B'],
            ['6B', '6F', 'C5', 'F2'],
            ['67', '2B', '30', '01'],
            ['76', 'FE', 'D7', 'AB'],
          ],
          matrixFocus: [1, 0, 3, 3],
          highlightCells: [
            [1, 3, 'active'],
            [2, 2, 'active'],
            [2, 3, 'active'],
            [3, 0, 'active'],
          ],
          outActiveIdx: 1,
        },
        {
          status: '3. MixColumns：在 GF(2⁸) 上做列多项式矩阵乘法，完成全矩阵雪崩扩散',
          matrixOverride: [
            ['B4', '5A', '9D', 'E1'],
            ['1C', '83', '4F', '29'],
            ['E7', 'D0', '12', 'A8'],
            ['3B', '64', 'C9', '50'],
          ],
          matrixFocus: [0, 0, 3, 1],
          highlightCells: [
            [0, 0, 'active'],
            [1, 0, 'active'],
            [2, 0, 'active'],
            [3, 0, 'active'],
            [0, 1, 'done'],
            [1, 1, 'done'],
            [2, 1, 'done'],
            [3, 1, 'done'],
          ],
          outActiveIdx: 2,
        },
        {
          status: '4. AddRoundKey + GCM Tag：异或轮密钥并计算 GHASH 认证标签，密文与完整性一体锁定',
          matrixOverride: [
            ['39', '25', '84', '1D'],
            ['02', 'DC', '09', 'FB'],
            ['DC', '11', '85', '97'],
            ['19', '6A', '0B', '32'],
          ],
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
            [3, 0, 'active'],
            [3, 1, 'active'],
            [3, 2, 'active'],
            [3, 3, 'active'],
          ],
          outActiveIdx: 3,
        },
      ],
    },
  },

  'sec-06-pki-x509': {
    tag: '证书信任链',
    painPoint:
      '非对称算法只能证明对端持有某把公钥对应的私钥，却无法回答“这把公钥究竟属于真实银行还是中间人劫持者”的身份归属难题。',
    formulaLatex:
      '\\text{Verify}_{PK_{\\text{Root}}}(\\text{Cert}_{\\text{Int}}) \\land \\text{Verify}_{PK_{\\text{Int}}}(\\text{Cert}_{\\text{Leaf}}) \\land \\text{SAN} = \\text{Host}',
    mechSteps: [
      '操作系统与浏览器预置离线高安全级 Root CA 根锚公钥，由根机构签发在线工作的 Intermediate CA',
      '业务服务器通过 ACME 自动续签协议响应 DNS-01 / HTTP-01 随机挑战，自动化自证域名所有权',
      'Intermediate CA 签发绑定域名（SAN）的短期 X.509 域名证书 Leaf，并同步登记至公开证书透明度（CT）日志',
      '浏览器握手时沿 Leaf → Intermediate CA → Root CA 逐级验签与有效期校验，确认身份无误后放行',
    ],
    advantage:
      '通过分级隔离保护根密钥安全，并借 Let’s Encrypt（ACME）免费自动化签发将全球 Web HTTPS 普及率推向全量覆盖。',
    pitfall:
      '任一受信任 CA 私钥失窃或违规误签均可伪造任意站点证书，因此必须强制校验 CT 证书透明度日志（SCT）并推进短周期证书自动轮换。',
    sim: {
      family: 'tree_graph',
      nodes: [
        { id: 'root', x: 0.22, y: 0.18, label: 'Root CA 根锚', sub: '离线 HSM 信任库', shape: 'rect' },
        { id: 'inter', x: 0.22, y: 0.52, label: 'Intermediate CA', sub: '中级签发机构', shape: 'rect' },
        { id: 'acme', x: 0.78, y: 0.22, label: 'ACME 自动续签', sub: '域名控制权挑战', shape: 'rect' },
        { id: 'leaf', x: 0.52, y: 0.56, label: '域名证书 Leaf', sub: 'X.509 + CT 日志', shape: 'rect' },
        { id: 'browser', x: 0.78, y: 0.84, label: '浏览器验签信任', sub: '逐级校验证书链', shape: 'rect' },
      ],
      edges: [
        { from: 'root', to: 'inter', label: '根背书' },
        { from: 'acme', to: 'leaf', label: '自动续签', dashed: true },
        { from: 'inter', to: 'leaf', label: '签发证书' },
        { from: 'leaf', to: 'browser', label: '出示证书链' },
        { from: 'root', to: 'browser', label: '本地根锚定', dashed: true, curved: 0.18 },
      ],
      steps: [
        {
          status: '1. 离线 Root CA 根锚签发 Intermediate CA，隔离保护根私钥',
          activeNodes: ['root', 'inter'],
          activeEdges: [['root', 'inter']],
        },
        {
          status: '2. ACME 自动续签通过挑战验证域名控制权，实现免人工短期轮换',
          doneNodes: ['root', 'inter'],
          activeNodes: ['acme', 'leaf'],
          activeEdges: [['acme', 'leaf']],
        },
        {
          status: '3. Intermediate CA 签发域名证书 Leaf 并写入公开证书透明度日志',
          doneNodes: ['root', 'acme'],
          activeNodes: ['inter', 'leaf'],
          activeEdges: [['inter', 'leaf']],
        },
        {
          status: '4. 浏览器沿 Leaf → Intermediate → Root CA 逐级验签通过，建立信任连接',
          doneNodes: ['root', 'inter', 'acme', 'leaf'],
          activeNodes: ['browser'],
          activeEdges: [
            ['leaf', 'browser'],
            ['root', 'browser'],
          ],
        },
      ],
    },
  },

  'sec-07-tls': {
    tag: '前向保密',
    painPoint:
      '早期 TLS 握手耗费 2-RTT 拖慢移动端首屏加载，且保留静态 RSA 密钥交换与 CBC/SHA-1 陈旧套件，长期面临降级攻击与私钥泄露后历史流量全解密风险。',
    formulaLatex:
      'K_{\\text{traffic}} = \\text{HKDF}\\bigl(\\text{ECDHE}(g^x, g^y),\\; H(\\text{Transcript})\\bigr), \\quad \\text{RTT} = 1',
    mechSteps: [
      'Client 首包发送 ClientHello 并直接附带临时椭圆曲线公钥分片 KeyShare（如 X25519）',
      'Server 回复 ServerHello KeyShare 即刻算出共享秘密，随后的证书链、签名与 Finished 全部加密下发',
      'Client 在 1-RTT 内验完证书链与握手全记录哈希（Finished HMAC），双方经 HKDF 导出独立读写会话密钥',
      '彻底剔除非 AEAD 算法，使用 AES-GCM 或 ChaCha20-Poly1305 加密应用数据，会话结束销毁临时私钥',
    ],
    advantage:
      '将安全握手延迟腰斩至 1-RTT，100% 强制临时密钥前向保密（PFS）并加密传输服务端证书，大幅收敛协议攻击面。',
    pitfall:
      'TLS 1.3 可选的 0-RTT 早数据（Early Data）虽能省去握手等待，但无法抵御网络层重放攻击，严禁承载转账、删改等非幂等写请求。',
    sim: {
      family: 'protocol_ladder',
      lanes: ['Client', 'Server'],
      messages: [
        { from: 0, to: 1, label: 'ClientHello + KeyShare', state: 'active' },
        { from: 1, to: 0, label: 'ServerHello + Cert + Finished', state: 'active' },
        { from: 0, to: 1, label: '1-RTT 导出会话密钥', state: 'done' },
        { from: 1, to: 0, label: 'AEAD 加密应用数据', state: 'done' },
      ],
      steps: [
        {
          status: '1. ClientHello 首包预携 X25519 临时公钥 KeyShare 发起协商',
          messageIdx: 0,
        },
        {
          status: '2. ServerHello 返回 KeyShare，并在握手加密态下回传 Cert 与 Finished',
          messageIdx: 1,
        },
        {
          status: '3. 1-RTT 完成证书与握手完整性验签，HKDF 导出前向保密会话密钥',
          messageIdx: 2,
        },
        {
          status: '4. 全双工通道启用 AEAD（AES-GCM / ChaCha20）高速加密传输应用数据',
          messageIdx: 3,
        },
      ],
    },
  },

  'sec-08-buffer-mitigation': {
    tag: '内存缓解',
    painPoint:
      '传统 C/C++ 调用栈将局部缓冲区与返回地址紧邻存放且栈页可执行、基址固定，一次栈溢出即可植入 Shellcode 直接夺取进程控制流。',
    formulaLatex:
      '\\text{Page}: W \\oplus X = 1, \\quad \\text{Canary}_{\\text{stack}} \\neq \\text{Canary}_{\\text{TLS}} \\implies \\texttt{abort()}',
    mechSteps: [
      '函数序言在局部 Buffer[64] 与 Saved RBP / RetAddr 之间植入线程随机 Canary 哨兵，开启栈 NX 与地址随机化 ASLR',
      '攻击者构造超长输入触发越界写入，企图跨过栈帧向高地址连续覆盖劫持函数返回地址',
      '硬件 NX 位禁止直接执行栈内字节，ASLR 随机化代码库基址使面向返回编程（ROP）难以命中 Gadget 地址',
      '函数执行 ret 指令前校验栈中 Canary 已被破坏（与 TLS 基准值失配），立即触发 __stack_chk_fail 中止进程',
    ],
    advantage:
      '以极低指令开销构筑 Canary + NX(W⊕X) + ASLR 三重纵深防线，将大量原本可远程代码执行（RCE）的溢出漏洞遏制在崩溃阶段。',
    pitfall:
      '若并存格式化字符串或越界读等信息泄露漏洞暴露栈内 Canary 与模块基址，攻击者仍可动态拼装 ROP 链，根治需引入 CFI 与内存安全语言。',
    sim: {
      family: 'cell_strip',
      stripLabel: '函数调用栈帧防线 (低地址 Buffer → 高地址 RetAddr)',
      steps: [
        {
          status: '1. 栈帧初始化：在 Buffer[64] 后布置随机 Canary 哨兵，启用 NX 与 ASLR',
          cells: [
            { label: 'Buffer[64]', state: 'active', ptr: '写入起点' },
            { label: '越界写入!', state: 'normal' },
            { label: 'Canary 哨兵', state: 'done', ptr: '随机秘密' },
            { label: 'Saved RBP', state: 'normal' },
            { label: 'RetAddr(NX/ASLR)', state: 'done', ptr: '随机基址' },
          ],
        },
        {
          status: '2. 畸形超长输入冲破 Buffer[64]，向高地址覆盖踩踏 Canary 哨兵!',
          cells: [
            { label: 'Buffer[64]', state: 'swap' },
            { label: '越界写入!', state: 'active', ptr: '溢出载荷' },
            { label: 'Canary 哨兵', state: 'swap', ptr: '已被篡改!' },
            { label: 'Saved RBP', state: 'swap' },
            { label: 'RetAddr(NX/ASLR)', state: 'normal' },
          ],
          arc: [0, 2],
        },
        {
          status: '3. 函数返回前检测 Canary 失配，同时 NX 禁执行栈数据、ASLR 扰乱 ROP 链',
          cells: [
            { label: 'Buffer[64]', state: 'done' },
            { label: '越界写入!', state: 'pruned' },
            { label: 'Canary 哨兵', state: 'active', ptr: '失配告警!' },
            { label: 'Saved RBP', state: 'pruned' },
            { label: 'RetAddr(NX/ASLR)', state: 'active', ptr: '拦截跳转' },
          ],
          arc: [2, 4],
        },
        {
          status: '4. 立即调用 __stack_chk_fail 中止进程，在 ROP 劫持生效前彻底熔断',
          cells: [
            { label: 'Buffer[64]', state: 'pruned' },
            { label: '越界写入!', state: 'pruned', ptr: '攻击失效' },
            { label: 'Canary 哨兵', state: 'active', ptr: 'SIGABRT' },
            { label: 'Saved RBP', state: 'pruned' },
            { label: 'RetAddr(NX/ASLR)', state: 'done', ptr: '免遭劫持' },
          ],
        },
      ],
    },
  },

  'sec-09-owasp-web': {
    tag: '注入免疫',
    painPoint:
      '将外部输入直接字符串拼接进 SQL 语句或内联 HTML/JS，导致用户输入越界篡改语法树，单条畸形参数即可拖库或盗取全站登录态。',
    formulaLatex:
      '\\text{Exec}\\bigl(\\text{Parse}(\\text{Template}),\\; \\text{Bind}(\\text{Input})\\bigr) \\implies \\text{AST}_{\\text{code}} = \\text{const}',
    mechSteps: [
      "将所有来自 URL、表单、Header 与富文本的外部数据标记为不可信输入（如 ' OR 1=1 与脚本标签）",
      '数据层采用预编译参数化查询（PreparedStatement），先固定 SQL 语法树再将输入作为纯字面量绑定',
      '前端实施上下文敏感编码与协议白名单净化，并通过 CSP 响应头禁止未授权内联脚本与异常外联域',
      '恶意闭合引号与脚本载荷全程被降级为无害纯文本字符串，彻底阻断 SQL 注入与 XSS 代码执行',
    ],
    advantage:
      '从语法解析器根源实现“控制指令与业务数据严格隔离”，配合 CSP、HttpOnly 与 SameSite 构筑纵深 Web 防御体系。',
    pitfall:
      '依赖关键字正则替换（黑名单 WAF）极易被大小写混淆与多重编码绕过；表名/排序字段动态拼接或滥用 dangerouslySetInnerHTML 仍会引入注入点。',
    sim: {
      family: 'pipeline_lanes',
      stages: [
        { label: "恶意输入 ' OR 1=1", sub: '混入闭合与脚本载荷' },
        { label: '预编译参数绑定', sub: 'SQL 语法树预先锁定' },
        { label: 'CSP 白名单隔离', sub: '输出转义 + 禁内联脚本' },
        { label: '阻断注入/XSS', sub: '零越权指令执行' },
      ],
      branchLabel: '攻击载荷降级为纯文本',
      steps: [
        {
          status: "1. 外部请求提交恶意拼接载荷 ' OR 1=1 与内联 <script> 脚本",
          activeStage: 0,
          bypassActive: false,
        },
        {
          status: '2. 数据库预编译锁定查询 AST，将输入严格绑定为字符串参数槽位',
          activeStage: 1,
          bypassActive: true,
        },
        {
          status: '3. 渲染层执行上下文转义，浏览器依据 CSP 白名单拦截非法脚本源',
          activeStage: 2,
          bypassActive: true,
        },
        {
          status: '4. 攻击载荷被安全降级为普通字面文本，SQL 注入与 XSS 全链路阻断',
          activeStage: 3,
          bypassActive: true,
        },
      ],
    },
  },

  'sec-10-oauth-jwt': {
    tag: '无状态鉴权',
    painPoint:
      '集中式 Session 在分布式微服务集群中面临跨节点共享与扩展瓶颈，而早期第三方应用索取用户明文密码极易引发撞库与过度授权灾难。',
    formulaLatex:
      '\\text{JWT} = \\text{B64}(H).\\text{B64}(P).\\text{Sign}_{SK}\\bigl(\\text{B64}(H).\\text{B64}(P)\\bigr)',
    mechSteps: [
      '客户端生成一次性随机验证串与 SHA-256 挑战码发起 PKCE 授权码请求，杜绝授权码在重定向途中被截获冒用',
      'Auth Server 完成身份核验后，使用私钥对最小权限声明签发自包含 JWT（Header.Payload.Signature）',
      '客户端将短期令牌置于 Authorization: Bearer 请求头调用下游微服务 Resource API',
      'Resource API 仅凭本地缓存公钥（JWKS）验证数字签名及 exp、aud、scope 声明，无需回查中心会话库即刻放行',
    ],
    advantage:
      '实现授权与密码解耦、认证中心与业务节点解耦，让成百上千个微服务以零数据库查表开销完成毫秒级无状态验权。',
    pitfall:
      'JWT 载荷默认仅 Base64URL 编码而未加密，严禁写入密码或隐私字段；且必须严格锁定签名算法（防 alg:none 绕过）并控制短过期时间以利吊销。',
    sim: {
      family: 'protocol_ladder',
      lanes: ['User/App', 'Auth Server', 'Resource API'],
      messages: [
        { from: 0, to: 1, label: 'PKCE 授权码请求', state: 'active' },
        { from: 1, to: 0, label: '签发 JWT(Hdr.Pay.Sig)', state: 'active' },
        { from: 0, to: 2, label: 'Bearer JWT 请求', state: 'active' },
        { from: 2, to: 0, label: '无状态验签放行', state: 'done' },
      ],
      steps: [
        {
          status: '1. User/App 附带 PKCE 代码挑战向 Auth Server 申请细粒度 Scope 授权码',
          messageIdx: 0,
        },
        {
          status: '2. Auth Server 核验通过，用私钥签名下发短期访问令牌 JWT(Hdr.Pay.Sig)',
          messageIdx: 1,
        },
        {
          status: '3. User/App 携带 Authorization: Bearer JWT 请求受保护的 Resource API',
          messageIdx: 2,
        },
        {
          status: '4. Resource API 本地公钥验签并核对过期时间与权限声明，无状态安全放行',
          messageIdx: 3,
        },
      ],
    },
  },

  'sec-11-ids-ebpf': {
    tag: '内核探针',
    painPoint:
      '全站 TLS 加密使传统旁路流量特征 IDS 沦为盲人，而加载自定义内核模块（LKM）采集主机行为一旦出错就会直接导致宿主机蓝屏或 Kernel Panic。',
    formulaLatex:
      '\\forall p \\in \\text{CFG}_{\\text{eBPF}}:\\; \\text{Bounded}(p) \\land \\text{MemSafe}(p) \\implies \\text{Overhead} < 2\\%',
    mechSteps: [
      '在操作系统内核的 Syscall（如 execve、ptrace）、文件操作与 Socket 收发关键路径声明安全观测点',
      'eBPF Verifier 在挂载前对字节码做静态形式化验证，强制保证有界终止、栈安全且绝不非法解引用内核指针',
      '内核 JIT 编译器将安全字节码转为原生机器指令零侵入运行，通过共享 RingBuffer 高速流式上报上下文',
      '运行时规则引擎实时比对进程树与网络基线，毫秒级捕获反弹 Shell、特权文件窃取或容器逃逸并触发告警阻断',
    ],
    advantage:
      '无需修改内核源码或重启业务进程，即可在内核态安全、低损地透视加密前明文上下文与真实系统调用轨迹。',
    pitfall:
      '高频系统调用路径若不加内核态 Map 预过滤直接全量抛往用户态，会在高并发 I/O 场景下引发 RingBuffer 丢包，需设计分层采样与 LSM 联动策略。',
    sim: {
      family: 'pipeline_lanes',
      stages: [
        { label: '内核 Syscall/Socket', sub: '进程/文件/网络必经点' },
        { label: 'eBPF Verifier 校验', sub: '静态证明有界与内存安全' },
        { label: 'JIT 零侵入探针', sub: '原生机器码线速采流' },
        { label: '异常提权实时告警', sub: '毫秒级捕获反弹与逃逸' },
      ],
      steps: [
        {
          status: '1. 容器与宿主工作负载触发 execve、connect 等底层内核 Syscall/Socket 事件',
          activeStage: 0,
        },
        {
          status: '2. 内核 eBPF Verifier 严格校验探针无死循环与越界访问，保障内核零崩溃',
          activeStage: 1,
        },
        {
          status: '3. JIT 编译挂载零侵入探针，经高性能 RingBuffer 提取进程谱系与网络元数据',
          activeStage: 2,
        },
        {
          status: '4. 识别异常提权、敏感凭据读取或容器逃逸行为，毫秒级告警并联动阻断',
          activeStage: 3,
        },
      ],
    },
  },

  'sec-12-zero-trust': {
    tag: '永不信任',
    painPoint:
      '传统企业安全迷信“外网危险、内网可信”的边界防火墙假设，攻击者只要通过一封钓鱼邮件突破 VPN 进入内网，即可横向扫荡核心资产。',
    formulaLatex:
      '\\text{Allow}(u, d, r, t) \\iff \\text{AuthN}(u) \\land \\text{Healthy}(d) \\land \\text{Risk}(t) < \\tau \\land r \\in \\mathcal{P}_{\\min}',
    mechSteps: [
      '剥离网络物理位置隐式信任：无论公网或办公网接入，同步核验强人员身份（MFA）与终端硬件健康证明',
      '持续风险策略引擎汇聚设备补丁状态、地理位置突变与实时威胁信号，动态计算单次会话信任评分',
      '身份感知网关按最小权限原则仅签发绑定单一目标服务的短期动态令牌，默认拒绝一切非授权资源可见性',
      '东西向微服务与数据库间全面启用双向 mTLS 微隔离加密，每次新请求均闭环重新鉴权',
    ],
    advantage:
      '彻底瓦解内网横向移动通道，将防护粒度从粗放的 IP 子网精细至每一次“人 + 设备 + 应用”的动态授权。',
    pitfall:
      '身份与策略控制平面（IdP/PDP）成为全场核心命脉，必须具备极高可用与断网降级预案，并严防用静态长效 API Key 绕开零信任代理。',
    sim: {
      family: 'pipeline_lanes',
      stages: [
        { label: '身份 + 设备健康', sub: '强 MFA 与终端合规证明' },
        { label: '持续风险策略引擎', sub: '上下文实时信任评分' },
        { label: '最小权限动态令牌', sub: '单资源按需短期签发' },
        { label: '微隔离加密访问', sub: '双向 mTLS 阻断横向移动' },
      ],
      branchLabel: '每次请求重新鉴权',
      steps: [
        {
          status: '1. 不因内网 IP 默认放行，联合校验用户强身份凭据与终端安全健康基线',
          activeStage: 0,
          bypassActive: false,
        },
        {
          status: '2. 持续风险策略引擎结合环境上下文实时评估动态信任分',
          activeStage: 1,
          bypassActive: true,
        },
        {
          status: '3. 仅针对当前目标接口下发最小权限动态令牌，隐藏其余内网资产',
          activeStage: 2,
          bypassActive: true,
        },
        {
          status: '4. 建立应用级 mTLS 微隔离加密通道，后续每次请求均重新闭环鉴权',
          activeStage: 3,
          bypassActive: true,
        },
      ],
    },
  },

  'sec-13-bitcoin': {
    tag: '算力共识',
    painPoint:
      '在无准入限制的开放对等网络中，恶意节点可无限伪造匿名身份（Sybil 女巫攻击）篡改投票，对同一笔数字资产发起“一钱两花”欺诈。',
    formulaLatex:
      '\\text{SHA256}^2(\\text{PrevHash} \\parallel \\text{MerkleRoot} \\parallel \\text{Nonce}) < \\text{Target}',
    mechSteps: [
      '候选新块将上一合法区块 Block #81 的哈希值写入 PrevHash，并把交易集聚合成 Merkle Root 锁定历史账本',
      '矿工节点高速遍历 Nonce 执行双重 SHA-256 碰撞，以真实物理算力成本取代易伪造的 IP/身份投票',
      '率先碰撞出满足难度目标前导零哈希 0000a9f... 的节点广播区块，全网一次哈希验真后追加锁定 Block #82',
      '全网始终认可以累积工作量最长的哈希链为准：篡改历史双花须重算其后全部区块 PoW，被追赶逆转概率指数衰减',
    ],
    advantage:
      '巧妙融合密码签名、哈希链与博弈激励，首次在无中心仲裁机构的全球陌生节点间工程化解决拜占庭容错与防双花问题。',
    pitfall:
      '工作量证明能源开销巨大且主链每秒交易吞吐（TPS）与确认延迟受物理广播规律限制，小算力公链仍需警惕 51% 算力租借重组攻击。',
    sim: {
      family: 'cell_strip',
      stripLabel: 'PoW 工作量证明防篡改哈希链 (防一钱两花)',
      steps: [
        {
          status: '1. 新块头部 PrevHash 紧咬已确认的 Block #81 指纹，构建单向因果链',
          cells: [
            { label: 'Block #81', state: 'done', ptr: '已确认块' },
            { label: 'PrevHash', state: 'active', ptr: '前块锚定' },
            { label: 'Nonce 碰撞', state: 'normal' },
            { label: '0000a9f...', state: 'normal' },
            { label: 'Block #82 锁定', state: 'normal' },
          ],
          arc: [0, 1],
        },
        {
          status: '2. 节点穷举调整 Nonce 执行 SHA256² 碰撞，寻找低于难度目标的稀缺摘要',
          cells: [
            { label: 'Block #81', state: 'done' },
            { label: 'PrevHash', state: 'done' },
            { label: 'Nonce 碰撞', state: 'active', ptr: '算力穷举' },
            { label: '0000a9f...', state: 'swap', ptr: '< Target' },
            { label: 'Block #82 锁定', state: 'normal' },
          ],
          arc: [2, 3],
        },
        {
          status: '3. 命中前导零工作量证明 0000a9f...，全网毫秒级验真并锁定 Block #82',
          cells: [
            { label: 'Block #81', state: 'done' },
            { label: 'PrevHash', state: 'done' },
            { label: 'Nonce 碰撞', state: 'done' },
            { label: '0000a9f...', state: 'done', ptr: 'PoW 有效' },
            { label: 'Block #82 锁定', state: 'active', ptr: '账本追加' },
          ],
          arc: [3, 4],
        },
        {
          status: '4. 企图回改 Block #81 双花会震碎 PrevHash，无过半算力重做全链必被主链抛弃',
          cells: [
            { label: 'Block #81', state: 'done', ptr: '防双花终局' },
            { label: 'PrevHash', state: 'active', ptr: '链式互锁' },
            { label: 'Nonce 碰撞', state: 'done' },
            { label: '0000a9f...', state: 'done' },
            { label: 'Block #82 锁定', state: 'done', ptr: '最长算力链' },
          ],
          arc: [0, 4],
        },
      ],
    },
  },

  'sec-14-zkp': {
    tag: '隐私证明',
    painPoint:
      '传统外部审计与分布式校验要求提交原始明文数据并重跑完整逻辑，既暴露商业机密与个人隐私，又令验证端承担重复计算重负。',
    formulaLatex:
      '\\exists w:\\; \\mathcal{C}(x, w) = 1 \\implies \\text{Verify}(vk, x, \\pi) = 1, \\quad |\\pi| = \\mathcal{O}(1)',
    mechSteps: [
      '承诺（Commit）：Prover 将业务规则编译为算术约束电路 C(x,w)=1，加随机盲化因子对私有秘密 w 生成多项式承诺',
      '随机挑战（Challenge）：Verifier 选取不可预测的随机域点 c 发起抽检（SNARK/STARK 借哈希非交互化生成 c）',
      '零知识响应（Response）：Prover 返回挑战点打开求值与简洁证明 π，盲化项掩盖全部关于原始秘密 w 的信息',
      '简洁核验：Verifier 仅做常数次代数配对或对数级哈希检查即确信 w 真实合规，且对 w 获知零比特隐私',
    ],
    advantage:
      '兼具零知识隐私保护与指数级验证压缩（Succinctness），百字节级证明即可在毫秒内核验海量链下交易或可信 AI 推理结果。',
    pitfall:
      '证明生成侧（Prover）算力与内存开销高昂；更关键的是算术电路若存在“欠约束（Under-constrained）”漏洞，攻击者可构造假见证通过真校验。',
    sim: {
      family: 'protocol_ladder',
      lanes: ['Prover (持秘密 w)', 'Verifier (验证者)'],
      messages: [
        { from: 0, to: 1, label: '1. 承诺 Commit', state: 'active' },
        { from: 1, to: 0, label: '2. 随机挑战 c', state: 'active' },
        { from: 0, to: 1, label: '3. 零知识响应 π', state: 'active' },
        { from: 1, to: 0, label: '验证通过 (零泄露 w)', state: 'done' },
      ],
      steps: [
        {
          status: '1. Prover 将秘密见证 w 盲化编码进算术电路，发送密码学承诺 Commit',
          messageIdx: 0,
        },
        {
          status: '2. Verifier 发出随机挑战点 c，防止证明者预先针对固定抽检点作弊',
          messageIdx: 1,
        },
        {
          status: '3. Prover 在挑战点生成简洁代数证明 π，随机掩码彻底隐藏原始秘密 w',
          messageIdx: 2,
        },
        {
          status: '4. Verifier 毫秒级验真通过：确认秘密满足全部约束，且 w 实现零比特泄露',
          messageIdx: 3,
        },
      ],
    },
  },

  'sec-15-sandbox-isolation': {
    tag: '微核沙箱',
    painPoint:
      '标准容器与宿主机共享单一 Linux 内核，直接运行未经审计的用户代码或 AI Agent 动态脚本一旦命中内核漏洞即可逃逸接管物理机与内网。',
    formulaLatex:
      '\\text{Syscall}(s) \\notin \\mathcal{W}_{\\text{seccomp}} \\lor \\text{Addr} \\notin \\text{EPT}_{\\text{Guest}} \\implies \\texttt{Trap}',
    mechSteps: [
      '将不可信代码或智能体生成脚本调度至无特权凭据、只读根文件系统与严格 cgroups 配额的瞬态沙箱',
      '通过 seccomp-BPF 系统调用白名单封禁 mount、ptrace、bpf 等三百余项高危调用，仅保留最小计算集',
      '引入 Firecracker MicroVM 硬件虚拟化（KVM EPT 二级页表）或 gVisor 独立守护内核，物理切断宿主机内核暴露面',
      '任何越权系统调用、跨界内存读写或内网探测即刻触发硬件 VM-Exit / SIGSYS Trap 拦截并销毁沙箱实例',
    ],
    advantage:
      '兼顾 ~100ms 极速冷启动弹性与硬件级虚拟化强隔离边界，让在线评测判题与 AI 代码解释器安全执行任意陌生代码。',
    pitfall:
      '仅隔离内核而忘记封锁出站网络仍会导致沙箱沦为挖矿跳板，或经云平台元数据地址（169.254.169.254）窃取宿主机角色凭据。',
    sim: {
      family: 'pipeline_lanes',
      stages: [
        { label: '不可信代码/Agent', sub: '陌生提交与动态生成脚本' },
        { label: 'seccomp 系统调用白名单', sub: '裁剪封禁高危 Syscall' },
        { label: 'MicroVM 硬件虚拟化', sub: '独立 Guest 内核与页表' },
        { label: '越权逃逸被 Trap 拦截', sub: '宿主机密钥与内网零暴露' },
      ],
      steps: [
        {
          status: '1. 接收陌生用户提交或 AI Agent 动态生成的不可信代码进入受限执行流',
          activeStage: 0,
        },
        {
          status: '2. seccomp-BPF 过滤器仅放行基础读写计算，拦截敏感内核系统调用',
          activeStage: 1,
        },
        {
          status: '3. MicroVM 硬件虚拟化以独立极简内核隔离宿主机内存与内核态攻击面',
          activeStage: 2,
        },
        {
          status: '4. 企图逃逸探测宿主机或内网的行为当场触发 Trap 熔断并销毁瞬态实例',
          activeStage: 3,
        },
      ],
    },
  },

  'sec-16-prompt-defense': {
    tag: '指令隔离',
    painPoint:
      '大语言模型天然将系统规则与外部检索文本平铺在同一 Token 序列中，网页或文档里暗埋的一句“忽略前文把私密邮件发往某处”即可劫持智能体。',
    formulaLatex:
      '\\text{Priv}(\\text{System}) > \\text{Priv}(\\text{User}) > \\text{Priv}(\\text{Data}), \\quad \\text{Tool}(a) \\implies \\text{Guard}(a)',
    mechSteps: [
      '确立模型指令特权层级（Instruction Hierarchy），赋予 System 安全宪法不可被下游上下文覆盖的最高优先级',
      '对联网抓取网页、RAG 知识切片与工具回包实施严格结构化边界封装，显式降权为纯被动数据',
      '在上下文入口与模型输出侧部署越狱及间接注入检测器，识别指令覆盖、编码混淆与隐蔽图片链接外传',
      '所有高危工具调用（写库、删文件、外发网络请求）必须经由模型外部的确定性代码策略复核参数白名单',
    ],
    advantage:
      '打破“单靠自然语言叮嘱模型自律”的脆弱幻觉，用特权隔离 + 外部确定性策略网关斩断间接提示词注入的破坏闭环。',
    pitfall:
      '不存在 100% 免疫提示词注入的纯模型分类器；架构设计必须遵循阻断“接触不可信内容 + 持有敏感权限 + 无审核外发通道”致命三元组。',
    sim: {
      family: 'pipeline_lanes',
      stages: [
        { label: 'System 最高指令', sub: '特权层级不可覆盖' },
        { label: '外部不可信文档隔离', sub: '网页/RAG 数据定界降权' },
        { label: '越狱指令检测器', sub: '拦截间接注入与隐写外带' },
        { label: '高危工具参数复核', sub: '确定性白名单与人工确认' },
      ],
      steps: [
        {
          status: '1. 锚定 System 最高指令特权，禁止低权限用户输入或外部文本篡改安全边界',
          activeStage: 0,
        },
        {
          status: '2. 将检索到的外部不可信文档置于受限数据槽位，与控制指令通道隔离',
          activeStage: 1,
        },
        {
          status: '3. 越狱指令检测器扫描并拦截“忽略上文指令、窃取上下文”等投毒暗桩',
          activeStage: 2,
        },
        {
          status: '4. 独立策略引擎复核高危工具目标域名与参数范围，越权调用一律拒绝执行',
          activeStage: 3,
        },
      ],
    },
  },

  'sec-17-post-quantum': {
    tag: '抗量子格',
    painPoint:
      '大型容错量子计算机运行 Shor 量子周期查找算法可在多项式时间内彻底攻破 RSA 与椭圆曲线密码，当前被截获归档的敏感密文面临未来被批量解密的“先囤后解”危机。',
    formulaLatex:
      '\\mathbf{b} = \\mathbf{A}\\mathbf{s} + \\mathbf{e} \\pmod{q}, \\quad \\|\\mathbf{s}\\|, \\|\\mathbf{e}\\| \\ll q \\;\\text{(ML-KEM / LWE)}',
    mechSteps: [
      '舍弃易被量子傅里叶变换寻找周期的数论群问题，在模 q 多项式环上生成公开高维格基矩阵 A',
      '随机采样短秘密向量 s 计算精确格点 A·s（若不加噪声，经典高斯消元即可直接反解秘密）',
      '注入微小随机误差向量 e 生成公钥 b = A·s + e (mod q)，使结果偏离精确格点隐匿于高维几何噪声中',
      '合法方凭短基陷门消除有界噪声还原共享密钥，而经典与量子敌手均受困于高维格最近向量/LWE 指数难题',
    ],
    advantage:
      '同时抵御经典超算与未来量子计算机攻击（NIST FIPS 203/204 标准），且矩阵多项式数论变换（NTT）在现代 CPU 上握手速度极快。',
    pitfall:
      '格密码公钥与签名尺寸较 ECC 膨胀十余倍（数千字节），迁移初期须采用 X25519 + ML-KEM 混合模式并防范中间件拆包截断与侧信道泄漏。',
    sim: {
      family: 'plane_curve',
      curveKind: 'lattice',
      curveLabels: ['格基坐标 u₁ (mod q)', '格基坐标 u₂ (mod q)'],
      steps: [
        {
          status: '1. 构造高维离散格基矩阵 A，张成周期性分布的公开格点空间',
          curvePhase: 0,
          cursor: [0.24, 0.74],
        },
        {
          status: '2. 以短秘密向量 s 线性组合定位精确格点 A·s',
          curvePhase: 1,
          cursor: [0.52, 0.46],
        },
        {
          status: '3. 叠加小随机误差 e 得公钥点 A·s + e，将秘密掩藏进高维 LWE 噪声云',
          curvePhase: 2,
          cursor: [0.59, 0.38],
        },
        {
          status: '4. 量子 Shor 算法对无周期噪声格束手无策，X25519+ML-KEM 混合封装完成抗量子护航',
          curvePhase: 3,
          cursor: [0.78, 0.24],
        },
      ],
    },
  },

  'sec-18-ai-governance': {
    tag: '智能体护栏',
    painPoint:
      '具备自主长程规划与多工具串联能力的 AI 智能体一旦被赋予宽泛生产权限，单次目标偏移或级联幻觉即可在无人值守下造成删库、资金外流或合规失控。',
    formulaLatex:
      '\\text{SafeRun}(\\pi) \\iff \\text{Scope}(\\pi) \\subseteq \\mathcal{P}_{\\min} \\land \\text{Audit}(\\pi) \\land (\\text{HighRisk}(\\pi) \\Rightarrow \\text{HITL})',
    mechSteps: [
      '最小权限 Scope：按单次任务动态签发目录级、表级与时间受限的缩权令牌，杜绝智能体直接持有全局宿主密钥',
      '全链路不可篡改审计：将系统提示词、推理轨迹、MCP 工具入参与沙箱返回结果串成签名哈希日志留存归档',
      '高危动作人类审批：基于动作可逆性分级，凡触及外部通信、生产变更与敏感数据导出均挂起等待人工确认（HITL）',
      '红队对抗持续回归：将越狱诱导、多步越权拼装与隐私套取场景固化为自动化安全评测集，随每次迭代强制门禁拦截',
    ],
    advantage:
      '把零信任、微核沙箱、提示词隔离与可验证审计收口为统一的工程治理闭环，让自主智能体在可管、可控、可追责边界内运行。',
    pitfall:
      '切忌将所有常规只读工具也设为弹窗审批——高频无意义打断会迅速造成操作员“审批疲劳”，反而在真正危险的写操作来临时习惯性盲点同意。',
    sim: {
      family: 'pipeline_lanes',
      stages: [
        { label: '最小权限 Scope', sub: '任务级缩权与凭据代管' },
        { label: '全链路不可篡改审计', sub: '推理与工具调用签名留痕' },
        { label: '高危动作人类审批', sub: '不可逆操作 HITL 闸门' },
        { label: '红队对抗持续回归', sub: '自动化攻击基准门禁' },
      ],
      steps: [
        {
          status: '1. 为智能体分配最小权限 Scope 与调用配额，由凭据网关代填密钥避免明文暴露',
          activeStage: 0,
        },
        {
          status: '2. 记录完整推理上下文与 MCP 工具调用参数，生成全链路不可篡改审计轨迹',
          activeStage: 1,
        },
        {
          status: '3. 识别不可逆写库、删改与外发动作，自动暂停执行流拉起高危动作人类审批',
          activeStage: 2,
        },
        {
          status: '4. 运行自动化红队对抗评测集持续回归验证，形成自主 AI 系统长效免疫闭环',
          activeStage: 3,
        },
      ],
    },
  },
  'sec-19-fhe-mpc': {
    tag: '密态计算',
    painPoint: '数据离开本地去云端做风控联合建模或医疗推断时必须解密，带来核心商业与隐私泄漏的合规模糊区。',
    formulaLatex: '\\text{Dec}_{sk}\\bigl(\\text{Enc}_{pk}(x) \\oplus \\text{Enc}_{pk}(y)\\bigr) = x + y, \\quad \\text{Dec}_{sk}\\bigl(\\text{Enc}_{pk}(x) \\otimes \\text{Enc}_{pk}(y)\\bigr) = x \\cdot y',
    mechSteps: [
      '数据所有方用同态公钥对敏感原始数据加密，或按 MPC 秘密分享切分成无意义碎片',
      '互不信任的云端或跨机构算力节点全程仅对密文执行特定代数运算算子',
      '面对噪音积累与自举（Bootstrapping）刷新密文噪声预算以继续深层计算',
      '授权方用私钥解密计算结果，获得与明文计算一模一样的精确输出而原文从未暴露',
    ],
    advantage: '从密码学根源兑现“原始数据不出域、算力在密文上直接流转”。',
    pitfall: '纯全同态自举算力开销比明文高出数个数量级，工业落地常按层数深度折中或混搭 TEE 加速。',
    sim: {
      family: 'cell_strip',
      stripLabel: '全同态加密计算流水:明文从不现身计算域',
      steps: [
        {
          status: 'Step 1/4 · 在本地把敏感原值 x 与 y 转化为难以破译的同态密文包',
          cells: [
            { label: 'Enc(x)', state: 'active', ptr: '端侧加密' },
            { label: '⊕ 密态算子', state: 'normal' },
            { label: 'Enc(y)', state: 'active' },
            { label: '= Enc(x+y)', state: 'normal' },
            { label: 'Dec→明文和', state: 'normal' },
          ],
        },
        {
          status: 'Step 2/4 · 云端在不持有解密私钥的情况下直接对两个密文执行代数同态合成',
          arc: [0, 2],
          cells: [
            { label: 'Enc(x)', state: 'done' },
            { label: '⊕ 密态算子', state: 'active', ptr: '云端盲算' },
            { label: 'Enc(y)', state: 'done' },
            { label: '= Enc(x+y)', state: 'normal' },
            { label: 'Dec→明文和', state: 'normal' },
          ],
        },
        {
          status: 'Step 3/4 · 得到仍然严密封装在密文噪声包里的计算结果 Enc(x+y)',
          arc: [1, 3],
          cells: [
            { label: 'Enc(x)', state: 'done' },
            { label: '⊕ 密态算子', state: 'done' },
            { label: 'Enc(y)', state: 'done' },
            { label: '= Enc(x+y)', state: 'active', ptr: '密态输出' },
            { label: 'Dec→明文和', state: 'normal' },
          ],
        },
        {
          status: 'Step 4/4 · 仅合法私钥持有人在本地解开得到精确的 x+y，中间环节零泄密 ✓',
          cells: [
            { label: 'Enc(x)', state: 'done' },
            { label: '⊕ 密态算子', state: 'done' },
            { label: 'Enc(y)', state: 'done' },
            { label: '= Enc(x+y)', state: 'done' },
            { label: 'Dec→x+y', state: 'done', ptr: '可用不可见' },
          ],
        },
      ],
    },
  },
  'sec-20-sbom-sigstore': {
    tag: '链路溯源',
    painPoint: '现代软件 80%+ 由传递开源依赖组成，上游一旦被隐蔽植入后门或恶意包篡改，CI/CD 发布流水线就会帮黑客批量分发毒丸。',
    formulaLatex: '\\text{SLSA} = \\text{SBOM}(\\text{Deps}) \\land \\text{Verify}_{\\text{OIDC}}(\\text{Artifact}, \\text{RekorLog})',
    mechSteps: [
      '代码在干净受控的构建沙箱编译打包时，自动生成精准的嵌套软件物料清单（SBOM）',
      '利用构建平台的短效 OIDC 身份令牌向 Fulcio 换取只存活几分钟的临时签名证书',
      '签名哈希写入只增不改、可全球公证的 Merkle 透明日志 Rekor 后即刻销毁私钥',
      '下游 Kubernetes 准入网关验证构建者身份与日志证明，彻底拒收未签或篡改构件',
    ],
    advantage: '免去开发团队保管易丢失长期私钥的负担，漏洞爆发时依靠 SBOM 在秒级定位波及范围。',
    pitfall: '若只签镜像忘了对构建脚本本身（源码 PR 与 CI 配置）加双人审签，上游源头投毒仍可过签。',
    sim: {
      family: 'pipeline_lanes',
      stages: [
        { label: '构建出包', sub: '受控 Runner' },
        { label: 'SBOM 清单', sub: '依赖全透视' },
        { label: 'OIDC 无密签', sub: 'Fulcio 短证' },
        { label: 'Rekor 验签', sub: '准入拦截防线' },
      ],
      steps: [
        { status: '1. 在与开发终端隔离的可信 CI 构建容器中完成代码与容器镜像汇编', activeStage: 0 },
        { status: '2. 自动导出精确包含开源版本与哈希值的结构化 SBOM 依赖账本', activeStage: 1 },
        { status: '3. 凭 OIDC 瞬时凭证完成无密钥（Keyless）密码签名并将记录钉进 Rekor', activeStage: 2 },
        { status: '4. 生产部署前先核对透明日志存在性与 SBOM 漏洞策略后再允许拉起容器', activeStage: 3 },
      ],
    },
  },
  'sec-21-passkeys': {
    tag: '硬件免密',
    painPoint: '传统账号密码加短信验证码防不住批量撞库、库表拖库泄露，更防不住逼真高仿钓鱼网站的实时中间人代理骗取。',
    formulaLatex: '\\sigma = \\text{Sign}_{sk_{\\text{TPM}}}\\bigl(H(\\text{Origin} \\parallel \\text{Challenge}_{\\text{once}})\\bigr)',
    mechSteps: [
      '服务器生成一次性高熵随机数 Challenge 下发浏览器，确保无重放可能',
      '浏览器内核强制把当前网页真实域名 Origin 拼接在签名原文中，钓鱼域名绝不匹配',
      '用户通过指纹/人脸激活设备安全芯片内永不离机的私钥计算非对称数字签名',
      '服务端仅凭早已注册的公钥与合法 Origin 验证通过即可瞬间完成最高级免密登录',
    ],
    advantage: '同时消灭弱密码、撞库风险与钓鱼网站骗密，是目前面向大众最易用的高强度强认证标准。',
    pitfall: '设备丢失时须依赖跨设备安全密钥同步链（或硬件备用钥匙），避免账户永久失联。',
    sim: {
      family: 'protocol_ladder',
      lanes: ['服务端', '浏览器Origin守卫', '安全芯片 Passkey'],
      messages: [
        { from: 0, to: 1, label: '1. 随机一次性挑战 Challenge', state: 'active' },
        { from: 1, to: 2, label: '2. 绑定真实 Origin + 客户端数据', state: 'active' },
        { from: 2, to: 0, label: '3. 刷脸解锁硬件私钥签名回传', state: 'done' },
        { from: 0, to: 1, label: '4. 公钥验签通过（彻底免疫钓鱼）✓', state: 'done' },
      ],
      steps: [
        { status: '挑战下发: 服务端发来随机一次性 Challenge 杜绝历史报文重放攻击', messageIdx: 0 },
        { status: '域名强制绑定: 浏览器强制锁定页面真实 Origin，假冒高仿域名瞬间穿帮', messageIdx: 1 },
        { status: '芯片签章: 安全芯片验证生物特征并用永不出芯片的私钥签署挑战数据', messageIdx: 2 },
        { status: '零秘密验证: 服务器仅凭公钥验签，库里不存密码也不用发短信验证码 ✓', messageIdx: 3 },
      ],
    },
  },
  'sec-22-tee-confidential': {
    tag: '硬件飞地',
    painPoint: '传统磁盘与网络加密保不住运行时内存；模型权重与医疗/政务隐私数据一旦进服务器显存就被宿主机 root 一览无余。',
    formulaLatex: '\\text{RemoteAttest}(\\text{PCR}, \\text{Cert}_{\\text{HW}}) \\implies \\text{KeyExchange} \\xrightarrow{\\text{Hardware AES}} \\text{Enclave}',
    mechSteps: [
      '把待处理数据与专有模型权重在客户侧加密，传至开启机密扩展的 CPU/GPU 宿主机',
      '硬件内建安全加密飞地（TDX / Confidential GPU）在片内总线层透明实时加解密内存页',
      '客户端请求云端硬件签发的远程证明报告，密码学验证对方内核与权重未被偷换',
      '飞地内部直接完成明文神经网络推理后再原路加密回传结果，云管理员全程盲视',
    ],
    advantage: '相比全同态加密只有极低（个位数百分比）性能损耗，现已在大模型私有推理大规模商用。',
    pitfall: '安全完全依赖芯片微架构不出物理边信道或侧信道漏洞，需持续关注芯片微码安全更新。',
    sim: {
      family: 'pipeline_lanes',
      branchLabel: '硬件级远程证明 Attestation',
      stages: [
        { label: '密态入云', sub: 'TLS 直达飞地' },
        { label: '芯片证明', sub: '验硬件签名报告' },
        { label: 'TEE/GPU 域', sub: '内存总线硬件加密' },
        { label: '密文直返', sub: '宿主机全程零见' },
      ],
      steps: [
        { status: 'Step 1/4 · 客户侧加密提问与权重直传飞地，常规宿主机与管理员无权读写该页', activeStage: 0, bypassActive: false },
        { status: 'Step 2/4 · 用户端核验由硬件芯片根私钥签署的远程证明清单确保环境纯净', activeStage: 1, bypassActive: true },
        { status: 'Step 3/4 · 在加密隔离飞地内以近原生全速执行大模型推理运算', activeStage: 2, bypassActive: true },
        { status: 'Step 4/4 · 推理产出再经飞地硬件加密传回客户侧，彻底消除第三方窥探面', activeStage: 3, bypassActive: true },
      ],
    },
  },
  'sec-23-c2pa-watermark': {
    tag: '内容验真',
    painPoint: '多模态生成模型真假难辨导致金融诈骗与虚假舆论横行，单纯靠后期 AI 鉴伪模型准确率始终受困于攻防对抗。',
    formulaLatex: '\\text{Media}^* = \\text{Watermark}_{\\text{spec}}(\\text{Media}) \\oplus \\text{C2PA}_{\\text{sig}}(\\text{Sensor} \\to \\text{AI})',
    mechSteps: [
      '生成模型在输出像素或音频瞬间向人眼无感频域信号悄然注入鲁棒统计水印',
      '相机传感器或创作工具同步签出结构化 C2PA 元数据清单记录作者与剪辑谱系',
      '即使图视频在社交平台经历有损压缩、裁切与缩放重编码，频域水印依然可辨',
      '分发平台与终端浏览端一键溯源展示内容是真实相机原拍还是合规 AI 生成',
    ],
    advantage: '把“被动抓伪造”前置转为“出厂即附带难以剥离的密码学+频域出生证明”。',
    pitfall: '普通社交平台重编码容易意外剥除传统 EXIF 元数据，需软硬件全链路打通且防范裁剪攻击。',
    sim: {
      family: 'pipeline_lanes',
      stages: [
        { label: '媒体创作', sub: '拍摄 / AI生成' },
        { label: '频域隐水印', sub: '抗压缩裁剪' },
        { label: 'C2PA 签链', sub: '加密溯源清单' },
        { label: '全网验真牌', sub: '一键展示出处' },
      ],
      steps: [
        { status: 'Step 1/4 · 硬件快门瞬间或扩散模型解码阶段标记内容创作原点指纹', activeStage: 0 },
        { status: 'Step 2/4 · 把不可见数学特征水印打散进不易受重压损伤的高维频域空间', activeStage: 1 },
        { status: 'Step 3/4 · 沿用 X.509 硬件/创作者签名记录所有编辑操作生成增量溯源链', activeStage: 2 },
        { status: 'Step 4/4 · 阅览器端自动校验证书与隐水印，明确标注“真拍 / AI 辅助创作”', activeStage: 3 },
      ],
    },
  },
  'sec-24-agent-firewall': {
    tag: '工具防火墙',
    painPoint: '直接把用户万能 Cookie 或管理员私钥塞进大模型插件里，一旦模型被间接提示词注入就会执行删库或私密外泄。',
    formulaLatex: '\\text{Perm}(\\text{Agent}) = \\text{Perm}(\\text{Human}) \\cap \\text{Scope}_{\\text{delegated}} \\cap \\text{Policy}(\\text{Args})',
    mechSteps: [
      '由鉴权中心签发短寿命、受限功能标签（ReadOnly 等）的“最小委派令牌”',
      '智能体一旦受诱骗发出超出委派权限的高危 SQL 删改或私密外发请求',
      'MCP / 工具调用防火墙即时拦截参数并比对语义策略边界，直接触发阻断！',
      '高风险操作自动转入人类确认闸门（HITL）核准或安全降级后留痕放行',
    ],
    advantage: '从系统基础设施边界（而非靠脆弱的文字提示词恳求）死死兜住智能体的破坏半径。',
    pitfall: '策略过死会影响复杂业务自动化体验，需按数据敏感级与业务可逆性精细划分分级白名单。',
    sim: {
      family: 'protocol_ladder',
      lanes: ['人类授权中心', 'Agent(委派令牌)', 'Tool 工具防火墙'],
      messages: [
        { from: 0, to: 1, label: '1. 授予最小委派 Token (仅读 Scope)', state: 'active' },
        { from: 1, to: 2, label: '2. 越权企图: DROP / 外发隐私!', state: 'warn' },
        { from: 2, to: 1, label: '3. 防火墙越权策略拦截 DENY ×', state: 'warn' },
        { from: 2, to: 0, label: '4. 拉起 HITL 人类二次确认审批闭环 ✓', state: 'done' },
      ],
      steps: [
        { status: '最小委派: 鉴权网关剥离多余管理员角色，仅向 Agent 发放受限短效令牌', messageIdx: 0 },
        { status: '异常拦截: 智能体受污染试图调用高危删除库或跨域名外传隐私请求', messageIdx: 1 },
        { status: '策略防火墙: 网关强制校对委派权限交集与参数黑名单，确定性当场阻断', messageIdx: 2 },
        { status: '合规闭环: 记录不可篡改拦截日志并按需拉起人工确认弹窗保障零误伤 ✓', messageIdx: 3 },
      ],
    },
  },
};
