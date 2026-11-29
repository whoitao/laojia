"use client";

import { useEffect } from "react";
import { useThree } from "@react-three/fiber";
import { Stars } from "@react-three/drei";
import { TIMES, type TimeKey } from "@/lib/presets";
import SkyDome from "./SkyDome";

export default function Lights({ time }: { time: TimeKey }) {
  const p = TIMES[time];
  const gl = useThree((s) => s.gl);

  useEffect(() => {
    gl.toneMappingExposure = p.exposure;
  }, [gl, p.exposure]);

  return (
    <>
      {time === "night" ? <color attach="background" args={[p.bg]} /> : <SkyDome time={time} />}
      <fog attach="fog" args={[p.fog, p.fogNear, p.fogFar]} />

      <ambientLight color={p.ambientColor} intensity={p.ambientIntensity} />
      <hemisphereLight args={[p.hemiSky, p.hemiGround, p.hemiIntensity]} />
      <directionalLight
        position={p.sun}
        color={p.sunColor}
        intensity={p.sunIntensity}
        castShadow
        shadow-mapSize-width={2048}
        shadow-mapSize-height={2048}
        shadow-camera-left={-30}
        shadow-camera-right={30}
        shadow-camera-top={30}
        shadow-camera-bottom={-30}
        shadow-camera-near={1}
        shadow-camera-far={150}
        shadow-bias={-0.0004}
        shadow-normalBias={0.03}
      />

      {p.stars && <Stars radius={160} depth={60} count={1800} factor={3.2} saturation={0} fade speed={0.3} />}
    </>
  );
}
