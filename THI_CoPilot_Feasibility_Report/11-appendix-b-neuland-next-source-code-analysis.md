## Appendix B — Neuland Next Source Code Analysis

> Source: `repomix-output-1.xml` — full source dump of [neuland-ingolstadt/neuland.app-native](https://github.com/neuland-ingolstadt/neuland.app-native) (456 files, ~1.7 MB)

This appendix documents the exact implementation details extracted directly from the production Neuland Next codebase. These are ground-truth references for building the Python agent.

---

### B.1 Corrected THI API Endpoint

The old reverse-engineered docs referenced `/webservice/production2/index.php`. The **current production endpoint** used by Neuland Next is:

```
POST https://hiplan.thi.de/webservice/zits_s_40_test/index.php
Content-Type: application/x-www-form-urlencoded
X-API-KEY: <key>        ← required in newer versions
Accept: application/json
```

From `src/api/anonymous-api.ts`:
```typescript
const ENDPOINT_HOST = process.env.EXPO_PUBLIC_ENDPOINT_HOST ?? 'https://hiplan.thi.de'
const ENDPOINT_URL  = process.env.EXPO_PUBLIC_ENDPOINT_URL  ?? '/webservice/zits_s_40_test/index.php'
```

And from `.env.local.example`:
```
EXPO_PUBLIC_THI_API_KEY="abc123"
EXPO_PUBLIC_ENDPOINT_HOST="https://hiplan.thi.de"
EXPO_PUBLIC_ENDPOINT_URL="/webservice/zits_s_40_test/index.php"
```

**Important:** The app sends an `X-API-KEY` header. The value in the example is a placeholder. For your own student-credential flow (session-based), this header may not be required — but you should include it as an empty string or obtain the app's key by inspecting network traffic with mitmproxy.

**Updated Python client:**
```python
THI_BASE = "https://hiplan.thi.de/webservice/zits_s_40_test/index.php"
HEADERS = {
    "Content-Type": "application/x-www-form-urlencoded",
    "X-API-KEY": "",   # add real key if needed
    "Accept": "application/json",
    "User-Agent": "Uni-Co/1.0",
}
```

---

### B.2 Authentication Details (from `thi-session-handler.ts`)

Key implementation notes directly from source:

- **Session TTL**: sessions are considered expired after **3 hours** (`SESSION_EXPIRES = 3 * 60 * 60 * 1000`)
- **Username normalisation**: strip `@thi.de` domain, lowercase, remove whitespace — do this before every login
- **`isStudent` flag**: `res.data[2] === 3` means student account (vs. employee)
- **Auto re-login**: on any session error pattern (`/session/i`, `/login/i`, `/unauthorized/i`), automatically re-login with stored credentials and retry
- **Session error detection** matches: `session`, `login`, `authentication`, `not authorized`, `unauthorized`, `wrong credentials`

```python
# Python equivalent of createSession
def normalise_username(username: str) -> str:
    return username.lower().replace('@thi.de', '').strip()

# Python equivalent of isStudent check
is_student = login_response['data'][2] == 3
```

---

### B.3 Exact API Method Signatures (from `authenticated-api.ts`)

```typescript
// All methods use requestAuthenticated() which injects session automatically

getPersonalData()     → service: 'thiapp', method: 'persdata'
getTimetable(date, detailed=false) → service: 'thiapp', method: 'stpl',
                                      day, month, year, details: 0|1
getExams()            → service: 'thiapp', method: 'exams', modus: '1'
getGrades()           → service: 'thiapp', method: 'grades'
getFreeRooms(date)    → service: 'thiapp', method: 'rooms', day, month, year
getPersonalLecturers()→ service: 'thiapp', method: 'stpllecturers'
getLecturers(from, to)→ service: 'thiapp', method: 'lecturers', from, to
getThiNews()          → service: 'thiapp', method: 'thinews'  ← NOTE: 'thinews' not 'thiwebinfo'
```

**Error handling patterns to replicate in Python:**
- `getExams()`: returns `[]` if data is `'No exam data available'` or `'Query not possible'`
- `getTimetable()`: returns empty structure if data is `'Query not possible'` (user hasn't selected courses)
- Malformed JSON fallback: retry with `details=0`

---

### B.4 Typed Data Structures (from `src/types/thi-api.ts`)

These are the exact TypeScript interfaces — translate directly to Python Pydantic models:

**PersData:**
```typescript
interface PersData {
  persdata: {
    mtknr: string      // Matrikelnummer
    bibnr: string      // Library card number
    user: string       // Username
    name: string       // Last name
    vname: string      // First name
    email: string      // Private email
    fhmail: string     // THI email (@thi.de)
    stg: string        // Study programme code
    fachrich: string   // Field of study
    pcounter?: string  // Print credit (€)
    faculty: string | null
  }
  pcounter: string     // Also at top level
}
```

**Grade:**
```typescript
interface Grade {
  stg: string       // Study programme
  titel: string     // Course title
  ects: string      // ECTS credits
  note: string      // Grade (e.g. "1.7", "bestanden")
  kztn: string      // Course code
}
```

**Exams:**
```typescript
interface Exams {
  titel: string           // Exam/course name
  exam_ts: Date           // Exam timestamp
  exm_date: Date          // Exam date
  exam_time: Date         // Exam time
  exam_rooms: string      // Room(s)
  exam_seat: string       // Seat number
  pruefer_namen: string[] // Examiner names
  pruefungs_art: string   // Type (written, oral...)
  hilfsmittel: string[]   // Allowed aids
  ancode: string          // Exam registration code
}
```

**Lecturer:**
```typescript
interface Lecturers {
  name: string         // Last name
  vorname: string      // First name
  titel: string        // Academic title
  raum: string         // Office room
  email: string
  tel_dienst: string   // Phone
  sprechstunde: string // Office hours
  organisation: Organisation  // Faculty enum
  funktion: Funktion   // Role enum
}
```

**Room availability:**
```typescript
interface Rooms {
  datum: string       // Date
  rtypes: [{
    raumtyp: string   // 'PC-Pool' | 'Seminarraum (< 40 Plätze)' | 'Kleiner Hörsaal (40-79 Plätze)'
    stunden: [{
      von: string     // "08:00"
      bis: string     // "09:30"
      raeume: [string, string, number, number][]  // [roomId, building, capacity, ...]
    }]
  }]
}
```

---

### B.5 Neuland GraphQL API — Full Schema Summary

**Endpoint:** `https://api.neuland.app/graphql` (no auth required for public queries)

**Available Queries:**

| Query | Returns | Use in agent |
|---|---|---|
| `appAnnouncements(active: Boolean)` | `[Announcement]` — title/desc (de+en), url, priority, dates | Campus-wide notices |
| `food(locations: [LocationInput!]!)` | `FoodResponse` — meals with name (de+en), prices, allergens, nutrition, flags | Mensa menu |
| `universitySports` | `[UniversitySports]` — title, weekday, times, location, `eMail` (capital M — live-verified field name), `requiresRegistration`, `invitationLink` | Sports registration agent |
| `careerServiceEvents` | `[CareerServiceEvent]` — title, date, description | Career events |
| `studentCounsellingEvents` | `[StudentCounsellingEvent]` | Student counselling |
| `neulandEvents` | `[NeulandEvent]` — Neuland club events | Club activities |
| `clEvents` | `[ClEvent]` — campus life events (deprecated → use Campus Life API) | Events |

**Confirmed field list for `UniversitySports` (live introspection April 2026):** `id`, `title { de en }`, `description { de en }` (nullable), `campus` (enum), `location` (String), `weekday` (enum), `startTime`, `endTime` (nullable), `requiresRegistration: Boolean!`, `invitationLink: String` (nullable), `eMail: EmailAddress` (nullable — field name is `eMail` with capital M, NOT `email`), `sportsCategory` (enum), `createdAt`, `updatedAt`.
**Fields that do NOT exist:** `begin`, `end`, `instructor` — confirmed absent from the schema.
The agent checks `requiresRegistration` first: if `invitationLink` is set, open it directly; else use `eMail` to draft a registration email via `smtplib` SMTP (Graph `sendMail` is blocked).

**Food query (corrected after live introspection April 2026):**

```graphql
query FoodPlan {
  food(locations: [IngolstadtMensa]) {
    foodData {
      timestamp
      meals {
        id
        name { de en }
        category
        prices { student employee guest }
        allergens
        flags
        nutrition {
          kcal
          kj
          fat
          fatSaturated
          carbs
          sugar
          fiber
          protein
          salt
        }
      }
    }
    errors { location message }
  }
}
```

**Corrections vs. earlier versions:**
- `locations` argument takes a **`FoodLocation` enum value** (e.g. `IngolstadtMensa`) — not a `LocationInput` object
- The nested dish array is `meals`, **not** `dishes` — the type `Dish` does not exist
- Nutritional data is under `nutrition { }`, **not** `nutritionalValues { }`
- Nutrition fields: `kcal`, `kj`, `fat`, `fatSaturated`, `carbs`, `sugar`, `fiber`, `protein`, `salt` — no `energy` field, no `carbohydrates` field (use `carbs`)

**Campus Life Events API** (separate from GraphQL):
- Base: `https://cl.neuland-ingolstadt.de`
- `GET /api/v1/public/events` — all public campus events (params: `organizer_id`, `upcoming_only`, `limit`, `offset`)
- `GET /api/v1/public/events/{id}` — single event
- `GET /api/v1/public/organizers` — all student clubs/orgs
- No authentication required

---

### B.6 Credential Storage Pattern

From `src/utils/credentialStorage.ts`: Neuland stores credentials encrypted with AES-GCM (non-extractable key) in IndexedDB on web, and in the OS secure keychain (`expo-secure-store`) on mobile.

**Python equivalent recommendation for the agent:**
```python
import keyring
# Store
keyring.set_password("uni-co", "thi_username", username)
keyring.set_password("uni-co", "thi_password", password)
# Retrieve
username = keyring.get_password("uni-co", "thi_username")
```
This matches the exact security model Neuland uses and works on Windows (Credential Manager), macOS (Keychain), and Linux (libsecret).

---

### B.7 Key Hooks — Timetable & Session State

From `src/hooks/useTimetableStore.ts` and `src/hooks/useSessionStore.ts`, the app stores:

- **Timetable**: user's selected subjects (from hiplan timetable configurator), cached timetable data, last-fetch timestamp
- **Session**: `session` token, `isStudent` flag, `username`

For the Python agent, the equivalent `State` in LangGraph should carry:
```python
class AgentState(TypedDict):
    thi_session: str | None           # THI REST — conditional on Neuland API key
    thi_session_created: float        # epoch seconds
    thi_username: str | None
    is_student: bool
    # graph_token removed — Graph is blocked
    moodle_playwright_cookies: dict | None  # Playwright SSO session cookies
    messages: list                    # conversation history
    working_memory: dict              # cross-tool scratch space
```

---
