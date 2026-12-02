'use client'

import LessonLayout, { type LessonMeta } from '@shared/components/ui/book/LessonLayout'
import { THEMES } from '@shared/components/ui/book/theme'
import {
  PageTitle, SectionTitle, BookParagraph, BookCode, BookAlert, BookList,
} from '@shared/components/ui/book/BookContent'

const META: LessonMeta = {
  subject: '网络安全',
  chapterTitle: '文件上传安全',
  chapterNumber: 6,
  totalChapters: 10,
  subjectHref: '/study/security/frontend',
  prevChapter: { label: 'SQL注入防护', href: '/study/security/frontend/sql' },
  nextChapter: { label: '敏感信息保护', href: '/study/security/frontend/sensitive' },
  theme: THEMES.security,
}

const bypassExamples = `// 1. 仅在前端校验扩展名（可被抓包或改名直接绕过）
if (!file.name.endsWith('.png')) {
  alert('仅支持 PNG 图片');
  return;
}

// 2. 伪造 Content-Type 或双写扩展名
// POST /api/upload
// filename="shell.php.jpg" 或 "shell.phtml"
// Content-Type: image/jpeg
// 文件内容实际为: <?php system($_GET['cmd']); ?>`

const magicBytesCode = `// 服务端基于文件头魔数（Magic Bytes）校验真实格式
const MAGIC_SIGNATURES = [
  { ext: 'png', mime: 'image/png', bytes: [0x89, 0x50, 0x4e, 0x47] },
  { ext: 'jpg', mime: 'image/jpeg', bytes: [0xff, 0xd8, 0xff] },
  { ext: 'pdf', mime: 'application/pdf', bytes: [0x25, 0x50, 0x44, 0x46] },
];

function detectSafeExtension(buffer) {
  for (const sig of MAGIC_SIGNATURES) {
    const matched = sig.bytes.every((byte, idx) => buffer[idx] === byte);
    if (matched) return sig;
  }
  return null;
}`

const safeStorageCode = `const crypto = require('crypto');
const path = require('path');

function buildSafeStorageTarget(detectedExt) {
  // 彻底抛弃用户原始文件名，使用随机 UUID 重命名
  const safeName = crypto.randomUUID() + '.' + detectedExt;
  // 存放在脱离 Web 根路径的对象存储或只读静态目录
  const safeDir = path.resolve('/var/data/user-uploads');
  return { safeName, fullPath: path.join(safeDir, safeName) };
}`

const frontendUploadCase = `// 前端：先做友好预检（提升体验，但不替代服务端校验）
const ALLOWED_MIME = new Set(['image/png', 'image/jpeg', 'image/webp']);
const MAX_SIZE_BYTES = 5 * 1024 * 1024;

function validateBeforeUpload(file) {
  if (!ALLOWED_MIME.has(file.type)) {
    throw new Error('仅支持 PNG / JPEG / WebP 图片');
  }
  if (file.size > MAX_SIZE_BYTES) {
    throw new Error('单个文件大小不能超过 5MB');
  }
  return true;
}`

const backendUploadCase = `// 后端 Express：大小限制 + 白名单 + 魔数校验 + 隔离存储
app.post('/api/upload', upload.single('file'), async (req, res) => {
  const file = req.file;
  if (!file || file.size > 5 * 1024 * 1024) {
    return res.status(400).json({ error: '文件缺失或超过 5MB 限制' });
  }

  const detected = detectSafeExtension(file.buffer);
  if (!detected || detected.mime !== file.mimetype) {
    return res.status(400).json({ error: '文件内容与声明类型不符' });
  }

  const { safeName, fullPath } = buildSafeStorageTarget(detected.ext);
  await fs.promises.writeFile(fullPath, file.buffer, { flag: 'wx' });

  res.setHeader('Content-Disposition', 'attachment');
  res.json({ success: true, key: safeName });
});`

const SPREADS = [
  {
    label: '攻击概述',
    left: (
      <div className="space-y-4">
        <PageTitle>文件上传漏洞概述</PageTitle>
        <SectionTitle>1. 风险本质</SectionTitle>
        <BookParagraph>
          当 Web 应用允许用户上传头像、附件或文档，却未对文件类型、真实内容与存储路径做严格隔离时，攻击者就可能上传可执行脚本、恶意 SVG 或超大畸形文件，进而引发远程代码执行（RCE）、存储型 XSS 或服务拒绝攻击。
        </BookParagraph>
        <SectionTitle>2. 常见危害</SectionTitle>
        <BookList items={[
          '上传 WebShell（JSP / PHP / ASPX）接管服务器控制权',
          '上传含 script 标签的 SVG / HTML 文件触发同源 XSS',
          '利用路径穿越（../）覆盖应用配置文件或静态模板',
          '上传压缩炸弹或超大文件耗尽磁盘与内存资源',
        ]} />
      </div>
    ),
    right: (
      <div className="space-y-4">
        <SectionTitle>3. 典型高危功能点</SectionTitle>
        <BookList items={[
          '用户头像与富文本编辑器图片上传接口',
          '文档解析、表格导入（CSV / XLSX）与在线解压服务',
          '模型训练数据集与评测附件压缩包上传入口',
          '未做鉴权的静态资源对象存储直传签名接口',
        ]} />
        <BookAlert
          type="warning"
          message="前端文件选择器的 accept 属性与后缀校验仅用于交互提示，任何 HTTP 请求都可被代理工具改包绕过，最终防线必须在服务端执行。"
        />
      </div>
    ),
  },
  {
    label: '绕过手法',
    left: (
      <div className="space-y-4">
        <PageTitle>常见校验绕过手法</PageTitle>
        <SectionTitle>1. 客户端与报文伪造</SectionTitle>
        <BookList items={[
          '直接用 curl 或代理拦截请求，篡改 Content-Type 为 image/png',
          '黑名单漏判变体后缀：如禁止 .php 却放行 .phtml / .php5 / 大小写混写',
          '双写或特殊字符截断：如 shell.php;.jpg 或旧环境空字节截断',
          '利用解析漏洞：在未禁用脚本解析的目录中上传图片马',
        ]} />
      </div>
    ),
    right: (
      <div className="space-y-4">
        <SectionTitle>2. 脆弱校验示例</SectionTitle>
        <BookCode language="javascript" code={bypassExamples} />
        <BookAlert
          type="info"
          message="黑名单永远防不住新解析规则和大小写组合；所有允许上传的文件类型必须收敛到最小白名单。"
        />
      </div>
    ),
  },
  {
    label: '纵深防御',
    left: (
      <div className="space-y-4">
        <PageTitle>文件上传纵深防御</PageTitle>
        <SectionTitle>1. 白名单 + 魔数双重校验</SectionTitle>
        <BookParagraph>
          服务端应同时校验后缀白名单与文件头魔数（Magic Bytes），对于图片场景推荐用图像库二次重绘并剥离 EXIF 元数据，彻底清除夹带脚本。
        </BookParagraph>
        <BookCode language="javascript" code={magicBytesCode} />
      </div>
    ),
    right: (
      <div className="space-y-4">
        <SectionTitle>2. 随机重命名与目录隔离</SectionTitle>
        <BookList items={[
          '禁止保留用户提交的原始文件名与相对路径',
          '使用随机 UUID 生成存储 Key，禁止目录浏览与脚本执行权限',
          '最好托管到独立静态域名或对象存储，隔离主站 Cookie 作用域',
          '下载接口强制附加 X-Content-Type-Options: nosniff 与下载响应头',
        ]} />
        <BookCode language="javascript" code={safeStorageCode} />
      </div>
    ),
  },
  {
    label: '实战案例',
    left: (
      <div className="space-y-4">
        <PageTitle>前端预检交互</PageTitle>
        <BookParagraph>
          前端在发起上传前检查 MIME 与体积上限，避免无效大文件占用带宽并第一时间给出清晰提示：
        </BookParagraph>
        <BookCode language="javascript" code={frontendUploadCase} />
      </div>
    ),
    right: (
      <div className="space-y-4">
        <PageTitle>服务端安全接收</PageTitle>
        <BookParagraph>
          服务端执行流式大小熔断、魔数校验与随机路径写入，确保任意恶意载荷无法被当作可执行资源解析：
        </BookParagraph>
        <BookCode language="javascript" code={backendUploadCase} />
      </div>
    ),
  },
]

export default function FileUploadSecurityPage() {
  return <LessonLayout meta={META} spreads={SPREADS} />
}
