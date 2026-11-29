"use client";

import { useEffect, useRef } from "react";
import { useFrame, useThree } from "@react-three/fiber";
import * as THREE from "three";
import {
  EYE_HEIGHT,
  PLAYER_RADIUS,
  SIT_EYE,
  SIT_REACH,
  SIT_SPOTS,
  SPAWN,
  WALK_BOUNDS,
  WALK_COLLIDERS,
  groundHeightAt,
  sitRequest,
  sitSpot,
  sitUI,
  walkInput,
  type SitSpot,
} from "@/lib/walk";
import { ensureVisit, leaveVisit, visitRoom, visitSelf } from "@/lib/visit";

const WALK_SPEED = 1.55;
const RUN_SPEED = 2.9;
const LOOK_KEY = 0.0022;

function blocked(x: number, z: number) {
  if (x < WALK_BOUNDS.x1 || x > WALK_BOUNDS.x2 || z < WALK_BOUNDS.z1 || z > WALK_BOUNDS.z2) return true;
  for (const b of WALK_COLLIDERS) {
    if (
      x > b.x1 - PLAYER_RADIUS &&
      x < b.x2 + PLAYER_RADIUS &&
      z > b.z1 - PLAYER_RADIUS &&
      z < b.z2 + PLAYER_RADIUS
    ) {
      return true;
    }
  }
  return false;
}

export default function WalkControls() {
  const { camera, gl } = useThree();
  const player = useRef({ x: SPAWN.x, y: EYE_HEIGHT, z: SPAWN.z });
  const yaw = useRef(SPAWN.yaw);
  const pitch = useRef(0);
  const vel = useRef({ x: 0, z: 0 });
  const keys = useRef<Record<string, boolean>>({});
  const seated = useRef<SitSpot | null>(null);
  const exitTarget = useRef<[number, number] | null>(null);

  useEffect(() => {
    player.current = { x: SPAWN.x, y: EYE_HEIGHT, z: SPAWN.z };
    yaw.current = SPAWN.yaw;
    pitch.current = 0;
    vel.current = { x: 0, z: 0 };
    seated.current = null;
    exitTarget.current = null;
    sitRequest.toggle = false;
    sitUI.set({ near: null, active: null });
    camera.position.set(SPAWN.x, EYE_HEIGHT, SPAWN.z);
    camera.rotation.set(0, SPAWN.yaw, 0, "YXZ");
  }, [camera]);

  // 联机同游：URL 带 ?visit=房间号时加入房间，位置由 useFrame 写进 visitSelf、按 130 ms 发布
  useEffect(() => {
    if (!visitRoom()) return;
    ensureVisit();
    visitSelf.walking = true;
    return () => {
      visitSelf.walking = false;
      leaveVisit();
    };
  }, []);

  useEffect(() => {
    const el = gl.domElement;
    const key = (down: boolean) => (e: KeyboardEvent) => {
      const tag = (e.target as HTMLElement | null)?.tagName;
      if (tag === "INPUT" || tag === "TEXTAREA") return;
      keys.current[e.code] = down;
      if (down && e.code === "KeyE") sitRequest.toggle = true;
      if (e.code.startsWith("Arrow")) e.preventDefault();
    };
    const onKeyDown = key(true);
    const onKeyUp = key(false);

    let dragging = false;
    let lastX = 0;
    let lastY = 0;
    const onPointerDown = (e: PointerEvent) => {
      if (e.pointerType === "mouse" && e.button !== 0) return;
      dragging = true;
      lastX = e.clientX;
      lastY = e.clientY;
      if (e.pointerType === "mouse") {
        if (document.pointerLockElement !== el && el.requestPointerLock) {
          try {
            const p = el.requestPointerLock() as unknown as Promise<void> | undefined;
            p?.catch(() => {});
          } catch {
            // 部分嵌入环境不支持指针锁定，退回拖拽视角
          }
        }
      } else {
        el.setPointerCapture?.(e.pointerId);
      }
    };
    const onPointerMove = (e: PointerEvent) => {
      const locked = document.pointerLockElement === el;
      if (!locked && !dragging) return;
      const dx = locked ? e.movementX : e.clientX - lastX;
      const dy = locked ? e.movementY : e.clientY - lastY;
      lastX = e.clientX;
      lastY = e.clientY;
      yaw.current -= dx * LOOK_KEY;
      pitch.current = THREE.MathUtils.clamp(pitch.current - dy * LOOK_KEY * 0.85, -1.15, 1.15);
    };
    const onPointerUp = () => {
      dragging = false;
    };

    window.addEventListener("keydown", onKeyDown);
    window.addEventListener("keyup", onKeyUp);
    el.addEventListener("pointerdown", onPointerDown);
    window.addEventListener("pointermove", onPointerMove);
    window.addEventListener("pointerup", onPointerUp);
    window.addEventListener("pointercancel", onPointerUp);

    return () => {
      window.removeEventListener("keydown", onKeyDown);
      window.removeEventListener("keyup", onKeyUp);
      el.removeEventListener("pointerdown", onPointerDown);
      window.removeEventListener("pointermove", onPointerMove);
      window.removeEventListener("pointerup", onPointerUp);
      window.removeEventListener("pointercancel", onPointerUp);
      walkInput.forward = 0;
      walkInput.strafe = 0;
      walkInput.run = false;
      sitRequest.toggle = false;
      sitUI.set({ near: null, active: null });
      if (document.pointerLockElement === el) document.exitPointerLock();
    };
  }, [gl]);

  useFrame((_, dt) => {
    const d = Math.min(dt, 0.05);
    const p = player.current;

    // 坐下 / 起身：键盘 E 或底部按钮
    if (sitRequest.toggle) {
      sitRequest.toggle = false;
      if (seated.current) {
        exitTarget.current = seated.current.stand;
        seated.current = null;
        sitUI.set({ active: null, near: null });
      } else {
        const spot = sitSpot(sitUI.get().near);
        if (spot) {
          seated.current = spot;
          exitTarget.current = null;
          yaw.current = spot.yaw;
          pitch.current = 0;
          vel.current.x = 0;
          vel.current.z = 0;
          sitUI.set({ active: spot.id, near: null });
        }
      }
    }

    const seat = seated.current;
    const exiting = exitTarget.current;

    if (seat) {
      // 坐上：镜头滑到座面正上方，只允许转头
      const a = 1 - Math.exp(-d * 9);
      p.x += (seat.x - p.x) * a;
      p.z += (seat.z - p.z) * a;
    } else if (exiting) {
      // 起身：先滑回座前空地再交还走动控制，避免卡在家具碰撞盒里
      const a = 1 - Math.exp(-d * 8);
      p.x += (exiting[0] - p.x) * a;
      p.z += (exiting[1] - p.z) * a;
      if (Math.hypot(exiting[0] - p.x, exiting[1] - p.z) < 0.03) {
        p.x = exiting[0];
        p.z = exiting[1];
        exitTarget.current = null;
      }
    } else {
      const k = keys.current;
      const run = !!(k.ShiftLeft || k.ShiftRight || walkInput.run);
      let f = (k.KeyW || k.ArrowUp ? 1 : 0) - (k.KeyS || k.ArrowDown ? 1 : 0) + walkInput.forward;
      let s = (k.KeyD || k.ArrowRight ? 1 : 0) - (k.KeyA || k.ArrowLeft ? 1 : 0) + walkInput.strafe;
      const len = Math.hypot(f, s);
      if (len > 1) {
        f /= len;
        s /= len;
      }

      const speed = run ? RUN_SPEED : WALK_SPEED;
      const sin = Math.sin(yaw.current);
      const cos = Math.cos(yaw.current);
      const tx = (-sin * f + cos * s) * speed;
      const tz = (-cos * f - sin * s) * speed;
      const a = 1 - Math.exp(-d * 12);
      vel.current.x += (tx - vel.current.x) * a;
      vel.current.z += (tz - vel.current.z) * a;

      const nx = p.x + vel.current.x * d;
      const nz = p.z + vel.current.z * d;
      if (!blocked(nx, p.z)) p.x = nx;
      else vel.current.x = 0;
      if (!blocked(p.x, nz)) p.z = nz;
      else vel.current.z = 0;

      // 走近起身落点就提示可坐
      let near: string | null = null;
      let best = SIT_REACH;
      for (const spot of SIT_SPOTS) {
        const dist = Math.hypot(p.x - spot.stand[0], p.z - spot.stand[1]);
        if (dist < best) {
          best = dist;
          near = spot.id;
        }
      }
      if (sitUI.get().near !== near) sitUI.set({ near });
    }

    const ground = groundHeightAt(p.x, p.z);
    const targetY = ground + (seat ? SIT_EYE : EYE_HEIGHT);
    p.y += (targetY - p.y) * (1 - Math.exp(-d * 10));

    visitSelf.x = p.x;
    visitSelf.y = p.y;
    visitSelf.z = p.z;
    visitSelf.yaw = yaw.current;
    visitSelf.g = ground;
    visitSelf.sit = !!seat;

    camera.position.set(p.x, p.y, p.z);
    camera.rotation.set(pitch.current, yaw.current, 0, "YXZ");
  });

  return null;
}