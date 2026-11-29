"use client";

import { useMemo } from "react";
import * as THREE from "three";
import { Instance, Instances } from "@react-three/drei";
import { FLOWER_BED, HOUSE_BACK_Z, HOUSE_FRONT_Z, SOUTH_HOUSE, TREES } from "@/lib/dimensions";
import { mat } from "@/lib/materials";

function mulberry32(seed: number) {
  let s = seed >>> 0;
  return () => {
    s = (s + 0x6d2b79f5) >>> 0;
    let t = s;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const GREENS = ["#64774c", "#74885a", "#55683f", "#7d8f5e"];
const leafMats = new Map<string, THREE.MeshStandardMaterial>();

function leafMat(color: string) {
  let m = leafMats.get(color);
  if (!m) {
    m = new THREE.MeshStandardMaterial({ color, roughness: 0.92, flatShading: true });
    leafMats.set(color, m);
  }
  return m;
}

function buildTree(seed: number) {
  const rand = mulberry32(seed);
  const branches: { pos: [number, number, number]; quat: [number, number, number, number]; len: number; rTop: number; rBot: number }[] = [];
  const up = new THREE.Vector3(0, 1, 0);

  const grow = (start: THREE.Vector3, dir: THREE.Vector3, len: number, r: number, level: number) => {
    const d = dir.clone().normalize();
    const end = start.clone().addScaledVector(d, len);
    const mid = start.clone().add(end).multiplyScalar(0.5);
    const q = new THREE.Quaternion().setFromUnitVectors(up, d);
    branches.push({
      pos: [mid.x, mid.y, mid.z],
      quat: [q.x, q.y, q.z, q.w],
      len,
      rTop: r * 0.7,
      rBot: r,
    });
    if (level >= 3) return;
    const n = level === 0 ? 3 : 2;
    for (let i = 0; i < n; i++) {
      const nd = d
        .clone()
        .add(new THREE.Vector3((rand() - 0.5) * 1.4, 0.6 + rand() * 0.7, (rand() - 0.5) * 1.4))
        .normalize();
      grow(end, nd, len * (level === 0 ? 0.56 : 0.58 + rand() * 0.12), r * 0.6, level + 1);
    }
  };

  // 11-28 批注「梧桐树太粗了，把树的粗度减少一半」：主干半径 0.28→0.14、侧枝 0.12→0.06（高度不变）；
  // 批注「去掉树叶（树叶太夸张了）保留树枝」：不再生成叶团，只留枝干；
  // 叶团去掉后原两层枝显得太光秃，补一层细枝（总高仍约 5.4 m）
  grow(new THREE.Vector3(0, 0, 0), new THREE.Vector3(0, 1, 0), 2.6, 0.14, 0);
  [-1, 1].forEach((s) =>
    grow(new THREE.Vector3(0, 2.2, 0), new THREE.Vector3(s * 0.85, 0.95, 0.2), 1.6, 0.06, 1)
  );

  return { branches };
}

function Tree({ position, seed, scale = 1 }: { position: [number, number, number]; seed: number; scale?: number }) {
  const data = useMemo(() => buildTree(seed), [seed]);
  // 11-28 批注「这个树太黑了。树皮颜色跟后面的柳树一致」：梧桐树皮改用与柳树相同的 #6b5b48
  const bark = useMemo(() => new THREE.MeshStandardMaterial({ color: "#6b5b48", roughness: 0.95 }), []);
  return (
    <group position={position} scale={scale}>
      {data.branches.map((b, i) => (
        <mesh key={i} position={b.pos} quaternion={b.quat} material={bark} castShadow receiveShadow>
          <cylinderGeometry args={[b.rTop, b.rBot, b.len, 6]} />
        </mesh>
      ))}
    </group>
  );
}

// 石榴树（据 11-28 批注「这里有个石榴树，差不多到窗户一半的高度」）：
// 北屋—东屋空隙、正房东窗下；小乔木约 2.0 m，顶梢到窗高一半（窗台 1.2 + 0.75），
// 细干分枝 + 几颗红石榴；11-28 批注「去掉树叶（树叶太夸张了）保留树枝」：叶簇已去
function buildPomegranate(seed: number) {
  const rand = mulberry32(seed);
  const branches: { pos: [number, number, number]; quat: [number, number, number, number]; len: number; rTop: number; rBot: number }[] = [];
  const fruits: { pos: [number, number, number]; r: number }[] = [];
  const up = new THREE.Vector3(0, 1, 0);
  const add = (a: THREE.Vector3, b: THREE.Vector3, rBot: number, rTop: number) => {
    const d = b.clone().sub(a);
    const len = d.length();
    d.normalize();
    const q = new THREE.Quaternion().setFromUnitVectors(up, d);
    branches.push({
      pos: [(a.x + b.x) / 2, (a.y + b.y) / 2, (a.z + b.z) / 2],
      quat: [q.x, q.y, q.z, q.w],
      len,
      rTop,
      rBot,
    });
  };
  const fork = new THREE.Vector3(0.05, 0.84, 0.02);
  add(new THREE.Vector3(0, 0, 0), fork, 0.055, 0.04);
  for (let i = 0; i < 4; i++) {
    const a = (i / 4) * Math.PI * 2 + rand() * 0.6;
    const mid = new THREE.Vector3(fork.x + Math.cos(a) * 0.26, 1.2 + rand() * 0.14, fork.z + Math.sin(a) * 0.24);
    add(fork, mid, 0.032, 0.022);
    for (let k = 0; k < 2; k++) {
      const b = a + (k === 0 ? -0.5 : 0.5) + (rand() - 0.5) * 0.4;
      const tip = new THREE.Vector3(mid.x + Math.cos(b) * 0.28, mid.y + 0.24 + rand() * 0.12, mid.z + Math.sin(b) * 0.28);
      add(mid, tip, 0.015, 0.007);
      if (rand() < 0.8)
        fruits.push({
          pos: [tip.x + Math.cos(b) * 0.09, tip.y - 0.18, tip.z + Math.sin(b) * 0.09],
          r: 0.05 + rand() * 0.012,
        });
      // 叶簇去掉后枝梢太秃，补一圈细枝（顶梢仍约 2 m）
      for (let j = 0; j < 3; j++) {
        const t = b + (j / 3) * Math.PI * 2 + (rand() - 0.5) * 0.7;
        add(
          tip,
          new THREE.Vector3(tip.x + Math.cos(t) * 0.15, tip.y + 0.16 + rand() * 0.08, tip.z + Math.sin(t) * 0.15),
          0.007,
          0.004
        );
      }
    }
  }
  return { branches, fruits };
}

function Pomegranate({ position, seed = 41 }: { position: [number, number, number]; seed?: number }) {
  const data = useMemo(() => buildPomegranate(seed), [seed]);
  const fruitMat = useMemo(() => new THREE.MeshStandardMaterial({ color: "#a3342a", roughness: 0.5, flatShading: true }), []);
  return (
    <group position={position}>
      {data.branches.map((b, i) => (
        <mesh key={i} position={b.pos} quaternion={b.quat} material={mat("bark", 1, 1)} castShadow receiveShadow>
          <cylinderGeometry args={[b.rTop, b.rBot, b.len, 5]} />
        </mesh>
      ))}
      {data.fruits.map((f, i) => (
        <group key={`f${i}`} position={f.pos}>
          {/* 果柄：叶簇去掉后让果子连着枝梢 */}
          <mesh position={[0, f.r + 0.07, 0]}>
            <cylinderGeometry args={[0.006, 0.008, 0.14, 4]} />
            <meshStandardMaterial color="#4a3a28" roughness={0.95} />
          </mesh>
          <mesh material={fruitMat} castShadow>
            <sphereGeometry args={[f.r, 10, 8]} />
          </mesh>
          <mesh position={[0, f.r * 0.92, 0]} material={fruitMat}>
            <coneGeometry args={[f.r * 0.35, f.r * 0.55, 6]} />
          </mesh>
        </group>
      ))}
    </group>
  );
}

// 柳树（据 11-27 批注「房屋的西北角有一颗柳树」）：院外西北角、石磙西侧，
// 矮粗主干分几股，树冠是一圈下垂直枝；11-28 批注「去掉树叶（树叶太夸张了）保留树枝」：叶簇已去

function buildWillow(seed: number) {
  const rand = mulberry32(seed);
  const up = new THREE.Vector3(0, 1, 0);
  const limbs: { pos: [number, number, number]; quat: [number, number, number, number]; len: number; rTop: number; rBot: number }[] = [];
  const strands: { pos: [number, number, number]; quat: [number, number, number, number]; len: number; r: number }[] = [];

  const seg = (start: THREE.Vector3, dir: THREE.Vector3, len: number, rBot: number, rTop: number) => {
    const d = dir.clone().normalize();
    const end = start.clone().addScaledVector(d, len);
    const q = new THREE.Quaternion().setFromUnitVectors(up, d);
    const mid = start.clone().add(end).multiplyScalar(0.5);
    limbs.push({ pos: [mid.x, mid.y, mid.z], quat: [q.x, q.y, q.z, q.w], len, rTop, rBot });
    return end;
  };

  // 整树约 7.2 m：先高过檐口（据 11-27 批注「柳树要高于房檐」），再整体加高（「树太小。继续加高」）
  const fork = seg(new THREE.Vector3(0, 0, 0), new THREE.Vector3(0.05, 1, 0.02), 4.0, 0.24, 0.16);
  const arms: THREE.Vector3[] = [];
  for (let i = 0; i < 5; i++) {
    const a = (i / 5) * Math.PI * 2 + rand() * 0.5;
    arms.push(seg(fork, new THREE.Vector3(Math.cos(a) * 0.78, 0.85 + rand() * 0.2, Math.sin(a) * 0.78), 1.6 + rand() * 0.6, 0.11, 0.05));
  }
  const tips: THREE.Vector3[] = [...arms];
  arms.forEach((p) => {
    for (let k = 0; k < 2; k++) {
      const a = rand() * Math.PI * 2;
      tips.push(seg(p, new THREE.Vector3(Math.cos(a) * 0.85, 0.5 + rand() * 0.3, Math.sin(a) * 0.85), 0.9 + rand() * 0.4, 0.045, 0.018));
    }
  });

  // 垂枝挂点：枝梢 + 两圈树冠外沿（南侧收一点，别整棵压到屋面上）
  const ringPts: THREE.Vector3[] = [];
  for (let ring = 0; ring < 2; ring++) {
    const count = 18 + ring * 8;
    for (let i = 0; i < count; i++) {
      const a = rand() * Math.PI * 2;
      const rr = 0.8 + ring * 0.75 + rand() * 0.8;
      let dz = Math.sin(a) * rr;
      if (dz > 0) dz *= 0.78;
      ringPts.push(new THREE.Vector3(Math.cos(a) * rr, 5.35 + rand() * (1.55 - ring * 0.3), dz));
    }
  }

  // 叶簇去掉后外沿挂点悬在空中，补一根从最近枝梢伸出的细枝把它们连回树身
  ringPts.forEach((p) => {
    let near = tips[0];
    let bd = Infinity;
    tips.forEach((t) => {
      const dd = (t.x - p.x) ** 2 + (t.z - p.z) ** 2;
      if (dd < bd) {
        bd = dd;
        near = t;
      }
    });
    const d = p.clone().sub(near);
    const len = d.length();
    d.normalize();
    const q = new THREE.Quaternion().setFromUnitVectors(up, d);
    const mid = near.clone().add(p).multiplyScalar(0.5);
    limbs.push({ pos: [mid.x, mid.y, mid.z], quat: [q.x, q.y, q.z, q.w], len, rTop: 0.004, rBot: 0.011 });
  });

  const anchors: THREE.Vector3[] = [...tips, ...ringPts];
  anchors.forEach((p) => {
    const len = Math.min(1.4 + rand() * 2.2, p.y - 2.3);
    if (len < 0.4) return;
    const d = new THREE.Vector3((rand() - 0.5) * 0.2, -1, (rand() - 0.5) * 0.2).normalize();
    const q = new THREE.Quaternion().setFromUnitVectors(up, d);
    const mid = p.clone().addScaledVector(d, len / 2);
    strands.push({ pos: [mid.x, mid.y, mid.z], quat: [q.x, q.y, q.z, q.w], len, r: 0.007 + rand() * 0.005 });
  });

  return { limbs, strands };
}

function Willow({ position }: { position: [number, number, number] }) {
  const data = useMemo(() => buildWillow(97), []);
  return (
    <group position={position}>
      {data.limbs.map((b, i) => (
        <mesh key={`l${i}`} position={b.pos} quaternion={b.quat} castShadow receiveShadow>
          <cylinderGeometry args={[b.rTop, b.rBot, b.len, 7]} />
          <meshStandardMaterial color="#6b5b48" roughness={0.95} />
        </mesh>
      ))}
      <Instances limit={data.strands.length} castShadow>
        <cylinderGeometry args={[0.005, 0.009, 1, 4]} />
        <meshStandardMaterial color="#5f5a3c" roughness={0.95} />
        {data.strands.map((s, i) => (
          <Instance key={i} position={s.pos} quaternion={s.quat} scale={[1, s.len, 1]} />
        ))}
      </Instances>
    </group>
  );
}

// 迎门墙前 1 m 花池：砖石池沿 + 花草
function FlowerBed() {
  const { x1, x2, z1, z2, height } = FLOWER_BED;
  const w = x2 - x1;
  const d = z2 - z1;
  const cx = (x1 + x2) / 2;
  const cz = (z1 + z2) / 2;

  const plants = useMemo(() => {
    const rand = mulberry32(83);
    const out: { pos: [number, number, number]; r: number; color: string }[] = [];
    for (let i = 0; i < 34; i++) {
      const t = rand();
      out.push({
        pos: [x1 + 0.14 + rand() * (w - 0.28), height + 0.1 + rand() * 0.14, z1 + 0.2 + t * (d - 0.4) + (rand() - 0.5) * 0.3],
        r: 0.1 + rand() * 0.13,
        color: GREENS[Math.floor(rand() * GREENS.length)],
      });
    }
    const flowers = ["#c4573e", "#d3953f", "#b45a77", "#d9c26a"];
    for (let i = 0; i < 14; i++) {
      out.push({
        pos: [x1 + 0.2 + rand() * (w - 0.4), height + 0.24 + rand() * 0.18, z1 + 0.3 + rand() * (d - 0.6)],
        r: 0.045 + rand() * 0.03,
        color: flowers[Math.floor(rand() * flowers.length)],
      });
    }
    return out;
  }, [x1, x2, z1, z2, w, d, height]);

  return (
    <group>
      <mesh position={[cx, height / 2, cz]} material={mat("stone", 0.5, 0.3)} castShadow receiveShadow>
        <boxGeometry args={[w, height, d]} />
      </mesh>
      <mesh position={[cx, height - 0.03, cz]} receiveShadow material={mat("field", 0.4, 2)}>
        <boxGeometry args={[w - 0.12, 0.06, d - 0.12]} />
      </mesh>
      {plants.map((p, i) => (
        <mesh key={i} position={p.pos} material={leafMat(p.color)} castShadow>
          <icosahedronGeometry args={[p.r, 0]} />
        </mesh>
      ))}
    </group>
  );
}

// 北屋与东屋空隙里停的小四轮拖拉机头（据 11-27 批注「靠近东屋的一侧，听着这拖拉机头」）：
// 局部坐标朝 +x，车头朝西（−x）停
// 小四轮拖拉机头的共用材质（暗红旧漆 + 灰铁 + 黑胶）
const tractorMats = {
  red: new THREE.MeshStandardMaterial({ color: "#6f3227", roughness: 0.64, metalness: 0.18 }),
  redDark: new THREE.MeshStandardMaterial({ color: "#5e2a21", roughness: 0.72, metalness: 0.15, side: THREE.DoubleSide }),
  redFade: new THREE.MeshStandardMaterial({ color: "#7c3c2d", roughness: 0.7, metalness: 0.1 }),
  steel: new THREE.MeshStandardMaterial({ color: "#5f5a51", roughness: 0.5, metalness: 0.45 }),
  iron: new THREE.MeshStandardMaterial({ color: "#3a3b38", roughness: 0.72, metalness: 0.3 }),
  tire: new THREE.MeshStandardMaterial({ color: "#2b2822", roughness: 0.96 }),
  rubber: new THREE.MeshStandardMaterial({ color: "#1d1c1a", roughness: 0.9 }),
  seat: new THREE.MeshStandardMaterial({ color: "#2b2721", roughness: 0.88 }),
  glass: new THREE.MeshStandardMaterial({ color: "#d8d2b8", roughness: 0.32, metalness: 0.25 }),
};

// 北屋—东屋空隙里的小四轮拖拉机头（暗红，车头朝西），只留前段车身。
// 11-28 批注重做（「拖拉机头太假」）：按真车比例重搭——后大轮/前小轮带花纹与钢圈、
// 圆顶机罩、散热格栅与圆灯、竖排气管+消声器、方向盘三辐、座椅弹簧、挡泥板
function TractorHead({ position, rotY = 0, scale = 1 }: { position: [number, number, number]; rotY?: number; scale?: number }) {
  const rearLugs = useMemo(() => Array.from({ length: 18 }, (_, i) => (i * Math.PI * 2) / 18), []);
  const T = tractorMats;
  return (
    <group position={position} rotation={[0, rotY, 0]} scale={scale}>
      {/* —— 后轴 + 后大轮（人字花纹、钢圈、轮毂螺栓、挡泥板） —— */}
      <mesh position={[-0.38, 0.54, 0]} rotation={[Math.PI / 2, 0, 0]} material={T.steel} castShadow>
        <cylinderGeometry args={[0.055, 0.055, 1.02, 10]} />
      </mesh>
      {[0.52, -0.52].map((z) => (
        <group key={`rear-${z}`} position={[-0.38, 0.54, z]}>
          <mesh rotation={[Math.PI / 2, 0, 0]} material={T.tire} castShadow receiveShadow>
            <cylinderGeometry args={[0.54, 0.54, 0.26, 22]} />
          </mesh>
          {rearLugs.map((a, i) => (
            <mesh key={i} position={[Math.cos(a) * 0.525, Math.sin(a) * 0.525, 0]} rotation={[0, 0, a]} material={T.tire} castShadow>
              <boxGeometry args={[0.07, 0.06, 0.27]} />
            </mesh>
          ))}
          {/* 钢圈 + 辐板 + 螺栓 */}
          <mesh rotation={[Math.PI / 2, 0, 0]} position={[0, 0, z > 0 ? 0.11 : -0.11]} material={T.steel}>
            <cylinderGeometry args={[0.32, 0.32, 0.05, 18]} />
          </mesh>
          <mesh rotation={[Math.PI / 2, 0, 0]} position={[0, 0, z > 0 ? 0.13 : -0.13]} material={T.redDark}>
            <cylinderGeometry args={[0.14, 0.14, 0.05, 12]} />
          </mesh>
          {[0, 1, 2, 3, 4, 5].map((k) => (
            <mesh key={k} position={[Math.cos((k * Math.PI) / 3) * 0.23, Math.sin((k * Math.PI) / 3) * 0.23, z > 0 ? 0.155 : -0.155]} material={T.iron}>
              <sphereGeometry args={[0.02, 6, 5]} />
            </mesh>
          ))}
          {/* 弧形挡泥板 */}
          <mesh rotation={[Math.PI / 2, 0, 0]} material={T.redDark} castShadow>
            <cylinderGeometry args={[0.585, 0.585, 0.31, 18, 1, true, Math.PI / 2, Math.PI]} />
          </mesh>
          {/* 挡泥板支架 */}
          <mesh position={[0.05, -0.14, z > 0 ? -0.15 : 0.15]} rotation={[0, 0, 0.6]} material={T.iron}>
            <boxGeometry args={[0.46, 0.035, 0.035]} />
          </mesh>
        </group>
      ))}
      {/* —— 前轴 + 前小轮（胎面横棱、转向打一点角度） —— */}
      <mesh position={[1.02, 0.34, 0]} material={T.iron} castShadow>
        <boxGeometry args={[0.09, 0.1, 0.86]} />
      </mesh>
      {[0.4, -0.4].map((z) => (
        <group key={`front-${z}`} position={[1.02, 0.33, z]} rotation={[0, 0.16, 0]}>
          <mesh rotation={[Math.PI / 2, 0, 0]} material={T.tire} castShadow>
            <cylinderGeometry args={[0.33, 0.33, 0.15, 18]} />
          </mesh>
          {[0.042, -0.042].map((dz) => (
            <mesh key={dz} position={[0, 0, dz]} material={T.tire}>
              <torusGeometry args={[0.325, 0.013, 6, 20]} />
            </mesh>
          ))}
          <mesh rotation={[Math.PI / 2, 0, 0]} position={[0, 0, z > 0 ? 0.065 : -0.065]} material={T.steel}>
            <cylinderGeometry args={[0.17, 0.17, 0.04, 14]} />
          </mesh>
          <mesh rotation={[Math.PI / 2, 0, 0]} position={[0, 0, z > 0 ? 0.08 : -0.08]} material={T.iron}>
            <cylinderGeometry args={[0.06, 0.06, 0.05, 10]} />
          </mesh>
          <mesh position={[0, 0.33, 0]} material={T.steel}>
            <cylinderGeometry args={[0.03, 0.03, 0.12, 8]} />
          </mesh>
        </group>
      ))}
      {/* —— 车架大梁 —— */}
      {[0.22, -0.22].map((z) => (
        <mesh key={`rail-${z}`} position={[0.04, 0.6, z]} material={T.iron} castShadow>
          <boxGeometry args={[1.92, 0.1, 0.07]} />
        </mesh>
      ))}
      {/* —— 机罩：平箱体 + 圆顶 —— */}
      <mesh position={[0.62, 0.82, 0]} material={T.red} castShadow receiveShadow>
        <boxGeometry args={[1.02, 0.42, 0.5]} />
      </mesh>
      <mesh position={[0.62, 1.02, 0]} rotation={[0, 0, Math.PI / 2]} scale={[0.7, 1, 1]} material={T.red} castShadow>
        <cylinderGeometry args={[0.25, 0.25, 1.02, 16]} />
      </mesh>
      {/* 机罩后封板（挡住圆顶的平截面） */}
      <mesh position={[0.1, 0.97, 0]} material={T.redDark} castShadow>
        <boxGeometry args={[0.05, 0.46, 0.5]} />
      </mesh>
      {/* 机罩侧面散热百叶 */}
      {[0.22, -0.22].map((z) =>
        [0.44, 0.52, 0.6, 0.68].map((x) => (
          <mesh key={`louver-${z}-${x}`} position={[x, 0.86, z]} material={T.iron}>
            <boxGeometry args={[0.05, 0.2, 0.014]} />
          </mesh>
        ))
      )}
      {/* 发动机缸体（机罩下的实体） */}
      <mesh position={[0.62, 0.52, 0]} material={T.iron} castShadow>
        <boxGeometry args={[0.8, 0.3, 0.36]} />
      </mesh>
      <mesh position={[0.58, 0.36, 0]} material={T.iron}>
        <boxGeometry args={[0.6, 0.1, 0.3]} />
      </mesh>
      {/* —— 前脸：格栅 + 圆灯 + 配重架 —— */}
      <mesh position={[1.13, 0.84, 0]} material={T.redDark} castShadow>
        <boxGeometry args={[0.06, 0.44, 0.52]} />
      </mesh>
      <mesh position={[1.16, 0.84, 0]} material={T.iron}>
        <boxGeometry args={[0.05, 0.36, 0.44]} />
      </mesh>
      {[-0.14, -0.07, 0, 0.07, 0.14].map((z) => (
        <mesh key={`bar-${z}`} position={[1.19, 0.84, z]} material={T.steel}>
          <boxGeometry args={[0.02, 0.32, 0.028]} />
        </mesh>
      ))}
      <mesh position={[1.06, 1.22, 0]} material={T.steel} castShadow>
        <cylinderGeometry args={[0.045, 0.045, 0.05, 10]} />
      </mesh>
      {[0.19, -0.19].map((z) => (
        <group key={`lamp-${z}`} position={[1.17, 1.03, z]} rotation={[0, 0, Math.PI / 2]}>
          <mesh material={T.steel} castShadow>
            <cylinderGeometry args={[0.062, 0.072, 0.06, 14]} />
          </mesh>
          <mesh position={[0, 0.033, 0]} material={T.glass}>
            <cylinderGeometry args={[0.05, 0.05, 0.012, 14]} />
          </mesh>
        </group>
      ))}
      <mesh position={[1.26, 0.55, 0]} material={T.iron} castShadow>
        <boxGeometry args={[0.12, 0.18, 0.56]} />
      </mesh>
      {[0.16, -0.16].map((z) => (
        <mesh key={`rib-${z}`} position={[1.31, 0.55, z]} material={T.steel}>
          <boxGeometry args={[0.03, 0.16, 0.04]} />
        </mesh>
      ))}
      {/* —— 排气管 + 消声器 + 防雨帽 —— */}
      <mesh position={[0.86, 1.32, 0.1]} material={T.iron} castShadow>
        <cylinderGeometry args={[0.026, 0.03, 0.5, 8]} />
      </mesh>
      <mesh position={[0.86, 1.3, 0.1]} material={T.iron} castShadow>
        <cylinderGeometry args={[0.062, 0.062, 0.28, 12]} />
      </mesh>
      <mesh position={[0.86, 1.47, 0.1]} material={T.steel} castShadow>
        <coneGeometry args={[0.06, 0.05, 12]} />
      </mesh>
      {/* —— 燃油箱 + 仪表台 + 仪表 —— */}
      <mesh position={[-0.14, 1.04, 0]} rotation={[Math.PI / 2, 0, 0]} material={T.redFade} castShadow>
        <cylinderGeometry args={[0.13, 0.13, 0.36, 14]} />
      </mesh>
      <mesh position={[-0.14, 1.18, 0.06]} material={T.steel}>
        <cylinderGeometry args={[0.03, 0.03, 0.04, 8]} />
      </mesh>
      <mesh position={[0.05, 0.9, 0]} material={T.redDark} castShadow>
        <boxGeometry args={[0.05, 0.3, 0.44]} />
      </mesh>
      {[0.1, -0.1].map((z) => (
        <group key={`gauge-${z}`} position={[0.02, 0.96, z]} rotation={[0, 0, Math.PI / 2]}>
          <mesh material={T.iron}>
            <cylinderGeometry args={[0.045, 0.045, 0.02, 12]} />
          </mesh>
          <mesh position={[0, -0.012, 0]} material={T.glass}>
            <cylinderGeometry args={[0.036, 0.036, 0.006, 12]} />
          </mesh>
        </group>
      ))}
      {/* —— 转向柱 + 三辐方向盘 —— */}
      <mesh position={[-0.06, 1.08, 0]} rotation={[0, 0, 0.66]} material={T.steel} castShadow>
        <cylinderGeometry args={[0.03, 0.038, 0.38, 10]} />
      </mesh>
      <group position={[-0.17, 1.24, 0]} rotation={[0, 0, 0.66]}>
        <group rotation={[-Math.PI / 2, 0, 0]}>
          <mesh material={T.rubber} castShadow>
            <torusGeometry args={[0.17, 0.016, 8, 22]} />
          </mesh>
          {[0, (Math.PI * 2) / 3, (Math.PI * 4) / 3].map((a) => (
            <mesh key={a} rotation={[0, 0, a]} material={T.iron}>
              <boxGeometry args={[0.3, 0.02, 0.014]} />
            </mesh>
          ))}
          <mesh rotation={[Math.PI / 2, 0, 0]} material={T.iron}>
            <cylinderGeometry args={[0.045, 0.045, 0.06, 10]} />
          </mesh>
        </group>
      </group>
      {/* —— 挡位/液压操纵杆 —— */}
      {[
        [-0.38, 0.06, 0.2],
        [-0.42, -0.06, 0.12],
      ].map(([x, z, tilt], i) => (
        <group key={`lever-${i}`} position={[x, 0.76, z]} rotation={[0.12, 0, tilt]}>
          <mesh position={[0, 0.15, 0]} material={T.steel} castShadow>
            <cylinderGeometry args={[0.016, 0.02, 0.3, 8]} />
          </mesh>
          <mesh position={[0, 0.31, 0]} material={T.rubber}>
            <sphereGeometry args={[0.035, 8, 6]} />
          </mesh>
        </group>
      ))}
      {/* —— 座椅：弹簧 + 座盆 + 靠背 —— */}
      <mesh position={[-0.66, 0.7, 0]} material={T.iron} castShadow>
        <cylinderGeometry args={[0.045, 0.045, 0.24, 8]} />
      </mesh>
      <mesh position={[-0.66, 0.85, 0]} material={T.steel}>
        <cylinderGeometry args={[0.055, 0.055, 0.1, 8]} />
      </mesh>
      <mesh position={[-0.66, 0.92, 0]} material={T.seat} castShadow>
        <boxGeometry args={[0.4, 0.06, 0.42]} />
      </mesh>
      <mesh position={[-0.85, 1.07, 0]} rotation={[0, 0, 0.14]} material={T.seat} castShadow>
        <boxGeometry args={[0.05, 0.3, 0.4]} />
      </mesh>
      {/* —— 后桥：牵引架 + 提升臂 + 动力输出轴 —— */}
      <mesh position={[-1.0, 0.5, 0]} material={T.iron} castShadow>
        <boxGeometry args={[0.5, 0.08, 0.12]} />
      </mesh>
      {[0.2, -0.2].map((z) => (
        <mesh key={`lift-${z}`} position={[-0.78, 0.63, z]} rotation={[0, 0, 0.35]} material={T.iron} castShadow>
          <boxGeometry args={[0.52, 0.05, 0.05]} />
        </mesh>
      ))}
      <mesh position={[-0.94, 0.42, 0]} rotation={[0, 0, Math.PI / 2]} material={T.steel}>
        <cylinderGeometry args={[0.04, 0.04, 0.12, 10]} />
      </mesh>
    </group>
  );
}

// 南屋东侧隔墙北墙角靠着的扫帚和铁锹（据 11-27 批注「这里有扫把和铁锹」）
function BroomShovel({ position, rotY = 0 }: { position: [number, number, number]; rotY?: number }) {
  return (
    <group position={position} rotation={[0, rotY, 0]}>
      {/* 大扫帚：高粱穗朝下杵地、竹柄朝上，斜靠墙 */}
      <group position={[-0.13, 0, 0]} rotation={[0.2, 0.12, 0]}>
        <mesh position={[0, 0.2, 0]} castShadow>
          <cylinderGeometry args={[0.035, 0.13, 0.4, 8]} />
          <meshStandardMaterial color="#b3a06e" roughness={0.95} flatShading />
        </mesh>
        <mesh position={[0, 0.43, 0]} castShadow>
          <cylinderGeometry args={[0.036, 0.036, 0.06, 8]} />
          <meshStandardMaterial color="#5c4a33" roughness={0.9} />
        </mesh>
        <mesh position={[0, 1.04, 0]} castShadow>
          <cylinderGeometry args={[0.016, 0.02, 1.22, 6]} />
          <meshStandardMaterial color="#8a6b45" roughness={0.9} />
        </mesh>
      </group>
      {/* 铁锹：木柄 + 铁头，刃朝下抵地；锹面顺墙，只见窄边 */}
      <group position={[0.12, 0, 0]} rotation={[0.16, -0.08, 0]}>
        <mesh position={[0, 0.9, 0]} castShadow>
          <cylinderGeometry args={[0.015, 0.018, 1.32, 6]} />
          <meshStandardMaterial color="#7a5f3f" roughness={0.9} />
        </mesh>
        <group position={[0, 0.02, 0.02]}>
          <mesh position={[0, 0.27, 0]} castShadow>
            <boxGeometry args={[0.17, 0.16, 0.012]} />
            <meshStandardMaterial color="#6b7477" roughness={0.5} metalness={0.4} />
          </mesh>
          <mesh position={[0, 0.13, 0]} castShadow>
            <boxGeometry args={[0.11, 0.14, 0.012]} />
            <meshStandardMaterial color="#6b7477" roughness={0.5} metalness={0.4} />
          </mesh>
          <mesh position={[0, 0.05, 0]} castShadow>
            <boxGeometry args={[0.125, 0.02, 0.05]} />
            <meshStandardMaterial color="#3f4547" roughness={0.6} metalness={0.45} />
          </mesh>
        </group>
      </group>
    </group>
  );
}

// 北屋与西屋之间空隙西头的一堆煤，用塑料布盖着（据 11-27 批注「放着一堆碳，用塑料布盖着」）
function CoalPile({ position, rotY = 0 }: { position: [number, number, number]; rotY?: number }) {
  const tarp = "#9ba199";
  return (
    <group position={position} rotation={[0, rotY, 0]}>
      {/* 露在布外的几块煤 */}
      {[
        [-0.98, 0.09, 0.45, 0.17],
        [-0.78, 0.06, -0.55, 0.13],
        [1.0, 0.08, 0.42, 0.15],
      ].map(([x, y, z, r], i) => (
        <mesh key={i} position={[x, y, z]} rotation={[0.5 * i, 1.1 * i, 0.35]} castShadow>
          <icosahedronGeometry args={[r, 0]} />
          <meshStandardMaterial color="#26231f" roughness={0.92} />
        </mesh>
      ))}
      {/* 塑料布罩着的煤堆：低多边形布面，边缘垂到地上 */}
      <mesh position={[0, 0.01, 0]} scale={[1.14, 0.5, 0.78]} rotation={[0, 0.35, 0]} castShadow receiveShadow>
        <icosahedronGeometry args={[1, 1]} />
        <meshStandardMaterial color={tarp} roughness={0.42} metalness={0.08} flatShading side={THREE.DoubleSide} />
      </mesh>
      {/* 压住布边的碎砖头 */}
      {[
        [-1.06, 0.05, 0.66, 0.3],
        [1.02, 0.05, -0.52, -0.2],
        [0.86, 0.06, 0.72, 0.1],
      ].map(([x, y, z, r], i) => (
        <mesh key={`b-${i}`} position={[x, y, z]} rotation={[0, r, 0]} castShadow receiveShadow>
          <boxGeometry args={[0.24, 0.09, 0.12]} />
          <meshStandardMaterial color="#7d5340" roughness={0.95} />
        </mesh>
      ))}
    </group>
  );
}

// 晾衣绳：从西屋东墙的窗户拉到东屋西墙的窗户，横跨整个院子
// （据 11-27 批注「从西屋到东屋的窗户上，有个晾衣绳」；原来立在院心的木杆已去掉，据批注「去掉这个柱子」）
function Clothesline() {
  const curve = useMemo(
    () =>
      new THREE.QuadraticBezierCurve3(
        new THREE.Vector3(-4.96, 2.36, 2.8),
        new THREE.Vector3(0.2, 1.98, 2.9),
        new THREE.Vector3(5.36, 2.28, 3.0)
      ),
    []
  );
  // 衣服靠西屋一侧挂（与实拍一致），绳子东段空着
  const cloths = useMemo(
    () => [
      { t: 0.08, color: "#d9d3c3", rot: 0.08 },
      { t: 0.15, color: "#a9b8c4", rot: -0.05 },
      { t: 0.22, color: "#c7a49a", rot: 0.1 },
    ],
    []
  );

  return (
    <group>
      <mesh>
        <tubeGeometry args={[curve, 60, 0.012, 5, false]} />
        <meshStandardMaterial color="#dcd6c6" roughness={0.8} />
      </mesh>
      {cloths.map((c) => {
        const p = curve.getPoint(c.t);
        return (
          <mesh key={c.t} position={[p.x, p.y - 0.36, p.z]} rotation={[0, c.rot, 0]} castShadow>
            <planeGeometry args={[0.55, 0.7]} />
            <meshStandardMaterial color={c.color} roughness={0.95} side={THREE.DoubleSide} />
          </mesh>
        );
      })}
    </group>
  );
}

// 檐下挂的玉米
function CornBundles() {
  const z = HOUSE_FRONT_Z - 0.05;
  const bundles: [number, number, number][] = [
    [-7.4, 2.75, z],
    [-6.6, 2.75, z],
    [0.5, 2.75, z],
    [7.0, 2.75, z],
  ];
  return (
    <group>
      {bundles.map(([x, y, z], bi) => (
        <group key={bi} position={[x, y, z]}>
          <mesh position={[0, 0.24, 0]}>
            <cylinderGeometry args={[0.008, 0.008, 0.5, 4]} />
            <meshStandardMaterial color="#8a7550" roughness={0.9} />
          </mesh>
          {[-0.1, 0.1, 0, -0.05, 0.05].map((dx, i) => (
            <mesh key={i} position={[dx, -0.02 - Math.abs(dx) * 0.6, (i % 2 === 0 ? 0.05 : -0.05)]} rotation={[0.08 * i, 0, dx * 1.4]} castShadow>
              <cylinderGeometry args={[0.052, 0.058, 0.38, 6]} />
              <meshStandardMaterial color={i % 2 === 0 ? "#d9a33f" : "#c99534"} roughness={0.72} />
            </mesh>
          ))}
        </group>
      ))}
    </group>
  );
}

// 辣椒串
function PepperStrings() {
  const z = HOUSE_FRONT_Z - 0.05;
  const spots: [number, number, number][] = [
    [-7.9, 2.8, z],
    [1.2, 2.8, z],
  ];
  return (
    <group>
      {spots.map(([x, y, z], i) => (
        <mesh key={i} position={[x, y, z]} castShadow>
          <cylinderGeometry args={[0.03, 0.09, 0.55, 7]} />
          <meshStandardMaterial color="#b53a22" roughness={0.7} />
        </mesh>
      ))}
    </group>
  );
}

// 正房西北角：石磙横躺在山墙石基旁，脚边散几块旧砖（照片参照）
function StoneRoller() {
  const bricks: { p: [number, number, number]; r: number }[] = [
    { p: [0.5, 0.03, -0.3], r: 0.5 },
    { p: [-0.42, 0.028, -0.26], r: -0.15 },
    { p: [0.1, 0.03, -0.5], r: 1.2 },
  ];
  // 正房西北角背面（北侧）墙根，横躺一只石磙
  return (
    <group position={[-8.62, -0.06, HOUSE_BACK_Z - 0.62]} rotation={[0, 0.08, 0]}>
      <mesh position={[0, 0.29, 0]} rotation={[0, 0, Math.PI / 2]} material={mat("stone", 1.6, 0.9)} castShadow receiveShadow>
        <cylinderGeometry args={[0.27, 0.285, 0.86, 20]} />
      </mesh>
      {/* 轴孔 */}
      {[0.44, -0.44].map((d) => (
        <mesh key={d} position={[d, 0.29, 0]} rotation={[0, 0, Math.PI / 2]}>
          <boxGeometry args={[0.1, 0.028, 0.1]} />
          <meshStandardMaterial color="#3a352c" roughness={0.95} />
        </mesh>
      ))}
      {bricks.map((b, i) => (
        <mesh key={i} position={b.p} rotation={[0, b.r, 0]} material={mat("brickRed", 0.12, 0.03)} castShadow receiveShadow>
          <boxGeometry args={[0.24, 0.06, 0.115]} />
        </mesh>
      ))}
    </group>
  );
}

// 农用三轮车的旧蓝漆、旧木板等材质
const tricycleMats = {
  blue: new THREE.MeshStandardMaterial({ color: "#4a7186", roughness: 0.68, metalness: 0.12 }),
  blueDark: new THREE.MeshStandardMaterial({ color: "#3a5a6d", roughness: 0.72, metalness: 0.1, side: THREE.DoubleSide }),
  blueFade: new THREE.MeshStandardMaterial({ color: "#5b8093", roughness: 0.66, metalness: 0.1 }),
  wood: new THREE.MeshStandardMaterial({ color: "#6b573f", roughness: 0.92 }),
  rust: new THREE.MeshStandardMaterial({ color: "#6a4130", roughness: 0.95 }),
  grit: new THREE.MeshStandardMaterial({ color: "#6c6351", roughness: 1 }),
  tail: new THREE.MeshStandardMaterial({ color: "#8f2f24", roughness: 0.5, metalness: 0.15 }),
};

// 南屋前的农用三轮车（旧蓝漆货厢，车头朝东）。11-28 批注重做（「仔细做一下三轮车」）：
// 原来只有三个黑轮子和一个蓝盒子——现在补前叉/车把/圆灯/前挡泥板、油箱、发动机与散热片、
// 链罩、座椅与踏板、后桥差速包与钢板弹簧、带竖筋和木板的货厢与尾门（合页/门闩）、排气筒、尾灯、锈斑
function Tricycle({ position, rotY = 0.05 }: { position: [number, number, number]; rotY?: number }) {
  const T = tractorMats;
  const C = tricycleMats;
  return (
    <group position={position} rotation={[0, rotY, 0]}>
      {/* —— 前轮：胎 + 钢圈 + 辐条 —— */}
      <group position={[0.85, 0.28, 0]}>
        <mesh rotation={[Math.PI / 2, 0, 0]} material={T.tire} castShadow>
          <cylinderGeometry args={[0.28, 0.28, 0.08, 20]} />
        </mesh>
        {[0.043, -0.043].map((dz) => (
          <mesh key={dz} position={[0, 0, dz]} material={T.tire}>
            <torusGeometry args={[0.265, 0.009, 5, 20]} />
          </mesh>
        ))}
        {[0.045, -0.045].map((dz) => (
          <mesh key={`rim-${dz}`} position={[0, 0, dz]} rotation={[Math.PI / 2, 0, 0]} material={T.steel}>
            <cylinderGeometry args={[0.165, 0.165, 0.016, 16]} />
          </mesh>
        ))}
        {[0.052, -0.052].map((dz) =>
          [0, 1, 2, 3, 4, 5].map((i) => (
            <mesh key={`sp-${dz}-${i}`} position={[0, 0, dz]} rotation={[0, 0, (i * Math.PI) / 6]} material={T.steel}>
              <boxGeometry args={[0.32, 0.012, 0.012]} />
            </mesh>
          ))
        )}
        <mesh rotation={[Math.PI / 2, 0, 0]} material={T.iron}>
          <cylinderGeometry args={[0.04, 0.04, 0.12, 8]} />
        </mesh>
        {/* 胎面中棱 */}
        <mesh material={T.tire}>
          <torusGeometry args={[0.283, 0.01, 5, 22]} />
        </mesh>
      </group>
      {/* 前挡泥板 + 支杆 */}
      <mesh position={[0.85, 0.29, 0]} rotation={[Math.PI / 2, 0, 0]} material={C.blueDark} castShadow>
        <cylinderGeometry args={[0.3, 0.3, 0.12, 16, 1, true, Math.PI / 2, Math.PI]} />
      </mesh>
      {[0.07, -0.07].map((z) => (
        <mesh key={`fstrut-${z}`} position={[0.84, 0.41, z]} rotation={[0, 0, -0.55]} material={T.iron}>
          <boxGeometry args={[0.36, 0.02, 0.02]} />
        </mesh>
      ))}
      {/* —— 前叉 + 立管 + 车把 —— */}
      {[0.07, -0.07].map((z) => (
        <mesh key={`fork-${z}`} position={[0.745, 0.57, z]} rotation={[0, 0, 0.34]} material={T.steel} castShadow>
          <cylinderGeometry args={[0.023, 0.026, 0.66, 8]} />
        </mesh>
      ))}
      <mesh position={[0.625, 0.95, 0]} material={T.steel} castShadow>
        <cylinderGeometry args={[0.03, 0.036, 0.22, 8]} />
      </mesh>
      <mesh position={[0.6, 1.06, 0]} rotation={[Math.PI / 2, 0, 0]} material={T.iron} castShadow>
        <cylinderGeometry args={[0.022, 0.022, 0.64, 8]} />
      </mesh>
      {[0.29, -0.29].map((z) => (
        <mesh key={`grip-${z}`} position={[0.6, 1.06, z]} rotation={[Math.PI / 2, 0, 0]} material={T.rubber} castShadow>
          <cylinderGeometry args={[0.028, 0.028, 0.12, 8]} />
        </mesh>
      ))}
      {/* 车头圆灯 */}
      <group position={[0.69, 1.0, 0]} rotation={[0, 0, Math.PI / 2]}>
        <mesh material={T.steel} castShadow>
          <cylinderGeometry args={[0.062, 0.07, 0.08, 14]} />
        </mesh>
        <mesh position={[0, 0.043, 0]} material={T.glass}>
          <cylinderGeometry args={[0.05, 0.05, 0.012, 14]} />
        </mesh>
      </group>
      {/* —— 车架 + 油箱 + 发动机 —— */}
      <mesh position={[0.25, 0.62, 0]} rotation={[0, 0, 0.15]} material={T.iron} castShadow>
        <boxGeometry args={[0.82, 0.055, 0.055]} />
      </mesh>
      <mesh position={[0.45, 0.62, 0]} rotation={[0, 0, 1.0]} material={T.iron} castShadow>
        <boxGeometry args={[0.5, 0.05, 0.05]} />
      </mesh>
      <mesh position={[0.55, 0.77, 0]} material={C.blueDark} castShadow>
        <boxGeometry args={[0.24, 0.13, 0.2]} />
      </mesh>
      <mesh position={[0.55, 0.68, 0]} material={T.iron}>
        <boxGeometry args={[0.08, 0.1, 0.16]} />
      </mesh>
      <mesh position={[0.6, 0.85, 0]} material={T.steel}>
        <cylinderGeometry args={[0.03, 0.03, 0.03, 8]} />
      </mesh>
      <mesh position={[0.2, 0.45, 0]} material={T.iron} castShadow>
        <boxGeometry args={[0.34, 0.26, 0.24]} />
      </mesh>
      {[0.38, 0.44, 0.5, 0.56].map((y) => (
        <mesh key={`fin-${y}`} position={[0.2, y, 0]} material={T.steel}>
          <boxGeometry args={[0.36, 0.012, 0.26]} />
        </mesh>
      ))}
      {/* 链罩 + 启动杆 */}
      <mesh position={[-0.05, 0.4, 0.14]} material={C.blueDark} castShadow>
        <boxGeometry args={[0.5, 0.14, 0.03]} />
      </mesh>
      <mesh position={[0.1, 0.44, 0.19]} rotation={[0.5, 0, 0.5]} material={T.steel}>
        <cylinderGeometry args={[0.012, 0.012, 0.22, 6]} />
      </mesh>
      {/* —— 座椅 + 踏板 —— */}
      <mesh position={[0.3, 0.82, 0]} material={T.seat} castShadow>
        <boxGeometry args={[0.4, 0.08, 0.38]} />
      </mesh>
      <mesh position={[0.115, 0.94, 0]} rotation={[0, 0, 0.16]} material={T.seat} castShadow>
        <boxGeometry args={[0.06, 0.26, 0.36]} />
      </mesh>
      {[0.14, -0.14].map((z) => (
        <mesh key={`spr-${z}`} position={[0.3, 0.71, z]} material={T.steel}>
          <cylinderGeometry args={[0.03, 0.03, 0.12, 8]} />
        </mesh>
      ))}
      {/* 脚踏横杆 + 橡胶踏板 */}
      <mesh position={[0.32, 0.33, 0]} rotation={[Math.PI / 2, 0, 0]} material={T.iron} castShadow>
        <cylinderGeometry args={[0.018, 0.018, 0.62, 8]} />
      </mesh>
      {[0.28, -0.28].map((z) => (
        <mesh key={`peg-${z}`} position={[0.32, 0.34, z]} material={T.rubber} castShadow>
          <boxGeometry args={[0.2, 0.03, 0.1]} />
        </mesh>
      ))}

      {/* —— 后轮：胎 + 钢圈 + 花纹、后轴与差速包 —— */}
      <mesh position={[-0.55, 0.3, 0]} rotation={[Math.PI / 2, 0, 0]} material={T.iron} castShadow>
        <cylinderGeometry args={[0.03, 0.03, 1.0, 8]} />
      </mesh>
      <mesh position={[-0.55, 0.3, 0]} material={T.iron} castShadow>
        <sphereGeometry args={[0.085, 10, 8]} />
      </mesh>
      {[0.46, -0.46].map((z) => (
        <group key={`rw-${z}`} position={[-0.55, 0.3, z]}>
          <mesh rotation={[Math.PI / 2, 0, 0]} material={T.tire} castShadow>
            <cylinderGeometry args={[0.3, 0.3, 0.12, 20]} />
          </mesh>
          {Array.from({ length: 18 }, (_, i) => {
            const a = (i * Math.PI) / 9;
            return (
              <mesh key={i} position={[Math.cos(a) * 0.293, Math.sin(a) * 0.293, 0]} rotation={[0, 0, a]} material={T.tire}>
                <boxGeometry args={[0.04, 0.026, 0.125]} />
              </mesh>
            );
          })}
          <mesh rotation={[Math.PI / 2, 0, 0]} position={[0, 0, z > 0 ? 0.05 : -0.05]} material={T.steel}>
            <cylinderGeometry args={[0.17, 0.17, 0.04, 14]} />
          </mesh>
          <mesh rotation={[Math.PI / 2, 0, 0]} position={[0, 0, z > 0 ? 0.065 : -0.065]} material={T.iron}>
            <cylinderGeometry args={[0.05, 0.05, 0.05, 8]} />
          </mesh>
        </group>
      ))}
      {/* 钢板弹簧 */}
      {[0.3, -0.3].map((z) => (
        <group key={`leaf-${z}`} position={[-0.55, 0.47, z]}>
          <mesh material={T.iron} castShadow>
            <boxGeometry args={[0.92, 0.025, 0.06]} />
          </mesh>
          <mesh position={[0, -0.03, 0]} material={T.iron}>
            <boxGeometry args={[0.7, 0.02, 0.055]} />
          </mesh>
        </group>
      ))}
      {/* —— 货厢：底板 + 木板 + 四面挡板 + 竖筋 + 尾门 —— */}
      {/* 货厢底梁 */}
      {[0.25, -0.25].map((z) => (
        <mesh key={`beam-${z}`} position={[-0.655, 0.59, z]} material={T.iron} castShadow>
          <boxGeometry args={[1.35, 0.06, 0.05]} />
        </mesh>
      ))}
      <mesh position={[-0.655, 0.64, 0]} material={C.blueDark} castShadow receiveShadow>
        <boxGeometry args={[1.35, 0.05, 0.92]} />
      </mesh>
      {[-0.34, -0.17, 0, 0.17, 0.34].map((z) => (
        <mesh key={`plank-${z}`} position={[-0.655, 0.675, z]} material={C.wood}>
          <boxGeometry args={[1.31, 0.02, 0.15]} />
        </mesh>
      ))}
      {[0.44, -0.44].map((z) => (
        <mesh key={`side-${z}`} position={[-0.655, 0.84, z]} material={C.blue} castShadow receiveShadow>
          <boxGeometry args={[1.35, 0.34, 0.04]} />
        </mesh>
      ))}
      <mesh position={[0.02, 0.84, 0]} material={C.blue} castShadow receiveShadow>
        <boxGeometry args={[0.04, 0.34, 0.92]} />
      </mesh>
      <mesh position={[-1.33, 0.84, 0]} material={C.blueFade} castShadow receiveShadow>
        <boxGeometry args={[0.04, 0.34, 0.92]} />
      </mesh>
      {/* 顶部包边 */}
      {[0.45, -0.45].map((z) => (
        <mesh key={`rail-${z}`} position={[-0.655, 1.02, z]} material={C.blueFade}>
          <boxGeometry args={[1.38, 0.03, 0.035]} />
        </mesh>
      ))}
      {[0.02, -1.33].map((x) => (
        <mesh key={`raile-${x}`} position={[x, 1.02, 0]} material={C.blueFade}>
          <boxGeometry args={[0.035, 0.03, 0.92]} />
        </mesh>
      ))}
      {/* 侧面竖筋 */}
      {[0.44, -0.44].map((z) =>
        [-1.18, -0.98, -0.78, -0.58, -0.38, -0.18].map((x) => (
          <mesh key={`rib-${z}-${x}`} position={[x, 0.85, z > 0 ? 0.467 : -0.467]} material={C.blueDark}>
            <boxGeometry args={[0.03, 0.3, 0.014]} />
          </mesh>
        ))
      )}
      {/* 尾门竖筋 */}
      {[-0.28, 0, 0.28].map((z) => (
        <mesh key={`tailrib-${z}`} position={[-1.352, 0.85, z]} material={C.blueDark}>
          <boxGeometry args={[0.014, 0.28, 0.03]} />
        </mesh>
      ))}
      {/* 尾门合页 + 门闩 + 锈斑 + 尾灯 */}
      {[0.3, -0.3].map((z) => (
        <mesh key={`hinge-${z}`} position={[-1.35, 0.99, z]} material={T.iron}>
          <boxGeometry args={[0.05, 0.06, 0.1]} />
        </mesh>
      ))}
      <mesh position={[-1.355, 0.82, 0]} material={T.steel}>
        <boxGeometry args={[0.03, 0.05, 0.18]} />
      </mesh>
      {/* 泥点/灰尘 */}
      {[
        [-0.75, 0.7, 0.462, 0.3, 0.08],
        [-0.15, 0.69, -0.462, 0.22, 0.06],
        [-1.28, 0.74, 0.3, 0.12, 0.1],
      ].map(([x, y, z, w, h], i) => (
        <mesh key={`grit-${i}`} position={[x, y, z]} rotation={[0, 0, 0.08 * i]} material={C.grit}>
          <boxGeometry args={[w, h, 0.005]} />
        </mesh>
      ))}
      {[
        [-1.05, 0.71, 0.462],
        [-0.45, 0.72, -0.462],
        [0.0, 0.9, 0.462],
      ].map(([x, y, z], i) => (
        <mesh key={`rust-${i}`} position={[x, y, z]} rotation={[0, 0, 0.12 * i]} material={C.rust}>
          <boxGeometry args={[0.12, 0.06, 0.006]} />
        </mesh>
      ))}
      {[0.36, -0.36].map((z) => (
        <mesh key={`tail-${z}`} position={[-1.355, 0.68, z]} rotation={[0, 0, Math.PI / 2]} material={C.tail}>
          <cylinderGeometry args={[0.035, 0.035, 0.03, 10]} />
        </mesh>
      ))}
      {/* —— 排气筒 + 消声器（车底右侧通到车尾） —— */}
      <mesh position={[-0.35, 0.31, 0.2]} rotation={[0, 0, Math.PI / 2]} material={T.steel} castShadow>
        <cylinderGeometry args={[0.022, 0.022, 1.0, 8]} />
      </mesh>
      <mesh position={[-0.82, 0.31, 0.2]} rotation={[0, 0, Math.PI / 2]} material={T.iron} castShadow>
        <cylinderGeometry args={[0.05, 0.05, 0.36, 10]} />
      </mesh>
    </group>
  );
}

// 南屋屋顶的竹竿和杂物（据 11-27 实拍批注「南屋屋顶上有些竹子和杂物」）：
// 顺坡躺的一堆长竹竿（北头探出檐口）、压在堆上的几根横杆、东端檐口一堆干草、
// 墙前斜倚的几根细竹、堆上一小块蓝色塑料布
function SouthRoofClutter() {
  const { z1, z2, northEave, southHigh } = SOUTH_HOUSE;
  const slope = (southHigh - northEave) / (z2 - z1);

  const { poles, cross, straw, leaning } = useMemo(() => {
    const rand = mulberry32(41);
    const up = new THREE.Vector3(0, 1, 0);
    const colors = ["#b0a37c", "#96896a", "#c0b28a", "#82775c", "#8e8270"];
    const yAt = (z: number) => northEave + (z - z1) * slope;
    const angle = Math.atan(slope);

    // 顺坡躺着：轴向 (sin yaw, sin slope, cos yaw·cos slope)
    const lying = (x: number, z: number, len: number, r: number, yaw: number, lift: number) => {
      const dir = new THREE.Vector3(Math.sin(yaw), Math.sin(angle), Math.cos(yaw) * Math.cos(angle)).normalize();
      const q = new THREE.Quaternion().setFromUnitVectors(up, dir);
      return {
        pos: [x, yAt(z) + lift, z] as [number, number, number],
        quat: [q.x, q.y, q.z, q.w] as [number, number, number, number],
        len,
        r,
        color: colors[Math.floor(rand() * colors.length)],
      };
    };

    const poles = Array.from({ length: 11 }, (_, i) => {
      const x = -0.22 + (i / 10) * 1.75 + (rand() - 0.5) * 0.1;
      const r = 0.015 + rand() * 0.012;
      return lying(x, 5.45 + rand() * 0.45, 2.2 + rand() * 0.9, r, (rand() - 0.5) * 0.24, r + 0.015 + rand() * 0.05 + (i % 3) * 0.012);
    });

    // 压在上面的横杆：沿东西向（屋面这一向是平的）
    const cross = [0, 1, 2].map((i) => {
      const r = 0.017 + rand() * 0.01;
      const dir = new THREE.Vector3(1, 0, (rand() - 0.5) * 0.2).normalize();
      const q = new THREE.Quaternion().setFromUnitVectors(up, dir);
      const z = 5.35 + i * 0.4;
      return {
        pos: [0.3 + i * 0.5 + (rand() - 0.5) * 0.1, yAt(z) + 0.1 + i * 0.02, z] as [number, number, number],
        quat: [q.x, q.y, q.z, q.w] as [number, number, number, number],
        len: 1.5 + rand() * 0.7,
        r,
        color: colors[Math.floor(rand() * colors.length)],
      };
    });

    // 东端檐口一堆晒着的干草
    const straw = Array.from({ length: 12 }, (_, i) => {
      const a = (i / 12) * Math.PI * 2;
      const dir = new THREE.Vector3(Math.cos(a) * 0.7, 0.4 + rand() * 0.35, Math.sin(a) * 0.7).normalize();
      const q = new THREE.Quaternion().setFromUnitVectors(up, dir);
      return {
        pos: [1.64 + Math.cos(a) * 0.1, yAt(4.95) + 0.1 + (i % 2) * 0.03, 4.95 + Math.sin(a) * 0.1] as [number, number, number],
        quat: [q.x, q.y, q.z, q.w] as [number, number, number, number],
        len: 0.55 + rand() * 0.4,
        r: 0.012 + rand() * 0.008,
        color: ["#c3a558", "#b3944a", "#cdb374"][i % 3],
      };
    });

    // 北墙前斜倚的细竹竿（照片里树西侧一丛）
    const leaning = [0, 1, 2].map((i) => {
      const bx = -1.16 + i * 0.13;
      const dir = new THREE.Vector3(0, 2.16, 0.54).normalize();
      const q = new THREE.Quaternion().setFromUnitVectors(up, dir);
      return {
        pos: [bx, 1.08, 4.25] as [number, number, number],
        quat: [q.x, q.y, q.z, q.w] as [number, number, number, number],
        len: Math.hypot(2.16, 0.54),
        r: 0.012 + rand() * 0.005,
        color: colors[Math.floor(rand() * colors.length)],
      };
    });

    return { poles, cross, straw, leaning };
  }, [z1, z2, northEave, southHigh, slope]);

  const yAt = (z: number) => northEave + (z - z1) * slope;

  return (
    <group>
      {[...poles, ...cross, ...straw, ...leaning].map((p, i) => (
        <mesh key={i} position={p.pos} quaternion={p.quat} castShadow>
          <cylinderGeometry args={[p.r * 0.8, p.r, p.len, 5]} />
          <meshStandardMaterial color={p.color} roughness={0.92} />
        </mesh>
      ))}
      {/* 干草堆芯 */}
      <mesh position={[1.64, yAt(4.95) + 0.13, 4.95]} scale={[1.3, 0.55, 1]} castShadow>
        <icosahedronGeometry args={[0.2, 0]} />
        <meshStandardMaterial color="#ad914c" roughness={0.95} flatShading />
      </mesh>
      {/* 竹竿堆上的蓝色塑料布 */}
      <mesh position={[0.88, yAt(5.6) + 0.34, 5.6]} scale={[1, 0.45, 0.8]} castShadow>
        <icosahedronGeometry args={[0.18, 0]} />
        <meshStandardMaterial color="#46618a" roughness={0.85} flatShading />
      </mesh>
      <mesh position={[1.06, yAt(5.72) + 0.3, 5.72]} scale={[0.7, 0.4, 0.6]} castShadow>
        <icosahedronGeometry args={[0.14, 0]} />
        <meshStandardMaterial color="#3d5578" roughness={0.85} flatShading />
      </mesh>
    </group>
  );
}

export default function Props() {
  return (
    <group>
      <Tree position={[TREES.southHouse[0], 0, TREES.southHouse[1]]} seed={23} scale={1.45} />
      <Willow position={[TREES.willow[0], 0, TREES.willow[1]]} />
      <FlowerBed />
      <SouthRoofClutter />
      <Clothesline />
      {/* 北屋—西屋空隙西南角：盖塑料布的煤堆（据 11-28 批注「之前的煤炭，往西南角放置」，
          从空隙西头挪到西院墙与西屋北墙夹角） */}
      <CoalPile position={[-7.75, 0, -3.05]} rotY={0.12} />
      {/* 北屋—东屋空隙靠东屋一侧：拖拉机头，车头朝西 */}
      <TractorHead position={[7.18, 0, -3.1]} rotY={Math.PI + 0.12} scale={1.12} />
      {/* 北屋—东屋空隙、正房东窗下：小石榴树（11-28 批注） */}
      <Pomegranate position={[TREES.pomegranate[0], 0, TREES.pomegranate[1]]} />
      {/* 北屋—西屋空隙、正房西窗前：小石榴树（据 11-28 批注「北屋和西屋之间的空隙有个石榴树」） */}
      <Pomegranate position={[TREES.pomegranateWest[0], 0, TREES.pomegranateWest[1]]} seed={57} />
      {/* 浴室墙角：扫把和铁锹靠墙 */}
      <BroomShovel position={[5.24, 0, 4.15]} />
      <CornBundles />
      <PepperStrings />
      <StoneRoller />
      <Tricycle position={[0.35, 0, 3.9]} />
    </group>
  );
}
