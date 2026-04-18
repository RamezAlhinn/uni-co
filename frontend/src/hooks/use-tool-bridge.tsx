"use client"

import { useCopilotAction } from "@copilotkit/react-core"
import { useSceneStore } from "@/lib/scene-store"
import { TOOL_TO_CARD, type ToolName } from "@/lib/agent-events"
import ToolCallCard from "@/components/tool-call-card"

const OBSERVED_TOOLS: ToolName[] = [
  "get_mensa_menu", "get_university_sports", "register_for_sports",
  "get_moodle_courses", "get_moodle_upcoming_deadlines", "get_moodle_course_content",
  "search_notes", "read_note", "get_todos", "get_recent_notes",
  "get_tagged_notes", "get_server_time",
]

// ToolObserver renders ToolCallCard in the message stream and wires events to Zustand.
function ToolObserver({ toolName, index }: { toolName: ToolName; index: number }) {
  const setActiveCard = useSceneStore((s) => s.setActiveCard)
  const setThinking = useSceneStore((s) => s.setThinking)
  const setLastToolTime = useSceneStore((s) => s.setLastToolTime)
  const addToolHistory = useSceneStore((s) => s.addToolHistory)

  useCopilotAction({
    name: toolName,
    available: "disabled",
    handler: async () => {
      const card = TOOL_TO_CARD[toolName] ?? null
      setThinking(true)
      if (card) setActiveCard(card)
      setLastToolTime(toolName, new Date())
      return undefined
    },
    render: ({ args, result, status }) => {
      const isRunning = status === "inProgress" || status === "executing"
      const isDone = status === "complete"

      if (isDone) {
        addToolHistory({
          id: crypto.randomUUID(),
          tool: toolName,
          duration_ms: 0,
          status: "success",
          timestamp: new Date(),
          input: args,
          output: result,
        })
        setThinking(false)
        setTimeout(() => setActiveCard(null), 2000)
      }

      return (
        <ToolCallCard
          toolName={toolName}
          status={isRunning ? "running" : "success"}
          input={args}
          output={isDone ? result : undefined}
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

