"use client"
import { Canvas } from "@react-three/fiber"
import { Stats } from "@react-three/drei"
import Lights from "./lights"
import Building from "./building"
import DataCards from "./data-card"
import CameraRig from "./camera-rig"
import Particles from "./particles"

export default function Scene() {
  return (
    <Canvas
      shadows
      gl={{ antialias: true }}
      camera={{ position: [9, 6, 9], fov: 50 }}
    >
      <Stats />
      {/* Cinematic depth fog */}
      <fog attach="fog" args={["#0A0A0A", 15, 35]} />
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

      {/* Grid */}
      <gridHelper args={[24, 24, "rgba(170,255,0,0.08)", "rgba(170,255,0,0.08)"]} />
    </Canvas>
  )
}
