/** @type {import('next').NextConfig} */
const nextConfig = {
  // 基础开发与性能配置
  env: { NEXT_PUBLIC_COURSE_PAGES: String(require('./app/_shared/data/rag-index.json').docCount) },
  reactStrictMode: true,       // 开发环境下启用React严格模式，帮助发现问题
  swcMinify: true,             // 生产环境使用SWC压缩，提升构建速度
  
  async rewrites() {
    return {
      beforeFiles: [{
        source: '/',
        has: [
          {
            type: 'host',
            value: '(?:www\\.)?pyigpt\\.com',
          },
        ],
        destination: '/challenges',
      }],
      afterFiles: [{
        source: '/api/:path*',
        destination: 'http://localhost:8080/api/:path*',
      }],
      fallback: [],
    }
  },
  
  // 生成确定性构建ID（支持多副本部署与长期静态资源缓存一致性）
  generateBuildId: async () => {
    if (process.env.NEXT_BUILD_ID) return process.env.NEXT_BUILD_ID;
    if (process.env.VERCEL_GIT_COMMIT_SHA) return process.env.VERCEL_GIT_COMMIT_SHA.slice(0, 12);
    try {
      const { execSync } = require('child_process');
      const sha = execSync('git rev-parse --short HEAD', { stdio: ['ignore', 'pipe', 'ignore'] })
        .toString()
        .trim();
      if (sha) return `git-${sha}`;
    } catch {}
    return 'partjava-prod';
  },
  
  // 实用的实验性优化（保留经过验证的优化项）
  experimental: {
    proxyTimeout: 210000,
    optimizeCss: true,
    optimizePackageImports: ['antd', '@ant-design/icons', 'lucide-react', 'framer-motion', 'react-icons'],
    scrollRestoration: true,   // 浏览器原生滚动位置恢复
    turbo: {
      rules: {
        '*.svg': {
          loaders: ['@svgr/webpack'],
          as: '*.js',
        },
      },
    },
  },
  
  // 允许的开发环境来源
  allowedDevOrigins: ['www.partjava.com', 'partjava.com', 'www.pyigpt.com', 'pyigpt.com', 'localhost'],

  // 关键的HTTP头配置
  async headers() {
    const isDev = process.env.NODE_ENV === 'development';
    
    return [
      // 静态资源缓存策略
      {
        source: '/_next/static/(.*)',
        headers: [{
          key: 'Cache-Control',
          // 开发环境：不缓存，生产环境：长期缓存
          value: isDev 
            ? 'no-cache, no-store, must-revalidate'
            : 'public, max-age=31536000, immutable'
        }]
      },
      // 大体积 public 静态资源长期缓存（避免每次访问重复下载图片/模型/编辑器资源）
      {
        source: '/(images|models|monaco|pdfjs|avatars|icons)/(.*)',
        headers: [{
          key: 'Cache-Control',
          value: isDev
            ? 'no-cache, no-store, must-revalidate'
            : 'public, max-age=2592000, stale-while-revalidate=86400'
        }]
      },
      {
        source: '/pdf.worker.min.mjs',
        headers: [{
          key: 'Cache-Control',
          value: isDev
            ? 'no-cache, no-store, must-revalidate'
            : 'public, max-age=2592000, stale-while-revalidate=86400'
        }]
      },
      // 3D 场景资源缓存 7 天，HTML 入口短缓存以便快速迭代更新
      {
        source: '/(mansion|sanctuary)/(.*)',
        headers: [{
          key: 'Cache-Control',
          value: isDev
            ? 'no-cache, no-store, must-revalidate'
            : 'public, max-age=604800, stale-while-revalidate=86400'
        }]
      },
      {
        source: '/mansion/index.html',
        headers: [{
          key: 'Cache-Control',
          value: isDev
            ? 'no-cache, no-store, must-revalidate'
            : 'public, max-age=0, must-revalidate'
        }]
      },
      {
        source: '/sanctuary/index.html',
        headers: [{
          key: 'Cache-Control',
          value: isDev
            ? 'no-cache, no-store, must-revalidate'
            : 'public, max-age=0, must-revalidate'
        }]
      },
      // 页面缓存策略（排除已单独配置长期缓存的静态资源目录）
      {
        source: '/((?!api|_next/static|_next/image|favicon\\.ico|images/|models/|monaco/|pdfjs/|avatars/|mansion/|sanctuary/|icons/|pdf\\.worker\\.min\\.mjs).*)',
        headers: [{
          key: 'Cache-Control',
          // 开发环境：不缓存，生产环境：短期缓存
          value: isDev
            ? 'no-cache, no-store, must-revalidate'
            : 'public, max-age=0, must-revalidate'
        }]
      },
      // API请求不缓存（确保数据实时性）
      {
        source: '/api/(.*)',
        headers: [{
          key: 'Cache-Control',
          value: 'no-store, no-cache, must-revalidate, max-age=0'
        }]
      },
      // 基础安全策略（根据实际资源调整）
      {
        source: '/(.*)',
        headers: [{
          key: 'Content-Security-Policy',
          value: "default-src 'self'; script-src 'self' 'unsafe-inline' 'unsafe-eval' 'wasm-unsafe-eval'; style-src 'self' 'unsafe-inline'; img-src 'self' data: blob: https:; font-src 'self' data:; connect-src 'self' https:; worker-src 'self' blob:; child-src 'self' blob: https://player.bilibili.com https://www.bilibili.com; frame-src 'self' blob: https://player.bilibili.com https://www.bilibili.com; object-src 'none'; base-uri 'self'; form-action 'self'"
        }]
      },
      // 安全响应头
      {
        source: '/(.*)',
        headers: [
          { key: 'X-Content-Type-Options', value: 'nosniff' },
          { key: 'X-Frame-Options', value: 'SAMEORIGIN' },
          { key: 'Referrer-Policy', value: 'strict-origin-when-cross-origin' },
          { key: 'Strict-Transport-Security', value: 'max-age=63072000; includeSubDomains; preload' },
          { key: 'Permissions-Policy', value: 'camera=(), microphone=(), geolocation=()' },
        ]
      }
    ]
  },

  // 资源优化配置
  images: {
    remotePatterns: [
      { protocol: 'http', hostname: 'localhost' },
      { protocol: 'https', hostname: 'partjava.com' },
      { protocol: 'https', hostname: 'www.partjava.com' },
      { protocol: 'https', hostname: 'pyigpt.com' },
      { protocol: 'https', hostname: 'www.pyigpt.com' },
    ],
    formats: ['image/webp', 'image/avif'],  // 自动转换为现代图片格式
  },
  
  // 字体优化（禁用，避免访问Google Fonts）
  optimizeFonts: false,

  // 生产环境优化
  compress: true,              // 启用Gzip压缩
  poweredByHeader: false,      // 移除X-Powered-By头，增强安全性
  output: 'standalone',        // 生成独立部署包，便于容器化
  
  // 代码质量控制（保留严格模式）
  typescript: { ignoreBuildErrors: false },
  eslint: { ignoreDuringBuilds: false },

  webpack: (config) => {
    config.resolve.alias.canvas = false;
    return config;
  },
};

module.exports = nextConfig;
