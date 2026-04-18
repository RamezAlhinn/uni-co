import { create } from "zustand"
import type { SceneCard, ToolHistoryEntry } from "./agent-events"

declare global {
  interface Window {
    useSceneStore?: typeof useSceneStore
  }
}

type SceneStore = {
  activeCard: SceneCard | null
  registeredCard: SceneCard | null
  isThinking: boolean
  lastToolTime: Record<string, Date>
  toolHistory: ToolHistoryEntry[]
  interruptPayload: Record<string, unknown> | null
  setActiveCard: (card: SceneCard | null) => void
  setRegisteredCard: (card: SceneCard | null) => void
  setThinking: (v: boolean) => void
  setLastToolTime: (tool: string, t: Date) => void
  addToolHistory: (entry: ToolHistoryEntry) => void
  setInterrupt: (payload: Record<string, unknown>) => void
  clearInterrupt: () => void
}

export const useSceneStore = create<SceneStore>((set) => ({
  activeCard: null,
  registeredCard: null,
  isThinking: false,
  lastToolTime: {},
  toolHistory: [],
  interruptPayload: null,
  setActiveCard: (card) => set({ activeCard: card }),
  setRegisteredCard: (card) => set({ registeredCard: card }),
  setThinking: (v) => set({ isThinking: v }),
  setLastToolTime: (tool, t) =>
    set((s) => ({ lastToolTime: { ...s.lastToolTime, [tool]: t } })),
  addToolHistory: (entry) =>
    set((s) => ({ toolHistory: [...s.toolHistory.slice(-99), entry] })),
  setInterrupt: (payload) => set({ interruptPayload: payload }),
  clearInterrupt: () => set({ interruptPayload: null }),
}))

// Dev diagnostics hook: lets QA run window.useSceneStore.getState() in browser console.
if (typeof window !== "undefined" && process.env.NODE_ENV !== "production") {
  window.useSceneStore = useSceneStore
}
