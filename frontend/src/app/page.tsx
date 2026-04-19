"use client"

import dynamic from "next/dynamic"
import { useEffect, useState } from "react"
import { useAgent } from "@copilotkit/react-core/v2"
import Header from "@/components/header"
import ActivityFeed from "@/components/activity-feed"
import { useSceneStore } from "@/lib/scene-store"

// ssr:false — these components use CopilotKit/Three.js hooks that require browser context
const CampusScene = dynamic(() => import("@/components/campus-scene"), { ssr: false })
const ChatPanel = dynamic(() => import("@/components/chat-panel"), { ssr: false })
const RegistrationModal = dynamic(() => import("@/components/registration-modal"), { ssr: false })
const NotesPanel = dynamic(() => import("@/components/notes-panel"), { ssr: false })
const HelpOverlay = dynamic(() => import("@/components/help-overlay"), { ssr: false })

const DEMO_SHORTCUTS: Record<string, string> = {
  "1": "Was gibt es heute in der Mensa?",
  "2": "Welche Sportkurse gibt es am Donnerstag?",
  "3": "List my Moodle courses",
  "4": "Melde mich für Volleyball am Donnerstag an",
  "5": "Was sind meine nächsten Deadlines?",
}

// Must be a child of CopilotKit provider (rendered by page layout)
function KeyboardShortcuts() {
  const { agent } = useAgent()
  const clearInterrupt = useSceneStore((s) => s.clearInterrupt)

  useEffect(() => {
    const handleKey = async (e: KeyboardEvent) => {
      // Ctrl+1–5: fire demo prompts
      if (e.ctrlKey && DEMO_SHORTCUTS[e.key]) {
        e.preventDefault()
        agent?.addMessage({ id: crypto.randomUUID(), role: "user", content: DEMO_SHORTCUTS[e.key] })
        agent?.runAgent()
        return
      }
      // Escape: close modal / clear interrupt
      if (e.key === "Escape") {
        clearInterrupt()
        return
      }
      // Ctrl+R: reset (reload page, clearing state)
      if (e.ctrlKey && e.key === "r") {
        // Let the browser handle Ctrl+R naturally — clears all in-memory state
        // Don't prevent default
      }
    }
    const wrapped = (e: KeyboardEvent) => { void handleKey(e) }
    window.addEventListener("keydown", wrapped)
    return () => window.removeEventListener("keydown", wrapped)
  }, [agent, clearInterrupt])

  return null
}

export default function Page() {
  const toggleHelp = useSceneStore((s) => s.toggleHelp)
  const closeHelp = useSceneStore((s) => s.closeHelp)
  const [showFirstHint, setShowFirstHint] = useState(false)

  useEffect(() => {
    const handler = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        closeHelp()
      }

      if (e.key === "?" && !e.ctrlKey && !e.metaKey) {
        const active = document.activeElement as HTMLElement | null
        const isTyping =
          active?.tagName === "INPUT" ||
          active?.tagName === "TEXTAREA" ||
          active?.getAttribute("contenteditable") === "true"
        if (!isTyping) {
          e.preventDefault()
          toggleHelp()
        }
      }
    }
    window.addEventListener("keydown", handler)
    return () => window.removeEventListener("keydown", handler)
  }, [toggleHelp, closeHelp])

  useEffect(() => {
    if (typeof window === "undefined") return
    if (localStorage.getItem("uni_co_visited")) return

    const showTimer = window.setTimeout(() => {
      setShowFirstHint(true)
    }, 3000)

    const hideTimer = window.setTimeout(() => {
      setShowFirstHint(false)
    }, 8000)

    localStorage.setItem("uni_co_visited", "true")
    return () => {
      window.clearTimeout(showTimer)
      window.clearTimeout(hideTimer)
    }
  }, [])

  return (
    <>
      <RegistrationModal />
      <NotesPanel />
      <HelpOverlay />
      <KeyboardShortcuts />
      <div
        style={{
          display: "flex",
          flexDirection: "column",
          height: "100vh",
          overflow: "hidden",
          background: "#050510",
        }}
      >
        {/* Header: z-60, fixed height 48px */}
        <Header />

        {/* Main panels: fill remaining height (100vh - 48px header - 52px feed) */}
        <div style={{ flex: 1, display: "flex", overflow: "hidden", minHeight: 0 }}>
          {/* Left: chat panel — 40%, min 380px */}
          <div
            style={{
              width: "40%",
              minWidth: 380,
              height: "100%",
              overflow: "hidden",
              zIndex: 20,
              borderRight: "1px solid rgba(255,255,255,0.06)",
              flexShrink: 0,
            }}
          >
            <ChatPanel />
          </div>

          {/* Right: campus scene — 60%, min 500px */}
          <div
            style={{
              flex: 1,
              minWidth: 500,
              height: "100%",
              overflow: "hidden",
              zIndex: 10,
            }}
          >
            <CampusScene />
          </div>
        </div>

        {/* Activity feed: z-50, fixed height 52px */}
        <ActivityFeed />

        {showFirstHint && (
          <div
            style={{
              position: "fixed",
              left: "50%",
              bottom: 70,
              transform: "translateX(-50%)",
              zIndex: 80,
              color: "#AAFF00",
              fontFamily: "JetBrains Mono, monospace",
              fontSize: 12,
              background: "rgba(0,0,0,0.6)",
              border: "1px solid rgba(170,255,0,0.35)",
              borderRadius: 999,
              padding: "6px 12px",
              animation: "hint-fade 5s ease-in-out",
              pointerEvents: "none",
            }}
          >
            Press ? to see what I can do
          </div>
        )}
      </div>

      <style>{`
        @keyframes hint-fade {
          0% { opacity: 0; transform: translateX(-50%) translateY(6px); }
          15% { opacity: 1; transform: translateX(-50%) translateY(0); }
          85% { opacity: 1; transform: translateX(-50%) translateY(0); }
          100% { opacity: 0; transform: translateX(-50%) translateY(-6px); }
        }
      `}</style>
    </>
  )
}



