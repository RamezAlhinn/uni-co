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
      autoRotateSpeed={0.5}
      enableDamping
      dampingFactor={0.05}
      enablePan={false}
      enableZoom={false}
      minPolarAngle={Math.PI / 6}
      maxPolarAngle={Math.PI / 2.2}
      target={[0, 1.5, 0]}
      makeDefault
    />
  )
}
