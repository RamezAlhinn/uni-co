"""
Runtime credential helpers for tools that need a real THI / Microsoft login.

Agent tools should never hard-code or log these values. They are read from
the process environment (populated by [.env](.env) at import time in
[agent/config.py](agent/config.py)) and normalised exactly once per call.
"""

from __future__ import annotations

import os


class CredentialError(RuntimeError):
    """Raised when a required THI credential is missing at tool-call time."""


def thi_credentials() -> tuple[str, str]:
    """Return ``(username, password)`` for THI SSO (Moodle, later OPAC).

    Usernames in Microsoft SSO must include ``@thi.de``. We normalise:
    strip whitespace and any surrounding quotes (the `.env` currently
    wraps values in double quotes for readability). If the username does
    not already carry a domain, the caller is expected to append it —
    but in practice the project's `.env` always stores the full email.

    Password priority: ``MOODLE_PASSWORD`` > ``THI_PASSWORD`` (mirrors the
    convention already used by [browser/moodle_browser.py](browser/moodle_browser.py)).
    """
    username = _strip(os.environ.get("THI_USERNAME", ""))
    password = _strip(
        os.environ.get("MOODLE_PASSWORD") or os.environ.get("THI_PASSWORD") or ""
    )
    if not username or not password:
        raise CredentialError(
            "Missing THI credentials. Set THI_USERNAME and THI_PASSWORD "
            "(or MOODLE_PASSWORD) in .env."
        )
    return username, password


def _strip(value: str) -> str:
    """Trim whitespace and balanced surrounding quotes from an env value."""
    value = (value or "").strip()
    if len(value) >= 2 and value[0] == value[-1] and value[0] in {'"', "'"}:
        value = value[1:-1].strip()
    return value


def moodle_headless() -> bool:
    """True unless ``UNI_CO_MOODLE_HEADLESS`` is explicitly set to 0/false/no."""
    flag = (os.environ.get("UNI_CO_MOODLE_HEADLESS") or "").strip().lower()
    return flag not in {"0", "false", "no", "off"}
