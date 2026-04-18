# Commands to try out Uni-Co

One-page cheat sheet. From the repo root (`Uni-co/`). Assumes a venv
exists and dependencies are installed (`pip install -e .`).

---

## One-time setup

```powershell
# Windows PowerShell — from repo root
python -m venv .venv
.\.venv\Scripts\Activate.ps1
pip install -e .
playwright install chromium
copy .env.example .env
# Edit .env: AWS_* , BEDROCK_MODEL , THI_USERNAME , THI_PASSWORD
# Optional: python scripts/list_bedrock_models.py  → refreshes BEDROCK_MODELS.md
```

```bash
# macOS / Linux
python3 -m venv .venv
source .venv/bin/activate
pip install -e .
playwright install chromium
cp .env.example .env
```

---

## CLI (same graph as the UI)

Activate the venv first, then:

```powershell
# One-shot — Neuland (no THI creds needed)
python -m agent "Was gibt es heute in der Mensa?"

# Sports
python -m agent "Welche Sportkurse gibt es am Donnerstag?"

# Moodle (needs THI_USERNAME / THI_PASSWORD in .env — first run does SSO)
python -m agent "List my Moodle courses"

# Interactive REPL — type messages; `exit` or Ctrl+C to quit
python -m agent
```

---

## HTTP API (FastAPI)

Terminal 1 — start the server:

```powershell
.\.venv\Scripts\Activate.ps1
uvicorn agent.server:app --reload --host 127.0.0.1 --port 8000
```

Terminal 2 — call `/chat`:

```powershell
curl -X POST http://127.0.0.1:8000/chat `
  -H "Content-Type: application/json" `
  -d "{\"message\": \"What's on the mensa menu today?\"}"
```

Health check:

```powershell
curl http://127.0.0.1:8000/health
```

---

## AG-UI + LangGraph (CopilotKit frontend)

Requires **Node 20+** and **`uv`** on `PATH` (the scaffold syncs Python
with `uv` under `frontend/agent/.venv`).

```powershell
cd frontend
copy .env.example .env
npm install
npm run dev
```

Then open **http://localhost:3000** and chat. Wait until the **agent**
terminal shows the server is up (first graph import can take ~10s).

- LangGraph dev server: **http://localhost:8123**
- Next.js UI: **http://localhost:3000**

If the UI shows **Failed to fetch**, see the troubleshooting block in
[`README.md`](README.md) (stable agent uses `--no-reload` in
`scripts/run-agent.bat`).

Optional — run only the UI or only the agent:

```powershell
cd frontend
npm run dev:ui
# other terminal:
npm run dev:agent
```

---

## Connectivity + agent smoke tests

```powershell
.\.venv\Scripts\Activate.ps1
python test_api.py
```

Opt-in smokes (Neuland tools, Moodle if creds set, live Bedrock end-to-end):

```powershell
$env:RUN_AGENT_SMOKE = "1"
python test_api.py
```

```bash
RUN_AGENT_SMOKE=1 python test_api.py
```

---

## Quick Python checks (no full agent)

```powershell
.\.venv\Scripts\Activate.ps1
python -c "from agent.graph import build_agent; g = build_agent(); print(type(g).__name__)"
```

```powershell
python -c "import asyncio; from agent.neuland import get_mensa_menu; print(asyncio.run(get_mensa_menu.ainvoke({}))[:1])"
```

---

## Useful paths

| What | Path |
| ---- | ---- |
| Agent graph + tools | [`agent/graph.py`](agent/graph.py), [`agent/tools.py`](agent/tools.py) |
| Neuland tools | [`agent/neuland.py`](agent/neuland.py) |
| Moodle tools | [`agent/moodle_tools.py`](agent/moodle_tools.py) |
| LangGraph entry for the UI | [`frontend/agent/main.py`](frontend/agent/main.py) |
| Progress log | [`PROGRESS.md`](PROGRESS.md) |
| Roadmap / next steps | [`NEXT_STEPS.md`](NEXT_STEPS.md) |
