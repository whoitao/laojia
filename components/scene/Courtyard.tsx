"use client";

import { useRef } from "react";
import { useFrame, useThree } from "@react-three/fiber";
import * as THREE from "three";
import { EAST_WING, GATE, HOUSE_FRONT_Z, PARTITION, SOUTH_HOUSE, WEST_WING, YARD } from "@/lib/dimensions";
import { mat } from "@/lib/materials";
import { SOLDIER_H, SoldierCourse, StoneBoot } from "./SoldierCourse";

const BASE = YARD.baseHeight;
const H = YARD.wallHeight;
const T = YARD.wallThickness;
// 大门洞：外墙开 3.0 宽洞口（门洞两侧各 0.6，11-27 批注加宽），退进一层的内嵌墙再开 1.8 宽门洞
const GATE_REVEAL = 0.6;

function Wall({
  x1,
  x2,
  z1,
  z2,
  height = H,
  withBase = true,
  coping = true,
}: {
  x1: number;
  x2: number;
  z1: number;
  z2: number;
  height?: number;
  withBase?: boolean;
  coping?: boolean;
}) {
  const w = x2 - x1;
  const d = z2 - z1;
  const span = Math.max(w, d);
  return (
    <group>
      <mesh position={[(x1 + x2) / 2, height / 2, (z1 + z2) / 2]} material={mat("brickRed", span / 2, height / 2)} castShadow receiveShadow>
        <boxGeometry args={[w, height, d]} />
      </mesh>
      {withBase && (
        <>
          <mesh position={[(x1 + x2) / 2, (BASE - SOLDIER_H) / 2, (z1 + z2) / 2]} material={mat("rubble", span / 2, (BASE - SOLDIER_H) / 2)} castShadow receiveShadow>
            <boxGeometry args={[w + 0.05, BASE - SOLDIER_H, d + 0.05]} />
          </mesh>
          <SoldierCourse x1={x1} x2={x2} z1={z1} z2={z2} y={BASE} />
          <StoneBoot x1={x1} x2={x2} z1={z1} z2={z2} pad={0.21} />
        </>
      )}
      {coping && (
        <mesh position={[(x1 + x2) / 2, height + 0.05, (z1 + z2) / 2]} material={mat("concrete", span / 2, 0.15)} castShadow>
          <boxGeometry args={[w + 0.1, 0.1, d + 0.1]} />
        </mesh>
      )}
    </group>
  );
}

function Gate() {
  const zc = (GATE.z1 + GATE.z2) / 2;
  const w = GATE.z2 - GATE.z1;
  // 外皮与正房西山墙同一平面，院墙向内收 T
  const outerX = -YARD.width / 2;
  // 11-27 图纸：外墙（0.31 厚）开 3.0 × 2.45 洞口，退进一层的内嵌墙（0.24 厚）
  // 再开 1.8 × 2.1 门洞，四周露砖边；整段大门间西墙加厚到 0.55 m，侧壁见深度
  const midX = outerX + T;
  const doorX = outerX + GATE.recess;
  const zA = WEST_WING.gateRoomZ - 0.01; // 与北侧 0.31 院墙错开 1 cm 防共面
  const zB = YARD.southZ;
  const openZ1 = GATE.z1 - GATE_REVEAL;
  const openZ2 = GATE.z2 + GATE_REVEAL;
  const openW = openZ2 - openZ1;
  // 内嵌洞顶加高到 0.35 m（留贴横批的余地），该段院墙随西屋加高到 2.9
  const openTop = GATE.height + 0.35;
  const wallTop = WEST_WING.eave;
  // 水泥横条比洞口两端各多出 0.15 m（11-27 批注「稍微出来一点，按照蓝色框」：现总长 3.3 m，
  // 余量压在砖垛上；再往外仍砌砖）
  const beamH = 0.2;
  const beamBot = openTop;
  const beamTop = beamBot + beamH;
  const beamLen = openW + 0.3;
  const beamZ1 = zc - beamLen / 2;
  const beamZ2 = zc + beamLen / 2;
  // 两扇对开：关闭时中缝正好落在门洞中线，无缝隙
  const leafW = (w - 0.08) / 2;
  const leafH = GATE.height - 0.05;
  const openAngle = 1.85; // 推开约 106°
  const leaves = [
    { hingeZ: GATE.z1 + 0.04, dir: 1 },
    { hingeZ: GATE.z2 - 0.04, dir: -1 },
  ];
  // 11-28 批注：大门默认关闭，走到门口（约 1.75 m）才自动推开
  const leafL = useRef<THREE.Group>(null);
  const leafR = useRef<THREE.Group>(null);
  const openAmt = useRef(0);
  const camera = useThree((s) => s.camera);
  const gl = useThree((s) => s.gl);
  useFrame((_, dt) => {
    const dist = Math.hypot(camera.position.x - doorX, camera.position.z - zc);
    const target = dist < 1.75 ? 1 : 0;
    const prev = openAmt.current;
    openAmt.current += (target - openAmt.current) * (1 - Math.exp(-Math.min(dt, 0.05) * 6));
    if (Math.abs(openAmt.current - prev) > 0.0005) gl.shadowMap.needsUpdate = true;
    const a = openAmt.current * openAngle;
    if (leafL.current) leafL.current.rotation.y = a;
    if (leafR.current) leafR.current.rotation.y = -a;
  });

  return (
    <group>
      {/* 门洞两侧加厚墙（0.55 厚）：砖砌到圈梁下沿 2.6，下段毛石墙基与两侧院墙相接 */}
      {[
        [zA, openZ1],
        [openZ2, zB],
      ].map(([a, b]) => (
        <group key={a}>
          <mesh position={[(outerX + doorX) / 2, beamBot / 2, (a + b) / 2]} material={mat("brickRed", (b - a) / 2, beamBot / 2)} castShadow receiveShadow>
            <boxGeometry args={[doorX - outerX, beamBot, b - a]} />
          </mesh>
          <mesh position={[(outerX + doorX) / 2, (BASE - SOLDIER_H) / 2, (a + b) / 2]} material={mat("rubble", (b - a) / 2, (BASE - SOLDIER_H) / 2)} castShadow receiveShadow>
            <boxGeometry args={[doorX - outerX + 0.05, BASE - SOLDIER_H, b - a + 0.05]} />
          </mesh>
          <SoldierCourse x1={outerX} x2={doorX} z1={a} z2={b} y={BASE} />
          <StoneBoot x1={outerX} x2={doorX} z1={a} z2={b} pad={0.21} />
        </group>
      ))}
      {/* 水泥横条（2.45–2.65）：下移到横批正上方，比大门间略短，两端补砖到同层 */}
      <mesh position={[(outerX + doorX) / 2, (beamBot + beamTop) / 2, zc]} material={mat("concrete", beamLen / 2, beamH / 2)} castShadow receiveShadow>
        <boxGeometry args={[doorX - outerX, beamH, beamLen]} />
      </mesh>
      {[
        [zA, beamZ1],
        [beamZ2, zB],
      ].map(([a, b]) => (
        <mesh key={a} position={[(outerX + doorX) / 2, (beamBot + beamTop) / 2, (a + b) / 2]} material={mat("brickRed", (b - a) / 2, beamH / 2)} castShadow receiveShadow>
          <boxGeometry args={[doorX - outerX, beamH, b - a]} />
        </mesh>
      ))}
      {/* 横条以上砖带（2.65–2.9）：补回原横条占的墙身 */}
      <mesh position={[(outerX + doorX) / 2, (beamTop + wallTop) / 2, (zA + zB) / 2]} material={mat("brickRed", (zB - zA) / 2, (wallTop - beamTop) / 2)} castShadow receiveShadow>
        <boxGeometry args={[doorX - outerX, wallTop - beamTop, zB - zA]} />
      </mesh>
      {/* 内嵌墙：门洞四周露砖边（左右 0.6、上部 0.35） */}
      <mesh position={[(midX + doorX) / 2, (GATE.height + openTop) / 2, zc]} material={mat("brickRed", openW / 2, (openTop - GATE.height) / 2)} castShadow receiveShadow>
        <boxGeometry args={[doorX - midX, openTop - GATE.height, openW + 0.01]} />
      </mesh>
      {[openZ1, GATE.z2].map((z) => (
        <mesh key={z} position={[(midX + doorX) / 2, GATE.height / 2, z + GATE_REVEAL / 2]} material={mat("brickRed", 0.15, GATE.height / 2)} castShadow receiveShadow>
          <boxGeometry args={[doorX - midX, GATE.height, GATE_REVEAL]} />
        </mesh>
      ))}
      {/* 春联：贴在内嵌层两侧竖面（朝外、被外墙洞口露出的砖面），上联在南、下联在北
          11-28 批注：缩小并上移，顶部仍接近门洞上沿，下摆离地约 0.4 m */}
      {[
        { key: "coupletUp" as const, z: GATE.z2 + GATE_REVEAL / 2 },
        { key: "coupletDown" as const, z: openZ1 + GATE_REVEAL / 2 },
      ].map(({ key, z }) => (
        <mesh key={key} position={[midX - 0.006, 1.175, z]} rotation={[0, -Math.PI / 2, 0]} material={mat(key, 1, 1)} receiveShadow>
          <planeGeometry args={[0.25, 1.55]} />
        </mesh>
      ))}
      {/* 横批：内嵌门洞上沿（2.1–2.45）朝西贴一条；与春联同比例缩小（×0.833，保持纹理比例 4.33:1） */}
      <mesh position={[midX - 0.006, (GATE.height + openTop) / 2, zc]} rotation={[0, -Math.PI / 2, 0]} material={mat("banner", 1, 1)} receiveShadow>
        <planeGeometry args={[1.08, 0.25]} />
      </mesh>
      {/* 墙帽：盖住加厚段，与两侧院墙压顶接上 */}
      <mesh position={[(outerX + doorX) / 2, wallTop + 0.05, (zA + zB) / 2]} material={mat("concrete", (doorX - outerX + 0.1) / 2, 0.15)} castShadow>
        <boxGeometry args={[doorX - outerX + 0.1, 0.1, zB - zA + 0.1]} />
      </mesh>
      {/* 锈褐色铁门（双扇、默认关闭）：铰链在洞口内端两侧，人走近时向门屋里推开 */}
      {leaves.map(({ hingeZ, dir }) => (
        <group key={hingeZ} ref={dir === 1 ? leafL : leafR} position={[doorX + 0.03, 0, hingeZ]}>
          <mesh position={[0, leafH / 2 + 0.03, (dir * leafW) / 2]} material={mat("rustIron", leafW / 2, leafH / 2)} castShadow receiveShadow>
            <boxGeometry args={[0.04, leafH, leafW]} />
          </mesh>
          {/* 边梃 + 两道横撑 */}
          {[0.05, leafW - 0.05].map((d) => (
            <mesh key={d} position={[0, leafH / 2 + 0.03, dir * d]} material={mat("rustIron", 0.04, leafH / 2)} castShadow>
              <boxGeometry args={[0.07, leafH, 0.07]} />
            </mesh>
          ))}
          {[0.55, 1.45].map((y) => (
            <mesh key={y} position={[0, y, (dir * leafW) / 2]} material={mat("rustIron", leafW / 2, 0.04)} castShadow>
              <boxGeometry args={[0.075, 0.09, leafW - 0.06]} />
            </mesh>
          ))}
        </group>
      ))}
      {/* 石门槛（无台阶，门槛与地面齐平） */}
      <mesh position={[doorX - 0.04, 0.035, zc]} material={mat("stone", 1.2, 0.1)} receiveShadow>
        <boxGeometry args={[0.16, 0.07, w]} />
      </mesh>
    </group>
  );
}

function Partition() {
  const { x1, x2, z1, z2, height, doorWidth, doorHeight, doorCenter } = PARTITION;
  const zc = (z1 + z2) / 2;
  const dc = doorCenter;
  const d1 = dc - doorWidth / 2;
  const d2 = dc + doorWidth / 2;
  const d = z2 - z1;

  // 门东侧一段（贴浴室一侧）檐下开三个通风洞，压顶仍是白水泥；门西侧（贴南屋）是整面砖墙
  // （据 11-27 实拍批注「三个洞」+ 回稿批注「放在门的左侧」）
  // 洞口高与南屋北墙那排洞完全一致（据 11-28 批注「左侧的砖洞高度与右侧一致」）：
  // 同高 0.36 m、同标高（檐下 0.28 m 起、下沿 1.64 m），从院里看两处洞排成一条水平带
  const holeH = 0.36;
  const holeTop = SOUTH_HOUSE.northEave - 0.28;
  const holeBottom = holeTop - holeH;
  const holeW = 0.2;
  const holeGap = 0.12;
  const span = holeW * 3 + holeGap * 2;
  const hs = (d2 + x2) / 2 - span / 2;
  const pHoles = Array.from({ length: 3 }, (_, i) => {
    const a = hs + i * (holeW + holeGap);
    return [a, a + holeW] as [number, number];
  });
  const pPiers: [number, number][] = [];
  let cur = d2;
  for (const [a, b] of pHoles) {
    if (a > cur + 0.001) pPiers.push([cur, a]);
    cur = b;
  }
  if (cur < x2 - 0.001) pPiers.push([cur, x2]);

  return (
    <group>
      <mesh position={[(x1 + d1) / 2, height / 2, zc]} material={mat("brickRed", (d1 - x1) / 2, height / 2)} castShadow receiveShadow>
        <boxGeometry args={[d1 - x1, height, d]} />
      </mesh>
      {/* 门东侧：洞下实墙 + 洞上砖带 + 砖垛 */}
      {[
        [d2, x2, 0, holeBottom],
        [d2, x2, holeTop, height],
      ].map(([a, b, ya, yb], i) => (
        <mesh key={`e-${i}`} position={[(a + b) / 2, (ya + yb) / 2, zc]} material={mat("brickRed", (b - a) / 2, (yb - ya) / 2)} castShadow receiveShadow>
          <boxGeometry args={[b - a, yb - ya, d]} />
        </mesh>
      ))}
      {pPiers.map(([a, b]) => (
        <mesh key={`ep-${a}`} position={[(a + b) / 2, (holeBottom + holeTop) / 2, zc]} material={mat("brickRed", (b - a) / 2, holeH / 2)} castShadow receiveShadow>
          <boxGeometry args={[b - a, holeH, d]} />
        </mesh>
      ))}
      {/* 通风洞是真开口（据 11-28 批注「不应该是黑盒子，而是透光的砖洞」）：洞里能看到夹道对面，不再塞黑盒 */}
      <mesh position={[dc, (doorHeight + height) / 2, zc]} material={mat("brickRed", 0.4, 0.12)} castShadow receiveShadow>
        <boxGeometry args={[doorWidth, height - doorHeight, d]} />
      </mesh>
      <mesh position={[(x1 + x2) / 2, height + 0.04, zc]} material={mat("concrete", 1.8, 0.1)} castShadow>
        <boxGeometry args={[x2 - x1 + 0.1, 0.08, d + 0.08]} />
      </mesh>
      {/* 门洞不装门扇 */}
    </group>
  );
}

export default function Courtyard() {
  // 西院墙外皮与正房西山墙齐平（北屋西北角外凸，西屋墙不凸出）；
  // 东院墙同样外皮与正房东山墙齐平（据 11-27 批注，原来凸出 0.31 已收进）
  const westOut = -YARD.width / 2;
  const westIn = westOut + T;
  const eastIn = YARD.width / 2;
  const southIn = YARD.southZ;
  const southOut = YARD.southZ + T;
  const houseFront = HOUSE_FRONT_Z;

  return (
    <group>
      {/* 西院墙（含大门）、东院墙、南院墙；北侧为五间房背墙 */}
      <Wall x1={westOut} x2={westIn} z1={houseFront - 0.31} z2={WEST_WING.z1} />
      {/* 西屋/大门一段院墙：随屋身加高 30 cm（据 11-27 批注） */}
      <Wall x1={westOut} x2={westIn} z1={WEST_WING.z1} z2={GATE.z1 - GATE_REVEAL} height={WEST_WING.eave} />
      <Wall x1={westOut} x2={westIn} z1={GATE.z2 + GATE_REVEAL} z2={southIn} height={WEST_WING.eave} />
      {/* 东院墙：外皮与正房东山墙齐平；东屋一段不再压顶（屋身砖墙直接坐到 3.35） */}
      <Wall x1={eastIn - T} x2={eastIn} z1={houseFront} z2={EAST_WING.z1} />
      <Wall x1={eastIn - T} x2={eastIn} z1={EAST_WING.z1} z2={EAST_WING.z2} coping={false} />
      <Wall x1={eastIn - T} x2={eastIn} z1={EAST_WING.z2} z2={southIn} />
      <Wall x1={-5.0} x2={eastIn} z1={southIn} z2={southOut} />

      <Gate />
      <Partition />
    </group>
  );
}
