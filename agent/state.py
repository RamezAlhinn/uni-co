"""
Uni-Co shared agent state.

Mirrors the ``AgentState`` sketch in THI_CoPilot_Feasibility_Report.md
(Section 6 — "LangGraph State (carries across all phases)"). Phase 0 only
needs this defined and importable; Phases 1+ will actually populate and
checkpoint it. Microsoft Graph fields are intentionally omitted — Graph is
blocked for THI ``@thi.de`` accounts (see §4.3 / §3 matrix).
"""

from __future__ import annotations

from typing import Annotated, Any, TypedDict

from langchain_core.messages import AnyMessage
from langgraph.graph.message import add_messages


class AgentState(TypedDict, total=False):
    """Cross-phase conversation + auth state for the Uni-Co supervisor."""

    # --- Conversation -------------------------------------------------------
    messages: Annotated[list[AnyMessage], add_messages]
    working_memory: dict[str, Any]

    # --- THI REST session (hiplan.thi.de) ----------------------------------
    # Populated in Phase 1 once the Neuland X-API-KEY is available.
    thi_session: str | None
    thi_session_created: float  # epoch seconds; renew after 3h
    thi_username: str | None
    is_student: bool

    # --- Moodle via Playwright SSO (§4.2) ----------------------------------
    moodle_playwright_cookies: dict[str, Any] | None

    # --- User profile / multi-tenant (Phase 3+) ----------------------------
    user_preferences: dict[str, Any]
    university: str  # "THI" | "TUM" | "LMU" | ...

    # --- Phase 2: HiTL interrupt + Logseq ---------------------------------
    active_interrupt: dict[str, Any] | None  # current HiTL interrupt payload
    logseq_graph_path: str | None            # from LOGSEQ_GRAPH_PATH env at runtime


def empty_state() -> AgentState:
    """Return a fresh, empty ``AgentState`` seed for a new session."""
    return AgentState(
        messages=[],
        working_memory={},
        thi_session=None,
        thi_session_created=0.0,
        thi_username=None,
        is_student=False,
        moodle_playwright_cookies=None,
        user_preferences={},
        university="THI",
        active_interrupt=None,
        logseq_graph_path=None,
    )
