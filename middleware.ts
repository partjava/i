import { NextRequest, NextResponse } from 'next/server'

const rateMap = new Map<string, { count: number; resetAt: number }>()

const MAX_RATE_ENTRIES = 50000
let nextSweep = 0

const LIMITS: Record<string, { max: number; windowMs: number }> = {
  '/api/ai/code-patch': { max: 30, windowMs: 60000 },
  '/api/ai/note-insights': { max: 30, windowMs: 60000 },
  '/api/ai/agent/stream': { max: 30, windowMs: 60000 },
  '/api/ai/assistant': { max: 30, windowMs: 60000 },
  '/api/ai/chat': { max: 30, windowMs: 60000 },
  '/api/ai/conversations': { max: 60, windowMs: 60000 },
  '/api/execute-code': { max: 20, windowMs: 60000 },
  '/api/auth/register': { max: 5, windowMs: 60000 },
  '/api/forgot-password': { max: 3, windowMs: 60000 },
  '/api/search': { max: 30, windowMs: 60000 },
  '/api/notes': { max: 60, windowMs: 60000 },
  '/api/comments': { max: 30, windowMs: 60000 },
  '/api/upload': { max: 10, windowMs: 60000 },
  '/api/stats/visit': { max: 90, windowMs: 60000 },
  '/api/pdf-books': { max: 60, windowMs: 60000 },
  '/api/images': { max: 120, windowMs: 60000 },
}

const PAGE_BURST_LIMIT = { max: 120, windowMs: 60000 }

const SCANNER_PREFIXES = [
  '/.env',
  '/.git',
  '/wp-login',
  '/wp-admin',
  '/wp-content',
  '/wp-includes',
  '/xmlrpc.php',
  '/phpmyadmin',
  '/pma',
  '/adminer',
  '/cgi-bin',
  '/boaform',
  '/actuator',
  '/vendor/phpunit',
  '/config.php',
  '/shell.php',
  '/.ds_store',
  '/.htaccess',
]

const BLOCKED_UA_PATTERNS = [
  'bytespider',
  'gptbot',
  'chatgpt-user',
  'ccbot',
  'claudebot',
  'anthropic-ai',
  'amazonbot',
  'perplexitybot',
  'google-extended',
  'semrushbot',
  'ahrefsbot',
  'mj12bot',
  'dotbot',
  'blexbot',
  'dataforseobot',
  'petalbot',
  'httrack',
  'webcopier',
  'offline explorer',
]

let blockedIps = new Set<string>()
let nextBlockSync = 0

function extractIp(request: NextRequest): string {
  const raw =
    request.headers.get('x-forwarded-for')?.split(',')[0]?.trim() ||
    request.headers.get('x-real-ip')?.trim() ||
    'anonymous'
  if (raw.startsWith('::ffff:')) return raw.slice(7)
  if (raw === '::1' || raw === '0:0:0:0:0:0:0:1') return '127.0.0.1'
  return raw
}

function isLoopback(ip: string): boolean {
  return ip === '127.0.0.1' || ip === '::1' || ip === 'localhost' || ip === 'anonymous'
}

async function syncBlockedIpsIfNeeded(now: number): Promise<void> {
  if (now < nextBlockSync) return
  nextBlockSync = now + 20000
  const controller = new AbortController()
  const timer = setTimeout(() => controller.abort(), 800)
  try {
    const resp = await fetch('http://127.0.0.1:8080/internal/traffic/blocked-ips', {
      cache: 'no-store',
      signal: controller.signal,
    })
    if (resp.ok) {
      const data = (await resp.json()) as { ips?: unknown }
      if (Array.isArray(data?.ips)) {
        const next = new Set<string>()
        for (const item of data.ips) {
          if (typeof item === 'string' && item.trim()) {
            next.add(item.trim())
          }
        }
        blockedIps = next
      }
    }
  } catch {
    // 后端未启动或超时时保持静默放行，避免影响正常用户访问
  } finally {
    clearTimeout(timer)
  }
}

export async function middleware(request: NextRequest) {
  const { pathname } = request.nextUrl
  const lowerPath = pathname.toLowerCase()

  if (
    process.env.NODE_ENV === 'production' &&
    request.nextUrl.protocol === 'http:' &&
    request.nextUrl.hostname === 'www.partjava.com'
  ) {
    const u = new URL(request.url)
    u.protocol = 'https:'
    u.port = ''
    return NextResponse.redirect(u.toString())
  }

  // 1. 拦截常见漏洞扫描路径
  if (SCANNER_PREFIXES.some((prefix) => lowerPath === prefix || lowerPath.startsWith(prefix + '/') || lowerPath.startsWith(prefix + '.'))) {
    return NextResponse.json({ error: 'Forbidden' }, { status: 403 })
  }

  // 2. 拦截高消耗 AI 训练/商业采集爬虫
  const ua = (request.headers.get('user-agent') || '').toLowerCase()
  if (ua && BLOCKED_UA_PATTERNS.some((pat) => ua.includes(pat))) {
    return NextResponse.json({ error: 'Forbidden' }, { status: 403 })
  }

  const ip = extractIp(request)
  const now = Date.now()

  // 3. 同步并执行 IP 黑名单拦截（跳过本机回环与管理端）
  if (!isLoopback(ip) && !lowerPath.startsWith('/api/admin/')) {
    await syncBlockedIpsIfNeeded(now)
    if (blockedIps.has(ip)) {
      return NextResponse.json(
        { error: '当前 IP 已被限制访问，如有误封请联系管理员' },
        { status: 403 }
      )
    }
  }

  // 4. 限流（API 精细规则 + 匿名页面防高频爬取规则）
  let bucketKey: string | null = null
  let limit = PAGE_BURST_LIMIT

  if (lowerPath.startsWith('/api/')) {
    const route = Object.entries(LIMITS).find(([prefix]) =>
      pathname === prefix || pathname.startsWith(prefix + '/')
    )
    if (!route) return NextResponse.next()
    const [prefix, rule] = route
    bucketKey = `${ip}:${prefix}`
    limit = rule
  } else {
    bucketKey = `${ip}:__page__`
    limit = PAGE_BURST_LIMIT
  }

  if (now >= nextSweep) {
    nextSweep = now + 15000
    rateMap.forEach((value, key) => {
      if (now >= value.resetAt) rateMap.delete(key)
    })
  }

  let entry = rateMap.get(bucketKey)
  if (!entry && rateMap.size >= MAX_RATE_ENTRIES) {
    return NextResponse.json(
      { error: '服务繁忙，请稍后再试', retryAfter: 15 },
      { status: 429, headers: { 'Retry-After': '15' } }
    )
  }

  if (!entry || now >= entry.resetAt) {
    entry = { count: 0, resetAt: now + limit.windowMs }
    rateMap.set(bucketKey, entry)
  }

  entry.count++

  if (entry.count > limit.max) {
    const seconds = Math.ceil((entry.resetAt - now) / 1000)
    return new Response(
      JSON.stringify({ error: '请求过于频繁，请稍后再试', retryAfter: seconds }),
      {
        status: 429,
        headers: {
          'Content-Type': 'application/json',
          'Retry-After': String(seconds),
        },
      }
    )
  }

  const res = NextResponse.next()
  res.headers.set('X-RateLimit-Limit', String(limit.max))
  res.headers.set('X-RateLimit-Remaining', String(Math.max(0, limit.max - entry.count)))
  res.headers.set('X-RateLimit-Reset', String(Math.ceil(entry.resetAt / 1000)))
  return res
}

export const config = {
  matcher: [
    '/((?!_next/static|_next/image|favicon\\.ico|robots\\.txt|sitemap\\.xml|images/|models/|monaco/|pdfjs/|avatars/|mansion/|sanctuary/|icons/|pdf\\.worker\\.min\\.mjs).*)',
  ],
}
