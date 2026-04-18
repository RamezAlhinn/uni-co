"""
Moodle tools — thin LangChain wrappers around the existing Playwright SSO
scraper in [browser/moodle_browser.py](browser/moodle_browser.py).

Three read-only tools:

    get_moodle_courses()               → dashboard course list
    get_moodle_upcoming_deadlines()    → calendar upcoming view
    get_moodle_course_content(url)     → single-course sections/activities

Credentials come from the process environment via
[agent/credentials.py](agent/credentials.py); nothing is passed through the
LLM. Playwright's storage_state cache (``~/.uni-co/moodle_state.json``)
makes repeat calls fast — the SSO flow only runs on a cold cache.

First-time setup: ``playwright install chromium``.
"""

from __future__ import annotations

from typing import Any

from langchain_core.tools import tool

from agent.browser import (
    moodle_get_course_content,
    moodle_get_courses,
    moodle_get_upcoming_deadlines,
)

from .credentials import CredentialError, moodle_headless, thi_credentials


async def _safe_call(coro_factory, *, label: str) -> list[dict[str, Any]] | dict[str, str]:
    """Run a Moodle Playwright call, surfacing common failure modes as data."""
    try:
        username, password = thi_credentials()
    except CredentialError as exc:
        return {"error": str(exc), "source": label}

    try:
        return await coro_factory(username, password, headless=moodle_headless())
    except Exception as exc:  # noqa: BLE001 — surface any Playwright/SSO error
        return {
            "error": f"{type(exc).__name__}: {exc}",
            "source": label,
            "hint": (
                "Run `playwright install chromium` if this is the first call, "
                "or delete ~/.uni-co/moodle_state.json to force a fresh SSO "
                "login."
            ),
        }


@tool
async def get_moodle_courses() -> Any:
    """Return the student's enrolled courses from the Moodle dashboard.

    Each item: ``{"name": str, "url": str}``. On failure returns an
    ``{"error": ..., "source": "moodle.courses"}`` dict so the agent can
    decide how to respond instead of crashing.
    """
    return await _safe_call(
        lambda u, p, *, headless: moodle_get_courses(u, p, headless=headless),
        label="moodle.courses",
    )


@tool
async def get_moodle_upcoming_deadlines() -> Any:
    """Return upcoming Moodle calendar events (assignments, quizzes, etc.).

    Each item: ``{"title": str|None, "date": str|None, "course": str|None, "url": str|None}``.
    """
    return await _safe_call(
        lambda u, p, *, headless: moodle_get_upcoming_deadlines(u, p, headless=headless),
        label="moodle.deadlines",
    )


@tool
async def get_moodle_course_content(course_url: str) -> Any:
    """Return sections and activities of a single Moodle course page.

    Args:
        course_url: A full ``https://moodle.thi.de/...`` URL obtained from
            ``get_moodle_courses``.

    Returns a list of ``{"section_title": ..., "activities": [...]}`` dicts.
    """
    return await _safe_call(
        lambda u, p, *, headless: moodle_get_course_content(
            course_url, u, p, headless=headless
        ),
        label="moodle.course_content",
    )


MOODLE_TOOLS = [
    get_moodle_courses,
    get_moodle_upcoming_deadlines,
    get_moodle_course_content,
]
