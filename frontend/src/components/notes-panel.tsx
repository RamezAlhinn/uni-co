"use client"

import { AnimatePresence, motion } from "framer-motion"
import { useEffect, useMemo, useState } from "react"
import { useSceneStore } from "@/lib/scene-store"

type NoteItem = {
  title: string
  preview: string
  modified: number
  path?: string
}

type NoteDetail = {
  title: string
  content: string
}

const API_BASE = "http://localhost:8000"

type EditorMode = "list" | "editor"

function relTime(epochSeconds: number): string {
  const diffMs = Date.now() - epochSeconds * 1000
  const mins = Math.floor(diffMs / 60000)
  if (mins < 1) return "just now"
  if (mins < 60) return `${mins}m ago`
  const hours = Math.floor(mins / 60)
  if (hours < 24) return `${hours}h ago`
  const days = Math.floor(hours / 24)
  return `${days}d ago`
}

function wordsCount(s: string): number {
  const t = s.trim()
  if (!t) return 0
  return t.split(/\s+/).length
}

export default function NotesPanel() {
  const notesOpen = useSceneStore((s) => s.notesOpen)
  const closeNotes = useSceneStore((s) => s.closeNotes)

  const [mode, setMode] = useState<EditorMode>("list")
  const [notes, setNotes] = useState<NoteItem[]>([])
  const [loadingList, setLoadingList] = useState(false)
  const [loadingNote, setLoadingNote] = useState(false)
  const [saving, setSaving] = useState(false)
  const [configured, setConfigured] = useState(true)
  const [search, setSearch] = useState("")

  const [selectedTitle, setSelectedTitle] = useState("")
  const [title, setTitle] = useState("")
  const [content, setContent] = useState("")

  const [toast, setToast] = useState<{ kind: "error" | "ok"; text: string } | null>(null)
  const [savedVisible, setSavedVisible] = useState(false)

  const showToast = (kind: "error" | "ok", text: string) => {
    setToast({ kind, text })
    window.setTimeout(() => setToast(null), 2200)
  }

  const refreshList = async () => {
    setLoadingList(true)
    try {
      const res = await fetch(`${API_BASE}/notes`, { cache: "no-store" })
      const data = (await res.json()) as { notes?: NoteItem[]; configured?: boolean }
      setConfigured(Boolean(data.configured))
      setNotes(Array.isArray(data.notes) ? data.notes : [])
    } catch {
      setNotes([])
      setConfigured(false)
      showToast("error", "Failed to load notes")
    } finally {
      setLoadingList(false)
    }
  }

  const openExisting = async (noteTitle: string) => {
    setLoadingNote(true)
    setMode("editor")
    try {
      const res = await fetch(`${API_BASE}/notes/${encodeURIComponent(noteTitle)}`, { cache: "no-store" })
      const data = (await res.json()) as Partial<NoteDetail> & { error?: string }
      if (!res.ok || data.error) {
        showToast("error", "Note not found")
        return
      }
      setSelectedTitle(noteTitle)
      setTitle(data.title ?? noteTitle)
      setContent(data.content ?? "")
    } catch {
      showToast("error", "Note not found")
    } finally {
      setLoadingNote(false)
    }
  }

  const startNew = () => {
    setMode("editor")
    setSelectedTitle("")
    setTitle("")
    setContent("")
  }

  const backToList = () => {
    setMode("list")
  }

  const doSave = async (append: boolean) => {
    if (!title.trim()) {
      showToast("error", "Title required")
      return
    }
    setSaving(true)
    try {
      const res = await fetch(`${API_BASE}/notes`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ title: title.trim(), content, append }),
      })
      console.log("Saving note with payload:", { title: title.trim(), content, append })
      console.log("Response from /notes endpoint:", res)
      const data = (await res.json()) as { error?: string }
      console.log("Response data:", data)
      if (!res.ok || data.error) {
        showToast("error", "Save failed")
        return
      }
      setSavedVisible(true)
      window.setTimeout(() => setSavedVisible(false), 1200)
      await refreshList()
      setSelectedTitle(title.trim())
      window.dispatchEvent(new Event("notes:refresh"))
    } catch {
      showToast("error", "Save failed")
    } finally {
      setSaving(false)
    }
  }

  const doDelete = async () => {
    const t = selectedTitle || title
    if (!t.trim()) return
    try {
      const res = await fetch(`${API_BASE}/notes/${encodeURIComponent(t.trim())}`, { method: "DELETE" })
      const data = (await res.json()) as { error?: string }
      if (!res.ok || data.error) {
        showToast("error", "Delete failed")
        return
      }
      setMode("list")
      setSelectedTitle("")
      setTitle("")
      setContent("")
      await refreshList()
      showToast("ok", "Deleted")
      window.dispatchEvent(new Event("notes:refresh"))
    } catch {
      showToast("error", "Delete failed")
    }
  }

  useEffect(() => {
    if (notesOpen) {
      void refreshList()
    }
  }, [notesOpen])

  useEffect(() => {
    const onRefresh = () => {
      if (notesOpen) {
        void refreshList()
      }
    }
    window.addEventListener("notes:refresh", onRefresh)
    return () => window.removeEventListener("notes:refresh", onRefresh)
  }, [notesOpen])

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase()
    if (!q) return notes
    return notes.filter((n) => n.title.toLowerCase().includes(q) || n.preview.toLowerCase().includes(q))
  }, [notes, search])

  const wordCount = wordsCount(content)

  return (
    <AnimatePresence>
      {notesOpen && (
        <motion.aside
          key="notes-panel"
          initial={{ x: 380 }}
          animate={{ x: 0 }}
          exit={{ x: 380 }}
          transition={{ type: "spring", stiffness: 220, damping: 26, mass: 0.7 }}
          style={{
            position: "fixed",
            right: 0,
            top: 48,
            height: "calc(100vh - 48px - 52px)",
            width: 380,
            zIndex: 40,
            background: "rgba(7, 5, 15, 0.97)",
            borderLeft: "1px solid rgba(139, 92, 246, 0.3)",
            display: "flex",
            flexDirection: "column",
          }}
        >
          <div
            style={{
              height: 42,
              borderBottom: "1px solid rgba(139, 92, 246, 0.2)",
              display: "flex",
              alignItems: "center",
              justifyContent: "space-between",
              padding: "0 12px",
            }}
          >
            <span style={{ fontFamily: "JetBrains Mono, monospace", fontSize: 14, color: "#8B5CF6" }}>🧠 Notes</span>
            <div style={{ display: "flex", gap: 8, alignItems: "center" }}>
              <button
                onClick={startNew}
                style={{
                  border: "1px solid rgba(139, 92, 246, 0.5)",
                  borderRadius: 6,
                  background: "transparent",
                  color: "#C4B5FD",
                  fontFamily: "JetBrains Mono, monospace",
                  fontSize: 11,
                  padding: "4px 8px",
                  cursor: "pointer",
                }}
              >
                + New Note
              </button>
              <button
                onClick={closeNotes}
                style={{
                  border: "none",
                  background: "transparent",
                  color: "#AAA",
                  fontSize: 18,
                  lineHeight: 1,
                  cursor: "pointer",
                }}
              >
                ×
              </button>
            </div>
          </div>

          {mode === "list" ? (
            <div style={{ display: "flex", flexDirection: "column", minHeight: 0, height: "100%" }}>
              <div style={{ padding: 12, borderBottom: "1px solid rgba(139, 92, 246, 0.12)" }}>
                <input
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  placeholder="Search notes..."
                  style={{
                    width: "100%",
                    height: 34,
                    background: "rgba(255,255,255,0.03)",
                    border: "1px solid rgba(139, 92, 246, 0.25)",
                    borderRadius: 8,
                    color: "#DDD",
                    fontFamily: "JetBrains Mono, monospace",
                    fontSize: 12,
                    padding: "0 10px",
                    outline: "none",
                  }}
                />
              </div>

              {!configured && (
                <div style={{ padding: 12, color: "#B7B7C5", fontFamily: "JetBrains Mono, monospace", fontSize: 12, lineHeight: 1.6 }}>
                  Set LOGSEQ_GRAPH_PATH in .env to connect your Logseq vault
                  <pre style={{ marginTop: 10, padding: 10, background: "rgba(0,0,0,0.35)", borderRadius: 8, color: "#C4B5FD", overflowX: "auto" }}>
LOGSEQ_GRAPH_PATH=C:\\Users\\you\\Documents\\Logseq
                  </pre>
                </div>
              )}

              <div style={{ overflowY: "auto", minHeight: 0, padding: 10, display: "flex", flexDirection: "column", gap: 8 }}>
                {loadingList && (
                  <>
                    {Array.from({ length: 6 }).map((_, i) => (
                      <div key={i} style={{ height: 72, borderRadius: 8, background: "linear-gradient(90deg, rgba(255,255,255,0.03), rgba(255,255,255,0.08), rgba(255,255,255,0.03))", backgroundSize: "200% 100%", animation: "notes-shimmer 1.2s linear infinite" }} />
                    ))}
                  </>
                )}

                {!loadingList && filtered.map((n, i) => (
                  <motion.button
                    key={n.path ?? n.title}
                    initial={{ opacity: 0, y: 8 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ delay: i * 0.03 }}
                    onClick={() => void openExisting(n.title)}
                    style={{
                      textAlign: "left",
                      border: "none",
                      background: "rgba(255,255,255,0.03)",
                      borderLeft: "3px solid rgba(139,92,246,0.4)",
                      borderRadius: 8,
                      padding: 12,
                      cursor: "pointer",
                    }}
                  >
                    <div style={{ color: "#FFF", fontSize: 13, fontFamily: "JetBrains Mono, monospace", marginBottom: 6 }}>{n.title}</div>
                    <div style={{ color: "#888", fontSize: 11, lineHeight: 1.4, display: "-webkit-box", WebkitLineClamp: 2, WebkitBoxOrient: "vertical", overflow: "hidden" }}>{n.preview}</div>
                    <div style={{ color: "#555", fontSize: 10, marginTop: 8 }}>{relTime(n.modified)}</div>
                  </motion.button>
                ))}
              </div>
            </div>
          ) : (
            <motion.div
              initial={{ opacity: 0, x: 10 }}
              animate={{ opacity: 1, x: 0 }}
              style={{ display: "flex", flexDirection: "column", minHeight: 0, height: "100%" }}
            >
              <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", padding: 12, borderBottom: "1px solid rgba(139, 92, 246, 0.12)" }}>
                <button
                  onClick={backToList}
                  style={{ border: "none", background: "transparent", color: "#C4B5FD", fontFamily: "JetBrains Mono, monospace", fontSize: 12, cursor: "pointer" }}
                >
                  ← Notes
                </button>
                {loadingNote && <span style={{ color: "#777", fontSize: 11 }}>Loading...</span>}
              </div>

              <div style={{ padding: "8px 12px 0" }}>
                <input
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  placeholder="Untitled"
                  style={{
                    width: "100%",
                    height: 42,
                    border: "none",
                    outline: "none",
                    background: "transparent",
                    color: "#FFF",
                    fontFamily: "JetBrains Mono, monospace",
                    fontSize: 16,
                  }}
                />
              </div>

              <div style={{ flex: 1, minHeight: 0, padding: "0 12px 12px" }}>
                <textarea
                  value={content}
                  onChange={(e) => setContent(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === "Tab") {
                      e.preventDefault()
                      const target = e.currentTarget
                      const start = target.selectionStart
                      const end = target.selectionEnd
                      const next = `${content.slice(0, start)}  ${content.slice(end)}`
                      setContent(next)
                      window.requestAnimationFrame(() => {
                        target.selectionStart = start + 2
                        target.selectionEnd = start + 2
                      })
                    }
                  }}
                  placeholder="Write your note..."
                  style={{
                    width: "100%",
                    height: "100%",
                    border: "none",
                    outline: "none",
                    borderRadius: 8,
                    background: "rgba(255,255,255,0.02)",
                    color: "#DDDDDD",
                    lineHeight: 1.7,
                    fontFamily: "JetBrains Mono, monospace",
                    fontSize: 13,
                    padding: 12,
                    resize: "none",
                  }}
                />
              </div>

              <div style={{ height: 44, borderTop: "1px solid rgba(139, 92, 246, 0.15)", display: "flex", alignItems: "center", justifyContent: "space-between", padding: "0 10px" }}>
                <span style={{ color: "#555", fontSize: 11, fontFamily: "JetBrains Mono, monospace" }}>{wordCount} words</span>
                <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
                  <AnimatePresence>
                    {savedVisible && (
                      <motion.span
                        initial={{ opacity: 0 }}
                        animate={{ opacity: 1 }}
                        exit={{ opacity: 0 }}
                        style={{ color: "#A78BFA", fontSize: 11, fontFamily: "JetBrains Mono, monospace" }}
                      >
                        Saved ✓
                      </motion.span>
                    )}
                  </AnimatePresence>
                  <button
                    onClick={() => void doSave(false)}
                    disabled={saving}
                    style={{ border: "none", borderRadius: 6, background: "#8B5CF6", color: "#FFF", fontSize: 12, padding: "6px 10px", cursor: "pointer", fontFamily: "JetBrains Mono, monospace" }}
                  >
                    {saving ? "Saving..." : "Save"}
                  </button>
                  <button
                    onClick={() => void doSave(true)}
                    disabled={saving}
                    style={{ border: "1px solid rgba(139,92,246,0.7)", borderRadius: 6, background: "transparent", color: "#C4B5FD", fontSize: 12, padding: "5px 10px", cursor: "pointer", fontFamily: "JetBrains Mono, monospace" }}
                  >
                    Append
                  </button>
                  <button
                    onClick={() => void doDelete()}
                    style={{ border: "1px solid rgba(239,68,68,0.8)", borderRadius: 6, background: "transparent", color: "#ef4444", fontSize: 12, padding: "5px 10px", cursor: "pointer", fontFamily: "JetBrains Mono, monospace" }}
                  >
                    Delete
                  </button>
                </div>
              </div>
            </motion.div>
          )}

          <AnimatePresence>
            {toast && (
              <motion.div
                initial={{ opacity: 0, y: 6 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -4 }}
                style={{
                  position: "absolute",
                  right: 12,
                  bottom: 56,
                  borderRadius: 8,
                  padding: "8px 10px",
                  fontFamily: "JetBrains Mono, monospace",
                  fontSize: 11,
                  color: "#fff",
                  background: toast.kind === "error" ? "rgba(127, 29, 29, 0.95)" : "rgba(67, 56, 202, 0.9)",
                  border: toast.kind === "error" ? "1px solid rgba(248,113,113,0.5)" : "1px solid rgba(167,139,250,0.5)",
                }}
              >
                {toast.text}
              </motion.div>
            )}
          </AnimatePresence>

          <style>{`
            @keyframes notes-shimmer {
              0% { background-position: 200% 0; }
              100% { background-position: -200% 0; }
            }
          `}</style>
        </motion.aside>
      )}
    </AnimatePresence>
  )
}
