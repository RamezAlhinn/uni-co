"use client"
import { Box, Text } from "@react-three/drei"

export default function Building() {
  return (
    <group>
      {/* Base slab */}
      <Box args={[6, 0.6, 4]} position={[0, 0.3, 0]} castShadow receiveShadow>
        <meshStandardMaterial color="#565f6d" emissive="#2b313a" emissiveIntensity={0.35} roughness={0.75} metalness={0.2} />
      </Box>

      {/* Main facade — tall front face, clearly visible */}
      <Box args={[5, 4, 0.3]} position={[0.5, 2.2, 0]} castShadow receiveShadow>
        <meshStandardMaterial color="#8a95a6" emissive="#3d4654" emissiveIntensity={0.45} roughness={0.65} metalness={0.25} />
      </Box>

      {/* Left wing */}
      <Box args={[1.5, 3, 3.5]} position={[-2.5, 1.5, -0.5]} castShadow receiveShadow>
        <meshStandardMaterial color="#6a7382" emissive="#323a46" emissiveIntensity={0.35} roughness={0.72} metalness={0.2} />
      </Box>

      {/* Right section */}
      <Box args={[2, 2.4, 3]} position={[2, 1.2, -0.8]} castShadow receiveShadow>
        <meshStandardMaterial color="#7b8594" emissive="#3b4452" emissiveIntensity={0.4} roughness={0.7} metalness={0.18} />
      </Box>

      {/* Roof overhang — dark cap separates building from sky */}
      <Box args={[5.5, 0.15, 1.5]} position={[0.5, 4.3, 0.8]} castShadow>
        <meshStandardMaterial color="#414956" emissive="#2c333d" emissiveIntensity={0.35} roughness={0.7} metalness={0.35} />
      </Box>

      {/* Large glass window panel — glowing blue */}
      <Box args={[3.5, 2.8, 0.05]} position={[0.5, 2.5, 0.16]}>
        <meshStandardMaterial
          color="#35536c"
          emissive="#4f8fbe"
          emissiveIntensity={0.65}
          transparent
          opacity={0.82}
          roughness={0.2}
          metalness={0.65}
        />
      </Box>

      {/* Small window left */}
      <Box args={[0.8, 1.5, 0.05]} position={[-1.5, 2.0, 0.16]}>
        <meshStandardMaterial
          color="#35536c"
          emissive="#4f8fbe"
          emissiveIntensity={0.55}
          transparent
          opacity={0.8}
          roughness={0.2}
          metalness={0.65}
        />
      </Box>

      {/* Window reflection lines */}
      <Box args={[3.5, 0.04, 0.02]} position={[0.5, 1.8, 0.19]}>
        <meshStandardMaterial color="#dbe9f4" emissive="#b6d3e8" emissiveIntensity={0.35} />
      </Box>
      <Box args={[3.5, 0.04, 0.02]} position={[0.5, 2.5, 0.19]}>
        <meshStandardMaterial color="#dbe9f4" emissive="#b6d3e8" emissiveIntensity={0.35} />
      </Box>
      <Box args={[3.5, 0.04, 0.02]} position={[0.5, 3.2, 0.19]}>
        <meshStandardMaterial color="#dbe9f4" emissive="#b6d3e8" emissiveIntensity={0.35} />
      </Box>

      {/* Lime accent strip at ground level */}
      <Box args={[6.5, 0.08, 0.08]} position={[0, 0.05, 0.5]}>
        <meshStandardMaterial color="#ffd166" emissive="#ffb347" emissiveIntensity={0.9} />
      </Box>

      {/* THI Logo */}
      <Text
        position={[0.5, 3.6, 0.22]}
        fontSize={0.6}
        color="#FFFFFF"
        anchorX="center"
        anchorY="middle"
        letterSpacing={0.05}
      >
        THI
      </Text>
      <Text
        position={[0.5, 3.2, 0.22]}
        fontSize={0.085}
        color="#999999"
        anchorX="center"
        anchorY="middle"
      >
        Technische Hochschule Ingolstadt
      </Text>
    </group>
  )
}