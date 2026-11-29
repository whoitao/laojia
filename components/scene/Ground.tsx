"use client";

import {
  EAST_WING,
  HOUSE_FRONT_Z,
  LANE,
  SOUTH_HOUSE,
  WEST_WING,
  YARD,
  YARD_CENTER_Z,
} from "@/lib/dimensions";
import { mat } from "@/lib/materials";

// 院内未打水泥、仍是土地的地方：正房与东西屋之间的两处空隙（据 11-27 批注「这三个地方是土地，不是水泥地」）、
// 大门（含门房地面）到迎门墙之间的整条过道，以及南屋前整条横带（三轮车、晾衣杆那一行，
// 据 11-27 批注「这边是土地，不是水泥地」）
const DIRT: [number, number, number, number][] = [
  [-YARD.width / 2, HOUSE_FRONT_Z, WEST_WING.x2, WEST_WING.z1],
  [EAST_WING.x1, HOUSE_FRONT_Z, YARD.width / 2, EAST_WING.z1],
  [WEST_WING.x1, SOUTH_HOUSE.z1, SOUTH_HOUSE.x1, SOUTH_HOUSE.z2],
  [WEST_WING.x2, 3.2, EAST_WING.x1, SOUTH_HOUSE.z1],
  // 南屋棚下是泥土地（据 11-28 实拍「南屋下的板车和大黄狗」），不是水泥
  [SOUTH_HOUSE.x1 + SOUTH_HOUSE.screenThickness, SOUTH_HOUSE.z1, SOUTH_HOUSE.x2, SOUTH_HOUSE.z2 - SOUTH_HOUSE.wallThickness],
];

export default function Ground() {
  return (
    <group>
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -0.06, 0]} receiveShadow material={mat("field", 60, 60)}>
        <planeGeometry args={[420, 420]} />
      </mesh>
      {/* 院落基座：整个院子（含南屋、浴室、西侧胡同）往下是一块实体台基，
          从低处/下方看不再是悬空的镂空模型（据 11-28 批注「补上底部的基座」）。
          顶面压在场地平面之下，俯视时完全被地面盖住 */}
      <mesh position={[-2.2, -0.38, 1.5]} material={mat("field", 12, 12)} castShadow receiveShadow>
        <boxGeometry args={[23.6, 0.6, 24.2]} />
      </mesh>
      {/* 院内整体水泥地：带补块与裂缝，不铺砖径（据实拍） */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.01, YARD_CENTER_Z]} receiveShadow material={mat("yardCement", 4.5, 4.5)}>
        <planeGeometry args={[YARD.width, YARD.depth]} />
      </mesh>

      {DIRT.map(([x1, z1, x2, z2]) => (
        <mesh
          key={`${x1}:${z1}`}
          rotation={[-Math.PI / 2, 0, 0]}
          position={[(x1 + x2) / 2, 0.012, (z1 + z2) / 2]}
          receiveShadow
          material={mat("yardGround", (x2 - x1) / 2, (z2 - z1) / 2)}
        >
          <planeGeometry args={[x2 - x1, z2 - z1]} />
        </mesh>
      ))}

      {/* 西侧胡同 */}
      <mesh
        rotation={[-Math.PI / 2, 0, 0]}
        position={[(LANE.x1 + LANE.x2) / 2, 0.006, (LANE.z1 + LANE.z2) / 2]}
        receiveShadow
        material={mat("yardGround", (LANE.x2 - LANE.x1) / 2, (LANE.z2 - LANE.z1) / 2)}
      >
        <planeGeometry args={[LANE.x2 - LANE.x1, LANE.z2 - LANE.z1]} />
      </mesh>
    </group>
  );
}
