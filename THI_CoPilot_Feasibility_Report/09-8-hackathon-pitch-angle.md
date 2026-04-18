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
