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

export default function ChatPanel() {
  const { visibleMessages, appendMessage, isLoading } = useCopilotChat()
  const isThinking = useSceneStore((s) => s.isThinking)
  const [input, setInput] = useState("")
  const messagesEndRef = useRef<HTMLDivElement>(null)
  const textareaRef = useRef<HTMLTextAreaElement>(null)

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" })
  }, [visibleMessages])

  const send = useCallback(() => {
    const text = input.trim()
    if (!text) return
    setInput("")
    appendMessage(new TextMessage({ content: text, role: Role.User }))
    if (textareaRef.current) textareaRef.current.style.height = "48px"
  }, [input, appendMessage])

  const handleKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault()
      send()
    }
  }

  const handleTextareaChange = (e: React.ChangeEvent<HTMLTextAreaElement>) => {
    setInput(e.target.value)
    const ta = e.target
    ta.style.height = "48px"
    ta.style.height = `${ta.scrollHeight}px`
  }

  const showEmpty = visibleMessages.length === 0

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

      {/* Progress bar */}
      <AnimatePresence>
        {(isLoading || isThinking) && (
          <motion.div
            key="progress"
            initial={{ scaleX: 0, transformOrigin: "left" }}
            animate={{ scaleX: 1, transformOrigin: "left" }}
            exit={{ opacity: 0 }}
            transition={{ duration: 2, ease: "easeInOut" }}
            style={{
              position: "absolute",
              top: 0,
              left: 0,
              right: 0,
              height: 2,
              background: "#AAFF00",
              zIndex: 10,
            }}
          />
        )}
      </AnimatePresence>

      {/* Messages */}
      <div
        style={{
          flex: 1,
          overflowY: "auto",
          padding: "16px 16px 0",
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
              gap: 24,
            }}
          >
            <span
              style={{
                fontFamily: "JetBrains Mono, monospace",
                fontSize: 32,
                fontWeight: 700,
                color: "#AAFF00",
                letterSpacing: "0.05em",
              }}
            >
              Uni-Co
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
                <button
                  key={prompt}
                  onClick={() => {
                    appendMessage(new TextMessage({ content: prompt, role: Role.User }))
                  }}
                  style={{
                    background: "rgba(255,255,255,0.03)",
                    border: "1px solid #1A1A3E",
                    borderRadius: 8,
                    padding: "10px 12px",
                    color: "#AAAAAA",
                    fontFamily: "JetBrains Mono, monospace",
                    fontSize: 12,
                    cursor: "pointer",
                    textAlign: "left",
                    lineHeight: 1.4,
                    transition: "border-color 0.15s, color 0.15s",
                  }}
                  onMouseEnter={(e) => {
                    ;(e.currentTarget as HTMLButtonElement).style.borderColor = "#AAFF0066"
                    ;(e.currentTarget as HTMLButtonElement).style.color = "#CCCCCC"
                  }}
                  onMouseLeave={(e) => {
                    ;(e.currentTarget as HTMLButtonElement).style.borderColor = "#1A1A3E"
                    ;(e.currentTarget as HTMLButtonElement).style.color = "#AAAAAA"
                  }}
                >
                  {prompt}
                </button>
              ))}
            </div>
          </div>
        ) : (
          visibleMessages.map((msg, i) => {
            const isUser = (msg as { role?: string }).role === Role.User
            const content = "content" in msg ? String((msg as { content?: unknown }).content) : ""
            return (
              <div
                key={i}
                style={{
                  display: "flex",
                  justifyContent: isUser ? "flex-end" : "flex-start",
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
                    fontFamily: "JetBrains Mono, monospace",
                    fontSize: isUser ? 14 : 13,
                    color: isUser ? "#CCCCCC" : "#BBBBBB",
                    lineHeight: 1.6,
                    whiteSpace: "pre-wrap",
                    wordBreak: "break-word",
                  }}
                >
                  {content}
                </div>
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
        }}
      >
        <textarea
          ref={textareaRef}
          value={input}
          onChange={handleTextareaChange}
          onKeyDown={handleKeyDown}
          placeholder="Frag Uni-Co..."
          rows={1}
          style={{
            flex: 1,
            minHeight: 48,
            maxHeight: 160,
            background: "rgba(255,255,255,0.03)",
            border: "1px solid #1A1A3E",
            borderRadius: 8,
            padding: "12px 14px",
            color: "#CCCCCC",
            fontFamily: "JetBrains Mono, monospace",
            fontSize: 13,
            resize: "none",
            outline: "none",
            overflowY: "auto",
          }}
        />
        <button
          onClick={send}
          disabled={!input.trim() || isLoading}
          style={{
            width: 48,
            height: 48,
            borderRadius: 8,
            background: input.trim() && !isLoading ? "#AAFF00" : "#1A1A3E",
            border: "none",
            cursor: input.trim() && !isLoading ? "pointer" : "default",
            color: input.trim() && !isLoading ? "#000" : "#444",
            fontSize: 18,
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            transition: "background 0.15s",
            flexShrink: 0,
          }}
        >
          ↑
        </button>
      </div>
    </div>
  )
}
