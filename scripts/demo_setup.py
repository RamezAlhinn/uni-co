"""
Pre-flight warm-up script for the Uni-Co Phase 2 demo.

Run once before the demo to pre-cache all live data sources and verify that
every service is reachable.  This eliminates cold-start latency during the
live presentation.

Usage::

    uv run python scripts/demo_setup.py

Exit code 0 = all checks passed.
Exit code 1 = one or more checks failed (review the printed checklist).
"""

from __future__ import annotations

import asyncio
import os
import sys
from pathlib import Path


# ---------------------------------------------------------------------------
# Helpers
# ---------------------------------------------------------------------------

def _ok(label: str, detail: str = "") -> None:
    suffix = f"  ({detail})" if detail else ""
    print(f"  \u2705  {label}{suffix}")


def _warn(label: str, detail: str = "") -> None:
    suffix = f"  ({detail})" if detail else ""
    print(f"  \u26a0\ufe0f  {label}{suffix}")


# ---------------------------------------------------------------------------
# Individual checks
# ---------------------------------------------------------------------------

async def _check_neuland() -> bool:
    """Warm up Neuland mensa cache and return True on success."""
    try:
        from agent.neuland import get_mensa_menu  # noqa: PLC0415

        menu = await get_mensa_menu.ainvoke({})
        count = sum(len(day.get("meals", [])) for day in menu)
        _ok("Neuland (mensa)", f"{count} meals cached")
        return True
    except Exception as exc:
        _warn("Neuland (mensa)", str(exc)[:80])
        return False


async def _check_moodle() -> bool:
    """Warm up Moodle session (uses cached SSO state) and return True on success."""
    moodle_cache = Path.home() / ".uni-co" / "moodle_state.json"
    if not moodle_cache.is_file():
        _warn("Moodle session", "~/.uni-co/moodle_state.json not found — run the agent once first")
        return False
    try:
        from agent.moodle_tools import get_moodle_courses  # noqa: PLC0415

        courses = await get_moodle_courses.ainvoke({})
        _ok("Moodle session", f"{len(courses)} courses loaded")
        return True
    except Exception as exc:
        _warn("Moodle session", str(exc)[:80])
        return False


async def _check_bedrock() -> bool:
    """Ping Bedrock with a minimal one-token completion and return True on success."""
    try:
        from agent.config import ensure_bedrock_env, get_settings  # noqa: PLC0415

        ensure_bedrock_env()
        settings = get_settings()
        if not settings.bedrock_ready:
            _warn("Bedrock", "AWS credentials not configured")
            return False

        from langchain_aws import ChatBedrockConverse  # noqa: PLC0415
        from langchain_core.messages import HumanMessage  # noqa: PLC0415

        llm = ChatBedrockConverse(
            model=settings.bedrock_model,
            region_name=settings.aws_region,
            temperature=0,
            max_tokens=1,
        )
        await llm.ainvoke([HumanMessage(content="ping")])
        _ok("Bedrock", f"model={settings.bedrock_model}")
        return True
    except Exception as exc:
        _warn("Bedrock", str(exc)[:80])
        return False


def _check_env() -> bool:
    """Verify key environment variables are present."""
    issues: list[str] = []
    for var in ("AWS_ACCESS_KEY_ID", "AWS_SECRET_ACCESS_KEY"):
        if not os.environ.get(var):
            issues.append(var)

    demo_mode = os.environ.get("DEMO_MODE", "").lower() == "true"
    logseq = bool(os.environ.get("LOGSEQ_GRAPH_PATH", "").strip())

    if issues:
        _warn("Environment", f"missing: {', '.join(issues)}")
        return False

    extras = []
    if demo_mode:
        extras.append("DEMO_MODE=true")
    if logseq:
        extras.append("LOGSEQ_GRAPH_PATH set")
    _ok("Environment", ", ".join(extras) if extras else "all required vars present")
    return True


# ---------------------------------------------------------------------------
# Main
# ---------------------------------------------------------------------------

async def main() -> int:
    print("\nUni-Co Phase 2 — Pre-flight Check\n" + "=" * 40)

    # Load .env so checks see the real config
    try:
        from dotenv import load_dotenv  # noqa: PLC0415

        load_dotenv(Path(__file__).parent.parent / ".env")
    except ImportError:
        pass

    results: list[bool] = []

    print("\nEnvironment")
    results.append(_check_env())

    print("\nServices (network)")
    results.append(await _check_neuland())
    results.append(await _check_moodle())
    results.append(await _check_bedrock())

    passed = sum(results)
    total = len(results)
    print(f"\n{'=' * 40}")
    if passed == total:
        print(f"All {total} checks passed — ready for demo!\n")
        return 0
    else:
        print(f"{passed}/{total} checks passed — review warnings above before demo.\n")
        return 1


if __name__ == "__main__":
    sys.exit(asyncio.run(main()))
