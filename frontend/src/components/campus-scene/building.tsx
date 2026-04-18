"use client"
import { useRef } from "react"
import { Box } from "@react-three/drei"
import { useFrame } from "@react-three/fiber"
import * as THREE from "three"

export default function Building() {
  const mainRef  = useRef<THREE.MeshStandardMaterial>(null!)
  const towerRef = useRef<THREE.MeshStandardMaterial>(null!)
  const wingRef  = useRef<THREE.MeshStandardMaterial>(null!)
  const connRef  = useRef<THREE.MeshStandardMaterial>(null!)

  // Very slow pulse — suggests life without distracting
  useFrame(({ clock }) => {
    const pulse = Math.sin(clock.elapsedTime * 0.8) * 0.05
    if (mainRef.current)  mainRef.current.emissiveIntensity  = 0.4 + pulse
    if (towerRef.current) towerRef.current.emissiveIntensity = 0.5 + pulse
    if (wingRef.current)  wingRef.current.emissiveIntensity  = 0.3 + pulse
    if (connRef.current)  connRef.current.emissiveIntensity  = 0.6 + pulse
  })

  return (
    <group>
      {/* Main body */}
      <Box args={[4, 2, 3]} position={[0, 1, 0]} castShadow receiveShadow>
        <meshStandardMaterial ref={mainRef} color="#1A1A2E" emissive="#1a4a8a" emissiveIntensity={0.4} />
      </Box>

      {/* Tower */}
      <Box args={[1, 3, 1]} position={[1.5, 2.5, 0]} castShadow receiveShadow>
        <meshStandardMaterial ref={towerRef} color="#16213E" emissive="#1a4a8a" emissiveIntensity={0.5} />
      </Box>

      {/* Wing */}
      <Box args={[2, 1.5, 3]} position={[-2, 0.75, 0]} castShadow receiveShadow>
        <meshStandardMaterial ref={wingRef} color="#1A1A2E" emissive="#1a4a8a" emissiveIntensity={0.3} />
      </Box>

      {/* Connector */}
      <Box args={[1, 0.5, 1]} position={[0.5, 2, 0]} castShadow receiveShadow>
        <meshStandardMaterial ref={connRef} color="#0F3460" emissive="#1a4a8a" emissiveIntensity={0.6} />
      </Box>
    </group>
  )
}

