"""
Dump Bedrock model IDs visible to the current AWS credentials.

Uses the same ``.env`` loading rules as ``agent.config`` (repo-root ``.env``,
``AWS_DEFAULT_REGION``). Writes a markdown snapshot to ``BEDROCK_MODELS.md``
at the repository root (or ``--stdout``).

This reflects the regional Bedrock catalog (``ListFoundationModels``) and
system inference profiles (``ListInferenceProfiles``). IAM must still allow
``bedrock:InvokeModel`` / Converse on the IDs you use.
"""

from __future__ import annotations

import argparse
import os
from datetime import datetime, timezone
from pathlib import Path

import boto3
from botocore.exceptions import ClientError
from dotenv import load_dotenv


def _project_root() -> Path:
    return Path(__file__).resolve().parent.parent


def _profile_models_cell(raw: object) -> str:
    if not raw:
        return "—"
    if not isinstance(raw, list):
        return str(raw)
    ids: list[str] = []
    for item in raw:
        if isinstance(item, str):
            ids.append(item)
        elif isinstance(item, dict):
            arn = item.get("modelArn")
            if isinstance(arn, str) and "/" in arn:
                ids.append(arn.rsplit("/", 1)[-1])
            else:
                ids.append(str(item))
        else:
            ids.append(str(item))
    # Same foundation model is often listed once per routed Region in the ARN list.
    uniq: list[str] = []
    for i in ids:
        if i not in uniq:
            uniq.append(i)
    return ", ".join(uniq) if uniq else "—"


def _fmt_table(headers: list[str], rows: list[list[str]]) -> str:
    lines = ["| " + " | ".join(headers) + " |", "| " + " | ".join("---" for _ in headers) + " |"]
    for row in rows:
        lines.append("| " + " | ".join(row) + " |")
    return "\n".join(lines)


def main() -> int:
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument(
        "--stdout",
        action="store_true",
        help="Print markdown to stdout instead of writing BEDROCK_MODELS.md",
    )
    args = parser.parse_args()

    root = _project_root()
    load_dotenv(root / ".env", override=False)
    region = os.environ.get("AWS_DEFAULT_REGION", "eu-central-1")

    lines: list[str] = [
        "# Bedrock model IDs (snapshot)",
        "",
        f"- **Generated (UTC):** {datetime.now(timezone.utc).strftime('%Y-%m-%d %H:%M:%SZ')}",
        f"- **Region:** `{region}`",
        "",
        "Data comes from `ListFoundationModels` and `ListInferenceProfiles` for the",
        "credentials in your environment / `.env`. It is a **catalog** view: enablement",
        "in the Bedrock console and IAM policies still apply when you invoke a model.",
        "",
        "For **ChatBedrock Converse** in `eu-central-1`, prefer a **`eu.*` inference profile**",
        "as `BEDROCK_MODEL` unless you know you need a raw foundation model ID.",
        "",
        "## STS identity",
        "",
    ]

    try:
        sts = boto3.client("sts", region_name=region)
        ident = sts.get_caller_identity()
        lines.append(f"- **Account:** `{ident.get('Account', '')}`")
        lines.append(f"- **ARN:** `{ident.get('Arn', '')}`")
    except ClientError as e:
        lines.append(f"- *(STS unavailable: {e})*")
    lines.append("")

    bedrock = boto3.client("bedrock", region_name=region)

    # Inference profiles (system / eu / global)
    profiles: list[dict] = []
    token = None
    while True:
        kw: dict = {"maxResults": 500}
        if token:
            kw["nextToken"] = token
        r = bedrock.list_inference_profiles(**kw)
        profiles.extend(r.get("inferenceProfileSummaries", []))
        token = r.get("nextToken")
        if not token:
            break

    profiles.sort(key=lambda p: p.get("inferenceProfileId", ""))
    eu_profiles = [p for p in profiles if str(p.get("inferenceProfileId", "")).startswith("eu.")]
    global_profiles = [p for p in profiles if str(p.get("inferenceProfileId", "")).startswith("global.")]

    lines += [
        "## Inference profile IDs (`BEDROCK_MODEL`)",
        "",
        "### `eu.*` (typical for `AWS_DEFAULT_REGION=eu-central-1`)",
        "",
        _fmt_table(
            ["Inference profile ID", "Status", "Underlying models"],
            [
                [
                    f"`{p.get('inferenceProfileId', '')}`",
                    str(p.get("status", "")),
                    _profile_models_cell(p.get("models")),
                ]
                for p in eu_profiles
            ],
        ),
        "",
        "### `global.*`",
        "",
        _fmt_table(
            ["Inference profile ID", "Status", "Underlying models"],
            [
                [
                    f"`{p.get('inferenceProfileId', '')}`",
                    str(p.get("status", "")),
                    _profile_models_cell(p.get("models")),
                ]
                for p in global_profiles
            ],
        ),
        "",
    ]

    # Foundation models with text modality
    fm = bedrock.list_foundation_models()
    summaries = fm.get("modelSummaries", [])
    text_models: list[dict] = []
    for m in summaries:
        out_mod = m.get("outputModalities") or []
        in_mod = m.get("inputModalities") or []
        if "TEXT" in out_mod or "TEXT" in in_mod:
            text_models.append(m)
    text_models.sort(key=lambda m: m.get("modelId", ""))

    rows_fm = []
    for m in text_models:
        mid = m.get("modelId", "")
        life = (m.get("modelLifecycle") or {}).get("status", "")
        inf = ", ".join(m.get("inferenceTypesSupported") or [])
        rows_fm.append([f"`{mid}`", m.get("providerName", ""), life, inf])

    lines += [
        "## Foundation model IDs (direct `modelId`)",
        "",
        "Use these when calling on-demand foundation models or when docs refer to the",
        "base `anthropic.*` / `amazon.*` id. Chat via Converse often uses **`eu.*`** profiles above.",
        "",
        _fmt_table(
            ["Model ID", "Provider", "Lifecycle", "Inference types"],
            rows_fm,
        ),
        "",
        "## Regenerate",
        "",
        "```bash",
        "python scripts/list_bedrock_models.py",
        "```",
        "",
    ]

    body = "\n".join(lines) + "\n"
    if args.stdout:
        print(body, end="")
        return 0

    out_path = root / "BEDROCK_MODELS.md"
    out_path.write_text(body, encoding="utf-8")
    print(f"Wrote {out_path}")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
