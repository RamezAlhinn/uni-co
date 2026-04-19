# Uni-Co Frontend (Mission Control)

This folder contains the Next.js Mission Control UI for Uni-Co.

For full project context, see the root README:
- [README.md](../README.md)

## What runs here

`npm run dev` starts two processes via `concurrently`:

1. `dev:ui` -> Next.js app on port `3000`
2. `dev:agent` -> LangGraph dev server on port `8123`

The backend REST API for `/notes` and `/chat` is separate and must run from repo root on port `8000`.

## Prerequisites

- Node.js 20+
- Python 3.12 with `uv`
- Dependencies installed:

```powershell
Set-Location C:\_git\uni-co\frontend
npm install
```

## Run (Windows)

Terminal A (repo root):

```powershell
Set-Location C:\_git\uni-co
uv run uvicorn agent.server:app --host 127.0.0.1 --port 8000 --reload
```

Terminal B (frontend):

```powershell
Set-Location C:\_git\uni-co\frontend
npm run dev
```

Open:
- UI: http://localhost:3000
- LangGraph API docs: http://localhost:8123/docs
- Notes endpoint: http://127.0.0.1:8000/notes

## Scripts

- `npm run dev` -> UI + LangGraph agent
- `npm run dev:ui` -> UI only
- `npm run dev:agent` -> LangGraph agent only
- `npm run build` -> production build

## Notes panel configuration

Set this in repo root `.env` for real notes:

```env
LOGSEQ_GRAPH_PATH=C:\Users\<you>\Documents\Logseq\pages
```

If missing/empty, notes endpoint returns:

```json
{"notes":[],"configured":false}
```

## Troubleshooting

### 1) `npm run dev` from repo root fails

Expected. Run from `frontend`:

```powershell
Set-Location C:\_git\uni-co\frontend
npm run dev
```

### 2) Port already in use

Check owners:

```powershell
Get-NetTCPConnection -LocalPort 3000,8000,8123 -State Listen |
  Select-Object LocalPort,OwningProcess
```

Stop stale process:

```powershell
Stop-Process -Id <PID> -Force
```

### 3) Notes not loading

- Ensure backend on `8000` is running
- Ensure `LOGSEQ_GRAPH_PATH` points to an existing folder with `.md` files
- Re-check:

```powershell
Invoke-WebRequest -UseBasicParsing http://127.0.0.1:8000/notes |
  Select-Object -ExpandProperty Content
```

### 4) Sports email popup/modal appears

This is expected. It is the human approval step for `register_for_sports`:

- `open_url` -> opens registration link in browser
- `confirm_email` -> shows editable draft modal in app
