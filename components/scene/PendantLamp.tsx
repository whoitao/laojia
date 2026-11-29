"use client";

// 屋内吊灯：顶上的圆座、黑皮线、白瓷灯口、暖黄灯泡 + 点光源。
// 随晨昏亮灭（glow 来自 TIMES：白天 0、黄昏/夜晚渐强），白天只留暗灯泡
export default function PendantLamp({
  position,
  roseY,
  bulbY,
  glow,
  distance = 5,
  power = 3,
}: {
  position: [number, number, number];
  roseY: number;
  bulbY: number;
  glow: number;
  distance?: number;
  power?: number;
}) {
  const socketTop = bulbY + 0.16;
  const cordTop = roseY - 0.02;
  const cordLen = Math.max(0.04, cordTop - socketTop);
  return (
    <group position={position}>
      <mesh position={[0, roseY - 0.02, 0]}>
        <cylinderGeometry args={[0.05, 0.06, 0.04, 10]} />
        <meshStandardMaterial color="#e7e2d6" roughness={0.8} />
      </mesh>
      <mesh position={[0, (cordTop + socketTop) / 2, 0]}>
        <cylinderGeometry args={[0.006, 0.006, cordLen, 6]} />
        <meshStandardMaterial color="#2a2723" roughness={0.95} />
      </mesh>
      <mesh position={[0, bulbY + 0.11, 0]}>
        <cylinderGeometry args={[0.028, 0.032, 0.1, 10]} />
        <meshStandardMaterial color="#e9e4d8" roughness={0.7} />
      </mesh>
      <mesh position={[0, bulbY, 0]}>
        <sphereGeometry args={[0.06, 12, 10]} />
        <meshStandardMaterial color="#fff2d2" emissive="#ffc879" emissiveIntensity={0.2 + glow * 2} roughness={0.3} />
      </mesh>
      {glow > 0 && (
        <pointLight position={[0, bulbY, 0]} color="#ffcf8e" intensity={glow * power} distance={distance} decay={2} />
      )}
    </group>
  );
}
