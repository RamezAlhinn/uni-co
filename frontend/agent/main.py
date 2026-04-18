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

from agent.graph import build_agent

graph = build_agent()
