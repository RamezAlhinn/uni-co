"use client"

import { createPortal } from "react-dom"
import { AnimatePresence, motion } from "framer-motion"
import { useInterrupt } from "@copilotkit/react-core/v2"
import { useSceneStore } from "@/lib/scene-store"
import confetti from "canvas-confetti"
import { useRef, useState, useEffect } from "react"
import type { InterruptEvent } from "@copilotkit/react-core/v2"

type RegistrationPayload = {
  action: "confirm_email" | "open_url"
  sport_title?: string
  weekday?: string
  startTime?: string
  endTime?: string
  location?: string
  to?: string
  subject?: string
  draft?: string
  url?: string
  [key: string]: unknown
}

export default function RegistrationModal() {
  const setActiveCard = useSceneStore((s) => s.setActiveCard)
  const clearInterrupt = useSceneStore((s) => s.clearInterrupt)
  const setInterrupt = useSceneStore((s) => s.setInterrupt)
  const interruptPayload = useSceneStore((s) => s.interruptPayload) as RegistrationPayload | null

  // Store the resolve function when a real backend interrupt arrives
  const resolveRef = useRef<((v: unknown) => void) | null>(null)

  // Sent state for button morph
  const [sent, setSent] = useState(false)
  const [editedDraft, setEditedDraft] = useState("")

  useEffect(() => {
    if (interruptPayload?.draft) {
      setEditedDraft(interruptPayload.draft)
    }
  }, [interruptPayload?.draft])

  // Bridge real backend interrupts → Zustand so the modal renders
  useInterrupt<RegistrationPayload>({
    agentId: "uni_co",
    enabled: (event: InterruptEvent<RegistrationPayload>) =>
      event.value?.action === "confirm_email" || event.value?.action === "open_url",
    render: ({ event, resolve }) => {
      // Store resolve + push to Zustand (modal renders from Zustand below)
      resolveRef.current = resolve
      setInterrupt(event.value as Record<string, unknown>)
      return <></>
    },
  })

  if (!interruptPayload) return null

  const payload = interruptPayload

  const handleSenden = () => {
    setSent(true)
    confetti({
      particleCount: 120,
      spread: 70,
      colors: ["#AAFF00", "#ffffff", "#00ff88"],
    })
    if (resolveRef.current) {
      resolveRef.current({ approved: true, draft: editedDraft })
      resolveRef.current = null
    }
    setActiveCard("sports")
    setTimeout(() => {
      setSent(false)
      setActiveCard(null)
      clearInterrupt()
    }, 2000)
  }

  const handleAbbrechen = () => {
    if (resolveRef.current) {
      resolveRef.current({ approved: false })
      resolveRef.current = null
    }
    clearInterrupt()
  }

  const handleOpenUrl = () => {
    if (payload.url) window.open(payload.url, "_blank")
    if (resolveRef.current) {
      resolveRef.current({ approved: true })
      resolveRef.current = null
    }
    clearInterrupt()
  }

  if (typeof document === "undefined") return null

  return createPortal(
    <AnimatePresence>
      <motion.div
        key="registration-modal"
        initial={{ y: "100%" }}
        animate={{ y: 0 }}
        exit={{ y: "100%" }}
        transition={{ type: "spring", damping: 25 }}
        style={{
          position: "fixed",
          bottom: 0,
          left: 0,
          right: 0,
          background: "#0A0A1E",
          borderTop: "2px solid #1A1A3E",
          padding: 24,
          zIndex: 9999,
          borderRadius: "12px 12px 0 0",
        }}
      >
        {/* Sport title */}
        <p
          style={{
            color: "#AAFF00",
            fontFamily: "JetBrains Mono, monospace",
            fontSize: 16,
            fontWeight: 700,
            margin: "0 0 4px",
          }}
        >
          {payload.sport_title ?? "Sportregistrierung"}
        </p>

        {/* Details row */}
        {(payload.weekday || payload.startTime) && (
          <p
            style={{
              color: "#AAFF00",
              fontFamily: "JetBrains Mono, monospace",
              fontSize: 13,
              margin: "0 0 16px",
              opacity: 0.8,
            }}
          >
            {[payload.weekday, payload.startTime && payload.endTime && `${payload.startTime}–${payload.endTime}`, payload.location]
              .filter(Boolean)
              .join(" · ")}
          </p>
        )}

        {payload.action === "open_url" ? (
          <div style={{ display: "flex", gap: 8 }}>
            <button
              onClick={handleOpenUrl}
              style={{
                background: "#AAFF00",
                color: "#000",
                padding: "8px 24px",
                fontFamily: "JetBrains Mono, monospace",
                fontWeight: 700,
                borderRadius: 4,
                border: 0,
                cursor: "pointer",
              }}
            >
              Zur Registrierung ↗
            </button>
            <button
              onClick={handleAbbrechen}
              style={{
                background: "transparent",
                color: "#EF4444",
                border: "1px solid #EF4444",
                padding: "8px 24px",
                fontFamily: "JetBrains Mono, monospace",
                borderRadius: 4,
                cursor: "pointer",
              }}
            >
              Schließen
            </button>
          </div>
        ) : (
          <>
            {/* To: field */}
            {payload.to && (
              <div style={{ marginBottom: 8 }}>
                <span
                  style={{
                    fontFamily: "JetBrains Mono, monospace",
                    fontSize: 11,
                    color: "#555577",
                    display: "block",
                    marginBottom: 2,
                  }}
                >
                  An:
                </span>
                <input
                  readOnly
                  value={payload.to}
                  style={{
                    width: "100%",
                    fontFamily: "JetBrains Mono, monospace",
                    fontSize: 12,
                    background: "rgba(255,255,255,0.03)",
                    color: "#888888",
                    border: "1px solid #1A1A3E",
                    padding: "6px 10px",
                    borderRadius: 4,
                  }}
                />
              </div>
            )}

            {/* Draft textarea */}
            <textarea
              value={editedDraft}
              onChange={(e) => setEditedDraft(e.target.value)}
              style={{
                width: "100%",
                minHeight: 120,
                fontFamily: "JetBrains Mono, monospace",
                fontSize: 12,
                background: "#050510",
                color: "#CCCCCC",
                border: "1px solid #1A1A3E",
                padding: 8,
                borderRadius: 4,
                resize: "vertical",
                marginBottom: 12,
              }}
            />

            <div style={{ display: "flex", gap: 8 }}>
              <button
                onClick={handleSenden}
                disabled={sent}
                style={{
                  background: sent ? "#00AA00" : "#AAFF00",
                  color: "#000",
                  padding: "8px 24px",
                  fontFamily: "JetBrains Mono, monospace",
                  fontWeight: 700,
                  borderRadius: 4,
                  border: 0,
                  cursor: sent ? "default" : "pointer",
                  transition: "background 0.3s",
                }}
              >
                {sent ? "✓ Gesendet!" : "Senden"}
              </button>
              <button
                onClick={handleAbbrechen}
                disabled={sent}
                style={{
                  background: "transparent",
                  color: "#EF4444",
                  border: "1px solid #EF4444",
                  padding: "8px 24px",
                  fontFamily: "JetBrains Mono, monospace",
                  borderRadius: 4,
                  cursor: "pointer",
                }}
              >
                Abbrechen
              </button>
            </div>
          </>
        )}
      </motion.div>
    </AnimatePresence>,
    document.body
  )
}
