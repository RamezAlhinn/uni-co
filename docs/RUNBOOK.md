# Uni-Co Runbook

Setup, run, test and demo instructions. For an overview of the project, see the [README](../README.md).

## Prerequisites

- Python 3.10 or newer (report targets 3.12; 3.10 is supported).
- Node.js 20+ (only required for the `frontend/` chat UI).
- An AWS account with Bedrock access to Claude Sonnet 4 in
  `eu-central-1`.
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

The scaffold in [`frontend/`](../frontend/) runs a Next.js UI at :3000 and
a LangGraph dev server at :8123. The LangGraph server serves the same
`build_agent()` used by the CLI — see
[`frontend/agent/main.py`](../frontend/agent/main.py).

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
[`frontend/src/app/api/copilotkit/[[...slug]]/route.ts`](../frontend/src/app/api/copilotkit/[[...slug]]/route.ts)).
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
   [`scripts/run-agent.bat`](../frontend/scripts/run-agent.bat) /
   [`run-agent.sh`](../frontend/scripts/run-agent.sh) therefore passes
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
python tests/test_api.py             # all upstream reachability checks (1-19)
RUN_AGENT_SMOKE=1 python tests/test_api.py # + agent-level smokes (20-22)
```

The three agent smokes are gated because they cost real Bedrock tokens:

| # | Test                                    | Requires                                |
| - | --------------------------------------- | --------------------------------------- |
| 20 | Neuland tools respond                  | network                                 |
| 21 | Moodle tools respond                   | THI credentials + Playwright browser    |
| 22 | Agent graph end-to-end (mensa query)   | AWS Bedrock + network                   |

---


---

## Running the full stack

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
Set-Location <repo>
uv run uvicorn agent.server:app --host 127.0.0.1 --port 8000 --reload
```

2. Terminal B (frontend only):

```powershell
Set-Location <repo>\frontend
npm run dev
```

3. Open:

- UI: <http://localhost:3000>
- Notes endpoint: <http://127.0.0.1:8000/notes>

#### Important

- Do **not** run `npm run dev` from `<repo>` (no root `package.json`).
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
<repo>/.venv/Scripts/python.exe -m agent "Was gibt es heute in der Mensa?"
```

- Frontend build:

```powershell
Set-Location <repo>\frontend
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

- Running `npm run dev` from `<repo>` fails by design (no root `package.json`).
- If `npm run dev` exits due to stale locks/ports:
  - free `3000` (UI), `8123` (LangGraph), `8000` (backend)
  - retry from `<repo>\frontend`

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

