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
