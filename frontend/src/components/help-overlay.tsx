"use client"

import { AnimatePresence, motion } from "framer-motion"
import { useEffect } from "react"
import { useSceneStore } from "@/lib/scene-store"

const DEMO_QUERIES = [
  "Was gibt es heute in der Mensa?",
  "Welche Sportkurse gibt es am Donnerstag?",
  "Zeig mir meine Moodle-Kurse",
  "Melde mich für Volleyball am Donnerstag an",
  "Was sind meine nächsten Deadlines?",
  "Suche in meinen Notizen nach KI",
  "Erstelle eine Notiz: Hackathon Ideen",
]

function sendDemoQuery(query: string) {
  window.dispatchEvent(new CustomEvent("uni-co:demo-query", { detail: query }))
}

function SectionTitle({ children }: { children: string }) {
  return (
    <h3
      style={{
        margin: "0 0 10px",
        color: "#AAFF00",
        fontFamily: "JetBrains Mono, monospace",
        fontSize: 15,
        fontWeight: 700,
      }}
    >
      {children}
    </h3>
  )
}

export default function HelpOverlay() {
  const helpOpen = useSceneStore((s) => s.helpOpen)
  const closeHelp = useSceneStore((s) => s.closeHelp)

  useEffect(() => {
    if (!helpOpen) return
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        closeHelp()
      }
    }
    window.addEventListener("keydown", onKey)
    return () => window.removeEventListener("keydown", onKey)
  }, [helpOpen, closeHelp])

  return (
    <AnimatePresence>
      {helpOpen && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          onClick={closeHelp}
          style={{
            position: "fixed",
            inset: 0,
            zIndex: 120,
            backdropFilter: "blur(8px)",
            background: "rgba(0,0,0,0.92)",
            display: "grid",
            placeItems: "center",
            padding: 20,
          }}
        >
          <motion.div
            initial={{ y: 10, opacity: 0 }}
            animate={{ y: 0, opacity: 1 }}
            exit={{ y: 8, opacity: 0 }}
            transition={{ duration: 0.2 }}
            onClick={(e) => e.stopPropagation()}
            style={{
              width: "100%",
              maxWidth: 800,
              maxHeight: "80vh",
              overflowY: "auto",
              border: "1px solid rgba(170,255,0,0.2)",
              borderRadius: 16,
              padding: 32,
              background: "rgba(5,6,14,0.95)",
            }}
          >
            <header style={{ marginBottom: 20 }}>
              <h2
                style={{
                  margin: 0,
                  color: "#FFFFFF",
                  fontFamily: "Inter, sans-serif",
                  fontSize: 24,
                  fontWeight: 700,
                }}
              >
                Uni-Co - What can I do?
              </h2>
              <p
                style={{
                  margin: "8px 0 0",
                  color: "#555",
                  fontFamily: "JetBrains Mono, monospace",
                  fontSize: 12,
                }}
              >
                Press ? to toggle this help
              </p>
            </header>

            <section style={{ marginBottom: 24 }}>
              <SectionTitle>🎯 Demo Queries</SectionTitle>
              <div style={{ display: "flex", flexWrap: "wrap", gap: 8 }}>
                {DEMO_QUERIES.map((query) => (
                  <button
                    key={query}
                    onClick={() => sendDemoQuery(query)}
                    style={{
                      border: "1px solid rgba(170,255,0,0.6)",
                      borderRadius: 999,
                      background: "#AAFF00",
                      color: "#000000",
                      fontFamily: "JetBrains Mono, monospace",
                      fontSize: 12,
                      padding: "7px 12px",
                      cursor: "pointer",
                    }}
                  >
                    {query}
                  </button>
                ))}
              </div>
            </section>

            <section style={{ marginBottom: 24 }}>
              <SectionTitle>⌨️ Keyboard Shortcuts</SectionTitle>
              <table style={{ width: "100%", borderCollapse: "collapse", fontFamily: "JetBrains Mono, monospace", fontSize: 12 }}>
                <tbody>
                  {[
                    ["Ctrl+1", "Mensa query"],
                    ["Ctrl+2", "Sports query"],
                    ["Ctrl+3", "Moodle courses"],
                    ["Ctrl+4", "Volleyball registration"],
                    ["Ctrl+5", "Deadlines"],
                    ["Ctrl+R", "Reset agent memory"],
                    ["?", "Toggle this help"],
                    ["Esc", "Close modals"],
                  ].map(([k, v]) => (
                    <tr key={k} style={{ borderBottom: "1px solid rgba(255,255,255,0.06)" }}>
                      <td style={{ padding: "8px 10px", color: "#C4B5FD", width: 120 }}>{k}</td>
                      <td style={{ padding: "8px 10px", color: "#BBB" }}>{v}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </section>

            <section style={{ marginBottom: 24 }}>
              <SectionTitle>🏛 Campus Scene</SectionTitle>
              <ul style={{ margin: 0, paddingLeft: 18, color: "#BBB", fontFamily: "JetBrains Mono, monospace", fontSize: 12, lineHeight: 1.8 }}>
                <li>🍽 MENSA (lime) - food and menu data</li>
                <li>⚽ SPORTS (lime) - sports schedule</li>
                <li>📚 MOODLE (lime) - courses and deadlines</li>
                <li>📅 EVENTS (lime) - campus events</li>
                <li>🧠 NOTES (purple) - your personal Logseq notes</li>
                <li>🔒 THI API (red) - locked, pending API key</li>
              </ul>
              <p style={{ margin: "8px 0 0", color: "#888", fontFamily: "JetBrains Mono, monospace", fontSize: 12 }}>
                Cards pulse when the agent uses that data source.
              </p>
            </section>

            <section style={{ marginBottom: 24 }}>
              <SectionTitle>📡 Live Data Sources</SectionTitle>
              <ul style={{ margin: 0, paddingLeft: 18, color: "#BBB", fontFamily: "JetBrains Mono, monospace", fontSize: 12, lineHeight: 1.8 }}>
                <li>✅ Neuland GraphQL - public, no auth</li>
                <li>✅ Moodle SSO - your real courses</li>
                <li>✅ AWS Bedrock Claude Sonnet - AI brain</li>
                <li>🔒 THI REST API - pending Neuland key</li>
                <li>📓 Logseq Notes - set LOGSEQ_GRAPH_PATH</li>
              </ul>
            </section>

            <section style={{ marginBottom: 24 }}>
              <SectionTitle>📝 Sports Registration</SectionTitle>
              <ol style={{ margin: 0, paddingLeft: 18, color: "#BBB", fontFamily: "JetBrains Mono, monospace", fontSize: 12, lineHeight: 1.8 }}>
                <li>Ask "Melde mich für [sport] an"</li>
                <li>Agent finds the course</li>
                <li>A modal slides up with email draft</li>
                <li>Edit the email if needed</li>
                <li>Click Senden - email sent + confetti!</li>
              </ol>
              <p style={{ margin: "8px 0 0", color: "#AAFF00", fontFamily: "JetBrains Mono, monospace", fontSize: 12 }}>
                Note: DEMO MODE active - email simulated.
              </p>
            </section>

            <section>
              <SectionTitle>🧠 Notes Panel</SectionTitle>
              <p style={{ margin: "0 0 8px", color: "#BBB", fontFamily: "JetBrains Mono, monospace", fontSize: 12 }}>
                Open it by clicking the 🧠 button in the header.
              </p>
              <ul style={{ margin: "0 0 10px", paddingLeft: 18, color: "#BBB", fontFamily: "JetBrains Mono, monospace", fontSize: 12, lineHeight: 1.8 }}>
                <li>Search all Logseq notes</li>
                <li>Read any note</li>
                <li>Create new notes</li>
                <li>Append to existing notes</li>
              </ul>
              <p style={{ margin: 0, color: "#888", fontFamily: "JetBrains Mono, monospace", fontSize: 12, lineHeight: 1.8 }}>
                Ask examples: "Suche in meinen Notizen nach [topic]", "Zeig mir meine offenen TODOs", "Lies die Notiz [title]", "Erstelle eine Notiz [title]: [content]"
              </p>
            </section>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  )
}
