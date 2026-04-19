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

// Derive sport emoji from title string
function sportEmoji(title?: string): string {
  if (!title) return "🏋"
  const t = title.toLowerCase()
  if (t.includes("fußball") || t.includes("football") || t.includes("soccer") || t.includes("volleyball")) return "⚽"
  if (t.includes("tennis") || t.includes("badminton")) return "🎾"
  if (t.includes("tanz") || t.includes("dance") || t.includes("zumba")) return "💃"
  if (t.includes("klettern") || t.includes("climb") || t.includes("boulder")) return "🧗"
  if (t.includes("lauf") || t.includes("run") || t.includes("jogging")) return "🏃"
  if (t.includes("schwimm") || t.includes("swim")) return "🏊"
  if (t.includes("yoga") || t.includes("pilates")) return "🧘"
  if (t.includes("basketball")) return "🏀"
  return "🏋"
}

const DEMO_MODE = process.env.NEXT_PUBLIC_DEMO_MODE === "true"

export default function RegistrationModal() {
  const setActiveCard = useSceneStore((s) => s.setActiveCard)
  const setRegisteredCard = useSceneStore((s) => s.setRegisteredCard)
  const clearInterrupt = useSceneStore((s) => s.clearInterrupt)
  const setInterrupt = useSceneStore((s) => s.setInterrupt)
  const interruptPayload = useSceneStore((s) => s.interruptPayload) as RegistrationPayload | null

  const resolveRef = useRef<((v: unknown) => void) | null>(null)
  const lastInterruptSignatureRef = useRef<string>("")

  // "idle" | "sending" | "sent"
  const [sendState, setSendState] = useState<"idle" | "sending" | "sent">("idle")
  const [editedDraft, setEditedDraft] = useState("")
  const [draftFocused, setDraftFocused] = useState(false)
  const [abbrechenHovered, setAbbrechenHovered] = useState(false)

  useEffect(() => {
    if (interruptPayload?.draft) {
      setEditedDraft(interruptPayload.draft)
    }
  }, [interruptPayload?.draft])

  // Reset send state when modal opens
  useEffect(() => {
    if (interruptPayload) setSendState("idle")
  }, [interruptPayload])

  useInterrupt<RegistrationPayload>({
    renderInChat: false,
    enabled: (event: InterruptEvent<RegistrationPayload>) =>
      event.value?.action === "confirm_email" || event.value?.action === "open_url",
    render: ({ event, resolve }) => {
      const payload = event.value as Record<string, unknown>
      const signature = JSON.stringify(payload)
      if (lastInterruptSignatureRef.current === signature) {
        return <></>
      }
      lastInterruptSignatureRef.current = signature
      resolveRef.current = resolve
      setInterrupt(payload)
      return <></>
    },
  })

  if (!interruptPayload) return null
  if (typeof document === "undefined") return null

  const payload = interruptPayload
  const emoji = sportEmoji(payload.sport_title)
  const charCount = editedDraft.length

  const handleSenden = () => {
    // Step 1: immediate → "sending"
    setSendState("sending")

    setTimeout(() => {
      // Step 2: after 800ms → "sent" + confetti
      setSendState("sent")
      confetti({
        particleCount: 120,
        spread: 70,
        colors: ["#AAFF00", "#ffffff", "#00ff88"],
      })
      if (resolveRef.current) {
        resolveRef.current({ approved: true, draft: editedDraft })
        resolveRef.current = null
      }

      // Step 3: after 300ms more → sports card turns lime
      setTimeout(() => {
        setActiveCard("sports")
        setRegisteredCard("sports")
      }, 300)

      // Step 4: after 1500ms more → close modal
      setTimeout(() => {
        setSendState("idle")
        setActiveCard(null)
        clearInterrupt()
      }, 1500)
    }, 800)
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

  const isBusy = sendState !== "idle"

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
          maxHeight: "80vh",
          overflowY: "auto",
        }}
      >
        {/* Header: emoji + title */}
        <div style={{ display: "flex", alignItems: "center", gap: 12, marginBottom: 12 }}>
          <span style={{ fontSize: 32 }}>{emoji}</span>
          <div>
            <h2
              style={{
                fontFamily: "Inter, sans-serif",
                fontSize: 28,
                fontWeight: 800,
                color: "#FFFFFF",
                margin: 0,
                letterSpacing: "-0.02em",
              }}
            >
              {payload.sport_title ?? "Sportregistrierung"}
            </h2>
          </div>
        </div>

        {/* Details row pills */}
        {(payload.weekday || payload.startTime) && (
          <div style={{ display: "flex", flexWrap: "wrap", gap: 6, marginBottom: 16 }}>
            {[payload.weekday, payload.startTime && payload.endTime && `${payload.startTime}–${payload.endTime}`, payload.location]
              .filter(Boolean)
              .map((item, i) => (
                <span
                  key={i}
                  style={{
                    fontFamily: "JetBrains Mono, monospace",
                    fontSize: 12,
                    color: "#AAFF00",
                    background: "rgba(170,255,0,0.08)",
                    border: "1px solid rgba(170,255,0,0.2)",
                    borderRadius: 99,
                    padding: "3px 10px",
                  }}
                >
                  {item}
                </span>
              ))}
          </div>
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
                background: abbrechenHovered ? "rgba(255,68,68,0.08)" : "transparent",
                color: "#EF4444",
                border: "1px solid #EF4444",
                padding: "8px 24px",
                fontFamily: "JetBrains Mono, monospace",
                borderRadius: 4,
                cursor: "pointer",
                transition: "background 0.15s",
              }}
              onMouseEnter={() => setAbbrechenHovered(true)}
              onMouseLeave={() => setAbbrechenHovered(false)}
            >
              Schließen
            </button>
          </div>
        ) : (
          <>
            {/* To: field */}
            {payload.to && (
              <div style={{ marginBottom: 8 }}>
                <span style={{ fontFamily: "JetBrains Mono, monospace", fontSize: 11, color: "#555577", display: "block", marginBottom: 2 }}>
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
                    boxSizing: "border-box",
                  }}
                />
              </div>
            )}

            {/* Draft textarea */}
            <textarea
              value={editedDraft}
              onChange={(e) => setEditedDraft(e.target.value)}
              onFocus={() => setDraftFocused(true)}
              onBlur={() => setDraftFocused(false)}
              placeholder="Email wird geladen..."
              style={{
                width: "100%",
                minHeight: 120,
                fontFamily: "JetBrains Mono, monospace",
                fontSize: 12,
                background: "#050510",
                color: "#CCCCCC",
                border: `1px solid ${draftFocused ? "rgba(170,255,0,0.3)" : "#1A1A3E"}`,
                padding: 8,
                borderRadius: 4,
                resize: "vertical",
                marginBottom: 4,
                boxSizing: "border-box",
                outline: "none",
                transition: "border-color 0.2s",
              }}
            />
            <div style={{ fontFamily: "JetBrains Mono, monospace", fontSize: 11, color: "#555", marginBottom: 12 }}>
              {charCount} Zeichen
            </div>

            <div style={{ display: "flex", gap: 8, marginBottom: 16 }}>
              <button
                onClick={handleSenden}
                disabled={isBusy}
                style={{
                  background: sendState === "sent" ? "#00AA00" : "#AAFF00",
                  color: "#000",
                  padding: "8px 24px",
                  fontFamily: "JetBrains Mono, monospace",
                  fontWeight: 700,
                  borderRadius: 4,
                  border: 0,
                  cursor: isBusy ? "default" : "pointer",
                  transition: "background 0.3s",
                  display: "flex",
                  alignItems: "center",
                  gap: 8,
                }}
              >
                {sendState === "sending" && (
                  <span style={{ display: "inline-block", animation: "spin 0.8s linear infinite" }}>⟳</span>
                )}
                {sendState === "idle" && "Senden"}
                {sendState === "sending" && "Wird gesendet..."}
                {sendState === "sent" && "✓ Gesendet!"}
              </button>
              <button
                onClick={handleAbbrechen}
                disabled={isBusy}
                onMouseEnter={() => setAbbrechenHovered(true)}
                onMouseLeave={() => setAbbrechenHovered(false)}
                style={{
                  background: abbrechenHovered ? "rgba(255,68,68,0.08)" : "transparent",
                  color: "#EF4444",
                  border: "1px solid #EF4444",
                  padding: "8px 24px",
                  fontFamily: "JetBrains Mono, monospace",
                  borderRadius: 4,
                  cursor: isBusy ? "default" : "pointer",
                  transition: "background 0.15s",
                }}
              >
                Abbrechen
              </button>
            </div>

            {/* Disclaimer */}
            <p style={{ fontFamily: "JetBrains Mono, monospace", fontSize: 11, color: "#555", margin: 0 }}>
              {DEMO_MODE ? "[DEMO] Simulation aktiv" : "Gesendet über THI Moodle-System"}
            </p>
          </>
        )}
      </motion.div>
      <style>{`
        @keyframes spin { from { transform: rotate(0deg); } to { transform: rotate(360deg); } }
      `}</style>
    </AnimatePresence>,
    document.body
  )
}


