@echo off
cd /d "%~dp0..\agent"
rem Force UTF-8 output so LangGraph's Unicode log messages don't crash
rem on Windows terminals using cp1252 (the default Windows code page).
set PYTHONUTF8=1
set PYTHONIOENCODING=utf-8
rem --no-reload: the dev server watches the whole agent/ tree. On Windows,
rem uv's .venv under agent/ triggers endless reloads (site-packages churn),
rem which kills :8123 mid-request → CopilotKit shows "Failed to fetch".
rem Remove --no-reload only when you need hot-reload and keep .venv outside
rem this directory (or use WSL).
npx @langchain/langgraph-cli dev --port 8123 --no-browser --no-reload
