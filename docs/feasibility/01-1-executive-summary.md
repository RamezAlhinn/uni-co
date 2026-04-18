## 1. Executive Summary

Building a THI-native Uni-Co is **highly feasible** — a Makeathon-ready MVP lands at Phase 2, with a clear path to a production multi-university platform beyond. It also carries a strong strategic advantage at a TUM-centric hackathon. The [Neuland GraphQL API](https://api.neuland.app/graphql) (confirmed working — events, sports, mensa, announcements) is the immediate data spine of the hackathon agent — no auth required. The THI REST API (`hiplan.thi.de`) — reverse engineered and maintained by the [Neuland Ingolstadt e.V.](https://neuland-ingolstadt.de) student club — requires a private `X-API-KEY` currently held by Neuland; all 11 personal-data endpoints (timetable, grades, exams, rooms, mensa, parking, news, jobs, lecturers) are **conditional on Neuland sharing the key**. Microsoft Graph (M365) is **blocked** for the hackathon by THI Conditional Access policies. THI Moodle requires Microsoft SSO browser automation — the WS token endpoint returns `invalidlogin`. The Makeathon MVP is therefore built on **Neuland GraphQL + Playwright (Moodle via SSO) + web tools**, with the THI REST layer activating as a bonus if Neuland shares the key in time.

**Verdict: GO.** The THI-native angle is both technically sound and a defensible differentiator against the inevitable flood of TUM-focused submissions.

---
