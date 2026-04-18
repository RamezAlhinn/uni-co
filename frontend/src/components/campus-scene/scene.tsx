"use client"
import { Canvas } from "@react-three/fiber"
import { Stars } from "@react-three/drei"
import { useMemo } from "react"
import * as THREE from "three"
import Lights from "./lights"
import Building from "./building"
import DataCards from "./data-card"
import CameraRig from "./camera-rig"
import Particles from "./particles"

// Vignette: transparent center → dark edges, focuses attention on building
function GroundVignette() {
  const texture = useMemo(() => {
    if (typeof document === "undefined") return null
    const canvas = document.createElement("canvas")
    canvas.width = 512
    canvas.height = 512
    const ctx = canvas.getContext("2d")!
    const gradient = ctx.createRadialGradient(256, 256, 0, 256, 256, 320)
    gradient.addColorStop(0, "rgba(0,0,0,0)")
    gradient.addColorStop(1, "rgba(30,38,52,0.7)")
    ctx.fillStyle = gradient
    ctx.fillRect(0, 0, 512, 512)
    return new THREE.CanvasTexture(canvas)
  }, [])

  if (!texture) return null
  return (
    <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.01, 0]}>
      <planeGeometry args={[24, 24]} />
      <meshBasicMaterial map={texture} transparent depthWrite={false} />
    </mesh>
  )
}

// Subtle lime grid at correct opacity (Three.js Color ignores rgba alpha in string form)
function TransparentGrid() {
  const grid = useMemo(() => {
    const g = new THREE.GridHelper(24, 24)
    const mat = g.material as THREE.LineBasicMaterial
    mat.color.set("#7abf8d")
    mat.transparent = true
    mat.opacity = 0.02
    mat.vertexColors = false
    return g
  }, [])
  return <primitive object={grid} />
}

export default function Scene() {
  return (
    <Canvas
      shadows
      gl={{ antialias: true }}
      camera={{ position: [8, 4.5, 10], fov: 40 }}
    >
      <color attach="background" args={["#1a2030"]} />
      {/* Soft dusk fog for depth without crushing contrast */}
      <fog attach="fog" args={["#232b3a", 20, 48]} />
      <Lights />
      <Building />
      <DataCards />
      <Particles />
      <CameraRig />

      {/* Stars — white only, wide distribution */}
      <Stars radius={60} depth={50} count={400} factor={3} saturation={0} fade speed={0.4} />

      {/* Ground plane — large reflective dark surface */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
        <planeGeometry args={[40, 40]} />
        <meshStandardMaterial color="#1f2735" roughness={0.72} metalness={0.22} />
      </mesh>

      {/* Subtle transparent grid */}
      <TransparentGrid />

      {/* Vignette darkens edges, keeps center bright */}
      <GroundVignette />
    </Canvas>
  )
}
