"""
THI REST API (hiplan.thi.de) skeleton client.

**Status: BLOCKED.** Every call returns ``status: -119`` until Neuland
Ingolstadt e.V. shares the private ``X-API-KEY`` header value (see
THI_CoPilot_Feasibility_Report.md §4.1). This module is shipped in Phase 1
so the tool surface is ready to activate immediately once the key lands:
flip ``enabled`` on in :func:`thi_tools`, add ``THI_API_KEY`` to ``.env``,
and register ``THI_TOOLS`` in :mod:`agent.tools`.

Layout intentionally mirrors the endpoint cheat-sheet in the report
(~line 123): one async function per service. Pydantic models are omitted
for now; add them per-endpoint when wiring a tool so the agent fails
loudly on schema drift.
"""

from __future__ import annotations

import os
import time
from typing import Any

import httpx
from langchain_core.tools import tool

THI_BASE_URL = "https://hiplan.thi.de/webservice/zits_s_40_test/index.php"
THI_USER_AGENT = "neuland.app-native/2.0.0 (+https://neuland.app)"
THI_SESSION_TTL_SECONDS = 3 * 60 * 60  # 3 hours, per Neuland's reverse-eng docs

# Lazy singleton — filled on first login, refreshed on any -119 response.
_SESSION_CACHE: dict[str, Any] = {
    "token": None,
    "created": 0.0,
    "username": None,
}


class THIAPIError(RuntimeError):
    """Raised when the THI REST API rejects a request."""


class THIAPIDisabled(THIAPIError):
    """Raised when ``THI_API_KEY`` is missing (Neuland key not yet shared)."""


def _headers() -> dict[str, str]:
    api_key = (os.environ.get("THI_API_KEY") or "").strip()
    if not api_key:
        raise THIAPIDisabled(
            "THI REST API is disabled: THI_API_KEY not set. Contact "
            "Neuland Ingolstadt e.V. (Discord / GitHub) to request the "
            "X-API-KEY for the hackathon; see report §4.1."
        )
    return {
        "Content-Type": "application/x-www-form-urlencoded",
        "User-Agent": THI_USER_AGENT,
        "X-API-KEY": api_key,
    }


async def _post(data: dict[str, str]) -> dict[str, Any]:
    async with httpx.AsyncClient(timeout=20.0) as client:
        response = await client.post(THI_BASE_URL, data=data, headers=_headers())
    response.raise_for_status()
    payload = response.json()
    status = payload.get("status")
    if status != 0:
        raise THIAPIError(f"THI API status={status}: {payload}")
    return payload


async def thi_login(username: str, password: str) -> str:
    """Open a new THI session and cache the token.

    Returns the raw session token (short, single-use per session). Callers
    normally use :func:`_session` instead.
    """
    payload = await _post(
        {
            "service": "session",
            "method": "open",
            "format": "json",
            "username": username,
            "passwd": password,
        }
    )
    token = (payload.get("data") or [None])[0]
    if not token:
        raise THIAPIError(f"THI login returned no session token: {payload}")
    _SESSION_CACHE.update({"token": token, "created": time.time(), "username": username})
    return token


async def _session(username: str, password: str) -> str:
    """Return a valid cached session token, re-logging-in if expired."""
    token = _SESSION_CACHE.get("token")
    created = float(_SESSION_CACHE.get("created") or 0)
    stale = token is None or (time.time() - created) > THI_SESSION_TTL_SECONDS
    if stale or _SESSION_CACHE.get("username") != username:
        token = await thi_login(username, password)
    assert isinstance(token, str)
    return token


async def thi_call(session: str, service: str, **params: str) -> dict[str, Any]:
    """Call any `thiapp/*` service with an active session token."""
    data: dict[str, str] = {
        "service": service,
        "format": "json",
        "session": session,
        **params,
    }
    return await _post(data)


async def thi_logout(session: str) -> None:
    """Close a THI session (best-effort; ignores transport errors)."""
    try:
        await _post({"service": "session", "method": "close", "session": session})
    except (httpx.HTTPError, THIAPIError):
        pass
    finally:
        if _SESSION_CACHE.get("token") == session:
            _SESSION_CACHE.update({"token": None, "created": 0.0, "username": None})


# ---------------------------------------------------------------------------
# Tool skeletons — each one is ready to be registered once the key arrives.
# They are NOT added to DEFAULT_TOOLS yet because calling them today always
# errors with `status: -119`.
# ---------------------------------------------------------------------------

async def _call_for_user(service: str, **params: str) -> dict[str, Any]:
    """Shared helper: read creds from env, ensure session, call service."""
    from .credentials import thi_credentials  # deferred to avoid cycle

    username, password = thi_credentials()
    token = await _session(username, password)
    return await thi_call(token, service, **params)


@tool
async def get_personal_data() -> dict[str, Any]:
    """Return THI `thiapp/persdata` (name, student ID, print credit).

    BLOCKED: requires `THI_API_KEY` from Neuland.
    """
    return await _call_for_user("thiapp/persdata")


@tool
async def get_timetable(details: str = "1") -> dict[str, Any]:
    """Return the personal weekly timetable (`thiapp/stpl`)."""
    return await _call_for_user("thiapp/stpl", details=details)


@tool
async def get_exams() -> dict[str, Any]:
    """Return upcoming exams (`thiapp/exams`)."""
    return await _call_for_user("thiapp/exams")


@tool
async def get_grades() -> dict[str, Any]:
    """Return the full transcript (`thiapp/grades`)."""
    return await _call_for_user("thiapp/grades")


@tool
async def get_room_availability(date: str) -> dict[str, Any]:
    """Return free rooms by building/time (`thiapp/rooms`)."""
    return await _call_for_user("thiapp/rooms", date=date)


@tool
async def get_parking_info() -> dict[str, Any]:
    """Return live parking occupancy (`thiapp/parking`)."""
    return await _call_for_user("thiapp/parking")


@tool
async def get_thi_news() -> dict[str, Any]:
    """Return THI university news (`thiapp/thiwebinfo`)."""
    return await _call_for_user("thiapp/thiwebinfo")


@tool
async def get_jobs() -> dict[str, Any]:
    """Return career-board postings (`thiapp/jobs`)."""
    return await _call_for_user("thiapp/jobs")


@tool
async def get_my_lecturers() -> dict[str, Any]:
    """Return the student's lecturers with office hours (`thiapp/stpllecturers`)."""
    return await _call_for_user("thiapp/stpllecturers")


@tool
async def get_lecturer_directory(start: str = "A", end: str = "Z") -> dict[str, Any]:
    """Return the A–Z lecturer directory (`thiapp/lecturers`)."""
    return await _call_for_user("thiapp/lecturers", start=start, end=end)


# Kept out of the default registry until the key is available.
THI_TOOLS = [
    get_personal_data,
    get_timetable,
    get_exams,
    get_grades,
    get_room_availability,
    get_parking_info,
    get_thi_news,
    get_jobs,
    get_my_lecturers,
    get_lecturer_directory,
]
