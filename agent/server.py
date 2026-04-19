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
import os
import uuid
from datetime import datetime, timezone
from pathlib import Path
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
    allow_origins=[
        "http://localhost:3000",
        "http://127.0.0.1:3000",
        "https://*.vercel.app",
        "https://*.amazonaws.com",
    ],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# ---------------------------------------------------------------------------
# Module-level agent cache — rebuilt by /reset to clear InMemorySaver state.
# ---------------------------------------------------------------------------
_agent = build_agent()


def _get_agent():
    return _agent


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
    agent = _get_agent()
    thread_id = req.thread_id or str(uuid.uuid4())
    config = {"configurable": {"thread_id": thread_id}}
    messages = [HumanMessage(content=req.message)]

    reply_sent = False

    async for event in agent.astream_events(
        {"messages": messages},
        config=config,
        version="v2",
    ):
        kind = event.get("event", "")
        data = event.get("data", {})
        name = event.get("name", "")

        if kind == "on_tool_start":
            yield _sse("tool_start", {
                "tool": name,
                "input": data.get("input"),
                "run_id": event.get("run_id"),
            })

        elif kind == "on_tool_end":
            output = data.get("output")
            # Check for interrupt payload in tool output
            output_str = str(output)
            if "__interrupt__" in output_str or "confirm_email" in output_str:
                yield _sse("interrupt", {
                    "tool": name,
                    "payload": output_str[:1000],
                })
            else:
                yield _sse("tool_end", {
                    "tool": name,
                    "output": str(output)[:500] if output is not None else None,
                    "run_id": event.get("run_id"),
                })

        elif kind == "on_chain_end" and name in ("neuland_agent", "moodle_agent", "web_agent", "notes_agent"):
            # Specialist agent finished — emit routing info
            output = data.get("output", {})
            if isinstance(output, dict):
                msgs = output.get("messages", [])
                reply = _format_reply(msgs)
                if reply and reply != "(no assistant reply)" and not reply_sent:
                    reply_sent = True
                    yield _sse("message", {"reply": reply, "agent": name})

        elif kind == "on_values" or (kind == "on_chain_end" and name == "LangGraph"):
            # Final graph output — emit message if not already sent
            output = data.get("output", {})
            if isinstance(output, dict):
                # Check for interrupt in graph output
                interrupts = output.get("__interrupt__", [])
                if interrupts:
                    for intr in interrupts:
                        payload = getattr(intr, "value", {})
                        yield _sse("interrupt", {"payload": payload})
                    continue

                msgs = output.get("messages", [])
                if msgs and not reply_sent:
                    reply = _format_reply(msgs)
                    if reply and reply != "(no assistant reply)":
                        reply_sent = True
                        yield _sse("message", {"reply": reply})

    # Sentinel to signal stream completion
    yield _sse("done", {"status": "complete"})


@app.get("/health")
def health() -> dict[str, Any]:
    """Return a detailed health / readiness snapshot for the agent backend."""
    from .config import get_settings  # noqa: PLC0415
    from .tools import DEFAULT_TOOLS  # noqa: PLC0415

    moodle_cache = Path.home() / ".uni-co" / "moodle_state.json"
    settings = get_settings()
    return {
        "status": "ok",
        "version": "2.0.0",
        "agents": ["neuland", "moodle", "notes", "web"],
        "tools_count": len(DEFAULT_TOOLS),
        "bedrock_configured": settings.bedrock_ready,
        "moodle_session_cached": moodle_cache.is_file(),
        "logseq_configured": bool(os.environ.get("LOGSEQ_GRAPH_PATH", "").strip()),
        "demo_mode": os.environ.get("DEMO_MODE", "").lower() == "true",
        "timestamp": datetime.now(timezone.utc).isoformat(),
    }


@app.get("/reset")
def reset() -> dict[str, str]:
    """Rebuild the agent with a fresh InMemorySaver — clears all conversation state.

    Call between demo runs to reset the agent memory without restarting the server.
    """
    global _agent
    _agent = build_agent()
    return {"status": "reset", "message": "Agent memory cleared"}


@app.get("/notes")
async def list_notes() -> dict[str, Any]:
    graph_path = os.environ.get("LOGSEQ_GRAPH_PATH", "")
    if not graph_path or not Path(graph_path).exists():
        return {"notes": [], "configured": False}

    files = sorted(
        Path(graph_path).rglob("*.md"),
        key=lambda f: f.stat().st_mtime,
        reverse=True,
    )

    notes: list[dict[str, Any]] = []
    for f in files[:50]:
        content = f.read_text(encoding="utf-8", errors="replace")
        notes.append(
            {
                "title": f.stem,
                "preview": content[:200],
                "modified": f.stat().st_mtime,
                "path": str(f),
            }
        )
    return {"notes": notes, "configured": True}


@app.get("/notes/{title}")
async def get_note(title: str) -> dict[str, Any]:
    graph_path = os.environ.get("LOGSEQ_GRAPH_PATH", "")
    if not graph_path:
        return {"error": "Not configured"}

    matches = list(Path(graph_path).rglob(f"{title}.md"))
    if not matches:
        return {"error": f"Note '{title}' not found"}

    content = matches[0].read_text(encoding="utf-8", errors="replace")
    return {"title": title, "content": content}


@app.post("/notes")
async def save_note(body: dict[str, Any]) -> dict[str, str]:
    title = str(body.get("title", "")).strip()
    content = str(body.get("content", ""))
    append = bool(body.get("append", False))

    graph_path = os.environ.get("LOGSEQ_GRAPH_PATH", "")
    if not graph_path or not Path(graph_path).exists():
        return {"error": "LOGSEQ_GRAPH_PATH not configured"}

    safe_title = "".join(c for c in title if c.isalnum() or c in " -_").strip()
    if not safe_title:
        return {"error": "Invalid title"}

    note_path = Path(graph_path) / f"{safe_title}.md"

    if append and note_path.exists():
        existing = note_path.read_text(encoding="utf-8")
        ts = datetime.now().strftime("%Y-%m-%d %H:%M")
        note_path.write_text(existing + f"\n\n## Added {ts}\n\n{content}", encoding="utf-8")
    else:
        ts = datetime.now().strftime("%Y-%m-%d")
        full = f"---\ntitle: {safe_title}\ndate: {ts}\n---\n\n{content}"
        note_path.write_text(full, encoding="utf-8")

    return {"status": "saved", "title": safe_title}


@app.delete("/notes/{title}")
async def delete_note(title: str) -> dict[str, str]:
    graph_path = os.environ.get("LOGSEQ_GRAPH_PATH", "")
    if not graph_path:
        return {"error": "Not configured"}

    matches = list(Path(graph_path).rglob(f"{title}.md"))
    if not matches:
        return {"error": "Not found"}

    matches[0].unlink()
    return {"status": "deleted", "title": title}


@app.post("/chat")
async def chat(req: ChatRequest) -> StreamingResponse:
    """Stream agent events as SSE.

    Events emitted:
      - ``tool_start``  — when a tool begins execution
      - ``tool_end``    — when a tool completes
      - ``interrupt``   — when register_for_sports calls interrupt()
      - ``message``     — final assistant reply text (with ``agent`` field)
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

