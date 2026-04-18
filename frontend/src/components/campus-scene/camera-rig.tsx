import { OrbitControls } from "@react-three/drei"
import { useThree, useFrame } from "@react-three/fiber"
import { useRef } from "react"
import * as THREE from "three"
import type { OrbitControls as OrbitControlsImpl } from "three-stdlib"
import { useSceneStore } from "@/lib/scene-store"
import type { SceneCard } from "@/lib/agent-events"

const CAMERA_PRESETS: Record<SceneCard | "null", [number, number, number]> = {
  mensa:  [8, 4, 8],
  sports: [-8, 4, 8],
  moodle: [-8, 5, -6],
  events: [8, 5, -5],
  notes:  [0, 7, 9],
  thi:    [0, 7, -9],
  null:   [10, 5, 12],
}

const _target = new THREE.Vector3()

export default function CameraRig() {
  const controlsRef = useRef<OrbitControlsImpl>(null!)
  const { camera } = useThree()
  const activeCard = useSceneStore((s) => s.activeCard)

  useFrame(({ clock }) => {
    const key = activeCard ?? "null"
    const preset = CAMERA_PRESETS[key]

    // Smooth camera glide toward preset
    _target.set(...preset)
    camera.position.lerp(_target, 0.04)

    // Idle camera bob (only when no card active and auto-rotating)
    if (!activeCard) {
      camera.position.y += Math.sin(clock.elapsedTime * 0.3) * 0.02
    }

    if (controlsRef.current) {
      controlsRef.current.autoRotate = activeCard === null
    }
  })

  return (
    <OrbitControls
      ref={controlsRef}
      autoRotate
      autoRotateSpeed={0.3}
      enableDamping
      dampingFactor={0.05}
      enablePan={false}
      enableZoom={false}
      minDistance={8}
      maxDistance={20}
      minPolarAngle={Math.PI / 8}
      maxPolarAngle={Math.PI / 2.5}
      target={[0, 2, 0]}
      makeDefault
    />
  )
}
