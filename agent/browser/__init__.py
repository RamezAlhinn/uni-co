"""
Uni-Co browser automation package.

Playwright-based scrapers for THI services that sit behind a Microsoft SSO
login wall (Moodle, and later OPAC / Outlook / print.thi.de). See Sections
4.2 and 4.9 of THI_CoPilot_Feasibility_Report.md for the rationale.

Public names are resolved lazily so that ``python -m browser.moodle_browser``
does not double-import the submodule.
"""

from __future__ import annotations

from typing import TYPE_CHECKING, Any

__all__ = [
    "MoodleScrapeError",
    "SSOLoginError",
    "moodle_get_course_content",
    "moodle_get_courses",
    "moodle_get_upcoming_deadlines",
    "thi_sso_login",
]

_LAZY_EXPORTS = {
    "MoodleScrapeError": ("agent.browser.exceptions", "MoodleScrapeError"),
    "SSOLoginError": ("agent.browser.exceptions", "SSOLoginError"),
    "moodle_get_course_content": ("agent.browser.moodle_browser", "moodle_get_course_content"),
    "moodle_get_courses": ("agent.browser.moodle_browser", "moodle_get_courses"),
    "moodle_get_upcoming_deadlines": ("agent.browser.moodle_browser", "moodle_get_upcoming_deadlines"),
    "thi_sso_login": ("agent.browser.sso_login", "thi_sso_login"),
}


def __getattr__(name: str) -> Any:
    if name in _LAZY_EXPORTS:
        import importlib
        module_name, attr = _LAZY_EXPORTS[name]
        module = importlib.import_module(module_name)
        value = getattr(module, attr)
        globals()[name] = value
        return value
    raise AttributeError(f"module 'agent.browser' has no attribute {name!r}")


def __dir__() -> list[str]:
    return sorted(list(globals().keys()) + __all__)


if TYPE_CHECKING:  # pragma: no cover
    from .exceptions import MoodleScrapeError, SSOLoginError
    from .moodle_browser import (
        moodle_get_course_content,
        moodle_get_courses,
        moodle_get_upcoming_deadlines,
    )
    from .sso_login import thi_sso_login
