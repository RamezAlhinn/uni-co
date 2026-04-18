# infra/

Deployment scaffolding for Uni-Co. Empty by design in Phase 0 — the
feasibility report (§Phase 0) recommends **not** hand-rolling CDK/Terraform
at this stage and instead cloning the AWS Labs fullstack template once
the agent is ready to leave localhost.

## When to populate this folder

After `python -m agent` works locally and you are ready for a public URL
(end of Phase 0 / start of Phase 2 demo prep).

## Quickstart

```bash
# From the repo root
git clone https://github.com/awslabs/fullstack-solution-template-for-agentcore.git infra/fullstack
```

The template deploys **Lambda + API Gateway** by default. Two integration
points to check:

1. Point the template's agent module at `agent.server:handler` (the
   `Mangum` wrapper already lives in [agent/server.py](../agent/server.py)
   — install the extra with `pip install -e .[lambda]`).
2. Swap the example Bedrock model ID for `BEDROCK_MODEL` from `.env`
   (currently `eu.anthropic.claude-sonnet-4-20250514-v1:0`).

## When Lambda isn't enough

Lambda has a 15-minute hard timeout and cannot stream indefinitely. For
the Phase 3+ voice and long-session work, swap to **ECS Fargate** as
called out in the report. The same FastAPI app (`agent.server:app`)
runs unchanged.
