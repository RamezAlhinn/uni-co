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
  notesOpen: boolean
  helpOpen: boolean
  notesNotification: boolean
  lastToolTime: Record<string, Date>
  toolHistory: ToolHistoryEntry[]
  interruptPayload: Record<string, unknown> | null
  setActiveCard: (card: SceneCard | null) => void
  setRegisteredCard: (card: SceneCard | null) => void
  setThinking: (v: boolean) => void
  toggleNotes: () => void
  openNotes: () => void
  closeNotes: () => void
  toggleHelp: () => void
  openHelp: () => void
  closeHelp: () => void
  setNotesNotification: (v: boolean) => void
  setLastToolTime: (tool: string, t: Date) => void
  addToolHistory: (entry: ToolHistoryEntry) => void
  setInterrupt: (payload: Record<string, unknown>) => void
  clearInterrupt: () => void
}

export const useSceneStore = create<SceneStore>((set) => ({
  activeCard: null,
  registeredCard: null,
  isThinking: false,
  notesOpen: false,
  helpOpen: false,
  notesNotification: false,
  lastToolTime: {},
  toolHistory: [],
  interruptPayload: null,
  setActiveCard: (card) => set({ activeCard: card }),
  setRegisteredCard: (card) => set({ registeredCard: card }),
  setThinking: (v) => set({ isThinking: v }),
  toggleNotes: () =>
    set((s) => ({
      notesOpen: !s.notesOpen,
      notesNotification: !s.notesOpen ? false : s.notesNotification,
    })),
  openNotes: () => set({ notesOpen: true, notesNotification: false }),
  closeNotes: () => set({ notesOpen: false }),
  toggleHelp: () => set((s) => ({ helpOpen: !s.helpOpen })),
  openHelp: () => set({ helpOpen: true }),
  closeHelp: () => set({ helpOpen: false }),
  setNotesNotification: (v) => set({ notesNotification: v }),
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
