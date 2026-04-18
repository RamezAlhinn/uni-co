import { RoundedBox, Text } from "@react-three/drei"
import { useFrame } from "@react-three/fiber"
import { useSpring, animated } from "@react-spring/three"
import { useRef } from "react"
import * as THREE from "three"
import type { SceneCard } from "@/lib/agent-events"
import { CARD_LABELS } from "@/lib/agent-events"
import { useSceneStore } from "@/lib/scene-store"

type CardDef = {
  id: SceneCard
  position: [number, number, number]
  rotation: [number, number, number]
  borderColor: string
}

const CARDS: CardDef[] = [
  { id: "mensa",  position: [3.5, 2.5, 2],    rotation: [0, -0.3, 0],    borderColor: "#AAFF00" },
  { id: "sports", position: [-3.5, 2.5, 2],   rotation: [0, 0.3, 0],     borderColor: "#AAFF00" },
  { id: "moodle", position: [3.5, 2.5, -2],   rotation: [0, -0.5, 0],    borderColor: "#AAFF00" },
  { id: "events", position: [-3.5, 2.5, -2],  rotation: [0, 0.5, 0],     borderColor: "#AAFF00" },
  { id: "notes",  position: [0, 4, 3],         rotation: [0, 0, 0],       borderColor: "#8B5CF6" },
  { id: "thi",    position: [0, 4, -3],        rotation: [0, Math.PI, 0], borderColor: "#EF4444" },
]

// THI card always slow-pulses red — never activates via store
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
      <Text position={[0, 0, 0.07]} fontSize={0.18} color="#CCCCCC" anchorX="center" anchorY="middle">
        {CARD_LABELS[card.id]}
      </Text>
    </group>
  )
}

function DataCard({ card }: { card: CardDef }) {
  const activeCard = useSceneStore((s) => s.activeCard)
  const isActive = activeCard === card.id

  const { scale, emissiveIntensity } = useSpring({
    scale: isActive ? 1.08 : 1.0,
    emissiveIntensity: isActive ? 0.6 : 0.1,
    config: { tension: 200, friction: 20 },
  })

  // Float animation when active
  const groupRef = useRef<THREE.Group>(null!)
  useFrame(({ clock }) => {
    if (groupRef.current && isActive) {
      groupRef.current.position.y = card.position[1] + Math.sin(clock.elapsedTime * 2) * 0.12
    } else if (groupRef.current) {
      groupRef.current.position.y = card.position[1]
    }
  })

  return (
    <group ref={groupRef} position={card.position} rotation={card.rotation}>
      {/* Active point light */}
      {isActive && (
        <pointLight color={card.borderColor} intensity={1.5} distance={3} />
      )}

      {/* Card body with spring scale and emissive */}
      <animated.group scale={scale}>
        <RoundedBox args={[1.8, 1.1, 0.12]} smoothness={6}>
          <animated.meshStandardMaterial
            color="#0A0A2E"
            emissive={card.borderColor}
            emissiveIntensity={emissiveIntensity}
          />
        </RoundedBox>
        <RoundedBox args={[1.85, 1.15, 0.12]} smoothness={6}>
          <meshBasicMaterial color={card.borderColor} wireframe />
        </RoundedBox>
        <Text position={[0, 0, 0.07]} fontSize={0.18} color="#CCCCCC" anchorX="center" anchorY="middle">
          {CARD_LABELS[card.id]}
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
