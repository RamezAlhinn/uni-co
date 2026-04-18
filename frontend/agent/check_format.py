"""Diagnose message format produced by the LangGraph supervisor."""
import asyncio
import json
import os
import sys

sys.path.insert(0, os.path.join(os.path.dirname(__file__), '..', '..'))

from langchain_core.messages import HumanMessage
from agent.graph import build_agent


async def check():
    g = build_agent()
    config = {"configurable": {"thread_id": "format-test-123"}}
    try:
        state = await g.ainvoke(
            {"messages": [HumanMessage(content="What time is it?")]},
            config,
            subgraphs=False,
        )
    except Exception as e:
        print(f"ERROR: {e}")
        return

    for i, m in enumerate(state["messages"]):
        mtype = type(m).__name__
        role = getattr(m, "type", "?")
        content = m.content
        tool_calls = getattr(m, "tool_calls", [])
        additional = getattr(m, "additional_kwargs", {})

        print(f"[{i}] {mtype} / role={role}")
        print(f"     content type: {type(content).__name__}")
        if isinstance(content, str):
            print(f"     content[:100]: {content[:100]}")
        elif isinstance(content, list):
            print(f"     content[0]: {json.dumps(content[0]) if content else '[]'}")
        if tool_calls:
            print(f"     tool_calls: {json.dumps([{'name': tc.get('name'), 'id': tc.get('id')} for tc in tool_calls])}")
        if additional.get("tool_calls"):
            print(f"     additional_kwargs.tool_calls: {json.dumps(additional['tool_calls'])[:200]}")
        print()


asyncio.run(check())
