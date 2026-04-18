export default function Lights() {
  return (
    <>
      {/* Ambient reduced so spotlight contrast reads clearly */}
      <ambientLight intensity={0.2} />
      <pointLight position={[0, 8, 0]} color="#AAFF00" intensity={1.4} castShadow />
      <pointLight position={[-5, 3, 5]} color="#ffffff" intensity={0.3} />
      <hemisphereLight args={["#0A0A2E", "#000000", 0.5]} />

      {/* Architectural spotlight — makes building the focal point */}
      <spotLight
        position={[0, 10, 0]}
        color="#4466ff"
        intensity={2.0}
        angle={0.4}
        penumbra={0.8}
        castShadow
      />

      {/* Rim light behind building — halo effect */}
      <pointLight position={[0, 3, -8]} color="#2233ff" intensity={0.8} />
    </>
  )
}

