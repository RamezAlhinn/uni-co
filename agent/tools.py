"""
Tool registry for the Uni-Co agent.

Phase 0 had one placeholder tool. Phase 1 extends this with the live
Neuland GraphQL tools and Moodle-via-SSO tools; see
THI_CoPilot_Feasibility_Report.md §6 Phase 1. Aggregation lives here so
individual modules stay free of graph concerns.
"""

from __future__ import annotations

from datetime import datetime, timezone

from langchain_core.tools import tool

from .moodle_tools import MOODLE_TOOLS
from .neuland import NEULAND_TOOLS
from .notes_tools import NOTES_TOOLS
# NOTE: sports_registration.py (old 3-tool HiTL flow) is intentionally NOT imported.
# Phase 2 uses register_for_sports inside neuland.py with LangGraph interrupt().


@tool
def get_server_time() -> str:
    """Return the current UTC time in ISO-8601 format.

    Agent-side clock reference. The LLM doesn't know the current date;
    giving it a tool that returns it is cheaper than threading the date
    into every system prompt.
    """
    return datetime.now(timezone.utc).isoformat(timespec="seconds")


PHASE_0_TOOLS = [get_server_time]

PHASE_1_TOOLS = [
    *PHASE_0_TOOLS,
    *NEULAND_TOOLS,
    *MOODLE_TOOLS,
]

DEFAULT_TOOLS = [
    *PHASE_1_TOOLS,
    *NOTES_TOOLS,
]
