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
        <Header />
        <div style={{ flex: 1, display: "flex", overflow: "hidden" }}>
          <div style={{ width: "40%", height: "100%", overflow: "hidden" }}>
            <ChatPanel />
          </div>
          <div style={{ width: "60%", height: "100%" }}>
            <CampusScene />
          </div>
        </div>
        <ActivityFeed />
      </div>
    </>
  )
}

