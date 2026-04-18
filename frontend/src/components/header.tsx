"use client"

import { useSceneStore } from "@/lib/scene-store"

const STATUS_PILLS = [
  { label: "Neuland", color: "#AAFF00", bg: "rgba(170,255,0,0.1)" },
  { label: "Moodle",  color: "#AAFF00", bg: "rgba(170,255,0,0.1)" },
  { label: "THI API", color: "#FFD700", bg: "rgba(255,215,0,0.1)", text: "Pending Key" },
] as const

export default function Header() {
  const isThinking = useSceneStore((s) => s.isThinking)
  const logseqEnabled = process.env.NEXT_PUBLIC_LOGSEQ_ENABLED === "true"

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
        <span
          style={{
            width: 8,
            height: 8,
            borderRadius: "50%",
            background: "#AAFF00",
            flexShrink: 0,
            opacity: isThinking ? 1 : 0.2,
            animation: isThinking ? "pulse-dot 1s ease-in-out infinite" : "none",
          }}
        />
      </div>

      {/* Status pills */}
      <div style={{ display: "flex", gap: 6, alignItems: "center" }}>
        {STATUS_PILLS.map((pill) => (
          <span
            key={pill.label}
            style={{
              fontFamily: "JetBrains Mono, monospace",
              fontSize: 11,
              color: pill.color,
              background: pill.bg,
              border: `1px solid ${pill.color}33`,
              borderRadius: 99,
              padding: "2px 8px",
              whiteSpace: "nowrap",
            }}
          >
            {"text" in pill ? `${pill.label} — ${pill.text}` : `● ${pill.label}`}
          </span>
        ))}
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
            ● Logseq
          </span>
        )}
      </div>

      <style>{`
        @keyframes pulse-dot {
          0%, 100% { opacity: 1; transform: scale(1); }
          50% { opacity: 0.5; transform: scale(0.75); }
        }
      `}</style>
    </header>
  )
}
