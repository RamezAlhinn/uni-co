# Data Model: Uni-Co Phase 2

**Feature**: 001-phase2-mission-control  
**Date**: 2026-04-18

---

## Backend Entities

### AgentState (extends existing TypedDict)

```python
class AgentState(TypedDict, total=False):
    # Existing (unchanged):
    messages: Annotated[list[AnyMessage], add_messages]
    working_memory: dict[str, Any]
    thi_session: str | None
    thi_session_created: float
    thi_username: str | None
    is_student: bool
    moodle_playwright_cookies: dict[str, Any] | None
    user_preferences: dict[str, Any]
    university: str

    # NEW in Phase 2:
    active_interrupt: dict[str, Any] | None  # current HiTL payload
    logseq_graph_path: str | None            # from env at runtime
```

### RegistrationInterruptPayload (dict shape for interrupt())

```python
{
    "action": "confirm_email",          # str, always this value
    "sport_title": str,                 # e.g. "Volleyball (Anfänger)"
    "weekday": str,                     # e.g. "Donnerstag"
    "startTime": str,                   # e.g. "18:00"
    "endTime": str,                     # e.g. "19:30"
    "location": str,                    # e.g. "Sporthalle A"
    "to": str,                          # course eMail (capital M confirmed)
    "subject": str,                     # "Anmeldung [title]"
    "draft": str,                       # full German email body
}
# OR for link-based registration:
{
    "action": "open_url",
    "sport_title": str,
    "weekday": str,
    "startTime": str,
    "endTime": str,
    "location": str,
    "url": str,                         # invitationLink
}
```

### InterruptResumePayload (sent back via resolve())

```python
{ "approved": True, "draft": str }   # user approved, possibly edited draft
{ "approved": False }                 # user cancelled
```

### NoteSearchResult

```python
{
    "title": str,       # file stem (filename without .md)
    "path": str,        # absolute path as string
    "preview": str,     # content[:300]
}
```

### TodoItem

```python
{
    "note": str,        # file stem
    "todo": str,        # stripped line content
}
```

### ToolHistoryEntry (frontend TypeScript)

```typescript
type ToolHistoryEntry = {
  id: string            // crypto.randomUUID()
  tool: string          // tool function name
  duration_ms: number
  status: "success" | "error"
  timestamp: Date
  input: unknown        // tool args
  output: unknown       // tool result
}
```

---

## Frontend State Model

### Zustand SceneStore

```typescript
type SceneCard =
  "mensa" | "sports" | "moodle" | "events" | "notes" | "thi" | null

interface SceneStore {
  // 3D scene
  activeCard: SceneCard
  registeredCard: SceneCard | null   // permanently lit after registration
  isThinking: boolean
  lastToolTime: Record<string, Date>

  // Activity feed (capped at 100 entries)
  toolHistory: ToolHistoryEntry[]

  // Actions
  setActiveCard: (card: SceneCard) => void
  setRegisteredCard: (card: SceneCard) => void
  setThinking: (v: boolean) => void
  recordToolCall: (entry: ToolHistoryEntry) => void
}
```

### TOOL_TO_CARD mapping

```typescript
const TOOL_TO_CARD: Record<string, SceneCard> = {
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
  // thi_agent (future):
  get_personal_data: "thi",
  get_timetable: "thi",
  get_exams: "thi",
  get_grades: "thi",
  get_room_availability: "thi",
}
```

### CardDefinition (Three.js data-card.tsx)

```typescript
type CardDefinition = {
  name: SceneCard
  position: [number, number, number]
  rotation: [number, number, number]
  icon: string           // unicode emoji
  label: string          // display label
  idleColor: string      // border color when inactive
  activeColor: string    // border color + glow when active
  alwaysLocked?: boolean // THI card only
}

const CARD_DEFINITIONS: CardDefinition[] = [
  { name: "mensa",  position: [-4, 2.5, 1.5], rotation: [0, 0.4, 0],
    icon: "🍽", label: "MENSA",  idleColor: "#333", activeColor: "#AAFF00" },
  { name: "sports", position: [4, 2.5, 1.5],  rotation: [0, -0.4, 0],
    icon: "⚽", label: "SPORTS", idleColor: "#333", activeColor: "#AAFF00" },
  { name: "moodle", position: [0, 4, -2.5],   rotation: [0.15, 0, 0],
    icon: "📚", label: "MOODLE", idleColor: "#333", activeColor: "#AAFF00" },
  { name: "events", position: [-3.5, 3.5, -1.5], rotation: [0, 0.5, 0],
    icon: "📅", label: "EVENTS", idleColor: "#333", activeColor: "#AAFF00" },
  { name: "notes",  position: [0, 4.5, 2.5],  rotation: [-0.15, 0, 0],
    icon: "🧠", label: "NOTES",  idleColor: "#4C1D95", activeColor: "#8B5CF6" },
  { name: "thi",   position: [3.5, 3.5, -1.5], rotation: [0, -0.5, 0],
    icon: "🔒", label: "THI API", idleColor: "rgba(255,68,68,0.4)",
    activeColor: "rgba(255,68,68,0.4)", alwaysLocked: true },
]
```

---

## Specialist Agent Tool Assignments

| Agent | Tools |
|---|---|
| `neuland_agent` | `get_mensa_menu`, `get_university_sports`, `get_campus_events`, `get_announcements`, `get_career_events`, `register_for_sports` |
| `moodle_agent` | `get_moodle_courses`, `get_moodle_upcoming_deadlines`, `get_moodle_course_content` |
| `notes_agent` | `search_notes`, `read_note`, `get_todos`, `get_recent_notes`, `get_tagged_notes` |
| `web_agent` | `get_server_time`, `fetch_url` (+ MCP tools post-hackathon) |
| `thi_agent` | All 11 tools from `agent/thi_rest.py` (skeleton — only activated when `THI_API_KEY` set) |

---

## State Transitions

### Sports Registration Flow

```
User sends volleyball query
  → supervisor routes to neuland_agent
  → neuland_agent calls get_university_sports()
  → finds volleyball course with eMail field
  → neuland_agent calls register_for_sports(sport_id="...")
  → register_for_sports builds draft + calls interrupt(payload)
  → LangGraph suspends graph execution
  → CopilotKit emits on_interrupt event to frontend
  → useInterrupt hook captures payload
  → RegistrationModal renders (event.value = payload)
  → User edits draft, clicks "Senden ✓"
  → resolve({ approved: true, draft: editedDraft }) called
  → LangGraph resumes graph with resume value
  → register_for_sports receives resume value
  → smtplib sends email
  → del password
  → returns success message
  → confetti fires, sports card permanently lime
```

### Card Activation Lifecycle

```
Tool starts → setActiveCard(card) + setThinking(true)
Tool ends   → recordToolCall(entry) + setThinking(false)
            → setTimeout(2000ms) → setActiveCard(null)
            [unless it's the registered sports card]
Registration approved → setRegisteredCard("sports")
  → sports card stays lime regardless of activeCard
```
