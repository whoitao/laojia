"use client";

import { useEffect } from "react";
import { applyUserTextures } from "@/lib/materials";
import { TIMES, type TimeKey, type ViewKey } from "@/lib/presets";
import Lights from "./Lights";
import Ground from "./Ground";
import House from "./House";
import HouseRoof from "./Roof";
import Wings from "./Wings";
import Courtyard from "./Courtyard";
import Props from "./Props";
import CameraRig from "./CameraRig";
import WalkControls from "./WalkControls";
import VisitAvatars from "./VisitAvatars";

export default function Scene({
  time,
  view,
  tour,
  walk,
}: {
  time: TimeKey;
  view: ViewKey;
  tour: boolean;
  walk: boolean;
}) {
  useEffect(() => {
    applyUserTextures();
  }, []);

  return (
    <>
      <Lights time={time} />
      <Ground />
      <House glow={TIMES[time].glow} walk={walk} />
      <HouseRoof />
      <Courtyard />
      <Wings glow={TIMES[time].glow} />
      <Props />
      <VisitAvatars />
      {walk ? <WalkControls /> : <CameraRig view={view} tour={tour} />}
    </>
  );
}
