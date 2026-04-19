"""
Logseq filesystem tools for the Uni-Co notes agent.

All five tools read from the directory pointed to by the
``LOGSEQ_GRAPH_PATH`` environment variable (set in .env).
If the variable is unset or the path does not exist, every tool
returns an empty list — no exception is raised, so the notes_agent
degrades gracefully in demo / CI environments.

Tools:
  search_notes(query)        — full-text search across all .md pages
  read_note(title)           — read a single note by title
  get_todos()                — collect TODO / checklist items
  get_recent_notes(n=10)     — most-recently-modified notes
  get_tagged_notes(tag)      — notes containing #tag or [[tag]]
"""

from __future__ import annotations

import os
from datetime import datetime
from pathlib import Path
from typing import Any

from langchain_core.tools import tool


# ---------------------------------------------------------------------------
# Helpers
# ---------------------------------------------------------------------------

def _get_pages_dir() -> Path | None:
    """Return the Logseq pages directory, or None if not configured."""
    raw = os.environ.get("LOGSEQ_GRAPH_PATH", "").strip()
    if not raw:
        return None
    p = Path(raw)
    if not p.exists():
        return None
    return p


def _read_md(path: Path) -> str:
    """Read a markdown file, returning empty string on any decode error."""
    try:
        return path.read_text(encoding="utf-8", errors="replace")
    except OSError:
        return ""


# ---------------------------------------------------------------------------
# Tools
# ---------------------------------------------------------------------------

@tool
def search_notes(query: str) -> list[dict[str, Any]]:
    """Search Logseq notes for a keyword or phrase (case-insensitive).

    Args:
        query: The text to search for in note titles and content.

    Returns a list of up to 10 matching notes::

        [{"title": "AI Research", "path": "...", "preview": "...first 300 chars..."}, ...]

    Returns an empty list if LOGSEQ_GRAPH_PATH is not configured or the
    path does not exist.
    """
    pages_dir = _get_pages_dir()
    if pages_dir is None:
        return []

    needle = query.lower()
    results: list[dict[str, Any]] = []

    for md_file in sorted(pages_dir.rglob("*.md")):
        content = _read_md(md_file)
        if needle in md_file.stem.lower() or needle in content.lower():
            results.append({
                "title": md_file.stem,
                "path": str(md_file),
                "preview": content[:300],
            })
        if len(results) >= 10:
            break

    return results


@tool
def read_note(title: str) -> str:
    """Read the full content of a Logseq note by its title (filename stem).

    Args:
        title: The note title, matching the markdown filename without extension.

    Returns the full UTF-8 content of the note, or an error message if
    the note cannot be found or LOGSEQ_GRAPH_PATH is not configured.
    """
    pages_dir = _get_pages_dir()
    if pages_dir is None:
        return "Notes not configured: LOGSEQ_GRAPH_PATH is not set or does not exist."

    # Try exact match first, then case-insensitive.
    for md_file in pages_dir.rglob(f"{title}.md"):
        return _read_md(md_file)

    # Case-insensitive fallback
    title_lower = title.lower()
    for md_file in pages_dir.rglob("*.md"):
        if md_file.stem.lower() == title_lower:
            return _read_md(md_file)

    return f"Note '{title}' not found in Logseq graph at {pages_dir}."


@tool
def get_todos() -> list[dict[str, Any]]:
    """Return up to 50 open TODO / checklist items from all Logseq notes.

    Matches lines containing ``TODO`` or ``- [ ]`` (standard Logseq
    checklist syntax). Returns an empty list if LOGSEQ_GRAPH_PATH is
    not configured.

    Each item::

        {"note": "My Note", "todo": "- [ ] Finish assignment"}
    """
    pages_dir = _get_pages_dir()
    if pages_dir is None:
        return []

    results: list[dict[str, Any]] = []

    for md_file in sorted(pages_dir.rglob("*.md")):
        content = _read_md(md_file)
        for line in content.splitlines():
            stripped = line.strip()
            if "TODO" in stripped or stripped.startswith("- [ ]"):
                results.append({"note": md_file.stem, "todo": stripped})
            if len(results) >= 50:
                return results

    return results


@tool
def get_recent_notes(n: int = 10) -> list[dict[str, Any]]:
    """Return the n most recently modified Logseq notes.

    Args:
        n: Number of notes to return (default 10, max 50).

    Returns an empty list if LOGSEQ_GRAPH_PATH is not configured.

    Each item::

        {"title": "My Note", "path": "...", "preview": "...first 300 chars..."}
    """
    pages_dir = _get_pages_dir()
    if pages_dir is None:
        return []

    n = min(max(1, n), 50)

    md_files = sorted(
        pages_dir.rglob("*.md"),
        key=lambda f: f.stat().st_mtime,
        reverse=True,
    )

    return [
        {
            "title": f.stem,
            "path": str(f),
            "preview": _read_md(f)[:300],
        }
        for f in md_files[:n]
    ]


@tool
def get_tagged_notes(tag: str) -> list[dict[str, Any]]:
    """Return up to 10 Logseq notes containing a specific tag.

    Matches both ``#tag`` (inline hashtag) and ``[[tag]]`` (Logseq
    page-link / tag) patterns, case-insensitively.

    Args:
        tag: The tag to search for (without ``#`` prefix).

    Returns an empty list if LOGSEQ_GRAPH_PATH is not configured.

    Each item::

        {"title": "My Note", "path": "...", "preview": "...first 300 chars..."}
    """
    pages_dir = _get_pages_dir()
    if pages_dir is None:
        return []

    tag_lower = tag.lower()
    hashtag = f"#{tag_lower}"
    page_link = f"[[{tag_lower}]]"

    results: list[dict[str, Any]] = []

    for md_file in sorted(pages_dir.rglob("*.md")):
        content = _read_md(md_file)
        content_lower = content.lower()
        if hashtag in content_lower or page_link in content_lower:
            results.append({
                "title": md_file.stem,
                "path": str(md_file),
                "preview": content[:300],
            })
        if len(results) >= 10:
            break

    return results


@tool
async def create_note(title: str, content: str) -> str:
    """Create a new note in the Logseq graph.

    Args:
        title: Filename stem without ``.md`` extension.
        content: Markdown content for the note body.
    """
    graph_path = os.environ.get("LOGSEQ_GRAPH_PATH", "")
    if not graph_path or not Path(graph_path).exists():
        return "Notes not configured. Set LOGSEQ_GRAPH_PATH in .env"

    # Sanitize title to avoid path traversal and invalid filename characters.
    safe_title = "".join(c for c in title if c.isalnum() or c in " -_").strip()
    if not safe_title:
        return "Invalid note title."

    note_path = Path(graph_path) / f"{safe_title}.md"

    if note_path.exists():
        return f"Note '{safe_title}' already exists. Use append_to_note to add content."

    timestamp = datetime.now().strftime("%Y-%m-%d")
    full_content = f"---\ntitle: {safe_title}\ndate: {timestamp}\n---\n\n{content}"

    note_path.write_text(full_content, encoding="utf-8")
    return f"✓ Note '{safe_title}' created at {note_path}"


@tool
async def append_to_note(title: str, content: str) -> str:
    """Append content to an existing Logseq note.

    Creates the note if it does not yet exist.
    """
    graph_path = os.environ.get("LOGSEQ_GRAPH_PATH", "")
    if not graph_path or not Path(graph_path).exists():
        return "Notes not configured. Set LOGSEQ_GRAPH_PATH in .env"

    safe_title = "".join(c for c in title if c.isalnum() or c in " -_").strip()
    if not safe_title:
        return "Invalid note title."
    note_path = Path(graph_path) / f"{safe_title}.md"

    timestamp = datetime.now().strftime("%Y-%m-%d %H:%M")
    append_block = f"\n\n## Added {timestamp}\n\n{content}"

    if note_path.exists():
        existing = note_path.read_text(encoding="utf-8")
        note_path.write_text(existing + append_block, encoding="utf-8")
        return f"✓ Appended to '{safe_title}'"

    return await create_note.ainvoke({"title": title, "content": content})


# ---------------------------------------------------------------------------
# Export
# ---------------------------------------------------------------------------

NOTES_TOOLS = [
    search_notes,
    read_note,
    get_todos,
    get_recent_notes,
    get_tagged_notes,
    create_note,
    append_to_note,
]
