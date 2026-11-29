"use client";

import { useMemo } from "react";
import * as THREE from "three";
import { RoundedBoxGeometry } from "three/examples/jsm/geometries/RoundedBoxGeometry.js";
import { BATH, EAST_WING, EAST_WING_FURNITURE, PASSAGE, SOUTH_HOUSE, SOUTH_SHED, TOILET, WEST_WING, WEST_WING_FURNITURE, WING_FLOOR, YARD } from "@/lib/dimensions";
import { mat, type MatKey } from "@/lib/materials";
import { WingRoof, gableGeometry } from "./Roof";
import { SteelDoor } from "./SteelDoor";
import { SOLDIER_H, SoldierCourse, StoneBoot } from "./SoldierCourse";
import PendantLamp from "./PendantLamp";

function Solid({
  x1,
  x2,
  y1,
  y2,
  z1,
  z2,
  m = "brickRed",
}: {
  x1: number;
  x2: number;
  y1: number;
  y2: number;
  z1: number;
  z2: number;
  m?: MatKey;
}) {
  const w = x2 - x1;
  const h = y2 - y1;
  const d = z2 - z1;
  return (
    <mesh
      position={[(x1 + x2) / 2, (y1 + y2) / 2, (z1 + z2) / 2]}
      material={mat(m, Math.max(w, d) / 2, h / 2)}
      castShadow
      receiveShadow
    >
      <boxGeometry args={[w, h, d]} />
    </mesh>
  );
}

// 毛石条石墙基 + 顶上一皮竖砖：纹理按墙面长边取重复数（沿 z 的墙不能用 x 向厚度算）
// 东屋只有一层毛石（h 约 0.35，石层保持原高），竖砖另加在石层上面；其余石基从 h 里分出竖砖层
function WallBase({
  x1,
  x2,
  z1,
  z2,
  h = YARD.baseHeight,
}: {
  x1: number;
  x2: number;
  z1: number;
  z2: number;
  h?: number;
}) {
  const pad = 0.06;
  const lowBase = h < 0.5;
  const stoneH = lowBase ? h : h - SOLDIER_H;
  const top = lowBase ? h + SOLDIER_H : h;
  return (
    <>
      <mesh
        position={[(x1 + x2) / 2, stoneH / 2, (z1 + z2) / 2]}
        material={mat("rubble", Math.max(x2 - x1, z2 - z1) / 2, stoneH / 2)}
        castShadow
        receiveShadow
      >
        <boxGeometry args={[x2 - x1 + pad, stoneH, z2 - z1 + pad]} />
      </mesh>
      <SoldierCourse x1={x1} x2={x2} z1={z1} z2={z2} y={top} pad={0.03} />
      <StoneBoot x1={x1} x2={x2} z1={z1} z2={z2} pad={0.22} h={Math.min(0.22, stoneH * 0.6)} />
    </>
  );
}

// 配房单扇门（局部门扇朝 +z）
function WingDoor({
  position,
  rotY = 0,
  width = 1.0,
  height = 2.05,
}: {
  position: [number, number, number];
  rotY?: number;
  width?: number;
  height?: number;
}) {
  return (
    <group position={position} rotation={[0, rotY, 0]}>
      <mesh position={[0, 0.03, 0.08]} material={mat("stone", 0.5, 0.1)} receiveShadow>
        <boxGeometry args={[width + 0.2, 0.06, 0.24]} />
      </mesh>
      <mesh position={[0, height / 2 + 0.02, 0]} material={mat("woodDoor", 1, 2)} castShadow receiveShadow>
        <boxGeometry args={[width, height, 0.06]} />
      </mesh>
      <mesh position={[0, height / 2 + 0.02, 0.04]} material={mat("woodDoor", 0.45, 0.5)}>
        <boxGeometry args={[width - 0.18, height - 0.3, 0.02]} />
      </mesh>
      {[-1, 1].map((s) => (
        <mesh key={s} position={[s * (width / 2 + 0.05), (height + 0.06) / 2, 0.02]} material={mat("woodDoor", 0.08, 2)} castShadow>
          <boxGeometry args={[0.1, height + 0.06, 0.1]} />
        </mesh>
      ))}
      <mesh position={[0, height + 0.06, 0.02]} material={mat("woodDoor", 1.2, 0.08)} castShadow>
        <boxGeometry args={[width + 0.2, 0.1, 0.1]} />
      </mesh>
      <mesh position={[width * 0.32, height * 0.46, 0.06]} material={mat("metal")} castShadow>
        <torusGeometry args={[0.05, 0.012, 8, 16]} />
      </mesh>
    </group>
  );
}

function WingWindow({
  position,
  rotY = 0,
  width = 1.2,
  height = 1.0,
  sill = 1.1,
  transom = 0.5,
}: {
  position: [number, number, number];
  rotY?: number;
  width?: number;
  height?: number;
  sill?: number;
  transom?: number;
}) {
  const cy = sill + height / 2;
  const ty = sill + height * transom;
  return (
    <group position={position} rotation={[0, rotY, 0]}>
      <mesh position={[0, cy, 0]}>
        <planeGeometry args={[width - 0.06, height - 0.06]} />
        <meshStandardMaterial color="#283034" roughness={0.18} metalness={0.2} transparent opacity={0.55} />
      </mesh>
      {[sill + 0.03, sill + height - 0.03].map((y) => (
        <mesh key={y} position={[0, y, 0.04]} material={mat("woodWindow", width / 2 + 0.04, 0.06)} castShadow>
          <boxGeometry args={[width + 0.08, 0.07, 0.09]} />
        </mesh>
      ))}
      {[-width / 2, width / 2].map((x) => (
        <mesh key={x} position={[x, cy, 0.04]} material={mat("woodWindow", 0.06, height / 2)} castShadow>
          <boxGeometry args={[0.07, height, 0.09]} />
        </mesh>
      ))}
      <mesh position={[0, cy, 0.045]} material={mat("woodWindow", 0.04, height / 2)} castShadow>
        <boxGeometry args={[0.05, height - 0.05, 0.07]} />
      </mesh>
      <mesh position={[0, ty, 0.045]} material={mat("woodWindow", width / 2, 0.04)} castShadow>
        <boxGeometry args={[width - 0.05, 0.05, 0.07]} />
      </mesh>
      <mesh position={[0, sill - 0.03, 0.09]} material={mat("stone", 0.5, 0.1)} castShadow receiveShadow>
        <boxGeometry args={[width + 0.18, 0.08, 0.2]} />
      </mesh>
    </group>
  );
}

// 西屋朝院窗：竖长绿漆钢窗（顶上三联气窗 + 横档，下段 2×2 大格），据 11-27 实拍
function WestWindow({
  position,
  rotY = 0,
  width = 0.95,
  height = 1.26,
  sill = 1.02,
  glow = 0,
}: {
  position: [number, number, number];
  rotY?: number;
  width?: number;
  height?: number;
  sill?: number;
  glow?: number;
}) {
  const top = sill + height;
  const frame = 0.055;
  const bar = 0.032;
  const bandH = 0.28;
  const transomY = top - bandH;
  const midY = (sill + frame + transomY) / 2;
  const barZ = 0.028;
  return (
    <group position={position} rotation={[0, rotY, 0]}>
      <mesh position={[0, sill + height / 2, -0.02]}>
        <planeGeometry args={[width - 0.02, height - 0.02]} />
        <meshStandardMaterial color="#1e2b29" roughness={0.24} metalness={0.3} transparent opacity={0.88 - Math.min(glow, 1.4) * 0.34} />
      </mesh>
      {/* 黄昏/夜晚屋里点灯：玻璃后一层暖光（与正房钢窗同做法） */}
      <mesh position={[0, sill + height / 2, -0.05]}>
        <planeGeometry args={[width - 0.1, height - 0.1]} />
        <meshBasicMaterial color="#ffb266" transparent opacity={0.02 + glow * 0.13} toneMapped={false} />
      </mesh>
      {/* 外框 */}
      {[sill + frame / 2, top - frame / 2].map((y) => (
        <mesh key={y} position={[0, y, barZ]} material={mat("steelGreen", width / 2, 0.05)} castShadow>
          <boxGeometry args={[width, frame, 0.075]} />
        </mesh>
      ))}
      {[-width / 2 + frame / 2, width / 2 - frame / 2].map((x) => (
        <mesh key={x} position={[x, sill + height / 2, barZ]} material={mat("steelGreen", 0.05, height / 2)} castShadow>
          <boxGeometry args={[frame, height, 0.075]} />
        </mesh>
      ))}
      {/* 横档：上方为一排三扇小气窗 */}
      <mesh position={[0, transomY, barZ]} material={mat("steelGreen", width / 2, 0.03)} castShadow>
        <boxGeometry args={[width - 2 * frame, 0.05, 0.07]} />
      </mesh>
      {[-width / 6, width / 6].map((x) => (
        <mesh key={x} position={[x, (transomY + top) / 2, barZ]} material={mat("steelGreen", 0.03, bandH / 2)} castShadow>
          <boxGeometry args={[bar, bandH - frame, 0.07]} />
        </mesh>
      ))}
      {/* 下段：中竖梃 + 中横梃 → 4 大格 */}
      <mesh position={[0, (sill + frame + transomY) / 2, barZ]} material={mat("steelGreen", 0.03, height / 2)} castShadow>
        <boxGeometry args={[bar, transomY - sill - frame, 0.07]} />
      </mesh>
      <mesh position={[0, midY, barZ]} material={mat("steelGreen", width / 2, 0.03)} castShadow>
        <boxGeometry args={[width - 2 * frame, bar, 0.07]} />
      </mesh>
      <mesh position={[0, sill - 0.03, 0.03]} material={mat("stone", 0.5, 0.08)} castShadow receiveShadow>
        <boxGeometry args={[width + 0.1, 0.06, 0.13]} />
      </mesh>
    </group>
  );
}

// 棉花包：白粗布裹的鼓包（圆角盒近似），两道麻绳十字捆扎
function CottonBale({
  x,
  y,
  z,
  w,
  h,
  d,
  rot = 0,
  tone = "#d9d2c1",
}: {
  x: number;
  y: number;
  z: number;
  w: number;
  h: number;
  d: number;
  rot?: number;
  tone?: string;
}) {
  const geo = useMemo(() => new RoundedBoxGeometry(w, h, d, 4, Math.min(w, h, d) * 0.33), [w, h, d]);
  return (
    <group position={[x, y, z]} rotation={[0, rot, 0]}>
      <mesh geometry={geo} castShadow receiveShadow>
        <meshStandardMaterial color={tone} roughness={1} />
      </mesh>
      {/* 两道麻绳十字捆扎：比包面各凸出 1 cm 的窄箍，翻过顶面垂到两侧 */}
      <mesh castShadow>
        <boxGeometry args={[0.035, h + 0.022, d + 0.022]} />
        <meshStandardMaterial color="#8a7551" roughness={0.96} />
      </mesh>
      <mesh castShadow>
        <boxGeometry args={[w + 0.022, h + 0.022, 0.035]} />
        <meshStandardMaterial color="#947f58" roughness={0.96} />
      </mesh>
    </group>
  );
}

// 西屋双人床：旧木框 + 草席，床头贴南隔墙；床上几件棉花包，床头一件旧棉被、一只灰枕
function WestBed({ r }: { r: { x1: number; z1: number; x2: number; z2: number } }) {
  const w = r.x2 - r.x1;
  const d = r.z2 - r.z1;
  const cx = (r.x1 + r.x2) / 2;
  const cz = (r.z1 + r.z2) / 2;
  const headZ = r.z2 - 0.05;
  const footZ = r.z1 + 0.05;
  const matTop = 0.48;
  return (
    <group>
      {/* 床架：四腿、两侧大边、床头板、床尾低档 */}
      {[-1, 1].map((sx) =>
        [-1, 1].map((sz) => (
          <mesh
            key={`leg${sx}${sz}`}
            position={[cx + sx * (w / 2 - 0.055), 0.22, cz + sz * (d / 2 - 0.055)]}
            material={mat("woodFurniture", 0.05, 0.22)}
            castShadow
          >
            <boxGeometry args={[0.11, 0.44, 0.11]} />
          </mesh>
        ))
      )}
      {[-1, 1].map((sx) => (
        <mesh key={`rail${sx}`} position={[cx + sx * (w / 2 - 0.042), 0.4, cz]} material={mat("woodFurniture", d / 2, 0.08)} castShadow>
          <boxGeometry args={[0.055, 0.16, d - 0.11]} />
        </mesh>
      ))}
      <mesh position={[cx, 0.62, headZ]} material={mat("woodFurniture", w / 2, 0.62)} castShadow>
        <boxGeometry args={[w, 1.16, 0.06]} />
      </mesh>
      <mesh position={[cx, 1.225, headZ]} material={mat("woodFurniture", w / 2, 0.03)} castShadow>
        <boxGeometry args={[w + 0.04, 0.055, 0.09]} />
      </mesh>
      <mesh position={[cx, 0.55, footZ]} material={mat("woodFurniture", w / 2, 0.08)} castShadow>
        <boxGeometry args={[w - 0.06, 0.16, 0.05]} />
      </mesh>
      {/* 床板 + 草席 */}
      <mesh position={[cx, 0.445, cz]} material={mat("woodFurniture", w / 2, d / 2)} castShadow receiveShadow>
        <boxGeometry args={[w - 0.12, 0.045, d - 0.12]} />
      </mesh>
      <mesh position={[cx, matTop, cz]} castShadow receiveShadow>
        <boxGeometry args={[w - 0.14, 0.02, d - 0.14]} />
        <meshStandardMaterial color="#b6a674" roughness={0.96} />
      </mesh>
      {/* 床头旧棉被（两折）+ 灰枕 */}
      <mesh position={[cx - 0.04, 0.545, r.z2 - 0.46]} castShadow>
        <boxGeometry args={[1.14, 0.11, 0.44]} />
        <meshStandardMaterial color="#7f5347" roughness={0.97} />
      </mesh>
      <mesh position={[cx + 0.1, 0.618, r.z2 - 0.43]} rotation={[0.06, 0.05, 0]} castShadow>
        <boxGeometry args={[0.9, 0.09, 0.38]} />
        <meshStandardMaterial color="#8c5e51" roughness={0.97} />
      </mesh>
      <mesh position={[cx - 0.42, 0.575, r.z2 - 0.78]} rotation={[0.05, 0.12, 0.02]} castShadow>
        <boxGeometry args={[0.46, 0.13, 0.3]} />
        <meshStandardMaterial color="#ccc4b2" roughness={0.96} />
      </mesh>
      {/* 棉花包：两件并排、一件压在上面（据 11-28 批注「双人床上有几个棉花包」） */}
      <CottonBale x={-7.46} y={0.665} z={3.02} w={0.8} h={0.36} d={0.62} rot={0.12} />
      <CottonBale x={-8.2} y={0.645} z={3.12} w={0.66} h={0.32} d={0.56} rot={-0.18} tone="#cfc8b5" />
      <CottonBale x={-7.84} y={1.0} z={3.06} w={0.72} h={0.34} d={0.58} rot={0.55} tone="#dcd5c4" />
    </group>
  );
}

// 西屋八仙桌：光板旧漆木桌（贴西墙），桌下旧木箱、粗陶坛、草绳捆（据 11-28 批注「八仙桌下有些杂物」）
function WestTable({ r }: { r: { x1: number; z1: number; x2: number; z2: number } }) {
  const w = r.x2 - r.x1;
  const d = r.z2 - r.z1;
  const cx = (r.x1 + r.x2) / 2;
  const cz = (r.z1 + r.z2) / 2;
  const topY = 0.79;
  const legIn = 0.075;
  const jarGeo = useMemo(() => {
    const pts = [
      new THREE.Vector2(0.1, 0),
      new THREE.Vector2(0.14, 0.012),
      new THREE.Vector2(0.168, 0.06),
      new THREE.Vector2(0.17, 0.14),
      new THREE.Vector2(0.15, 0.2),
      new THREE.Vector2(0.115, 0.24),
      new THREE.Vector2(0.104, 0.262),
    ];
    return new THREE.LatheGeometry(pts, 20);
  }, []);
  return (
    <group>
      <mesh position={[cx, topY, cz]} material={mat("woodTable", w / 2, d / 2)} castShadow receiveShadow>
        <boxGeometry args={[w, 0.06, d]} />
      </mesh>
      {/* 四腿 + 牙板 + 两道下横枨 */}
      {[-1, 1].map((sx) =>
        [-1, 1].map((sz) => (
          <mesh
            key={`tleg${sx}${sz}`}
            position={[cx + sx * (w / 2 - legIn), (topY - 0.03) / 2, cz + sz * (d / 2 - legIn)]}
            material={mat("woodTable", 0.035, topY / 2)}
            castShadow
          >
            <boxGeometry args={[0.07, topY - 0.03, 0.07]} />
          </mesh>
        ))
      )}
      {[-1, 1].map((sz) => (
        <mesh key={`apronNS${sz}`} position={[cx, topY - 0.09, cz + sz * (d / 2 - 0.05)]} material={mat("woodTable", w / 2, 0.045)} castShadow>
          <boxGeometry args={[w - 0.18, 0.09, 0.035]} />
        </mesh>
      ))}
      {[-1, 1].map((sx) => (
        <mesh key={`apronEW${sx}`} position={[cx + sx * (w / 2 - 0.05), topY - 0.09, cz]} material={mat("woodTable", d / 2, 0.045)} castShadow>
          <boxGeometry args={[0.035, 0.09, d - 0.18]} />
        </mesh>
      ))}
      {[-1, 1].map((sz) => (
        <mesh key={`stretch${sz}`} position={[cx, 0.2, cz + sz * (d / 2 - 0.1)]} material={mat("woodTable", w / 2, 0.02)} castShadow>
          <boxGeometry args={[w - 0.2, 0.04, 0.035]} />
        </mesh>
      ))}
      {/* 旧木箱：暗褐旧木箱 + 两道黑铁皮箍 */}
      <group position={[-8.3, 0, -0.66]} rotation={[0, 0.07, 0]}>
        <mesh position={[0, 0.17, 0]} material={mat("woodFurniture", 0.48, 0.5)} castShadow receiveShadow>
          <boxGeometry args={[0.48, 0.34, 0.36]} />
        </mesh>
        <mesh position={[0, 0.345, 0]} material={mat("woodFurniture", 0.48, 0.5)} castShadow>
          <boxGeometry args={[0.5, 0.03, 0.38]} />
        </mesh>
        {[-0.13, 0.13].map((x) => (
          <mesh key={x} position={[x, 0.18, 0]} material={mat("metal", 0.02, 0.5)} castShadow>
            <boxGeometry args={[0.03, 0.35, 0.37]} />
          </mesh>
        ))}
      </group>
      {/* 粗陶坛：鼓腹收口 + 坛口布盖压一块石头 + 麻绳 */}
      <group position={[-7.93, 0, -0.3]}>
        <mesh geometry={jarGeo} castShadow receiveShadow>
          <meshStandardMaterial color="#5a4e41" roughness={0.45} metalness={0.04} side={THREE.DoubleSide} />
        </mesh>
        <mesh position={[0, 0.272, 0]} castShadow>
          <cylinderGeometry args={[0.105, 0.118, 0.022, 16]} />
          <meshStandardMaterial color="#b9b09b" roughness={0.98} />
        </mesh>
        <mesh position={[0, 0.268, 0]} rotation={[Math.PI / 2, 0, 0]}>
          <torusGeometry args={[0.108, 0.007, 5, 20]} />
          <meshStandardMaterial color="#9b8659" roughness={0.96} />
        </mesh>
        <mesh position={[0.01, 0.293, 0]} castShadow>
          <cylinderGeometry args={[0.038, 0.045, 0.028, 9]} />
          <meshStandardMaterial color="#8f8a7c" roughness={0.95} />
        </mesh>
      </group>
      {/* 草绳捆：斜塞在桌腿边 */}
      <mesh position={[-8.34, 0.06, -0.22]} rotation={[0, 0.15, Math.PI / 2]} castShadow>
        <cylinderGeometry args={[0.052, 0.052, 0.42, 8]} />
        <meshStandardMaterial color="#a68d58" roughness={1} />
      </mesh>
    </group>
  );
}

function WestFurniture() {
  const W = WEST_WING_FURNITURE;
  return (
    <group>
      <WestBed r={W.bed} />
      <WestTable r={W.table} />
    </group>
  );
}

// 西屋（北段屋身 + 南端大门间，同一屋面；西墙即院墙、大门开在其上）
function WestWing({ glow }: { glow: number }) {
  const { x1, x2, z1, z2, eave, ridge, wallThickness: t, gateRoomZ, doorZ, windowZ, overhangYard } = WEST_WING;
  const doorZ1 = doorZ - 0.5;
  const doorZ2 = doorZ + 0.5;
  const winW = 0.95;
  const winZ1 = windowZ - winW / 2;
  const winZ2 = windowZ + winW / 2;
  // 窗、门上沿距檐口只有四皮砖：2.9 − 4×0.06 = 2.66；窗台下石基（0.9）到窗台也是四皮砖 0.24
  // （据 11-27 批注「西屋门窗上方，有四层砖的高度」）
  const topBand = 0.24;
  const openingTop = eave - topBand;
  const winSill = YARD.baseHeight + topBand;
  const winTop = openingTop;
  // 室内地面整体垫高一层石基（据 11-28 批注「西屋和东屋的地面比院子高一个石头地基」；
  // 复查批注「高于两层石头」后压回一层，见 WING_FLOOR = 0.25）：
  // 门洞下的毛石门槛同步抬到同高，门整体坐在石台上
  const stepH = WING_FLOOR;

  const gable = useMemo(() => gableGeometry(x2 - x1, ridge - eave, t), [x2, x1, ridge, eave, t]);

  // 大门间与西屋之间的隔墙（z=gateRoomZ）：砖砌到屋面、随屋脊起坡成山状，
  // 中间凸起、不是平顶（据 11-27 批注「大门与西屋之间的墙，是凸起的，不是平的」）；无石基
  const partitionGeo = useMemo(() => {
    const shape = new THREE.Shape();
    const xa = x1 + 0.04;
    const topEave = eave - 0.08;
    const topRidge = ridge - 0.08;
    shape.moveTo(xa, 0);
    shape.lineTo(x2, 0);
    shape.lineTo(x2, topEave);
    shape.lineTo((x1 + x2) / 2, topRidge);
    shape.lineTo(xa, topEave);
    shape.closePath();
    return new THREE.ExtrudeGeometry(shape, { depth: t, bevelEnabled: false });
  }, [x1, x2, eave, ridge, t]);

  return (
    <group>
      {/* 东墙（朝院，仅北段；大门间一侧全开） */}
      <Solid x1={x2 - t} x2={x2} y1={0} y2={eave} z1={z1} z2={doorZ1} />
      <Solid x1={x2 - t} x2={x2} y1={openingTop} y2={eave} z1={doorZ1} z2={doorZ2} />
      <Solid x1={x2 - t} x2={x2} y1={0} y2={eave} z1={doorZ2} z2={winZ1} />
      <Solid x1={x2 - t} x2={x2} y1={0} y2={winSill} z1={winZ1} z2={winZ2} />
      <Solid x1={x2 - t} x2={x2} y1={winTop} y2={eave} z1={winZ1} z2={winZ2} />
      <Solid x1={x2 - t} x2={x2} y1={0} y2={eave} z1={winZ2} z2={gateRoomZ} />

      {/* 北墙 + 山尖、南墙（压在南院墙线上）+ 山尖；西端插进院墙内 4cm 防止共面闪面 */}
      <Solid x1={x1 + 0.04} x2={x2} y1={0} y2={eave} z1={z1} z2={z1 + t} />
      <mesh geometry={gable} position={[(x1 + x2) / 2, eave, z1 + t / 2]} material={mat("brickRed", 2, 1)} castShadow receiveShadow />
      <Solid x1={x1 + 0.04} x2={x2} y1={0} y2={eave} z1={z2} z2={z2 + 0.31} />
      <mesh geometry={gable} position={[(x1 + x2) / 2, eave, z2 + 0.155]} material={mat("brickRed", 2, 1)} castShadow receiveShadow />

      {/* 门洞下的一层毛石门槛（据 11-27 批注「西门屋子下方是一层石头的高度」），与室内地面同高 */}
      <mesh position={[(x2 - t + x2) / 2, stepH / 2, doorZ]} material={mat("rubble", 0.5, stepH / 2)} castShadow receiveShadow>
        <boxGeometry args={[t + 0.06, stepH, 1.0 + 0.06]} />
      </mesh>

      {/* 室内地面垫高一层石基（据 11-28 批注「西屋的地面比院子高一个石头地基，约 40 cm」）：
          石砌地台、上面一层夯土面，门槛与地面齐平 */}
      <mesh
        position={[(x1 + YARD.wallThickness + x2 - t) / 2, WING_FLOOR / 2, (z1 + gateRoomZ) / 2]}
        material={mat("rubble", (x2 - x1) / 2, WING_FLOOR / 2)}
        castShadow
        receiveShadow
      >
        <boxGeometry args={[x2 - t - x1 - YARD.wallThickness, WING_FLOOR, gateRoomZ - z1]} />
      </mesh>
      <mesh
        rotation={[-Math.PI / 2, 0, 0]}
        position={[(x1 + YARD.wallThickness + x2 - t) / 2, WING_FLOOR + 0.004, (z1 + gateRoomZ) / 2]}
        material={mat("yardGround", (x2 - x1) / 2, (gateRoomZ - z1) / 2)}
        receiveShadow
      >
        <planeGeometry args={[x2 - t - x1 - YARD.wallThickness, gateRoomZ - z1]} />
      </mesh>

      {/* 室内家具（据 11-28 手绘「西屋」平面）：西南角双人床 + 床上棉花包，贴西墙八仙桌 + 桌下杂物 */}
      <group position={[0, WING_FLOOR, 0]}>
        <WestFurniture />
      </group>

      {/* 墙基（东、北、南；西侧由院墙承担） */}
      <WallBase x1={x2 - t} x2={x2} z1={z1} z2={doorZ1} />
      <WallBase x1={x2 - t} x2={x2} z1={doorZ2} z2={gateRoomZ} />
      <WallBase x1={x1} x2={x2} z1={z1} z2={z1 + t} />
      <WallBase x1={x1} x2={x2} z1={z2} z2={z2 + 0.31} />

      {/* 大门间与西屋之间的隔墙：与南屋北墙对齐（z=gateRoomZ），到屋面、随坡凸起（见 partitionGeo） */}
      <mesh geometry={partitionGeo} position={[0, 0, gateRoomZ]} material={mat("brickRed", 0.5, 0.5)} castShadow receiveShadow />

      {/* 朝院门：与正房同款墨绿钢门框与上三格亮子，门开着——不画门扇、洞口透黑；门上没有雨棚 */}
      {/* （据 11-27 批注「西屋的门是开的」；上沿距檐口四皮砖） */}
      <SteelDoor position={[x2, stepH, doorZ]} rotY={Math.PI / 2} width={1.0} height={openingTop - stepH} open awning={false} glow={glow} />
      <WestWindow position={[x2, 0, windowZ]} rotY={Math.PI / 2} width={winW} height={winTop - winSill} sill={winSill} glow={glow} />

      {/* 门房地面是土，不铺砖（据 11-27 批注「大门底部是土地，不是砖地」），
          原 pathBrick 砖地坪已删；土面由 Ground 的 DIRT 补丁覆盖 */}

      {/* 屋内点灯（据 11-28 批注「西屋和北屋，都用灯点亮」）：黑皮线从屋脊下圆座垂到灯泡，
          点光源随晨昏亮灭；原假内腔黑盒已删，开门能看到屋里亮着 */}
      <PendantLamp
        position={[(x1 + x2) / 2, 0, (z1 + gateRoomZ) / 2]}
        roseY={ridge - 0.14}
        bulbY={2.6}
        glow={glow}
        distance={5}
      />

      <WingRoof
        position={[(x1 + x2) / 2, 0, (z1 + z2 + 0.31) / 2]}
        eaveY={eave}
        ridgeY={ridge}
        spanNeg={(x2 - x1) / 2}
        spanPos={(x2 - x1) / 2 + overhangYard}
        length={z2 - z1 + 0.31}
        axis="z"
      />
    </group>
  );
}

// 东屋厨房（据 11-28 手绘「东屋」平面 + 同日实拍）：
// 灶头沿东墙横砌，大铁锅歪盖、灶门烟熏、黑铁烟囱直上平顶；
// 南头大箅子靠墙，再往南一堆劈柴 + 扫帚；北墙西段矮桌单眼煤气灶 + 煤气罐 + 白粮袋。
function lathe(points: [number, number][], segments = 28) {
  return new THREE.LatheGeometry(points.map(([r, y]) => new THREE.Vector2(r, y)), segments);
}

function lidProfile(r: number, h: number): [number, number][] {
  return [
    [r * 1.005, 0],
    [r, 0.012],
    [r * 0.94, h * 0.16],
    [r * 0.78, h * 0.42],
    [r * 0.56, h * 0.68],
    [r * 0.3, h * 0.88],
    [0.002, h],
  ];
}

function bowlProfile(r: number, h: number): [number, number][] {
  return [
    [0.015, 0],
    [r * 0.6, 0.004],
    [r * 0.86, h * 0.3],
    [r * 0.97, h * 0.7],
    [r, h],
  ];
}

// 灶头：水泥抹面灶台 + 大锅/小锅/锅盖，西面灶门、北头烟囱管，后墙一片烟熏
function MasonryStove() {
  const K = EAST_WING_FURNITURE.stove;
  const w = K.x2 - K.x1;
  const d = K.z2 - K.z1;
  const cx = (K.x1 + K.x2) / 2;
  const cz = (K.z1 + K.z2) / 2;
  const baseH = 0.78;
  const topY = 0.86;
  const wok = useMemo(
    () =>
      lathe([
        [0.03, 0],
        [0.12, 0.01],
        [0.2, 0.045],
        [0.27, 0.1],
        [0.31, 0.16],
        [0.325, 0.2],
        [0.34, 0.205],
        [0.34, 0.225],
      ]),
    [],
  );
  const bigLid = useMemo(() => lathe(lidProfile(0.335, 0.13)), []);
  const lid3 = useMemo(() => lathe(lidProfile(0.15, 0.045)), []);
  const basin = useMemo(() => lathe(bowlProfile(0.15, 0.1)), []);
  const enamel = useMemo(() => lathe(bowlProfile(0.105, 0.06)), []);
  const floorBowl = useMemo(() => lathe(bowlProfile(0.14, 0.08)), []);
  const wokMat = useMemo(
    () => new THREE.MeshStandardMaterial({ color: "#33302d", roughness: 0.62, metalness: 0.35, side: THREE.DoubleSide }),
    [],
  );
  return (
    <group>
      {/* 灶体 + 台面 */}
      <mesh position={[cx, baseH / 2, cz]} material={mat("stoveCement", 0.75, 0.42)} castShadow receiveShadow>
        <boxGeometry args={[w, baseH, d]} />
      </mesh>
      <mesh position={[cx, topY - 0.04, cz]} material={mat("stoveCement", 0.85, 0.5)} castShadow receiveShadow>
        <boxGeometry args={[w + 0.05, 0.08, d + 0.04]} />
      </mesh>
      {/* 贴地一圈磨黑 */}
      <mesh position={[cx, 0.045, cz]}>
        <boxGeometry args={[w + 0.008, 0.09, d + 0.008]} />
        <meshStandardMaterial color="#575047" roughness={1} />
      </mesh>

      {/* 灶口朝南（据 11-28 批注「灶口朝南。不是正对东屋的门」）：开在南端短面，
          西面长边保持平整（据同日批注「这边是平的」 */}
      <mesh position={[cx, 0.27, K.z2 + 0.003]}>
        <planeGeometry args={[0.3, 0.26]} />
        <meshStandardMaterial color="#0d0a08" roughness={1} />
      </mesh>
      <mesh position={[cx, 0.415, K.z2 + 0.002]}>
        <boxGeometry args={[0.38, 0.035, 0.032]} />
        <meshStandardMaterial color="#2e2a24" roughness={0.82} metalness={0.35} />
      </mesh>
      {[cx - 0.16, cx + 0.16].map((x) => (
        <mesh key={x} position={[x, 0.28, K.z2 + 0.002]}>
          <boxGeometry args={[0.035, 0.27, 0.032]} />
          <meshStandardMaterial color="#2e2a24" roughness={0.82} metalness={0.35} />
        </mesh>
      ))}
      <mesh position={[cx, 0.15, K.z2 + 0.002]}>
        <boxGeometry args={[0.36, 0.03, 0.032]} />
        <meshStandardMaterial color="#3b3833" roughness={1} />
      </mesh>
      {/* 后墙烟熏（贴在東墙内皮之前 4mm） */}
      <mesh position={[8.754, 1.62, -0.94]} rotation={[0, -Math.PI / 2, 0]} material={mat("soot", 0.85, 0.8)}>
        <planeGeometry args={[1.75, 1.0]} />
      </mesh>

      {/* 大锅 + 歪盖（据 11-28 批注往南移 30 cm） */}
      <mesh geometry={wok} position={[8.19, 0.7, -0.74]} material={wokMat} castShadow receiveShadow />
      <mesh geometry={bigLid} position={[8.16, 0.935, -0.78]} rotation={[0.06, 0.4, -0.055]} castShadow>
        <meshStandardMaterial color="#827f77" roughness={0.5} metalness={0.45} side={THREE.DoubleSide} />
      </mesh>
      <group position={[8.17, 1.035, -0.78]} rotation={[0.06, 0.4, -0.055]}>
        <mesh castShadow>
          <cylinderGeometry args={[0.035, 0.045, 0.028, 12]} />
          <meshStandardMaterial color="#8f8d86" roughness={0.4} metalness={0.5} />
        </mesh>
        <mesh position={[0, 0.022, 0]} rotation={[Math.PI / 2, 0, 0]}>
          <torusGeometry args={[0.028, 0.007, 6, 14]} />
          <meshStandardMaterial color="#6f6d67" roughness={0.45} metalness={0.5} />
        </mesh>
      </group>

      {/* 北头盖平放；小锅已按批注去掉 */}
      <mesh geometry={lid3} position={[8.52, 0.864, -1.62]} rotation={[0, -0.4, 0]} castShadow>
        <meshStandardMaterial color="#7c7972" roughness={0.52} metalness={0.45} side={THREE.DoubleSide} />
      </mesh>

      {/* 台面左侧（北侧，据 11-28 批注把盘子和盆放锅左边）：搪瓷盆装青菜、白碗、白盘 */}
      <mesh geometry={basin} position={[8.16, 0.86, -1.28]} castShadow receiveShadow>
        <meshStandardMaterial color="#a7a9a5" roughness={0.38} metalness={0.55} side={THREE.DoubleSide} />
      </mesh>
      {[
        [8.13, 0.885, -1.31, 0.055],
        [8.2, 0.9, -1.27, 0.05],
        [8.17, 0.875, -1.24, 0.045],
      ].map(([x, y, z, r], i) => (
        <mesh key={`veg${i}`} position={[x, y, z]} rotation={[0.4 * i, 0.8 * i, 0.2]} castShadow>
          <icosahedronGeometry args={[r, 0]} />
          <meshStandardMaterial color={i === 1 ? "#3d5a2c" : "#4c6a33"} roughness={0.85} flatShading />
        </mesh>
      ))}
      <mesh geometry={enamel} position={[8.42, 0.862, -1.34]} castShadow>
        <meshStandardMaterial color="#e6e0d2" roughness={0.45} side={THREE.DoubleSide} />
      </mesh>
      <mesh position={[8.42, 0.922, -1.34]} rotation={[Math.PI / 2, 0, 0]}>
        <torusGeometry args={[0.103, 0.005, 5, 24]} />
        <meshStandardMaterial color="#9a3a32" roughness={0.55} />
      </mesh>
      <mesh position={[8.2, 0.868, -1.8]} castShadow>
        <cylinderGeometry args={[0.115, 0.105, 0.014, 20]} />
        <meshStandardMaterial color="#e9e3d5" roughness={0.5} />
      </mesh>

      {/* 灶前地上的白盆与盘子 */}
      <mesh geometry={floorBowl} position={[7.42, 0, 0.04]} castShadow receiveShadow>
        <meshStandardMaterial color="#e5dfd1" roughness={0.55} side={THREE.DoubleSide} />
      </mesh>
      <mesh position={[7.28, 0.008, -0.3]} castShadow>
        <cylinderGeometry args={[0.11, 0.1, 0.012, 18]} />
        <meshStandardMaterial color="#ded7c8" roughness={0.55} />
      </mesh>

      {/* 烟囱：黑铁管从灶台北头直上平顶，两道墙箍 */}
      <mesh position={[8.5, (topY + 2.95) / 2, -1.86]} castShadow>
        <cylinderGeometry args={[0.055, 0.06, 2.95 - topY, 14]} />
        <meshStandardMaterial color="#2b2825" roughness={0.6} metalness={0.5} />
      </mesh>
      <mesh position={[8.5, 2.94, -1.86]}>
        <cylinderGeometry args={[0.09, 0.09, 0.02, 14]} />
        <meshStandardMaterial color="#3a3733" roughness={0.6} metalness={0.4} />
      </mesh>
      {[1.5, 2.4].map((y) => (
        <mesh key={y} position={[8.58, y, -1.86]}>
          <boxGeometry args={[0.16, 0.03, 0.03]} />
          <meshStandardMaterial color="#3a3733" roughness={0.6} metalness={0.4} />
        </mesh>
      ))}
    </group>
  );
}

// 大箅子：竹木圆屉靠东墙立着（手绘平面灶头南头的小方块）
function SteamerGrate() {
  const K = EAST_WING_FURNITURE.grate;
  const cz = (K.z1 + K.z2) / 2;
  return (
    <group position={[8.46, 0.31, cz]} rotation={[0, 0, -0.3]}>
      <mesh rotation={[0, 0, Math.PI / 2]} castShadow receiveShadow>
        <cylinderGeometry args={[0.31, 0.31, 0.024, 26]} />
        <meshStandardMaterial color="#9d8259" roughness={0.92} flatShading />
      </mesh>
      <mesh rotation={[0, Math.PI / 2, 0]}>
        <torusGeometry args={[0.312, 0.019, 8, 30]} />
        <meshStandardMaterial color="#7c5c36" roughness={0.92} flatShading />
      </mesh>
      {[-0.27, -0.225, -0.18, -0.135, -0.09, -0.045, 0, 0.045, 0.09, 0.135, 0.18, 0.225, 0.27].map((z) => {
        const len = 2 * Math.sqrt(0.31 ** 2 - z ** 2) * 0.94;
        return (
          <mesh key={z} position={[-0.015, 0, z]}>
            <boxGeometry args={[0.012, len, 0.028]} />
            <meshStandardMaterial color="#c2a370" roughness={0.9} flatShading />
          </mesh>
        );
      })}
      {[-0.13, 0.13].map((y) => {
        const len = 2 * Math.sqrt(0.31 ** 2 - y ** 2) * 0.9;
        return (
          <mesh key={`h${y}`} position={[-0.028, y, 0]} rotation={[0, Math.PI / 2, 0]}>
            <boxGeometry args={[0.012, len, 0.02]} />
            <meshStandardMaterial color="#b59664" roughness={0.9} flatShading />
          </mesh>
        );
      })}
    </group>
  );
}

// 柴火堆：劈开的树枝柴横着码垛、断面朝外，前面斜靠几根长杆，旁边一把扫帚
const LOG_TONES = ["#5f4a35", "#6d543d", "#52402e", "#7a5e41", "#634b37", "#57452f"];
function Firewood() {
  const layers = [
    { y: 0.078, zs: [1.46, 1.7, 1.94, 2.18, 2.42, 2.66, 2.9], rs: [0.078, 0.07, 0.08, 0.072, 0.076, 0.068, 0.074] },
    { y: 0.23, zs: [1.58, 1.82, 2.06, 2.3, 2.54, 2.78], rs: [0.072, 0.078, 0.07, 0.075, 0.07, 0.068] },
    { y: 0.375, zs: [1.7, 1.95, 2.2, 2.45, 2.7], rs: [0.07, 0.074, 0.068, 0.072, 0.066] },
    { y: 0.515, zs: [1.84, 2.1, 2.36, 2.62], rs: [0.068, 0.07, 0.066, 0.07] },
  ];
  return (
    <group>
      {layers.map((L, li) =>
        L.zs.map((z, i) => {
          const r = L.rs[i];
          const x = 8.38 + (i % 2 ? 0.02 : -0.02) + (li % 2 ? 0.015 : -0.01);
          return (
            <group key={`log${li}-${i}`} position={[x, L.y, z]} rotation={[0, i % 2 ? 0.05 : -0.04, Math.PI / 2]}>
              <mesh castShadow receiveShadow>
                <cylinderGeometry args={[r, r * 0.94, 0.44, 8]} />
                <meshStandardMaterial color={LOG_TONES[(i + li * 2) % LOG_TONES.length]} roughness={1} flatShading />
              </mesh>
              <mesh position={[0, 0.223, 0]} castShadow>
                <cylinderGeometry args={[r * 0.89, r * 0.89, 0.012, 12]} />
                <meshStandardMaterial color="#6e5a42" roughness={0.98} flatShading />
              </mesh>
            </group>
          );
        }),
      )}
      {/* 斜靠的长杆与散落的柴枝 */}
      {[
        { z: 1.56, l: 1.45 },
        { z: 2.2, l: 1.6 },
        { z: 2.86, l: 1.32 },
      ].map((p, i) => (
        <mesh key={`pole${i}`} position={[8.26, p.l / 2 + 0.02, p.z]} rotation={[0.05 * (i - 1), 0, -0.26]} castShadow>
          <cylinderGeometry args={[0.018, 0.024, p.l, 6]} />
          <meshStandardMaterial color="#7a6244" roughness={0.98} />
        </mesh>
      ))}
      {[
        [8.04, 3.16, 0.5, 0.012],
        [8.12, 3.3, -0.3, 0.014],
        [7.98, 3.36, 1.1, 0.011],
        [8.18, 3.42, 0.15, 0.013],
      ].map(([x, z, rot, r], i) => (
        <mesh key={`tw${i}`} position={[x, r, z]} rotation={[Math.PI / 2, 0, rot]} castShadow>
          <cylinderGeometry args={[r, r, 0.3 + i * 0.04, 6]} />
          <meshStandardMaterial color={LOG_TONES[i % LOG_TONES.length]} roughness={1} />
        </mesh>
      ))}
      {/* 扫帚靠墙 */}
      <group position={[8.5, 0, 3.32]} rotation={[0.05, 0.2, -0.14]}>
        <mesh position={[0, 0.2, 0]} castShadow>
          <cylinderGeometry args={[0.035, 0.12, 0.4, 8]} />
          <meshStandardMaterial color="#b3a06e" roughness={0.95} flatShading />
        </mesh>
        <mesh position={[0, 0.43, 0]} castShadow>
          <cylinderGeometry args={[0.037, 0.037, 0.06, 8]} />
          <meshStandardMaterial color="#5c4a33" roughness={0.9} />
        </mesh>
        <mesh position={[0, 1.04, 0]} castShadow>
          <cylinderGeometry args={[0.015, 0.018, 1.2, 6]} />
          <meshStandardMaterial color="#8a6b45" roughness={0.9} />
        </mesh>
      </group>
    </group>
  );
}

// 北墙西段：锈铁矮架上的单眼煤气灶、旁边的煤气罐、靠西墙的白粮袋
function GasStoveCorner() {
  const K = EAST_WING_FURNITURE;
  const t = K.gasTable;
  const tw = t.x2 - t.x1;
  const td = t.z2 - t.z1;
  const tcx = (t.x1 + t.x2) / 2;
  const tcz = (t.z1 + t.z2) / 2;
  const topY = 0.45;
  const hose = useMemo(() => {
    const curve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(6.86, 0.5, -1.66),
      new THREE.Vector3(7.0, 0.36, -1.58),
      new THREE.Vector3(7.16, 0.44, -1.62),
      new THREE.Vector3(7.18, 0.6, -1.76),
    ]);
    return new THREE.TubeGeometry(curve, 20, 0.009, 6, false);
  }, []);
  const sack = useMemo(
    () =>
      lathe([
        [0.01, 0],
        [0.15, 0],
        [0.195, 0.03],
        [0.205, 0.18],
        [0.195, 0.32],
        [0.17, 0.44],
        [0.12, 0.52],
        [0.075, 0.575],
        [0.062, 0.6],
        [0.045, 0.64],
      ], 20),
    [],
  );
  return (
    <group>
      {[-1, 1].map((sx) =>
        [-1, 1].map((sz) => (
          <mesh key={`gl${sx}${sz}`} position={[tcx + sx * (tw / 2 - 0.04), topY / 2, tcz + sz * (td / 2 - 0.04)]} material={mat("rustIron", 0.02, 0.22)} castShadow>
            <boxGeometry args={[0.035, topY, 0.035]} />
          </mesh>
        )),
      )}
      <mesh position={[tcx, topY, tcz]} material={mat("woodFurniture", 0.45, 0.3)} castShadow receiveShadow>
        <boxGeometry args={[tw, 0.04, td]} />
      </mesh>
      <mesh position={[tcx, 0.16, tcz]} material={mat("rustIron", 0.35, 0.25)} castShadow>
        <boxGeometry args={[tw - 0.1, 0.02, td - 0.1]} />
      </mesh>

      {/* 单眼煤气灶：蓝漆壳、铸铁炉圈、两只红旋钮 */}
      <group position={[tcx, topY + 0.02, tcz]}>
        <mesh position={[0, 0.055, 0]} castShadow>
          <boxGeometry args={[0.44, 0.11, 0.32]} />
          <meshStandardMaterial color="#2f5a86" roughness={0.48} metalness={0.12} />
        </mesh>
        <mesh position={[0, 0.113, 0]}>
          <boxGeometry args={[0.4, 0.008, 0.29]} />
          <meshStandardMaterial color="#1d2c38" roughness={0.55} metalness={0.25} />
        </mesh>
        <mesh position={[0, 0.13, 0]} rotation={[Math.PI / 2, 0, 0]}>
          <torusGeometry args={[0.095, 0.02, 8, 22]} />
          <meshStandardMaterial color="#3b3530" roughness={0.8} metalness={0.3} />
        </mesh>
        <mesh position={[0, 0.142, 0]}>
          <cylinderGeometry args={[0.05, 0.058, 0.028, 16]} />
          <meshStandardMaterial color="#2b2621" roughness={0.75} metalness={0.35} />
        </mesh>
        {[0, Math.PI / 3, -Math.PI / 3].map((a, i) => (
          <mesh key={`grate${i}`} position={[0, 0.155, 0]} rotation={[0, a, 0]}>
            <boxGeometry args={[0.28, 0.012, 0.022]} />
            <meshStandardMaterial color="#2f2b27" roughness={0.8} metalness={0.3} />
          </mesh>
        ))}
        <mesh position={[0, 0.05, 0.161]}>
          <boxGeometry args={[0.24, 0.045, 0.004]} />
          <meshStandardMaterial color="#d8d3c4" roughness={0.6} />
        </mesh>
        <mesh position={[-0.06, 0.05, 0.164]}>
          <boxGeometry args={[0.07, 0.02, 0.003]} />
          <meshStandardMaterial color="#a3372a" roughness={0.6} />
        </mesh>
        {[-0.1, 0.1].map((x) => (
          <mesh key={`knob${x}`} position={[x, 0.035, 0.185]} rotation={[Math.PI / 2, 0, 0]}>
            <cylinderGeometry args={[0.024, 0.024, 0.02, 12]} />
            <meshStandardMaterial color="#b23a2c" roughness={0.5} />
          </mesh>
        ))}
      </group>

      {/* 煤气罐 */}
      <group position={[7.18, 0, -1.77]}>
        <mesh position={[0, 0.03, 0]}>
          <cylinderGeometry args={[0.16, 0.165, 0.06, 18]} />
          <meshStandardMaterial color="#5b6661" roughness={0.6} metalness={0.3} />
        </mesh>
        <mesh position={[0, 0.27, 0]} castShadow>
          <cylinderGeometry args={[0.155, 0.155, 0.44, 20]} />
          <meshStandardMaterial color="#7d8a84" roughness={0.46} metalness={0.35} />
        </mesh>
        <mesh position={[0, 0.49, 0]} castShadow>
          <sphereGeometry args={[0.155, 20, 10, 0, Math.PI * 2, 0, Math.PI / 2]} />
          <meshStandardMaterial color="#7d8a84" roughness={0.46} metalness={0.35} />
        </mesh>
        <mesh position={[0, 0.6, 0]}>
          <cylinderGeometry args={[0.028, 0.035, 0.05, 10]} />
          <meshStandardMaterial color="#a58c4b" roughness={0.4} metalness={0.6} />
        </mesh>
        <mesh position={[0, 0.585, 0]} rotation={[Math.PI / 2, 0, 0]}>
          <torusGeometry args={[0.05, 0.012, 6, 16]} />
          <meshStandardMaterial color="#3c4540" roughness={0.6} metalness={0.4} />
        </mesh>
      </group>
      <mesh geometry={hose}>
        <meshStandardMaterial color="#1d1c1a" roughness={0.85} />
      </mesh>

      {/* 煤气罐上方的白瓷拉线开关（据 11-28 批注「煤气罐上方有个开关」） */}
      <group position={[7.18, 1.22, -1.939]}>
        <mesh castShadow>
          <boxGeometry args={[0.095, 0.105, 0.022]} />
          <meshStandardMaterial color="#efe8d7" roughness={0.55} />
        </mesh>
        <mesh position={[0, 0.008, 0.014]}>
          <boxGeometry args={[0.036, 0.05, 0.01]} />
          <meshStandardMaterial color="#d9cfba" roughness={0.5} />
        </mesh>
        <mesh position={[0, -0.05, 0.012]} castShadow>
          <cylinderGeometry args={[0.004, 0.004, 0.26, 6]} />
          <meshStandardMaterial color="#2c2823" roughness={0.95} />
        </mesh>
        <mesh position={[0, -0.185, 0.012]}>
          <sphereGeometry args={[0.013, 8, 6]} />
          <meshStandardMaterial color="#e6dfcf" roughness={0.6} />
        </mesh>
      </group>
      {/* 白粮袋：鼓腹、扎口，半靠在西北墙角 */}
      <group position={[5.95, 0, -1.72]} rotation={[0, 0.35, 0.05]}>
        <mesh geometry={sack} material={mat("ivoryFabric", 1.2, 1.2)} castShadow receiveShadow />
        <mesh position={[0, 0.585, 0]} rotation={[Math.PI / 2, 0, 0]}>
          <torusGeometry args={[0.062, 0.012, 6, 14]} />
          <meshStandardMaterial color="#8f7a55" roughness={0.95} />
        </mesh>
      </group>
    </group>
  );
}

function EastKitchen() {
  return (
    <group>
      <MasonryStove />
      <SteamerGrate />
      <Firewood />
      <GasStoveCorner />
    </group>
  );
}

// 东屋：北厨房 / 南杂物间，砖墙水泥平顶
function EastWing({ glow }: { glow: number }) {
  const { x1, x2, z1, z2, wallHeight: h, wallThickness: t, doorZ, windowZ } = EAST_WING;
  // 门洞加宽到 1.4 m，向北不动、向南加宽（据 11-27 批注）
  const kd1 = doorZ - 0.7;
  const kd2 = doorZ + 0.7;
  // 门洞、窗户上沿一起加高 0.3（据 11-27 批注「把门洞和窗户向上加高」）
  const doorTop = 2.7;
  const kw1 = windowZ - 0.6;
  const kw2 = windowZ + 0.6;
  // 窗台上沿不动，窗洞向上加高（原高 1.0）
  const winSill = 1.4;
  const winTop = doorTop;
  const winH = winTop - winSill;
  // 门洞下的一层毛石门槛与室内地面同高（据 11-28 批注：地面垫高一层石基约 40 cm）
  const stepH = WING_FLOOR;

  return (
    <group>
      {/* 西墙（朝院）：一樘门 + 一扇窗 */}
      <Solid x1={x1} x2={x1 + t} y1={0} y2={h} z1={z1} z2={kd1} />
      <Solid x1={x1} x2={x1 + t} y1={doorTop} y2={h} z1={kd1} z2={kd2} />
      <Solid x1={x1} x2={x1 + t} y1={0} y2={h} z1={kd2} z2={kw1} />
      <Solid x1={x1} x2={x1 + t} y1={0} y2={winSill} z1={kw1} z2={kw2} />
      <Solid x1={x1} x2={x1 + t} y1={winTop} y2={h} z1={kw1} z2={kw2} />
      <Solid x1={x1} x2={x1 + t} y1={0} y2={h} z1={kw2} z2={z2} />

      {/* 北墙、南墙（东端插进院墙 4cm 防共面闪面，下同） */}
      <Solid x1={x1} x2={x2 - 0.04} y1={0} y2={h} z1={z1} z2={z1 + t} />
      <Solid x1={x1} x2={x2 - 0.04} y1={0} y2={h} z1={z2 - t} z2={z2} />
      {/* 东墙上段：院墙只到 2.6，补到屋身 3.35；外皮与正房东山墙齐平（上下各压 1cm 防共面） */}
      <Solid x1={x2 - YARD.wallThickness} x2={x2} y1={YARD.wallHeight - 0.01} y2={h} z1={z1 - 0.01} z2={z2 + 0.01} />

      {/* 水泥平顶：整块平板略出檐，不做女儿墙（据 11-27 实拍） */}
      <Solid x1={x1 - 0.1} x2={x2} y1={h} y2={h + 0.12} z1={z1 - 0.06} z2={z2} m="concrete" />

      {/* 东屋内部是一整间，无隔墙（据批注「东屋内部没有墙，把东屋内部的墙去掉」） */}

      {/* 墙基：只有一层毛石（据 11-27 实拍），不走院墙 0.9 m 石基 */}
      <WallBase x1={x1} x2={x1 + t} z1={z1} z2={kd1} h={0.35} />
      <WallBase x1={x1} x2={x1 + t} z1={kd2} z2={z2} h={0.35} />
      <WallBase x1={x1} x2={x2 - YARD.wallThickness} z1={z1} z2={z1 + t} h={0.35} />
      <WallBase x1={x1} x2={x2 - YARD.wallThickness} z1={z2 - t} z2={z2} h={0.35} />

      {/* 门、窗顶各一道白色水泥过梁，比洞口两侧各出 0.2（据 11-27 批注「这里是白色的水泥条」） */}
      {[
        { y: doorTop, z: doorZ, w: kd2 - kd1 },
        { y: winTop, z: windowZ, w: kw2 - kw1 },
      ].map(({ y, z, w: ow }) => (
        <mesh key={z} position={[x1 + t / 2, y + 0.06, z]} material={mat("concrete", 0.7, 0.06)} castShadow receiveShadow>
          <boxGeometry args={[t + 0.04, 0.12, ow + 0.4]} />
        </mesh>
      ))}

      {/* 门洞下的一层毛石门槛：与两侧墙基石层齐平（据 11-27 批注「第一层是石头」） */}
      <mesh position={[(x1 + x1 + t) / 2, stepH / 2, doorZ]} material={mat("rubble", 0.7, stepH / 2)} castShadow receiveShadow>
        <boxGeometry args={[t + 0.06, stepH, kd2 - kd1 + 0.06]} />
      </mesh>

      {/* 室内地面垫高一层石基（据 11-28 批注「东屋的地面比院子高一个石头地基，约 40 cm」）：
          石砌地台、上面一层夯土面，门槛与地面齐平 */}
      <mesh
        position={[(x1 + t + x2 - YARD.wallThickness) / 2, WING_FLOOR / 2, (z1 + z2) / 2]}
        material={mat("rubble", (x2 - x1) / 2, WING_FLOOR / 2)}
        castShadow
        receiveShadow
      >
        <boxGeometry args={[x2 - x1 - t - YARD.wallThickness, WING_FLOOR, z2 - z1 - 2 * t]} />
      </mesh>
      <mesh
        rotation={[-Math.PI / 2, 0, 0]}
        position={[(x1 + t + x2 - YARD.wallThickness) / 2, WING_FLOOR + 0.004, (z1 + z2) / 2]}
        material={mat("wingBrickFloor", 1.52, 3.1)}
        receiveShadow
      >
        <planeGeometry args={[x2 - x1 - t - YARD.wallThickness, z2 - z1 - 2 * t]} />
      </mesh>

      {/* 厨房陈设（据 11-28 手绘「东屋」平面与实拍）：灶头、箅子、柴火、煤气灶 */}
      <group position={[0, WING_FLOOR, 0]}>
        <EastKitchen />
      </group>

      {/* 门洞不装门扇（据实拍），只留洞口 */}
      <WingWindow position={[x1, 0, windowZ]} rotY={-Math.PI / 2} width={1.2} height={winH} sill={winSill} />

      {/* 屋内吊一只白炽灯（据批注「给东屋加一个电灯」）：水泥顶下圆座、黑皮线、白瓷灯口、暖黄灯泡 */}
      <PendantLamp position={[(x1 + x2) / 2, 0, (z1 + z2) / 2]} roseY={h} bulbY={h - 0.7} glow={glow} distance={4} />
    </group>
  );
}

// 南屋：单坡屋棚（北低南高、无中脊），东侧敞开，西墙即迎门墙（一墙两用）
function SouthHouse() {
  const { x1, x2, z1, z2, northEave, southHigh, wallThickness: t, screenThickness, screenParapet, overhangYard } = SOUTH_HOUSE;
  const slope = (southHigh - northEave) / (z2 - z1);

  // 迎门墙顶部是平的（据 11-27 批注「迎门墙上方是平的」）：
  // 砖墙砌平顶、取南端屋面上方一皮砖（screenParapet）为标高，不再随屋面倾斜
  const screenTop = southHigh + screenParapet;

  const zN = z1 - overhangYard;
  const zS = z2 + 0.05;
  const yN = northEave - overhangYard * slope;
  const yS = southHigh + 0.05 * slope;
  // 棚顶西边从迎门墙东面起、不再挑出墙外（据 11-27 批注），东侧仍挑出 0.3
  const roofW1 = x1 + screenThickness;
  const roofW2 = x2 + 0.3;
  const roofLen = roofW2 - roofW1;
  const roofCx = (roofW1 + roofW2) / 2;
  const slopeLen = Math.hypot(zS - zN, yS - yN);
  const angle = Math.atan2(yS - yN, zS - zN);

  // 檐下一排通风洞：东段七个、西段五个，中间留一道宽砖垛，部分洞用砖/泥封死
  // （据 11-27 实拍批注「七个洞」「五个洞」；东段贴隔墙一侧）
  const openTop = northEave - 0.28;
  const openH = 0.36;
  const openBottom = openTop - openH;
  // 洞排从迎门墙北端砖垛的东面起排（西段五花全露在砖垛以东），
  // 东段贴南屋东北角留约 0.08 m 砖，两段之间砖垛 0.28 m（据批注「砖洞再往左移动 40cm，
  // 确保右半部分有五个转洞」整体东移 0.4 m）
  const pierEast = x1 + screenThickness + 0.07;
  const westA = pierEast + 0.06;
  const westSpan = 5 * 0.19 + 4 * 0.11;
  const midW = 0.28;
  const eastA = westA + westSpan + midW;
  const eastSpan = 7 * 0.17 + 6 * 0.1;
  const groups = [
    { a: westA, b: westA + westSpan, count: 5, holeW: 0.19, pierW: 0.11, blocked: [] as number[] },
    { a: eastA, b: eastA + eastSpan, count: 7, holeW: 0.17, pierW: 0.1, blocked: [2, 4] },
  ];
  const holes = groups.flatMap((g) =>
    Array.from({ length: g.count }, (_, i) => {
      const a = g.a + i * (g.holeW + g.pierW);
      return { a, b: a + g.holeW, blocked: g.blocked.includes(i) };
    }),
  );
  // 洞与洞之间、洞与墙端之间剩下的砖垛
  const piers: [number, number][] = [];
  let cursor = x1;
  for (const h of holes) {
    if (h.a > cursor + 0.001) piers.push([cursor, h.a]);
    cursor = h.b;
  }
  if (cursor < x2 - 0.001) piers.push([cursor, x2]);

  // 迎门墙北端砖垛（比墙厚 8cm，顶部出小砖檐、高出压顶）
  const pierX1 = x1 - 0.1;
  const pierX2 = x1 + screenThickness + 0.07;
  const pierZ1 = z1 - 0.1;
  const pierZ2 = z1 + 0.52;
  const pierTop = screenTop + 0.05;

  return (
    <group>
      {/* 北墙（朝院）：下部实墙，檐下开一排门洞、砖垛分隔；迎门墙（西）、南墙；东侧不砌墙 */}
      <Solid x1={x1} x2={x2} y1={0} y2={openBottom} z1={z1} z2={z1 + t} />
      <Solid x1={x1} x2={x2} y1={openTop} y2={northEave} z1={z1} z2={z1 + t} />
      {piers.map(([a, b]) => (
        <Solid key={`pier-${a}`} x1={a} x2={b} y1={openBottom} y2={openTop} z1={z1} z2={z1 + t} />
      ))}
      {holes.map(({ a, b, blocked }) =>
        blocked ? (
          // 用砖和泥封死的洞：面比砖墙凹进一点
          <mesh key={`plug-${a}`} position={[(a + b) / 2, (openBottom + openTop) / 2, z1 + t - 0.06]}>
            <boxGeometry args={[b - a + 0.012, openH, 0.12]} />
            <meshStandardMaterial color="#5b4034" roughness={0.98} />
          </mesh>
        ) : null,
      )}
      {/* 每段洞口的木托板与压梁：板在下、梁在上，比砖面凸出一点（据实拍） */}
      {groups.map((g) => (
        <group key={`beam-${g.a}`}>
          <mesh position={[(g.a + g.b) / 2, openBottom - 0.025, z1 - 0.015]} castShadow receiveShadow>
            <boxGeometry args={[g.b - g.a + 0.08, 0.05, 0.07]} />
            <meshStandardMaterial color="#a39a87" roughness={0.9} />
          </mesh>
          <mesh position={[(g.a + g.b) / 2, openTop + 0.055, z1 - 0.02]} castShadow>
            <boxGeometry args={[g.b - g.a + 0.14, 0.11, 0.08]} />
            <meshStandardMaterial color="#9d9483" roughness={0.88} />
          </mesh>
        </group>
      ))}
      <Solid x1={x1} x2={x1 + screenThickness} y1={0} y2={screenTop} z1={z1} z2={z2} />
      {/* 迎门墙北端砖垛：西面整面砖墙、无门洞无壁龛（据 11-27 批注「这里没有门洞，是砖墙」） */}
      <Solid x1={pierX1} x2={pierX2} y1={0} y2={pierTop} z1={pierZ1} z2={pierZ2} />
      <Solid x1={pierX1 - 0.03} x2={pierX2 + 0.03} y1={pierTop} y2={pierTop + 0.1} z1={pierZ1 - 0.03} z2={pierZ2 + 0.03} />
      {/* 南屋墙下为砖砌直落地面：无石基、无竖砖层（据 11-27 批注「南屋墙下是砖，而不是石头」） */}
      <Solid x1={x1 + screenThickness} x2={x2} y1={0} y2={southHigh} z1={z2 - t} z2={z2} />

      {/* 单坡瓦棚 + 北檐压边 + 露明椽子（东侧敞开可见） */}
      <mesh
        position={[roofCx, (yN + yS) / 2, (zN + zS) / 2]}
        rotation={[-angle, 0, 0]}
        material={mat("roofTile", roofLen / 2, slopeLen / 2)}
        castShadow
        receiveShadow
      >
        <boxGeometry args={[roofLen, 0.08, slopeLen]} />
      </mesh>
      <mesh
        position={[roofCx, yN - 0.02, zN]}
        rotation={[-angle, 0, 0]}
        material={mat("concrete", roofLen / 2, 0.05)}
        castShadow
      >
        <boxGeometry args={[roofLen, 0.1, 0.06]} />
      </mesh>
      {[0, 1, 2, 3].map((i) => {
        const rx = roofW1 + 0.25 + i * ((roofLen - 0.5) / 3);
        return (
          <mesh
            key={i}
            position={[rx, (yN + yS) / 2 - 0.08, (zN + zS) / 2]}
            rotation={[-angle, 0, 0]}
            castShadow
          >
            <boxGeometry args={[0.06, 0.07, slopeLen - 0.04]} />
            <meshStandardMaterial color="#6d5a44" roughness={0.92} />
          </mesh>
        );
      })}
    </group>
  );
}

// 南屋棚下（据 11-28 实拍「南屋下的板车和大黄狗」）：
// 梧桐树旁停一辆旧木板车，一条黄狗用铁链拴在树干上，南墙一带堆红渔网、旧木轮、竹筐、草捆，
// 地面铺蓝塑料布/粉塑料布，散落秸秆与碎砖
function ShedWheel({ r = 0.42, tone = "#55705f" }: { r?: number; tone?: string }) {
  const spokes = Array.from({ length: 12 }, (_, i) => (i * Math.PI) / 6);
  return (
    <group>
      <mesh castShadow receiveShadow>
        <torusGeometry args={[r, 0.033, 7, 26]} />
        <meshStandardMaterial color={tone} roughness={0.78} />
      </mesh>
      <mesh castShadow>
        <torusGeometry args={[r + 0.02, 0.011, 5, 30]} />
        <meshStandardMaterial color="#4a423a" roughness={0.82} metalness={0.28} />
      </mesh>
      {spokes.map((a) => (
        <mesh key={a} position={[(Math.cos(a) * r) / 2, (Math.sin(a) * r) / 2, 0]} rotation={[0, 0, a - Math.PI / 2]} castShadow>
          <cylinderGeometry args={[0.016, 0.019, r * 0.94, 5]} />
          <meshStandardMaterial color="#a4957a" roughness={0.9} />
        </mesh>
      ))}
      <mesh rotation={[Math.PI / 2, 0, 0]} castShadow>
        <cylinderGeometry args={[0.055, 0.055, 0.1, 10]} />
        <meshStandardMaterial color="#8d7f66" roughness={0.85} />
      </mesh>
    </group>
  );
}

function PlankCart({ position, rotY = 0 }: { position: [number, number, number]; rotY?: number }) {
  const plankZ = [-0.435, -0.261, -0.087, 0.087, 0.261, 0.435];
  return (
    <group position={position} rotation={[0, rotY, 0]}>
      {/* 车架横梁 */}
      {[0.15, -0.55].map((x) => (
        <mesh key={x} position={[x, 0.6, 0]} castShadow receiveShadow>
          <boxGeometry args={[0.07, 0.07, 0.94]} />
          <meshStandardMaterial color="#8a7d66" roughness={0.92} />
        </mesh>
      ))}
      {[0.33, -0.33].map((z) => (
        <mesh key={z} position={[-0.2, 0.585, z]} castShadow>
          <boxGeometry args={[1.42, 0.055, 0.07]} />
          <meshStandardMaterial color="#93866f" roughness={0.92} />
        </mesh>
      ))}
      {/* 车板：六条晒白的木板 */}
      {plankZ.map((z, i) => (
        <mesh key={z} position={[-0.22, 0.635, z]} castShadow receiveShadow>
          <boxGeometry args={[1.44, 0.028, 0.145]} />
          <meshStandardMaterial color={i % 2 ? "#a89b83" : "#9c9078"} roughness={0.94} />
        </mesh>
      ))}
      {/* 两侧高栏板（三层旧板拼起、略外撇）+ 竖筋 */}
      {[1, -1].map((s) => (
        <group key={s}>
          {(s > 0 ? ["#8f8370", "#a4977e", "#ab9e85"] : ["#867a67", "#988b74", "#a1957d"]).map((c, row) => (
            <mesh key={row} position={[-0.22, 0.704 + row * 0.096, s * 0.455]} rotation={[s * 0.1, 0, 0]} castShadow>
              <boxGeometry args={[1.42, 0.09, 0.024]} />
              <meshStandardMaterial color={c} roughness={0.94} />
            </mesh>
          ))}
          {[-0.56, -0.2, 0.16, 0.58].map((x) => (
            <mesh key={x} position={[x, 0.79, s * 0.472]} rotation={[s * 0.1, 0, 0]} castShadow>
              <boxGeometry args={[0.04, 0.32, 0.026]} />
              <meshStandardMaterial color="#857a66" roughness={0.95} />
            </mesh>
          ))}
          {/* 栏板顶沿残存的旧绿漆 */}
          <mesh position={[-0.22, 0.935, s * 0.468]} rotation={[s * 0.1, 0, 0]}>
            <boxGeometry args={[1.42, 0.022, 0.03]} />
            <meshStandardMaterial color="#6c7d6b" roughness={0.9} />
          </mesh>
        </group>
      ))}
      {/* 前后挡板（各两条板拼成） */}
      {([0.694, 0.846] as const).map((y) => (
        <mesh key={`f${y}`} position={[0.72, y, 0]} castShadow>
          <boxGeometry args={[0.028, 0.146, 0.9]} />
          <meshStandardMaterial color={y > 0.8 ? "#a0937a" : "#968a71"} roughness={0.94} />
        </mesh>
      ))}
      {([0.679, 0.801] as const).map((y) => (
        <mesh key={`b${y}`} position={[-0.68, y, 0]} castShadow>
          <boxGeometry args={[0.028, 0.116, 0.9]} />
          <meshStandardMaterial color={y > 0.75 ? "#95886f" : "#8b7f68"} roughness={0.95} />
        </mesh>
      ))}
      {/* 车轴 + 两只辐条木轮（轮圈残留绿漆） */}
      <mesh position={[0.12, 0.42, 0]} rotation={[Math.PI / 2, 0, 0]} castShadow>
        <cylinderGeometry args={[0.03, 0.03, 1.1, 8]} />
        <meshStandardMaterial color="#4c4640" roughness={0.8} metalness={0.35} />
      </mesh>
      {[1, -1].map((s) => (
        <group key={`wheel${s}`} position={[0.12, 0.44, s * 0.53]} rotation={[0, 0, s * 0.03]}>
          <ShedWheel r={0.42} tone={s > 0 ? "#4c5a52" : "#565f4f"} />
        </group>
      ))}
      {/* 两根长辕，前端搭到地上 */}
      {[0.34, -0.34].map((z) => (
        <mesh key={z} position={[1.2, 0.36, z]} rotation={[0, 0, -0.554]} castShadow>
          <boxGeometry args={[0.86, 0.055, 0.055]} />
          <meshStandardMaterial color="#93866c" roughness={0.93} />
        </mesh>
      ))}
    </group>
  );
}

function YellowDog({ position, rotY = 0 }: { position: [number, number, number]; rotY?: number }) {
  const fur = mat("dogFur", 0.6, 0.6);
  const furMat = useMemo(() => new THREE.MeshStandardMaterial({ color: "#b1804a", roughness: 0.96 }), []);
  const legMat = useMemo(() => new THREE.MeshStandardMaterial({ color: "#b98a51", roughness: 0.96 }), []);
  const earMat = useMemo(() => new THREE.MeshStandardMaterial({ color: "#7d5228", roughness: 0.97 }), []);
  const cream = useMemo(() => new THREE.MeshStandardMaterial({ color: "#e2d6bc", roughness: 0.95 }), []);
  const dark = useMemo(() => new THREE.MeshStandardMaterial({ color: "#241d16", roughness: 0.55 }), []);
  return (
    <group position={position} rotation={[0, rotY, 0]}>
      {/* 四条腿：肩/胯球体从身体里长出来，腿腕收细、爪子落地 */}
      {[
        [0.2, 0.08, 1],
        [0.2, -0.08, 1],
        [-0.2, 0.085, 0],
        [-0.2, -0.085, 0],
      ].map(([x, z, front], i) => (
        <group key={i} position={[x, 0, z]}>
          <mesh position={[0, 0.36, 0]} scale={[1.05, 1.12, 0.95]} material={fur} castShadow>
            <sphereGeometry args={[front ? 0.064 : 0.072, 10, 8]} />
          </mesh>
          <mesh position={[0, 0.2, 0]} rotation={[0, 0, front ? 0.03 : -0.07]} material={legMat} castShadow>
            <cylinderGeometry args={[0.033, 0.024, 0.37, 8]} />
          </mesh>
          <mesh position={[0.01, 0.04, 0]} scale={[1, 0.72, 0.92]} material={legMat} castShadow>
            <sphereGeometry args={[0.032, 8, 6]} />
          </mesh>
          <mesh position={[0.028, 0.02, 0]} material={cream} castShadow>
            <boxGeometry args={[0.082, 0.04, 0.058]} />
          </mesh>
        </group>
      ))}
      {/* 躯干、胸、臀 */}
      <mesh position={[0.0, 0.44, 0]} rotation={[0, 0, Math.PI / 2]} material={fur} castShadow>
        <capsuleGeometry args={[0.1, 0.4, 4, 10]} />
      </mesh>
      <mesh position={[0.2, 0.45, 0]} scale={[1.02, 1.12, 0.86]} material={fur} castShadow>
        <sphereGeometry args={[0.122, 12, 9]} />
      </mesh>
      <mesh position={[-0.2, 0.46, 0]} scale={[1, 1.04, 0.84]} material={fur} castShadow>
        <sphereGeometry args={[0.108, 12, 9]} />
      </mesh>
      {/* 脖子：斜着抬到头部 */}
      <mesh position={[0.305, 0.575, 0]} rotation={[0, 0, -0.55]} material={fur} castShadow>
        <cylinderGeometry args={[0.07, 0.098, 0.21, 9]} />
      </mesh>
      {/* 胸口白毛 */}
      <mesh position={[0.30, 0.44, 0]} scale={[0.55, 0.92, 0.4]} material={cream} castShadow>
        <sphereGeometry args={[0.075, 10, 8]} />
      </mesh>
      {/* 头、口鼻、鼻头、眼 */}
      <mesh position={[0.4, 0.685, 0]} scale={[1.1, 1.04, 0.94]} material={fur} castShadow>
        <sphereGeometry args={[0.115, 12, 9]} />
      </mesh>
      <mesh position={[0.52, 0.66, 0]} scale={[1.7, 0.58, 0.78]} material={furMat} castShadow>
        <sphereGeometry args={[0.056, 10, 8]} />
      </mesh>
      <mesh position={[0.595, 0.665, 0]} material={dark}>
        <sphereGeometry args={[0.023, 8, 6]} />
      </mesh>
      {[0.055, -0.055].map((z) => (
        <mesh key={z} position={[0.472, 0.742, z]} material={dark}>
          <sphereGeometry args={[0.014, 7, 6]} />
        </mesh>
      ))}
      {/* 立耳 */}
      {[1, -1].map((s) => (
        <mesh key={s} position={[0.36, 0.795, s * 0.064]} rotation={[s * 0.26, 0, -0.06]} scale={[1, 1, 0.62]} material={earMat} castShadow>
          <coneGeometry args={[0.055, 0.1, 4]} />
        </mesh>
      ))}
      {/* 翘尾：分段渐细、向后下方卷起的毛尾 */}
      {(() => {
        const pts: [number, number, number][] = [
          [-0.26, 0.48, 0.03],
          [-0.38, 0.485, 0.08],
          [-0.5, 0.525, 0.12],
          [-0.57, 0.58, 0.14],
          [-0.6, 0.63, 0.15],
        ];
        const radii = [0.04, 0.035, 0.03, 0.024, 0.018];
        return pts.slice(0, -1).map((p0, i) => {
          const p1 = pts[i + 1];
          const va = new THREE.Vector3(...p0);
          const vb = new THREE.Vector3(...p1);
          const d = vb.clone().sub(va);
          const len = d.length();
          const q = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.normalize());
          const mid = va.clone().add(vb).multiplyScalar(0.5);
          return (
            <mesh key={i} position={[mid.x, mid.y, mid.z]} quaternion={q} material={fur} castShadow>
              <cylinderGeometry args={[radii[i + 1], radii[i], len * 1.12, 7]} />
            </mesh>
          );
        });
      })()}
      <mesh position={[-0.605, 0.645, 0.15]} material={furMat}>
        <sphereGeometry args={[0.02, 7, 6]} />
      </mesh>
      {/* 红项圈 + 铁环 */}
      <mesh position={[0.33, 0.605, 0]} rotation={[0, Math.PI / 2, -0.55]} material={new THREE.MeshStandardMaterial({ color: "#6f2c23", roughness: 0.7 })}>
        <torusGeometry args={[0.07, 0.012, 6, 16]} />
      </mesh>
      <mesh position={[0.33, 0.535, 0]} rotation={[0, Math.PI / 2, 0]}>
        <torusGeometry args={[0.018, 0.0055, 5, 10]} />
        <meshStandardMaterial color="#6b6459" roughness={0.5} metalness={0.5} />
      </mesh>
    </group>
  );
}

function SouthShed() {
  // 铁链：从狗项圈的铁环垂到梧桐树干（贴干绕一圈）
  const chain = useMemo(
    () =>
      new THREE.CatmullRomCurve3([
        new THREE.Vector3(1.94, 0.58, 7.25),
        new THREE.Vector3(2.02, 0.18, 7.3),
        new THREE.Vector3(1.9, 0.07, 7.48),
        new THREE.Vector3(1.45, 0.06, 7.52),
        new THREE.Vector3(0.85, 0.07, 7.35),
        new THREE.Vector3(0.15, 0.1, 6.85),
        new THREE.Vector3(-0.32, 0.18, 6.28),
        new THREE.Vector3(-0.49, 0.36, 5.98),
      ]),
    [],
  );
  // 散落的秸秆与碎砖（固定坐标，避免每次渲染跳动）
  const strawBits: [number, number, number, number][] = [
    [1.1, 6.05, 0.3, 0.24], [1.35, 6.55, -0.4, 0.2], [-0.1, 7.15, 0.8, 0.26],
    [0.4, 7.6, 1.2, 0.2], [-1.0, 6.05, 0.5, 0.22], [-0.45, 5.35, -0.6, 0.2],
    [1.6, 7.1, 0.9, 0.18], [-1.2, 7.85, 1.5, 0.22], [0.75, 8.35, -0.2, 0.24],
    [-0.3, 8.55, 0.4, 0.2],
  ];
  const bricks: [number, number, number, number][] = [
    [-0.15, 8.45, 0.2, 0.03], [0.9, 8.3, -0.5, 0.06], [1.75, 6.9, 0.9, 0.02], [-1.15, 6.65, 1.3, 0.05],
  ];
  return (
    <group>
      {/* 板车沿北墙横放、车辕朝东伸出棚口（据 11-28 批注「把板车横过来」） */}
      <PlankCart position={[1.25, 0, 5.45]} rotY={0.08} />
      <YellowDog position={[1.62, 0, 7.18]} rotY={-0.2} />
      <mesh>
        <tubeGeometry args={[chain, 48, 0.0065, 5, false]} />
        <meshStandardMaterial color="#3c3a35" roughness={0.55} metalness={0.45} />
      </mesh>

      {/* 北墙根斜靠几块旧木板 */}
      {[
        [0.18, 4.68, 0.92, 0.16, 0.16],
        [0.42, 4.66, 1.12, 0.2, 0.22],
        [0.63, 4.7, 0.78, 0.14, 0.1],
      ].map(([x, z, h, tilt, rot], i) => (
        <mesh key={i} position={[x, h / 2 - 0.02, z]} rotation={[tilt, rot, 0.02]} castShadow>
          <boxGeometry args={[0.16, h, 0.03]} />
          <meshStandardMaterial color={i === 1 ? "#a99c84" : "#95886f"} roughness={0.95} />
        </mesh>
      ))}

      {/* 南侧：灰白旧渔网堆 + 旧木轮（11-28 批注「红网太扎眼，改灰」） */}
      <group position={[-0.78, 0, 7.55]}>
        <mesh position={[0, 0.3, 0]} scale={[1.15, 0.62, 1.0]} castShadow receiveShadow>
          <icosahedronGeometry args={[0.5, 1]} />
          <meshStandardMaterial color="#56514a" roughness={1} flatShading />
        </mesh>
        {[
          [0.05, 0.4, 0.05, 1.0, 0.55, 0.9, 0.4],
          [-0.28, 0.34, -0.2, 0.72, 0.42, 0.7, 1.2],
          [0.25, 0.5, -0.15, 0.6, 0.36, 0.6, 2.1],
          [-0.05, 0.62, 0.1, 0.55, 0.3, 0.5, 0.2],
        ].map(([x, y, z, sx, sy, sz, ry], i) => (
          <mesh key={i} position={[x, y, z]} rotation={[0, ry, 0]} scale={[sx, sy, sz]} material={mat("fishnet", 1.4, 1.4)} castShadow>
            <icosahedronGeometry args={[0.55, 1]} />
          </mesh>
        ))}
        {/* 卷起来的网卷：里面是一卷脏灰的绳网，外面一圈网纹 */}
        <mesh position={[0.42, 0.16, 0.62]} rotation={[0, 0.5, Math.PI / 2]}>
          <cylinderGeometry args={[0.124, 0.124, 0.5, 12]} />
          <meshStandardMaterial color="#8b8578" roughness={0.97} />
        </mesh>
        <mesh position={[0.42, 0.16, 0.62]} rotation={[0, 0.5, Math.PI / 2]} material={mat("fishnet", 1.6, 1.6)} castShadow>
          <cylinderGeometry args={[0.15, 0.15, 0.55, 10]} />
        </mesh>
        {/* 靠在网堆上的大木轮 */}
        <group position={[0.34, 0.46, 0.38]} rotation={[0.18, 1.32, 0.06]}>
          <ShedWheel r={0.45} tone="#5f614d" />
        </group>
      </group>

      {/* 竹筐倒扣在迎门墙脚 */}
      <group position={[-1.12, 0.22, 5.16]} rotation={[0.55, 0.3, 1.15]}>
        <mesh material={mat("straw", 0.8, 0.8)} castShadow>
          <cylinderGeometry args={[0.24, 0.2, 0.34, 12, 1, true]} />
        </mesh>
        <mesh position={[0, -0.17, 0]} material={mat("straw", 0.5, 0.5)}>
          <cylinderGeometry args={[0.2, 0.2, 0.02, 12]} />
        </mesh>
        <mesh position={[0, 0.17, 0]} rotation={[Math.PI / 2, 0, 0]}>
          <torusGeometry args={[0.24, 0.012, 5, 14]} />
          <meshStandardMaterial color="#8f7a4c" roughness={0.95} />
        </mesh>
      </group>

      {/* 草捆 + 麻绳 */}
      <group position={[-1.02, 0.13, 6.4]} rotation={[0, 0.4, 0]}>
        {[
          [0, 0, 0.07],
          [0.02, 0.1, -0.06],
          [-0.02, -0.09, 0.06],
        ].map(([x, z, r], i) => (
          <mesh key={i} position={[x, 0, z]} rotation={[0, 0, Math.PI / 2]} material={mat("straw", 1.2, 0.4)} castShadow>
            <cylinderGeometry args={[r, r, 0.5, 8]} />
          </mesh>
        ))}
        {[-0.16, 0.16].map((x) => (
          <mesh key={x} position={[x, 0, 0]} rotation={[0, 0, Math.PI / 2]}>
            <torusGeometry args={[0.15, 0.008, 4, 14]} />
            <meshStandardMaterial color="#6d5b3c" roughness={1} />
          </mesh>
        ))}
      </group>

      {/* 梧桐干上挂一块红布 */}
      <mesh position={[-0.5, 1.5, 5.98]} rotation={[0, Math.PI / 2, 0.1]}>
        <planeGeometry args={[0.24, 0.46, 3, 4]} />
        <meshStandardMaterial color="#8d2b24" roughness={0.96} side={THREE.DoubleSide} />
      </mesh>

      {/* 地上塑料布：蓝、灰两小片揉皱的旧膜，狗脚下垫一片褪色粉塑料布 */}
      <group position={[0.5, 0.02, 8.42]}>
        {([
          [0, 0, 0.5, 0.62, 0.46, "#3a5865"],
          [0.18, 0.08, -0.7, 0.4, 0.3, "#2f4a55"],
        ] as [number, number, number, number, number, string][]).map(([dx, dz, rz, w, d, c], i) => (
          <mesh key={i} position={[dx, i * 0.004, dz]} rotation={[-Math.PI / 2, 0, rz]}>
            <planeGeometry args={[w, d]} />
            <meshStandardMaterial color={c} roughness={0.52} metalness={0.05} side={THREE.DoubleSide} />
          </mesh>
        ))}
      </group>
      <mesh position={[-0.55, 0.018, 8.5]} rotation={[-Math.PI / 2, 0, -0.35]}>
        <planeGeometry args={[0.5, 0.38]} />
        <meshStandardMaterial color="#5c6054" roughness={0.55} metalness={0.04} side={THREE.DoubleSide} />
      </mesh>
      {/* 狗脚下垫一片褪色粉塑料布（两层错开，揉皱感） */}
      <mesh position={[1.5, 0.012, 7.3]} rotation={[-Math.PI / 2, 0, 0.3]}>
        <planeGeometry args={[0.6, 0.4]} />
        <meshStandardMaterial color="#a97c7e" roughness={0.66} metalness={0.03} side={THREE.DoubleSide} />
      </mesh>
      <mesh position={[1.6, 0.016, 7.26]} rotation={[-Math.PI / 2, 0, -0.24]}>
        <planeGeometry args={[0.4, 0.3]} />
        <meshStandardMaterial color="#b58b8c" roughness={0.6} metalness={0.03} side={THREE.DoubleSide} />
      </mesh>

      {/* 散落秸秆 */}
      {strawBits.map(([x, z, rot, len], i) => (
        <mesh key={i} position={[x, 0.03, z]} rotation={[0, rot, Math.PI / 2]} material={mat("straw", 0.4, 0.2)}>
          <cylinderGeometry args={[0.006, 0.006, len, 4]} />
        </mesh>
      ))}
      {bricks.map(([x, z, rot, tilt], i) => (
        <mesh key={`b${i}`} position={[x, 0.045, z]} rotation={[tilt, rot, 0]} material={mat("brickRed", 0.2, 0.1)} castShadow receiveShadow>
          <boxGeometry args={[0.24, 0.09, 0.12]} />
        </mesh>
      ))}
      {/* 靠南墙的旧木轮 */}
      <group position={[-0.42, 0.44, 8.5]} rotation={[0.1, 0.06, 0.04]}>
        <ShedWheel r={0.4} tone="#6d6a54" />
      </group>
    </group>
  );
}

// 浴室（砖混平顶）、走道、茅房（女西 / 男东）
function EastRow() {
  const wall = 0.18;
  // 东端插进院墙 4cm（院墙外皮与正房东山墙齐平后，防共面闪面）
  const bx2 = BATH.x2 - 0.04;
  const tx2 = TOILET.x2 - 0.04;
  const doorW = BATH.doorZ2 - BATH.doorZ1;
  const bathDoorCenter = (BATH.doorZ1 + BATH.doorZ2) / 2;

  return (
    <group>
      {/* 浴室 */}
      <Solid x1={BATH.x1} x2={BATH.x1 + wall} y1={0} y2={BATH.roofHeight} z1={BATH.z1} z2={BATH.doorZ1} m="concrete" />
      <Solid x1={BATH.x1} x2={BATH.x1 + wall} y1={1.95} y2={BATH.roofHeight} z1={BATH.doorZ1} z2={BATH.doorZ2} m="concrete" />
      <Solid x1={BATH.x1} x2={BATH.x1 + wall} y1={0} y2={BATH.roofHeight} z1={BATH.doorZ2} z2={BATH.z2} m="concrete" />
      <Solid x1={BATH.x1} x2={bx2} y1={0} y2={BATH.roofHeight} z1={BATH.z1} z2={BATH.z1 + wall} m="concrete" />
      <Solid x1={BATH.x1} x2={bx2} y1={0} y2={BATH.roofHeight} z1={BATH.z2 - wall} z2={BATH.z2} m="concrete" />
      <Solid x1={BATH.x1} x2={bx2} y1={BATH.roofHeight} y2={BATH.roofHeight + 0.12} z1={BATH.z1} z2={BATH.z2} m="concrete" />
      {[
        [BATH.x1, bx2, BATH.z1, BATH.z1 + 0.06],
        [BATH.x1, bx2, BATH.z2 - 0.06, BATH.z2],
        [BATH.x1, BATH.x1 + 0.06, BATH.z1, BATH.z2],
      ].map(([a, b, c, d], i) => (
        <Solid key={i} x1={a} x2={b} y1={BATH.roofHeight + 0.12} y2={BATH.roofHeight + 0.32} z1={c} z2={d} m="concrete" />
      ))}
      <WingDoor position={[BATH.x1, 0, bathDoorCenter]} rotY={-Math.PI / 2} width={doorW - 0.05} height={1.95} />
      <mesh position={[(BATH.x1 + BATH.x2) / 2, 0.85, (BATH.z1 + BATH.z2) / 2]}>
        <boxGeometry args={[BATH.x2 - BATH.x1 - 0.4, 1.6, BATH.z2 - BATH.z1 - 0.4]} />
        <meshStandardMaterial color="#11100e" roughness={1} />
      </mesh>

      {/* 走道（无顶，砖铺） */}
      <mesh
        position={[(PASSAGE.x1 + PASSAGE.x2) / 2, 0.03, (PASSAGE.z1 + PASSAGE.z2) / 2]}
        receiveShadow
        material={mat("pathBrick", 1.8, 0.45)}
      >
        <boxGeometry args={[PASSAGE.x2 - PASSAGE.x1, 0.05, PASSAGE.z2 - PASSAGE.z1]} />
      </mesh>

      {/* 茅房 */}
      <Solid x1={TOILET.x1} x2={TOILET.doorCenters[0] - TOILET.doorWidth / 2} y1={0} y2={TOILET.roofHeight} z1={TOILET.z1} z2={TOILET.z1 + wall} m="concrete" />
      <Solid
        x1={TOILET.doorCenters[0] - TOILET.doorWidth / 2}
        x2={TOILET.doorCenters[0] + TOILET.doorWidth / 2}
        y1={TOILET.doorHeight}
        y2={TOILET.roofHeight}
        z1={TOILET.z1}
        z2={TOILET.z1 + wall}
        m="concrete"
      />
      <Solid
        x1={TOILET.doorCenters[0] + TOILET.doorWidth / 2}
        x2={TOILET.doorCenters[1] - TOILET.doorWidth / 2}
        y1={0}
        y2={TOILET.roofHeight}
        z1={TOILET.z1}
        z2={TOILET.z1 + wall}
        m="concrete"
      />
      <Solid
        x1={TOILET.doorCenters[1] - TOILET.doorWidth / 2}
        x2={TOILET.doorCenters[1] + TOILET.doorWidth / 2}
        y1={TOILET.doorHeight}
        y2={TOILET.roofHeight}
        z1={TOILET.z1}
        z2={TOILET.z1 + wall}
        m="concrete"
      />
      <Solid x1={TOILET.doorCenters[1] + TOILET.doorWidth / 2} x2={tx2} y1={0} y2={TOILET.roofHeight} z1={TOILET.z1} z2={TOILET.z1 + wall} m="concrete" />
      <Solid x1={TOILET.x1} x2={TOILET.x1 + wall} y1={0} y2={TOILET.roofHeight} z1={TOILET.z1} z2={TOILET.z2} m="concrete" />
      <Solid x1={TOILET.splitX - 0.08} x2={TOILET.splitX + 0.08} y1={0} y2={TOILET.roofHeight - 0.1} z1={TOILET.z1 + wall} z2={TOILET.z2} m="concrete" />
      <Solid x1={TOILET.x1} x2={tx2} y1={TOILET.roofHeight} y2={TOILET.roofHeight + 0.1} z1={TOILET.z1} z2={TOILET.z2} m="concrete" />
      {[
        [TOILET.x1, tx2, TOILET.z1, TOILET.z1 + 0.06],
        [TOILET.x1, TOILET.x1 + 0.06, TOILET.z1, TOILET.z2],
      ].map(([a, b, c, d], i) => (
        <Solid key={i} x1={a} x2={b} y1={TOILET.roofHeight + 0.1} y2={TOILET.roofHeight + 0.28} z1={c} z2={d} m="concrete" />
      ))}
      {TOILET.doorCenters.map((cx) => (
        <WingDoor key={cx} position={[cx, 0, TOILET.z1]} rotY={Math.PI} width={TOILET.doorWidth - 0.04} height={TOILET.doorHeight} />
      ))}
      <mesh position={[(TOILET.x1 + TOILET.x2) / 2, 0.7, (TOILET.z1 + TOILET.z2) / 2]}>
        <boxGeometry args={[TOILET.x2 - TOILET.x1 - 0.4, 1.4, TOILET.z2 - TOILET.z1 - 0.4]} />
        <meshStandardMaterial color="#0d0b09" roughness={1} />
      </mesh>

      {/* 东侧小夹道地面 */}
      <mesh
        position={[(SOUTH_HOUSE.x2 + PASSAGE.x1) / 2, 0.02, (SOUTH_HOUSE.z1 + TOILET.z2) / 2]}
        receiveShadow
        material={mat("yardGround", 1.6, 2.2)}
      >
        <boxGeometry args={[PASSAGE.x1 - SOUTH_HOUSE.x2, 0.03, TOILET.z2 - SOUTH_HOUSE.z1]} />
      </mesh>
    </group>
  );
}

export default function Wings({ glow }: { glow: number }) {
  return (
    <group>
      <WestWing glow={glow} />
      <EastWing glow={glow} />
      <SouthHouse />
      <SouthShed />
      <EastRow />
    </group>
  );
}
