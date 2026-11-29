// 联机同游（2026-11-29）：URL 带 ?visit=房间号 时，漫游的人互相可见。
// 配置 NEXT_PUBLIC_SUPABASE_URL / NEXT_PUBLIC_SUPABASE_ANON_KEY 后走 Supabase Realtime
//（presence 记进出与名字、broadcast 8 Hz 报位置，跨设备）；
// 未配置时降级 BroadcastChannel：同一浏览器多个标签页互通，零后端先看效果。
// 自己的位置由 WalkControls 每帧写进 visitSelf，这里按 130 ms 节流发布。
import { createClient, type RealtimeChannel } from "@supabase/supabase-js";
import { SPAWN } from "./walk";

export type VisitState = { x: number; y: number; z: number; yaw: number; g: number; sit: boolean };
export type Peer = { id: string; name: string; color: string; state: VisitState; at: number };

// 旧、脏、低饱和的棉袄色，和院子的调子一致
export const VISIT_COLORS = ["#5a5148", "#4a5568", "#6b4a3a", "#3f5a4b", "#6e5a2e", "#584a5e"];

export const selfId = Math.random().toString(36).slice(2, 10);

export function visitRoom(): string | null {
  if (typeof window === "undefined") return null;
  const room = new URLSearchParams(window.location.search).get("visit");
  return room && /^[\w-]{1,32}$/.test(room) ? room : null;
}

export function visitName(): string {
  if (typeof window === "undefined") return "老乡";
  const name = new URLSearchParams(window.location.search).get("name");
  return name ? name.slice(0, 12) : `老乡${selfId.slice(0, 2)}`;
}

export const selfColor = VISIT_COLORS[Math.abs([...selfId].reduce((a, c) => a + c.charCodeAt(0), 0)) % VISIT_COLORS.length];

// WalkControls 每帧写入，发布循环从这里取最新值
export const visitSelf: VisitState & { walking: boolean } = {
  x: SPAWN.x,
  y: 1.62,
  z: SPAWN.z,
  yaw: SPAWN.yaw,
  g: 0,
  sit: false,
  walking: false,
};

// 在线访客（useSyncExternalStore 快照）
let peersSnapshot: Peer[] = [];
const peerListeners = new Set<() => void>();
const peerMap = new Map<string, Peer>();

function upsertPeer(id: string, patch: Partial<Peer>) {
  const prev = peerMap.get(id);
  const next: Peer = {
    id,
    name: patch.name ?? prev?.name ?? "老乡",
    color: patch.color ?? prev?.color ?? VISIT_COLORS[0],
    state: patch.state ?? prev?.state ?? { x: 0, y: 1.62, z: 0, yaw: 0, g: 0, sit: false },
    at: patch.at ?? Date.now(),
  };
  peerMap.set(id, next);
  peersSnapshot = [...peerMap.values()].sort((a, b) => a.id.localeCompare(b.id));
  peerListeners.forEach((l) => l());
}

function dropPeer(id: string) {
  if (!peerMap.delete(id)) return;
  peersSnapshot = [...peerMap.values()];
  peerListeners.forEach((l) => l());
}

export const visitPeers = {
  get: () => peersSnapshot,
  subscribe: (listener: () => void) => {
    peerListeners.add(listener);
    return () => void peerListeners.delete(listener);
  },
};

type ChannelImpl = { publish: (s: VisitState) => void; leave: () => void };

let channel: ChannelImpl | null = null;
let publishTimer: ReturnType<typeof setInterval> | null = null;
let pruneTimer: ReturnType<typeof setInterval> | null = null;

function startLoops(room: string, impl: ChannelImpl) {
  channel = impl;
  let last = "";
  publishTimer = setInterval(() => {
    const s = visitSelf;
    if (!s.walking) return;
    const key = `${s.x.toFixed(3)},${s.z.toFixed(3)},${s.yaw.toFixed(3)},${s.sit}`;
    if (key === last) return; // 站着不动不重发
    last = key;
    impl.publish({ x: s.x, y: s.y, z: s.z, yaw: s.yaw, g: s.g, sit: s.sit });
  }, 130);
  // BroadcastChannel 方案没有服务端踢人，靠心跳 + 过期清理
  pruneTimer = setInterval(() => {
    const cutoff = Date.now() - 7000;
    for (const p of [...peerMap.values()]) if (p.at < cutoff) dropPeer(p.id);
  }, 3000);
  void room;
}

function stopLoops() {
  if (publishTimer) clearInterval(publishTimer);
  if (pruneTimer) clearInterval(pruneTimer);
  publishTimer = null;
  pruneTimer = null;
  channel = null;
  peerMap.clear();
  peersSnapshot = [];
  peerListeners.forEach((l) => l());
}

// BroadcastChannel 降级：同浏览器多标签页
function joinBroadcast(room: string): ChannelImpl {
  const bc = new BroadcastChannel(`laojia-visit-${room}`);
  const meta = { id: selfId, name: visitName(), color: selfColor };
  bc.onmessage = (e: MessageEvent) => {
    const m = e.data as { id?: string; kind?: string; name?: string; color?: string; state?: VisitState };
    if (!m || m.id === selfId) return;
    if (m.kind === "bye") return dropPeer(m.id!);
    if (m.state) upsertPeer(m.id!, { name: m.name, color: m.color, state: m.state, at: Date.now() });
  };
  const beat = setInterval(() => bc.postMessage({ kind: "pos", ...meta, state: { ...visitSelf } }), 2500);
  return {
    publish: (s) => bc.postMessage({ kind: "pos", ...meta, state: s }),
    leave: () => {
      clearInterval(beat);
      bc.postMessage({ kind: "bye", id: selfId });
      bc.close();
    },
  };
}

// Supabase Realtime：presence 管进出，broadcast 报位置
function joinSupabase(room: string): ChannelImpl {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL!;
  const key = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!;
  const supabase = createClient(url, key);
  const meta = { id: selfId, name: visitName(), color: selfColor };
  let ch: RealtimeChannel | null = null;

  const applyPresence = () => {
    if (!ch) return;
    const state = ch.presenceState<Record<string, unknown>>();
    const alive = new Set<string>();
    for (const metas of Object.values(state)) {
      for (const m of metas as { id?: string; name?: string; color?: string }[]) {
        if (!m.id || m.id === selfId) continue;
        alive.add(m.id);
        upsertPeer(m.id, { name: m.name, color: m.color });
      }
    }
    for (const p of [...peerMap.values()]) if (!alive.has(p.id)) dropPeer(p.id);
  };

  ch = supabase
    .channel(`laojia-visit-${room}`)
    .on("presence", { event: "sync" }, applyPresence)
    .on("broadcast", { event: "pos" }, ({ payload }) => {
      const m = payload as { id?: string; name?: string; color?: string } & VisitState;
      if (!m?.id || m.id === selfId) return;
      upsertPeer(m.id, {
        name: m.name,
        color: m.color,
        state: { x: m.x, y: m.y, z: m.z, yaw: m.yaw, g: m.g, sit: m.sit },
        at: Date.now(),
      });
    })
    .subscribe((status) => {
      if (status === "SUBSCRIBED") void ch?.track(meta);
    });

  return {
    publish: (s) => {
      void ch?.send({ type: "broadcast", event: "pos", payload: { ...meta, ...s } });
    },
    leave: () => {
      void supabase.removeChannel(ch!);
    },
  };
}

// 加入房间（幂等）；返回是否新加入
export function ensureVisit(): boolean {
  if (channel) return false;
  const room = visitRoom();
  if (!room) return false;
  const impl = process.env.NEXT_PUBLIC_SUPABASE_URL && process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY
    ? joinSupabase(room)
    : joinBroadcast(room);
  startLoops(room, impl);
  return true;
}

export function leaveVisit() {
  if (!channel) return;
  channel.leave();
  stopLoops();
}
