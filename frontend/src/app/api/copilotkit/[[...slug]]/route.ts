import {
  CopilotRuntime,
  createCopilotEndpoint,
  InMemoryAgentRunner,
} from "@copilotkit/runtime/v2";
import { LangGraphAgent } from "@copilotkit/runtime/langgraph";
import { handle } from "hono/vercel";

function sanitizeAssistantToolCalls(messages: unknown[]): unknown[] {
  const typed = messages as Array<Record<string, unknown>>;
  const resolvedToolCallIds = new Set(
    typed
      .filter((m) => m?.role === "tool" && typeof m?.toolCallId === "string")
      .map((m) => m.toolCallId as string),
  );

  return typed.filter((m) => {
    if (m?.role !== "assistant") return true;
    const toolCalls = m?.toolCalls;
    if (!Array.isArray(toolCalls) || toolCalls.length === 0) return true;
    return toolCalls.every((tc) => {
      const id = (tc as { id?: unknown })?.id;
      return typeof id === "string" && resolvedToolCallIds.has(id);
    });
  });
}

const defaultAgent = new LangGraphAgent({
  deploymentUrl:
    process.env.AGENT_URL ||
    process.env.LANGGRAPH_DEPLOYMENT_URL ||
    "http://localhost:8123",
  graphId: "uni_co",
  langsmithApiKey: process.env.LANGSMITH_API_KEY || "",
});

const runtime = new CopilotRuntime({
  // Keep both IDs to support legacy callers and new default clients.
  agents: { default: defaultAgent, uni_co: defaultAgent },
  runner: new InMemoryAgentRunner(),
  openGenerativeUI: true,
  a2ui: {
    injectA2UITool: false,
  },
  mcpApps: {
    servers: [
      {
        type: "http",
        url: process.env.MCP_SERVER_URL || "https://mcp.excalidraw.com",
        serverId: "example_mcp_app",
      },
    ],
  },
});

const app = createCopilotEndpoint({
  runtime,
  basePath: "/api/copilotkit",
  hooks: {
    onBeforeHandler: async ({ route, request }) => {
      if (route.method !== "agent/run") return;
      const contentType = request.headers.get("content-type") || "";
      if (!contentType.includes("application/json")) return;

      const body = await request.clone().json();
      let changed = false;
      if (Array.isArray(body?.state?.messages)) {
        const sanitized = sanitizeAssistantToolCalls(body.state.messages);
        if (sanitized.length !== body.state.messages.length) {
          body.state.messages = sanitized;
          changed = true;
        }
      }
      if (Array.isArray(body?.messages)) {
        const sanitized = sanitizeAssistantToolCalls(body.messages);
        if (sanitized.length !== body.messages.length) {
          body.messages = sanitized;
          changed = true;
        }
      }

      if (!changed) return;

      const headers = new Headers(request.headers);
      headers.delete("content-length");

      return new Request(request.url, {
        method: request.method,
        headers,
        body: JSON.stringify(body),
      });
    },
  },
});

export const GET = handle(app);
export const POST = handle(app);
