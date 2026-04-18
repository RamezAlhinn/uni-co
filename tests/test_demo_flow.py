"""
Integration tests for the Phase 2 demo flow.

Run with::

    uv run pytest tests/test_demo_flow.py -v

These tests invoke the live langgraph-supervisor agent end-to-end against
real Bedrock + Neuland endpoints, so they require AWS credentials and
network access.  They are deliberately minimal smoke checks — not unit tests.

Markers
-------
asyncio : pytest-asyncio async test functions.
integration : skip in pure unit-test runs (mark not active by default).
"""

from __future__ import annotations

import pytest

from agent.__main__ import _format_reply
from agent.graph import build_agent

# ---------------------------------------------------------------------------
# Shared fixture
# ---------------------------------------------------------------------------

CONFIG = {"configurable": {"thread_id": "test-demo-flow"}}


@pytest.fixture(scope="module")
def agent():
    """Build agent once for all tests in this module."""
    return build_agent()


# ---------------------------------------------------------------------------
# Tests
# ---------------------------------------------------------------------------


@pytest.mark.asyncio
async def test_mensa_query(agent):
    """Agent returns a non-trivial mensa response in German."""
    result = await agent.ainvoke(
        {"messages": [{"role": "user", "content": "Was gibt es in der Mensa?"}]},
        config=CONFIG,
    )
    reply = _format_reply(result["messages"])
    assert len(reply) > 50, f"Expected a substantive mensa reply, got: {reply!r}"


@pytest.mark.asyncio
async def test_sports_query(agent):
    """Agent returns a non-trivial sports schedule response."""
    result = await agent.ainvoke(
        {"messages": [{"role": "user", "content": "Welche Sportkurse gibt es?"}]},
        config=CONFIG,
    )
    reply = _format_reply(result["messages"])
    assert len(reply) > 50, f"Expected a substantive sports reply, got: {reply!r}"


@pytest.mark.asyncio
async def test_supervisor_routes_correctly(agent):
    """Supervisor correctly routes mensa query to neuland_agent."""
    result = await agent.ainvoke(
        {"messages": [{"role": "user", "content": "Was gibt es heute in der Mensa?"}]},
        config=CONFIG,
    )
    # The specialist agent name should appear in the message metadata.
    messages = result.get("messages", [])
    agent_names = {
        getattr(m, "name", None) for m in messages
    }
    assert "neuland_agent" in agent_names, (
        f"Expected neuland_agent in message names; found: {agent_names}"
    )
    reply = _format_reply(messages)
    assert reply, "Expected a truthy reply from the mensa query"
