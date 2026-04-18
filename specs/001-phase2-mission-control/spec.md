# Feature Specification: Uni-Co Phase 2 — Mission Control for Student Life

**Feature Branch**: `001-phase2-mission-control`
**Created**: 2026-04-18
**Status**: Draft

## User Scenarios & Testing *(mandatory)*

### User Story 1 — Sports Registration End-to-End (Priority: P1)

A student asks Uni-Co to register them for a sports course. The agent finds
the course, drafts a German registration email, presents it for approval, and
sends it via the student's THI email on confirmation. A confetti burst and the
sports card turning lime green confirm success.

**Why this priority**: This is demo step 4 — the single most impressive live
action the agent performs. It proves the agent can act, not just report. It is
the primary differentiator for the Innovation and UI/UX criteria.

**Independent Test**: Can be tested in isolation with a known sport ID from
the Neuland GraphQL query. Requires THI_USERNAME, THI_PASSWORD in `.env` and
SMTP access to smtp.office365.com:587. Delivers complete value as a standalone
registration flow.

**Acceptance Scenarios**:

1. **Given** the agent has found a sports course with an `eMail` field,
   **When** the student confirms the drafted email in the registration modal,
   **Then** the email is sent via SMTP, a success message returns, the sports
   card lights up lime, and confetti fires.

2. **Given** a sports course that has an `invitationLink` but no `eMail`,
   **When** the agent encounters it,
   **Then** `interrupt()` is raised with the link URL and the frontend shows
   an "Open Registration Link" CTA instead of an email draft.

3. **Given** a sports course where `requiresRegistration` is `false`,
   **When** the agent encounters it,
   **Then** no interrupt is raised — the agent returns location, time,
   and weekday with "just show up" instructions.

4. **Given** the student types "Abbrechen" or clicks the cancel button,
   **When** the interrupt is dismissed,
   **Then** no email is sent and the modal slides down cleanly.

5. **Given** SMTP authentication fails,
   **When** a send is attempted,
   **Then** the agent returns a clear error; the THI password variable is
   deleted from memory regardless of success or failure.

---

### User Story 2 — Mission Control UI Transforms the Experience (Priority: P2)

A student opens Uni-Co and sees a split-panel interface: a dark streaming chat
on the left and a live 3D campus scene on the right. As they query the agent,
the corresponding data card lights up, particles flow to it from the campus
building, and the camera glides toward the active card. Tool calls are visible
as inline cards in the chat and in the scrolling activity feed at the bottom.

**Why this priority**: UI/UX is 25% of the judging criteria. The 3D campus
scene is the single visual element no other team will have. Without it the
product is a competent chatbot; with it, it is a product.

**Independent Test**: The Three.js scene can be rendered without any backend.
All card states can be triggered via the Zustand store directly. The scene is
demonstrable independently of the agent.

**Acceptance Scenarios**:

1. **Given** the app loads with credentials configured,
   **When** no query has been made,
   **Then** the 3D campus scene auto-rotates, the prompt suggestions grid
   is shown, and no card is highlighted.

2. **Given** the student sends "Was gibt es heute in der Mensa?",
   **When** the `get_mensa_menu` tool starts,
   **Then** the mensa card pulses, scales up slightly, a point light glows
   around it, and 40 flow particles travel from the building to the card.

3. **Given** the tool call completes,
   **When** the result is returned,
   **Then** the tool call card in the chat shows "✓ [duration]ms" in lime,
   a pill appears in the activity feed, and the mensa card stays lit for 2s.

4. **Given** the THI API card is visible,
   **When** any state is checked,
   **Then** the card always shows a red pulsing border — it never activates
   and never turns green, regardless of any event.

5. **Given** a user is on a low-power GPU,
   **When** the scene renders,
   **Then** frame rate is measured and particle count is reduced automatically
   to maintain at least 30fps (graceful degradation).

---

### User Story 3 — Personal Knowledge Layer via Logseq Notes (Priority: P3)

A student asks "Suche in meinen Notizen nach Computer Vision" and the agent
searches their local Logseq vault, returns matching note titles and previews,
and optionally reads full note content. The notes card in the 3D scene pulses
purple to visually distinguish the personal layer from university data.

**Why this priority**: The Logseq integration is the unique differentiator —
no competitor has a "second brain" integration. It unlocks the most powerful
pitch line and the bonus demo step. It has zero external dependencies (pure
filesystem), so it is low-risk to implement.

**Independent Test**: Can be tested by setting `LOGSEQ_GRAPH_PATH` to any
folder containing `.md` files and querying `search_notes`. Delivers value
independently without needing any university API.

**Acceptance Scenarios**:

1. **Given** `LOGSEQ_GRAPH_PATH` points to a valid Logseq pages folder,
   **When** a student asks to search notes by keyword,
   **Then** `search_notes` returns up to 10 matching notes with title and
   300-character preview.

2. **Given** a student asks "Was sind meine offenen Todos?",
   **When** `get_todos` runs,
   **Then** all lines containing "TODO" or "- [ ]" across all notes are
   returned with their source note title (max 50 results).

3. **Given** `LOGSEQ_GRAPH_PATH` is not set in the environment,
   **When** any notes tool is called,
   **Then** the agent returns a clear message asking the student to configure
   the path, rather than crashing.

4. **Given** a note title contains special characters,
   **When** `read_note` is called,
   **Then** the file is found and read correctly (UTF-8 encoding).

---

### User Story 4 — Multi-Agent Supervisor Routes Intelligently (Priority: P4)

A student asks a question that spans multiple data sources ("What's on the
mensa today and when is my next Moodle deadline?"). The supervisor routes to
`neuland_agent` and `moodle_agent` in sequence, merges the responses, and
presents a unified answer. The two corresponding cards light up in succession.

**Why this priority**: Multi-agent architecture is mentioned in the pitch as
evidence of ambition and depth. It also makes the system genuinely more
capable. However, the single-agent demo steps must work first.

**Independent Test**: Can be tested with the LangGraph CLI by sending a
cross-source query and verifying both agents are called via tool history.

**Acceptance Scenarios**:

1. **Given** a query about mensa food,
   **When** the supervisor receives it,
   **Then** it routes to `neuland_agent` only — `moodle_agent` is not called.

2. **Given** a cross-source query ("mensa + deadlines"),
   **When** the supervisor receives it,
   **Then** both `neuland_agent` and `moodle_agent` are called and their
   responses are merged into a single coherent answer.

3. **Given** a query about personal notes,
   **When** the supervisor receives it,
   **Then** it routes to `notes_agent`, the Logseq tools are invoked, and
   the notes card lights up purple in the 3D scene.

4. **Given** the graph is compiled and exported,
   **When** `langgraph-cli` starts,
   **Then** the graph ID is `uni_co` (unchanged — no config changes needed).

---

### User Story 5 — Onboarding for First-Time Setup (Priority: P5)

A student who has not yet configured credentials sees an animated onboarding
screen with a credential form. After entering their THI username, password, and
optionally their Logseq path, the app connects and transitions into the Mission
Control layout.

**Why this priority**: Required for the demo to be runnable by anyone, not just
the team. Lower priority because the hackathon judges will use a pre-configured
instance.

**Independent Test**: Can be tested by removing credentials from `.env` and
loading the app fresh.

**Acceptance Scenarios**:

1. **Given** `GET /health` reports credentials not configured,
   **When** the app loads,
   **Then** the onboarding screen is shown instead of Mission Control.

2. **Given** the student fills in credentials and clicks "Connect →",
   **When** the backend confirms the credentials,
   **Then** particles spiral inward and the main app mounts.

---

### Edge Cases

- What happens when Neuland GraphQL is unavailable? → Agent returns a graceful
  error; the mensa/sports/events cards do not light up; no crash.
- What happens when a sport has neither `eMail` nor `invitationLink`?
  → Agent returns a message directing the student to thi.de/en/service/sports/
  directly. No interrupt is raised.
- What happens when the Logseq graph path contains no `.md` files?
  → `search_notes` returns an empty result with a descriptive message.
- What happens when SMTP fails mid-send? → Agent catches the exception,
  reports failure, deletes the password variable regardless.
- What happens when the student submits from the registration modal but the
  backend is unreachable? → The frontend shows an error state within the modal;
  the modal does not auto-close.
- What happens when `activeCard` changes rapidly (multiple tools in parallel)?
  → The last activated card wins; the 2-second hold timer resets for each.

---

## Requirements *(mandatory)*

### Functional Requirements

**Backend — Multi-Agent Supervisor:**

- **FR-001**: The system MUST replace the single ReAct agent with a
  `langgraph-supervisor` multi-agent system exposing five specialist agents:
  `neuland_agent`, `moodle_agent`, `notes_agent`, `web_agent`, `thi_agent`.
- **FR-002**: The compiled supervisor graph MUST export as `graph` with graph
  ID `uni_co` — no change to `langgraph.json` or `route.ts` is permitted.
- **FR-003**: The supervisor MUST route to the correct specialist based on
  query intent, responding in the same language the student uses.
- **FR-004**: The supervisor MUST use `InMemorySaver` as the checkpointer for
  the hackathon demo.

**Backend — Sports Registration:**

- **FR-005**: The system MUST implement `register_for_sports(sport_id: str)`
  as a LangChain tool registered in `neuland_agent`.
- **FR-006**: The tool MUST call `LangGraph interrupt()` before sending any
  email or opening any registration URL — no write action occurs without
  explicit user approval.
- **FR-007**: When registering by email, the system MUST use SMTP via
  `smtp.office365.com:587` with STARTTLS, from `THI_USERNAME@thi.de`.
- **FR-008**: The SMTP password variable MUST be deleted immediately after
  `smtplib.login()` succeeds or fails.
- **FR-009**: The email draft MUST be in German, addressed formally, include
  course title, weekday, time range, and location.

**Backend — Logseq Notes Tools:**

> **Hackathon MVP**: FR-010–013 are BONUS scope — implement only after all CRITICAL tasks
> pass. These are the first to cut if behind schedule. See tasks.md cut order.

- **FR-010**: The system MUST implement five tools in `agent/notes_tools.py`:
  `search_notes`, `read_note`, `get_todos`, `get_recent_notes`,
  `get_tagged_notes`.
- **FR-011**: All notes tools MUST read from `LOGSEQ_GRAPH_PATH` environment
  variable. If the variable is unset or the path does not exist, tools MUST
  return a descriptive error message rather than crashing.
- **FR-012**: All file reads MUST use UTF-8 encoding. No tool MUST assume ASCII.
- **FR-013**: Notes tools MUST be registered in `agent/tools.py` as
  `NOTES_TOOLS` and assigned to `notes_agent`.

**Backend — MCP Web Tools:**

> **Hackathon MVP**: FR-014–015 are BONUS scope — implement only after B1, B2, B3 pass.
> Cut before notes tools if running short on time. See tasks.md cut order.

- **FR-014**: The system MUST wire at least the following MCP servers into
  `web_agent` via `langchain-mcp-adapters`: YouTube Transcript, Brave Search
  (requires `BRAVE_API_KEY`), Wikipedia, arXiv, Fetch.
- **FR-015**: `web_agent` MUST function (with reduced tools) even when
  `BRAVE_API_KEY` is not set.

**Backend — FastAPI SSE Events:**

- **FR-016**: The `/chat` SSE endpoint MUST emit structured events with types:
  `tool_start`, `tool_end`, `tool_error`, `interrupt`, `thinking`, `done`.
  *(Phase 1 dev endpoint only. Phase 2 CopilotKit integration uses the LangGraph CLI
  AG-UI stream at port 8123 exclusively — `agent/server.py` is NOT modified in Phase 2.)*
- **FR-017**: The `interrupt` event payload MUST include: `action`,
  `sport_title`, `weekday`, `startTime`, `endTime`, `location`, and either
  `to` + `subject` + `draft` (for email) or `url` (for link).
  *(Delivered via LangGraph AG-UI interrupt protocol, not FastAPI SSE.)*

**Frontend — Layout:**

- **FR-018**: The app MUST render a fixed full-viewport split-panel layout:
  40% left (Brain Panel), 60% right (Campus Panel), 48px header, 52px
  activity feed — no browser scrollbars visible.
- **FR-019**: Minimum supported viewport width is 1280px.

**Frontend — Brain Panel:**

- **FR-020**: User messages MUST be right-aligned with lime-tinted glass
  background; agent messages MUST be left-aligned in JetBrains Mono with
  typewriter reveal at 8ms per character.
- **FR-021**: Tool call cards MUST appear inline in the message flow, showing
  tool name, icon, input JSON, status (running/done/error), and duration.
- **FR-022**: An empty state with 4 suggested prompt pills MUST be shown when
  no messages exist.

**Frontend — Campus Panel:**

- **FR-023**: The Campus Panel MUST contain a Three.js Canvas rendering the
  THI building cluster, 6 floating data cards, instanced particle system
  (≥200 ambient particles), and flow particles triggered by tool activation.
- **FR-024**: The Three.js version MUST be pinned at `0.128.0` (r128).
  `@react-three/fiber` MUST be `v8.x`. `@react-three/drei` MUST be `v9.x`.
- **FR-025**: Cards MUST animate between idle and active states: scale spring,
  border emissive glow, and proximity point light.
- **FR-026**: The THI API card MUST always show a red pulsing border and MUST
  never enter an active state regardless of any tool call.
- **FR-027**: The notes card MUST use purple (`#8B5CF6`) for its active state,
  distinct from the lime (`#AAFF00`) used by all other cards.
- **FR-028**: Camera MUST spring-animate to a card-specific preset position
  when `activeCard` is non-null, and return to idle position when null.

**Frontend — Registration Modal:**

- **FR-029**: The registration modal MUST render as a full-screen backdrop with
  spring-animated bottom-sheet card containing sport details, editable email
  draft textarea, "Senden ✓" and "Abbrechen" buttons.
- **FR-030**: On approval, `canvas-confetti` MUST fire with colors `['#AAFF00',
  '#ffffff', '#00ff88']` and the sports card MUST permanently stay lime.
- **FR-031**: The modal MUST close automatically 2000ms after successful send.

**Frontend — Activity Feed:**

- **FR-032**: The activity feed SHOULD display a horizontal scrolling strip of
  pill-shaped tool call history entries showing tool name, status dot,
  duration, and time. *(Bonus feature — implement only after all CRITICAL tasks pass.)*
- **FR-033**: Clicking a pill SHOULD open a bottom-sheet drawer (300px height)
  showing full input/output JSON with syntax highlighting. *(Bonus feature — depends on FR-032.)*

**Frontend — State:**

- **FR-034**: The Zustand store (`scene-store.ts`) MUST be the single source
  of truth connecting CopilotKit tool events to the Three.js scene.
- **FR-035**: The `TOOL_TO_CARD` map MUST route all known tool names to their
  corresponding card name.

### Key Entities

- **ToolHistoryEntry**: A record of a single tool invocation — id, tool name,
  duration, status, timestamp, input, output.
- **InterruptPayload**: The structured data passed from agent to frontend when
  a write action requires approval — action type, sport details, email fields.
- **SceneCard**: The set of possible active card identifiers —
  `mensa | sports | moodle | events | notes | thi | null`.
- **SportsRegistration**: The outcome of a confirmed registration — email sent
  to course contact, confirmation returned to agent.

---

## Success Criteria *(mandatory)*

### Measurable Outcomes

- **SC-001**: All five original Phase 1 demo steps work end-to-end live with
  real data before Sunday April 19, 2026 at presentation time.
- **SC-002**: Demo step 4 (sports registration) completes the full flow —
  agent finds course → interrupt fires → modal appears → user approves →
  email sends → confetti → card stays green — in under 30 seconds.
- **SC-003**: The Three.js scene renders at ≥60fps on a MacBook M1 with all
  200 ambient particles and flow particles active.
- **SC-004**: The full-stack build (`npm run build`) passes with zero errors
  and zero console errors in the production build.
- **SC-005**: A cross-source query ("mensa today + my next deadline") causes
  both the mensa and moodle cards to light up in sequence.
- **SC-006**: The Logseq notes search returns relevant results within 2 seconds
  for a vault of up to 500 `.md` files.
- **SC-007**: The registration modal appears within 500ms of the interrupt
  event being emitted by the backend.
- **SC-008**: No student credential (username, password, session token) appears
  in any log line, error message, or SSE event payload.

---

## Assumptions

- The student's device has an active internet connection at demo time.
- AWS Bedrock credentials (`AWS_ACCESS_KEY_ID`, `AWS_SECRET_ACCESS_KEY`) are
  available before the presentation, delivered at the Saturday AWS workshop.
- Moodle Playwright SSO session remains valid for the duration of the demo
  without requiring re-login (session cached at `~/.uni-co/moodle_state.json`).
- The THI SMTP server (`smtp.office365.com:587`) allows outbound email from
  the student's THI account during the demo without rate-limiting.
- The Logseq graph path is configured and accessible on the demo machine.
- The THI API key does not arrive before Sunday, so `thi_agent` remains a
  visible-but-locked skeleton throughout the demo — this is intentional and
  is used as a pitch asset showing honest depth.
- The CopilotKit runtime (`frontend/src/app/api/copilotkit/`) is not modified
  in Phase 2; the integration builds around it.
- Three.js r128 remains the required version for CopilotKit compatibility;
  upgrading to r140+ is out of scope.
- The registration email target (sports course contact) has a functioning
  inbox and the THI SMTP relay does not spam-block it.
- Demo mode (Ctrl+D) with pre-filled answers is a backup only; the primary
  demo uses live data.
