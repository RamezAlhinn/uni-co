"use client"

import { useState } from "react"
import { motion } from "framer-motion"
import type { SceneCard } from "@/lib/agent-events"
import { TOOL_TO_CARD } from "@/lib/agent-events"

const CARD_ICONS: Record<SceneCard, string> = {
  mensa:  "🍽",
  sports: "⚽",
  moodle: "📚",
  notes:  "📝",
  events: "📅",
  thi:    "🔒",
}

interface ToolCallCardProps {
  toolName: string
  status: "running" | "success" | "error"
  input?: unknown
  output?: unknown
  duration_ms?: number
}

export default function ToolCallCard({ toolName, status, input, output, duration_ms }: ToolCallCardProps) {
  const card = TOOL_TO_CARD[toolName as keyof typeof TOOL_TO_CARD] ?? null
  const icon = card ? CARD_ICONS[card] : "🔧"
  const [expanded, setExpanded] = useState(false)

  return (
    <motion.div
      initial={{ opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.2 }}
      style={{
        background: "#0D0D1F",
        border: "1px solid #1A1A3E",
        borderRadius: 6,
        padding: "8px 12px",
        margin: "4px 0",
        fontFamily: "JetBrains Mono, monospace",
        fontSize: 12,
        cursor: status !== "running" ? "pointer" : "default",
      }}
      onClick={() => status !== "running" && setExpanded((v) => !v)}
    >
      <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
        {/* Icon */}
        <span style={{ fontSize: 14 }}>{icon}</span>

        {/* Status indicator + text */}
        {status === "running" && (
          <>
            <span
              style={{
                width: 8,
                height: 8,
                borderRadius: "50%",
                background: "#AAFF00",
                flexShrink: 0,
                animation: "pulse-dot 1s ease-in-out infinite",
              }}
            />
            <span style={{ color: "#AAAAAA" }}>
              {toolName} <span style={{ color: "#555" }}>running…</span>
            </span>
          </>
        )}
        {status === "success" && (
          <>
            <span style={{ color: "#AAFF00" }}>✓</span>
            <span style={{ color: "#AAFF00" }}>{toolName}</span>
            {duration_ms !== undefined && (
              <span
                style={{
                  marginLeft: "auto",
                  background: "rgba(170,255,0,0.1)",
                  color: "#AAFF00",
                  borderRadius: 4,
                  padding: "1px 6px",
                  fontSize: 10,
                }}
              >
                {duration_ms}ms
              </span>
            )}
          </>
        )}
        {status === "error" && (
          <>
            <span style={{ color: "#FF4444" }}>✗</span>
            <span style={{ color: "#FF4444" }}>{toolName} failed</span>
          </>
        )}
      </div>

      {/* Expanded JSON */}
      {expanded && (status === "success" || status === "error") && (
        <div
          style={{
            marginTop: 8,
            padding: 8,
            background: "rgba(0,0,0,0.4)",
            borderRadius: 4,
            overflowX: "auto",
          }}
        >
          {input !== undefined && (
            <div style={{ marginBottom: 4 }}>
              <span style={{ color: "#555555", fontSize: 10 }}>INPUT</span>
              <pre style={{ color: "#888888", fontSize: 10, margin: "2px 0 0", whiteSpace: "pre-wrap" }}>
                {JSON.stringify(input, null, 2)}
              </pre>
            </div>
          )}
          {output !== undefined && (
            <div>
              <span style={{ color: "#555555", fontSize: 10 }}>OUTPUT</span>
              <pre style={{ color: "#AAAAAA", fontSize: 10, margin: "2px 0 0", whiteSpace: "pre-wrap" }}>
                {typeof output === "string" ? output : JSON.stringify(output, null, 2)}
              </pre>
            </div>
          )}
          {status === "error" && output !== undefined && (
            <pre style={{ color: "#FF4444", fontSize: 10, margin: 0, whiteSpace: "pre-wrap" }}>
              {String(output)}
            </pre>
          )}
        </div>
      )}

      <style>{`
        @keyframes pulse-dot {
          0%, 100% { opacity: 1; transform: scale(1); }
          50% { opacity: 0.4; transform: scale(0.75); }
        }
      `}</style>
    </motion.div>
  )
}
