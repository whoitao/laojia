"use client";

import { Canvas } from "@react-three/fiber";
import { Suspense } from "react";
import * as THREE from "three";
import Scene from "./scene/Scene";
import type { TimeKey, ViewKey } from "@/lib/presets";

export default function Stage({
  time,
  view,
  tour,
  walk,
}: {
  time: TimeKey;
  view: ViewKey;
  tour: boolean;
  walk: boolean;
}) {
  return (
    <Canvas
      shadows
      dpr={[1, 1.75]}
      gl={{ antialias: true, powerPreference: "high-performance" }}
      camera={{ fov: 45, near: 0.1, far: 520, position: [-14.6, 1.7, 6.77] }}
      onCreated={({ gl }) => {
        gl.toneMapping = THREE.ACESFilmicToneMapping;
        gl.toneMappingExposure = 1.08;
        gl.shadowMap.type = THREE.PCFShadowMap;
      }}
    >
      <Suspense fallback={null}>
        <Scene time={time} view={view} tour={tour} walk={walk} />
      </Suspense>
    </Canvas>
  );
}
