import { readFileSync, writeFileSync } from 'node:fs';

const read = path => readFileSync(path, 'utf8');
const index = JSON.parse(read('app/_shared/data/rag-index.json'));
const algorithms = read('app/_shared/components/visualizer/registry.ts').split('export const ALGORITHM_REGISTRY:')[1];
const count = (algorithms.match(/^    id: /gm) || []).length;
const tools = (read('partjava-ai/mcp_server.py').match(/^@mcp.tool/gm) || []).length;
if (!count || !tools || !index.docCount) throw new Error('缺少功能统计数据');
const line = '当前索引收录 ' + index.docCount + ' 个课程页面，算法注册表包含 ' + count + ' 项，MCP 提供 ' + tools + ' 个工具。';
const text = read('README.md');
const next = text.replace(/<!-- stats -->[\s\S]*?<!-- stats-end -->/, '<!-- stats -->\n' + line + '\n<!-- stats-end -->');
if (next !== text) writeFileSync('README.md', next);
console.log(line);
