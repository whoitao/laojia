export type TimeKey = "dawn" | "noon" | "dusk" | "night";
export type ViewKey = "gate" | "yard" | "eaves" | "aerial";

export interface TimePreset {
  label: string;
  sun: [number, number, number];
  sunColor: string;
  sunIntensity: number;
  ambientColor: string;
  ambientIntensity: number;
  hemiSky: string;
  hemiGround: string;
  hemiIntensity: number;
  fog: string;
  fogNear: number;
  fogFar: number;
  exposure: number;
  glow: number;
  stars: boolean;
  bg: string;
}

export const TIMES: Record<TimeKey, TimePreset> = {
  dawn: {
    label: "清晨",
    sun: [44, 15, 28],
    sunColor: "#ffd6ad",
    sunIntensity: 2.4,
    ambientColor: "#c7d5de",
    ambientIntensity: 0.5,
    hemiSky: "#dfeaf0",
    hemiGround: "#b9a98d",
    hemiIntensity: 0.6,
    fog: "#e4dfd2",
    fogNear: 45,
    fogFar: 150,
    exposure: 1.05,
    glow: 0.15,
    stars: false,
    bg: "#dfe7ea",
  },
  noon: {
    label: "晌午",
    sun: [8, 58, 20],
    sunColor: "#fff2df",
    sunIntensity: 3.1,
    ambientColor: "#dbe3e6",
    ambientIntensity: 0.45,
    hemiSky: "#e6eef2",
    hemiGround: "#b9a98d",
    hemiIntensity: 0.5,
    fog: "#e9e6da",
    fogNear: 70,
    fogFar: 200,
    exposure: 1.0,
    glow: 0,
    stars: false,
    bg: "#dfe8ea",
  },
  dusk: {
    label: "黄昏",
    sun: [-46, 10, 4],
    sunColor: "#ffbe84",
    sunIntensity: 2.35,
    ambientColor: "#d8b89a",
    ambientIntensity: 0.62,
    hemiSky: "#f4c79b",
    hemiGround: "#8d7456",
    hemiIntensity: 0.62,
    fog: "#e7c9a5",
    fogNear: 35,
    fogFar: 135,
    exposure: 1.1,
    glow: 1.1,
    stars: false,
    bg: "#e7c9a5",
  },
  night: {
    label: "夜晚",
    sun: [14, 26, -32],
    sunColor: "#a9c2e0",
    sunIntensity: 0.75,
    ambientColor: "#5f7391",
    ambientIntensity: 0.52,
    hemiSky: "#26384a",
    hemiGround: "#151c24",
    hemiIntensity: 0.4,
    fog: "#0d151d",
    fogNear: 25,
    fogFar: 105,
    exposure: 1.05,
    glow: 1.8,
    stars: true,
    bg: "#060b11",
  },
};

export const TIME_LIST: { key: TimeKey; label: string }[] = [
  { key: "dawn", label: "清晨" },
  { key: "noon", label: "晌午" },
  { key: "dusk", label: "黄昏" },
  { key: "night", label: "夜晚" },
];

export const VIEW_LIST: { key: ViewKey; label: string }[] = [
  { key: "gate", label: "门口" },
  { key: "yard", label: "院心" },
  { key: "eaves", label: "檐下" },
  { key: "aerial", label: "鸟瞰" },
];

type CameraPreset = { pos: [number, number, number]; target: [number, number, number] };

export const CAMERA_PRESETS: Record<ViewKey, CameraPreset> = {
  gate: { pos: [-14.6, 1.7, 6.77], target: [-9.0, 1.9, 6.77] },
  yard: { pos: [0.4, 1.68, 3.9], target: [0, 2.45, -5.4] },
  eaves: { pos: [6.1, 1.7, -4.0], target: [-5.0, 2.7, -5.5] },
  aerial: { pos: [-13.5, 14.5, 14], target: [0, 1.0, 0.1] },
};

export const TOUR_CAMERA: CameraPreset = { pos: [0, 8.5, 20], target: [0, 1.5, 0.0] };
