# WHAT WAS BUILT

Generated: 2026-04-19

## SECTION 1 — COMPLETE FEATURE LIST

The table below lists implemented features found in the requested files:

- Backend: [agent/graph.py](agent/graph.py), [agent/neuland.py](agent/neuland.py), [agent/moodle_tools.py](agent/moodle_tools.py), [agent/notes_tools.py](agent/notes_tools.py), [agent/server.py](agent/server.py), [agent/thi_rest.py](agent/thi_rest.py)
- Frontend: all files under [frontend/src/components](frontend/src/components), [frontend/src/hooks](frontend/src/hooks), [frontend/src/lib](frontend/src/lib), and [frontend/src/app/page.tsx](frontend/src/app/page.tsx)

| Feature | What It Does | File(s) | Trigger / Test | Status |
|---|---|---|---|---|
| Supervisor routing | Routes each user query to specialist agents (Neuland, Moodle, Web, Notes) | [agent/graph.py](agent/graph.py) | `uv run python -m agent "Was gibt es heute in der Mensa?"` | working |
| Bedrock model bootstrap | Loads Bedrock model from env and creates LLM instance | [agent/graph.py](agent/graph.py) | Start any agent entrypoint with AWS vars set | working |
| Neuland agent prompt policy | Enforces concise localized output and format rules for mensa/sports | [agent/graph.py](agent/graph.py) | Ask sports/mensa queries and inspect response format | working |
| Moodle agent prompt policy | Enforces deadlines sorting and concise course/deadline output format | [agent/graph.py](agent/graph.py) | Ask `Was sind meine nächsten Deadlines?` | working |
| Notes agent prompt policy | Uses Logseq tools and gives friendly message when notes missing | [agent/graph.py](agent/graph.py) | Ask notes query with/without LOGSEQ_GRAPH_PATH | working |
| Web utility agent | Handles time/date via `get_server_time` | [agent/graph.py](agent/graph.py), [agent/tools.py](agent/tools.py) | Ask `Wie spät ist es?` | working |
| THI capability fallback messaging | Explicitly responds THI timetable/grades/rooms are not connected | [agent/graph.py](agent/graph.py) | Ask for THI grades/timetable | working |
| Mensa menu tool | Queries Neuland GraphQL food plan and returns day/meals/prices | [agent/neuland.py](agent/neuland.py) | `Was gibt es heute in der Mensa?` | working |
| University sports list tool | Queries sports schedule, location, times, registration fields | [agent/neuland.py](agent/neuland.py) | `Welche Sportkurse gibt es am Donnerstag?` | working |
| Campus events tool | Returns Neuland events list with title/description/time | [agent/neuland.py](agent/neuland.py) | Ask for campus events | working |
| Announcements tool | Returns active app announcements sorted by priority | [agent/neuland.py](agent/neuland.py) | Ask for announcements | working |
| Career events tool | Returns THI career service events | [agent/neuland.py](agent/neuland.py) | Ask for career events | working |
| Sports registration (interrupt) | Uses `interrupt()` for approval before opening URL or sending email | [agent/neuland.py](agent/neuland.py) | `Melde mich für Volleyball am Donnerstag an` | working |
| DEMO_MODE email simulation | Bypasses SMTP send and returns simulated success in demo mode | [agent/neuland.py](agent/neuland.py) | Set `DEMO_MODE=true` and run sports registration | working |
| SMTP send path | Sends real email via Office365 when demo mode off | [agent/neuland.py](agent/neuland.py) | Set `DEMO_MODE=false`, valid THI creds, approve modal | needs testing |
| Moodle courses tool | Uses Playwright+SSO wrappers to list enrolled courses | [agent/moodle_tools.py](agent/moodle_tools.py) | `List my Moodle courses` | working |
| Moodle deadlines tool | Uses Playwright+SSO wrappers to list upcoming deadlines | [agent/moodle_tools.py](agent/moodle_tools.py) | `Was sind meine nächsten Deadlines?` | working |
| Moodle course content tool | Fetches section/activity content for course URL | [agent/moodle_tools.py](agent/moodle_tools.py) | Ask to inspect specific course content | working |
| Moodle error surfacing | Converts Playwright/credential failures to structured error dicts | [agent/moodle_tools.py](agent/moodle_tools.py) | Remove creds or break browser cache | working |
| Notes search tool | Full-text search over markdown files in Logseq path | [agent/notes_tools.py](agent/notes_tools.py) | `Suche in meinen Notizen nach KI` | working |
| Read note tool | Reads note file by title (case-insensitive fallback) | [agent/notes_tools.py](agent/notes_tools.py) | `Lies die Notiz Thesis` | working |
| Todos extraction tool | Extracts TODO / `- [ ]` lines from notes | [agent/notes_tools.py](agent/notes_tools.py) | `Zeig mir meine offenen TODOs` | working |
| Recent notes tool | Returns most recently modified notes | [agent/notes_tools.py](agent/notes_tools.py) | `Zeig mir meine letzten Notizen` | working |
| Tagged notes tool | Finds notes with `#tag` or `[[tag]]` | [agent/notes_tools.py](agent/notes_tools.py) | `Zeig mir Notizen mit #ki` | working |
| Create note tool | Creates new markdown note with simple frontmatter | [agent/notes_tools.py](agent/notes_tools.py) | `Erstelle eine Notiz Hackathon Ideen` | working |
| Append to note tool | Appends timestamped content, creates note if missing | [agent/notes_tools.py](agent/notes_tools.py) | `Füge zu Notiz Thesis hinzu ...` | working |
| Notes path safety | Sanitizes note title to block traversal and invalid names | [agent/notes_tools.py](agent/notes_tools.py), [agent/server.py](agent/server.py) | Try title with slashes/special chars | working |
| Health endpoint | Reports runtime readiness, tools count, cache flags | [agent/server.py](agent/server.py) | `curl http://localhost:8000/health` | working |
| Reset endpoint | Rebuilds in-memory graph state for clean demo run | [agent/server.py](agent/server.py) | `curl http://localhost:8000/reset` | working |
| Streaming chat endpoint | Streams SSE tool/message/done events from agent | [agent/server.py](agent/server.py) | `curl -N -X POST http://localhost:8000/chat ...` | working |
| Notes list endpoint | Lists notes for web UI (`configured` true/false) | [agent/server.py](agent/server.py) | `curl http://localhost:8000/notes` | working |
| Notes read endpoint | Returns full content for title | [agent/server.py](agent/server.py) | `curl http://localhost:8000/notes/MyNote` | working |
| Notes save endpoint | Creates/overwrites/appends note from JSON body | [agent/server.py](agent/server.py) | `curl -X POST http://localhost:8000/notes ...` | working |
| Notes delete endpoint | Deletes note by title | [agent/server.py](agent/server.py) | `curl -X DELETE http://localhost:8000/notes/MyNote` | working |
| Lambda handler export | Exposes FastAPI app via Mangum when installed | [agent/server.py](agent/server.py) | Deploy/import handler in Lambda runtime | needs testing |
| THI REST skeleton tools | Implements THI API tool functions but not enabled by default | [agent/thi_rest.py](agent/thi_rest.py) | Call any THI tool with no API key | partial |
| THI session caching | Caches THI session token and auto-refreshes by TTL | [agent/thi_rest.py](agent/thi_rest.py) | Enable key + run repeated THI calls | needs testing |
| Mission Control layout | Renders split view: header, chat, 3D scene, activity feed | [frontend/src/app/page.tsx](frontend/src/app/page.tsx) | `cd frontend && npm run dev` | working |
| Keyboard shortcut injector | Ctrl+1..5 injects predefined prompts into chat | [frontend/src/app/page.tsx](frontend/src/app/page.tsx) | Press Ctrl+1..Ctrl+5 in browser | working |
| Help overlay toggle | `?` opens help overlay (when not typing), Esc closes | [frontend/src/app/page.tsx](frontend/src/app/page.tsx), [frontend/src/components/help-overlay.tsx](frontend/src/components/help-overlay.tsx) | Press `?` then Esc | working |
| First-visit help hint | Shows one-time tooltip after first visit using localStorage | [frontend/src/app/page.tsx](frontend/src/app/page.tsx) | Clear localStorage and reload | working |
| Header status pills | Shows source pills, last-used tooltip, DEMO badge, live clock | [frontend/src/components/header.tsx](frontend/src/components/header.tsx) | Hover pills and watch time/status updates | working |
| Notes panel toggle button | Brain button opens/closes notes sidebar, supports notification dot | [frontend/src/components/header.tsx](frontend/src/components/header.tsx), [frontend/src/lib/scene-store.ts](frontend/src/lib/scene-store.ts) | Click brain icon in header | working |
| Chat panel | Shows messages, suggested prompts, textarea send, progress line | [frontend/src/components/chat-panel.tsx](frontend/src/components/chat-panel.tsx) | Ask any prompt from UI | working |
| Notes quick-open from chat | Shows `Open Notes ->` button after create/append response patterns | [frontend/src/components/chat-panel.tsx](frontend/src/components/chat-panel.tsx) | Run create/append note flow in chat | working |
| Tool bridge instrumentation | Subscribes to tool runs and writes tool history + card activation | [frontend/src/hooks/use-tool-bridge.tsx](frontend/src/hooks/use-tool-bridge.tsx) | Trigger any tool and inspect activity feed | working |
| Activity feed | Bottom strip of tool pills with statuses/timestamps | [frontend/src/components/activity-feed.tsx](frontend/src/components/activity-feed.tsx) | Use tools, click any pill | working |
| Tool details drawer | Displays input/output JSON from selected history item | [frontend/src/components/activity-feed.tsx](frontend/src/components/activity-feed.tsx) | Click any activity pill | working |
| Sports registration modal | Handles interrupt payload approval/cancel/open-url + confetti | [frontend/src/components/registration-modal.tsx](frontend/src/components/registration-modal.tsx) | Trigger `register_for_sports` interrupt | working |
| Notes web panel | Search/list/open/create/save/append/delete notes via backend REST | [frontend/src/components/notes-panel.tsx](frontend/src/components/notes-panel.tsx) | Open notes panel and use controls | working |
| Notes panel tab insertion | Inserts 2 spaces in editor textarea when Tab is pressed | [frontend/src/components/notes-panel.tsx](frontend/src/components/notes-panel.tsx) | Open editor, press Tab | working |
| Campus scene mount | Loads R3F scene and exposes store on window in dev | [frontend/src/components/campus-scene/index.tsx](frontend/src/components/campus-scene/index.tsx) | `window.__sceneStore` in dev console | working |
| 3D scene rendering | Canvas, fog, stars, building, cards, particles, camera controls | [frontend/src/components/campus-scene/scene.tsx](frontend/src/components/campus-scene/scene.tsx) | Open UI right panel | working |
| Animated building model | Styled THI building geometry with text labels and accents | [frontend/src/components/campus-scene/building.tsx](frontend/src/components/campus-scene/building.tsx) | Open UI right panel | working |
| Data cards with glow | Shows source cards with active glow + last query time text | [frontend/src/components/campus-scene/data-card.tsx](frontend/src/components/campus-scene/data-card.tsx) | Trigger tools and observe cards | working |
| Camera rig behavior | Auto-rotate idle, smooth camera preset move on active card | [frontend/src/components/campus-scene/camera-rig.tsx](frontend/src/components/campus-scene/camera-rig.tsx) | Trigger different tools | working |
| Particle effects | Ambient and flow particles animate toward active card | [frontend/src/components/campus-scene/particles.tsx](frontend/src/components/campus-scene/particles.tsx) | Trigger tools and observe scene | working |
| Scene lighting rig | Applies ambient/spot/fill/rim lights | [frontend/src/components/campus-scene/lights.tsx](frontend/src/components/campus-scene/lights.tsx) | Open UI right panel | working |
| Global scene store | Central Zustand state for cards, history, notes/help panels, interrupt | [frontend/src/lib/scene-store.ts](frontend/src/lib/scene-store.ts) | `window.useSceneStore.getState()` in dev | working |
| Tool-to-card mapping | Maps tool names to scene cards and card labels | [frontend/src/lib/agent-events.ts](frontend/src/lib/agent-events.ts) | Trigger tool and verify card activation | working |
| Help overlay quick demo triggers | Help modal buttons dispatch demo query event into chat | [frontend/src/components/help-overlay.tsx](frontend/src/components/help-overlay.tsx) | Open help and click query button | working |
| Template headless chat | Minimal v2 `useAgent` demo component | [frontend/src/components/headless-chat.tsx](frontend/src/components/headless-chat.tsx) | Mount component manually | needs testing |
| Template example layout | Chat/App mode toggler via frontend tools | [frontend/src/components/example-layout/index.tsx](frontend/src/components/example-layout/index.tsx) | Mount example layout manually | needs testing |
| Template todo canvas | Todo editing demo bound to agent state | [frontend/src/components/example-canvas/index.tsx](frontend/src/components/example-canvas/index.tsx) and child files | Mount example canvas manually | needs testing |
| Generative UI components | Pie/bar chart + meeting picker + email confirmation components | [frontend/src/components/generative-ui](frontend/src/components/generative-ui) | Trigger matching A2UI/HiTL tools | needs testing |
| Generic tool reasoning renderer | Compact tool render card for default CopilotKit rendering | [frontend/src/components/tool-rendering.tsx](frontend/src/components/tool-rendering.tsx) | Trigger non-ignored tool render path | needs testing |
| Shared UI primitive library | Reusable badge/button/card/input/checkbox/textarea/etc. | [frontend/src/components/ui](frontend/src/components/ui) | Used across templates and panels | working |

## SECTION 2 — ALL API ENDPOINTS

All endpoints in [agent/server.py](agent/server.py):

### 1) POST /chat

- Purpose: Stream agent run as SSE events.
- Content-Type: `application/json`
- Body schema: `{ "message": string, "history"?: object[], "thread_id"?: string }`

Example request:

```bash
curl -N -X POST http://localhost:8000/chat \
  -H "Content-Type: application/json" \
  -d '{"message":"Was gibt es heute in der Mensa?"}'
```

Example stream frames:

```text
event: tool_start
data: {"tool":"get_mensa_menu","input":{...},"run_id":"..."}

event: tool_end
data: {"tool":"get_mensa_menu","output":"...","run_id":"..."}

event: message
data: {"reply":"...","agent":"neuland_agent"}

event: done
data: {"status":"complete"}
```

### 2) GET /health

- Purpose: Readiness snapshot.

Example request:

```bash
curl http://localhost:8000/health
```

Example response:

```json
{
  "status": "ok",
  "version": "2.0.0",
  "agents": ["neuland", "moodle", "notes", "web"],
  "tools_count": 17,
  "bedrock_configured": true,
  "moodle_session_cached": false,
  "logseq_configured": false,
  "demo_mode": true,
  "timestamp": "2026-04-19T10:00:00.000000+00:00"
}
```

### 3) GET /reset

- Purpose: Rebuild in-memory graph state.

Example request:

```bash
curl http://localhost:8000/reset
```

Example response:

```json
{"status":"reset","message":"Agent memory cleared"}
```

### 4) GET /notes

- Purpose: List notes for web notes panel.

Example request:

```bash
curl http://localhost:8000/notes
```

Example responses:

```json
{"notes":[],"configured":false}
```

```json
{
  "configured": true,
  "notes": [
    {
      "title": "Hackathon Ideen",
      "preview": "---\ntitle: Hackathon Ideen...",
      "modified": 1760000000.0,
      "path": "C:/Users/you/Documents/Logseq/pages/Hackathon Ideen.md"
    }
  ]
}
```

### 5) GET /notes/{title}

- Purpose: Return full note content.

Example request:

```bash
curl http://localhost:8000/notes/Hackathon%20Ideen
```

Example responses:

```json
{"title":"Hackathon Ideen","content":"---\ntitle: ..."}
```

```json
{"error":"Note 'Hackathon Ideen' not found"}
```

### 6) POST /notes

- Purpose: Save note (create/overwrite or append).

Example request (create/overwrite):

```bash
curl -X POST http://localhost:8000/notes \
  -H "Content-Type: application/json" \
  -d '{"title":"Hackathon Ideen","content":"MVP scope","append":false}'
```

Example request (append):

```bash
curl -X POST http://localhost:8000/notes \
  -H "Content-Type: application/json" \
  -d '{"title":"Hackathon Ideen","content":"Neue Idee","append":true}'
```

Example response:

```json
{"status":"saved","title":"Hackathon Ideen"}
```

### 7) DELETE /notes/{title}

- Purpose: Delete note file.

Example request:

```bash
curl -X DELETE http://localhost:8000/notes/Hackathon%20Ideen
```

Example responses:

```json
{"status":"deleted","title":"Hackathon Ideen"}
```

```json
{"error":"Not found"}
```

## SECTION 3 — ALL AGENT TOOLS

### Tool ownership by active supervisor graph

From [agent/graph.py](agent/graph.py):

- `neuland_agent` owns `NEULAND_TOOLS`
- `moodle_agent` owns `MOODLE_TOOLS`
- `notes_agent` owns `NOTES_TOOLS`
- `web_agent` owns `[get_server_time]`
- `thi_agent` is commented-out placeholder (not active)

### Detailed tool list

| Tool | Owning Agent | Typical Trigger Query | Returns | Status |
|---|---|---|---|---|
| get_mensa_menu | neuland_agent | `Was gibt es heute in der Mensa?` | list of dates/meals/prices | working |
| get_university_sports | neuland_agent | `Welche Sportkurse gibt es am Donnerstag?` | list of sports sessions + registration fields | working |
| register_for_sports | neuland_agent | `Melde mich für Volleyball an` | URL-open flow or email approval/send result | working |
| get_campus_events | neuland_agent | `Welche Campus Events gibt es?` | list of events | working |
| get_announcements | neuland_agent | `Gibt es wichtige Ankündigungen?` | sorted announcement list | working |
| get_career_events | neuland_agent | `Welche Career Events gibt es?` | career event list | working |
| get_moodle_courses | moodle_agent | `List my Moodle courses` | course list or error dict | working |
| get_moodle_upcoming_deadlines | moodle_agent | `Was sind meine nächsten Deadlines?` | deadlines list or error dict | working |
| get_moodle_course_content | moodle_agent | `Zeig den Inhalt von Kurs X` | section/activity list or error dict | working |
| search_notes | notes_agent | `Suche in meinen Notizen nach KI` | matched note entries | working |
| read_note | notes_agent | `Lies die Notiz Thesis` | note content string | working |
| create_note | notes_agent | `Erstelle eine Notiz ...` | create confirmation string | working |
| append_to_note | notes_agent | `Füge zu Notiz ... hinzu ...` | append/create confirmation | working |
| get_todos | notes_agent | `Zeig mir offene TODOs` | note/todo line list | working |
| get_recent_notes | notes_agent | `Zeig mir meine letzten Notizen` | note list sorted by mtime | working |
| get_tagged_notes | notes_agent | `Zeig Notizen mit #ki` | note list by tag | working |
| get_server_time | web_agent | `Wie spät ist es?` | UTC ISO datetime string | working |
| get_personal_data | thi_agent (inactive) | `Zeig meine THI Daten` | THI REST payload | blocked |
| get_timetable | thi_agent (inactive) | `Zeig meinen Stundenplan` | THI REST payload | blocked |
| get_exams | thi_agent (inactive) | `Welche Prüfungen habe ich?` | THI REST payload | blocked |
| get_grades | thi_agent (inactive) | `Zeig meine Noten` | THI REST payload | blocked |
| get_room_availability | thi_agent (inactive) | `Welche Räume sind frei?` | THI REST payload | blocked |
| get_parking_info | thi_agent (inactive) | `Wie voll ist der Parkplatz?` | THI REST payload | blocked |
| get_thi_news | thi_agent (inactive) | `THI News` | THI REST payload | blocked |
| get_jobs | thi_agent (inactive) | `THI Jobs` | THI REST payload | blocked |
| get_my_lecturers | thi_agent (inactive) | `Meine Dozenten` | THI REST payload | blocked |
| get_lecturer_directory | thi_agent (inactive) | `Dozenten von A bis Z` | THI REST payload | blocked |

## SECTION 4 — ALL KEYBOARD SHORTCUTS

From [frontend/src/app/page.tsx](frontend/src/app/page.tsx) and [frontend/src/components/help-overlay.tsx](frontend/src/components/help-overlay.tsx):

| Key | Action |
|---|---|
| Ctrl+1 | Sends `Was gibt es heute in der Mensa?` |
| Ctrl+2 | Sends `Welche Sportkurse gibt es am Donnerstag?` |
| Ctrl+3 | Sends `List my Moodle courses` |
| Ctrl+4 | Sends `Melde mich für Volleyball am Donnerstag an` |
| Ctrl+5 | Sends `Was sind meine nächsten Deadlines?` |
| Escape | Clears interrupt payload (closes registration modal flow) and closes help overlay |
| ? | Toggles help overlay when focus is not in input/textarea/contenteditable |
| Ctrl+R | Browser reload (comment says reset by clearing in-memory UI state) |

## SECTION 5 — ALL ENV VARIABLES

Sources: [.env.example](.env.example), [agent/config.py](agent/config.py), [agent/neuland.py](agent/neuland.py), [agent/notes_tools.py](agent/notes_tools.py), [agent/server.py](agent/server.py), [agent/thi_rest.py](agent/thi_rest.py), [agent/browser/moodle_browser.py](agent/browser/moodle_browser.py), [frontend/src/components/header.tsx](frontend/src/components/header.tsx), [frontend/src/components/registration-modal.tsx](frontend/src/components/registration-modal.tsx).

| Variable | Controls | Required | Example | If Missing |
|---|---|---|---|---|
| AWS_ACCESS_KEY_ID | Bedrock auth | yes | `AKIA...` | agent fails to initialize model |
| AWS_SECRET_ACCESS_KEY | Bedrock auth | yes | `...` | agent fails to initialize model |
| AWS_DEFAULT_REGION | Bedrock region | yes | `eu-central-1` | model init failure/wrong region |
| BEDROCK_MODEL | model id | yes | `eu.anthropic.claude-sonnet-4-20250514-v1:0` | default used if unset in settings |
| LANGSMITH_API_KEY | tracing auth | optional | `lsv2_...` | tracing auto-disabled in config fallback |
| LANGCHAIN_API_KEY | alt tracing key check | optional | `...` | tracing disabled fallback path |
| LANGCHAIN_TRACING_V2 | tracing toggle | optional | `true` | may be forced to `false` if no keys |
| LANGSMITH_TRACING | tracing toggle | optional | `true` | may be forced to `false` if no keys |
| LANGCHAIN_PROJECT | tracing project name | optional | `uni-co` | defaults to `uni-co` |
| THI_USERNAME | Moodle login and SMTP sender user | needed for Moodle/real SMTP | `ab12345` | Moodle tools and real send fail |
| THI_PASSWORD | Moodle password and SMTP password | needed for Moodle/real SMTP | `***` | Moodle tools and real send fail |
| MOODLE_PASSWORD | optional Moodle override | optional | `***` | falls back to THI_PASSWORD |
| MOODLE_STATE_PATH | custom state cache path | optional | `C:/path/state.json` | default home cache path used |
| THI_API_KEY | THI REST API key | required only for THI tools | `...` | THI tools blocked (`THIAPIDisabled`) |
| LOGSEQ_GRAPH_PATH | path to Logseq notes directory | required for notes tools/endpoints | `C:/Users/you/Documents/Logseq/pages` | notes return empty/not configured |
| DEMO_MODE | simulation mode for sports email send | optional (recommended true in demo) | `true` | with false, SMTP path is used |
| BRAVE_API_KEY | optional future Brave integration | optional | `...` | Brave feature remains disabled |
| NEXT_PUBLIC_DEMO_MODE | frontend demo badge/modal copy | optional | `true` | DEMO pill hidden, UI still works |
| NEXT_PUBLIC_LOGSEQ_ENABLED | frontend Logseq status pill | optional | `true` | logseq pill hidden, notes panel still callable |
| JWT_SECRET | app server token secret | optional in current demo | `hex...` | auth features (if used) break |
| JWT_ALGORITHM | token algorithm | optional | `HS256` | defaults from app if implemented |
| JWT_EXPIRE_MINUTES | token TTL | optional | `10080` | defaults if implemented |
| ENCRYPTION_MASTER_KEY | encryption key (future) | optional | `...` | encryption features unavailable |
| DATABASE_URL | DB connection string (future) | optional | `postgresql+asyncpg://...` | persistence features unavailable |
| ELEVENLABS_API_KEY | future voice feature | optional | `...` | voice features unavailable |
| GOOGLE_API_KEY | future external API feature | optional | `...` | those features unavailable |
| MS_CLIENT_ID | future Microsoft Graph | optional | `...` | Graph features unavailable |
| MS_TENANT_ID | future Microsoft Graph tenant | optional | `common` | Graph features unavailable |
| MS_AUTHORITY | future Microsoft Graph authority | optional | `https://login.microsoftonline.com/common` | Graph features unavailable |
| MOODLE_WSTOKEN | legacy Moodle WS token (blocked path) | optional | `...` | no impact on SSO scraper path |
| SENTRY_DSN | optional error reporting | optional | `https://...` | no Sentry reporting |

## SECTION 6 — HOW TO NAVIGATE THE UI

### Header

File: [frontend/src/components/header.tsx](frontend/src/components/header.tsx)

1. Left side shows brand (`UNI-CO`, `v2.0`, `THI Ingolstadt`) and thinking indicator.
2. Right side pills:
   - `DEMO` badge when `NEXT_PUBLIC_DEMO_MODE=true`
   - `* Neuland`, `* Moodle`, `THI API - Pending Key`
   - Optional `* Logseq` pill when `NEXT_PUBLIC_LOGSEQ_ENABLED=true`
3. Hover source pills to see last used time tooltip.
4. Click brain button (`🧠`) to open/close Notes panel.
5. Click `?` button to open Help overlay.
6. Live clock updates every minute.

### Left panel (chat)

File: [frontend/src/components/chat-panel.tsx](frontend/src/components/chat-panel.tsx)

1. On empty state, click suggested prompt pills to start quickly.
2. Type message and press Enter or click arrow button to send.
3. During run, top lime progress bar animates.
4. Assistant/user messages show timestamps.
5. If assistant message contains note-create/append confirmation, click `Open Notes ->`.

### Right panel (3D scene)

Files: [frontend/src/components/campus-scene/scene.tsx](frontend/src/components/campus-scene/scene.tsx), [frontend/src/components/campus-scene/data-card.tsx](frontend/src/components/campus-scene/data-card.tsx), [frontend/src/components/campus-scene/camera-rig.tsx](frontend/src/components/campus-scene/camera-rig.tsx)

1. Scene auto-renders building/cards/particles.
2. Orbit controls are active (auto-rotate idle, card-target camera on activity).
3. Data cards pulse/glow when related tools run.
4. THI card remains red/locked state.

### Activity feed

File: [frontend/src/components/activity-feed.tsx](frontend/src/components/activity-feed.tsx)

1. Bottom strip shows one pill per recent tool event.
2. Pill color indicates success/error.
3. Click a pill to open detail drawer.
4. Drawer shows input/output JSON and timestamp.

### Notes panel

File: [frontend/src/components/notes-panel.tsx](frontend/src/components/notes-panel.tsx)

1. Open from header brain button.
2. List mode:
   - Search notes.
   - Click note to open editor.
   - Click `+ New Note` to create.
3. Editor mode:
   - Edit title and content.
   - `Save` writes note.
   - `Append` appends timestamped section.
   - `Delete` removes note.
4. If backend not configured, panel shows setup hint for LOGSEQ_GRAPH_PATH.

### Registration modal

File: [frontend/src/components/registration-modal.tsx](frontend/src/components/registration-modal.tsx)

1. Appears when `register_for_sports` triggers interrupt.
2. For URL-based registrations: click `Zur Registrierung`.
3. For email-based registrations:
   - Review/edit draft.
   - Click `Senden` to approve.
   - Confetti and success state animate.
4. `Abbrechen` cancels interrupt.

### Keyboard shortcuts for demo control

File: [frontend/src/app/page.tsx](frontend/src/app/page.tsx)

- Ctrl+1..5 fire prepared demo prompts.
- `?` toggles help overlay.
- Esc closes help and clears interrupt.
- Ctrl+R reloads page.

## SECTION 7 — HOW TO RUN EVERYTHING

### Development mode (all primary services)

1. Backend API server:

```bash
uv run uvicorn agent.server:app --host 127.0.0.1 --port 8000 --reload
```

2. LangGraph server for CopilotKit bridge:

```bash
cd frontend/agent
npx @langchain/langgraph-cli dev --port 8123 --no-reload
```

3. Frontend UI:

```bash
cd frontend
npm run dev:ui
```

Alternative combined frontend command from [frontend/package.json](frontend/package.json):

```bash
cd frontend
npm run dev
```

### Production build

```bash
cd frontend
npm run build
npm run start
```

### Individual services

- Agent CLI one-shot:

```bash
uv run python -m agent "Was gibt es heute in der Mensa?"
```

- Backend health check:

```bash
curl http://localhost:8000/health
```

### Reset commands

- Reset in-memory agent state:

```bash
curl http://localhost:8000/reset
```

- Frontend hard reset:

```text
Ctrl+R in browser
```

### Pre-flight check

Run this before demos:

```bash
# 1) Bedrock + environment
uv run python scripts/verify.py

# 2) Moodle connectivity
uv run python scripts/verify_moodle.py

# 3) Backend notes endpoint
curl http://localhost:8000/notes

# 4) Frontend build integrity
cd frontend && npm run build
```

## SECTION 8 — DEMO SCRIPT STEP BY STEP

Use this exact sequence.

### Step 1 — Mensa

What to type:

```text
Was gibt es heute in der Mensa?
```

What will happen:

- Neuland card lights.
- Tool appears in activity feed.
- Menu response appears in chat.

What to tell judges:

- "This is live data from Neuland GraphQL, not static prompts."

### Step 2 — Sports discovery

What to type:

```text
Welche Sportkurse gibt es am Donnerstag?
```

What will happen:

- Sports card lights.
- Agent lists sports with times/locations.

What to tell judges:

- "The registration metadata comes from the same public student data plane."

### Step 3 — Moodle

What to type:

```text
List my Moodle courses
```

What will happen:

- Moodle card lights.
- Courses from SSO-backed scraper return.

What to tell judges:

- "This uses real SSO session automation, not a mocked Moodle response."

### Step 4 — Deadlines

What to type:

```text
Was sind meine nächsten Deadlines?
```

What will happen:

- Moodle tool runs again.
- Deadline list comes sorted by urgency.

What to tell judges:

- "The same user context can pivot from courses to deadline extraction."

### Step 5 — Registration action

What to type:

```text
Melde mich für Volleyball am Donnerstag an
```

What will happen:

- Registration modal appears from interrupt payload.
- You can edit draft.
- Click `Senden`.
- Confetti and success message show.

What to tell judges:

- "Writes are human-approved through an explicit interrupt, never auto-executed."

### Step 6 — Notes integration

What to type:

```text
Erstelle eine Notiz Hackathon Ideen: Unser Alleinstellungsmerkmal ist THI-Fokus.
```

Then:

```text
Suche in meinen Notizen nach THI
```

What will happen:

- Notes card lights.
- Notes can be viewed/edited in notes panel.

What to tell judges:

- "We support personal context storage with local Logseq files plus REST editing UI."

## SECTION 9 — WHAT IS NOT WORKING

| Item | Current State | Workaround |
|---|---|---|
| THI REST toolset | Implemented but blocked by missing `THI_API_KEY`; `thi_agent` is not active in supervisor | Use Neuland + Moodle flows for demo |
| Real SMTP in all environments | Works only if THI account accepts SMTP auth | Keep `DEMO_MODE=true` for stable demo |
| Some legacy/help texts | Minor text inconsistencies (example: help says Ctrl+R resets agent memory) | Use `/reset` endpoint for real backend reset |
| Template/example components | Present but not part of mission-control main route | Ignore for demo, keep as scaffolding |
| Lambda deployment path | Handler exists but not validated in this run | Validate in AWS environment |

## SECTION 10 — QUICK REFERENCE CARD

### Queries (copy/paste)

- `Was gibt es heute in der Mensa?`
- `Welche Sportkurse gibt es am Donnerstag?`
- `Melde mich für Volleyball am Donnerstag an`
- `List my Moodle courses`
- `Was sind meine nächsten Deadlines?`
- `Suche in meinen Notizen nach KI`
- `Erstelle eine Notiz Hackathon Ideen: ...`

### Shortcuts

- Ctrl+1..5 demo prompts
- `?` help
- Esc close help/interrupt
- Ctrl+R reload UI

### Backend endpoints

- `POST /chat` (SSE)
- `GET /health`
- `GET /reset`
- `GET /notes`
- `GET /notes/{title}`
- `POST /notes`
- `DELETE /notes/{title}`

### Services and ports

- Backend API: `127.0.0.1:8000`
- LangGraph dev server: `127.0.0.1:8123`
- Frontend UI: `127.0.0.1:3000`

### Start commands

```bash
uv run uvicorn agent.server:app --host 127.0.0.1 --port 8000 --reload
cd frontend/agent && npx @langchain/langgraph-cli dev --port 8123 --no-reload
cd frontend && npm run dev:ui
```

### Reset

```bash
curl http://localhost:8000/reset
```
