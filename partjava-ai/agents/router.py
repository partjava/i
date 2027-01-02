"""
AI Agent 调度器 (Supervisor Router) — Function Calling 驱动
=============================================================================

核心机制（plan → act → observe 自主决策循环）：
1. 把站内检索/写笔记/联网深搜/3D 神态四大能力注册为 OpenAI Function Calling 兼容的工具（见 agents/tools.py）；
2. LLM 在对话中自主决策是否调用工具、以什么参数调用（plan）；
3. Supervisor 执行工具并把 observation 回填消息列表（act / observe）；
4. 循环直到 LLM 认为信息充分，最终以流式输出回答（驱动 3D 猫嘴同步）；
5. 每一步决策与执行都通过 `agent_step` SSE 事件实时推送到前端执行轨迹面板。

确定性兜底：
- 用户显式操作（点「总结写笔记」按钮 / 打开「联网深搜」开关）→ 跳过 LLM 决策直调工具，保证 UI 可靠性；
- 未配置 API Key 或接口异常 → 降级为关键词意图路由 + 本地智能回复（并在前端标注「离线降级模式」）。
"""

import json
import os
import re
import asyncio
from typing import AsyncGenerator, Dict, Any, List, Optional
from agents.http_pool import http_client
from config import settings
from agents.navigator import navigator
from agents.companion import companion
from agents.tools import (
    TOOL_SCHEMAS,
    TOOL_LABELS,
    ToolExecutor,
    build_agency_system_instructions,
    parse_tool_arguments,
    summarize_tool_result,
)


def format_sse(event: str, data: Any) -> str:
    return f"event: {event}\ndata: {json.dumps(data, ensure_ascii=False)}\n\n"


_TOOL_INTENT_RE = re.compile(
    r"找课|找.*课|课程|学习路线|哪里学|哪节|教程|推荐.*课|搜|查一下|联网|最新|官网|文档|笔记|总结|坐下|蹲下|站起来|爬起来|站姿|坐姿|跳|摸摸|开心|难过|害羞"
)

_FOLLOWUP_RE = re.compile(
    r"它|这个|那个|上面|刚才|继续|详细|举例|例子|为什么|怎么|区别|对比|代码|实现|展开|补充|然后呢|还有吗|再说|再讲"
)


def _might_need_tools(message: str, enable_web_search: bool, explicit_agent: Optional[str]) -> bool:
    if enable_web_search or explicit_agent:
        return True
    return bool(_TOOL_INTENT_RE.search(message or ""))


def _build_retrieval_query(message: str, valid_history: List[Dict[str, str]]) -> str:
    msg = (message or "").strip()
    if not valid_history:
        return msg
    if len(msg) <= 18 or _FOLLOWUP_RE.search(msg):
        for item in reversed(valid_history):
            if item.get("role") == "user" and item.get("content"):
                return f"{item['content'][:120]} {msg}".strip()
    return msg


class MultiAgentSupervisor:
    """Function Calling 驱动的 Agent 调度器。"""

    # 单轮对话内最多允许的工具决策轮数（防止无限循环刷 API）
    MAX_TOOL_STEPS = 4
    # 工具执行 → 前端「能力徽标」胶囊的映射
    TOOL_AGENT_BADGE = {
        "search_site_pages": "🧭 站内课程检索",
        "web_search": "🌐 联网深搜",
        "draft_note": "📝 笔记提炼",
        "set_companion_state": "🐾 3D 伴侣",
    }

    def detect_intent(self, message: str, enable_web_search: bool, explicit_agent: Optional[str] = None) -> Dict[str, bool]:
        """关键词意图识别（仅用于离线降级与统计，在线模式由 LLM 自主决策取代）。"""
        msg = (message or "").lower()
        is_note = (
            explicit_agent == "note"
            or any(kw in msg for kw in ["写笔记", "生成笔记", "保存笔记", "总结成笔记", "总结本页", "记笔记", "存为笔记"])
        )
        is_web_search = (
            enable_web_search
            or explicit_agent == "search"
            or any(kw in msg for kw in ["联网", "搜索", "上网查", "官网链接", "专业网站", "权威网站", "外部链接", "最新文档"])
        )
        return {
            "use_navigator": True,
            "use_note": is_note,
            "use_companion": True,
            "use_search": is_web_search,
        }

    async def stream_dispatch(
        self,
        message: str,
        history: List[Dict[str, str]],
        page_context: str = "",
        current_pathname: str = "",
        enable_web_search: bool = False,
        explicit_agent: Optional[str] = None,
        can_search: bool = False,
        request_id: str = "",
    ) -> AsyncGenerator[str, None]:
        valid_history: List[Dict[str, str]] = [
            {
                "role": "assistant" if h.get("role") in ("ai", "assistant") else "user",
                "content": h["content"].strip(),
            }
            for h in (history or [])
            if isinstance(h, dict) and isinstance(h.get("content"), str) and h["content"].strip()
        ][-12:]
        conv_str = "\n".join(
            [f"{m['role']}: {m['content']}" for m in valid_history]
        )
        api_key = settings.DEEPSEEK_API_KEY
        has_key = bool(api_key and not api_key.startswith("your_"))

        # 前端副作用事件队列：工具执行时推入，由本生成器在安全时机 yield
        pending: List[str] = []

        def emit(event: str, data: Dict[str, Any]) -> None:
            pending.append(format_sse(event, data))

        executor = ToolExecutor(can_search=can_search, emit=emit, conversation_text=conv_str, page_context=page_context)

        # 3D 伴侣：率先计算奶牛猫的基线情绪/姿态（确定性，零延迟）
        base_reaction = companion.analyze_3d_reaction(message)
        active_agents: List[str] = ["🐾 3D 伴侣", "🧭 站内检索"]
        current_model = settings.DEEPSEEK_MODEL_FLASH

        def merged_reaction() -> Dict[str, Any]:
            return executor.reaction or base_reaction

        def push_meta(offline: bool = False) -> None:
            pending.append(
                format_sse(
                    "agent_meta",
                    {
                        "reaction": merged_reaction(),
                        "activeAgents": active_agents,
                        "model": current_model,
                        "offline": offline,
                    },
                )
            )

        # 站内领航：零成本本地检索站内页面（不耗 API）
        retrieval_query = _build_retrieval_query(message, valid_history)
        nav_frag, site_links = navigator.build_system_prompt_fragment(
            retrieval_query,
            page_context,
            current_pathname=current_pathname,
            has_history=bool(valid_history),
        )
        executor.site_links = site_links
        if site_links:
            yield format_sse("site_links", {"links": site_links})

        # 规划和工具共享前 150 秒，给最终文本生成预留至少 80 秒。
        loop = asyncio.get_running_loop()
        planning_end = loop.time() + 150

        async def run_tool(name, arguments):
            remaining = planning_end - loop.time()
            if remaining <= 0:
                return {"ok": False, "error": "工具时间预算已用完，请基于已有信息回答。"}
            try:
                return await asyncio.wait_for(executor.execute(name, arguments), min(50, remaining))
            except asyncio.TimeoutError:
                return {"ok": False, "error": "工具执行超时，未确认执行结果，请勿重复执行。"}

        # ============ 离线降级模式（未配置 Key）============
        if not has_key:
            async for chunk in self._offline_flow(
                message=message,
                executor=executor,
                run_tool=run_tool,
                pending=pending,
                push_meta=push_meta,
                active_agents=active_agents,
                explicit_agent=explicit_agent,
                enable_web_search=enable_web_search,
            ):
                yield chunk
            return

        # ============ 在线 Function Calling Agent 循环 ============
        yield format_sse(
            "agent_meta",
            {
                "reaction": merged_reaction(),
                "activeAgents": active_agents,
                "model": current_model,
                "offline": False,
            },
        )

        # 组装初始消息：人设 + 自主决策说明 + 站内导航片段（含当前页伴读上下文）
        system_content = (
            companion.SYSTEM_PERSONA
            + "\n"
            + build_agency_system_instructions()
            + "\n"
            + nav_frag
        )
        llm_messages: List[Dict[str, Any]] = [{"role": "system", "content": system_content}]
        for h in valid_history:
            llm_messages.append({"role": h["role"], "content": h["content"]})
        llm_messages.append({"role": "user", "content": message})

        metrics = os.getenv("AI_METRICS") == "1"

        def report_usage(data):
            count = (data.get("usage") or {}).get("total_tokens")
            if metrics and isinstance(count, int):
                print(json.dumps({"event": "ai.usage", "id": request_id[:36], "tokens": count}))

        completed = False
        streamed_any = False
        try:
            async with http_client("agent") as client:
                headers = {"Authorization": f"Bearer {api_key}", "Content-Type": "application/json"}

                # ---- 用户显式操作 → 确定性直调工具（保住按钮/开关的可靠体验）----
                forced_calls: List[Dict[str, str]] = []
                if explicit_agent == "note":
                    forced_calls.append(("draft_note", {"topic": message}))
                if can_search and (enable_web_search or explicit_agent == "search"):
                    forced_calls.append(("web_search", {"query": message}))
                if forced_calls:
                    synthesized = []
                    forced_tool_msgs: List[Dict[str, Any]] = []
                    for idx, (fname, fargs) in enumerate(forced_calls):
                        call_id = f"forced-{idx}"
                        synthesized.append(
                            {
                                "id": call_id,
                                "type": "function",
                                "function": {"name": fname, "arguments": json.dumps(fargs, ensure_ascii=False)},
                            }
                        )
                        meta = TOOL_LABELS.get(fname, {"label": fname, "desc": ""})
                        yield format_sse(
                            "agent_step",
                            {
                                "phase": "act",
                                "tool": fname,
                                "label": meta["label"],
                                "detail": "用户显式指令，直接执行",
                                "status": "running",
                            },
                        )
                        result = await run_tool(fname, fargs)
                        current_model = self._maybe_upgrade_model(fname) if can_search else settings.DEEPSEEK_MODEL_FLASH
                        if not result.get("error"):
                            self._badge_tool(fname, active_agents)
                        push_meta()
                        while pending:
                            yield pending.pop(0)
                        yield format_sse(
                            "agent_step",
                            {
                                "phase": "observe",
                                "tool": fname,
                                "label": meta["label"],
                                "detail": result.get("error") or summarize_tool_result(fname, result),
                                "status": "error" if result.get("error") else "done",
                            },
                        )
                        forced_tool_msgs.append(
                            {
                                "role": "tool",
                                "tool_call_id": call_id,
                                "content": json.dumps(result, ensure_ascii=False)[:4000],
                            }
                        )
                    llm_messages.append({"role": "assistant", "content": "", "tool_calls": synthesized})
                    llm_messages.extend(forced_tool_msgs)

                # ---- plan → act → observe 自主决策循环（普通闲聊/问答跳过规划直出流式首字）----
                run_planning_loop = _might_need_tools(message, enable_web_search, explicit_agent) and not forced_calls
                tools_enabled = True
                for _step in range(self.MAX_TOOL_STEPS if run_planning_loop else 0):
                    if loop.time() >= planning_end:
                        break
                    payload: Dict[str, Any] = {
                        "model": settings.DEEPSEEK_MODEL_FLASH,
                        "messages": llm_messages,
                        "stream": False,
                        "temperature": 0.3,
                    }
                    if tools_enabled:
                        payload["tools"] = [
                            t for t in TOOL_SCHEMAS
                            if can_search or t["function"]["name"] != "web_search"
                        ]
                        payload["tool_choice"] = "auto"

                    try:
                        resp = await asyncio.wait_for(client.post(
                            f"{settings.DEEPSEEK_BASE_URL}/chat/completions",
                            headers=headers,
                            json=payload,
                        ), timeout=max(0.01, min(45, planning_end - loop.time())))
                    except asyncio.TimeoutError:
                        break
                    if resp.status_code != 200:
                        if tools_enabled:
                            # 可能是不支持 function calling 的模型/网关，去掉 tools 重试一次
                            tools_enabled = False
                            continue
                        raise RuntimeError(f"planning call failed: {resp.status_code} {resp.text[:200]}")

                    plan = resp.json()
                    report_usage(plan)
                    msg = plan.get("choices", [{}])[0].get("message", {})
                    tool_calls = msg.get("tool_calls") or []
                    if not tool_calls:
                        break  # 模型认为信息充分，直接进入最终流式回答

                    llm_messages.append(
                        {"role": "assistant", "content": msg.get("content") or "", "tool_calls": tool_calls}
                    )
                    if msg.get("content"):
                        yield format_sse(
                            "agent_step",
                            {
                                "phase": "plan",
                                "label": "💭 分析任务",
                                "detail": str(msg["content"])[:160],
                                "status": "done",
                            },
                        )

                    for tc in tool_calls:
                        func_spec = tc.get("function") or {}
                        fname = func_spec.get("name", "")
                        fargs = parse_tool_arguments(func_spec.get("arguments"))
                        meta = TOOL_LABELS.get(fname, {"label": fname, "desc": ""})
                        yield format_sse(
                            "agent_step",
                            {
                                "phase": "act",
                                "tool": fname,
                                "label": meta["label"],
                                "detail": str(fargs.get("query") or fargs.get("topic") or meta.get("desc", ""))[:120],
                                "status": "running",
                            },
                        )
                        result = await run_tool(fname, fargs)
                        current_model = self._maybe_upgrade_model(fname) if can_search else settings.DEEPSEEK_MODEL_FLASH
                        if not result.get("error"):
                            self._badge_tool(fname, active_agents)
                        push_meta()
                        while pending:
                            yield pending.pop(0)
                        yield format_sse(
                            "agent_step",
                            {
                                "phase": "observe",
                                "tool": fname,
                                "label": meta["label"],
                                "detail": result.get("error") or summarize_tool_result(fname, result),
                                "status": "error" if result.get("error") else "done",
                            },
                        )
                        llm_messages.append(
                            {
                                "role": "tool",
                                "tool_call_id": tc.get("id", f"call-{_step}"),
                                "content": json.dumps(result, ensure_ascii=False)[:4000],
                            }
                        )

                # ---- 最终流式回答（不携带 tools，模型专注作答，注入抓取到的网页正文片段）----
                if executor.rag_fragments and llm_messages and llm_messages[0].get("role") == "system":
                    llm_messages[0]["content"] += "\n\n" + "\n\n".join(executor.rag_fragments)
                final_model = (
                    settings.DEEPSEEK_MODEL_PRO if executor.citations else settings.DEEPSEEK_MODEL_FLASH
                )
                current_model = final_model
                push_meta()
                while pending:
                    yield pending.pop(0)

                async with client.stream(
                    "POST",
                    f"{settings.DEEPSEEK_BASE_URL}/chat/completions",
                    headers=headers,
                    json={
                        "model": final_model,
                        "messages": llm_messages,
                        "stream": True,
                        **({"stream_options": {"include_usage": True}} if metrics else {}),
                        "temperature": 0.6,
                    },
                ) as resp:
                    if resp.status_code == 200:
                        async for line in resp.aiter_lines():
                            if not line or not line.startswith("data:"):
                                continue
                            data_str = line[5:].strip()
                            if data_str == "[DONE]":
                                completed = True
                                break
                            try:
                                chunk = json.loads(data_str)
                                report_usage(chunk)
                                if chunk.get("choices") and chunk["choices"][0].get("finish_reason"):
                                    completed = True
                                delta = chunk.get("choices", [{}])[0].get("delta", {}).get("content", "")
                                if delta:
                                    streamed_any = True
                                    yield format_sse("token", {"text": delta})
                            except Exception:
                                continue

        except Exception as e:
            if streamed_any:
                yield format_sse("done", {"ok": False, "interrupted": True})
                return
            print(f"[MultiAgentSupervisor] Agent 回退: {type(e).__name__}")

        # 流式失败（Key 失效/接口异常/返回空）→ 融合工具结果的本地智能回复（打字机推送，保持猫嘴同步）
        if streamed_any and not completed:
            yield format_sse("done", {"ok": False, "interrupted": True})
            return
        if not streamed_any:
            yield format_sse(
                "agent_meta",
                {
                    "reaction": merged_reaction(),
                    "activeAgents": active_agents,
                    "model": "offline-smart-fallback",
                    "offline": True,
                },
            )
            fallback_reply = self._build_smart_fallback_reply(
                message=message,
                site_links=executor.site_links,
                citations=executor.citations,
                page_context=page_context,
                is_note=bool(executor.note_draft),
                is_search=bool(executor.citations),
            )
            chunk_size = 6
            for i in range(0, len(fallback_reply), chunk_size):
                yield format_sse("token", {"text": fallback_reply[i : i + chunk_size]})
                await asyncio.sleep(0.035)

        yield format_sse("done", {"ok": True})

    # ------------------------------------------------------------------
    # 离线降级流程：关键词意图路由 + 工具层（精选权威索引/本地笔记提炼）+ 本地智能回复
    # ------------------------------------------------------------------
    async def _offline_flow(
        self,
        *,
        message: str,
        executor: ToolExecutor,
        run_tool,
        pending: List[str],
        push_meta,
        active_agents: List[str],
        explicit_agent: Optional[str],
        enable_web_search: bool,
    ) -> AsyncGenerator[str, None]:
        intents = self.detect_intent(message, enable_web_search, explicit_agent)

        yield format_sse(
            "agent_meta",
            {
                "reaction": executor.reaction or {"mood": "normal", "action": "talk"},
                "activeAgents": active_agents,
                "model": "offline-smart-fallback",
                "offline": True,
            },
        )

        keyword_jobs: List[tuple[str, Dict[str, str], str]] = []
        if executor.can_search and intents["use_search"]:
            keyword_jobs.append(("web_search", {"query": message}, "联网深搜（离线精选权威索引）"))
        if intents["use_note"]:
            keyword_jobs.append(("draft_note", {"topic": message}, "提炼写笔记（本地结构化提炼）"))

        failed_tools = []
        for fname, fargs, reason in keyword_jobs:
            meta = TOOL_LABELS.get(fname, {"label": fname, "desc": ""})
            yield format_sse(
                "agent_step",
                {"phase": "act", "tool": fname, "label": meta["label"], "detail": reason, "status": "running"},
            )
            result = await run_tool(fname, fargs)
            error = result.get("error")
            if error:
                failed_tools.append(fname)
            else:
                self._badge_tool(fname, active_agents)
            push_meta(offline=True)
            while pending:
                yield pending.pop(0)
            yield format_sse(
                "agent_step",
                {"phase": "observe", "tool": fname, "label": meta["label"], "detail": error or "离线降级完成", "status": "error" if error else "done"},
            )

        fallback_reply = self._build_smart_fallback_reply(
            message=message,
            site_links=executor.site_links,
            citations=executor.citations,
            page_context=executor.page_context,
            is_note=intents["use_note"] and "draft_note" not in failed_tools,
            is_search=intents["use_search"] and "web_search" not in failed_tools,
        )
        if failed_tools:
            fallback_reply = "部分工具未确认完成，以下仅提供本地参考。\n\n" + fallback_reply
        chunk_size = 6
        for i in range(0, len(fallback_reply), chunk_size):
            yield format_sse("token", {"text": fallback_reply[i : i + chunk_size]})
            await asyncio.sleep(0.035)

        yield format_sse("done", {"ok": True, "offline": True, "failedTools": failed_tools})

    # ------------------------------------------------------------------
    # 辅助方法
    # ------------------------------------------------------------------
    def _maybe_upgrade_model(self, tool_name: str) -> str:
        """联网深搜执行后，最终回答升级到 Pro 模型以获得更强的综合能力。"""
        if tool_name == "web_search":
            return settings.DEEPSEEK_MODEL_PRO
        return settings.DEEPSEEK_MODEL_FLASH

    def _badge_tool(self, tool_name: str, active_agents: List[str]) -> None:
        badge = self.TOOL_AGENT_BADGE.get(tool_name)
        if badge and badge not in active_agents:
            active_agents.append(badge)

    def _build_smart_fallback_reply(
        self,
        message: str,
        site_links: List[Dict[str, str]],
        citations: List[Dict[str, Any]],
        page_context: str,
        is_note: bool,
        is_search: bool,
    ) -> str:
        parts: List[str] = []
        if is_note:
            parts.append(
                "喵呜~ 🐾 **【笔记提炼】** 已经把对话与当前页面提炼成结构化 Markdown 笔记啦！\n\n"
                "请点击气泡下方的 **「预览并保存」**，确认内容后再保存到我的笔记。"
            )
        elif is_search and citations:
            if all(c.get("source") == "recommended" for c in citations):
                parts.append(
                    f"实时搜索暂不可用，以下是与「{message}」相关的推荐文档，未实时读取正文：\n"
                )
            else:
                parts.append(
                    f"已为「{message}」找到 {len(citations)} 条搜索结果。摘要和已读取正文请以资料标记为准：\n"
                )
            for c in citations:
                parts.append(f"- **[{c['index']}] {c['title']}** (`{c['domain']}`)\n  > {c['snippet']}")
            parts.append("\n点击气泡底部的 **🌐 权威网站外链卡片** 即可直接访问官方文档！")
        elif page_context.strip():
            first_lines = [ln.strip() for ln in page_context.splitlines() if ln.strip()][:4]
            header_summary = " | ".join(first_lines[:2])
            parts.append(
                f"喵~ 🐾 **【页面伴读】** 检测到你正在学习：\n> {header_summary}\n\n"
                f"针对你的问题「**{message}**」：\n"
                "1. **核心机制**：本节重点在于理解底层数据结构/协议流转与边界条件处理；\n"
                "2. **实战建议**：看完理论后，可以点击下方 **「📝 总结本页写笔记」** 让我帮你生成复习笔记，或去代码沙箱动手验证！"
            )
        else:
            parts.append(
                f"喵呜~ 我是温暖书房的 3D 灵动奶牛猫 **禾硙** 🐾！收到你的问题：「**{message}**」。\n\n"
                "我身后是 **四大工具能力** 协同驱动：\n"
                "- 🧭 **站内领航**：为你检索了 PartJava 站内最相关的课程页面（见下方直达胶囊）；\n"
                "- 📝 **自动写笔记**：随时点「总结写笔记」，我会将对话或当前页面提炼存入你的笔记库；\n"
                "- 🌐 **Pro 联网深搜**：点亮下方「🌐 联网深搜 (Pro)」按钮，即可检索外部权威技术文档！"
            )

        if site_links:
            link_md = " 、 ".join([f"[{l['name']}]({l['href']})" for l in site_links[:3]])
            parts.append(f"\n\n📌 **站内推荐直达**：{link_md}")

        return "\n".join(parts)


supervisor = MultiAgentSupervisor()
