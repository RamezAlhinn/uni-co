"use client"

import dynamic from "next/dynamic"
import Header from "@/components/header"
import ActivityFeed from "@/components/activity-feed"

// ssr:false — these components use CopilotKit/Three.js hooks that require browser context
const CampusScene = dynamic(() => import("@/components/campus-scene"), { ssr: false })
const ChatPanel = dynamic(() => import("@/components/chat-panel"), { ssr: false })
const RegistrationModal = dynamic(() => import("@/components/registration-modal"), { ssr: false })

export default function Page() {
  return (
    <>
      <RegistrationModal />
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


