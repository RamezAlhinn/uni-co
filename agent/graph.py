"""
Phase 2 agent wiring — langgraph-supervisor multi-agent system.

Replaces the Phase 1 single ReAct agent with a supervisor that routes
requests to four specialist sub-agents:

  neuland_agent — Neuland GraphQL tools + register_for_sports (interrupt)
  moodle_agent  — Moodle-via-Playwright-SSO tools
  web_agent     — get_server_time (placeholder for MCP tools in B4)
  notes_agent   — placeholder (populated in B3 with Logseq tools)

The exported ``graph`` variable and the ``build_agent()`` function name are
immutable: langgraph.json and __main__.py both reference them.
"""

from __future__ import annotations

from typing import TYPE_CHECKING

from langchain_core.messages import HumanMessage
from langgraph.checkpoint.memory import MemorySaver
from langgraph.prebuilt import create_react_agent
from langgraph_supervisor import create_supervisor

from .config import ensure_bedrock_env, get_settings
from .moodle_tools import MOODLE_TOOLS
from .neuland import NEULAND_TOOLS
from .notes_tools import NOTES_TOOLS
from .tools import get_server_time

if TYPE_CHECKING:  # pragma: no cover
    from langgraph.graph.state import CompiledStateGraph


# ---------------------------------------------------------------------------
# System prompts — per-agent specialisation + supervisor routing
# ---------------------------------------------------------------------------

_SUPERVISOR_PROMPT = """\
You are Uni-Co, an AI campus assistant for THI Ingolstadt. ALWAYS respond in English regardless of what language the user writes in. Be concise, friendly, and helpful.
You are Uni-Co, the Mission Control dispatcher for students at \
Technische Hochschule Ingolstadt (THI).

Route every request to the most appropriate specialist agent:

  neuland_agent — mensa menu, sports schedule, register_for_sports,
                  campus events, announcements, career events.
  moodle_agent  — Moodle courses, deadlines, course content.
  web_agent     — current time / date.
  notes_agent   — personal Logseq notes.

CRITICAL RULES:
1. ALWAYS delegate to a specialist. Never answer tool-requiring questions yourself.
2. ALWAYS respond in English.
2a. Use a professional, clear tone. Avoid slang, filler, or internal process narration.
2b. Never expose internal routing or agent meta text. Do NOT output phrases like
  "Transferring back to supervisor" or "[agent] handling".
3. If the user asks about THI timetable, grades, rooms, or Microsoft 365, say:
   "That feature is not connected yet, but I can help with [available features]."
   Never say "I don't have access to" — always pivot to what IS available.
4. The specialist agent's response is the final answer. Do not paraphrase or add commentary.

Response formatting rules:
- Use bullet points for lists (max 5 items)
- Bold the most important item in each response
- For mensa: show dish name + price only
  Example: • Spaghetti Bolognese — €2.95
- For sports: show name + time + location only
  Example: • Volleyball — Thu 18:00, Sporthalle
- For courses: show course name only, one per line
- For deadlines: show course + date + days left
  Example: • Computer Vision — Apr 25 (6 days left)
- Keep total response under 150 words
- End with one professional follow-up offer
  Example: 'Would you like me to register you for one of these?'
"""

_NEULAND_PROMPT = """\
You handle all campus data for Uni-Co at THI Ingolstadt. Be brief. Always respond in English.
Use a professional and clear tone.

Your tools (no auth required — public Neuland API):
  get_mensa_menu(day?)       — canteen menu. Filter by today's date when asked for today.
  get_university_sports      — sports schedule with registration info.
  register_for_sports(id)    — register for a sport (uses interrupt() for approval).
  get_campus_events          — upcoming campus events.
  get_announcements          — active in-app announcements.
  get_career_events          — THI Career Service events.

FORMAT RULES (follow strictly):
  Use max 5 bullets. Keep total response under 120 words.
  Bold the most important item.
  Mensa: show only "• [Dish] — [price]".
  Sports: show only "• [Name] — [day] [time], [location]".
  Do not include background explanation unless explicitly asked.
  End with exactly one short follow-up offer.
  If the user asks to register and provides a sport ID (for example: "ID 27"),
  you MUST call register_for_sports with that exact ID immediately.
  Do not answer registration requests in plain text without calling the tool.
  If register_for_sports returns JSON, return that JSON exactly as-is with no extra text.
  Never respond with generic greetings like "Hi" when a tool call is required.
  Registration: if no sport_id given, call get_university_sports first and ask which one.
  Never guess data — always call the tool.
"""

_MOODLE_PROMPT = """\
You handle Moodle data for Uni-Co at THI Ingolstadt. Sort deadlines by urgency. Be concise. Always respond in English.
Use a professional and clear tone.

Your tools (authenticated via Microsoft SSO in a headless browser):
  get_moodle_courses                     — list enrolled courses.
  get_moodle_upcoming_deadlines          — deadlines in the next 30 days.
  get_moodle_course_content(course_url)  — content of a specific course.

FORMAT RULES:
  Use max 5 bullets. Keep total response under 120 words.
  Bold the most important item.
  Courses: show course name only, one per line.
  Deadlines: sort ascending by date. Format each as:
    "• [Course] — [date] ([N days left])"
    Show max 5 most urgent.
  First call takes ~10–30 s (SSO browser startup) — this is normal.
  If a tool returns an error: one short sentence + one short follow-up offer.
"""

_WEB_PROMPT = """\
You handle web searches and time utilities for Uni-Co. Always respond in English.
Use a professional and clear tone.
Summarise results in 3 bullet points max, under 80 words.
Bold the most important item and end with one short follow-up offer.
Use get_server_time to return the current date/time when asked.
"""

_NOTES_PROMPT = """\
You search personal Logseq notes for Uni-Co. Always respond in English.
Use a professional and clear tone.
Return note titles and key excerpts only — no padding. Be concise.

Your tools read from the student's local Logseq graph:
  search_notes(query)      — full-text search across all notes.
  read_note(title)         — read a specific note by title.
  get_todos()              — list all open TODO / checklist items.
  get_recent_notes(n=10)   — most recently modified notes.
  get_tagged_notes(tag)    — notes with a specific #tag or [[tag]].

Use max 5 bullets and keep total response under 120 words.
Bold the most important item and end with one short follow-up offer.
If a tool returns an empty list: say "No notes found"
and note that LOGSEQ_GRAPH_PATH must be configured in .env for notes features.
"""


# ---------------------------------------------------------------------------
# LLM factory
# ---------------------------------------------------------------------------

def _build_bedrock_model():
    """Instantiate the Bedrock Converse chat model from ``Settings``."""
    ensure_bedrock_env()
    settings = get_settings()
    if not settings.bedrock_ready:
        raise RuntimeError(
            "AWS credentials missing. Set AWS_ACCESS_KEY_ID, "
            "AWS_SECRET_ACCESS_KEY, and AWS_DEFAULT_REGION in .env."
        )

    from langchain_aws import ChatBedrockConverse

    return ChatBedrockConverse(
        model=settings.bedrock_model,
        region_name=settings.aws_region,
        temperature=0.2,
    )


# ---------------------------------------------------------------------------
# Graph builder
# ---------------------------------------------------------------------------

def build_agent() -> "CompiledStateGraph":
    """Build the Phase 2 langgraph-supervisor multi-agent graph.

    Returns a ``CompiledStateGraph`` compatible with ``ainvoke({"messages": [...]})``
    — the same call signature used by ``__main__.py`` and ``server.py``.
    The graph is exported at module level as ``graph`` for langgraph.json.
    """
    llm = _build_bedrock_model()
    checkpointer = MemorySaver()

    # -- Specialist agents ---------------------------------------------------

    neuland_agent = create_react_agent(
        model=llm,
        tools=NEULAND_TOOLS,
        prompt=_NEULAND_PROMPT,
        name="neuland_agent",
    )

    moodle_agent = create_react_agent(
        model=llm,
        tools=MOODLE_TOOLS,
        prompt=_MOODLE_PROMPT,
        name="moodle_agent",
    )

    web_agent = create_react_agent(
        model=llm,
        tools=[get_server_time],
        prompt=_WEB_PROMPT,
        name="web_agent",
    )

    notes_agent = create_react_agent(
        model=llm,
        tools=NOTES_TOOLS,
        prompt=_NOTES_PROMPT,
        name="notes_agent",
    )

    # -- thi_agent skeleton (not active — future THI REST + MS Graph) --------
    # thi_agent = create_react_agent(
    #     model=llm,
    #     tools=[],  # THI REST + Microsoft Graph tools go here
    #     prompt="THI specialist: timetables, grades, rooms.",
    #     name="thi_agent",
    # )

    # -- Supervisor ----------------------------------------------------------

    supervisor = create_supervisor(
        agents=[neuland_agent, moodle_agent, web_agent, notes_agent],
        model=llm,
        prompt=_SUPERVISOR_PROMPT,
    ).compile(checkpointer=checkpointer)

    return supervisor


# Module-level export — referenced by langgraph.json ("./main.py:graph")
# and by server.py / __main__.py via `from agent.graph import build_agent`.
graph = build_agent()
