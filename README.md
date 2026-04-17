# uni-co

AI-powered university companion for THI (Technische Hochschule Ingolstadt) students.
Integrates timetable, grades, food menu, sports, and Moodle into a single agent.

## Tech stack

- **Backend** — FastAPI + LangGraph agent (Python 3.11+, managed with `uv`)
- **APIs** — THI hiplan API, Neuland GraphQL (`api.neuland.app/graphql`), Moodle WS
- **Auth** — Microsoft Azure SSO (OAuth2) for THI/Moodle access

## Prerequisites

- Python 3.11+
- [uv](https://docs.astral.sh/uv/) — `curl -LsSf https://astral.sh/uv/install.sh | sh`
- Node.js 18+ (for `npx opensrc` reference repo fetching)
- A THI student account (`rXXXXXX@thi.de`)

## Setup

```bash
make setup
```

This will:
1. Install Python dependencies via `uv`
2. Fetch the neuland reference repos (schema + API source) into `~/.opensrc/`
3. Copy the environment template

Then fill in your credentials:

```bash
cp .env.example .env
# edit .env with your AZURE_CLIENT_ID, AZURE_CLIENT_SECRET, etc.
```

## Environment variables

| Variable | Description |
|----------|-------------|
| `THI_USERNAME` | Your THI username (e.g. `raa6593`) |
| `THI_PASSWORD` | Not used directly — THI requires Azure SSO |
| `AZURE_CLIENT_ID` | Azure app registration client ID |
| `AZURE_CLIENT_SECRET` | Azure app registration client secret |
| `AZURE_TENANT_ID` | Use `organizations` for any THI account |
| `AZURE_REDIRECT_URI` | OAuth callback URL (default: `http://localhost:8000/auth/callback`) |
| `JWT_SECRET` | Secret for signing internal JWTs |
| `AWS_ACCESS_KEY_ID` | AWS credentials (for Bedrock LLM) |
| `AWS_SECRET_ACCESS_KEY` | AWS credentials (for Bedrock LLM) |
| `AWS_DEFAULT_REGION` | AWS region (default: `eu-central-1`) |
| `BEDROCK_MODEL` | Bedrock model ID |

## Auth note

THI uses Microsoft SSO — there is no standalone username/password login.
The `hiplan.thi.de` API also requires a private `X-API-KEY` header held by the
[neuland.app](https://github.com/neuland-ingolstadt/neuland.app-native) team.
To integrate timetable/grades, implement the Azure OAuth flow using the variables above.

## Reference repos

The neuland open-source apps are used as API references:

| Repo | Purpose |
|------|---------|
| `neuland-ingolstadt/neuland.app-native` | THI API client, login flow, GraphQL queries |
| `neuland-ingolstadt/neuland.app-backend` | GraphQL schema (food, sports, etc.) |

Fetch them locally with:

```bash
make refs
```

They are cached at `~/.opensrc/repos/github.com/neuland-ingolstadt/`.

## Running

```bash
make dev       # start FastAPI dev server
make verify    # run API connectivity tests
```
