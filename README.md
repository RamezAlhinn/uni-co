# Uni-Co — the autonomous study assistant for THI Ingolstadt

> *Every other campus agent demo you'll see is built on TUMonline. Uni-Co
> is built for THI Ingolstadt — a second Bavarian university, with zero
> TUM reuse. If it works here, it works anywhere the student has a
> login.*

Submission for the **TUM.ai Makeathon 2026 — Reply Challenge**. The full
feasibility study and phased roadmap lives in
[THI_CoPilot_Feasibility_Report.md](THI_CoPilot_Feasibility_Report.md)
(also split by chapter under
[`THI_CoPilot_Feasibility_Report/`](THI_CoPilot_Feasibility_Report/README.md)) —
this README is the "open this first" tour. Progress ledger:
[`PROGRESS.md`](PROGRESS.md). Roadmap: [`NEXT_STEPS.md`](NEXT_STEPS.md).

---

## Running Uni-Co

> **Pre-requisites**: Python 3.12 + `uv`, Node.js 20+.
> Copy `.env.example` to `.env` and fill in your credentials before starting.

### Backend REST API (dev server)

```bash
uv run uvicorn agent.server:app --host 127.0.0.1 --port 8000 --reload
```

Endpoints:
- `POST /chat` — streaming SSE (tool_start / tool_end / interrupt / message / done)
- `GET  /health` — `{"status": "ok", "phase": "2"}`
- `GET  /reset` — clears InMemorySaver between demo runs without restarting

### LangGraph CLI (required for frontend CopilotKit bridge)

```bash
cd frontend/agent
npx @langchain/langgraph-cli dev --port 8123 --no-reload
```

### Frontend (Next.js Mission Control UI)

```bash
cd frontend
npm run dev
```

Open [http://localhost:3000](http://localhost:3000).

### Quick Start (Windows, full functionality)

Run the two services in separate terminals.

1. Terminal A (repo root):

```powershell
Set-Location C:\_git\uni-co
uv run uvicorn agent.server:app --host 127.0.0.1 --port 8000 --reload
```

2. Terminal B (frontend only):

```powershell
Set-Location C:\_git\uni-co\frontend
npm run dev
```

3. Open:

- UI: <http://localhost:3000>
- Notes endpoint: <http://127.0.0.1:8000/notes>

#### Important

- Do **not** run `npm run dev` from `C:\_git\uni-co` (no root `package.json`).
- If startup fails with port conflicts:

```powershell
Get-NetTCPConnection -LocalPort 3000,8000,8123 -State Listen |
  Select-Object LocalPort,OwningProcess
```

Then stop the conflicting PID(s):

```powershell
Stop-Process -Id <PID> -Force
```

### Notes panel setup

To enable real notes in the frontend Notes panel, set in `.env`:

```env
LOGSEQ_GRAPH_PATH=C:\Users\<you>\Documents\Logseq\pages
```

Then restart the backend (`uvicorn`) and verify:

```powershell
Invoke-WebRequest -UseBasicParsing http://127.0.0.1:8000/notes |
  Select-Object -ExpandProperty Content
```

Expected when configured correctly: `"configured":true`.

### Release-readiness checklist (operator runbook)

Use this before a demo/release handoff.

1. Environment

- `.env` exists at repo root and required keys are filled:
  - `AWS_ACCESS_KEY_ID`, `AWS_SECRET_ACCESS_KEY`, `AWS_DEFAULT_REGION`
  - `THI_USERNAME`, `THI_PASSWORD`
  - `LOGSEQ_GRAPH_PATH` (optional, required for real notes)

2. Start services in two terminals

- Terminal A: `uv run uvicorn agent.server:app --host 127.0.0.1 --port 8000 --reload`
- Terminal B: `cd frontend && npm run dev`

3. Health checks

- `GET http://127.0.0.1:8000/health` returns `status: ok`
- `GET http://127.0.0.1:8000/notes` returns:
  - `configured:true` for live Logseq notes
  - `configured:false` when notes are intentionally disabled
- `http://localhost:3000` opens Mission Control UI

4. Build checks

- Backend smoke query:

```powershell
c:/_git/uni-co/.venv/Scripts/python.exe -m agent "Was gibt es heute in der Mensa?"
```

- Frontend build:

```powershell
Set-Location C:\_git\uni-co\frontend
npx tsc --noEmit
npm run build
```

5. Demo-critical UX checks

- Header notes toggle (`🧠`) opens/closes notes panel
- Help overlay opens with `?` and closes with `Esc`
- Registration flow shows modal for `confirm_email` courses
- 3D scene cards pulse on tool usage

---

### Why did an email popup/modal appear during testing?

That is expected behavior from the sports registration flow (`register_for_sports`).

- If a course exposes `invitationLink`, Uni-Co triggers an interrupt with `action: "open_url"`.
  The frontend handles this by opening a browser window/tab via `window.open(...)`.
- If a course exposes `eMail`, Uni-Co triggers `action: "confirm_email"`.
  The frontend shows the registration modal with an editable email draft and a `Senden` button.
- In `DEMO_MODE=true`, clicking send simulates delivery (no real SMTP send).
- In `DEMO_MODE=false`, SMTP is used with `THI_USERNAME`/`THI_PASSWORD`.

So the popup is not random; it is the human-in-the-loop approval step by design.

### Known Windows gotchas

- Running `npm run dev` from `C:\_git\uni-co` fails by design (no root `package.json`).
- If `npm run dev` exits due to stale locks/ports:
  - free `3000` (UI), `8123` (LangGraph), `8000` (backend)
  - retry from `C:\_git\uni-co\frontend`

### CLI smoke tests

```bash
# One-shot queries (routing log prints on stderr showing which specialist handled it)
uv run python -m agent "Was gibt es heute in der Mensa?"
uv run python -m agent "Welche Sportkurse gibt es am Donnerstag?"
uv run python -m agent "List my Moodle courses"
uv run python -m agent "Was sind meine nächsten Deadlines?"
uv run python -m agent "Melde mich für Tennis an, sport ID 30"
```

### Demo queries for the live presentation

| # | Query | Expected |
|---|-------|----------|
| 1 | "Was gibt es heute in der Mensa?" | Today's menu (neuland_agent) |
| 2 | "Welche Sportkurse gibt es am Donnerstag?" | Thursday sports list (neuland_agent) |
| 3 | "List my Moodle courses" | 4 enrolled courses (moodle_agent) |
| 4 | "Was sind meine nächsten Deadlines?" | Upcoming assignments (moodle_agent) |
| 5 | "Melde mich für Tennis an, sport ID 30" | interrupt() fires → email draft shown |

**Between demo runs**: `curl http://localhost:8000/reset` to clear agent memory.

---

## Why THI?

Most Makeathon teams default to TUM because the venue, organiser, and
student demographic skew that way. A THI-native Uni-Co is strategically
attractive:

| Dimension | TUM | **THI (Ingolstadt)** |
| --------- | --- | -------------------- |
| Existing agent tooling | Saturated — CAMPUSonline / TUMonline wrappers everywhere | **Underserved** — only [Neuland Next](https://neuland.app) exists, and it's a viewer, not an agent |
| Documented student-side API | Fragmented (iCal exports, scraped wrappers) | **One unified API** at [`hiplan.thi.de`](https://hiplan.thi.de) — 11 endpoints, one session token |
| Reverse-engineering | Partial | **Done by [Neuland Ingolstadt e.V.](https://github.com/neuland-ingolstadt/neuland.app)** with university blessing |
| Jury novelty factor | Low ("home turf") | **High** — proves the architecture generalises to other Bavarian universities |

Neuland Next is the most widely-used campus app at THI today, which
means there's a real user base waiting for agent-style automation on
top of the same data plane.

---

## What Uni-Co is (and isn't)

**Is:** a LangGraph agent on AWS Bedrock (Claude Sonnet 4) that makes
live, authenticated calls to THI's data surfaces on behalf of the
logged-in student — Neuland GraphQL, Moodle-via-Microsoft-SSO,
`hiplan.thi.de` REST (pending API key), and off-campus MCP tools — then
plans, drafts, and (with human approval) acts.

**Isn't:** a ChatGPT wrapper over a PDF of the course catalogue. Every
tool call is a real HTTPS request to a live university system using the
student's own credentials — mirroring the posture that has allowed
Neuland Next to operate with university acknowledgement since 2021.

### Three pillars

1. **Real integrations, real credentials.** No mock data. `api.neuland.app`
   GraphQL is already live; Moodle via Playwright + Microsoft SSO is
   already live; `hiplan.thi.de` activates the moment Neuland e.V.
   shares the private `X-API-KEY`.
2. **Portability as a feature.** A supervisor over specialist sub-graphs
   means swapping `thi_tools` for `tum_tools` is one module away. See
   [`agent/state.py`](agent/state.py) — the `AgentState.university`
   field is already cross-phase.
3. **Agentic, not conversational.** At least three planned demos where
   the agent *acts*: draft a sports-registration email, plan a study
   week across Moodle + timetable + free rooms, submit a print job
   with a credit check. Each write is gated by a human-in-the-loop
   interrupt — the safety story the Reply jury will recognise.

---

## What works today (Phase 1)

A Bedrock-backed ReAct agent with **nine live tools**. Full matrix in
[`PROGRESS.md`](PROGRESS.md); here's the high-signal summary:

| Surface | Tools | Auth | Status |
| ------- | ----- | ---- | ------ |
| **Neuland GraphQL** | `get_mensa_menu(day?)`, `get_university_sports`, `get_campus_events`, `get_announcements`, `get_career_events` | none (public) | **Live** — verified against `api.neuland.app` |
| **Moodle via SSO** | `get_moodle_courses`, `get_moodle_upcoming_deadlines`, `get_moodle_course_content(url)` | `THI_USERNAME` / `THI_PASSWORD` via Playwright + Microsoft SSO | **Live** — session state cached in `~/.uni-co/moodle_state.json` (8-hour TTL) |
| **THI REST** (timetable, grades, exams, rooms, parking, news, jobs, lecturers) | `agent/thi_rest.py` skeletons | `X-API-KEY` + THI session | **Blocked** on Neuland e.V. sharing the key |
| **Microsoft Graph** (Outlook / Teams / Calendar) | n/a | n/a | **Blocked** by THI Conditional Access — `smtplib` SMTP is the email fallback per report §5 |

Chat over HTTP ([`agent/server.py`](agent/server.py)), from the CLI
([`agent/__main__.py`](agent/__main__.py)), or through a streaming
Next.js + CopilotKit UI ([`frontend/`](frontend/)) — all three entry
points share the same `build_agent()`.

### Service feasibility at a glance

Condensed from report §3. "Core" = required for the Makeathon MVP.

| Service | Path | Status |
| ------- | ---- | ------ |
| Mensa menu | Neuland GraphQL | **Core — live** |
| Campus events / announcements / career | Neuland GraphQL | **Core — live** |
| University sports schedule + registration | Neuland GraphQL (`invitationLink` / `eMail`) + HiTL SMTP | **Core — planned (Phase 2)** |
| Moodle courses / deadlines / content | Playwright + Microsoft SSO | **Core — live** |
| Personal data, grades, exams, timetable, rooms, parking, news, jobs, lecturers | THI REST (`hiplan.thi.de`) | **Conditional** on Neuland `X-API-KEY` |
| Outlook email | Microsoft Graph **BLOCKED** → `smtplib` on `smtp.office365.com:587` | **Fallback only** |
| Outlook calendar write | Microsoft Graph **BLOCKED** | Remove from Phase 0-2; HiTL "add this event manually" |
| Teams | Microsoft Graph **BLOCKED** | Future |
| OPAC library / print portal | Playwright (agent-browser) | Future |

---

## Architecture

```text
                      ┌──────────────────────────────────┐
 python -m agent ───▶ │  build_agent() CompiledStateGraph │
  AG-UI (Next.js) ─┐  │  (LangGraph ReAct harness on      │
       FastAPI ────┼─▶│   langchain_aws.ChatBedrockConverse│
                   │  │   + SYSTEM_PROMPT + DEFAULT_TOOLS) │
                   │  └──────────────┬──────────────────┬─┘
                   │                 │                  │
                   │          ┌──────┴──────┐   ┌───────┴────────┐
                   │          │ Neuland     │   │ Moodle tools   │
                   │          │ GraphQL     │   │ (Playwright    │
                   │          │ tools (5)   │   │  Microsoft SSO)│
                   │          └──────┬──────┘   └───────┬────────┘
                   │                 │                  │
                   │        api.neuland.app     moodle.thi.de
                   │                                    │
                   │                           login.microsoftonline.com
                   │
                   └── streams tool calls + HiTL interrupts
                       to CopilotKit front-end (planned Phase 2)

┌───────────────────── Phase 2 target (not yet wired) ─────────────────────┐
│                                                                          │
│  build_supervisor()  =  create_supervisor([                              │
│    neuland_agent  (public data),                                         │
│    moodle_agent   (SSO scraper),                                         │
│    thi_agent      (hiplan REST, activates with X-API-KEY),               │
│    web_agent      (MCP: YouTube, Wikipedia, Brave, fetch, arxiv),        │
│  ], prompt=SUPERVISOR_PROMPT, interrupt_before=[...]=["neuland_agent"])  │
└──────────────────────────────────────────────────────────────────────────┘
```

- **Agent harness.** Today [`agent/graph.py`](agent/graph.py) wraps a
  single `create_react_agent` call. It prefers `deepagents` when
  installed (Python 3.11+, the `[deep]` extra) for its planning-loop
  + sub-agent features; on Python 3.10 it falls back to the same
  `langgraph.prebuilt` harness the Phase 2 supervisor wraps around
  each specialist.
- **Model.** `eu.anthropic.claude-sonnet-4-20250514-v1:0` on
  `eu-central-1` via Bedrock Converse. Swap via `BEDROCK_MODEL` in
  `.env`. Refresh the catalog for your account with
  [`scripts/list_bedrock_models.py`](scripts/list_bedrock_models.py)
  (writes [`BEDROCK_MODELS.md`](BEDROCK_MODELS.md)).
- **State.** [`agent/state.py`](agent/state.py) defines a shared
  `AgentState` (messages, `thi_session`, `moodle_playwright_cookies`,
  `user_preferences`, `university`) so Phase 2's supervisor can
  multiplex across agents without plumbing auth through every tool.

---

## Repo layout

```text
agent/          Phase 1 agent package
  __main__.py         CLI entry (async via ainvoke)
  graph.py            build_agent() — ReAct over Phase 1 tools
  tools.py            PHASE_0_TOOLS / PHASE_1_TOOLS / DEFAULT_TOOLS aggregator
  neuland.py          5 Neuland GraphQL tools (no auth)
  moodle_tools.py     3 Moodle tools wrapping browser/ Playwright SSO
  credentials.py      thi_credentials() env reader + headless toggle
  thi_rest.py         hiplan.thi.de skeleton (disabled until X-API-KEY)
  state.py            cross-phase AgentState TypedDict
  config.py           .env loader + Bedrock env guard
  server.py           FastAPI /chat endpoint (async) + Mangum handler

browser/        Moodle-via-Playwright-SSO scraper (used by moodle_tools)
frontend/       AG-UI (Next.js + CopilotKit) chat UI bound to build_agent
infra/          AWS deployment placeholder (README stub)
scripts/        Utilities (split_feasibility_report.py, list_bedrock_models.py)

test_api.py     Upstream + agent-level smoke tests (RUN_AGENT_SMOKE=1)
pyproject.toml  Package metadata + [deep] / [lambda] / [graphql] / [dev] extras
.env.example    Template for AWS / THI / Moodle / LangSmith secrets
PROGRESS.md     Phase-by-phase ledger of what has shipped
NEXT_STEPS.md   Ordered backlog (Now / Phase 2 / Phase 3+)
THI_CoPilot_Feasibility_Report.md   Canonical roadmap (one file)
THI_CoPilot_Feasibility_Report/     Same roadmap, chapter-per-file
```

---

## Prerequisites

- Python 3.10 or newer (report targets 3.12; 3.10 is supported).
- Node.js 20+ (only required for the `frontend/` chat UI).
- An AWS account with Bedrock access to Claude Sonnet 4 in
  `eu-central-1`. Makeathon teams: the Reply-provided account
  (`<aws-account-id>`, user `<iam-user>`) is pre-approved.
- `.env` at the repo root. Start by copying the template:

  ```bash
  cp .env.example .env
  ```

  The minimum set to fill in:

  ```env
  AWS_ACCESS_KEY_ID=...
  AWS_SECRET_ACCESS_KEY=...
  AWS_DEFAULT_REGION=eu-central-1
  BEDROCK_MODEL=eu.anthropic.claude-sonnet-4-20250514-v1:0

  # Needed by the Moodle tools (Microsoft SSO login):
  THI_USERNAME=you@thi.de
  THI_PASSWORD=...
  ```

  Leave `LANGSMITH_API_KEY` blank to skip tracing — `agent/config.py`
  auto-disables the LangChain tracer when no key is present.

## Install

```bash
python -m venv .venv
.\.venv\Scripts\Activate.ps1       # PowerShell
pip install -e .

# First-time only: install the browser used by Moodle SSO.
playwright install chromium

# Optional extras
pip install -e .[deep]             # deepagents harness (Python 3.11+)
pip install -e .[lambda]           # mangum for AWS Lambda deploys
pip install -e .[dev]              # pytest / ruff / mypy
```

## Run

### CLI

```bash
python -m agent "Was gibt es heute in der Mensa?"   # one-shot
python -m agent "Show me my Moodle courses"         # triggers SSO once, then caches
python -m agent                                     # interactive REPL
```

### HTTP API

```bash
uvicorn agent.server:app --reload                   # :8000 -- POST /chat
```

### AG-UI chat frontend

The scaffold in [`frontend/`](frontend/) runs a Next.js UI at :3000 and
a LangGraph dev server at :8123. The LangGraph server serves the same
`build_agent()` used by the CLI — see
[`frontend/agent/main.py`](frontend/agent/main.py).

```bash
cd frontend
cp .env.example .env       # optional LANGSMITH key, AGENT_URL stays on localhost
chmod +x scripts/run-agent.sh scripts/setup-agent.sh   # macOS/Linux only — required once
npm install                # postinstall runs `uv sync` for the LangGraph agent
npm run dev                # UI on :3000 + LangGraph server on :8123
```

Open <http://localhost:3000> to chat with Uni-Co. Requires `uv` on
`PATH` for the Python side (the scaffold auto-installs a Python 3.13
venv).

#### Troubleshooting: "Failed to fetch" in the chat UI

The browser talks to Next.js, which proxies to the **LangGraph dev
server on port 8123** (`AGENT_URL` in
[`frontend/src/app/api/copilotkit/[[...slug]]/route.ts`](frontend/src/app/api/copilotkit/[[...slug]]/route.ts)).
If the UI shows **Failed to fetch** or the terminal logs
`Unable to connect to LangGraph server`, usually one of these applies:

1. **8123 is not ready yet** — the first import of `build_agent()` loads
   boto3, Playwright, etc. Wait until the agent log shows
   `Application started` before sending a message.

2. **Hot-reload killed the server (Windows)** — when the LangGraph CLI
   watches `frontend/agent/`, it also sees `frontend/agent/.venv/`.
   `uv sync` or importing heavy packages can touch thousands of files
   under `site-packages`, which triggers endless reloads and drops
   in-flight requests. The default
   [`scripts/run-agent.bat`](frontend/scripts/run-agent.bat) /
   [`run-agent.sh`](frontend/scripts/run-agent.sh) therefore passes
   **`--no-reload`** to keep :8123 stable. If you need hot-reload while
   editing Python, run `npm run dev:agent:reload` from `frontend/` (same
   port, reload on) or move the venv outside `frontend/agent/`.

3. **Wrong URL** — ensure `frontend/.env` has
   `AGENT_URL=http://localhost:8123` (or `http://127.0.0.1:8123` if your
   stack resolves `localhost` to IPv6-only).

4. **Run UI + agent together** — use `npm run dev` (starts both). If you
   only run `npm run dev:ui`, nothing listens on 8123.

## Tests

```bash
python test_api.py                   # all upstream reachability checks (1-19)
RUN_AGENT_SMOKE=1 python test_api.py # + agent-level smokes (20-22)
```

The three agent smokes are gated because they cost real Bedrock tokens:

| # | Test                                    | Requires                                |
| - | --------------------------------------- | --------------------------------------- |
| 20 | Neuland tools respond                  | network                                 |
| 21 | Moodle tools respond                   | THI credentials + Playwright browser    |
| 22 | Agent graph end-to-end (mensa query)   | AWS Bedrock + network                   |

---

## Authentication & data posture

Three credential scopes, treated as distinct identities (report §5):

| Realm | Credential | Storage | Renewal |
| ----- | ---------- | ------- | ------- |
| THI REST (`hiplan.thi.de`) | `username` + `passwd` → short-lived `session` token | Env / OS keyring; session in-memory | Auto re-login on `status != 0` (pending `X-API-KEY`) |
| Moodle (`moodle.thi.de`) | Microsoft SSO via Playwright | `storage_state` in `~/.uni-co/moodle_state.json` | Re-login on redirect to `microsoftonline.com` |
| SMTP fallback (`smtp.office365.com:587`) | Same as THI | Env / OS keyring | Re-auth on SMTP 535 |
| Microsoft Graph | — | — | **Blocked** by THI Conditional Access; not used |

Rules Uni-Co enforces today and will enforce in Phase 2:

- **Credentials never enter the LLM context.** Tools receive a
  reference and resolve it at call time via
  [`agent/credentials.py`](agent/credentials.py).
- **Every tool call is auditable** (redacted line to stdout /
  LangSmith).
- **No retention beyond the session** — checkpointer is in-memory in
  dev; production swaps in `AsyncPostgresSaver` (report §3.3) with
  per-user encryption.
- **Logout-all tool** (planned, Phase 3) revokes every cached session
  at once.

Legal framing (for the pitch): the agent runs *the student's own
credentials* against data they're already entitled to. No scraping of
other users, no aggregation, no retention beyond the session.

---

## Risk register

Condensed from report §7.

| Risk | Likelihood | Impact | Mitigation |
| ---- | ---------- | ------ | ---------- |
| THI API changes mid-hackathon | Low | High | Pin to Neuland's docs; Pydantic models fail loudly; cached fallback responses |
| Moodle WS token blocked | **Confirmed** | Medium | **Already mitigated** — Playwright SSO is the primary path |
| Microsoft Graph blocked | **Confirmed** | Medium | **Already mitigated** — `smtplib` replaces `sendMail`; calendar writes become HiTL |
| Rate-limiting on THI API | Low | Medium | Single-flight + 60 s TTL cache per endpoint per user (Phase 3) |
| Credential leak into prompt | Low | **High** | Tools never serialise secrets; redaction middleware planned; CI prompt inspection |
| Hackathon Wi-Fi can't reach `hiplan.thi.de` | Low | Medium | Mock-server mode + pre-recorded demo trace (Phase 3) |
| Demo creds on stage | Medium | High | Throwaway demo account — never a real student login |
| Bedrock cost overrun in testing | Low | Low | Reply-provided credits; Sonnet only for demo, Haiku in dev |

---

## Phase roadmap

Full detail in report §6. This repo's current position is flagged.

- **Phase 0 — Setup & Foundations ✅** — repo, venv, Bedrock hello-world,
  CI scaffold. Exit: `python -m agent` calls Bedrock. **Shipped.**
- **Phase 1 — Read-Only THI Agent 🔄** — Neuland GraphQL + Moodle
  Playwright live; THI REST skeleton shipped; AG-UI frontend bound to
  the shared graph. **In progress;** waiting on the `X-API-KEY` and
  the four off-campus MCP tools to close out.
- **Phase 2 — Makeathon MVP (supervisor + write actions)** —
  `langgraph-supervisor` over 4 specialist agents, cross-source
  reasoning tools (`plan_study_week`, `where_to_study_now`,
  `lunch_advisor`), `register_for_sports` as the first HiTL write, AWS
  Lambda public URL. **Not started.**
- **Phase 3 — Hardening** — persistent checkpointer, rate-limit cache,
  mock-server mode, OPAC & print-portal Playwright, voice in/out via
  ElevenLabs, proactive notifications.
- **Phase 4 — Multi-university portability** — the `UniversityAdapter`
  protocol; prove the same agent code targets TUM, FAU, etc. by
  swapping the `thi_*` modules.

See [`NEXT_STEPS.md`](NEXT_STEPS.md) for the concrete ordered backlog.

---

## Demo script (≤ 90 s, Phase 2 target)

1. *"What do I have today?"* → merged THI timetable (key pending) +
   Moodle deadlines + mensa menu.
2. *"Where can I study between my 12:00 and 14:00 lectures?"* →
   `thiapp/rooms` + campus map (key pending).
3. *"Sign me up for Thursday volleyball."* → Neuland GraphQL
   `universitySports` → `invitationLink` or `eMail` field → draft →
   **human approval** → `smtplib` SMTP send.
4. *"Print my thesis chapter."* → checks `pcounter`, warns 1.40 €
   left — **asks before sending**.
5. Open the LangGraph visualiser split-screen, highlight the active
   state path.

### Taglines on the table

- **"Uni-Co — your university, on autopilot."**
- **"The first agent that actually logs in."**
- **"Uni-Co — because your university already has an API."**

---

## Utilities

- [`scripts/split_feasibility_report.py`](scripts/split_feasibility_report.py) —
  regenerates the chapter-per-file split under
  [`THI_CoPilot_Feasibility_Report/`](THI_CoPilot_Feasibility_Report/README.md)
  from the canonical
  [`THI_CoPilot_Feasibility_Report.md`](THI_CoPilot_Feasibility_Report.md).
  Run after editing the main file if you want the split to stay in
  sync.

## Credits

- **Data & reverse-engineering:** [Neuland Ingolstadt e.V.](https://github.com/neuland-ingolstadt/neuland.app)
  — the THI student club whose [Neuland Next](https://neuland.app) app
  exposes the GraphQL API and documented the `hiplan.thi.de` endpoints.
- **Hackathon:** [TUM.ai Makeathon 2026](https://makeathon.tum-ai.com/) — Reply Challenge.
- **Cloud:** Reply / AWS Bedrock (Makeathon credits).
- **Stack:** [LangGraph](https://langchain-ai.github.io/langgraph/),
  [CopilotKit](https://copilotkit.ai),
  [Playwright](https://playwright.dev/python/),
  [Anthropic Claude Sonnet 4](https://www.anthropic.com/claude) on
  [Amazon Bedrock](https://aws.amazon.com/bedrock/).
