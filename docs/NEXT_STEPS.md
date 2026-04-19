# Uni-Co — Next steps

Concrete, ordered backlog. Pair with [`PROGRESS.md`](PROGRESS.md) (what's
already shipped) and
[`THI_CoPilot_Feasibility_Report.md`](THI_CoPilot_Feasibility_Report.md)
(the rationale and long-term roadmap).

Items are ordered by dependency + impact: everything in **Now** unblocks
the Makeathon demo; **Phase 2** items are the MVP itself; **Phase 3+**
is post-deadline hardening.

---

## Now — unblock the current build

### N0. Release readiness (current)

Before demo/release, run this quick checklist:

1. Backend up on `127.0.0.1:8000`
2. Frontend up on `localhost:3000` via `frontend/npm run dev`
3. LangGraph dev server up on `localhost:8123`
4. Notes endpoint returns expected state (`configured:true` or `configured:false`)
5. Frontend checks pass:
   - `npx tsc --noEmit`
   - `npm run build`
6. Demo UX checks:
   - help overlay (`?`) works
   - notes panel opens/closes via header `🧠`
   - sports registration interrupt modal appears for `confirm_email`

Current recurrent blockers on Windows:

- wrong working directory (`npm run dev` from repo root)
- stale process locks on ports `3000`, `8000`, `8123`

Recommended quick command:

```powershell
Get-NetTCPConnection -LocalPort 3000,8000,8123 -State Listen |
  Select-Object LocalPort,OwningProcess
```

### N1. Re-sync the local venv (blocks CLI)

The last terminal run showed `ModuleNotFoundError: No module named
'langchain_aws'` when invoking the CLI. The venv drifted from the
`pyproject.toml` after the Phase 1 edits.

```powershell
.\.venv\Scripts\Activate.ps1
pip install -e .
# First time only:
playwright install chromium
```

Verify with:

```powershell
python -m agent "What time is it?"
```

### N2. Confirm the AG-UI frontend boots end-to-end

`npm install ; npm run dev` is currently running. Once it settles:

- Open <http://localhost:3000>. Send "Was gibt es heute in der Mensa?" —
  the chat should stream a mensa answer identical to the CLI.
- If the LangGraph server on :8123 fails, check `uv` is on `PATH` and
  that `frontend/agent/pyproject.toml` resolved the parent `uni-co`
  package via its `[tool.uv.sources]` path dep.

### N3. Lock the Phase 1 wiring with a short CI workflow

One GitHub Actions job that runs on every push — catches regressions
before they reach `main`.

- `.github/workflows/ci.yml` with three steps:
  1. `pip install -e .[dev]`
  2. `ruff check agent tests test_api.py`
  3. `python test_api.py` with only the always-on tests (skip
     anything that requires `THI_*` / `AWS_*` / `RUN_AGENT_SMOKE`).

---

## Phase 1 finishers — close the read-only slice

### P1.1. Unblock the THI REST client

[`agent/thi_rest.py`](agent/thi_rest.py) is ready; it only needs the
`X-API-KEY` header value from Neuland e.V. When the key lands:

1. Paste it into `.env` as `THI_API_KEY=...`.
2. Add `from .thi_rest import THI_TOOLS` to
   [`agent/tools.py`](agent/tools.py) and extend `PHASE_1_TOOLS`.
3. Update the system prompt in
   [`agent/graph.py`](agent/graph.py) — drop the "blocked" sentence for
   timetable / grades / rooms / parking / lecturers.
4. Add a smoke test (`test 23`) that calls `get_personal_data()` and
   asserts `status == 0`.

Contact path: Neuland Ingolstadt e.V. via Discord / GitHub (see
report §4.1).

### P1.2. Off-campus MCP tools (low risk, high optics)

Report §1.4. Drop-in tools with no custom code:

- `langchain-mcp-adapters` is already declared in `pyproject.toml`.
- Add four MCP clients: `youtube_transcript_mcp`, `wikipedia_mcp`,
  `fetch_mcp`, `brave_search_mcp` (needs `BRAVE_API_KEY`).
- Put them behind an optional `[mcp]` extra so CI doesn't fail on
  missing `npx`/`uvx`.
- Register as `MCP_TOOLS` and splice into `PHASE_1_TOOLS`.

### P1.3. LangSmith tracing, for real this time

Flip `LANGSMITH_API_KEY` in `.env` and let
[`agent/config.py`](agent/config.py) re-enable tracing. Worth it for
debugging Moodle Playwright timeouts during the demo.

---

## Phase 2 — Makeathon MVP

The plan in report §6 Phase 2. Ordered so each step is independently
shippable.

### P2.1. `langgraph-supervisor` refactor

Today `build_agent()` returns one flat ReAct agent. The demo shines with
a four-agent supervisor (report §2.4). Create `agent/supervisor.py`
that:

```python
neuland_agent = create_react_agent(model, tools=NEULAND_TOOLS, name="neuland_agent")
moodle_agent  = create_react_agent(model, tools=MOODLE_TOOLS,  name="moodle_agent")
thi_agent     = create_react_agent(model, tools=THI_TOOLS,     name="thi_agent")
web_agent     = create_react_agent(model, tools=MCP_TOOLS,     name="web_agent")

supervisor_graph = create_supervisor(
    agents=[neuland_agent, moodle_agent, thi_agent, web_agent],
    model=model,
    prompt=SUPERVISOR_PROMPT,  # lifted from report §2.4
    output_mode="last_message",
)
```

Then:

- Keep the old flat graph accessible via `build_agent(flat=True)` for
  tests that don't want routing overhead.
- Flip `frontend/agent/main.py` to export the supervisor.
- System prompt explicitly forbids `thi_agent` when `THI_API_KEY` is
  missing (route to a canned "feature unavailable" response instead).

### P2.2. Cross-source reasoning tools

Report §2.2 — these are the "wow" moments of the demo:

| Tool | Files it touches | Notes |
| ---- | ---------------- | ----- |
| `plan_study_week(deadline)` | Moodle deadlines + THI timetable (blocked on key) + free rooms | Start with Moodle-only and a hard-coded 9-17 window until THI REST is live. |
| `where_to_study_now()` | `thiapp/rooms` + current time | Degrades gracefully without the key (say "API not configured"). |
| `lunch_advisor()` | `get_mensa_menu` + user diet profile | Profile stored in `AgentState.user_preferences` — no backend needed. |
| `find_lecturer_slot(name)` | `thiapp/lecturers` + user calendar | Blocked until THI key + until calendar is decided (§4.3 is blocked for Outlook). |

### P2.3. First write action — `register_for_sports`

Pattern from report §2.3. Neuland GraphQL already returns each sport's
`invitationLink` and `eMail`, so no new auth:

1. Extend `get_university_sports` to expose both fields (they already
   are in the shape, confirm).
2. New tool `register_for_sports(sport_id)` that:
   - Fetches the entry.
   - If `invitationLink` is present → return it with a "open this URL
     to register" instruction (no action — user's browser handles it).
   - Else → draft a registration email to the `eMail` field and
     `raise NodeInterrupt` so the supervisor pauses.
3. Wire human-in-the-loop: compile the supervisor with
   `interrupt_before=["neuland_agent"]` (or a narrower registration-only
   subgraph). Frontend already renders CopilotKit HiTL dialogs.
4. Add an `smtplib`-based sender behind the same interrupt. Use a
   hackathon dummy inbox; do not send to real THI sports addresses
   during testing.

### P2.4. Streaming + tool-call visibility in the UI

The AG-UI scaffold already supports it; we just need to configure it:

- In `frontend/src/app/api/copilotkit/[[...slug]]/route.ts`, make sure
  `openGenerativeUI: true` stays on.
- Add `stream_mode="messages"` when invoking the graph for the UI path
  (Neuland tool calls stream tokens fine; Moodle tools are slow and
  will show the "checking Moodle..." spinner).
- Keep `temperature=0.2` in [`agent/graph.py`](agent/graph.py) —
  higher values make demos flaky.

### P2.5. Deploy a public URL

Report §Phase 0 AWS scaffold + Phase 2 demo script:

1. `git clone https://github.com/awslabs/fullstack-solution-template-for-agentcore` into `infra/`.
2. Swap its sample Lambda entry for
   [`agent/server.py`](agent/server.py)'s `handler = Mangum(app)`.
3. `cdk bootstrap` once, then `cdk deploy`.
4. Known gotcha: Lambda has a 15-minute hard timeout — if Moodle SSO
   ever exceeds it, pivot to ECS Fargate (report explicitly calls out
   this trade-off).

### P2.6. Demo script dry-run

Record a ≤ 90-second walkthrough (report §2.6) before submission:

1. "What do I have today?" — mensa + sports + Moodle deadlines.
2. "Sign me up for Thursday volleyball." — supervisor routes to
   `neuland_agent`, drafts email, HiTL approval, send.
3. "Where can I study now?" — fall back gracefully when THI key is
   missing (show the error message is human-readable, not a stack
   trace).
4. Open the LangGraph visualiser split-screen to show the supervisor
   routing in real time.

---

## Phase 3+ — Post-Makeathon (nice-to-have)

### Hardening

- Replace `InMemorySaver` with `AsyncPostgresSaver` (report §3.3).
- Per-tool CloudWatch dashboard + rate-limit guard (60s TTL cache per
  endpoint per user).
- Mock-server mode: record real API responses into fixtures so the
  demo survives a bad hotel Wi-Fi day.

### OPAC library + print.thi.de (report §3.1)

Wrap `agent-browser` (or reuse our existing Playwright patterns) for
the two remaining THI services without REST endpoints.

### Voice interface (report §3.5)

ElevenLabs credits are already in the Makeathon stack. Wire an
`/voice/transcribe` → `/chat` → ElevenLabs TTS pipe.

### Multi-university portability (Phase 4 / §4.1)

Lift the THI-specific bits into a `UniversityAdapter` protocol so the
same agent code targets TUM, FAU, etc. Tree-shake on startup based on
the user's `university` state field (already in
[`agent/state.py`](agent/state.py)).

---

## Open questions (need an answer before coding)

1. **Neuland `X-API-KEY`** — who is the point of contact and what's
   the ETA? All of §1.1 is blocked on this.
2. **Moodle demo account** — should Phase 2 use a real student login
   or a dedicated hackathon account? Impacts `.env` secrets and the
   recorded demo.
3. **Email sender identity** — which inbox do write-actions send from
   during the Makeathon? (SMTP via `smtplib` needs a real mailbox since
   Graph `sendMail` is blocked — report §2.3.)
4. **Frontend branding** — does the demo need THI colours / logo, or
   is the CopilotKit default acceptable?
