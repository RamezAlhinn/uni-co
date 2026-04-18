"""
FastAPI HTTP surface for the Phase 2 agent.

Two roles:

1. A streaming SSE REST endpoint (``POST /chat``) that emits structured
   server-sent events: ``tool_start``, ``tool_end``, ``interrupt``, and
   ``message`` — consumed by the Mission Control frontend dev stack.
2. A Lambda entry point (``handler``) via ``mangum`` for the AWS deployment
   path described in THI_CoPilot_Feasibility_Report.md §Phase 0 (Lambda +
   API Gateway). Install with ``pip install -e .[lambda]``.

Run locally:

    uvicorn agent.server:app --reload
"""

from __future__ import annotations

import json
import time
import uuid
from typing import Any, AsyncGenerator

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import StreamingResponse
from langchain_core.messages import HumanMessage
from pydantic import BaseModel

from .__main__ import _format_reply
from .graph import build_agent

app = FastAPI(title="Uni-Co", version="2.0.0")

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],  # Phase 0 — tightened per-env in Phase 5.
    allow_methods=["*"],
    allow_headers=["*"],
)


class ChatRequest(BaseModel):
    message: str
    history: list[dict[str, Any]] | None = None
    thread_id: str | None = None


class ChatResponse(BaseModel):
    reply: str


def _sse(event: str, data: Any) -> str:
    """Format a single SSE frame."""
    return f"event: {event}\ndata: {json.dumps(data)}\n\n"


async def _stream_chat(req: ChatRequest) -> AsyncGenerator[str, None]:
    """Stream agent events as Server-Sent Events."""
    agent = build_agent()
    thread_id = req.thread_id or str(uuid.uuid4())
    config = {"configurable": {"thread_id": thread_id}}
    messages = [HumanMessage(content=req.message)]

    async for event in agent.astream_events(
        {"messages": messages},
        config=config,
        version="v2",
    ):
        kind = event.get("event", "")
        data = event.get("data", {})

        if kind == "on_tool_start":
            tool_name = event.get("name", "unknown_tool")
            yield _sse("tool_start", {
                "tool": tool_name,
                "input": data.get("input"),
                "run_id": event.get("run_id"),
            })

        elif kind == "on_tool_end":
            tool_name = event.get("name", "unknown_tool")
            output = data.get("output")
            # Check for interrupt payload in tool output
            if isinstance(output, dict) and "__interrupt__" in str(output):
                yield _sse("interrupt", {
                    "tool": tool_name,
                    "payload": output,
                })
            else:
                yield _sse("tool_end", {
                    "tool": tool_name,
                    "output": str(output)[:500] if output is not None else None,
                    "run_id": event.get("run_id"),
                })

        elif kind == "on_chain_end" and event.get("name") in ("LangGraph", "agent"):
            # Final chain output — extract last assistant reply
            output = data.get("output", {})
            if isinstance(output, dict):
                msgs = output.get("messages", [])
                reply = _format_reply(msgs)
                if reply and reply != "(no assistant reply)":
                    yield _sse("message", {"reply": reply})

    # Sentinel to signal stream completion
    yield _sse("done", {"status": "complete"})


@app.get("/health")
def health() -> dict[str, str]:
    return {"status": "ok", "phase": "2"}


@app.post("/chat")
async def chat(req: ChatRequest) -> StreamingResponse:
    """Stream agent events as SSE.

    Events emitted:
      - ``tool_start``  — when a tool begins execution
      - ``tool_end``    — when a tool completes
      - ``interrupt``   — when register_for_sports (or any tool) calls interrupt()
      - ``message``     — final assistant reply text
      - ``done``        — stream complete sentinel
    """
    return StreamingResponse(
        _stream_chat(req),
        media_type="text/event-stream",
        headers={
            "Cache-Control": "no-cache",
            "X-Accel-Buffering": "no",
        },
    )


# Lambda handler — imported lazily so local dev does not require mangum.
try:
    from mangum import Mangum

    handler = Mangum(app)
except ImportError:  # pragma: no cover
    handler = None  # type: ignore[assignment]
