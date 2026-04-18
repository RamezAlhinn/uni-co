"""
Playwright `storage_state` cache helpers.

SSO login takes ~5-10 seconds. Persisting the browser's cookies and
localStorage between runs lets subsequent calls skip the login flow
entirely until the session expires.
"""

from __future__ import annotations

import os
import tempfile
import time
from pathlib import Path

from playwright.async_api import Browser, BrowserContext

DEFAULT_STATE_FILENAME = "moodle_state.json"
DEFAULT_STATE_DIR = Path.home() / ".uni-co"

# How long to trust a cached state file before forcing a fresh login.
# Microsoft SSO sessions typically last much longer than 8h, but we err
# on the side of freshness.
STATE_MAX_AGE_SECONDS = 8 * 60 * 60


def resolve_state_path(state_path: str | os.PathLike[str] | None = None) -> Path:
    """
    Resolve the storage_state file location.

    Precedence:
      1. Explicit `state_path` argument
      2. `MOODLE_STATE_PATH` environment variable
      3. `~/.uni-co/moodle_state.json` (default)
    """
    if state_path is not None:
        return Path(state_path).expanduser()

    env = os.environ.get("MOODLE_STATE_PATH")
    if env:
        return Path(env).expanduser()

    return DEFAULT_STATE_DIR / DEFAULT_STATE_FILENAME


def _is_fresh(path: Path, max_age_seconds: int = STATE_MAX_AGE_SECONDS) -> bool:
    if not path.is_file():
        return False
    age = time.time() - path.stat().st_mtime
    return age < max_age_seconds


async def load_context(
    browser: Browser,
    state_path: str | os.PathLike[str] | None = None,
) -> BrowserContext:
    """
    Return a new browser context, seeded from the cached storage_state if
    it exists and is fresh. Otherwise return a blank context — the caller
    is expected to run the SSO login flow and then call `save_context`.
    """
    path = resolve_state_path(state_path)
    if _is_fresh(path):
        return await browser.new_context(storage_state=str(path))
    return await browser.new_context()


async def save_context(
    context: BrowserContext,
    state_path: str | os.PathLike[str] | None = None,
) -> Path:
    """
    Atomically persist the browser context's cookies and localStorage to
    disk. Returns the final path.
    """
    path = resolve_state_path(state_path)
    path.parent.mkdir(parents=True, exist_ok=True)

    fd, tmp_name = tempfile.mkstemp(
        prefix=path.name + ".", suffix=".tmp", dir=str(path.parent)
    )
    os.close(fd)
    tmp_path = Path(tmp_name)
    try:
        await context.storage_state(path=str(tmp_path))
        os.replace(tmp_path, path)
    finally:
        if tmp_path.exists():
            try:
                tmp_path.unlink()
            except OSError:
                pass
    return path


def clear_state(state_path: str | os.PathLike[str] | None = None) -> bool:
    """Delete the cached storage_state file. Returns True if a file was removed."""
    path = resolve_state_path(state_path)
    if path.is_file():
        path.unlink()
        return True
    return False
