"""Split THI_CoPilot_Feasibility_Report.md on top-level ## headings."""
from __future__ import annotations

import re
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
SRC = ROOT / "THI_CoPilot_Feasibility_Report.md"
OUT_DIR = ROOT / "THI_CoPilot_Feasibility_Report"


def heading_to_filename(index: int, heading_line: str) -> str:
    title = re.sub(r"^##\s*", "", heading_line.strip())
    slug = re.sub(r"[^a-z0-9]+", "-", title.lower()).strip("-")
    return f"{index:02d}-{slug}.md"


def main() -> None:
    text = SRC.read_text(encoding="utf-8")
    lines = text.splitlines(keepends=True)

    starts: list[tuple[int, str]] = []
    for i, line in enumerate(lines):
        if re.match(r"^## [^#]", line):
            starts.append((i, line.rstrip("\r\n")))

    if not starts:
        raise SystemExit("No ## sections found")

    OUT_DIR.mkdir(exist_ok=True)

    prologue = "".join(lines[: starts[0][0]]).rstrip() + "\n"

    def readme_prologue(raw: str) -> str:
        ls = raw.splitlines(keepends=True)
        if ls and "Also available in parts" in ls[0] and ls[0].lstrip().startswith(">"):
            return "".join(ls[1:]).lstrip("\n")
        return raw

    written: list[tuple[str, str]] = []

    for n, (start, heading) in enumerate(starts):
        end = starts[n + 1][0] if n + 1 < len(starts) else len(lines)
        chunk = "".join(lines[start:end]).rstrip() + "\n"
        name = heading_to_filename(n + 1, heading)
        path = OUT_DIR / name
        path.write_text(chunk, encoding="utf-8", newline="\n")
        written.append((name, heading.replace("## ", "").strip()))

    toc_lines = ["## Table of contents", ""]
    for name, title in written:
        toc_lines.append(f"- [{title}]({name})")
    toc_lines.append("")

    readme = (
        readme_prologue(prologue).rstrip()
        + "\n\n"
        + "\n".join(toc_lines)
        + "---\n\n"
        + "*This folder splits the original single report for easier navigation. "
        + "The monolithic file remains at `THI_CoPilot_Feasibility_Report.md` in the repo root.*\n"
    )
    (OUT_DIR / "README.md").write_text(readme, encoding="utf-8", newline="\n")
    print(f"Wrote {len(written)} sections + README.md -> {OUT_DIR}")


if __name__ == "__main__":
    main()
