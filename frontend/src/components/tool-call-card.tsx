"use client"

import { useState, useEffect, useRef } from "react"
import { motion, AnimatePresence } from "framer-motion"
import type { SceneCard } from "@/lib/agent-events"
import { TOOL_TO_CARD } from "@/lib/agent-events"

const CARD_ICONS: Record<SceneCard, string> = {
  mensa:  "ðŸ½",
  sports: "âš½",
  moodle: "ðŸ“š",
  notes:  "ðŸ“",
  events: "ðŸ“…",
  thi:    "ðŸ”’",
}

// Regex-based JSON syntax highlighter â€” no library needed
function syntaxHighlight(json: string): string {
  return json
    .replace(/("(\\u[a-zA-Z0-9]{4}|\\[^u]|[^\\"])*"(\s*:)?|\b(true|false|null)\b|-?\d+(?:\.\d*)?(?:[eE][+-]?\d+)?)/g, (match) => {
      let cls = "color:#FFB800" // number
      if (/^"/.test(match)) {
        if (/:$/.test(match)) {
          cls = "color:#AAFF00" // key
        } else {
          cls = "color:#CCCCCC" // string
        }
      } else if (/true|false/.test(match)) {
        cls = "color:#AAFF00"
      } else if (/null/.test(match)) {
        cls = "color:#888888"
      }
      return `<span style="${cls}">${match}</span>`
    })
}

interface ToolCallCardProps {
  toolName: string
  status: "running" | "success" | "error"
  input?: unknown
  output?: unknown
  duration_ms?: number
  index?: number
}

export default function ToolCallCard({ toolName, status, input, output, duration_ms, index = 0 }: ToolCallCardProps) {
  const card = TOOL_TO_CARD[toolName as keyof typeof TOOL_TO_CARD] ?? null
  const icon = card ? CARD_ICONS[card] : "ðŸ”§"
  const [expanded, setExpanded] = useState(false)
  const [elapsed, setElapsed] = useState(0)
  const intervalRef = useRef<ReturnType<typeof setInterval> | null>(null)

  // Elapsed timer when running
  useEffect(() => {
    if (status === "running") {
      setElapsed(0)
      intervalRef.current = setInterval(() => setElapsed((e) => e + 100), 100)
    } else {
      if (intervalRef.current) {
        clearInterval(intervalRef.current)
        intervalRef.current = null
      }
    }
    return () => {
      if (intervalRef.current) clearInterval(intervalRef.current)
    }
  }, [status])

  const isError = status === "error"
  const errorMsg = isError && output ? String(output).slice(0, 80) + (String(output).length > 80 ? "â€¦" : "") : ""

  const outputStr = output !== undefined
    ? (typeof output === "string" ? output : JSON.stringify(output, null, 2))
    : ""
  const highlightedOutput = outputStr ? syntaxHighlight(outputStr) : ""

  return (
    <motion.div
      initial={{ opacity: 0, y: 8 }}
      animate={{ opacity: status === "running" ? 1 : 0.95, y: 0 }}
      transition={{ duration: 0.2, delay: index * 0.05 }}
      style={{
        background: isError ? "rgba(255,68,68,0.08)" : "#0D0D1F",
        border: "1px solid #1A1A3E",
        borderLeft: isError ? "3px solid #FF4444" : "1px solid #1A1A3E",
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

        {/* Running state */}
        {status === "running" && (
          <>
            <motion.span
              animate={{ opacity: [1, 0.3, 1] }}
              transition={{ duration: 1, repeat: Infinity, ease: "easeInOut" }}
              style={{
                width: 8,
                height: 8,
                borderRadius: "50%",
                background: "#AAFF00",
                flexShrink: 0,
                display: "inline-block",
              }}
            />
            <span style={{ color: "#AAAAAA" }}>
              {toolName} <span style={{ color: "#555" }}>runningâ€¦</span>
            </span>
            <span style={{ marginLeft: "auto", color: "#555577", fontSize: 10 }}>
              {(elapsed / 1000).toFixed(1)}sâ€¦
            </span>
          </>
        )}

        {/* Success state */}
        {status === "success" && (
          <>
            <motion.span
              initial={{ scale: 0 }}
              animate={{ scale: 1 }}
              transition={{ type: "spring", stiffness: 400, damping: 20 }}
              style={{ color: "#AAFF00" }}
            >
              âœ“
            </motion.span>
            <span style={{ color: "#AAFF00" }}>{toolName}</span>
            {duration_ms !== undefined && (
              <span
                style={{
                  marginLeft: "auto",
                  background: "#AAFF00",
                  color: "#000",
                  borderRadius: 4,
                  padding: "1px 6px",
                  fontSize: 10,
                  fontWeight: 700,
                }}
              >
                {duration_ms}ms
              </span>
            )}
          </>
        )}

        {/* Error state */}
        {status === "error" && (
          <>
            <span style={{ color: "#FF4444" }}>âœ—</span>
            <span style={{ color: "#FF4444" }}>{toolName}</span>
            <span style={{ color: "#FF4444", fontSize: 10, marginLeft: 4, opacity: 0.8 }}>{errorMsg}</span>
          </>
        )}

        {/* Expand toggle for non-running */}
        {status !== "running" && (
          <span style={{ marginLeft: status === "success" && duration_ms !== undefined ? 4 : "auto", color: "#444466", fontSize: 10 }}>
            {expanded ? "â–¾" : "â–¸"} {expanded ? "Hide" : "Show"}
          </span>
        )}
      </div>

      {/* Expanded output */}
      <AnimatePresence>
        {expanded && (status === "success" || status === "error") && (
          <motion.div
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: "auto", opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            transition={{ duration: 0.2 }}
            style={{ overflow: "hidden" }}
          >
            <div style={{ marginTop: 8 }}>
              {input !== undefined && (
                <div style={{ marginBottom: 6 }}>
                  <span style={{ color: "#333355", fontSize: 10 }}>INPUT</span>
                  <pre
                    style={{
                      color: "#888888",
                      fontSize: 10,
                      margin: "2px 0 0",
                      whiteSpace: "pre-wrap",
                      maxHeight: 80,
                      overflowY: "auto",
                    }}
                  >
                    {JSON.stringify(input, null, 2)}
                  </pre>
                </div>
              )}
              {output !== undefined && (
                <div>
                  <span style={{ color: "#333355", fontSize: 10 }}>OUTPUT</span>
                  <pre
                    style={{
                      fontSize: 10,
                      margin: "2px 0 0",
                      whiteSpace: "pre-wrap",
                      maxHeight: 120,
                      overflowY: "auto",
                      background: "rgba(0,0,0,0.3)",
                      borderRadius: 4,
                      padding: "4px 6px",
                    }}
                    dangerouslySetInnerHTML={{ __html: highlightedOutput }}
                  />
                </div>
              )}
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </motion.div>
  )
}
