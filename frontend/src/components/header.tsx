"use client"

import { useSceneStore } from "@/lib/scene-store"
import { useState, useEffect } from "react"

const STATUS_PILLS = [
  { label: "Neuland", color: "#AAFF00", bg: "rgba(170,255,0,0.1)" },
  { label: "Moodle",  color: "#AAFF00", bg: "rgba(170,255,0,0.1)" },
  { label: "THI API", color: "#FFD700", bg: "rgba(255,215,0,0.1)", text: "Pending Key" },
] as const

const DEMO_MODE = process.env.NEXT_PUBLIC_DEMO_MODE === "true"

function useCurrentTime() {
  const [time, setTime] = useState("")
  useEffect(() => {
    const fmt = () => new Date().toLocaleTimeString("de-DE", { hour: "2-digit", minute: "2-digit" })
    setTime(fmt())
    const id = setInterval(() => setTime(fmt()), 60_000)
    return () => clearInterval(id)
  }, [])
  return time
}

export default function Header() {
  const isThinking = useSceneStore((s) => s.isThinking)
  const notesOpen = useSceneStore((s) => s.notesOpen)
  const notesNotification = useSceneStore((s) => s.notesNotification)
  const toggleNotes = useSceneStore((s) => s.toggleNotes)
  const toggleHelp = useSceneStore((s) => s.toggleHelp)
  const lastToolTime = useSceneStore((s) => s.lastToolTime)
  const logseqEnabled = process.env.NEXT_PUBLIC_LOGSEQ_ENABLED === "true"
  const currentTime = useCurrentTime()
  const [hoveredPill, setHoveredPill] = useState<string | null>(null)

  // Check if a pill was used within last 60 seconds
  const isRecentlyActive = (label: string): boolean => {
    const toolMap: Record<string, string[]> = {
      Neuland: ["get_mensa_menu", "get_sports_offerings", "get_server_time"],
      Moodle: ["get_moodle_courses", "get_moodle_assignments", "get_moodle_calendar"],
      "THI API": [],
    }
    const tools = toolMap[label] ?? []
    const now = Date.now()
    return tools.some((t) => {
      const d = lastToolTime[t]
      return d && now - d.getTime() < 60_000
    })
  }

  const getLastUsed = (label: string): string | null => {
    const toolMap: Record<string, string[]> = {
      Neuland: ["get_mensa_menu", "get_sports_offerings", "get_server_time"],
      Moodle: ["get_moodle_courses", "get_moodle_assignments", "get_moodle_calendar"],
      "THI API": [],
    }
    const tools = toolMap[label] ?? []
    let latest: Date | null = null
    for (const t of tools) {
      const d = lastToolTime[t]
      if (d && (!latest || d > latest)) latest = d
    }
    return latest
      ? latest.toLocaleTimeString("de-DE", { hour: "2-digit", minute: "2-digit" })
      : null
  }

  return (
    <header
      style={{
        position: "relative",
        height: 48,
        flexShrink: 0,
        background: "#0A0A14",
        borderBottom: "1px solid #1A1A3E",
        display: "flex",
        alignItems: "center",
        justifyContent: "space-between",
        padding: "0 16px",
        zIndex: 60,
      }}
    >
      {/* Logo + thinking dot */}
      <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
        <span
          style={{
            fontFamily: "JetBrains Mono, monospace",
            fontSize: 18,
            fontWeight: 700,
            color: "#AAFF00",
            letterSpacing: "0.05em",
          }}
        >
          UNI-CO
        </span>
        {/* v2.0 badge */}
        <span
          style={{
            fontFamily: "JetBrains Mono, monospace",
            fontSize: 10,
            color: "#AAFF00",
            opacity: 0.6,
            marginLeft: -2,
          }}
        >
          v2.0
        </span>
        <span
          style={{
            fontFamily: "JetBrains Mono, monospace",
            fontSize: 10,
            color: "#555",
            marginLeft: 4,
          }}
        >
          THI Ingolstadt
        </span>

        {/* Thinking indicator */}
        <div style={{ position: "relative", width: 12, height: 12, marginLeft: 4 }}>
          <span
            style={{
              position: "absolute",
              inset: 2,
              borderRadius: "50%",
              background: "#AAFF00",
              opacity: isThinking ? 1 : 0.2,
            }}
          />
          {isThinking && (
            <span
              style={{
                position: "absolute",
                inset: 0,
                borderRadius: "50%",
                border: "2px solid transparent",
                borderTopColor: "#AAFF00",
                animation: "spin-arc 0.8s linear infinite",
              }}
            />
          )}
        </div>
      </div>

      {/* Status pills + time */}
      <div style={{ display: "flex", gap: 6, alignItems: "center" }}>
        {/* DEMO pill */}
        {DEMO_MODE && (
          <span
            style={{
              fontFamily: "JetBrains Mono, monospace",
              fontSize: 11,
              color: "#FF8C00",
              background: "rgba(255,140,0,0.15)",
              border: "1px solid rgba(255,140,0,0.4)",
              borderRadius: 99,
              padding: "2px 8px",
            }}
          >
            DEMO
          </span>
        )}

        {STATUS_PILLS.map((pill) => {
          const active = isRecentlyActive(pill.label)
          const lastUsed = getLastUsed(pill.label)
          return (
            <div
              key={pill.label}
              style={{ position: "relative" }}
              onMouseEnter={() => setHoveredPill(pill.label)}
              onMouseLeave={() => setHoveredPill(null)}
            >
              <span
                style={{
                  fontFamily: "JetBrains Mono, monospace",
                  fontSize: 11,
                  color: pill.color,
                  background: pill.bg,
                  border: `1px solid ${pill.color}33`,
                  borderRadius: 99,
                  padding: "2px 8px",
                  whiteSpace: "nowrap",
                  cursor: "default",
                  boxShadow: active ? `0 0 6px ${pill.color}66` : "none",
                  transition: "box-shadow 0.3s",
                }}
              >
                {"text" in pill ? `${pill.label} - ${pill.text}` : `* ${pill.label}`}
              </span>
              {/* Tooltip */}
              {hoveredPill === pill.label && (
                <div
                  style={{
                    position: "absolute",
                    bottom: "calc(100% + 6px)",
                    right: 0,
                    background: "#0A0A1E",
                    border: "1px solid #1A1A3E",
                    borderRadius: 4,
                    padding: "4px 8px",
                    fontFamily: "JetBrains Mono, monospace",
                    fontSize: 10,
                    color: "#888",
                    whiteSpace: "nowrap",
                    zIndex: 999,
                    pointerEvents: "none",
                  }}
                >
                  {lastUsed ? `Zuletzt: ${lastUsed}` : "Noch nicht verwendet"}
                </div>
              )}
            </div>
          )
        })}

        {logseqEnabled && (
          <span
            style={{
              fontFamily: "JetBrains Mono, monospace",
              fontSize: 11,
              color: "#AAFF00",
              background: "rgba(170,255,0,0.1)",
              border: "1px solid #AAFF0033",
              borderRadius: 99,
              padding: "2px 8px",
            }}
          >
            * Logseq
          </span>
        )}

        <button
          onClick={toggleNotes}
          title="Notes (Logseq)"
          style={{
            width: 32,
            height: 32,
            border: "1px solid rgba(139,92,246,0.4)",
            borderRadius: 8,
            background: notesOpen ? "rgba(139,92,246,0.15)" : "transparent",
            color: "#C4B5FD",
            display: "grid",
            placeItems: "center",
            cursor: "pointer",
            position: "relative",
            marginLeft: 4,
          }}
        >
          <span style={{ fontSize: 14, lineHeight: 1 }}>🧠</span>
          {notesNotification && !notesOpen && (
            <span
              style={{
                position: "absolute",
                right: 5,
                top: 5,
                width: 7,
                height: 7,
                borderRadius: "50%",
                background: "#8B5CF6",
                boxShadow: "0 0 8px rgba(139,92,246,0.9)",
              }}
            />
          )}
        </button>

        <button
          onClick={toggleHelp}
          title="Help (?)"
          style={{
            width: 28,
            height: 28,
            borderRadius: "50%",
            border: "1px solid rgba(255,255,255,0.2)",
            background: "transparent",
            color: "#888",
            fontFamily: "JetBrains Mono, monospace",
            fontSize: 13,
            cursor: "pointer",
            marginLeft: 4,
          }}
          onMouseEnter={(e) => {
            e.currentTarget.style.color = "#fff"
            e.currentTarget.style.borderColor = "rgba(170,255,0,0.4)"
          }}
          onMouseLeave={(e) => {
            e.currentTarget.style.color = "#888"
            e.currentTarget.style.borderColor = "rgba(255,255,255,0.2)"
          }}
        >
          ?
        </button>

        {/* Live clock */}
        {currentTime && (
          <span
            style={{
              fontFamily: "JetBrains Mono, monospace",
              fontSize: 12,
              color: "#555",
              marginLeft: 8,
              minWidth: 36,
              textAlign: "right",
            }}
          >
            {currentTime}
          </span>
        )}
      </div>

      <style>{`
        @keyframes spin-arc {
          from { transform: rotate(0deg); }
          to   { transform: rotate(360deg); }
        }
      `}</style>
    </header>
  )
}
