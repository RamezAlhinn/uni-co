"""
Moodle scraper for `moodle.thi.de`.

THI Moodle's Web Services token endpoint returns `invalidlogin` because
the instance enforces Microsoft SSO only — see Section 4.2 of the
feasibility report. This module is the confirmed working alternative:
Playwright + the shared `thi_sso_login` helper.

Public API:
    moodle_get_courses(username, password, *, state_path=None, headless=True)
    moodle_get_upcoming_deadlines(username, password, *, state_path=None, headless=True)
    moodle_get_course_content(course_url, username, password, *, state_path=None, headless=True)

Each function returns a plain `list[dict]` suitable for JSON serialization
and consumption by downstream agent tools.
"""

from __future__ import annotations

import argparse
import asyncio
import json
import os
import sys
from contextlib import asynccontextmanager
from pathlib import Path
from typing import Any

from playwright.async_api import (
    Browser,
    BrowserContext,
    Page,
    TimeoutError as PlaywrightTimeoutError,
    async_playwright,
)

from .exceptions import MoodleScrapeError
from .sso_login import MS_LOGIN_HOST, thi_sso_login
from .state import clear_state, load_context, resolve_state_path, save_context

MOODLE_HOST = "moodle.thi.de"
MOODLE_DASHBOARD_URL = f"https://{MOODLE_HOST}/my/"
MOODLE_CALENDAR_URL = f"https://{MOODLE_HOST}/calendar/view.php?view=upcoming"

# THI Moodle's login page shows a chooser with a "THI Login" button that
# starts the OIDC flow against login.microsoftonline.com. Moodle does not
# auto-redirect; we have to click this link explicitly.
MOODLE_LOGIN_PATH = "/login/index.php"
MOODLE_OIDC_LINK_SELECTOR = (
    "a.login-identityprovider-btn[href*='/auth/oidc'], "
    "a[href*='/auth/oidc/?source=loginpage']"
)


# ---------------------------------------------------------------------------
# Session bootstrap — shared by every public function
# ---------------------------------------------------------------------------

@asynccontextmanager
async def _moodle_session(
    username: str,
    password: str,
    *,
    state_path: str | os.PathLike[str] | None = None,
    headless: bool = True,
):
    """
    Yield `(page, context)` authenticated to Moodle.

    Uses cached storage_state when available; falls back to SSO login and
    persists the refreshed state on success.
    """
    async with async_playwright() as p:
        browser: Browser = await p.chromium.launch(headless=headless)
        context: BrowserContext = await load_context(browser, state_path)
        page: Page = await context.new_page()
        try:
            yield page, context, state_path
        finally:
            await browser.close()


async def _click_moodle_oidc_link(page: Page) -> None:
    """
    On THI Moodle's login chooser page, click the "THI Login" button that
    starts the OIDC flow. Waits for the subsequent redirect to Microsoft.
    """
    locator = page.locator(MOODLE_OIDC_LINK_SELECTOR).first
    try:
        await locator.wait_for(state="visible", timeout=10_000)
    except PlaywrightTimeoutError as e:
        raise MoodleScrapeError(
            f"Moodle login page at {page.url} has no recognizable "
            "'THI Login' OIDC button — Moodle's login theme may have "
            "changed."
        ) from e
    await locator.click()


async def _ensure_authenticated(
    page: Page,
    context: BrowserContext,
    target_url: str,
    username: str,
    password: str,
    state_path: str | os.PathLike[str] | None,
) -> None:
    """
    Navigate to `target_url`; handle both redirect patterns used by
    THI Moodle:
      * direct redirect to login.microsoftonline.com (cached session lost)
      * bounce to moodle.thi.de/login/index.php (first-time login) — we
        must click the "THI Login" OIDC button to start the SSO handshake.

    On success, persist the refreshed storage_state.
    """
    await page.goto(target_url, wait_until="networkidle")

    did_login = False

    # Case A: Moodle's login chooser page — click the OIDC link.
    if MOODLE_HOST in page.url and MOODLE_LOGIN_PATH in page.url:
        await _click_moodle_oidc_link(page)
        did_login = True

    # Case B: we're on (or have just been redirected to) Microsoft SSO.
    if MS_LOGIN_HOST in page.url:
        await thi_sso_login(page, username, password)
        did_login = True

    if did_login:
        # After SSO we may land anywhere under moodle.thi.de — make sure
        # we end up on the page the caller actually asked for.
        if page.url.rstrip("/") != target_url.rstrip("/"):
            await page.goto(target_url, wait_until="networkidle")
        # Edge case: some flows still show the login chooser once more.
        if MOODLE_HOST in page.url and MOODLE_LOGIN_PATH in page.url:
            await _click_moodle_oidc_link(page)
            if MS_LOGIN_HOST in page.url:
                await thi_sso_login(page, username, password)
            await page.goto(target_url, wait_until="networkidle")
        await save_context(context, state_path)


# ---------------------------------------------------------------------------
# Public API
# ---------------------------------------------------------------------------

async def moodle_get_courses(
    username: str,
    password: str,
    *,
    state_path: str | os.PathLike[str] | None = None,
    headless: bool = True,
) -> list[dict[str, Any]]:
    """
    Return the student's enrolled courses from the Moodle dashboard.

    Each item: ``{"name": str, "url": str}``.
    """
    async with _moodle_session(
        username, password, state_path=state_path, headless=headless
    ) as (page, context, sp):
        await _ensure_authenticated(
            page, context, MOODLE_DASHBOARD_URL, username, password, sp
        )

        # Moodle 4.x renders the course name with screen-reader labels
        # wrapped around the visible title. The `.multiline` / `.text-truncate`
        # child holds the clean title; fall back to stripping sr-only spans
        # in JS if neither class is present.
        extract_js = """
            els => els.map(el => {
                const titleEl = el.querySelector('.multiline, .text-truncate');
                const clone = (titleEl ?? el).cloneNode(true);
                clone.querySelectorAll('.sr-only, .visually-hidden, .accesshide')
                     .forEach(n => n.remove());
                // Moodle renders the title twice (visible label + hidden copy
                // for wrapping). Dedupe identical trimmed lines.
                const lines = clone.textContent
                    .split(/\\n+/)
                    .map(s => s.replace(/\\s+/g, ' ').trim())
                    .filter(Boolean);
                const unique = [...new Set(lines)];
                const name = unique.join(' - ') || clone.textContent.trim();
                return {name, url: el.href};
            }).filter(c => c.name)
        """
        # THI Boost Union theme uses .course-info-container .aalink as the
        # canonical wrapper. .coursename a is the legacy selector; try both.
        courses = await page.locator(
            ".course-info-container .aalink"
        ).evaluate_all(extract_js)
        if not courses:
            courses = await page.locator(".coursename a").evaluate_all(extract_js)
        if not courses:
            raise MoodleScrapeError(
                "No courses found on the Moodle dashboard — either the user "
                "has no enrolments, or the Moodle theme selectors have "
                "changed. Inspect the page at "
                f"{MOODLE_DASHBOARD_URL} to confirm."
            )
        return courses


async def moodle_get_upcoming_deadlines(
    username: str,
    password: str,
    *,
    state_path: str | os.PathLike[str] | None = None,
    headless: bool = True,
) -> list[dict[str, Any]]:
    """
    Return upcoming calendar events (assignment / quiz due dates).

    Each item: ``{"title": str|None, "date": str|None, "course": str|None, "url": str|None}``.
    Values may be None when the corresponding DOM node is absent for a row.
    """
    async with _moodle_session(
        username, password, state_path=state_path, headless=headless
    ) as (page, context, sp):
        await _ensure_authenticated(
            page, context, MOODLE_CALENDAR_URL, username, password, sp
        )

        # Moodle 4.x Boost Union calendar: each event row carries its title
        # on a `data-event-title` attribute, and the info rows in the body
        # are identified by the FontAwesome icon class on their leading
        # `<i>` element (locale-independent).
        events = await page.locator(".event[data-type='event']").evaluate_all(
            """
            els => els.map(el => {
                const title =
                    el.getAttribute('data-event-title') ||
                    el.querySelector('h3.name, .name')?.textContent?.trim() ||
                    null;

                let date = null;
                let course = null;
                el.querySelectorAll('.description .row').forEach(row => {
                    const icon = row.querySelector('i.icon');
                    const val  = row.querySelector('.col-11');
                    if (!icon || !val) return;
                    const cls  = icon.className || '';
                    const text = val.textContent.replace(/\\s+/g, ' ').trim();
                    if (/fa-clock/.test(cls))               date   = text;
                    else if (/fa-graduation-cap/.test(cls)) course = text;
                });

                const link =
                    el.querySelector('a[href*="/mod/"][href*="view.php"]') ||
                    el.querySelector('.card-body a[href]');

                return {
                    title,
                    date,
                    course,
                    url: link ? link.href : null,
                };
            }).filter(e => e.title)
            """
        )
        return events


# Moodle activity CSS classes (on `li.activity`) that indicate the module
# type. Everything else falls through to `"other"`.
_ACTIVITY_TYPES = {
    "assign", "quiz", "resource", "url", "page", "forum", "folder",
    "label", "feedback", "choice", "lesson", "book", "workshop",
    "glossary", "wiki", "chat", "scorm", "h5pactivity", "data",
}


async def moodle_get_course_content(
    course_url: str,
    username: str,
    password: str,
    *,
    state_path: str | os.PathLike[str] | None = None,
    headless: bool = True,
) -> list[dict[str, Any]]:
    """
    Scrape the sections and activities of a single course page.

    Returns a list of sections, each with its title and a list of
    activities::

        [
            {
                "section_title": "Week 1",
                "activities": [
                    {"name": "Lecture 1", "type": "resource", "url": "..."},
                    ...
                ],
            },
            ...
        ]
    """
    if not course_url.startswith("https://") or MOODLE_HOST not in course_url:
        raise ValueError(
            f"course_url must be an https://{MOODLE_HOST}/... URL, got {course_url!r}"
        )

    async with _moodle_session(
        username, password, state_path=state_path, headless=headless
    ) as (page, context, sp):
        await _ensure_authenticated(
            page, context, course_url, username, password, sp
        )

        # Some courses render sections only after a JS settle; wait briefly.
        try:
            await page.wait_for_selector("li.section", timeout=10_000)
        except PlaywrightTimeoutError as e:
            raise MoodleScrapeError(
                f"No course sections found at {course_url} — the page may "
                "require enrollment or has an unusual layout."
            ) from e

        known_types = list(_ACTIVITY_TYPES)
        sections = await page.locator("li.section").evaluate_all(
            """
            (els, knownTypes) => {
                const cleanText = (node) => {
                    if (!node) return '';
                    const clone = node.cloneNode(true);
                    clone.querySelectorAll('.accesshide, .sr-only, .visually-hidden')
                         .forEach(n => n.remove());
                    return clone.textContent.replace(/\\s+/g, ' ').trim();
                };
                return els.map(section => {
                    const titleEl = section.querySelector(
                        '.sectionname, h3.sectionname, .section-title'
                    );
                    const activities = Array.from(
                        section.querySelectorAll('li.activity')
                    ).map(act => {
                        const link = act.querySelector(
                            'a.aalink[href*="/mod/"], a[href*="/mod/"], a.aalink, a'
                        );
                        const href = link?.href || null;
                        const nameEl = act.querySelector(
                            '.instancename, .activityinstance .instancename'
                        );
                        const classes = (act.className || '').split(/\\s+/);
                        const matchedType = classes.find(c => knownTypes.includes(c));
                        return {
                            name: cleanText(nameEl) || cleanText(link),
                            type: matchedType || 'other',
                            url:  href,
                        };
                    }).filter(a => {
                        if (!a.name) return false;
                        // Drop collapse-section toggle anchors (same-page #anchors).
                        if (a.url && a.url.includes('#')
                                  && !a.url.includes('/mod/')) return false;
                        return true;
                    });
                    return {
                        section_title: cleanText(titleEl) || null,
                        activities,
                    };
                }).filter(s => s.section_title || s.activities.length);
            }
            """,
            known_types,
        )
        return sections


# ---------------------------------------------------------------------------
# CLI entrypoint — `python -m browser.moodle_browser <subcommand>`
# ---------------------------------------------------------------------------

def _load_env_credentials() -> tuple[str, str]:
    try:
        from dotenv import load_dotenv  # type: ignore
        load_dotenv(Path(__file__).resolve().parent.parent / ".env")
    except ImportError:
        pass

    username = os.environ.get("THI_USERNAME", "").strip()
    password = (
        os.environ.get("MOODLE_PASSWORD")
        or os.environ.get("THI_PASSWORD")
        or ""
    ).strip()

    if not username or not password:
        sys.stderr.write(
            "error: THI_USERNAME and (MOODLE_PASSWORD or THI_PASSWORD) must "
            "be set in the environment or .env file\n"
        )
        sys.exit(2)
    return username, password


def _pretty(data: Any) -> str:
    return json.dumps(data, indent=2, ensure_ascii=False)


def _build_parser() -> argparse.ArgumentParser:
    parser = argparse.ArgumentParser(
        prog="python -m browser.moodle_browser",
        description="Moodle scraper CLI — Playwright + Microsoft SSO.",
    )
    parser.add_argument(
        "--headful",
        action="store_true",
        help="Show the Chromium window (useful when debugging login).",
    )
    parser.add_argument(
        "--state-path",
        default=None,
        help="Override storage_state file path (default: ~/.uni-co/moodle_state.json).",
    )

    sub = parser.add_subparsers(dest="cmd", required=True)

    sub.add_parser("courses", help="List enrolled courses from the dashboard.")
    sub.add_parser(
        "deadlines",
        help="List upcoming calendar events (assignment / quiz due dates).",
    )

    content = sub.add_parser(
        "content", help="List sections and activities of a single course."
    )
    content.add_argument(
        "course_url",
        help="Full Moodle course URL (https://moodle.thi.de/course/view.php?id=...).",
    )

    sub.add_parser(
        "clear-cache",
        help="Delete the cached Playwright storage_state file.",
    )

    return parser


async def _run(args: argparse.Namespace) -> int:
    headless = not args.headful
    state_path = args.state_path

    if args.cmd == "clear-cache":
        path = resolve_state_path(state_path)
        if clear_state(state_path):
            print(f"removed: {path}")
        else:
            print(f"no cache file at: {path}")
        return 0

    username, password = _load_env_credentials()

    if args.cmd == "courses":
        data = await moodle_get_courses(
            username, password, state_path=state_path, headless=headless
        )
    elif args.cmd == "deadlines":
        data = await moodle_get_upcoming_deadlines(
            username, password, state_path=state_path, headless=headless
        )
    elif args.cmd == "content":
        data = await moodle_get_course_content(
            args.course_url,
            username,
            password,
            state_path=state_path,
            headless=headless,
        )
    else:
        raise SystemExit(f"unknown command: {args.cmd}")

    print(_pretty(data))
    return 0


def main() -> None:
    # Windows' default cp1252 console chokes on Unicode (e.g. the narrow
    # no-break space Moodle uses in date strings). Reconfigure if possible.
    for stream in (sys.stdout, sys.stderr):
        reconfigure = getattr(stream, "reconfigure", None)
        if callable(reconfigure):
            try:
                reconfigure(encoding="utf-8", errors="replace")
            except Exception:
                pass
    args = _build_parser().parse_args()
    sys.exit(asyncio.run(_run(args)))


if __name__ == "__main__":
    main()
