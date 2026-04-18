# /speckit.specify — Uni-Co Phase 2: Mission Control for Student Life

## INSTRUCTION FOR SPEC-KIT

Run `/speckit.specify` with this entire document as input.
Reference the project constitution for all constraints and
confirmed technical details. Use MCP fetch tool to verify
any API you are uncertain about before specifying it.
Use opensrc to load Neuland repos for schema ground truth.

---

## OVERVIEW

**Project:** Uni-Co — Autonomous AI Campus Agent
**Phase:** 2 (Makeathon MVP)
**Deadline:** Sunday April 19 2026, TUM.ai Makeathon
**Team:** Ramez Alhinn (backend) + Omar Salama (frontend)

We have a fully working Phase 1:
- LangGraph ReAct agent on AWS Bedrock Claude Sonnet
- Neuland GraphQL tools returning real live data
- Moodle courses and deadlines via Playwright SSO
- CopilotKit frontend at localhost:3000
- LangGraph CLI at localhost:8123, graph ID: uni_co

Phase 2 transforms this into something that wins
every evaluation criterion by a mile. Two things happen:

1. **Backend**: Multi-agent supervisor + write actions
2. **Frontend**: Complete UI transformation into
   "Mission Control for Student Life"

---

## PART 1 — BACKEND SPECIFICATION

### 1.1 Multi-Agent Supervisor Architecture

Replace the single ReAct agent in `agent/graph.py` with
a `langgraph-supervisor` multi-agent system.

**Supervisor**: Routes requests to specialist agents.
Model: same Bedrock Claude Sonnet. Uses `create_supervisor`
from `langgraph-supervisor` package.

**Specialist agents** (each `create_react_agent`):

```
neuland_agent
  Tools: get_mensa_menu, get_university_sports,
         get_campus_events, get_announcements,
         get_career_events, register_for_sports (NEW)
  Scope: all public Neuland GraphQL data +
         sports registration action

moodle_agent
  Tools: get_moodle_courses,
         get_moodle_upcoming_deadlines,
         get_moodle_course_content
  Scope: all Moodle Playwright SSO data

notes_agent (NEW — Logseq integration)
  Tools: search_notes, read_note, get_todos,
         get_recent_notes, get_tagged_notes
  Scope: Ramez's Logseq personal knowledge vault

web_agent
  Tools: get_server_time, youtube_transcript_mcp,
         wikipedia_mcp, brave_search_mcp,
         arxiv_mcp, fetch_mcp
  Scope: external web + research + utilities

thi_agent (SKELETON — activates when key arrives)
  Tools: get_personal_data, get_timetable, get_exams,
         get_grades, get_room_availability, get_mensa_menu,
         get_parking_info, get_thi_news, get_jobs,
         get_my_lecturers, get_lecturer_directory
  Scope: THI REST API (hiplan.thi.de)
  Status: All tools in agent/thi_rest.py, blocked by
  missing THI_API_KEY. Activates by adding THI_TOOLS
  to the thi_agent tool list and setting THI_API_KEY
  in .env. One-line change — skeleton already done.
```

**Supervisor routing prompt:**

```
You are Uni-Co, the autonomous campus assistant for
students at Technische Hochschule Ingolstadt (THI).

Route requests to the right specialist:
- neuland_agent: mensa menu, food, sports schedule,
  sports registration, campus events, announcements,
  career events — anything public from the university
- moodle_agent: enrolled courses, assignment deadlines,
  course content, anything from Moodle
- notes_agent: personal notes, todos, lecture summaries,
  research notes, anything from the student's knowledge base
- web_agent: web search, YouTube lecture summaries,
  Wikipedia lookups, arXiv papers, any external URL
- thi_agent: timetable, grades, exams, free rooms,
  lecturers, parking, print credit, university news
  (only available when THI_API_KEY is set)

Rules:
1. Always call the relevant tool. Never guess data.
2. For write actions (register for sports, send email),
   always use interrupt() and wait for human approval.
3. Respond in the same language the student uses.
4. For cross-source questions, call multiple agents.
5. Be concise. Use bullet lists for multi-item results.
6. If thi_agent tools are unavailable, say so clearly
   and offer Moodle alternatives where possible.
```

**Graph export:** The compiled supervisor graph must be
exported with the same variable name `graph` and the same
graph ID `uni_co` so langgraph-cli and CopilotKit require
zero configuration changes.

**Checkpointer:** InMemorySaver for the hackathon demo.
Document the AsyncPostgresSaver swap for production.

---

### 1.2 register_for_sports Tool (Critical Demo Step)

This is demo step 4. It must work live on Sunday.

Create in `agent/neuland.py`, add to NEULAND_TOOLS.

**Full specification:**

```python
@tool
async def register_for_sports(sport_id: str) -> str:
    """
    Register for a university sports course.
    Always requires human approval before sending.
    
    Args:
        sport_id: The ID from universitySports query.
                  Ask the user which sport if unclear.
    """
```

**Logic flow:**

```
1. Fetch all sports via get_university_sports()
2. Find course where id == sport_id
3. If not found: return helpful error with sport list
4. If requiresRegistration == False:
   return "Keine Anmeldung nötig — einfach erscheinen
   bei [location] am [weekday] um [startTime]."
5. If invitationLink is set:
   return interrupt({
     "action": "open_url",
     "url": course.invitationLink,
     "message": "Öffne diesen Link zur Anmeldung: ...",
     "sport_title": course.title.de,
     "weekday": course.weekday,
     "startTime": course.startTime,
     "endTime": course.endTime,
     "location": course.location
   })
6. If eMail is set (capital M — confirmed field name):
   Build draft German registration email:
   
   Subject: "Anmeldung [course.title.de]"
   
   Body:
   "Sehr geehrte/r Kursleiter/in,
   
   ich würde mich gerne für den Kurs
   '[course.title.de]' anmelden
   ([course.weekday], [course.startTime]–[course.endTime],
   [course.location]).
   
   Mit freundlichen Grüßen,
   [THI_USERNAME]"
   
   return interrupt({
     "action": "confirm_email",
     "to": course.eMail,
     "subject": f"Anmeldung {course.title.de}",
     "draft": [full email body as above],
     "sport_title": course.title.de,
     "weekday": course.weekday,
     "startTime": course.startTime,
     "endTime": course.endTime,
     "location": course.location
   })
   
   After resume with approved=True:
     import smtplib
     from email.mime.text import MIMEText
     username = os.environ["THI_USERNAME"]
     password = os.environ["THI_PASSWORD"]
     from_addr = f"{username}@thi.de"
     msg = MIMEText(draft, "plain", "utf-8")
     msg["From"] = from_addr
     msg["To"] = course.eMail
     msg["Subject"] = subject
     with smtplib.SMTP("smtp.office365.com", 587) as s:
       s.ehlo()
       s.starttls()
       s.login(from_addr, password)
       s.sendmail(from_addr, course.eMail, msg.as_string())
     del password  # security: remove from memory
     return f"✓ Anmeldung gesendet an {course.eMail}"
   
   After resume with approved=False:
     return "Anmeldung abgebrochen."

7. If neither invitationLink nor eMail:
   return "Keine Registrierungsmethode gefunden.
   Prüfe thi.de/en/service/sports/ direkt."
```

**SMTP configuration:**
- Server: smtp.office365.com, port 587, STARTTLS
- From: THI_USERNAME@thi.de
- Credentials: THI_USERNAME + THI_PASSWORD from env
- Delete password variable immediately after send

---

### 1.3 Logseq Notes Tools

Create `agent/notes_tools.py`. This gives the agent
access to Ramez's personal Logseq knowledge vault.

Logseq stores notes as plain `.md` files in a local
folder. No external server needed — pure pathlib.

**Environment variable required:**
```
LOGSEQ_GRAPH_PATH=/path/to/logseq/graph/pages
```

**Tools to implement:**

```python
@tool
async def search_notes(query: str) -> str:
    """
    Search Logseq notes by content.
    Returns matching notes with title and preview.
    """
    # rglob("*.md"), case-insensitive content match
    # Return top 10 matches as JSON
    # Each: {title, path, preview: content[:300]}

@tool
async def read_note(title: str) -> str:
    """
    Read a specific Logseq note by its title.
    Returns the full markdown content.
    """
    # rglob(f"{title}.md"), return content
    # Handle not found gracefully

@tool
async def get_todos() -> str:
    """
    Get all TODO items from all Logseq notes.
    Returns outstanding tasks with source note.
    """
    # Search all .md files for "TODO" and "- [ ]" lines
    # Return top 50 as JSON with note title + todo text

@tool
async def get_recent_notes(n: int = 10) -> str:
    """
    Get the N most recently modified notes.
    Useful for "what was I working on?" queries.
    """
    # Sort by file mtime descending
    # Return title + preview for each

@tool
async def get_tagged_notes(tag: str) -> str:
    """
    Get all notes that contain a specific tag.
    Logseq tags: #tag or [[tag]] syntax.
    """
    # Search for f"#{tag}" and f"[[{tag}]]"
    # Return matching notes
```

**Register in tools.py:**

```python
NOTES_TOOLS = [
  search_notes, read_note,
  get_todos, get_recent_notes, get_tagged_notes
]
```

Add to `notes_agent` in the supervisor. Add to
`.env.example` with comment explaining Logseq path.

---

### 1.4 MCP Web Tools Integration

Wire these MCP servers into `web_agent` via
`langchain-mcp-adapters`. Each tool must be available
as a standard LangChain tool in the web_agent tool list.

**YouTube Transcript:**
```python
# No API key. High demo value.
# Tool: get_youtube_transcript(url) → transcript text
# Use case: "Summarise this lecture video"
```

**Brave Search:**
```python
# Requires BRAVE_API_KEY in .env (free tier)
# Tool: brave_search(query) → web results
# Use case: "Find internship opportunities at Audi"
```

**Wikipedia:**
```python
# No auth. German language support.
# Tool: wikipedia_search(query, lang="de")
# Use case: factual lookups, German content
```

**arXiv:**
```python
# No auth. CS/engineering papers.
# Tool: arxiv_search(query, max_results=5)
# Use case: "Find papers on transformer attention"
```

**Fetch:**
```python
# No auth. URL → clean markdown.
# Tool: fetch_url(url) → markdown content
# Use case: Fetch any THI page, job listing
```

---

### 1.5 AgentState Updates

Update `agent/state.py` TypedDict for Phase 2:

```python
class AgentState(TypedDict):
    messages: list
    working_memory: dict

    # THI REST (conditional on THI_API_KEY)
    thi_session: str | None
    thi_session_created: float
    thi_username: str | None
    is_student: bool

    # Moodle (Playwright SSO)
    moodle_playwright_cookies: dict | None

    # User context
    user_preferences: dict
    university: str  # "THI" | "TUM" | "LMU"

    # Phase 2 additions
    active_interrupt: dict | None  # current HiTL payload
    logseq_graph_path: str | None  # from env
```

---

### 1.6 FastAPI Server Updates (agent/server.py)

The `/chat` SSE endpoint must emit structured events
that the frontend can parse to trigger 3D scene animations.

**Current:** streams raw text tokens.

**Required:** also emit structured tool call events
as special SSE event types:

```
event: tool_start
data: {"tool": "get_mensa_menu", "input": {...}}

event: tool_end
data: {"tool": "get_mensa_menu", "duration_ms": 342, "status": "success"}

event: tool_error
data: {"tool": "get_mensa_menu", "error": "..."}

event: interrupt
data: {"action": "confirm_email", "to": "...", "draft": "...",
       "sport_title": "...", "weekday": "...",
       "startTime": "...", "endTime": "...", "location": "..."}

event: thinking
data: {}

event: done
data: {}
```

Check the CopilotKit docs via fetch MCP to confirm
whether CopilotKit already handles tool_start/tool_end
events or whether we need custom SSE events alongside.

---

## PART 2 — FRONTEND SPECIFICATION

### 2.1 Core Layout Transformation

Replace `frontend/src/app/page.tsx` completely.

The new layout is a split-panel "Mission Control":

```
┌─────────────────────────────────────────────────────┐
│  HEADER (48px) — "Uni-Co" logo + status indicators  │
├───────────────────┬─────────────────────────────────┤
│                   │                                 │
│   BRAIN PANEL     │      CAMPUS PANEL               │
│   (40% width)     │      (60% width)                │
│                   │                                 │
│   Dark streaming  │      Three.js 3D scene          │
│   chat with       │      THI campus building        │
│   tool cards      │      floating data cards        │
│                   │      particle system            │
│                   │                                 │
├───────────────────┴─────────────────────────────────┤
│  ACTIVITY FEED (52px) — scrolling tool call history │
└─────────────────────────────────────────────────────┘
```

Panels do not scroll individually. The full viewport
is the app. No browser scrollbars visible.
Minimum supported width: 1280px.

---

### 2.2 Header Bar

Height: 48px
Background: rgba(0,0,0,0.95)
Border-bottom: 1px solid rgba(170,255,0,0.1)
Position: fixed top-0 left-0 right-0 z-50

Left: "Uni-Co" in JetBrains Mono 18px weight 700 white
      Lime dot (8px) pulsing when agent is processing

Center: Status pills (small, 24px height):
  🟢 Neuland — confirmed working, always green
  🟢 Moodle — green when session active
  🟡 THI API — yellow "Pending Key" always
  🟢 Logseq — green when LOGSEQ_GRAPH_PATH set

Right: Last tool call timestamp in #888 12px mono

---

### 2.3 Brain Panel — Left 40%

Background: #0A0A0A
Border-right: 1px solid rgba(255,255,255,0.06)
Overflow: hidden (no scrollbar visible on panel itself)
Chat area: overflow-y: auto with custom thin scrollbar

**Progress bar:**
Position: absolute top-0 left-0 right-0 height 2px
Background: #AAFF00
Framer Motion: scaleX 0→1 when thinking, then fades out
layoutId: "progress-bar" for smooth transitions

**Empty state (no messages yet):**
Centered content:
  "Uni-Co" in 32px white JetBrains Mono
  Tagline: "Your university, on autopilot." in lime 14px
  4 suggested prompt pills in a 2x2 grid:
    "Was gibt es heute in der Mensa?" 🍽
    "Welche Sportkurse gibt es Donnerstag?" ⚽
    "Liste meine Moodle-Kurse" 📚
    "Was sind meine nächsten Deadlines?" 📅
  Each pill: glass card, lime border on hover,
  click → fires that message via CopilotKit

**User messages:**
Right-aligned, max-width 85%
Background: rgba(170,255,0,0.08)
Border: 1px solid rgba(170,255,0,0.2)
Border-radius: 12px 12px 4px 12px
Font: Inter 14px weight 500, color white
Framer Motion: slide in from right + fade

**Agent messages:**
Left-aligned, full width, no bubble
Font: JetBrains Mono 13px, color #DDDDDD
Typewriter effect: reveal at 8ms per character
No background — raw text on dark surface
Framer Motion: fade in as text reveals

**Tool call cards:**
Appear between agent thinking and response.
Inline in the message flow, left-aligned.
Width: 100%, box-sizing: border-box

Card anatomy:
```
┌─ Tool Call ────────────────────────────────────────┐
│  [icon] get_university_sports    ⏱ running...      │
│                                                     │
│  INPUT  { "day": "Donnerstag" }                     │
│                                                     │
│  OUTPUT ▸ (collapsed, click to expand)              │
└──────────────────────────────────────────────────── ┘
```

Styling:
  Background: rgba(170,255,0,0.04)
  Border-left: 3px solid #AAFF00
  Border-radius: 0 8px 8px 0
  Padding: 12px 16px
  Margin: 8px 0

States:
  running: lime dot pulsing + "running..." text
  done: "✓ [duration]ms" in lime
  error: "✗ [error]" in red

Tool icons (unicode, no images needed):
  get_mensa_menu → 🍽
  get_university_sports → ⚽
  get_campus_events → 📅
  get_announcements → 📢
  get_career_events → 💼
  get_moodle_courses → 📚
  get_moodle_upcoming_deadlines → ⏰
  get_moodle_course_content → 📖
  register_for_sports → 🏃
  search_notes → 🧠
  read_note → 📝
  get_todos → ✅
  brave_search → 🔍
  fetch_url → 🌐
  get_youtube_transcript → 🎥
  arxiv_search → 🔬
  wikipedia_search → 📖
  get_server_time → ⏱

Framer Motion: slide up 20px + fade in entrance.
AnimatePresence wraps the tool cards list.

**Input area:**
Position: sticky bottom-0
Background: rgba(10,10,10,0.95)
Border-top: 1px solid rgba(255,255,255,0.06)
Padding: 16px

Textarea (not input):
  Background: rgba(255,255,255,0.04)
  Border: 1px solid rgba(255,255,255,0.1)
  Border-radius: 12px
  Padding: 12px 48px 12px 16px
  Font: Inter 14px, color white
  Resize: none, rows: 1 auto-expanding to max 4
  Placeholder: "Frag Uni-Co..." in #555
  Focus: border-color rgba(170,255,0,0.4)

Submit button: absolute right 24px bottom 24px
  Background: #AAFF00 when has text, #333 when empty
  Color: #000
  Border-radius: 8px, size 32x32
  Icon: arrow up (→)
  Transition: 0.15s background

---

### 2.4 Campus Panel — Right 60%

Background: #0A0A0A
Contains only the Three.js Canvas.
No other DOM elements inside this panel.
Canvas: width 100%, height 100%

**Three.js Canvas setup:**
```tsx
<Canvas
  shadows
  camera={{ position: [9, 6, 9], fov: 42 }}
  gl={{ antialias: true, alpha: false }}
  style={{ background: '#0A0A0A' }}
>
  <Suspense fallback={null}>
    <Scene />
  </Suspense>
</Canvas>
```

**Lighting rig:**
```tsx
<ambientLight intensity={0.35} />
<pointLight
  position={[0, 8, 0]}
  color="#AAFF00"
  intensity={1.4}
  castShadow
/>
<pointLight
  position={[-5, 3, 5]}
  color="#ffffff"
  intensity={0.3}
/>
<hemisphereLight
  skyColor="#0A0A2E"
  groundColor="#000000"
  intensity={0.5}
/>
```

**Ground plane:**
```tsx
<mesh rotation={[-Math.PI/2, 0, 0]} receiveShadow>
  <planeGeometry args={[24, 24]} />
  <meshStandardMaterial color="#111111" />
</mesh>
<gridHelper
  args={[24, 24, '#AAFF00', '#AAFF00']}
  position={[0, 0.01, 0]}
  material-opacity={0.06}
  material-transparent
/>
```

**THI Building (box cluster, low-poly aesthetic):**

All boxes use `meshStandardMaterial` with:
- `color`: deep navy
- `emissive`: slightly brighter navy
- `emissiveIntensity`: 0.15–0.2
- `castShadow`, `receiveShadow`

```tsx
// Main block — largest, central
<Box position={[0,1,0]} args={[4,2,3]}>
  <meshStandardMaterial
    color="#1A1A2E" emissive="#0F3460" emissiveIntensity={0.15}
  />
</Box>

// Tower — taller, right side
<Box position={[1.5,2.5,0]} args={[1,3,1]}>
  <meshStandardMaterial
    color="#16213E" emissive="#0F3460" emissiveIntensity={0.2}
  />
</Box>

// Left wing — lower, wider
<Box position={[-2,0.75,0]} args={[2,1.5,3]}>
  <meshStandardMaterial
    color="#1A1A2E" emissive="#0F3460" emissiveIntensity={0.1}
  />
</Box>

// Small connector block
<Box position={[0.5,2,0]} args={[1,0.5,1]}>
  <meshStandardMaterial color="#0F3460" emissive="#0F3460" emissiveIntensity={0.3} />
</Box>
```

**Data cards — 6 floating cards:**

Each card is a `RoundedBox` from drei (args: [1.8, 1.1, 0.12, 6]).
Card face has a `Text` component from drei showing icon + label.
Cards have two mesh layers: face (dark) + border frame (colored).

Card definitions:
```
name: "mensa"
position: [-4, 2.5, 1.5]
rotation: [0, 0.4, 0]
icon: "🍽"
label: "MENSA"
borderColor_idle: "#333333"
borderColor_active: "#AAFF00"

name: "sports"
position: [4, 2.5, 1.5]
rotation: [0, -0.4, 0]
icon: "⚽"
label: "SPORTS"
borderColor_idle: "#333333"
borderColor_active: "#AAFF00"

name: "moodle"
position: [0, 4, -2.5]
rotation: [0.15, 0, 0]
icon: "📚"
label: "MOODLE"
borderColor_idle: "#333333"
borderColor_active: "#AAFF00"

name: "events"
position: [-3.5, 3.5, -1.5]
rotation: [0, 0.5, 0]
icon: "📅"
label: "EVENTS"
borderColor_idle: "#333333"
borderColor_active: "#AAFF00"

name: "notes"
position: [0, 4.5, 2.5]
rotation: [-0.15, 0, 0]
icon: "🧠"
label: "NOTES"
borderColor_idle: "#4C1D95"
borderColor_active: "#8B5CF6"
note: "Purple — personal data layer, distinct from lime"

name: "thi"
position: [3.5, 3.5, -1.5]
rotation: [0, -0.5, 0]
icon: "🔒"
label: "THI API"
borderColor_idle: "rgba(255,68,68,0.4)"
borderColor_active: "rgba(255,68,68,0.4)"
note: "ALWAYS LOCKED — red pulsing. Never activates."
note: "This is intentional. Shows honesty + depth."
```

**Card active state (when activeCard matches):**

Using `useFrame` in each card component:
```tsx
// Float animation
mesh.position.y = baseY + Math.sin(state.clock.elapsed * 2) * 0.12

// Scale spring (use useSpring from @react-spring/three)
scale: activeCard === name ? 1.08 : 1.0

// Border emissive intensity
material.emissiveIntensity = activeCard === name ? 1.2 : 0.0

// Active glow point light (rendered only when active)
{activeCard === name && (
  <pointLight
    position={cardPosition}
    color={activeColor}
    intensity={1.5}
    distance={3}
  />
)}
```

**THI card (always locked):**
```tsx
// Slow red pulse regardless of activeCard state
material.emissiveIntensity = Math.sin(state.clock.elapsed * 1.5) * 0.3 + 0.15
```

**Last query time on cards:**
Show below label using Text component, smaller font:
```tsx
<Text
  position={[0, -0.32, 0.07]}
  fontSize={0.08}
  color="#666666"
  font="/fonts/JetBrainsMono.woff"
>
  {lastToolTime[cardName]
    ? lastToolTime[cardName].toLocaleTimeString('de-DE')
    : '—'}
</Text>
```

**Particle System (instanced mesh — critical for 60fps):**

```tsx
// 200 ambient particles, instanced for performance
const PARTICLE_COUNT = 200
const particlePositions = useRef(
  new Float32Array(PARTICLE_COUNT * 3)
    .map(() => (Math.random() - 0.5) * 16)
)

useFrame(() => {
  // drift each particle upward, reset when y > 5
  for (let i = 0; i < PARTICLE_COUNT; i++) {
    particlePositions.current[i * 3 + 1] += 0.002
    if (particlePositions.current[i * 3 + 1] > 5) {
      particlePositions.current[i * 3 + 1] = -2
    }
  }
  instancedMesh.current.instanceMatrix.needsUpdate = true
})

return (
  <instancedMesh ref={instancedMesh} args={[null, null, PARTICLE_COUNT]}>
    <sphereGeometry args={[0.025, 4, 4]} />
    <meshBasicMaterial color="#AAFF00" transparent opacity={0.4} />
  </instancedMesh>
)
```

**Flow particles (when tool activates):**

When `activeCard` changes to a non-null value:
Spawn 40 "flow" particles that travel from building
center [0, 1.5, 0] to target card position.

Use a separate ref array for flow particles.
Each flow particle: position lerps from origin to
target over 60 frames (1 second at 60fps).
Remove from array after arrival.
These are additional instanced meshes, brighter:
color: #AAFF00, opacity: 0.9, size: 0.04

**Camera rig:**

```tsx
<OrbitControls
  ref={controlsRef}
  autoRotate={!isThinking && !activeCard}
  autoRotateSpeed={0.4}
  enablePan={false}
  enableZoom={false}
  minPolarAngle={Math.PI / 6}
  maxPolarAngle={Math.PI / 2.2}
  target={[0, 1.5, 0]}
/>
```

Camera position presets (spring animated on activeCard change):
```tsx
const cameraPresets = {
  mensa:  { position: [-7, 4, 6] },
  sports: { position: [7, 4, 6] },
  moodle: { position: [0, 6, -5] },
  events: { position: [-6, 5, -4] },
  notes:  { position: [0, 7, 4] },
  null:   { position: [9, 6, 9] },  // idle
}
```

Use `useSpring` from `@react-spring/three` to animate
camera position changes. Stiffness: 60, damping: 20.
Disable OrbitControls during camera animation.

---

### 2.5 Zustand State Bridge

`frontend/src/lib/scene-store.ts` — the single
source of truth connecting CopilotKit tool events
to the Three.js scene and UI components.

```typescript
import { create } from "zustand"

type SceneCard =
  "mensa" | "sports" | "moodle" | "events" | "notes" | "thi" | null

type ToolHistoryEntry = {
  id: string           // crypto.randomUUID()
  tool: string
  duration_ms: number
  status: "success" | "error"
  timestamp: Date
  input: unknown
  output: unknown
}

type InterruptPayload = {
  action: "confirm_email"
  to: string
  subject: string
  draft: string
  sport_title: string
  weekday: string
  startTime: string
  endTime: string
  location: string
}

interface SceneStore {
  // 3D scene state
  activeCard: SceneCard
  isThinking: boolean
  lastToolTime: Record<string, Date>

  // Activity feed
  toolHistory: ToolHistoryEntry[]

  // Sports registration modal
  interruptPayload: InterruptPayload | null

  // Actions
  setActiveCard: (card: SceneCard) => void
  setThinking: (v: boolean) => void
  setLastToolTime: (tool: string, time: Date) => void
  addToolHistory: (entry: ToolHistoryEntry) => void
  setInterrupt: (payload: InterruptPayload) => void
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
  setLastToolTime: (tool, time) =>
    set((s) => ({ lastToolTime: { ...s.lastToolTime, [tool]: time } })),
  addToolHistory: (entry) =>
    set((s) => ({ toolHistory: [entry, ...s.toolHistory].slice(0, 100) })),
  setInterrupt: (payload) => set({ interruptPayload: payload }),
  clearInterrupt: () => set({ interruptPayload: null }),
}))
```

**Tool to card mapping:**
```typescript
export const TOOL_TO_CARD: Record<string, SceneCard> = {
  get_mensa_menu: "mensa",
  get_university_sports: "sports",
  get_campus_events: "events",
  get_announcements: "events",
  get_career_events: "events",
  register_for_sports: "sports",
  get_moodle_courses: "moodle",
  get_moodle_upcoming_deadlines: "moodle",
  get_moodle_course_content: "moodle",
  search_notes: "notes",
  read_note: "notes",
  get_todos: "notes",
  get_recent_notes: "notes",
  get_tagged_notes: "notes",
  // thi_agent tools (when key arrives):
  get_personal_data: "thi",
  get_timetable: "thi",
  get_exams: "thi",
  get_grades: "thi",
  get_room_availability: "thi",
}
```

**CopilotKit integration in chat panel:**

```tsx
const { visibleMessages, appendMessage, isLoading } =
  useCopilotChat({
    onToolCall: async ({ name, args, result, isError }) => {
      const card = TOOL_TO_CARD[name] ?? null
      const store = useSceneStore.getState()

      if (!result) {
        // Tool starting
        store.setThinking(true)
        store.setActiveCard(card)
        store.setLastToolTime(name, new Date())
      } else {
        // Tool completed
        const duration = Date.now() - (store.lastToolTime[name]?.getTime() ?? Date.now())
        store.addToolHistory({
          id: crypto.randomUUID(),
          tool: name,
          duration_ms: duration,
          status: isError ? "error" : "success",
          timestamp: new Date(),
          input: args,
          output: result,
        })
        store.setThinking(false)
        // Keep card lit for 2s then reset
        setTimeout(() => store.setActiveCard(null), 2000)
      }
    }
  })
```

---

### 2.6 Sports Registration Modal

`frontend/src/components/registration-modal.tsx`

Conditionally rendered based on `interruptPayload`.
Uses `AnimatePresence` from Framer Motion.

**Backdrop:**
```tsx
<motion.div
  initial={{ opacity: 0 }}
  animate={{ opacity: 1 }}
  exit={{ opacity: 0 }}
  style={{
    position: 'fixed', inset: 0,
    background: 'rgba(0,0,0,0.88)',
    backdropFilter: 'blur(16px)',
    zIndex: 100,
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
  }}
>
```

**Modal card:**
```tsx
<motion.div
  initial={{ y: '100%', opacity: 0 }}
  animate={{ y: 0, opacity: 1 }}
  exit={{ y: '100%', opacity: 0 }}
  transition={{ type: 'spring', stiffness: 300, damping: 30 }}
  style={{
    background: 'rgba(15,15,15,0.97)',
    border: '1px solid rgba(170,255,0,0.25)',
    borderRadius: 16,
    padding: 32,
    maxWidth: 580,
    width: '100%',
    margin: '0 20px',
  }}
>
```

**Modal content layout:**
1. Sport title — white 28px Inter 700
2. Details row — lime 14px:
   `📅 {weekday} · ⏰ {startTime}–{endTime} · 📍 {location}`
3. Thin divider — 1px rgba(170,255,0,0.1)
4. To: label + email in #888 12px JetBrains Mono
5. Textarea — editable email draft, 9 rows
   JetBrains Mono 13px, dark bg, white text
6. Button row:

**"Senden ✓" button:**
- Default: background #AAFF00, color #000, weight 700
- On click:
  1. Button text morphs: "Senden ✓" → "✓ Gesendet!"
     (Framer Motion layoutId animation)
  2. `canvas-confetti` fires:
     ```ts
     confetti({
       particleCount: 120,
       spread: 70,
       colors: ['#AAFF00', '#ffffff', '#00ff88'],
       origin: { y: 0.7 }
     })
     ```
  3. Scene store: sports card stays lit permanently
     (set a `registeredCard` flag in store)
  4. Call `onApprove(editedDraft)` callback
  5. Auto-close after 2000ms via `setTimeout`

**"Abbrechen" button:**
- Background: transparent
- Border: 1px solid rgba(255,68,68,0.5)
- Color: #FF4444
- On click: `clearInterrupt()`, modal slides down

---

### 2.7 Activity Feed

`frontend/src/components/activity-feed.tsx`

Position: fixed bottom-0, height 52px, full width
Background: rgba(0,0,0,0.95)
Border-top: 1px solid rgba(170,255,0,0.12)
Padding: 0 16px
Z-index: 50

Content: horizontal flex, overflow-x: auto
Items: new ones appear on the right
Framer Motion: `layout` prop on each item for smooth reflow

**Each entry (pill):**
```
Height: 32px
Border-radius: 16px
Background: rgba(255,255,255,0.04)
Border: 1px solid rgba(255,255,255,0.08)
Padding: 0 12px
Gap: 6px
Display: flex, align-items: center
Flex-shrink: 0
```

Content:
```
● (8px dot, lime=success, red=error)
[tool name, max 20 chars, JetBrains Mono 12px]
[duration badge: "342ms" in rgba(255,255,255,0.4)]
[time: "14:23" in #555 11px]
```

Hover: `border-color rgba(170,255,0,0.2)`, cursor pointer

Click: opens drawer showing full JSON.
Drawer: bottom sheet sliding up from activity feed.
Height: 300px, background #111, full width.
Contains: tool name, timestamp, duration, input JSON,
output JSON both syntax-highlighted in dark theme.
Close: click outside or press Escape.

---

### 2.8 Header Component

`frontend/src/components/header.tsx`

```tsx
<header style={{
  position: 'fixed', top: 0, left: 0, right: 0,
  height: 48, zIndex: 60,
  background: 'rgba(0,0,0,0.95)',
  borderBottom: '1px solid rgba(170,255,0,0.1)',
  display: 'flex', alignItems: 'center',
  padding: '0 20px', gap: 16,
}}>
  {/* Logo */}
  <span style={{
    fontFamily: 'JetBrains Mono', fontSize: 18,
    fontWeight: 700, color: 'white',
    display: 'flex', alignItems: 'center', gap: 8,
  }}>
    <motion.div
      animate={{ scale: isThinking ? [1, 1.3, 1] : 1 }}
      transition={{ repeat: isThinking ? Infinity : 0, duration: 0.8 }}
      style={{ width: 8, height: 8, borderRadius: '50%', background: '#AAFF00' }}
    />
    Uni-Co
  </span>

  {/* Spacer */}
  <div style={{ flex: 1 }} />

  {/* Status pills */}
  {STATUS_INDICATORS.map(({ label, status, icon }) => (
    <StatusPill key={label} label={label}
      status={status} icon={icon} />
  ))}
</header>
```

Status indicators:
```
Neuland: always green (confirmed working)
Moodle: green when Playwright session exists, yellow otherwise
Logseq: green when LOGSEQ_GRAPH_PATH set, gray otherwise
THI API: always yellow "Pending Key"
```

---

### 2.9 Onboarding Screen

`frontend/src/components/onboarding.tsx`

Shown when agent reports credentials not configured.
Detected via GET /health response body.

Full-screen, #0A0A0A background, z-index 200.

```tsx
// Particle background — pure CSS, no Three.js
// 100 absolute-positioned dots
// CSS animation: float upward 4-8s, infinite alternate
// opacity 0.2-0.5, size 2-4px, color #AAFF00

// Staggered entrance (Framer Motion):
// t=0ms:   "Uni-Co" white 80px Inter 800
// t=400ms: "Your university, on autopilot." lime 20px
// t=800ms: glass credential card slides up

// Credential card:
background: rgba(255,255,255,0.03)
border: 1px solid rgba(255,255,255,0.08)
border-radius: 16px
padding: 40px
max-width: 420px
width: calc(100% - 40px)

// THI Username input
// THI Password input
// LOGSEQ_GRAPH_PATH input (optional, smaller text)

// "Connect →" button: #AAFF00 bg, #000 text
// On click: particles spiral inward (CSS class toggle)
// POST credentials to backend → on success mount main app
```

---

### 2.10 File Structure to Create

```
frontend/src/
  lib/
    agent-events.ts        Type definitions + TOOL_TO_CARD map
    scene-store.ts         Zustand store (complete schema above)

  components/
    header.tsx             Status bar + logo + thinking dot
    chat-panel.tsx         Left 40% — brain panel
    tool-call-card.tsx     Individual tool call card component
    campus-scene/
      index.tsx            Canvas wrapper + Suspense
      scene.tsx            Full Three.js scene composition
      building.tsx         THI building box cluster
      data-card.tsx        Individual floating data card
      particles.tsx        Instanced ambient + flow particles
      camera-rig.tsx       OrbitControls + spring animation
      lights.tsx           All lighting configuration
    activity-feed.tsx      Bottom strip + drawer
    registration-modal.tsx Sports registration HiTL flow
    onboarding.tsx         First-time credential setup

  app/
    page.tsx               REPLACE — new split-panel layout
    globals.css            Add JetBrains Mono import
                           Add custom scrollbar styles
                           Add scanline texture CSS

  hooks/
    use-tool-bridge.ts     CopilotKit onToolCall → scene store
```

---

### 2.11 npm Dependencies to Install

```bash
# Three.js ecosystem (pinned versions — r128 required)
npm install three@0.128.0
npm install @react-three/fiber@8.17.10
npm install @react-three/drei@9.122.0
npm install @react-spring/three@9.7.5

# Animation
npm install framer-motion@11

# State
npm install zustand@5

# Confetti
npm install canvas-confetti
npm install --save-dev @types/canvas-confetti

# Fonts (if not already present)
npm install @fontsource/jetbrains-mono
npm install @fontsource/inter
```

**Version pinning is critical.** Three.js r128 is required
for CopilotKit compatibility. Do not upgrade to r140+.
Verify each version before installing via:
  fetch https://npmjs.com/package/@react-three/fiber

---

## PART 3 — CROSS-CUTTING CONCERNS

### 3.1 Performance Requirements

- Three.js scene: 60fps on MacBook M1, no exceptions
- Use instanced mesh for ALL particle systems
- Never create new objects in `useFrame` (causes GC)
- Pre-allocate all particle position arrays in `useRef`
- Lazy-load Three.js Canvas with `dynamic` import
- Use `Suspense` fallback (null or skeleton) for Canvas
- Framer Motion: use CSS `transform` only, never layout
- No `useEffect` + `setTimeout` for animations
  → use `useFrame` for Three.js, Framer Motion for DOM

### 3.2 Demo Stability Requirements

- No console errors in production build
- `npm run build` must pass before demo
- All external API calls have 15-second timeouts
- Graceful fallback if Neuland GraphQL is slow
- Registration modal works even without SMTP configured
  (show draft + simulate approval for demo mode)
- Three.js scene degrades gracefully on slow GPUs
  (reduce particle count via device detection)
- Keyboard shortcut: Ctrl+D = demo mode (pre-filled answers)

### 3.3 Environment Variables

Add to `.env.example`:
```bash
# AWS Bedrock (arrive Saturday at workshop)
AWS_ACCESS_KEY_ID=
AWS_SECRET_ACCESS_KEY=
AWS_DEFAULT_REGION=eu-central-1
BEDROCK_MODEL=eu.anthropic.claude-sonnet-4-5-20251001-v1:0

# THI credentials (student login)
THI_USERNAME=firstname.lastname
THI_PASSWORD=your_thi_password

# Logseq personal knowledge base
LOGSEQ_GRAPH_PATH=/Users/your-name/logseq/pages

# MCP web tools
BRAVE_API_KEY=your_brave_api_key

# Optional observability
LANGSMITH_API_KEY=
LANGCHAIN_PROJECT=uni-co

# Optional ElevenLabs (Phase 3 voice)
ELEVENLABS_API_KEY=

# Optional Google AI (Bedrock fallback)
GOOGLE_API_KEY=
```

### 3.4 External References to Verify

Before writing any implementation code, use the
fetch MCP tool to verify these APIs are correct:

```
fetch https://docs.copilotkit.ai
  → confirm: useCopilotChat onToolCall signature
  → confirm: how tool results are passed to callback
  → confirm: interrupt() handling in frontend

fetch https://docs.pmnd.rs/react-three-fiber/api/hooks
  → confirm: useFrame hook API (state.clock.elapsed)
  → confirm: Canvas props for r128

fetch https://npmjs.com/package/@react-three/drei
  → confirm: v9.x is compatible with three r128
  → confirm: RoundedBox args format
  → confirm: Text component font loading

fetch https://npmjs.com/package/@react-three/fiber
  → confirm: v8.x is compatible with three r128

fetch https://langchain-ai.github.io/langgraph/how-tos/human_in_the_loop/
  → confirm: interrupt() Python API signature
  → confirm: how resume works with approved value

fetch https://neuland.app/en/docs/contribute/architecture
  → confirm: Neuland API structure for pitch
```

Also load source repos:
```
npx opensrc neuland-ingolstadt/neuland.app-native
  → confirm eMail capital M in sports type
  → confirm meals not dishes in food type
  → confirm thinews not thiwebinfo for news endpoint
  → get exact TypeScript interfaces for Pydantic models

npx opensrc neuland-ingolstadt/neuland.app-backend
  → confirm GraphQL resolvers match our queries
  → confirm CampusType, WeekdayType enum values

npx opensrc DataReply/makeathon
  → get Bedrock integration patterns
  → get S3 Vectors RAG pattern for Phase 3
```

---

## PART 4 — THE WINNING ARGUMENT

This section is for the pitch, not the code.
Spec-kit should include this in the spec so every
implementation decision is made with it in mind.

**Why Uni-Co wins every criterion:**

**Innovation / Ambition (25%):**
- Built for a second university (THI, not TUM)
  proving portability is real, not claimed
- 3 distinct data layers no other team has:
  public campus (Neuland) + personal university (Moodle)
  + personal knowledge (Logseq) — unique in the world
- Agent actually logs in via real SSO browser automation
- Multi-agent supervisor with specialist agents
- Locked THI API card shows honest ambition and depth

**UI / UX (25%):**
- Three.js 3D campus scene — no other team will have this
- Agent brain visible in real-time (tool call cards)
- Sports registration modal + confetti = physical wow moment
- "Bloomberg terminal meets video game HUD"
  → feels like 2030 at a 2026 hackathon
- Activity feed proves every call was real data

**Overall Quality (25%):**
- Tested with Ramez's real account: mensa, sports, Moodle
- 100% real data — zero mocking
- Agent responds correctly in German and English
- 4 of 5 demo steps confirmed working before hackathon
- 5th step (registration) to be completed Saturday

**Presentation (25%):**
- 90-second live demo + AI-generated trailer video
- "We built it for ourselves" — personal story
- Locked card tells the story of real obstacles overcome
- Architecture diagram shows clear Phase 3+ roadmap
- "One adapter change = TUM support" live code diff

**The 30-second pitch:**
"Every team here built a TUM wrapper. We built for
our own university — THI Ingolstadt — because we are
the users. Our agent doesn't just chat about university
data. It logs into Moodle, fetches your real courses,
and registers you for volleyball via actual email.
Watch."

---

## CONSTRAINTS SUMMARY FOR SPEC-KIT

These are hard constraints. No spec output can violate them.

1. graph ID "uni_co" — IMMUTABLE
2. three.js r128 — PINNED VERSION
3. EU inference profiles only — eu.anthropic.*
4. CopilotKit route.ts — DO NOT MODIFY
5. All write actions — LangGraph interrupt() required
6. Credentials — never in LLM context
7. SMTP password — del after smtplib.login()
8. uv — only Python package manager
9. langgraph-cli — port 8123
10. FastAPI — port 8000
11. Next.js — port 3000
12. eMail field in Neuland sports — capital M
13. Food nested array — "meals" not "dishes"
14. THI API news endpoint — "thinews" not "thiwebinfo"
15. Playwright session cache — ~/.uni-co/ not in repo
