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
