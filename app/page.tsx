"use client";

import { useState } from "react";
import dynamic from "next/dynamic";
import Hud from "@/components/Hud";
import type { TimeKey, ViewKey } from "@/lib/presets";

const Stage = dynamic(() => import("@/components/Stage"), {
  ssr: false,
  loading: () => <div className="stage-boot" />,
});

export default function Home() {
  const [time, setTime] = useState<TimeKey>("dusk");
  const [view, setView] = useState<ViewKey>("gate");
  const [tour, setTour] = useState(false);
  const [walk, setWalk] = useState(false);
  const [about, setAbout] = useState(false);

  return (
    <main className="app">
      <div className="stage">
        <Stage time={time} view={view} tour={tour} walk={walk} />
      </div>
      <div className="vignette" aria-hidden />
      <div className="boot" aria-hidden>
        <span className="boot-seal">老家</span>
        <span>正在起院子…</span>
      </div>

      <header className="brand">
        <span className="seal">老家</span>
        <div>
          <h1>五间大瓦房</h1>
          <p>山东德州 · 鲁西北的院子</p>
        </div>
      </header>

      <Hud
        time={time}
        view={view}
        tour={tour}
        walk={walk}
        about={about}
        onTime={setTime}
        onView={(next) => {
          setView(next);
          setTour(false);
          setWalk(false);
        }}
        onTour={() => {
          setTour((t) => !t);
          setWalk(false);
        }}
        onWalk={() => {
          setWalk((w) => !w);
          setTour(false);
        }}
        onAbout={() => setAbout((a) => !a)}
      />

      {!walk && <div className="hint">拖拽旋转 · 滚轮缩放 · 选一个机位看看</div>}
    </main>
  );
}
