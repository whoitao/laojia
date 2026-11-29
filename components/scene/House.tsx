"use client";

import { useEffect, useMemo } from "react";
import { useThree } from "@react-three/fiber";
import * as THREE from "three";
import {
  HOUSE,
  HOUSE_BACK_Z,
  HOUSE_CENTER_Z,
  HOUSE_FRONT_Z,
  HOUSE_WIDTH,
  FRONT_WINDOW_SHIFT,
  INTERIOR_DOOR,
  BACK_WINDOW_XS,
  PLATFORM,
  ROOM,
  SLOPE,
} from "@/lib/dimensions";
import { mat } from "@/lib/materials";
import { Awning, SteelDoor } from "./SteelDoor";
import { SOLDIER_H, SoldierCourse, StoneBoot } from "./SoldierCourse";
import PendantLamp from "./PendantLamp";
import Interior from "./Interior";

const wallBottom = HOUSE.platformHeight;
const wallHeight = HOUSE.eave - wallBottom;
// 毛石墙基顶面标高，与西屋墙基（自地面 0.9）齐平
const stoneTop = 0.9;
const frontWallZ = HOUSE_FRONT_Z - HOUSE.wallThickness / 2;
const bayCenters = Array.from(
  { length: HOUSE.bays },
  (_, i) => -HOUSE_WIDTH / 2 + HOUSE.bayWidth / 2 + i * HOUSE.bayWidth
);

const FRAME_STEEL = "#6a909a"; // 青蓝钢窗漆
const SASH_GREEN = "#3c5c4a"; // 墨绿窗棂

// 后墙两个小后窗的平面位置见 BACK_WINDOW_XS（11-28 移到八仙桌上方并镜像）
const backWindowTop = HOUSE.backWindow.sill + HOUSE.backWindow.height;
// 后墙砖砌分段（上/下通长 + 两窗之间的墙垛）
const backWallSegments: [number, number, number, number][] = [
  [-HOUSE_WIDTH / 2, HOUSE_WIDTH / 2, stoneTop, HOUSE.backWindow.sill],
  [-HOUSE_WIDTH / 2, HOUSE_WIDTH / 2, backWindowTop, HOUSE.eave],
  [-HOUSE_WIDTH / 2, BACK_WINDOW_XS[0] - HOUSE.backWindow.width / 2, HOUSE.backWindow.sill, backWindowTop],
  [
    BACK_WINDOW_XS[0] + HOUSE.backWindow.width / 2,
    BACK_WINDOW_XS[1] - HOUSE.backWindow.width / 2,
    HOUSE.backWindow.sill,
    backWindowTop,
  ],
  [BACK_WINDOW_XS[1] + HOUSE.backWindow.width / 2, HOUSE_WIDTH / 2, HOUSE.backWindow.sill, backWindowTop],
];

// 蓝框钢窗 + 墨绿窗棂 + 水泥窗台 + 铁皮雨棚（据 11-27 正面实拍）
function WindowUnit({ x, glow }: { x: number; glow: number }) {
  const { width: w, height: h, sill } = HOUSE.window;
  const cy = sill + h / 2;
  const zf = HOUSE_FRONT_Z;
  const f = 0.07;
  const zw = zf - 0.03;

  return (
    <group position={[x, 0, 0]}>
      {/* 玻璃随晨昏由暗转透（11-28 批注「西屋和北屋，都用灯点亮」）：
          白天是原来的暗玻璃，黄昏/夜晚渐透，能看见屋里点着的灯 */}
      <mesh position={[0, cy, zf - 0.1]}>
        <planeGeometry args={[w - 0.05, h - 0.05]} />
        <meshStandardMaterial
          color="#1e2a25"
          roughness={0.14}
          metalness={0.35}
          emissive="#ff9a4a"
          emissiveIntensity={Math.min(glow, 1.4) * 0.55}
          transparent
          opacity={0.88 - Math.min(glow, 1.4) * 0.48}
        />
      </mesh>
      <mesh position={[0, cy, zf - 0.18]}>
        <planeGeometry args={[w - 0.14, h - 0.14]} />
        <meshBasicMaterial color="#ffb266" transparent opacity={0.03 + glow * 0.3} toneMapped={false} />
      </mesh>
      {[sill + f / 2, sill + h - f / 2].map((y) => (
        <mesh key={y} position={[0, y, zw]} castShadow>
          <boxGeometry args={[w, f, 0.08]} />
          <meshStandardMaterial color={FRAME_STEEL} roughness={0.55} metalness={0.22} />
        </mesh>
      ))}
      {[-1, 1].map((s) => (
        <mesh key={s} position={[s * (w / 2 - f / 2), cy, zw]} castShadow>
          <boxGeometry args={[f, h - f * 2, 0.08]} />
          <meshStandardMaterial color={FRAME_STEEL} roughness={0.55} metalness={0.22} />
        </mesh>
      ))}
      {/* 中竖梃 + 横挺：分四个框 */}
      <mesh position={[0, cy, zw - 0.005]} castShadow>
        <boxGeometry args={[0.055, h - f * 2, 0.06]} />
        <meshStandardMaterial color={FRAME_STEEL} roughness={0.55} metalness={0.22} />
      </mesh>
      <mesh position={[0, sill + h * 0.45, zw - 0.005]} castShadow>
        <boxGeometry args={[w - f * 2, 0.05, 0.06]} />
        <meshStandardMaterial color={FRAME_STEEL} roughness={0.55} metalness={0.22} />
      </mesh>
      {/* 每框对开两扇：1/4、3/4 处的深色扇框 */}
      {[-w / 4, w / 4].map((sx) => (
        <mesh key={sx} position={[sx, cy, zw]} castShadow>
          <boxGeometry args={[0.022, h - f * 2, 0.04]} />
          <meshStandardMaterial color={SASH_GREEN} roughness={0.6} metalness={0.2} />
        </mesh>
      ))}
      {/* 台口与砖面齐平，不挑出 */}
      <mesh position={[0, sill - 0.04, zf - 0.05]} material={mat("concrete", 1, 0.1)} receiveShadow>
        <boxGeometry args={[w + 0.04, 0.08, 0.1]} />
      </mesh>
      <Awning x={0} y={sill + h + 0.1} z={zf} w={w + 0.55} />
    </group>
  );
}

// 墨绿钢门：下段实心裙板 + 上段玻璃防盗格栅 + 铁皮雨棚（据 11-27 正面实拍）
function DoorUnit({ x, glow, auto }: { x: number; glow: number; auto: boolean }) {
  return (
    <SteelDoor
      position={[x, wallBottom, HOUSE_FRONT_Z]}
      width={HOUSE.door.width}
      height={HOUSE.door.height}
      glow={glow}
      auto={auto}
    />
  );
}

// 门旁墙上的烟囱洞（据 11-27 实拍批注「有个烟囱洞」）：约 ø0.15、高约 3.0 m，洞口一圈浅色抹灰
function ChimneyHole({ x }: { x: number }) {
  return (
    <group position={[x, 3.08, HOUSE_FRONT_Z + 0.004]}>
      <mesh>
        <circleGeometry args={[0.11, 20]} />
        <meshStandardMaterial color="#c9bfae" roughness={0.95} />
      </mesh>
      <mesh position={[0, 0, 0.005]}>
        <circleGeometry args={[0.072, 18]} />
        <meshBasicMaterial color="#1d1710" />
      </mesh>
    </group>
  );
}

// 屋内两道隔墙（西两开间 / 中间一间 / 东两开间），门洞离前墙内皮 1 m（据 11-28 批注
// 「个房之间的门洞位置不对，往北挪动一米」：原门洞贴前墙角，现整体北移 1 m）
function InteriorWalls() {
  const t = 0.24;
  const zBack = HOUSE_BACK_Z + HOUSE.wallThickness;
  // 隔墙止于前墙内皮：原来的门洞段越过前墙皮伸入院内，在立面上留下两根通高砖垛
  // （据 11-27 批注「去掉北屋前边的柱子（现实没有柱子，墙是平的）」）
  const zFront = HOUSE_FRONT_Z - HOUSE.wallThickness;
  const doorZ1 = INTERIOR_DOOR.z1;
  const doorZ2 = INTERIOR_DOOR.z2;
  return (
    <>
      {HOUSE.interiorWalls.map((x) => (
        <group key={x}>
          <mesh position={[x, wallBottom + wallHeight / 2, (zBack + doorZ1) / 2]} material={mat("brickRed", 1.6, wallHeight / 2)} castShadow receiveShadow>
            <boxGeometry args={[t, wallHeight, doorZ1 - zBack]} />
          </mesh>
          <mesh
            position={[x, wallBottom + 2.05 + (wallHeight - 2.05) / 2, (doorZ1 + doorZ2) / 2]}
            material={mat("brickRed", 0.45, 0.3)}
            castShadow
            receiveShadow
          >
            <boxGeometry args={[t, wallHeight - 2.05, doorZ2 - doorZ1]} />
          </mesh>
          {/* 门洞与前墙内皮之间的 1 m 墙段 */}
          <mesh position={[x, wallBottom + wallHeight / 2, (doorZ2 + zFront) / 2]} material={mat("brickRed", 0.5, wallHeight / 2)} castShadow receiveShadow>
            <boxGeometry args={[t, wallHeight, zFront - doorZ2]} />
          </mesh>
        </group>
      ))}
    </>
  );
}

// 后墙小后窗：深色木框双扇小窗，石窗台 + 水泥过梁（据北面实拍）
function BackWindow({ x, glow }: { x: number; glow: number }) {
  const { width: w, height: h, sill } = HOUSE.backWindow;
  const cy = sill + h / 2;
  const zc = HOUSE_BACK_Z + HOUSE.wallThickness / 2;
  return (
    <group position={[x, 0, 0]}>
      {/* 北后窗与正面窗同步随晨昏透出屋内灯光（11-28 批注「北屋中有灯了，
          北边的窗户和门不应该是黑的」）：白天暗玻璃，黄昏/夜晚渐透且带暖光 */}
      <mesh position={[0, cy, zc - 0.01]}>
        <planeGeometry args={[w - 0.05, h - 0.05]} />
        <meshStandardMaterial
          color="#1e2a25"
          roughness={0.14}
          metalness={0.35}
          emissive="#ff9a4a"
          emissiveIntensity={Math.min(glow, 1.4) * 0.55}
          transparent
          opacity={0.88 - Math.min(glow, 1.4) * 0.48}
          side={THREE.DoubleSide}
        />
      </mesh>
      <mesh position={[0, cy, zc + 0.05]}>
        <planeGeometry args={[w - 0.14, h - 0.14]} />
        <meshBasicMaterial color="#ffb266" transparent opacity={0.03 + glow * 0.3} toneMapped={false} side={THREE.DoubleSide} />
      </mesh>
      {[sill + 0.03, sill + h - 0.03].map((y) => (
        <mesh key={y} position={[0, y, zc]} material={mat("woodDoor", w / 2, 0.05)} castShadow>
          <boxGeometry args={[w, 0.07, 0.07]} />
        </mesh>
      ))}
      {[-w / 2 + 0.035, w / 2 - 0.035].map((bx) => (
        <mesh key={bx} position={[bx, cy, zc]} material={mat("woodDoor", 0.06, h / 2)} castShadow>
          <boxGeometry args={[0.07, h, 0.07]} />
        </mesh>
      ))}
      <mesh position={[0, cy, zc]} material={mat("woodDoor", 0.035, h / 2)} castShadow>
        <boxGeometry args={[0.05, h - 0.05, 0.06]} />
      </mesh>
      <mesh position={[0, cy, zc]} material={mat("woodDoor", w / 2, 0.03)} castShadow>
        <boxGeometry args={[w - 0.05, 0.045, 0.06]} />
      </mesh>
      <mesh position={[0, sill + h + 0.05, zc]} material={mat("concrete", w / 2, 0.06)} castShadow>
        <boxGeometry args={[w + 0.2, 0.1, HOUSE.wallThickness + 0.08]} />
      </mesh>
      <mesh position={[0, sill - 0.04, zc]} material={mat("stone", w / 2, 0.06)} castShadow>
        <boxGeometry args={[w + 0.16, 0.08, HOUSE.wallThickness + 0.1]} />
      </mesh>
    </group>
  );
}

export default function House({ glow, walk = false }: { glow: number; walk?: boolean }) {
  const gl = useThree((s) => s.gl);
  // 室内显隐变化时补一次阴影重渲（配合 Stage 的按需阴影）
  useEffect(() => {
    gl.shadowMap.needsUpdate = true;
  }, [gl, walk]);
  const gableGeo = useMemo(() => {
    // 山墙上沿用屋面坡（含出檐）走：两条斜边必须与瓦底同坡，
    // 否则墙顶低于瓦底、山墙尾部露出三角天空（据 11-27 批注「砖墙与房屋之间有空隙」）；
    // 前后沿贴屋面处再衬高 cornerRise，砖砌到瓦底、缝隙填实
    const roofSlope = (HOUSE.ridge - HOUSE.eave) / (HOUSE.depth / 2 + HOUSE.overhang);
    const cornerRise = HOUSE.overhang * roofSlope;
    const shape = new THREE.Shape();
    shape.moveTo(-HOUSE.depth / 2, 0);
    shape.lineTo(HOUSE.depth / 2, 0);
    shape.lineTo(HOUSE.depth / 2, cornerRise);
    shape.lineTo(0, HOUSE.ridge - HOUSE.eave);
    shape.lineTo(-HOUSE.depth / 2, cornerRise);
    shape.closePath();
    const geo = new THREE.ExtrudeGeometry(shape, { depth: HOUSE.wallThickness, bevelEnabled: false });
    geo.translate(0, 0, -HOUSE.wallThickness / 2);
    geo.rotateY(-Math.PI / 2);
    return geo;
  }, []);

  // 室内隔墙的山尖：顺着屋面坡砌到瓦底（据 11-27 批注「北屋内部的砖墙，应该是尖的（向上顶到屋顶）
  // 而不是像现在这样是平的」）。瓦底＝瓦板中线沿法向下移 0.08 的平面，顶边再压进 0.01 不留缝
  const partitionCap = useMemo(() => {
    const slope = SLOPE.rise / SLOPE.run;
    const cosT = SLOPE.run / Math.hypot(SLOPE.run, SLOPE.rise);
    const underRidge = HOUSE.ridge - 0.08 / cosT;
    const zHalf = (HOUSE.depth - HOUSE.wallThickness * 2) / 2;
    const endH = underRidge - zHalf * slope - HOUSE.eave + 0.01;
    const apexH = underRidge - HOUSE.eave + 0.01;
    const shape = new THREE.Shape();
    shape.moveTo(-zHalf, 0);
    shape.lineTo(zHalf, 0);
    shape.lineTo(zHalf, endH);
    shape.lineTo(0, apexH);
    shape.lineTo(-zHalf, endH);
    shape.closePath();
    const geo = new THREE.ExtrudeGeometry(shape, { depth: 0.24, bevelEnabled: false });
    geo.translate(0, 0, -0.12);
    geo.rotateY(-Math.PI / 2);
    return { geo, rx: zHalf, ry: apexH / 2 };
  }, []);

  return (
    <group>
      <mesh position={[0, PLATFORM.top / 2, PLATFORM.centerZ]} receiveShadow castShadow material={mat("concrete", 9, 1.3)}>
        <boxGeometry args={[PLATFORM.width, PLATFORM.top, PLATFORM.depth]} />
      </mesh>

      {HOUSE.doorBays.map((i) => (
        <group key={`steps-${i}`}>
          {/* 门口两级台阶（据 11-27 实拍批注「两个台阶的高度与一层石头的高度一致」）：
              石基一层 0.25，两级薄板合计 0.25（面高约 0.12 / 0.25），顶板与台基齐平；
              两块老石板薄盖 + 缩进去的垫层，侧面只露薄板边，只有两级 */}
          <mesh position={[bayCenters[i], 0.06, HOUSE_FRONT_Z + 0.53]} material={mat("stone", 0.7, 0.06)} castShadow receiveShadow>
            <boxGeometry args={[1.48, 0.12, 0.22]} />
          </mesh>
          <mesh position={[bayCenters[i], 0.15, HOUSE_FRONT_Z + 0.51]} material={mat("stone", 0.8, 0.06)} castShadow receiveShadow>
            <boxGeometry args={[1.64, 0.06, 0.38]} />
          </mesh>
          <mesh position={[bayCenters[i], 0.095, HOUSE_FRONT_Z + 0.17]} material={mat("stone", 0.65, 0.12)} castShadow receiveShadow>
            <boxGeometry args={[1.36, 0.19, 0.26]} />
          </mesh>
          <mesh position={[bayCenters[i], 0.22, HOUSE_FRONT_Z + 0.19]} material={mat("stone", 0.75, 0.06)} castShadow receiveShadow>
            <boxGeometry args={[1.52, 0.06, 0.36]} />
          </mesh>
        </group>
      ))}

      <mesh position={[0, wallBottom + 0.01, HOUSE_CENTER_Z]} material={mat("brickRed", 8, 2.7)} receiveShadow>
        <boxGeometry args={[HOUSE_WIDTH - 0.6, 0.04, HOUSE.depth - 0.6]} />
      </mesh>

      {/* 南立面：逐开间拆墙，第 2/4 间开门、1/3/5 间开窗；西、东两间的窗各向中间偏 0.4 m */}
      {bayCenters.map((xc, i) => {
        const isDoor = HOUSE.doorBays.includes(i);
        const opening = isDoor ? HOUSE.door.width : HOUSE.window.width;
        const oc = xc + (FRONT_WINDOW_SHIFT[i] ?? 0);
        const bayL = xc - HOUSE.bayWidth / 2;
        const bayR = xc + HOUSE.bayWidth / 2;
        // 窗偏开后两侧砖垛不等宽，按洞口实际位置分
        const piers: [number, number][] = [
          [bayL, oc - opening / 2 - bayL],
          [oc + opening / 2, bayR - (oc + opening / 2)],
        ];
        const headBase = isDoor ? wallBottom + HOUSE.door.height : HOUSE.window.sill + HOUSE.window.height;
        const headH = HOUSE.eave - headBase;
        return (
          <group key={xc}>
            {piers.map(([x1, pw]) => (
              <group key={x1}>
                <mesh
                  position={[x1 + pw / 2, (stoneTop - SOLDIER_H) / 2, frontWallZ]}
                  material={mat("rubble", pw / 2, (stoneTop - SOLDIER_H) / 2)}
                  castShadow
                  receiveShadow
                >
                  <boxGeometry args={[pw, stoneTop - SOLDIER_H, HOUSE.wallThickness + 0.05]} />
                </mesh>
                <SoldierCourse
                  x1={x1}
                  x2={x1 + pw}
                  z1={frontWallZ - HOUSE.wallThickness / 2}
                  z2={frontWallZ + HOUSE.wallThickness / 2}
                  y={stoneTop}
                />
                <StoneBoot
                  x1={x1}
                  x2={x1 + pw}
                  z1={frontWallZ - HOUSE.wallThickness / 2}
                  z2={frontWallZ + HOUSE.wallThickness / 2}
                  pad={0.21}
                />
                <mesh
                  position={[x1 + pw / 2, (stoneTop + HOUSE.eave) / 2, frontWallZ]}
                  material={mat("brickRed", pw / 2, (HOUSE.eave - stoneTop) / 2)}
                  castShadow
                  receiveShadow
                >
                  <boxGeometry args={[pw, HOUSE.eave - stoneTop, HOUSE.wallThickness]} />
                </mesh>
              </group>
            ))}
            {!isDoor && (
              <>
                <mesh
                  position={[oc, (stoneTop - SOLDIER_H) / 2, frontWallZ]}
                  material={mat("rubble", opening / 2, (stoneTop - SOLDIER_H) / 2)}
                  castShadow
                  receiveShadow
                >
                  <boxGeometry args={[opening, stoneTop - SOLDIER_H, HOUSE.wallThickness + 0.05]} />
                </mesh>
                <SoldierCourse
                  x1={oc - opening / 2}
                  x2={oc + opening / 2}
                  z1={frontWallZ - HOUSE.wallThickness / 2}
                  z2={frontWallZ + HOUSE.wallThickness / 2}
                  y={stoneTop}
                />
                <StoneBoot
                  x1={oc - opening / 2}
                  x2={oc + opening / 2}
                  z1={frontWallZ - HOUSE.wallThickness / 2}
                  z2={frontWallZ + HOUSE.wallThickness / 2}
                  pad={0.21}
                />
                <mesh
                  position={[oc, (stoneTop + HOUSE.window.sill) / 2, frontWallZ]}
                  material={mat("brickRed", opening / 2, (HOUSE.window.sill - stoneTop) / 2)}
                  castShadow
                  receiveShadow
                >
                  <boxGeometry args={[opening, HOUSE.window.sill - stoneTop, HOUSE.wallThickness]} />
                </mesh>
              </>
            )}
            <mesh
              position={[oc, HOUSE.eave - headH / 2, frontWallZ]}
              material={mat("brickRed", opening / 2, headH / 2)}
              castShadow
              receiveShadow
            >
              <boxGeometry args={[opening, headH, HOUSE.wallThickness]} />
            </mesh>
          </group>
        );
      })}
      {bayCenters.map((xc, i) =>
        HOUSE.doorBays.includes(i) ? (
          <DoorUnit key={`door-${xc}`} x={xc} glow={glow} auto={walk} />
        ) : (
          <WindowUnit key={`win-${xc}`} x={xc + (FRONT_WINDOW_SHIFT[i] ?? 0)} glow={glow} />
        )
      )}
      {/* 每樘门东侧墙垛上各一个烟囱洞（东门那个据 11-27 实拍；西门那个据 11-27 批注「这里还有一个烟囱」） */}
      {HOUSE.doorBays.map((i) => (
        <ChimneyHole key={`chimney-${i}`} x={bayCenters[i] + HOUSE.door.width / 2 + 0.34} />
      ))}

      {/* 后墙、山墙、硬山三角（下段为毛石墙基：自地面砌起，外皮比砖墙凸出 6cm） */}
      <mesh position={[0, (stoneTop - SOLDIER_H) / 2, HOUSE_BACK_Z + HOUSE.wallThickness / 2]} material={mat("rubble", (HOUSE_WIDTH + 0.12) / 2, (stoneTop - SOLDIER_H) / 2)} castShadow receiveShadow>
        <boxGeometry args={[HOUSE_WIDTH + 0.12, stoneTop - SOLDIER_H, HOUSE.wallThickness + 0.12]} />
      </mesh>
      <SoldierCourse
        x1={-HOUSE_WIDTH / 2}
        x2={HOUSE_WIDTH / 2}
        z1={HOUSE_BACK_Z}
        z2={HOUSE_BACK_Z + HOUSE.wallThickness}
        y={stoneTop}
        pad={0.09}
      />
      <StoneBoot
        x1={-HOUSE_WIDTH / 2}
        x2={HOUSE_WIDTH / 2}
        z1={HOUSE_BACK_Z}
        z2={HOUSE_BACK_Z + HOUSE.wallThickness}
        pad={0.28}
      />
      {backWallSegments.map(([x1, x2, y1, y2]) => (
        <mesh
          key={`back-${x1}-${y1}`}
          position={[(x1 + x2) / 2, (y1 + y2) / 2, HOUSE_BACK_Z + HOUSE.wallThickness / 2]}
          material={mat("brickRed", (x2 - x1) / 2, (y2 - y1) / 2)}
          castShadow
          receiveShadow
        >
          <boxGeometry args={[x2 - x1, y2 - y1, HOUSE.wallThickness]} />
        </mesh>
      ))}
      {BACK_WINDOW_XS.map((x) => (
        <BackWindow key={`backwin-${x}`} x={x} glow={glow} />
      ))}
      {[-1, 1].map((sign) => (
        <group key={sign}>
          <mesh
            position={[sign * (HOUSE_WIDTH / 2 - HOUSE.wallThickness / 2), (stoneTop - SOLDIER_H) / 2, HOUSE_CENTER_Z + 0.21]}
            material={mat("rubble", (HOUSE.depth - 0.3) / 2, (stoneTop - SOLDIER_H) / 2)}
            castShadow
            receiveShadow
          >
            <boxGeometry args={[HOUSE.wallThickness + 0.12, stoneTop - SOLDIER_H, HOUSE.depth - 0.3]} />
          </mesh>
          <SoldierCourse
            x1={sign * (HOUSE_WIDTH / 2 - HOUSE.wallThickness / 2) - HOUSE.wallThickness / 2}
            x2={sign * (HOUSE_WIDTH / 2 - HOUSE.wallThickness / 2) + HOUSE.wallThickness / 2}
            z1={HOUSE_CENTER_Z + 0.21 - (HOUSE.depth - 0.3) / 2}
            z2={HOUSE_CENTER_Z + 0.21 + (HOUSE.depth - 0.3) / 2}
            y={stoneTop}
            pad={0.09}
          />
          <StoneBoot
            x1={sign * (HOUSE_WIDTH / 2 - HOUSE.wallThickness / 2) - HOUSE.wallThickness / 2}
            x2={sign * (HOUSE_WIDTH / 2 - HOUSE.wallThickness / 2) + HOUSE.wallThickness / 2}
            z1={HOUSE_CENTER_Z + 0.21 - (HOUSE.depth - 0.3) / 2}
            z2={HOUSE_CENTER_Z + 0.21 + (HOUSE.depth - 0.3) / 2}
            pad={0.28}
          />
          <mesh
            position={[sign * (HOUSE_WIDTH / 2 - HOUSE.wallThickness / 2), (stoneTop + HOUSE.eave) / 2, HOUSE_CENTER_Z]}
            material={mat("brickRed", HOUSE.depth / 2, (HOUSE.eave - stoneTop) / 2)}
            castShadow
            receiveShadow
          >
            <boxGeometry args={[HOUSE.wallThickness, HOUSE.eave - stoneTop, HOUSE.depth]} />
          </mesh>
        </group>
      ))}
      {[-1, 1].map((sign) => (
        <mesh
          key={`gable-${sign}`}
          geometry={gableGeo}
          position={[sign * (HOUSE_WIDTH / 2 - HOUSE.wallThickness / 2), HOUSE.eave, HOUSE_CENTER_Z]}
          material={mat("brickRed", HOUSE.depth / 2, (HOUSE.ridge - HOUSE.eave) / 2)}
          castShadow
          receiveShadow
        />
      ))}

      {/* 室内 600+ 个 mesh 只在漫游时渲染：轨道机位下钢门保持关闭且带暗背板、
          窗后是暖光片，从外面看不到室内（2026-11-29 性能盘点 P1） */}
      <group visible={walk}>
        <Interior glow={glow} />
        <InteriorWalls />
        {HOUSE.interiorWalls.map((x) => (
          <mesh
            key={`part-cap-${x}`}
            geometry={partitionCap.geo}
            position={[x, HOUSE.eave, HOUSE_CENTER_Z]}
            material={mat("brickRed", partitionCap.rx, partitionCap.ry)}
            castShadow
            receiveShadow
          />
        ))}
      </group>

      {/* 屋内吊灯（据 11-28 批注「西屋和北屋，都用灯点亮」）：中间、东两间各一盏，
          从屋脊下的圆座垂黑皮线，灯泡和点光源随晨昏亮灭；原假内腔黑盒已删。
          西堂屋改用吊扇 + 八仙桌上方的日光灯管（见 Interior 的 CeilingFan / TubeLamp） */}
      {[
        0,
        (HOUSE.interiorWalls[1] + HOUSE_WIDTH / 2) / 2,
      ].map((x) => (
        <PendantLamp
          key={`lamp-${x}`}
          position={[x, 0, HOUSE_CENTER_Z]}
          roseY={ROOM.ceiling}
          bulbY={2.25}
          glow={glow}
          distance={7}
          power={4}
        />
      ))}
    </group>
  );
}
