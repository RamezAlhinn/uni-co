@echo off
cd /d "%~dp0..\agent"
rem --no-reload: the dev server watches the whole agent/ tree. On Windows,
rem uv's .venv under agent/ triggers endless reloads (site-packages churn),
rem which kills :8123 mid-request → CopilotKit shows "Failed to fetch".
rem Remove --no-reload only when you need hot-reload and keep .venv outside
rem this directory (or use WSL).
npx @langchain/langgraph-cli dev --port 8123 --no-browser --no-reload
