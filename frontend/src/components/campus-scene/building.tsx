import { Box } from "@react-three/drei"

export default function Building() {
  return (
    <group>
      {/* Main body */}
      <Box
        args={[4, 2, 3]}
        position={[0, 1, 0]}
        castShadow
        receiveShadow
      >
        <meshStandardMaterial
          color="#1A1A2E"
          emissive="#0F3460"
          emissiveIntensity={0.15}
        />
      </Box>

      {/* Tower */}
      <Box
        args={[1, 3, 1]}
        position={[1.5, 2.5, 0]}
        castShadow
        receiveShadow
      >
        <meshStandardMaterial
          color="#16213E"
          emissive="#0F3460"
          emissiveIntensity={0.2}
        />
      </Box>

      {/* Wing */}
      <Box
        args={[2, 1.5, 3]}
        position={[-2, 0.75, 0]}
        castShadow
        receiveShadow
      >
        <meshStandardMaterial
          color="#1A1A2E"
          emissive="#0F3460"
          emissiveIntensity={0.1}
        />
      </Box>

      {/* Connector */}
      <Box
        args={[1, 0.5, 1]}
        position={[0.5, 2, 0]}
        castShadow
        receiveShadow
      >
        <meshStandardMaterial
          color="#0F3460"
          emissive="#0F3460"
          emissiveIntensity={0.3}
        />
      </Box>
    </group>
  )
}
