"use client"
import { Canvas } from "@react-three/fiber"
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
    gradient.addColorStop(1, "rgba(10,10,10,0.85)")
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
    mat.color.set("#AAFF00")
    mat.transparent = true
    mat.opacity = 0.035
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
      camera={{ position: [7, 4, 7], fov: 50 }}
    >
      {/* Closer fog range — building pops, far cards hazy */}
      <fog attach="fog" args={["#0A0A0A", 12, 28]} />
      <Lights />
      <Building />
      <DataCards />
      <Particles />
      <CameraRig />

      {/* Ground plane */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
        <planeGeometry args={[24, 24]} />
        <meshStandardMaterial color="#111111" />
      </mesh>

      {/* Subtle transparent grid */}
      <TransparentGrid />

      {/* Vignette darkens edges, keeps center bright */}
      <GroundVignette />
    </Canvas>
  )
}
