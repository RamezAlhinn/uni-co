<!--
SYNC IMPACT REPORT
==================
Version change: (template) → 1.0.0 → 1.0.1
Added sections:
  - Core Principles (8 principles, fully populated)
  - Architecture Invariants
  - Design System
  - Logseq Integration (added in v1.0.1)
  - Security and Compliance
  - Development Workflow
  - Governance
Modified principles: N/A
Removed sections: N/A
Templates status:
  ✅ .specify/templates/plan-template.md — Constitution Check gate is compatible with these principles
  ✅ .specify/templates/spec-template.md — FR-style requirements align with MUST/SHOULD language mandated here
  ✅ .specify/templates/tasks-template.md — Phase structure and parallelism markers are compatible
Deferred TODOs: None — all placeholders resolved.
-->

# Uni-Co Constitution

> "Uni-Co — your university, on autopilot."
>
> This document is the supreme governing law of the Uni-Co project. Every AI
> agent, every developer, every automated tool that reads or writes this
> codebase is bound by it. No implementation decision, shortcut, or
> time-pressure may override what is written here.

## Core Principles

### I. Agent-First, Not Chatbot

Uni-Co is an autonomous agent that reads, reasons, and acts. It is NEVER a
passive question-answering system. Every feature MUST be framed as an action the
agent performs on behalf of the student, not a response the system delivers on
demand.

- Every new capability MUST be expressed as a LangChain tool registered in
  `agent/tools.py` or a specialist sub-agent wired through the supervisor.
- Tools MUST return structured, machine-readable data. Human-readable
  formatting happens in the agent reasoning layer, not inside tool functions.
- The agent's five confirmed demo steps (mensa, sports, courses, deadlines,
  registration) MUST remain working at all times. Any commit that breaks a
  confirmed-working demo step MUST be reverted immediately.

**Rationale**: The core pitch is "The first agent that actually logs in." If
the system degrades into a chatbot wrapper it loses its entire value proposition
and differentiates from nothing.

### II. Credential Containment (NON-NEGOTIABLE)

Student credentials MUST never enter LLM prompt context, log files, error
messages, or any artifact persisted beyond the authenticated session.

- All credentials load from environment variables at tool call time via
  `agent/credentials.py`. No credential may be stored in a variable that
  outlives its immediate use.
- After `smtplib.login()`, the password variable MUST be immediately deleted:
  `del password`.
- Playwright session state lives in `~/.uni-co/moodle_state.json`, which is
  gitignored and MUST never be committed.
- Audit log lines MUST redact any credential with `[REDACTED]`.
- AWS keys MUST exist only in `.env` (gitignored) or AWS Secrets Manager in
  production. Hardcoding is grounds for immediate PR rejection.

**Rationale**: THI students are trusting the system with their institutional
credentials. A single credential leak permanently destroys user trust and the
viability of the project.

### III. Human-in-the-Loop for All Write Actions

Every action that modifies state in an external system MUST pause via
`LangGraph interrupt()` and receive explicit user confirmation before
executing.

Write actions that unconditionally require interrupt:
- Sending email via SMTP
- Submitting a sports registration
- Any calendar write operation
- Any print portal submission
- Any form POST that creates or modifies a university record

Read-only tool calls (GET requests, GraphQL queries, Playwright scrapes that
do not submit forms) are exempt and MUST NOT interrupt.

**Rationale**: Human-in-the-loop is both a safety requirement (irreversible
actions need consent) and a demo asset (the confirmation modal is a visible
trust signal for judges and users alike).

### IV. EU Inference Profiles Only

All AWS Bedrock LLM calls MUST use `eu.anthropic.*` model IDs. The EU
inference profile guarantees that all student data processed by the LLM stays
within EU data centres.

- Primary model: `eu.anthropic.claude-sonnet-4-5-20251001-v1:0`
- Fallback model: `eu.anthropic.claude-sonnet-4-20250514-v1:0`
- Dev/cost-saving model: `eu.anthropic.claude-haiku-4-5` (explicit opt-in
  only, never the default)
- Region: `eu-central-1` — hardcoded in `agent/config.py`, MUST NOT change.
- Non-EU Bedrock inference profile IDs MUST be rejected in code review.

**Rationale**: GDPR and institutional trust. THI cannot endorse a tool that
routes German student data to US data centres.

### V. Architecture Invariants

The following values are immutable constants. Any change to them requires a
MAJOR constitution revision and explicit approval by both team members.

| Invariant | Value | Impact if changed |
|---|---|---|
| LangGraph graph ID | `uni_co` | Breaks CopilotKit frontend entirely |
| LangGraph CLI port | `8123` | Breaks CopilotKit `AGENT_URL` config |
| Next.js port | `3000` | Breaks all frontend references |
| FastAPI port | `8000` | Breaks all API client configs |
| Three.js version | `0.128.0` (r128) | Breaks shader/geometry API; fiber+drei must match |
| @react-three/fiber | `v8.x` (8.17.10) | Must match Three r128; fiber v9 requires three>=0.154 |
| @react-three/drei | `v9.x` (9.122.0) | Must match fiber v8; drei v10 requires fiber v9 |
| CopilotKit route | `src/app/api/copilotkit/` | DO NOT MODIFY |
| Bedrock region | `eu-central-1` | Breaks EU data residency |

`frontend/src/app/api/copilotkit/` MUST NOT be modified. Build around it.

**Rationale**: These values are referenced in multiple files across the stack.
Silent mutations cause hard-to-trace runtime failures that cost hours to debug,
especially under hackathon time pressure.

### VI. Toolchain Discipline

- Python dependencies MUST be managed with `uv`. `pip install` for project
  dependencies is FORBIDDEN. The only valid command is `uv add <package>`.
- Frontend dependencies MUST be managed with `npm`.
- Python runtime: 3.12. No feature that requires 3.13+ MUST be used.
- The `deepagents` extra (`pip install -e .[deep]`) is optional. Code MUST
  gracefully fall back to `create_react_agent` when `deepagents` is absent.
- All new Python tools MUST be registered in `agent/tools.py`. No tool MUST
  be instantiated ad-hoc inside graph construction.

**Rationale**: Consistent toolchain prevents "works on my machine" failures.
Under hackathon conditions, environment divergence is fatal.

### VII. Security by Design

The system MUST comply with OWASP Top 10 controls applicable to an agentic
system. Specific requirements:

- No cross-user state. `thread_id` in LangGraph MUST equal `user_id`. One
  student's session MUST never access another's cached state.
- Input to tools MUST be validated via Pydantic models at system boundaries
  (tool input schemas). No raw string interpolation into HTTP requests.
- No credentials, PII, or session tokens in URL parameters or query strings.
- SMTP connections MUST use STARTTLS (`smtp.office365.com:587`). Plain SMTP
  is FORBIDDEN.
- JWT tokens, if implemented, MUST use HttpOnly cookies. LocalStorage JWT is
  FORBIDDEN.
- Tokens stored to disk MUST use AES-256-GCM encryption via `cryptography`.
- Rate limiting: 60 agent queries per hour per user in production.

THI legal posture: The agent runs the student's own credentials against data
they are already entitled to access. No aggregation across users. No retention
beyond the session. This mirrors the Neuland Next operating posture accepted
by THI since 2021.

**Rationale**: Institutional adoption requires provable security. Student
credentials are the highest-sensitivity data the system handles.

### VIII. Design System Fidelity

The visual language is a first-class product requirement. Deviation from the
design system is a bug, not a style preference.

**Color palette (non-negotiable)**:

| Token | Value | Usage |
|---|---|---|
| Primary accent | `#AAFF00` | Success, active state, CTA |
| Background | `#0A0A0A` | Page background |
| Surface | `rgba(255,255,255,0.03)` | Cards, panels |
| Surface hover | `rgba(255,255,255,0.06)` | Interactive surface |
| Border default | `rgba(255,255,255,0.06)` | Inactive borders |
| Border active | `rgba(170,255,0,0.25)` | Active/focused border |
| Error | `#FF4444` | Errors, locked integrations |
| Warning | `#FFB800` | Warnings, pending state |
| Muted text | `#888888` | Secondary copy |
| Personal/notes | `#8B5CF6` | Logseq layer only |

**Typography**:
- Agent output and code: JetBrains Mono
- UI elements and copy: Inter
- Permitted weights: 400, 500, 700, 800. Weight 600 is FORBIDDEN.

**Motion rules**:
- Dark mode only. No light mode. No exceptions.
- 60 fps target on mid-range laptop (MacBook M1 baseline).
- Every animation MUST communicate state. Decorative-only animation is FORBIDDEN.
- Three.js scene: building main `#1A1A2E`, grid `rgba(170,255,0,0.08)`,
  particles `#AAFF00` at 0.4–0.8 opacity.

**Rationale**: UI/UX is 25% of the judging criteria. Inconsistent visual design
signals lack of craftsmanship and directly costs points.

## Architecture Invariants Reference

The five confirmed-working demo steps are the primary acceptance test for
the entire system. They MUST be verified before any presentation.

1. `"Was gibt es heute in der Mensa?"` → Neuland GraphQL → real food data
2. `"Welche Sportkurse gibt es am Donnerstag?"` → Neuland GraphQL → real sports
3. `"Liste meine Kurse"` → Playwright SSO → Moodle → real enrolled courses
4. `"Welche Deadlines habe ich?"` → Playwright SSO → Moodle calendar
5. `"Melde mich für Volleyball an"` → interrupt() → confirmation → SMTP send

Blocked integrations (THI REST API, Microsoft Graph) MUST be kept as
ready-to-activate skeletons. No blocked integration MUST be removed from the
codebase. The unlock path MUST remain documented in `agent/thi_rest.py`.

Neuland GraphQL field names that are confirmed correct and MUST NOT be changed
by anyone guessing based on older documentation:
- Array of meals: `meals` (NOT `dishes`)
- Nutrition carbohydrates field: `carbs` (NOT `carbohydrates`)
- Energy: use `kcal` and `kj` (no `energy` field)
- Sports contact field: `eMail` (capital M — NOT `email`)

## Design System

See Principle VIII for the full design token table. Additional rules:

- Glass morphism (`backdrop-filter: blur`) applies to all overlays and cards.
- Scanline texture applies to the chat panel for terminal depth effect.
- Three.js `RoundedBox`, `Text`, `OrbitControls` from `@react-three/drei v9.x`.
- All state transitions in the 3D scene MUST use `@react-spring/three`.
- The sports registration modal MUST trigger confetti (`canvas-confetti`) and
  turn the relevant card `#AAFF00` on confirmed success.

## Logseq Integration

Logseq stores all notes as plain `.md` files in a local graph folder on disk.
Three integration paths exist; the recommended approach for the hackathon is
Path C.

**RECOMMENDED — Path C: Custom Python tools** (`agent/notes_tools.py`)

Zero extra dependencies. Works immediately. Most control over output
formatting. Simplest to debug under time pressure.

```python
@tool
async def search_notes(query: str) -> str:
    """Search Logseq notes by content."""
    graph_path = Path(os.environ["LOGSEQ_GRAPH_PATH"])
    results = []
    for md_file in graph_path.rglob("*.md"):
        content = md_file.read_text(encoding="utf-8")
        if query.lower() in content.lower():
            results.append({
                "title": md_file.stem,
                "path": str(md_file),
                "preview": content[:300]
            })
    return json.dumps(results[:10])

@tool
async def read_note(title: str) -> str:
    """Read a specific Logseq note by title."""
    graph_path = Path(os.environ["LOGSEQ_GRAPH_PATH"])
    matches = list(graph_path.rglob(f"{title}.md"))
    if not matches:
        return f"Note '{title}' not found."
    return matches[0].read_text(encoding="utf-8")

@tool
async def get_todos() -> str:
    """Get all TODO items from Logseq notes."""
    graph_path = Path(os.environ["LOGSEQ_GRAPH_PATH"])
    todos = []
    for md_file in graph_path.rglob("*.md"):
        content = md_file.read_text(encoding="utf-8")
        for line in content.split("\n"):
            if "TODO" in line or "- [ ]" in line:
                todos.append({"note": md_file.stem, "todo": line.strip()})
    return json.dumps(todos[:50])
```

Register all three tools in `DEFAULT_TOOLS` alongside Neuland and Moodle.
Add to `.env`: `LOGSEQ_GRAPH_PATH=/path/to/your/logseq/graph/pages`
Add to `notes_agent` tool list in Phase 2 supervisor.
Add purple `#8B5CF6` NOTES card to the Three.js scene (see Design System).

**Path A: Official MCP server** (verify availability first)

Run `npx opensrc logseq/logseq` and check whether `@logseq/mcp-server`
exists as an npm package. If confirmed:

```json
{
  "logseq": {
    "command": "npx",
    "args": ["@logseq/mcp-server"],
    "env": { "LOGSEQ_GRAPH_PATH": "${LOGSEQ_GRAPH_PATH}" }
  }
}
```

Wire via `langchain-mcp-adapters`. Install with
`npm install -g @logseq/mcp-server`.

**Path B: Filesystem MCP server** (fallback — always works)

`@modelcontextprotocol/server-filesystem` pointed at the graph folder.
Exposes `read_file`, `list_directory`, `search_files` over plain `.md` files.

```json
{
  "logseq_fs": {
    "command": "npx",
    "args": ["@modelcontextprotocol/server-filesystem", "${LOGSEQ_GRAPH_PATH}"]
  }
}
```

Install with `npm install -g @modelcontextprotocol/server-filesystem`.
Wire via `langchain-mcp-adapters` in the `web_agent` specialist.

## Security and Compliance

Beyond Principle VII, the following compliance requirements apply:

- THI username normalisation before ANY API call: strip `@thi.de`, lowercase,
  strip whitespace. Example: `"Ramez.Alhinn@THI.de"` → `"ramez.alhinn"`.
- LangSmith tracing is optional (set `LANGSMITH_API_KEY` in `.env`). When
  enabled, tool inputs MUST be scrubbed of credentials before transmission.
- Production deployment target: ECS Fargate (NOT Lambda — Playwright requires
  persistent Chrome, Lambda 15-min timeout is incompatible).
- AWS Account: `<aws-account-id>`, region `eu-central-1`. No other AWS region
  MUST be used without a MAJOR constitution amendment.
- `.env` is gitignored. `~/.uni-co/` is gitignored. No exceptions.

## Development Workflow

**Running the project** (see `docs/TRYOUT.md` for full instructions):

```
# Backend CLI
python -m agent "Was gibt es heute in der Mensa?"

# FastAPI server
uvicorn agent.server:app --reload --host 127.0.0.1 --port 8000

# Full stack (frontend + LangGraph)
cd frontend && npm run dev
# LangGraph CLI at :8123, Next.js at :3000
```

**Test suite**: `python test_api.py` (unit/integration).
`RUN_AGENT_SMOKE=1 python test_api.py` enables live Bedrock tests.

**Constitution Check** (gate that MUST pass before any new feature plan):
- [ ] Does this feature require a write action? → interrupt() planned?
- [ ] Does this feature send data to an LLM? → credentials scrubbed?
- [ ] Does this feature add a tool? → registered in `agent/tools.py`?
- [ ] Does this feature touch the CopilotKit route? → STOP. It MUST NOT.
- [ ] Does this feature add a Bedrock call? → `eu.anthropic.*` model confirmed?
- [ ] Does this feature add a dependency? → `uv add` used, not `pip install`?
- [ ] Does this feature affect demo steps 1–5? → all 5 re-tested after change?

## Governance

This constitution supersedes all other project documentation, README files,
inline comments, and verbal agreements.

**Amendment procedure**:

1. PATCH (clarifications, wording): Either team member may amend directly,
   increment patch version, update `LAST_AMENDED_DATE`.
2. MINOR (new principle or section): Both team members MUST agree. Increment
   minor version. Update all affected templates.
3. MAJOR (removal of a principle, redefinition of an invariant): Both team
   members MUST agree. Full template propagation check MUST be performed.
   Document migration path for any code that relied on the removed rule.

**Version policy**: MAJOR.MINOR.PATCH — semantic versioning as above.

**Compliance review**: Every plan.md MUST include a Constitution Check section
(see template). Any item that cannot be checked off MUST block implementation
until resolved or constitution is amended.

**Runtime guidance**: See `CLAUDE.md` and `frontend/CLAUDE.md` for AI agent
runtime development guidance compatible with this constitution.

---

**Version**: 1.0.1 | **Ratified**: 2026-04-18 | **Last Amended**: 2026-04-18
