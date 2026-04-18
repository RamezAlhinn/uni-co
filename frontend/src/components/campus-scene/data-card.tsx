import { Box, Text } from "@react-three/drei"
import { useFrame } from "@react-three/fiber"
import { useSpring, animated } from "@react-spring/three"
import { useRef } from "react"
import * as THREE from "three"
import type { SceneCard } from "@/lib/agent-events"
import { CARD_LABELS, TOOL_TO_CARD } from "@/lib/agent-events"
import { useSceneStore } from "@/lib/scene-store"

type CardDef = {
  id: SceneCard
  position: [number, number, number]
  rotation: [number, number, number]
  borderColor: string
  glowColor: string
  depthScale: number
}

const CARD_ICONS: Record<SceneCard, string> = {
  mensa:  "\uD83C\uDF7D",
  sports: "\u26BD",
  moodle: "\uD83D\uDCDA",
  events: "\uD83D\uDCC5",
  notes:  "\uD83D\uDCDD",
  thi:    "\uD83D\uDD12",
}

const CARDS: CardDef[] = [
  { id: "mensa",  position: [-5, 2, 3],   rotation: [0, 0.3, 0],    borderColor: "#AAFF00", glowColor: "#AAFF00", depthScale: 1.00 },
  { id: "sports", position: [5, 2, 3],    rotation: [0, -0.3, 0],   borderColor: "#AAFF00", glowColor: "#AAFF00", depthScale: 1.00 },
  { id: "moodle", position: [5, 3, -3],   rotation: [0, -0.5, 0],   borderColor: "#AAFF00", glowColor: "#AAFF00", depthScale: 0.92 },
  { id: "events", position: [-5, 3, -2],  rotation: [0, 0.5, 0],    borderColor: "#AAFF00", glowColor: "#AAFF00", depthScale: 0.94 },
  { id: "notes",  position: [0, 4.5, 4],  rotation: [-0.1, 0, 0],   borderColor: "#8B5CF6", glowColor: "#8B5CF6", depthScale: 0.88 },
  { id: "thi",    position: [-1, 5, -5],  rotation: [0.2, 0, 0],    borderColor: "#FF4444", glowColor: "#FF4444", depthScale: 0.70 },
]

// Card dimensions
const W = 2.0
const H = 1.2
const D = 0.12

function fmtTime(d: Date): string {
  return d.toLocaleTimeString("de-DE", { hour: "2-digit", minute: "2-digit" })
}

function getLastCardTime(cardId: SceneCard, lastToolTime: Record<string, Date>): string | null {
  const tools = Object.entries(TOOL_TO_CARD)
    .filter(([, card]) => card === cardId)
    .map(([tool]) => tool)
  let latest: Date | null = null
  for (const tool of tools) {
    const t = lastToolTime[tool]
    if (t && (!latest || t > latest)) latest = t
  }
  return latest ? fmtTime(latest) : null
}

// Lime border frame — 4 thin boxes
function BorderFrame({ color, matRef }: { color: string; matRef: React.RefObject<THREE.MeshStandardMaterial> }) {
  const hw = W / 2 + 0.03
  const hh = H / 2 + 0.02
  return (
    <>
      {/* Top */}
      <Box args={[W + 0.06, 0.04, 0.01]} position={[0, hh, 0.07]}>
        <meshStandardMaterial ref={matRef} color={color} emissive={color} emissiveIntensity={0.3} />
      </Box>
      {/* Bottom */}
      <Box args={[W + 0.06, 0.04, 0.01]} position={[0, -hh, 0.07]}>
        <meshStandardMaterial color={color} emissive={color} emissiveIntensity={0.3} />
      </Box>
      {/* Left */}
      <Box args={[0.04, H + 0.04, 0.01]} position={[-hw, 0, 0.07]}>
        <meshStandardMaterial color={color} emissive={color} emissiveIntensity={0.3} />
      </Box>
      {/* Right */}
      <Box args={[0.04, H + 0.04, 0.01]} position={[hw, 0, 0.07]}>
        <meshStandardMaterial color={color} emissive={color} emissiveIntensity={0.3} />
      </Box>
    </>
  )
}

function ThiCard({ card }: { card: CardDef }) {
  const bodyRef = useRef<THREE.MeshStandardMaterial>(null!)
  const borderRef = useRef<THREE.MeshStandardMaterial>(null!)
  useFrame(({ clock }) => {
    const pulse = 0.2 + Math.sin(clock.elapsedTime * 1.2) * 0.05
    if (bodyRef.current) bodyRef.current.emissiveIntensity = pulse
    if (borderRef.current) borderRef.current.emissiveIntensity = 0.2 + Math.sin(clock.elapsedTime * 1.2) * 0.05
  })
  return (
    <group position={card.position} rotation={card.rotation} scale={card.depthScale}>
      {/* Card body */}
      <Box args={[W, H, D]}>
        <meshStandardMaterial ref={bodyRef} color="#0f0505" emissive="#FF4444" emissiveIntensity={0.2} />
      </Box>
      {/* Face */}
      <mesh position={[0, 0, D / 2 + 0.001]}>
        <planeGeometry args={[W - 0.1, H - 0.1]} />
        <meshBasicMaterial color="#050505" transparent opacity={0.8} />
      </mesh>
      {/* Border frame */}
      <BorderFrame color="#FF4444" matRef={borderRef} />
      {/* Icon */}
      <Text position={[0, 0.25, D / 2 + 0.01]} fontSize={0.2} anchorX="center" anchorY="middle">
        {CARD_ICONS[card.id]}
      </Text>
      {/* Label */}
      <Text position={[0, 0.02, D / 2 + 0.01]} fontSize={0.16} color="#FFFFFF" anchorX="center" anchorY="middle">
        {CARD_LABELS[card.id]}
      </Text>
      {/* Status */}
      <Text position={[0, -0.2, D / 2 + 0.01]} fontSize={0.09} color="#FF4444" anchorX="center" anchorY="middle">
        Pending API Key
      </Text>
    </group>
  )
}

function DataCard({ card }: { card: CardDef }) {
  const activeCard = useSceneStore((s) => s.activeCard)
  const registeredCard = useSceneStore((s) => s.registeredCard)
  const lastToolTime = useSceneStore((s) => s.lastToolTime)
  const isActive = activeCard === card.id || registeredCard === card.id

  const { scale } = useSpring({
    scale: isActive ? 1.06 * card.depthScale : card.depthScale,
    config: { tension: 200, friction: 20 },
  })

  const bodyRef = useRef<THREE.MeshStandardMaterial>(null!)
  const borderRef = useRef<THREE.MeshStandardMaterial>(null!)
  const flashRef = useRef({ flashing: false, startTime: 0, wasActive: false })
  const groupRef = useRef<THREE.Group>(null!)

  useFrame(({ clock }) => {
    const now = clock.elapsedTime
    if (isActive && !flashRef.current.wasActive) {
      flashRef.current.flashing = true
      flashRef.current.startTime = now
      flashRef.current.wasActive = true
    } else if (!isActive) {
      flashRef.current.wasActive = false
      flashRef.current.flashing = false
    }

    if (bodyRef.current && borderRef.current) {
      if (flashRef.current.flashing) {
        const elapsed = now - flashRef.current.startTime
        const v = elapsed < 0.15 ? 1.5 : 1.0
        bodyRef.current.emissiveIntensity = v
        borderRef.current.emissiveIntensity = v
        if (elapsed >= 0.15) flashRef.current.flashing = false
      } else if (isActive) {
        bodyRef.current.emissiveIntensity = 1.0
        borderRef.current.emissiveIntensity = 1.5
      } else {
        const idle = Math.sin(now * 0.5) * 0.05 + 0.15
        bodyRef.current.emissiveIntensity = idle
        borderRef.current.emissiveIntensity = 0.3
      }
    }

    if (groupRef.current) {
      const targetY = isActive
        ? card.position[1] + Math.sin(now * 2) * 0.12
        : card.position[1]
      groupRef.current.position.y += (targetY - groupRef.current.position.y) * 0.1
    }
  })

  const lastQueryTime = getLastCardTime(card.id, lastToolTime)
  const notesBg = card.id === "notes" ? "#07050f" : "#050f05"

  return (
    <group ref={groupRef} position={card.position} rotation={card.rotation}>
      {isActive && (
        <pointLight color={card.glowColor} intensity={1.5} distance={3} />
      )}
      <animated.group scale={scale}>
        {/* Card body */}
        <Box args={[W, H, D]}>
          <meshStandardMaterial
            ref={bodyRef}
            color={isActive ? "#0a1e0a" : notesBg}
            emissive={card.borderColor}
            emissiveIntensity={0.15}
          />
        </Box>
        {/* Dark face plane */}
        <mesh position={[0, 0, D / 2 + 0.001]}>
          <planeGeometry args={[W - 0.1, H - 0.1]} />
          <meshBasicMaterial color="#050510" transparent opacity={0.8} />
        </mesh>
        {/* Border frame */}
        <BorderFrame color={card.borderColor} matRef={borderRef} />
        {/* Inner glow when active */}
        {isActive && (
          <Box args={[W - 0.2, H - 0.2, D + 0.01]}>
            <meshStandardMaterial
              color="#000000"
              emissive={card.borderColor}
              emissiveIntensity={0.4}
              transparent
              opacity={0.3}
            />
          </Box>
        )}
        {/* Icon */}
        <Text position={[0, 0.25, D / 2 + 0.01]} fontSize={0.2} anchorX="center" anchorY="middle">
          {CARD_ICONS[card.id]}
        </Text>
        {/* Label */}
        <Text position={[0, 0.02, D / 2 + 0.01]} fontSize={0.16} color="#FFFFFF" anchorX="center" anchorY="middle">
          {CARD_LABELS[card.id]}
        </Text>
        {/* Status line — only show last query time */}
        {lastQueryTime && (
          <Text
            position={[0, -0.2, D / 2 + 0.01]}
            fontSize={0.09}
            color={isActive ? card.borderColor : "#555577"}
            anchorX="center"
            anchorY="middle"
          >
            {lastQueryTime}
          </Text>
        )}
        {!lastQueryTime && (
          <Text
            position={[0, -0.2, D / 2 + 0.01]}
            fontSize={0.09}
            color={isActive ? card.borderColor : "#444455"}
            anchorX="center"
            anchorY="middle"
          >
            Ready
          </Text>
        )}
      </animated.group>
    </group>
  )
}

export default function DataCards() {
  return (
    <>
      {CARDS.map((card) =>
        card.id === "thi" ? (
          <ThiCard key={card.id} card={card} />
        ) : (
          <DataCard key={card.id} card={card} />
        )
      )}
    </>
  )
}