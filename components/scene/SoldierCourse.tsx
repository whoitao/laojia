"use client";

import { mat } from "@/lib/materials";

// 毛石墙基顶上一皮竖砖（立砖找平）：砖高（115 面）立砌，一皮约两皮顺砖高，砖墙从这一皮上面起
export const SOLDIER_H = 0.125;

export function SoldierCourse({
  x1,
  x2,
  z1,
  z2,
  y,
  pad = 0.02,
}: {
  x1: number;
  x2: number;
  z1: number;
  z2: number;
  y: number;
  pad?: number;
}) {
  const span = Math.max(x2 - x1, z2 - z1);
  return (
    <mesh
      position={[(x1 + x2) / 2, y - SOLDIER_H / 2, (z1 + z2) / 2]}
      material={mat("soldier", span / 2, 1)}
      castShadow
      receiveShadow
    >
      <boxGeometry args={[x2 - x1 + pad, SOLDIER_H, z2 - z1 + pad]} />
    </mesh>
  );
}

// 贴地第一层石基：比上面石基再凸出一圈，面上再砌一圈深浅不一的外凸石块，做出墙脚的层阶
// （11-28 批注「第一层石头地基会突出来一点」「这样更有质感」）
export const STONE_BOOT_H = 0.24;

function bootRng(seed: number) {
  let a = Math.abs(Math.round(seed)) >>> 0 || 1;
  return () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function StoneBoot({
  x1,
  x2,
  z1,
  z2,
  pad = 0.16,
  h = STONE_BOOT_H,
}: {
  x1: number;
  x2: number;
  z1: number;
  z2: number;
  pad?: number;
  h?: number;
}) {
  const w = x2 - x1;
  const d = z2 - z1;
  const span = Math.max(w, d);
  const alongX = w >= d;
  const len = alongX ? w : d;
  const count = Math.max(1, Math.round(len / 0.55));
  const rnd = bootRng(x1 * 131 + z1 * 71 + 7);
  const stones: { side: number; sw: number; sh: number; sd: number; sy: number; nx: number; nz: number }[] = [];
  for (let i = 0; i < count * 2; i++) {
    const side = i % 2 === 0 ? 1 : -1;
    const at = (i / 2 + 0.5) / count + (rnd() - 0.5) * 0.7 / count;
    const sw = Math.min(len / count - 0.05, 0.13 + rnd() * 0.21);
    const sh = 0.09 + rnd() * 0.09;
    const sd = 0.03 + rnd() * 0.04;
    const sy = 0.02 + rnd() * Math.max(0.02, h - sh - 0.04);
    if (rnd() < 0.22) continue;
    stones.push({
      side,
      sw,
      sh,
      sd,
      sy,
      nx: alongX ? x1 + at * w : 0,
      nz: alongX ? 0 : z1 + at * d,
    });
  }
  return (
    <group>
      <mesh
        position={[(x1 + x2) / 2, h / 2, (z1 + z2) / 2]}
        material={mat("rubble", span / 2, h / 2)}
        castShadow
        receiveShadow
      >
        <boxGeometry args={[w + pad, h, d + pad]} />
      </mesh>
      {stones.map((s, i) => {
        const cx = alongX ? s.nx : (x1 + x2) / 2;
        const cz = alongX ? (z1 + z2) / 2 : s.nz;
        const offX = alongX ? 0 : s.side * (w / 2 + pad / 2 + s.sd / 2);
        const offZ = alongX ? s.side * (d / 2 + pad / 2 + s.sd / 2) : 0;
        return (
          <mesh key={i} position={[cx + offX, s.sy + s.sh / 2, cz + offZ]} castShadow receiveShadow>
            <boxGeometry args={[alongX ? s.sw : s.sd, s.sh, alongX ? s.sd : s.sw]} />
            <meshStandardMaterial color={i % 3 === 0 ? "#a8a296" : i % 3 === 1 ? "#b4aea2" : "#c0baae"} roughness={0.95} />
          </mesh>
        );
      })}
    </group>
  );
}
