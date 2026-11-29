"use client";

import { Canvas } from "@react-three/fiber";
import { Suspense } from "react";
import * as THREE from "three";
import Scene from "./scene/Scene";
import { isCoarsePointer } from "@/lib/device";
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
  // 移动端降级：DPR 封 1.5、关掉 MSAA（高 DPR 下收益小、填充成本高）
  const coarse = isCoarsePointer();
  return (
    <Canvas
      shadows
      dpr={coarse ? [1, 1.5] : [1, 1.75]}
      gl={{ antialias: !coarse, powerPreference: "high-performance" }}
      camera={{ fov: 45, near: 0.1, far: 520, position: [-14.6, 1.7, 6.77] }}
      onCreated={({ gl }) => {
        gl.toneMapping = THREE.ACESFilmicToneMapping;
        gl.toneMappingExposure = 1.08;
        gl.shadowMap.type = THREE.PCFShadowMap;
        // 场景基本静态，阴影改为按需重渲：时段切换、门开合、访客进出时置 needsUpdate
        gl.shadowMap.autoUpdate = false;
        gl.shadowMap.needsUpdate = true;
      }}
    >
      <Suspense fallback={null}>
        <Scene time={time} view={view} tour={tour} walk={walk} />
      </Suspense>
    </Canvas>
  );
}
