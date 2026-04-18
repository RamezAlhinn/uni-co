## Appendix D: Off-Campus MCP Servers for Student Life

Beyond THI-specific integrations, students already use a wide range of third-party services daily. All of the following have **working, installable MCP servers** — meaning the Uni-Co can connect to them via `langchain-mcp-adapters` with zero custom API code. This dramatically expands the agent's usefulness beyond campus systems.

> **How to use**: Each server listed below can be wired into the LangGraph agent with:
> ```python
> from langchain_mcp_adapters import MCPClient
> client = MCPClient("<server-url-or-command>")
> tools = await client.get_tools()
> ```
> Then add `tools` to `create_deep_agent(tools=[...])` from Appendix C.1.

---

### D.1 Microsoft 365 — Official Work IQ MCP Suite

> **Directly relevant**: THI uses Microsoft 365 for all student accounts (`@thi.de`). These are enterprise-grade, Microsoft-published MCP servers.

| Server | Source | Tools |
|---|---|---|
| **Outlook Mail** | [Microsoft Learn](https://learn.microsoft.com/en-us/microsoft-agent-365/tooling-servers-overview) | Read, search, send, draft emails |
| **Outlook Calendar** | Microsoft Agent 365 | Create/read/update events, check availability |
| **Microsoft Teams** | [Microsoft Learn](https://learn.microsoft.com/en-us/microsoft-agent-365/mcp-server-reference/teams) | Read/send messages, manage channels, chats |
| **OneDrive** | [Microsoft Learn](https://learn.microsoft.com/en-us/microsoft-agent-365/mcp-server-reference/onedrive) | Manage files and folders (≤5MB ops) |
| **SharePoint** | [Microsoft Learn](https://learn.microsoft.com/en-us/microsoft-agent-365/mcp-server-reference/odspremoteserver) | Access SharePoint content (note: deprecated from March 2026; use OneDrive server instead) |

> ⚠️ **Microsoft Graph / M365 MCP servers are blocked for THI `@thi.de` accounts** by Conditional Access (confirmed April 2026). These servers are listed here for completeness and for use with non-THI tenants or a future official integration. Do not include them in the Makeathon MVP.

**Auth (when available)**: All use the same MSAL device code flow described in Section 4.3 (currently blocked for `@thi.de`). Each server requires the student's `@thi.de` M365 credentials.

**Student use cases**: "Summarise my unread emails", "What's on my calendar this week?", "Send a Teams message to my project group", "Upload my assignment to OneDrive"

---

### D.2 Google Services

| Server | Repo / Source | Stars | What It Does |
|---|---|---|---|
| **Google Calendar** | [deciduus/calendar-mcp](https://github.com/deciduus/calendar-mcp) | — | List/create/update/delete events, quick-add from text, attendee management. Full OAuth 2.0. |
| **Gmail** | [PaulFidika/gmail-mcp-server](https://mcpservers.org/servers/PaulFidika/gmail-mcp-server) | — | Search threads, read emails, understand writing style, create drafts. IMAP/SMTP alternative also available via Docker. |
| **Google Maps** | [Anthropic reference](https://pulsemcp.com/servers/modelcontextprotocol-google-maps) | — | Geocoding, place search, directions. Official reference server. Remote HTTP — no local install. |
| **Google Drive** | [modelcontextprotocol/servers](https://github.com/modelcontextprotocol/servers) | — | File access and search in Google Drive. Official archived reference server. |

**Note for THI team**: Students who use Google Calendar or Gmail personally can connect these alongside the Microsoft 365 servers. The agent can then reason across both calendars ("Am I free Thursday? Check both M365 and Google Calendar").

---

### D.3 Productivity & Notes

| Server | Provider | Stars | What It Does |
|---|---|---|---|
| **Notion** | [Official — notion.com](https://www.pulsemcp.com/servers/notion) | ⭐ 62.6k weekly visitors | Search, query databases, create/update pages and comments. **Hosted remote MCP, OAuth — no install**. `https://mcp.notion.com` |
| **Obsidian** | Community | — | Read/write Obsidian vault notes. Useful for students who keep personal knowledge bases. |
| **Office Word** | [gongrzhe](https://pulsemcp.com) | ⭐ 160k weekly visitors | Create and edit Word documents, formatting, tables, track changes. |
| **Office PowerPoint** | [gongrzhe](https://pulsemcp.com) | ⭐ 58k weekly visitors | Create and manipulate PPTX slides — useful for assignment submissions. |
| **Excel** | [Haris Musa](https://pulsemcp.com) | ⭐ 263k weekly visitors | Full Excel workbook operations without needing Excel installed. |

**Student use case**: "Create a summary of this lecture in my Notion database", "Generate a Word document from my notes", "Make a 5-slide PowerPoint on this topic"

---

### D.4 Search & Research

| Server | Provider | Stars | What It Does |
|---|---|---|---|
| **Brave Search** | [Official — brave.com](https://brave.com/search/api/guides/use-with-claude-desktop-with-mcp/) | — | Web search, local business, images, video, news. Free tier available. `@modelcontextprotocol/server-brave-search` |
| **Tavily Search** | [Official](https://www.pulsemcp.com/servers/tavily-search) | ⭐ 50.8k weekly visitors | Real-time web search + content extraction. Designed for research workflows. |
| **Fetch (Web)** | [Anthropic reference](https://github.com/modelcontextprotocol/servers) | ⭐ 189k weekly visitors | Retrieve any URL and convert to clean markdown. Handles dynamic pages. |
| **arXiv** | [mcpmarket.com/server/arxiv-1](https://mcpmarket.com/server/arxiv-1) | — | Search arXiv research papers, filter by topic, download PDFs, structured paper analysis. |
| **Wikipedia** | [Rudra-ravi/wikipedia-mcp](https://github.com/Rudra-ravi/wikipedia-mcp) | — | Search Wikipedia, get page summaries or full text, section-level retrieval. Multi-language support (including German). |
| **Context7** | [Upstash](https://www.pulsemcp.com) | ⭐ 890k weekly visitors | Up-to-date library/framework documentation. Useful when coding assignments. |

**Student use cases**: "Search for papers on transformer architectures", "Find the Wikipedia article on Fourier analysis", "Search the web for current internship opportunities in Munich"

---

### D.5 Communication

| Server | Source | What It Does |
|---|---|---|
| **WhatsApp** | [Community (cloud-hosted)](https://www.reddit.com/r/AI_Agents/comments/1jqroz2/) | Send/receive messages, access contacts and chat history. Personal WhatsApp accounts. |
| **Discord** | [Docker Hub official MCP](https://hub.docker.com/mcp/server/mcp-discord/tools) | Read/send messages, manage channels, server info. Requires bot token. |
| **Slack** | [Anthropic reference](https://github.com/modelcontextprotocol/servers) | Channel management and messaging. Now maintained by Zencoder. |
| **Microsoft Teams** | See D.1 | (covered above under Microsoft 365) |

**Student use case**: "Send a WhatsApp message to my study group that the meeting is moved to 4pm", "Post a reminder in our Discord server"

**Note on WhatsApp**: The MCP server works with personal WhatsApp accounts but requires initial device linking. For a Makeathon demo, Discord or Teams is simpler to authorise on-the-fly.

---

### D.6 Media & Learning

| Server | Source | What It Does |
|---|---|---|
| **YouTube Transcript** | [kimtaeyoon83/mcp-server-youtube-transcript](https://www.augmentcode.com/mcp/mcp-server-youtube-transcript) | Extracts and returns transcripts/captions from any YouTube video. Can use unofficial extractor (no API key) or Google API. |
| **Spotify** | [marcelmarais/spotify-mcp-server](https://github.com/marcelmarais/spotify-mcp-server) | Control playback, manage playlists, search tracks. OAuth flow. |

**Student use case**: "Summarise this lecture recording on YouTube", "What are the key points from this tutorial video?"

The YouTube transcript server is particularly compelling for the Makeathon demo: a student pastes a lecture URL and the agent returns a structured study summary — a genuinely useful workflow that judges can immediately relate to.

---

### D.7 Automation & Integrations ("connect everything")

| Server | Provider | What It Does |
|---|---|---|
| **Zapier** | [Official](https://www.pulsemcp.com) | MCP server that connects to 8,000+ apps via Zapier. One server = access to Instagram, TikTok, LinkedIn, PayPal, and thousands more. |
| **n8n** | [Community](https://www.pulsemcp.com) | Open-source workflow automation with 525+ nodes. Self-hostable alternative to Zapier. |

For the Uni-Co, Zapier/n8n can act as an escape hatch: if a THI service has no API and is too complex to automate with `agent-browser`, a Zapier workflow can bridge it.

---

### D.8 MCP Directories (for discovering more)

The MCP ecosystem now has 12,000+ servers. Key directories for ongoing discovery:

| Directory | URL | Notes |
|---|---|---|
| **PulseMCP** | [pulsemcp.com/servers](https://www.pulsemcp.com/servers) | 12,786+ servers, daily updated, weekly visitor stats |
| **Smithery** | [smithery.ai](https://smithery.ai) | Registry with install guides |
| **MCP.Directory** | [mcp.directory](https://mcp.directory/servers) | Searchable, community-contributed |
| **Docker Hub MCP** | [hub.docker.com/mcp](https://hub.docker.com/mcp) | Official Docker-published servers (Gmail, Discord, etc.) |
| **Awesome MCP Servers** | [github.com/punkpeye/awesome-mcp-servers](https://github.com/punkpeye/awesome-mcp-servers) | Curated GitHub list |

---

### D.9 Priority Matrix for Uni-Co

| MCP Server | Effort to Connect | Student Impact | Makeathon Demo Value | Recommendation |
|---|---|---|---|---|
| **Outlook Mail/Calendar** (M365) | Low — reuses MSAL from Section 5 | Very High | High | ✅ Week 1 |
| **Microsoft Teams** | Low — same MSAL | High | High | ✅ Week 1 |
| **Notion** | Very Low — hosted OAuth, no install | High | Medium | ✅ Week 1 |
| **YouTube Transcript** | Very Low — no API key needed | Very High | Very High (demo wow-factor) | ✅ Week 1 |
| **Brave / Tavily Search** | Very Low — API key only | High | Medium | ✅ Week 1 |
| **Wikipedia** | Very Low — no auth | Medium | Low | ✅ Week 1 |
| **arXiv** | Very Low — no auth | High (for CS/engineering students) | High | ✅ Week 2 |
| **Google Calendar / Gmail** | Low — Google OAuth | Medium (if students use Google) | Low | ⚡ Optional |
| **OneDrive** | Low — reuses MSAL | Medium | Low | ⚡ Optional |
| **Discord / Slack** | Low — bot token | Medium | Medium | ⚡ Optional |
| **Office Word / PowerPoint** | Very Low — pip install | High (assignments) | High | ✅ Week 2 |
| **WhatsApp** | Medium — device linking | Very High | Medium | ⏳ Week 3 if time |
| **Spotify** | Low — OAuth | Low | Medium (fun demo) | ⏳ Week 3 if time |
| **Zapier** | Low — API key | Wildcard | High ("connects anything") | ⚡ Optional |

---

*Appendix D last updated: April 2026*
