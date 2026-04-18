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
