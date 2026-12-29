import { cpSync, existsSync, statSync } from 'node:fs';
import { join } from 'node:path';

const dest = '.next/standalone';
if (!existsSync(join(dest, 'server.js'))) throw new Error('缺少 standalone 服务入口');
for (const dir of ['.next/static', 'public']) {
  let count = 0, bytes = 0;
  const start = performance.now();
  cpSync(dir, join(dest, dir), {
    recursive: true, preserveTimestamps: true,
    filter(src, target) {
      const file = statSync(src);
      if (file.isDirectory()) return true;
      const other = statSync(target, { throwIfNoEntry: false });
      if (other?.size === file.size && Math.abs(other.mtimeMs - file.mtimeMs) < 1) return false;
      count++;
      bytes += file.size;
      return true;
    },
  });
  console.log('[assemble]', dir, { count, bytes, ms: Math.round(performance.now() - start) });
}
for (const file of ['.next/BUILD_ID', 'public/monaco/vs/loader.js', 'public/mansion/poster.webp']) {
  if (!existsSync(join(dest, file))) throw new Error('缺少运行资源 ' + file);
}
