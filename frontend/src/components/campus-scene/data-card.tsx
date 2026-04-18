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
  { id: "mensa",  position: [3.5, 2.5, 2],    rotation: [0, -0.3, 0],    borderColor: "#AAFF00", glowColor: "#AAFF00", depthScale: 1.00 },
  { id: "sports", position: [-3.5, 2.5, 2],   rotation: [0, 0.3, 0],     borderColor: "#AAFF00", glowColor: "#AAFF00", depthScale: 1.00 },
  { id: "moodle", position: [3.5, 2.5, -2],   rotation: [0, -0.5, 0],    borderColor: "#AAFF00", glowColor: "#AAFF00", depthScale: 0.92 },
  { id: "events", position: [-3.5, 2.5, -2],  rotation: [0, 0.5, 0],     borderColor: "#AAFF00", glowColor: "#AAFF00", depthScale: 0.94 },
  { id: "notes",  position: [0, 4, 3],         rotation: [0, 0, 0],       borderColor: "#6D28D9", glowColor: "#6D28D9", depthScale: 0.88 },
  { id: "thi",    position: [0, 4.5, -4],      rotation: [0, Math.PI, 0], borderColor: "#EF4444", glowColor: "#EF4444", depthScale: 0.75 },
]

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

function ThiCard({ card }: { card: CardDef }) {
  const matRef = useRef<THREE.MeshStandardMaterial>(null!)
  useFrame(({ clock }) => {
    if (matRef.current) {
      matRef.current.emissiveIntensity = 0.2 + Math.sin(clock.elapsedTime * 1.2) * 0.1
    }
  })
  return (
    <group position={card.position} rotation={card.rotation} scale={card.depthScale}>
      <RoundedBox args={[1.8, 1.1, 0.12]} smoothness={6}>
        <meshStandardMaterial ref={matRef} color="#060d06" emissive="#EF4444" emissiveIntensity={0.2} />
      </RoundedBox>
      <RoundedBox args={[1.85, 1.15, 0.12]} smoothness={6}>
        <meshBasicMaterial color="#EF4444" wireframe />
      </RoundedBox>
      <mesh position={[0, 0, 0.065]}>
        <planeGeometry args={[1.6, 0.9]} />
        <meshBasicMaterial color="#050510" transparent opacity={0.75} />
      </mesh>
      <Text position={[0, 0.22, 0.076]} fontSize={0.22} anchorX="center" anchorY="middle">
        {CARD_ICONS[card.id]}
      </Text>
      <Text position={[0, 0.0, 0.076]} fontSize={0.18} color="#FFFFFF" anchorX="center" anchorY="middle">
        {CARD_LABELS[card.id]}
      </Text>
      <Text position={[0, -0.2, 0.076]} fontSize={0.09} color="#FF4444" anchorX="center" anchorY="middle">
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
    scale: isActive ? 1.1 * card.depthScale : card.depthScale,
    emissiveIntensity: isActive ? 1.0 : 0.15,
    config: { tension: 200, friction: 20 },
  })

  const matRef = useRef<THREE.MeshStandardMaterial>(null!)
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
    if (matRef.current) {
      if (flashRef.current.flashing) {
        const elapsed = now - flashRef.current.startTime
        if (elapsed < 0.15) {
          matRef.current.emissiveIntensity = 1.5
        } else {
          flashRef.current.flashing = false
          matRef.current.emissiveIntensity = 1.0
        }
      } else if (!isActive) {
        matRef.current.emissiveIntensity = Math.sin(now * 0.5) * 0.05 + 0.15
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
  const activeGlowColor = card.id === "notes" ? card.borderColor : card.glowColor

  return (
    <group ref={groupRef} position={card.position} rotation={card.rotation}>
      {isActive && (
        <pointLight color={activeGlowColor} intensity={1.5} distance={3} />
      )}
      <animated.group scale={scale}>
        <RoundedBox args={[1.8, 1.1, 0.12]} smoothness={6}>
          <animated.meshStandardMaterial
            ref={matRef}
            color={isActive ? "#0a1e0a" : "#050f05"}
            emissive={card.borderColor}
            emissiveIntensity={emissiveIntensity}
          />
        </RoundedBox>
        <RoundedBox args={[1.85, 1.15, 0.12]} smoothness={6}>
          <meshBasicMaterial color={card.borderColor} wireframe />
        </RoundedBox>
        {isActive && (
          <RoundedBox args={[1.6, 0.95, 0.10]} smoothness={6}>
            <meshStandardMaterial
              color="#000000"
              emissive={activeGlowColor}
              emissiveIntensity={0.3}
              transparent
              opacity={0.5}
            />
          </RoundedBox>
        )}
        <mesh position={[0, 0, 0.065]}>
          <planeGeometry args={[1.6, 0.9]} />
          <meshBasicMaterial color="#050510" transparent opacity={0.75} />
        </mesh>
        <Text position={[0, 0.25, 0.076]} fontSize={0.22} anchorX="center" anchorY="middle">
          {CARD_ICONS[card.id]}
        </Text>
        <Text position={[0, 0.02, 0.076]} fontSize={0.18} color="#FFFFFF" anchorX="center" anchorY="middle">
          {CARD_LABELS[card.id]}
        </Text>
        {lastQueryTime && (
          <Text position={[0, -0.2, 0.076]} fontSize={0.09} color={isActive ? activeGlowColor : "#555577"} anchorX="center" anchorY="middle">
            {lastQueryTime}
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