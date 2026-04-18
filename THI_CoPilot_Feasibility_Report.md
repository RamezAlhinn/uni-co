> **Also available in parts:** the same report is split for easier navigation in [`THI_CoPilot_Feasibility_Report/README.md`](THI_CoPilot_Feasibility_Report/README.md).

# Uni-Co — Feasibility & Product Roadmap

**Project:** Uni-Co: Autonomous AI Agent for University Students
**Event:** TUM.ai Makeathon 2026 — Reply Challenge
**Stack:** Python · LangGraph · AWS Bedrock
**Timeline:** Makeathon MVP (Phase 2) + full startup roadmap (Phases 0–9)
**Team:** THI Ingolstadt students

---

## 1. Executive Summary

Building a THI-native Uni-Co is **highly feasible** — a Makeathon-ready MVP lands at Phase 2, with a clear path to a production multi-university platform beyond. It also carries a strong strategic advantage at a TUM-centric hackathon. The [Neuland GraphQL API](https://api.neuland.app/graphql) (confirmed working — events, sports, mensa, announcements) is the immediate data spine of the hackathon agent — no auth required. The THI REST API (`hiplan.thi.de`) — reverse engineered and maintained by the [Neuland Ingolstadt e.V.](https://neuland-ingolstadt.de) student club — requires a private `X-API-KEY` currently held by Neuland; all 11 personal-data endpoints (timetable, grades, exams, rooms, mensa, parking, news, jobs, lecturers) are **conditional on Neuland sharing the key**. Microsoft Graph (M365) is **blocked** for the hackathon by THI Conditional Access policies. THI Moodle requires Microsoft SSO browser automation — the WS token endpoint returns `invalidlogin`. The Makeathon MVP is therefore built on **Neuland GraphQL + Playwright (Moodle via SSO) + web tools**, with the THI REST layer activating as a bonus if Neuland shares the key in time.

**Verdict: GO.** The THI-native angle is both technically sound and a defensible differentiator against the inevitable flood of TUM-focused submissions.

---

## 2. THI vs TUM: The Differentiation Advantage

Most Makeathon teams will default to building for **TUM** because the venue, organizer, and student demographic skew that way. A THI-native Uni-Co is strategically attractive for four reasons:

| Dimension | TUM | THI (Ingolstadt) |
|---|---|---|
| Student population served by existing agent tools | Saturated — CAMPUSonline, TUMonline wrappers, countless hackathon projects | **Underserved** — only Neuland Next exists, and it's a viewer, not an agent |
| Documented student-side API | Fragmented (TUMonline CampusOnline, iCal exports, etc.) | **One unified API** at `hiplan.thi.de` — 11 endpoints, one session token |
| Reverse-engineering already done? | Partially | **Yes, by [Neuland Ingolstadt](https://github.com/neuland-ingolstadt/neuland.app)** with university blessing |
| Jury novelty factor | Low (TUM is "home turf") | **High** — shows the agent is portable to other Bavarian universities |

**Pitch framing:** "We built a real agent for a *second* university in 3 weeks (Phase 2 of a broader roadmap) — proving the architecture generalises beyond TUMonline." That is a far stronger narrative than "yet another TUM GPT wrapper." The [Neuland Next project history](https://neuland.app/en/about/history) notes Neuland Next is today **the most widely used campus app at THI**, which means there is a real user base waiting for agent-style automation on top of the same data plane.

---

## 3. Service-by-Service Feasibility Matrix

| Service | Access Method | Feasibility | Effort | Hackathon Priority |
|---|---|---|---|---|
| **Personal data** (`thiapp/persdata`) | THI REST API ([Neuland docs](https://github.com/neuland-ingolstadt/neuland.app)) — **requires Neuland API key** | Conditional | Low | **Core — pending key** |
| **Grades** (`thiapp/grades`) | THI REST API — **requires Neuland API key** | Conditional | Low | **Core — pending key** |
| **Exams** (`thiapp/exams`) | THI REST API — **requires Neuland API key** | Conditional | Low | **Core — pending key** |
| **Timetable** (`thiapp/stpl`) | THI REST API — **requires Neuland API key**; fallback: Moodle calendar via Playwright | Conditional | Low | **Core — pending key** |
| **Room availability** (`thiapp/rooms`) | THI REST API — **requires Neuland API key**; fallback: static campus map | Conditional | Low | **Core — pending key** |
| **Mensa menu** (`thiapp/mensa`) | **[Neuland GraphQL](https://api.neuland.app/graphql) ✓ confirmed working** (THI REST is also available with key) | High | Low | **Core** |
| **Parking** (`thiapp/parking`) | THI REST API — **requires Neuland API key**; no public fallback | Conditional | Low | Nice-to-have |
| **University news** (`thiapp/thiwebinfo`) | THI REST API — **requires Neuland API key**; fallback: `httpx` scrape of `thi.de/en/news/` | Conditional | Low | Nice-to-have |
| **Jobs** (`thiapp/jobs`) | THI REST API — **requires Neuland API key**; fallback: Playwright on `thi.de/en/job-board/` | Conditional | Low | Nice-to-have |
| **Lecturers / office hours** (`thiapp/stpllecturers`, `thiapp/lecturers`) | THI REST API — **requires Neuland API key**; no direct fallback | Conditional | Low | Nice-to-have |
| **Outlook email** | Microsoft Graph API — **BLOCKED** by THI Conditional Access; fallback: `smtplib` SMTP via `smtp.office365.com:587` | Blocked/Fallback | Medium | **Fallback only** |
| **Outlook calendar** | Microsoft Graph API — **BLOCKED**; fallback: Playwright on OWA or manual HiTL step | Blocked | Medium | Remove from Phase 0–2 |
| **Teams messages/files** | Microsoft Graph API — **BLOCKED** | Blocked | Medium | Future |
| **Moodle courses/assignments** | ~~Moodle WS token~~ **BLOCKED** — THI Moodle requires Microsoft SSO; WS token returns `invalidlogin` | Blocked | — | — |
| **Moodle via Playwright SSO** | Playwright browser automation via `login.microsoftonline.com` — **confirmed working approach** | High | Medium | **Core** |
| **Campus events** | Neuland GraphQL | High | Low | **Core** |
| **University sports schedule** | Neuland GraphQL + `thi.de/en/service/sports/` HTML | High | Low | Nice-to-have |
| **Sports registration** | Neuland GraphQL `invitationLink` (direct open) or `eMail` field → `smtplib` SMTP draft → HiTL approval | Medium | Low | Nice-to-have |
| **OPAC library search / loans** | Playwright on `opac.ku.de` (or Z39.50) | Medium | High | Future |
| **Printing (`print.thi.de`)** | Email-to-print via `smtplib` SMTP (Graph blocked); fallback: Playwright web portal | Medium | Medium | Nice-to-have |
| **Printing credit balance** | Included in `thiapp/persdata` (`pcounter`) | High | Low | Nice-to-have |
| **eduroam / WLAN setup** | Static how-to (LLM knowledge + linked docs) | High | Low | Nice-to-have |
| **Campus map / room GeoJSON** | Neuland GraphQL | High | Low | Nice-to-have |

---

## 4. Deep Dive: Integration Approaches

### 4.1 THI Official API (`hiplan.thi.de`) — The Core Integration Layer

> **STATUS (April 2026): BLOCKED — awaiting Neuland X-API-KEY.**
> `hiplan.thi.de` requires a private `X-API-KEY` HTTP header to authenticate any request. This key is held by **Neuland Ingolstadt e.V.** and is not publicly available. Without it, all calls (including login) return `status: -119` (Unauthorized). The endpoint is network-reachable and returns valid JSON, but no authenticated data can be retrieved until the key is obtained.
>
> **Next step:** Contact Neuland via their [GitHub](https://github.com/neuland-ingolstadt/neuland.app) or Discord and request the key for the hackathon project. Once received, set `THI_API_KEY` in `.env` and add the `X-API-KEY: <value>` header to all requests.

This is the spine of the entire agent. Base URL:

```
POST https://hiplan.thi.de/webservice/zits_s_40_test/index.php
Content-Type: application/x-www-form-urlencoded
```

All requests are `POST`-form-encoded. After login the server returns a `session` token that must be attached to every downstream call. This API is the same one that powers the official THI app and, per the [Neuland Next FAQ](https://neuland.app/docs/app/faq), Neuland was explicitly granted access by the university — a strong precedent for a student hackathon project.

**Authentication flow (Python pseudocode):**

```python
import httpx

THI_BASE = "https://hiplan.thi.de/webservice/zits_s_40_test/index.php"

THI_HEADERS = {
    "Content-Type": "application/x-www-form-urlencoded",
    "User-Agent": "neuland.app-native/2.0.0 (+https://neuland.app)",
    "X-API-KEY": os.environ["THI_API_KEY"],   # required — obtain from Neuland e.V.
}

async def thi_login(username: str, password: str) -> str:
    async with httpx.AsyncClient(timeout=20) as c:
        r = await c.post(THI_BASE, data={
            "service": "session",
            "method":  "open",
            "format":  "json",
            "username": username,
            "passwd":  password,
        }, headers=THI_HEADERS)
        r.raise_for_status()
        payload = r.json()
        # Response shape: {"status": 0, "data": ["<session-token>", ...]}
        return payload["data"][0]

async def thi_call(session: str, service: str, **params) -> dict:
    data = {"service": service, "format": "json", "session": session, **params}
    async with httpx.AsyncClient(timeout=20) as c:
        r = await c.post(THI_BASE, data=data, headers=THI_HEADERS)
        r.raise_for_status()
        return r.json()

async def thi_logout(session: str) -> None:
    await thi_call(session, "session", method="close")
```

**Endpoint cheat-sheet** (reverse-engineered documentation lives in [`neuland-ingolstadt/neuland.app`](https://github.com/neuland-ingolstadt/neuland.app) — "reverse engineered documentation for the REST backend used by the official app"):

| `service=` | Returns |
|---|---|
| `thiapp/persdata` | Name, Matrikelnummer, email, address, `pcounter` (print credit €), course, semester |
| `thiapp/exams` | Exam dates, rooms, examiner, allowed aids, type |
| `thiapp/grades` | Course code, title, ECTS, grade |
| `thiapp/stpl` (+ `details=1`) | Personal timetable: lectures, rooms, times, lecturers, ECTS, holidays, exam-registration periods, course descriptions |
| `thiapp/rooms` | Room availability by type and time slot for any date |
| `thiapp/mensa` | Daily menu: dish, student/staff/guest prices, additives |
| `thiapp/parking` | Congressgarage & TG Gießerei: max / free / tendency |
| `thiapp/thiwebinfo` | University news (HTML blob) |
| `thiapp/jobs` | Categories + offers (internships, working student, thesis) |
| `thiapp/stpllecturers` | **My** lecturers: contact, office hours, room |
| `thiapp/lecturers` | A–Z lecturer directory (range-paged) |

> ⚠️ **BLOCKED — Neuland API key required.** Live testing (April 2026) confirmed that `hiplan.thi.de` returns `status: -119` (Unauthorized) for all requests, even with the correct `User-Agent: neuland.app-native/2.0.0` header. The endpoint requires a private `X-API-KEY` header held by Neuland Ingolstadt e.V. — not publicly available. All 11 endpoints below are inaccessible until Neuland shares the key.
> **Action**: Contact Neuland (Discord / GitHub issues on `neuland-ingolstadt/neuland.app`) and request the key for the hackathon.

**Key operational notes (for when the key is obtained):**

- Keep exactly one `session` per user in a LangGraph `State` object. Re-login lazily when a call returns a session-expired error.
- The API is unversioned — wrap every response in a Pydantic model so the agent fails loudly if THI changes a field.
- Respect the same polite rate limits the Neuland app uses (a few requests/minute per user is plenty). There is no published quota, and the [Neuland Next FAQ](https://neuland.app/docs/app/faq) emphasises that all traffic stays client-side.

### 4.2 Moodle Web Services (`moodle.thi.de`)

> ⚠️ **WS token BLOCKED — use Playwright SSO as the primary path.**
> Live testing (April 2026) confirmed that `POST https://moodle.thi.de/login/token.php?service=moodle_mobile_app`
> returns `{"exception":"moodle_exception","errorcode":"invalidlogin","message":"Invalid login, please try again"}` for all username variants (short, `@thi.de`, email). THI Moodle enforces **Microsoft SSO authentication only** — the native Moodle username/password flow is disabled.

**Confirmed working approach: Playwright via Microsoft SSO**

```python
# browser/moodle_browser.py
from playwright.async_api import async_playwright
from .sso_login import thi_sso_login

async def moodle_get_courses(username: str, password: str) -> list[dict]:
    async with async_playwright() as p:
        browser = await p.chromium.launch(headless=True)
        page    = await browser.new_page()

        await page.goto("https://moodle.thi.de/my/", wait_until="networkidle")
        await thi_sso_login(page, username, password)

        # Moodle 4.x dashboard: course cards rendered by the myoverview block
        # Primary selector — course card titles (Moodle 4.x default theme)
        courses = await page.locator(".coursename a").evaluate_all(
            "els => els.map(el => ({name: el.textContent.trim(), url: el.href}))"
        )
        if not courses:
            # Fallback: list/summary view uses .aalink.stretched-link inside .course-info-container
            courses = await page.locator(".course-info-container .aalink").evaluate_all(
                "els => els.map(el => ({name: el.textContent.trim(), url: el.href}))"
            )
        await browser.close()
        return courses

async def moodle_get_upcoming_deadlines(username: str, password: str) -> list[dict]:
    """Fetch upcoming deadlines from the Moodle calendar view (no WS token needed)."""
    async with async_playwright() as p:
        browser = await p.chromium.launch(headless=True)
        page    = await browser.new_page()

        await page.goto("https://moodle.thi.de/calendar/view.php?view=upcoming",
                        wait_until="networkidle")
        await thi_sso_login(page, username, password)

        # Moodle 4.x upcoming view — each event row has class .event
        events = await page.locator(".event").evaluate_all("""
            els => els.map(el => ({
                title:  el.querySelector(".name a, .eventname")?.textContent?.trim(),
                date:   el.querySelector(".date")?.textContent?.trim(),
                course: el.querySelector(".course")?.textContent?.trim(),
                url:    el.querySelector(".name a")?.href,
            }))
        """)
        await browser.close()
        return events
```

**Selector notes for Moodle 4.x:**
- Dashboard course list: `.coursename a` works for the default Boost/Boost Union theme card and list views
- Alternative (summary view): `.course-info-container .aalink.stretched-link`
- Calendar upcoming view (`/calendar/view.php?view=upcoming`): `.event` wraps each item; `.name a` is the activity link, `.date` is the due date string
- **Do not use** `page.eval_on_selector_all()` — deprecated in modern Playwright. Use `page.locator(selector).evaluate_all(fn)` instead

**What the calendar view gives without a WS token:**
- All assignment/quiz due dates visible to the student
- Course event titles, dates, and direct URLs
- No submission status (read-only view)

**WS functions reference** (available if Moodle WS is ever enabled):

- `core_enrol_get_users_courses` — enrolled courses with ids
- `core_course_get_contents` — course sections and module list
- `mod_assign_get_assignments` / `mod_assign_get_submission_status` — deadlines & state
- `core_calendar_get_calendar_events` — structured calendar data

### 4.3 Microsoft Graph API — ⛔ BLOCKED for Hackathon

> **Confirmed blocked (April 2026, two independent attempts).** THI enforces Conditional Access policies that reject third-party device code flows and OAuth2 app registrations for `@thi.de` accounts. Any Azure app registration targeting the THI tenant is blocked at the token-acquisition step.

**Remove from Phase 0–2 scope.** Do not include `msal` in the dependency list. Do not define `m365_agent`.

**Write action replacements** (see Section 4.7 and Phase 2.3 for full details):

| Blocked action | Working replacement |
|---|---|
| `sendMail` → sports registration | Neuland GraphQL `invitationLink` (open URL directly) or `eMail` field → `smtplib` SMTP draft → HiTL confirm |
| `sendMail` → print-by-email | `smtplib.SMTP("smtp.office365.com", 587)` with student's THI credentials → attach PDF → send to `print@print.thi.de` |
| `Calendars.ReadWrite` → study block | LangGraph HiTL interrupt — show the student the proposed event text and ask them to copy it into their calendar; or Playwright on OWA (`outlook.office.com`) |
| `sendMail` → lecturer email | `smtplib` SMTP with student's credentials → draft shown to user for HiTL approval |

**SMTP fallback for all `sendMail` actions:**

```python
import smtplib
from email.mime.text import MIMEText
from email.mime.multipart import MIMEMultipart

async def smtp_send(
    from_addr: str,       # student's @thi.de address
    password: str,        # student's THI/M365 password
    to_addr: str,
    subject: str,
    body: str,
) -> None:
    """Send email via THI's Office 365 SMTP server (no Graph token needed)."""
    msg = MIMEMultipart()
    msg["From"]    = from_addr
    msg["To"]      = to_addr
    msg["Subject"] = subject
    msg.attach(MIMEText(body, "plain"))

    with smtplib.SMTP("smtp.office365.com", 587) as server:
        server.ehlo()
        server.starttls()
        server.login(from_addr, password)
        server.sendmail(from_addr, to_addr, msg.as_string())
```

> TLS 1.2+ is required by Office 365 SMTP AUTH — Python's `smtplib` supports this by default on 3.10+. Always call `server.ehlo()` before `server.starttls()`.

### 4.4 Neuland GraphQL API — Events, Mensa, Sports, Map

The [Neuland backend](https://github.com/neuland-ingolstadt/neuland.app-backend) runs at `https://api.neuland.app/graphql` and aggregates non-private THI data: **campus events, university sports, canteen menus, announcements, campus map, room GeoJSON**. No authentication required for public fields.

```python
import httpx

# ── Food / Mensa (live-introspected schema April 2026) ───────────────────────
FOOD_QUERY = """
query FoodPlan {
  food(locations: [IngolstadtMensa]) {
    foodData {
      timestamp
      meals {
        name { de en }
        prices { student employee guest }
        allergens
        flags
        nutrition { kcal kj fat fatSaturated carbs sugar fiber protein salt }
      }
    }
    errors { location message }
  }
}
"""

# ── University Sports (live-introspected schema April 2026) ──────────────────
SPORTS_QUERY = """
query UniversitySports {
  universitySports {
    id
    title { de en }
    description { de en }
    campus
    location
    weekday
    startTime
    endTime
    requiresRegistration
    invitationLink
    eMail
    sportsCategory
    createdAt
    updatedAt
  }
}
"""

# ── App Announcements ────────────────────────────────────────────────────────
ANNOUNCEMENTS_QUERY = """
query AppAnnouncements {
  appAnnouncements(active: true) {
    id
    title { de en }
    description { de en }
    startDateTime
    endDateTime
    priority
    url
    imageUrl
  }
}
"""

# ── Campus / Neuland Events ──────────────────────────────────────────────────
CAMPUS_EVENTS_QUERY = """
query NeulandEvents {
  neulandEvents {
    id
    title { de en }
    description { de en }
    location
    startTime
    endTime
  }
}
"""

# ── Career Service Events ────────────────────────────────────────────────────
CAREER_EVENTS_QUERY = """
query CareerServiceEvents {
  careerServiceEvents {
    id
    title
    description
    date
    url
    publishedDate
  }
}
"""

# ── Helper ───────────────────────────────────────────────────────────────────
NEULAND_GQL = "https://api.neuland.app/graphql"

def gql(query: str, variables: dict | None = None) -> dict:
    r = httpx.post(NEULAND_GQL, json={"query": query, "variables": variables or {}})
    r.raise_for_status()
    return r.json()
```

> **Confirmed root queries** (live introspection April 2026): `food`, `universitySports`, `appAnnouncements`, `neulandEvents`, `careerServiceEvents`, `studentCounsellingEvents`.
> Note: there is **no** `campusEvents(day:)` query. The old CL Events REST endpoint (`GET https://cl.neuland-ingolstadt.de/api/v1/public/events`) remains for Campus Life events.

Because Neuland's backend is **open source**, the team can also point to the [architecture docs](https://neuland.app/en/docs/contribute/architecture) in the pitch as proof of the data provenance.

For the mensa specifically, the confirmed working source is **Neuland GraphQL** (introspected and tested April 2026). The `thiapp/mensa` REST endpoint is also available once the Neuland API key is obtained. The [Tanikai/ha-neuland-canteen](https://github.com/Tanikai/ha-neuland-canteen) Home Assistant integration independently validates that Neuland's feed is production-stable. OpenMensa covers some Studierendenwerk canteens but is not required for THI Ingolstadt.

### 4.5 Library (OPAC) — Browser Automation

The shared OPAC at `opac.ku.de` has no documented public REST API. Two routes:

1. **Playwright** with the student's KU/THI library credentials. Actions: `search(query)`, `check_availability(isbn)`, `list_my_loans()`, `renew_loan(id)`. Run headless in a Docker sidecar.
2. **Z39.50** — the traditional library protocol, commonly supported by German academic libraries. Python has [PyZ3950](https://pypi.org/project/PyZ3950/). Check whether KU advertises a Z39.50 endpoint (many do, at `z3950.ku.de:210` or similar). If yes, this is vastly simpler than Playwright.

Given the 3-week clock, **Library = Future scope**. A "Search OPAC" tool that returns a deep link to a pre-filled search URL is sufficient for the MVP.

### 4.6 Printing (`print.thi.de`) — Email-to-Print via SMTP

EveryonePrint supports email-to-print: attach a PDF to a mail addressed to the student's print queue address and the job appears in the release queue. Graph `sendMail` is blocked; use `smtplib` instead.

```python
import base64, smtplib
from email.mime.multipart import MIMEMultipart
from email.mime.base import MIMEBase
from email.mime.text import MIMEText
from email import encoders

async def print_document(
    username: str,        # e.g. "abc1234"
    password: str,        # THI/M365 password
    pdf_bytes: bytes,
    filename: str = "document.pdf",
) -> None:
    """Submit a PDF to the THI EveryonePrint queue via SMTP email-to-print."""
    from_addr   = f"{username}@thi.de"
    print_addr  = "print@print.thi.de"   # THI EveryonePrint queue address

    msg = MIMEMultipart()
    msg["From"]    = from_addr
    msg["To"]      = print_addr
    msg["Subject"] = "print"

    # Attach PDF
    part = MIMEBase("application", "pdf")
    part.set_payload(pdf_bytes)
    encoders.encode_base64(part)
    part.add_header("Content-Disposition", f'attachment; filename="{filename}"')
    msg.attach(part)

    with smtplib.SMTP("smtp.office365.com", 587) as server:
        server.ehlo()
        server.starttls()
        server.login(from_addr, password)
        server.sendmail(from_addr, print_addr, msg.as_string())
```

**Balance check** — `thiapp/persdata.pcounter` returns the current print credit in Euros once the Neuland API key is available. Until then, the agent should warn the user to check their credit manually.

### 4.7 Sports Registration

The Neuland GraphQL `universitySports` type has all the fields the agent needs — no THI page parsing required.

**Decision tree (confirmed field names from live introspection):**

```python
from langchain_core.tools import tool
from langgraph.types import interrupt

@tool
async def register_for_sports(sport_id: str, state: dict) -> str:
    """Register for a university sports course. Always requires human approval."""
    sports = await gql(SPORTS_QUERY)
    course = next(
        (s for s in sports["data"]["universitySports"] if s["id"] == sport_id), None
    )
    if not course:
        return "Course not found."

    if not course["requiresRegistration"]:
        return f"No registration needed — just show up at {course['location']}."

    # Priority 1: invitation link (online form / booking system)
    if course.get("invitationLink"):
        # Human-in-the-loop: show the link and let user click
        return interrupt({
            "action": "open_url",
            "url": course["invitationLink"],
            "message": f"To register for {course['title']['de']}, open this link: {course['invitationLink']}",
        })

    # Priority 2: email registration via eMail field (note capital M — live-verified)
    email = course.get("eMail")
    if email:
        draft = (
            f"Subject: Anmeldung {course['title']['de']}

"
            f"Hallo,

Ich würde mich gerne für den Kurs '{course['title']['de']}' "
            f"({course['weekday']}, {course['startTime']}–{course['endTime']}, {course['location']}) anmelden.

"
            f"Mit freundlichen Grüßen"
        )
        # Human-in-the-loop: show draft, user approves, then smtplib sends
        confirmed = interrupt({
            "action": "confirm_email",
            "to": email,
            "draft": draft,
            "message": "Review this registration email before sending:",
        })
        if confirmed:
            await smtp_send(
                from_addr=state["thi_username"] + "@thi.de",
                password=state["thi_password"],  # from secure state
                to_addr=email,
                subject=f"Anmeldung {course['title']['de']}",
                body=draft.split("

", 1)[1],
            )
            return "Registration email sent."

    return "No registration method found for this course. Check thi.de/en/service/sports/ manually."
```

> **`eMail` field note**: the field name on `UniversitySports` is `eMail` with a capital M — confirmed by live introspection. `email` (lowercase) does not exist on this type.

Human-in-the-loop interrupt before sending — textbook use of LangGraph's `interrupt_before` checkpoint pattern described in the [AWS Bedrock + LangGraph guide](https://dev.to/aws/building-production-ready-ai-agents-with-langgraph-and-amazon-bedrock-agentcore-4h5k).

### 4.8 Jobs & Career

Three tiers:

1. **`thiapp/jobs`** — THI's internal job database, split by category (internship, working student, thesis). Already free via the core THI API.
2. **Moodle** — professors frequently post thesis offers in course forums; covered by `mod_forum_get_forum_discussions`.
3. **External boards** (Stellenwerk, Bavarian-universities consortium): out of scope for the MVP but a clear Future tool node.

### 4.9 Playwright SSO Fallback — For Services Without a Public API

> **Context**: The TUM Makeathon guide (`tum_systems.md`) documents exactly this situation — Moodle, TUMonline, and other university services have no public API for students, so the community workaround is Playwright browser automation through the Microsoft SSO login wall. THI is in the same position for several services. This section is the THI equivalent of that guide.

All THI web services that require login accept the **same Microsoft SSO flow** (`login.microsoftonline.com` → `@thi.de` credentials). That means a single reusable Playwright login routine unlocks every gated service: Moodle, OPAC, print.thi.de, the student portal, and anything else behind the login wall.

#### Which services need this

| Service | Primary method | Playwright fallback needed? |
|---|---|---|
| `hiplan.thi.de` (timetable, grades, exams…) | Direct REST API ✓ | No |
| Neuland GraphQL (events, sports, mensa) | Public GraphQL ✓ | No |
| Moodle `moodle.thi.de` | ~~WS token~~ **BLOCKED** | **Yes — Playwright SSO is now primary** |
| OPAC library `opac.ku.de` | No public API | Yes |
| Print `print.thi.de` | Email-to-print (preferred) | Yes, for queue status |
| THI news / info pages | `thiapp/thiwebinfo` or `httpx` | Rarely |

#### The SSO login helper (reusable across all services)

```python
# browser/sso_login.py
from playwright.async_api import async_playwright, Page

THI_SSO_URL = "https://login.microsoftonline.com"

async def thi_sso_login(page: Page, username: str, password: str) -> None:
    """
    Complete the Microsoft SSO login flow used by all THI web services.
    Call this after navigating to any protected page that redirects to login.
    username: full @thi.de address or just the shortname (abc1234)
    """
    full_user = username if "@" in username else f"{username}@thi.de"

    # Wait for Microsoft login page
    await page.wait_for_url("**/login.microsoftonline.com/**", timeout=15_000)

    # Enter email
    await page.fill("input[type='email']", full_user)
    await page.click("input[type='submit']")

    # Enter password
    await page.wait_for_selector("input[type='password']", timeout=10_000)
    await page.fill("input[type='password']", password)
    await page.click("input[type='submit']")

    # "Stay signed in?" prompt — click No to avoid persisting state
    try:
        await page.wait_for_selector("#idBtn_Back", timeout=5_000)
        await page.click("#idBtn_Back")    # "No" button
    except Exception:
        pass   # prompt didn't appear — fine

    # Wait until we're redirected back to the original service
    await page.wait_for_url(lambda url: "microsoftonline.com" not in url, timeout=15_000)
```

#### Moodle — primary approach (Playwright SSO, confirmed working)

> **WS token is blocked — this is now the primary path, not a fallback.**

```python
# browser/moodle_browser.py
from playwright.async_api import async_playwright
from .sso_login import thi_sso_login

async def moodle_get_courses(username: str, password: str) -> list[dict]:
    async with async_playwright() as p:
        browser = await p.chromium.launch(headless=True)
        page    = await browser.new_page()

        await page.goto("https://moodle.thi.de/my/", wait_until="networkidle")
        await thi_sso_login(page, username, password)

        # Moodle 4.x: use locator API (eval_on_selector_all is deprecated)
        courses = await page.locator(".coursename a").evaluate_all(
            "els => els.map(el => ({name: el.textContent.trim(), url: el.href}))"
        )
        if not courses:
            # Fallback selector for list/summary view
            courses = await page.locator(".course-info-container .aalink").evaluate_all(
                "els => els.map(el => ({name: el.textContent.trim(), url: el.href}))"
            )
        await browser.close()
        return courses
```

#### OPAC library search

```python
# browser/opac_browser.py
from playwright.async_api import async_playwright

async def opac_search(query: str) -> list[dict]:
    """
    OPAC does not require login for search — just return a structured deep link.
    For loan management (list_loans / renew) add SSO login first.
    """
    async with async_playwright() as p:
        browser = await p.chromium.launch(headless=True)
        page    = await browser.new_page()

        search_url = f"https://opac.ku.de/search?query={query.replace(' ', '+')}"
        await page.goto(search_url, wait_until="networkidle")

        results = await page.eval_on_selector_all(
            ".result-item",
            """els => els.map(el => ({
                title:  el.querySelector('.title')?.textContent?.trim(),
                author: el.querySelector('.author')?.textContent?.trim(),
                link:   el.querySelector('a')?.href,
            }))"""
        )
        await browser.close()
        return results[:10]   # cap at 10 for the agent response
```

#### Dependencies

```bash
pip install playwright
python -m playwright install chromium   # downloads ~130 MB Chromium binary
```

**For AWS Lambda (container image):** Use the official Microsoft Playwright image as the base — `mcr.microsoft.com/playwright/python:<version>-noble` (e.g. `v1.50.0-noble`). Do NOT use the old `playwright-aws-lambda` layer — it is unmaintained. See Appendix E for the correct Dockerfile and known cold-start mitigations.

#### ⚠️ Moodle password note

THI Moodle may use your **primuss/campus password** rather than your M365 (`@thi.de`) password — these can differ if you've changed one independently. If the WS token endpoint returns `invalidlogin` with your normal THI credentials:

1. Try logging in at [moodle.thi.de](https://moodle.thi.de) manually to confirm which password works
2. Add a separate `MOODLE_PASSWORD` env var as a fallback in the login flow
3. The Playwright SSO fallback uses the M365 password path (same as the Microsoft login) — this is more reliable than the WS token for the first beta

---

## 5. Authentication Architecture

The agent has to juggle three credential scopes. Treat each as a separate, clearly-labelled "identity" in the graph state.

| Realm | Credential type | Storage | Renewal |
|---|---|---|---|
| THI API | `username` + `passwd` → short-lived `session` token | `keyring` (OS keychain) for creds; session in-memory only | Re-login on `status != 0` — **conditional on Neuland API key** |
| Microsoft 365 / Graph | ~~OAuth2 MSAL~~ — **BLOCKED** by THI Conditional Access | Not applicable | — |
| SMTP (email fallback) | Student's THI username + password | `keyring` — same credential as THI API | Re-auth on SMTP 535 error |
| Moodle | ~~WS token~~ **BLOCKED** — use Playwright SSO | Session cookies persisted in Playwright browser context | Re-login on redirect to `microsoftonline.com` |

**Security rules the jury will care about:**

- Credentials **never** appear in LLM context. Tools receive a reference/handle and resolve it internally — an approach Neuland highlights in the [FAQ](https://neuland.app/docs/app/faq) ("credentials stored in the keychain, never shared with third parties").
- Every tool call logs a redacted audit line (`persdata called at 14:22, 200 OK`).
- The LangGraph checkpointer uses SQLite with a per-user passphrase-derived key; do **not** persist raw sessions.
- For Bedrock deployment, keep credentials out of the model prompt entirely — use [AWS Secrets Manager](https://docs.aws.amazon.com/secretsmanager/latest/userguide/intro.html) and have the tool functions read them at call time.
- Provide a `logout_all` tool that revokes the THI session, deletes the MSAL cache, and wipes the keyring entry.

### Suggested credential bootstrap UX

```
1. First run → terminal prompts for THI username + password (via getpass).
   Credential stored in OS keyring; also used for SMTP and Playwright Moodle SSO.
2. Agent opens Playwright browser, navigates to moodle.thi.de, completes Microsoft SSO
   automatically using stored credentials. Moodle session cookies saved to browser profile.
3. Agent is ready.  (No Azure app registration required — Graph is blocked.)
```

---

## 5b. Multi-User Authentication — THI-First Login (Option B — Internal/Demo Use)

> ⚠️ **Security tradeoff — read before deploying to strangers**: Option B asks students to type their THI username and password directly into Uni-Co's login form. Your server calls `hiplan.thi.de` immediately and then stores an **encrypted password** to enable silent session renewal. This is perfectly fine for your own team of trusted developers during the hackathon and internal beta. It is **not suitable for a public beta** where students you don't personally know are signing up — for that, upgrade to Option A (Microsoft-first OAuth2) once the hackathon phase is complete. The upgrade path is described at the end of this section.

This approach requires **zero external setup** — no Azure app registration, no OAuth2 redirect URIs, no waiting for admin consent. You can have login working in an afternoon.

---

### How It Works End-to-End

```
Student visits uni-co.app
        │
        ▼
[ Login form: THI username + password ]  ← your own page
        │
        ▼  POST /auth/login
        │
[ Uni-Co server calls hiplan.thi.de ]
  → POST service=session&method=open&username=X&passwd=Y
  → On success: receive THI session token (3h TTL)
  → Store: session token (encrypted) + password (encrypted)
    Both protected with AES-256-GCM, per-user HKDF key
        │
        ▼  Issue Uni-Co JWT (7-day, HttpOnly cookie)
        │
[ Onboarding: Connect Moodle (optional) ]
  → Same username + password — one click auto-fill
  → POST moodle.thi.de/login/token.php → wstoken stored (encrypted)
        │
        ▼
[ Uni-Co agent is live for this student ]
```

**Key difference from Option A**: because the password is stored encrypted, the server can silently re-authenticate when the 3-hour THI session expires — no user prompt needed.

---

### Step 1 — Dependencies

No MSAL or Azure packages needed.

```bash
pip install \
  fastapi uvicorn[standard] \
  python-jose[cryptography] \
  sqlalchemy[asyncio] asyncpg alembic \
  cryptography \
  httpx \
  python-dotenv \
  slowapi                       # rate limiting
```

---

### Step 2 — Environment Variables

```bash
# .env

# Uni-Co JWT signing
JWT_SECRET=generate_with__openssl_rand_hex_32
JWT_ALGORITHM=HS256
JWT_EXPIRE_MINUTES=10080          # 7 days

# Database
DATABASE_URL=postgresql+asyncpg://user:pass@localhost/uni_co

# Encryption master key (AES-256-GCM)
# Generate: openssl rand -hex 32
ENCRYPTION_MASTER_KEY=generate_with__openssl_rand_hex_32
```

Generate both secrets before first run:
```bash
openssl rand -hex 32   # paste into JWT_SECRET
openssl rand -hex 32   # paste into ENCRYPTION_MASTER_KEY
```

---

### Step 3 — Database Schema

Simplified compared to Option A — no Microsoft OID, no M365 refresh token column.

```sql
-- migrations/001_users.sql
CREATE EXTENSION IF NOT EXISTS "pgcrypto";

CREATE TABLE users (
    user_id          UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    username         TEXT NOT NULL UNIQUE,        -- normalised: lowercase, no @thi.de
    display_name     TEXT,                        -- filled after first login if available
    thi_pw_enc       BYTEA NOT NULL,              -- AES-256-GCM encrypted THI password
                                                  -- required for silent session renewal
    thi_session_enc  BYTEA,                       -- encrypted session token (3h TTL)
    thi_session_exp  TIMESTAMPTZ,                 -- NULL = session not yet obtained
    moodle_token_enc BYTEA,                       -- encrypted wstoken; NULL = not connected
    created_at       TIMESTAMPTZ DEFAULT now(),
    last_active      TIMESTAMPTZ DEFAULT now()
);

CREATE INDEX idx_users_username ON users(username);
```

---

### Step 4 — Encryption Helpers

Per-user key derivation via HKDF — a DB breach exposes nothing without `ENCRYPTION_MASTER_KEY`.

```python
# auth/crypto.py
import os
from cryptography.hazmat.primitives.kdf.hkdf import HKDF
from cryptography.hazmat.primitives import hashes
from cryptography.hazmat.primitives.ciphers.aead import AESGCM

MASTER_KEY = bytes.fromhex(os.environ["ENCRYPTION_MASTER_KEY"])

def derive_user_key(username: str) -> bytes:
    # Derive a unique 32-byte AES key per user from their normalised username.
    return HKDF(
        algorithm=hashes.SHA256(),
        length=32,
        salt=None,
        info=username.encode(),   # username is stable and unique
    ).derive(MASTER_KEY)

def encrypt(plaintext: str, username: str) -> bytes:
    key = derive_user_key(username)
    nonce = os.urandom(12)                        # 96-bit nonce for AES-GCM
    ct = AESGCM(key).encrypt(nonce, plaintext.encode(), None)
    return nonce + ct                             # nonce prepended to ciphertext

def decrypt(ciphertext: bytes, username: str) -> str:
    key = derive_user_key(username)
    nonce, ct = ciphertext[:12], ciphertext[12:]
    return AESGCM(key).decrypt(nonce, ct, None).decode()
```

---

### Step 5 — THI Login Helper

Central function that calls `hiplan.thi.de` and returns the session token.

```python
# auth/thi_client.py
import httpx
from fastapi import HTTPException

THI_API = "https://hiplan.thi.de/webservice/zits_s_40_test/index.php"

# Workaround: hiplan.thi.de is more permissive to the Neuland app User-Agent.
# Using an unknown agent string can trigger tighter rate-limits and lockouts.
# Source: neuland.app-native source code (anonymous-api.ts)
NEULAND_UA = "neuland.app-native/2.0.0 (+https://neuland.app)"

# Known hiplan status codes (reverse-engineered from Neuland source)
THI_STATUS_CODES = {
    -119: "Bad credentials or temporary lockout (wait 15 min if retrying)",
    -120: "Account locked — too many failed attempts (wait 15-30 min)",
    -100: "Session expired",
    -101: "Invalid session",
    -200: "Permission denied",
}

def normalise_username(raw: str) -> str:
    # Strip @thi.de suffix, lowercase, remove whitespace.
    return raw.lower().replace("@thi.de", "").strip()

async def thi_login(username: str, password: str) -> tuple[str, bool]:
    # Authenticate against hiplan.thi.de.
    # Returns (session_token, is_student).
    # Raises HTTPException(401) on bad credentials or lockout.
    async with httpx.AsyncClient(timeout=10) as client:
        r = await client.post(
            THI_API,
            data={
                "service":  "session",
                "method":   "open",
                "format":   "json",
                "username": username,
                "passwd":   password,
            },
            headers={
                "Content-Type": "application/x-www-form-urlencoded",
                "User-Agent":   NEULAND_UA,   # must match Neuland app
            },
        )
    payload = r.json()
    status  = payload.get("status")
    if status != 0:
        detail = THI_STATUS_CODES.get(status, f"Unknown error (status={status})")
        raise HTTPException(401, detail)

    session_token = payload["data"][0]           # index 0 = session token
    is_student    = (payload["data"][2] == 3)    # index 2 == 3 means student role
    return session_token, is_student
```

---

### Step 6 — FastAPI Auth Routes

```python
# auth/router.py
import os
from datetime import datetime, timedelta, timezone
from fastapi import APIRouter, Depends, HTTPException, Response, Cookie
from pydantic import BaseModel
from jose import jwt, JWTError
import httpx

from .db import (
    get_or_create_user, update_thi_session,
    update_moodle_token, get_user_by_id, wipe_user,
)
from .crypto import encrypt, decrypt
from .thi_client import normalise_username, thi_login

router = APIRouter(prefix="/auth")

SESSION_TTL_HOURS = 3
JWT_EXPIRE = int(os.environ["JWT_EXPIRE_MINUTES"])


# ── Pydantic request bodies ───────────────────────────────────────────────────────
class LoginRequest(BaseModel):
    username: str
    password: str

class MoodleConnectRequest(BaseModel):
    username: str
    password: str


# ── JWT helpers ───────────────────────────────────────────────────────────────────
def issue_jwt(user_id: str) -> str:
    return jwt.encode(
        {"sub": user_id, "exp": datetime.now(timezone.utc) + timedelta(minutes=JWT_EXPIRE)},
        os.environ["JWT_SECRET"],
        algorithm="HS256",
    )

async def get_current_user(uni_co_token: str = Cookie(None)):
    if not uni_co_token:
        raise HTTPException(401, "Not authenticated")
    try:
        payload = jwt.decode(uni_co_token, os.environ["JWT_SECRET"], algorithms=["HS256"])
        user_id = payload["sub"]
    except JWTError:
        raise HTTPException(401, "Invalid or expired session — please log in again")
    user = await get_user_by_id(user_id)
    if not user:
        raise HTTPException(401, "User not found")
    return user


# ── POST /auth/login ──────────────────────────────────────────────────────────────
@router.post("/login")
async def login(body: LoginRequest, response: Response):
    username = normalise_username(body.username)
    password = body.password

    # 1. Authenticate against hiplan.thi.de
    session_token, is_student = await thi_login(username, password)
    exp = datetime.now(timezone.utc) + timedelta(hours=SESSION_TTL_HOURS)

    # 2. Upsert user row — store encrypted session token AND encrypted password
    #    (password stored so we can silently renew the 3h session in background)
    user = await get_or_create_user(
        username=username,
        thi_pw_enc=encrypt(password, username),
        thi_session_enc=encrypt(session_token, username),
        thi_session_exp=exp,
    )
    del password   # no longer needed in this scope

    # 3. Issue Uni-Co JWT — 7-day HttpOnly cookie
    token = issue_jwt(str(user.user_id))
    response.set_cookie(
        "uni_co_token", token,
        httponly=True, secure=True, samesite="lax",
        max_age=JWT_EXPIRE * 60,
    )
    return {"status": "ok", "username": username, "is_student": is_student}


# ── POST /auth/connect-moodle  (optional onboarding step) ────────────────────────
@router.post("/connect-moodle")
async def connect_moodle(body: MoodleConnectRequest,
                         user=Depends(get_current_user)):
    username = normalise_username(body.username)
    async with httpx.AsyncClient(timeout=10) as client:
        r = await client.post(
            "https://moodle.thi.de/login/token.php",
            params={"service": "moodle_mobile_app"},
            data={"username": username, "password": body.password},
        )
    data = r.json()
    if "token" not in data:
        raise HTTPException(401, f"Moodle login failed: {data.get('error', 'unknown error')}")
    del body   # password gone

    await update_moodle_token(
        user_id=user.user_id,
        username=user.username,
        moodle_token_enc=encrypt(data["token"], user.username),
    )
    return {"status": "connected"}


# ── POST /auth/logout ─────────────────────────────────────────────────────────────
@router.post("/logout")
async def logout(response: Response, user=Depends(get_current_user)):
    await wipe_user(user.user_id)
    response.delete_cookie("uni_co_token")
    return {"status": "logged out"}
```

---

### Step 7 — Silent Session Renewal

Because the password is stored encrypted, the server can silently renew the 3-hour THI session without interrupting the student.

```python
# auth/token_refresh.py
from datetime import datetime, timedelta, timezone
from .db import update_thi_session
from .crypto import decrypt, encrypt
from .thi_client import thi_login

SESSION_TTL_HOURS = 3
RENEW_THRESHOLD   = timedelta(minutes=10)   # renew if < 10 min remaining

async def ensure_thi_session(user) -> str | None:
    # Returns a valid THI session token.
    # Silently renews if the session is expiring, using the stored encrypted password.
    # Returns None only if renewal fails (password changed, account locked, etc.).
    if not user.thi_session_enc:
        return None   # student never logged in — won't happen with Option B

    now = datetime.now(timezone.utc)
    still_valid = (
        user.thi_session_exp is not None
        and user.thi_session_exp - now > RENEW_THRESHOLD
    )
    if still_valid:
        return decrypt(user.thi_session_enc, user.username)

    # Session expired or about to — silently re-authenticate
    password = decrypt(user.thi_pw_enc, user.username)
    try:
        new_token, _ = await thi_login(user.username, password)
    except Exception:
        # Re-login failed (password changed, account locked, etc.)
        return None
    finally:
        del password

    new_exp = datetime.now(timezone.utc) + timedelta(hours=SESSION_TTL_HOURS)
    await update_thi_session(
        user_id=user.user_id,
        username=user.username,
        thi_session_enc=encrypt(new_token, user.username),
        thi_session_exp=new_exp,
    )
    return new_token
```

> **If silent renewal fails** (student changed their THI password, account locked, etc.), the agent responds: _"Your THI session could not be renewed automatically. Please [log in again](/login) — it takes 10 seconds."_ On next login, the new password overwrites the stored one.

---

### Step 8 — Wiring into the LangGraph Agent

Every agent invocation loads fresh tokens for that user only. No tokens cross between users.

```python
# agent/router.py
from fastapi import APIRouter, Depends
from .auth.dependencies import get_current_user
from .auth.crypto import decrypt
from .auth.token_refresh import ensure_thi_session
from .graph import uni_co_graph

router = APIRouter(prefix="/agent")

@router.post("/query")
async def query(body: QueryRequest, user=Depends(get_current_user)):
    # Silently renew THI session if needed
    thi_session  = await ensure_thi_session(user)
    moodle_token = (
        decrypt(user.moodle_token_enc, user.username)
        if user.moodle_token_enc else None
    )

    initial_state = {
        "messages":         [("human", body.query)],
        "thi_session":      thi_session,
        "moodle_token":     moodle_token,
        "thi_username":     user.username,
        "is_student":       True,
        "working_memory":   {},
        "user_preferences": user.preferences or {},
        "university":       "thi",
    }

    # thread_id = user_id guarantees full conversation isolation between students
    config = {"configurable": {"thread_id": str(user.user_id)}}
    result = await uni_co_graph.ainvoke(initial_state, config=config)
    return {"response": result["messages"][-1].content}
```

---

### Step 9 — Login UX (what students see)

```
1. uni-co.app
   Landing page: "Uni-Co — your university, on autopilot."

   ┌──────────────────────────────────────────────────┐
   │  Sign in to Uni-Co                               │
   │                                                  │
   │  THI Username  [ abc1234              ]          │
   │  THI Password  [ ●●●●●●●●●●●●●●●●●●● ]          │
   │                                                  │
   │  ⚠ Your credentials are sent directly to        │
   │    hiplan.thi.de — the same server the           │
   │    Neuland app uses. Uni-Co stores an            │
   │    encrypted copy only to keep your              │
   │    session alive automatically.                  │
   │                                                  │
   │              [ Sign in ]                         │
   └──────────────────────────────────────────────────┘
           │
           ▼  POST /auth/login → session stored, JWT cookie set

2. Onboarding (optional step)
   ┌──────────────────────────────────────────────────┐
   │  Connect Moodle for course & grade access        │
   │                                                  │
   │  Same username + password as THI.                │
   │  [ Auto-fill from login ]                        │
   │                                                  │
   │     [ Connect Moodle ]     [ Skip for now ]      │
   └──────────────────────────────────────────────────┘
           ▼  POST /auth/connect-moodle → wstoken stored

3. Agent chat — Uni-Co is live
   Try: "What's on the mensa menu today?"
        "When are my next exams?"
        "What events are on campus this week?"
```

**Total time for a student: under 60 seconds.**

---

### Security Checklist for Internal Use

| Item | Status | Notes |
|---|---|---|
| HTTPS everywhere | Required | Use Let's Encrypt via Caddy or nginx. Never run on plain HTTP |
| Password encrypted at rest | ✓ | AES-256-GCM, per-user key via HKDF(username + MASTER_KEY). A DB dump without MASTER_KEY is useless |
| Tokens encrypted at rest | ✓ | Same AES-256-GCM scheme for session token and Moodle wstoken |
| Tokens never in LLM prompt | ✓ | Tools receive handles and fetch tokens internally; Bedrock never sees a raw credential |
| JWT HttpOnly cookie | ✓ | Not accessible to JavaScript; prevents XSS token theft |
| Session isolation | ✓ | `thread_id = user_id` in LangGraph; no cross-user state possible |
| CSRF defence | ✓ | `SameSite=Lax` cookie prevents cross-site form submissions |
| Right to erasure | ✓ | `DELETE FROM users WHERE user_id = ?` wipes all tokens, password, and history |
| Rate limiting | Needed | Add `slowapi`: max 5 login attempts/min per IP, max 60 agent queries/hour per user |
| Audit log | Needed | Log `user_id + tool_name + timestamp` (no data values) to CloudWatch |
| THI ToS compliance | ✓ | Student's own credentials, own data, no aggregation — same posture as Neuland Next |
| **Scope limitation** | ⚠ | Acceptable for your team (~10 trusted people). Not for open public signup |

---

### Upgrade Path to Option A (Public Beta)

When you are ready to open Uni-Co to the wider student body:

1. **Register an Azure app** (15 min, free) — see the Option A guide for step-by-step instructions
2. **Add `ms_oid` and `m365_refresh_enc` columns** to the `users` table via Alembic migration
3. **Replace `/auth/login`** with Microsoft OAuth2 `/auth/login` → `/auth/callback` flow (MSAL)
4. **Remove `thi_pw_enc` column** — passwords never stored in Option A
5. **Keep `/auth/connect-moodle`** unchanged — endpoint is identical in both options
6. The rest of the codebase (agent router, LangGraph wiring, encryption helpers) is unchanged

Estimated migration effort: **half a day**. Everything else stays the same.

---

## 6. End-to-End Build Plan

This plan covers the full journey from day zero to a production-grade, multi-university platform. It is structured in phases rather than fixed calendar weeks so the team can set their own pace. The Makeathon deadline falls at the end of **Phase 2**.

---

### Phase 0 — Setup & Foundations
*Goal: working repo, credentials, skeleton agent running on AWS Bedrock.*

| Task | Details |
|---|---|
| Repository structure | Monorepo: `agent/`, `tools/`, `tests/`, `infra/`, `frontend/` |
| Python environment | `uv` or `poetry`, Python 3.12, `deepagents>=0.5.3`, `langgraph-supervisor`, `langchain-aws`, `langchain-mcp-adapters`, `httpx`, `pydantic`, `playwright`, `mangum` — **do not add `msal`; Microsoft Graph is blocked** |
| AWS setup | **Account ID:** `<aws-account-id>` · **Console:** [https://<aws-account-id>.signin.aws.amazon.com/console](https://<aws-account-id>.signin.aws.amazon.com/console) · **Username:** `<iam-user>` · Enable Bedrock in `eu-central-1`, request access to Claude Sonnet (`eu.anthropic.claude-sonnet-4-5-20251001-v1:0`), then generate programmatic credentials (Access Key ID + Secret) via IAM → add to `.env` |
| Credential management | `keyring` for THI + Moodle creds; MSAL token cache to disk; `.env` for API keys |
| `AgentState` definition | `thi_session`, `thi_session_created`, `graph_token`, `moodle_token`, `is_student`, `messages`, `working_memory` |
| Hello-world agent | `create_deep_agent()` with a single echo tool, streaming via AG-UI scaffold (`npx create-ag-ui-app@latest --langgraph-py`) |
| CI pipeline | GitHub Actions: lint, type-check, unit tests, Bedrock smoke test |
| AWS infra scaffold | Clone `awslabs/fullstack-solution-template-for-agentcore` — deploys **Lambda + API Gateway** by default. Add `Mangum` wrapper (`handler = Mangum(app)`) to your FastAPI app for Lambda compat. For long-running streaming agents, swap to ECS Fargate (no 15-min hard timeout). |

#### Free Resources — Full Inventory

Reply is providing the following credits and services free of charge for the hackathon:

| Resource | What's included | Notes |
|---|---|---|
| **AWS Console** | Full console access via IAM user | Account `<aws-account-id>`, username `<iam-user>` |
| **Amazon Bedrock** | Centralised API access to many LLMs (Claude, Titan, Mistral, …) | Free through provided credentials; MCP server via Bedrock Agent Core |
| **Amazon S3** | General object storage + **S3 Vectors** for RAG | Store files, embeddings, vector indexes — easy RAG setup |
| **AWS SageMaker** | Notebook as collaborative dev environment | Version control + AWS environment integration included |
| **ElevenLabs** | Credits provided by TUM.ai Makeathon | Use for voice output ("Hey Uni-Co, what do I have today?") — ties directly into Phase 3 voice interface |
| **Google AI credits** | $25 credit for Google model APIs (Gemini, etc.) | Useful as a Bedrock fallback or for multilingual tasks in Phase 9 |

> **AWS Workshop:** Saturday 11:00–12:00, Room 0602/0606 — attend this to get programmatic access keys set up with Reply support.

#### AWS Credentials Quickstart

> **First login:** Go to [https://<aws-account-id>.signin.aws.amazon.com/console](https://<aws-account-id>.signin.aws.amazon.com/console), sign in as `<iam-user>`, and change the temporary password when prompted. Follow the slides in the makeathon repo ([DataReply/makeathon](https://github.com/DataReply/makeathon)) to generate programmatic access keys (IAM → Security credentials → Create access key → Local code use case).

Once you have your Access Key ID and Secret, add to your `.env`:

```bash
AWS_ACCESS_KEY_ID=<your-access-key-id>
AWS_SECRET_ACCESS_KEY=<your-secret-access-key>
AWS_DEFAULT_REGION=eu-central-1
BEDROCK_MODEL=eu.anthropic.claude-sonnet-4-5-20251001-v1:0

# ElevenLabs (from Makeathon credits)
ELEVENLABS_API_KEY=<from-makeathon-discord-or-email>

# Google AI (from $25 credit)
GOOGLE_API_KEY=<from-google-ai-studio>
```

> **Security reminder:** Never commit `.env` to git. Add it to `.gitignore` immediately. Use `AWS_PROFILE` or a secrets manager for any shared/deployed environment.

**Exit criteria**: `python -m agent` starts, accepts a message, calls Bedrock, responds. `cdk deploy` produces a live URL.

---

### Phase 1 — Read-Only THI Agent
*Goal: agent can answer any question about the student's own data using live authenticated calls.*

#### 1.1 THI REST API — all 11 endpoints

```python
# All tools wired and typed with Pydantic
get_personal_data()      # persdata — name, student ID, print credit (pcounter)
get_timetable()          # stpl — weekly schedule
get_exams()              # exams — upcoming exams with room + time
get_grades()             # grades — full transcript
get_room_availability()  # rooms — free rooms by building/time
get_mensa_menu()         # mensa — today's menu with prices
get_parking_info()       # parking — current occupancy
get_university_news()    # thinews — latest news
get_jobs()               # jobs — career board listings
get_lecturers()          # lecturers — contact + office hours
get_timetable_lecturers()# stpllecturers — lecturer timetable
```

- Auth: `POST /webservice/zits_s_40_test/index.php` with `X-API-KEY: <neuland-key>` header — **key not publicly available; conditional on Neuland sharing it** (see Appendix B.1)
- Session TTL: 3 hours — auto-renew on any session error
- Username normalisation: lowercase, strip `@thi.de`, strip whitespace

#### 1.2 Neuland GraphQL — public campus data (no auth)

```graphql
# All four query groups wired as tools
appAnnouncements     → get_app_announcements()
food                 → get_mensa_menu_graphql()   # alternative to REST
universitySports     → get_sports_schedule()      # requiresRegistration, invitationLink
careerServiceEvents  → get_career_events()
neulandEvents        → get_campus_events()
```

- Campus Life Events: `GET https://cl.neuland-ingolstadt.de/api/v1/public/events`

#### 1.3 Microsoft Graph — Outlook (email + calendar)

- MSAL device code flow, scopes: `Mail.Read`, `Mail.Send`, `Calendars.ReadWrite`
- Tools: `get_unread_mail()`, `get_calendar_week()`, `get_next_event()`
- Write tools (human-approval gated): `send_email()`, `create_calendar_event()`

#### 1.4 Off-campus read tools (MCP servers, no custom code)

```python
# Connect via langchain-mcp-adapters
youtube_transcript_mcp   # paste any lecture URL → transcript
wikipedia_mcp            # German language support
brave_search_mcp         # web search for general questions
arxiv_mcp                # research paper search
fetch_mcp                # any URL → markdown
```

**Exit criteria**: "What do I have today?" returns merged timetable + calendar + Moodle deadlines. "What's for lunch?" returns live mensa data. Agent runs end-to-end on AWS.

---

### Phase 2 — Agentic Value & Write Actions (Makeathon MVP)
*Goal: agent doesn't just read — it plans, drafts, and acts. Human-in-the-loop on every write.*

#### 2.1 Moodle integration

> ⚠️ **WS token blocked** — THI Moodle requires Microsoft SSO. Playwright is the primary (and only confirmed) approach.

- Auth: Playwright via `login.microsoftonline.com` with THI `@thi.de` credentials (see Section 4.2)
- Tools: `get_courses()` (dashboard `.coursename a`), `get_assignments_due()` (calendar view `.event`), `get_course_content()` (Playwright on course page)
- `agent-browser` (Appendix C.2) can replace Playwright if preferred — same SSO flow

#### 2.2 Cross-source reasoning tools

| Tool | Data sources merged |
|---|---|
| `plan_study_week(deadline)` | Moodle deadlines + THI timetable + free rooms + Outlook calendar → suggest study blocks |
| `where_to_study_now()` | `thiapp/rooms` + campus map GeoJSON + current time → nearest free quiet room |
| `lunch_advisor()` | Mensa menu + user diet profile + budget → ranked recommendation |
| `exam_countdown()` | `thiapp/exams` + `thiapp/grades` → what to prioritise |
| `find_lecturer_slot(name)` | `thiapp/lecturers` + `thiapp/stpllecturers` + user calendar → suggest meeting time |

#### 2.3 Write actions (all behind `interrupt_before`)

| Tool | Mechanism |
|---|---|
| `register_for_sports(course)` | Neuland GraphQL → check `invitationLink` first (open URL) → else `eMail` field → draft → HiTL → **`smtplib` SMTP** |
| `print_this(pdf_url)` | Check `persdata.pcounter` (when key available) → email-to-print via **`smtplib` SMTP** to `print@print.thi.de` |
| `send_email_to_lecturer(name, message)` | Resolve email from `thiapp/lecturers` (when key available) → draft → HiTL → **`smtplib` SMTP** |
| `create_study_block(title, time)` | LangGraph HiTL interrupt — show proposed event text to user; they add it to calendar manually, or Playwright on `outlook.office.com` — **Graph `Calendars.ReadWrite` is BLOCKED** |

#### 2.4 Architecture upgrade — multi-agent supervisor

> **Verified pattern (April 2026):** Use `langgraph-supervisor` for the routing layer and `deepagents` for individual specialist agents. `create_deep_agent()` is a **single-agent harness** (planning loop + sub-agent spawning + auto-summarisation) — it is not a supervisor factory. Calling it with `subagents=[...]` spawns nested deep agents, which is a different pattern to tool-isolated routing.

```python
# pip install deepagents langgraph-supervisor langchain-aws
from langchain_aws import ChatBedrockConverse
from langgraph.prebuilt import create_react_agent
from langgraph_supervisor import create_supervisor
from deepagents import create_deep_agent

BEDROCK_MODEL = ChatBedrockConverse(
    model="eu.anthropic.claude-sonnet-4-5-20251001-v1:0",
    region_name="eu-central-1",
)

# ── Revised four-agent supervisor (Graph removed, April 2026) ───────────────
# NOTE: msal is NOT in the dependency list — Microsoft Graph is blocked.
#
# neuland_agent — food, sports, events, announcements (Neuland GraphQL, no auth)
# moodle_agent  — courses, deadlines (Playwright via Microsoft SSO)
# thi_agent     — placeholder: timetable, grades, exams, rooms, parking, lecturers
#                 activates when Neuland shares the X-API-KEY for hiplan.thi.de
# web_agent     — web search, YouTube, Wikipedia, fetch (MCP tools)

neuland_agent = create_react_agent(BEDROCK_MODEL, tools=neuland_tools, name="neuland_agent")
moodle_agent  = create_react_agent(BEDROCK_MODEL, tools=moodle_tools,  name="moodle_agent")
thi_agent     = create_react_agent(BEDROCK_MODEL, tools=thi_tools,     name="thi_agent")
web_agent     = create_react_agent(BEDROCK_MODEL, tools=web_mcp_tools, name="web_agent")

supervisor_graph = create_supervisor(
    agents=[neuland_agent, moodle_agent, thi_agent, web_agent],
    model=BEDROCK_MODEL,
    prompt=(
        "You are Uni-Co for THI Ingolstadt students. Route requests:\n"
        "- neuland_agent: food/mensa menu, university sports, campus events, "
        "app announcements, sports registration (has invitationLink + eMail)\n"
        "- moodle_agent: enrolled courses, assignment deadlines, calendar — "
        "uses Playwright SSO; do NOT attempt WS token\n"
        "- thi_agent: timetable, grades, exams, rooms, parking, news, jobs, "
        "lecturers — CONDITIONAL: only route here if Neuland API key is confirmed present\n"
        "- web_agent: web search, YouTube transcripts, Wikipedia, fetch any URL\n"
        "Microsoft Graph (Outlook, Calendar, Teams) is NOT available — use smtplib "
        "fallback for any email action. Always show draft and wait for user approval "
        "before sending any email or taking any write action."
    ),
    output_mode="last_message",
)

app = supervisor_graph.compile(
    checkpointer=checkpointer,           # AsyncPostgresSaver in production
    interrupt_before=["neuland_agent"],  # pause before sports reg / email sends
    # m365_agent removed — Graph is blocked
)
```

> **`m365_agent` removed entirely.** `interrupt_before` now references `neuland_agent` because sports registration (the primary write action) lives there. If a separate `smtp_agent` is added for general email, include it in `interrupt_before` too.

---

> **Reference only — old five-agent design (m365_agent included):**
```python
# ⚠️  DO NOT USE — m365_agent is blocked. Kept for historical reference only.
# thi_agent     = create_react_agent(BEDROCK_MODEL, tools=thi_tools,     name="thi_agent")
# m365_agent    = create_react_agent(BEDROCK_MODEL, tools=m365_tools,    name="m365_agent")
# moodle_agent  = create_react_agent(BEDROCK_MODEL, tools=moodle_tools,  name="moodle_agent")
# neuland_agent = create_react_agent(BEDROCK_MODEL, tools=neuland_tools, name="neuland_agent")
# web_agent     = create_react_agent(BEDROCK_MODEL, tools=web_mcp_tools, name="web_agent")
```

#### 2.5 Frontend (AG-UI)

- `npx create-ag-ui-app@latest --langgraph-py` scaffold → customise for THI branding
- Features for demo: streaming output, live tool-call visibility ("checking mensa menu..."), human-in-the-loop confirm dialog
- AWS deploy: `awslabs/fullstack-solution-template-for-agentcore` → `cdk deploy`

#### 2.6 Demo script (≤ 90 seconds)

1. `"What do I have today?"` → merged timetable + Outlook + Moodle deadlines
2. `"Where can I study between my 12:00 and 14:00 lectures?"` → `thiapp/rooms` + map
3. `"Sign me up for Thursday volleyball."` → Neuland GraphQL sports → `invitationLink` or `eMail` field → draft → **human approval** → `smtplib` SMTP send
4. `"Print my thesis chapter."` → balance check → warns low credit → **asks before sending**
5. Show LangGraph visualiser with active state path highlighted

**Exit criteria (Makeathon)**: All 5 demo steps work live on AWS. Agent deployed at public URL. Pitch deck ready.

---

### Phase 3 — Expansion & Hardening
*Goal: cover the remaining 20% of THI services, add persistence, improve reliability.*

#### 3.1 Browser-automated services (agent-browser)

| Service | Automation target |
|---|---|
| **OPAC Library** (`opac.ku.de`) | Search catalogue, check loan status, renew books |
| **print.thi.de** | Web portal login, file upload, job submission |
| **THI Portal pages** | Any page not covered by the REST API |

- Use `agent-browser` (Appendix C.2): `open <url>` → `snapshot` → `click @ref` / `fill @ref`
- Session persistence: Chrome profile reuse per user, `--session-name thi`

#### 3.2 Office 365 MCP servers (via langchain-mcp-adapters)

- Microsoft Teams: read/send channel messages, team management
- OneDrive: upload assignment PDFs, browse folders
- Office Word / PowerPoint: generate assignment documents from agent output

#### 3.3 Persistent memory & user profiles

- Replace `InMemorySaver` (demo/local only — lost on restart) with `AsyncPostgresSaver` for any deployed multi-worker environment. `SqliteSaver` is acceptable for single-process local testing but breaks across Lambda cold starts.
- User profile store: diet preferences, study preferences, frequently contacted lecturers
- Per-user credential vault: `keyring` on local, AWS Secrets Manager on cloud
- Long-term memory: summarise past sessions into user profile (deepagents auto-summarisation)

#### 3.4 Proactive notifications

| Trigger | Notification |
|---|---|
| New Moodle assignment posted | Push to Teams/WhatsApp: "New assignment due Friday in Software Engineering" |
| Exam grade released | Push: "Your grade for Distributed Systems: 1.7" |
| Mensa menu updated | Morning push with today's menu if user has set a preference |
| Sports course spots open | Push: "3 spots just opened in Wednesday yoga" |
| Job posting matches degree programme | Push: "New junior dev role at Audi — matches your profile" |

- Scheduler: cron jobs via LangGraph interrupts or a lightweight background task (APScheduler)
- Delivery: `smtplib` SMTP (Graph `sendMail` blocked) / WhatsApp MCP / Discord MCP

#### 3.5 Voice interface

- Input: Bedrock Transcribe or `whisper` → text
- Output: Bedrock Polly or ElevenLabs TTS → spoken summary
- Use case: "Hey Uni-Co, what do I have today?" while cycling to campus

#### 3.6 Reliability & observability

- LangSmith tracing on every agent run
- Per-tool latency + error rate dashboard (CloudWatch)
- Automated regression tests: mock THI API + Bedrock for CI
- Rate-limit guard: 60 s TTL cache per endpoint per user (prevents THI API bans)
- Mock-server mode: pre-recorded API responses for offline demo / CI

---

### Phase 4 — Multi-University Portability
*Goal: prove the architecture generalises. One codebase, N universities.*

#### 4.1 University abstraction layer

```python
class UniversityAdapter(Protocol):
    async def login(self, username: str, password: str) -> str: ...
    async def get_timetable(self, session: str) -> Timetable: ...
    async def get_grades(self, session: str) -> list[Grade]: ...
    async def get_mensa_menu(self, session: str) -> MensaMenu: ...
    # ... all shared methods

class THIAdapter(UniversityAdapter):    # uses hiplan.thi.de
    ...
class TUMAdapter(UniversityAdapter):    # uses TUMonline / CAMPUSonline
    ...
class LMUAdapter(UniversityAdapter):    # uses LMU Moodle + CAMPUSonline
    ...
```

- Supervisor selects adapter based on `user.university` in profile
- Shared tools (`plan_study_week`, `lunch_advisor`, etc.) work unchanged across all adapters
- University-specific tools registered as optional extensions

#### 4.2 Target expansion universities (Bavarian cluster)

| University | API surface | Effort |
|---|---|---|
| TU Munich (TUM) | CAMPUSonline, TUMonline, TUM Moodle | Medium — CAMPUSonline is shared with THI |
| LMU Munich | CAMPUSonline, LSF, LMU Moodle | Medium |
| OTH Regensburg | HISinOne (same vendor as many Bavarian UAS) | Low |
| Uni Augsburg | HISinOne | Low |
| Other HIS/CAMPUSonline universities | Shared vendor = 80% code reuse | Low–Medium |

**Pitch framing for Phase 4**: "One agent. Every Bavarian student. 250,000 potential users."

#### 4.3 Open-source release strategy

- Release `university-mcp-server` — a generic MCP server that any university with a HISinOne / CAMPUSonline API can plug into
- Community-contributed adapters per university
- Neuland Ingolstadt partnership: contribute THI adapter back upstream

---

### Phase 5 — Production & Growth
*Goal: real product used by real students daily.*

#### 5.1 Infrastructure (production-grade)

| Component | Technology |
|---|---|
| Agent backend | FastAPI + LangGraph + AWS Bedrock AgentCore (via `awslabs/fullstack-solution-template-for-agentcore`) |
| Frontend | Next.js + AG-UI React SDK |
| Auth | Cognito (student SSO) + per-university OAuth adapters |
| Database | PostgreSQL (user profiles, session store, notification state) |
| Cache | Redis (THI API response cache, session tokens) |
| Secrets | AWS Secrets Manager |
| Monitoring | CloudWatch + LangSmith + Sentry |
| CI/CD | GitHub Actions → ECR → **Lambda + API Gateway** (awslabs template default); swap to ECS Fargate for production streaming agents (Lambda 15-min timeout limit) |

#### 5.2 Privacy & compliance

- GDPR Art. 25 (privacy by design): credentials never logged, no cross-user data
- Student consent flow on first login: explicit opt-in per data source
- Right to erasure: `DELETE /user/{id}` wipes all stored tokens and history
- Data residency: all Bedrock calls use `eu.*` inference profile IDs (EU data residency)
- Mirror [Neuland Next's legal posture](https://neuland.app/docs/app/faq): student's own data, student's own credentials, no aggregation

#### 5.3 Monetisation options (post-hackathon)

| Model | Description |
|---|---|
| Free tier | Core THI tools (timetable, grades, mensa) forever free |
| Premium | Advanced planning, proactive notifications, voice interface, cross-university sync |
| University licence | THI / TUM buys enterprise license → white-label deployment, official SSO, SLA |
| API partnerships | Neuland, student service providers, local businesses (mensa, jobs) |

#### 5.4 Distribution

- Web app (AG-UI frontend) — works on mobile browser, no app store needed
- Progressive Web App (PWA) — add to home screen, push notifications
- Telegram / WhatsApp bot — for students who prefer chat-native interfaces
- Native mobile app (React Native + Expo) — longer term; Neuland Next open-source base available

---

### Phase 6 — Go-to-Market & Community Launch
*Goal: from working product to real users, word-of-mouth growth, and institutional buy-in.*

#### 6.1 Early Adopter Programme

- **Closed beta at THI**: recruit 50–100 students via Neuland Ingolstadt community (they already have the audience and the trust)
- **Feedback loop**: in-app feedback button → Notion/Linear board, weekly 20-minute user interviews
- **NPS tracking**: measure weekly; target NPS > 40 before public launch
- **Referral mechanic**: students get extended free tier for inviting classmates — campus word-of-mouth is the lowest-cost acquisition channel

#### 6.2 University Partnership Track

| Step | Action |
|---|---|
| 1 | Present to THI student parliament (AStA) — get endorsement, potentially small seed budget |
| 2 | Meet with THI IT / Rechenzentrum — request official API key for `hiplan.thi.de` (removes reverse-engineering dependency) |
| 3 | Propose a pilot MOU: university endorses the app, team gets official data access + email blast to all students |
| 4 | Repeat playbook at TUM, LMU, OTH once Phase 4 adapter is live |

**Why universities will say yes**: the agent reduces load on student services (fewer repetitive queries to secretaries and IT helpdesk). Frame it as an administrative efficiency tool, not just a student toy.

#### 6.3 Community & Open Source

- **GitHub public repo** with MIT licence for the university adapter layer — drives contributor network and PR coverage
- **Discord server** for contributors: university adapter builders, tool developers, students testing new features
- **Neuland Ingolstadt collaboration**: propose merging the Uni-Co agent layer into or alongside the Neuland Next app — instant access to their established user base at THI
- **Devpost / hackathon circuit**: submit to other EU student hackathons to gain visibility and contributors from other universities
- **Blog + YouTube**: build in public. "How we reverse-engineered the THI API", "Building a multi-agent campus assistant with LangGraph" — SEO and developer recruitment

#### 6.4 Launch Metrics (pre-Series A checkpoint)

| Metric | Target |
|---|---|
| Monthly Active Users (MAU) | 1,000 at THI, 500 at TUM/LMU |
| Retention (Day 30) | > 35% |
| Weekly tool invocations per active user | > 10 |
| University partnerships (MOU signed) | ≥ 2 |
| App Store rating (PWA) | > 4.2 |

---

### Phase 7 — Platform & Developer Ecosystem
*Goal: stop being a single product, become the infrastructure layer for campus AI. Third-party developers build on top of you.*

#### 7.1 Public Agent API

Expose the Uni-Co as a **programmable platform**:

```
POST /v1/agent/query
Authorization: Bearer <student-token>
{
  "query": "What rooms are free at 14:00 on Thursday?",
  "university": "thi",
  "tools": ["rooms", "timetable"]
}
```

- Rate-limited per student token
- Swagger / OpenAPI docs auto-generated
- Webhooks for proactive events: `grade_released`, `assignment_posted`, `sports_spot_opened`
- Versioned API (`/v1/`, `/v2/`) with deprecation policy

#### 7.2 Tool / Plugin Marketplace

Allow third-party developers (student clubs, local businesses, university departments) to publish **custom MCP tools** that attach to the supervisor:

| Publisher | Tool example |
|---|---|
| THI Career Centre | `search_internships(keywords, location)` — connects to their internal DB |
| Local bike rental | `rent_bike_near_campus()` — returns real-time availability + booking link |
| Student union (AStA) | `get_asta_events()`, `vote_on_motion()` |
| University library | Official OPAC tool replacing the browser automation workaround |
| Student clubs | Custom event registration, room booking for club rooms |

Tool submission process:
1. Developer builds an MCP server following the `university-mcp-server` spec
2. Submits to marketplace with a manifest (name, description, required permissions, privacy policy)
3. Review process (automated security scan + manual check)
4. Published to marketplace — students can enable/disable tools in their profile

**Revenue model for marketplace**: 20% revenue share on paid tools; free tools are free.

#### 7.3 University Admin Dashboard

A separate portal for university IT departments:

- Usage analytics: which tools students use most, what questions the agent fails to answer
- Data source health monitor: API uptime, error rates per endpoint
- Permission management: block specific tool categories (e.g. disable print tool during exam periods)
- White-label branding: university logo, colour scheme, custom welcome message
- Official data connector setup: replace student credentials with university-issued service account keys for read-only tools

#### 7.4 SDK & Developer Docs

```bash
pip install uni-co-sdk
npx create-campus-tool my-tool   # scaffolds a new MCP tool for the marketplace
```

- Python SDK for building custom tools
- TypeScript SDK for frontend integrations
- Docs site (Mintlify or Docusaurus): quickstart, API reference, marketplace submission guide
- Interactive playground: test tool calls against the live agent in a sandboxed environment

---

### Phase 8 — Business Model, Funding & Legal Entity
*Goal: sustainable company with real revenue, not a project that dies after graduation.*

#### 8.1 Legal Entity

- **Register a GmbH** in Germany (Stammkapital €25,000; can use mini-GmbH UG at €1 to start)
- Alternatively: **Delaware C-Corp** if targeting US investors — but German GmbH is simpler for initial EU university market
- University collaboration agreements require a legal entity to sign MOUs and data processing agreements (DPA)
- IP assignment: ensure all team members assign IP to the company at founding
- **Student founder programmes** to explore: [EXIST Gründerstipendium](https://www.exist.de) (German federal funding for university spinoffs — up to €3,000/month per founder for 12 months + €30,000 material budget)

#### 8.2 Revenue Model (detailed)

```
┌─────────────────────────────────────────────────────────┐
│  TIER 1: Free (student acquisition)                      │
│  Core campus tools, 50 queries/month                    │
│  €0/month ─ goal: 80% of user base on this tier         │
├─────────────────────────────────────────────────────────┤
│  TIER 2: Student Premium                                │
│  Unlimited queries, proactive alerts, voice, arXiv,     │
│  cross-university sync, priority support                │
│  €4.99/month ─ target: 15% conversion                   │
├─────────────────────────────────────────────────────────┤
│  TIER 3: University Enterprise                          │
│  White-label deployment, official SSO, admin dashboard, │
│  SLA 99.9%, data residency guarantee, custom tools      │
│  €2,000–€10,000/year per university                     │
├─────────────────────────────────────────────────────────┤
│  TIER 4: Tool Marketplace (platform revenue)            │
│  20% rev share on paid third-party tools                │
│  Sponsored placements (job boards, local businesses)    │
└─────────────────────────────────────────────────────────┘
```

**Unit economics at scale (10 universities, 50k MAU)**:

| Revenue stream | Assumption | Annual ARR |
|---|---|---|
| Premium tier (15% of 50k) | 7,500 students × €59.88/yr | €449k |
| University enterprise (10 unis) | avg €5k/yr | €50k |
| Marketplace rev share | €100k GMV × 20% | €20k |
| **Total ARR** | | **≈ €520k** |

At 100 universities / 500k MAU these numbers scale to ~€5M ARR with minimal marginal infrastructure cost.

#### 8.3 Funding Roadmap

| Stage | Timing | Amount | Source |
|---|---|---|
| **Pre-seed** | Post-Makeathon | €25k–€100k | EXIST Gründerstipendium + university innovation fund + angels |
| **Seed** | 6–12 months post-launch | €500k–€1.5M | German edtech VCs (Signals VC, La Famiglia, HV Capital); EXIST Transfer of Research |
| **Series A** | 18–24 months post-launch | €5M–€10M | Pan-European edtech investors; strategic from a university SaaS player |

**Key milestones investors look for**: 10k MAU, 2 signed university contracts, NPS > 50, €100k ARR.

#### 8.4 Competitive Positioning

| Competitor | Weakness | Uni-Co advantage |
|---|---|---|
| **Notion AI / ChatGPT** | Generic — no campus data access | Live authenticated calls to real university systems |
| **Neuland Next** | Viewer only, no agent layer, no actions | Uni-Co acts: registers, emails, schedules, prints |
| **Microsoft Copilot (M365)** | No THI API, no Moodle, no campus-specific tools | Deeply THI-native; runs on student credentials |
| **TUM-specific GPT wrappers** | TUM only, not portable | University adapter pattern = any university |
| **Generic campus chatbots** | FAQ only, no real integrations | Live data + multi-source reasoning + write actions |

**Moat**: the university adapter network. Each new university integration requires work (reverse-engineering, testing, partnership) that a competitor cannot copy overnight. First-mover advantage compounds as more universities join.

---

### Phase 9 — International Scale
*Goal: dominant position in European higher education AI, then global.*

#### 9.1 European University Expansion

| Country | System | Notes |
|---|---|---|
| **Germany** | HISinOne, CAMPUSonline, LSF | ~400 universities; 80% covered by 3 adapters |
| **Austria** | TU Wien, Uni Wien (u:find API), CAMPUSonline | Shares CAMPUSonline with Bavarian universities |
| **Switzerland** | ETH Zurich (ETHIS), Uni Zurich (KSL) | High-value student demographic; English instruction |
| **Netherlands** | SIS (Osiris, Educator) | Highly digitised; English-friendly |
| **UK** | SITS:Vision (most UK universities share one vendor) | Single adapter = 130+ universities |
| **France** | APOGEE / Scolarix / ENT | Fragmented but large market |

European expansion is accelerated by two factors:
1. **Vendor concentration**: a large share of European universities use HISinOne, CAMPUSonline, or SITS:Vision — each adapter is an ecosystem, not a single university.
2. **GDPR as a feature**: EU data residency + privacy-by-design is a selling point vs. US competitors.

#### 9.2 Localisation

- Multi-language agent responses: German, English, French, Dutch (Bedrock Claude supports all natively)
- University-specific terminology per locale ("Sprechstunde" vs "office hours" vs "consultation")
- Regional mensa / canteen integrations (OpenMensa API already covers many German universities)
- Currency and payment localisation for premium tier

#### 9.3 Enterprise & Beyond Higher Education

Once the platform architecture (Phase 7) is mature, the same patterns apply beyond universities:

| Market | Analogue |
|---|---|
| **Vocational schools (Berufsschule)** | Same HISinOne infrastructure; smaller IT teams = higher willingness to pay for a hosted solution |
| **Corporate training / L&D** | Replace university adapters with LMS adapters (Cornerstone, SAP SuccessFactors) |
| **K-12 schools** | Simplified agent (no exams/grades complexity); Microsoft 365 Education already installed |

#### 9.4 AI Model Independence

As the LLM landscape evolves, maintain model portability:

```python
# Current (Makeathon)
BEDROCK_MODEL = "eu.anthropic.claude-sonnet-4-5-20251001-v1:0"

# Swap any time via config:
OPEN_MODEL    = "openai/gpt-5-mini"       # via LangChain ChatOpenAI
LOCAL_MODEL   = "ollama/llama3.3"         # on-premises option for privacy-first universities
GEMINI_MODEL  = "google/gemini-2.5-flash" # cost-optimised for free tier
```

- `deepagents` compiles to a standard `CompiledGraph` — model is a constructor argument, not baked in
- Benchmark each model quarterly on a THI-specific eval set (timetable parsing, grade formatting, sports registration accuracy)
- Offer universities a choice: cloud (Bedrock/OpenAI) or on-premises (Ollama + local GPU) for full data sovereignty

#### 9.5 Long-Term Vision

> **"Uni-Co — the operating system for university life."**

Not just an AI assistant — a platform that connects every service a student touches, acts on their behalf, learns their preferences, and proactively manages the administrative burden of higher education so they can focus on learning.

- Every university in Europe has a Uni-Co adapter
- Third-party tools from 100+ publishers in the marketplace
- Students graduate and the agent transitions: career mode (job search, LinkedIn, interview prep, salary negotiation) — using the same credential + preference graph built during university
- Alumni network: Uni-Co stays with the student for life

---

### Architecture: Full End-to-End View

```
┌─────────────────────────────────────────────────────────────────┐
│                    Student Interfaces                           │
│  Web (AG-UI)  │  PWA  │  WhatsApp  │  Telegram  │  Voice       │
└───────────────────────────┬─────────────────────────────────────┘
                            │ AG-UI Protocol
┌───────────────────────────▼─────────────────────────────────────┐
│               Uni-Co  (AWS Bedrock AgentCore)          │
│                                                                  │
│   ┌──────────────────────────────────────────────────────┐      │
│   │              Supervisor Agent (deepagents)           │      │
│   │         routes intent, plans multi-step tasks        │      │
│   └──┬──────────┬────────┬────────┬─────────┬────────────┘      │
│      │          │        │        │         │                    │
│  ┌───▼──┐  ┌───▼──┐ ┌───▼──┐ ┌──▼───┐ ┌───▼────┐              │
│  │ THI  │  │ M365 │ │Moodle│ │Neul- │ │  Web   │              │
│  │Agent │  │Agent │ │Agent │ │and   │ │ Agent  │              │
│  └───┬──┘  └───┬──┘ └───┬──┘ │Agent │ └───┬────┘              │
│      │         │        │    └──┬───┘     │                    │
│      │         │        │       │         │ MCP                │
│  hiplan   Graph API  moodle  GraphQL   YouTube/arXiv/          │
│  REST API  (MSAL)   WS token  (public)  Brave/Wikipedia        │
│                                                                  │
│   ┌──────────────────────────────────────────────────────┐      │
│   │         Human-in-the-loop interrupt layer            │      │
│   │   (required for: sendMail, calendar write,           │      │
│   │    sports register, print, any destructive action)   │      │
│   └──────────────────────────────────────────────────────┘      │
└─────────────────────────────────────────────────────────────────┘
                            │
┌───────────────────────────▼─────────────────────────────────────┐
│                  Data & Infrastructure Layer                    │
│  PostgreSQL  │  Redis  │  AWS Secrets Manager  │  CloudWatch    │
│  LangSmith traces  │  S3 (file storage)  │  Cognito (auth)      │
└─────────────────────────────────────────────────────────────────┘
```

---

### Phase Summary Table

| Phase | Milestone | Key Deliverable | Startup Stage |
|---|---|---|---|
| **Phase 0** | Setup | Skeleton agent live on AWS, AG-UI scaffold | Pre-hack |
| **Phase 1** | Read-only agent | All 11 THI endpoints + Graph + Neuland tools working | Hack week 1–2 |
| **Phase 2** | Makeathon MVP ★ | Write actions, multi-agent, live demo, public URL | Hack week 3 |
| **Phase 3** | Expansion & hardening | Library/print automation, persistence, notifications, voice | Post-hack: months 1–2 |
| **Phase 4** | Multi-university | University adapter abstraction, TUM/LMU ports, open-source MCP server | Months 2–4 |
| **Phase 5** | Production | GDPR compliance, PWA, university licensing, monitored SLA | Months 3–6 |
| **Phase 6** | Go-to-market | Beta users, AStA partnership, NPS > 40, community launch | Months 4–7 |
| **Phase 7** | Platform & ecosystem | Public API, tool marketplace, admin dashboard, SDK | Months 6–12 |
| **Phase 8** | Business model | GmbH/UG registered, EXIST funding, €100k ARR, seed round | Months 6–18 |
| **Phase 9** | International scale | 10+ universities, EU expansion, €5M ARR path, Series A | Year 2+ |

★ = Makeathon checkpoint

---

### LangGraph State (carries across all phases)

```python
class AgentState(TypedDict):
    # Auth
    thi_session: str | None           # THI REST session — conditional on Neuland API key
    thi_session_created: float        # epoch seconds; renew after 3h
    thi_username: str | None
    is_student: bool
    # graph_token REMOVED — Microsoft Graph is blocked by THI Conditional Access
    moodle_playwright_cookies: dict | None  # Moodle session cookies (Playwright SSO)
    # Conversation
    messages: list                    # conversation history
    working_memory: dict              # cross-tool scratch space
    # User profile (Phase 3+)
    user_preferences: dict            # diet, study style, notification prefs
    university: str                   # "THI" | "TUM" | "LMU" ...
```

Pattern notes:
- Each tool category lives in its own **sub-graph** with its own memory namespace, matching the pattern in the [Bedrock AgentCore LangGraph guide](https://dev.to/aws/building-production-ready-ai-agents-with-langgraph-and-amazon-bedrock-agentcore-4h5k).
- `InMemorySaver` for ephemeral runs (demo/local only — lost on restart); swap to `AsyncPostgresSaver` for any deployed multi-worker environment. `SqliteSaver` is acceptable for single-process Lambda but unreliable across cold starts.
- Write actions (`sendMail`, `register_for_sports`, `print_this`, any calendar write) sit behind an `interrupt_before` edge — both a safety win and a strong demo moment.

---

## 7. Risks & Mitigation

| Risk | Likelihood | Impact | Mitigation |
|---|---|---|---|
| THI API changes mid-hackathon | Low | High | Pin to Neuland's reverse-eng docs; Pydantic models fail loudly; fall back to cached responses |
| Moodle WS token | **Confirmed blocked** | Medium | **Mitigated** — Playwright SSO is now the primary approach (confirmed working) |
| Rate limiting on THI API | Low | Medium | Single-flight + 60 s TTL cache per endpoint per user |
| ~~Azure app registration~~ Microsoft Graph blocked | **Confirmed** | Medium | **Mitigated** — `smtplib` SMTP replaces all `sendMail` calls; Playwright SSO replaces MSAL for Moodle; calendar write replaced with HiTL |
| Credential leakage into LLM prompt | Low | **High** | Tools never serialise secrets; Bedrock prompt inspection in CI; redaction middleware |
| ToS ambiguity (THI API) | Low | Medium | Mirror Neuland's stance — student use, no data leaves the device/server; cite [Neuland FAQ](https://neuland.app/docs/app/faq) in pitch |
| OPAC / print Playwright flakiness | High | Low | Mark as "Future" scope; don't demo live |
| Bedrock cost overrun during testing | Low | Low | Costs covered by Reply-provided AWS credits; still use Claude Haiku in dev and Sonnet only for demo/production runs to preserve budget; monitor via LangSmith cost dashboard |
| Makeathon wifi can't reach `hiplan.thi.de` from Munich | Low | Medium | Pre-record an offline demo trace; ship a mock-server mode |
| Team member credentials = demo creds | Medium | High | Build a throwaway demo account; never use a real student login on stage |

**Legal / ethical stance to state explicitly in the pitch:** The agent runs locally with the *student's own* credentials, accessing only data the student is already entitled to. No scraping of other users, no aggregation, no retention beyond the session — mirroring the posture that allowed [Neuland Next](https://neuland.app/docs/app/faq) to operate with university acknowledgement since 2021.

---

## 8. Hackathon Pitch Angle

### Core narrative (30-second version)

> "Every campus agent demo you'll see today is built on TUMonline. We built ours for **THI Ingolstadt** — a second Bavarian university, with zero TUM reuse, in three weeks. If it works here, it works anywhere the student has a login."

### Three pillars to hammer

1. **Real integrations, real credentials.** Not a ChatGPT wrapper over a PDF of the course catalogue — live calls to Neuland GraphQL (no auth, confirmed working), Playwright for Moodle SSO, and `hiplan.thi.de` (conditional on Neuland API key). Every demo action is an actual authenticated call to a live university system.
2. **Portability as the feature.** The supervisor-plus-sub-graphs architecture means swapping `thi_tools` for `tum_tools` is one module away. Show the diff on stage.
3. **Agentic, not just conversational.** At least three demos where the agent *acts*: schedules a study block in Outlook around a Moodle deadline, drafts a sports-registration email, submits a print job with credit check. Each one is gated by a human-approval interrupt — a concrete safety story the Reply jury will recognise.

### Differentiators vs. Neuland Next

Neuland Next is the incumbent at THI but is a **viewer**. Highlight three things a viewer cannot do and an agent can:

- **Planning across sources** — "I have a midterm next Thursday at 10:00 in G204. Find me a free room nearby on Wednesday afternoon to revise, and block it in my Outlook."
- **Proactive alerts** — "A new job in your field was posted in Moodle and the application deadline is Friday. Draft my CV cover paragraph based on my transcript."
- **One-shot actions** — "Print this PDF double-sided if I have more than 2 € credit, otherwise tell me."

### Demo script outline (≤ 90 s)

1. `"What do I have today?"` → agent merges THI timetable, Outlook, Moodle deadlines.
2. `"Where can I study between my 12:00 and 14:00 lectures?"` → `thiapp/rooms` + campus map.
3. `"Sign me up for Thursday volleyball."` → Neuland GraphQL `universitySports` → `invitationLink` or `eMail` field → draft → **human approval** → `smtplib` SMTP send.
4. `"Print my thesis chapter."` → checks `pcounter`, warns 1.40 € left — **asks before sending**.
5. Show the LangGraph visualiser with the active state path highlighted.

### Tagline candidates

- **"Uni-Co — your university, on autopilot."**
- **"The first agent that actually logs in."**
- **"Uni-Co — because your university already has an API."**
- **"One agent. Every campus service. Zero copy-paste."**

---

## Appendix A — Primary Sources

- THI REST API reverse-engineered docs: [neuland-ingolstadt/neuland.app](https://github.com/neuland-ingolstadt/neuland.app)
- Neuland backend (GraphQL) source: [neuland-ingolstadt/neuland.app-backend](https://github.com/neuland-ingolstadt/neuland.app-backend)
- Neuland Next history + API posture: [Project history](https://neuland.app/en/about/history), [FAQ](https://neuland.app/docs/app/faq), [Architecture](https://neuland.app/en/docs/contribute/architecture)
- Neuland Next native client: [neuland.app-native](https://github.com/neuland-ingolstadt/neuland.app-native)
- Neuland organisation: [neuland-ingolstadt.de](https://neuland-ingolstadt.de)
- Microsoft Graph + Python tutorial: [Microsoft Learn](https://learn.microsoft.com/en-us/graph/tutorials/python)
- MSAL device code flow sample: [Azure-Samples/ms-identity-python-devicecodeflow](https://github.com/Azure-Samples/ms-identity-python-devicecodeflow)
- Device-code-flow walkthrough: [Xavier Medina's blog](https://xaviermedina.hashnode.dev/simplify-authentication-with-microsoft-identity-azure-ad-device-code-flow-for-python-apps)
- Moodle token flow: [Moodle.org forum](https://moodle.org/mod/forum/discuss.php?d=426282), [Stack Overflow](https://stackoverflow.com/questions/39290274/authenticate-with-moodle-from-a-mobile-app)
- LangGraph + Bedrock multi-agent: [AWS ML blog](https://aws.amazon.com/blogs/machine-learning/build-multi-agent-systems-with-langgraph-and-amazon-bedrock/), [Mistral on Bedrock walkthrough](https://aws.amazon.com/blogs/machine-learning/build-a-multi-agent-system-with-langgraph-and-mistral-on-aws/), [AgentCore + LangGraph](https://dev.to/aws/building-production-ready-ai-agents-with-langgraph-and-amazon-bedrock-agentcore-4h5k)
- Mensa via Home Assistant (validation): [Tanikai/ha-neuland-canteen](https://github.com/Tanikai/ha-neuland-canteen)
- Makeathon page: [makeathon.tum-ai.com](https://makeathon.tum-ai.com)

---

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

## Appendix C: Agent Framework & Tooling Resources

These resources were added based on the team's direct references and discovery. Each is assessed for relevance to the Uni-Co architecture (Python + LangGraph + AWS Bedrock).

---

### C.1 langchain-ai/deepagents

**Repo**: [https://github.com/langchain-ai/deepagents](https://github.com/langchain-ai/deepagents)  
**Stars**: ⭐ 21,102 | **Language**: Python | **License**: MIT  
**Docs**: [https://docs.langchain.com/oss/python/deepagents/overview](https://docs.langchain.com/oss/python/deepagents/overview)

#### What It Is

`deepagents` is described as the **"batteries-included agent harness"** for LangGraph. It wraps LangGraph's `StateGraph` into a higher-level `create_deep_agent()` factory that pre-wires:

- **Planning loop** — built-in `write_todos` tool for structured task decomposition
- **Filesystem tools** — read/write/list files out of the box
- **Shell access** — execute system commands from within the agent
- **Sub-agent spawning** — orchestrate multiple specialised agents with isolated context windows
- **Auto-summarisation** — long conversation compression to stay within token limits
- **MCP support** — connects to any MCP server via `langchain-mcp-adapters`

#### Install

```bash
pip install "deepagents>=0.5.3" langgraph-supervisor langchain-aws
```

#### Key API

```python
from deepagents import create_deep_agent

agent = create_deep_agent(
    model="anthropic.claude-sonnet-4-5",   # or any Bedrock model ID
    tools=[thi_api_tool, moodle_tool, mensa_tool],
    subagents=[research_subagent],
)
# agent is a compiled LangGraph graph — use .invoke() or .stream()
result = agent.invoke({"messages": [("human", "What exams do I have next week?")]})
```

#### Sub-agent Pattern (Supervisor + Researcher)

```python
# Background researcher runs in isolated context, reports back to supervisor
researcher = create_deep_agent(model=..., tools=[search_tool])
supervisor = create_deep_agent(model=..., subagents=[researcher])
```

This maps directly to the Uni-Co multi-agent design where a **router/supervisor** delegates to specialist agents (exam agent, mensa agent, library agent, etc.).

#### Relevance to Uni-Co

| Feature | Benefit |
|---|---|
| `write_todos` planner | Handles multi-step requests like "register for sports, add to calendar, email confirmation" |
| Sub-agent orchestration | Week 3 multi-agent refactor becomes a configuration change, not a rewrite |
| Auto-summarisation | Keeps long student sessions (exam period lookups) within Bedrock token limits |
| MCP support | Plug in Moodle MCP server or THI API MCP server without extra glue code |
| Drop-in LangGraph | No migration cost — it compiles to a standard `CompiledGraph` |

**Recommendation**: Use `deepagents` as the agent harness from Week 1. It eliminates ~200 lines of boilerplate (planning loop, context compression, sub-agent protocol) and aligns exactly with the recommended Python + LangGraph stack.

---

### C.2 vercel-labs/agent-browser

**Repo**: [https://github.com/vercel-labs/agent-browser](https://github.com/vercel-labs/agent-browser)  
**Stars**: ⭐ 29,603 | **Language**: Rust (CLI) | **License**: MIT  

#### What It Is

`agent-browser` is a **native Rust CLI** that provides browser automation purpose-built for AI agents. It wraps Chrome (Chromium) without requiring Playwright, Puppeteer, or Node.js — the daemon is a single fast binary.

#### Install

```bash
npm install -g agent-browser
agent-browser doctor   # verify install
```

#### Key Commands

| Command | Description |
|---|---|
| `open <url>` | Navigate to URL |
| `snapshot` | Return accessibility tree with element refs (`@e1`, `@e2`, …) |
| `click @e2` | Click element by ref |
| `fill @e3 "text"` | Fill input by ref |
| `screenshot` | Capture current page |
| `skills` | Return agent instructions for the current page |
| `doctor` | Diagnose install / browser setup |

#### Session Persistence

- **Chrome profile reuse** — persists cookies/sessions across runs
- `--session-name <name>` — named session isolation per user/service
- State files — serialise and restore full browser state
- MCP-compatible — exposes commands as MCP tools

#### Relevance to Uni-Co

| THI Service | Why agent-browser Helps |
|---|---|
| **Moodle** (SSO-gated) | Log in via SAML SSO once, persist Chrome profile, automate course pages |
| **OPAC Library** (sisis.rz.fh-ingolstadt.de) | No public API — browser automation is the only route |
| **print.thi.de** | Web portal only; agent-browser handles file upload + job submission |
| **THI Portal / Campus IT** | Any portal page not covered by the REST API |

`agent-browser` can **replace Playwright** entirely for SSO-gated services, with lower overhead and a simpler agent-facing interface (accessibility tree refs instead of CSS selectors).

**Integration pattern with LangGraph**:

```python
import subprocess, json

def browser_tool(command: str) -> str:
    result = subprocess.run(
        ["agent-browser", *command.split()],
        capture_output=True, text=True
    )
    return result.stdout

# Expose as a LangGraph tool
from langchain_core.tools import tool

@tool
def browser(command: str) -> str:
    """Execute an agent-browser command and return the result."""
    return browser_tool(command)
```

**Recommendation**: Add `agent-browser` as the browser automation layer for all SSO-gated THI services (Moodle, OPAC, print.thi.de). It is faster and more reliable than Playwright for agent use cases and requires no extra Python dependencies.

---

### C.3 ag-ui-protocol/ag-ui

**Repo**: [https://github.com/ag-ui-protocol/ag-ui](https://github.com/ag-ui-protocol/ag-ui)  
**Stars**: ⭐ 13,059 | **Language**: Python / TypeScript | **License**: MIT  
**Quick start**: `npx create-ag-ui-app@latest` (use `--langgraph-py` flag for a pre-wired LangGraph + FastAPI backend)

#### What It Is

**AG-UI** (Agent-User Interaction Protocol) standardises how AI agents connect to frontend UIs. It defines ~16 event types covering:

- Streaming token output
- Bi-directional state synchronisation (agent state ↔ frontend state)
- Generative UI (agent pushes UI components to the frontend)
- Human-in-the-loop interrupts (agent pauses, waits for user confirmation)
- Tool call visibility (show user what tools the agent is calling in real time)

#### Protocol Stack Position

```
┌─────────────────────────────────────┐
│         Frontend (React / Next.js)  │
├─────────────────────────────────────┤
│  AG-UI  ← agent ↔ frontend comms   │  ← THIS
├─────────────────────────────────────┤
│  Uni-Co Agent (LangGraph)  │
├──────────────┬──────────────────────┤
│  MCP         │  A2A                 │
│  (tools)     │  (agent-agent)       │
└──────────────┴──────────────────────┘
```

#### Native Integrations

| Framework | Status |
|---|---|
| **LangGraph** | Official 1st-party integration |
| **AWS Bedrock AgentCore** | Officially supported ([AWS docs](https://docs.aws.amazon.com/bedrock-agentcore/latest/devguide/runtime-agui.html)) |
| CrewAI | Supported |
| Google ADK | Supported |
| AWS Strands | Supported |
| Pydantic AI | Supported |
| LlamaIndex | Supported |

#### LangGraph Integration Example

```python
from ag_ui.langgraph import AGUIAdapter
from fastapi import FastAPI

app = FastAPI()
adapter = AGUIAdapter(agent=uni_co_graph)

@app.post("/agent")
async def agent_endpoint(request: Request):
    return await adapter.handle(request)
```

The frontend then uses the AG-UI React SDK:

```tsx
import { useAgent } from "@ag-ui/react";

const { messages, state, sendMessage } = useAgent({
  endpoint: "/agent",
});
```

#### Relevance to Uni-Co

| Feature | Benefit |
|---|---|
| Streaming output | Students see responses token-by-token — feels fast |
| State sync | Agent's current task ("checking mensa menu…") shown live in UI |
| Human-in-the-loop | "Confirm sending this email to Professor X?" pause-and-confirm pattern |
| Generative UI | Agent can push timetable cards, exam lists, mensa menus as structured UI components |
| AWS Bedrock AgentCore support | Aligns with the makeathon's AWS infrastructure requirement |

**Recommendation**: Use AG-UI as the frontend protocol layer for the Makeathon demo. The `npx create-ag-ui-app@latest --langgraph-py` scaffold gives a working UI in minutes with a pre-wired LangGraph FastAPI backend. The LangGraph 1st-party integration means zero custom glue code. Human-in-the-loop support is a strong demo moment for judges evaluating UI/UX (25% of score).

---

### C.4 Discovered: langchain-ai/langchain-mcp-adapters

**Repo**: [https://github.com/langchain-ai/langchain-mcp-adapters](https://github.com/langchain-ai/langchain-mcp-adapters)  
**Stars**: ⭐ 3,488 | **Language**: Python | **License**: MIT  
**MCP Server for LangChain Docs**: [https://docs.langchain.com/mcp](https://docs.langchain.com/mcp)

#### What It Is

The official LangChain adapter to connect any **MCP (Model Context Protocol) server** to LangChain tools and LangGraph agents. This means any service that exposes an MCP server (Moodle, file systems, databases, external APIs) can be plugged directly into the LangGraph tool list with two lines of code.

```python
from langchain_mcp_adapters import MCPClient

client = MCPClient("http://localhost:3001")  # any MCP server
tools = await client.get_tools()             # returns LangChain tool list
agent = create_deep_agent(model=..., tools=tools)
```

Note: This is already referenced in the DataReply/makeathon repository README — confirming it is part of the official Makeathon toolset.

#### Relevance

If the team wraps THI API calls or Moodle calls in a lightweight MCP server, all agents (including sub-agents in `deepagents`) automatically get access to those tools with zero additional integration code.

---

### C.5 Discovered: awslabs/fullstack-solution-template-for-agentcore

**Repo**: [https://github.com/awslabs/fullstack-solution-template-for-agentcore](https://github.com/awslabs/fullstack-solution-template-for-agentcore)  
**Stars**: ⭐ 465 | **Language**: Python / TypeScript | **License**: Apache-2.0

#### What It Is

An AWS Labs **production-ready fullstack template** for deploying AI agents on **AWS Bedrock AgentCore**. It is AG-UI compatible and provides:

- Backend: FastAPI + LangGraph + AWS Bedrock wired up with AgentCore
- Frontend: Next.js + AG-UI React SDK
- Infrastructure: CDK (or Terraform) for one-command AWS deployment
- Authentication: Cognito integration
- Monitoring: CloudWatch + X-Ray tracing

#### Relevance to Uni-Co

This template is the **fastest path to a production demo** on the Makeathon's AWS infrastructure:

1. Clone template → replace the example agent with `uni_co_graph`
2. Add THI API tools, Moodle tools, Graph API tools
3. `cdk deploy` → live demo URL on AWS

For a 3-week timeline with a functional demo as the goal, this eliminates the need to wire up FastAPI, AG-UI, Bedrock, CDK, and Cognito from scratch (saves approximately 3–5 days of infrastructure work).

**Recommended integration path**:

```
awslabs/fullstack-solution-template-for-agentcore
  └── backend/agent.py → replace with uni_co_graph (deepagents)
  └── backend/tools/  → add thi_api_tools.py, moodle_tools.py, graph_tools.py
  └── frontend/       → keep AG-UI scaffold, customise for THI branding
```

---

### C.6 Resource Summary Table

| Resource | Stars | Role in Project | Priority |
|---|---|---|---|
| [langchain-ai/deepagents](https://github.com/langchain-ai/deepagents) | ⭐ 21K | Agent harness — replaces manual LangGraph boilerplate | **High** — use from Day 1 |
| [vercel-labs/agent-browser](https://github.com/vercel-labs/agent-browser) | ⭐ 29K | Browser automation — Moodle SSO, OPAC, print.thi.de | **High** — needed for SSO services |
| [ag-ui-protocol/ag-ui](https://github.com/ag-ui-protocol/ag-ui) | ⭐ 13K | Frontend protocol — streaming UI, human-in-the-loop | **High** — demo UI layer |
| [langchain-ai/langchain-mcp-adapters](https://github.com/langchain-ai/langchain-mcp-adapters) | ⭐ 3.5K | MCP bridge — plug any MCP server into LangGraph tools | **Medium** — useful if MCP servers exist |
| [awslabs/fullstack-solution-template-for-agentcore](https://github.com/awslabs/fullstack-solution-template-for-agentcore) | ⭐ 465 | AWS fullstack template — fastest path to live demo | **High** — saves 3–5 days of infra work |
| [langchain-ai/langgraph](https://github.com/langchain-ai/langgraph) | ⭐ 29K | Core agent framework (already in stack) | **Core dependency** |

---

*Appendix C last updated: April 2026*

---

## Appendix E: Playwright on AWS Lambda and ECS Fargate

> Replaces all references to `playwright-aws-lambda` layer throughout this document.
> Verified against official Playwright docs and community sources (April 2026).

---

### E.1 Lambda — Container Image (Correct Approach)

The `playwright-aws-lambda` layer is **unmaintained**. Use a **container image** as a Lambda `DockerImageFunction`.

#### Dockerfile

```dockerfile
# Official Microsoft Playwright Python image — includes Chromium + all OS deps.
# Latest tag: https://playwright.dev/python/docs/docker
FROM mcr.microsoft.com/playwright/python:v1.50.0-noble

WORKDIR /app

# AWS Lambda Runtime Interface Client (required when not using an AWS base image)
RUN pip install awslambdaric

COPY requirements.txt .
RUN pip install -r requirements.txt

# Chromium is pre-installed in the base image; this ensures deps are current
RUN playwright install --with-deps chromium

COPY . .

ENTRYPOINT ["/usr/local/bin/python", "-m", "awslambdaric"]
CMD ["lambda_function.handler"]
```

#### Lambda handler (Python async)

```python
# lambda_function.py
import asyncio
from playwright.async_api import async_playwright

async def run(event):
    async with async_playwright() as p:
        browser = await p.chromium.launch(
            headless=True,
            args=[
                "--disable-gpu",
                "--single-process",      # REQUIRED for Lambda
                "--no-zygote",
                "--no-sandbox",
                "--disable-dev-shm-usage",
                "--disable-setuid-sandbox",
            ],
        )
        page  = await browser.new_page()
        await page.goto(event.get("url", "https://example.com"))
        title = await page.title()
        await browser.close()
        return {"title": title}

def handler(event, context):
    return asyncio.get_event_loop().run_until_complete(run(event))
```

#### CDK deployment

```python
from aws_cdk import aws_lambda as lambda_, Duration

fn = lambda_.DockerImageFunction(
    self, "PlaywrightLambda",
    code=lambda_.DockerImageCode.from_image_asset("./app"),
    memory_size=2048,                           # Chromium needs ≥ 1 GB; 2 GB recommended
    timeout=Duration.seconds(300),
    architecture=lambda_.Architecture.X86_64,   # ARM not yet supported by Playwright
)
```

---

### E.2 ECS Fargate

For the Uni-Co agent backend (streaming, no 15-min Lambda timeout), use Fargate.

#### Dockerfile (no RIC needed)

```dockerfile
FROM mcr.microsoft.com/playwright/python:v1.50.0-noble

WORKDIR /app
COPY requirements.txt .
RUN pip install -r requirements.txt
RUN playwright install --with-deps chromium
COPY . .

CMD ["uvicorn", "main:app", "--host", "0.0.0.0", "--port", "8080"]
```

- `headless=True` is mandatory — Fargate has no display server
- Recommended sizing: **2 vCPU / 4 GB** minimum; **2 vCPU / 8 GB** for heavy Moodle automation

---

### E.3 Known Lambda Cold-Start Issues and Fixes

| Issue | Fix |
|---|---|
| `Target page/context/browser has been closed` | Pass `args=["--single-process", "--no-zygote", "--disable-gpu", "--no-sandbox"]` to `chromium.launch()` directly — do not rely on LangChain's `create_async_playwright_browser` as it does not forward args |
| Cold start 8–15 s | Allocate ≥ 2048 MB RAM (more RAM = more CPU = faster binary load); use a scheduled ping Lambda to keep warm |
| `[Errno 13] Permission denied` on temp files | Set `userDataDir="/tmp/playwright-<uuid>"` in `chromium.launch_persistent_context()` |
| Session lost on cold start | Serialise Playwright storage state to S3; restore via `browser.new_context(storage_state=state)` |

---

### E.4 Playwright async pattern inside LangGraph tools

```python
from playwright.async_api import async_playwright
from langchain_core.tools import tool

@tool
async def moodle_get_courses(username: str, password: str) -> list[dict]:
    async with async_playwright() as p:
        browser = await p.chromium.launch(
            headless=True,
            args=["--disable-gpu", "--single-process", "--no-zygote", "--no-sandbox"],
        )
        page = await browser.new_page()
        await page.goto("https://moodle.thi.de/my/")
        # ... SSO login and extraction ...
        await browser.close()
        return courses
```

> Use `async_playwright` — not the synchronous `sync_playwright` — inside async LangGraph tool functions.

*Appendix E last updated: April 2026*

---

## Appendix D: Off-Campus MCP Servers for Student Life

Beyond THI-specific integrations, students already use a wide range of third-party services daily. All of the following have **working, installable MCP servers** — meaning the Uni-Co can connect to them via `langchain-mcp-adapters` with zero custom API code. This dramatically expands the agent's usefulness beyond campus systems.

> **How to use**: Each server listed below can be wired into the LangGraph agent with:
> ```python
> from langchain_mcp_adapters import MCPClient
> client = MCPClient("<server-url-or-command>")
> tools = await client.get_tools()
> ```
> Then add `tools` to `create_deep_agent(tools=[...])` from Appendix C.1.

---

### D.1 Microsoft 365 — Official Work IQ MCP Suite

> **Directly relevant**: THI uses Microsoft 365 for all student accounts (`@thi.de`). These are enterprise-grade, Microsoft-published MCP servers.

| Server | Source | Tools |
|---|---|---|
| **Outlook Mail** | [Microsoft Learn](https://learn.microsoft.com/en-us/microsoft-agent-365/tooling-servers-overview) | Read, search, send, draft emails |
| **Outlook Calendar** | Microsoft Agent 365 | Create/read/update events, check availability |
| **Microsoft Teams** | [Microsoft Learn](https://learn.microsoft.com/en-us/microsoft-agent-365/mcp-server-reference/teams) | Read/send messages, manage channels, chats |
| **OneDrive** | [Microsoft Learn](https://learn.microsoft.com/en-us/microsoft-agent-365/mcp-server-reference/onedrive) | Manage files and folders (≤5MB ops) |
| **SharePoint** | [Microsoft Learn](https://learn.microsoft.com/en-us/microsoft-agent-365/mcp-server-reference/odspremoteserver) | Access SharePoint content (note: deprecated from March 2026; use OneDrive server instead) |

> ⚠️ **Microsoft Graph / M365 MCP servers are blocked for THI `@thi.de` accounts** by Conditional Access (confirmed April 2026). These servers are listed here for completeness and for use with non-THI tenants or a future official integration. Do not include them in the Makeathon MVP.

**Auth (when available)**: All use the same MSAL device code flow described in Section 4.3 (currently blocked for `@thi.de`). Each server requires the student's `@thi.de` M365 credentials.

**Student use cases**: "Summarise my unread emails", "What's on my calendar this week?", "Send a Teams message to my project group", "Upload my assignment to OneDrive"

---

### D.2 Google Services

| Server | Repo / Source | Stars | What It Does |
|---|---|---|---|
| **Google Calendar** | [deciduus/calendar-mcp](https://github.com/deciduus/calendar-mcp) | — | List/create/update/delete events, quick-add from text, attendee management. Full OAuth 2.0. |
| **Gmail** | [PaulFidika/gmail-mcp-server](https://mcpservers.org/servers/PaulFidika/gmail-mcp-server) | — | Search threads, read emails, understand writing style, create drafts. IMAP/SMTP alternative also available via Docker. |
| **Google Maps** | [Anthropic reference](https://pulsemcp.com/servers/modelcontextprotocol-google-maps) | — | Geocoding, place search, directions. Official reference server. Remote HTTP — no local install. |
| **Google Drive** | [modelcontextprotocol/servers](https://github.com/modelcontextprotocol/servers) | — | File access and search in Google Drive. Official archived reference server. |

**Note for THI team**: Students who use Google Calendar or Gmail personally can connect these alongside the Microsoft 365 servers. The agent can then reason across both calendars ("Am I free Thursday? Check both M365 and Google Calendar").

---

### D.3 Productivity & Notes

| Server | Provider | Stars | What It Does |
|---|---|---|---|
| **Notion** | [Official — notion.com](https://www.pulsemcp.com/servers/notion) | ⭐ 62.6k weekly visitors | Search, query databases, create/update pages and comments. **Hosted remote MCP, OAuth — no install**. `https://mcp.notion.com` |
| **Obsidian** | Community | — | Read/write Obsidian vault notes. Useful for students who keep personal knowledge bases. |
| **Office Word** | [gongrzhe](https://pulsemcp.com) | ⭐ 160k weekly visitors | Create and edit Word documents, formatting, tables, track changes. |
| **Office PowerPoint** | [gongrzhe](https://pulsemcp.com) | ⭐ 58k weekly visitors | Create and manipulate PPTX slides — useful for assignment submissions. |
| **Excel** | [Haris Musa](https://pulsemcp.com) | ⭐ 263k weekly visitors | Full Excel workbook operations without needing Excel installed. |

**Student use case**: "Create a summary of this lecture in my Notion database", "Generate a Word document from my notes", "Make a 5-slide PowerPoint on this topic"

---

### D.4 Search & Research

| Server | Provider | Stars | What It Does |
|---|---|---|---|
| **Brave Search** | [Official — brave.com](https://brave.com/search/api/guides/use-with-claude-desktop-with-mcp/) | — | Web search, local business, images, video, news. Free tier available. `@modelcontextprotocol/server-brave-search` |
| **Tavily Search** | [Official](https://www.pulsemcp.com/servers/tavily-search) | ⭐ 50.8k weekly visitors | Real-time web search + content extraction. Designed for research workflows. |
| **Fetch (Web)** | [Anthropic reference](https://github.com/modelcontextprotocol/servers) | ⭐ 189k weekly visitors | Retrieve any URL and convert to clean markdown. Handles dynamic pages. |
| **arXiv** | [mcpmarket.com/server/arxiv-1](https://mcpmarket.com/server/arxiv-1) | — | Search arXiv research papers, filter by topic, download PDFs, structured paper analysis. |
| **Wikipedia** | [Rudra-ravi/wikipedia-mcp](https://github.com/Rudra-ravi/wikipedia-mcp) | — | Search Wikipedia, get page summaries or full text, section-level retrieval. Multi-language support (including German). |
| **Context7** | [Upstash](https://www.pulsemcp.com) | ⭐ 890k weekly visitors | Up-to-date library/framework documentation. Useful when coding assignments. |

**Student use cases**: "Search for papers on transformer architectures", "Find the Wikipedia article on Fourier analysis", "Search the web for current internship opportunities in Munich"

---

### D.5 Communication

| Server | Source | What It Does |
|---|---|---|
| **WhatsApp** | [Community (cloud-hosted)](https://www.reddit.com/r/AI_Agents/comments/1jqroz2/) | Send/receive messages, access contacts and chat history. Personal WhatsApp accounts. |
| **Discord** | [Docker Hub official MCP](https://hub.docker.com/mcp/server/mcp-discord/tools) | Read/send messages, manage channels, server info. Requires bot token. |
| **Slack** | [Anthropic reference](https://github.com/modelcontextprotocol/servers) | Channel management and messaging. Now maintained by Zencoder. |
| **Microsoft Teams** | See D.1 | (covered above under Microsoft 365) |

**Student use case**: "Send a WhatsApp message to my study group that the meeting is moved to 4pm", "Post a reminder in our Discord server"

**Note on WhatsApp**: The MCP server works with personal WhatsApp accounts but requires initial device linking. For a Makeathon demo, Discord or Teams is simpler to authorise on-the-fly.

---

### D.6 Media & Learning

| Server | Source | What It Does |
|---|---|---|
| **YouTube Transcript** | [kimtaeyoon83/mcp-server-youtube-transcript](https://www.augmentcode.com/mcp/mcp-server-youtube-transcript) | Extracts and returns transcripts/captions from any YouTube video. Can use unofficial extractor (no API key) or Google API. |
| **Spotify** | [marcelmarais/spotify-mcp-server](https://github.com/marcelmarais/spotify-mcp-server) | Control playback, manage playlists, search tracks. OAuth flow. |

**Student use case**: "Summarise this lecture recording on YouTube", "What are the key points from this tutorial video?"

The YouTube transcript server is particularly compelling for the Makeathon demo: a student pastes a lecture URL and the agent returns a structured study summary — a genuinely useful workflow that judges can immediately relate to.

---

### D.7 Automation & Integrations ("connect everything")

| Server | Provider | What It Does |
|---|---|---|
| **Zapier** | [Official](https://www.pulsemcp.com) | MCP server that connects to 8,000+ apps via Zapier. One server = access to Instagram, TikTok, LinkedIn, PayPal, and thousands more. |
| **n8n** | [Community](https://www.pulsemcp.com) | Open-source workflow automation with 525+ nodes. Self-hostable alternative to Zapier. |

For the Uni-Co, Zapier/n8n can act as an escape hatch: if a THI service has no API and is too complex to automate with `agent-browser`, a Zapier workflow can bridge it.

---

### D.8 MCP Directories (for discovering more)

The MCP ecosystem now has 12,000+ servers. Key directories for ongoing discovery:

| Directory | URL | Notes |
|---|---|---|
| **PulseMCP** | [pulsemcp.com/servers](https://www.pulsemcp.com/servers) | 12,786+ servers, daily updated, weekly visitor stats |
| **Smithery** | [smithery.ai](https://smithery.ai) | Registry with install guides |
| **MCP.Directory** | [mcp.directory](https://mcp.directory/servers) | Searchable, community-contributed |
| **Docker Hub MCP** | [hub.docker.com/mcp](https://hub.docker.com/mcp) | Official Docker-published servers (Gmail, Discord, etc.) |
| **Awesome MCP Servers** | [github.com/punkpeye/awesome-mcp-servers](https://github.com/punkpeye/awesome-mcp-servers) | Curated GitHub list |

---

### D.9 Priority Matrix for Uni-Co

| MCP Server | Effort to Connect | Student Impact | Makeathon Demo Value | Recommendation |
|---|---|---|---|---|
| **Outlook Mail/Calendar** (M365) | Low — reuses MSAL from Section 5 | Very High | High | ✅ Week 1 |
| **Microsoft Teams** | Low — same MSAL | High | High | ✅ Week 1 |
| **Notion** | Very Low — hosted OAuth, no install | High | Medium | ✅ Week 1 |
| **YouTube Transcript** | Very Low — no API key needed | Very High | Very High (demo wow-factor) | ✅ Week 1 |
| **Brave / Tavily Search** | Very Low — API key only | High | Medium | ✅ Week 1 |
| **Wikipedia** | Very Low — no auth | Medium | Low | ✅ Week 1 |
| **arXiv** | Very Low — no auth | High (for CS/engineering students) | High | ✅ Week 2 |
| **Google Calendar / Gmail** | Low — Google OAuth | Medium (if students use Google) | Low | ⚡ Optional |
| **OneDrive** | Low — reuses MSAL | Medium | Low | ⚡ Optional |
| **Discord / Slack** | Low — bot token | Medium | Medium | ⚡ Optional |
| **Office Word / PowerPoint** | Very Low — pip install | High (assignments) | High | ✅ Week 2 |
| **WhatsApp** | Medium — device linking | Very High | Medium | ⏳ Week 3 if time |
| **Spotify** | Low — OAuth | Low | Medium (fun demo) | ⏳ Week 3 if time |
| **Zapier** | Low — API key | Wildcard | High ("connects anything") | ⚡ Optional |

---

*Appendix D last updated: April 2026*
