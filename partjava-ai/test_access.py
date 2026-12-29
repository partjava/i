"""HTTP policy regression tests. No local credentials or live services required."""
import os
from pathlib import Path
import sys
import unittest
from types import SimpleNamespace
from unittest.mock import patch

from fastapi.testclient import TestClient


class AccessTests(unittest.TestCase):
    def setUp(self):
        settings = SimpleNamespace(NAVIGATION_TS_PATH=Path(__file__).parent / "no-fixtures.ts",
                                   DEEPSEEK_API_KEY="", DEEPSEEK_MODEL_FLASH="flash",
                                   DEEPSEEK_MODEL_PRO="pro")
        modules = patch.dict(sys.modules, {"config": SimpleNamespace(settings=settings)})
        modules.start()
        self.addCleanup(modules.stop)
        from main import app, supervisor
        self.client = TestClient(app)
        self.url = "/api/ai/agent/stream"
        env = patch.dict(os.environ, AI_INTERNAL_TOKEN="internal-test")
        env.start()
        self.addCleanup(env.stop)

        async def stream(**kwargs):
            yield "event: agent_step\ndata: {}\n\n"
            yield "event: token\ndata: {}\n\n"

        mock = patch.object(supervisor, "stream_dispatch", stream)
        mock.start()
        self.addCleanup(mock.stop)
        self.headers = {"X-Agent-Token": "internal-test", "X-Agent-Access": "basic"}

    def test_identity(self):
        for url in [self.url, "/api/ai/agent/summarize-note"]:
            self.assertEqual(self.client.post(url, json={}).status_code, 401)
        with patch.dict(os.environ, AI_INTERNAL_TOKEN=""):
            self.assertEqual(self.client.post(self.url, headers=self.headers, json={}).status_code, 403)

    def test_capabilities(self):
        body = {"message": "hello", "canSearch": True}
        response = self.client.post(self.url, headers=self.headers, json=body)
        self.assertIn("event: token", response.text)
        self.assertNotIn("agent_step", response.text)
        body["enableWebSearch"] = True
        self.assertEqual(self.client.post(self.url, headers=self.headers, json=body).status_code, 403)
        self.headers["X-Agent-Access"] = "vip"
        self.assertIn("agent_step", self.client.post(self.url, headers=self.headers, json=body).text)

    def test_loopback_without_credentials(self):
        import asyncio
        import httpx

        async def check_local():
            transport = httpx.ASGITransport(app=self.client.app, client=("127.0.0.1", 1234))
            async with httpx.AsyncClient(transport=transport, base_url="http://localhost") as client:
                body = {"message": "hello"}
                headers = {"X-Agent-Access": "basic"}
                response = await client.post(self.url, json=body, headers=headers)
                self.assertIn("event: token", response.text)
                self.assertNotIn("agent_step", response.text)
                for changes in [{"X-Agent-Access": "vip"}, {"Origin": "https://example.org"}]:
                    response = await client.post(self.url, json=body, headers={**headers, **changes})
                    self.assertEqual(response.status_code, 403)

        with patch.dict(os.environ, AI_INTERNAL_TOKEN=""):
            asyncio.run(check_local())

    def test_limits(self):
        for body in [{"message": "x" * 530000},
                     {"message": "ok", "history": [{"content": "x" * 96001}]}]:
            self.assertEqual(self.client.post(self.url, headers=self.headers, json=body).status_code, 413)

    def test_tool_denies_by_default(self):
        import asyncio
        from agents.tools import ToolExecutor
        executor = ToolExecutor(emit=lambda *_: None)
        result = asyncio.run(executor.execute("web_search", {"query": "hello"}))
        self.assertEqual(result["error"], "VIP_REQUIRED")
