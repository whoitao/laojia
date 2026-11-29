"use client";

import { useEffect, useMemo, useRef, useSyncExternalStore } from "react";
import { useFrame, useThree } from "@react-three/fiber";
import * as THREE from "three";
import { visitPeers, type Peer } from "@/lib/visit";

// 联机同游的访客小人：低多边形人形（旧棉袄 + 布鞋），头顶名字牌；
// 位置按 130 ms 收到的广播做插值，避免顿挫。
// 名字牌用 Canvas 纹理 + Billboard，不走路径依赖的 DOM  portal（drei Html 在
// 头less/多标签场景会塌成 0×0），昏暗时段也给棉袄一点自发光让轮廓可读。

function useAvatarMats(color: string) {
  return useMemo(() => {
    const mk = (c: string, e: number, rough = 0.95) =>
      new THREE.MeshStandardMaterial({ color: c, roughness: rough, emissive: c, emissiveIntensity: e });
    return { coat: mk(color, 0.22), pants: mk("#3a3f45", 0.18), shoe: mk("#2e2a26", 0.15, 0.9), skin: mk("#c9a583", 0.15, 0.8), hair: mk("#2a2320", 0.12) };
  }, [color]);
}

function useNameTexture(name: string) {
  const tex = useMemo(() => {
    const c = document.createElement("canvas");
    c.width = 256;
    c.height = 64;
    const ctx = c.getContext("2d")!;
    const r = 18;
    ctx.fillStyle = "rgba(30, 24, 18, 0.74)";
    ctx.beginPath();
    ctx.moveTo(8 + r, 8);
    ctx.arcTo(248, 8, 248, 56, r);
    ctx.arcTo(248, 56, 8, 56, r);
    ctx.arcTo(8, 56, 8, 8, r);
    ctx.arcTo(8, 8, 248, 8, r);
    ctx.fill();
    ctx.fillStyle = "#f3e9d8";
    ctx.font = "30px system-ui, sans-serif";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText(name.slice(0, 8), 128, 34);
    const t = new THREE.CanvasTexture(c);
    t.generateMipmaps = false;
    t.minFilter = THREE.LinearFilter;
    t.magFilter = THREE.LinearFilter;
    return t;
  }, [name]);
  return tex;
}

const worldQ = new THREE.Quaternion();

function Visitor({ peer }: { peer: Peer }) {
  const group = useRef<THREE.Group>(null);
  const tag = useRef<THREE.Mesh>(null);
  const mats = useAvatarMats(peer.color);
  const nameTex = useNameTexture(peer.name);

  useEffect(
    () => () => {
      Object.values(mats).forEach((m) => m.dispose());
    },
    [mats]
  );

  useFrame(({ camera }, dt) => {
    const g = group.current;
    if (!g) return;
    const t = peer.state;
    const a = 1 - Math.exp(-Math.min(dt, 0.05) * 10);
    g.position.x += (t.x - g.position.x) * a;
    g.position.z += (t.z - g.position.z) * a;
    g.position.y += (t.g - g.position.y) * a;
    let dy = t.yaw - g.rotation.y;
    while (dy > Math.PI) dy -= Math.PI * 2;
    while (dy < -Math.PI) dy += Math.PI * 2;
    g.rotation.y += dy * a;
    // 名字牌始终面向镜头（世界系：组旋转的逆 × 相机旋转）
    if (tag.current) {
      g.getWorldQuaternion(worldQ).invert();
      tag.current.quaternion.copy(worldQ.multiply(camera.quaternion));
    }
  });

  const sit = peer.state.sit;

  return (
    <group ref={group} position={[peer.state.x, peer.state.g, peer.state.z]} rotation={[0, peer.state.yaw, 0]}>
      {sit ? (
        [-0.11, 0.11].map((sx) => (
          <group key={sx}>
            <mesh position={[sx, 0.52, -0.2]} material={mats.pants} castShadow>
              <boxGeometry args={[0.15, 0.13, 0.42]} />
            </mesh>
            <mesh position={[sx, 0.28, -0.38]} material={mats.pants} castShadow>
              <boxGeometry args={[0.14, 0.44, 0.13]} />
            </mesh>
            <mesh position={[sx, 0.045, -0.42]} material={mats.shoe}>
              <boxGeometry args={[0.14, 0.09, 0.24]} />
            </mesh>
          </group>
        ))
      ) : (
        [-0.11, 0.11].map((sx) => (
          <group key={sx}>
            <mesh position={[sx, 0.5, 0]} material={mats.pants} castShadow>
              <boxGeometry args={[0.16, 0.92, 0.17]} />
            </mesh>
            <mesh position={[sx, 0.05, -0.03]} material={mats.shoe}>
              <boxGeometry args={[0.15, 0.1, 0.26]} />
            </mesh>
          </group>
        ))
      )}
      {/* 棉袄身子（旧棉袄偏长，盖到胯） */}
      <mesh position={[0, sit ? 0.92 : 1.2, 0]} material={mats.coat} castShadow>
        <boxGeometry args={[0.46, 0.68, 0.28]} />
      </mesh>
      {/* 棉袄领口 */}
      <mesh position={[0, sit ? 1.26 : 1.54, 0]} rotation={[Math.PI / 2, 0, 0]} material={mats.coat}>
        <torusGeometry args={[0.13, 0.035, 8, 16]} />
      </mesh>
      {/* 头 + 头发 */}
      <mesh position={[0, sit ? 1.32 : 1.62, 0]} material={mats.skin} castShadow>
        <sphereGeometry args={[0.115, 14, 12]} />
      </mesh>
      <mesh position={[0, sit ? 1.36 : 1.66, 0.01]} material={mats.hair}>
        <sphereGeometry args={[0.118, 14, 10, 0, Math.PI * 2, 0, Math.PI * 0.55]} />
      </mesh>
      {/* 名字牌（始终面向镜头） */}
      <mesh ref={tag} position={[0, sit ? 1.76 : 2.06, 0]}>
        <planeGeometry args={[0.78, 0.22]} />
        <meshBasicMaterial map={nameTex} transparent depthWrite={false} side={THREE.DoubleSide} />
      </mesh>
    </group>
  );
}

export default function VisitAvatars() {
  const peers = useSyncExternalStore(visitPeers.subscribe, visitPeers.get, visitPeers.get);
  const gl = useThree((s) => s.gl);
  // 访客在动就要持续重渲阴影（配合 autoUpdate=false）；离开时再补一次清掉残影
  useFrame(() => {
    if (peers.length) gl.shadowMap.needsUpdate = true;
  });
  useEffect(() => {
    gl.shadowMap.needsUpdate = true;
  }, [gl, peers.length]);
  return (
    <>
      {peers.map((p) => (
        <Visitor key={p.id} peer={p} />
      ))}
    </>
  );
}
