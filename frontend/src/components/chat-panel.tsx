"use client"

import { useCopilotChat } from "@copilotkit/react-core"
import { Role, TextMessage } from "@copilotkit/runtime-client-gql"
import { motion, AnimatePresence } from "framer-motion"
import { useRef, useState, useEffect, useCallback } from "react"
import ToolBridge from "@/hooks/use-tool-bridge"
import { useSceneStore } from "@/lib/scene-store"

const SUGGESTED_PROMPTS = [
  "Was gibt es heute in der Mensa?",
  "Melde mich für Volleyball an",
  "Zeig mir meine Moodle-Kurse",
  "Welche Deadlines habe ich diese Woche?",
]

function PromptPill({ prompt, onClick }: { prompt: string; onClick: () => void }) {
  const [hovered, setHovered] = useState(false)
  return (
    <button
      onClick={onClick}
      onMouseEnter={() => setHovered(true)}
      onMouseLeave={() => setHovered(false)}
      style={{
        background: hovered ? "rgba(170,255,0,0.06)" : "rgba(255,255,255,0.03)",
        border: `1px solid ${hovered ? "rgba(170,255,0,0.4)" : "#1A1A3E"}`,
        borderRadius: 8,
        padding: "10px 12px",
        color: hovered ? "#DDDDDD" : "#AAAAAA",
        fontFamily: "JetBrains Mono, monospace",
        fontSize: 12,
        cursor: "pointer",
        textAlign: "left",
        lineHeight: 1.4,
        transition: "border-color 0.15s, color 0.15s, background 0.15s",
      }}
    >
      {prompt}
    </button>
  )
}

export default function ChatPanel() {
  const { visibleMessages = [], messages = [], appendMessage, isLoading } = useCopilotChat()
  const isThinking = useSceneStore((s) => s.isThinking)
  const [input, setInput] = useState("")
  const [focused, setFocused] = useState(false)
  const messagesEndRef = useRef<HTMLDivElement>(null)
  const textareaRef = useRef<HTMLTextAreaElement>(null)
  const timestampsRef = useRef<Map<number, string>>(new Map())

  const renderedMessages = visibleMessages.length > 0 ? visibleMessages : (messages as unknown[])

  // Record timestamp for each new message
  useEffect(() => {
    renderedMessages.forEach((_: unknown, i: number) => {
      if (!timestampsRef.current.has(i)) {
        const now = new Date()
        timestampsRef.current.set(i, now.toLocaleTimeString("de-DE", { hour: "2-digit", minute: "2-digit" }))
      }
    })
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" })
  }, [renderedMessages])

  const send = useCallback(async () => {
    const text = input.trim()
    if (!text) return
    setInput("")
    await appendMessage(new TextMessage({ content: text, role: Role.User }))
    if (textareaRef.current) textareaRef.current.style.height = "48px"
  }, [input, appendMessage])

  const handleKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault()
      void send()
    }
  }

  const handleTextareaChange = (e: React.ChangeEvent<HTMLTextAreaElement>) => {
    setInput(e.target.value)
    const ta = e.target
    ta.style.height = "48px"
    ta.style.height = `${ta.scrollHeight}px`
  }

  const showEmpty = renderedMessages.length === 0
  const hasInput = input.trim().length > 0
  const isDisabled = !hasInput || isLoading

  return (
    <div
      style={{
        display: "flex",
        flexDirection: "column",
        height: "100%",
        background: "#070714",
        position: "relative",
        overflow: "hidden",
      }}
    >
      {/* ToolBridge — wires CopilotKit tool events to Zustand */}
      <ToolBridge />

      {/* Progress bar — 2px lime, animates width 0→100% */}
      <AnimatePresence>
        {(isLoading || isThinking) && (
          <motion.div
            key="progress"
            initial={{ width: "0%" }}
            animate={{ width: "100%" }}
            exit={{ opacity: 0 }}
            transition={{ duration: 2.5, ease: "easeInOut" }}
            style={{
              position: "absolute",
              top: 0,
              left: 0,
              height: 2,
              background: "#AAFF00",
              zIndex: 10,
            }}
          />
        )}
      </AnimatePresence>

      {/* Messages */}
      <div
        className="chat-scroll"
        style={{
          flex: 1,
          overflowY: "auto",
          padding: "20px 20px 80px",
          display: "flex",
          flexDirection: "column",
          gap: 12,
        }}
      >
        {showEmpty ? (
          <div
            style={{
              display: "flex",
              flexDirection: "column",
              alignItems: "center",
              justifyContent: "center",
              height: "100%",
              gap: 12,
            }}
          >
            <span
              style={{
                fontFamily: "Inter, sans-serif",
                fontSize: 36,
                fontWeight: 800,
                color: "#FFFFFF",
                letterSpacing: "-0.02em",
              }}
            >
              Uni-Co
            </span>
            <span
              style={{
                fontFamily: "Inter, sans-serif",
                fontSize: 16,
                color: "#AAFF00",
                marginBottom: 20,
              }}
            >
              Your university, on autopilot.
            </span>
            <div
              style={{
                display: "grid",
                gridTemplateColumns: "1fr 1fr",
                gap: 8,
                width: "100%",
                maxWidth: 380,
              }}
            >
              {SUGGESTED_PROMPTS.map((prompt) => (
                <PromptPill
                  key={prompt}
                  prompt={prompt}
                  onClick={() => {
                    void appendMessage(new TextMessage({ content: prompt, role: Role.User }))
                  }}
                />
              ))}
            </div>
          </div>
        ) : (
          renderedMessages.map((msg: unknown, i: number) => {
            const role =
              typeof msg === "object" && msg !== null && "role" in msg
                ? String((msg as { role?: unknown }).role).toLowerCase()
                : ""
            const isUser = role === "user"

            const contentValue =
              typeof msg === "object" && msg !== null && "content" in msg
                ? (msg as { content?: unknown }).content
                : undefined

            const content = (() => {
              if (typeof contentValue === "string") return contentValue
              if (Array.isArray(contentValue)) {
                return contentValue
                  .map((part) => {
                    if (typeof part === "string") return part
                    if (
                      typeof part === "object" &&
                      part !== null &&
                      "text" in part &&
                      typeof (part as { text?: unknown }).text === "string"
                    ) {
                      return (part as { text: string }).text
                    }
                    return ""
                  })
                  .join("\n")
              }
              if (typeof msg === "object" && msg !== null && "parts" in msg) {
                const parts = (msg as { parts?: unknown }).parts
                if (Array.isArray(parts)) {
                  return parts
                    .map((part) => {
                      if (
                        typeof part === "object" &&
                        part !== null &&
                        "text" in part &&
                        typeof (part as { text?: unknown }).text === "string"
                      ) {
                        return (part as { text: string }).text
                      }
                      return ""
                    })
                    .join("\n")
                }
              }
              return ""
            })()

            const timestamp = timestampsRef.current.get(i) ?? ""
            return (
              <div
                key={i}
                style={{
                  display: "flex",
                  flexDirection: "column",
                  alignItems: isUser ? "flex-end" : "flex-start",
                }}
              >
                <div
                  style={{
                    maxWidth: "85%",
                    padding: "8px 12px",
                    borderRadius: 8,
                    background: isUser ? "rgba(170,255,0,0.06)" : "rgba(255,255,255,0.03)",
                    borderLeft: isUser ? "none" : "2px solid #1A1A3E",
                    borderRight: isUser ? "2px solid #AAFF0066" : "none",
                    fontFamily: isUser ? "Inter, sans-serif" : "JetBrains Mono, monospace",
                    fontSize: isUser ? 14 : 13,
                    fontWeight: isUser ? 500 : 400,
                    color: isUser ? "#FFFFFF" : "#DDDDDD",
                    lineHeight: 1.6,
                    whiteSpace: "pre-wrap",
                    wordBreak: "break-word",
                  }}
                >
                  {content}
                </div>
                {timestamp && (
                  <span
                    style={{
                      fontFamily: "JetBrains Mono, monospace",
                      fontSize: 11,
                      color: "#555",
                      marginTop: 2,
                    }}
                  >
                    {timestamp}
                  </span>
                )}
              </div>
            )
          })
        )}
        <div ref={messagesEndRef} />
      </div>

      {/* Input */}
      <div
        style={{
          padding: "12px 16px 16px",
          borderTop: "1px solid #1A1A3E",
          display: "flex",
          gap: 8,
          alignItems: "flex-end",
          background: "#070714",
        }}
      >
        <textarea
          ref={textareaRef}
          value={input}
          onChange={handleTextareaChange}
          onKeyDown={handleKeyDown}
          onFocus={() => setFocused(true)}
          onBlur={() => setFocused(false)}
          placeholder="Frag Uni-Co..."
          rows={1}
          style={{
            flex: 1,
            minHeight: 48,
            maxHeight: 160,
            background: "rgba(255,255,255,0.03)",
            border: `1px solid ${focused ? "rgba(170,255,0,0.4)" : "#1A1A3E"}`,
            borderRadius: 8,
            padding: "12px 14px",
            color: "#CCCCCC",
            fontFamily: "JetBrains Mono, monospace",
            fontSize: 13,
            resize: "none",
            outline: "none",
            overflowY: "auto",
            transition: "border-color 0.2s",
          }}
        />
        <button
          onClick={() => {
            void send()
          }}
          disabled={isDisabled}
          style={{
            width: 48,
            height: 48,
            borderRadius: 8,
            background: isDisabled ? "#333" : "#AAFF00",
            border: "none",
            cursor: isDisabled ? "default" : "pointer",
            color: isDisabled ? "#666" : "#000",
            fontSize: 18,
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            transition: "background 0.15s, color 0.15s",
            flexShrink: 0,
          }}
        >
          ↑
        </button>
      </div>

      <style>{`
        .chat-scroll {
          scrollbar-width: thin;
          scrollbar-color: rgba(170,255,0,0.3) transparent;
        }
        .chat-scroll::-webkit-scrollbar { width: 4px; }
        .chat-scroll::-webkit-scrollbar-track { background: transparent; }
        .chat-scroll::-webkit-scrollbar-thumb {
          background: rgba(170,255,0,0.3);
          border-radius: 2px;
        }
      `}</style>
    </div>
  )
}
