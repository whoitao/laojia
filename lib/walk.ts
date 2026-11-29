// 第一人称漫游用的静态数据：碰撞盒、地面高度、出生点、坐点。
// 几何全部从 dimensions.ts 推导；墙体用 AABB 近似，门洞留出可通行缺口。
import {
  BATH,
  EAST_WING,
  GATE,
  HOUSE,
  HOUSE_BACK_Z,
  HOUSE_FRONT_Z,
  HOUSE_WIDTH,
  INTERIOR_DOOR,
  PARTITION,
  SOUTH_HOUSE,
  SOUTH_SHED,
  TOILET,
  WEST_WING,
  WEST_WING_FURNITURE,
  WEST_ROOM_FURNITURE,
  EAST_ROOM_FURNITURE,
  EAST_WING_FURNITURE,
  MIDDLE_ROOM_FURNITURE,
  WING_FLOOR,
  YARD,
} from "./dimensions";

export type WalkBox = { x1: number; z1: number; x2: number; z2: number };

export const EYE_HEIGHT = 1.62;
export const PLAYER_RADIUS = 0.24;
// 从大门外胡同进院，面朝东
export const SPAWN = { x: -10.4, z: (GATE.z1 + GATE.z2) / 2, yaw: -Math.PI / 2 };

export const WALK_BOUNDS = { x1: -13.2, z1: -9.55, x2: 8.7, z2: 12.6 };

// 摇杆等外部输入写入这里，由 WalkControls 每帧读取（0..1）
export const walkInput = { forward: 0, strafe: 0, run: false };

// 坐点（2026-11-28 批注「给沙发和椅子添加坐点」，先做西堂屋；同日「东堂屋的沙发和床添加坐下」）：
// x/z 是坐下后的镜头位置（座面中心），yaw 是坐下后的朝向（0 朝北、π 朝南、π/2 朝西、−π/2 朝东）；
// stand 是起身落点（座前空地，避开茶几/桌子/扶手椅的碰撞盒）。
// 东侧八仙桌那把椅子被桌子和门洞旁扶手椅夹死、人走不进去，暂不列入。
export const SIT_EYE = 1.2; // 坐姿视高（相对室内地面）
export const SIT_REACH = 0.7; // 走到起身落点附近多近出现「坐下」
export type SitSpot = { id: string; label: string; x: number; z: number; yaw: number; stand: [number, number] };
export const SIT_SPOTS: SitSpot[] = [
  { id: "westSofa", label: "沙发", x: -5.4, z: -9.2, yaw: Math.PI, stand: [-5.4, -7.65] },
  { id: "westArmchairN", label: "扶手椅", x: -2.33, z: -8.11, yaw: Math.PI / 2, stand: [-3.05, -8.11] },
  { id: "westArmchairS", label: "扶手椅", x: -2.33, z: -7.36, yaw: Math.PI / 2, stand: [-3.05, -7.36] },
  { id: "westTableChair", label: "椅子", x: -3.965, z: -9.35, yaw: Math.PI, stand: [-4.05, -8.78] },
  // 东堂屋（11-28 批注「东堂屋的沙发和床添加坐下」）：北墙三人沙发、西/东两张单人沙发、双人床床头贴北墙，
  // 坐下时朝房间中央；三张沙发与茶几之间只有 0.1–0.4 m，站不下人，起身落点统一放在家具南侧空地
  { id: "eastSofaN", label: "沙发", x: 3.72, z: -9.3, yaw: Math.PI, stand: [3.72, -7.6] },
  { id: "eastSofaW", label: "沙发", x: 2.26, z: -8.3, yaw: -Math.PI / 2, stand: [2.26, -7.2] },
  { id: "eastSofaE", label: "沙发", x: 5.11, z: -8.24, yaw: Math.PI / 2, stand: [5.11, -7.2] },
  { id: "eastBed", label: "床", x: 6.45, z: -7.85, yaw: Math.PI, stand: [6.45, -7.1] },
];

export function sitSpot(id: string | null) {
  return id ? (SIT_SPOTS.find((s) => s.id === id) ?? null) : null;
}

// 坐/起身的界面状态：WalkControls 写、Hud 用 useSyncExternalStore 读
export type SitUIState = { near: string | null; active: string | null };
let sitSnapshot: SitUIState = { near: null, active: null };
const sitListeners = new Set<() => void>();
export const sitUI = {
  get: () => sitSnapshot,
  subscribe: (listener: () => void) => {
    sitListeners.add(listener);
    return () => sitListeners.delete(listener);
  },
  set(next: Partial<SitUIState>) {
    const merged = { ...sitSnapshot, ...next };
    if (merged.near === sitSnapshot.near && merged.active === sitSnapshot.active) return;
    sitSnapshot = merged;
    sitListeners.forEach((listener) => listener());
  },
};
// HUD 按钮和键盘 E 只把 toggle 置真，由 WalkControls 每帧消费
export const sitRequest = { toggle: false };

const T = YARD.wallThickness;
const HW = HOUSE.wallThickness;
const westOut = -YARD.width / 2;
const eastIn = YARD.width / 2;
const southIn = YARD.southZ;
const houseFront = HOUSE_FRONT_Z;
const frontZ1 = houseFront - HW;
const GATE_REVEAL = 0.6;
const bayCenters = Array.from(
  { length: HOUSE.bays },
  (_, i) => -HOUSE_WIDTH / 2 + HOUSE.bayWidth / 2 + i * HOUSE.bayWidth
);
const doorLanes = HOUSE.doorBays.map((i) => bayCenters[i]);
const doorHalf = HOUSE.door.width / 2;

const boxes: WalkBox[] = [];

// 院墙：西（大门洞缺开）、东、南
boxes.push(
  { x1: westOut, z1: frontZ1, x2: westOut + T, z2: GATE.z1 },
  { x1: westOut, z1: GATE.z2, x2: westOut + T, z2: southIn },
  // 大门加厚段的侧壁与门洞两侧露砖边
  { x1: westOut + T, z1: WEST_WING.gateRoomZ - 0.01, x2: westOut + GATE.recess, z2: GATE.z1 - GATE_REVEAL },
  { x1: westOut + T, z1: GATE.z2 + GATE_REVEAL, x2: westOut + GATE.recess, z2: southIn },
  { x1: westOut + T, z1: GATE.z1 - GATE_REVEAL, x2: westOut + GATE.recess, z2: GATE.z1 },
  { x1: westOut + T, z1: GATE.z2, x2: westOut + GATE.recess, z2: GATE.z2 + GATE_REVEAL },
  { x1: eastIn - T, z1: houseFront, x2: eastIn, z2: southIn },
  { x1: westOut, z1: southIn, x2: eastIn, z2: southIn + T }
);

// 正房：前墙留两个门洞、后墙、山墙、两道隔墙留门洞
boxes.push(
  { x1: -HOUSE_WIDTH / 2, z1: frontZ1, x2: doorLanes[0] - doorHalf, z2: houseFront },
  { x1: doorLanes[0] + doorHalf, z1: frontZ1, x2: doorLanes[1] - doorHalf, z2: houseFront },
  { x1: doorLanes[1] + doorHalf, z1: frontZ1, x2: HOUSE_WIDTH / 2, z2: houseFront },
  { x1: -HOUSE_WIDTH / 2, z1: HOUSE_BACK_Z, x2: HOUSE_WIDTH / 2, z2: HOUSE_BACK_Z + HW },
  { x1: -HOUSE_WIDTH / 2, z1: HOUSE_BACK_Z, x2: -HOUSE_WIDTH / 2 + HW, z2: houseFront },
  { x1: HOUSE_WIDTH / 2 - HW, z1: HOUSE_BACK_Z, x2: HOUSE_WIDTH / 2, z2: houseFront }
);
const wallT = 0.24;
const zBack = HOUSE_BACK_Z + HW;
const zFront = houseFront - HW;
const iDoorZ1 = INTERIOR_DOOR.z1;
const iDoorZ2 = INTERIOR_DOOR.z2;
for (const x of HOUSE.interiorWalls) {
  boxes.push(
    { x1: x - wallT / 2, z1: zBack, x2: x + wallT / 2, z2: iDoorZ1 },
    { x1: x - wallT / 2, z1: iDoorZ2, x2: x + wallT / 2, z2: zFront }
  );
}

// 北屋西侧堂屋家具（11-28 基础布局）：按家具外轮廓挡人
boxes.push(...Object.values(WEST_ROOM_FURNITURE));

// 北屋东侧堂屋家具（11-28）：按外轮廓挡人；地毯、靠墙立着的照片不挡路
const ER = EAST_ROOM_FURNITURE;
boxes.push(ER.sofaN, ER.sofaW, ER.coffee, ER.sofaE, ER.bed, ER.wardrobe, ER.basin, ER.coatRack);

// 北屋中间里间屋家具（11-28）：床、电脑桌、折椅、杂物角、煤炉、盆架、橱柜、揉面板、水缸
const MR = MIDDLE_ROOM_FURNITURE;
boxes.push(MR.bed, MR.computer, MR.chair, MR.clutter, MR.stove, MR.washstand, MR.cabinet, MR.knead, MR.vat);

// 西屋室内家具（11-28 手绘）：双人床、八仙桌（桌下杂物在桌内，不再单列）
boxes.push(WEST_WING_FURNITURE.bed, WEST_WING_FURNITURE.table);

// 东屋厨房（11-28 手绘）：灶头、大箅子、柴火堆、煤气灶矮桌、煤气罐、粮袋
const EW = EAST_WING_FURNITURE;
boxes.push(EW.stove, EW.grate, EW.woodPile, EW.gasTable, EW.cylinder, EW.sack);

// 西屋、东屋、浴室、走道/茅房
boxes.push(
  { x1: WEST_WING.x2 - WEST_WING.wallThickness, z1: WEST_WING.z1, x2: WEST_WING.x2, z2: WEST_WING.doorZ - 0.5 },
  { x1: WEST_WING.x2 - WEST_WING.wallThickness, z1: WEST_WING.doorZ + 0.5, x2: WEST_WING.x2, z2: WEST_WING.gateRoomZ },
  { x1: WEST_WING.x1, z1: WEST_WING.z1, x2: WEST_WING.x2, z2: WEST_WING.z1 + WEST_WING.wallThickness },
  { x1: WEST_WING.x1, z1: WEST_WING.gateRoomZ, x2: WEST_WING.x2, z2: WEST_WING.gateRoomZ + WEST_WING.wallThickness },
  { x1: EAST_WING.x1, z1: EAST_WING.z1, x2: EAST_WING.x1 + EAST_WING.wallThickness, z2: EAST_WING.doorZ - 0.7 },
  { x1: EAST_WING.x1, z1: EAST_WING.doorZ + 0.7, x2: EAST_WING.x1 + EAST_WING.wallThickness, z2: EAST_WING.z2 },
  { x1: EAST_WING.x1, z1: EAST_WING.z1, x2: EAST_WING.x2, z2: EAST_WING.z1 + EAST_WING.wallThickness },
  { x1: EAST_WING.x1, z1: EAST_WING.z2 - EAST_WING.wallThickness, x2: EAST_WING.x2, z2: EAST_WING.z2 },
  // 浴室/茅房的门扇是关着的，整面墙当障碍
  { x1: BATH.x1, z1: BATH.z1, x2: BATH.x1 + 0.18, z2: BATH.z2 },
  { x1: BATH.x1, z1: BATH.z2 - 0.18, x2: BATH.x2 - 0.04, z2: BATH.z2 },
  { x1: TOILET.x1, z1: TOILET.z1, x2: TOILET.x2 - 0.04, z2: TOILET.z1 + 0.18 },
  { x1: TOILET.x1, z1: TOILET.z1, x2: TOILET.x1 + 0.18, z2: TOILET.z2 },
  { x1: TOILET.splitX - 0.08, z1: TOILET.z1 + 0.18, x2: TOILET.splitX + 0.08, z2: TOILET.z2 }
);

// 南屋、隔墙（门洞 1.15）、迎门墙、花池
const PART_D1 = PARTITION.doorCenter - PARTITION.doorWidth / 2;
const PART_D2 = PARTITION.doorCenter + PARTITION.doorWidth / 2;
boxes.push(
  { x1: SOUTH_HOUSE.x1, z1: SOUTH_HOUSE.z1, x2: SOUTH_HOUSE.x2, z2: SOUTH_HOUSE.z1 + SOUTH_HOUSE.wallThickness },
  { x1: SOUTH_HOUSE.x1, z1: SOUTH_HOUSE.z2 - SOUTH_HOUSE.wallThickness, x2: SOUTH_HOUSE.x2, z2: SOUTH_HOUSE.z2 },
  { x1: SOUTH_HOUSE.x1, z1: SOUTH_HOUSE.z1, x2: SOUTH_HOUSE.x1 + SOUTH_HOUSE.screenThickness, z2: SOUTH_HOUSE.z2 },
  { x1: SOUTH_HOUSE.x1 - 0.1, z1: SOUTH_HOUSE.z1 - 0.1, x2: SOUTH_HOUSE.x1 + SOUTH_HOUSE.screenThickness + 0.07, z2: SOUTH_HOUSE.z1 + 0.52 },
  { x1: PARTITION.x1, z1: PARTITION.z1, x2: PART_D1, z2: PARTITION.z2 },
  { x1: PART_D2, z1: PARTITION.z1, x2: PARTITION.x2, z2: PARTITION.z2 }
);
// 花池（低矮，绕行）
boxes.push({ x1: -2.87, z1: 4.6, x2: -1.86, z2: 8.9 });

// 南屋棚下（11-28）：板车、大黄狗、渔网堆、竹筐按外轮廓挡人
boxes.push(SOUTH_SHED.cart, SOUTH_SHED.cartShafts, SOUTH_SHED.dog, SOUTH_SHED.netPile, SOUTH_SHED.basket);

// 院内障碍：梧桐树干、三轮车、拖拉机头、石榴树干、煤堆、墙角扫帚
boxes.push(
  { x1: -1.02, z1: 5.56, x2: -0.34, z2: 6.24 },
  { x1: -1.1, z1: 3.3, x2: 1.65, z2: 4.5 },
  { x1: 5.6, z1: -3.85, x2: 8.4, z2: -2.35 },
  { x1: 5.89, z1: -4.43, x2: 6.15, z2: -4.17 },
  { x1: -6.15, z1: -4.28, x2: -5.89, z2: -4.02 },
  { x1: -8.9, z1: -3.9, x2: -6.55, z2: -2.3 },
  { x1: 5.0, z1: 3.9, x2: 5.45, z2: 4.35 }
);

export const WALK_COLLIDERS: WalkBox[] = boxes;

// 脚下高度：正房台基/室内砖地、门口两级台阶、东西屋垫高的室内地面与门槛（一层石基 0.4）
export function groundHeightAt(x: number, z: number): number {
  if (x >= -HOUSE_WIDTH / 2 && x <= HOUSE_WIDTH / 2 && z >= HOUSE_BACK_Z && z <= houseFront) {
    if (x >= -HOUSE_WIDTH / 2 + HW && x <= HOUSE_WIDTH / 2 - HW && z <= houseFront - HW) return 0.28;
    return HOUSE.platformHeight;
  }
  for (const xc of doorLanes) {
    if (Math.abs(x - xc) > 0.74) continue;
    if (z > houseFront && z <= houseFront + 0.7) {
      if (z <= houseFront + 0.55) return HOUSE.platformHeight;
      if (z <= houseFront + 0.68) return 0.18;
    }
  }
  // 西屋室内（北段屋身，大门间仍是土地）与门口门槛
  if (
    x >= WEST_WING.x1 + T &&
    x <= WEST_WING.x2 - WEST_WING.wallThickness &&
    z >= WEST_WING.z1 &&
    z <= WEST_WING.gateRoomZ
  )
    return WING_FLOOR;
  if (x >= WEST_WING.x2 - 0.3 && x <= WEST_WING.x2 && z >= WEST_WING.doorZ - 0.5 && z <= WEST_WING.doorZ + 0.5) return WING_FLOOR;
  // 东屋室内与门口门槛
  if (
    x >= EAST_WING.x1 + EAST_WING.wallThickness &&
    x <= EAST_WING.x2 - T &&
    z >= EAST_WING.z1 + EAST_WING.wallThickness &&
    z <= EAST_WING.z2 - EAST_WING.wallThickness
  )
    return WING_FLOOR;
  if (x >= EAST_WING.x1 && x <= EAST_WING.x1 + 0.3 && z >= EAST_WING.doorZ - 0.7 && z <= EAST_WING.doorZ + 0.7) return WING_FLOOR;
  return 0;
}