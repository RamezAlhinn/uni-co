# Bedrock model IDs (snapshot)

- **Generated (UTC):** 2026-04-18 04:25:25Z
- **Region:** `eu-central-1`

Data comes from `ListFoundationModels` and `ListInferenceProfiles` for the
credentials in your environment / `.env`. It is a **catalog** view: enablement
in the Bedrock console and IAM policies still apply when you invoke a model.

For **ChatBedrock Converse** in `eu-central-1`, prefer a **`eu.*` inference profile**
as `BEDROCK_MODEL` unless you know you need a raw foundation model ID.

## STS identity

- **Account:** `<aws-account-id>`
- **ARN:** `arn:aws:iam::<aws-account-id>:user/<iam-user>`

## Inference profile IDs (`BEDROCK_MODEL`)

### `eu.*` (typical for `AWS_DEFAULT_REGION=eu-central-1`)

| Inference profile ID | Status | Underlying models |
| --- | --- | --- |
| `eu.amazon.nova-2-lite-v1:0` | ACTIVE | amazon.nova-2-lite-v1:0 |
| `eu.amazon.nova-lite-v1:0` | ACTIVE | amazon.nova-lite-v1:0 |
| `eu.amazon.nova-micro-v1:0` | ACTIVE | amazon.nova-micro-v1:0 |
| `eu.amazon.nova-pro-v1:0` | ACTIVE | amazon.nova-pro-v1:0 |
| `eu.anthropic.claude-3-7-sonnet-20250219-v1:0` | ACTIVE | anthropic.claude-3-7-sonnet-20250219-v1:0 |
| `eu.anthropic.claude-3-haiku-20240307-v1:0` | ACTIVE | anthropic.claude-3-haiku-20240307-v1:0 |
| `eu.anthropic.claude-3-sonnet-20240229-v1:0` | ACTIVE | anthropic.claude-3-sonnet-20240229-v1:0 |
| `eu.anthropic.claude-haiku-4-5-20251001-v1:0` | ACTIVE | anthropic.claude-haiku-4-5-20251001-v1:0 |
| `eu.anthropic.claude-opus-4-5-20251101-v1:0` | ACTIVE | anthropic.claude-opus-4-5-20251101-v1:0 |
| `eu.anthropic.claude-opus-4-6-v1` | ACTIVE | anthropic.claude-opus-4-6-v1 |
| `eu.anthropic.claude-opus-4-7` | ACTIVE | anthropic.claude-opus-4-7 |
| `eu.anthropic.claude-sonnet-4-20250514-v1:0` | ACTIVE | anthropic.claude-sonnet-4-20250514-v1:0 |
| `eu.anthropic.claude-sonnet-4-5-20250929-v1:0` | ACTIVE | anthropic.claude-sonnet-4-5-20250929-v1:0 |
| `eu.anthropic.claude-sonnet-4-6` | ACTIVE | anthropic.claude-sonnet-4-6 |
| `eu.cohere.embed-v4:0` | ACTIVE | cohere.embed-v4:0 |
| `eu.meta.llama3-2-1b-instruct-v1:0` | ACTIVE | meta.llama3-2-1b-instruct-v1:0 |
| `eu.meta.llama3-2-3b-instruct-v1:0` | ACTIVE | meta.llama3-2-3b-instruct-v1:0 |
| `eu.mistral.pixtral-large-2502-v1:0` | ACTIVE | mistral.pixtral-large-2502-v1:0 |
| `eu.twelvelabs.pegasus-1-2-v1:0` | ACTIVE | twelvelabs.pegasus-1-2-v1:0 |

### `global.*`

| Inference profile ID | Status | Underlying models |
| --- | --- | --- |
| `global.amazon.nova-2-lite-v1:0` | ACTIVE | amazon.nova-2-lite-v1:0 |
| `global.anthropic.claude-haiku-4-5-20251001-v1:0` | ACTIVE | anthropic.claude-haiku-4-5-20251001-v1:0 |
| `global.anthropic.claude-opus-4-5-20251101-v1:0` | ACTIVE | anthropic.claude-opus-4-5-20251101-v1:0 |
| `global.anthropic.claude-opus-4-6-v1` | ACTIVE | anthropic.claude-opus-4-6-v1 |
| `global.anthropic.claude-opus-4-7` | ACTIVE | anthropic.claude-opus-4-7 |
| `global.anthropic.claude-sonnet-4-5-20250929-v1:0` | ACTIVE | anthropic.claude-sonnet-4-5-20250929-v1:0 |
| `global.anthropic.claude-sonnet-4-6` | ACTIVE | anthropic.claude-sonnet-4-6 |
| `global.cohere.embed-v4:0` | ACTIVE | cohere.embed-v4:0 |
| `global.twelvelabs.pegasus-1-2-v1:0` | ACTIVE | twelvelabs.pegasus-1-2-v1:0 |

## Foundation model IDs (direct `modelId`)

Use these when calling on-demand foundation models or when docs refer to the
base `anthropic.*` / `amazon.*` id. Chat via Converse often uses **`eu.*`** profiles above.

| Model ID | Provider | Lifecycle | Inference types |
| --- | --- | --- | --- |
| `amazon.nova-2-lite-v1:0` | Amazon | ACTIVE | INFERENCE_PROFILE |
| `amazon.nova-lite-v1:0` | Amazon | ACTIVE | INFERENCE_PROFILE |
| `amazon.nova-micro-v1:0` | Amazon | ACTIVE | INFERENCE_PROFILE |
| `amazon.nova-pro-v1:0` | Amazon | ACTIVE | INFERENCE_PROFILE |
| `amazon.rerank-v1:0` | Amazon | ACTIVE | ON_DEMAND |
| `amazon.titan-embed-image-v1` | Amazon | ACTIVE | ON_DEMAND |
| `amazon.titan-embed-image-v1:0` | Amazon | ACTIVE | PROVISIONED |
| `amazon.titan-embed-text-v1` | Amazon | ACTIVE | ON_DEMAND |
| `amazon.titan-embed-text-v1:2:8k` | Amazon | ACTIVE |  |
| `amazon.titan-embed-text-v2:0` | Amazon | ACTIVE | ON_DEMAND |
| `anthropic.claude-3-7-sonnet-20250219-v1:0` | Anthropic | LEGACY | INFERENCE_PROFILE |
| `anthropic.claude-3-haiku-20240307-v1:0` | Anthropic | LEGACY | ON_DEMAND, INFERENCE_PROFILE |
| `anthropic.claude-haiku-4-5-20251001-v1:0` | Anthropic | ACTIVE | INFERENCE_PROFILE |
| `anthropic.claude-opus-4-5-20251101-v1:0` | Anthropic | ACTIVE | INFERENCE_PROFILE |
| `anthropic.claude-opus-4-6-v1` | Anthropic | ACTIVE | INFERENCE_PROFILE |
| `anthropic.claude-opus-4-7` | Anthropic | ACTIVE | INFERENCE_PROFILE |
| `anthropic.claude-sonnet-4-20250514-v1:0` | Anthropic | ACTIVE | INFERENCE_PROFILE |
| `anthropic.claude-sonnet-4-5-20250929-v1:0` | Anthropic | ACTIVE | INFERENCE_PROFILE |
| `anthropic.claude-sonnet-4-6` | Anthropic | ACTIVE | INFERENCE_PROFILE |
| `cohere.embed-english-v3` | Cohere | ACTIVE | ON_DEMAND |
| `cohere.embed-multilingual-v3` | Cohere | ACTIVE | ON_DEMAND |
| `cohere.embed-v4:0` | Cohere | ACTIVE | INFERENCE_PROFILE |
| `cohere.rerank-v3-5:0` | Cohere | ACTIVE | ON_DEMAND |
| `meta.llama3-2-1b-instruct-v1:0` | Meta | LEGACY | INFERENCE_PROFILE |
| `meta.llama3-2-3b-instruct-v1:0` | Meta | LEGACY | INFERENCE_PROFILE |
| `minimax.minimax-m2.1` | MiniMax | ACTIVE | ON_DEMAND |
| `minimax.minimax-m2.5` | MiniMax | ACTIVE | ON_DEMAND |
| `mistral.devstral-2-123b` | Mistral AI | ACTIVE | ON_DEMAND |
| `mistral.pixtral-large-2502-v1:0` | Mistral AI | ACTIVE | INFERENCE_PROFILE |
| `nvidia.nemotron-super-3-120b` | NVIDIA | ACTIVE | ON_DEMAND |
| `openai.gpt-oss-120b-1:0` | OpenAI | ACTIVE | ON_DEMAND |
| `openai.gpt-oss-20b-1:0` | OpenAI | ACTIVE | ON_DEMAND |
| `qwen.qwen3-235b-a22b-2507-v1:0` | Qwen | ACTIVE | ON_DEMAND |
| `qwen.qwen3-32b-v1:0` | Qwen | ACTIVE | ON_DEMAND |
| `qwen.qwen3-coder-30b-a3b-v1:0` | Qwen | ACTIVE | ON_DEMAND |
| `twelvelabs.pegasus-1-2-v1:0` | TwelveLabs | ACTIVE | INFERENCE_PROFILE |
| `zai.glm-4.7-flash` | Z.AI | ACTIVE | ON_DEMAND |

## Regenerate

```bash
python scripts/list_bedrock_models.py
```

