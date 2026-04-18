export default function Lights() {
  return (
    <>
      {/* Dim blue-tinted ambient */}
      <ambientLight color="#2b3342" intensity={0.42} />

      {/* Main key light — bright, casts shadows */}
      <spotLight
        position={[2, 12, 8]}
        color="#f7f4ea"
        intensity={2.2}
        angle={0.35}
        penumbra={0.6}
        castShadow
        shadow-mapSize={[2048, 2048]}
        target-position={[0, 2, 0]}
      />

      {/* Fill light from left — cool blue */}
      <spotLight
        position={[-6, 6, 4]}
        color="#c8d8ea"
        intensity={0.85}
        angle={0.5}
        penumbra={0.9}
        target-position={[0, 1, 0]}
      />

      {/* Warm ground bounce — lime accent near base */}
      <pointLight position={[0, 0.3, 2]} color="#ffbf66" intensity={0.35} distance={6} />

      {/* Rim light — depth behind building */}
      <pointLight position={[0, 3, -8]} color="#7a95b8" intensity={0.35} />
    </>
  )
}

