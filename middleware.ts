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
}

export function middleware(request: NextRequest) {
  const { pathname } = request.nextUrl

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

  const route = Object.entries(LIMITS).find(([prefix]) =>
    pathname === prefix || pathname.startsWith(prefix + '/')
  )
  if (!route) return NextResponse.next()

  const [prefix, { max, windowMs }] = route
  const ip =
    request.headers.get('x-forwarded-for')?.split(',')[0]?.trim() ||
    request.headers.get('x-real-ip') ||
    'anonymous'
  const id = `${ip}:${prefix}`
  const now = Date.now()

  if (now >= nextSweep) {
    nextSweep = now + 15000
    rateMap.forEach((value, key) => {
      if (now >= value.resetAt) rateMap.delete(key)
    })
  }

  let entry = rateMap.get(id)
  if (!entry && rateMap.size >= MAX_RATE_ENTRIES) {
    return NextResponse.json({ error: '服务繁忙，请稍后再试', retryAfter: 15 },
      { status: 429, headers: { 'Retry-After': '15' } })
  }

  if (!entry || now >= entry.resetAt) {
    entry = { count: 0, resetAt: now + windowMs }
    rateMap.set(id, entry)
  }

  entry.count++

  if (entry.count > max) {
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
  res.headers.set('X-RateLimit-Limit', String(max))
  res.headers.set('X-RateLimit-Remaining', String(Math.max(0, max - entry.count)))
  res.headers.set('X-RateLimit-Reset', String(Math.ceil(entry.resetAt / 1000)))
  return res
}

export const config = { matcher: '/api/:path*' }
