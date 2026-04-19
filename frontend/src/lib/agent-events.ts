export type ToolName =
  | "get_mensa_menu" | "get_university_sports" | "register_for_sports"
  | "get_moodle_courses" | "get_moodle_upcoming_deadlines" | "get_moodle_course_content"
  | "search_notes" | "read_note" | "create_note" | "append_to_note" | "get_todos" | "get_recent_notes" | "get_tagged_notes"
  | "get_server_time"

export type SceneCard = "mensa" | "sports" | "moodle" | "events" | "notes" | "thi"

export type AgentEvent = {
  type: "tool_start" | "tool_end"
  tool: ToolName
  status?: "success" | "error"
  duration_ms?: number
  input?: unknown
  output?: unknown
}

export type ToolHistoryEntry = {
  id: string
  tool: string
  duration_ms: number
  status: "success" | "error"
  timestamp: Date
  input: unknown
  output: unknown
}

export const TOOL_TO_CARD: Record<ToolName, SceneCard> = {
  get_mensa_menu: "mensa",
  get_university_sports: "sports",
  register_for_sports: "sports",
  get_moodle_courses: "moodle",
  get_moodle_upcoming_deadlines: "moodle",
  get_moodle_course_content: "moodle",
  search_notes: "notes",
  read_note: "notes",
  create_note: "notes",
  append_to_note: "notes",
  get_todos: "notes",
  get_recent_notes: "notes",
  get_tagged_notes: "notes",
  get_server_time: "events",
}

export const CARD_LABELS: Record<SceneCard, string> = {
  mensa: "Mensa",
  sports: "Sports",
  moodle: "Moodle",
  events: "Events",
  notes: "Notes",
  thi: "THI API",
}
