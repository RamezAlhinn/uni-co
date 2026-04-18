import { OrbitControls } from "@react-three/drei"
import { useThree, useFrame } from "@react-three/fiber"
import { useRef } from "react"
import * as THREE from "three"
import type { OrbitControls as OrbitControlsImpl } from "three-stdlib"
import { useSceneStore } from "@/lib/scene-store"
import type { SceneCard } from "@/lib/agent-events"

const CAMERA_PRESETS: Record<SceneCard | "null", [number, number, number]> = {
  mensa:  [-7, 4, 6],
  sports: [7, 4, 6],
  moodle: [0, 6, -5],
  events: [-6, 5, -4],
  notes:  [0, 7, 4],
  thi:    [9, 6, 9],
  null:   [9, 6, 9],
}

export default function CameraRig() {
  const controlsRef = useRef<OrbitControlsImpl>(null!)
  const { camera } = useThree()
  const activeCard = useSceneStore((s) => s.activeCard)

  // Smooth camera glide toward preset position
  useFrame(() => {
    const key = activeCard ?? "null"
    const target = CAMERA_PRESETS[key]
    camera.position.lerp(new THREE.Vector3(...target), 0.04)

    if (controlsRef.current) {
      // Disable autoRotate when a card is active
      controlsRef.current.autoRotate = activeCard === null
    }
  })

  return (
    <OrbitControls
      ref={controlsRef}
      autoRotate
      autoRotateSpeed={0.5}
      enablePan={false}
      enableZoom={false}
      minPolarAngle={Math.PI / 6}
      maxPolarAngle={Math.PI / 2.2}
      target={[0, 1.5, 0]}
      makeDefault
    />
  )
}
