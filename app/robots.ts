import { MetadataRoute } from 'next';

const BLOCKED_SCRAPERS = [
  'Bytespider',
  'GPTBot',
  'ChatGPT-User',
  'CCBot',
  'ClaudeBot',
  'anthropic-ai',
  'Amazonbot',
  'PerplexityBot',
  'Google-Extended',
  'SemrushBot',
  'AhrefsBot',
  'MJ12bot',
  'DotBot',
  'BLEXBot',
  'DataForSeoBot',
  'PetalBot',
];

export default function robots(): MetadataRoute.Robots {
  return {
    rules: [
      ...BLOCKED_SCRAPERS.map((userAgent) => ({
        userAgent,
        disallow: '/',
      })),
      {
        userAgent: '*',
        allow: '/',
        disallow: [
          '/admin',
          '/api/',
          '/models/',
          '/monaco/',
          '/mansion/',
          '/sanctuary/',
          '/pdfjs/',
          '/avatars/',
        ],
      },
    ],
    sitemap: 'https://www.partjava.com/sitemap.xml',
  };
}
