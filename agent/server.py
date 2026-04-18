"""
FastAPI HTTP surface for the Phase 1 agent.

Two roles:

1. A minimal REST endpoint (``POST /chat``) that any frontend — including
   an AG-UI scaffold generated with ``npx create-ag-ui-app@latest
   --langgraph-py`` — can call during development.
2. A Lambda entry point (``handler``) via ``mangum`` for the AWS deployment
   path described in THI_CoPilot_Feasibility_Report.md §Phase 0 (Lambda +
   API Gateway). Install with ``pip install -e .[lambda]``.

Run locally:

    uvicorn agent.server:app --reload
"""

from __future__ import annotations

from typing import Any

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from langchain_core.messages import HumanMessage
from pydantic import BaseModel

from .__main__ import _format_reply
from .graph import build_agent

app = FastAPI(title="Uni-Co", version="0.1.0")

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],  # Phase 0 — tightened per-env in Phase 5.
    allow_methods=["*"],
    allow_headers=["*"],
)


class ChatRequest(BaseModel):
    message: str
    history: list[dict[str, Any]] | None = None


class ChatResponse(BaseModel):
    reply: str


@app.get("/health")
def health() -> dict[str, str]:
    return {"status": "ok", "phase": "1"}


@app.post("/chat", response_model=ChatResponse)
async def chat(req: ChatRequest) -> ChatResponse:
    agent = build_agent()
    messages = [HumanMessage(content=req.message)]
    result = await agent.ainvoke({"messages": messages})
    return ChatResponse(reply=_format_reply(result.get("messages", [])))


# Lambda handler — imported lazily so local dev does not require mangum.
try:
    from mangum import Mangum

    handler = Mangum(app)
except ImportError:  # pragma: no cover
    handler = None  # type: ignore[assignment]
