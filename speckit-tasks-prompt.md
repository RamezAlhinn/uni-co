# /speckit.tasks — Uni-Co Phase 2

## CONTEXT
Hackathon deadline: Sunday 10:00 AM.
Current time: Saturday ~19:30. ~14.5 hours remaining.
Ramez = backend (Python/LangGraph/AWS).
Omar = frontend (TypeScript/React/Three.js).
Phase 1 is working. Do not rebuild it.

## BEFORE GENERATING TASKS
Read: .speckit/constitution.md, .speckit/plan.md, uni-co-specify.md

## TASK FORMAT
Every task must follow this exact format:

```
ID: T0XX
OWNER: RAMEZ | OMAR | BOTH
PHASE: A | B | C | D | E | F
PRIORITY: CRITICAL | BONUS
ESTIMATE: Xh Xmin
DEPENDS ON: T0XX, T0XX | NONE
TITLE: Short imperative title
DESCRIPTION: Exact steps, file paths, function names.
DONE WHEN: Exact command to run + exact expected output.
```

---

## PHASE A — FOUNDATION (target: done by 20:30)
Both work in parallel. No dependencies between Ramez and Omar here.

### Ramez — Phase A
- A-R1: Verify AWS Bedrock credentials in .env work
  Run verify_bedrock.py (create it if missing).
  DONE WHEN: script prints model response with no error.

- A-R2: Verify existing Phase 1 tools still work
  Run: python -m agent "Was gibt es heute in der Mensa?"
  Run: python -m agent "List my Moodle courses"
  DONE WHEN: both return real data.

- A-R3: Add missing env vars to .env
  Add: LOGSEQ_GRAPH_PATH, BRAVE_API_KEY (can be empty).
  DONE WHEN: .env.example updated, no import errors.

### Omar — Phase A
- A-O1: Install npm packages with pinned versions
  three@0.128.0, @react-three/fiber@8.x,
  @react-three/drei@9.x, @react-spring/three@9.x,
  framer-motion@11, zustand@5,
  canvas-confetti + @types/canvas-confetti,
  @fontsource/jetbrains-mono, @fontsource/inter
  DONE WHEN: npm run build passes, zero errors.

- A-O2: Create frontend/src/lib/agent-events.ts
  TypeScript types only: ToolName, AgentEvent,
  SceneCard, TOOL_TO_CARD map, CARD_LABELS map.
  No logic — pure type definitions.
  DONE WHEN: file imports without TypeScript errors.

- A-O3: Create frontend/src/lib/scene-store.ts
  Zustand store with: activeCard, isThinking,
  lastToolTime, toolHistory, interruptPayload.
  All actions: setActiveCard, setThinking,
  setLastToolTime, addToolHistory,
  setInterrupt, clearInterrupt.
  DONE WHEN: useSceneStore imports and types check.

---

## PHASE B — BACKEND (target: done by 23:00)
Ramez only. Omar works Phase C in parallel.

- B1 CRITICAL: Add register_for_sports to agent/neuland.py
  LangGraph interrupt() with payload shape:
  {action, to, subject, draft, sport_title,
   weekday, startTime, endTime, location}
  On approved=True: smtplib SMTP send,
  server smtp.office365.com:587, STARTTLS.
  del password immediately after send.
  Add to NEULAND_TOOLS.
  DONE WHEN: python -m agent "Melde mich für Volleyball an"
  shows interrupt event in terminal output.

- B2 CRITICAL: Upgrade agent/graph.py to supervisor
  Replace create_react_agent with create_supervisor
  from langgraph_supervisor.
  Four agents: neuland_agent (Neuland tools + register),
  moodle_agent (Moodle tools),
  web_agent (get_server_time + MCP tools placeholder),
  notes_agent (notes tools placeholder).
  thi_agent: commented out skeleton only.
  Keep export variable name and graph ID "uni_co".
  DONE WHEN: python -m agent "Was gibt es in der Mensa?"
  returns real food data through the supervisor.

- B3 BONUS: Create agent/notes_tools.py
  Five tools using pathlib on LOGSEQ_GRAPH_PATH:
  search_notes, read_note, get_todos,
  get_recent_notes, get_tagged_notes.
  Graceful return if path not set.
  Add notes_agent to supervisor in graph.py.
  DONE WHEN: python -m agent "Search my notes for AI"
  returns results from Logseq vault.

- B4 BONUS: Wire MCP tools into web_agent
  YouTube transcript, Brave Search, Wikipedia,
  arXiv, Fetch via langchain-mcp-adapters.
  Only attempt after B1+B2+B3 complete.
  DONE WHEN: python -m agent "Search web for THI Ingolstadt"
  returns real web results.

- B5 CRITICAL: Verify FastAPI SSE emits tool events
  Check /chat endpoint in agent/server.py.
  Must emit tool_start and tool_end SSE events.
  If missing: add structured event emission.
  DONE WHEN: curl http://localhost:8000/chat with mensa
  query shows "event: tool_start" in SSE stream.

---

## PHASE C — THREE.JS SCENE (target: done by 23:30)
Omar only. Ramez works Phase B in parallel.

- C1 CRITICAL: Create campus-scene/index.tsx
  Canvas wrapper, Suspense, dynamic import ssr:false.
  Smoke test: single rotating Box inside.
  DONE WHEN: rotating box visible at 60fps, zero
  console errors.

- C2 CRITICAL: Create campus-scene/lights.tsx
  Ambient, point (lime #AAFF00), point (white),
  hemisphere (sky #0A0A2E, ground #000).
  Depends: C1.

- C3 CRITICAL: Create campus-scene/building.tsx
  Four Box primitives: main [0,1,0] size [4,2,3],
  tower [1.5,2.5,0] size [1,3,1],
  wing [-2,0.75,0] size [2,1.5,3],
  connector [0.5,2,0] size [1,0.5,1].
  Colors: #1A1A2E/#16213E, emissive #0F3460.
  Depends: C2.
  DONE WHEN: building visible with shadows.

- C4 CRITICAL: Add ground + grid to scene.tsx
  PlaneGeometry 24x24, color #111111.
  GridHelper lime rgba(170,255,0,0.08).
  Depends: C2.

- C5 CRITICAL: Create campus-scene/data-card.tsx
  All 6 cards: mensa, sports, moodle, events, notes, thi.
  Positions and rotations from spec.
  RoundedBox args [1.8, 1.1, 0.12, 6].
  Text labels via drei Text component.
  Static only — no animations yet.
  THI card: red border, never activates.
  Notes card: purple border #8B5CF6.
  Depends: C3.
  DONE WHEN: all 6 cards visible at correct positions.

- C6 CRITICAL: Create campus-scene/camera-rig.tsx
  OrbitControls: autoRotate when idle, no pan, no zoom.
  minPolarAngle PI/6, maxPolarAngle PI/2.2.
  Target [0, 1.5, 0], initial position [9, 6, 9].
  Depends: C5.
  DONE WHEN: scene auto-rotates when nothing active.

- C7 CRITICAL: Wire cards to Zustand store
  data-card.tsx reads activeCard from useSceneStore.
  Active: scale 1.08 spring, emissive pulse, glow light.
  camera-rig.tsx: spring to card position on change.
  THI card: slow red pulse always regardless.
  Notes card: pulses purple when active.
  Depends: C6, A-O3.
  DONE WHEN: setActiveCard("mensa") in browser console
  causes mensa card to glow and camera to move.

- C8 BONUS: Create campus-scene/particles.tsx
  200 ambient particles, instanced mesh.
  Pre-allocate Float32Array in useRef.
  No new object allocation in useFrame.
  40 flow particles on activeCard change.
  Depends: C7.
  DONE WHEN: particles at 60fps via Stats overlay.

---

## PHASE D — UI COMPONENTS (target: done by 00:30)
Omar only.

- D1 CRITICAL: Replace frontend/src/app/page.tsx
  Split layout: Header 48px + panels + ActivityFeed 52px.
  Left 40% = ChatPanel placeholder.
  Right 60% = CampusScene (dynamic import, ssr:false).
  Bottom = ActivityFeed.
  DONE WHEN: layout renders at 1280px, no scrollbars,
  no content overlap.

- D2 CRITICAL: Create components/header.tsx
  Logo JetBrains Mono 18px + thinking dot (reads
  isThinking from Zustand).
  Status pills: Neuland green, Moodle green,
  THI yellow "Pending Key", Logseq conditional.
  Depends: D1, A-O3.

- D3 CRITICAL: Create components/chat-panel.tsx
  useCopilotChat hook integration.
  Empty state: 4 suggested prompt pills.
  User messages: right-aligned, lime border.
  Agent messages: left, JetBrains Mono, typewriter.
  Progress bar: Framer Motion, lime, top of panel.
  Input textarea + submit button.
  Depends: D1.
  DONE WHEN: message sent, response visible in panel.

- D4 CRITICAL: Create components/tool-call-card.tsx
  Props: toolName, status, input, output, duration_ms.
  Running: pulsing lime dot.
  Done: checkmark + duration badge.
  Error: red X + message.
  Icon per tool from TOOL_TO_CARD.
  Framer Motion slide-up entrance.
  Depends: A-O2.

- D5 CRITICAL: Create hooks/use-tool-bridge.ts
  CopilotKit onToolCall → Zustand store updates.
  tool_start: setThinking(true), setActiveCard(card),
  setLastToolTime(name, new Date()).
  tool_end: addToolHistory entry, setThinking(false),
  setTimeout 2000ms → setActiveCard(null).
  Interrupt detection → setInterrupt(payload).
  Depends: D3, D4, A-O3.
  DONE WHEN: mensa query causes mensa card to pulse
  in Three.js scene.

- D6 BONUS: Create components/activity-feed.tsx
  Horizontal scrolling pill timeline.
  Reads toolHistory from Zustand (max 100).
  Framer Motion layout animation.
  Click → JSON drawer bottom sheet.
  Depends: D5.

- D7 CRITICAL: Create components/registration-modal.tsx
  Reads interruptPayload from useSceneStore.
  AnimatePresence + spring slide-up from bottom.
  Sport title, details row in lime.
  Editable textarea with draft email.
  Senden: canvas-confetti + sports card stays lime + close.
  Abbrechen: clearInterrupt() + slide down.
  Uses createPortal to render outside Canvas z-index.
  Depends: D5, A-O3.
  DONE WHEN: setInterrupt({action:"confirm_email",...})
  in console causes modal to appear.

- D8 BONUS: Create components/onboarding.tsx
  Only if D7 complete before 01:00.
  CSS particle animation, glass card, credential inputs.
  Show when /health says credentials not configured.

---

## PHASE E — INTEGRATION (target: done by 03:00)
Both developers. Do not start until B1+B2 and C7+D5 done.

- E1 CRITICAL: Demo step 1 end-to-end
  Mensa query → response + mensa card pulses.
  DONE WHEN: verified 3 times in a row.

- E2 CRITICAL: Demo step 2 end-to-end
  Sports query → response + sports card pulses.
  DONE WHEN: verified 3 times in a row.

- E3 CRITICAL: Demo step 3 end-to-end
  Moodle query → real courses + moodle card pulses.
  DONE WHEN: Ramez's courses visible. 3 times.

- E4 CRITICAL: Demo step 4 end-to-end (highest risk)
  "Melde mich für Volleyball an" →
  interrupt fires → modal appears →
  approve → email sent → confetti → card green.
  PRIMARY PLAN: FastAPI SSE emits "interrupt" event,
  frontend EventSource detects it, calls setInterrupt().
  FALLBACK: if interrupt unreliable, modal appears on
  keyword "confirm_email" detected in stream text.
  DONE WHEN: full flow works 3 times in a row.
  Ramez owns interrupt mechanism.
  Omar owns modal rendering and confetti.

- E5 CRITICAL: Demo step 5 end-to-end
  Deadlines query → Moodle calendar + moodle card.
  DONE WHEN: real deadlines visible. 3 times.

- E6 BONUS: Notes integration
  "Suche Computer Vision in Notizen" →
  notes found + purple notes card pulses.
  Depends: B3, C7.

- E7 CRITICAL: Full demo run
  All 5 steps back to back, no errors, under 90 seconds.
  Scene resets between steps (no stuck glowing cards).
  Repeat 3 full runs. Fix anything that breaks.
  DONE WHEN: 3 clean consecutive full runs complete.

---

## PHASE F — POLISH AND SUBMISSION (target: done by 09:30)
Do NOT start until E7 is passing.

- F1 CRITICAL: Production build passes
  npm run build, zero TypeScript errors, zero warnings.
  Fix all issues before deployment.

- F2 CRITICAL: AWS deployment
  Agent: ECS Fargate (Playwright needs persistent browser).
  Dockerfile: Python 3.12 + playwright install chromium.
  Push to ECR, create ECS task, ALB for public URL.
  Frontend: Vercel deploy, set AGENT_URL env var.
  DONE WHEN: demo works on public URL, not localhost.

- F3 CRITICAL: Performance check on demo laptop
  Open Stats overlay (drei Stats component temporarily).
  Must be 58-60fps during all 5 demo steps.
  Below 55fps: reduce particles to 80.
  Below 50fps: disable shadows.
  Remove Stats before final demo.

- F4 CRITICAL: Demo rehearsal x3
  Both present together. Ramez narrates, Omar drives.
  Time each run (must be under 90 seconds).
  Verify German + English queries both work.
  Verify modal can fire twice in same session.

- F5 CRITICAL: Presentation slides (max 8 slides)
  1. Title: Uni-Co + tagline
  2. The Problem
  3. Architecture (3 data layers diagram)
  4. Live Demo slide (just says "Demo")
  5. Technical depth
  6. Honest: the locked THI API card
  7. Roadmap (multi-university)
  8. Thank you + QR to deployed URL

- F6 BONUS: AI trailer video
  Submit Veo 3 prompt with photos of Ramez + Omar.
  90-second cinematic trailer.
  Only if F1-F5 complete before 08:00.

---

## TIMELINE

```
19:30 → 20:30   Phase A (both in parallel)
20:30 → 23:00   Phase B (Ramez) + Phase C (Omar)
23:00 → 00:30   Phase D (Omar) + B3/B4 if time (Ramez)
00:30 → 03:00   Phase E integration (both)
03:00 → 06:00   Phase F: deploy + build + fix
06:00 → 08:00   Demo rehearsal x3 + slides
08:00 → 09:30   Trailer video (bonus) + final checks
09:30 → 10:00   Buffer
10:00           SUBMISSION
```

## CUT ORDER IF RUNNING BEHIND
1. Cut D8 (onboarding)
2. Cut C8 (flow particles)
3. Cut B4 (MCP web tools)
4. Cut B3 + E6 (Logseq notes)
5. Cut D6 (activity feed drawer)
6. Cut F6 (trailer video)
7. NEVER CUT: E1-E7, D7, B1, B2, F2, F4, F5

## FINAL OUTPUT REQUIRED
After generating all tasks output:

TOTAL TASKS: [N] ([N] CRITICAL / [N] BONUS)
RAMEZ CRITICAL TOTAL: [N]h
OMAR CRITICAL TOTAL: [N]h

RAMEZ CRITICAL PATH:
A-R1 → A-R2 → A-R3 → B1 → B2 → B5 → E4 → E7 → F2 → F4

OMAR CRITICAL PATH:
A-O1 → A-O2 → A-O3 → C1 → C2 → C3+C4 → C5 → C6 → C7
→ D1 → D2 → D3 → D4 → D5 → D7 → E1-E7 → F1 → F3 → F4

FIRST 3 TASKS RIGHT NOW:
1. [task] — [owner]
2. [task] — [owner]
3. [task] — [owner]
