# Uni-Co — Progress log

Running log of what has been built so far. Roadmap and rationale live in
[THI_CoPilot_Feasibility_Report.md](THI_CoPilot_Feasibility_Report.md);
this file is a terse "what exists on disk today" ledger.

---

## Phase 0 — Setup & Foundations — **DONE**

Goal (per report §6 Phase 0): running skeleton agent that calls Claude
Sonnet on AWS Bedrock and responds.

| Area | Output |
| ---- | ------ |
| Project layout | [`pyproject.toml`](pyproject.toml) — Python 3.10+, editable install, `[deep]` / `[lambda]` / `[dev]` extras |
| Env / secrets | [`.env.example`](.env.example) template + gitignored `.env` |
| Config | [`agent/config.py`](agent/config.py) — Pydantic `Settings`, auto-loads `.env`, auto-disables LangSmith when no key is set |
| Shared state | [`agent/state.py`](agent/state.py) — `AgentState` TypedDict (messages + THI session cache) |
| Placeholder tool | [`agent/tools.py`](agent/tools.py) — `get_server_time` |
| Agent graph | [`agent/graph.py`](agent/graph.py) — `build_agent()` on `ChatBedrockConverse`; prefers `deepagents` when installed, falls back to `langgraph.prebuilt.create_react_agent` on Python 3.10 |
| CLI | [`agent/__main__.py`](agent/__main__.py) — one-shot + REPL (`python -m agent "..."`) |
| HTTP | [`agent/server.py`](agent/server.py) — FastAPI `/health` + `/chat`, optional Mangum Lambda handler |
| Connectivity tests | [`test_api.py`](test_api.py) — 19 upstream reachability checks (THI, Moodle, Neuland, Bedrock, Playwright, MCP, …) |

### Issues resolved during Phase 0

- `deepagents` requires Python 3.11+; repo runs on 3.10. → Made
  `deepagents` an optional `[deep]` extra and routed
  [`agent/graph.py`](agent/graph.py) to `create_react_agent` as the
  universal fallback.
- Initial `BEDROCK_MODEL` (`…sonnet-4-5-20251001-v1:0`) wasn't enabled
  on the hackathon account. → Switched default to
  `eu.anthropic.claude-sonnet-4-20250514-v1:0` (confirmed via
  `list_inference_profiles`).
- LangSmith was emitting 401s on every call when no key was present. →
  `agent/config.py` now sets `LANGCHAIN_TRACING_V2=false` unless a
  real key is exported.

---

## Phase 1 — Read-only THI Agent — **IN PROGRESS**

Goal (per report §6 Phase 1): real Neuland + Moodle data flowing
through the agent, plus a chat UI.

### Shipped

| # | Piece | File |
| - | ----- | ---- |
| 1 | Neuland GraphQL client + 5 tools (mensa, sports, events, announcements, career) — async, locale-aware, defensive schema handling | [`agent/neuland.py`](agent/neuland.py) |
| 2 | Moodle tools over existing Playwright SSO scraper; errors surface as structured dicts | [`agent/moodle_tools.py`](agent/moodle_tools.py) |
| 3 | Credential reader (`THI_USERNAME` / `THI_PASSWORD`, `UNI_CO_MOODLE_HEADLESS`) | [`agent/credentials.py`](agent/credentials.py) |
| 4 | Tool registry reshape: `PHASE_0_TOOLS` / `PHASE_1_TOOLS` / `DEFAULT_TOOLS` | [`agent/tools.py`](agent/tools.py) |
| 5 | New system prompt listing live tools + German-first behaviour; wired to `DEFAULT_TOOLS` | [`agent/graph.py`](agent/graph.py) |
| 6 | CLI + FastAPI switched to `ainvoke` so async tools work | [`agent/__main__.py`](agent/__main__.py), [`agent/server.py`](agent/server.py) |
| 7 | THI REST skeleton with 10 tool shells (`get_timetable`, `get_exams`, `get_grades`, …) — raises `THIAPIDisabled` until `THI_API_KEY` arrives; kept out of `DEFAULT_TOOLS` | [`agent/thi_rest.py`](agent/thi_rest.py) |
| 8 | AG-UI / CopilotKit frontend scaffolded, retargeted to our `build_agent()` (shared graph between CLI and UI) | [`frontend/`](frontend/), [`frontend/agent/main.py`](frontend/agent/main.py), [`frontend/agent/langgraph.json`](frontend/agent/langgraph.json), [`frontend/agent/pyproject.toml`](frontend/agent/pyproject.toml), [`frontend/src/app/api/copilotkit/[[...slug]]/route.ts`](frontend/src/app/api/copilotkit/[[...slug]]/route.ts) |
| 9 | Agent-level smoke tests (gated by `RUN_AGENT_SMOKE=1`): Neuland tools, Moodle tools, end-to-end mensa query | [`test_api.py`](test_api.py) tests 20-22 |
| 10 | README rewritten for Phase 1 (tool inventory, `playwright install chromium`, AG-UI run instructions, scripts/utility notes) | [`README.md`](README.md) |

### Tools active in `DEFAULT_TOOLS` (9 total)

```text
get_server_time
get_mensa_menu(day?)
get_university_sports
get_campus_events
get_announcements
get_career_events
get_moodle_courses
get_moodle_upcoming_deadlines
get_moodle_course_content(course_url)
```

### Verified live against real endpoints

| Check | Result |
| ----- | ------ |
| All 5 Neuland tools (direct `.ainvoke`) | mensa: 10 days / sports: 28 entries / events+announcements+career: shape-valid |
| `python -m agent "Was gibt es heute in der Mensa?"` | returns a real menu with student prices |
| `build_agent().ainvoke({...})` end-to-end (test 22) | Bedrock routes to `get_mensa_menu`, reply mentions prices |
| `frontend/agent/main.py` import | resolves to a `CompiledStateGraph` with nodes `[__start__, agent, tools, __end__]` |

### Issues resolved during Phase 1

- Neuland `food` query actually returns a single dict, not a list →
  parser accepts both shapes.
- `create_react_agent` can't sync-invoke async tools
  (`NotImplementedError: StructuredTool does not support sync invocation`)
  → CLI + FastAPI switched to `ainvoke`.
- AG-UI scaffold `npx create-ag-ui-app@latest --langgraph-py` is
  interactive (project-name prompt) → driven with piped stdin.
- Scaffold shipped its own sample agent (`sample_agent` graph on
  OpenAI) → replaced `frontend/agent/main.py` with a 2-line shim that
  imports our `build_agent()`; `pyproject.toml` uses `[tool.uv.sources]`
  to resolve `uni-co` via an editable path dep (`../..`).
- Stray `LANGCHAIN_TRACING_V2=true` in `.env` caused trace 401s
  even with no API key → flipped to `false` with a note.

---

## 2026-04-19 — Mission Control UX updates shipped

These are implemented in the current branch and available in the frontend:

- 3D campus-scene visual redesign (building contrast, lighting, card spacing)
- Notes panel with backend integration (`GET/POST/DELETE /notes`)
  - search, open, create, append, delete
  - configured-state message when `LOGSEQ_GRAPH_PATH` is missing
- Notes tool bridge integration
  - notes card pulse on tool events
  - header notification dot when notes panel is closed
- Interactive help overlay
  - keyboard toggle `?`, close with `Esc`/outside click
  - demo query pills that inject prompts into chat
  - first-visit hint: "Press ? to see what I can do"

Validation performed:

- `frontend`: `npx tsc --noEmit` passes
- `frontend`: `npm run build` passes
- backend notes endpoint responds at `GET /notes`

---

## Phase 2 — Makeathon MVP — **NOT STARTED**

Planned per report §6 Phase 2: flip `agent/graph.py` to a
`langgraph-supervisor` over neuland / moodle / thi / web specialists,
add human-in-the-loop writes (`send_email_to_lecturer`,
`register_for_sports`, …), ship a public URL. No code yet.

---

## Phase 3+ — **NOT STARTED**

Deployment, multi-user auth (report §5b), observability hardening.

---

## Repo map (as of this log)

```text
agent/          Phase 1 agent package (CLI + HTTP + tools)
browser/        Moodle-via-Playwright-SSO scraper
frontend/       AG-UI / CopilotKit chat UI bound to build_agent()
infra/          AWS deployment placeholder (README only)
scripts/        Utilities (split_feasibility_report.py)
test_api.py     Upstream reachability + agent smokes (tests 1-22)
THI_CoPilot_Feasibility_Report.md             Canonical roadmap
THI_CoPilot_Feasibility_Report/               Chapter-per-file split
.env.example    Secrets template
pyproject.toml  Package metadata + extras
README.md       Phase 1 quickstart
PROGRESS.md     This file
```
