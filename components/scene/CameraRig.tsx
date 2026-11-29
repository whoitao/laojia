"use client";

import { useEffect, useRef } from "react";
import { useFrame, useThree } from "@react-three/fiber";
import { OrbitControls } from "@react-three/drei";
import * as THREE from "three";
import { CAMERA_PRESETS, TOUR_CAMERA, type ViewKey } from "@/lib/presets";

type Goal = { pos: THREE.Vector3; target: THREE.Vector3 } | null;

// 机位允许的最低高度：略高于院内地面，防止轨道转到地下
const MIN_CAMERA_Y = 0.4;

export default function CameraRig({ view, tour }: { view: ViewKey; tour: boolean }) {
  const camera = useThree((s) => s.camera);
  const controls = useRef<any>(null);
  const goal = useRef<Goal>(null);
  const initialized = useRef(false);
  const tourRef = useRef(tour);
  tourRef.current = tour;

  useEffect(() => {
    const c = controls.current;
    if (!c) return;
    const preset = tour ? TOUR_CAMERA : CAMERA_PRESETS[view];
    const pos = new THREE.Vector3(...preset.pos);
    const target = new THREE.Vector3(...preset.target);

    if (!initialized.current) {
      initialized.current = true;
      camera.position.copy(pos);
      c.target.copy(target);
      c.update();
      return;
    }

    c.autoRotate = false;
    goal.current = { pos, target };
  }, [view, tour, camera]);

  useFrame((_, dt) => {
    const c = controls.current;
    if (!c) return;
    const g = goal.current;
    if (g) {
      const k = 1 - Math.exp(-dt * 4.5);
      camera.position.lerp(g.pos, k);
      c.target.lerp(g.target, k);
      c.update();
      if (camera.position.distanceTo(g.pos) < 0.05 && c.target.distanceTo(g.target) < 0.05) {
        camera.position.copy(g.pos);
        c.target.copy(g.target);
        c.update();
        goal.current = null;
      }
    } else if (c.autoRotate !== tourRef.current) {
      c.autoRotate = tourRef.current;
    }
    // 不允许钻到地下往上看（据 11-28 批注）：轨道转到地平线以下时把机位托回地面之上
    if (camera.position.y < MIN_CAMERA_Y) {
      camera.position.y = MIN_CAMERA_Y;
      c.update();
    }
  });

  return (
    <OrbitControls
      ref={controls}
      makeDefault
      enableDamping
      dampingFactor={0.08}
      enablePan={false}
      minDistance={3}
      maxDistance={48}
      minPolarAngle={0.12}
      maxPolarAngle={Math.PI * 0.62}
      autoRotateSpeed={0.55}
      onStart={() => {
        goal.current = null;
      }}
    />
  );
}
