import { useRef, useMemo } from "react"
import { useFrame } from "@react-three/fiber"
import * as THREE from "three"
import { useSceneStore } from "@/lib/scene-store"
import type { SceneCard } from "@/lib/agent-events"

const AMBIENT_COUNT = 80
const FLOW_COUNT = 40
const FLOW_FRAMES = 60

const CARD_POSITIONS: Record<SceneCard, [number, number, number]> = {
  mensa:  [-4.5, 2.0, 4.0],
  sports: [4.5, 1.8, 3.5],
  moodle: [5.5, 3.0, -1.0],
  events: [-5.0, 3.5, 0.5],
  notes:  [-1.0, 4.8, 3.0],
  thi:    [2.0, 5.5, -4.0],
}

const ORIGIN: [number, number, number] = [0, 1.5, 0]

export default function Particles() {
  const ambientRef = useRef<THREE.InstancedMesh>(null!)
  const flowRef = useRef<THREE.InstancedMesh>(null!)

  const ambientData = useMemo(() => {
    const positions = new Float32Array(AMBIENT_COUNT * 3)
    const velocities = new Float32Array(AMBIENT_COUNT * 3)
    // Per-particle: opacity (0.2-0.6), size (0.02-0.04), drift phase
    const opacities = new Float32Array(AMBIENT_COUNT)
    const sizes = new Float32Array(AMBIENT_COUNT)
    const driftPhase = new Float32Array(AMBIENT_COUNT)
    for (let i = 0; i < AMBIENT_COUNT; i++) {
      positions[i * 3 + 0] = (Math.random() - 0.5) * 20
      positions[i * 3 + 1] = Math.random() * 6
      positions[i * 3 + 0] = (Math.random() - 0.5) * 16
      positions[i * 3 + 1] = Math.random() * 6
      positions[i * 3 + 2] = (Math.random() - 0.5) * 16
      velocities[i * 3 + 2] = (Math.random() - 0.5) * 0.004
      opacities[i] = 0.2 + Math.random() * 0.4
      sizes[i] = 0.02 + Math.random() * 0.02
      driftPhase[i] = Math.random() * Math.PI * 2
    }
    return { positions, velocities, opacities, sizes, driftPhase }
  }, [])

  const flowData = useMemo(() => ({
    positions: new Float32Array(FLOW_COUNT * 3),
    active: new Uint8Array(FLOW_COUNT),
    frame: new Float32Array(FLOW_COUNT),
    origin: new Float32Array(FLOW_COUNT * 3),
    target: new Float32Array(FLOW_COUNT * 3),
  }), [])

  const dummy = useMemo(() => new THREE.Object3D(), [])
  const prevActiveCardRef = useRef<SceneCard | null>(null)
  const flowIdx = useRef(0)

  useFrame(({ clock }) => {
    const activeCard = useSceneStore.getState().activeCard
    const t = clock.elapsedTime

    if (activeCard !== prevActiveCardRef.current) {
      prevActiveCardRef.current = activeCard
      if (activeCard && CARD_POSITIONS[activeCard]) {
        const tgt = CARD_POSITIONS[activeCard]
        for (let f = 0; f < FLOW_COUNT; f++) {
          const idx = (flowIdx.current + f) % FLOW_COUNT
          flowData.origin[idx * 3 + 0] = ORIGIN[0] + (Math.random() - 0.5) * 0.4
          flowData.origin[idx * 3 + 1] = ORIGIN[1] + (Math.random() - 0.5) * 0.4
          flowData.origin[idx * 3 + 2] = ORIGIN[2] + (Math.random() - 0.5) * 0.4
          flowData.target[idx * 3 + 0] = tgt[0] + (Math.random() - 0.5) * 0.3
          flowData.target[idx * 3 + 1] = tgt[1] + (Math.random() - 0.5) * 0.3
          flowData.target[idx * 3 + 2] = tgt[2] + (Math.random() - 0.5) * 0.3
          flowData.frame[idx] = 0
          flowData.active[idx] = 1
        }
        flowIdx.current = (flowIdx.current + FLOW_COUNT) % FLOW_COUNT
      }
    }

    const amb = ambientRef.current
    if (amb) {
      for (let i = 0; i < AMBIENT_COUNT; i++) {
        ambientData.positions[i * 3 + 0] += ambientData.velocities[i * 3 + 0] + Math.sin(t * 0.3 + ambientData.driftPhase[i]) * 0.001
        ambientData.positions[i * 3 + 1] += ambientData.velocities[i * 3 + 1]
        ambientData.positions[i * 3 + 2] += ambientData.velocities[i * 3 + 2] + Math.cos(t * 0.3 + ambientData.driftPhase[i]) * 0.001
        if (ambientData.positions[i * 3 + 1] > 6) {
          ambientData.positions[i * 3 + 1] = 0
          ambientData.positions[i * 3 + 0] = (Math.random() - 0.5) * 16
          ambientData.positions[i * 3 + 2] = (Math.random() - 0.5) * 16
        }
        const s = ambientData.sizes[i]
        dummy.position.set(
          ambientData.positions[i * 3 + 0],
          ambientData.positions[i * 3 + 1],
          ambientData.positions[i * 3 + 2]
        )
        dummy.scale.setScalar(s / 0.02)
        dummy.updateMatrix()
        amb.setMatrixAt(i, dummy.matrix)
      }
      amb.instanceMatrix.needsUpdate = true
    }

    const flow = flowRef.current
    if (flow) {
      for (let i = 0; i < FLOW_COUNT; i++) {
        if (!flowData.active[i]) {
          dummy.position.set(0, -100, 0)
          dummy.scale.setScalar(1)
          dummy.updateMatrix()
          flow.setMatrixAt(i, dummy.matrix)
          continue
        }
        const prog = Math.min(flowData.frame[i] / FLOW_FRAMES, 1)
        dummy.position.set(
          flowData.origin[i * 3 + 0] + (flowData.target[i * 3 + 0] - flowData.origin[i * 3 + 0]) * prog,
          flowData.origin[i * 3 + 1] + (flowData.target[i * 3 + 1] - flowData.origin[i * 3 + 1]) * prog,
          flowData.origin[i * 3 + 2] + (flowData.target[i * 3 + 2] - flowData.origin[i * 3 + 2]) * prog,
        )
        dummy.scale.setScalar(1)
        dummy.updateMatrix()
        flow.setMatrixAt(i, dummy.matrix)
        flowData.frame[i]++
        if (flowData.frame[i] >= FLOW_FRAMES + 10) {
          flowData.active[i] = 0
        }
      }
      flow.instanceMatrix.needsUpdate = true
    }
  })

  return (
    <>
      {/* Ambient drifting particles — lime, variable opacity */}
      <instancedMesh ref={ambientRef} args={[undefined, undefined, AMBIENT_COUNT]}>
        <sphereGeometry args={[0.02, 4, 4]} />
        <meshBasicMaterial color="#AAFF00" transparent opacity={0.35} />
      </instancedMesh>

      {/* Flow particles: bright lime, travel toward active card */}
      <instancedMesh ref={flowRef} args={[undefined, undefined, FLOW_COUNT]}>
        <sphereGeometry args={[0.04, 4, 4]} />
        <meshBasicMaterial color="#AAFF00" transparent opacity={0.8} />
      </instancedMesh>
    </>
  )
}
