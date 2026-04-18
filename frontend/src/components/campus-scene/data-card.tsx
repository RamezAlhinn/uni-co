import { RoundedBox, Text } from "@react-three/drei"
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
}

const CARDS: CardDef[] = [
  { id: "mensa",  position: [3.5, 2.5, 2],    rotation: [0, -0.3, 0],    borderColor: "#AAFF00", glowColor: "#AAFF00" },
  { id: "sports", position: [-3.5, 2.5, 2],   rotation: [0, 0.3, 0],     borderColor: "#AAFF00", glowColor: "#AAFF00" },
  { id: "moodle", position: [3.5, 2.5, -2],   rotation: [0, -0.5, 0],    borderColor: "#AAFF00", glowColor: "#AAFF00" },
  { id: "events", position: [-3.5, 2.5, -2],  rotation: [0, 0.5, 0],     borderColor: "#AAFF00", glowColor: "#AAFF00" },
  { id: "notes",  position: [0, 4, 3],         rotation: [0, 0, 0],       borderColor: "#8B5CF6", glowColor: "#8B5CF6" },
  { id: "thi",    position: [0, 4, -3],        rotation: [0, Math.PI, 0], borderColor: "#EF4444", glowColor: "#EF4444" },
]

// Format a Date as HH:MM
function fmtTime(d: Date): string {
  return d.toLocaleTimeString("de-DE", { hour: "2-digit", minute: "2-digit" })
}

// Derive the last query time for a card from the tool time map
function getLastCardTime(cardId: SceneCard, lastToolTime: Record<string, Date>): string | null {
  // Find tools that map to this card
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

// THI card always slow-pulses red â€” never activates via store
function ThiCard({ card }: { card: CardDef }) {
  const matRef = useRef<THREE.MeshStandardMaterial>(null!)
  useFrame(({ clock }) => {
    if (matRef.current) {
      matRef.current.emissiveIntensity = 0.2 + Math.sin(clock.elapsedTime * 1.2) * 0.15
    }
  })
  return (
    <group position={card.position} rotation={card.rotation}>
      <RoundedBox args={[1.8, 1.1, 0.12]} smoothness={6}>
        <meshStandardMaterial ref={matRef} color="#0A0A2E" emissive="#EF4444" emissiveIntensity={0.3} />
      </RoundedBox>
      <RoundedBox args={[1.85, 1.15, 0.12]} smoothness={6}>
        <meshBasicMaterial color="#EF4444" wireframe />
      </RoundedBox>
      {/* Dark backing plane for text readability */}
      <mesh position={[0, 0, 0.065]}>
        <planeGeometry args={[1.6, 0.9]} />
        <meshBasicMaterial color="#050510" transparent opacity={0.7} />
      </mesh>
      <Text position={[0, 0.1, 0.075]} fontSize={0.16} color="#CCCCCC" anchorX="center" anchorY="middle">
        {CARD_LABELS[card.id]}
      </Text>
      <Text position={[0, -0.12, 0.075]} fontSize={0.09} color="#FF4444" anchorX="center" anchorY="middle">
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

  const { scale, emissiveIntensity } = useSpring({
    scale: isActive ? 1.08 : 1.0,
    emissiveIntensity: isActive ? 1.2 : 0.1,
    config: { tension: 200, friction: 20 },
  })

  const matRef = useRef<THREE.MeshStandardMaterial>(null!)
  const flashRef = useRef({ flashing: false, startTime: 0, wasActive: false })
  const groupRef = useRef<THREE.Group>(null!)

  useFrame(({ clock }) => {
    const now = clock.elapsedTime

    // Flash on card becoming active: spike emissiveIntensity to 2.0 for 150ms
    if (isActive && !flashRef.current.wasActive) {
      flashRef.current.flashing = true
      flashRef.current.startTime = now
      flashRef.current.wasActive = true
    } else if (!isActive) {
      flashRef.current.wasActive = false
      flashRef.current.flashing = false
    }

    if (matRef.current) {
      if (flashRef.current.flashing) {
        const elapsed = now - flashRef.current.startTime
        if (elapsed < 0.15) {
          matRef.current.emissiveIntensity = 2.0
        } else {
          flashRef.current.flashing = false
          matRef.current.emissiveIntensity = 1.2
        }
      } else if (!isActive) {
        // Idle breathing: oscillates 0.05â€“0.12 on 4s cycle
        matRef.current.emissiveIntensity = Math.sin(now * 0.5) * 0.035 + 0.085
      }
    }

    // Float animation when active
    if (groupRef.current) {
      const targetY = isActive
        ? card.position[1] + Math.sin(now * 2) * 0.12
        : card.position[1]
      groupRef.current.position.y += (targetY - groupRef.current.position.y) * 0.1
    }
  })

  const lastQueryTime = getLastCardTime(card.id, lastToolTime)

  return (
    <group ref={groupRef} position={card.position} rotation={card.rotation}>
      {/* Active point light with card-specific color */}
      {isActive && (
        <pointLight color={card.glowColor} intensity={1.5} distance={3} />
      )}

      {/* Card body */}
      <animated.group scale={scale}>
        <RoundedBox args={[1.8, 1.1, 0.12]} smoothness={6}>
          <animated.meshStandardMaterial
            ref={matRef}
            color="#0A0A2E"
            emissive={card.borderColor}
            emissiveIntensity={emissiveIntensity}
          />
        </RoundedBox>
        <RoundedBox args={[1.85, 1.15, 0.12]} smoothness={6}>
          <meshBasicMaterial color={card.borderColor} wireframe />
        </RoundedBox>

        {/* Dark backing plane for text readability */}
        <mesh position={[0, 0, 0.065]}>
          <planeGeometry args={[1.6, 0.9]} />
          <meshBasicMaterial color="#050510" transparent opacity={0.7} />
        </mesh>

        {/* Main label */}
        <Text position={[0, 0.1, 0.075]} fontSize={0.16} color="#CCCCCC" anchorX="center" anchorY="middle">
          {CARD_LABELS[card.id]}
        </Text>

        {/* Sublabel: last query time or idle */}
        <Text position={[0, -0.12, 0.075]} fontSize={0.09} color={isActive ? card.borderColor : "#555577"} anchorX="center" anchorY="middle">
          {lastQueryTime ? lastQueryTime : (isActive ? "Aktiv" : "Bereit")}
        </Text>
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
