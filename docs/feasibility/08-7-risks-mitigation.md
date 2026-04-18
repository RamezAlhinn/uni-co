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
