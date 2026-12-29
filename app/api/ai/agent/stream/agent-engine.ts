/**
 * Agent 流式引擎（无 Next.js 依赖，可单测）
 * ============================================================
 * 从 route.ts 抽出的 Function Calling Agent 循环本体：
 * - 离线降级（无 Key）→ 关键词意图 + 工具层 + 本地智能回复
 * - 在线循环：planning(带 tools) → 执行工具 → observation 回填
 *   → 最终流式回答（不携带 tools）
 * - 产出统一封装为 SSE ReadableStream
 *
 * route.ts 只负责 FastAPI 代理与 HTTP 壳；vitest 直接测本模块
 * （见 agent-engine.test.ts，用本地 mock LLM 服务器端到端验证）。
 * ============================================================
 */

import { reportUsage } from '../../budget';
import {
  DEEPSEEK_BASE_URL,
  MODEL_FLASH,
  MODEL_PRO,
  MAX_TOOL_STEPS,
  resolveDeepSeekApiKey,
  searchSitePages,
  TOOL_LABELS,
  TOOL_AGENT_BADGE,
  TOOL_SCHEMAS,
  AGENCY_INSTRUCTIONS,
  parseToolArguments,
  summarizeToolResult,
  executeTool,
} from './lib';

const encoder = new TextEncoder();

function cleanInlineMd(raw: unknown, maxLen = 60): string {
  const cleaned = String(raw ?? '')
    .replace(/[\r\n`]+/g, ' ')
    .replace(/^#+\s*/, '')
    .replace(/\s+/g, ' ')
    .trim();
  if (!cleaned) return '参考资料';
  return cleaned.length > maxLen ? `${cleaned.slice(0, maxLen)}…` : cleaned;
}

function cleanSnippetMd(raw: unknown, maxLen = 130): string {
  const cleaned = String(raw ?? '')
    .replace(/\r?\n+/g, ' ')
    .replace(/^#+\s*/, '')
    .replace(/(?:^|\s)#+\s+/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
  if (!cleaned) return '';
  return cleaned.length > maxLen ? `${cleaned.slice(0, maxLen)}…` : cleaned;
}

function buildCitationFallbackReply(message: string, citations: any[]): string {
  const lead = citations.every((c: any) => c.source === 'recommended')
    ? `实时搜索暂不可用，以下是与「${message}」相关的推荐文档，未实时读取正文：\n\n`
    : `已为「${message}」找到 ${citations.length} 条搜索结果。摘要和已读取正文请以资料标记为准：\n\n`;
  const items = citations
    .map((c: any) => {
      const title = cleanInlineMd(c.title, 60);
      const domain = cleanInlineMd(c.domain, 40);
      const snippet = cleanSnippetMd(c.snippet, 130);
      return snippet
        ? `- **[${c.index}] ${title}** · ${domain}\n  > ${snippet}`
        : `- **[${c.index}] ${title}** · ${domain}`;
    })
    .join('\n');
  return `${lead}${items}\n\n点击气泡底部的 **🌐 权威网站外链卡片** 即可直接访问官方文档！`;
}

export interface AgentRequestBody {
  message: string;
  history: Array<{ role: string; content: string }>;
  pageContext: string;
  currentPathname: string;
  canSearch?: boolean;
  enableWebSearch: boolean;
  explicitAgent?: string;
}

const FOLLOWUP_RE = /它|这个|那个|上面|刚才|继续|详细|举例|例子|为什么|怎么|区别|对比|代码|实现|展开|补充|然后呢|还有吗|再说|再讲/;

function buildRetrievalQuery(message: string, validHistory: Array<{ role: string; content: string }>): string {
  const msg = message.trim();
  if (!validHistory.length) return msg;
  if (msg.length <= 18 || FOLLOWUP_RE.test(msg)) {
    for (let i = validHistory.length - 1; i >= 0; i--) {
      if (validHistory[i].role === 'user' && validHistory[i].content) {
        return `${validHistory[i].content.slice(0, 120)} ${msg}`.trim();
      }
    }
  }
  return msg;
}

function mightNeedTools(message: string, enableWebSearch: boolean, explicitAgent?: string): boolean {
  if (enableWebSearch || explicitAgent) return true;
  return /找课|找.*课|课程|学习路线|哪里学|哪节|教程|推荐.*课|搜|查一下|联网|最新|官网|文档|笔记|总结|坐下|蹲下|站起来|爬起来|站姿|坐姿|跳|摸摸|开心|难过|害羞/.test(message);
}

/** 以 SSE ReadableStream 运行完整 Agent 对话（含离线降级链路） */
export function runAgentStream(body: AgentRequestBody, apiKey: string, signal?: AbortSignal, requestId = 'local'): ReadableStream {
  const sendSSE = (controller: ReadableStreamDefaultController, event: string, data: any) => {
    signal?.throwIfAborted();
    if (event === 'agent_step' && !body.canSearch) return;
    controller.enqueue(encoder.encode(`event: ${event}\ndata: ${JSON.stringify(data)}\n\n`));
  };

  return new ReadableStream({
    async start(controller) {
      try {
        const message: string = (body.message || '').trim();
        const pageContext: string = body.pageContext || '';
        const currentPathname: string = body.currentPathname || '';
        const enableWebSearch: boolean = !!body.enableWebSearch;
        const explicitAgent: string | undefined = body.explicitAgent;
        const rawHistory: Array<{ role: string; content: string }> = Array.isArray(body.history) ? body.history : [];
        const validHistory = rawHistory
          .filter((h) => h && typeof h.content === 'string' && h.content.trim().length > 0)
          .slice(-12)
          .map((h) => ({
            role: h.role === 'assistant' || h.role === 'ai' ? 'assistant' : 'user',
            content: h.content.trim(),
          }));
        const hasHistory = validHistory.length > 0;

        const msgLower = message.toLowerCase();
        // 基线神态（确定性关键词，被 set_companion_state 工具覆盖）
        let baseReaction: { mood: string; action: string; posture: string | null } = {
          mood: 'normal', action: 'talk', posture: null,
        };
        if (['站起来', '爬起来', '站姿'].some((k) => msgLower.includes(k))) {
          baseReaction = { mood: 'happy', action: 'jump', posture: 'crouching' };
        } else if (['坐下', '蹲下', '坐姿'].some((k) => msgLower.includes(k))) {
          baseReaction = { mood: 'happy', action: 'jump', posture: 'standing' };
        } else if (['你好', '摸摸', '可爱', '谢谢', '棒', '笔记', '跳'].some((k) => msgLower.includes(k))) {
          baseReaction = { mood: 'happy', action: 'jump', posture: null };
        } else if (['为什么', '怎么', '原理', '搜', '哪', '?'].some((k) => msgLower.includes(k))) {
          baseReaction = { mood: 'curious', action: 'tilt_head', posture: null };
        }

        const state = {
          siteLinks: [] as any[],
          citations: [] as any[],
          ragFragments: [] as string[],
          noteDraft: null as any,
          reaction: null as any,
        };
        const ctx = {
          signal, canSearch: body.canSearch === true,
          message, history: validHistory, pageContext, apiKey,
          sendSSE: (event: string, data: any) => sendSSE(controller, event, data),
          state,
        };

        const activeAgents: string[] = ['🐾 3D 伴侣', '🧭 站内检索'];
        let currentModel = MODEL_FLASH;
        const badgeTool = (toolName: string) => {
          const badge = TOOL_AGENT_BADGE[toolName];
          if (badge && !activeAgents.includes(badge)) activeAgents.push(badge);
        };
        const mergedReaction = () => state.reaction || baseReaction;

        // 站内领航：RAG 检索（低置信回落关键词），零 API 成本
        const retrievalQuery = buildRetrievalQuery(message, validHistory);
        const siteLinks = searchSitePages(retrievalQuery, currentPathname, 4);
        if (siteLinks.length > 0) {
          state.siteLinks = siteLinks;
          sendSSE(controller, 'site_links', { links: siteLinks });
        }

        // ============ 离线降级模式（未配置 Key） ============
        if (!apiKey) {
          sendSSE(controller, 'agent_meta', {
            reaction: mergedReaction(), activeAgents, model: 'offline-smart-fallback', offline: true,
          });
          const isNoteKw =
            explicitAgent === 'note' ||
            ['写笔记', '生成笔记', '保存笔记', '总结成笔记', '总结本页', '记笔记', '存为笔记'].some((k) => msgLower.includes(k));
          const isSearchKw =
            enableWebSearch ||
            explicitAgent === 'search' ||
            ['联网', '搜索', '上网查', '官网链接', '专业网站', '权威网站', '外部链接', '最新文档'].some((k) => msgLower.includes(k));
          const offlineJobs: Array<[string, Record<string, any>, string]> = [];
          if (body.canSearch && isSearchKw) offlineJobs.push(['web_search', { query: message }, '联网深搜（离线精选权威索引）']);
          if (isNoteKw) offlineJobs.push(['draft_note', { topic: message }, '提炼写笔记（本地结构化提炼）']);
          for (const [fname, fargs, reason] of offlineJobs) {
            const meta = TOOL_LABELS[fname] || { label: fname, desc: '' };
            sendSSE(controller, 'agent_step', { phase: 'act', tool: fname, label: meta.label, detail: reason, status: 'running' });
            await executeTool(fname, fargs, ctx);
            badgeTool(fname);
            if (body.canSearch && fname === 'web_search') currentModel = MODEL_PRO;
            sendSSE(controller, 'agent_meta', {
              reaction: mergedReaction(), activeAgents, model: currentModel, offline: true,
            });
            sendSSE(controller, 'agent_step', { phase: 'observe', tool: fname, label: meta.label, detail: '离线降级完成', status: 'done' });
          }
          let replyText = '';
          if (state.noteDraft) {
            replyText =
              `喵呜~ 🐾 **【笔记提炼】** 已经把对话与当前页面提炼成结构化 Markdown 笔记啦！\n\n` +
              `请点击气泡下方的 **「预览并保存」**，确认内容后再保存到我的笔记。`;
          } else if (state.citations.length > 0) {
            replyText = buildCitationFallbackReply(message, state.citations);
          } else {
            replyText =
              `喵呜~ 我是温暖书房的 3D 像素绒毛奶牛猫 **禾硙** 🐾！关于「**${message}**」，已为你匹配了站内相关课程与知识点，快看看下方的直达胶囊吧！`;
          }
          for (let i = 0; i < replyText.length; i += 5) {
            sendSSE(controller, 'token', { text: replyText.slice(i, i + 5) });
            await new Promise((r) => setTimeout(r, 30));
          }
          sendSSE(controller, 'done', { ok: true, offline: true });
          return;
        }

        // ============ 在线 Function Calling Agent 循环 ============
        sendSSE(controller, 'agent_meta', {
          reaction: mergedReaction(), activeAgents, model: currentModel, offline: false,
        });

        const sysParts = [
          '你是 禾硙书房·Unolgy 温暖书房里的 3D 灵动像素绒毛奶牛猫助教，名字叫「禾硙」🐾。请用条理清晰、亲切专业的风格回答（善用 Markdown 列表、加粗与代码块）。\n【多轮对话上下文优先】当对话历史中已有前几轮问答，且用户提出追问（如“再详细说说”“举个例子”“为什么”“用代码实现”“它和XX的区别”等）时，必须优先延续最近几轮对话的主题继续回答；背景页面和站内推荐链接仅作辅助参考，除非用户明确提及当前页面、本页或这段代码，切勿把话题带偏到背景页面。',
          AGENCY_INSTRUCTIONS,
        ];
        if (siteLinks.length > 0) {
          const linkIntro = hasHistory
            ? '【站内匹配课程路由（仅在与当前对话主题相关时推荐）】:\n'
            : '【站内匹配课程路由】:\n';
          sysParts.push(linkIntro + siteLinks.map((l) => `- [${l.name}](${l.href})`).join('\n'));
        }
        if (pageContext) {
          if (hasHistory) {
            sysParts.push(
              `【背景参考 · 用户当前打开页面内容（低于多轮对话优先级）】:\n${pageContext.slice(0, 8000)}\n注意：多轮对话中必须优先承接历史对话主题；只有在用户明确询问当前页面、本页、这段代码或这道题时，才结合此背景页面讲解。`
            );
          } else {
            sysParts.push(`【用户当前浏览页面内容】:\n${pageContext.slice(0, 8000)}`);
          }
        }

        const llmMessages: Array<Record<string, any>> = [
          { role: 'system', content: sysParts.join('\n\n') },
          ...validHistory.map((h) => ({
            role: h.role,
            content: h.content,
          })),
          { role: 'user', content: message },
        ];

        let streamedAny = false;

        // 用户显式操作 → 确定性直调工具
        const forcedCalls: Array<[string, Record<string, any>]> = [];
        if (explicitAgent === 'note') forcedCalls.push(['draft_note', { topic: message }]);
        if (body.canSearch && (enableWebSearch || explicitAgent === 'search')) forcedCalls.push(['web_search', { query: message }]);
        if (forcedCalls.length > 0) {
          const synthesized = forcedCalls.map(([fname, fargs], idx) => ({
            id: `forced-${idx}`,
            type: 'function',
            function: { name: fname, arguments: JSON.stringify(fargs) },
          }));
          const toolMsgs: Array<Record<string, any>> = [];
          for (let i = 0; i < forcedCalls.length; i++) {
            const [fname, fargs] = forcedCalls[i];
            const meta = TOOL_LABELS[fname] || { label: fname, desc: '' };
            sendSSE(controller, 'agent_step', {
              phase: 'act', tool: fname, label: meta.label, detail: '用户显式指令，直接执行', status: 'running',
            });
            const result = await executeTool(fname, fargs, ctx);
            badgeTool(fname);
            if (body.canSearch && fname === 'web_search') currentModel = MODEL_PRO;
            sendSSE(controller, 'agent_meta', {
              reaction: mergedReaction(), activeAgents, model: currentModel, offline: false,
            });
            sendSSE(controller, 'agent_step', {
              phase: 'observe', tool: fname, label: meta.label, detail: summarizeToolResult(fname, result), status: 'done',
            });
            toolMsgs.push({ role: 'tool', tool_call_id: `forced-${i}`, content: JSON.stringify(result).slice(0, 4000) });
          }
          llmMessages.push({ role: 'assistant', content: '', tool_calls: synthesized }, ...toolMsgs);
        }

        // plan → act → observe 循环（常规问答直接跳过非流式规划，首字秒出；涉工具意图跑完整闭环）
        const runPlanningLoop = mightNeedTools(message, enableWebSearch, explicitAgent) && forcedCalls.length === 0;
        let toolsEnabled = true;
        for (let step = 0; runPlanningLoop && step < MAX_TOOL_STEPS; step++) {
          const payload: any = { model: MODEL_FLASH, messages: llmMessages, stream: false, temperature: 0.3 };
          if (toolsEnabled) {
            payload.tools = TOOL_SCHEMAS.filter(t => body.canSearch || t.function.name !== 'web_search');
            payload.tool_choice = 'auto';
          }
          const resp = await fetch(`${DEEPSEEK_BASE_URL}/chat/completions`, {
            method: 'POST',
            headers: { Authorization: `Bearer ${apiKey}`, 'Content-Type': 'application/json' },
            body: JSON.stringify(payload),
            signal: signal ? AbortSignal.any([signal, AbortSignal.timeout(45000)]) : AbortSignal.timeout(45000),
          });
          if (!resp.ok) {
            if (toolsEnabled) {
              toolsEnabled = false; // 可能不支持 function calling，去掉 tools 重试
              continue;
            }
            break;
          }
          const plan = await resp.json();
          reportUsage(requestId, plan?.usage);
          const msg = plan?.choices?.[0]?.message || {};
          const toolCalls = msg.tool_calls || [];
          if (!toolCalls.length) break;

          llmMessages.push({ role: 'assistant', content: msg.content || '', tool_calls: toolCalls });
          if (msg.content) {
            sendSSE(controller, 'agent_step', {
              phase: 'plan', label: '💭 分析任务', detail: String(msg.content).slice(0, 160), status: 'done',
            });
          }
          for (const tc of toolCalls) {
            const fname = tc?.function?.name || '';
            const fargs = parseToolArguments(tc?.function?.arguments);
            const meta = TOOL_LABELS[fname] || { label: fname, desc: '' };
            sendSSE(controller, 'agent_step', {
              phase: 'act', tool: fname, label: meta.label,
              detail: String(fargs.query || fargs.topic || meta.desc || '').slice(0, 120), status: 'running',
            });
            const result = await executeTool(fname, fargs, ctx);
            badgeTool(fname);
            if (body.canSearch && fname === 'web_search') currentModel = MODEL_PRO;
            sendSSE(controller, 'agent_meta', {
              reaction: mergedReaction(), activeAgents, model: currentModel, offline: false,
            });
            sendSSE(controller, 'agent_step', {
              phase: 'observe', tool: fname, label: meta.label, detail: summarizeToolResult(fname, result), status: 'done',
            });
            llmMessages.push({
              role: 'tool', tool_call_id: tc.id || `call-${step}`, content: JSON.stringify(result).slice(0, 4000),
            });
          }
        }

        // 最终流式回答（不携带 tools，并将工具抓取到的 RAG 正文片段注入系统上下文）
        if (state.ragFragments.length > 0 && llmMessages[0]?.role === 'system') {
          llmMessages[0].content += '\n\n' + state.ragFragments.join('\n\n');
        }
        const finalModel = state.citations.length > 0 ? MODEL_PRO : MODEL_FLASH;
        try {
          const llmResp = await fetch(`${DEEPSEEK_BASE_URL}/chat/completions`, {
            method: 'POST',
            headers: { Authorization: `Bearer ${apiKey}`, 'Content-Type': 'application/json' },
            body: JSON.stringify({ model: finalModel, messages: llmMessages, stream: true,
              ...(process.env.AI_METRICS === '1' ? { stream_options: { include_usage: true } } : {}) }),
            signal: signal ? AbortSignal.any([signal, AbortSignal.timeout(45000)]) : AbortSignal.timeout(45000),
          });
          if (llmResp.ok && llmResp.body) {
            const reader = llmResp.body.getReader();
            const dec = new TextDecoder('utf-8');
            let buf = '';
            let complete = false;
            incoming: while (true) {
              const { value, done } = await reader.read();
              if (done && !buf) break;
              buf += done ? dec.decode() + '\n' : dec.decode(value, { stream: true });
              const lines = buf.split('\n');
              buf = lines.pop() || '';
              for (const ln of lines) {
                const trimmed = ln.trim();
                if (!trimmed.startsWith('data:')) continue;
                const dStr = trimmed.slice(5).trim();
                if (dStr === '[DONE]') {
                  complete = true;
                  void reader.cancel().catch(() => {});
                  break incoming;
                }
                try {
                  const parsed = JSON.parse(dStr);
                  reportUsage(requestId, parsed?.usage);
                  if (parsed?.choices?.[0]?.finish_reason) complete = true;
                  const delta = parsed?.choices?.[0]?.delta?.content || '';
                  if (delta) {
                    streamedAny = true;
                    sendSSE(controller, 'token', { text: delta });
                  }
                } catch {}
              }
            }
            if (streamedAny && !complete) throw new Error('上游流未完整结束');
          }
        } catch {
          if (streamedAny) {
            sendSSE(controller, 'done', { ok: false, interrupted: true });
            return;
          }
        }

        // 兜底：融合工具结果的本地智能回复
        if (!streamedAny) {
          sendSSE(controller, 'agent_meta', {
            reaction: mergedReaction(), activeAgents, model: 'offline-smart-fallback', offline: true,
          });
          let replyText = '';
          if (state.noteDraft) {
            replyText =
              `喵呜~ 🐾 **【笔记提炼】** 已经把对话与当前页面提炼成结构化 Markdown 笔记啦！\n\n` +
              `请点击气泡下方的 **「预览并保存」**，确认内容后再保存到我的笔记。`;
          } else if (state.citations.length > 0) {
            replyText = buildCitationFallbackReply(message, state.citations);
          } else {
            replyText =
              `喵呜~ 我是温暖书房的 3D 像素绒毛奶牛猫 **禾硙** 🐾！关于「**${message}**」，已为你匹配了站内相关课程与知识点，快看看下方的直达胶囊吧！`;
          }
          for (let i = 0; i < replyText.length; i += 5) {
            sendSSE(controller, 'token', { text: replyText.slice(i, i + 5) });
            await new Promise((r) => setTimeout(r, 30));
          }
        }

        sendSSE(controller, 'done', { ok: true });
      } catch (e: any) {
        if (signal?.aborted) return;
        sendSSE(controller, 'token', { text: `喵~ 禾硙刚刚打了个盹：${e?.message || '请稍后再试'}` });
        sendSSE(controller, 'done', { ok: false });
      } finally {
        if (!signal?.aborted) controller.close();
      }
    },
  });
}
