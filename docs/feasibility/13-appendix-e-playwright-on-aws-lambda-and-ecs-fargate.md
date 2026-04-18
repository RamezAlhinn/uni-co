## Appendix E: Playwright on AWS Lambda and ECS Fargate

> Replaces all references to `playwright-aws-lambda` layer throughout this document.
> Verified against official Playwright docs and community sources (April 2026).

---

### E.1 Lambda — Container Image (Correct Approach)

The `playwright-aws-lambda` layer is **unmaintained**. Use a **container image** as a Lambda `DockerImageFunction`.

#### Dockerfile

```dockerfile
# Official Microsoft Playwright Python image — includes Chromium + all OS deps.
# Latest tag: https://playwright.dev/python/docs/docker
FROM mcr.microsoft.com/playwright/python:v1.50.0-noble

WORKDIR /app

# AWS Lambda Runtime Interface Client (required when not using an AWS base image)
RUN pip install awslambdaric

COPY requirements.txt .
RUN pip install -r requirements.txt

# Chromium is pre-installed in the base image; this ensures deps are current
RUN playwright install --with-deps chromium

COPY . .

ENTRYPOINT ["/usr/local/bin/python", "-m", "awslambdaric"]
CMD ["lambda_function.handler"]
```

#### Lambda handler (Python async)

```python
# lambda_function.py
import asyncio
from playwright.async_api import async_playwright

async def run(event):
    async with async_playwright() as p:
        browser = await p.chromium.launch(
            headless=True,
            args=[
                "--disable-gpu",
                "--single-process",      # REQUIRED for Lambda
                "--no-zygote",
                "--no-sandbox",
                "--disable-dev-shm-usage",
                "--disable-setuid-sandbox",
            ],
        )
        page  = await browser.new_page()
        await page.goto(event.get("url", "https://example.com"))
        title = await page.title()
        await browser.close()
        return {"title": title}

def handler(event, context):
    return asyncio.get_event_loop().run_until_complete(run(event))
```

#### CDK deployment

```python
from aws_cdk import aws_lambda as lambda_, Duration

fn = lambda_.DockerImageFunction(
    self, "PlaywrightLambda",
    code=lambda_.DockerImageCode.from_image_asset("./app"),
    memory_size=2048,                           # Chromium needs ≥ 1 GB; 2 GB recommended
    timeout=Duration.seconds(300),
    architecture=lambda_.Architecture.X86_64,   # ARM not yet supported by Playwright
)
```

---

### E.2 ECS Fargate

For the Uni-Co agent backend (streaming, no 15-min Lambda timeout), use Fargate.

#### Dockerfile (no RIC needed)

```dockerfile
FROM mcr.microsoft.com/playwright/python:v1.50.0-noble

WORKDIR /app
COPY requirements.txt .
RUN pip install -r requirements.txt
RUN playwright install --with-deps chromium
COPY . .

CMD ["uvicorn", "main:app", "--host", "0.0.0.0", "--port", "8080"]
```

- `headless=True` is mandatory — Fargate has no display server
- Recommended sizing: **2 vCPU / 4 GB** minimum; **2 vCPU / 8 GB** for heavy Moodle automation

---

### E.3 Known Lambda Cold-Start Issues and Fixes

| Issue | Fix |
|---|---|
| `Target page/context/browser has been closed` | Pass `args=["--single-process", "--no-zygote", "--disable-gpu", "--no-sandbox"]` to `chromium.launch()` directly — do not rely on LangChain's `create_async_playwright_browser` as it does not forward args |
| Cold start 8–15 s | Allocate ≥ 2048 MB RAM (more RAM = more CPU = faster binary load); use a scheduled ping Lambda to keep warm |
| `[Errno 13] Permission denied` on temp files | Set `userDataDir="/tmp/playwright-<uuid>"` in `chromium.launch_persistent_context()` |
| Session lost on cold start | Serialise Playwright storage state to S3; restore via `browser.new_context(storage_state=state)` |

---

### E.4 Playwright async pattern inside LangGraph tools

```python
from playwright.async_api import async_playwright
from langchain_core.tools import tool

@tool
async def moodle_get_courses(username: str, password: str) -> list[dict]:
    async with async_playwright() as p:
        browser = await p.chromium.launch(
            headless=True,
            args=["--disable-gpu", "--single-process", "--no-zygote", "--no-sandbox"],
        )
        page = await browser.new_page()
        await page.goto("https://moodle.thi.de/my/")
        # ... SSO login and extraction ...
        await browser.close()
        return courses
```

> Use `async_playwright` — not the synchronous `sync_playwright` — inside async LangGraph tool functions.

*Appendix E last updated: April 2026*

---
