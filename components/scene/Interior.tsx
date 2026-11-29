"use client";

import {
  HOUSE,
  HOUSE_BACK_Z,
  HOUSE_FRONT_Z,
  HOUSE_WIDTH,
  FRONT_WINDOW_SHIFT,
  INTERIOR_DOOR,
  BACK_WINDOW_XS,
  ROOM,
  WEST_ROOM_FURNITURE as F,
  EAST_ROOM_FURNITURE as E,
  MIDDLE_ROOM_FURNITURE as M,
} from "@/lib/dimensions";
import { mat } from "@/lib/materials";
import { useMemo, useRef } from "react";
import { useFrame } from "@react-three/fiber";
import * as THREE from "three";
import { RoundedBoxGeometry } from "three/examples/jsm/geometries/RoundedBoxGeometry.js";

// 室内净空：砖墙内皮
const IN_X = HOUSE_WIDTH / 2 - HOUSE.wallThickness; // 8.70
const IN_Z0 = HOUSE_BACK_Z + HOUSE.wallThickness; // -9.70
const IN_Z1 = HOUSE_FRONT_Z - HOUSE.wallThickness; // -5.30
const FLOOR = ROOM.floor; // 0.28
const CEIL = ROOM.ceiling; // 2.95
const SKIN = ROOM.skin;

// 白灰皮贴在毛石墙基外皮里侧（石基比砖面凸出，皮不能压进砖里）
const GABLE_X = IN_X - ROOM.stoneBulge - SKIN / 2;
const BACK_Z = IN_Z0 + ROOM.stoneBulge + SKIN / 2;
const FRONT_Z = IN_Z1 - ROOM.frontBulge - SKIN / 2;

const PART_HALF = 0.12;
const PART_X = HOUSE.interiorWalls;
const I_DOOR_Z1 = INTERIOR_DOOR.z1; // -7.00
const I_DOOR_Z2 = INTERIOR_DOOR.z2; // -6.10
const I_DOOR_HEAD = HOUSE.platformHeight + 2.05; // 2.30
// 里间屋（中间一间）墙皮做旧的分界：落在两侧隔墙内皮处，只染中间一间
const MID_A = PART_X[0] + PART_HALF + SKIN / 2; // -1.65
const MID_B = PART_X[1] - PART_HALF - SKIN / 2; // 1.65
const bayCenters = Array.from(
  { length: HOUSE.bays },
  (_, i) => -HOUSE_WIDTH / 2 + HOUSE.bayWidth / 2 + i * HOUSE.bayWidth
);

type Opening = { c: number; w: number; y1: number; y2: number };
type Span = [number, number, number, number];
type Rect = { x1: number; z1: number; x2: number; z2: number };

// 一道墙上扣掉门窗洞后剩下的白灰皮分段
function wallSpans(a0: number, a1: number, openings: Opening[]): Span[] {
  const out: Span[] = [];
  let cur = a0;
  for (const o of [...openings].sort((p, q) => p.c - q.c)) {
    const s = o.c - o.w / 2;
    const e = o.c + o.w / 2;
    if (s > cur) out.push([cur, s, FLOOR, CEIL]);
    if (o.y1 > FLOOR) out.push([s, e, FLOOR, o.y1]);
    if (o.y2 < CEIL) out.push([s, e, o.y2, CEIL]);
    cur = Math.max(cur, e);
  }
  if (cur < a1) out.push([cur, a1, FLOOR, CEIL]);
  return out;
}

const frontSpans = wallSpans(
  -IN_X,
  IN_X,
  bayCenters.map((c, i) => {
    const door = HOUSE.doorBays.includes(i);
    const oc = c + (FRONT_WINDOW_SHIFT[i] ?? 0);
    return door
      ? { c, w: HOUSE.door.width, y1: FLOOR, y2: HOUSE.platformHeight + HOUSE.door.height }
      : { c: oc, w: HOUSE.window.width, y1: HOUSE.window.sill, y2: HOUSE.window.sill + HOUSE.window.height };
  })
);

const backSpans = wallSpans(
  -IN_X,
  IN_X,
  BACK_WINDOW_XS.map((c) => ({
    c,
    w: HOUSE.backWindow.width,
    y1: HOUSE.backWindow.sill,
    y2: HOUSE.backWindow.sill + HOUSE.backWindow.height,
  }))
);

type SkinMat = "plaster" | "plasterAged";

function skinMesh(
  key: string,
  x1: number,
  x2: number,
  y1: number,
  y2: number,
  z: number,
  mk: SkinMat = "plaster"
) {
  return (
    <mesh
      key={key}
      position={[(x1 + x2) / 2, (y1 + y2) / 2, z]}
      material={mat(mk, (x2 - x1) / 2, (y2 - y1) / 2)}
      receiveShadow
    >
      <boxGeometry args={[x2 - x1, y2 - y1, SKIN]} />
    </mesh>
  );
}

// 前后墙白灰分段跨过隔墙线：按里间屋范围切成 旧墙皮/新白灰 若干块
function skinRow(key: string, spans: Span[], z: number) {
  const out: ReturnType<typeof skinMesh>[] = [];
  spans.forEach(([x1, x2, y1, y2], i) => {
    if (x2 <= MID_A || x1 >= MID_B) {
      out.push(skinMesh(`${key}${i}`, x1, x2, y1, y2, z));
      return;
    }
    if (x1 < MID_A) out.push(skinMesh(`${key}${i}a`, x1, MID_A, y1, y2, z));
    out.push(skinMesh(`${key}${i}m`, Math.max(x1, MID_A), Math.min(x2, MID_B), y1, y2, z, "plasterAged"));
    if (x2 > MID_B) out.push(skinMesh(`${key}${i}b`, MID_B, x2, y1, y2, z));
  });
  return out;
}

// 墙皮与吊顶：正房三间通刷白灰，砖墙内皮、毛石墙基一起盖住；吊顶平在 2.95 m
function WallFinish() {
  return (
    <group>
      {skinRow("f", frontSpans, FRONT_Z)}
      {skinRow("b", backSpans, BACK_Z)}
      {[-1, 1].map((s) => (
        <mesh
          key={`g${s}`}
          position={[s * GABLE_X, (FLOOR + CEIL) / 2, (IN_Z0 + IN_Z1) / 2]}
          material={mat("plaster", (IN_Z1 - IN_Z0) / 2, (CEIL - FLOOR) / 2)}
          receiveShadow
        >
          <boxGeometry args={[SKIN, CEIL - FLOOR, IN_Z1 - IN_Z0]} />
        </mesh>
      ))}
      {PART_X.map((x) =>
        [-1, 1].map((s) => {
          const px = x + s * (PART_HALF + SKIN / 2);
          // 隔墙朝里间屋的一面做旧，朝外侧堂屋仍刷白灰
          const mk: SkinMat = (x < 0 ? s === 1 : s === -1) ? "plasterAged" : "plaster";
          return (
            <group key={`p${x}-${s}`}>
              <mesh
                position={[px, (FLOOR + CEIL) / 2, (IN_Z0 + I_DOOR_Z1) / 2]}
                material={mat(mk, (I_DOOR_Z1 - IN_Z0) / 2, (CEIL - FLOOR) / 2)}
                receiveShadow
              >
                <boxGeometry args={[SKIN, CEIL - FLOOR, I_DOOR_Z1 - IN_Z0]} />
              </mesh>
              <mesh
                position={[px, (I_DOOR_HEAD + CEIL) / 2, (I_DOOR_Z1 + I_DOOR_Z2) / 2]}
                material={mat(mk, 0.45, (CEIL - I_DOOR_HEAD) / 2)}
                receiveShadow
              >
                <boxGeometry args={[SKIN, CEIL - I_DOOR_HEAD, I_DOOR_Z2 - I_DOOR_Z1]} />
              </mesh>
              <mesh
                position={[px, (FLOOR + CEIL) / 2, (I_DOOR_Z2 + IN_Z1) / 2]}
                material={mat(mk, (IN_Z1 - I_DOOR_Z2) / 2, (CEIL - FLOOR) / 2)}
                receiveShadow
              >
                <boxGeometry args={[SKIN, CEIL - FLOOR, IN_Z1 - I_DOOR_Z2]} />
              </mesh>
            </group>
          );
        })
      )}
      {/* 里间屋东南角：水缸处原来放炉子，墙面烧得发黑（11-28 批注）。南墙贴片避开窗洞，
          东隔墙只贴到门洞边，两片在墙角叠出更浓的烟灰 */}
      <mesh position={[1.19, 1.26, FRONT_Z - SKIN / 2 - 0.004]} rotation={[0, Math.PI, 0]} material={mat("sootHeavy", 1, 1)}>
        <planeGeometry args={[0.88, 1.96]} />
      </mesh>
      <mesh position={[PART_X[1] - PART_HALF - SKIN - 0.004, 1.12, -5.75]} rotation={[0, -Math.PI / 2, 0]} material={mat("sootHeavy", 0.72, 0.9)}>
        <planeGeometry args={[0.72, 1.8]} />
      </mesh>
      {/* 白吊顶：板底 2.95 m，压在后窗洞顶同高；边缘埋进四周墙皮 */}
      <mesh position={[0, CEIL + 0.015, (IN_Z0 + IN_Z1) / 2]} material={mat("plaster", 8.6, 2.2)} receiveShadow>
        <boxGeometry args={[IN_X * 2 - 0.1, 0.03, IN_Z1 - IN_Z0 - 0.1]} />
      </mesh>
    </group>
  );
}

const LINEN = "#d8d1c1";

// —— 西堂屋顶面（据 11-28 实拍批注「优化一下，西堂屋的屋顶」「房屋中间上方有个风扇」「灯在八仙桌上」）——
// 白吊顶是拼装板面：留两道拼缝 + 一圈白色线脚（cornice）；中间挂三叶吊扇，
// 八仙桌上方吊一根日光灯管。吊扇、灯管都按实拍位置放，不再用中间的灯泡吊灯
const W_X1 = -GABLE_X + SKIN / 2; // -8.61
const W_X2 = PART_X[0] - PART_HALF - SKIN; // -1.95
const W_Z1 = BACK_Z + SKIN / 2; // -9.61
const W_Z2 = FRONT_Z + SKIN / 2; // -5.325

const SEAM_MAT = new THREE.MeshStandardMaterial({ color: "#c6bfae", roughness: 1, transparent: true, opacity: 0.26 });
const TRIM_MAT = new THREE.MeshStandardMaterial({ color: "#f0ece0", roughness: 0.78 });

function WestCeiling() {
  const cx = (W_X1 + W_X2) / 2;
  const cz = (W_Z1 + W_Z2) / 2;
  const xs = [-7.48, -6.36, -5.24, -4.12, -3.0];
  const zs = [-8.55, -7.5, -6.45];
  const trim = (x1: number, z1: number, x2: number, z2: number, key: string) => (
    <group key={key}>
      <mesh position={[(x1 + x2) / 2, CEIL - 0.045, (z1 + z2) / 2]} material={TRIM_MAT} receiveShadow>
        <boxGeometry args={[Math.max(x2 - x1, 0.02), 0.09, Math.max(z2 - z1, 0.02)]} />
      </mesh>
      <mesh position={[(x1 + x2) / 2 + 0, CEIL - 0.011, (z1 + z2) / 2]} material={TRIM_MAT}>
        <boxGeometry args={[Math.max(x2 - x1, 0.016), 0.022, Math.max(z2 - z1, 0.016)]} />
      </mesh>
    </group>
  );
  return (
    <group>
      {/* 拼缝：细窄凹线，压在白吊顶底下 */}
      {xs.map((x) => (
        <mesh key={`sx${x}`} position={[x, CEIL - 0.006, cz]} material={SEAM_MAT}>
          <boxGeometry args={[0.011, 0.004, W_Z2 - W_Z1]} />
        </mesh>
      ))}
      {zs.map((z) => (
        <mesh key={`sz${z}`} position={[cx, CEIL - 0.006, z]} material={SEAM_MAT}>
          <boxGeometry args={[W_X2 - W_X1, 0.004, 0.01]} />
        </mesh>
      ))}
      {/* 四周线脚：主带 + 上口细压条，贴墙一圈 */}
      {trim(W_X1, W_Z1 - 0.045, W_X1 + 0.045, W_Z2 + 0.045, "tw")}
      {trim(W_X2 - 0.045, W_Z1 - 0.045, W_X2, W_Z2 + 0.045, "te")}
      {trim(W_X1 - 0.045, W_Z1 - 0.045, W_X2 + 0.045, W_Z1, "tn")}
      {trim(W_X1 - 0.045, W_Z2, W_X2 + 0.045, W_Z2 + 0.045, "ts")}
    </group>
  );
}

function CeilingFan() {
  const cx = (W_X1 + W_X2) / 2;
  const cz = (W_Z1 + W_Z2) / 2;
  const hubY = CEIL - 0.4;
  const blades = useRef<THREE.Group>(null);
  const bladeGeo = useMemo(() => {
    const s = new THREE.Shape();
    s.moveTo(0.07, -0.075);
    s.quadraticCurveTo(0.4, -0.092, 0.7, -0.066);
    s.quadraticCurveTo(0.735, -0.004, 0.7, 0.06);
    s.quadraticCurveTo(0.4, 0.088, 0.07, 0.076);
    s.quadraticCurveTo(0.038, 0.002, 0.07, -0.075);
    return new THREE.ExtrudeGeometry(s, {
      depth: 0.012,
      bevelEnabled: true,
      bevelThickness: 0.003,
      bevelSize: 0.004,
      bevelSegments: 2,
      curveSegments: 10,
    });
  }, []);
  useFrame((_, dt) => {
    if (blades.current) blades.current.rotation.y += dt * 1.5;
  });
  return (
    <group position={[cx, 0, cz]}>
      {/* 吊杆 + 罩 */}
      <mesh position={[0, CEIL - 0.02, 0]} material={mat("whiteLacquer", 0.05, 0.02)}>
        <cylinderGeometry args={[0.045, 0.055, 0.04, 14]} />
      </mesh>
      <mesh position={[0, (CEIL + hubY + 0.09) / 2, 0]} material={mat("metal", 0.02, 0.12)}>
        <cylinderGeometry args={[0.014, 0.014, CEIL - hubY - 0.09, 8]} />
      </mesh>
      {/* 电机壳：上壳 + 下口，奶白塑料发黄 */}
      <mesh position={[0, hubY + 0.055, 0]} material={mat("fanPlastic", 0.12, 0.05)} castShadow>
        <cylinderGeometry args={[0.095, 0.105, 0.1, 18]} />
      </mesh>
      <mesh position={[0, hubY - 0.01, 0]} material={mat("fanPlastic", 0.11, 0.03)} castShadow>
        <cylinderGeometry args={[0.105, 0.072, 0.045, 18]} />
      </mesh>
      {/* 三片微翘的米黄扇叶 */}
      <group position={[0, hubY + 0.01, 0]} ref={blades}>
        {[0, 1, 2].map((i) => (
          <group key={i} rotation={[0, (i * Math.PI * 2) / 3, 0]}>
            <mesh geometry={bladeGeo} rotation={[-Math.PI / 2 + 0.1, 0, 0]} material={mat("fanPlastic", 0.35, 0.09)} castShadow />
          </group>
        ))}
      </group>
      {/* 底部灯罩：磨砂玻璃平镜，白天不亮 */}
      <mesh position={[0, hubY - 0.068, 0]}>
        <cylinderGeometry args={[0.07, 0.072, 0.02, 18]} />
        <meshStandardMaterial color="#efece2" roughness={0.42} />
      </mesh>
      <mesh position={[0, hubY - 0.078, 0]} scale={[1, 0.3, 1]} material={mat("glassClear")}>
        <sphereGeometry args={[0.066, 16, 10]} />
      </mesh>
    </group>
  );
}

function TubeLamp({ glow }: { glow: number }) {
  // 八仙桌正上方（桌心 x −3.25），沿东西向吊一根 1.2 m 日光灯管
  const x = -3.25;
  const z = -9.08;
  const y = CEIL - 0.13;
  return (
    <group position={[x, 0, z]}>
      {[-0.52, 0.52].map((dx) => (
        <mesh key={dx} position={[dx, CEIL - 0.05, 0]} material={mat("metal", 0.01, 0.03)}>
          <cylinderGeometry args={[0.005, 0.005, 0.1, 6]} />
        </mesh>
      ))}
      {/* 白塑料灯架 + 两头的灯脚 */}
      <mesh position={[0, y + 0.035, 0]} material={mat("whiteLacquer", 0.6, 0.03)} castShadow>
        <boxGeometry args={[1.24, 0.05, 0.085]} />
      </mesh>
      {[-0.58, 0.58].map((dx) => (
        <mesh key={`cap${dx}`} position={[dx, y + 0.005, 0]} material={mat("whiteLacquer", 0.03, 0.03)}>
          <boxGeometry args={[0.06, 0.06, 0.09]} />
        </mesh>
      ))}
      <mesh position={[0, y - 0.015, 0.028]} rotation={[0, 0, Math.PI / 2]} material={mat("metal", 0.04, 0.04)}>
        <cylinderGeometry args={[0.017, 0.017, 0.055, 8]} />
      </mesh>
      {/* 灯管：白炽偏冷，晨昏才亮 */}
      <mesh position={[0, y - 0.008, 0]} rotation={[0, 0, Math.PI / 2]}>
        <cylinderGeometry args={[0.016, 0.016, 1.14, 10]} />
        <meshStandardMaterial
          color="#f2f5f2"
          emissive="#dfeaf4"
          emissiveIntensity={0.15 + glow * 2.4}
          roughness={0.35}
        />
      </mesh>
      {glow > 0 && <pointLight position={[0, y - 0.09, 0]} color="#e6eefc" intensity={glow * 2.2} distance={6} decay={2} />}
    </group>
  );
}

// 堂屋地面：0.5 m 方地板砖（据 11-28 实拍批注「地面材质：地板砖和地面颜色」）；
// 西、东两间堂屋同款玫瑰粉砖（东堂屋据同日「东堂屋」实拍），
// 砖面压在砖地坪上 2 mm，四周插进墙皮/砖墙底下；门洞下也铺过去
const TILE = { x1: -8.67, z1: -9.67, x2: -1.93, z2: -5.33 };
const TILE_E = { x1: 1.95, z1: -9.61, x2: 8.61, z2: -5.33 };

function TileFloor() {
  return (
    <group>
      {[TILE, TILE_E].map((t) => {
        const w = t.x2 - t.x1;
        const d = t.z2 - t.z1;
        return (
          <mesh
            key={`t${t.x1}`}
            rotation={[-Math.PI / 2, 0, 0]}
            position={[(t.x1 + t.x2) / 2, FLOOR + 0.002, (t.z1 + t.z2) / 2]}
            material={mat("floorTile", w / 2, d / 2)}
            receiveShadow
          >
            <planeGeometry args={[w, d]} />
          </mesh>
        );
      })}
      {PART_X.map((x) => (
        <mesh
          key={`th${x}`}
          rotation={[-Math.PI / 2, 0, 0]}
          position={[x, FLOOR + 0.002, (I_DOOR_Z1 + I_DOOR_Z2) / 2]}
          material={mat("floorTile", 0.14, (I_DOOR_Z2 - I_DOOR_Z1) / 2)}
          receiveShadow
        >
          <planeGeometry args={[0.28, I_DOOR_Z2 - I_DOOR_Z1]} />
        </mesh>
      ))}
    </group>
  );
}

// 西堂屋大衣橱（据 11-28 实拍正面照）：橙红松木三开门——
// 两侧木框门内衬绿底粉花布、中间一整面穿衣镜，绿色塑料长拉手，
// 顶上堆着红塑料袋、枣红坐垫和几摞书，北侧门上挂一个红挂件
function Wardrobe() {
  const r = F.wardrobe;
  const w = r.x2 - r.x1; // 进深 0.60
  const d = r.z2 - r.z1; // 沿 z 面宽 1.95
  const cx = (r.x1 + r.x2) / 2;
  const cz = (r.z1 + r.z2) / 2;
  const H = 2.04;
  const fx = r.x2 + 0.004; // 正面朝东（屋里）
  // 沿 z 分段：端立梃 / 花布门 / 中立梃 / 穿衣镜 / 中立梃 / 花布门 / 端立梃
  const segs = [0.06, 0.62, 0.04, 0.51, 0.04, 0.62, 0.06];
  const kinds = ["stile", "door", "stile", "mirror", "stile", "door", "stile"];
  let zc = r.z1;
  const parts = segs.map((len, i) => {
    const p = { kind: kinds[i], len, c: zc + len / 2, inner: i === 1 ? 1 : -1 };
    zc += len;
    return p;
  });
  const doorH = 1.84;
  const doorY = 0.13 + doorH / 2;
  return (
    <group>
      {/* 柜体、顶板、底枨 */}
      <mesh position={[cx, H / 2, cz]} material={mat("pineWood", w / 2, H / 2)} castShadow receiveShadow>
        <boxGeometry args={[w, H, d]} />
      </mesh>
      <mesh position={[cx + 0.012, H + 0.025, cz]} material={mat("pineWood", w / 2, d / 2)} castShadow>
        <boxGeometry args={[w + 0.05, 0.05, d + 0.05]} />
      </mesh>
      <mesh position={[fx, 0.06, cz]} material={mat("pineWood", 0.02, d / 2)} castShadow>
        <boxGeometry args={[0.045, 0.12, d + 0.02]} />
      </mesh>
      {parts.map((p) =>
        p.kind === "stile" ? (
          <mesh key={p.c} position={[fx, doorY, p.c]} material={mat("pineWood", 0.02, doorH / 2)} castShadow>
            <boxGeometry args={[0.035, doorH + 0.12, p.len]} />
          </mesh>
        ) : p.kind === "door" ? (
          <group key={p.c}>
            <mesh position={[fx, doorY, p.c]} material={mat("pineWood", 0.02, doorH / 2)} castShadow>
              <boxGeometry args={[0.03, doorH, p.len]} />
            </mesh>
            {/* 门内花布面板（玻璃后衬布） */}
            <mesh position={[fx + 0.017, doorY, p.c]} material={mat("greenFloral", 0.75, 1)} castShadow>
              <boxGeometry args={[0.008, doorH - 0.3, p.len - 0.15]} />
            </mesh>
            {/* 绿色塑料长拉手，靠镜子一侧 */}
            <group position={[fx + 0.022, 1.03, p.c + p.inner * (p.len / 2 - 0.062)]}>
              <mesh castShadow>
                <boxGeometry args={[0.02, 0.22, 0.028]} />
                <meshStandardMaterial color="#3f7a3c" roughness={0.35} metalness={0.15} />
              </mesh>
              {[-1, 1].map((s) => (
                <mesh key={s} position={[0, s * 0.085, 0]}>
                  <boxGeometry args={[0.022, 0.024, 0.036]} />
                  <meshStandardMaterial color="#356632" roughness={0.4} metalness={0.15} />
                </mesh>
              ))}
            </group>
          </group>
        ) : (
          <group key={p.c}>
            <mesh position={[fx, doorY, p.c]} material={mat("pineWood", 0.02, doorH / 2)} castShadow>
              <boxGeometry args={[0.03, doorH, p.len + 0.04]} />
            </mesh>
            <mesh position={[fx + 0.015, doorY, p.c]} material={mat("mirrorGlass", 1, 1)}>
              <boxGeometry args={[0.006, doorH - 0.12, p.len - 0.1]} />
            </mesh>
            {/* 镜框上下压条 */}
            {[-1, 1].map((s) => (
              <mesh key={s} position={[fx + 0.02, doorY + s * (doorH / 2 - 0.05), p.c]} material={mat("pineWood", 0.02, 0.02)} castShadow>
                <boxGeometry args={[0.025, 0.06, p.len + 0.02]} />
              </mesh>
            ))}
          </group>
        )
      )}
      {/* 北侧门上的红挂件：红圈 + 双穗 */}
      <group position={[fx + 0.03, 1.62, r.z1 + 1.42]}>
        <mesh rotation={[0, 0, Math.PI / 2]} material={mat("redMat", 0.03, 0.03)} castShadow>
          <torusGeometry args={[0.032, 0.008, 6, 16]} />
        </mesh>
        <mesh position={[0, -0.085, 0.012]} material={mat("redMat", 0.01, 0.05)} castShadow>
          <cylinderGeometry args={[0.007, 0.009, 0.1, 6]} />
        </mesh>
        <mesh position={[0.028, -0.075, 0.012]} rotation={[0, 0, -0.18]} material={mat("redMat", 0.01, 0.045)} castShadow>
          <cylinderGeometry args={[0.006, 0.008, 0.09, 6]} />
        </mesh>
      </group>
      {/* 柜顶：红塑料袋、枣红坐垫、书 */}
      <mesh position={[cx + 0.02, 2.125, r.z1 + 0.5]} scale={[0.13, 0.075, 0.1]} material={mat("redMat", 0.1, 0.1)} castShadow>
        <sphereGeometry args={[1, 12, 10]} />
      </mesh>
      <mesh position={[cx + 0.03, 2.12, r.z1 + 0.78]} rotation={[0, 0.4, 0]} scale={[0.11, 0.09, 0.09]} material={mat("redMat", 0.1, 0.1)} castShadow>
        <sphereGeometry args={[1, 12, 10]} />
      </mesh>
      <mesh position={[cx - 0.01, 2.135, r.z1 + 1.14]} material={mat("redMat", 0.16, 0.17)} castShadow>
        <boxGeometry args={[0.36, 0.07, 0.34]} />
      </mesh>
      {[
        { y: 2.115, c: "#6d6a5c" },
        { y: 2.143, c: "#7a5040" },
        { y: 2.169, c: "#4f5d66" },
      ].map((b, i) => (
        <mesh key={i} position={[cx + 0.02, b.y, r.z1 + 1.62]} rotation={[0, 0.06 * (i - 1), 0]} castShadow>
          <boxGeometry args={[0.24, 0.028, 0.17]} />
          <meshStandardMaterial color={b.c} roughness={0.92} />
        </mesh>
      ))}
    </group>
  );
}

// 布沙发：本地坐标里靠背在 -z（朝 +z 坐），按 back 旋转到北/西/东墙
// 东堂屋布艺沙发（据 11-28 实拍「东堂屋的沙发效果」）：
// 黑色人造革外框——宽扶手、后背壳、底圈；米白布座箱与坐垫；
// 靠背上散放棕叶印花、细条纹、素色靠枕，旧布洗得发软；三面围合沿用同一 footprint
type SofaPillow = { kind: "leaf" | "stripe" | "plain"; w?: number };

function Sofa({ r, back, pillows }: { r: Rect; back: "n" | "w" | "e"; pillows?: SofaPillow[] }) {
  const rot = back === "n" ? 0 : back === "w" ? Math.PI / 2 : -Math.PI / 2;
  const w = back === "n" ? r.x2 - r.x1 : r.z2 - r.z1;
  const d = back === "n" ? r.z2 - r.z1 : r.x2 - r.x1;
  const cx = (r.x1 + r.x2) / 2;
  const cz = (r.z1 + r.z2) / 2;
  const rbox = (bw: number, bh: number, bd: number, rad = 0.045) => new RoundedBoxGeometry(bw, bh, bd, 4, rad);
  const count = w >= 1.9 ? 3 : w >= 1.2 ? 2 : 1;
  const armW = 0.18;
  const innerW = w - armW * 2;
  const gap = 0.025;
  const cw = (innerW - gap * (count - 1)) / count;
  const cushionX = (i: number) => -innerW / 2 + cw / 2 + i * (cw + gap);
  const specs: SofaPillow[] =
    pillows ??
    Array.from({ length: count }, (_, i) => ({ kind: (i % 2 ? "stripe" : "leaf") as SofaPillow["kind"] }));
  const pwTotal = specs.reduce((a, p) => a + (p.w ?? 0.43), 0);
  const pgap = Math.min(0.05, (innerW - pwTotal) / Math.max(1, specs.length - 1));
  let cursor = -innerW / 2;
  const slots = specs.map((p) => {
    const pw = p.w ?? 0.43;
    const x = cursor + pw / 2;
    cursor += pw + pgap;
    return { ...p, pw, x };
  });
  const pillowMat = (p: SofaPillow, pw: number) =>
    p.kind === "leaf"
      ? mat("sofaLeaf", pw * 2.2, 2)
      : p.kind === "stripe"
        ? mat("sofaStripe", pw * 3, 2.4)
        : mat("ivoryFabric", pw / 2, 0.4);
  return (
    <group position={[cx, 0, cz]} rotation={[0, rot, 0]}>
      {/* 深木小脚 */}
      {[
        [-1, -1],
        [-1, 1],
        [1, -1],
        [1, 1],
      ].map(([sx, sz]) => (
        <mesh key={`${sx}${sz}`} position={[sx * (w / 2 - 0.09), 0.05, sz * (d / 2 - 0.09)]} castShadow>
          <boxGeometry args={[0.07, 0.1, 0.07]} />
          <meshStandardMaterial color="#4a3a2b" roughness={0.75} />
        </mesh>
      ))}
      {/* 浅米灰粗布底圈 */}
      <mesh geometry={rbox(w, 0.15, d, 0.035)} position={[0, 0.175, 0]} material={mat("sofaShell", w / 2, 0.2)} castShadow receiveShadow />
      {/* 米白布座箱 */}
      <mesh geometry={rbox(innerW + 0.02, 0.17, d - 0.12, 0.05)} position={[0, 0.335, 0]} material={mat("ivoryFabric", w / 2, 0.4)} castShadow receiveShadow />
      {/* 坐垫 */}
      {Array.from({ length: count }, (_, i) => (
        <mesh
          key={`seat${i}`}
          geometry={rbox(cw, 0.14, d - 0.26, 0.05)}
          position={[cushionX(i), 0.49, 0.055]}
          material={mat("ivoryFabric", cw / 2, 0.3)}
          castShadow
          receiveShadow
        />
      ))}
      {/* 浅色外壳后背（靠枕后露一圈布框） */}
      <mesh geometry={rbox(w, 0.68, 0.15, 0.05)} position={[0, 0.44, -d / 2 + 0.075]} material={mat("sofaShell", w / 2, 0.4)} castShadow />
      {/* 米白靠背垫 */}
      {Array.from({ length: count }, (_, i) => (
        <mesh
          key={`back${i}`}
          geometry={rbox(cw, 0.3, 0.1, 0.045)}
          position={[cushionX(i), 0.585, -d / 2 + 0.215]}
          material={mat("ivoryFabric", cw / 2, 0.35)}
          castShadow
        />
      ))}
      {/* 散放靠枕：微微后仰、错开角度 */}
      {slots.map((p, i) => (
        <mesh
          key={`pillow${i}`}
          geometry={rbox(p.pw, 0.42, 0.14, 0.06)}
          position={[p.x + (i % 2 ? 0.012 : -0.01), 0.6, -d / 2 + 0.3 - (i % 3) * 0.014]}
          rotation={[-0.26 - (i % 2) * 0.05, 0, (i % 2 ? -1 : 1) * 0.035]}
          material={pillowMat(p, p.pw)}
          castShadow
        />
      ))}
      {/* 浅色粗布宽扶手 */}
      {[-1, 1].map((s) => (
        <mesh
          key={`arm${s}`}
          geometry={rbox(armW, 0.54, d, 0.06)}
          position={[s * (w / 2 - armW / 2), 0.37, 0]}
          material={mat("sofaShell", d / 2, 0.3)}
          castShadow
          receiveShadow
        />
      ))}
    </group>
  );
}

// 西堂屋茶几（据 11-28 实拍「茶几桌布」）：桌面铺一块泛黄米色花布，
// 布边四圈搭下约 0.10 m，露出的木腿仍是老榆木色
// 西堂屋布沙发（11-28 批注「沙发材质，跟右侧沙发一致 沙发是圆角」）：
// 与门洞旁扶手椅同款——蜜色清漆木框 + 淡黄花布人造革；坐垫、靠背和座箱都用
// 圆角盒（RoundedBoxGeometry），木扶手与前脸横档是圆棍，不再是硬邦邦的方盒
function VinylSofa() {
  const r = F.sofa;
  const w = r.x2 - r.x1; // 1.9
  const d = r.z2 - r.z1; // 0.8
  const cx = (r.x1 + r.x2) / 2;
  const cz = (r.z1 + r.z2) / 2;
  const legX = w / 2 - 0.08;
  const legZ = d / 2 - 0.08;
  const armX = w / 2 - 0.07;
  const rbox = (bw: number, bh: number, bd: number, rad = 0.045) => new RoundedBoxGeometry(bw, bh, bd, 4, rad);
  return (
    <group position={[cx, 0, cz]}>
      {/* 木腿 */}
      {[
        [-1, -1],
        [-1, 1],
        [1, -1],
        [1, 1],
      ].map(([sx, sz]) => (
        <mesh key={`${sx}${sz}`} position={[sx * legX, 0.14, sz * legZ]} material={mat("woodPolish", 0.04, 0.14)} castShadow>
          <boxGeometry args={[0.08, 0.28, 0.08]} />
        </mesh>
      ))}
      {/* 花布座箱（包住木框） */}
      <mesh geometry={rbox(w - 0.18, 0.26, d - 0.18, 0.055)} position={[0, 0.35, 0.02]} material={mat("floralVinyl", 1.2, 0.55)} castShadow receiveShadow />
      {/* 两侧木扶手：立拄 + 圆棍扶手 */}
      {[-1, 1].map((s) => (
        <group key={s}>
          <mesh position={[s * armX, 0.42, d / 2 - 0.09]} material={mat("woodPolish", 0.04, 0.27)} castShadow>
            <boxGeometry args={[0.07, 0.56, 0.07]} />
          </mesh>
          <mesh position={[s * armX, 0.7, 0]} rotation={[Math.PI / 2, 0, 0]} material={mat("woodPolish", 0.045, d / 2)} castShadow>
            <capsuleGeometry args={[0.042, d - 0.28, 4, 10]} />
          </mesh>
        </group>
      ))}
      {/* 靠背：木立柱 + 圆顶档 + 花布背板 */}
      {[-1, 1].map((s) => (
        <mesh key={s} position={[s * armX, 0.56, -d / 2 + 0.06]} material={mat("woodPolish", 0.035, 0.42)} castShadow>
          <boxGeometry args={[0.07, 0.86, 0.07]} />
        </mesh>
      ))}
      <mesh position={[0, 0.97, -d / 2 + 0.06]} rotation={[0, 0, Math.PI / 2]} material={mat("woodPolish", 0.045, w / 2)} castShadow>
        <capsuleGeometry args={[0.045, w - 0.2, 4, 10]} />
      </mesh>
      <mesh geometry={rbox(w - 0.26, 0.6, 0.12, 0.05)} position={[0, 0.65, -d / 2 + 0.1]} material={mat("floralVinyl", 0.82, 1)} castShadow />
      {/* 两只圆角坐垫 + 两只圆角靠背垫 */}
      {[-1, 1].map((s) => (
        <mesh
          key={`seat${s}`}
          geometry={rbox(0.8, 0.15, 0.44, 0.05)}
          position={[s * 0.44, 0.52, 0.08]}
          material={mat("floralVinyl", 0.85, 1)}
          castShadow
          receiveShadow
        />
      ))}
      {[-1, 1].map((s) => (
        <mesh
          key={`back${s}`}
          geometry={rbox(0.78, 0.42, 0.12, 0.045)}
          position={[s * 0.43, 0.7, -d / 2 + 0.21]}
          material={mat("floralVinyl", 0.82, 1)}
          castShadow
        />
      ))}
    </group>
  );
}

function CoffeeTable() {
  const r = F.coffee;
  const w = r.x2 - r.x1;
  const d = r.z2 - r.z1;
  const cx = (r.x1 + r.x2) / 2;
  const cz = (r.z1 + r.z2) / 2;
  const clothTop = 0.468;
  const clothHem = 0.36;
  const clothY = (clothTop + clothHem) / 2;
  const clothH = clothTop - clothHem;
  const x1c = r.x1 - 0.025;
  const x2c = r.x2 + 0.025;
  const z1c = r.z1 - 0.025;
  const z2c = r.z2 + 0.025;
  return (
    <group>
      <mesh position={[cx, 0.43, cz]} material={mat("woodFurniture", w / 2, d / 2)} castShadow receiveShadow>
        <boxGeometry args={[w, 0.06, d]} />
      </mesh>
      {[
        [-1, -1],
        [-1, 1],
        [1, -1],
        [1, 1],
      ].map(([sx, sz]) => (
        <mesh
          key={`${sx}${sz}`}
          position={[cx + sx * (w / 2 - 0.07), 0.2, cz + sz * (d / 2 - 0.07)]}
          material={mat("woodFurniture", 0.03, 0.2)}
          castShadow
        >
          <boxGeometry args={[0.055, 0.4, 0.055]} />
        </mesh>
      ))}
      {/* 桌布顶面 + 四边搭下 */}
      <mesh position={[(x1c + x2c) / 2, clothTop - 0.003, (z1c + z2c) / 2]} material={mat("coffeeCloth", 1.5, 0.68)} castShadow receiveShadow>
        <boxGeometry args={[x2c - x1c, 0.008, z2c - z1c]} />
      </mesh>
      <mesh position={[(x1c + x2c) / 2, clothY, z2c]} material={mat("coffeeCloth", 1.5, 0.13)} castShadow receiveShadow>
        <boxGeometry args={[x2c - x1c + 0.006, clothH, 0.006]} />
      </mesh>
      <mesh position={[(x1c + x2c) / 2, clothY, z1c]} material={mat("coffeeCloth", 1.5, 0.13)} castShadow receiveShadow>
        <boxGeometry args={[x2c - x1c + 0.006, clothH, 0.006]} />
      </mesh>
      <mesh position={[x2c, clothY, (z1c + z2c) / 2]} material={mat("coffeeCloth", 0.68, 0.13)} castShadow receiveShadow>
        <boxGeometry args={[0.006, clothH, z2c - z1c + 0.006]} />
      </mesh>
      <mesh position={[x1c, clothY, (z1c + z2c) / 2]} material={mat("coffeeCloth", 0.68, 0.13)} castShadow receiveShadow>
        <boxGeometry args={[0.006, clothH, z2c - z1c + 0.006]} />
      </mesh>
    </group>
  );
}

function SquareTable() {
  const r = F.table;
  const w = r.x2 - r.x1;
  const d = r.z2 - r.z1;
  const cx = (r.x1 + r.x2) / 2;
  const cz = (r.z1 + r.z2) / 2;
  const bankW = w - 0.14;
  // 11-28 批注：四个抽屉「左右各一对」，且「抽屉不在正面 而是左右两侧」——
  // 东、西两面各一对，南、北两面只留素围板
  const bank = (pos: [number, number, number], rotY: number) => (
    <group position={pos} rotation={[0, rotY, 0]}>
      <mesh position={[0, 0.7425, -0.015]} material={mat("woodTable", bankW / 2, 0.04)} castShadow>
        <boxGeometry args={[bankW, 0.075, 0.03]} />
      </mesh>
      <mesh position={[0, 0.5925, -0.015]} material={mat("woodTable", bankW / 2, 0.02)} castShadow>
        <boxGeometry args={[bankW, 0.025, 0.03]} />
      </mesh>
      <mesh position={[0, 0.655, -0.015]} material={mat("woodTable", 0.015, 0.07)} castShadow>
        <boxGeometry args={[0.02, 0.15, 0.03]} />
      </mesh>
      {[-0.185, 0.185].map((x) => (
        <group key={x} position={[x, 0, 0]}>
          {/* 深色缝底衬出抽屉轮廓，面板换浅一档木色，免得藏在阴影里看不出来 */}
          <mesh position={[0, 0.655, -0.016]}>
            <boxGeometry args={[0.362, 0.104, 0.006]} />
            <meshStandardMaterial color="#1c130d" roughness={0.95} />
          </mesh>
          <mesh position={[0, 0.655, -0.005]} material={mat("woodFurniture", 0.18, 0.05)} castShadow>
            <boxGeometry args={[0.354, 0.098, 0.018]} />
          </mesh>
          <mesh position={[0, 0.655, 0.006]} material={mat("metal")} castShadow>
            <boxGeometry args={[0.09, 0.013, 0.016]} />
          </mesh>
        </group>
      ))}
    </group>
  );
  // 绿白格塑料桌布（据 11-28 实拍「八仙桌的桌布」）：四边搭下正好盖到抽屉上沿，
  // 抽屉仍露在外面；东、西两侧只出 1.5–2 cm，免得穿进两旁椅子
  const x1c = r.x1 - 0.02;
  const x2c = r.x2 + 0.015;
  const z1c = r.z1 - 0.03;
  const z2c = r.z2 + 0.03;
  const clothTop = 0.846;
  const clothHem = 0.73;
  const clothH = clothTop - clothHem;
  const clothY = (clothTop + clothHem) / 2;
  // 桌面杂物（11-28 批注「西堂屋的八仙桌上，放几个茶叶盒白酒瓶和水杯」）：
  // 两只旧铁皮茶叶盒 + 绿玻璃二锅头/白瓷汾酒各一瓶 + 三只玻璃水杯，都直接摆在桌布上
  const glassMat = (color: string, opacity: number) => (
    <meshStandardMaterial color={color} roughness={0.08} metalness={0} transparent opacity={opacity} depthWrite={false} side={THREE.DoubleSide} />
  );
  const cups: { pos: [number, number, number]; water: string }[] = [
    { pos: [-0.06, 0, 0.14], water: "#b7cfc9" },
    { pos: [0.11, 0, 0.16], water: "#b7cfc9" },
    { pos: [0.24, 0, 0.045], water: "#c9a05a" },
  ];
  return (
    <group>
      <mesh position={[cx, 0.81, cz]} material={mat("woodTable", w / 2, d / 2)} castShadow receiveShadow>
        <boxGeometry args={[w, 0.06, d]} />
      </mesh>
      {[
        [-1, -1],
        [-1, 1],
        [1, -1],
        [1, 1],
      ].map(([sx, sz]) => (
        <mesh
          key={`${sx}${sz}`}
          position={[cx + sx * (w / 2 - 0.08), 0.39, cz + sz * (d / 2 - 0.08)]}
          material={mat("woodTable", 0.04, 0.39)}
          castShadow
        >
          <boxGeometry args={[0.07, 0.78, 0.07]} />
        </mesh>
      ))}
      {/* 南、北两面素围板；东、西两面各一对抽屉 */}
      <mesh position={[cx, 0.72, r.z1 + 0.05]} material={mat("woodTable", w / 2, 0.035)} castShadow>
        <boxGeometry args={[w - 0.2, 0.07, 0.04]} />
      </mesh>
      <mesh position={[cx, 0.72, r.z2 - 0.05]} material={mat("woodTable", w / 2, 0.035)} castShadow>
        <boxGeometry args={[w - 0.2, 0.07, 0.04]} />
      </mesh>
      {bank([r.x2, 0, cz], Math.PI / 2)}
      {bank([r.x1, 0, cz], -Math.PI / 2)}
      {/* 桌布顶面 + 四边搭下 */}
      <mesh position={[(x1c + x2c) / 2, 0.843, (z1c + z2c) / 2]} material={mat("tablecloth", 4.2, 4.2)} castShadow receiveShadow>
        <boxGeometry args={[x2c - x1c, 0.006, z2c - z1c]} />
      </mesh>
      <mesh position={[(x1c + x2c) / 2, clothY, z2c]} material={mat("tablecloth", 4, 0.4)} castShadow receiveShadow>
        <boxGeometry args={[x2c - x1c + 0.006, clothH, 0.006]} />
      </mesh>
      <mesh position={[(x1c + x2c) / 2, clothY, z1c]} material={mat("tablecloth", 4, 0.4)} castShadow receiveShadow>
        <boxGeometry args={[x2c - x1c + 0.006, clothH, 0.006]} />
      </mesh>
      <mesh position={[x2c, clothY, (z1c + z2c) / 2]} material={mat("tablecloth", 4, 0.4)} castShadow receiveShadow>
        <boxGeometry args={[0.006, clothH, z2c - z1c + 0.006]} />
      </mesh>
      <mesh position={[x1c, clothY, (z1c + z2c) / 2]} material={mat("tablecloth", 4, 0.4)} castShadow receiveShadow>
        <boxGeometry args={[0.006, clothH, z2c - z1c + 0.006]} />
      </mesh>
      {/* 桌布上的杂物：茶叶盒贴西侧、酒瓶靠北、水杯散在南半边（略微歪放，像常有人用） */}
      <group position={[cx, clothTop, cz]}>
        {/* 红铁皮茶叶盒：旧金漆盖沿 + 正面褪金标签 */}
        <group position={[-0.31, 0, -0.15]} rotation={[0, 0.18, 0]}>
          <mesh position={[0, 0.0775, 0]} castShadow receiveShadow>
            <boxGeometry args={[0.104, 0.155, 0.068]} />
            <meshStandardMaterial color="#7f2a20" roughness={0.62} metalness={0.18} />
          </mesh>
          <mesh position={[0, 0.162, 0]} castShadow>
            <boxGeometry args={[0.112, 0.021, 0.076]} />
            <meshStandardMaterial color="#9c7a36" roughness={0.45} metalness={0.5} />
          </mesh>
          <mesh position={[0, 0.088, 0.035]}>
            <boxGeometry args={[0.064, 0.08, 0.003]} />
            <meshStandardMaterial color="#c9a24d" roughness={0.75} metalness={0.12} />
          </mesh>
        </group>
        {/* 墨绿铁皮茶叶盒：银灰盖 + 米色标签 */}
        <group position={[-0.15, 0, 0.05]} rotation={[0, -0.14, 0]}>
          <mesh position={[0, 0.074, 0]} castShadow receiveShadow>
            <boxGeometry args={[0.1, 0.148, 0.066]} />
            <meshStandardMaterial color="#2e4433" roughness={0.66} metalness={0.2} />
          </mesh>
          <mesh position={[0, 0.157, 0]} castShadow>
            <boxGeometry args={[0.108, 0.02, 0.074]} />
            <meshStandardMaterial color="#9aa0a0" roughness={0.4} metalness={0.55} />
          </mesh>
          <mesh position={[0, 0.082, 0.034]}>
            <boxGeometry args={[0.06, 0.072, 0.003]} />
            <meshStandardMaterial color="#c8c2a8" roughness={0.8} />
          </mesh>
        </group>
        {/* 绿玻璃二锅头：白标签 + 红盖 */}
        <group position={[0.07, 0, -0.22]} rotation={[0, 0.5, 0]}>
          <mesh position={[0, 0.085, 0]} castShadow>
            <cylinderGeometry args={[0.038, 0.042, 0.17, 20]} />
            <meshStandardMaterial color="#2f4d33" roughness={0.12} metalness={0.05} transparent opacity={0.62} />
          </mesh>
          <mesh position={[0, 0.1975, 0]} castShadow>
            <cylinderGeometry args={[0.015, 0.038, 0.055, 20]} />
            <meshStandardMaterial color="#2f4d33" roughness={0.12} metalness={0.05} transparent opacity={0.62} />
          </mesh>
          <mesh position={[0, 0.2475, 0]} castShadow>
            <cylinderGeometry args={[0.0145, 0.0145, 0.045, 16]} />
            <meshStandardMaterial color="#2f4d33" roughness={0.12} metalness={0.05} transparent opacity={0.62} />
          </mesh>
          <mesh position={[0, 0.281, 0]} castShadow>
            <cylinderGeometry args={[0.017, 0.017, 0.022, 16]} />
            <meshStandardMaterial color="#8a2a20" roughness={0.5} metalness={0.3} />
          </mesh>
          <mesh position={[0, 0.082, 0]}>
            <cylinderGeometry args={[0.0425, 0.0435, 0.075, 20, 1, true]} />
            <meshStandardMaterial color="#ded8c8" roughness={0.82} side={THREE.DoubleSide} />
          </mesh>
        </group>
        {/* 白瓷汾酒：蓝字腰标 + 金色盖 */}
        <group position={[0.19, 0, -0.06]} rotation={[0, -0.35, 0]}>
          <mesh position={[0, 0.08, 0]} castShadow>
            <cylinderGeometry args={[0.037, 0.04, 0.16, 20]} />
            <meshStandardMaterial color="#e9e2d2" roughness={0.35} metalness={0.05} />
          </mesh>
          <mesh position={[0, 0.1875, 0]} castShadow>
            <cylinderGeometry args={[0.014, 0.037, 0.055, 20]} />
            <meshStandardMaterial color="#e9e2d2" roughness={0.35} metalness={0.05} />
          </mesh>
          <mesh position={[0, 0.2375, 0]} castShadow>
            <cylinderGeometry args={[0.0135, 0.0135, 0.045, 16]} />
            <meshStandardMaterial color="#e9e2d2" roughness={0.35} metalness={0.05} />
          </mesh>
          <mesh position={[0, 0.271, 0]} castShadow>
            <cylinderGeometry args={[0.016, 0.016, 0.022, 16]} />
            <meshStandardMaterial color="#b08a3e" roughness={0.45} metalness={0.5} />
          </mesh>
          <mesh position={[0, 0.079, 0]}>
            <cylinderGeometry args={[0.0405, 0.0415, 0.06, 20, 1, true]} />
            <meshStandardMaterial color="#2b4b78" roughness={0.8} side={THREE.DoubleSide} />
          </mesh>
        </group>
        {/* 三只玻璃水杯：前两只凉水、靠东一只剩半杯茶 */}
        {cups.map((cup, i) => (
          <group key={i} position={cup.pos} rotation={[0, i * 0.6 - 0.4, 0]}>
            <mesh position={[0, 0.041, 0]} castShadow>
              <cylinderGeometry args={[0.03, 0.025, 0.082, 18, 1, true]} />
              {glassMat("#c8d8d3", 0.55)}
            </mesh>
            <mesh position={[0, 0.082, 0]} rotation={[Math.PI / 2, 0, 0]}>
              <torusGeometry args={[0.0295, 0.0022, 8, 24]} />
              {glassMat("#c8d8d3", 0.75)}
            </mesh>
            <mesh position={[0, 0.003, 0]}>
              <cylinderGeometry args={[0.025, 0.025, 0.006, 18]} />
              {glassMat("#c8d8d3", 0.55)}
            </mesh>
            <mesh position={[0, 0.033, 0]}>
              <cylinderGeometry args={[0.0255, 0.0255, 0.06, 18]} />
              <meshStandardMaterial color={cup.water} roughness={0.15} transparent opacity={0.6} depthWrite={false} />
            </mesh>
          </group>
        ))}
      </group>
    </group>
  );
}

// 八仙桌旁的椅子（据 11-28 实拍与批注）：座面进深 0.52 m（原 0.42，加长 10 cm），
// 靠背不是一块木板——后腿立柱上接搭脑，中间三根竖枨 + 一道横枨
function Chair({ r }: { r: { x1: number; z1: number; x2: number; z2: number } }) {
  const w = r.x2 - r.x1;
  const d = r.z2 - r.z1;
  const cx = (r.x1 + r.x2) / 2;
  const cz = (r.z1 + r.z2) / 2;
  const leg = 0.045;
  const post = 0.05;
  const postZ = r.z1 + post / 2;
  return (
    <group>
      <mesh position={[cx, 0.425, cz]} material={mat("woodTable", w / 2, d / 2)} castShadow receiveShadow>
        <boxGeometry args={[w, 0.05, d]} />
      </mesh>
      {[-1, 1].map((sx) => (
        <mesh
          key={`fl-${sx}`}
          position={[cx + sx * (w / 2 - leg / 2), 0.2, r.z2 - leg / 2]}
          material={mat("woodTable", 0.025, 0.2)}
          castShadow
        >
          <boxGeometry args={[leg, 0.4, leg]} />
        </mesh>
      ))}
      {[-1, 1].map((sx) => (
        <mesh key={`bp-${sx}`} position={[cx + sx * (w / 2 - post / 2), 0.5, postZ]} material={mat("woodTable", 0.03, 0.5)} castShadow>
          <boxGeometry args={[post, 1.0, post]} />
        </mesh>
      ))}
      <mesh position={[cx, 0.375, r.z2 - 0.045]} material={mat("woodTable", w / 2, 0.025)} castShadow>
        <boxGeometry args={[w - 0.09, 0.05, 0.03]} />
      </mesh>
      {[-1, 1].map((sx) => (
        <mesh
          key={`ap-${sx}`}
          position={[cx + sx * (w / 2 - 0.045), 0.375, cz]}
          material={mat("woodTable", 0.015, d / 2)}
          castShadow
        >
          <boxGeometry args={[0.03, 0.05, d - 0.06]} />
        </mesh>
      ))}
      {/* 搭脑（柱头露出 1 cm）、下横枨、三根竖枨 */}
      <mesh position={[cx, 0.955, postZ + 0.004]} material={mat("woodTable", w / 2, 0.04)} castShadow>
        <boxGeometry args={[w + 0.015, 0.07, 0.045]} />
      </mesh>
      <mesh position={[cx, 0.625, postZ + 0.006]} material={mat("woodTable", w / 2, 0.02)} castShadow>
        <boxGeometry args={[w - 0.1, 0.035, 0.03]} />
      </mesh>
      {[-0.12, 0, 0.12].map((o) => (
        <mesh key={o} position={[cx + o, 0.69, postZ + 0.012]} material={mat("woodTable", 0.02, 0.24)} castShadow>
          <boxGeometry args={[0.03, 0.48, 0.028]} />
        </mesh>
      ))}
    </group>
  );
}

// 门洞旁的木扶手椅（据 11-28 实拍：蜜色清漆木框 + 淡黄花布人造革面，
// 椅面上另铺一块暗红小垫），其他三把仍是方凳式椅子
function Armchair({ r }: { r: { x1: number; z1: number; x2: number; z2: number } }) {
  const w = r.z2 - r.z1; // 沿东隔墙 0.72
  const d = r.x2 - r.x1; // 进深 0.74
  const cx = (r.x1 + r.x2) / 2;
  const cz = (r.z1 + r.z2) / 2;
  const frontX = r.x1 + 0.045;
  const backX = r.x2 - 0.045;
  const armZ = w / 2 - 0.045;
  return (
    <group>
      {[-1, 1].map((s) => (
        <group key={s}>
          <mesh position={[frontX, 0.3, cz + s * armZ]} material={mat("woodPolish", 0.035, 0.3)} castShadow>
            <boxGeometry args={[0.07, 0.6, 0.07]} />
          </mesh>
          <mesh position={[backX, 0.3, cz + s * armZ]} material={mat("woodPolish", 0.035, 0.3)} castShadow>
            <boxGeometry args={[0.07, 0.6, 0.07]} />
          </mesh>
          <mesh position={[(frontX + backX) / 2, 0.62, cz + s * armZ]} material={mat("woodPolish", (d - 0.06) / 2, 0.045)} castShadow>
            <boxGeometry args={[d - 0.06, 0.06, 0.09]} />
          </mesh>
        </group>
      ))}
      <mesh position={[cx, 0.3, cz]} material={mat("woodPolish", (d - 0.14) / 2, w / 2 - 0.07)} castShadow>
        <boxGeometry args={[d - 0.14, 0.2, w - 0.14]} />
      </mesh>
      <mesh position={[cx - 0.015, 0.45, cz]} material={mat("floralVinyl", 0.85, 1)} castShadow receiveShadow>
        <boxGeometry args={[d - 0.2, 0.14, w - 0.2]} />
      </mesh>
      <mesh position={[backX, 0.74, cz]} material={mat("woodPolish", 0.035, 0.24)} castShadow>
        <boxGeometry args={[0.07, 0.48, w - 0.14]} />
      </mesh>
      <mesh position={[backX - 0.07, 0.71, cz]} rotation={[0, 0, -0.1]} material={mat("floralVinyl", 0.82, 1)} castShadow>
        <boxGeometry args={[0.12, 0.44, w - 0.2]} />
      </mesh>
      <mesh position={[cx - 0.03, 0.535, cz]} material={mat("woodFurniture", 0.14, 0.16)} castShadow>
        <boxGeometry args={[0.3, 0.02, 0.34]} />
      </mesh>
      <mesh position={[cx - 0.03, 0.546, cz]}>
        <boxGeometry args={[0.24, 0.006, 0.28]} />
        <meshStandardMaterial color="#8d4a3c" roughness={0.95} />
      </mesh>
    </group>
  );
}

// 西堂屋双人床（据 11-28 批注「西堂屋的床是南北方向的」+实拍）：
// 南北向，深色老漆木床头板贴南墙（正面西窗下，窗台 1.2 高于床头板 1.04）；
// 粉红提花床罩 + 白提花边 + 粉色百褶床裙，床头一只白枕、一只青条枕、一只红黄条枕，
// 床尾一条灰毯、一团黑衣服，床头西侧一个白塑料袋
function Bed() {
  const r = F.bed;
  const w = r.x2 - r.x1; // 1.60
  const d = r.z2 - r.z1; // 2.05
  const cx = (r.x1 + r.x2) / 2;
  const cz = (r.z1 + r.z2) / 2;
  const headZ = r.z2 - 0.04;
  return (
    <group>
      {/* 床架与床头板 */}
      <mesh position={[cx, 0.19, cz]} material={mat("woodTable", w / 2, d / 2)} castShadow receiveShadow>
        <boxGeometry args={[w, 0.38, d]} />
      </mesh>
      <mesh position={[cx, 0.56, headZ]} material={mat("woodTable", w / 2, 0.56)} castShadow>
        <boxGeometry args={[w, 1.04, 0.055]} />
      </mesh>
      <mesh position={[cx, 1.095, headZ]} material={mat("woodTable", w / 2, 0.03)} castShadow>
        <boxGeometry args={[w + 0.04, 0.05, 0.075]} />
      </mesh>
      {/* 床垫、粉床罩、白提花边 */}
      <mesh position={[cx, 0.45, cz]} castShadow receiveShadow>
        <boxGeometry args={[w - 0.05, 0.18, d - 0.06]} />
        <meshStandardMaterial color={LINEN} roughness={0.96} />
      </mesh>
      <mesh position={[cx, 0.552, cz - 0.01]} material={mat("pinkQuilt", 1.5, 1.7)} castShadow receiveShadow>
        <boxGeometry args={[w + 0.02, 0.05, d - 0.02]} />
      </mesh>
      {[
        [r.x2 + 0.02, cz, 0.024, d + 0.02],
        [r.x1 - 0.02, cz, 0.024, d + 0.02],
        [cx, r.z1 - 0.02, w + 0.06, 0.024],
      ].map(([x, z, ww, dd], i) => (
        <mesh key={i} position={[x, 0.5, z]} castShadow>
          <boxGeometry args={[ww, 0.075, dd]} />
          <meshStandardMaterial color="#efe7dc" roughness={0.92} />
        </mesh>
      ))}
      {/* 粉色百褶床裙围到离地 5 cm */}
      <mesh position={[cx, 0.29, cz]} material={mat("pinkSkirt", 5, 0.55)} castShadow receiveShadow>
        <boxGeometry args={[w + 0.03, 0.46, d + 0.03]} />
      </mesh>
      {/* 枕头：铺平的软枕 + 一只花布抱枕 */}
      <mesh position={[cx - 0.02, 0.66, headZ - 0.28]} rotation={[0.12, 0, 0]} castShadow>
        <boxGeometry args={[0.66, 0.15, 0.4]} />
        <meshStandardMaterial color="#e8e2d2" roughness={0.96} />
      </mesh>
      <mesh position={[cx - 0.36, 0.695, headZ - 0.33]} rotation={[0.3, 0.08, 0.03]} material={mat("pillowStripeA", 1.2, 0.8)} castShadow>
        <boxGeometry args={[0.5, 0.17, 0.3]} />
      </mesh>
      <mesh position={[cx + 0.26, 0.695, headZ - 0.34]} rotation={[0.3, -0.08, -0.03]} material={mat("pillowStripeB", 1.2, 0.8)} castShadow>
        <boxGeometry args={[0.52, 0.17, 0.32]} />
      </mesh>
      {/* 床尾灰毯、黑衣服堆 */}
      <mesh position={[cx + 0.02, 0.592, r.z1 + 0.34]} castShadow>
        <boxGeometry args={[1.02, 0.05, 0.42]} />
        <meshStandardMaterial color="#a3a094" roughness={0.97} />
      </mesh>
      <mesh position={[cx + 0.48, 0.592, r.z1 + 0.52]} rotation={[0.05, 0.5, -0.04]} castShadow>
        <boxGeometry args={[0.42, 0.06, 0.34]} />
        <meshStandardMaterial color="#292b2f" roughness={0.97} />
      </mesh>
      <mesh position={[cx + 0.36, 0.62, r.z1 + 0.44]} rotation={[0.12, -0.55, 0.1]} castShadow>
        <boxGeometry args={[0.3, 0.06, 0.24]} />
        <meshStandardMaterial color="#33363b" roughness={0.97} />
      </mesh>
      <mesh position={[cx + 0.55, 0.64, r.z1 + 0.38]} rotation={[0.25, 0.2, -0.2]} scale={[0.11, 0.06, 0.09]} castShadow>
        <sphereGeometry args={[1, 10, 8]} />
        <meshStandardMaterial color="#232529" roughness={0.97} />
      </mesh>
    </group>
  );
}

// 西堂屋电视柜 + 老式彩电（据 11-28 实拍第二轮）：橙红松木柜体——东侧双开门、
// 中间敞开格放旧影碟机/绿塑料袋/纸巾盒，西侧上下两只抽屉，柜面换深胡桃贴皮；
// 台面银灰 21 寸彩电摆正朝北，左侧两只红花瓶 + 假花、白瓷瓶、绿啤酒瓶、灰布与小剪刀，
// 右侧一堆粉色衣服；背后一根白电线沿墙接到插座，另有一根黑线垂到柜后
function TvCabinet() {
  const r = F.tvCabinet;
  const w = r.x2 - r.x1;
  const d = r.z2 - r.z1;
  const cx = (r.x1 + r.x2) / 2;
  const cz = (r.z1 + r.z2) / 2;
  const topY = 0.4625;
  const tvX = cx - 0.1;
  const panelZ = r.z1 - 0.018;
  const tapeZ = r.z1 - 0.03;
  const bay = w / 3;
  const doorX = r.x1 + bay * 2.5;
  const drawerX = r.x1 + bay / 2;
  const vases: { x: number; z: number; s: number; heads: [number, number, number, string][] }[] = [
    {
      x: -4.79,
      z: -5.52,
      s: 1,
      heads: [
        [-0.03, 0.33, 0.02, "#d9c9a8"],
        [0.03, 0.36, -0.03, "#c07a3e"],
        [0.06, 0.3, 0.04, "#8c2f2f"],
        [-0.05, 0.29, -0.04, "#c9a3a0"],
      ],
    },
    {
      x: -4.66,
      z: -5.6,
      s: 0.78,
      heads: [
        [0.01, 0.26, 0.01, "#8c2f2f"],
        [-0.03, 0.29, -0.02, "#c07a3e"],
      ],
    },
  ];
  const cable = new THREE.CatmullRomCurve3([
    new THREE.Vector3(tvX + 0.1, topY + 0.3, cz + 0.165),
    new THREE.Vector3(-5.4, 0.98, -5.362),
    new THREE.Vector3(-5.12, 1.14, -5.36),
    new THREE.Vector3(-4.98, 1.29, -5.361),
    new THREE.Vector3(-4.95, 1.37, -5.362),
  ]);
  const slack = new THREE.CatmullRomCurve3([
    new THREE.Vector3(-5.27, topY + 0.3, -5.386),
    new THREE.Vector3(-5.31, topY + 0.18, -5.372),
    new THREE.Vector3(-5.35, topY + 0.08, -5.364),
    new THREE.Vector3(-5.37, topY + 0.012, -5.362),
  ]);
  return (
    <group>
      {/* 底板、侧板、背板、中层板、两块竖隔板 */}
      <mesh position={[cx, 0.035, cz]} material={mat("pineWood", w / 2, d / 2)} castShadow receiveShadow>
        <boxGeometry args={[w, 0.07, d]} />
      </mesh>
      {[-1, 1].map((s) => (
        <mesh key={s} position={[cx + s * (w / 2 - 0.015), 0.25, cz]} material={mat("pineWood", 0.02, 0.21)} castShadow>
          <boxGeometry args={[0.03, 0.36, d]} />
        </mesh>
      ))}
      <mesh position={[cx, 0.25, r.z2 - 0.012]} material={mat("pineWood", w / 2, 0.18)}>
        <boxGeometry args={[w - 0.04, 0.36, 0.024]} />
      </mesh>
      <mesh position={[cx, 0.27, cz]} material={mat("pineWood", w / 2, d / 2)} castShadow>
        <boxGeometry args={[w - 0.05, 0.02, d - 0.03]} />
      </mesh>
      {[r.x1 + bay, r.x1 + bay * 2].map((x) => (
        <mesh key={x} position={[x, 0.25, cz]} material={mat("pineWood", 0.015, 0.18)} castShadow>
          <boxGeometry args={[0.025, 0.36, d - 0.04]} />
        </mesh>
      ))}
      {/* 深胡桃贴皮台面（实拍台面比柜体深一档、中间磨白） */}
      <mesh position={[cx, 0.445, cz]} material={mat("cabinetTop", 1.6, 0.5)} castShadow receiveShadow>
        <boxGeometry args={[w, 0.035, d]} />
      </mesh>
      {/* 东侧双开门：门板 + 浅凹心板 + 木旋钮 + 旧胶带 */}
      {[-1, 1].map((s) => (
        <group key={`door${s}`}>
          <mesh position={[doorX + s * 0.145, 0.2475, panelZ]} material={mat("pineWood", 0.28, 0.34)} castShadow>
            <boxGeometry args={[0.276, 0.335, 0.02]} />
          </mesh>
          <mesh position={[doorX + s * 0.145, 0.2475, panelZ - 0.012]} material={mat("pineWood", 0.09, 0.1)}>
            <boxGeometry args={[0.2, 0.24, 0.006]} />
          </mesh>
          <mesh position={[doorX + s * 0.035, 0.29, panelZ - 0.02]} rotation={[Math.PI / 2, 0, 0]}>
            <cylinderGeometry args={[0.011, 0.011, 0.018, 10]} />
            <meshStandardMaterial color="#4a3826" roughness={0.5} />
          </mesh>
        </group>
      ))}
      <mesh position={[-5.0, 0.33, tapeZ]} rotation={[0, 0, 0.35]}>
        <boxGeometry args={[0.11, 0.022, 0.004]} />
        <meshStandardMaterial color="#c9ae7d" roughness={0.72} />
      </mesh>
      <mesh position={[-4.84, 0.19, tapeZ]} rotation={[0, 0, -0.22]}>
        <boxGeometry args={[0.1, 0.02, 0.004]} />
        <meshStandardMaterial color="#c9ae7d" roughness={0.72} />
      </mesh>
      {/* 西侧上下两只抽屉 + 木拉手 + 旧胶带 */}
      {[
        { y: 0.1775, h: 0.175 },
        { y: 0.345, h: 0.12 },
      ].map((dr) => (
        <group key={dr.y}>
          <mesh position={[drawerX, dr.y, panelZ]} material={mat("pineWood", 0.3, dr.h / 2)} castShadow>
            <boxGeometry args={[0.53, dr.h, 0.02]} />
          </mesh>
          <mesh position={[drawerX, dr.y + (dr.h / 2 - 0.045), panelZ - 0.024]} castShadow>
            <boxGeometry args={[0.13, 0.018, 0.02]} />
            <meshStandardMaterial color="#4a3826" roughness={0.55} />
          </mesh>
        </group>
      ))}
      <mesh position={[-6.18, 0.38, tapeZ]} rotation={[0, 0, 0.2]}>
        <boxGeometry args={[0.1, 0.02, 0.004]} />
        <meshStandardMaterial color="#c9ae7d" roughness={0.72} />
      </mesh>
      <mesh position={[-6.02, 0.23, tapeZ]} rotation={[0, 0, -0.28]}>
        <boxGeometry args={[0.09, 0.02, 0.004]} />
        <meshStandardMaterial color="#c9ae7d" roughness={0.72} />
      </mesh>
      {/* 敞开格：旧影碟机 + 白布包 */}
      <mesh position={[cx, 0.11, cz - 0.01]} castShadow>
        <boxGeometry args={[0.34, 0.075, 0.2]} />
        <meshStandardMaterial color="#26262a" roughness={0.42} metalness={0.2} />
      </mesh>
      <mesh position={[cx, 0.125, cz - 0.112]}>
        <boxGeometry args={[0.26, 0.028, 0.006]} />
        <meshStandardMaterial color="#3c3c42" roughness={0.55} />
      </mesh>
      {/* 中层：绿塑料袋、纸巾盒、搪瓷缸 */}
      <mesh position={[-5.6, 0.312, -5.56]} rotation={[0, 0.3, 0]} scale={[0.12, 0.038, 0.08]} castShadow>
        <sphereGeometry args={[1, 8, 6]} />
        <meshStandardMaterial color="#2f7a40" roughness={0.5} metalness={0.02} />
      </mesh>
      <mesh position={[-5.55, 0.322, -5.5]} rotation={[0.2, -0.4, 0.1]} scale={[0.075, 0.03, 0.06]} castShadow>
        <sphereGeometry args={[1, 7, 5]} />
        <meshStandardMaterial color="#276b36" roughness={0.5} metalness={0.02} />
      </mesh>
      <mesh position={[-5.66, 0.318, -5.51]} rotation={[-0.15, 0.8, 0.2]} scale={[0.05, 0.024, 0.04]} castShadow>
        <sphereGeometry args={[1, 6, 5]} />
        <meshStandardMaterial color="#3a8a4a" roughness={0.45} metalness={0.02} />
      </mesh>
      <mesh position={[-5.58, 0.35, -5.54]} scale={[0.022, 0.02, 0.022]} castShadow>
        <sphereGeometry args={[1, 6, 5]} />
        <meshStandardMaterial color="#2f7a40" roughness={0.5} />
      </mesh>
      <mesh position={[-5.6, 0.355, -5.545]} rotation={[0, 0, 0.5]}>
        <boxGeometry args={[0.012, 0.05, 0.01]} />
        <meshStandardMaterial color="#2a6c38" roughness={0.55} />
      </mesh>
      <mesh position={[-5.56, 0.352, -5.535]} rotation={[0, 0, -0.35]}>
        <boxGeometry args={[0.01, 0.045, 0.01]} />
        <meshStandardMaterial color="#2a6c38" roughness={0.55} />
      </mesh>
      <mesh position={[-5.36, 0.3225, -5.56]} castShadow>
        <boxGeometry args={[0.17, 0.085, 0.1]} />
        <meshStandardMaterial color="#e6e1d4" roughness={0.8} />
      </mesh>
      <mesh position={[-5.36, 0.368, -5.56]}>
        <boxGeometry args={[0.12, 0.006, 0.07]} />
        <meshStandardMaterial color="#6b9a7a" roughness={0.7} />
      </mesh>
      <mesh position={[-5.36, 0.375, -5.57]} scale={[0.035, 0.018, 0.025]}>
        <sphereGeometry args={[1, 8, 6]} />
        <meshStandardMaterial color="#f2efe6" roughness={0.9} />
      </mesh>
      <mesh position={[-5.26, 0.318, -5.46]} castShadow>
        <cylinderGeometry args={[0.036, 0.032, 0.076, 12]} />
        <meshStandardMaterial color="#eeece4" roughness={0.55} />
      </mesh>
      <mesh position={[-5.222, 0.318, -5.46]}>
        <boxGeometry args={[0.016, 0.03, 0.012]} />
        <meshStandardMaterial color="#eeece4" roughness={0.55} />
      </mesh>
      {/* 彩电：摆正朝北，银灰机壳 + 黑色转盘底座 */}
      <group position={[tvX, topY, cz]}>
        <mesh position={[0, 0.011, 0.02]} castShadow receiveShadow>
          <cylinderGeometry args={[0.155, 0.185, 0.018, 22]} />
          <meshStandardMaterial color="#34332f" roughness={0.5} metalness={0.25} />
        </mesh>
        <mesh position={[0, 0.037, 0.02]} castShadow>
          <boxGeometry args={[0.15, 0.036, 0.12]} />
          <meshStandardMaterial color="#3c3b36" roughness={0.55} metalness={0.2} />
        </mesh>
        <mesh position={[0, 0.24, 0]} material={mat("crtPlastic", 0.3, 0.2)} castShadow receiveShadow>
          <boxGeometry args={[0.62, 0.39, 0.33]} />
        </mesh>
        <mesh position={[0, 0.23, 0.17]} material={mat("crtPlastic", 0.16, 0.14)} castShadow>
          <boxGeometry args={[0.34, 0.29, 0.06]} />
        </mesh>
        <mesh position={[0, 0.24, -0.172]} material={mat("crtPlastic", 0.3, 0.2)} castShadow>
          <boxGeometry args={[0.63, 0.4, 0.02]} />
        </mesh>
        <mesh position={[0, 0.258, -0.184]} material={mat("crtScreen", 0.23, 0.16)}>
          <boxGeometry args={[0.43, 0.305, 0.008]} />
        </mesh>
        <mesh position={[0, 0.075, -0.183]} material={mat("crtPlastic", 0.3, 0.04)} castShadow>
          <boxGeometry args={[0.62, 0.07, 0.014]} />
        </mesh>
        <mesh position={[0, 0.06, -0.192]}>
          <boxGeometry args={[0.036, 0.008, 0.004]} />
          <meshStandardMaterial color="#4a4842" roughness={0.5} />
        </mesh>
        {[0.2, 0.23, 0.26].map((x) => (
          <mesh key={x} position={[x, 0.075, -0.191]}>
            <boxGeometry args={[0.011, 0.02, 0.006]} />
            <meshStandardMaterial color="#4a4842" roughness={0.5} />
          </mesh>
        ))}
        <mesh position={[-0.265, 0.075, -0.191]}>
          <boxGeometry args={[0.011, 0.011, 0.006]} />
          <meshStandardMaterial color="#59a05a" roughness={0.3} emissive="#1f4a20" emissiveIntensity={0.6} />
        </mesh>
        {[-0.07, -0.03, 0.01, 0.05].map((z) => (
          <mesh key={z} position={[0.313, 0.24, z]}>
            <boxGeometry args={[0.004, 0.06, 0.012]} />
            <meshStandardMaterial color="#8a8478" roughness={0.8} />
          </mesh>
        ))}
      </group>
      {/* 电视左侧：两只红花瓶插假花 + 白瓷瓶 + 绿啤酒瓶 + 灰布 + 小剪刀 */}
      {vases.map((v, i) => (
        <group key={i} position={[v.x, topY, v.z]} scale={[v.s, v.s, v.s]}>
          <mesh position={[0, 0.1, 0]} castShadow>
            <cylinderGeometry args={[0.04, 0.055, 0.2, 14]} />
            <meshStandardMaterial color="#7d1f1f" roughness={0.32} />
          </mesh>
          <mesh position={[0, 0.215, 0]}>
            <cylinderGeometry args={[0.026, 0.033, 0.045, 12]} />
            <meshStandardMaterial color="#7d1f1f" roughness={0.32} />
          </mesh>
          <mesh position={[0, 0.185, 0]}>
            <cylinderGeometry args={[0.034, 0.034, 0.012, 14]} />
            <meshStandardMaterial color="#b08a4a" roughness={0.4} metalness={0.35} />
          </mesh>
          {v.heads.map(([hx, hy, hz, color], k) => (
            <group key={k}>
              <mesh position={[hx / 2, (0.215 + hy) / 2, hz / 2]} rotation={[hz * 3, 0, -hx * 3]}>
                <cylinderGeometry args={[0.0035, 0.005, hy - 0.215, 5]} />
                <meshStandardMaterial color="#5f5c3e" roughness={0.9} />
              </mesh>
              {[
                [0, 0, 0, 1],
                [0.03, 0.012, 0.012, 0.72],
                [-0.027, 0.008, 0.02, 0.7],
                [0.006, -0.013, -0.028, 0.68],
                [-0.01, 0.019, -0.026, 0.62],
              ].map(([ox, oy, oz, sc], j) => (
                <mesh key={j} position={[hx + ox, hy + oy, hz + oz]} scale={[0.038 * sc, 0.024 * sc, 0.038 * sc]} castShadow>
                  <sphereGeometry args={[1, 7, 5]} />
                  <meshStandardMaterial color={color} roughness={0.88} />
                </mesh>
              ))}
              <mesh position={[hx * 0.6 - 0.018, hy - 0.05, hz * 0.6 + 0.01]} rotation={[0.5, 0.3, 0.4]} scale={[0.04, 0.006, 0.018]}>
                <sphereGeometry args={[1, 6, 4]} />
                <meshStandardMaterial color="#4d6a3c" roughness={0.9} />
              </mesh>
            </group>
          ))}
          {[0, 2.1, 4.2].map((a) => (
            <mesh key={a} position={[Math.cos(a) * 0.035, 0.245, Math.sin(a) * 0.025]} rotation={[Math.sin(a) * 0.5, 0, -Math.cos(a) * 0.6]} scale={[0.05, 0.006, 0.02]}>
              <sphereGeometry args={[1, 6, 4]} />
              <meshStandardMaterial color="#4d6a3c" roughness={0.9} />
            </mesh>
          ))}
        </group>
      ))}
      <group position={[-4.95, topY, -5.6]}>
        <mesh position={[0, 0.1, 0]} castShadow>
          <cylinderGeometry args={[0.032, 0.038, 0.17, 12]} />
          <meshStandardMaterial color="#ece6d8" roughness={0.45} />
        </mesh>
        <mesh position={[0, 0.205, 0]}>
          <cylinderGeometry args={[0.012, 0.016, 0.055, 10]} />
          <meshStandardMaterial color="#ece6d8" roughness={0.45} />
        </mesh>
        <mesh position={[0, 0.11, 0]}>
          <cylinderGeometry args={[0.033, 0.034, 0.05, 12]} />
          <meshStandardMaterial color="#9a3a32" roughness={0.5} />
        </mesh>
      </group>
      <group position={[-5.03, topY, -5.63]}>
        <mesh position={[0, 0.075, 0]} castShadow>
          <cylinderGeometry args={[0.017, 0.019, 0.15, 10]} />
          <meshStandardMaterial color="#2f5a34" roughness={0.28} />
        </mesh>
        <mesh position={[0, 0.165, 0]}>
          <cylinderGeometry args={[0.009, 0.011, 0.05, 8]} />
          <meshStandardMaterial color="#2f5a34" roughness={0.28} />
        </mesh>
      </group>
      <mesh position={[-4.92, topY + 0.012, -5.47]} rotation={[0, 0.25, 0]} castShadow>
        <boxGeometry args={[0.14, 0.024, 0.1]} />
        <meshStandardMaterial color="#98958c" roughness={0.95} />
      </mesh>
      <mesh position={[-4.9, topY + 0.028, -5.48]} rotation={[0, -0.2, 0.1]} castShadow>
        <boxGeometry args={[0.1, 0.016, 0.07]} />
        <meshStandardMaterial color="#8b887f" roughness={0.95} />
      </mesh>
      <group position={[-4.71, topY + 0.008, -5.64]} rotation={[0, 0.5, 0]}>
        {[-1, 1].map((s) => (
          <mesh key={s} rotation={[0, s * 0.22, 0]} castShadow>
            <boxGeometry args={[0.075, 0.004, 0.009]} />
            <meshStandardMaterial color="#3a3a38" roughness={0.4} metalness={0.6} />
          </mesh>
        ))}
      </group>
      {/* 电视右侧：一堆粉色衣服 */}
      <group position={[-6.03, topY, -5.53]}>
        <mesh position={[0, 0.045, 0]} scale={[0.16, 0.05, 0.11]} castShadow>
          <sphereGeometry args={[1, 10, 7]} />
          <meshStandardMaterial color="#d3929e" roughness={0.92} />
        </mesh>
        <mesh position={[0.05, 0.075, -0.03]} scale={[0.12, 0.045, 0.085]} castShadow>
          <sphereGeometry args={[1, 9, 6]} />
          <meshStandardMaterial color="#cf8a97" roughness={0.92} />
        </mesh>
        <mesh position={[-0.04, 0.085, 0.04]} scale={[0.09, 0.035, 0.065]} castShadow>
          <sphereGeometry args={[1, 8, 6]} />
          <meshStandardMaterial color="#e4bfc4" roughness={0.9} />
        </mesh>
      </group>
      {/* 遥控器 */}
      <mesh position={[-5.44, topY + 0.012, -5.65]} rotation={[0, 0.35, 0]} castShadow>
        <boxGeometry args={[0.05, 0.024, 0.16]} />
        <meshStandardMaterial color="#232427" roughness={0.5} />
      </mesh>
      {/* 墙上插座 + 电视背后的白电线、垂下的黑线 */}
      <mesh position={[-4.95, 1.38, -5.357]}>
        <boxGeometry args={[0.1, 0.13, 0.004]} />
        <meshStandardMaterial color="#b9b3a5" roughness={0.7} />
      </mesh>
      <mesh position={[-4.95, 1.38, -5.361]}>
        <boxGeometry args={[0.09, 0.12, 0.012]} />
        <meshStandardMaterial color="#e3dfd3" roughness={0.62} />
      </mesh>
      {[1.407, 1.363].map((y) => (
        <mesh key={y} position={[-4.95, y, -5.368]}>
          <boxGeometry args={[0.016, 0.024, 0.004]} />
          <meshStandardMaterial color="#2b2b28" roughness={0.7} />
        </mesh>
      ))}
      <mesh>
        <tubeGeometry args={[cable, 48, 0.0042, 6, false]} />
        <meshStandardMaterial color="#ddd8cc" roughness={0.62} />
      </mesh>
      <mesh>
        <tubeGeometry args={[slack, 32, 0.0032, 5, false]} />
        <meshStandardMaterial color="#2c2b29" roughness={0.6} />
      </mesh>
    </group>
  );
}

// 门洞南侧、东南角的立式风扇（据 11-28 批注「洗手台换成立式风扇」，原木架白盆已删；
// 同日后又批注「风扇放在角落里」往南挪进角）：
// 老式奶油色塑料扇——圆盘底座 + 立管 + 三叶笼头，扇面朝屋里（西）；
// 塑料发黄蒙灰、笼圈是发暗的镀铬丝，不做新电器的亮
function PedestalFan() {
  const r = F.fan;
  const cx = (r.x1 + r.x2) / 2;
  const cz = (r.z1 + r.z2) / 2;
  const headY = 1.14;
  const frontX = cx - 0.13;
  const guardR = 0.19;
  return (
    <group>
      {/* 底座、立管、升降锁扣 */}
      <mesh position={[cx, 0.028, cz]} material={mat("fanPlastic", 0.6, 0.6)} castShadow receiveShadow>
        <cylinderGeometry args={[0.175, 0.19, 0.055, 24]} />
      </mesh>
      <mesh position={[cx, 0.075, cz]} material={mat("fanPlastic", 0.3, 0.3)} castShadow>
        <cylinderGeometry args={[0.06, 0.08, 0.05, 16]} />
      </mesh>
      <mesh position={[cx, 0.55, cz]} material={mat("fanPlastic", 0.1, 2)} castShadow>
        <cylinderGeometry args={[0.018, 0.018, 0.95, 10]} />
      </mesh>
      <mesh position={[cx, 0.72, cz]} material={mat("fanPlastic", 0.25, 0.25)} castShadow>
        <cylinderGeometry args={[0.027, 0.027, 0.07, 12]} />
      </mesh>
      {/* 机头：后壳电机的圆筒、后盖、摇头钮 */}
      <mesh position={[cx + 0.05, headY, cz]} rotation={[0, 0, Math.PI / 2]} material={mat("fanPlastic", 0.5, 0.5)} castShadow>
        <cylinderGeometry args={[0.08, 0.08, 0.16, 20]} />
      </mesh>
      <mesh position={[cx + 0.135, headY, cz]} rotation={[0, 0, Math.PI / 2]} material={mat("fanPlastic", 0.15, 0.15)} castShadow>
        <cylinderGeometry args={[0.055, 0.062, 0.02, 16]} />
      </mesh>
      <mesh position={[cx + 0.06, headY + 0.085, cz]} material={mat("fanPlastic", 0.1, 0.1)} castShadow>
        <cylinderGeometry args={[0.014, 0.014, 0.03, 10]} />
      </mesh>
      {/* 三片扇叶 */}
      {[0, 1, 2].map((i) => (
        <group key={i} position={[cx - 0.065, headY, cz]} rotation={[0.5 + (i * Math.PI * 2) / 3, 0, 0]}>
          <mesh position={[0, 0.105, 0]} rotation={[0, 0.42, 0]} material={mat("fanPlastic", 0.2, 0.2)} castShadow>
            <boxGeometry args={[0.01, 0.125, 0.075]} />
          </mesh>
        </group>
      ))}
      {/* 笼圈 + 八根辐条 + 中心帽 */}
      {[frontX, cx - 0.02].map((x) => (
        <mesh key={x} position={[x, headY, cz]} rotation={[0, Math.PI / 2, 0]} castShadow>
          <torusGeometry args={[guardR, 0.0045, 6, 36]} />
          <meshStandardMaterial color="#9b978a" roughness={0.5} metalness={0.45} />
        </mesh>
      ))}
      <group position={[frontX, headY, cz]}>
        {[0, 1, 2, 3, 4, 5, 6, 7].map((i) => (
          <group key={i} rotation={[(i * Math.PI) / 4, 0, 0]}>
            <mesh position={[0, (0.045 + guardR) / 2, 0]} castShadow>
              <cylinderGeometry args={[0.0022, 0.0022, guardR - 0.045, 4]} />
              <meshStandardMaterial color="#9b978a" roughness={0.5} metalness={0.45} />
            </mesh>
          </group>
        ))}
      </group>
      <mesh position={[cx - 0.055, headY, cz]} rotation={[0, 0, Math.PI / 2]} material={mat("fanPlastic", 0.2, 0.2)} castShadow>
        <cylinderGeometry args={[0.042, 0.048, 0.05, 16]} />
      </mesh>
    </group>
  );
}

// ---------------- 东堂屋（据 11-28 手绘平面与实拍） ----------------

// 大衣橱：两侧褪色粉柜板 + 中间两扇白门、金属长拉手，贴东墙北段
function EastWardrobe() {
  const r = E.wardrobe;
  const w = r.x2 - r.x1;
  const d = r.z2 - r.z1;
  const cx = (r.x1 + r.x2) / 2;
  const cz = (r.z1 + r.z2) / 2;
  const h = 2.12;
  const doorH = h - 0.16;
  // 北→南：粉 0.34、白门 0.62、白门 0.62、粉 0.38
  const segs: { len: number; kind: "pink" | "white" }[] = [
    { len: 0.34, kind: "pink" },
    { len: 0.62, kind: "white" },
    { len: 0.62, kind: "white" },
    { len: 0.38, kind: "pink" },
  ];
  let zc = r.z1;
  const panels = segs.map((s) => {
    const p = { ...s, zc: zc + s.len / 2 };
    zc += s.len;
    return p;
  });
  const seamZ = panels[1].zc + panels[1].len / 2;
  return (
    <group>
      <mesh position={[cx, h / 2, cz]} material={mat("pinkPanel", d / 2, 1)} castShadow receiveShadow>
        <boxGeometry args={[w, h, d]} />
      </mesh>
      <mesh position={[cx, h - 0.025, cz]} material={mat("whiteLacquer", d / 2, 0.1)} castShadow>
        <boxGeometry args={[w + 0.02, 0.05, d + 0.02]} />
      </mesh>
      <mesh position={[cx, 0.03, cz]} material={mat("whiteLacquer", d / 2, 0.1)} castShadow>
        <boxGeometry args={[w + 0.01, 0.06, d + 0.01]} />
      </mesh>
      {panels.map((p) => (
        <mesh
          key={p.zc}
          position={[r.x1 - 0.008, 0.08 + doorH / 2, p.zc]}
          material={p.kind === "white" ? mat("whiteLacquer", 0.7, 1.9) : mat("pinkPanel", 0.4, 1.9)}
          castShadow
        >
          <boxGeometry args={[0.02, doorH, p.len - 0.01]} />
        </mesh>
      ))}
      {[-1, 1].map((s) => (
        <mesh key={s} position={[r.x1 - 0.035, 1.02, seamZ + s * 0.07]} material={mat("chrome")} castShadow>
          <boxGeometry args={[0.014, 0.2, 0.014]} />
        </mesh>
      ))}
    </group>
  );
}

// 双人床（据 11-28 实拍「东堂屋的床和壁画」）：白床架 + 印花床单；
// 床头两垛叠好的旧被（红底白点、粉花、枣红、米白…），被垛上靠两幅婚纱照；
// 床尾铺红底白点大被面，被子前压一只品红塑料袋
function EastBed() {
  const r = E.bed;
  const w = r.x2 - r.x1;
  const d = r.z2 - r.z1;
  const cx = (r.x1 + r.x2) / 2;
  const cz = (r.z1 + r.z2) / 2;
  const quilt = (qw: number, qh: number, qd: number) => new RoundedBoxGeometry(qw, qh, qd, 3, 0.04);
  const stacks = [
    { x: 5.9, z: -9.32, n: 5, rot0: 0.08 },
    { x: 6.56, z: -9.3, n: 6, rot0: -0.06 },
    { x: 7.02, z: -9.16, n: 3, rot0: 0.14 },
  ];
  type Cover = { kind: "mat"; key: "pinkQuilt" | "bedPrint" } | { kind: "color"; c: string };
  const covers: Cover[] = [
    { kind: "mat", key: "pinkQuilt" },
    { kind: "color", c: "#a3272e" },
    { kind: "mat", key: "bedPrint" },
    { kind: "color", c: "#bd5f78" },
    { kind: "color", c: "#d9cbc0" },
    { kind: "color", c: "#7e3743" },
  ];
  const frame = (x: number, yBase: number, zBase: number, fw: number, fh: number, tex: "photoSea" | "photoFlower", lean: number) => (
    <group position={[x, yBase, zBase]} rotation={[-lean, 0, 0]}>
      <mesh position={[0, fh / 2, 0]} material={mat("whiteLacquer", fw, fh)} castShadow receiveShadow>
        <boxGeometry args={[fw, fh, 0.035]} />
      </mesh>
      <mesh position={[0, fh / 2, 0.019]} material={mat(tex)}>
        <planeGeometry args={[fw - 0.09, fh - 0.09]} />
      </mesh>
    </group>
  );
  return (
    <group>
      <mesh position={[cx, 0.13, cz]} material={mat("whiteLacquer", w / 2, 1)} castShadow receiveShadow>
        <boxGeometry args={[w, 0.26, d]} />
      </mesh>
      <mesh position={[cx, 0.47, r.z1 + 0.035]} material={mat("whiteLacquer", w / 2, 0.5)} castShadow>
        <boxGeometry args={[w, 0.94, 0.07]} />
      </mesh>
      <mesh position={[cx, 0.35, cz + 0.02]} castShadow receiveShadow>
        <boxGeometry args={[w - 0.12, 0.18, d - 0.14]} />
        <meshStandardMaterial color={LINEN} roughness={0.95} />
      </mesh>
      <mesh position={[cx, 0.452, cz + 0.02]} material={mat("bedPrint", 0.95, 1)} castShadow receiveShadow>
        <boxGeometry args={[w - 0.1, 0.03, d - 0.16]} />
      </mesh>
      {/* 床尾红底白点大被面（中央大红心） */}
      <mesh geometry={quilt(w - 0.14, 0.06, 0.8)} position={[cx, 0.5, r.z2 - 0.42]} material={mat("redDotQuilt", 1, 1)} castShadow receiveShadow />
      {/* 床头的被垛 */}
      {stacks.map((st, si) =>
        Array.from({ length: st.n }, (_, i) => {
          const cov = covers[(si * 2 + i) % covers.length];
          const qw = 0.5 + ((i + si) % 3) * 0.03;
          const qd = 0.38 + ((i + 1) % 3) * 0.025;
          return (
            <mesh
              key={`q${si}-${i}`}
              geometry={quilt(qw, 0.095, qd)}
              position={[st.x + (((i % 2) * 2 - 1) * 0.012), 0.515 + i * 0.092, st.z + (i % 3) * 0.008]}
              rotation={[0, st.rot0 + ((i % 3) - 1) * 0.05, 0]}
              material={cov.kind === "mat" ? mat(cov.key, 1, 0.7) : undefined}
              castShadow
              receiveShadow
            >
              {cov.kind === "color" ? <meshStandardMaterial color={cov.c} roughness={0.9} /> : null}
            </mesh>
          );
        })
      )}
      {/* 被垛上靠墙的婚纱照：大的在后，小的在前搭在大框上 */}
      {frame(6.02, 0.93, -9.24, 0.92, 0.68, "photoSea", 0.5)}
      {frame(6.6, 1.02, -9.33, 0.6, 0.5, "photoFlower", 0.42)}
      {/* 被前压着的品红塑料袋 */}
      <group position={[6.92, 0.53, -8.46]} rotation={[0, 0.5, 0]}>
        <mesh scale={[0.17, 0.09, 0.14]} rotation={[0.3, 0.2, 0.1]} castShadow>
          <icosahedronGeometry args={[1, 0]} />
          <meshStandardMaterial color="#d44a8c" roughness={0.2} transparent opacity={0.55} flatShading side={THREE.DoubleSide} />
        </mesh>
        <mesh position={[0.12, -0.005, 0.04]} scale={[0.11, 0.07, 0.09]} rotation={[0.1, 0.8, 0.4]} castShadow>
          <icosahedronGeometry args={[1, 0]} />
          <meshStandardMaterial color="#e0609c" roughness={0.22} transparent opacity={0.5} flatShading side={THREE.DoubleSide} />
        </mesh>
        <mesh position={[-0.1, -0.015, -0.02]} scale={[0.12, 0.06, 0.1]} rotation={[0.5, 0.4, 0.2]} castShadow>
          <icosahedronGeometry args={[1, 0]} />
          <meshStandardMaterial color="#c23a78" roughness={0.24} transparent opacity={0.55} flatShading side={THREE.DoubleSide} />
        </mesh>
        <mesh position={[0.24, -0.01, -0.06]} scale={[0.09, 0.05, 0.08]} rotation={[0.2, 1.1, 0.3]} castShadow>
          <icosahedronGeometry args={[1, 0]} />
          <meshStandardMaterial color="#db5a94" roughness={0.24} transparent opacity={0.46} flatShading side={THREE.DoubleSide} />
        </mesh>
      </group>
    </group>
  );
}

// 胶囊形玻璃茶几（据 11-28 实拍「东堂屋的沙发效果」）：厚玻璃台面 + 下层玻璃板；
// 四条车木转腿（车出鼓肚罗纹），腿顶、脚底各一道镀铬箍
function GlassCoffeeTable() {
  const r = E.coffee;
  const w = r.x2 - r.x1;
  const d = r.z2 - r.z1;
  const cx = (r.x1 + r.x2) / 2;
  const cz = (r.z1 + r.z2) / 2;
  const capR = d / 2;
  const straight = w - d;
  const topY = 0.45;
  const legGeo = useMemo(() => {
    const pts: [number, number][] = [
      [0.004, 0],
      [0.042, 0],
      [0.05, 0.012],
      [0.041, 0.032],
      [0.031, 0.062],
      [0.029, 0.092],
      [0.041, 0.122],
      [0.051, 0.152],
      [0.053, 0.19],
      [0.046, 0.23],
      [0.037, 0.27],
      [0.031, 0.31],
      [0.037, 0.35],
      [0.045, 0.385],
      [0.041, 0.412],
      [0.035, 0.432],
    ];
    return new THREE.LatheGeometry(
      pts.map(([x, y]) => new THREE.Vector2(x, y)),
      18
    );
  }, []);
  return (
    <group>
      <mesh position={[cx, topY, cz]} material={mat("glassClear")} receiveShadow>
        <boxGeometry args={[straight, 0.012, d]} />
      </mesh>
      {[-1, 1].map((s) => (
        <mesh key={s} position={[cx + (s * straight) / 2, topY, cz]} material={mat("glassClear")} receiveShadow>
          <cylinderGeometry args={[capR, capR, 0.012, 36]} />
        </mesh>
      ))}
      <mesh position={[cx, 0.31, cz]} material={mat("glassClear")} receiveShadow>
        <boxGeometry args={[1.22, 0.01, 0.38]} />
      </mesh>
      {[
        [-1, -1],
        [-1, 1],
        [1, -1],
        [1, 1],
      ].map(([sx, sz]) => (
        <group key={`${sx}${sz}`} position={[cx + sx * 0.62, 0, cz + sz * 0.2]}>
          <mesh geometry={legGeo} material={mat("woodPolish", 0.24, 0.24)} castShadow receiveShadow />
          <mesh position={[0, 0.435, 0]} material={mat("chrome")} castShadow>
            <cylinderGeometry args={[0.046, 0.048, 0.02, 14]} />
          </mesh>
          <mesh position={[0, 0.024, 0]} material={mat("chrome")} castShadow>
            <cylinderGeometry args={[0.051, 0.053, 0.032, 14]} />
          </mesh>
        </group>
      ))}
      {/* 上下两层摆东西（据 11-28 批注「茶几上下两层放点东西」）：
          上层——木茶盘 + 白瓷茶壶两只茶杯、水果盘、遥控器；下层——旧杂志、报纸、纸巾盒 */}
      <group>
        {/* 木茶盘 */}
        <mesh position={[cx - 0.26, 0.462, cz - 0.02]} material={mat("woodPolish", 0.16, 0.16)} castShadow>
          <cylinderGeometry args={[0.155, 0.15, 0.014, 28]} />
        </mesh>
        {/* 白瓷茶壶：壶身 + 壶盖 + 壶嘴 + 壶把 */}
        <mesh position={[cx - 0.24, 0.535, cz - 0.05]} scale={[1, 0.8, 1]} material={mat("whiteLacquer", 0.1, 0.1)} castShadow>
          <sphereGeometry args={[0.085, 20, 16]} />
        </mesh>
        <mesh position={[cx - 0.24, 0.61, cz - 0.05]} material={mat("whiteLacquer", 0.05, 0.02)}>
          <cylinderGeometry args={[0.045, 0.05, 0.014, 18]} />
        </mesh>
        <mesh position={[cx - 0.24, 0.623, cz - 0.05]} material={mat("whiteLacquer", 0.02, 0.02)}>
          <sphereGeometry args={[0.014, 10, 8]} />
        </mesh>
        <mesh position={[cx - 0.15, 0.555, cz - 0.05]} rotation={[0, 0, -1.05]} material={mat("whiteLacquer", 0.03, 0.06)} castShadow>
          <cylinderGeometry args={[0.014, 0.02, 0.12, 10]} />
        </mesh>
        <mesh position={[cx - 0.335, 0.55, cz - 0.05]} rotation={[0, 0, 0.35]} material={mat("whiteLacquer", 0.03, 0.03)} castShadow>
          <torusGeometry args={[0.055, 0.009, 6, 14, Math.PI]} />
        </mesh>
        {/* 两只茶杯（带碟） */}
        {[
          [cx - 0.4, cz + 0.055, 0.2],
          [cx - 0.17, cz + 0.075, -0.15],
        ].map(([ux, uz, ry], i) => (
          <group key={`cup${i}`} position={[ux, 0, uz]} rotation={[0, ry, 0]}>
            <mesh position={[0, 0.474, 0]} material={mat("whiteLacquer", 0.05, 0.05)} castShadow>
              <cylinderGeometry args={[0.042, 0.036, 0.008, 18]} />
            </mesh>
            <mesh position={[0, 0.5, 0]} material={mat("whiteLacquer", 0.04, 0.03)} castShadow>
              <cylinderGeometry args={[0.031, 0.026, 0.045, 16]} />
            </mesh>
            <mesh position={[0.033, 0.5, 0]} rotation={[0, 0, 0.2]} material={mat("whiteLacquer", 0.02, 0.02)}>
              <torusGeometry args={[0.018, 0.006, 5, 10, Math.PI * 1.2]} />
            </mesh>
          </group>
        ))}
        {/* 水果盘 + 四只橘子 */}
        <mesh position={[cx + 0.48, 0.465, cz - 0.06]} material={mat("whiteLacquer", 0.11, 0.11)} castShadow>
          <cylinderGeometry args={[0.105, 0.09, 0.022, 24]} />
        </mesh>
        {[
          [-0.045, -0.02],
          [0.045, -0.02],
          [-0.02, 0.045],
          [0.035, 0.05],
        ].map(([dx, dz], i) => (
          <mesh key={`orange${i}`} position={[cx + 0.48 + dx, 0.505, cz - 0.06 + dz]} castShadow>
            <sphereGeometry args={[0.037, 12, 10]} />
            <meshStandardMaterial color={i % 2 ? "#cf7a24" : "#d98a2c"} roughness={0.75} />
          </mesh>
        ))}
        {/* 遥控器 */}
        <mesh position={[cx + 0.18, 0.463, cz + 0.22]} rotation={[0, 0.28, 0]} castShadow>
          <boxGeometry args={[0.045, 0.014, 0.15]} />
          <meshStandardMaterial color="#2e2d2a" roughness={0.6} />
        </mesh>

        {/* 下层：旧杂志一摞 */}
        {[
          { y: 0.322, ry: 0.16, c: "#c9d2c6" },
          { y: 0.33, ry: -0.09, c: "#d8c4bd" },
          { y: 0.338, ry: 0.04, c: "#e2dcc8" },
        ].map((b, i) => (
          <mesh key={`mag${i}`} position={[cx + 0.12, b.y, cz - 0.02]} rotation={[0, b.ry, 0]} castShadow>
            <boxGeometry args={[0.24, 0.008, 0.18]} />
            <meshStandardMaterial color={b.c} roughness={0.9} />
          </mesh>
        ))}
        {/* 折起来的旧报纸 */}
        <mesh position={[cx - 0.26, 0.319, cz + 0.1]} rotation={[0, -0.4, 0]} castShadow>
          <boxGeometry args={[0.28, 0.007, 0.2]} />
          <meshStandardMaterial color="#d4ccb2" roughness={0.95} />
        </mesh>
        <mesh position={[cx - 0.28, 0.324, cz + 0.045]} rotation={[0, -0.4, 0]}>
          <boxGeometry args={[0.2, 0.002, 0.03]} />
          <meshStandardMaterial color="#8f8871" roughness={0.95} />
        </mesh>
        {/* 纸巾盒 */}
        <mesh position={[cx - 0.2, 0.345, cz - 0.13]} rotation={[0, 0.12, 0]} material={mat("whiteLacquer", 0.1, 0.06)} castShadow>
          <boxGeometry args={[0.2, 0.06, 0.12]} />
        </mesh>
        <mesh position={[cx - 0.2, 0.377, cz - 0.13]} rotation={[0, 0.12, 0]}>
          <boxGeometry args={[0.09, 0.004, 0.03]} />
          <meshStandardMaterial color="#c9b9a6" roughness={0.9} />
        </mesh>
      </group>
    </group>
  );
}

// 西南角搪瓷脸盆架（据 11-28 批注：门口不放橱柜，墙角放一个洗脸盆架子）：
// 掉漆墨绿钢管架 + 白底蓝沿搪瓷盆
function WashbasinStand() {
  const r = E.basin;
  const cx = (r.x1 + r.x2) / 2;
  const cz = (r.z1 + r.z2) / 2;
  const ringY = 0.78;
  const legLen = 0.783;
  const splay = 0.058;
  const legs: [number, number][] = [
    [-1, -1],
    [-1, 1],
    [1, -1],
    [1, 1],
  ];
  return (
    <group position={[cx, 0, cz]}>
      {legs.map(([sx, sz]) => (
        <group key={`${sx}${sz}`} position={[sx * 0.19, 0, sz * 0.19]} rotation={[-sz * splay, 0, sx * splay]}>
          <mesh position={[0, legLen / 2, 0]} castShadow>
            <cylinderGeometry args={[0.011, 0.014, legLen, 8]} />
            <meshStandardMaterial color="#35574a" roughness={0.55} metalness={0.35} />
          </mesh>
        </group>
      ))}
      {[ringY, 0.42].map((y, i) => (
        <mesh key={y} position={[0, y, 0]} rotation={[-Math.PI / 2, 0, 0]} castShadow>
          <torusGeometry args={[i === 0 ? 0.163 : 0.174, 0.011, 8, 28]} />
          <meshStandardMaterial color="#35574a" roughness={0.55} metalness={0.35} />
        </mesh>
      ))}
      {/* 搪瓷盆：白底、蓝沿，盆里见一点旧水垢 */}
      <mesh position={[0, 0.845, 0]} castShadow receiveShadow>
        <cylinderGeometry args={[0.176, 0.148, 0.13, 32]} />
        <meshStandardMaterial color="#e9e3d4" roughness={0.3} metalness={0.04} />
      </mesh>
      <mesh position={[0, 0.906, 0]} rotation={[-Math.PI / 2, 0, 0]}>
        <torusGeometry args={[0.172, 0.011, 8, 32]} />
        <meshStandardMaterial color="#2c4d78" roughness={0.32} metalness={0.1} />
      </mesh>
      <mesh position={[0, 0.902, 0]} rotation={[-Math.PI / 2, 0, 0]}>
        <circleGeometry args={[0.166, 32]} />
        <meshStandardMaterial color="#cfc7b2" roughness={0.42} metalness={0.04} />
      </mesh>
      {/* 搭在盆架边上的旧毛巾 */}
      <mesh position={[0.02, ringY - 0.12, 0.188]} rotation={[0.06, 0.3, 0]} castShadow>
        <boxGeometry args={[0.24, 0.26, 0.018]} />
        <meshStandardMaterial color="#b9a98e" roughness={0.95} />
      </mesh>
    </group>
  );
}

// 衣帽架（据实拍：深褐木三脚架 + 立柱 + 三层挂臂，靠在东南角窗前）
function CoatRack() {
  const r = E.coatRack;
  const cx = (r.x1 + r.x2) / 2;
  const cz = (r.z1 + r.z2) / 2;
  const tiers = [0.98, 1.3, 1.56];
  return (
    <group position={[cx, 0, cz]}>
      <mesh position={[0, 0.89, 0]} material={mat("woodFurniture", 0.06, 1.8)} castShadow>
        <cylinderGeometry args={[0.021, 0.024, 1.78, 10]} />
      </mesh>
      <mesh position={[0, 1.79, 0]} material={mat("woodFurniture", 0.05, 0.05)} castShadow>
        <sphereGeometry args={[0.032, 10, 8]} />
      </mesh>
      {[0, 1, 2].map((i) => (
        <group key={`l${i}`} rotation={[0, (i * Math.PI * 2) / 3 + 0.4, 0]}>
          <mesh position={[0.12, 0.31, 0]} rotation={[0, 0, 0.37]} material={mat("woodFurniture", 0.05, 0.7)} castShadow>
            <cylinderGeometry args={[0.013, 0.017, 0.68, 8]} />
          </mesh>
          <mesh position={[0.06, 0.61, 0]} material={mat("woodFurniture", 0.1, 0.05)} castShadow>
            <boxGeometry args={[0.12, 0.028, 0.028]} />
          </mesh>
        </group>
      ))}
      {tiers.map((y) => (
        <group key={y}>
          {[0, 1, 2].map((i) => (
            <group key={i} rotation={[0, (i * Math.PI * 2) / 3 + 0.5, 0]}>
              <mesh
                position={[0.08, y + 0.025, 0]}
                rotation={[0, 0, -Math.PI / 2 + 0.5]}
                material={mat("woodFurniture", 0.05, 0.18)}
                castShadow
              >
                <cylinderGeometry args={[0.009, 0.011, 0.18, 8]} />
              </mesh>
              <mesh position={[0.155, y + 0.068, 0]} material={mat("woodFurniture", 0.03, 0.03)} castShadow>
                <sphereGeometry args={[0.014, 8, 6]} />
              </mesh>
            </group>
          ))}
        </group>
      ))}
    </group>
  );
}

// 床脚的红旗毯（实拍：正红绒面，四角金团花）
function RedMat() {
  const r = E.mat;
  return (
    <mesh
      rotation={[-Math.PI / 2, 0, 0]}
      position={[(r.x1 + r.x2) / 2, 0.003, (r.z1 + r.z2) / 2]}
      material={mat("redMat")}
      receiveShadow
    >
      <planeGeometry args={[r.x2 - r.x1, r.z2 - r.z1]} />
    </mesh>
  );
}

// 东堂屋深枣红瓷砖踢脚线（据实拍：窗下与墙角一圈约 9 cm）
function Skirting() {
  const x1 = 1.95;
  const x2 = GABLE_X - SKIN / 2;
  const z1 = -9.61;
  const z2 = -5.33;
  const h = 0.09;
  const t = 0.012;
  const segs = [
    { x1, z1, x2, z2: z1 + t },
    { x1, z1: z2 - t, x2, z2 },
    { x1: x2 - t, z1, x2, z2 },
    { x1, z1, x2: x1 + t, z2: I_DOOR_Z1 },
    { x1, z1: I_DOOR_Z2, x2: x1 + t, z2 },
  ];
  return (
    <group>
      {segs.map((s, i) => (
        <mesh key={i} position={[(s.x1 + s.x2) / 2, h / 2, (s.z1 + s.z2) / 2]} material={mat("skirting")} castShadow receiveShadow>
          <boxGeometry args={[s.x2 - s.x1, h, s.z2 - s.z1]} />
        </mesh>
      ))}
    </group>
  );
}

// 东堂屋北墙的娃娃壁画（据 11-28 实拍「东堂屋的床和壁画」）：
// 床头两张同样大的粉红底 BABY 娃娃海报（11-28 批注「左右两边的图画一样大」），中间夹一条窄红对联
function EastWallMural() {
  const z = BACK_Z + SKIN / 2 + 0.004;
  return (
    <group>
      <mesh position={[5.86, 2.02, z]} material={mat("babyPoster")}>
        <planeGeometry args={[1.06, 0.88]} />
      </mesh>
      <mesh position={[6.56, 2.0, z]}>
        <planeGeometry args={[0.16, 0.54]} />
        <meshStandardMaterial color="#9a2d21" roughness={0.92} />
      </mesh>
      <mesh position={[6.56, 2.17, z + 0.001]} rotation={[0, 0, Math.PI / 4]}>
        <planeGeometry args={[0.085, 0.085]} />
        <meshStandardMaterial color="#c9a24e" roughness={0.6} />
      </mesh>
      {/* 右侧海报与左侧同大（据 11-28 批注「左右两边的图画一样大（放大右侧的图画）」），左缘让开中间红对联 */}
      <mesh position={[7.22, 2.02, z]} material={mat("babyPoster")}>
        <planeGeometry args={[1.06, 0.88]} />
      </mesh>
    </group>
  );
}

// 东堂屋吊顶的彩色纸拉花（据 11-28 实拍「东堂屋的吊顶」）：
// 从吊灯圆座向四周墙面放射的纸花串，纸色日晒发旧；灯座旁挂几团彩纸花
function EastCeilingDecor() {
  const lampX = (PART_X[PART_X.length - 1] + HOUSE_WIDTH / 2) / 2;
  const zc = (IN_Z0 + IN_Z1) / 2;
  const ends: [number, number][] = [
    [2.1, -9.52],
    [5.3, -9.56],
    [8.55, -9.52],
    [2.1, -5.44],
    [5.3, -5.4],
    [8.55, -5.44],
    [1.99, -7.5],
    [8.62, -7.5],
  ];
  const palette = ["#a85470", "#7c9160", "#b3945a", "#8a5a80", "#a04c3e", "#b17852", "#5c7796"];
  const poms: { x: number; z: number; drop: number; r: number; c: string }[] = [
    { x: -0.16, z: 0.1, drop: 0.3, r: 0.12, c: "#a85470" },
    { x: 0.18, z: -0.08, drop: 0.36, r: 0.1, c: "#b3945a" },
    { x: 0.05, z: 0.22, drop: 0.45, r: 0.09, c: "#7c9160" },
    { x: -0.12, z: -0.2, drop: 0.24, r: 0.13, c: "#8a5a80" },
  ];
  return (
    <group>
      {ends.map(([x1, z1], si) =>
        Array.from({ length: 17 }, (_, i) => {
          const t = (i + 0.5) / 17;
          const sag = Math.sin(Math.PI * t) * 0.15;
          return (
            <mesh
              key={`flag-${si}-${i}`}
              position={[lampX + (x1 - lampX) * t, CEIL - 0.03 - sag, zc + (z1 - zc) * t]}
              rotation={[-Math.PI / 2, 0, (si * 0.7 + i * 0.55) % Math.PI]}
            >
              <planeGeometry args={[0.082, 0.082]} />
              <meshStandardMaterial color={palette[(si * 2 + i) % palette.length]} roughness={0.95} side={THREE.DoubleSide} />
            </mesh>
          );
        })
      )}
      {poms.map((p, i) => (
        <group key={`pom${i}`} position={[lampX + p.x, 0, zc + p.z]}>
          <mesh position={[0, CEIL - (p.drop + p.r) / 2, 0]}>
            <cylinderGeometry args={[0.0035, 0.0035, p.drop + p.r, 5]} />
            <meshStandardMaterial color="#7a7468" roughness={0.9} />
          </mesh>
          <mesh position={[0, CEIL - p.drop - p.r, 0]} rotation={[i * 0.6, i * 0.9, 0]}>
            <icosahedronGeometry args={[p.r, 0]} />
            <meshStandardMaterial color={p.c} roughness={0.98} flatShading />
          </mesh>
        </group>
      ))}
    </group>
  );
}

// —— 北屋里间屋（中间一间，据 11-28 手绘「里间屋」与同日实拍）——
// 西北单人床 + 北墙浅蓝印花布、西墙电脑桌 + 折椅、东北杂物角、东墙煤炉、
// 东南角盆架、西南橱柜（上三抽下对开门放碗筷）、正南揉面板（比橱柜矮 40 cm）、
// 东南水缸；地面仍是原来的水泥/砖地，本次不铺砖。

// 西北单人床：深色老漆木框、白床裙、蓝白格床单，床头朝西；
// 床头白枕 + 蓝花枕，床中叠橙/灰/枣红三床旧毯，枕头边坐一只布熊；
// 床后北墙用木杆挂一块浅蓝印花布（旧床单当墙围）
function MiddleBed() {
  const r = M.bed;
  const w = r.x2 - r.x1;
  const d = r.z2 - r.z1;
  const cx = (r.x1 + r.x2) / 2;
  const cz = (r.z1 + r.z2) / 2;
  const headX = r.x1 + 0.04;
  return (
    <group>
      <mesh position={[cx, 0.26, cz]} material={mat("woodTable", w / 2, d / 2)} castShadow receiveShadow>
        <boxGeometry args={[w, 0.2, d]} />
      </mesh>
      {[
        [-1, -1],
        [-1, 1],
        [1, -1],
        [1, 1],
      ].map(([sx, sz]) => (
        <mesh
          key={`${sx}${sz}`}
          position={[cx + sx * (w / 2 - 0.06), 0.08, cz + sz * (d / 2 - 0.06)]}
          material={mat("woodTable", 0.04, 0.08)}
          castShadow
        >
          <boxGeometry args={[0.07, 0.16, 0.07]} />
        </mesh>
      ))}
      <mesh position={[cx, 0.2, cz]}>
        <boxGeometry args={[w - 0.02, 0.24, d - 0.01]} />
        <meshStandardMaterial color="#e2dbcc" roughness={0.96} />
      </mesh>
      <mesh position={[cx, 0.4, cz]} castShadow receiveShadow>
        <boxGeometry args={[w - 0.08, 0.16, d - 0.07]} />
        <meshStandardMaterial color={LINEN} roughness={0.97} />
      </mesh>
      <mesh position={[cx, 0.505, cz]} material={mat("plaidBlue", 2.4, 1.5)} castShadow receiveShadow>
        <boxGeometry args={[w + 0.02, 0.045, d + 0.02]} />
      </mesh>
      {/* 床单垂边：南侧一条、床尾（东）一条 */}
      <mesh position={[cx, 0.44, r.z2 + 0.012]} material={mat("plaidBlue", 2.2, 0.16)} castShadow>
        <boxGeometry args={[w + 0.02, 0.15, 0.02]} />
      </mesh>
      <mesh position={[r.x2 + 0.012, 0.45, cz]} material={mat("plaidBlue", 1.3, 0.16)} castShadow>
        <boxGeometry args={[0.02, 0.14, d]} />
      </mesh>
      {/* 床头板贴西墙 */}
      <mesh position={[headX, 0.63, cz]} material={mat("woodTable", 0.03, 0.46)} castShadow>
        <boxGeometry args={[0.075, 0.9, d - 0.02]} />
      </mesh>
      <mesh position={[headX, 1.09, cz]} material={mat("woodTable", 0.05, d / 2)} castShadow>
        <boxGeometry args={[0.1, 0.05, d + 0.02]} />
      </mesh>
      {/* 枕头：白枕 + 蓝花枕 */}
      <mesh position={[r.x1 + 0.36, 0.59, cz]} rotation={[0, 0.04, 0]} castShadow>
        <boxGeometry args={[0.4, 0.14, 0.6]} />
        <meshStandardMaterial color="#e9e3d4" roughness={0.97} />
      </mesh>
      <mesh position={[r.x1 + 0.34, 0.68, cz + 0.03]} rotation={[0.12, 0.1, 0.03]} material={mat("bedPrint", 1.2, 1.4)} castShadow>
        <boxGeometry args={[0.42, 0.16, 0.52]} />
      </mesh>
      {/* 叠着的旧毯：橙、灰、枣红 */}
      {[
        { y: 0.56, x: 0.42, z: 0.06, w: 0.58, d: 0.84, h: 0.06, c: "#b96f38", ry: 0.05 },
        { y: 0.62, x: 0.38, z: -0.02, w: 0.52, d: 0.78, h: 0.055, c: "#9a9488", ry: -0.06 },
        { y: 0.675, x: 0.34, z: 0.05, w: 0.48, d: 0.72, h: 0.05, c: "#7c2a22", ry: 0.09 },
      ].map((b, i) => (
        <mesh key={i} geometry={new RoundedBoxGeometry(b.w, b.h, b.d, 3, 0.02)} position={[cx + b.x, b.y, cz + b.z]} rotation={[0, b.ry, 0]} castShadow>
          <meshStandardMaterial color={b.c} roughness={0.97} />
        </mesh>
      ))}
      {/* 布熊坐在枕头边 */}
      <group position={[r.x1 + 0.95, 0.545, cz - 0.16]} rotation={[0, -0.5, 0]}>
        <mesh position={[0, 0.09, 0]} scale={[0.095, 0.105, 0.085]} castShadow>
          <sphereGeometry args={[1, 12, 10]} />
          <meshStandardMaterial color="#8a6647" roughness={0.98} />
        </mesh>
        <mesh position={[0, 0.225, 0]} scale={[0.072, 0.068, 0.066]} castShadow>
          <sphereGeometry args={[1, 12, 10]} />
          <meshStandardMaterial color="#8f6a4a" roughness={0.98} />
        </mesh>
        {[-1, 1].map((s) => (
          <mesh key={s} position={[s * 0.052, 0.278, -0.01]} scale={[0.028, 0.028, 0.016]}>
            <sphereGeometry args={[1, 8, 6]} />
            <meshStandardMaterial color="#7c5a3c" roughness={0.98} />
          </mesh>
        ))}
        <mesh position={[0, 0.208, 0.058]} scale={[0.03, 0.024, 0.02]}>
          <sphereGeometry args={[1, 8, 6]} />
          <meshStandardMaterial color="#c9ac86" roughness={0.98} />
        </mesh>
        <mesh position={[0, 0.216, 0.076]} scale={[0.012, 0.01, 0.008]}>
          <sphereGeometry args={[1, 6, 5]} />
          <meshStandardMaterial color="#2e2a26" roughness={0.6} />
        </mesh>
        {[-1, 1].map((s) => (
          <mesh key={`e${s}`} position={[s * 0.026, 0.238, 0.056]} scale={[0.008, 0.01, 0.006]}>
            <sphereGeometry args={[1, 6, 5]} />
            <meshStandardMaterial color="#241f1b" roughness={0.5} />
          </mesh>
        ))}
        {[-1, 1].map((s) => (
          <mesh key={`a${s}`} position={[s * 0.1, 0.09, 0.01]} rotation={[0, 0, s * 0.5]} scale={[0.028, 0.07, 0.03]} castShadow>
            <sphereGeometry args={[1, 8, 6]} />
            <meshStandardMaterial color="#8a6647" roughness={0.98} />
          </mesh>
        ))}
        {[-1, 1].map((s) => (
          <mesh key={`l${s}`} position={[s * 0.05, 0.025, 0.07]} rotation={[1.1, 0, 0]} scale={[0.032, 0.06, 0.03]} castShadow>
            <sphereGeometry args={[1, 8, 6]} />
            <meshStandardMaterial color="#8a6647" roughness={0.98} />
          </mesh>
        ))}
      </group>
      {/* 北墙：挂布杆 + 浅蓝印花布 */}
      <mesh position={[cx, 2.14, BACK_Z + SKIN / 2 + 0.014]} rotation={[0, 0, Math.PI / 2]} material={mat("metal", 0.01, 0.2)}>
        <cylinderGeometry args={[0.011, 0.011, w - 0.04, 8]} />
      </mesh>
      <mesh position={[cx, 1.45, BACK_Z + SKIN / 2 + 0.006]} material={mat("blueCloth", 1.6, 1.35)} castShadow>
        <boxGeometry args={[w - 0.06, 1.36, 0.008]} />
      </mesh>
    </group>
  );
}

// 西墙黑色老电脑桌（桌板 1.25×0.48、台面高 0.72）：顶架两层、银灰 CRT、
// 红电话、书和喇叭；桌下滑轨键盘、桌下主机塔，背后白/黑两根电线；
// 西墙挂一副红底黄字的对联；桌前一把铁框折椅面朝桌
function MiddleComputer() {
  const r = M.computer;
  const w = r.x2 - r.x1;
  const d = r.z2 - r.z1;
  const cx = (r.x1 + r.x2) / 2;
  const cz = (r.z1 + r.z2) / 2;
  const topY = 0.705;
  const backX = r.x1 + 0.02;
  const dark = "#2f2b26";
  const cableA = new THREE.CatmullRomCurve3([
    new THREE.Vector3(cx + 0.12, topY + 0.12, cz + 0.2),
    new THREE.Vector3(r.x1 + 0.1, topY + 0.04, cz + 0.18),
    new THREE.Vector3(r.x1 + 0.05, 0.5, cz + 0.16),
    new THREE.Vector3(r.x1 + 0.06, 0.06, cz + 0.1),
    new THREE.Vector3(r.x1 + 0.3, 0.03, cz + 0.4),
  ]);
  const cableB = new THREE.CatmullRomCurve3([
    new THREE.Vector3(cx + 0.02, topY + 0.1, cz + 0.3),
    new THREE.Vector3(r.x1 + 0.08, topY - 0.1, cz + 0.32),
    new THREE.Vector3(r.x1 + 0.05, 0.35, cz + 0.44),
    new THREE.Vector3(r.x1 + 0.18, 0.03, cz + 0.52),
  ]);
  return (
    <group>
      {/* 桌板、黑包边、金属桌腿 */}
      <mesh position={[cx, topY, cz]} material={mat("woodTable", d / 2, w / 2)} castShadow receiveShadow>
        <boxGeometry args={[w, 0.04, d]} />
      </mesh>
      <mesh position={[cx, topY - 0.026, cz]}>
        <boxGeometry args={[w + 0.01, 0.014, d + 0.01]} />
        <meshStandardMaterial color={dark} roughness={0.5} metalness={0.2} />
      </mesh>
      {[
        [-1, -1],
        [-1, 1],
        [1, -1],
        [1, 1],
      ].map(([sx, sz]) => (
        <mesh
          key={`lg${sx}${sz}`}
          position={[cx + sx * (w / 2 - 0.03), (topY - 0.03) / 2, cz + sz * (d / 2 - 0.03)]}
        >
          <boxGeometry args={[0.035, topY - 0.03, 0.035]} />
          <meshStandardMaterial color={dark} roughness={0.55} metalness={0.35} />
        </mesh>
      ))}
      {/* 键盘托与键盘 */}
      <mesh position={[cx + 0.06, 0.585, cz + 0.12]} material={mat("woodTable", 0.18, 0.3)} castShadow>
        <boxGeometry args={[0.34, 0.018, 0.6]} />
      </mesh>
      <mesh position={[cx + 0.06, 0.6, cz + 0.12]} rotation={[0, 0.02, 0]}>
        <boxGeometry args={[0.24, 0.02, 0.4]} />
        <meshStandardMaterial color="#26241f" roughness={0.6} />
      </mesh>
      <mesh position={[cx + 0.06, 0.612, cz + 0.1]}>
        <boxGeometry args={[0.19, 0.004, 0.16]} />
        <meshStandardMaterial color="#cfc9ba" roughness={0.8} />
      </mesh>
      {/* 顶架：背板、侧板、顶板、搁板 */}
      <mesh position={[backX, topY + 0.37, cz]} material={mat("woodTable", d / 2, 0.37)} castShadow>
        <boxGeometry args={[0.02, 0.74, d - 0.04]} />
      </mesh>
      {[-1, 1].map((s) => (
        <mesh key={`hs${s}`} position={[r.x1 + 0.13, topY + 0.37, cz + s * (d / 2 - 0.02)]} material={mat("woodTable", 0.11, 0.37)} castShadow>
          <boxGeometry args={[0.22, 0.74, 0.022]} />
        </mesh>
      ))}
      <mesh position={[r.x1 + 0.13, topY + 0.745, cz]} material={mat("woodTable", 0.12, d / 2)} castShadow>
        <boxGeometry args={[0.24, 0.025, d - 0.02]} />
      </mesh>
      <mesh position={[r.x1 + 0.11, topY + 0.46, cz]} material={mat("woodTable", 0.1, d / 2)} castShadow>
        <boxGeometry args={[0.2, 0.018, d - 0.06]} />
      </mesh>
      {/* 液晶显示器（薄屏，屏幕朝东、在电脑桌上居中；据 11-28 批注「电脑屏幕是液晶显示屏，很薄，不是大盒子」） */}
      <group position={[cx + 0.02, topY, cz]}>
        <mesh position={[0, 0.008, 0]} castShadow>
          <boxGeometry args={[0.22, 0.016, 0.19]} />
          <meshStandardMaterial color="#a7a49a" roughness={0.55} metalness={0.25} />
        </mesh>
        <mesh position={[-0.01, 0.075, 0]} castShadow>
          <boxGeometry args={[0.045, 0.12, 0.05]} />
          <meshStandardMaterial color="#8f8d84" roughness={0.5} metalness={0.3} />
        </mesh>
        <mesh position={[0, 0.3, 0]} castShadow receiveShadow>
          <boxGeometry args={[0.038, 0.31, 0.42]} />
          <meshStandardMaterial color="#3c3d3b" roughness={0.5} metalness={0.2} />
        </mesh>
        <mesh position={[0.021, 0.3, 0]}>
          <boxGeometry args={[0.004, 0.28, 0.39]} />
          <meshStandardMaterial color="#20272a" roughness={0.16} metalness={0.35} />
        </mesh>
        <mesh position={[0.024, 0.36, -0.07]} rotation={[0, 0, -0.35]}>
          <boxGeometry args={[0.001, 0.07, 0.2]} />
          <meshStandardMaterial color="#9aa9ad" roughness={0.25} metalness={0.45} transparent opacity={0.3} />
        </mesh>
      </group>
      {/* 搁板上：红电话、几本书、喇叭 */}
      <group position={[r.x1 + 0.12, topY + 0.485, cz - 0.32]}>
        <mesh position={[0, 0.03, 0]} castShadow>
          <boxGeometry args={[0.16, 0.055, 0.2]} />
          <meshStandardMaterial color="#a52a22" roughness={0.42} />
        </mesh>
        <mesh position={[0, 0.082, 0]} castShadow>
          <boxGeometry args={[0.06, 0.03, 0.22]} />
          <meshStandardMaterial color="#94231c" roughness={0.4} />
        </mesh>
        <mesh position={[0.02, 0.06, 0.02]}>
          <boxGeometry args={[0.07, 0.004, 0.09]} />
          <meshStandardMaterial color="#d8d2c2" roughness={0.6} />
        </mesh>
      </group>
      <mesh position={[r.x1 + 0.11, topY + 0.565, cz + 0.34]} rotation={[0, 0, -0.05]} castShadow>
        <boxGeometry args={[0.05, 0.2, 0.14]} />
        <meshStandardMaterial color="#c9a13a" roughness={0.85} />
      </mesh>
      <mesh position={[r.x1 + 0.11, topY + 0.55, cz + 0.48]} rotation={[0, 0, 0.08]} castShadow>
        <boxGeometry args={[0.045, 0.17, 0.12]} />
        <meshStandardMaterial color="#5a7a5a" roughness={0.85} />
      </mesh>
      <mesh position={[r.x1 + 0.12, topY + 0.41, cz + 0.48]} castShadow>
        <boxGeometry args={[0.12, 0.16, 0.1]} />
        <meshStandardMaterial color="#8f8b80" roughness={0.7} />
      </mesh>
      <mesh position={[r.x1 + 0.12, topY + 0.42, cz + 0.432]}>
        <boxGeometry args={[0.08, 0.1, 0.004]} />
        <meshStandardMaterial color="#5e5a52" roughness={0.8} />
      </mesh>
      {/* 桌面：搪瓷缸 + 黄皮书 */}
      <group position={[cx + 0.16, topY + 0.02, cz + 0.46]}>
        <mesh position={[0, 0.045, 0]} castShadow>
          <cylinderGeometry args={[0.038, 0.034, 0.09, 14]} />
          <meshStandardMaterial color="#e8e4d8" roughness={0.5} />
        </mesh>
        <mesh position={[0, 0.096, 0]}>
          <cylinderGeometry args={[0.039, 0.039, 0.012, 14]} />
          <meshStandardMaterial color="#3f7a44" roughness={0.5} />
        </mesh>
      </group>
      <mesh position={[cx + 0.12, topY + 0.012, cz + 0.62]} rotation={[0, 0.24, 0]} castShadow>
        <boxGeometry args={[0.16, 0.02, 0.22]} />
        <meshStandardMaterial color="#c9b23e" roughness={0.85} />
      </mesh>
      {/* 桌下主机塔（黑色，靠北端＝坐下时的右手边；据 11-28 批注「主机黑色放右边」） */}
      <group position={[r.x1 + 0.22, 0, r.z1 + 0.3]}>
        <mesh position={[0, 0.21, 0]} castShadow receiveShadow>
          <boxGeometry args={[0.2, 0.42, 0.36]} />
          <meshStandardMaterial color="#232426" roughness={0.55} metalness={0.25} />
        </mesh>
        <mesh position={[0.104, 0.21, 0]}>
          <boxGeometry args={[0.006, 0.36, 0.3]} />
          <meshStandardMaterial color="#17181a" roughness={0.5} metalness={0.2} />
        </mesh>
        <mesh position={[0.108, 0.33, 0]}>
          <boxGeometry args={[0.004, 0.02, 0.12]} />
          <meshStandardMaterial color="#3c3e42" roughness={0.45} metalness={0.4} />
        </mesh>
        <mesh position={[0.108, 0.24, -0.09]}>
          <boxGeometry args={[0.004, 0.016, 0.06]} />
          <meshStandardMaterial color="#3c3e42" roughness={0.45} metalness={0.4} />
        </mesh>
        <mesh position={[0.108, 0.13, 0]} rotation={[0, 0, Math.PI / 2]}>
          <cylinderGeometry args={[0.012, 0.012, 0.006, 10]} />
          <meshStandardMaterial color="#4b5a6a" roughness={0.4} metalness={0.5} />
        </mesh>
      </group>
      <mesh>
        <tubeGeometry args={[cableA, 32, 0.004, 6, false]} />
        <meshStandardMaterial color="#d9d4c6" roughness={0.7} />
      </mesh>
      <mesh>
        <tubeGeometry args={[cableB, 28, 0.0035, 5, false]} />
        <meshStandardMaterial color="#2b2a27" roughness={0.65} />
      </mesh>
      </group>
  );
}

// 电脑桌前的铁框折椅（坐面 0.34，靠背朝东、人面朝西）
function MiddleChair() {
  const r = M.chair;
  const w = r.x2 - r.x1;
  const d = r.z2 - r.z1;
  const cx = (r.x1 + r.x2) / 2;
  const cz = (r.z1 + r.z2) / 2;
  return (
    <group>
      <mesh position={[cx, 0.46, cz]} material={mat("woodPolish", w / 2, d / 2)} castShadow receiveShadow>
        <boxGeometry args={[w, 0.03, d]} />
      </mesh>
      {[
        [-1, -1],
        [-1, 1],
        [1, -1],
        [1, 1],
      ].map(([sx, sz]) => (
        <group key={`${sx}${sz}`} position={[cx + sx * (w / 2 - 0.03), 0, cz + sz * (d / 2 - 0.03)]} rotation={[sz * 0.1, 0, -sx * 0.08]}>
          <mesh position={[0, 0.23, 0]} castShadow>
            <boxGeometry args={[0.022, 0.46, 0.022]} />
            <meshStandardMaterial color="#5a5a52" roughness={0.5} metalness={0.4} />
          </mesh>
        </group>
      ))}
      {[-1, 1].map((s) => (
        <mesh key={`bp${s}`} position={[cx + w / 2 - 0.03, 0.66, cz + s * (d / 2 - 0.05)]} castShadow>
          <boxGeometry args={[0.024, 0.42, 0.024]} />
          <meshStandardMaterial color="#5a5a52" roughness={0.5} metalness={0.4} />
        </mesh>
      ))}
      <mesh position={[cx + w / 2 - 0.035, 0.8, cz]} rotation={[0, 0, 0.08]} material={mat("woodPolish", 0.02, d / 2)} castShadow>
        <boxGeometry args={[0.02, 0.16, d - 0.08]} />
      </mesh>
      <mesh position={[cx - w / 2 + 0.03, 0.2, cz]}>
        <boxGeometry args={[0.02, 0.02, d - 0.06]} />
        <meshStandardMaterial color="#5a5a52" roughness={0.5} metalness={0.4} />
      </mesh>
    </group>
  );
}

// 东北角杂物堆（据实拍）：矮桌摆两只搪瓷碗和木案板，桌下塞旧行李箱；
// 东墙下一只木米缸（缸里盛米）、两袋粮，墙角斜靠一把高粱笤帚、一只塑料盆
function MiddleClutter() {
  const r = M.clutterTable;
  const w = r.x2 - r.x1;
  const d = r.z2 - r.z1;
  const cx = (r.x1 + r.x2) / 2;
  const cz = (r.z1 + r.z2) / 2;
  const topY = 0.46;
  return (
    <group>
      <mesh position={[cx, topY, cz]} material={mat("woodTable", w / 2, d / 2)} castShadow receiveShadow>
        <boxGeometry args={[w, 0.04, d]} />
      </mesh>
      {[
        [-1, -1],
        [-1, 1],
        [1, -1],
        [1, 1],
      ].map(([sx, sz]) => (
        <mesh
          key={`${sx}${sz}`}
          position={[cx + sx * (w / 2 - 0.05), topY / 2, cz + sz * (d / 2 - 0.05)]}
          material={mat("woodFurniture", 0.03, 0.22)}
          castShadow
        >
          <boxGeometry args={[0.05, topY, 0.05]} />
        </mesh>
      ))}
      {/* 桌上：一摞搪瓷碗 + 单只碗 + 木案板 */}
      {[
        { x: cx - 0.18, z: cz - 0.02, r: 0.115, y0: 0 },
        { x: cx - 0.18, z: cz - 0.02, r: 0.105, y0: 0.05 },
        { x: cx - 0.18, z: cz - 0.02, r: 0.095, y0: 0.098 },
        { x: cx + 0.13, z: cz + 0.07, r: 0.085, y0: 0 },
      ].map((b, i) => (
        <group key={i} position={[b.x, topY + 0.02 + b.y0, b.z]}>
          <mesh position={[0, 0.032, 0]} castShadow>
            <cylinderGeometry args={[b.r, b.r * 0.78, 0.064, 20]} />
            <meshStandardMaterial color="#f1ede3" roughness={0.42} />
          </mesh>
          <mesh position={[0, 0.058, 0]}>
            <cylinderGeometry args={[b.r + 0.002, b.r + 0.002, 0.012, 20]} />
            <meshStandardMaterial color="#faf7f0" roughness={0.4} />
          </mesh>
        </group>
      ))}
      <mesh position={[cx + 0.28, topY + 0.014, cz - 0.02]} rotation={[0, -0.2, 0]} material={mat("woodTable", 0.13, 0.1)} castShadow>
        <boxGeometry args={[0.26, 0.016, 0.2]} />
      </mesh>
      {/* 木米缸 + 米面 */}
      <group position={[1.16, 0, -8.8]}>
        <mesh position={[0, 0.19, 0]} material={mat("woodFurniture", 0.22, 0.18)} castShadow receiveShadow>
          <boxGeometry args={[0.44, 0.38, 0.34]} />
        </mesh>
        <mesh position={[0, 0.385, 0]} material={mat("woodFurniture", 0.22, 0.18)}>
          <boxGeometry args={[0.46, 0.03, 0.36]} />
        </mesh>
        <mesh position={[0, 0.375, 0]}>
          <boxGeometry args={[0.38, 0.02, 0.28]} />
          <meshStandardMaterial color="#e6e0cc" roughness={1} />
        </mesh>
        {[0, 1, 2, 3, 4].map((i) => (
          <mesh key={i} position={[-0.14 + i * 0.07, 0.39, i % 2 ? 0.05 : -0.04]} scale={[0.03, 0.014, 0.03]}>
            <sphereGeometry args={[1, 6, 5]} />
            <meshStandardMaterial color="#efe9d6" roughness={1} />
          </mesh>
        ))}
      </group>
      {/* 两袋粮（编织袋，袋口扎着） */}
      {[
        { x: 0.74, z: -8.72, ry: 0.2, s: 1 },
        { x: 0.78, z: -8.5, ry: -0.15, s: 0.9 },
      ].map((b, i) => (
        <group key={i} position={[b.x, 0, b.z]} rotation={[0, b.ry, 0]} scale={[b.s, b.s, b.s]}>
          <mesh geometry={new RoundedBoxGeometry(0.34, 0.46, 0.26, 3, 0.05)} position={[0, 0.23, 0]} castShadow receiveShadow>
            <meshStandardMaterial color="#cfc5ac" roughness={0.97} />
          </mesh>
          <mesh position={[0, 0.5, 0]} scale={[0.15, 0.06, 0.11]} castShadow>
            <sphereGeometry args={[1, 10, 8]} />
            <meshStandardMaterial color="#c6bba0" roughness={0.97} />
          </mesh>
          <mesh position={[0, 0.56, 0]} rotation={[0, 0, 0.1]}>
            <boxGeometry args={[0.06, 0.1, 0.05]} />
            <meshStandardMaterial color="#b9ad92" roughness={0.97} />
          </mesh>
          <mesh position={[0, 0.26, 0.132]}>
            <boxGeometry args={[0.16, 0.07, 0.004]} />
            <meshStandardMaterial color="#b3a688" roughness={1} />
          </mesh>
        </group>
      ))}
      {/* 矮桌下旧行李箱 */}
      <group position={[1.2, 0, -9.3]} rotation={[0, -0.08, 0]}>
        <mesh position={[0, 0.13, 0]} castShadow receiveShadow>
          <boxGeometry args={[0.5, 0.26, 0.34]} />
          <meshStandardMaterial color="#4a564a" roughness={0.7} />
        </mesh>
        {[-0.14, 0.14].map((s) => (
          <mesh key={s} position={[s, 0.13, 0.172]}>
            <boxGeometry args={[0.03, 0.28, 0.004]} />
            <meshStandardMaterial color="#8a7f62" roughness={0.6} />
          </mesh>
        ))}
        <mesh position={[0, 0.27, 0]}>
          <boxGeometry args={[0.16, 0.02, 0.05]} />
          <meshStandardMaterial color="#3a3230" roughness={0.5} metalness={0.3} />
        </mesh>
      </group>
      {/* 高粱笤帚倚东墙 */}
      <group position={[1.45, 0, -8.98]} rotation={[0.06, 0, -0.12]}>
        <mesh position={[0, 0.75, 0]} rotation={[0, 0, 0.12]} castShadow>
          <cylinderGeometry args={[0.014, 0.016, 1.5, 8]} />
          <meshStandardMaterial color="#8a6a44" roughness={0.85} />
        </mesh>
        <mesh position={[0.1, 0.12, 0]} rotation={[0, 0, 0.55]} scale={[0.09, 0.13, 0.05]} castShadow>
          <coneGeometry args={[1, 1, 10]} />
          <meshStandardMaterial color="#c9b47a" roughness={1} />
        </mesh>
      </group>
      <mesh position={[0.72, 0.06, -8.95]} rotation={[0, 0.4, 0]}>
        <cylinderGeometry args={[0.16, 0.12, 0.12, 16]} />
        <meshStandardMaterial color="#8a3a34" roughness={0.55} />
      </mesh>
    </group>
  );
}

// 东墙煤炉（东门洞北侧）：铸铁炉身、炉圈、铝水壶，黑烟囱直上吊顶
function MiddleStove() {
  const r = M.stove;
  const cx = (r.x1 + r.x2) / 2;
  const cz = (r.z1 + r.z2) / 2;
  return (
    <group>
      <mesh position={[cx, 0.03, cz]} castShadow receiveShadow>
        <cylinderGeometry args={[0.23, 0.24, 0.05, 20]} />
        <meshStandardMaterial color="#38342f" roughness={0.75} metalness={0.25} />
      </mesh>
      <mesh position={[cx, 0.3, cz]} castShadow receiveShadow>
        <cylinderGeometry args={[0.185, 0.2, 0.5, 20]} />
        <meshStandardMaterial color="#4b443b" roughness={0.7} metalness={0.2} />
      </mesh>
      {[0.18, 0.42].map((y) => (
        <mesh key={y} position={[cx, y, cz]}>
          <cylinderGeometry args={[0.195, 0.195, 0.014, 20]} />
          <meshStandardMaterial color="#33302b" roughness={0.6} metalness={0.35} />
        </mesh>
      ))}
      {/* 炉门、灰斗、拉手 */}
      <mesh position={[cx - 0.187, 0.3, cz + 0.02]}>
        <boxGeometry args={[0.012, 0.15, 0.13]} />
        <meshStandardMaterial color="#2e2b27" roughness={0.55} metalness={0.4} />
      </mesh>
      <mesh position={[cx - 0.196, 0.3, cz + 0.02]}>
        <boxGeometry args={[0.008, 0.02, 0.06]} />
        <meshStandardMaterial color="#8a8a80" roughness={0.4} metalness={0.6} />
      </mesh>
      <mesh position={[cx - 0.19, 0.11, cz]}>
        <boxGeometry args={[0.012, 0.08, 0.16]} />
        <meshStandardMaterial color="#3a3630" roughness={0.7} />
      </mesh>
      {/* 炉盘 + 炉圈 */}
      <mesh position={[cx, 0.565, cz]} castShadow>
        <cylinderGeometry args={[0.2, 0.2, 0.025, 20]} />
        <meshStandardMaterial color="#3c3a35" roughness={0.55} metalness={0.4} />
      </mesh>
      <mesh position={[cx, 0.58, cz]}>
        <torusGeometry args={[0.12, 0.012, 8, 20]} />
        <meshStandardMaterial color="#2c2a26" roughness={0.5} metalness={0.4} />
      </mesh>
      {/* 铝水壶 */}
      <group position={[cx, 0.578, cz]}>
        <mesh position={[0, 0.075, 0]} scale={[1, 0.72, 1]} castShadow>
          <sphereGeometry args={[0.105, 18, 14]} />
          <meshStandardMaterial color="#b8b9b2" roughness={0.34} metalness={0.6} />
        </mesh>
        <mesh position={[0, 0.15, 0]}>
          <cylinderGeometry args={[0.05, 0.055, 0.02, 14]} />
          <meshStandardMaterial color="#9a9b94" roughness={0.4} metalness={0.6} />
        </mesh>
        <mesh position={[0, 0.168, 0]}>
          <sphereGeometry args={[0.016, 8, 6]} />
          <meshStandardMaterial color="#3a3a36" roughness={0.4} />
        </mesh>
        <mesh position={[-0.105, 0.1, 0]} rotation={[0, 0, 0.9]}>
          <cylinderGeometry args={[0.014, 0.022, 0.12, 8]} />
          <meshStandardMaterial color="#b8b9b2" roughness={0.34} metalness={0.6} />
        </mesh>
        <mesh position={[0, 0.19, 0]}>
          <torusGeometry args={[0.06, 0.008, 6, 16, Math.PI]} />
          <meshStandardMaterial color="#3a3a36" roughness={0.5} />
        </mesh>
      </group>
      {/* 烟囱直上吊顶 */}
      <mesh position={[cx + 0.02, (0.62 + CEIL) / 2, cz - 0.02]} castShadow>
        <cylinderGeometry args={[0.042, 0.042, CEIL - 0.62, 10]} />
        <meshStandardMaterial color="#3b3934" roughness={0.85} metalness={0.15} />
      </mesh>
      {[1.2, 1.9].map((y) => (
        <mesh key={y} position={[cx + 0.02, y, cz - 0.02]}>
          <cylinderGeometry args={[0.05, 0.05, 0.03, 10]} />
          <meshStandardMaterial color="#2e2c28" roughness={0.8} metalness={0.2} />
        </mesh>
      ))}
    </group>
  );
}

// 东南角木盆架（据实拍）：木框两层、搪瓷盆、背板小镜、搭着的格子/白毛巾、
// 镜边贴几张便利贴，下层放绿暖瓶，盆边一只白瓷缸
function MiddleWashstand() {
  const r = M.washstand;
  const cx = (r.x1 + r.x2) / 2;
  const cz = (r.z1 + r.z2) / 2;
  const legT = 0.035;
  return (
    <group>
      {[
        [-1, -1],
        [-1, 1],
        [1, -1],
        [1, 1],
      ].map(([sx, sz]) => (
        <mesh
          key={`${sx}${sz}`}
          position={[cx + sx * (0.115), 0.39, cz + sz * 0.24]}
          material={mat("woodPolish", 0.02, 0.39)}
          castShadow
        >
          <boxGeometry args={[legT, 0.78, legT]} />
        </mesh>
      ))}
      <mesh position={[cx, 0.79, cz]} material={mat("woodPolish", 0.16, 0.28)} castShadow receiveShadow>
        <boxGeometry args={[0.3, 0.028, 0.56]} />
      </mesh>
      <mesh position={[cx, 0.34, cz]} material={mat("woodPolish", 0.14, 0.26)} castShadow>
        <boxGeometry args={[0.27, 0.02, 0.5]} />
      </mesh>
      {/* 搪瓷盆 */}
      <mesh position={[cx, 0.85, cz]} castShadow receiveShadow>
        <cylinderGeometry args={[0.155, 0.125, 0.1, 26]} />
        <meshStandardMaterial color="#e9e3d4" roughness={0.32} metalness={0.04} />
      </mesh>
      <mesh position={[cx, 0.9, cz]} rotation={[-Math.PI / 2, 0, 0]}>
        <torusGeometry args={[0.152, 0.01, 8, 26]} />
        <meshStandardMaterial color="#3e5a86" roughness={0.4} />
      </mesh>
      <mesh position={[cx, 0.902, cz]} rotation={[-Math.PI / 2, 0, 0]}>
        <circleGeometry args={[0.14, 20]} />
        <meshStandardMaterial color="#d7d2c4" roughness={0.5} />
      </mesh>
      {/* 背板与小镜 */}
      <mesh position={[1.63, 1.18, cz]} material={mat("woodPolish", 0.26, 0.34)} castShadow>
        <boxGeometry args={[0.025, 0.66, 0.5]} />
      </mesh>
      <mesh position={[1.612, 1.2, cz]}>
        <boxGeometry args={[0.008, 0.5, 0.4]} />
        <meshStandardMaterial color="#d5dcda" roughness={0.08} metalness={0.3} />
      </mesh>
      {/* 挂杆 + 两条毛巾 */}
      <mesh position={[cx - 0.14, 0.64, cz]} rotation={[Math.PI / 2, 0, 0]} material={mat("chrome", 0.01, 0.2)}>
        <cylinderGeometry args={[0.008, 0.008, 0.5, 8]} />
      </mesh>
      <mesh position={[cx - 0.14, 0.45, cz - 0.09]} material={mat("plaidBlue", 0.7, 0.5)} castShadow>
        <boxGeometry args={[0.012, 0.34, 0.22]} />
      </mesh>
      <mesh position={[cx - 0.14, 0.44, cz + 0.14]} material={mat("ivoryFabric", 0.6, 0.5)} castShadow>
        <boxGeometry args={[0.012, 0.32, 0.2]} />
      </mesh>
      {/* 便利贴、白瓷缸 */}
      {[-0.09, 0, 0.09].map((dz, i) => (
        <mesh key={dz} position={[1.6, 0.98 + (i % 2) * 0.03, cz + dz]} rotation={[0, 0, (i - 1) * 0.08]}>
          <boxGeometry args={[0.004, 0.055, 0.055]} />
          <meshStandardMaterial color={i === 1 ? "#e8d76a" : "#eadf8e"} roughness={0.9} />
        </mesh>
      ))}
      <group position={[cx + 0.06, 0.8, cz - 0.19]}>
        <mesh position={[0, 0.045, 0]}>
          <cylinderGeometry args={[0.035, 0.031, 0.09, 14]} />
          <meshStandardMaterial color="#eeece2" roughness={0.5} />
        </mesh>
      </group>
      {/* 下层绿暖瓶 */}
      <group position={[cx, 0.35, cz + 0.14]}>
        <mesh position={[0, 0.14, 0]} castShadow>
          <cylinderGeometry args={[0.055, 0.06, 0.26, 14]} />
          <meshStandardMaterial color="#2f5a38" roughness={0.45} />
        </mesh>
        <mesh position={[0, 0.29, 0]}>
          <cylinderGeometry args={[0.03, 0.04, 0.045, 12]} />
          <meshStandardMaterial color="#b9bab4" roughness={0.35} metalness={0.5} />
        </mesh>
        <mesh position={[0.055, 0.16, 0]}>
          <boxGeometry args={[0.03, 0.14, 0.02]} />
          <meshStandardMaterial color="#2a4f32" roughness={0.5} />
        </mesh>
      </group>
    </group>
  );
}

// 西南橱柜（据批注「上面三个抽屉，下面对开门（放碗筷）」）：
// 橙红松木柜体、胡桃贴皮柜面高 0.85；上门一排放三个抽屉，下面对开两扇门；
// 柜面摞一摞搪瓷碗、竹筷筒，柜门上有旧胶带
function MiddleCabinet() {
  const r = M.cabinet;
  const w = r.x2 - r.x1;
  const d = r.z2 - r.z1;
  const cx = (r.x1 + r.x2) / 2;
  const cz = (r.z1 + r.z2) / 2;
  const frontZ = r.z1 - 0.011;
  const drawerW = (w - 0.08) / 3;
  const doorW = (w - 0.07) / 2;
  const knobMat = <meshStandardMaterial color="#4a3826" roughness={0.5} />;
  return (
    <group>
      <mesh position={[cx, 0.41, cz]} material={mat("pineWood", w / 2, 0.4)} castShadow receiveShadow>
        <boxGeometry args={[w, 0.79, d - 0.02]} />
      </mesh>
      <mesh position={[cx, 0.845, cz]} material={mat("cabinetTop", w / 2, d / 2)} castShadow receiveShadow>
        <boxGeometry args={[w + 0.04, 0.035, d + 0.02]} />
      </mesh>
      <mesh position={[cx, 0.035, cz]} material={mat("woodFurniture", w / 2, d / 2)} castShadow>
        <boxGeometry args={[w - 0.02, 0.07, d - 0.02]} />
      </mesh>
      {/* 抽屉与门之间的横撑、两端立梃 */}
      <mesh position={[cx, 0.625, frontZ]} material={mat("pineWood", w / 2, 0.012)}>
        <boxGeometry args={[w - 0.04, 0.02, 0.012]} />
      </mesh>
      {[-1, 1].map((s) => (
        <mesh key={s} position={[cx + s * (w / 2 - 0.02), 0.43, frontZ]} material={mat("pineWood", 0.01, 0.36)}>
          <boxGeometry args={[0.04, 0.72, 0.012]} />
        </mesh>
      ))}
      {/* 上面三个抽屉 */}
      {[0, 1, 2].map((i) => {
        const dx = r.x1 + 0.04 + drawerW / 2 + i * (drawerW + 0.01);
        return (
          <group key={i}>
            <mesh position={[dx, 0.715, frontZ]} material={mat("pineWood", drawerW / 2, 0.08)} castShadow>
              <boxGeometry args={[drawerW - 0.01, 0.16, 0.02]} />
            </mesh>
            <mesh position={[dx, 0.715, frontZ - 0.012]} material={mat("pineWood", 0.1, 0.05)}>
              <boxGeometry args={[drawerW - 0.08, 0.11, 0.006]} />
            </mesh>
            <mesh position={[dx, 0.715, frontZ - 0.026]} rotation={[Math.PI / 2, 0, 0]}>
              <cylinderGeometry args={[0.018, 0.018, 0.022, 10]} />
              {knobMat}
            </mesh>
          </group>
        );
      })}
      {/* 下面对开门 */}
      {[-1, 1].map((s) => {
        const dx = cx + s * (doorW / 2 + 0.005);
        return (
          <group key={s}>
            <mesh position={[dx, 0.36, frontZ]} material={mat("pineWood", doorW / 2, 0.26)} castShadow>
              <boxGeometry args={[doorW - 0.01, 0.52, 0.02]} />
            </mesh>
            <mesh position={[dx, 0.36, frontZ - 0.012]} material={mat("pineWood", 0.2, 0.2)}>
              <boxGeometry args={[doorW - 0.1, 0.42, 0.006]} />
            </mesh>
            <mesh position={[cx + s * 0.05, 0.5, frontZ - 0.026]} rotation={[Math.PI / 2, 0, 0]}>
              <cylinderGeometry args={[0.015, 0.015, 0.02, 10]} />
              {knobMat}
            </mesh>
          </group>
        );
      })}
      {/* 旧胶带 */}
      <mesh position={[cx - 0.16, 0.72, frontZ - 0.02]} rotation={[0, 0, 0.3]}>
        <boxGeometry args={[0.09, 0.02, 0.004]} />
        <meshStandardMaterial color="#c9ae7d" roughness={0.72} />
      </mesh>
      <mesh position={[cx + 0.24, 0.28, frontZ - 0.02]} rotation={[0, 0, -0.2]}>
        <boxGeometry args={[0.08, 0.018, 0.004]} />
        <meshStandardMaterial color="#c9ae7d" roughness={0.72} />
      </mesh>
      {/* 柜面：一摞搪瓷碗 + 竹筷筒 */}
      {[0, 1, 2].map((i) => (
        <group key={`bowl${i}`} position={[cx - 0.16, 0.868 + i * 0.045, cz + 0.02]}>
          <mesh castShadow>
            <cylinderGeometry args={[0.11, 0.09, 0.045, 20]} />
            <meshStandardMaterial color="#e9e4d6" roughness={0.42} />
          </mesh>
          <mesh position={[0, 0.024, 0]}>
            <torusGeometry args={[0.11, 0.005, 6, 20]} />
            <meshStandardMaterial color="#3e5a86" roughness={0.4} />
          </mesh>
        </group>
      ))}
      <group position={[cx + 0.36, 0.865, cz]}>
        <mesh position={[0, 0.06, 0]} castShadow>
          <cylinderGeometry args={[0.045, 0.04, 0.12, 14]} />
          <meshStandardMaterial color="#d9d2c0" roughness={0.7} />
        </mesh>
        {[-0.015, 0, 0.015].map((dx, i) => (
          <mesh key={i} position={[dx, 0.15, (i - 1) * 0.012]} rotation={[0, 0, (i - 1) * 0.1]}>
            <cylinderGeometry args={[0.004, 0.005, 0.2, 5]} />
            <meshStandardMaterial color="#b99a62" roughness={0.8} />
          </mesh>
        ))}
      </group>
    </group>
  );
}

// 正南揉面板（据批注「揉面板比橱柜矮 40 cm」）：0.85 − 0.40 = 0.45 台面，
// 四条外撇木腿 + 下撑，板上扔着擀面杖、一团面，撒一层面粉
function MiddleKnead() {
  const r = M.knead;
  const w = r.x2 - r.x1;
  const d = r.z2 - r.z1;
  const cx = (r.x1 + r.x2) / 2;
  const cz = (r.z1 + r.z2) / 2;
  const topY = 0.45;
  return (
    <group>
      <mesh position={[cx, topY - 0.022, cz]} material={mat("woodTable", w / 2, d / 2)} castShadow receiveShadow>
        <boxGeometry args={[w, 0.045, d]} />
      </mesh>
      {[
        [-1, -1],
        [-1, 1],
        [1, -1],
        [1, 1],
      ].map(([sx, sz]) => (
        <group key={`${sx}${sz}`} position={[cx + sx * (w / 2 - 0.04), 0, cz + sz * (d / 2 - 0.03)]} rotation={[sz * 0.05, 0, -sx * 0.05]}>
          <mesh position={[0, topY / 2, 0]} material={mat("woodFurniture", 0.022, topY / 2)} castShadow>
            <boxGeometry args={[0.045, topY - 0.02, 0.045]} />
          </mesh>
        </group>
      ))}
      <mesh position={[cx, 0.16, cz - (d / 2 - 0.06)]} material={mat("woodFurniture", w / 2, 0.02)} castShadow>
        <boxGeometry args={[w - 0.1, 0.03, 0.03]} />
      </mesh>
      <mesh position={[cx, topY - 0.062, cz]} material={mat("woodFurniture", w / 2, 0.012)} castShadow>
        <boxGeometry args={[w - 0.08, 0.06, d - 0.07]} />
      </mesh>
      {/* 擀面杖（沿长边） */}
      <group position={[cx - 0.1, topY + 0.03, cz]}>
        <mesh rotation={[0, 0, Math.PI / 2]} castShadow>
          <cylinderGeometry args={[0.026, 0.026, 0.44, 14]} />
          <meshStandardMaterial color="#b89a6c" roughness={0.6} />
        </mesh>
        {[-1, 1].map((s) => (
          <mesh key={s} position={[s * 0.25, 0, 0]} rotation={[0, 0, Math.PI / 2]}>
            <cylinderGeometry args={[0.013, 0.015, 0.07, 8]} />
            <meshStandardMaterial color="#a8895e" roughness={0.65} />
          </mesh>
        ))}
      </group>
      {/* 面团与面粉 */}
      <mesh position={[cx + 0.24, topY + 0.03, cz + 0.01]} scale={[0.105, 0.03, 0.08]} castShadow>
        <sphereGeometry args={[1, 14, 10]} />
        <meshStandardMaterial color="#e7e1d0" roughness={0.9} />
      </mesh>
      <mesh position={[cx - 0.08, topY + 0.003, cz + 0.04]} rotation={[-Math.PI / 2, 0, 0.2]}>
        <planeGeometry args={[0.34, 0.18]} />
        <meshStandardMaterial color="#efe9dc" roughness={1} />
      </mesh>
    </group>
  );
}

// 东南角水缸：深褐色釉陶缸（鼓腹、收口）、满缸水，缸沿搭一把铁水瓢
function MiddleVat() {
  const r = M.vat;
  const cx = (r.x1 + r.x2) / 2;
  const cz = (r.z1 + r.z2) / 2;
  const geo = useMemo(() => {
    const pts = [
      new THREE.Vector2(0.13, 0),
      new THREE.Vector2(0.23, 0.008),
      new THREE.Vector2(0.29, 0.06),
      new THREE.Vector2(0.325, 0.2),
      new THREE.Vector2(0.325, 0.38),
      new THREE.Vector2(0.315, 0.52),
      new THREE.Vector2(0.3, 0.64),
      new THREE.Vector2(0.305, 0.72),
    ];
    return new THREE.LatheGeometry(pts, 30);
  }, []);
  return (
    <group>
      <mesh geometry={geo} position={[cx, 0, cz]} castShadow receiveShadow>
        <meshStandardMaterial color="#6a5140" roughness={0.28} metalness={0.06} side={THREE.DoubleSide} />
      </mesh>
      <mesh position={[cx, 0.72, cz]} rotation={[-Math.PI / 2, 0, 0]}>
        <torusGeometry args={[0.3, 0.02, 8, 28]} />
        <meshStandardMaterial color="#543f2f" roughness={0.32} />
      </mesh>
      <mesh position={[cx, 0.705, cz]} rotation={[-Math.PI / 2, 0, 0]}>
        <circleGeometry args={[0.285, 28]} />
        <meshStandardMaterial color="#46524c" roughness={0.08} metalness={0.3} />
      </mesh>
      {/* 缸身一圈釉色暗箍 */}
      <mesh position={[cx, 0.38, cz]}>
        <cylinderGeometry args={[0.326, 0.326, 0.03, 30]} />
        <meshStandardMaterial color="#57412f" roughness={0.32} side={THREE.DoubleSide} />
      </mesh>
      {/* 靠墙半边盖一块旧木板，水勺放在板子上（据 11-28 批注「水缸一半用木头遮住」「水勺放在木头上」） */}
      <mesh position={[cx, 0.736, cz]} material={mat("woodFurniture", 0.3, 0.3)} castShadow receiveShadow>
        <cylinderGeometry args={[0.318, 0.318, 0.022, 24, 1, false, 0, Math.PI]} />
      </mesh>
      <mesh position={[cx, 0.736, cz]} material={mat("woodFurniture", 0.02, 0.3)} castShadow>
        <boxGeometry args={[0.008, 0.022, 0.636]} />
      </mesh>
      <group position={[cx + 0.08, 0.755, cz - 0.04]} rotation={[0, 0.55, 0]}>
        <mesh position={[0, 0.025, 0]} rotation={[0.1, 0, 0]} castShadow>
          <cylinderGeometry args={[0.07, 0.05, 0.05, 14]} />
          <meshStandardMaterial color="#72716a" roughness={0.38} metalness={0.6} />
        </mesh>
        <mesh position={[0.21, 0.038, 0]} rotation={[0, 0, Math.PI / 2]} castShadow>
          <cylinderGeometry args={[0.009, 0.011, 0.38, 6]} />
          <meshStandardMaterial color="#5f5e57" roughness={0.42} metalness={0.6} />
        </mesh>
      </group>
    </group>
  );
}

export default function Interior({ glow }: { glow: number }) {
  return (
    <group>
      <TileFloor />
      <WallFinish />
      <WestCeiling />
      <CeilingFan />
      <TubeLamp glow={glow} />
      <EastCeilingDecor />
      <EastWallMural />
      {/* 西侧堂屋家具（据 11-28 手绘布局与实拍），先做体块，细节后续按批注补 */}
      <group position={[0, FLOOR, 0]}>
        <Wardrobe />
        <VinylSofa />
        <CoffeeTable />
        <SquareTable />
        <Chair r={F.chairNorth} />
        <Chair r={F.chairE1} />
        <Armchair r={F.armchairN} />
        <Armchair r={F.chairE3} />
        <Bed />
        <TvCabinet />
        <PedestalFan />
      </group>
      {/* 中间里间屋（据 11-28 手绘「里间屋」与同日实拍）：单人床、电脑桌、杂物角、
          煤炉、盆架、橱柜三抽对开门、揉面板、水缸 */}
      <group position={[0, FLOOR, 0]}>
        <MiddleBed />
        <MiddleComputer />
        <MiddleChair />
        <MiddleClutter />
        <MiddleStove />
        <MiddleWashstand />
        <MiddleCabinet />
        <MiddleKnead />
        <MiddleVat />
      </group>
      {/* 东侧堂屋（据 11-28 手绘平面「东堂屋」与同日实拍）：
          会客三件套 + 玻璃茶几、贴东墙的大衣橱与婚纱照、衣帽架、红旗毯、
          门口西南角脸盆架 */}
      <group position={[0, FLOOR, 0]}>
        <Skirting />
        <EastWardrobe />
        <EastBed />
        <Sofa r={E.sofaN} back="n" pillows={[{ kind: "stripe" }, { kind: "stripe" }, { kind: "stripe" }, { kind: "leaf", w: 0.46 }]} />
        <Sofa r={E.sofaW} back="w" pillows={[{ kind: "leaf" }, { kind: "leaf" }]} />
        <Sofa r={E.sofaE} back="e" pillows={[{ kind: "leaf", w: 0.5 }]} />
        <GlassCoffeeTable />
        <WashbasinStand />
        <CoatRack />
        <RedMat />
      </group>
    </group>
  );
}