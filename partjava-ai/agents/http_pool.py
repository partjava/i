"""Per-event-loop HTTP pools. Standalone MCP invocations own their short-lived clients."""
import asyncio
from contextlib import AsyncExitStack, asynccontextmanager

import httpx


_clients = {}
_timeouts = {"agent": 60.0, "note": 45.0, "search": 20.0}


def _new_client(kind):
    return httpx.AsyncClient(
        timeout=httpx.Timeout(_timeouts[kind], connect=8.0, pool=8.0),
        limits=httpx.Limits(max_connections=24, max_keepalive_connections=8, keepalive_expiry=30),
        follow_redirects=False,
    )


@asynccontextmanager
async def lifespan(app):
    loop = asyncio.get_running_loop()
    async with AsyncExitStack() as stack:
        clients = {kind: await stack.enter_async_context(_new_client(kind)) for kind in _timeouts}
        previous = _clients.get(loop)
        _clients[loop] = clients
        try:
            yield
        finally:
            if previous is None:
                _clients.pop(loop, None)
            else:
                _clients[loop] = previous


@asynccontextmanager
async def http_client(kind):
    clients = _clients.get(asyncio.get_running_loop())
    if clients is not None:
        yield clients[kind]
    else:
        async with _new_client(kind) as client:
            yield client
