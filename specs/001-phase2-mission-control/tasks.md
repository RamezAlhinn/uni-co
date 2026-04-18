# tasks.md — Uni-Co Phase 2: Mission Control for Student Life

**Feature**: `001-phase2-mission-control`  
**Deadline**: Sunday 10:00 AM  
**Generated**: 2026-04-18 ~19:30  
**Team**: Ramez (backend) · Omar (frontend)  
**Remaining time**: ~14.5 hours

> **RULE**: All [BONUS] tasks are frozen until every [CRITICAL] task in Phase E (E7) passes 3 consecutive clean demo runs.

---

## PHASE A — FOUNDATION
**Target**: Done by 20:30 · Both work in parallel, no cross-dependencies.

---

```
ID: A-R1
OWNER: RAMEZ
PHASE: A
PRIORITY: CRITICAL
ESTIMATE: 15min
DEPENDS ON: NONE
TITLE: Verify AWS Bedrock credentials work end-to-end
DESCRIPTION:
  1. Check scripts/verify_bedrock.py exists. If missing, create it:
     - Import boto3, langchain_aws
     - Instantiate ChatBedrockConverse with model "eu.anthropic.claude-3-5-sonnet-20241022-v2:0"
     - Send a single "Hello" message, print the response text
  2. Run: py scripts/verify_bedrock.py (or python if py not found)
  3. If ImportError: run `uv add langchain-aws boto3` first
  4. Check .env has AWS_ACCESS_KEY_ID, AWS_SECRET_ACCESS_KEY, AWS_DEFAULT_REGION=eu-central-1
DONE WHEN: Script prints a non-empty model response with no error or exception.
```

---

```
ID: A-R2
OWNER: RAMEZ
PHASE: A
PRIORITY: CRITICAL
ESTIMATE: 15min
DEPENDS ON: A-R1
TITLE: Verify existing Phase 1 agent tools still return real data
DESCRIPTION:
  Run from repo root (not frontend/):
    python -m agent "Was gibt es heute in der Mensa?"
    python -m agent "List my Moodle courses"
  If `python` not on PATH, use `py -m agent`.
  If Moodle query hangs >30s: check MOODLE_URL, MOODLE_TOKEN in .env.
  Do NOT fix Phase 1 bugs now — just confirm the baseline is working.
DONE WHEN: Both commands return real data (food items / course list) with no Python traceback.
```

---

```
ID: A-R3
OWNER: RAMEZ
PHASE: A
PRIORITY: CRITICAL
ESTIMATE: 20min
DEPENDS ON: A-R1
TITLE: Add LOGSEQ_GRAPH_PATH and BRAVE_API_KEY to .env and .env.example
DESCRIPTION:
  1. Open .env (repo root). Add:
       LOGSEQ_GRAPH_PATH=        # leave empty — Logseq not required for critical path
       BRAVE_API_KEY=            # leave empty — B4 is BONUS
       DEMO_MODE=true
  2. Open .env.example. Mirror the same three keys with a comment explaining each.
  3. Run: python -c "from agent import config; print('OK')"
     Fix any ImportError — do NOT rename existing env var keys.
DONE WHEN: `python -c "from agent import config; print('OK')"` prints OK with no import errors.
```

---

```
ID: A-R4
OWNER: RAMEZ
PHASE: A
PRIORITY: CRITICAL
ESTIMATE: 10min
DEPENDS ON: NONE
TITLE: Add active_interrupt field to AgentState in agent/state.py
DESCRIPTION:
  The data model requires this field for the interrupt-based HiTL flow.
  B1 and B2 both depend on it being present.

  1. Open agent/state.py
  2. Add to the AgentState TypedDict class (after university field):
       # NEW in Phase 2:
       active_interrupt: dict[str, Any] | None  # current HiTL interrupt payload
       logseq_graph_path: str | None            # from env at runtime
  3. Add to empty_state() function:
       active_interrupt=None,
       logseq_graph_path=None,
  4. Verify `from typing import Any` is already imported (it is).
  5. Run: python -c "from agent.state import AgentState, empty_state; s = empty_state(); print('OK')"
DONE WHEN: `python -c "from agent.state import empty_state; s = empty_state(); assert s.get('active_interrupt') is None; print('OK')"` prints OK with no ImportError.
```

---

```
ID: A-R5
OWNER: RAMEZ
PHASE: A
PRIORITY: CRITICAL
ESTIMATE: 10min
DEPENDS ON: A-R3
TITLE: Remove SPORTS_REGISTRATION_TOOLS from DEFAULT_TOOLS in agent/tools.py
DESCRIPTION:
  The old 3-tool HiTL flow (draft_sports_registration_email, confirm_sports_email,
  send_sports_registration_email) conflicts with the new interrupt()-based
  register_for_sports tool. Both cannot be active simultaneously.

  1. Open agent/tools.py
  2. Remove the import line:
       from .sports_registration import SPORTS_REGISTRATION_TOOLS
  3. Remove SPORTS_REGISTRATION_TOOLS from the PHASE_1_TOOLS / DEFAULT_TOOLS list.
  4. Do NOT delete agent/sports_registration.py — keep it as historical reference.
  5. Run verification:
       python -c "from agent.tools import DEFAULT_TOOLS; names=[t.name for t in DEFAULT_TOOLS]; assert 'draft_sports_registration_email' not in names; print('OK')"
DONE WHEN: Verification command above prints OK with no assertion error.
```

---

```
ID: A-R6
OWNER: RAMEZ
PHASE: A
PRIORITY: CRITICAL
ESTIMATE: 15min
DEPENDS ON: A-R3
TITLE: Test SMTP authentication NOW with THI credentials
DESCRIPTION:
  Highest-risk external dependency. Test immediately — do not wait until Phase B.
  Run in a Python REPL or temporary script (do NOT commit):

    import smtplib, os
    from dotenv import load_dotenv
    load_dotenv()
    user = os.environ["THI_USERNAME"]
    pwd  = os.environ["THI_PASSWORD"]
    from_addr = f"{user}@thi.de"
    with smtplib.SMTP("smtp.office365.com", 587) as s:
        s.ehlo()
        s.starttls()
        s.login(from_addr, pwd)
        print("SMTP LOGIN OK")
    del pwd

  If login succeeds: proceed normally — SMTP works.

  If AuthenticationFailed:
    - THI M365 may require an App Password:
      THI webmail Settings → Security → App Passwords → Create one for SMTP.
    - Update THI_PASSWORD in .env with the App Password value.
    - Retry the test.

  FALLBACK (if SMTP remains blocked after App Password attempt):
    In B1, add this guard at the top of the send block:
      if os.environ.get("DEMO_MODE") == "true":
          print(f"DEMO: would send email to {course['eMail']}")
          return f"✓ [DEMO] Anmeldung simuliert für {course['title']['de']}"
    This makes confetti fire + modal close + sports card turn lime regardless.
    The demo looks identical. Acknowledge SMTP limitation in slide 6 (The Red Card).
DONE WHEN: Either "SMTP LOGIN OK" prints successfully, OR DEMO_MODE fallback is coded and tested (mock send logs the email body to console with no exception).
```

---

```
ID: A-O1 [X]
OWNER: OMAR
PHASE: A
PRIORITY: CRITICAL
ESTIMATE: 30min
DEPENDS ON: NONE
TITLE: Install all frontend npm packages at pinned versions
DESCRIPTION:
  A .npmrc file with `legacy-peer-deps=true` already exists in frontend/ —
  all installs will resolve peer conflicts automatically without needing the flag.

  cd frontend
  npm install three@0.128.0 @types/three
  npm install @react-three/fiber@8.17.10
  npm install @react-three/drei@9.122.0
  npm install @react-spring/three@9.7.5
  npm install framer-motion@11
  npm install zustand@5
  npm install canvas-confetti @types/canvas-confetti
  npm install @fontsource/jetbrains-mono @fontsource/inter
  npm install react-is

  NOTE: Three.js ecosystem is pinned to these exact versions (confirmed working
  with React 19 + CopilotKit 1.56.2 via legacy-peer-deps resolution):
    three@0.128.0 / @react-three/fiber@8.17.10 / @react-three/drei@9.122.0
  Do NOT upgrade three without also upgrading fiber and drei together.
  @monogrid/gainmap-js (a drei@9 sub-dep) warns about three>=0.159.0 —
  this is harmless; gainmap is only used for HDR env maps (not used here).

  Run: npm run build
DONE WHEN: `npm run build` from frontend/ completes with zero TypeScript errors and zero warnings.
```

---

```
ID: A-O2 [X]
OWNER: OMAR
PHASE: A
PRIORITY: CRITICAL
ESTIMATE: 20min
DEPENDS ON: A-O1
TITLE: Create frontend/src/lib/agent-events.ts with all type definitions
DESCRIPTION:
  Create file: frontend/src/lib/agent-events.ts
  Contents — pure TypeScript types and const maps, zero runtime logic:

  export type ToolName =
    | "get_mensa_menu" | "get_sports_offerings" | "register_for_sports"
    | "get_moodle_courses" | "get_moodle_assignments" | "get_moodle_calendar"
    | "search_notes" | "read_note" | "get_todos" | "get_recent_notes" | "get_tagged_notes"
    | "get_server_time"

  export type SceneCard = "mensa" | "sports" | "moodle" | "events" | "notes" | "thi"

  export type AgentEvent = {
    type: "tool_start" | "tool_end"
    tool: ToolName
    status?: "success" | "error"
    duration_ms?: number
    input?: unknown
    output?: unknown
  }

  export type ToolHistoryEntry = {
    id: string
    tool: string
    duration_ms: number
    status: "success" | "error"
    timestamp: Date
    input: unknown
    output: unknown
  }

  export const TOOL_TO_CARD: Record<ToolName, SceneCard> = {
    get_mensa_menu: "mensa",
    get_sports_offerings: "sports",
    register_for_sports: "sports",
    get_moodle_courses: "moodle",
    get_moodle_assignments: "moodle",
    get_moodle_calendar: "moodle",
    search_notes: "notes",
    read_note: "notes",
    get_todos: "notes",
    get_recent_notes: "notes",
    get_tagged_notes: "notes",
    get_server_time: "events",
  }

  export const CARD_LABELS: Record<SceneCard, string> = {
    mensa: "Mensa",
    sports: "Sports",
    moodle: "Moodle",
    events: "Events",
    notes: "Notes",
    thi: "THI API",
  }
DONE WHEN: `npx tsc --noEmit` from frontend/ passes with no errors referencing agent-events.ts.
```

---

```
ID: A-O3 [X]
OWNER: OMAR
PHASE: A
PRIORITY: CRITICAL
ESTIMATE: 20min
DEPENDS ON: A-O2
TITLE: Create frontend/src/lib/scene-store.ts Zustand store
DESCRIPTION:
  Create file: frontend/src/lib/scene-store.ts

  import { create } from "zustand"
  import type { SceneCard, ToolHistoryEntry } from "./agent-events"
  // ToolHistoryEntry is defined and exported from agent-events.ts (A-O2) — do NOT redefine locally

  type SceneStore = {
    activeCard: SceneCard | null
    isThinking: boolean
    lastToolTime: Record<string, Date>
    toolHistory: ToolHistoryEntry[]
    interruptPayload: Record<string, unknown> | null

    setActiveCard: (card: SceneCard | null) => void
    setThinking: (v: boolean) => void
    setLastToolTime: (tool: string, t: Date) => void
    addToolHistory: (entry: ToolHistoryEntry) => void
    setInterrupt: (payload: Record<string, unknown>) => void
    clearInterrupt: () => void
  }

  export const useSceneStore = create<SceneStore>((set) => ({
    activeCard: null,
    isThinking: false,
    lastToolTime: {},
    toolHistory: [],
    interruptPayload: null,
    setActiveCard: (card) => set({ activeCard: card }),
    setThinking: (v) => set({ isThinking: v }),
    setLastToolTime: (tool, t) =>
      set((s) => ({ lastToolTime: { ...s.lastToolTime, [tool]: t } })),
    addToolHistory: (entry) =>
      set((s) => ({ toolHistory: [...s.toolHistory.slice(-99), entry] })),
    setInterrupt: (payload) => set({ interruptPayload: payload }),
    clearInterrupt: () => set({ interruptPayload: null }),
  }))
DONE WHEN: `import { useSceneStore } from "@/lib/scene-store"` resolves with no TypeScript errors in any component file.
```

---

```
ID: A-O4 [X]
OWNER: OMAR
PHASE: A
PRIORITY: CRITICAL
ESTIMATE: 10min
DEPENDS ON: A-O1
TITLE: Import JetBrains Mono and Inter fonts in frontend/src/app/globals.css
DESCRIPTION:
  Constitution VIII mandates JetBrains Mono for agent output and Inter for UI copy.
  Fonts are installed by A-O1 via @fontsource packages — they must also be imported.

  Open frontend/src/app/globals.css and add at the very top:
    @import "@fontsource/jetbrains-mono/400.css";
    @import "@fontsource/jetbrains-mono/700.css";
    @import "@fontsource/inter/400.css";
    @import "@fontsource/inter/500.css";
    @import "@fontsource/inter/700.css";

  Also add CSS custom properties and body reset:
    :root {
      --font-mono: "JetBrains Mono", monospace;
      --font-sans: "Inter", sans-serif;
      --color-accent: #AAFF00;
      --color-bg: #0A0A0A;
      --color-surface: rgba(255, 255, 255, 0.03);
      --color-error: #FF4444;
      --color-notes: #8B5CF6;
    }
    body {
      font-family: var(--font-sans);
      background: var(--color-bg);
      color: #CCCCCC;
      margin: 0;
    }
    * { box-sizing: border-box; }

  Run: npm run build (from frontend/)
DONE WHEN: `npm run build` passes. In browser, DevTools Computed Styles shows body uses Inter and any element with style `fontFamily: "JetBrains Mono"` renders the correct monospace typeface.
```

---

## PHASE B — BACKEND SUPERVISOR
**Target**: Done by 23:00 · Ramez only. Omar works Phase C in parallel.

---

```
ID: B1
OWNER: RAMEZ
PHASE: B
PRIORITY: CRITICAL
ESTIMATE: 45min
DEPENDS ON: A-R1, A-R2, A-R3, A-R4, A-R5
TITLE: Implement register_for_sports tool with LangGraph interrupt() in agent/neuland.py
DESCRIPTION:
  1. Install dependency: uv add "langgraph>=0.6.0"
  2. In agent/neuland.py, add a new async @tool function `register_for_sports`:
     - Accept: sport_id (str) — the course ID from universitySports GraphQL query.
               Tell the agent to ask the user which sport if sport_id is unclear.
     - Step 1: Fetch all sports internally via get_university_sports().
               Find the course where course["id"] == sport_id.
               If not found: return a helpful error listing available sport IDs.
     - Step 2: If course["requiresRegistration"] is False:
               return "Keine Anmeldung nötig — einfach erscheinen bei [location] am [weekday] um [startTime]."
     - Step 3: If course has invitationLink:
               interrupt({
                 "action": "open_url",
                 "url": course["invitationLink"],
                 "sport_title": course["title"]["de"],
                 "weekday": course["weekday"],
                 "startTime": course["startTime"],
                 "endTime": course["endTime"],
                 "location": course["location"],
               })
     - Step 4: If course has eMail (capital M — confirmed field name):
       a. Draft GERMAN email body (3 sentences minimum):
          "Sehr geehrte/r Kursleiter/in,\n\n"
          "ich würde mich gerne für den Kurs '[title.de]' anmelden "
          "([weekday], [startTime]–[endTime], [location]).\n\n"
          "Mit freundlichen Grüßen,\n[THI_USERNAME]"
          (Do NOT copy the English template from sports_registration.py)
       b. Build interrupt payload:
          {
            "action": "confirm_email",
            "sport_title": course["title"]["de"],
            "weekday": course["weekday"],
            "startTime": course["startTime"],
            "endTime": course["endTime"],
            "location": course["location"],
            "to": course["eMail"],        # capital M — confirmed field name
            "subject": f"Anmeldung {course['title']['de']}",
            "draft": <German email body>,
          }
       c. Call: response = interrupt(payload)
       d. If response.get("approved"):
          - username = os.environ["THI_USERNAME"]
          - password = os.environ["THI_PASSWORD"]
          - from_addr = f"{username}@thi.de"
          - Build MIMEText(response.get("draft", draft_body), "plain", "utf-8")
          - Set msg["From"], msg["To"], msg["Subject"]
          - with smtplib.SMTP("smtp.office365.com", 587) as s:
              s.ehlo(); s.starttls()
              s.login(from_addr, password)
              s.sendmail(from_addr, course["eMail"], msg.as_string())
          - del password  # MANDATORY — security: delete from memory immediately
          - return f"✓ Anmeldung gesendet an {course['eMail']}"
       e. If not approved: return "Anmeldung abgebrochen."
     - Step 5: If neither invitationLink nor eMail:
               return "Keine Registrierungsmethode gefunden. Prüfe thi.de/en/service/sports/ direkt."
  3. Add `register_for_sports` to NEULAND_TOOLS list.
  4. Import: from langgraph.types import interrupt
DONE WHEN: `python -m agent "Melde mich für Volleyball an"` shows an interrupt event printed to terminal (graph pauses waiting for resume).
```

---

```
ID: B2
OWNER: RAMEZ
PHASE: B
PRIORITY: CRITICAL
ESTIMATE: 60min
DEPENDS ON: B1, A-R4
TITLE: Replace create_react_agent with langgraph_supervisor multi-agent graph in agent/graph.py
DESCRIPTION:
  1. Install: uv add "langgraph-supervisor>=0.0.31"
  2. Rewrite agent/graph.py:
     - Import create_supervisor from langgraph_supervisor
     - Import create_react_agent from langgraph.prebuilt
     - Define four sub-agents:
         neuland_agent = create_react_agent(llm, NEULAND_TOOLS, ...)
         # NOTE: register_for_sports is already in NEULAND_TOOLS (added by B1) — do NOT add again here
         moodle_agent  = create_react_agent(llm, MOODLE_TOOLS, ...)
         web_agent     = create_react_agent(llm, [get_server_time], ...)
         notes_agent   = create_react_agent(llm, [], ...)  # placeholder — replaced in B3
     - thi_agent: add as a commented-out skeleton block only
     - Build supervisor:
         graph = create_supervisor(
             agents=[neuland_agent, moodle_agent, web_agent, notes_agent],
             model=llm,
             prompt="Route to the right specialist agent...",
         ).compile(checkpointer=InMemorySaver())
     - Keep: graph ID "uni_co" is used in route.ts — do NOT rename the export variable
     - Keep: existing AgentState TypedDict structure, just add active_interrupt field
     - Keep: all existing tool imports working
  3. Verify active_interrupt is present in AgentState (added by A-R4 — this is
     a verify-only step, not an add step).
  4. Remove the @lru_cache(maxsize=1) decorator from build_agent() in graph.py.
     Keep the function name build_agent() — do NOT rename it.
     main.py imports `from agent.graph import build_agent` by name; renaming causes
     a startup crash in the LangGraph CLI. At module level assign:
       graph = build_agent()
     This preserves the `graph` export that langgraph.json and main.py both reference.
  5. Verify frontend/agent/langgraph.json still contains:
       { "graphs": { "uni_co": "./main.py:graph" } }
     Do NOT modify langgraph.json — main.py:graph must resolve to the compiled supervisor.
DONE WHEN: `python -m agent "Was gibt es in der Mensa?"` returns real mensa food data routed through the supervisor (no traceback).
```

---

```
ID: B3
OWNER: RAMEZ
PHASE: B
PRIORITY: BONUS
ESTIMATE: 45min
DEPENDS ON: B1, B2
TITLE: Create agent/notes_tools.py with five Logseq filesystem tools
DESCRIPTION:
  Create agent/notes_tools.py with five @tool functions using pathlib only (no new deps):

  def _get_pages_dir() -> Path | None:
      path = os.environ.get("LOGSEQ_GRAPH_PATH")
      return Path(path) if path else None

  1. search_notes(query: str) -> list[NoteSearchResult]:
     - If no path: return [{"error": "LOGSEQ_GRAPH_PATH not configured"}]
     - Glob *.md, read each, filter lines containing query (case-insensitive)
     - Return up to 10 results: {title, path, preview: content[:300]}

  2. read_note(title: str) -> str:
     - Find file matching title (stem), read UTF-8, return full content
     - Return error string if not found

  3. get_todos() -> list[TodoItem]:
     - Glob all *.md, find lines with "TODO" or "- [ ]"
     - Return up to 50: {note: file.stem, todo: line.strip()}

  4. get_recent_notes(n: int = 10) -> list[NoteSearchResult]:
     - Sort .md files by mtime descending, return top n with preview

  5. get_tagged_notes(tag: str) -> list[NoteSearchResult]:
     - Filter files containing "#tag" pattern, return up to 10

  Also add to agent/tools.py (constitution §VI + FR-013 require ALL tools registered there):
    from .notes_tools import NOTES_TOOLS
  Include NOTES_TOOLS in DEFAULT_TOOLS export.

  Add notes_agent tools in graph.py: notes_agent = create_react_agent(llm, NOTES_TOOLS, ...)
DONE WHEN: `python -m agent "Search my notes for AI"` returns results from Logseq vault (or clear "not configured" message if LOGSEQ_GRAPH_PATH is empty).
```

---

```
ID: B4
OWNER: RAMEZ
PHASE: B
PRIORITY: BONUS
ESTIMATE: 30min
DEPENDS ON: B1, B2, B3
TITLE: Wire MCP tools (Brave, Wikipedia, YouTube, arXiv) into web_agent
DESCRIPTION:
  Only start after B1+B2+B3 are complete and all critical tasks are passing.
  1. Install: uv add "langchain-mcp-adapters>=0.2.0"
  2. In agent/tools.py or a new agent/mcp_tools.py:
     - Import MultiServerMCPClient from langchain_mcp_adapters.client
     - Configure servers: brave-search (if BRAVE_API_KEY set), wikipedia, arxiv, fetch
     - Wrap as LangChain tools
  3. In graph.py: pass MCP tools to web_agent (only if MCP client initialises successfully)
  4. Guard: if BRAVE_API_KEY empty, skip brave server silently
DONE WHEN: `python -m agent "Search web for THI Ingolstadt"` returns real web results.
```

---

```
ID: B5
OWNER: RAMEZ
PHASE: B
PRIORITY: CRITICAL
ESTIMATE: 20min
DEPENDS ON: B2
TITLE: Verify LangGraph CLI emits tool events through CopilotKit frontend
DESCRIPTION:
  CopilotKit does NOT call agent/server.py — it talks directly to the LangGraph
  CLI at port 8123 via the Next.js /api/copilotkit/[[...slug]]/route.ts proxy.
  Tool events are emitted automatically by LangGraph's AG-UI protocol.
  agent/server.py is a dev REST endpoint only and must NOT be modified for this.

  1. Start the full dev stack (from frontend/ directory):
       npm run dev
     This starts Next.js on :3000 AND `langgraph dev` on :8123 concurrently.

  2. Open browser at localhost:3000.
     Open DevTools → Network tab → filter for "copilotkit" requests.

  3. Type in chat: "Was gibt es heute in der Mensa?"

  4. Watch Network tab for a streaming response.
     Look for chunked events containing "on_tool_start" or "tool_calls".

  5. Verify the ToolObserver/useCopilotAction bridge from D5 fired, by checking Zustand state:
       useSceneStore.getState().toolHistory
     Should contain at least one entry with tool: "get_mensa_menu".
     NOTE: useRenderToolCall does NOT exist in CopilotKit 1.56.x. D5 uses the
     ToolObserver component pattern with useCopilotAction({ available: "disabled" }).

  6. Verify mensa card in Three.js scene pulsed during the query.

  If tool events are not reaching the frontend at all:
    - Confirm AGENT_URL in frontend/.env.local points to :8123 (not :8000)
    - Confirm langgraph.json graphs key is "uni_co" matching route.ts graphId
DONE WHEN: After a mensa query, `useSceneStore.getState().toolHistory` in DevTools console contains at least one entry AND the mensa card in the 3D scene pulsed during the query.
```

---

## PHASE C — THREE.JS CAMPUS SCENE
**Target**: Done by 23:30 · Omar only. Ramez works Phase B in parallel.

---

```
ID: C1 [X]
OWNER: OMAR
PHASE: C
PRIORITY: CRITICAL
ESTIMATE: 20min
DEPENDS ON: A-O1
TITLE: Create frontend/src/components/campus-scene/index.tsx Canvas wrapper
DESCRIPTION:
  Create directory: frontend/src/components/campus-scene/
  Create file: frontend/src/components/campus-scene/index.tsx

  "use client"
  import dynamic from "next/dynamic"
  import { Suspense } from "react"

  const Scene = dynamic(() => import("./scene"), { ssr: false })

  export default function CampusScene() {
    return (
      <div style={{ width: "100%", height: "100%" }}>
        <Suspense fallback={<div style={{ color: "#AAFF00" }}>Loading scene...</div>}>
          <Scene />
        </Suspense>
      </div>
    )
  }

  Create file: frontend/src/components/campus-scene/scene.tsx (smoke test only):
  "use client"
  import { Canvas } from "@react-three/fiber"
  import { useFrame } from "@react-three/fiber"
  import { useRef } from "react"
  import * as THREE from "three"

  function SpinBox() {
    const ref = useRef<THREE.Mesh>(null!)
    useFrame((_, delta) => { ref.current.rotation.y += delta })
    return <mesh ref={ref}><boxGeometry /><meshStandardMaterial color="#AAFF00" /></mesh>
  }

  export default function Scene() {
    return (
      <Canvas>
        <ambientLight intensity={0.5} />
        <SpinBox />
      </Canvas>
    )
  }
DONE WHEN: Rotating lime box visible at 60fps in browser at localhost:3000 with zero console errors.
```

---

```
ID: C2 [X]
OWNER: OMAR
PHASE: C
PRIORITY: CRITICAL
ESTIMATE: 15min
DEPENDS ON: C1
TITLE: Create campus-scene/lights.tsx lighting rig
DESCRIPTION:
  Create file: frontend/src/components/campus-scene/lights.tsx

  export default function Lights() {
    return (
      <>
        <ambientLight intensity={0.3} />
        <pointLight position={[5, 8, 5]} color="#AAFF00" intensity={1.5} castShadow />
        <pointLight position={[-5, 4, -5]} color="#ffffff" intensity={0.8} />
        <hemisphereLight skyColor="#0A0A2E" groundColor="#000000" intensity={0.6} />
      </>
    )
  }

  Import and use <Lights /> inside scene.tsx replacing the placeholder ambientLight.
  Canvas in scene.tsx must have: shadows gl={{ antialias: true }}
DONE WHEN: Scene renders with visible shadows — lime-tinted top light, dark ambient below.
```

---

```
ID: C3 [X]
OWNER: OMAR
PHASE: C
PRIORITY: CRITICAL
ESTIMATE: 30min
DEPENDS ON: C2
TITLE: Create campus-scene/building.tsx THI building box cluster
DESCRIPTION:
  Create file: frontend/src/components/campus-scene/building.tsx

  Four Box primitives (use @react-three/drei Box or plain mesh+boxGeometry):
    Main body:  position [0, 1, 0]    args [4, 2, 3]    color #1A1A2E emissive #0F3460
    Tower:      position [1.5, 2.5, 0] args [1, 3, 1]   color #16213E emissive #0F3460
    Wing:       position [-2, 0.75, 0] args [2, 1.5, 3] color #1A1A2E emissive #0F3460
    Connector:  position [0.5, 2, 0]   args [1, 0.5, 1] color #16213E emissive #0F3460

  All meshes: castShadow receiveShadow
  emissiveIntensity: 0.2

  Import <Building /> in scene.tsx and render it.
DONE WHEN: THI building cluster visible in scene with correct proportions and emissive blue-dark colours.
```

---

```
ID: C4 [X]
OWNER: OMAR
PHASE: C
PRIORITY: CRITICAL
ESTIMATE: 20min
DEPENDS ON: C2
TITLE: Add ground plane and grid helper to scene.tsx
DESCRIPTION:
  In scene.tsx, add alongside <Building />:

  Ground plane:
    <mesh rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
      <planeGeometry args={[24, 24]} />
      <meshStandardMaterial color="#111111" />
    </mesh>

  Grid:
    <gridHelper args={[24, 24, "rgba(170,255,0,0.08)", "rgba(170,255,0,0.08)"]} />

  C3 and C4 can be done in parallel — both only touch scene.tsx composition.
DONE WHEN: Dark ground plane and faint lime grid visible below the building, no z-fighting.
```

---

```
ID: C5 [X]
OWNER: OMAR
PHASE: C
PRIORITY: CRITICAL
ESTIMATE: 45min
DEPENDS ON: C3
TITLE: Create campus-scene/data-card.tsx with all 6 data cards (static)
DESCRIPTION:
  Create file: frontend/src/components/campus-scene/data-card.tsx

  Card definitions (use RoundedBox from @react-three/drei, args=[1.8, 1.1, 0.12, 6]):
    mensa:  position [3.5, 2.5, 2]    rotation [0, -0.3, 0]  border #AAFF00
    sports: position [-3.5, 2.5, 2]   rotation [0, 0.3, 0]   border #AAFF00
    moodle: position [3.5, 2.5, -2]   rotation [0, -0.5, 0]  border #AAFF00
    events: position [-3.5, 2.5, -2]  rotation [0, 0.5, 0]   border #AAFF00
    notes:  position [0, 4, 3]        rotation [0, 0, 0]      border #8B5CF6
    thi:    position [0, 4, -3]       rotation [0, Math.PI, 0] border #EF4444 (never activates)

  For each card:
    - RoundedBox with meshStandardMaterial color="#0A0A2E" emissive=(border color) emissiveIntensity=0.1
    - Outline mesh (slightly larger RoundedBox) with wireframe and border color
    - Text from drei: card label, fontSize=0.18, color="#CCCCCC", anchorX="center"

  THI card: emissiveIntensity always 0.3 red, no interaction.
  Static only — no animation or store wiring in this task.
  Add <DataCards /> (renders all 6) to scene.tsx.
DONE WHEN: All 6 cards visible at correct positions floating around the building when browser loads.
```

---

```
ID: C6 [X]
OWNER: OMAR
PHASE: C
PRIORITY: CRITICAL
ESTIMATE: 20min
DEPENDS ON: C5
TITLE: Create campus-scene/camera-rig.tsx with OrbitControls
DESCRIPTION:
  Create file: frontend/src/components/campus-scene/camera-rig.tsx

  import { OrbitControls } from "@react-three/drei"
  import { useThree, useFrame } from "@react-three/fiber"
  import { useRef } from "react"

  export default function CameraRig() {
    const controlsRef = useRef(null!)
    return (
      <OrbitControls
        ref={controlsRef}
        autoRotate
        autoRotateSpeed={0.5}
        enablePan={false}
        enableZoom={false}
        minPolarAngle={Math.PI / 6}
        maxPolarAngle={Math.PI / 2.2}
        target={[0, 1.5, 0]}
        makeDefault
      />
    )
  }

  Set initial camera position in Canvas: camera={{ position: [9, 6, 9], fov: 50 }}
  Add <CameraRig /> to scene.tsx.
DONE WHEN: Scene auto-rotates when idle, rotation stops when user drags, resumes on release.
```

---

```
ID: C7 [X]
OWNER: OMAR
PHASE: C
PRIORITY: CRITICAL
ESTIMATE: 30min
DEPENDS ON: C6, A-O3
TITLE: Wire data cards and camera to Zustand activeCard state
DESCRIPTION:
  1. In data-card.tsx: import useSceneStore.
     For each card (except THI):
       const activeCard = useSceneStore((s) => s.activeCard)
       const isActive = activeCard === cardId

       Apply via useSpring (@react-spring/three):
         scale: isActive ? 1.08 : 1.0
         emissiveIntensity: isActive ? 0.6 : 0.1

       Add conditional point light when active:
         {isActive && <pointLight position={cardPosition} color={borderColor} intensity={2} distance={3} />}

     THI card: ignore activeCard — always slow-pulse red with emissiveIntensity oscillating 0.2-0.5 via useFrame.
     Notes card: pulse purple (#8B5CF6) when activeCard === "notes".

  2. In camera-rig.tsx: import useSceneStore.
     When activeCard changes: spring camera target toward card position using useSpring.
     When activeCard is null: resume autoRotate, target returns to [0, 1.5, 0].

  3. autoRotate=false when activeCard !== null, true when null.

  SELECTOR NOTE: Inside Canvas/useFrame, always select individual primitives
  from Zustand — not destructured objects — to avoid stale closures:
    const activeCard = useSceneStore((s) => s.activeCard)  ✓ correct
    const { activeCard } = useSceneStore()                  ✗ causes stale closure in useFrame
DONE WHEN: Running `useSceneStore.getState().setActiveCard("mensa")` in browser DevTools console causes mensa card to scale up, glow, and camera to glide toward it.
```

---

```
ID: C8 [X]
OWNER: OMAR
PHASE: C
PRIORITY: BONUS
ESTIMATE: 45min
DEPENDS ON: C7
TITLE: Create campus-scene/particles.tsx instanced ambient + flow particles
DESCRIPTION:
  Create file: frontend/src/components/campus-scene/particles.tsx
  Only start after all CRITICAL tasks in Phase C complete.

  Ambient particles (200):
    - useRef<THREE.InstancedMesh>(null!)
    - Pre-allocate positions Float32Array(200 * 3) in useRef — computed once on mount
    - In useFrame: update matrix transforms, do NOT allocate new objects each frame
    - Small white spheres (SphereGeometry 0.02), drifting slowly

  Flow particles (40 triggered on activeCard change):
    - On activeCard change (not null): spawn 40 particles travelling from building center
      to the active card position
    - Use useRef arrays for particle state — no useState/useEffect for animation
    - Particles fade out over 1.5s

  Add <Particles /> to scene.tsx.
  Add drei Stats component temporarily for FPS measurement (removed in F3).
DONE WHEN: Browser DevTools Stats overlay shows 60fps during all particle animations with no frame drops below 55fps.
```

---

## PHASE D — UI COMPONENTS
**Target**: Done by 00:30 · Omar only.

---

```
ID: D1 [X]
OWNER: OMAR
PHASE: D
PRIORITY: CRITICAL
ESTIMATE: 20min
DEPENDS ON: A-O1
TITLE: Replace frontend/src/app/page.tsx with Mission Control split-panel layout
DESCRIPTION:
  Replace entire content of frontend/src/app/page.tsx:

  "use client"
  import dynamic from "next/dynamic"
  import Header from "@/components/header"
  import ChatPanel from "@/components/chat-panel"
  import ActivityFeed from "@/components/activity-feed"

  const CampusScene = dynamic(() => import("@/components/campus-scene"), { ssr: false })

  export default function Page() {
    return (
      <div style={{ display: "flex", flexDirection: "column", height: "100vh", overflow: "hidden", background: "#050510" }}>
        <Header />                       {/* height: 48px */}
        <div style={{ flex: 1, display: "flex", overflow: "hidden" }}>
          <div style={{ width: "40%", height: "100%", overflow: "hidden" }}>
            <ChatPanel />
          </div>
          <div style={{ width: "60%", height: "100%" }}>
            <CampusScene />
          </div>
        </div>
        <ActivityFeed />                  {/* height: 52px */}
      </div>
    )
  }

  Create stub files for header.tsx, chat-panel.tsx, activity-feed.tsx that export
  empty placeholder divs so the build passes before D2-D6 are done.
DONE WHEN: Layout renders at 1280×800 viewport with no scrollbars, no content overlap, and the 3D scene visible on the right.
```

---

```
ID: D2 [X]
OWNER: OMAR
PHASE: D
PRIORITY: CRITICAL
ESTIMATE: 20min
DEPENDS ON: D1, A-O3
TITLE: Create components/header.tsx with logo and status pills
DESCRIPTION:
  Create file: frontend/src/components/header.tsx

  "use client"
  import { useSceneStore } from "@/lib/scene-store"

  Status pills to display:
    - "Neuland" — always green (#AAFF00)
    - "Moodle"  — always green (#AAFF00)
    - "THI API" — always yellow background, text "Pending Key"
    - "Logseq"  — show only if process.env.NEXT_PUBLIC_LOGSEQ_ENABLED === "true"
      (add this env var to .env.local, default false)

  Thinking dot: when isThinking===true from Zustand, show pulsing lime dot next to logo.

  Layout: flex row, height 48px, background #0A0A14, border-bottom 1px solid #1A1A3E
  Logo text: "UNI-CO" in JetBrains Mono 18px bold, color #AAFF00
  Pills: small rounded spans, padding 2px 8px, font-size 11px
DONE WHEN: Header renders at top of page with correct fonts, pill colours, and thinking dot pulses when useSceneStore.getState().setThinking(true) called in console.
```

---

```
ID: D3 [X]
OWNER: OMAR
PHASE: D
PRIORITY: CRITICAL
ESTIMATE: 30min
DEPENDS ON: D1
TITLE: Create components/chat-panel.tsx with CopilotKit chat integration
DESCRIPTION:
  Create file: frontend/src/components/chat-panel.tsx

  "use client"
  import { useCopilotChat } from "@copilotkit/react-core/v2"

  Features:
    1. Empty state: 4 suggested prompt pills displayed in 2x2 grid:
         "Was gibt es heute in der Mensa?"
         "Melde mich für Volleyball an"
         "Zeig mir meine Moodle-Kurse"
         "Welche Deadlines habe ich diese Woche?"
       Clicking a pill sends it as the first message.

    2. Message list (scrollable, flex-col):
         User messages: right-aligned, lime border-left, JetBrains Mono 13px
         Agent messages: left-aligned, JetBrains Mono 13px, typewriter character-by-character
           (use streaming from useCopilotChat, render partial text as it arrives)

    3. Progress bar: Framer Motion div, height 2px, color #AAFF00, top of panel,
       animate width 0→100% while isLoading, snap to 0 on complete.

    4. Input: textarea (Shift+Enter = newline, Enter = send), 48px min-height,
       submit button with arrow icon.

  Style: background #070714, 100% height, flex column, JetBrains Mono throughout.
DONE WHEN: User types a message, presses Enter, response streams into the chat panel with typewriter effect.
```

---

```
ID: D4 [X]
OWNER: OMAR
PHASE: D
PRIORITY: CRITICAL
ESTIMATE: 20min
DEPENDS ON: A-O2
TITLE: Create components/tool-call-card.tsx inline tool status card
DESCRIPTION:
  Create file: frontend/src/components/tool-call-card.tsx

  Props interface:
    toolName: string
    status: "running" | "success" | "error"
    input?: unknown
    output?: unknown
    duration_ms?: number

  Visual states:
    running:  pulsing lime dot (CSS animation), text "[toolName] running..."
    success:  "✓ [toolName] [duration_ms]ms" — lime colour
    error:    "✗ [toolName] failed" — red colour, show error message below

  Icon: use TOOL_TO_CARD map to get SceneCard, then show card emoji/icon:
    mensa→🍽  sports→⚽  moodle→📚  notes→📝  events→📅  thi→🔒

  Framer Motion: animate from opacity 0, translateY 8px on mount.
  Card style: background #0D0D1F, border 1px solid #1A1A3E, border-radius 6px,
  padding 8px 12px, margin 4px 0.

  Render ToolCallCard instances inside the agent message area of chat-panel.tsx
  for each tool call received (pass from useCopilotChat appendages or onToolCall).
DONE WHEN: Sending a mensa query shows a ToolCallCard with running dot, then success checkmark and duration.
```

---

```
ID: D5 [X]
OWNER: OMAR
PHASE: D
PRIORITY: CRITICAL
ESTIMATE: 20min
DEPENDS ON: D3, D4, A-O3
TITLE: Create hooks/use-tool-bridge.ts CopilotKit → Zustand bridge
DESCRIPTION:
  Create file: frontend/src/hooks/use-tool-bridge.ts

  This hook has ONE responsibility: observe backend tool executions and update
  the Zustand store so the 3D scene reacts (card glow, tool history).
  Interrupt handling lives in D7 (RegistrationModal), NOT here.

  CopilotKit 1.56.x has no "observe all tools" hook. The correct pattern is
  one useCopilotAction call per tool name with available: "disabled".
  available: "disabled" = observe backend events only; frontend cannot invoke.
  DO NOT use useCopilotAction({ name: "*" }) — wildcard is not a valid API.
  DO NOT use useRenderToolCall — that hook does not exist in CopilotKit 1.56.x.

  PATTERN: render a ToolObserver child component per tool name so that each
  useCopilotAction call is at the top level of a component (satisfies React
  hooks rules without conditional hook calls inside forEach).

  // --- use-tool-bridge.ts ---
  "use client"
  import { useCopilotAction } from "@copilotkit/react-core/v2"
  import { useSceneStore } from "@/lib/scene-store"
  import { TOOL_TO_CARD, type ToolName } from "@/lib/agent-events"

  const OBSERVED_TOOLS: ToolName[] = [
    "get_mensa_menu", "get_sports_offerings", "register_for_sports",
    "get_moodle_courses", "get_moodle_assignments", "get_moodle_calendar",
    "search_notes", "read_note", "get_todos", "get_recent_notes",
    "get_tagged_notes", "get_server_time",
  ]

  // ToolObserver renders nothing but wires one tool name to Zustand.
  // Must be a component (not a hook call in a loop) for hooks rules compliance.
  function ToolObserver({ toolName }: { toolName: ToolName }) {
    const { setActiveCard, setThinking, setLastToolTime, addToolHistory } =
      useSceneStore()

    useCopilotAction({
      name: toolName,
      available: "disabled",    // backend-only: observe, never invoke from UI
      handler: async ({ args }) => {
        const card = TOOL_TO_CARD[toolName] ?? null
        setThinking(true)
        if (card) setActiveCard(card)
        setLastToolTime(toolName, new Date())
        return undefined
      },
      render: ({ result, status }) => {
        if (status === "complete" || status === "error") {
          addToolHistory({
            id: crypto.randomUUID(),
            tool: toolName,
            duration_ms: 0,
            status: status === "error" ? "error" : "success",
            timestamp: new Date(),
            input: undefined,
            output: result,
          })
          setThinking(false)
          setTimeout(() => setActiveCard(null), 2000)
        }
        return null
      },
    })
    return null
  }

  // ToolBridge renders one ToolObserver per tool. Import and render this
  // component (not the hook) inside ChatPanel (D3).
  export default function ToolBridge() {
    return (
      <>
        {OBSERVED_TOOLS.map((name) => (
          <ToolObserver key={name} toolName={name} />
        ))}
      </>
    )
  }

  In ChatPanel (D3), import and render: <ToolBridge />
  (Remove any useToolBridge() hook call if it was added earlier.)

  ISOLATION TEST (verify D5 before Phase E):
    In browser DevTools console, run:
      useSceneStore.getState().setActiveCard("mensa")
    Mensa card should glow and camera should move — proves Zustand + Three.js wiring.
    Full integration (real tool call triggers card) is confirmed in E1.

  NOTE: useInterrupt is NOT called here. It is called inside RegistrationModal (D7)
  where the resolve() callback is accessible. Keeping them separate avoids prop drilling.
DONE WHEN: After sending "Was gibt es in der Mensa?", `useSceneStore.getState().toolHistory` in DevTools console contains at least one entry with `tool: "get_mensa_menu"` AND the mensa card pulsed during the query.
```

---

```
ID: D6 [X]
OWNER: OMAR
PHASE: D
PRIORITY: BONUS
ESTIMATE: 20min
DEPENDS ON: D5
TITLE: Create components/activity-feed.tsx horizontal scrolling tool timeline
DESCRIPTION:
  Create file: frontend/src/components/activity-feed.tsx
  Only start after all CRITICAL tasks in Phase D complete.

  "use client"
  import { useSceneStore } from "@/lib/scene-store"
  import { motion, AnimatePresence, LayoutGroup } from "framer-motion"

  Reads toolHistory from Zustand (max 100 entries displayed).
  Horizontal scrolling flex row, height 52px, background #050510,
  border-top 1px solid #1A1A3E.

  Each pill: rounded, 28px height, shows icon + tool name + duration_ms.
  Color: success → lime, error → red.
  Framer Motion layout animation on new pill insertion (slides in from right).
  Click on pill → opens JSON drawer bottom sheet showing {input, output} formatted.
  Bottom sheet: AnimatePresence slide-up from bottom, overlay backdrop.
DONE WHEN: After any tool call, a new pill appears in the activity feed with slide-in animation.
```

---

```
ID: D7 [X]
OWNER: OMAR
PHASE: D
PRIORITY: CRITICAL
ESTIMATE: 30min
DEPENDS ON: D5, A-O3
TITLE: Create components/registration-modal.tsx sports registration HiTL modal
DESCRIPTION:
  Create file: frontend/src/components/registration-modal.tsx

  This component owns the full interrupt lifecycle:
    useInterrupt() → render modal → user action → resolve() → graph resumes.
  DO NOT pass resolve via context or Zustand — useInterrupt provides it directly.

  "use client"
  import { createPortal } from "react-dom"
  import { AnimatePresence, motion } from "framer-motion"
  import { useInterrupt } from "@copilotkit/react-core/v2"
  import { useSceneStore } from "@/lib/scene-store"
  import confetti from "canvas-confetti"

  export default function RegistrationModal() {
    const { setActiveCard, clearInterrupt } = useSceneStore()

    // agentId MUST match the key in frontend/agent/langgraph.json:
    // { "graphs": { "uni_co": "./main.py:graph" } }
    // Omitting agentId or using the wrong value = interrupt never fires.
    useInterrupt({
      agentId: "uni_co",
      enabled: ({ eventValue }) =>
        eventValue?.action === "confirm_email" || eventValue?.action === "open_url",
      render: ({ event, resolve }) => {
        const payload = event.value
        let editedDraft = payload.draft ?? ""

        if (payload.action === "open_url") {
          return createPortal(
            <AnimatePresence>
              <motion.div
                initial={{ y: "100%" }} animate={{ y: 0 }} exit={{ y: "100%" }}
                transition={{ type: "spring", damping: 25 }}
                style={{ position: "fixed", bottom: 0, left: 0, right: 0,
                         background: "#0A0A1E", borderTop: "1px solid #1A1A3E",
                         padding: 24, zIndex: 9999, borderRadius: "12px 12px 0 0" }}>
                <p style={{ color: "#AAFF00", fontFamily: "JetBrains Mono", fontSize: 16, fontWeight: 700 }}>
                  {payload.sport_title}
                </p>
                <button
                  onClick={() => { window.open(payload.url, "_blank"); resolve({ approved: true }); }}
                  style={{ background: "#AAFF00", color: "#000", padding: "8px 24px",
                           fontFamily: "JetBrains Mono", fontWeight: 700,
                           borderRadius: 4, border: 0, cursor: "pointer" }}>
                  Zur Registrierung ↗
                </button>
                <button
                  onClick={() => resolve({ approved: false })}
                  style={{ background: "transparent", color: "#EF4444",
                           border: "1px solid #EF4444", padding: "8px 24px",
                           fontFamily: "JetBrains Mono", borderRadius: 4, marginLeft: 8, cursor: "pointer" }}>
                  Schließen
                </button>
              </motion.div>
            </AnimatePresence>,
            document.body
          )
        }

        // action === "confirm_email"
        const handleSenden = () => {
          confetti({ particleCount: 120, spread: 70, colors: ['#AAFF00', '#ffffff', '#00ff88'] })
          resolve({ approved: true, draft: editedDraft })
          setActiveCard("sports")
          setTimeout(() => {
            setActiveCard(null)
            clearInterrupt()  // FR-031: modal closes 2000ms after successful send
          }, 2000)
        }
        const handleAbbrechen = () => {
          resolve({ approved: false })
          clearInterrupt()
        }

        return createPortal(
          <AnimatePresence>
            <motion.div
              initial={{ y: "100%" }} animate={{ y: 0 }} exit={{ y: "100%" }}
              transition={{ type: "spring", damping: 25 }}
              style={{ position: "fixed", bottom: 0, left: 0, right: 0,
                       background: "#0A0A1E", borderTop: "1px solid #1A1A3E",
                       padding: 24, zIndex: 9999, borderRadius: "12px 12px 0 0" }}>
              <p style={{ color: "#AAFF00", fontFamily: "JetBrains Mono",
                          fontSize: 16, fontWeight: 700, margin: "0 0 8px" }}>
                {payload.sport_title}
              </p>
              <p style={{ color: "#AAFF00", fontSize: 13, margin: "0 0 12px" }}>
                {payload.weekday} · {payload.startTime}–{payload.endTime} · {payload.location}
              </p>
              <textarea
                defaultValue={payload.draft}
                onChange={(e) => { editedDraft = e.target.value }}
                style={{ width: "100%", minHeight: 120, fontFamily: "JetBrains Mono",
                         fontSize: 12, background: "#050510", color: "#CCCCCC",
                         border: "1px solid #1A1A3E", padding: 8,
                         borderRadius: 4, resize: "vertical" }}
              />
              <div style={{ display: "flex", gap: 8, marginTop: 12 }}>
                <button onClick={handleSenden}
                  style={{ background: "#AAFF00", color: "#000", padding: "8px 24px",
                           fontFamily: "JetBrains Mono", fontWeight: 700,
                           borderRadius: 4, border: 0, cursor: "pointer" }}>
                  Senden
                </button>
                <button onClick={handleAbbrechen}
                  style={{ background: "transparent", color: "#EF4444",
                           border: "1px solid #EF4444", padding: "8px 24px",
                           fontFamily: "JetBrains Mono", borderRadius: 4, cursor: "pointer" }}>
                  Abbrechen
                </button>
              </div>
            </motion.div>
          </AnimatePresence>,
          document.body
        )
      },
    })

    return null  // useInterrupt renders via its render prop above
  }

  Add <RegistrationModal /> at the root of page.tsx, outside all layout divs:
    export default function Page() {
      return (
        <>
          <RegistrationModal />     {/* renders via useInterrupt portal */}
          <div style={{ ... }}>     {/* existing layout */}
            ...
          </div>
        </>
      )
    }
DONE WHEN: Triggering a volleyball registration query causes the modal to slide up. Both approve (confetti fires) and cancel (clean slide-down) work. Modal can fire twice in the same session without page refresh.
```

---

```
ID: D8
OWNER: OMAR
PHASE: D
PRIORITY: BONUS
ESTIMATE: 30min
DEPENDS ON: D7
TITLE: Create components/onboarding.tsx credential setup screen
DESCRIPTION:
  Only start if D7 is complete before 01:00.
  Create file: frontend/src/components/onboarding.tsx

  Show only when GET /health returns {"credentials_configured": false}.
  Full-screen overlay with:
    - CSS particle animation background (pure CSS, no JS)
    - Glass card (backdrop-filter: blur, background rgba(10,10,30,0.8))
    - Title "Configure Uni-Co" in JetBrains Mono
    - Input fields: THI Username, THI Password (type=password), Moodle Token
    - Submit button → POST credentials to /configure endpoint (create this endpoint
      in agent/server.py if missing, writes to .env file at DEMO_MODE=true)
    - On success: hide onboarding, show main UI

  Add conditional render in page.tsx:
    const [ready, setReady] = useState(false)
    useEffect: fetch /health, setReady(data.credentials_configured)
    if (!ready) return <Onboarding onComplete={() => setReady(true)} />
DONE WHEN: Visiting localhost:3000 without credentials configured shows the onboarding screen.
```

---

## PHASE E — END-TO-END INTEGRATION
**Target**: Done by 03:00 · Both developers.
**Gate**: Do NOT start Phase E until B2 + B5 + C7 + D5 are all individually verified.

---

```
ID: E1
OWNER: BOTH
PHASE: E
PRIORITY: CRITICAL
ESTIMATE: 20min
DEPENDS ON: B2, B5, C7, D5
TITLE: Verify demo step 1 — Mensa query end-to-end 3 times
DESCRIPTION:
  Both open the app at localhost:3000 (LangGraph agent at :8123, Next.js at :3000).
  Type in chat: "Was gibt es heute in der Mensa?"
  Verify all of the following:
    1. Mensa card in Three.js scene pulses lime and camera glides toward it
    2. Tool call card appears in chat with running dot then ✓ checkmark
    3. Real food items appear in the agent response (not placeholder)
    4. Mensa card returns to idle after ~2 seconds
  Repeat 3 times. Fix any bug before proceeding to E2.
DONE WHEN: All 3 runs complete with no console errors and all 4 checks passing.
```

---

```
ID: E2
OWNER: BOTH
PHASE: E
PRIORITY: CRITICAL
ESTIMATE: 20min
DEPENDS ON: E1
TITLE: Verify demo step 2 — Sports query end-to-end 3 times
DESCRIPTION:
  Type in chat: "Welche Sportkurse gibt es am Donnerstag?"
  Verify:
    1. Sports card pulses lime, camera moves to sports card
    2. Tool call card visible
    3. Real sports course list appears in response
    4. Card returns to idle
  Repeat 3 times.
DONE WHEN: All 3 runs complete with no errors and real sports data visible.
```

---

```
ID: E3
OWNER: BOTH
PHASE: E
PRIORITY: CRITICAL
ESTIMATE: 20min
DEPENDS ON: E2
TITLE: Verify demo step 3 — Moodle courses end-to-end 3 times
DESCRIPTION:
  Type in chat: "Zeig mir meine Moodle-Kurse"
  Verify:
    1. Moodle card pulses, camera moves to moodle card
    2. Real course names visible (Ramez's enrolled courses)
    3. No authentication errors
    4. Moodle Playwright session uses cached cookies from moodle_state.json
  Repeat 3 times.
DONE WHEN: Real Moodle course names visible in 3 consecutive runs.
```

---

```
ID: E4
OWNER: BOTH
PHASE: E
PRIORITY: CRITICAL
ESTIMATE: 45min
DEPENDS ON: E3, D7, B1
TITLE: Verify demo step 4 — Sports registration with interrupt end-to-end 3 times
DESCRIPTION:
  Highest-risk task. Ramez owns interrupt mechanism; Omar owns modal + confetti.

  PRIMARY PLAN:
    1. Type: "Melde mich für Volleyball an"
    2. Backend calls register_for_sports, raises interrupt(payload)
    3. CopilotKit emits on_interrupt event to frontend
    4. useInterrupt hook fires, setInterrupt(payload) called
    5. RegistrationModal slides up from bottom
    6. Click "Senden" — confetti fires, email sent, sports card turns lime
    7. Modal slides down

  FALLBACK (if useInterrupt unreliable):
    If the interrupt event is not firing reliably via CopilotKit, implement:
    - Parse SSE text stream for the string "confirm_email"
    - On detection: manually call setInterrupt with hardcoded payload from last tool args
    - Continue with modal flow as normal
    Ramez: if fallback needed, add explicit "confirm_email" keyword to SSE stream text.

  Test both happy path (confirm) and cancel path.
  Fix any loop that doesn't terminate on cancel.
  Repeat 3 full confirm-flow runs.
DONE WHEN: Full flow (query → modal → confirm → email → confetti) works reliably 3 consecutive times.
  SC-007 timing check: modal appears within 500ms of interrupt event. Verify via DevTools
  Network tab — note timestamp of on_interrupt chunk vs first modal render frame; gap must be <500ms.
```

---

```
ID: E5
OWNER: BOTH
PHASE: E
PRIORITY: CRITICAL
ESTIMATE: 20min
DEPENDS ON: E4
TITLE: Verify demo step 5 — Moodle deadlines end-to-end 3 times
DESCRIPTION:
  Type in chat: "Welche Deadlines habe ich diese Woche?"
  Verify:
    1. Moodle card pulses, camera moves to moodle card
    2. Real assignment deadlines from Moodle calendar visible in response
    3. Dates are accurate (not hallucinated)
    4. Card returns to idle
  Repeat 3 times.
DONE WHEN: Real Moodle deadlines visible in 3 consecutive runs.
```

---

```
ID: E6
OWNER: RAMEZ
PHASE: E
PRIORITY: BONUS
ESTIMATE: 20min
DEPENDS ON: B3, C7, E5
TITLE: Verify bonus demo step 6 — Logseq notes integration
DESCRIPTION:
  Only if B3 (notes_tools.py) is complete and LOGSEQ_GRAPH_PATH is configured.
  Type in chat: "Suche Computer Vision in meinen Notizen"
  Verify:
    1. Notes card (purple) pulses when search_notes tool fires
    2. Real note titles and previews returned
    3. Notes card returns to idle after 2s
  Run once. If it works, run 2 more times.
DONE WHEN: Notes results from Logseq vault visible in chat and notes card pulses purple.
```

---

```
ID: E7
OWNER: BOTH
PHASE: E
PRIORITY: CRITICAL
ESTIMATE: 30min
DEPENDS ON: E1, E2, E3, E4, E5
TITLE: Run complete 5-step demo 3 times consecutively — fix any failures
DESCRIPTION:
  Full demo run order (all 5 steps back to back):
    Step 1: "Was gibt es heute in der Mensa?"         → mensa card
    Step 2: "Welche Sportkurse gibt es?"              → sports card
    Step 3: "Zeig mir meine Moodle-Kurse"            → moodle card
    Step 4: "Melde mich für Volleyball an"           → modal → confirm → confetti
    Step 5: "Welche Deadlines habe ich diese Woche?" → moodle card

  Checks per run:
    - Each step completes in under 30 seconds
    - No card stays glowing after 3 seconds of idle
    - No console errors in DevTools
    - Total run time under 90 seconds
    - Modal works twice in same session (register twice)

  If any step fails: fix immediately, restart the 3-run counter.
DONE WHEN: 3 complete consecutive 5-step demo runs complete under 90 seconds each with zero errors.
```

---

## PHASE F — POLISH AND SUBMISSION
**Target**: Done by 09:30.
**Gate**: Do NOT start Phase F until E7 is passing (3 clean runs).

---

```
ID: F1
OWNER: OMAR
PHASE: F
PRIORITY: CRITICAL
ESTIMATE: 30min
DEPENDS ON: E7
TITLE: Production build — fix all TypeScript errors and warnings
DESCRIPTION:
  cd frontend
  npm run build

  Fix every error and warning in output:
    - Type errors: add proper types (no `any` unless unavoidable)
    - Missing imports: add them
    - Unused variables: remove or prefix with _
    - Missing alt text: add aria-label or alt=""
    - next/image warnings: add width/height or use unoptimized

  Run build again after each fix batch.
  Do NOT change logic — only fix type/lint issues.
  If a warning is in node_modules: add to next.config.ts webpack ignoreWarnings.
DONE WHEN: `npm run build` completes with exit code 0, zero TypeScript errors, zero Next.js warnings.
```

---

```
ID: F2
OWNER: RAMEZ
PHASE: F
PRIORITY: CRITICAL
ESTIMATE: 90min
DEPENDS ON: F1
TITLE: Deploy backend to ECS Fargate and frontend to Vercel
DESCRIPTION:
  BACKEND (ECS Fargate — needed because Playwright requires persistent browser):
  1. Confirm infra/README.md has ECR repo name and ECS cluster ARN.
     If not: create ECR repo: aws ecr create-repository --repository-name uni-co-agent
  2. Build Docker image:
     docker build -f infra/Dockerfile -t uni-co-agent .
     (Dockerfile must: FROM python:3.12-slim, uv pip install, playwright install chromium --with-deps)
  3. Push to ECR:
     aws ecr get-login-password | docker login --username AWS --password-stdin <ECR_URL>
     docker tag uni-co-agent:latest <ECR_URL>/uni-co-agent:latest
     docker push <ECR_URL>/uni-co-agent:latest
  4. Create/update ECS task definition with env vars from .env
  5. Create ECS service with ALB, get public URL (e.g. http://uni-co-alb.eu-central-1.elb.amazonaws.com)

  FRONTEND (Vercel):
  1. From frontend/: vercel --prod
  2. Set env var: AGENT_URL=<ECS ALB public URL>
  3. Note deployed URL

  VERIFY: curl <ECS_URL>/health returns {"status": "ok"}
DONE WHEN: Full demo works on public Vercel URL pointing to ECS backend — not localhost.
```

---

```
ID: F3
OWNER: OMAR
PHASE: F
PRIORITY: CRITICAL
ESTIMATE: 20min
DEPENDS ON: F1
TITLE: Performance check — maintain 58-60fps on demo hardware
DESCRIPTION:
  Temporarily add Stats component from @react-three/drei to scene.tsx:
    import { Stats } from "@react-three/drei"
    // Inside Canvas: <Stats />

  Open the app on the actual demo laptop (not dev machine).
  Run through all 5 demo steps while watching the Stats FPS counter:
    - If FPS ≥ 58: all good, proceed
    - If FPS 50-57: reduce particles to 80 (change constant in particles.tsx)
    - If FPS 45-49: disable shadows (remove castShadow/receiveShadow everywhere)
    - If FPS < 45: disable particles entirely (comment out <Particles /> in scene.tsx)

  After testing: REMOVE Stats component from scene.tsx.
  Commit change: "perf: tune particle count for demo hardware"
DONE WHEN: Stats component removed, FPS is ≥ 55fps on demo laptop during all 5 steps.
```

---

```
ID: F4
OWNER: BOTH
PHASE: F
PRIORITY: CRITICAL
ESTIMATE: 90min
DEPENDS ON: F2, F3
TITLE: Demo rehearsal x3 — both presenters together using public URL
DESCRIPTION:
  Use the public Vercel + ECS URL only (not localhost).
  Ramez narrates, Omar drives the browser.

  Per rehearsal run:
    1. Open fresh browser tab, clear any cached state
    2. Run all 5 demo steps as in E7
    3. Time the full run (must be ≤ 90 seconds for the live demo portion)
    4. Verify German queries work
    5. Run step 4 (registration) a second time in the same session to confirm
       modal fires twice without page refresh

  After each run: note any hesitation, latency spikes, or confusing moments.
  Fix immediately between runs.

  Rehearse the verbal pitch points:
    - "Multi-agent supervisor routing to specialist agents"
    - "Human-in-the-loop with LangGraph interrupt()"
    - "The red card — the locked THI API — shows our honest roadmap"
DONE WHEN: 3 consecutive rehearsal runs complete on public URL, all under 90 seconds, both presenters confident.
```

---

```
ID: F5
OWNER: BOTH
PHASE: F
PRIORITY: CRITICAL
ESTIMATE: 60min
DEPENDS ON: F4
TITLE: Create 8-slide presentation deck
DESCRIPTION:
  Create slides (Google Slides, Keynote, or Canva — whatever is fastest):

  Slide 1: Title — "Uni-Co" + tagline "Your AI Mission Control for Student Life"
            Include both names + THI hackathon logo

  Slide 2: The Problem — "University data is scattered across 6+ systems. Students waste hours."
            Show logos/icons: Mensa, Moodle, Sports, Events, Logseq, THI API (red)

  Slide 3: Architecture — "3 Data Layers"
            Diagram: [Open APIs: Neuland/Mensa] + [Playwright SSO: Moodle] + [Local: Logseq]
            Arrow to: LangGraph Supervisor → 4 specialist agents → CopilotKit → UI

  Slide 4: Live Demo — just the text "DEMO" in large font, lime on dark background

  Slide 5: Technical Depth — bullet points:
            • LangGraph interrupt() for Human-in-the-Loop
            • Multi-agent supervisor with 4 specialist agents
            • Three.js 3D campus scene with real-time tool visualization
            • Playwright browser automation for authenticated Moodle access
            • ECS Fargate deployment with persistent browser process

  Slide 6: Honest — "The Red Card"
            "The THI internal API is locked behind undocumented auth. We chose to show it
             honestly — a red pulsing border — as our roadmap, not hide it."

  Slide 7: Roadmap — "Multi-University Vision"
            Support TUM, LMU, FAU via same architecture
            Enterprise SSO via OIDC (not Playwright) when APIs open up

  Slide 8: Thank You + QR code linking to public Vercel URL + GitHub repo
DONE WHEN: 8 slides complete, exported as PDF, QR code tested and working.
```

---

```
ID: F-PRE
OWNER: RAMEZ
PHASE: F
PRIORITY: CRITICAL
ESTIMATE: 10min
DEPENDS ON: F4, F5
TITLE: Pre-cache Moodle Playwright session before leaving for venue
DESCRIPTION:
  Moodle SSO requires a full Playwright browser auth on first call (~10-30s).
  If this cold-start happens live during the demo on unfamiliar WiFi, it may
  time out or visibly stall. Run this warm-up on the actual demo laptop while
  still on reliable internet.

  For the LOCAL dev stack:
    1. From repo root: python -m agent "Zeig mir meine Moodle-Kurse"
    2. Confirm real course names appear (not an error).
    3. Verify: ls ~/.uni-co/moodle_state.json (or dir %USERPROFILE%\.uni-co on Windows)
       File must exist — it holds the cached Playwright session cookies.

  For the DEPLOYED ECS stack:
    4. curl -X POST <ECS_URL>/chat -H "Content-Type: application/json"
         -d '{"message": "Zeig mir meine Moodle-Kurse"}'
       Confirm real course names in response.
       Note: ECS container restarts clear the cache — do this right before presenting.

  If auth fails at venue: fix credentials before leaving, not on stage.
  NEVER commit ~/.uni-co/moodle_state.json — it is gitignored.
DONE WHEN: Both local and ECS versions return real Moodle course names AND local moodle_state.json file exists on disk.
```

---

```
ID: F6
OWNER: BOTH
PHASE: F
PRIORITY: BONUS
ESTIMATE: 30min
DEPENDS ON: F1, F2, F3, F4, F5
TITLE: Generate AI trailer video with Veo 3
DESCRIPTION:
  Only start if F1-F5 are ALL complete before 08:00.

  Write a Veo 3 prompt (90-second cinematic style):
    "Two developers at a hackathon, dark room, multiple monitors showing a 3D university
     campus interface with floating glowing cards. One developer narrates in German.
     Cinematic tracking shot through the Three.js scene. Text overlays: 'Uni-Co',
     'Multi-Agent AI for Students'. Dramatic orchestral music. THI Ingolstadt branding.
     End frame: QR code. Shot on ARRI, anamorphic lens."

  Generate on https://labs.google/fx/tools/veo
  If Veo not available: use RunwayML or Kling AI
  Download, add text overlays in CapCut if needed.
DONE WHEN: 60-90 second video exported and ready to attach to submission form.
```

---

## DEPENDENCY GRAPH

```
Phase A (parallel):
  Ramez: A-R1 → A-R2
         A-R1 → A-R3 → A-R5
         A-R4 (independent, DEPENDS ON: NONE)
         A-R3 → A-R6
  Omar:  A-O1 → A-O2 → A-O3
         A-O1 → A-O4

Phase B (Ramez):
  A-R4, A-R5, A-R1, A-R2, A-R3 → B1 → B2 → B5
                                        → B3 (BONUS) → B4 (BONUS)

Phase C (Omar, parallel with B):
  A-O1 → C1 → C2 → C3 → C5 → C6 → C7
                  → C4 (parallel with C3)
                              → C8 (BONUS, 45min)
  C7 requires A-O3 (Zustand store)

Phase D (Omar):
  A-O1 → D1 → D2 (requires A-O3)
             → D3 → D4 → D5 (requires A-O3) → D6 (BONUS)
                                             → D7 (requires A-O3)
                                                              → D8 (BONUS)

Phase E (both, gate: B2+B5+C7+D5):
  E1 → E2 → E3 → E4 → E5 → E7
  B3+C7 → E6 (BONUS, parallel with E5)

Phase F (gate: E7 passing):
  E7 → F1 → F2
          → F3
       F2+F3 → F4 → F5 → F6 (BONUS)
  F4+F5 → F-PRE
```

---

## CUT ORDER IF RUNNING BEHIND

1. Cut D8 (onboarding) — save 30min
2. Cut C8 (flow particles) — save 30min
3. Cut B4 (MCP web tools) — save 30min
4. Cut B3 + E6 (Logseq notes) — save 65min
5. Cut D6 (activity feed drawer) — save 20min
6. Cut F6 (trailer video) — save 30min
7. **NEVER CUT**: E1–E7, D7, B1, B2, F2, F4, F5

---

## TIMELINE

| Window | Target | Owner |
|--------|--------|-------|
| 19:30–20:30 | Phase A complete | Both |
| 20:30–23:00 | Phase B complete | Ramez |
| 20:30–23:30 | Phase C complete | Omar |
| 23:00–00:30 | Phase D complete | Omar |
| 23:00–00:30 | B3/B4 if time | Ramez |
| 00:30–03:00 | Phase E integration | Both |
| 03:00–06:00 | F1–F3 (deploy + build) | Both |
| 06:00–08:00 | F4–F5 (rehearsal + slides) | Both |
| 08:00–09:30 | F6 (trailer, bonus) | Both |
| 09:30–10:00 | Buffer / submission | Both |
| **10:00** | **SUBMISSION** | |

---

## SUMMARY

```
TOTAL TASKS: 45 (38 CRITICAL / 7 BONUS)
RAMEZ CRITICAL TOTAL: ~6.5h
OMAR CRITICAL TOTAL: ~8.5h

RAMEZ CRITICAL PATH:
A-R4 → A-R5 → A-R6 → A-R1 → A-R2 → A-R3 → B1 → B2 → B5 → E4 → E7 → F2 → F-PRE → F4

OMAR CRITICAL PATH:
A-O1 → A-O2 → A-O3 → A-O4 → C1 → C2 → C3+C4 → C5 → C6 → C7
→ D1 → D2 → D3 → D4 → D5 → D7 → E1–E7 → F1 → F3 → F4

FIRST 3 TASKS RIGHT NOW:
1. A-R4 Add active_interrupt to state.py — RAMEZ (10min, unblocks B1+B2)
2. A-R5 Remove SPORTS_REGISTRATION_TOOLS from tools.py — RAMEZ (10min, unblocks B1)
3. A-O1 Install all frontend npm packages — OMAR (parallel)
```

---

## Extension Hooks (after_tasks)

Check `.specify/extensions.yml` for `after_tasks` hooks — none configured.
