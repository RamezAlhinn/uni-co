"use client"
import { Box, Text } from "@react-three/drei"

export default function Building() {
  return (
    <group>
      {/* Base slab - ground floor */}
      <Box args={[6, 0.6, 4]} position={[0, 0.3, 0]} castShadow receiveShadow>
        <meshStandardMaterial color="#2D2D2D" emissive="#1a1a1a" emissiveIntensity={0.2} roughness={0.9} metalness={0.1} />
      </Box>

      {/* Main facade - tall front face */}
      <Box args={[5, 4, 0.3]} position={[0.5, 2.2, 0]} castShadow receiveShadow>
        <meshStandardMaterial color="#2D2D2D" emissive="#1a1a1a" emissiveIntensity={0.15} roughness={0.85} metalness={0.15} />
      </Box>

      {/* Left wing */}
      <Box args={[1.5, 3, 3.5]} position={[-2.5, 1.5, -0.5]} castShadow receiveShadow>
        <meshStandardMaterial color="#333333" emissive="#111111" emissiveIntensity={0.1} roughness={0.9} />
      </Box>

      {/* Right section */}
      <Box args={[2, 2.4, 3]} position={[2, 1.2, -0.8]} castShadow receiveShadow>
        <meshStandardMaterial color="#2D2D2D" emissive="#111111" emissiveIntensity={0.1} roughness={0.9} />
      </Box>

      {/* Roof overhang */}
      <Box args={[5.5, 0.15, 1.5]} position={[0.5, 4.3, 0.8]} castShadow>
        <meshStandardMaterial color="#1a1a1a" emissive="#000000" emissiveIntensity={0.05} />
      </Box>

      {/* Large glass window panel */}
      <Box args={[3.5, 2.8, 0.05]} position={[0.5, 2.5, 0.16]}>
        <meshStandardMaterial
          color="#0a1628"
          emissive="#1a3a5c"
          emissiveIntensity={0.6}
          transparent
          opacity={0.9}
          roughness={0.1}
          metalness={0.8}
        />
      </Box>

      {/* Small window left */}
      <Box args={[0.8, 1.5, 0.05]} position={[-1.5, 2.0, 0.16]}>
        <meshStandardMaterial
          color="#0a1628"
          emissive="#1a3a5c"
          emissiveIntensity={0.4}
          transparent
          opacity={0.85}
          roughness={0.1}
          metalness={0.8}
        />
      </Box>

      {/* Window reflection lines - horizontal bars */}
      <Box args={[3.5, 0.04, 0.02]} position={[0.5, 1.8, 0.19]}>
        <meshStandardMaterial color="#ffffff" emissive="#ffffff" emissiveIntensity={0.1} />
      </Box>
      <Box args={[3.5, 0.04, 0.02]} position={[0.5, 2.5, 0.19]}>
        <meshStandardMaterial color="#ffffff" emissive="#ffffff" emissiveIntensity={0.1} />
      </Box>
      <Box args={[3.5, 0.04, 0.02]} position={[0.5, 3.2, 0.19]}>
        <meshStandardMaterial color="#ffffff" emissive="#ffffff" emissiveIntensity={0.1} />
      </Box>

      {/* THI Logo on facade */}
      <Text
        position={[0.5, 3.8, 0.2]}
        fontSize={0.5}
        color="#FFFFFF"
        anchorX="center"
        anchorY="middle"
      >
        thi
      </Text>
      <Text
        position={[0.5, 3.38, 0.2]}
        fontSize={0.1}
        color="#999999"
        anchorX="center"
        anchorY="middle"
      >
        Technische Hochschule Ingolstadt
      </Text>
    </group>
  )
}