"""
Uni-Co CLI entry point.

Run with either a one-shot prompt:

    python -m agent "What time is it?"

or without args to start an interactive REPL:

    python -m agent

Phase 0 exit criterion (THI_CoPilot_Feasibility_Report.md §6 Phase 0):
this command accepts a message, calls Bedrock, and responds.
"""

from __future__ import annotations

import argparse
import asyncio
import sys
from typing import Iterable

from langchain_core.messages import AIMessage, BaseMessage, HumanMessage


def _format_reply(messages: Iterable[BaseMessage]) -> str:
    """Return the last assistant text message from an agent response.

    In the Phase 2 supervisor graph, the final AIMessage from the supervisor
    is often empty (content=[]) and there are intermediate "Transferring back"
    handoff messages. We skip those and return the last substantive reply from
    any specialist agent.
    """
    for msg in reversed(list(messages)):
        if not isinstance(msg, AIMessage):
            continue
        content = msg.content
        # Skip empty supervisor messages (content=[] or "")
        if not content:
            continue
        if isinstance(content, str):
            text = content.strip()
            # Skip langgraph-supervisor handoff messages
            if text and "Transferring back to supervisor" not in text:
                return text
        if isinstance(content, list):
            parts: list[str] = []
            for block in content:
                if isinstance(block, dict) and block.get("type") == "text":
                    parts.append(str(block.get("text", "")))
                elif isinstance(block, str):
                    parts.append(block)
            text = "\n".join(p for p in parts if p).strip()
            if text and "Transferring back to supervisor" not in text:
                return text
    return "(no assistant reply)"


async def _run_once(
    agent, history: list[BaseMessage], user_text: str
) -> tuple[str, list[BaseMessage]]:
    """Invoke the agent with an appended user turn; return (reply, new_history).

    Uses ``ainvoke`` so async tools (Neuland httpx, Moodle Playwright) run
    correctly — the sync ``invoke`` path can't drive StructuredTool coroutines.
    The ``thread_id`` config key is required by the Phase 2 supervisor's
    InMemorySaver checkpointer.
    """
    history = [*history, HumanMessage(content=user_text)]
    config = {"configurable": {"thread_id": "cli-session"}}
    result = await agent.ainvoke({"messages": history}, config=config)
    new_messages = result.get("messages", history)
    return _format_reply(new_messages), list(new_messages)


async def _amain(argv: list[str] | None) -> int:
    parser = argparse.ArgumentParser(
        prog="python -m agent",
        description="Uni-Co Phase 1 CLI — Bedrock-backed agent with Neuland + Moodle tools.",
    )
    parser.add_argument(
        "prompt",
        nargs="*",
        help="One-shot prompt. Omit to enter interactive mode.",
    )
    args = parser.parse_args(argv)

    try:
        from .graph import build_agent
    except ImportError as exc:
        print(
            f"[uni-co] Missing dependency: {exc}\n"
            "Install Phase 1 stack with:  pip install -e .",
            file=sys.stderr,
        )
        return 2

    try:
        agent = build_agent()
    except RuntimeError as exc:
        print(f"[uni-co] {exc}", file=sys.stderr)
        return 2

    history: list[BaseMessage] = []

    if args.prompt:
        text = " ".join(args.prompt).strip()
        reply, _ = await _run_once(agent, history, text)
        print(reply)
        return 0

    print("Uni-Co Phase 1 — type 'exit' or Ctrl-D to quit.")
    while True:
        try:
            user = input("you > ").strip()
        except (EOFError, KeyboardInterrupt):
            print()
            return 0
        if not user:
            continue
        if user.lower() in {"exit", "quit", ":q"}:
            return 0
        try:
            reply, history = await _run_once(agent, history, user)
        except Exception as exc:  # surface Bedrock / tool errors to the user
            print(f"[uni-co] error: {exc}", file=sys.stderr)
            continue
        print(f"uni-co > {reply}\n")


def main(argv: list[str] | None = None) -> int:
    return asyncio.run(_amain(argv))


if __name__ == "__main__":
    raise SystemExit(main())
