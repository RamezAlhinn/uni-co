"""
LangGraph entry point for the AG-UI / CopilotKit frontend.

Re-exports the same :func:`agent.graph.build_agent` used by the CLI and
:mod:`agent.server`, so the chat UI talks to the identical graph (same
Bedrock model, Phase 1 tool set, system prompt). Pointed at here from
``langgraph.json`` via ``"graphs": {"uni_co": "./main.py:graph"}``.

Run (via the scaffold script):

    npm run dev

which starts Next.js on :3000 and ``langgraph dev`` on :8123. The
Next.js ``/api/copilotkit`` route proxies to the LangGraph server and
renders chat + generative UI on top of this graph.
"""

from __future__ import annotations

try:
    from agent.graph import build_agent
    graph = build_agent()
except RuntimeError as _exc:
    # AWS credentials not yet configured — build a minimal fallback graph so
    # the LangGraph server can start and the UI is reachable. The user will see
    # a clear error message instead of a server crash.
    from langgraph.graph import StateGraph, MessagesState
    from langchain_core.messages import AIMessage

    _err_msg = (
        f"⚠️ Agent not available: {_exc}\n\n"
        "Set AWS_ACCESS_KEY_ID, AWS_SECRET_ACCESS_KEY, and "
        "AWS_DEFAULT_REGION=eu-central-1 in C:\\_git\\uni-co\\.env then "
        "restart `npm run dev`."
    )

    def _respond(state: dict) -> dict:
        return {"messages": [AIMessage(content=_err_msg)]}

    _g = StateGraph(MessagesState)
    _g.add_node("respond", _respond)
    _g.set_entry_point("respond")
    _g.set_finish_point("respond")
    graph = _g.compile()

