"use client"

export default function ActivityFeed() {
  return (
    <div
      style={{
        height: 52,
        background: "#050510",
        borderTop: "1px solid #1A1A3E",
        display: "flex",
        alignItems: "center",
        padding: "0 16px",
        flexShrink: 0,
        overflowX: "auto",
        overflowY: "hidden",
      }}
    >
      <span style={{ color: "#333355", fontFamily: "JetBrains Mono, monospace", fontSize: 11 }}>
        activity feed
      </span>
    </div>
  )
}
