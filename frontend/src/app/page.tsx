"use client"

import dynamic from "next/dynamic"
import { useEffect } from "react"
import { useCopilotChat } from "@copilotkit/react-core"
import { Role, TextMessage } from "@copilotkit/runtime-client-gql"
import Header from "@/components/header"
import ActivityFeed from "@/components/activity-feed"
import { useSceneStore } from "@/lib/scene-store"

// ssr:false — these components use CopilotKit/Three.js hooks that require browser context
const CampusScene = dynamic(() => import("@/components/campus-scene"), { ssr: false })
const ChatPanel = dynamic(() => import("@/components/chat-panel"), { ssr: false })
const RegistrationModal = dynamic(() => import("@/components/registration-modal"), { ssr: false })

const DEMO_SHORTCUTS: Record<string, string> = {
  "1": "Was gibt es heute in der Mensa?",
  "2": "Welche Sportkurse gibt es am Donnerstag?",
  "3": "List my Moodle courses",
  "4": "Melde mich für Volleyball am Donnerstag an",
  "5": "Was sind meine nächsten Deadlines?",
}

// Must be a child of CopilotKit provider (rendered by page layout)
function KeyboardShortcuts() {
  const { appendMessage } = useCopilotChat()
  const clearInterrupt = useSceneStore((s) => s.clearInterrupt)

  useEffect(() => {
    const handleKey = async (e: KeyboardEvent) => {
      // Ctrl+1–5: fire demo prompts
      if (e.ctrlKey && DEMO_SHORTCUTS[e.key]) {
        e.preventDefault()
        await appendMessage(new TextMessage({ content: DEMO_SHORTCUTS[e.key], role: Role.User }))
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
    const wrapped = (e: KeyboardEvent) => {
      void handleKey(e)
    }
    window.addEventListener("keydown", wrapped)
    return () => window.removeEventListener("keydown", wrapped)
  }, [appendMessage, clearInterrupt])

  return null
}

export default function Page() {
  return (
    <>
      <RegistrationModal />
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
      </div>
    </>
  )
}



