# /speckit.analyze — Uni-Co Phase 2

## CONTEXT
Hackathon deadline: Sunday 10:00 AM.
Current time: Saturday ~20:00. ~14 hours remaining.
Analyze everything generated so far and find every
problem before a single line of code is written.

## READ FIRST
Read all of these before analyzing anything:
- .speckit/constitution.md
- uni-co-specify.md
- .speckit/plan.md
- .speckit/tasks.md
- agent/graph.py
- agent/neuland.py
- agent/tools.py
- agent/server.py
- agent/state.py
- frontend/src/app/api/copilotkit/[[...slug]]/route.ts
- frontend/agent/main.py
- frontend/agent/langgraph.json
- frontend/package.json
- pyproject.toml

## LOAD EXTERNAL CONTEXT
```
npx opensrc neuland-ingolstadt/neuland.app-native
npx opensrc neuland-ingolstadt/neuland.app-backend
```

## VERIFY VIA FETCH MCP
Use the fetch tool on each URL before analyzing.
Record what you find — do not assume.

```
https://docs.copilotkit.ai
  → Does useCopilotChat have onToolCall parameter?
  → Does CopilotKit expose LangGraph interrupt() natively?
  → If yes: exact mechanism. If no: what is the alternative?

https://npmjs.com/package/three
  → Is 0.128.0 the correct r128 version?

https://npmjs.com/package/@react-three/fiber
  → Exact version compatible with three@0.128.0?
  → Flag if 8.17.10 is wrong.

https://npmjs.com/package/@react-three/drei
  → Exact version compatible with fiber v8 + r128?
  → Flag if 9.122.0 is wrong.

https://npmjs.com/package/@react-spring/three
  → Compatible with three r128?
  → Is useSpring exported from @react-spring/three?

https://npmjs.com/package/zustand
  → Any breaking changes in v5 vs v4?
  → Does create() signature still work as specified?

https://langchain-ai.github.io/langgraph/how-tos/human_in_the_loop/
  → interrupt() exact Python import path
  → How does frontend resume an interrupted graph?
  → Does this work through CopilotKit or need direct calls?

https://github.com/langchain-ai/langgraph-supervisor
  → create_supervisor() exact parameter names
  → Is agents parameter a list or dict?
  → Compatible langgraph version?
```

---

## ANALYSIS DIMENSIONS

### DIMENSION 1 — SPEC vs CONSTITUTION CONFLICTS
Check uni-co-specify.md against constitution.
Flag any of these if found:
- Microsoft Graph or MSAL references (BLOCKED)
- Moodle WS token references (BLOCKED)
- THI REST tools in DEFAULT_TOOLS (must stay in THI_TOOLS)
- "dishes" anywhere (must be "meals")
- "email" lowercase for sports contact (must be "eMail")
- "thiwebinfo" for news (must be "thinews")
- graph ID changed from "uni_co" (IMMUTABLE)
- route.ts modified (DO NOT TOUCH)

### DIMENSION 2 — API CORRECTNESS
Verify using fetch MCP results above.

Three.js r128:
- Box: drei component or raw mesh+geometry?
- RoundedBox: exists in drei v9? Correct args?
- Text: exists in drei v9? Correct props?
- OrbitControls: correct import in drei v9?
- useSpring: from @react-spring/three or drei?
- instancedMesh: correct TypeScript ref type?
- useFrame: state.clock.elapsed correct API?

CopilotKit:
- useCopilotChat: has onToolCall parameter?
- LangGraphAgent: correct import path?
- How to detect tool_start / tool_end events?
- Does CopilotKit handle interrupt() payloads?

LangGraph Python:
- interrupt() exact import path
- create_supervisor() exact params
- Supervisor export format for langgraph-cli
- InMemorySaver import path in langgraph 0.6.0

smtplib SMTP:
- smtp.office365.com:587 works for THI @thi.de?
- Does THI M365 block basic auth SMTP?
- If blocked: what is the fallback for demo?

### DIMENSION 3 — TASK DEPENDENCY VALIDATION
For each task in tasks.md check:
- Are all dependencies listed?
- Are there hidden dependencies not listed?
- Is owner (RAMEZ/OMAR) correct?
- Is time estimate realistic?
  Flag any Three.js or LangGraph task under 30 min.
- Is DONE WHEN specific and verifiable?
  Flag any "it works" condition — needs exact command.

Critical chains to verify:
- D5 (use-tool-bridge) depends on CopilotKit exposing
  tool events. If onToolCall does not exist: flag BLOCKER.
- E4 (interrupt → modal) is highest risk.
  If plan says TBD for interrupt delivery: flag BLOCKER.
- B2 (supervisor) must not break langgraph.json graph ID.
  Verify export is backward compatible.

### DIMENSION 4 — DEMO-KILLER RISKS
For each risk: SEVERITY, PROBABILITY, MITIGATION + FALLBACK.

R1: interrupt() never reaches frontend
  Highest probability demo-killer.
  Plan A: CopilotKit native interrupt support
  Plan B: FastAPI SSE "interrupt" event type
  Plan C: Frontend keyword detection in stream
  Specify which plan and exact implementation.

R2: smtplib blocked by M365 basic auth
  If email cannot send: confetti still fires,
  modal still closes, card still turns green.
  Demo looks successful regardless.
  Specify this fallback explicitly in tasks.

R3: Three.js version conflict with CopilotKit
  Check package.json for existing "three" entry.
  If conflict: plan resolution before Phase C starts.

R4: Moodle session cache expired
  Test RIGHT NOW: python -m agent "List my Moodle courses"
  If fails: re-auth immediately before hackathon WiFi
  becomes unreliable Sunday morning.

R5: langgraph-supervisor API mismatch
  Verify installed version API against the spec.
  If create_supervisor() params differ: correct tasks.

R6: Bedrock eu inference profile not enabled
  If eu.anthropic.claude-sonnet-4-5-20251001-v1:0 unavailable:
  fallback to eu.anthropic.claude-sonnet-4-20250514-v1:0

### DIMENSION 5 — MISSING TASKS
Check if these tasks exist in tasks.md.
Add them if missing:
- Add JetBrains Mono to globals.css
- Add @types/three to devDependencies
- Update langgraph.json if supervisor export name changes
- Update supervisor system prompt (not single-agent prompt)
- Test full demo on actual hackathon laptop
- Create throwaway THI demo account (not real credentials)
- Add QR code to deployed URL in final slide
- Pre-cache Moodle session before leaving for venue
- Demo mode fallback if WiFi fails (static responses)
- Reset scene state between demo steps (no stuck cards)

### DIMENSION 6 — TIME FEASIBILITY
Sum all CRITICAL task estimates per developer.
If either total exceeds 10 hours: flag which tasks to cut.
Verify Phase E (integration) has at least 2 hours for E4.
Verify Phase F has at least 1 hour buffer before 10:00 AM.

### DIMENSION 7 — FRONTEND ARCHITECTURE
Check for these React/Three.js pitfalls:
- CampusScene: uses dynamic import with ssr:false?
- Zustand store: works inside R3F Canvas component?
- Registration modal: uses createPortal to escape Canvas?
- useCopilotChat: called inside CopilotKit provider?
- toolHistory: capped at 100 entries to prevent leak?
- Camera animation: disables OrbitControls while moving?

### DIMENSION 8 — DEMO SCRIPT COMPLETENESS
Walk each of the 5 demo steps:
1. "Was gibt es heute in der Mensa?"
2. "Welche Sportkurse gibt es am Donnerstag?"
3. "List my Moodle courses"
4. "Melde mich für Volleyball am Donnerstag an"
5. "Was sind meine nächsten Deadlines?"

For each step verify:
- All required tools exist and are in correct agent
- Scene state resets cleanly after each step
- Modal can be triggered twice in same session
- Agent response is concise (not paragraph walls)
- Works in both German and English

---

## REQUIRED OUTPUT FORMAT

### BLOCKERS
Issues that make the plan unimplementable.
Fix before writing any code.
Format: [ID] [description] [exact fix]

### DEMO-KILLERS
Risks that could make the demo fail live.
Format: [ID] [description] [primary fix] [fallback]

### SPEC CORRECTIONS
Factual errors found in uni-co-specify.md.
Format: [location] [error] [correction]

### TASK CORRECTIONS
Tasks with wrong API, missing dependency, wrong owner,
or unrealistic estimate.
Format: [task ID] [issue] [correction]

### MISSING TASKS
Tasks implied but not listed.
Format: [new ID] [title] [owner] [estimate]

### VERSION MATRIX
Confirmed correct versions after fetch verification:
```
three: 
@react-three/fiber: 
@react-three/drei: 
@react-spring/three: 
framer-motion: 
zustand: 
canvas-confetti: 
langgraph: 
langgraph-supervisor: 
langchain-mcp-adapters: 
```

### INTERRUPT MECHANISM VERDICT
The confirmed correct way to get LangGraph interrupt()
from Python to React through CopilotKit.
Include a code snippet showing exact implementation.
This is the most important output of this analysis.

### GREEN LIGHTS
Everything confirmed correct, no changes needed.

### FINAL VERDICT
```
READY TO BUILD: yes / no
BLOCKERS REMAINING: [N]
FIRST 3 TASKS TO EXECUTE RIGHT NOW:
1. [task] — [owner]
2. [task] — [owner]
3. [task] — [owner]
```
