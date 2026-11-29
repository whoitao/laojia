"use client";

import { useRef } from "react";
import { useFrame, useThree } from "@react-three/fiber";
import * as THREE from "three";
import { mat } from "@/lib/materials";

// 灰白铁皮雨棚：斜面铁板 + 折边 + 两根支架（据 11-27 正面实拍）
export function Awning({ x, y, z, w }: { x: number; y: number; z: number; w: number }) {
  const depth = 0.42;
  return (
    <group position={[x, y, z]}>
      <mesh position={[0, 0.055, depth / 2]} rotation={[0.24, 0, 0]} castShadow receiveShadow>
        <boxGeometry args={[w, 0.035, depth]} />
        <meshStandardMaterial color="#dedcd3" roughness={0.44} metalness={0.3} />
      </mesh>
      <mesh position={[0, -0.01, depth - 0.012]} rotation={[0.24, 0, 0]} castShadow>
        <boxGeometry args={[w, 0.11, 0.022]} />
        <meshStandardMaterial color="#d3d1c8" roughness={0.55} metalness={0.25} />
      </mesh>
      {[-1, 1].map((s) => (
        <mesh key={s} position={[s * (w / 2 - 0.14), -0.03, 0.03]} castShadow>
          <boxGeometry args={[0.05, 0.09, 0.06]} />
          <meshStandardMaterial color="#9a968c" roughness={0.7} metalness={0.35} />
        </mesh>
      ))}
    </group>
  );
}

// 墨绿钢门：上部固定亮子三格 + 下面一对门（下段实心裙板 + 上段深色玻璃 + 竖栅/斜撑），无门环，水泥门槛 + 铁皮雨棚
// 局部坐标：墙皮在 z=0、门底在 y=0，门朝 +z（据 11-27 正面实拍 + 批注「上方三个格，下面一对门」）
// open：门开着——保留门框与上亮子、不画门扇和洞内衬板，能看见屋里（据 11-27 批注「西屋的门是开的」）；awning=false 不画雨棚
export function SteelDoor({
  position,
  rotY = 0,
  width,
  height,
  open = false,
  awning = true,
  glow = 0,
  auto = false,
}: {
  position: [number, number, number];
  rotY?: number;
  width: number;
  height: number;
  open?: boolean;
  awning?: boolean;
  glow?: number;
  // 漫游时靠近自动开门（只用于正房两樘门）
  auto?: boolean;
}) {
  const w = width;
  const h = height;
  const zLeaf = -0.07;
  const leafW = (w - 0.06) / 2;
  // 上部亮子约 0.48 m 高、通宽分三格；下面一对门（据 11-27 批注「上方三个格，下面一对门」）
  const transomH = 0.48;
  const leafH = h - transomH;
  const glassBottom = 0.85;
  const glassTop = leafH - 0.1;
  const glassH = glassTop - glassBottom;
  const glassMid = (glassBottom + glassTop) / 2;
  const transomMid = (h + leafH) / 2;

  const root = useRef<THREE.Group>(null);
  const leftLeaf = useRef<THREE.Group>(null);
  const rightLeaf = useRef<THREE.Group>(null);
  const backing = useRef<THREE.Mesh>(null);
  const openAmt = useRef(0);
  const camera = useThree((s) => s.camera);
  const gl = useThree((s) => s.gl);
  const worldPos = useRef(new THREE.Vector3());

  useFrame((_, dt) => {
    let target = 0;
    if (auto && root.current) {
      root.current.getWorldPosition(worldPos.current);
      const dist = Math.hypot(camera.position.x - worldPos.current.x, camera.position.z - worldPos.current.z);
      target = dist < 2.6 ? 1 : 0;
    }
    const prev = openAmt.current;
    openAmt.current += (target - openAmt.current) * (1 - Math.exp(-Math.min(dt, 0.05) * 6));
    if (Math.abs(openAmt.current - prev) > 0.0005) gl.shadowMap.needsUpdate = true;
    const angle = openAmt.current * 1.5;
    if (leftLeaf.current) leftLeaf.current.rotation.y = angle;
    if (rightLeaf.current) rightLeaf.current.rotation.y = -angle;
    if (backing.current) backing.current.visible = openAmt.current < 0.45;
  });

  return (
    <group ref={root} position={position} rotation={[0, rotY, 0]}>
      {/* 门洞内衬的暗底板：关着的门用它衬玻璃；开着的门不画，免得堵住进屋的视线 */}
      {!open && (
        <mesh ref={backing} position={[0, h / 2, zLeaf - 0.16]}>
          <planeGeometry args={[w, h]} />
          <meshBasicMaterial color="#15110c" />
        </mesh>
      )}
      {/* 亮子：三格玻璃 + 中梃 */}
      <mesh position={[0, h - 0.03, zLeaf]} material={mat("woodDoor", w / 2, 0.05)} castShadow>
        <boxGeometry args={[w, 0.06, 0.09]} />
      </mesh>
      <mesh position={[0, leafH + 0.03, zLeaf]} material={mat("woodDoor", w / 2, 0.06)} castShadow>
        <boxGeometry args={[w, 0.08, 0.1]} />
      </mesh>
      {[-1, 1].map((s) => (
        <mesh key={`ts-${s}`} position={[s * (w / 2 - 0.025), transomMid, zLeaf]} material={mat("woodDoor", 0.05, 0.3)} castShadow>
          <boxGeometry args={[0.05, transomH, 0.07]} />
        </mesh>
      ))}
      {[-w / 6, w / 6].map((mx) => (
        <mesh key={`tm-${mx}`} position={[mx, transomMid, zLeaf]} material={mat("woodDoor", 0.4, 0.3)} castShadow>
          <boxGeometry args={[0.04, transomH - 0.1, 0.06]} />
        </mesh>
      ))}
      {/* 亮子随晨昏透出屋内灯光（11-28 批注「北屋中有灯了，北边的窗户和门不应该是黑的」） */}
      <mesh position={[0, transomMid, zLeaf - 0.02]}>
        <planeGeometry args={[w - 0.12, transomH - 0.12]} />
        <meshStandardMaterial
          color="#1c2620"
          roughness={0.16}
          metalness={0.35}
          emissive="#ff9a4a"
          emissiveIntensity={Math.min(glow, 1.4) * 0.7}
          transparent
          opacity={1 - Math.min(glow, 1.4) * 0.5}
        />
      </mesh>
      <mesh position={[0, transomMid, zLeaf - 0.06]}>
        <planeGeometry args={[w - 0.12, transomH - 0.12]} />
        <meshBasicMaterial color="#ffb266" transparent opacity={0.05 + glow * 0.34} toneMapped={false} />
      </mesh>
      {!open &&
        [-1, 1].map((s) => (
          <group key={s} ref={s === -1 ? leftLeaf : rightLeaf} position={[s * (w / 2 - 0.015), 0, 0]}>
            <group position={[-s * (leafW / 2), 0, 0]}>
              {[-(leafW / 2 - 0.025), leafW / 2 - 0.025].map((lx) => (
                <mesh key={lx} position={[lx, leafH / 2, zLeaf]} material={mat("woodDoor", 0.07, 2)} castShadow>
                  <boxGeometry args={[0.05, leafH, 0.07]} />
                </mesh>
              ))}
              <mesh position={[0, 0.09, zLeaf]} material={mat("woodDoor", 0.7, 0.12)} castShadow>
                <boxGeometry args={[leafW, 0.18, 0.07]} />
              </mesh>
              <mesh position={[0, glassBottom, zLeaf]} material={mat("woodDoor", 0.7, 0.05)} castShadow>
                <boxGeometry args={[leafW, 0.07, 0.07]} />
              </mesh>
              <mesh position={[0, leafH - 0.05, zLeaf]} material={mat("woodDoor", 0.7, 0.06)} castShadow>
                <boxGeometry args={[leafW, 0.1, 0.07]} />
              </mesh>
              <mesh position={[0, 0.53, zLeaf - 0.012]} material={mat("woodDoor", 0.5, 0.6)} receiveShadow>
                <boxGeometry args={[leafW - 0.08, 0.6, 0.04]} />
              </mesh>
              <mesh position={[0, glassMid, zLeaf - 0.025]}>
                <planeGeometry args={[leafW - 0.08, glassH - 0.06]} />
                <meshStandardMaterial
                  color="#1c2620"
                  roughness={0.16}
                  metalness={0.35}
                  emissive="#ff9a4a"
                  emissiveIntensity={Math.min(glow, 1.4) * 0.7}
                  transparent
                  opacity={1 - Math.min(glow, 1.4) * 0.5}
                />
              </mesh>
              <mesh position={[0, glassMid, zLeaf - 0.06]}>
                <planeGeometry args={[leafW - 0.08, glassH - 0.06]} />
                <meshBasicMaterial color="#ffb266" transparent opacity={0.05 + glow * 0.34} toneMapped={false} />
              </mesh>
              {[-0.115, 0.115].map((bx) => (
                <mesh key={bx} position={[bx, glassMid, zLeaf - 0.01]} material={mat("woodDoor", 0.03, 1)} castShadow>
                  <boxGeometry args={[0.022, glassH, 0.03]} />
                </mesh>
              ))}
              {[0.85, -0.85].map((r) => (
                <mesh
                  key={r}
                  position={[0, glassMid + glassH * 0.22, zLeaf - 0.01]}
                  rotation={[0, 0, r]}
                  material={mat("woodDoor", 0.4, 0.03)}
                  castShadow
                >
                  <boxGeometry args={[0.018, Math.min(0.4, glassH * 0.55), 0.028]} />
                </mesh>
              ))}
              {s === 1 && (
                <mesh position={[-0.25, 0.98, zLeaf + 0.05]} material={mat("metal")} castShadow>
                  <boxGeometry args={[0.035, 0.2, 0.02]} />
                </mesh>
              )}
            </group>
          </group>
        ))}
      {/* 门开时只剩门框：两侧门套立柱，洞口后面是黑（门扇开进屋内看不见） */}
      {open &&
        [-1, 1].map((s) => (
          <mesh key={`jamb-${s}`} position={[s * (w / 2 - 0.025), leafH / 2, zLeaf]} material={mat("woodDoor", 0.05, 2)} castShadow>
            <boxGeometry args={[0.05, leafH, 0.08]} />
          </mesh>
        ))}
      {/* 门槛石：缩在门洞内、只微露出墙皮，别做成一级台阶（据 11-27 批注「台阶是两级」） */}
      <mesh position={[0, 0.02, -0.01]} material={mat("stone", 0.8, 0.06)} receiveShadow>
        <boxGeometry args={[w + 0.1, 0.04, 0.1]} />
      </mesh>
      {/* 雨棚与正房窗雨棚同高：窗顶 +0.1（据 11-27 批注「门窗高度一致」）；西屋那樘不装雨棚 */}
      {awning && <Awning x={0} y={h + 0.1} z={0} w={w + 0.5} />}
    </group>
  );
}
