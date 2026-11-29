"use client";

import { useMemo } from "react";
import * as THREE from "three";
import type { TimeKey } from "@/lib/presets";

// 淡蓝天穹：垂直渐变 + fbm 噪声云，单面球罩住场景，不受雾影响
const VERT = /* glsl */ `
  varying vec3 vDir;
  void main() {
    vDir = normalize(position);
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
  }
`;

const FRAG = /* glsl */ `
  varying vec3 vDir;
  uniform vec3 uTop;
  uniform vec3 uBottom;
  uniform vec3 uCloud;
  float hash(vec2 p) {
    return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453);
  }
  float noise(vec2 p) {
    vec2 i = floor(p);
    vec2 f = fract(p);
    f = f * f * (3.0 - 2.0 * f);
    return mix(
      mix(hash(i), hash(i + vec2(1.0, 0.0)), f.x),
      mix(hash(i + vec2(0.0, 1.0)), hash(i + vec2(1.0, 1.0)), f.x),
      f.y
    );
  }
  float fbm(vec2 p) {
    float v = 0.0;
    float a = 0.5;
    for (int i = 0; i < 5; i++) {
      v += a * noise(p);
      p = p * 2.03 + vec2(19.7, 7.3);
      a *= 0.5;
    }
    return v;
  }
  void main() {
    vec3 d = normalize(vDir);
    vec3 col = mix(uBottom, uTop, pow(clamp(d.y, 0.0, 1.0), 0.55));
    // 云：投影到水平面采样 fbm，靠近地平线淡出
    float horizonFade = smoothstep(0.04, 0.22, d.y);
    vec2 uv = d.xz / max(d.y, 0.08) * 1.35 + vec2(3.7, 1.2);
    float f = fbm(uv);
    float cov = smoothstep(0.46, 0.76, f) * horizonFade;
    float shade = 0.82 + 0.18 * f;
    col = mix(col, uCloud * shade, cov * 0.85);
    gl_FragColor = vec4(col, 1.0);
  }
`;

const TINT: Record<Exclude<TimeKey, "night">, { top: string; bottom: string }> = {
  dawn: { top: "#a9c2d6", bottom: "#e8eef2" },
  noon: { top: "#8ab4dc", bottom: "#eaf1f5" },
  dusk: { top: "#9db6cb", bottom: "#e9edf0" },
};

export default function SkyDome({ time }: { time: TimeKey }) {
  const mat = useMemo(() => {
    const t = time === "night" ? TINT.dusk : TINT[time];
    return new THREE.ShaderMaterial({
      vertexShader: VERT,
      fragmentShader: FRAG,
      uniforms: {
        uTop: { value: new THREE.Color(t.top) },
        uBottom: { value: new THREE.Color(t.bottom) },
        uCloud: { value: new THREE.Color("#f2f4f5") },
      },
      side: THREE.BackSide,
      depthWrite: false,
      fog: false,
    });
  }, [time]);

  return (
    <mesh material={mat} renderOrder={-1000} frustumCulled={false}>
      <sphereGeometry args={[480, 32, 20]} />
    </mesh>
  );
}
