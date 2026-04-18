"use client"
import dynamic from "next/dynamic"
import { Suspense, useEffect } from "react"
import { useSceneStore } from "@/lib/scene-store"

const Scene = dynamic(() => import("./scene"), { ssr: false })

export default function CampusScene() {
  // Expose store on window for DevTools console testing (C7 DONE WHEN check)
  useEffect(() => {
    if (typeof window !== "undefined") {
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      ;(window as any).__sceneStore = useSceneStore
    }
  }, [])

  return (
    <div style={{ width: "100%", height: "100%" }}>
      <Suspense fallback={<div style={{ color: "#AAFF00" }}>Loading scene...</div>}>
        <Scene />
      </Suspense>
    </div>
  )
}
