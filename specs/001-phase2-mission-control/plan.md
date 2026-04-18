# Implementation Plan: Uni-Co Phase 2 — Mission Control for Student Life

**Branch**: `001-phase2-mission-control` | **Date**: 2026-04-18 | **Spec**: [spec.md](./spec.md)  
**Input**: Feature specification from `/specs/001-phase2-mission-control/spec.md`

> **HACKATHON CONTEXT**: Sunday 10:00 AM deadline. 14.5 hours remain as of Saturday 19:21.
> All tasks marked **[CRITICAL]** block the demo and must complete first.
> **[BONUS]** tasks add polish — zero bonus work starts until all critical tasks are
> verified working end-to-end.

## Summary

Replace the single Phase 1 ReAct agent with a `langgraph-supervisor` multi-agent system
(5 specialist agents), implement `register_for_sports` with `LangGraph interrupt()` for
the live sports registration demo, add Logseq notes tools, and transform the frontend
from the CopilotKit template into the "Mission Control" split-panel UI with Three.js
3D campus scene and real-time tool call visualisation.

## Technical Context

**Language/Version**: Python 3.12 (backend), TypeScript / Node 20+ (frontend)  
**Primary Dependencies**: langgraph-supervisor, langchain-aws, playwright, fastapi (backend); Next.js 16, CopilotKit v1.56.2 / v2 API, three.js 0.128.0 (r128), @react-three/fiber v8.x (8.17.10), @react-three/drei v9.x (9.122.0), framer-motion v11, zustand v5 (frontend)  
**Storage**: InMemorySaver (demo), ~/.uni-co/moodle_state.json (Playwright session cache)  
**Testing**: `python -m agent "..."` smoke tests (backend); `npm run build` + manual visual check (frontend)  
**Target Platform**: macOS/Windows dev machine for demo; ECS Fargate for deployment  
**Project Type**: Full-stack agentic web application  
**Performance Goals**: ≥60fps Three.js scene on MacBook M1; <2s sports query response; <30s end-to-end registration flow  
**Constraints**: Graph ID `uni_co` immutable; EU Bedrock inference profiles only; all write actions via `interrupt()`; `del password` after SMTP send; no credential in LLM context  
**Scale/Scope**: Single-user hackathon demo; two-person team; 14.5 hours build time

---

## Constitution Check

*GATE: Must pass before implementation begins.*

- [x] **Invariant: graph ID `uni_co`** — plan preserves it; route.ts untouched ✅
- [x] **Write actions require `interrupt()`** — `register_for_sports` uses `interrupt()` ✅
- [x] **EU inference profiles** — all Bedrock calls use `eu.anthropic.*` ✅
- [x] **Credentials never in LLM context** — tools load from env at call time ✅
- [x] **SMTP password deleted after send** — `del password` in send path ✅
- [x] **uv for Python deps** — all install commands use `uv add` ✅
- [x] **CopilotKit route not modified** — `[[...slug]]/route.ts` is read-only ✅
- [x] **Five demo steps** — plan explicitly covers all 5 ✅
- [x] **Three.js version** — CONSTITUTION AMENDMENT NEEDED (see research.md R002):
  CopilotKit v1.56.2 has no Three.js dependency. Use `three@0.175.0`, fiber v9, drei v10.
  The Architecture Invariants table entry needs a PATCH update. ✅ (flagged)

---

## Project Structure

### Documentation (this feature)

```text
specs/001-phase2-mission-control/
├── plan.md              # This file
├── research.md          # Phase 0 output
├── data-model.md        # Phase 1 output
├── checklists/
│   └── requirements.md
└── tasks.md             # Next: /speckit.tasks
```

### Source Code — Backend

```text
agent/
├── graph.py             # MODIFY — replace with supervisor
├── notes_tools.py       # NEW — Logseq filesystem tools
├── neuland.py           # MODIFY — add register_for_sports
├── tools.py             # MODIFY — add NOTES_TOOLS, restructure
├── state.py             # MODIFY — add active_interrupt field
├── server.py            # VERIFY — SSE already emits tool events
└── .env.example         # MODIFY — add LOGSEQ_GRAPH_PATH, BRAVE_API_KEY, DEMO_MODE
```

### Source Code — Frontend

```text
frontend/src/
├── app/
│   ├── page.tsx                    # REPLACE — Mission Control layout
│   └── globals.css                 # MODIFY — JetBrains Mono, scrollbars, scanline
├── lib/
│   ├── agent-events.ts             # NEW — TOOL_TO_CARD map + types
│   └── scene-store.ts              # NEW — Zustand store
├── hooks/
│   └── use-tool-bridge.ts          # NEW — CopilotKit → scene store bridge
└── components/
    ├── header.tsx                  # NEW — status bar
    ├── chat-panel.tsx              # NEW — left 40% brain panel
    ├── tool-call-card.tsx          # NEW — inline tool call card
    ├── activity-feed.tsx           # NEW — bottom strip
    ├── registration-modal.tsx      # NEW — HiTL sports registration
    ├── onboarding.tsx              # NEW (BONUS) — credential setup
    └── campus-scene/
        ├── index.tsx               # NEW — Canvas wrapper
        ├── scene.tsx               # NEW — full scene composition
        ├── building.tsx            # NEW — THI building box cluster
        ├── data-card.tsx           # NEW — floating data card
        ├── particles.tsx           # NEW — instanced particle system
        ├── camera-rig.tsx          # NEW — OrbitControls + spring camera
        └── lights.tsx              # NEW — lighting rig
```

---

## SECTION 1 — Dependency Installation Plan

### Python Backend

Run all from repo root (not `frontend/`). Order matters.

```bash
# 1. Multi-agent supervisor (required for graph.py rewrite)
uv add "langgraph-supervisor>=0.0.31"
# WHY: create_supervisor() call in new graph.py

# 2. LangGraph (verify version is >=0.6.0 already)
uv add "langgraph>=0.6.0"
# WHY: interrupt() API requires >=0.4; supervisor requires >=0.6

# 3. MCP adapters (web_agent — install now, use later)
uv add "langchain-mcp-adapters>=0.2.0"
# WHY: web_agent uses MultiServerMCPClient to load MCP tools

# No other new Python packages needed for CRITICAL tasks.
# notes_tools.py uses only stdlib (pathlib, os, json).
# register_for_sports uses smtplib (stdlib).
```

### Frontend

Run all from `frontend/` directory. Order matters — install Three.js BEFORE fiber/drei.

```bash
cd frontend

# 1. Three.js core (install first — fiber peer-depends on it)
npm install three@0.128.0 @types/three
# WHY: 3D campus scene. r128 confirmed working with fiber v8 + React 19 via legacy-peer-deps.
# NOTE: Constitution §V pins these exact versions — do NOT upgrade three without matching fiber+drei.

# 2. React Three Fiber (renderer for Three.js in React)
npm install @react-three/fiber@8.17.10
# WHY: JSX bindings for Three.js. v8.x requires three r128; fiber v9 requires three>=r154 (incompatible).

# 3. Drei (Three.js helpers: RoundedBox, Text, OrbitControls)
npm install @react-three/drei@9.122.0
# WHY: RoundedBox for data cards, Text for labels, OrbitControls for camera.

# 4. React Spring Three (spring animations in Three.js scene)
npm install @react-spring/three@9.7.5
# WHY: Spring-animated card scale and camera position transitions.

# 5. Framer Motion (DOM animations: modal slide, message reveal, progress bar)
npm install framer-motion@11
# WHY: Chat message entrances, registration modal spring, progress bar.

# 6. Zustand (state bridge CopilotKit ↔ Three.js ↔ DOM)
npm install zustand@5
# WHY: Single source of truth for activeCard, toolHistory, interrupt payload.

# 7. Canvas Confetti (registration success effect)
npm install canvas-confetti @types/canvas-confetti
# WHY: Fires on sports registration approval (demo wow moment).

# 8. Fonts
npm install @fontsource/jetbrains-mono @fontsource/inter
# WHY: Design system requires JetBrains Mono (agent text) + Inter (UI).

# VERIFY: no three.js version conflict
npm ls three
# Should show: three@0.175.0 (only one version)
```

**Known conflict to check**: If any other dep has `three` as a peer,
run `npm ls three` after install. If multiple versions appear, add to `package.json`:
```json
"overrides": { "three": "0.175.0" }
```

---

## SECTION 2 — Backend Component Plan

### `agent/notes_tools.py` — NEW [CRITICAL] ~30min

**Purpose**: Logseq filesystem tools — 5 read-only tools searching `.md` files.

**Environment variables**: `LOGSEQ_GRAPH_PATH` (required)

**Functions**:

```python
# Module-level helper
def _graph_path() -> Path | None:
    """Return Path from LOGSEQ_GRAPH_PATH env, or None if unset/missing."""
    raw = os.environ.get("LOGSEQ_GRAPH_PATH", "")
    if not raw:
        return None
    p = Path(raw)
    return p if p.exists() else None

@tool
async def search_notes(query: str) -> str:
    """Search Logseq notes by content (case-insensitive). Returns top 10."""
    # _graph_path() → None → return "LOGSEQ_GRAPH_PATH not configured."
    # rglob("*.md"), query.lower() in content.lower()
    # Return JSON: list of {title, path, preview: content[:300]}

@tool
async def read_note(title: str) -> str:
    """Read a specific Logseq note by title. Returns full markdown."""
    # rglob(f"{title}.md") — first match
    # read_text(encoding="utf-8")
    # Not found → f"Note '{title}' not found."

@tool
async def get_todos() -> str:
    """Get all TODO items from all notes. Returns top 50."""
    # All .md files, lines containing "TODO" or "- [ ]"
    # Return JSON: list of {note, todo}

@tool
async def get_recent_notes(n: int = 10) -> str:
    """Get the N most recently modified notes."""
    # Sort .md files by mtime descending
    # Return JSON: list of {title, preview, modified_iso}

@tool
async def get_tagged_notes(tag: str) -> str:
    """Get notes containing a specific Logseq tag (#tag or [[tag]])."""
    # Search for f"#{tag}" and f"[[{tag}]]"
    # Return JSON: list of {title, path, preview}

NOTES_TOOLS = [search_notes, read_note, get_todos, get_recent_notes, get_tagged_notes]
```

**Done condition**: `python -c "from agent.notes_tools import NOTES_TOOLS; print(len(NOTES_TOOLS))"` prints `5`.

---

### `agent/neuland.py` — MODIFY [CRITICAL] ~45min

**Purpose**: Add `register_for_sports` tool. Keep all 5 existing tools unchanged.

**New function** (add at bottom, before `NEULAND_TOOLS` list):

```python
@tool
async def register_for_sports(sport_id: str) -> str:
    """
    Register the student for a university sports course.
    ALWAYS requires human approval before sending anything.
    
    Args:
        sport_id: The ID from universitySports query. Ask the user which
                  sport if unclear.
    """
    from langgraph.types import interrupt  # import inside to avoid circular

    # 1. Fetch all sports
    courses = await _gql(GET_SPORTS_QUERY)
    sports_list = courses.get("data", {}).get("universitySports", [])

    # 2. Find by id
    course = next((s for s in sports_list if s.get("id") == sport_id), None)
    if not course:
        names = [s.get("title", {}).get("de", "?") for s in sports_list[:10]]
        return f"Kurs ID '{sport_id}' nicht gefunden. Verfügbare Kurse: {names}"

    # 3. No registration needed
    if not course.get("requiresRegistration"):
        title = course.get("title", {}).get("de", "")
        return (
            f"Keine Anmeldung nötig — einfach erscheinen bei "
            f"{course.get('location', '?')} am {course.get('weekday', '?')} "
            f"um {course.get('startTime', '?')}."
        )

    # 4. Build interrupt payload
    title_de = course.get("title", {}).get("de", "Unbekannter Kurs")
    weekday = course.get("weekday", "")
    start_time = course.get("startTime", "")
    end_time = course.get("endTime", "") or ""
    location = course.get("location", "")
    email = course.get("eMail")       # CRITICAL: capital M in eMail
    link = course.get("invitationLink")

    if link:
        resume = interrupt({
            "action": "open_url",
            "sport_title": title_de,
            "weekday": weekday,
            "startTime": start_time,
            "endTime": end_time,
            "location": location,
            "url": link,
        })
        return f"Link zur Anmeldung: {link}" if resume else "Abgebrochen."

    if email:
        username = os.environ.get("THI_USERNAME", "student")
        sender = username if "@" in username else f"{username}@thi.de"
        draft = (
            f"Sehr geehrte/r Kursleiter/in,\n\n"
            f"ich würde mich gerne für den Kurs '{title_de}' anmelden\n"
            f"({weekday}, {start_time}–{end_time}, {location}).\n\n"
            f"Mit freundlichen Grüßen,\n{username}"
        )
        subject = f"Anmeldung {title_de}"

        resume = interrupt({
            "action": "confirm_email",
            "sport_title": title_de,
            "weekday": weekday,
            "startTime": start_time,
            "endTime": end_time,
            "location": location,
            "to": email,
            "subject": subject,
            "draft": draft,
        })

        if not resume or not resume.get("approved"):
            return "Anmeldung abgebrochen."

        # 5. Send email
        final_draft = resume.get("draft", draft)
        password = None
        try:
            _, password = thi_credentials()
            msg = MIMEText(final_draft, "plain", "utf-8")
            msg["From"] = sender
            msg["To"] = email
            msg["Subject"] = subject

            # Demo mode bypass (constitution-compliant)
            if os.environ.get("DEMO_MODE") == "1":
                return f"✓ [DEMO] Anmeldung simuliert an {email}"

            with smtplib.SMTP(SMTP_HOST, SMTP_PORT) as s:
                s.ehlo()
                s.starttls()
                s.login(sender, password)
                s.sendmail(sender, email, msg.as_string())
            return f"✓ Anmeldung gesendet an {email}"
        except smtplib.SMTPAuthenticationError:
            return "✗ SMTP Authentifizierung fehlgeschlagen. Prüfe THI_PASSWORD in .env."
        except Exception as exc:
            return f"✗ Fehler beim Senden: {exc}"
        finally:
            if password is not None:
                del password  # constitution requirement

    return "Keine Registrierungsmethode gefunden. Besuche thi.de/en/service/sports/ direkt."
```

**Import additions** at top of `neuland.py`:
```python
import os
import smtplib
from email.mime.text import MIMEText
from .credentials import CredentialError, thi_credentials
```

Update `NEULAND_TOOLS` list to include `register_for_sports`.

**Done condition**: `DEMO_MODE=1 python -m agent "Melde mich für Kurs X an"` returns `[DEMO]` response.

---

### `agent/tools.py` — MODIFY [CRITICAL] ~15min

**Purpose**: Add `NOTES_TOOLS`, restructure for Phase 2 supervisor.

Changes:
- Add `from .notes_tools import NOTES_TOOLS` import
- Remove `SPORTS_REGISTRATION_TOOLS` import (old 3-tool HiTL pattern is replaced
  by `register_for_sports` in `neuland.py`)
- Ensure `NEULAND_TOOLS` (from neuland.py) includes `register_for_sports`
- Export `DEFAULT_TOOLS` combining all tool groups

**Done condition**: `python -c "from agent.tools import DEFAULT_TOOLS; print(len(DEFAULT_TOOLS))"` shows ≥14 tools.

---

### `agent/graph.py` — MODIFY [CRITICAL] ~60min

**Purpose**: Replace single ReAct agent with langgraph-supervisor multi-agent system.
Export as `graph` variable. Graph ID remains `uni_co` (set in `langgraph.json`).

**Complete rewrite**:

```python
"""
Phase 2 supervisor graph.

Replaces the Phase 1 single ReAct agent with a langgraph-supervisor
multi-agent system. Five specialist agents created, each with their
own tool surface. The supervisor routes based on intent.

Graph ID: uni_co (immutable — set in frontend/agent/langgraph.json)
"""
from __future__ import annotations
from functools import lru_cache
from typing import TYPE_CHECKING

from langgraph.checkpoint.memory import InMemorySaver
from langgraph.prebuilt import create_react_agent
from langgraph_supervisor import create_supervisor

from .config import ensure_bedrock_env, get_settings
from .moodle_tools import MOODLE_TOOLS
from .neuland import NEULAND_TOOLS
from .notes_tools import NOTES_TOOLS
from .tools import get_server_time

if TYPE_CHECKING:
    from langgraph.graph.state import CompiledStateGraph

SUPERVISOR_PROMPT = """\
You are Uni-Co, the autonomous campus assistant for students at
Technische Hochschule Ingolstadt (THI).

Route requests to the right specialist agent:
- neuland_agent: mensa menu, sports schedule, sports registration,
  campus events, announcements, career events
- moodle_agent: enrolled courses, assignment deadlines, course content
- notes_agent: personal notes, todos, lecture summaries, knowledge base
- web_agent: web search, external URLs, Wikipedia, arXiv papers
- thi_agent: timetable, grades, exams, free rooms, lecturers, parking
  (only available when THI_API_KEY is set)

Rules:
1. Always call the relevant specialist. Never guess data from memory.
2. For write actions (register for sports), use interrupt() — it is built in.
3. Respond in the same language the student uses.
4. For cross-source questions, call multiple specialists in sequence.
5. If thi_agent tools are unavailable, say so and offer Moodle alternatives.\
"""

NEULAND_PROMPT = (
    "You handle THI campus data: mensa, sports, events. "
    "For registration, always use register_for_sports and wait for human approval."
)
MOODLE_PROMPT = "You handle the student's Moodle data: courses, deadlines, content."
NOTES_PROMPT = "You handle the student's personal Logseq notes vault."
WEB_PROMPT = "You handle external web queries. Use get_server_time for current time."


def _build_model():
    ensure_bedrock_env()
    settings = get_settings()
    if not settings.bedrock_ready:
        raise RuntimeError("AWS credentials missing — set AWS_ACCESS_KEY_ID etc.")
    from langchain_aws import ChatBedrockConverse
    return ChatBedrockConverse(
        model=settings.bedrock_model,
        region_name=settings.aws_region,
        temperature=0.2,
    )


@lru_cache(maxsize=1)
def build_agent() -> "CompiledStateGraph":
    """Build and cache the Phase 2 supervisor graph."""
    model = _build_model()

    neuland_agent = create_react_agent(
        model=model, tools=NEULAND_TOOLS,
        name="neuland_agent", prompt=NEULAND_PROMPT,
    )
    moodle_agent = create_react_agent(
        model=model, tools=MOODLE_TOOLS,
        name="moodle_agent", prompt=MOODLE_PROMPT,
    )
    notes_agent = create_react_agent(
        model=model, tools=NOTES_TOOLS,
        name="notes_agent", prompt=NOTES_PROMPT,
    )
    web_agent = create_react_agent(
        model=model, tools=[get_server_time],
        name="web_agent", prompt=WEB_PROMPT,
    )

    import os
    thi_tools = []
    if os.environ.get("THI_API_KEY"):
        try:
            from .thi_rest import THI_TOOLS
            thi_tools = THI_TOOLS
        except ImportError:
            pass
    thi_agent = create_react_agent(
        model=model,
        tools=thi_tools if thi_tools else [get_server_time],
        name="thi_agent",
        prompt="You handle THI REST API data. If tools are unavailable, say THI_API_KEY is not configured.",
    )

    supervisor = create_supervisor(
        agents=[neuland_agent, moodle_agent, notes_agent, web_agent, thi_agent],
        model=model,
        prompt=SUPERVISOR_PROMPT,
    )

    checkpointer = InMemorySaver()
    return supervisor.compile(checkpointer=checkpointer)


# Exported for LangGraph CLI (langgraph.json references this)
graph = build_agent()
```

**Done condition**: `python -c "from agent.graph import graph; print(type(graph).__name__)"` prints a compiled state graph type without error.

---

### `agent/state.py` — MODIFY [CRITICAL] ~10min

Add to `AgentState`:
```python
# Phase 2:
active_interrupt: dict[str, Any] | None  # current HiTL interrupt payload
logseq_graph_path: str | None            # from LOGSEQ_GRAPH_PATH env
```

Add to `empty_state()`:
```python
active_interrupt=None,
logseq_graph_path=os.environ.get("LOGSEQ_GRAPH_PATH"),
```

**Done condition**: `python -c "from agent.state import empty_state; s = empty_state(); print('active_interrupt' in s)"` prints `True`.

---

### `agent/server.py` — VERIFY [CRITICAL] ~15min

No changes needed. The primary CopilotKit integration runs through the LangGraph CLI
at port 8123, not through the FastAPI server at port 8000. Verify it still starts:
```bash
uvicorn agent.server:app --host 127.0.0.1 --port 8000
```

---

### `.env.example` — MODIFY [CRITICAL] ~5min

Add:
```bash
# Logseq personal knowledge base (required for notes_agent)
LOGSEQ_GRAPH_PATH=/Users/your-name/logseq/pages

# Demo mode: set to 1 to skip SMTP send (still shows full interrupt flow)
DEMO_MODE=0

# Brave Search MCP (optional, free tier)
BRAVE_API_KEY=

# LangSmith observability (optional)
LANGSMITH_API_KEY=
LANGCHAIN_PROJECT=uni-co
```

---

## SECTION 3 — Frontend Component Plan

### `frontend/src/lib/agent-events.ts` — NEW [CRITICAL] ~20min

**Purpose**: Type definitions and TOOL_TO_CARD mapping.

```typescript
export type SceneCard =
  "mensa" | "sports" | "moodle" | "events" | "notes" | "thi" | null

export type ToolHistoryEntry = {
  id: string
  tool: string
  duration_ms: number
  status: "success" | "error"
  timestamp: Date
  input: unknown
  output: unknown
}

export type RegistrationPayload = {
  action: "confirm_email" | "open_url"
  sport_title: string
  weekday: string
  startTime: string
  endTime: string
  location: string
  // confirm_email fields:
  to?: string
  subject?: string
  draft?: string
  // open_url fields:
  url?: string
}

export const TOOL_TO_CARD: Record<string, SceneCard> = {
  get_mensa_menu: "mensa",
  get_university_sports: "sports",
  get_campus_events: "events",
  get_announcements: "events",
  get_career_events: "events",
  register_for_sports: "sports",
  get_moodle_courses: "moodle",
  get_moodle_upcoming_deadlines: "moodle",
  get_moodle_course_content: "moodle",
  search_notes: "notes",
  read_note: "notes",
  get_todos: "notes",
  get_recent_notes: "notes",
  get_tagged_notes: "notes",
  get_personal_data: "thi",
  get_timetable: "thi",
  get_exams: "thi",
  get_grades: "thi",
}

export const TOOL_ICONS: Record<string, string> = {
  get_mensa_menu: "🍽",
  get_university_sports: "⚽",
  get_campus_events: "📅",
  get_announcements: "📢",
  get_career_events: "💼",
  register_for_sports: "🏃",
  get_moodle_courses: "📚",
  get_moodle_upcoming_deadlines: "⏰",
  get_moodle_course_content: "📖",
  search_notes: "🧠",
  read_note: "📝",
  get_todos: "✅",
  get_recent_notes: "🕐",
  get_tagged_notes: "🏷",
  get_server_time: "⏱",
}
```

---

### `frontend/src/lib/scene-store.ts` — NEW [CRITICAL] ~20min

**Purpose**: Zustand store — single source of truth for the entire Mission Control UI.

```typescript
"use client"
import { create } from "zustand"
import type { SceneCard, ToolHistoryEntry } from "./agent-events"

interface SceneStore {
  activeCard: SceneCard
  registeredCard: SceneCard | null  // permanently lit post-registration
  isThinking: boolean
  lastToolTime: Record<string, Date>
  toolHistory: ToolHistoryEntry[]

  setActiveCard: (card: SceneCard) => void
  setRegisteredCard: (card: SceneCard) => void
  setThinking: (v: boolean) => void
  setLastToolTime: (tool: string, time: Date) => void
  addToolHistory: (entry: ToolHistoryEntry) => void
}

export const useSceneStore = create<SceneStore>((set) => ({
  activeCard: null,
  registeredCard: null,
  isThinking: false,
  lastToolTime: {},
  toolHistory: [],

  setActiveCard: (card) => set({ activeCard: card }),
  setRegisteredCard: (card) => set({ registeredCard: card }),
  setThinking: (v) => set({ isThinking: v }),
  setLastToolTime: (tool, time) =>
    set((s) => ({ lastToolTime: { ...s.lastToolTime, [tool]: time } })),
  addToolHistory: (entry) =>
    set((s) => ({ toolHistory: [entry, ...s.toolHistory].slice(0, 100) })),
}))
```

---

### `frontend/src/app/page.tsx` — REPLACE [CRITICAL] ~20min

**Purpose**: Replace ExampleLayout with Mission Control split-panel.

```tsx
"use client"
import dynamic from "next/dynamic"
import { ChatPanel } from "@/components/chat-panel"
import { Header } from "@/components/header"
import { ActivityFeed } from "@/components/activity-feed"
import { RegistrationModal } from "@/components/registration-modal"

// Lazy load Three.js — avoids SSR issues
const CampusScene = dynamic(
  () => import("@/components/campus-scene").then(m => m.CampusScene),
  { ssr: false, loading: () => <div style={{ background: "#0A0A0A", flex: 1 }} /> }
)

export default function HomePage() {
  return (
    <div style={{
      display: "flex", flexDirection: "column",
      height: "100vh", overflow: "hidden",
      background: "#0A0A0A", minWidth: 1280,
    }}>
      <Header />
      <div style={{
        display: "flex", flex: 1, overflow: "hidden",
        marginTop: 48, marginBottom: 52,
      }}>
        <div style={{ width: "40%", borderRight: "1px solid rgba(255,255,255,0.06)" }}>
          <ChatPanel />
        </div>
        <div style={{ flex: 1 }}>
          <CampusScene />
        </div>
      </div>
      <ActivityFeed />
      <RegistrationModal />
    </div>
  )
}
```

**Done condition**: Page renders without error. Split layout visible at localhost:3000.

---

### `frontend/src/components/registration-modal.tsx` — NEW [CRITICAL] ~60min

**Purpose**: HiTL sports registration modal. Most complex and most critical component.

**Key integration**:
```tsx
"use client"
import { useInterrupt } from "@copilotkit/react-core/v2"
import { AnimatePresence, motion } from "framer-motion"
import confetti from "canvas-confetti"
import { useState } from "react"
import { useSceneStore } from "@/lib/scene-store"
import type { RegistrationPayload } from "@/lib/agent-events"

export function RegistrationModal() {
  const setRegisteredCard = useSceneStore(s => s.setRegisteredCard)

  // useInterrupt captures the on_interrupt event from LangGraph interrupt()
  // renderInChat: false → we control placement (full-screen modal)
  const element = useInterrupt<{ approved: boolean; draft?: string }>({
    renderInChat: false,
    render: ({ event, resolve }) => {
      const payload = event.value as RegistrationPayload
      return (
        <RegistrationModalContent
          payload={payload}
          onApprove={(draft) => {
            confetti({ particleCount: 120, spread: 70,
              colors: ["#AAFF00", "#ffffff", "#00ff88"], origin: { y: 0.7 } })
            setRegisteredCard("sports")
            resolve({ approved: true, draft })
          }}
          onCancel={() => resolve({ approved: false })}
        />
      )
    },
  })

  return <>{element}</>
}
```

**Full modal content** includes:
- Backdrop: `position: fixed, inset: 0, zIndex: 100, backdrop-filter: blur(16px)`
- Spring animation: `motion.div` slides up from y: "100%"
- Sport details (weekday, time, location) in lime
- Editable textarea for the email draft
- "Senden ✓" button (lime → `resolve({ approved: true, draft })`)
- "Abbrechen" button (red border → `resolve({ approved: false })`)

**Done condition**: With `DEMO_MODE=1`, sports registration request triggers modal.
Click "Senden ✓" → confetti fires → sports card in scene permanently lime.

---

### `frontend/src/components/chat-panel.tsx` — NEW [CRITICAL] ~60min

**Purpose**: Left 40% — streaming chat with inline tool cards, typewriter effect,
prompt suggestions, and scene store integration.

**Key hook usage**:
```tsx
import { useCopilotChat } from "@copilotkit/react-core/v2"
// Returns: { visibleMessages, appendMessage, isLoading }
// visibleMessages contains: UserMessage, AssistantMessage (with toolCalls[])
// Use useEffect on visibleMessages to bridge tool calls → scene store
```

**Tool bridge logic** (inline in useEffect):
```typescript
useEffect(() => {
  for (const msg of visibleMessages) {
    if (msg.role !== "assistant") continue
    for (const tc of (msg as any).toolCalls ?? []) {
      const tool = tc.name
      const card = TOOL_TO_CARD[tool] ?? null
      if (!tc.result && !toolStartTimes.current[tc.id]) {
        // Tool just started
        toolStartTimes.current[tc.id] = { name: tool, startMs: Date.now() }
        store.setActiveCard(card)
        store.setThinking(true)
      } else if (tc.result && toolStartTimes.current[tc.id]) {
        // Tool just completed
        const { startMs, name } = toolStartTimes.current[tc.id]
        const duration_ms = Date.now() - startMs
        delete toolStartTimes.current[tc.id]
        store.addToolHistory({
          id: tc.id, tool: name, duration_ms,
          status: "success", timestamp: new Date(),
          input: tc.args, output: tc.result,
        })
        store.setLastToolTime(name, new Date())
        store.setThinking(false)
        setTimeout(() => store.setActiveCard(null), 2000)
      }
    }
  }
}, [visibleMessages])
```

**Sub-components**:
- `SuggestionsGrid`: 4 prompt pills, hidden when messages exist
- `UserMessage`: right-aligned glass bubble
- `AgentMessage`: JetBrains Mono with typewriter (8ms/char interval)
- `ToolCallCard`: inline card per tool call (import from `./tool-call-card.tsx`)
- `InputArea`: auto-expanding textarea + Enter submit

**Done condition**: Chat renders, tool cards appear inline during tool calls, scene card activates.

---

### `frontend/src/components/campus-scene/` — NEW [CRITICAL] ~90min total

#### `lights.tsx` — 15min
```tsx
export function Lights() {
  return (
    <>
      <ambientLight intensity={0.35} />
      <pointLight position={[0, 8, 0]} color="#AAFF00" intensity={1.4} castShadow />
      <pointLight position={[-5, 3, 5]} color="#ffffff" intensity={0.3} />
      <hemisphereLight args={["#0A0A2E", "#000000", 0.5]} />
    </>
  )
}
```

#### `building.tsx` — 20min
Four `<Box>` (from drei) components for THI building cluster.
Material: `color="#1A1A2E" emissive="#0F3460" emissiveIntensity={0.15}`

#### `particles.tsx` — 25min
**Performance-critical: uses InstancedMesh. ALL matrix objects pre-allocated in `useMemo`. NEVER `new THREE.Matrix4()` inside `useFrame`.**

```tsx
const PARTICLE_COUNT = 200
// positions: Float32Array in useMemo
// matrix: new THREE.Matrix4() in useMemo
// useFrame: drift particles up, wrap at y=5, setMatrixAt, instanceMatrix.needsUpdate=true
```

#### `data-card.tsx` — 30min
One card per CARD_DEFINITION. Uses:
- `useSpring` from `@react-spring/three` for scale on activeCard
- `useFrame` for emissive pulse and float animation
- `RoundedBox` + `Text` from drei
- `pointLight` inside group when card is active
- `useSceneStore` for `activeCard`, `registeredCard`, `lastToolTime`

CARD_DEFINITIONS (from data-model.md):
| name | label | position | color |
|---|---|---|---|
| mensa | Mensa | [-6, 2.5, 3] | #AAFF00 |
| sports | Sports | [6, 2.5, 3] | #AAFF00 |
| moodle | Moodle | [0, 2.5, -5] | #AAFF00 |
| events | Events | [-5, 2.5, -3] | #AAFF00 |
| notes | Notes | [0, 4, 2] | #8B5CF6 |
| thi | THI API | [5, 2.5, -3] | #FF4444 (always pulsing, locked) |

#### `camera-rig.tsx` — 15min
- `OrbitControls`: `autoRotate={!isThinking && !activeCard}`, speed 0.4
- `useFrame`: lerp camera position toward preset for `activeCard`
- Presets: `{ mensa: [-7,4,6], sports: [7,4,6], moodle: [0,6,-5], ... }`

#### `scene.tsx` + `index.tsx` — 10min
`scene.tsx`: compose Lights + Building + DataCards + Particles + CameraRig  
`index.tsx`: `<Canvas>` wrapper with `dynamic` import (ssr: false), shadows, fov=42

**Done condition**: Three.js scene renders. Mensa card pulses when `activeCard="mensa"`.

---

### `frontend/src/components/header.tsx` — NEW [CRITICAL] ~20min

Status bar: Uni-Co logo + animated thinking dot + service status pills.
- Thinking dot: `framer-motion` scale pulse animation when `isThinking`
- Status pills: Neuland (lime), Moodle (lime), Logseq (purple), THI API (amber ⏳)
- Last tool timestamp (right aligned)

---

### `frontend/src/components/tool-call-card.tsx` — NEW [CRITICAL] ~20min

Inline tool call visualization in the chat panel.
- Left lime border (`3px solid #AAFF00`)
- Tool icon + name
- "running..." (pulsing) → "✓ {duration}ms" on completion
- Collapsed output with "OUTPUT ▸ (expand)" toggle

---

### `frontend/src/components/activity-feed.tsx` — NEW [CRITICAL] ~25min

Bottom strip (52px fixed). One pill per tool call from `toolHistory`.
- `AnimatePresence` for entrance animation
- Each pill: status dot (lime/red) + tool name + duration_ms
- Click → drawer slides up (300px) with full JSON output
- Click drawer to close

---

### `frontend/src/app/globals.css` — MODIFY [CRITICAL] ~15min

Add at top:
```css
@import "@fontsource/jetbrains-mono/400.css";
@import "@fontsource/jetbrains-mono/700.css";
@import "@fontsource/inter/400.css";
@import "@fontsource/inter/700.css";

* { box-sizing: border-box; }
body { margin: 0; background: #0A0A0A; overflow: hidden; }

.chat-scroll::-webkit-scrollbar { width: 4px; }
.chat-scroll::-webkit-scrollbar-thumb { background: rgba(170,255,0,0.2); border-radius: 2px; }

.scanline::after {
  content: "";
  position: absolute; inset: 0; pointer-events: none;
  background: repeating-linear-gradient(
    0deg, transparent, transparent 2px,
    rgba(0,0,0,0.03) 2px, rgba(0,0,0,0.03) 4px
  );
}
```

---

## SECTION 4 — Integration Plan: Demo Step Data Flows

### DEMO STEP 1: Mensa Query

```
User: "Was gibt es heute in der Mensa?"
  → CopilotKit → LangGraph at localhost:8123 (graph ID: uni_co)
  → supervisor routes to neuland_agent
  → neuland_agent calls get_mensa_menu()
  → CopilotKit message stream: AssistantMessage.toolCalls[get_mensa_menu]
  → chat-panel.tsx useEffect on visibleMessages:
      detects new toolCall without result
      store.setActiveCard("mensa"), store.setThinking(true)
      toolStartTimes.current[tc.id] = { name, startMs: Date.now() }
  → Three.js: mensa card scales 1.08×, glows lime, point light activates
  → Tool completes → result appears in toolCall
  → useEffect detects result:
      duration_ms = Date.now() - startMs
      store.addToolHistory({ id, tool, duration_ms, status: "success", ... })
      store.setThinking(false)
      setTimeout(2000, () => store.setActiveCard(null))
  → Mensa card glow fades after 2s
  → Agent message streams with typewriter effect
  → Activity feed shows mensa pill
```

### DEMO STEP 4: Sports Registration (MOST CRITICAL)

```
User: "Melde mich für Volleyball am Donnerstag an"
  → supervisor → neuland_agent
  → get_university_sports() → finds volleyball → register_for_sports("...")
  → register_for_sports():
      calls interrupt({
        action: "confirm_email",
        sport_title: "Volleyball ...",
        weekday: "Donnerstag",
        startTime: "...", endTime: "...", location: "...",
        to: "sports@thi.de",
        subject: "Anmeldung Volleyball ...",
        draft: "Sehr geehrte/r ..."
      })
  → LangGraph suspends graph execution
  → CopilotKit emits on_interrupt event via LangGraph protocol
  → useInterrupt hook in registration-modal.tsx captures event.value
  → RegistrationModalContent renders (slides up from y:100%)
  → User optionally edits draft
  → User clicks "Senden ✓"
  → confetti fires (canvas-confetti)
  → store.setRegisteredCard("sports") — sports card permanently lime
  → resolve({ approved: true, draft: editedDraft })
  → CopilotKit sends resume to LangGraph
  → LangGraph resumes: DEMO_MODE=1 → returns "[DEMO]" / else → SMTP send
  → del password (constitution)
  → Agent response: "✓ Anmeldung gesendet" streams in chat
```

### DEMO STEPS 3 & 5: Moodle

Same flow as Step 1. First call ~10s (Playwright SSO), subsequent ~1s (cached session).
Pre-cache at home: `python -m agent "List my courses"`.

### BONUS STEP: Logseq Notes

```
User: "Suche in meinen Notizen nach Computer Vision"
  → supervisor → notes_agent → search_notes("Computer Vision")
  → filesystem search in LOGSEQ_GRAPH_PATH
  → notes card activates PURPLE (#8B5CF6)
  → agent streams matching notes with previews
```

---

## SECTION 5 — AWS Deployment Plan

**RECOMMENDATION**: Run locally on demo laptop. Skip deployment.

**Rationale**:
- Local is more reliable (no cold starts, no network latency)
- Playwright needs persistent Chrome — ECS setup takes 2-3 hours
- 14.5 hours total budget does not allow safe deployment

**Local demo setup** (recommended):
1. Start LangGraph CLI: `cd frontend/agent && npx @langchain/langgraph-cli dev --port 8123`
2. Start Next.js: `cd frontend && npm run dev`
3. Connect to phone hotspot (not hackathon WiFi — more reliable)
4. Pre-cache Moodle SSO before leaving home

**If deployment is attempted** (only if all CRITICAL tasks done by Saturday 22:00):
```bash
# Build and push to ECR, then deploy to ECS Fargate
# Frontend: Vercel with AGENT_URL=http://<ALB>:8123
```

---

## SECTION 6 — Risk Register

| Risk | Likelihood | Impact | Mitigation |
|---|---|---|---|
| **R001**: Three.js peer conflict | Low | High | `npm ls three` after install; add `overrides.three` if needed |
| **R002**: `useInterrupt` payload never arrives | Medium | Critical | Test immediately after adding `register_for_sports`; fallback: FastAPI SSE + EventSource |
| **R003**: Playwright Moodle SSO fails on hackathon WiFi | High | Medium | Pre-cache `moodle_state.json` at home before leaving |
| **R004**: SMTP authentication fails | Medium | Medium | Test Saturday morning; `DEMO_MODE=1` shows full interrupt flow without send |
| **R005**: Three.js below 60fps | Low | Medium | Reduce `PARTICLE_COUNT` to 80; disable shadows; check with `usePerf` from drei |
| **R006**: Neuland returns empty food (weekend) | Confirmed | Low | Query Monday's menu; agent handles gracefully |
| **R007**: AWS credentials delayed | Possible | High | Test with existing credentials first; Bedrock confirmed working |
| **R008**: `create_supervisor` API change | Low | High | Pin: `uv add "langgraph-supervisor==0.0.31"` |
| **R009**: Logseq path not set | Low | Low | notes_agent returns clear message; not a demo blocker |
| **R010**: TypeScript errors on Three.js types | Low | Medium | Add `"skipLibCheck": true` to tsconfig.json |
| **R011**: CopilotKit v1 vs v2 API import mismatch | Low | High | All imports explicitly use `/v2` suffix; verified in existing code |

---

## SECTION 7 — Testing Plan

### Backend Smoke Tests (run in order)

```bash
# 1. Tool count
python -c "from agent.tools import DEFAULT_TOOLS; print(f'{len(DEFAULT_TOOLS)} tools')"
# Expected: ≥14

# 2. Graph builds
python -c "from agent.graph import graph; print('OK:', type(graph).__name__)"
# Expected: OK: CompiledStateGraph (or similar)

# 3. Demo step 1 — Mensa
python -m agent "Was gibt es heute in der Mensa?"
# Expected: real food data with prices

# 4. Demo step 2 — Sports list
python -m agent "Welche Sportkurse gibt es am Donnerstag?"
# Expected: real sports list with eMail fields visible

# 5. Demo step 3 — Moodle courses
python -m agent "Liste meine Moodle-Kurse"
# Expected: real enrolled courses (~10s first call, ~1s cached)

# 6. Demo step 5 — Deadlines
python -m agent "Was sind meine nächsten Deadlines?"
# Expected: real Moodle calendar events

# 7. Registration demo mode
DEMO_MODE=1 python -m agent "Melde mich für Volleyball am Donnerstag an"
# Expected: interrupt fires → modal → resume → "[DEMO]" response
```

### Frontend Tests

```bash
cd frontend
npm run build          # Must produce zero TypeScript errors
npm run dev            # localhost:3000 loads without console errors
```

Visual checks:
- Three.js scene visible in right 60%
- 6 floating cards around building
- THI card always red pulsing border
- Send chat message → tool card appears inline → scene card pulses
- Sports registration request → modal slides up → confetti → card permanently lime
- Activity feed pill appears per tool call

### Full Integration Critical Path (Saturday evening)

```bash
# 1. Start LangGraph CLI
cd frontend/agent && npx @langchain/langgraph-cli dev --port 8123 --no-browser

# 2. Start Next.js
cd frontend && npm run dev

# 3. Open localhost:3000

# 4. Send: "Welche Sportkurse gibt es am Donnerstag?"
#    → See sports list, sports card activates

# 5. Send: "Melde mich für Volleyball an"
#    → Registration modal appears
#    → Click "Senden ✓"
#    → Confetti fires
#    → Sports card permanently lime
#    → Chat shows [DEMO] or real confirmation

# If step 5 works → demo is READY.
```

---

## SECTION 8 — Implementation Order

### T-14: Saturday 08:00 — Before Hackathon

- **Ramez**: Pre-cache Moodle SSO: `python -m agent "List my courses"`
- **Omar**: `cd frontend && npm install three@0.175.0 @react-three/fiber@9.6.0 @react-three/drei@10.7.7 @react-spring/three framer-motion@11 zustand@5 canvas-confetti @fontsource/jetbrains-mono @fontsource/inter @types/canvas-confetti @types/three@0.175.0`
- **Both**: `uv add "langgraph-supervisor>=0.0.31" "langgraph>=0.6.0"`

---

### T-13 to T-10: Saturday 09:00–12:00 — CRITICAL BLOCK 1

**Ramez (Backend)**:
1. [30min] `agent/notes_tools.py` — 5 tools + smoke test
2. [45min] `agent/neuland.py` — add `register_for_sports` with `interrupt()`
3. [15min] `agent/tools.py` — add NOTES_TOOLS, remove old sports tools
4. [60min] `agent/graph.py` — full supervisor rewrite
5. [10min] `agent/state.py` — add `active_interrupt`
6. [30min] Run all 7 backend smoke tests

**🎯 Milestone 1 (12:00)**: `DEMO_MODE=1 python -m agent "Melde mich für Volleyball an"` returns `[DEMO]`

**Omar (Frontend, parallel)**:
1. [20min] `lib/agent-events.ts` + `lib/scene-store.ts`
2. [15min] `app/globals.css` font imports
3. [20min] `app/page.tsx` split-panel skeleton
4. [20min] `components/header.tsx`
5. [20min] `components/activity-feed.tsx`
6. [60min] `campus-scene/` — lights + building + scene + index (THREE.js canvas visible)

**🎯 Milestone 2 (12:00)**: 3D campus building visible in browser

---

### T-10 to T-6: Saturday 12:00–16:00 — CRITICAL BLOCK 2

**Ramez** (after AWS workshop):
1. Set AWS credentials in `.env`, verify Bedrock: `python -c "from agent.graph import graph; print('OK')"`
2. [60min] `registration-modal.tsx` — `useInterrupt` + confetti + SMTP flow
3. [30min] Integration test: supervisor + interrupt + modal round-trip

**Omar (parallel)**:
1. [60min] `campus-scene/data-card.tsx` — cards with activeCard/registeredCard glow
2. [45min] `campus-scene/particles.tsx` — InstancedMesh particle system (60fps)
3. [30min] `campus-scene/camera-rig.tsx` — OrbitControls + card preset lerp
4. [30min] FPS verify: browser DevTools Performance tab → must be ≥60

**🎯 Milestone 3 (16:00)**: Modal appears, closes, confetti fires. Sports card goes lime.

---

### T-6 to T-3: Saturday 16:00–19:00 — CRITICAL BLOCK 3 (Integration)

**Both together**:
1. [90min] `components/chat-panel.tsx` — full implementation with tool bridge
   (sync on exact toolCalls API shape — Omar implements, Ramez reviews)
2. [60min] Full end-to-end: all 5 demo steps working together

**🎯 Milestone 4 (19:00)**: ALL 5 DEMO STEPS VERIFIED END-TO-END

---

### T-3 to T-0: Saturday 19:00–Sunday 00:00 — BONUS

Only if Milestone 4 achieved. In order of demo impact:
1. [30min] Tool call cards inline in chat panel
2. [30min] Typewriter effect for agent messages  
3. [30min] Prompt suggestion pills (empty state)
4. [60min] Flow particles: travel from building to active card
5. [30min] Camera spring to card presets on activation
6. [30min] Last tool timestamp on data cards
7. [60min] `onboarding.tsx` credential setup screen (only if time allows)

---

### Sunday 06:00–09:00 — Demo Rehearsal

- [ ] Full demo run-through 3 times minimum
- [ ] Re-cache Moodle SSO if expired: `python -m agent "List my courses"`
- [ ] `npm run build` passes with zero errors
- [ ] Verify confetti fires on sports registration
- [ ] Test on presentation display (external monitor)
- [ ] Backup plan ready: `DEMO_MODE=1` if SMTP fails

---

### Sunday 09:00 — Demo Readiness Checklist

- [ ] Mensa → real food data
- [ ] Sports list → real courses with eMail
- [ ] Moodle courses → real enrolled courses
- [ ] Sports registration → interrupt fires → modal → confetti → card lime
- [ ] Moodle deadlines → real calendar events
- [ ] Three.js scene ≥60fps (DevTools Performance)
- [ ] No console errors in production build
- [ ] Activity feed shows all tool calls
- [ ] THI card always red pulsing border
- [ ] Notes card purple when notes tools run

---

## Complexity Tracking

> Constitution Amendment Required:

**PATCH**: Constitution Architecture Invariants table, Three.js entry.
Change from: `0.128.0 (r128) — pinned, CopilotKit transitive dep`
Change to: `latest stable (≥0.170.0) — CopilotKit v1.56.2 has no Three.js dep (verified 2026-04-18)`
