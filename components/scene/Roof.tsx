"use client";

import * as THREE from "three";
import { Instance, Instances } from "@react-three/drei";
import { HOUSE, HOUSE_CENTER_Z, ROOF_WIDTH, SLOPE } from "@/lib/dimensions";
import { mat } from "@/lib/materials";

// 灰浆脊、灰色水泥瓦口/博缝，与照片一致
const RIDGE = "#7d7164";
const EDGE = "#8d8578";

export default function HouseRoof() {
  const angle = Math.atan2(SLOPE.rise, SLOPE.run);
  const slopeLen = Math.hypot(SLOPE.run, SLOPE.rise);
  const centerY = (HOUSE.eave + HOUSE.ridge) / 2;
  const tiles = Math.floor(ROOF_WIDTH / 0.18);
  const step = ROOF_WIDTH / tiles;

  return (
    <group position={[0, 0, HOUSE_CENTER_Z]}>
      {[1, -1].map((sign) => (
        <group key={sign} position={[0, centerY, (sign * SLOPE.run) / 2]} rotation={[sign * angle, 0, 0]}>
          <mesh castShadow receiveShadow material={mat("roofTile", ROOF_WIDTH / 2, slopeLen / 2)}>
            <boxGeometry args={[ROOF_WIDTH, 0.16, slopeLen]} />
          </mesh>
          <Instances limit={tiles} castShadow receiveShadow>
            <boxGeometry args={[0.05, 0.04, slopeLen]} />
            <meshStandardMaterial color="#75604f" roughness={0.85} />
            {Array.from({ length: tiles }).map((_, i) => (
              <Instance key={i} position={[-ROOF_WIDTH / 2 + step / 2 + i * step, 0.1, 0]} />
            ))}
          </Instances>
          {[-ROOF_WIDTH / 2 + 0.07, ROOF_WIDTH / 2 - 0.07].map((x) => (
            <mesh key={x} position={[x, 0.1, 0]} castShadow>
              <boxGeometry args={[0.14, 0.12, slopeLen]} />
              <meshStandardMaterial color={EDGE} roughness={0.85} />
            </mesh>
          ))}
        </group>
      ))}
      <mesh position={[0, HOUSE.ridge + 0.08, 0]} castShadow>
        <boxGeometry args={[ROOF_WIDTH, 0.26, 0.36]} />
        <meshStandardMaterial color={RIDGE} roughness={0.9} />
      </mesh>
      {[-ROOF_WIDTH / 2 + 0.2, ROOF_WIDTH / 2 - 0.2].map((x) => (
        <mesh key={x} position={[x, HOUSE.ridge + 0.26, 0]} castShadow>
          <boxGeometry args={[0.3, 0.34, 0.5]} />
          <meshStandardMaterial color={RIDGE} roughness={0.9} />
        </mesh>
      ))}
      {[SLOPE.run, -SLOPE.run].map((z) => (
        <mesh key={z} position={[0, HOUSE.eave - 0.05, z]} castShadow>
          <boxGeometry args={[ROOF_WIDTH, 0.18, 0.12]} />
          <meshStandardMaterial color={EDGE} roughness={0.85} />
        </mesh>
      ))}
    </group>
  );
}

// 配房屋面：脊沿局部 z 轴，两坡跨度可不等长（靠院墙一侧做齐、院内一侧出檐）
export function WingRoof({
  position,
  eaveY,
  ridgeY,
  spanNeg,
  spanPos,
  length,
  overhangEnd = 0.25,
  axis = "z",
}: {
  position: [number, number, number];
  eaveY: number;
  ridgeY: number;
  spanNeg: number;
  spanPos: number;
  length: number;
  overhangEnd?: number;
  axis?: "x" | "z";
}) {
  const rise = ridgeY - eaveY;
  const halfLen = length / 2 + overhangEnd;

  return (
    <group position={position} rotation={[0, axis === "x" ? Math.PI / 2 : 0, 0]}>
      {[1, -1].map((sign) => {
        const span = sign > 0 ? spanPos : spanNeg;
        const angle = Math.atan2(rise, span);
        const slope = Math.hypot(span, rise);
        return (
          <group key={sign}>
            <mesh
              position={[(sign * span) / 2, (eaveY + ridgeY) / 2, 0]}
              rotation={[0, 0, -sign * angle]}
              material={mat("roofTile", halfLen, slope / 2, Math.PI / 2)}
              castShadow
              receiveShadow
            >
              <boxGeometry args={[slope, 0.14, halfLen * 2]} />
            </mesh>
            <mesh position={[sign * (span - 0.05), eaveY + 0.01, 0]} castShadow>
              <boxGeometry args={[0.12, 0.16, halfLen * 2]} />
              <meshStandardMaterial color={EDGE} roughness={0.85} />
            </mesh>
            {/* 山墙端封檐（博缝），让檐口出挑露出来 */}
            {[-1, 1].map((end) => (
              <mesh
                key={`verge-${end}`}
                position={[(sign * span) / 2, (eaveY + ridgeY) / 2 + 0.1, end * (halfLen - 0.075)]}
                rotation={[0, 0, -sign * angle]}
                castShadow
              >
                <boxGeometry args={[slope, 0.12, 0.15]} />
                <meshStandardMaterial color={EDGE} roughness={0.85} />
              </mesh>
            ))}
          </group>
        );
      })}
      <mesh position={[0, ridgeY + 0.06, 0]} castShadow>
        <boxGeometry args={[0.3, 0.18, halfLen * 2]} />
        <meshStandardMaterial color={RIDGE} roughness={0.9} />
      </mesh>
    </group>
  );
}

export function gableGeometry(width: number, rise: number, depth: number) {
  const shape = new THREE.Shape();
  shape.moveTo(-width / 2, 0);
  shape.lineTo(width / 2, 0);
  shape.lineTo(0, rise);
  shape.closePath();
  const geo = new THREE.ExtrudeGeometry(shape, { depth, bevelEnabled: false });
  geo.translate(0, 0, -depth / 2);
  return geo;
}
