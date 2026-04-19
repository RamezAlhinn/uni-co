#!/bin/bash
cd "$(dirname "$0")/../agent" || exit 1
# --no-reload: avoids uvicorn/watchfiles reloading when .venv/site-packages
# changes (uv sync, first graph import). Without this, :8123 can restart
# during a chat request → "Failed to fetch" from CopilotKit.
npx @langchain/langgraph-cli dev --port 8123 --no-browser --no-reload
