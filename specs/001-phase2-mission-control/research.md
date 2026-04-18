# Research: Uni-Co Phase 2 — Mission Control

**Date**: 2026-04-18  
**Branch**: `001-phase2-mission-control`

---

## R001 — CopilotKit Interrupt / Human-in-the-Loop API

**Question**: How does `LangGraph interrupt()` reach the frontend?

**Decision**: Use `useInterrupt` hook from `@copilotkit/react-core/v2`.

**Rationale**: CopilotKit v2 exposes `useInterrupt` which listens for
`on_interrupt` custom events emitted by the Python agent. When the Python
side calls `interrupt(payload)`, CopilotKit serialises it as an `on_interrupt`
agent event. The frontend hook captures it after the run finalises and provides
a `resolve(response)` callback. Calling `resolve({ approved: true })` resumes
the graph with that value. This is the official, designed mechanism — no custom
SSE events needed.

**API shape** (confirmed from docs):
```typescript
import { useInterrupt } from "@copilotkit/react-core/v2"

useInterrupt({
  renderInChat: false,  // we want manual placement in our modal
  render: ({ event, resolve }) => (
    <RegistrationModal
      payload={event.value}
      onApprove={(draft) => resolve({ approved: true, draft })}
      onCancel={() => resolve({ approved: false })}
    />
  ),
})
```

**Alternatives considered**:
- `useHumanInTheLoop`: requires the agent to call a named *frontend* tool, not
  a Python `interrupt()`. Wrong mechanism for our case.
- Custom SSE + EventSource: unnecessary — CopilotKit handles this natively.

---

## R002 — Three.js Version Constraint

**Question**: Does CopilotKit v1.56.2 depend on Three.js r128?

**Decision**: NO. Use `three` latest (≥ 0.170.0), `@react-three/fiber` v9,
`@react-three/drei` v10.

**Rationale**: The constitution's r128 invariant was based on an older analysis.
CopilotKit v1.56.2 (`@copilotkit/a2ui-renderer`) has **zero Three.js dependency**.
The frontend package.json confirms no Three.js is installed. Using the latest
versions gives better TypeScript types, better performance, and React 19 compat.

**Constitution amendment required**: The architecture invariants table entry for
Three.js r128 is now factually incorrect. A PATCH amendment is sufficient — the
invariant rationale ("CopilotKit transitive dep") was wrong; the new invariant is
"use latest stable three + fiber v9 + drei v10 compatible matrix."

**Confirmed safe matrix** (npm verified 2026-04-18):
- `three`: 0.175.0 (latest)
- `@react-three/fiber`: 9.6.0
- `@react-three/drei`: 10.7.7
- `@react-spring/three`: 9.7.5 (compatible)

**Alternatives considered**: Sticking to r128 + fiber v8 + drei v9 — would work
but is 2 years behind and misses performance improvements.

---

## R003 — Existing Frontend Structure

**Findings** (confirmed by reading source):
- `@copilotkit/react-core/v2` is already installed — v1.56.2
- `layout.tsx` has `<CopilotKit runtimeUrl="/api/copilotkit" ...>` already
- `src/app/api/copilotkit/[[...slug]]/route.ts` has `graphId: "uni_co"` ✅
- Current `page.tsx` uses `ExampleLayout` + `CopilotChat` — will be replaced
- `layout.tsx` already imports `@copilotkit/react-core/v2` styles — keep it
- No Three.js, Framer Motion, Zustand installed yet

**DO NOT TOUCH**: `src/app/api/copilotkit/[[...slug]]/route.ts` —
already correct (`graphId: "uni_co"`, `AGENT_URL` env var).

**DO NOT TOUCH**: `layout.tsx` CopilotKit wrapper — already correct.
Only modify the `<head>` section if needed (title is already "Uni-Co — THI
Assistant").

---

## R004 — Existing Backend Structure

**Findings** (confirmed by reading source):
- `agent/sports_registration.py` already implements a 3-tool flow:
  `draft_sports_registration_email`, `confirm_sports_email` (not yet confirmed),
  `send_sports_registration_email`. This uses a manual tool-based HiTL pattern
  rather than `interrupt()`.
- **Decision**: Replace the multi-tool HiTL with a single `register_for_sports`
  tool that uses `interrupt()` directly. Simpler, cleaner, matches constitution.
- `agent/tools.py` imports `SPORTS_REGISTRATION_TOOLS` — this will be replaced.
- `agent/graph.py` uses single `create_react_agent` — will be replaced with
  `create_supervisor`.
- `agent/state.py` already has the fields we need — only add `active_interrupt`.

---

## R005 — LangGraph Supervisor API

**Decision**: `langgraph-supervisor >= 0.0.31` with `create_supervisor`.

**Confirmed signature** (from constitution + package docs):
```python
from langgraph_supervisor import create_supervisor

graph = create_supervisor(
    agents=[neuland_agent, moodle_agent, notes_agent, web_agent, thi_agent],
    model=bedrock_model,
    prompt=SUPERVISOR_PROMPT,
).compile(checkpointer=InMemorySaver())
```

Each specialist built with:
```python
from langgraph.prebuilt import create_react_agent

neuland_agent = create_react_agent(
    model=bedrock_model,
    tools=NEULAND_TOOLS,
    name="neuland_agent",
    prompt=NEULAND_PROMPT,
)
```

**Critical**: The compiled graph must be exported as `graph = ...` in
`frontend/agent/src/` (the LangGraph CLI entry point), NOT in `agent/graph.py`.
The existing `frontend/agent/main.py` references the graph. Need to verify.

---

## R006 — MCP Tools Integration

**Decision**: Wire MCP servers into `web_agent` using `langchain-mcp-adapters`.

**Confirmed API** (from package README pattern):
```python
from langchain_mcp_adapters.client import MultiServerMCPClient

async with MultiServerMCPClient({
    "youtube": {"command": "npx", "args": ["mcp-server-youtube-transcript"]},
    "brave": {"command": "npx", "args": ["@modelcontextprotocol/server-brave-search"],
              "env": {"BRAVE_API_KEY": os.environ.get("BRAVE_API_KEY", "")}},
}) as client:
    tools = client.get_tools()
```

**Risk**: MCP tool loading is async and per-session. For the hackathon, a simpler
approach is a stub `web_agent` with only `get_server_time` + `fetch_url` via
`httpx`, and add MCP later. This avoids the async startup complexity.

**HACKATHON RECOMMENDATION**: Skip MCP for now. Add `fetch_url` tool directly.
MCP can be added post-demo.

---

## R007 — Neuland Sports `eMail` Field

**Confirmed** from constitution: the field is `eMail` (capital M, NOT `email`).
The `register_for_sports` tool must access `course["eMail"]`.

---

## R008 — SMTP for Registration

**Confirmed working pattern**:
```python
with smtplib.SMTP("smtp.office365.com", 587) as s:
    s.ehlo()
    s.starttls()
    s.login(from_addr, password)
    s.sendmail(from_addr, course_email, msg.as_string())
del password  # constitution requirement
```

**Risk**: May be blocked if THI enforces MFA on SMTP. Mitigation: test Saturday
morning with Ramez's account before hackathon venue.

---

## R009 — Demo Mode Fallback

**Decision**: Implement `DEMO_MODE=1` env var that bypasses SMTP send and returns
a fake "sent" response. Allows the full demo flow (interrupt → modal → confetti)
without actually sending email. Safe fallback if SMTP is blocked.
