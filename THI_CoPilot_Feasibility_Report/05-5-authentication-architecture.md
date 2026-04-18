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
