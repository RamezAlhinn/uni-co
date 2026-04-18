#!/usr/bin/env python3
"""
Uni-Co API Connectivity Test
=============================
Tests every external API endpoint used by Uni-Co.

APIs tested:
  1.  THI hiplan.thi.de        -- reachability (HTTP ping, no auth)
  2.  THI authenticated        -- real login + persdata + stpl + logout
                                  BLOCKED: requires Neuland X-API-KEY (not yet available)
  3.  Moodle moodle.thi.de     -- token endpoint reachability (HTTP ping)
  4.  Moodle authenticated     -- real token + site info
                                  BLOCKED: requires valid THI/Moodle credentials
  5.  Neuland GraphQL          -- public, no auth (food + sports + events)
  6.  Campus Life Events REST  -- public, no auth
  7.  Microsoft Graph          -- unauthenticated 401 ping + OIDC discovery
  8.  AWS Bedrock              -- list_foundation_models (optional)
  9.  ElevenLabs               -- voices endpoint (optional)
  10. Google Gemini            -- model list (optional)
  11. THI Sports HTML page     -- public page fetch
  12. OPAC Library             -- reachability ping
  13. Playwright Chromium      -- headless browser launch sanity check
  14. Moodle via Playwright SSO -- real login + dashboard scrape
                                  (confirmed working path; see Section 4.2
                                  of the feasibility report)
  15. fetch_mcp                -- uvx mcp-server-fetch (handshake + tools)
  16. wikipedia_mcp            -- uvx wikipedia-mcp (handshake + tools)
  17. arxiv_mcp                -- uvx arxiv-mcp-server (handshake + tools)
  18. youtube_transcript_mcp   -- npx @kimtaeyoon83/mcp-server-youtube-transcript
  19. brave_search_mcp         -- npx @modelcontextprotocol/server-brave-search
                                  (requires BRAVE_API_KEY)

IMPORTANT -- THI API key:
  hiplan.thi.de requires a private X-API-KEY header held by Neuland
  Ingolstadt e.V. Without it, all authenticated THI calls return
  status -119 (Unauthorized). The key is not publicly available.
  Set THI_API_KEY in .env once obtained from Neuland.
  Contact: https://github.com/neuland-ingolstadt/neuland.app or
           Neuland Discord.

IMPORTANT -- MCP server tests (15-19):
  The off-campus MCP servers from Section 1.4 of the feasibility report
  are spawned over stdio via langchain-mcp-adapters. Prerequisites:
    - Python:  pip install langchain-mcp-adapters mcp
    - uv/uvx:  https://docs.astral.sh/uv/  (needed for tests 15, 16, 17)
    - Node.js: https://nodejs.org/         (provides npx; needed for 18, 19)
  First run warms the uvx / npx caches -- allow ~30 seconds per server.
  BRAVE_API_KEY is optional (free tier at https://api.search.brave.com/);
  test 19 is skipped when unset.

Usage:
  Credentials are loaded automatically from .env in the project root.
  Just run:  python test_api.py

  Env vars set in the shell override .env values.
"""

import asyncio
import os
import shutil
import sys
from datetime import date
from pathlib import Path

from dotenv import load_dotenv

load_dotenv(Path(__file__).resolve().parent / ".env")

# -- colour helpers -------------------------------------------------------
GREEN  = "\033[92m"
RED    = "\033[91m"
YELLOW = "\033[93m"
CYAN   = "\033[96m"
RESET  = "\033[0m"
BOLD   = "\033[1m"

def ok(msg):    print(f"  {GREEN}[PASS]{RESET} {msg}")
def fail(msg):  print(f"  {RED}[FAIL]{RESET} {msg}")
def warn(msg):  print(f"  {YELLOW}[SKIP]{RESET} {msg}")
def info(msg):  print(f"  {CYAN}[INFO]{RESET} {msg}")

results: dict[str, bool | None] = {}  # True=pass, False=fail, None=skip

# -- test runner -----------------------------------------------------------
async def run_test(name: str, coro):
    print(f"\n{BOLD}{name}{RESET}")
    try:
        await coro
        results[name] = True
    except AssertionError as e:
        fail(str(e))
        results[name] = False
    except Exception as e:
        fail(f"Unexpected: {type(e).__name__}: {e}")
        results[name] = False


def skip(name: str, reason: str):
    print(f"\n{BOLD}{name}{RESET}")
    warn(f"Skipped -- {reason}")
    results[name] = None


# -- MCP helper -----------------------------------------------------------
# Spawn a stdio MCP server, perform the JSON-RPC handshake, and return the
# LangChain-wrapped tool list. Used by tests 15-19. A generous timeout is
# set because `uvx` / `npx -y` fetch the package on first run (can take
# 30+ seconds on a cold cache).
async def _probe_mcp_server(
    command: str,
    args: list[str],
    env: dict | None = None,
    timeout: float = 60.0,
):
    from mcp import ClientSession, StdioServerParameters
    from mcp.client.stdio import stdio_client
    from langchain_mcp_adapters.tools import load_mcp_tools

    server_env = dict(os.environ)
    if env:
        server_env.update(env)

    params = StdioServerParameters(command=command, args=args, env=server_env)
    async with stdio_client(params) as (read, write):
        async with ClientSession(read, write) as session:
            await asyncio.wait_for(session.initialize(), timeout=timeout)
            tools = await load_mcp_tools(session)
            return tools


# =========================================================================
# THI API constants
# hiplan.thi.de requires a private X-API-KEY header held by Neuland
# Ingolstadt e.V.  Without it all authenticated calls return status -119.
# Set THI_API_KEY in .env once obtained from Neuland.
# =========================================================================
THI_API = "https://hiplan.thi.de/webservice/zits_s_40_test/index.php"
NEULAND_UA = "neuland.app-native/2.0.0 (+https://neuland.app)"
THI_API_KEY = os.environ.get("THI_API_KEY", "")

THI_HEADERS: dict[str, str] = {
    "Content-Type": "application/x-www-form-urlencoded",
    "User-Agent": NEULAND_UA,
}
if THI_API_KEY:
    THI_HEADERS["X-API-KEY"] = THI_API_KEY


# =========================================================================
# 1. THI hiplan.thi.de -- reachability
#    Sends a dummy login to verify the endpoint responds with valid JSON.
#    Without the Neuland X-API-KEY header the server still replies (with
#    status -119), so this test confirms network-level connectivity.
# =========================================================================
async def test_thi_reachability():
    import httpx

    async with httpx.AsyncClient(timeout=15) as client:
        r = await client.post(
            THI_API,
            data={
                "service": "session", "method": "open", "format": "json",
                "username": "connectivity_test", "passwd": "not_a_real_password",
            },
            headers=THI_HEADERS,
        )

    assert r.status_code == 200, f"Expected HTTP 200, got {r.status_code}"
    payload = r.json()
    info(f"HTTP {r.status_code}  |  response status field: {payload.get('status')}")
    assert "status" in payload, f"'status' field missing from response: {payload}"

    if not THI_API_KEY:
        warn("X-API-KEY not set -- authenticated calls will fail until "
             "Neuland shares the key (set THI_API_KEY in .env)")

    ok(f"Endpoint reachable -- server returned status={payload['status']}")


# =========================================================================
# 2. THI -- real login + persdata + stpl + logout
#    Requires THI_USERNAME, THI_PASSWORD, AND THI_API_KEY (Neuland private).
#    Without THI_API_KEY the server returns status -119 for all logins.
# =========================================================================
async def test_thi_authenticated():
    import httpx

    username = os.environ["THI_USERNAME"].lower().replace("@thi.de", "").strip()
    password = os.environ["THI_PASSWORD"]

    # --- login ---
    async with httpx.AsyncClient(timeout=15) as client:
        r = await client.post(
            THI_API,
            data={
                "service": "session", "method": "open", "format": "json",
                "username": username, "passwd": password,
            },
            headers=THI_HEADERS,
        )
    assert r.status_code == 200, f"HTTP {r.status_code}"
    payload = r.json()
    assert payload.get("status") == 0, f"Login failed: {payload}"

    session = payload["data"][0]
    is_student = (payload["data"][2] == 3)
    ok(f"Login successful -- session: {session[:8]}...  is_student={is_student}")

    # --- persdata ---
    async with httpx.AsyncClient(timeout=15) as client:
        r2 = await client.post(
            THI_API,
            data={"service": "thiapp/persdata", "format": "json", "session": session},
            headers=THI_HEADERS,
        )
    pd = r2.json()
    assert pd.get("status") == 0, f"persdata call failed: {pd}"
    first_field = pd["data"][0] if pd.get("data") else "(no data)"
    ok(f"thiapp/persdata OK -- first data field: {str(first_field)[:60]}")

    # --- stpl (timetable) ---
    async with httpx.AsyncClient(timeout=15) as client:
        r3 = await client.post(
            THI_API,
            data={
                "service": "thiapp/stpl", "format": "json", "session": session,
                "details": "1",
            },
            headers=THI_HEADERS,
        )
    stpl = r3.json()
    assert stpl.get("status") == 0, f"stpl call failed: {stpl}"
    ok(f"thiapp/stpl OK -- timetable data received")

    # --- logout ---
    async with httpx.AsyncClient(timeout=15) as client:
        await client.post(
            THI_API,
            data={
                "service": "session", "method": "close",
                "format": "json", "session": session,
            },
            headers=THI_HEADERS,
        )
    ok("Session closed (logout)")


# =========================================================================
# 3. Moodle moodle.thi.de -- reachability (no credentials needed)
#    NOTE: THI Moodle rejects the WS token flow (SSO-only).
#    Test #14 (Playwright SSO) is the confirmed working path for real data.
# =========================================================================
async def test_moodle_reachability():
    import httpx

    async with httpx.AsyncClient(timeout=15) as client:
        r = await client.post(
            "https://moodle.thi.de/login/token.php",
            params={"service": "moodle_mobile_app"},
            data={"username": "connectivity_test", "password": "not_a_real_password"},
        )

    assert r.status_code == 200, f"Expected HTTP 200, got {r.status_code}"
    payload = r.json()
    info(f"HTTP {r.status_code}  |  keys in response: {list(payload.keys())}")
    assert "errorcode" in payload or "token" in payload, \
        f"Unexpected response shape: {payload}"
    ok(f"Endpoint reachable -- errorcode='{payload.get('errorcode', 'n/a')}' (bad-creds response, expected)")


# =========================================================================
# 4. Moodle -- real login + site info
#    Expected to fail on THI Moodle (SSO-only); kept for diagnostic value.
#    Test #14 (Playwright SSO) is the confirmed working path.
# =========================================================================
async def test_moodle_authenticated():
    import httpx

    username = os.environ["THI_USERNAME"].lower().replace("@thi.de", "").strip()
    password = os.environ.get("MOODLE_PASSWORD", os.environ["THI_PASSWORD"])

    async with httpx.AsyncClient(timeout=15) as client:
        r = await client.post(
            "https://moodle.thi.de/login/token.php",
            params={"service": "moodle_mobile_app"},
            data={"username": username, "password": password},
        )

    assert r.status_code == 200
    payload = r.json()
    assert "token" in payload, f"Token missing -- response: {payload}"
    ok(f"Moodle token received: {payload['token'][:8]}...")

    # site info
    async with httpx.AsyncClient(timeout=15) as client:
        r2 = await client.get(
            "https://moodle.thi.de/webservice/rest/server.php",
            params={
                "wstoken": payload["token"],
                "wsfunction": "core_webservice_get_site_info",
                "moodlewsrestformat": "json",
            },
        )
    site = r2.json()
    assert "userid" in site, f"Unexpected site info response: {site}"
    ok(f"core_webservice_get_site_info OK -- userid={site['userid']}, sitename={site.get('sitename', '?')}")


# =========================================================================
# 5. Neuland GraphQL -- public, no auth
# =========================================================================
async def test_neuland_graphql():
    import httpx

    query = """
    {
      food(locations: ["IngolstadtMensa"]) {
        foodData {
          timestamp
          meals {
            name { de en }
            prices { student }
          }
        }
        errors { location message }
      }
      universitySports {
        id
        title { de en }
        weekday
        startTime
        endTime
      }
    }
    """

    async with httpx.AsyncClient(timeout=15) as client:
        r = await client.post(
            "https://api.neuland.app/graphql",
            json={"query": query},
            headers={"Content-Type": "application/json"},
        )

    assert r.status_code == 200, f"HTTP {r.status_code}: {r.text[:200]}"
    data = r.json()

    assert "errors" not in data or len(data["errors"]) == 0, \
        f"GraphQL errors: {data['errors']}"
    assert "data" in data, f"No 'data' key in response: {data}"

    food_data = data["data"]["food"]["foodData"]
    sports_items = data["data"].get("universitySports", [])
    total_meals = sum(len(fd.get("meals", [])) for fd in food_data)

    info(f"foodData entries: {len(food_data)}  |  total meals: {total_meals}")
    info(f"universitySports entries: {len(sports_items)}")

    if food_data and food_data[0].get("meals"):
        meal = food_data[0]["meals"][0]
        name = meal.get("name", {}).get("de", "?")
        price = meal.get("prices", {}).get("student", "?")
        ok(f"meal[0]: '{name}' -- student price: {price}EUR")
    if sports_items:
        s = sports_items[0]
        title = s.get("title", {}).get("de", "?")
        ok(f"universitySports[0]: '{title}' on {s.get('weekday', '?')} "
           f"{s.get('startTime', '')}-{s.get('endTime', '')}")

    ok("Neuland GraphQL reachable and returning data")


# =========================================================================
# 6. Campus Life Events REST -- public, no auth
# =========================================================================
async def test_campus_life_events():
    import httpx

    url = "https://cl.neuland-ingolstadt.de/api/v1/public/events"

    async with httpx.AsyncClient(timeout=15) as client:
        r = await client.get(url)

    assert r.status_code == 200, f"Expected HTTP 200, got {r.status_code}"
    payload = r.json()
    assert isinstance(payload, list), f"Expected JSON array, got {type(payload).__name__}"
    info(f"HTTP {r.status_code}  |  events returned: {len(payload)}")
    if payload:
        ev = payload[0]
        ok(f"event[0]: '{ev.get('title', ev.get('name', '?'))}'")
    ok("Campus Life Events REST endpoint reachable")


# =========================================================================
# 7. Microsoft Graph -- unauthenticated 401 ping + OIDC discovery
# =========================================================================
async def test_graph_reachability():
    import httpx

    async with httpx.AsyncClient(timeout=15) as client:
        # /me with no token should return 401
        r1 = await client.get("https://graph.microsoft.com/v1.0/me")

    assert r1.status_code == 401, \
        f"Expected HTTP 401 from Graph /me (no token), got {r1.status_code}"
    ok(f"graph.microsoft.com/v1.0/me returned {r1.status_code} (expected, endpoint alive)")

    async with httpx.AsyncClient(timeout=15) as client:
        r2 = await client.get(
            "https://login.microsoftonline.com/common/.well-known/openid-configuration"
        )

    assert r2.status_code == 200, f"OIDC discovery returned HTTP {r2.status_code}"
    oidc = r2.json()
    assert "authorization_endpoint" in oidc, f"Missing authorization_endpoint in OIDC doc"
    ok(f"OIDC discovery OK -- issuer: {oidc.get('issuer', '?')}")


# =========================================================================
# 8. AWS Bedrock -- list_foundation_models
# =========================================================================
async def test_aws_bedrock():
    import boto3

    region = os.environ.get("AWS_DEFAULT_REGION", "eu-central-1")
    client = boto3.client("bedrock", region_name=region)
    response = client.list_foundation_models()

    models = response.get("modelSummaries", [])
    assert len(models) > 0, "No foundation models returned"
    info(f"Foundation models available: {len(models)}")

    target_model = "anthropic.claude-sonnet-4-5-20251001-v1:0"
    model_ids = [m["modelId"] for m in models]
    found = any(target_model in mid for mid in model_ids)
    if found:
        ok(f"Claude Sonnet model found ({target_model})")
    else:
        warn(f"Claude Sonnet model '{target_model}' not in model list "
             f"(may need eu. prefix or access request)")

    anthropic_models = [m["modelId"] for m in models if "anthropic" in m.get("providerName", "").lower()]
    if anthropic_models:
        ok(f"Anthropic models available: {len(anthropic_models)} "
           f"(e.g. {anthropic_models[0]})")
    else:
        warn("No Anthropic models found in this region")

    ok(f"Bedrock API reachable in {region}")


# =========================================================================
# 9. ElevenLabs -- voices endpoint
# =========================================================================
async def test_elevenlabs():
    import httpx

    api_key = os.environ["ELEVENLABS_API_KEY"]

    async with httpx.AsyncClient(timeout=15) as client:
        r = await client.get(
            "https://api.elevenlabs.io/v1/voices",
            headers={"xi-api-key": api_key},
        )

    assert r.status_code == 200, f"Expected HTTP 200, got {r.status_code}"
    payload = r.json()
    assert "voices" in payload, f"'voices' key missing from response"
    info(f"Voices available: {len(payload['voices'])}")
    if payload["voices"]:
        v = payload["voices"][0]
        ok(f"voice[0]: '{v.get('name', '?')}' (id: {v.get('voice_id', '?')[:12]}...)")
    ok("ElevenLabs API reachable and authenticated")


# =========================================================================
# 10. Google Gemini -- model list
# =========================================================================
async def test_google_gemini():
    import httpx

    api_key = os.environ["GOOGLE_API_KEY"]

    async with httpx.AsyncClient(timeout=15) as client:
        r = await client.get(
            "https://generativelanguage.googleapis.com/v1beta/models",
            params={"key": api_key},
        )

    assert r.status_code == 200, f"Expected HTTP 200, got {r.status_code}"
    payload = r.json()
    models = payload.get("models", [])
    assert len(models) > 0, "No models returned"
    info(f"Models available: {len(models)}")

    gemini_models = [m["name"] for m in models if "gemini" in m.get("name", "").lower()]
    if gemini_models:
        ok(f"Gemini models found: {len(gemini_models)} (e.g. {gemini_models[0]})")
    else:
        warn("No Gemini models in the list")

    ok("Google Generative AI API reachable and authenticated")


# =========================================================================
# 11. THI Sports HTML page -- public page fetch
# =========================================================================
async def test_thi_sports_page():
    import httpx

    async with httpx.AsyncClient(timeout=15, follow_redirects=True) as client:
        r = await client.get("https://www.thi.de/en/service/sports/")

    assert r.status_code == 200, f"Expected HTTP 200, got {r.status_code}"
    body_len = len(r.text)
    assert body_len > 500, f"Response too short ({body_len} chars) -- probably an error page"
    info(f"HTTP {r.status_code}  |  HTML length: {body_len:,} chars")
    ok("THI sports page reachable")


# =========================================================================
# 12. OPAC Library -- reachability ping
# =========================================================================
async def test_opac_reachability():
    import httpx

    async with httpx.AsyncClient(timeout=15, follow_redirects=True) as client:
        r = await client.get("https://opac.ku.de/")

    assert r.status_code in range(200, 400), \
        f"Expected HTTP 2xx/3xx, got {r.status_code}"
    info(f"HTTP {r.status_code}  |  content length: {len(r.text):,} chars")
    ok("OPAC library (opac.ku.de) reachable")


# =========================================================================
# 13. Playwright Chromium -- headless launch sanity check
# =========================================================================
async def test_playwright_chromium():
    from playwright.async_api import async_playwright

    async with async_playwright() as p:
        try:
            browser = await p.chromium.launch(headless=True)
        except Exception as e:
            if "Executable doesn't exist" in str(e) or "browserType.launch" in str(e):
                raise AssertionError(
                    "Chromium binary not installed. "
                    "Run: python -m playwright install chromium"
                ) from e
            raise

        version = browser.version
        page = await browser.new_page()
        await page.goto("about:blank")
        title = await page.title()
        await browser.close()

    info(f"Chromium version: {version}")
    ok(f"Playwright launched headless Chromium successfully (page title: '{title}')")


# =========================================================================
# 14. Moodle via Playwright SSO -- real login + dashboard scrape
#     Runs only when THI_USERNAME and (MOODLE_PASSWORD or THI_PASSWORD) are
#     set. This is the confirmed working path for Moodle data; test #4
#     (WS token) is blocked by THI's SSO-only policy.
# =========================================================================
async def test_moodle_playwright_sso():
    from agent.browser import moodle_get_courses

    username = os.environ["THI_USERNAME"].lower().replace("@thi.de", "").strip()
    password = os.environ.get("MOODLE_PASSWORD") or os.environ["THI_PASSWORD"]

    courses = await moodle_get_courses(username, password)
    assert isinstance(courses, list), \
        f"Expected list of courses, got {type(courses).__name__}"
    assert len(courses) > 0, "No courses returned from Moodle dashboard"

    info(f"Courses returned: {len(courses)}")
    first = courses[0]
    assert "name" in first and "url" in first, \
        f"Unexpected course shape: {first}"
    ok(f"course[0]: '{first['name']}' -> {first['url']}")
    ok("Moodle Playwright SSO scrape successful")


# =========================================================================
# 15. fetch_mcp -- uvx mcp-server-fetch
#     Anthropic reference server that converts any URL to markdown. No key.
# =========================================================================
async def test_fetch_mcp():
    info("Spawning 'uvx mcp-server-fetch' (first run may download package)...")
    tools = await _probe_mcp_server("uvx", ["mcp-server-fetch"])
    assert tools, "MCP handshake succeeded but server exposed no tools"
    tool_names = [t.name for t in tools]
    info(f"MCP tools exposed: {len(tools)} ({', '.join(tool_names[:5])})")
    assert any("fetch" in n.lower() for n in tool_names), \
        f"Expected a 'fetch' tool, got: {tool_names}"
    ok("fetch_mcp reachable -- handshake + tool list successful")


# =========================================================================
# 16. wikipedia_mcp -- uvx wikipedia-mcp
#     Rudra-ravi/wikipedia-mcp; multi-language Wikipedia search/summary.
# =========================================================================
async def test_wikipedia_mcp():
    info("Spawning 'uvx wikipedia-mcp' (first run may download package)...")
    tools = await _probe_mcp_server("uvx", ["wikipedia-mcp"])
    assert tools, "MCP handshake succeeded but server exposed no tools"
    tool_names = [t.name for t in tools]
    info(f"MCP tools exposed: {len(tools)} ({', '.join(tool_names[:5])})")
    assert any(
        kw in n.lower()
        for n in tool_names
        for kw in ("search", "summary", "article", "wikipedia")
    ), f"Expected a Wikipedia-ish tool, got: {tool_names}"
    ok("wikipedia_mcp reachable -- handshake + tool list successful")


# =========================================================================
# 17. arxiv_mcp -- uvx arxiv-mcp-server
#     blazickjp/arxiv-mcp-server; search and download arXiv papers.
# =========================================================================
async def test_arxiv_mcp():
    info("Spawning 'uvx arxiv-mcp-server' (first run may download package)...")
    tools = await _probe_mcp_server("uvx", ["arxiv-mcp-server"])
    assert tools, "MCP handshake succeeded but server exposed no tools"
    tool_names = [t.name for t in tools]
    info(f"MCP tools exposed: {len(tools)} ({', '.join(tool_names[:5])})")
    assert any("search" in n.lower() or "paper" in n.lower() for n in tool_names), \
        f"Expected a paper-search tool, got: {tool_names}"
    ok("arxiv_mcp reachable -- handshake + tool list successful")


# =========================================================================
# 18. youtube_transcript_mcp -- npx @kimtaeyoon83/mcp-server-youtube-transcript
#     Node-based server; extracts transcripts via unofficial YouTube captions
#     endpoint (no Google API key required).
# =========================================================================
async def test_youtube_transcript_mcp():
    info("Spawning 'npx -y @kimtaeyoon83/mcp-server-youtube-transcript' "
         "(first run may download package)...")
    tools = await _probe_mcp_server(
        "npx", ["-y", "@kimtaeyoon83/mcp-server-youtube-transcript"]
    )
    assert tools, "MCP handshake succeeded but server exposed no tools"
    tool_names = [t.name for t in tools]
    info(f"MCP tools exposed: {len(tools)} ({', '.join(tool_names[:5])})")
    assert any("transcript" in n.lower() for n in tool_names), \
        f"Expected a transcript tool, got: {tool_names}"
    ok("youtube_transcript_mcp reachable -- handshake + tool list successful")


# =========================================================================
# 19. brave_search_mcp -- npx @modelcontextprotocol/server-brave-search
#     Requires BRAVE_API_KEY (free tier at api.search.brave.com).
# =========================================================================
async def test_brave_search_mcp():
    api_key = os.environ["BRAVE_API_KEY"]
    info("Spawning 'npx -y @modelcontextprotocol/server-brave-search' "
         "(first run may download package)...")
    tools = await _probe_mcp_server(
        "npx",
        ["-y", "@modelcontextprotocol/server-brave-search"],
        env={"BRAVE_API_KEY": api_key},
    )
    assert tools, "MCP handshake succeeded but server exposed no tools"
    tool_names = [t.name for t in tools]
    info(f"MCP tools exposed: {len(tools)} ({', '.join(tool_names[:5])})")
    assert any("brave" in n.lower() or "search" in n.lower() for n in tool_names), \
        f"Expected a Brave/search tool, got: {tool_names}"
    ok("brave_search_mcp reachable -- handshake + tool list successful")


# =========================================================================
# 20. Agent-side Phase 1 smokes -- gated by RUN_AGENT_SMOKE=1
# =========================================================================
async def test_neuland_tools_respond():
    """Direct-invoke each Neuland tool; assert they return structured data."""
    from agent.neuland import (
        get_announcements,
        get_campus_events,
        get_career_events,
        get_mensa_menu,
        get_university_sports,
    )

    menu = await get_mensa_menu.ainvoke({})
    assert isinstance(menu, list), f"mensa: expected list, got {type(menu).__name__}"
    info(f"mensa: {len(menu)} day(s) published")

    sports = await get_university_sports.ainvoke({})
    assert isinstance(sports, list), "sports: expected list"
    info(f"sports: {len(sports)} entries")

    events = await get_campus_events.ainvoke({})
    assert isinstance(events, list), "events: expected list"
    info(f"neuland events: {len(events)} entries")

    ann = await get_announcements.ainvoke({})
    assert isinstance(ann, list), "announcements: expected list"
    info(f"announcements: {len(ann)} entries")

    career = await get_career_events.ainvoke({})
    assert isinstance(career, list), "career: expected list"
    info(f"career events: {len(career)} entries")

    ok("Neuland tools all responded with valid shapes")


async def test_moodle_tools_respond():
    """Run get_moodle_courses via the LangChain tool wrapper (SSO + scrape)."""
    from agent.moodle_tools import get_moodle_courses

    result = await get_moodle_courses.ainvoke({})
    if isinstance(result, dict) and "error" in result:
        raise AssertionError(
            f"moodle tool returned an error: {result.get('error')} "
            f"(source={result.get('source')}) -- hint: {result.get('hint')}"
        )
    assert isinstance(result, list), f"expected list, got {type(result).__name__}"
    info(f"moodle courses: {len(result)}")
    if result:
        info(f"first course: {result[0].get('name', '?')}")
    ok("Moodle get_moodle_courses tool succeeded")


async def test_agent_routes_to_neuland():
    """Live agent end-to-end: build_agent + Bedrock + Neuland tool call."""
    from agent.graph import build_agent

    agent = build_agent()
    result = await agent.ainvoke(
        {
            "messages": [
                {
                    "role": "user",
                    "content": (
                        "What's on today's mensa menu at THI Ingolstadt? "
                        "Pick three dishes and include their student prices."
                    ),
                }
            ]
        }
    )
    messages = result.get("messages", [])
    assert messages, "agent returned no messages"
    reply = messages[-1].content if hasattr(messages[-1], "content") else ""
    if isinstance(reply, list):
        reply = " ".join(
            chunk.get("text", "") for chunk in reply if isinstance(chunk, dict)
        )
    assert isinstance(reply, str) and reply.strip(), f"empty reply: {reply!r}"
    info(f"agent reply preview: {reply[:160].replace(chr(10), ' ')}...")
    # Heuristic: the answer should mention at least one common menu signal.
    lowered = reply.lower()
    assert any(
        token in lowered
        for token in ("euro", "eur", "\u20ac", "student", "mensa", "preis", "price")
    ), "agent reply didn't reference any menu/price field"
    ok("Agent routed to Neuland and returned a price-aware answer")


# =========================================================================
# main -- orchestrate all tests
# =========================================================================
async def main():
    print(f"\n{BOLD}{CYAN}{'=' * 60}{RESET}")
    print(f"{BOLD}{CYAN}  Uni-Co API Connectivity Test{RESET}")
    print(f"{BOLD}{CYAN}  {date.today().isoformat()}{RESET}")
    print(f"{BOLD}{CYAN}{'=' * 60}{RESET}")

    has_thi_creds = bool(os.environ.get("THI_USERNAME") and os.environ.get("THI_PASSWORD"))
    has_thi_api_key = bool(THI_API_KEY)
    has_aws_creds = bool(
        os.environ.get("AWS_ACCESS_KEY_ID")
        and os.environ.get("AWS_SECRET_ACCESS_KEY")
    )
    has_elevenlabs = bool(os.environ.get("ELEVENLABS_API_KEY"))
    has_google = bool(os.environ.get("GOOGLE_API_KEY"))

    # --- THI reachability (always runs -- works even without X-API-KEY) ---
    await run_test("1.  THI hiplan.thi.de -- reachability", test_thi_reachability())

    # --- THI authenticated login (needs X-API-KEY from Neuland + credentials) ---
    if not has_thi_api_key:
        skip("2.  THI -- authenticated login",
             "THI_API_KEY not set -- Neuland X-API-KEY not yet available")
    elif not has_thi_creds:
        skip("2.  THI -- authenticated login",
             "set THI_USERNAME and THI_PASSWORD env vars")
    else:
        await run_test("2.  THI -- login + persdata + stpl + logout", test_thi_authenticated())

    # --- Moodle reachability (always runs) ---
    await run_test("3.  Moodle moodle.thi.de -- reachability", test_moodle_reachability())

    # --- Moodle authenticated (needs credentials; separate from X-API-KEY) ---
    if has_thi_creds:
        await run_test("4.  Moodle -- token + site info", test_moodle_authenticated())
    else:
        skip("4.  Moodle -- authenticated login",
             "set THI_USERNAME and THI_PASSWORD env vars")

    await run_test("5.  Neuland GraphQL -- food + sports", test_neuland_graphql())

    await run_test("6.  Campus Life Events REST", test_campus_life_events())

    await run_test("7.  Microsoft Graph -- reachability + OIDC", test_graph_reachability())

    # --- credentialed cloud provider tests ---
    if has_aws_creds:
        try:
            import boto3  # noqa: F401
            await run_test("8.  AWS Bedrock -- list_foundation_models", test_aws_bedrock())
        except ImportError:
            skip("8.  AWS Bedrock", "boto3 not installed (pip install boto3)")
    else:
        skip("8.  AWS Bedrock", "set AWS_ACCESS_KEY_ID, AWS_SECRET_ACCESS_KEY, and AWS_DEFAULT_REGION env vars")

    if has_elevenlabs:
        await run_test("9.  ElevenLabs -- voices", test_elevenlabs())
    else:
        skip("9.  ElevenLabs", "set ELEVENLABS_API_KEY env var")

    if has_google:
        await run_test("10. Google Gemini -- models", test_google_gemini())
    else:
        skip("10. Google Gemini", "set GOOGLE_API_KEY env var")

    # --- always-on misc reachability ---
    await run_test("11. THI Sports HTML page", test_thi_sports_page())

    await run_test("12. OPAC Library -- reachability", test_opac_reachability())

    # --- Playwright ---
    try:
        import playwright  # noqa: F401
        await run_test("13. Playwright Chromium -- headless launch", test_playwright_chromium())

        # --- Moodle via Playwright SSO (confirmed working path) ---
        if has_thi_creds:
            await run_test(
                "14. Moodle via Playwright SSO -- login + dashboard scrape",
                test_moodle_playwright_sso(),
            )
        else:
            skip(
                "14. Moodle via Playwright SSO",
                "set THI_USERNAME and (MOODLE_PASSWORD or THI_PASSWORD) env vars",
            )
    except ImportError:
        skip("13. Playwright Chromium", "playwright not installed (pip install playwright)")
        skip("14. Moodle via Playwright SSO", "playwright not installed (pip install playwright)")

    # --- MCP servers (section 1.4 -- off-campus read tools) ---
    has_uvx = bool(shutil.which("uvx"))
    has_npx = bool(shutil.which("npx"))
    has_brave = bool(os.environ.get("BRAVE_API_KEY"))

    try:
        import langchain_mcp_adapters  # noqa: F401
        import mcp  # noqa: F401
        mcp_ready = True
    except ImportError:
        mcp_ready = False

    mcp_install_hint = (
        "langchain-mcp-adapters / mcp not installed "
        "(pip install langchain-mcp-adapters mcp)"
    )
    uvx_hint = "uvx not on PATH -- install uv: https://docs.astral.sh/uv/"
    npx_hint = "npx not on PATH -- install Node.js: https://nodejs.org/"

    if not mcp_ready:
        skip("15. fetch_mcp -- uvx mcp-server-fetch", mcp_install_hint)
        skip("16. wikipedia_mcp -- uvx wikipedia-mcp", mcp_install_hint)
        skip("17. arxiv_mcp -- uvx arxiv-mcp-server", mcp_install_hint)
        skip("18. youtube_transcript_mcp -- npx mcp-server-youtube-transcript", mcp_install_hint)
        skip("19. brave_search_mcp -- npx server-brave-search", mcp_install_hint)
    else:
        if has_uvx:
            await run_test("15. fetch_mcp -- uvx mcp-server-fetch", test_fetch_mcp())
            await run_test("16. wikipedia_mcp -- uvx wikipedia-mcp", test_wikipedia_mcp())
            await run_test("17. arxiv_mcp -- uvx arxiv-mcp-server", test_arxiv_mcp())
        else:
            skip("15. fetch_mcp -- uvx mcp-server-fetch", uvx_hint)
            skip("16. wikipedia_mcp -- uvx wikipedia-mcp", uvx_hint)
            skip("17. arxiv_mcp -- uvx arxiv-mcp-server", uvx_hint)

        if has_npx:
            await run_test(
                "18. youtube_transcript_mcp -- npx mcp-server-youtube-transcript",
                test_youtube_transcript_mcp(),
            )
        else:
            skip("18. youtube_transcript_mcp -- npx mcp-server-youtube-transcript", npx_hint)

        if not has_npx:
            skip("19. brave_search_mcp -- npx server-brave-search", npx_hint)
        elif not has_brave:
            skip("19. brave_search_mcp -- npx server-brave-search",
                 "BRAVE_API_KEY not set -- get a free key at https://api.search.brave.com/")
        else:
            await run_test(
                "19. brave_search_mcp -- npx server-brave-search",
                test_brave_search_mcp(),
            )

    # --- Phase 1 agent-side smokes (opt-in via RUN_AGENT_SMOKE=1) ---
    if os.environ.get("RUN_AGENT_SMOKE") == "1":
        await run_test(
            "20. Agent tools -- neuland tools respond",
            test_neuland_tools_respond(),
        )
        if has_thi_creds:
            await run_test(
                "21. Agent tools -- moodle tools respond",
                test_moodle_tools_respond(),
            )
        else:
            skip(
                "21. Agent tools -- moodle tools respond",
                "set THI_USERNAME and THI_PASSWORD env vars",
            )
        if has_aws_creds:
            await run_test(
                "22. Agent graph -- end-to-end mensa query",
                test_agent_routes_to_neuland(),
            )
        else:
            skip(
                "22. Agent graph -- end-to-end mensa query",
                "AWS credentials missing (need Bedrock for build_agent)",
            )
    else:
        skip("20. Agent tools -- neuland tools respond",  "set RUN_AGENT_SMOKE=1")
        skip("21. Agent tools -- moodle tools respond",   "set RUN_AGENT_SMOKE=1")
        skip("22. Agent graph -- end-to-end mensa query", "set RUN_AGENT_SMOKE=1")

    # --- summary ---
    passed = sum(1 for v in results.values() if v is True)
    failed = sum(1 for v in results.values() if v is False)
    skipped = sum(1 for v in results.values() if v is None)
    total = len(results)

    print(f"\n{BOLD}{'=' * 60}{RESET}")
    print(f"{BOLD}  Summary ({total} tests){RESET}")
    print(f"{BOLD}{'=' * 60}{RESET}")
    print(f"  {GREEN}{passed:>2} passed{RESET}  |  "
          f"{RED}{failed:>2} failed{RESET}  |  "
          f"{YELLOW}{skipped:>2} skipped{RESET}")

    if failed:
        print(f"\n  {RED}Failed tests:{RESET}")
        for name, val in results.items():
            if val is False:
                print(f"    {RED}[FAIL]{RESET}  {name}")

    if skipped:
        print(f"\n  {YELLOW}Skipped tests (set env vars to enable):{RESET}")
        for name, val in results.items():
            if val is None:
                print(f"    {YELLOW}[SKIP]{RESET}  {name}")

    print()
    sys.exit(1 if failed else 0)


if __name__ == "__main__":
    asyncio.run(main())
