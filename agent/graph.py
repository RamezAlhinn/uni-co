"""
Phase 1 agent wiring.

Builds a single Bedrock-backed ReAct agent (Claude Sonnet via the Converse
API) with the live Phase 1 tool surface: Neuland GraphQL (public) plus
Moodle-via-Playwright-SSO. Uses ``langgraph.prebuilt.create_react_agent`` —
the same harness the Phase 2 supervisor wraps around each specialist
agent (see THI_CoPilot_Feasibility_Report.md ~1341). When
``deepagents>=0.5.3`` is installed (Python >= 3.11,
``pip install -e .[deep]``) the richer ``create_deep_agent`` harness is
used instead, with filesystem and subagent tooling.
"""

from __future__ import annotations

from functools import lru_cache
from typing import TYPE_CHECKING

from .config import ensure_bedrock_env, get_settings
from .tools import DEFAULT_TOOLS

if TYPE_CHECKING:  # pragma: no cover
    from langgraph.graph.state import CompiledStateGraph


SYSTEM_PROMPT = """\
You are Uni-Co, an autonomous study assistant for students at \
Technische Hochschule Ingolstadt (THI).

You have these live tools:

- `get_server_time`: current UTC time.
- Neuland (public, no auth):
    - `get_mensa_menu(day?)`   — THI Ingolstadt canteen menu.
    - `get_university_sports`  — university sports schedule with registration info.
    - `get_campus_events`      — upcoming Neuland campus events.
    - `get_announcements`      — active in-app announcements.
    - `get_career_events`      — THI Career Service events.
- Moodle (authenticated via Microsoft SSO in a headless browser):
    - `get_moodle_courses`
    - `get_moodle_upcoming_deadlines`
    - `get_moodle_course_content(course_url)`
- Sports registration (write action — always requires user approval):
    - `draft_sports_registration_email(...)` — drafts email, does NOT send.
    - `confirm_sports_email(to, from_address, subject, body, sport_title)`
      — shows draft to user and waits for approval. ALWAYS call this next.
    - `send_sports_registration_email(to, from_address, subject, body)`
      — sends ONLY when user responded approved=true.

Rules:
1. When the user asks for live university data (mensa, sports, events,
   Moodle courses, deadlines), CALL THE RELEVANT TOOL. Never guess.
2. The THI REST endpoints (timetable, grades, exams, rooms, parking,
   lecturers) and Microsoft Graph (Outlook/Teams) are NOT connected in
   this build — say so clearly when asked.
3. Moodle tools spin up a headless browser and perform SSO; the first
   call per session may take ~10 seconds. If a Moodle tool returns an
   `error` field, explain it in plain language and suggest next steps.
4. For sports registration: the exact sequence is
   draft_sports_registration_email → confirm_sports_email → (wait for
   user) → send_sports_registration_email (only if approved=true).
   NEVER skip confirm_sports_email. NEVER send if approved=false.
5. Prefer English unless the user writes in German.
6. Answer concisely. Use short bullet lists for multi-item results.\
"""


def _build_bedrock_model():
    """Instantiate the Bedrock Converse chat model from ``Settings``."""
    ensure_bedrock_env()
    settings = get_settings()
    if not settings.bedrock_ready:
        raise RuntimeError(
            "AWS credentials missing. Set AWS_ACCESS_KEY_ID, "
            "AWS_SECRET_ACCESS_KEY, and AWS_DEFAULT_REGION in .env "
            "(see THI_CoPilot_Feasibility_Report.md §Phase 0 AWS Quickstart)."
        )

    from langchain_aws import ChatBedrockConverse

    return ChatBedrockConverse(
        model=settings.bedrock_model,
        region_name=settings.aws_region,
        temperature=0.2,
    )


@lru_cache(maxsize=1)
def build_agent() -> "CompiledStateGraph":
    """Build and cache the Phase 1 agent.

    Prefers ``deepagents.create_deep_agent`` when available (Python >= 3.11)
    for the richer planning-loop harness; falls back to
    ``langgraph.prebuilt.create_react_agent`` otherwise. Both return a
    ``CompiledStateGraph`` invoked with ``{"messages": [...]}``.
    """
    model = _build_bedrock_model()

    try:
        from deepagents import create_deep_agent
    except ImportError:
        from langgraph.prebuilt import create_react_agent

        return create_react_agent(
            model=model,
            tools=DEFAULT_TOOLS,
            prompt=SYSTEM_PROMPT,
            name="uni_co_phase1",
        )

    return create_deep_agent(
        model=model,
        tools=DEFAULT_TOOLS,
        system_prompt=SYSTEM_PROMPT,
        name="uni_co_phase1",
    )
