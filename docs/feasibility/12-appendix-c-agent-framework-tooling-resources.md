## Appendix C: Agent Framework & Tooling Resources

These resources were added based on the team's direct references and discovery. Each is assessed for relevance to the Uni-Co architecture (Python + LangGraph + AWS Bedrock).

---

### C.1 langchain-ai/deepagents

**Repo**: [https://github.com/langchain-ai/deepagents](https://github.com/langchain-ai/deepagents)  
**Stars**: ⭐ 21,102 | **Language**: Python | **License**: MIT  
**Docs**: [https://docs.langchain.com/oss/python/deepagents/overview](https://docs.langchain.com/oss/python/deepagents/overview)

#### What It Is

`deepagents` is described as the **"batteries-included agent harness"** for LangGraph. It wraps LangGraph's `StateGraph` into a higher-level `create_deep_agent()` factory that pre-wires:

- **Planning loop** — built-in `write_todos` tool for structured task decomposition
- **Filesystem tools** — read/write/list files out of the box
- **Shell access** — execute system commands from within the agent
- **Sub-agent spawning** — orchestrate multiple specialised agents with isolated context windows
- **Auto-summarisation** — long conversation compression to stay within token limits
- **MCP support** — connects to any MCP server via `langchain-mcp-adapters`

#### Install

```bash
pip install "deepagents>=0.5.3" langgraph-supervisor langchain-aws
```

#### Key API

```python
from deepagents import create_deep_agent

agent = create_deep_agent(
    model="anthropic.claude-sonnet-4-5",   # or any Bedrock model ID
    tools=[thi_api_tool, moodle_tool, mensa_tool],
    subagents=[research_subagent],
)
# agent is a compiled LangGraph graph — use .invoke() or .stream()
result = agent.invoke({"messages": [("human", "What exams do I have next week?")]})
```

#### Sub-agent Pattern (Supervisor + Researcher)

```python
# Background researcher runs in isolated context, reports back to supervisor
researcher = create_deep_agent(model=..., tools=[search_tool])
supervisor = create_deep_agent(model=..., subagents=[researcher])
```

This maps directly to the Uni-Co multi-agent design where a **router/supervisor** delegates to specialist agents (exam agent, mensa agent, library agent, etc.).

#### Relevance to Uni-Co

| Feature | Benefit |
|---|---|
| `write_todos` planner | Handles multi-step requests like "register for sports, add to calendar, email confirmation" |
| Sub-agent orchestration | Week 3 multi-agent refactor becomes a configuration change, not a rewrite |
| Auto-summarisation | Keeps long student sessions (exam period lookups) within Bedrock token limits |
| MCP support | Plug in Moodle MCP server or THI API MCP server without extra glue code |
| Drop-in LangGraph | No migration cost — it compiles to a standard `CompiledGraph` |

**Recommendation**: Use `deepagents` as the agent harness from Week 1. It eliminates ~200 lines of boilerplate (planning loop, context compression, sub-agent protocol) and aligns exactly with the recommended Python + LangGraph stack.

---

### C.2 vercel-labs/agent-browser

**Repo**: [https://github.com/vercel-labs/agent-browser](https://github.com/vercel-labs/agent-browser)  
**Stars**: ⭐ 29,603 | **Language**: Rust (CLI) | **License**: MIT  

#### What It Is

`agent-browser` is a **native Rust CLI** that provides browser automation purpose-built for AI agents. It wraps Chrome (Chromium) without requiring Playwright, Puppeteer, or Node.js — the daemon is a single fast binary.

#### Install

```bash
npm install -g agent-browser
agent-browser doctor   # verify install
```

#### Key Commands

| Command | Description |
|---|---|
| `open <url>` | Navigate to URL |
| `snapshot` | Return accessibility tree with element refs (`@e1`, `@e2`, …) |
| `click @e2` | Click element by ref |
| `fill @e3 "text"` | Fill input by ref |
| `screenshot` | Capture current page |
| `skills` | Return agent instructions for the current page |
| `doctor` | Diagnose install / browser setup |

#### Session Persistence

- **Chrome profile reuse** — persists cookies/sessions across runs
- `--session-name <name>` — named session isolation per user/service
- State files — serialise and restore full browser state
- MCP-compatible — exposes commands as MCP tools

#### Relevance to Uni-Co

| THI Service | Why agent-browser Helps |
|---|---|
| **Moodle** (SSO-gated) | Log in via SAML SSO once, persist Chrome profile, automate course pages |
| **OPAC Library** (sisis.rz.fh-ingolstadt.de) | No public API — browser automation is the only route |
| **print.thi.de** | Web portal only; agent-browser handles file upload + job submission |
| **THI Portal / Campus IT** | Any portal page not covered by the REST API |

`agent-browser` can **replace Playwright** entirely for SSO-gated services, with lower overhead and a simpler agent-facing interface (accessibility tree refs instead of CSS selectors).

**Integration pattern with LangGraph**:

```python
import subprocess, json

def browser_tool(command: str) -> str:
    result = subprocess.run(
        ["agent-browser", *command.split()],
        capture_output=True, text=True
    )
    return result.stdout

# Expose as a LangGraph tool
from langchain_core.tools import tool

@tool
def browser(command: str) -> str:
    """Execute an agent-browser command and return the result."""
    return browser_tool(command)
```

**Recommendation**: Add `agent-browser` as the browser automation layer for all SSO-gated THI services (Moodle, OPAC, print.thi.de). It is faster and more reliable than Playwright for agent use cases and requires no extra Python dependencies.

---

### C.3 ag-ui-protocol/ag-ui

**Repo**: [https://github.com/ag-ui-protocol/ag-ui](https://github.com/ag-ui-protocol/ag-ui)  
**Stars**: ⭐ 13,059 | **Language**: Python / TypeScript | **License**: MIT  
**Quick start**: `npx create-ag-ui-app@latest` (use `--langgraph-py` flag for a pre-wired LangGraph + FastAPI backend)

#### What It Is

**AG-UI** (Agent-User Interaction Protocol) standardises how AI agents connect to frontend UIs. It defines ~16 event types covering:

- Streaming token output
- Bi-directional state synchronisation (agent state ↔ frontend state)
- Generative UI (agent pushes UI components to the frontend)
- Human-in-the-loop interrupts (agent pauses, waits for user confirmation)
- Tool call visibility (show user what tools the agent is calling in real time)

#### Protocol Stack Position

```
┌─────────────────────────────────────┐
│         Frontend (React / Next.js)  │
├─────────────────────────────────────┤
│  AG-UI  ← agent ↔ frontend comms   │  ← THIS
├─────────────────────────────────────┤
│  Uni-Co Agent (LangGraph)  │
├──────────────┬──────────────────────┤
│  MCP         │  A2A                 │
│  (tools)     │  (agent-agent)       │
└──────────────┴──────────────────────┘
```

#### Native Integrations

| Framework | Status |
|---|---|
| **LangGraph** | Official 1st-party integration |
| **AWS Bedrock AgentCore** | Officially supported ([AWS docs](https://docs.aws.amazon.com/bedrock-agentcore/latest/devguide/runtime-agui.html)) |
| CrewAI | Supported |
| Google ADK | Supported |
| AWS Strands | Supported |
| Pydantic AI | Supported |
| LlamaIndex | Supported |

#### LangGraph Integration Example

```python
from ag_ui.langgraph import AGUIAdapter
from fastapi import FastAPI

app = FastAPI()
adapter = AGUIAdapter(agent=uni_co_graph)

@app.post("/agent")
async def agent_endpoint(request: Request):
    return await adapter.handle(request)
```

The frontend then uses the AG-UI React SDK:

```tsx
import { useAgent } from "@ag-ui/react";

const { messages, state, sendMessage } = useAgent({
  endpoint: "/agent",
});
```

#### Relevance to Uni-Co

| Feature | Benefit |
|---|---|
| Streaming output | Students see responses token-by-token — feels fast |
| State sync | Agent's current task ("checking mensa menu…") shown live in UI |
| Human-in-the-loop | "Confirm sending this email to Professor X?" pause-and-confirm pattern |
| Generative UI | Agent can push timetable cards, exam lists, mensa menus as structured UI components |
| AWS Bedrock AgentCore support | Aligns with the makeathon's AWS infrastructure requirement |

**Recommendation**: Use AG-UI as the frontend protocol layer for the Makeathon demo. The `npx create-ag-ui-app@latest --langgraph-py` scaffold gives a working UI in minutes with a pre-wired LangGraph FastAPI backend. The LangGraph 1st-party integration means zero custom glue code. Human-in-the-loop support is a strong demo moment for judges evaluating UI/UX (25% of score).

---

### C.4 Discovered: langchain-ai/langchain-mcp-adapters

**Repo**: [https://github.com/langchain-ai/langchain-mcp-adapters](https://github.com/langchain-ai/langchain-mcp-adapters)  
**Stars**: ⭐ 3,488 | **Language**: Python | **License**: MIT  
**MCP Server for LangChain Docs**: [https://docs.langchain.com/mcp](https://docs.langchain.com/mcp)

#### What It Is

The official LangChain adapter to connect any **MCP (Model Context Protocol) server** to LangChain tools and LangGraph agents. This means any service that exposes an MCP server (Moodle, file systems, databases, external APIs) can be plugged directly into the LangGraph tool list with two lines of code.

```python
from langchain_mcp_adapters import MCPClient

client = MCPClient("http://localhost:3001")  # any MCP server
tools = await client.get_tools()             # returns LangChain tool list
agent = create_deep_agent(model=..., tools=tools)
```

Note: This is already referenced in the DataReply/makeathon repository README — confirming it is part of the official Makeathon toolset.

#### Relevance

If the team wraps THI API calls or Moodle calls in a lightweight MCP server, all agents (including sub-agents in `deepagents`) automatically get access to those tools with zero additional integration code.

---

### C.5 Discovered: awslabs/fullstack-solution-template-for-agentcore

**Repo**: [https://github.com/awslabs/fullstack-solution-template-for-agentcore](https://github.com/awslabs/fullstack-solution-template-for-agentcore)  
**Stars**: ⭐ 465 | **Language**: Python / TypeScript | **License**: Apache-2.0

#### What It Is

An AWS Labs **production-ready fullstack template** for deploying AI agents on **AWS Bedrock AgentCore**. It is AG-UI compatible and provides:

- Backend: FastAPI + LangGraph + AWS Bedrock wired up with AgentCore
- Frontend: Next.js + AG-UI React SDK
- Infrastructure: CDK (or Terraform) for one-command AWS deployment
- Authentication: Cognito integration
- Monitoring: CloudWatch + X-Ray tracing

#### Relevance to Uni-Co

This template is the **fastest path to a production demo** on the Makeathon's AWS infrastructure:

1. Clone template → replace the example agent with `uni_co_graph`
2. Add THI API tools, Moodle tools, Graph API tools
3. `cdk deploy` → live demo URL on AWS

For a 3-week timeline with a functional demo as the goal, this eliminates the need to wire up FastAPI, AG-UI, Bedrock, CDK, and Cognito from scratch (saves approximately 3–5 days of infrastructure work).

**Recommended integration path**:

```
awslabs/fullstack-solution-template-for-agentcore
  └── backend/agent.py → replace with uni_co_graph (deepagents)
  └── backend/tools/  → add thi_api_tools.py, moodle_tools.py, graph_tools.py
  └── frontend/       → keep AG-UI scaffold, customise for THI branding
```

---

### C.6 Resource Summary Table

| Resource | Stars | Role in Project | Priority |
|---|---|---|---|
| [langchain-ai/deepagents](https://github.com/langchain-ai/deepagents) | ⭐ 21K | Agent harness — replaces manual LangGraph boilerplate | **High** — use from Day 1 |
| [vercel-labs/agent-browser](https://github.com/vercel-labs/agent-browser) | ⭐ 29K | Browser automation — Moodle SSO, OPAC, print.thi.de | **High** — needed for SSO services |
| [ag-ui-protocol/ag-ui](https://github.com/ag-ui-protocol/ag-ui) | ⭐ 13K | Frontend protocol — streaming UI, human-in-the-loop | **High** — demo UI layer |
| [langchain-ai/langchain-mcp-adapters](https://github.com/langchain-ai/langchain-mcp-adapters) | ⭐ 3.5K | MCP bridge — plug any MCP server into LangGraph tools | **Medium** — useful if MCP servers exist |
| [awslabs/fullstack-solution-template-for-agentcore](https://github.com/awslabs/fullstack-solution-template-for-agentcore) | ⭐ 465 | AWS fullstack template — fastest path to live demo | **High** — saves 3–5 days of infra work |
| [langchain-ai/langgraph](https://github.com/langchain-ai/langgraph) | ⭐ 29K | Core agent framework (already in stack) | **Core dependency** |

---

*Appendix C last updated: April 2026*

---
