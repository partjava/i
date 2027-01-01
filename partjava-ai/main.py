"""
禾硙（Unolgy）3D 奶牛猫 AI Agent 服务（FastAPI）入口
监听端口: 8000
提供端点:
1. GET  /api/ai/agent/health         -> 健康检查与工具状态
2. POST /api/ai/agent/stream         -> Agent 工具循环 SSE 流式输出（驱动 3D 猫嘴同步、站内导航、联网深搜、自动写笔记）
3. POST /api/ai/agent/summarize-note -> 独立生成结构化 Markdown 笔记 JSON
"""

import os
import asyncio
from secrets import compare_digest
from typing import List, Dict, Any, Optional

from fastapi import FastAPI, HTTPException, Request
from fastapi.responses import JSONResponse, StreamingResponse
from pydantic import BaseModel, Field

from config import settings
from agents.http_pool import lifespan
from agents.router import supervisor, format_sse
from agents.navigator import navigator
from agents.notewriter import note_writer
from agents.websearch import web_search

app = FastAPI(
    lifespan=lifespan,
    title="Hewei (Unolgy) 3D Tuxedo Cat AI Agent Service (DeepSeek)",
    version="1.0.0",
    description="Function Calling Agent：站内领航 / 笔记提炼 / 3D 伴侣 / 联网深搜四大工具，由 LLM 自主调度",
)

@app.middleware("http")
async def internal_access(request: Request, call_next):
    token = os.getenv("AI_INTERNAL_TOKEN")
    local = request.client and request.client.host in ("127.0.0.1", "::1")
    access = request.headers.get("x-agent-access")
    if token:
        supplied = request.headers.get("x-agent-token", "")
        if not compare_digest(token.encode(), supplied.encode()):
            return JSONResponse({"code": "INTERNAL_ONLY"}, status_code=401)
    elif not local or request.headers.get("origin") or (
        request.method != "GET" and access != "basic"
    ):
        return JSONResponse({"code": "INTERNAL_ONLY"}, status_code=403)
    request.state.can_search = bool(token and access == "vip")
    if request.method == "POST":
        data = bytearray()
        async for chunk in request.stream():
            if len(data) + len(chunk) > 512 * 1024:
                return JSONResponse({"code": "BODY_TOO_LARGE"}, status_code=413)
            data.extend(chunk)
        # Replay the bounded body for FastAPI validation.
        request._body = bytes(data)
    return await call_next(request)


class ChatHistoryItem(BaseModel):
    role: str = "user"
    content: str = ""


class AgentStreamRequest(BaseModel):
    message: str = Field(..., min_length=1, max_length=64000, description="用户输入的问题或指令")
    history: List[ChatHistoryItem] = Field(default_factory=list, max_length=64, description="多轮对话历史")
    pageContext: str = Field(default="", max_length=64000, description="当前正在浏览的页面正文上下文")
    currentPathname: str = Field(default="", max_length=4096, description="当前页面路由路径")
    enableWebSearch: bool = Field(default=False, description="是否开启联网深搜")
    explicitAgent: Optional[str] = Field(default=None, description="指定唤醒的智能体 ID")


class SummarizeNoteRequest(BaseModel):
    conversationText: str = Field(default="", max_length=96000)
    pageContext: str = Field(default="", max_length=64000)
    customTopic: str = Field(default="", max_length=4096)


@app.get("/api/ai/agent/health")
async def health_check() -> Dict[str, Any]:
    has_key = bool(settings.DEEPSEEK_API_KEY and not settings.DEEPSEEK_API_KEY.startswith("your_"))
    return {
        "status": "ok",
        "service": "partjava-ai-fastapi",
        "hasDeepSeekKey": has_key,
        "models": {
            "flash": settings.DEEPSEEK_MODEL_FLASH,
            "pro": settings.DEEPSEEK_MODEL_PRO,
        },
        "indexedSiteRoutes": len(navigator.routes),
        "tools": [
            "search_site_pages (站内课程 RAG 检索)",
            "draft_note (自动提炼写笔记)",
            "set_companion_state (3D奶牛猫神态控制)",
            "web_search (联网深搜与权威外链)",
        ],
    }


@app.post("/api/ai/agent/stream")
async def agent_stream(req: AgentStreamRequest, request: Request) -> StreamingResponse:
    can_search = request.state.can_search
    if not can_search and (req.enableWebSearch or req.explicitAgent == "search"):
        raise HTTPException(status_code=403, detail="VIP_REQUIRED")
    recent = []
    for item in reversed(req.history):
        if item.content.strip():
            recent.append(item)
            if len(recent) == 12:
                break
    if sum(len(h.content) for h in recent) > 96000:
        raise HTTPException(status_code=413, detail="HISTORY_TOO_LONG")
    history_dicts = [{"role": h.role, "content": h.content} for h in reversed(recent)]
    generator = supervisor.stream_dispatch(
        can_search=can_search,
        request_id=request.headers.get("x-request-id", ""),
        message=req.message,
        history=history_dicts,
        page_context=req.pageContext,
        current_pathname=req.currentPathname,
        enable_web_search=req.enableWebSearch,
        explicit_agent=req.explicitAgent,
    )
    async def events():
        # 网关总预算 240 秒，预留结尾事件与释放连接的时间。
        deadline = asyncio.get_running_loop().time() + 230
        try:
            while True:
                remaining = deadline - asyncio.get_running_loop().time()
                if remaining <= 0:
                    raise asyncio.TimeoutError
                try:
                    async with asyncio.timeout(remaining):
                        event = await anext(generator)
                except StopAsyncIteration:
                    break
                if can_search or not event.startswith("event: agent_step\n"):
                    yield event
        except asyncio.TimeoutError:
            yield format_sse("error", {"message": "本轮处理超时，请缩小问题范围后重试。"})
            yield format_sse("done", {"ok": False, "interrupted": True})
        finally:
            await generator.aclose()

    return StreamingResponse(
        events(),
        media_type="text/event-stream",
        headers={
            "Cache-Control": "no-cache, no-transform",
            "Connection": "keep-alive",
            "X-Accel-Buffering": "no",
        },
    )


@app.post("/api/ai/agent/summarize-note")
async def summarize_note(req: SummarizeNoteRequest) -> Dict[str, Any]:
    note = await note_writer.generate_note(
        conversation_text=req.conversationText,
        page_context=req.pageContext,
        custom_topic=req.customTopic,
    )
    return {"ok": True, "note": note}


if __name__ == "__main__":
    import uvicorn

    uvicorn.run("main:app", host="127.0.0.1", proxy_headers=False, port=settings.PORT, reload=False)
