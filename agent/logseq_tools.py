"""
Logseq tools for agent chat integration.

Features:
- Get journal entry for a given date (Markdown only)
- List all pages
- Find all TODOs

Usage:
    get_logseq_journal_entry(date_str)
    # date_str format: 'YYYY-MM-DD' or 'today'

    list_logseq_pages()
    find_logseq_todos()

Set LOGSEQ_PATH in your .env or pass as argument.
"""
import os
import datetime
from pathlib import Path


# Support both LOGSEQ_PATH and LOGSEQ_GRAPH_PATH for compatibility
_logseq_env = os.getenv("LOGSEQ_PATH") or os.getenv("LOGSEQ_GRAPH_PATH")
LOGSEQ_PATH = _logseq_env or "/Users/User/Library/Mobile Documents/iCloud~com~logseq~logseq/Documents"
JOURNALS_PATH = os.path.join(LOGSEQ_PATH, "journals")
PAGES_PATH = os.path.join(LOGSEQ_PATH, "pages")


def get_logseq_journal_entry(date_str: str, logseq_path: str = LOGSEQ_PATH) -> str:
    """Return the journal entry for a given date (YYYY-MM-DD or 'today')."""
    if not logseq_path or not os.path.exists(logseq_path):
        return ("No Logseq graph found. Please set LOGSEQ_PATH in your .env "
                "and ensure the path exists.")

    if date_str == "today":
        date = datetime.date.today()
    else:
        try:
            date = datetime.datetime.strptime(date_str, "%Y-%m-%d").date()
        except Exception:
            return f"Invalid date format: {date_str}. Use YYYY-MM-DD or 'today'."

    if date > datetime.date.today():
        return (f"No entry: {date.isoformat()} is in the future.")

    fname = date.strftime("%Y_%m_%d.md")
    fpath = os.path.join(logseq_path, "journals", fname)
    if not os.path.exists(fpath):
        # Try fallback: search for any journal file within +/- 2 days
        journals_dir = os.path.join(logseq_path, "journals")
        nearby = []
        for delta in range(-2, 3):
            d = date + datetime.timedelta(days=delta)
            alt = os.path.join(journals_dir, d.strftime("%Y_%m_%d.md"))
            if os.path.exists(alt):
                nearby.append(d.strftime("%Y-%m-%d"))
        if nearby:
            return (f"No entry for {date.isoformat()}, but found entries for: "
                    f"{', '.join(nearby)}")
        return (f"No Logseq journal entry found for {date.isoformat()}.")
    with open(fpath, encoding="utf-8") as f:
        return f.read()


def list_logseq_pages(logseq_path: str = LOGSEQ_PATH) -> list:
    """List all Logseq page names (Markdown only)."""
    pages_dir = os.path.join(logseq_path, "pages")
    return [f[:-3] for f in os.listdir(pages_dir) if f.endswith(".md")]


def find_logseq_todos(logseq_path: str = LOGSEQ_PATH) -> list:
    """Find all TODOs in journals and pages (Markdown only)."""
    todos = []
    # Journals
    for fname in os.listdir(os.path.join(logseq_path, "journals")):
        if not fname.endswith(".md"): continue
        with open(os.path.join(logseq_path, "journals", fname), encoding="utf-8") as f:
            for line in f:
                if "TODO" in line:
                    todos.append((fname, line.strip()))
    # Pages
    for fname in os.listdir(os.path.join(logseq_path, "pages")):
        if not fname.endswith(".md"): continue
        with open(os.path.join(logseq_path, "pages", fname), encoding="utf-8") as f:
            for line in f:
                if "TODO" in line:
                    todos.append((fname, line.strip()))
    return todos
