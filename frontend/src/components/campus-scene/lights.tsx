export default function Lights() {
  return (
    <>
      <ambientLight intensity={0.35} />
      <pointLight position={[0, 8, 0]} color="#AAFF00" intensity={1.4} castShadow />
      <pointLight position={[-5, 3, 5]} color="#ffffff" intensity={0.3} />
      <hemisphereLight args={["#0A0A2E", "#000000", 0.5]} />
    </>
  )
}
