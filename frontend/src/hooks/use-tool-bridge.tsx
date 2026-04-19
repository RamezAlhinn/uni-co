"use client"

import { useCopilotAction } from "@copilotkit/react-core"
import { useEffect, useRef } from "react"
import { useSceneStore } from "@/lib/scene-store"
import { TOOL_TO_CARD, type ToolName } from "@/lib/agent-events"
import ToolCallCard from "@/components/tool-call-card"

const OBSERVED_TOOLS: ToolName[] = [
  "get_mensa_menu", "get_university_sports", "register_for_sports",
  "get_moodle_courses", "get_moodle_upcoming_deadlines", "get_moodle_course_content",
  "search_notes", "read_note", "create_note", "append_to_note", "get_todos", "get_recent_notes",
  "get_tagged_notes", "get_server_time",
]

// ToolObserver renders ToolCallCard in the message stream and wires events to Zustand.
function ToolObserver({ toolName, index }: { toolName: ToolName; index: number }) {
  const setActiveCard = useSceneStore((s) => s.setActiveCard)
  const setThinking = useSceneStore((s) => s.setThinking)
  const setInterrupt = useSceneStore((s) => s.setInterrupt)
  const notesOpen = useSceneStore((s) => s.notesOpen)
  const setNotesNotification = useSceneStore((s) => s.setNotesNotification)
  const setLastToolTime = useSceneStore((s) => s.setLastToolTime)
  const addToolHistory = useSceneStore((s) => s.addToolHistory)
  const resetTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null)
  const recordedTerminalRef = useRef(false)

  useEffect(() => {
    return () => {
      if (resetTimerRef.current) clearTimeout(resetTimerRef.current)
    }
  }, [])

  useCopilotAction({
    name: toolName,
    available: "disabled",
    handler: async () => {
      const card = TOOL_TO_CARD[toolName] ?? null
      setThinking(true)
      if (card) setActiveCard(card)
      if (card === "notes" && !notesOpen) {
        setNotesNotification(true)
      }
      setLastToolTime(toolName, new Date())
      return undefined
    },
    render: ({ args, result, status }: { args: unknown; result: unknown; status: string }) => {
      const isRunning = status === "inProgress" || status === "executing"
      const isDone = status === "complete"
      const isTerminal = !isRunning
      const cardStatus = isRunning ? "running" : isDone ? "success" : "error"

      if (isRunning) {
        recordedTerminalRef.current = false
      }

      if (isTerminal && !recordedTerminalRef.current) {
        recordedTerminalRef.current = true

        // Registration fallback: open modal directly from tool result payload.
        if (toolName === "register_for_sports") {
          let payload: Record<string, unknown> | null = null
          if (result && typeof result === "object") {
            const action = (result as { action?: unknown }).action
            if (action === "confirm_email" || action === "open_url") {
              payload = result as Record<string, unknown>
            }
          } else if (typeof result === "string") {
            try {
              const parsed = JSON.parse(result)
              const action = (parsed as { action?: unknown }).action
              if (action === "confirm_email" || action === "open_url") {
                payload = parsed as Record<string, unknown>
              }
            } catch {
              payload = null
            }
          }
          if (payload) {
            setInterrupt(payload)
          }
        }

        addToolHistory({
          id: crypto.randomUUID(),
          tool: toolName,
          duration_ms: 0,
          status: isDone ? "success" : "error",
          timestamp: new Date(),
          input: args,
          output: result,
        })
        setThinking(false)
        if (toolName === "create_note" || toolName === "append_to_note") {
          window.dispatchEvent(new Event("notes:refresh"))
        }
        if (resetTimerRef.current) clearTimeout(resetTimerRef.current)
        resetTimerRef.current = setTimeout(() => setActiveCard(null), 2000)
      }

      return (
        <ToolCallCard
          toolName={toolName}
          status={cardStatus}
          input={args}
          output={isTerminal ? result : undefined}
          index={index}
        />
      ) as unknown as string
    },
  })

  return null
}

// ToolBridge renders one ToolObserver per tool.
export default function ToolBridge() {
  return (
    <>
      {OBSERVED_TOOLS.map((name, i) => (
        <ToolObserver key={name} toolName={name} index={i} />
      ))}
    </>
  )
}

