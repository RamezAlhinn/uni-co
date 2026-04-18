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

# Specialist agent names used for routing-log detection.
_SPECIALIST_AGENTS = {"neuland_agent", "moodle_agent", "web_agent", "notes_agent"}


def _is_substantive_ai_text(content: object) -> str | None:
    """Return the text if *content* is a substantive assistant reply, else None.

    Filters out:
    - Empty strings / empty lists
    - Serialised JSON tool-use blocks: '[{"type": "tool_use", ...}]'
    - Serialised empty lists: '[]'
    - LangGraph-supervisor handoff messages: "Transferring back to supervisor"
    """
    if not content:
        return None

    if isinstance(content, str):
        text = content.strip()
        # Reject empty, JSON-encoded tool_use lists, and supervisor handoffs.
        if (
            not text
            or text == "[]"
            or text.startswith('[{"type": "tool_use"')
            or text.startswith("[{'type': 'tool_use'")
            or "Transferring back to supervisor" in text
        ):
            return None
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

    return None


def _format_reply(messages: Iterable[BaseMessage]) -> str:
    """Return the last substantive assistant text from an agent response.

    In the Phase 2 supervisor graph the final AIMessage from the supervisor
    is often an empty list (content=[]) serialised as '[]', and intermediate
    specialist messages include a "Transferring back to supervisor" handoff.
    We skip all of those and return the last real reply.
    """
    for msg in reversed(list(messages)):
        if not isinstance(msg, AIMessage):
            continue
        text = _is_substantive_ai_text(msg.content)
        if text:
            return text
    return "(no assistant reply)"


def _log_routing(messages: list[BaseMessage], user_text: str) -> None:
    """Print which specialist agent handled the request (stderr, for demo/debug)."""
    for msg in messages:
        agent_name = getattr(msg, "name", None)
        if agent_name in _SPECIALIST_AGENTS:
            print(f"[{agent_name}] handling: {user_text[:60]}", file=sys.stderr)
            return


async def _run_once(
    agent, history: list[BaseMessage], user_text: str
) -> tuple[str, list[BaseMessage]]:
    """Invoke the agent with an appended user turn; return (reply, new_history).

    Uses ``ainvoke`` so async tools (Neuland httpx, Moodle Playwright) run
    correctly. The ``thread_id`` config key is required by the Phase 2
    supervisor's InMemorySaver checkpointer.

    When a tool calls ``interrupt()``, LangGraph pauses the graph and returns
    ``{"__interrupt__": [...]}`` in the result. We surface the interrupt
    payload as a human-readable message so the CLI user sees the draft email.
    """
    history = [*history, HumanMessage(content=user_text)]
    config = {"configurable": {"thread_id": "cli-session"}}
    result = await agent.ainvoke({"messages": history}, config=config)

    # Handle LangGraph interrupt() — graph paused waiting for HiTL resume.
    interrupts = result.get("__interrupt__", [])
    if interrupts:
        intr = interrupts[0]
        payload = getattr(intr, "value", {})
        action = payload.get("action", "")
        if action == "confirm_email":
            lines = [
                f"\n[INTERRUPT] register_for_sports paused for user approval",
                f"Sport:     {payload.get('sport_title')}",
                f"When:      {payload.get('weekday')} {payload.get('startTime')}–{payload.get('endTime')}",
                f"Location:  {payload.get('location')}",
                f"To:        {payload.get('to')}",
                f"Subject:   {payload.get('subject')}",
                f"",
                f"--- Draft email ---",
                payload.get("draft", ""),
                f"---",
                f"",
                f"[CLI] Approve? (yes/no): ",
            ]
            reply = "\n".join(lines)
        elif action == "open_url":
            reply = (
                f"\n[INTERRUPT] Open registration URL for {payload.get('sport_title')}:\n"
                f"  {payload.get('url')}\n"
            )
        else:
            reply = f"\n[INTERRUPT] Agent paused: {payload}"
        new_messages = list(result.get("messages", history))
        return reply, new_messages

    new_messages = result.get("messages", history)
    _log_routing(list(new_messages), user_text)
    return _format_reply(new_messages), list(new_messages)


async def _amain(argv: list[str] | None) -> int:
    parser = argparse.ArgumentParser(
        prog="python -m agent",
        description="Uni-Co Phase 2 CLI — supervisor multi-agent system.",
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

    print("Uni-Co Phase 2 — type 'exit' or Ctrl-D to quit.")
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

