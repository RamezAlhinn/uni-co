"use client"

import { useAgent } from "@copilotkit/react-core/v2"
import { motion, AnimatePresence } from "framer-motion"
import { useRef, useState, useEffect, useCallback } from "react"
import ReactMarkdown from "react-markdown"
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

type AgentMessage = {
  id: string
  role: string
  content?: string | unknown[]
  toolCalls?: unknown[]
}

type RenderedMessage = AgentMessage & {
  textContent: string
  interruptPayload?: Record<string, unknown> | null
}

export default function ChatPanel() {
  const { agent } = useAgent()
  const isThinking = useSceneStore((s) => s.isThinking)
  const openNotes = useSceneStore((s) => s.openNotes)
  const setInterrupt = useSceneStore((s) => s.setInterrupt)
  const [input, setInput] = useState("")
  const [focused, setFocused] = useState(false)
  const messagesEndRef = useRef<HTMLDivElement>(null)
  const textareaRef = useRef<HTMLTextAreaElement>(null)
  const timestampsRef = useRef<Map<string, string>>(new Map())
  const handledInterruptMessageIdsRef = useRef<Set<string>>(new Set())

  const agentMessages = (agent?.messages ?? []) as AgentMessage[]
  const extractTextContent = (content: AgentMessage["content"]): string => {
    if (typeof content === "string") return content
    if (!Array.isArray(content)) return ""

    return content
      .map((part) => {
        if (typeof part === "string") return part
        if (!part || typeof part !== "object") return ""

        const textValue = (part as { text?: unknown }).text
        if (typeof textValue === "string") return textValue

        const contentValue = (part as { content?: unknown }).content
        if (typeof contentValue === "string") return contentValue

        return ""
      })
      .filter(Boolean)
      .join("\n")
      .trim()
  }

  const sanitizeAssistantContent = (content: string): string => {
    const stripped = content
      .split("\n")
      .map((line) => line.trim())
      .filter((line) => {
        if (!line) return false
        if (/^\[[a-z_]+_?agent\]\s+handling:/i.test(line)) return false
        if (/^transferring back to supervisor\.?$/i.test(line)) return false
        if (/^routing to (the )?supervisor\.?$/i.test(line)) return false
        if (/^handing off to (the )?supervisor\.?$/i.test(line)) return false
        return true
      })

    return stripped.join("\n").trim()
  }

  const isThinkingText = (content: string) => {
    const normalized = content.trim()
    const lowered = normalized.toLowerCase()
    const isSupervisorTransfer = lowered.startsWith("transferring back to supervisor")
    const isAgentHandlingLine = /^\[[a-z_]+_?agent\]\s+handling:/i.test(normalized)
    return (
      normalized.startsWith("I need to") ||
      normalized.startsWith("Let me") ||
      normalized.startsWith("I'll") ||
      normalized.startsWith("I will") ||
      isSupervisorTransfer ||
      isAgentHandlingLine ||
      lowered === "reply" ||
      lowered === "response" ||
      lowered === "final answer"
    )
  }

  const parseInterruptPayload = (content: string): Record<string, unknown> | null => {
    const trimmed = content.trim()
    if (!trimmed.startsWith("{") || !trimmed.endsWith("}")) return null

    try {
      const parsed = JSON.parse(trimmed)
      if (
        parsed &&
        typeof parsed === "object" &&
        (parsed.action === "confirm_email" || parsed.action === "open_url")
      ) {
        return parsed as Record<string, unknown>
      }
    } catch {
      return null
    }

    return null
  }

  const renderedMessages: RenderedMessage[] = agentMessages
    .map((m) => ({
      ...m,
      textContent:
        m.role === "assistant"
          ? sanitizeAssistantContent(extractTextContent(m.content))
          : extractTextContent(m.content),
      interruptPayload: null,
    }))
    .map((m) => ({
      ...m,
      interruptPayload:
        m.role === "assistant"
          ? parseInterruptPayload(m.textContent)
          : null,
    }))
    .filter((m) => {
      if (m.role === "user") return true
      if (m.role === "assistant" && m.interruptPayload) {
        return true
      }
      if (m.role === "assistant" && m.textContent) {
        return !isThinkingText(m.textContent)
      }
      return false
    })

  const dedupedMessages = renderedMessages.reduce<RenderedMessage[]>((acc, current) => {
    const previous = acc[acc.length - 1]
    if (
      previous &&
      previous.role === "assistant" &&
      current.role === "assistant" &&
      previous.textContent.trim() === current.textContent.trim()
    ) {
      return acc
    }
    acc.push(current)
    return acc
  }, [])

  const isLoading = agent?.isRunning ?? false

  useEffect(() => {
    dedupedMessages.forEach((m) => {
      if (m.role !== "assistant" || !m.interruptPayload) return
      if (handledInterruptMessageIdsRef.current.has(m.id)) return
      handledInterruptMessageIdsRef.current.add(m.id)
      setInterrupt(m.interruptPayload)
    })

    dedupedMessages.forEach((m) => {
      if (!timestampsRef.current.has(m.id)) {
        const now = new Date()
        timestampsRef.current.set(m.id, now.toLocaleTimeString("de-DE", { hour: "2-digit", minute: "2-digit" }))
      }
    })
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" })
  }, [dedupedMessages, setInterrupt])

  useEffect(() => {
    const onDemoQuery = (evt: Event) => {
      const customEvt = evt as CustomEvent<string>
      const text = customEvt.detail
      if (!text || typeof text !== "string") return
      agent?.addMessage({ id: crypto.randomUUID(), role: "user", content: text })
      agent?.runAgent()
    }
    window.addEventListener("uni-co:demo-query", onDemoQuery)
    return () => window.removeEventListener("uni-co:demo-query", onDemoQuery)
  }, [agent])

  const send = useCallback(() => {
    const text = input.trim()
    if (!text) return
    setInput("")
    agent?.addMessage({ id: crypto.randomUUID(), role: "user", content: text })
    agent?.runAgent()
    if (textareaRef.current) textareaRef.current.style.height = "48px"
  }, [input, agent])

  const sendPrompt = useCallback(
    (text: string) => {
      agent?.addMessage({ id: crypto.randomUUID(), role: "user", content: text })
      agent?.runAgent()
    },
    [agent],
  )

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

  const showEmpty = dedupedMessages.length === 0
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
      <ToolBridge />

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
                <PromptPill key={prompt} prompt={prompt} onClick={() => sendPrompt(prompt)} />
              ))}
            </div>
          </div>
        ) : (
          dedupedMessages.map((msg) => {
            const isUser = msg.role === "user"
            const content = msg.textContent
            const timestamp = timestampsRef.current.get(msg.id) ?? ""
            const isInterruptMessage = !isUser && Boolean(msg.interruptPayload)
            const showOpenNotes =
              !isUser &&
              (content.includes("Note created") || content.includes("Appended to"))

            if (isInterruptMessage) {
              return null
            }

            return (
              <div
                key={msg.id}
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
                  {isUser ? (
                    content
                  ) : (
                    <ReactMarkdown
                      components={{
                        p: ({ children }) => (
                          <p
                            style={{
                              margin: "4px 0",
                              color: "#DDDDDD",
                              fontFamily: "JetBrains Mono, monospace",
                              fontSize: 13,
                              lineHeight: 1.6,
                            }}
                          >
                            {children}
                          </p>
                        ),
                        strong: ({ children }) => (
                          <strong style={{ color: "#AAFF00", fontWeight: 700 }}>
                            {children}
                          </strong>
                        ),
                        li: ({ children }) => (
                          <li
                            style={{
                              color: "#DDDDDD",
                              margin: "2px 0",
                              fontSize: 13,
                              fontFamily: "JetBrains Mono, monospace",
                            }}
                          >
                            {children}
                          </li>
                        ),
                        ul: ({ children }) => (
                          <ul style={{ paddingLeft: 16, margin: "4px 0" }}>{children}</ul>
                        ),
                      }}
                    >
                      {content}
                    </ReactMarkdown>
                  )}
                </div>
                {showOpenNotes && (
                  <motion.button
                    initial={{ opacity: 0, y: 4 }}
                    animate={{ opacity: 1, y: 0 }}
                    onClick={openNotes}
                    style={{
                      marginTop: 6,
                      border: "1px solid rgba(139,92,246,0.55)",
                      background: "rgba(139,92,246,0.16)",
                      borderRadius: 999,
                      color: "#C4B5FD",
                      fontFamily: "JetBrains Mono, monospace",
                      fontSize: 11,
                      padding: "4px 10px",
                      cursor: "pointer",
                    }}
                  >
                    Open Notes -&gt;
                  </motion.button>
                )}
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
          onClick={send}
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
