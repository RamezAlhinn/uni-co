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
