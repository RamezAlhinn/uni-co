export default function Lights() {
  return (
    <>
      {/* Very dim blue-tinted ambient */}
      <ambientLight color="#111122" intensity={0.3} />

      {/* Main key light */}
      <directionalLight
        position={[5, 10, 5]}
        color="#ffffff"
        intensity={0.8}
        castShadow
        shadow-mapSize={[2048, 2048]}
      />

      {/* Building accent spotlight from front — museum-exhibit lighting */}
      <spotLight
        position={[0, 8, 6]}
        color="#4488ff"
        intensity={1.5}
        angle={0.5}
        penumbra={0.8}
        castShadow
        target-position={[0, 2, 0]}
      />

      {/* Ground bounce — subtle lime glow from below */}
      <pointLight position={[0, 0.5, 0]} color="#AAFF00" intensity={0.15} distance={8} />

      {/* Rim light behind building — depth separation */}
      <pointLight position={[0, 3, -8]} color="#2244aa" intensity={0.6} />
    </>
  )
}

