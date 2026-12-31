const CACHE_VERSION = 'v4.2.0';
const OFFLINE_URL = '/tools/offline';
const CACHE_NAME = `partjava-${CACHE_VERSION}`;

// 只缓存真正的静态资源
const STATIC_CACHE = [
  '/manifest.json',
  '/styles/highlight-github.css'
];

// 首次断网时浏览器可能从未访问过离线页。只保存该页引用的同源构建资源。
async function cacheOfflinePage(cache) {
  const request = new Request(OFFLINE_URL, { cache: 'reload' });
  const response = await fetch(request);
  if (!response.ok || response.redirected) throw new Error('离线页不可用');
  const html = await response.clone().text();
  const assets = new Set();
  for (const [, path] of html.matchAll(/(?:src|href)="(\/_next\/static\/[^"]+\.(?:js|css)(?:\?[^"]*)?)"/g)) {
    assets.add(path);
  }
  await cache.addAll([...assets]);
  await cache.put(request, response);
}

// 安装
self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME).then((cache) => {
      // 必须成功缓存离线页才能激活新版，避免替换仍可用的旧版本。
      return Promise.all([
        cacheOfflinePage(cache),
        ...STATIC_CACHE.map(url => cache.add(url).catch(() => {}))
      ]);
    })
  );
  self.skipWaiting();
});

// 激活，清理旧缓存
self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys().then((keys) =>
      Promise.all(keys.filter(k => /^partjava-v\d/.test(k) && ![CACHE_NAME, ASSETS].includes(k)).map(k => caches.delete(k)))
    ).then(() => updateAssets()).then(() => self.clients.claim())
  );
});

// 离线入口独立保存，动态资源按写入顺序淘汰。索引丢失后只清理本应用的动态缓存。
const ASSETS = CACHE_NAME + '-assets';
const INDEX = new URL('/__pwa_asset_index__', self.location.origin).href;
const MAX_BYTES = 64 * 1024 * 1024;
const MAX_ITEM = 8 * 1024 * 1024;
const MAX_ITEMS = 160;
const DAY = 86400000;
let indexPromise;
let writes = Promise.resolve();
let pendingWrites = 0;
const MAX_WRITES = 3;

// 实际读取的是解压后的数据。超限只停止缓存分支，页面仍可正常接收响应。
async function cacheBody(response) {
  if (!response.body) return null;
  const reader = response.body.getReader();
  const chunks = [];
  let size = 0;
  try {
    for (;;) {
      const { done, value } = await reader.read();
      if (done) break;
      size += value.byteLength;
      if (size > MAX_ITEM) {
        void reader.cancel().catch(() => {});
        return null;
      }
      chunks.push(value);
    }
    const headers = new Headers(response.headers);
    headers.delete('Content-Encoding');
    headers.delete('Transfer-Encoding');
    headers.set('Content-Length', String(size));
    return { size, body: new Response(new Blob(chunks), { headers }) };
  } finally {
    reader.releaseLock();
  }
}

async function scheduleCache(request, response, ttl) {
  if (pendingWrites >= MAX_WRITES) return;
  pendingWrites++;
  try {
    const item = await cacheBody(response.clone());
    if (item) await updateAssets(request, item, ttl);
  } catch { /* 缓存不可写时仍使用网络响应 */ }
  finally { pendingWrites--; }
}

async function loadIndex() {
  const cache = await caches.open(ASSETS);
  const response = await cache.match(INDEX);
  const entries = new Map(response ? await response.json().catch(() => []) : []);
  for (const key of await cache.keys()) {
    if (key.url !== INDEX && !entries.has(key.url)) await cache.delete(key);
  }
  return entries;
}

function assetIndex() {
  if (!indexPromise) indexPromise = loadIndex().catch(error => {
    indexPromise = null;
    throw error;
  });
  return indexPromise;
}

function updateAssets(request, response, ttl) {
  const work = async () => {
    const entries = await assetIndex();
    const cache = await caches.open(ASSETS);
    const now = Date.now();
    let bytes = 0;
    for (const [url, entry] of entries) {
      if (entry.expires <= now || url === request?.url) {
        await cache.delete(url);
        entries.delete(url);
      } else bytes += entry.size;
    }
    if (response) {
      const size = response.size;
      if (size <= MAX_ITEM) {
        while (entries.size && (entries.size >= MAX_ITEMS || bytes + size > MAX_BYTES)) {
          const [oldest, item] = entries.entries().next().value;
          await cache.delete(oldest);
          entries.delete(oldest);
          bytes -= item.size;
        }
        await cache.put(request, response.body);
        entries.set(request.url, { size, expires: now + ttl });
      }
    }
    await cache.put(INDEX, new Response(JSON.stringify([...entries])));
  };
  writes = writes.then(work).catch(() => { indexPromise = null; });
  return writes;
}

self.addEventListener('fetch', event => {
  const request = event.request;
  if (request.method !== 'GET') return;
  const url = new URL(request.url);
  if (url.origin !== self.location.origin || url.pathname.startsWith('/api/') ||
      request.headers.has('Authorization') || request.headers.has('Range')) return;
  if (request.destination === 'document') {
    event.respondWith(fetch(request).catch(async () => {
      // 路由地址必须与预渲染页面一致，避免 Next.js 用原页面的路径水合离线页。
      if (url.pathname !== OFFLINE_URL) {
        return Response.redirect(new URL(OFFLINE_URL, self.location.origin).href, 302);
      }
      return (await caches.open(CACHE_NAME)).match(OFFLINE_URL).then(hit => hit || Response.error());
    }));
    return;
  }
  const chunk = url.pathname.startsWith('/_next/static/');
  if (!chunk && request.destination !== 'image') return;
  const result = (async () => {
    try {
      const entry = (await assetIndex()).get(request.url);
      if (entry && entry.expires > Date.now()) {
        const hit = await (await caches.open(ASSETS)).match(request);
        if (hit) return { response: hit };
      }
    } catch { /* 浏览器禁止存储时正常走网络 */ }
    let response;
    try {
      response = await fetch(request);
    } catch (error) {
      if (chunk) {
        const offline = await (await caches.open(CACHE_NAME)).match(request);
        if (offline) return { response: offline };
      }
      throw error;
    }
    const policy = response.headers.get('Cache-Control') || '';
    const length = Number(response.headers.get('Content-Length'));
    const age = policy.match(/(?:^|,)\s*max-age=(\d+)/i);
    const ttl = Math.min(chunk ? 14 * DAY : DAY, age ? Number(age[1]) * 1000 : Infinity);
    if (response.status === 200 && !response.redirected && ttl > 0 && length <= MAX_ITEM &&
        !/no-store|no-cache|private/i.test(policy) && response.headers.get('Vary') !== '*') {
      return { response, saved: scheduleCache(request, response, ttl) };
    }
    return { response };
  })();
  event.respondWith(result.then(value => value.response));
  event.waitUntil(result.then(value => value.saved).catch(() => {}));
});

// 消息处理
self.addEventListener('message', (event) => {
  if (event.data && event.data.type === 'SKIP_WAITING') {
    self.skipWaiting();
  }
});
