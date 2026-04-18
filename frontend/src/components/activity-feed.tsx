"use client"

import { useState } from "react"
import { motion, AnimatePresence, LayoutGroup } from "framer-motion"
import { createPortal } from "react-dom"
import { useSceneStore } from "@/lib/scene-store"
import { TOOL_TO_CARD } from "@/lib/agent-events"
import type { ToolHistoryEntry, SceneCard } from "@/lib/agent-events"

const CARD_ICONS: Record<SceneCard, string> = {
  mensa: "🍽",
  sports: "⚽",
  moodle: "📚",
  notes: "📝",
  events: "📅",
  thi: "🔒",
}

function fmt(date: Date) {
  return date.toLocaleTimeString("de-DE", { hour: "2-digit", minute: "2-digit", second: "2-digit" })
}

interface DrawerProps {
  entry: ToolHistoryEntry
  onClose: () => void
}

function Drawer({ entry, onClose }: DrawerProps) {
  if (typeof document === "undefined") return null
  const color = entry.status === "success" ? "#AAFF00" : "#FF4444"
  const backdrop: React.CSSProperties = {
    position: "fixed", inset: 0, background: "rgba(0,0,0,0.6)", zIndex: 8000,
  }
  const panel: React.CSSProperties = {
    position: "fixed", bottom: 0, left: 0, right: 0, maxHeight: "60vh",
    background: "#0A0A1E", borderTop: "1px solid #1A1A3E",
    borderRadius: "12px 12px 0 0", zIndex: 8001, overflow: "auto", padding: 20,
  }
  const pre: React.CSSProperties = {
    background: "#050510", border: "1px solid #1A1A3E", borderRadius: 4,
    padding: 8, fontSize: 11, margin: 0, whiteSpace: "pre-wrap", wordBreak: "break-all",
  }
  return createPortal(
    <AnimatePresence>
      <motion.div key="backdrop" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} onClick={onClose} style={backdrop} />
      <motion.div key="panel" initial={{ y: "100%" }} animate={{ y: 0 }} exit={{ y: "100%" }} transition={{ type: "spring", damping: 28, stiffness: 260 }} style={panel}>
        <div style={{ display: "flex", justifyContent: "space-between", marginBottom: 12 }}>
          <span style={{ fontFamily: "JetBrains Mono, monospace", fontSize: 14, fontWeight: 700, color }}>
            {entry.status === "success" ? "✓" : "✗"} {entry.tool}
          </span>
          <button onClick={onClose} style={{ background: "transparent", border: "none", color: "#666", cursor: "pointer", fontSize: 18 }}>×</button>
        </div>
        <div style={{ fontFamily: "JetBrains Mono, monospace", fontSize: 11, color: "#555577", marginBottom: 8 }}>
          {fmt(entry.timestamp)} · {entry.duration_ms}ms
        </div>
        {entry.input !== undefined && (
          <div style={{ marginBottom: 12 }}>
            <div style={{ color: "#333355", fontSize: 10, fontFamily: "JetBrains Mono, monospace", marginBottom: 4 }}>INPUT</div>
            <pre style={{ ...pre, color: "#888888" }}>{JSON.stringify(entry.input, null, 2)}</pre>
          </div>
        )}
        {entry.output !== undefined && (
          <div>
            <div style={{ color: "#333355", fontSize: 10, fontFamily: "JetBrains Mono, monospace", marginBottom: 4 }}>OUTPUT</div>
            <pre style={{ ...pre, color: "#AAAAAA" }}>
              {typeof entry.output === "string" ? entry.output : JSON.stringify(entry.output, null, 2)}
            </pre>
          </div>
        )}
      </motion.div>
    </AnimatePresence>,
    document.body
  )
}

export default function ActivityFeed() {
  const toolHistory = useSceneStore((s) => s.toolHistory)
  const [selected, setSelected] = useState<ToolHistoryEntry | null>(null)
  const items = toolHistory.slice(-100)

  const strip: React.CSSProperties = {
    height: 52, flexShrink: 0, background: "#050510", borderTop: "1px solid #1A1A3E",
    display: "flex", alignItems: "center", gap: 6, padding: "0 12px",
    overflowX: "auto", overflowY: "hidden",
  }

  return (
    <>
      <div style={strip}>
        {items.length === 0 ? (
          <span style={{ color: "#222244", fontFamily: "JetBrains Mono, monospace", fontSize: 11, whiteSpace: "nowrap" }}>
            no activity yet
          </span>
        ) : (
          <LayoutGroup>
            {items.map((entry) => {
              const card = TOOL_TO_CARD[entry.tool as keyof typeof TOOL_TO_CARD] ?? null
              const icon = card ? CARD_ICONS[card] : "🔧"
              const ok = entry.status === "success"
              const dotColor = ok ? "#AAFF00" : "#FF4444"
              const pill: React.CSSProperties = {
                display: "flex", alignItems: "center", gap: 5,
                background: "rgba(255,255,255,0.03)",
                border: "1px solid " + dotColor + "33",
                borderRadius: 99, padding: "3px 10px",
                cursor: "pointer", whiteSpace: "nowrap", flexShrink: 0, height: 28,
              }
              return (
                <motion.button layout key={entry.id} initial={{ opacity: 0, x: 20 }} animate={{ opacity: 1, x: 0 }} transition={{ duration: 0.2 }} onClick={() => setSelected(entry)} style={pill}>
                  <span style={{ width: 6, height: 6, borderRadius: "50%", background: dotColor, flexShrink: 0 }} />
                  <span style={{ fontSize: 12, lineHeight: 1 }}>{icon}</span>
                  <span style={{ fontFamily: "JetBrains Mono, monospace", fontSize: 11, color: "#AAAAAA" }}>{entry.tool}</span>
                  {entry.duration_ms > 0 && (
                    <span style={{ fontFamily: "JetBrains Mono, monospace", fontSize: 10, color: "#555577" }}>{entry.duration_ms}ms</span>
                  )}
                  <span style={{ fontFamily: "JetBrains Mono, monospace", fontSize: 10, color: "#333355" }}>{fmt(entry.timestamp)}</span>
                </motion.button>
              )
            })}
          </LayoutGroup>
        )}
      </div>
      {selected && <Drawer entry={selected} onClose={() => setSelected(null)} />}
    </>
  )
}
