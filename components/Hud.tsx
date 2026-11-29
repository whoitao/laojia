"use client";

import { useEffect, useRef, useState, useSyncExternalStore, type PointerEvent as ReactPointerEvent } from "react";
import { TIME_LIST, VIEW_LIST, type TimeKey, type ViewKey } from "@/lib/presets";
import { sitRequest, sitSpot, sitUI, walkInput } from "@/lib/walk";
import { ensureVisit, visitPeers, visitRoom } from "@/lib/visit";

interface HudProps {
  time: TimeKey;
  view: ViewKey;
  tour: boolean;
  walk: boolean;
  about: boolean;
  onTime: (time: TimeKey) => void;
  onView: (view: ViewKey) => void;
  onTour: () => void;
  onWalk: () => void;
  onAbout: () => void;
}

// 触屏左下摇杆：推杆向量写进 walkInput，由 WalkControls 读取
function WalkStick() {
  const base = useRef<HTMLDivElement>(null);
  const active = useRef<number | null>(null);
  const [thumb, setThumb] = useState({ x: 0, y: 0 });

  const apply = (e: ReactPointerEvent<HTMLDivElement>) => {
    const el = base.current;
    if (!el) return;
    const r = el.getBoundingClientRect();
    const max = r.width / 2 - 16;
    let dx = e.clientX - (r.left + r.width / 2);
    let dy = e.clientY - (r.top + r.height / 2);
    const len = Math.hypot(dx, dy);
    if (len > max) {
      dx = (dx / len) * max;
      dy = (dy / len) * max;
    }
    setThumb({ x: dx, y: dy });
    walkInput.strafe = dx / max;
    walkInput.forward = -dy / max;
  };

  const release = (e: ReactPointerEvent<HTMLDivElement>) => {
    if (active.current !== e.pointerId) return;
    active.current = null;
    setThumb({ x: 0, y: 0 });
    walkInput.strafe = 0;
    walkInput.forward = 0;
  };

  return (
    <div
      ref={base}
      className="walk-stick"
      aria-hidden
      onPointerDown={(e) => {
        active.current = e.pointerId;
        e.currentTarget.setPointerCapture(e.pointerId);
        apply(e);
      }}
      onPointerMove={apply}
      onPointerUp={release}
      onPointerCancel={release}
    >
      <div className="walk-stick-thumb" style={{ transform: `translate(${thumb.x}px, ${thumb.y}px)` }} />
    </div>
  );
}

export default function Hud({ time, view, tour, walk, about, onTime, onView, onTour, onWalk, onAbout }: HudProps) {
  const sit = useSyncExternalStore(sitUI.subscribe, sitUI.get, sitUI.get);
  const sitTarget = sitSpot(sit.active ?? sit.near);
  const peers = useSyncExternalStore(visitPeers.subscribe, visitPeers.get, visitPeers.get);
  const [copied, setCopied] = useState(false);
  // visitRoom() 读 URL，服务端恒为 null，必须等挂载后再渲染房间相关 UI，避免水合不一致
  const [mounted, setMounted] = useState(false);
  useEffect(() => setMounted(true), []);
  const room = mounted ? visitRoom() : null;

  // 联机同游：把 ?visit=房间号 写进地址栏并复制链接，家人打开同一链接即可同游
  const invite = async () => {
    const url = new URL(window.location.href);
    if (!url.searchParams.get("visit")) {
      url.searchParams.set("visit", Math.random().toString(36).slice(2, 6));
      window.history.replaceState(null, "", url.toString());
    }
    ensureVisit();
    try {
      await navigator.clipboard.writeText(url.toString());
      setCopied(true);
      setTimeout(() => setCopied(false), 2500);
    } catch {
      // 剪贴板不可用（如非安全上下文）时，房间号也已写进地址栏，手动复制即可
    }
  };

  return (
    <>
      <button className="about-toggle" onClick={onAbout} aria-expanded={about}>
        关于这座院子
      </button>

      {about && (
        <aside className="about" aria-label="关于这座院子">
          <button className="about-close" onClick={onAbout} aria-label="关闭">
            ×
          </button>
          <h2>关于这座院子</h2>
          <p className="about-lead">
            按鲁西北常见的五间硬山瓦房起稿：坐北朝南，明间开门、四间开窗，前檐出挑，东屋做灶房，进门一道影壁。
          </p>
          <dl className="facts">
            <div>
              <dt>正房面宽</dt>
              <dd>16.5 m</dd>
            </div>
            <div>
              <dt>开间</dt>
              <dd>5 × 3.3 m</dd>
            </div>
            <div>
              <dt>进深</dt>
              <dd>6.0 m</dd>
            </div>
            <div>
              <dt>檐高 / 脊高</dt>
              <dd>3.05 / 5.10 m</dd>
            </div>
            <div>
              <dt>院落</dt>
              <dd>22 × 26 m</dd>
            </div>
            <div>
              <dt>门楼</dt>
              <dd>东南角 · 门洞 3.2 m</dd>
            </div>
          </dl>
          <h3>现在的状态</h3>
          <p>
            尺寸是“像老家”的默认起稿值，墙、瓦、木门、地面等 12 个材质槽位目前由程序生成，用来先看骨架和光影。
          </p>
          <h3>下一步</h3>
          <p>
            拍回实地照片后，放进 <code>public/textures/</code> 并更新 <code>manifest.json</code>，就能在不改模型的前提下换成真实的砖、瓦和木门。
          </p>
          <p className="about-note">完整方案与拍摄清单见 docs/laojia-prd.html。</p>
        </aside>
      )}

      <div className="dock">
        <div className="seg" role="group" aria-label="时间">
          {TIME_LIST.map((t) => (
            <button key={t.key} aria-pressed={time === t.key} onClick={() => onTime(t.key)}>
              {t.label}
            </button>
          ))}
        </div>
        <span className="dock-divider" aria-hidden />
        <div className="seg" role="group" aria-label="机位">
          {VIEW_LIST.map((v) => (
            <button key={v.key} aria-pressed={view === v.key && !tour && !walk} onClick={() => onView(v.key)}>
              {v.label}
            </button>
          ))}
        </div>
        <span className="dock-divider" aria-hidden />
        <button className={`tour ${tour ? "on" : ""}`} aria-pressed={tour} onClick={onTour}>
          自动巡游
        </button>
        <button className={`tour ${walk ? "on" : ""}`} aria-pressed={walk} onClick={onWalk}>
          {walk ? "退出漫游" : "漫游"}
        </button>
        <button className="tour visit-invite" onClick={invite} title="复制邀请链接，家人打开后一起逛院子">
          {copied ? "链接已复制" : "邀请同游"}
        </button>
        {room && (
          <span className="visit-chip" title="当前同游人数（含自己）">
            同游 {peers.length + 1} 人
          </span>
        )}
      </div>

      {walk && <div className="walk-dot" aria-hidden />}
      {walk && sitTarget && (
        <button
          className={`sit-prompt ${sit.active ? "seated" : ""}`}
          onClick={() => (sitRequest.toggle = true)}
          aria-label={sit.active ? "起身" : `坐在${sitTarget.label}上`}
        >
          {sit.active ? "起身" : `坐在${sitTarget.label}上`}
          <kbd>E</kbd>
        </button>
      )}
      {walk && (
        <div className="walk-tip">
          <span className="tip-desktop">WASD / 摇杆移动 · 拖动画面看四周 · Shift 快走 · E 坐下/起身 · Esc 解锁</span>
          <span className="tip-mobile">摇杆移动 · 拖动转视角 · 走近沙发椅子点「坐下」</span>
        </div>
      )}
      {walk && <WalkStick />}
    </>
  );
}
