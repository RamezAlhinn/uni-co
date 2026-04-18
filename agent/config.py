"""
Uni-Co runtime configuration.

Settings are loaded from the project ``.env`` (same file used by
``test_api.py``) and from environment variables. Shell env vars take
precedence over ``.env``. See THI_CoPilot_Feasibility_Report.md §Phase 0
"AWS Credentials Quickstart" for the expected variables.
"""

from __future__ import annotations

import os
from functools import lru_cache
from pathlib import Path

from dotenv import load_dotenv
from pydantic import Field
from pydantic_settings import BaseSettings, SettingsConfigDict

PROJECT_ROOT = Path(__file__).resolve().parent.parent
ENV_FILE = PROJECT_ROOT / ".env"

# Load .env once at import time so boto3 sees AWS_* vars before any client
# is constructed (boto3 reads os.environ directly, not Pydantic settings).
load_dotenv(ENV_FILE, override=False)

# Auto-disable LangSmith tracing if no API key is provided — otherwise
# langchain emits noisy 401s against api.smith.langchain.com on every call.
if not os.environ.get("LANGSMITH_API_KEY") and not os.environ.get("LANGCHAIN_API_KEY"):
    os.environ["LANGCHAIN_TRACING_V2"] = "false"
    os.environ["LANGSMITH_TRACING"] = "false"


class Settings(BaseSettings):
    """Typed accessor over Phase 0 environment variables."""

    model_config = SettingsConfigDict(
        env_file=str(ENV_FILE),
        env_file_encoding="utf-8",
        extra="ignore",
        case_sensitive=False,
    )

    # --- AWS Bedrock (§Phase 0) --------------------------------------------
    aws_access_key_id: str | None = Field(default=None, alias="AWS_ACCESS_KEY_ID")
    aws_secret_access_key: str | None = Field(default=None, alias="AWS_SECRET_ACCESS_KEY")
    aws_region: str = Field(default="eu-central-1", alias="AWS_DEFAULT_REGION")
    # Default targets Claude Sonnet 4 via the EU cross-region inference profile
    # (report §Phase 0 pins Sonnet 4.5 but not all hackathon accounts have it
    # enabled; Sonnet 4 is universally available on the Reply-provided account).
    bedrock_model: str = Field(
        default="eu.anthropic.claude-sonnet-4-20250514-v1:0",
        alias="BEDROCK_MODEL",
    )

    # --- Observability (optional) ------------------------------------------
    langsmith_api_key: str | None = Field(default=None, alias="LANGSMITH_API_KEY")
    langchain_project: str = Field(default="uni-co", alias="LANGCHAIN_PROJECT")

    @property
    def bedrock_ready(self) -> bool:
        """True when enough is set to attempt a Bedrock call."""
        return bool(self.aws_access_key_id and self.aws_secret_access_key and self.aws_region)


@lru_cache(maxsize=1)
def get_settings() -> Settings:
    """Return the process-wide ``Settings`` singleton."""
    return Settings()  # type: ignore[call-arg]


def ensure_bedrock_env() -> None:
    """
    Guarantee ``AWS_*`` and ``BEDROCK_MODEL`` are present in ``os.environ``.

    ``boto3`` ignores Pydantic settings, so we mirror the values back onto
    ``os.environ`` for downstream libraries (``langchain-aws``, ``boto3``).
    """
    s = get_settings()
    mapping = {
        "AWS_ACCESS_KEY_ID": s.aws_access_key_id,
        "AWS_SECRET_ACCESS_KEY": s.aws_secret_access_key,
        "AWS_DEFAULT_REGION": s.aws_region,
        "BEDROCK_MODEL": s.bedrock_model,
    }
    for key, value in mapping.items():
        if value and not os.environ.get(key):
            os.environ[key] = value
