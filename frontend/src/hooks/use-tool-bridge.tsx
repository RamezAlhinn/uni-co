"use client"

import { useCopilotAction } from "@copilotkit/react-core"
import { useSceneStore } from "@/lib/scene-store"
import { TOOL_TO_CARD, type ToolName } from "@/lib/agent-events"

const OBSERVED_TOOLS: ToolName[] = [
  "get_mensa_menu", "get_sports_offerings", "register_for_sports",
  "get_moodle_courses", "get_moodle_assignments", "get_moodle_calendar",
  "search_notes", "read_note", "get_todos", "get_recent_notes",
  "get_tagged_notes", "get_server_time",
]

// ToolObserver renders nothing but wires one tool name to Zustand.
// Must be a component (not a hook call in a loop) for hooks rules compliance.
function ToolObserver({ toolName }: { toolName: ToolName }) {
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
    render: ({ result, status }) => {
      if (status === "complete") {
        addToolHistory({
          id: crypto.randomUUID(),
          tool: toolName,
          duration_ms: 0,
          status: "success",
          timestamp: new Date(),
          input: undefined,
          output: result,
        })
        setThinking(false)
        setTimeout(() => setActiveCard(null), 2000)
      }
      return ""
    },
  })

  return null
}

// ToolBridge renders one ToolObserver per tool.
// Import and render this component inside ChatPanel (D3).
export default function ToolBridge() {
  return (
    <>
      {OBSERVED_TOOLS.map((name) => (
        <ToolObserver key={name} toolName={name} />
      ))}
    </>
  )
}
