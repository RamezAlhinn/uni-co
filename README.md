# Uni-Co: autonomous study assistant for THI Ingolstadt

Uni-Co is a multi-agent AI assistant for students at Technische Hochschule Ingolstadt. It makes live, authenticated calls to the university's systems (Moodle, the Neuland campus API and the student's own notes) and acts on the student's behalf, asking for approval before anything is sent.

Built in 48 hours at the **TUM.ai Makeathon 2026 (Reply Challenge)** by Ramez Alhinn (agent backend) and Omar Salama. The pitch deck is in [`Uni-Co — TUM.ai Makeathon 2026.pdf`](Uni-Co%20%E2%80%94%20TUM.ai%20Makeathon%202026.pdf).

<p align="center">
  <img src="docs/media/uni-co-demo.gif" alt="Uni-Co Mission Control: the student asks for this semester's courses, the Moodle agent answers" width="860">
</p>

<p align="center"><em>Asking for this semester's Moodle courses. <a href="docs/media/uni-co-demo.mp4">Full video (25 s)</a></em></p>

## What it does

| Area | Capabilities | Source |
|---|---|---|
| Campus life | Mensa menu, sports schedule, campus events, announcements, career events | Neuland GraphQL API |
| Sports registration | Drafts the registration email or opens the sign-up link, then waits for the student's approval | Neuland API + human-in-the-loop interrupt |
| Moodle | Enrolled courses, upcoming deadlines, course content | Playwright with Microsoft SSO |
| Personal notes | Search, read, create and append to Logseq notes; extract open TODOs | Local Logseq graph |

Not connected yet: the THI REST API (timetable, grades, rooms), which needs an API key from Neuland Ingolstadt e.V., and Microsoft Graph, which THI's Conditional Access policy blocks. Email falls back to SMTP.

## Architecture

```text
            Next.js "Mission Control" UI (CopilotKit AG-UI, Three.js scene)
                        │                       ▲
                        ▼                       │ streamed tool calls
         FastAPI (SSE)  /  LangGraph server     │ and approval requests
                        │
                Supervisor agent  (AWS Bedrock, Claude Sonnet 4)
       ┌────────────────┼─────────────────┬────────────────┐
       ▼                ▼                 ▼                ▼
 neuland_agent     moodle_agent       notes_agent       web_agent
 GraphQL tools     Playwright + SSO   Logseq tools      utilities
 + registration
```

- **Supervisor routing.** A LangGraph supervisor ([`agent/graph.py`](agent/graph.py)) sends each request to one of four specialist agents. Every specialist is a ReAct agent with its own tools and prompt.
- **Human in the loop.** Write actions, such as a sports registration, pause the graph with `interrupt()`. The UI shows an editable draft, and nothing is sent until the student approves it. `DEMO_MODE=true` simulates the send.
- **Credentials stay out of the model.** Tools read THI credentials from the environment at call time ([`agent/credentials.py`](agent/credentials.py)), so they never enter the LLM context.
- **One graph, three entry points.** The CLI, the FastAPI streaming endpoint and the web UI all use the same `build_agent()`.

## Tech stack

| Layer | Technologies |
|---|---|
| Agents | Python, LangGraph, langgraph-supervisor, AWS Bedrock (Claude Sonnet 4) |
| Integrations | Neuland GraphQL, Playwright (Microsoft SSO), SMTP, Logseq |
| API | FastAPI with server-sent events |
| Frontend | Next.js, CopilotKit (AG-UI), Three.js, Zustand |
| Tooling | uv, pytest, Ruff |

## Quick start

Requirements: Python 3.10+, [uv](https://docs.astral.sh/uv/), Node.js 20+, and AWS credentials with Bedrock access in `eu-central-1`.

```bash
cp .env.example .env            # fill in AWS keys, plus THI credentials for Moodle
uv sync
uv run playwright install chromium

# Terminal 1: backend API on :8000
uv run uvicorn agent.server:app --host 127.0.0.1 --port 8000 --reload

# Terminal 2: UI on :3000 and the LangGraph server on :8123
cd frontend && npm install && npm run dev
```

Try it from the command line:

```bash
uv run python -m agent "What's on the Mensa menu today?"
uv run python -m agent "What are my next Moodle deadlines?"
```

Full setup, troubleshooting, tests and the demo checklist are in the [runbook](docs/RUNBOOK.md).

## Repository layout

```text
agent/      Supervisor graph, specialist agents and tools; FastAPI server
  browser/  Moodle access with the student's own login (Playwright)
frontend/   Next.js Mission Control UI and the LangGraph server entry point
docs/       Runbook, feasibility study, feature inventory
specs/      Feature specifications
tests/      API reachability and end-to-end demo-flow tests
infra/      Deployment placeholder
scripts/    Utilities
```

## Documentation

- [Runbook](docs/RUNBOOK.md): install, run, test and troubleshoot
- [Feature inventory](docs/WHAT_WAS_BUILT.md): every implemented feature with its status
- [Feasibility study](docs/THI_CoPilot_Feasibility_Report.md), also [split by chapter](docs/feasibility/): integration options, authentication design and risks
- [Progress log](docs/PROGRESS.md) and [next steps](docs/NEXT_STEPS.md)

## Credits

- **Campus data:** [Neuland Ingolstadt e.V.](https://github.com/neuland-ingolstadt/neuland.app), whose Neuland Next app provides the GraphQL API.
- **Event:** [TUM.ai Makeathon 2026](https://makeathon.tum-ai.com/), Reply Challenge, with AWS Bedrock credits from Reply.
