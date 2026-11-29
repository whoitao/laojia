import * as THREE from "three";
import { isCoarsePointer } from "./device";

export type MatKey =
  | "brickRed"
  | "rubble"
  | "soldier"
  | "roofTile"
  | "woodDoor"
  | "woodWindow"
  | "woodFurniture"
  | "woodTable"
  | "woodPolish"
  | "floorTile"
  | "floralVinyl"
  | "fanPlastic"
  | "whiteLacquer"
  | "pinkPanel"
  | "bedPrint"
  | "redMat"
  | "redDotQuilt"
  | "photoSea"
  | "photoFlower"
  | "babyPoster"
  | "chrome"
  | "skirting"
  | "glassClear"
  | "pineWood"
  | "greenFloral"
  | "mirrorGlass"
  | "pinkQuilt"
  | "pinkSkirt"
  | "pillowStripeA"
  | "pillowStripeB"
  | "crtPlastic"
  | "crtScreen"
  | "tablecloth"
  | "cabinetTop"
  | "coffeeCloth"
  | "ivoryFabric"
  | "plaidBlue"
  | "blueCloth"
  | "sofaLeaf"
  | "sofaShell"
  | "sofaStripe"
  | "steelGreen"
  | "rustIron"
  | "plaster"
  | "plasterAged"
  | "concrete"
  | "yardCement"
  | "yardGround"
  | "pathBrick"
  | "wingBrickFloor"
  | "stoveCement"
  | "soot"
  | "sootHeavy"
  | "field"
  | "stone"
  | "bark"
  | "metal"
  | "glass"
  | "coupletUp"
  | "coupletDown"
  | "banner"
  | "dogFur"
  | "fishnet"
  | "straw";

const CONFIG: Record<MatKey, { roughness: number; metalness?: number; bump?: number; color?: string }> = {
  brickRed: { roughness: 0.93, bump: 0.05 },
  rubble: { roughness: 0.95, bump: 0.1 },
  soldier: { roughness: 0.94, bump: 0.06 },
  roofTile: { roughness: 0.82, bump: 0.06 },
  woodDoor: { roughness: 0.7, bump: 0.025 },
  woodWindow: { roughness: 0.74, bump: 0.02 },
  woodFurniture: { roughness: 0.86, bump: 0.02 },
  woodTable: { roughness: 0.65, bump: 0.01 },
  woodPolish: { roughness: 0.76, bump: 0.02 },
  whiteLacquer: { roughness: 0.42, bump: 0.004 },
  pinkPanel: { roughness: 0.52, bump: 0.004 },
  bedPrint: { roughness: 0.95, bump: 0.01 },
  redMat: { roughness: 0.92, bump: 0.012 },
  redDotQuilt: { roughness: 0.93, bump: 0.01 },
  photoSea: { roughness: 0.34 },
  photoFlower: { roughness: 0.34 },
  babyPoster: { roughness: 0.42 },
  chrome: { roughness: 0.26, metalness: 0.85, color: "#b7babd" },
  skirting: { roughness: 0.46, bump: 0.006, color: "#4a2a24" },
  glassClear: { roughness: 0.06, metalness: 0.05, color: "#e8eeea" },
  pineWood: { roughness: 0.5, bump: 0.008 },
  greenFloral: { roughness: 0.82, bump: 0.01 },
  mirrorGlass: { roughness: 0.08, metalness: 0.3, color: "#d5dcda" },
  pinkQuilt: { roughness: 0.9, bump: 0.012 },
  pinkSkirt: { roughness: 0.92, bump: 0.016 },
  pillowStripeA: { roughness: 0.92, bump: 0.008 },
  pillowStripeB: { roughness: 0.92, bump: 0.008 },
  crtPlastic: { roughness: 0.55, bump: 0.006 },
  crtScreen: { roughness: 0.22, metalness: 0.3, color: "#333b38" },
  tablecloth: { roughness: 0.44, metalness: 0.02, bump: 0.004 },
  cabinetTop: { roughness: 0.52, bump: 0.006 },
  coffeeCloth: { roughness: 0.86, bump: 0.012 },
  ivoryFabric: { roughness: 0.94, bump: 0.012 },
  plaidBlue: { roughness: 0.95, bump: 0.012 },
  blueCloth: { roughness: 0.96, bump: 0.008 },
  sofaLeaf: { roughness: 0.95, bump: 0.012 },
  sofaShell: { roughness: 0.9, bump: 0.01 },
  sofaStripe: { roughness: 0.95, bump: 0.012 },
  floorTile: { roughness: 0.38, bump: 0.006 },
  floralVinyl: { roughness: 0.5, bump: 0.012 },
  fanPlastic: { roughness: 0.72, bump: 0.008 },
  steelGreen: { roughness: 0.55, metalness: 0.3, bump: 0.02 },
  rustIron: { roughness: 0.88, metalness: 0.12, bump: 0.035 },
  plaster: { roughness: 0.96, bump: 0.02 },
  plasterAged: { roughness: 0.97, bump: 0.025 },
  concrete: { roughness: 0.92, bump: 0.03 },
  yardCement: { roughness: 0.95, bump: 0.035 },
  yardGround: { roughness: 0.98, bump: 0.04 },
  pathBrick: { roughness: 0.92, bump: 0.035 },
  wingBrickFloor: { roughness: 0.9, bump: 0.03 },
  stoveCement: { roughness: 0.95, bump: 0.025 },
  soot: { roughness: 1 },
  sootHeavy: { roughness: 1 },
  field: { roughness: 1, bump: 0.02 },
  stone: { roughness: 0.88, bump: 0.03 },
  bark: { roughness: 0.95, bump: 0.06 },
  metal: { roughness: 0.48, metalness: 0.55, color: "#414646" },
  glass: { roughness: 0.12, metalness: 0.15, color: "#8fa8b0" },
  coupletUp: { roughness: 0.92, bump: 0.006 },
  coupletDown: { roughness: 0.92, bump: 0.006 },
  banner: { roughness: 0.92, bump: 0.006 },
  dogFur: { roughness: 0.96, bump: 0.02 },
  fishnet: { roughness: 0.9 },
  straw: { roughness: 0.97, bump: 0.02 },
};

const TEXTURED = new Set<MatKey>([
  "brickRed",
  "rubble",
  "soldier",
  "roofTile",
  "woodDoor",
  "woodWindow",
  "woodFurniture",
  "woodTable",
  "woodPolish",
  "floorTile",
  "floralVinyl",
  "fanPlastic",
  "whiteLacquer",
  "pinkPanel",
  "bedPrint",
  "redMat",
  "redDotQuilt",
  "photoSea",
  "photoFlower",
  "babyPoster",
  "pineWood",
  "greenFloral",
  "mirrorGlass",
  "pinkQuilt",
  "pinkSkirt",
  "pillowStripeA",
  "pillowStripeB",
  "crtPlastic",
  "crtScreen",
  "tablecloth",
  "cabinetTop",
  "coffeeCloth",
  "ivoryFabric",
  "plaidBlue",
  "blueCloth",
  "sofaLeaf",
  "sofaShell",
  "sofaStripe",
  "steelGreen",
  "rustIron",
  "plaster",
  "plasterAged",
  "concrete",
  "yardCement",
  "yardGround",
  "pathBrick",
  "wingBrickFloor",
  "stoveCement",
  "soot",
  "sootHeavy",
  "field",
  "stone",
  "bark",
  "coupletUp",
  "coupletDown",
  "banner",
  "dogFur",
  "fishnet",
  "straw",
]);

const textureCache = new Map<MatKey, THREE.Texture>();
const materialCache = new Map<string, THREE.MeshStandardMaterial>();
const variants = new Map<MatKey, Set<THREE.MeshStandardMaterial>>();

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

function canvas(size: number): HTMLCanvasElement {
  const c = document.createElement("canvas");
  c.width = size;
  c.height = size;
  return c;
}

function shade(hex: string, factor: number) {
  const n = parseInt(hex.replace("#", ""), 16);
  const r = Math.min(255, Math.max(0, Math.round(((n >> 16) & 255) * factor)));
  const g = Math.min(255, Math.max(0, Math.round(((n >> 8) & 255) * factor)));
  const b = Math.min(255, Math.max(0, Math.round((n & 255) * factor)));
  return `rgb(${r},${g},${b})`;
}

// 按比例向另一个色偏色，再整体明暗，用于做风化混砖
function tone(hex: string, factor: number, tint: string, amount: number) {
  const n = parseInt(hex.replace("#", ""), 16);
  const t = parseInt(tint.replace("#", ""), 16);
  const mix = (base: number, tgt: number) => Math.min(255, Math.max(0, Math.round((base + (tgt - base) * amount) * factor)));
  return `rgb(${mix((n >> 16) & 255, (t >> 16) & 255)},${mix((n >> 8) & 255, (t >> 8) & 255)},${mix(n & 255, t & 255)})`;
}

function speckle(ctx: CanvasRenderingContext2D, size: number, count: number, alpha = 0.06) {
  const rand = mulberry32(count + size);
  for (let i = 0; i < count; i++) {
    const dark = rand() > 0.5;
    ctx.fillStyle = dark ? `rgba(40,26,16,${alpha})` : `rgba(255,250,235,${alpha * 0.8})`;
    const s = 1 + rand() * 2.5;
    ctx.fillRect(rand() * size, rand() * size, s, s);
  }
}

function bricks(size: number, base: string, mortar: string, cols: number, rows: number, seed: number) {
  const c = canvas(size);
  const ctx = c.getContext("2d")!;
  ctx.fillStyle = mortar;
  ctx.fillRect(0, 0, size, size);
  const bw = size / cols;
  const bh = size / rows;
  const rand = mulberry32(seed);
  for (let row = 0; row < rows; row++) {
    const offset = row % 2 ? -bw / 2 : 0;
    for (let col = -1; col <= cols; col++) {
      const x = col * bw + offset;
      const y = row * bh;
      const roll = rand();
      // 老墙：砖色深浅略拉开——少量熏黑老砖、褪色泛碱砖、灰绿霉斑（据「像是新房，做旧」；
      // 整体偏浅、别太重，据 11-27 批注「墙面材质颜色太重」对照实拍再调亮）
      const f = 0.94 + rand() * 0.12;
      let fill: string;
      if (roll > 0.98) fill = tone(base, 0.76 + rand() * 0.08, "#5a4033", 0.18 + rand() * 0.12);
      else if (roll > 0.82) fill = tone(base, 1.0 + rand() * 0.06, "#d4cabb", 0.3 + rand() * 0.2);
      else if (roll < 0.025) fill = tone(base, 0.88 + rand() * 0.06, "#8a8a76", 0.14 + rand() * 0.08);
      else fill = shade(base, f);
      ctx.fillStyle = fill;
      ctx.fillRect(x + 1.5, y + 1.5, bw - 3, bh - 3);
      ctx.fillStyle = "rgba(255,240,215,.03)";
      ctx.fillRect(x + 1.5, y + 1.5, bw - 3, 1.6);
      ctx.fillStyle = "rgba(40,26,18,.1)";
      ctx.fillRect(x + 1.5, y + bh - 3.6, bw - 3, 1.9);
      if (rand() > 0.72) {
        ctx.fillStyle = `rgba(60,36,22,${0.04 + rand() * 0.08})`;
        ctx.fillRect(x + 3, y + 3, bw - 7, bh - 7);
      }
      // 缺角 / 磕碰
      if (rand() > 0.84) {
        const cw = 3 + rand() * 6;
        ctx.fillStyle = mortar;
        ctx.beginPath();
        ctx.moveTo(x + 1.5, y + 1.5);
        ctx.lineTo(x + 1.5 + cw, y + 1.5);
        ctx.lineTo(x + 1.5, y + 1.5 + cw * 0.7);
        ctx.closePath();
        ctx.fill();
      }
    }
  }
  const blot = mulberry32(seed + 7);
  // 大块陈年污渍：烟熏 / 泥水泼溅 / 白灰渍，明暗都有（整体压低强度）
  for (let i = 0; i < 8; i++) {
    const x = blot() * size;
    const y = blot() * size;
    const r = 24 + blot() * 80;
    const dark = blot() > 0.45;
    const g = ctx.createRadialGradient(x, y, 0, x, y, r);
    g.addColorStop(0, dark ? `rgba(62,44,32,${0.03 + blot() * 0.05})` : `rgba(232,224,208,${0.08 + blot() * 0.1})`);
    g.addColorStop(1, "rgba(0,0,0,0)");
    ctx.fillStyle = g;
    ctx.fillRect(x - r, y - r, r * 2, r * 2);
  }
  // 雨水冲刷下来的深色竖痕
  for (let i = 0; i < 10; i++) {
    const x = blot() * size;
    const y = blot() * size - size * 0.25;
    const h = 56 + blot() * 200;
    const g = ctx.createLinearGradient(0, y, 0, y + h);
    g.addColorStop(0, `rgba(64,48,36,${0.03 + blot() * 0.05})`);
    g.addColorStop(1, "rgba(64,48,36,0)");
    ctx.fillStyle = g;
    ctx.fillRect(x, y, 2 + blot() * 6, h);
  }
  // 泛碱白硝、白灰浆流痕
  for (let i = 0; i < 10; i++) {
    const x = blot() * size;
    const y = blot() * size;
    const h = 40 + blot() * 160;
    const g = ctx.createLinearGradient(0, y, 0, y + h);
    g.addColorStop(0, "rgba(236,230,216,.15)");
    g.addColorStop(1, "rgba(236,230,216,0)");
    ctx.fillStyle = g;
    ctx.fillRect(x, y, 2 + blot() * 6, h);
  }
  // 后补水泥抹面（毛边、半透明）
  for (let i = 0; i < 5; i++) {
    const x = blot() * size;
    const y = blot() * size;
    const w = 30 + blot() * 90;
    const h = 18 + blot() * 52;
    const g = ctx.createRadialGradient(x + w / 2, y + h / 2, 2, x + w / 2, y + h / 2, Math.max(w, h) * 0.62);
    g.addColorStop(0, `rgba(162,154,138,${0.28 + blot() * 0.16})`);
    g.addColorStop(0.72, `rgba(152,144,128,${0.18 + blot() * 0.12})`);
    g.addColorStop(1, "rgba(152,144,128,0)");
    ctx.fillStyle = g;
    ctx.fillRect(x - 8, y - 8, w + 16, h + 16);
  }
  // 整体蒙一层陈年灰（乘算）：脏、旧、色统一，不做干净新砖；蒙灰调浅，别压得太重
  ctx.globalCompositeOperation = "multiply";
  const veil = ctx.createLinearGradient(0, 0, size, size);
  veil.addColorStop(0, "rgb(228,222,210)");
  veil.addColorStop(0.5, "rgb(218,211,199)");
  veil.addColorStop(1, "rgb(224,217,205)");
  ctx.fillStyle = veil;
  ctx.fillRect(0, 0, size, size);
  for (let i = 0; i < 3; i++) {
    const x = blot() * size;
    const y = blot() * size;
    const r = 60 + blot() * 120;
    const g = ctx.createRadialGradient(x, y, 0, x, y, r);
    g.addColorStop(0, `rgba(186,170,148,${0.16 + blot() * 0.14})`);
    g.addColorStop(1, "rgba(255,255,255,0)");
    ctx.fillStyle = g;
    ctx.fillRect(x - r, y - r, r * 2, r * 2);
  }
  ctx.globalCompositeOperation = "source-over";
  speckle(ctx, size, 2400, 0.05);
  return c;
}

function roofCanvas(size: number) {
  const c = canvas(size);
  const ctx = c.getContext("2d")!;
  const rand = mulberry32(23);
  ctx.fillStyle = "#3d2e27";
  ctx.fillRect(0, 0, size, size);
  const cols = 11;
  const cw = size / cols;
  // 与砖墙同一土红色调，瓦更窄更密、旧灰更重
  const tones = ["#8a6753", "#7f5f4e", "#93705b", "#6f5546", "#8a7466"];
  for (let i = 0; i < cols; i++) {
    const x = i * cw;
    const hi = tones[Math.floor(rand() * tones.length)];
    const g = ctx.createLinearGradient(x, 0, x + cw, 0);
    g.addColorStop(0, "#463429");
    g.addColorStop(0.14, shade(hi, 0.84));
    g.addColorStop(0.4, hi);
    g.addColorStop(0.54, shade(hi, 1.06));
    g.addColorStop(0.8, shade(hi, 0.9));
    g.addColorStop(1, "#463429");
    ctx.fillStyle = g;
    ctx.fillRect(x, 0, cw, size);
  }
  // 瓦行约 20cm 一道（贴图 2m 见方 / 512px）
  const step = 51;
  for (let y = -step; y < size + step; y += step) {
    ctx.fillStyle = "rgba(24,15,10,.38)";
    ctx.fillRect(0, y, size, 4);
    ctx.fillStyle = "rgba(252,224,188,.10)";
    ctx.fillRect(0, y + 4, size, 2);
    // 每片瓦的搭接暗影
    for (let i = 0; i < cols; i++) {
      const roll = rand();
      if (roll > 0.45) {
        ctx.fillStyle = roll > 0.75 ? "rgba(22,14,9,.16)" : "rgba(226,198,164,.07)";
        ctx.fillRect(i * cw + 2, y + 7, cw - 4, step - 11);
      }
    }
  }
  const blot = mulberry32(91);
  // 灰白风化斑与苔痕
  for (let i = 0; i < 14; i++) {
    ctx.fillStyle = `rgba(126,124,112,${0.05 + blot() * 0.09})`;
    ctx.beginPath();
    ctx.ellipse(blot() * size, blot() * size, 12 + blot() * 44, 7 + blot() * 20, blot() * 3, 0, Math.PI * 2);
    ctx.fill();
  }
  // 顺瓦垄流下的雨渍
  for (let i = 0; i < 5; i++) {
    const x = blot() * size;
    const g = ctx.createLinearGradient(0, 0, 0, size);
    g.addColorStop(0, "rgba(52,48,42,.10)");
    g.addColorStop(1, "rgba(52,48,42,0)");
    ctx.fillStyle = g;
    ctx.fillRect(x, 0, 2 + blot() * 5, size);
  }
  for (let i = 0; i < 48; i++) {
    ctx.fillStyle = `rgba(230,224,208,${0.1 + blot() * 0.13})`;
    const s = 1 + blot() * 2.4;
    ctx.fillRect(blot() * size, blot() * size, s, s);
  }
  speckle(ctx, size, 1800, 0.05);
  return c;
}

function woodCanvas(size: number, base: string, seed: number, dark: boolean, painted = false) {
  const c = canvas(size);
  const ctx = c.getContext("2d")!;
  ctx.fillStyle = base;
  ctx.fillRect(0, 0, size, size);
  const rand = mulberry32(seed);
  for (let i = 0; i < 70; i++) {
    const x = rand() * size;
    const streak = painted
      ? `rgba(12,26,17,${0.04 + rand() * 0.09})`
      : dark
        ? `rgba(25,10,5,${0.05 + rand() * 0.12})`
        : `rgba(60,30,12,${0.04 + rand() * 0.1})`;
    ctx.strokeStyle = streak;
    ctx.lineWidth = 0.6 + rand() * 2.2;
    ctx.beginPath();
    ctx.moveTo(x, 0);
    for (let y = 0; y < size; y += 26) {
      ctx.lineTo(x + Math.sin(y * 0.02 + i) * 4 + (rand() - 0.5) * 3, y);
    }
    ctx.stroke();
  }
  for (let i = 0; i < 5; i++) {
    const x = rand() * size;
    const y = rand() * size;
    ctx.strokeStyle = "rgba(30,12,6,.18)";
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.ellipse(x, y, 5 + rand() * 9, 3 + rand() * 5, rand(), 0, Math.PI * 2);
    ctx.stroke();
  }
  if (painted) {
    // 漆面褪色与磕碰露木
    for (let i = 0; i < 12; i++) {
      ctx.fillStyle = `rgba(214,226,210,${0.04 + rand() * 0.07})`;
      ctx.fillRect(rand() * size, rand() * size, 6 + rand() * 26, 1 + rand() * 3);
    }
    for (let i = 0; i < 9; i++) {
      ctx.fillStyle = `rgba(146,112,78,${0.16 + rand() * 0.2})`;
      const s = 1.5 + rand() * 3.5;
      ctx.fillRect(rand() * size, rand() * size, s, s);
    }
  }
  speckle(ctx, size, 900, 0.04);
  return c;
}

// 八仙桌与桌旁椅子（据 11-28 实拍：枣红褐旧漆、细直木纹，漆面磨哑、有磕碰）：
// 实拍桌面盖着绿白格塑料布看不到木面，按照片里椅子和桌腿的木色取
function woodTableCanvas(size: number) {
  const c = canvas(size);
  const ctx = c.getContext("2d")!;
  const rand = mulberry32(83);
  const g = ctx.createLinearGradient(0, 0, size, size);
  g.addColorStop(0, "#6b4432");
  g.addColorStop(0.5, "#66402e");
  g.addColorStop(1, "#603b2b");
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, size, size);
  // 细直木纹：比柜类弱一档，偶有发红的亮纹
  for (let i = 0; i < 110; i++) {
    const x = rand() * size;
    ctx.strokeStyle = rand() > 0.72 ? `rgba(160,96,66,${0.05 + rand() * 0.06})` : `rgba(38,16,9,${0.04 + rand() * 0.08})`;
    ctx.lineWidth = 0.5 + rand() * 1.4;
    ctx.beginPath();
    ctx.moveTo(x, 0);
    for (let y = 0; y < size; y += 32) {
      ctx.lineTo(x + Math.sin(y * 0.015 + i * 0.7) * 2.5, y);
    }
    ctx.stroke();
  }
  // 漆面磨花：大块发白的哑光区
  for (let i = 0; i < 7; i++) {
    ctx.fillStyle = `rgba(206,178,146,${0.025 + rand() * 0.035})`;
    ctx.beginPath();
    ctx.ellipse(rand() * size, rand() * size, 26 + rand() * 60, 12 + rand() * 34, rand(), 0, Math.PI * 2);
    ctx.fill();
  }
  // 磕碰与污渍
  for (let i = 0; i < 18; i++) {
    ctx.fillStyle = rand() > 0.5 ? `rgba(30,12,6,${0.1 + rand() * 0.12})` : `rgba(190,150,120,${0.06 + rand() * 0.08})`;
    const s = 1 + rand() * 3;
    ctx.fillRect(rand() * size, rand() * size, s, s * (0.5 + rand()));
  }
  speckle(ctx, size, 700, 0.03);
  return c;
}

// 电视柜台面（据 11-28 实拍）：深胡桃色贴皮，正中常放电视的位置被磨得发白，
// 细直木纹 + 划痕 + 杯底水渍，比柜体橙红松木深一档
function cabinetTopCanvas(size: number) {
  const c = canvas(size);
  const ctx = c.getContext("2d")!;
  const rand = mulberry32(113);
  const g = ctx.createLinearGradient(0, 0, size * 0.3, size);
  g.addColorStop(0, "#7d563c");
  g.addColorStop(0.5, "#724a32");
  g.addColorStop(1, "#65412c");
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, size, size);
  // 细直木纹
  for (let i = 0; i < 90; i++) {
    const y = rand() * size;
    ctx.strokeStyle = rand() > 0.3 ? `rgba(40,22,12,${0.05 + rand() * 0.09})` : `rgba(198,150,108,${0.04 + rand() * 0.07})`;
    ctx.lineWidth = 0.6 + rand() * 1.8;
    ctx.beginPath();
    for (let x = 0; x <= size; x += 24) {
      const yy = y + Math.sin(x * 0.01 + i * 0.9) * (1.5 + rand() * 3);
      if (x === 0) ctx.moveTo(x, yy);
      else ctx.lineTo(x, yy);
    }
    ctx.stroke();
  }
  // 电视长期压着的地方磨白
  for (let i = 0; i < 6; i++) {
    ctx.fillStyle = `rgba(206,178,146,${0.03 + rand() * 0.04})`;
    ctx.beginPath();
    ctx.ellipse(size * (0.3 + rand() * 0.4), size * (0.35 + rand() * 0.3), 40 + rand() * 90, 18 + rand() * 40, rand(), 0, Math.PI * 2);
    ctx.fill();
  }
  // 划痕
  for (let i = 0; i < 14; i++) {
    const x = rand() * size;
    const y = rand() * size;
    ctx.strokeStyle = rand() > 0.4 ? `rgba(230,210,180,${0.06 + rand() * 0.08})` : `rgba(34,18,10,${0.06 + rand() * 0.08})`;
    ctx.lineWidth = 0.6 + rand();
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.lineTo(x + (rand() - 0.5) * 40, y + (rand() - 0.5) * 14);
    ctx.stroke();
  }
  // 杯底水渍圈
  ctx.strokeStyle = "rgba(38,20,12,.22)";
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.ellipse(size * 0.72, size * 0.7, 15, 10, 0.3, 0, Math.PI * 2);
  ctx.stroke();
  speckle(ctx, size, 500, 0.03);
  return c;
}

// 西堂屋茶几桌布（据 11-28 实拍「茶几桌布」）：泛黄的米色平纹布，
// 褪色的墨绿叶枝与暗红小花，折痕与茶渍，不画成新桌布的亮
// 东堂屋沙发：浅米色粗布（据 11-28 批注「东堂屋的沙发材质改成浅色」）——
// 旧布面泛米黄、经纬粗织、磨白的坐压痕与几处淡淡水渍，别做新沙发那种纯白
// 东堂屋沙发外壳：浅米灰粗布，比米白坐垫深半度，压出的旧痕与水渍
function sofaShellCanvas(size: number) {
  const c = canvas(size);
  const ctx = c.getContext("2d")!;
  const rand = mulberry32(809);
  const g = ctx.createLinearGradient(0, 0, size, size);
  g.addColorStop(0, "#d0c6b1");
  g.addColorStop(0.5, "#c0b49c");
  g.addColorStop(1, "#b0a389");
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, size, size);
  for (let i = 0; i < size; i += 3) {
    ctx.fillStyle = `rgba(252,248,238,${0.03 + rand() * 0.03})`;
    ctx.fillRect(i, 0, 1, size);
    ctx.fillStyle = `rgba(106,96,78,${0.02 + rand() * 0.02})`;
    ctx.fillRect(0, i, size, 1);
  }
  for (let i = 0; i < 10; i++) {
    ctx.fillStyle = rand() > 0.5 ? `rgba(240,234,220,${0.05 + rand() * 0.05})` : `rgba(132,120,98,${0.03 + rand() * 0.04})`;
    ctx.beginPath();
    ctx.ellipse(rand() * size, rand() * size, 20 + rand() * 54, 10 + rand() * 34, rand() * 3, 0, Math.PI * 2);
    ctx.fill();
  }
  for (let i = 0; i < 4; i++) {
    ctx.strokeStyle = `rgba(112,94,70,${0.03 + rand() * 0.03})`;
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.ellipse(rand() * size, rand() * size, 10 + rand() * 22, 6 + rand() * 12, rand(), 0, Math.PI * 2);
    ctx.stroke();
  }
  speckle(ctx, size, 1200, 0.03);
  return c;
}

function ivoryFabricCanvas(size: number) {
  const c = canvas(size);
  const ctx = c.getContext("2d")!;
  const rand = mulberry32(151);
  const g = ctx.createLinearGradient(0, 0, size, size);
  g.addColorStop(0, "#f7ecc9");
  g.addColorStop(0.5, "#eeddb2");
  g.addColorStop(1, "#e2ce9f");
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, size, size);
  // 粗织经纬
  for (let i = 0; i < size; i += 4) {
    ctx.fillStyle = `rgba(255,252,242,${0.04 + rand() * 0.03})`;
    ctx.fillRect(i, 0, 2, size);
    ctx.fillStyle = `rgba(128,116,92,${0.025 + rand() * 0.025})`;
    ctx.fillRect(0, i, size, 2);
  }
  // 磨白/磨灰的大片坐压
  for (let i = 0; i < 12; i++) {
    ctx.fillStyle = rand() > 0.5 ? `rgba(246,242,230,${0.05 + rand() * 0.06})` : `rgba(150,138,112,${0.03 + rand() * 0.04})`;
    ctx.beginPath();
    ctx.ellipse(rand() * size, rand() * size, 24 + rand() * 60, 12 + rand() * 40, rand() * 3, 0, Math.PI * 2);
    ctx.fill();
  }
  // 几处淡淡水渍、线头
  for (let i = 0; i < 5; i++) {
    ctx.strokeStyle = `rgba(120,100,70,${0.04 + rand() * 0.04})`;
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.ellipse(rand() * size, rand() * size, 8 + rand() * 20, 5 + rand() * 12, rand(), 0, Math.PI * 2);
    ctx.stroke();
  }
  speckle(ctx, size, 700, 0.025);
  return c;
}

function coffeeClothCanvas(size: number) {
  const c = canvas(size);
  const ctx = c.getContext("2d")!;
  const rand = mulberry32(131);
  const g = ctx.createLinearGradient(0, 0, size, size);
  g.addColorStop(0, "#f8ecc8");
  g.addColorStop(0.5, "#f0e0b4");
  g.addColorStop(1, "#e3cf9e");
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, size, size);
  // 平纹织格
  for (let i = 0; i < size; i += 3) {
    ctx.fillStyle = `rgba(255,251,240,${0.03 + rand() * 0.02})`;
    ctx.fillRect(i, 0, 1, size);
    ctx.fillStyle = `rgba(120,104,72,${0.025 + rand() * 0.02})`;
    ctx.fillRect(0, i, size, 1);
  }
  // 褪色碎花：墨绿叶 + 暗红/灰粉小花（印花尺寸按整块布面定，别碎成脏点）
  for (let k = 0; k < 7; k++) {
    const x = rand() * size;
    const y = rand() * size;
    const s = 1.3 + rand() * 0.9;
    ctx.strokeStyle = "rgba(84,104,72,.4)";
    ctx.lineWidth = 1.6 * s;
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.quadraticCurveTo(x + 16 * s, y - 20 * s, x + 34 * s, y - 28 * s);
    ctx.stroke();
    for (let l = 0; l < 4; l++) {
      ctx.fillStyle = `rgba(96,118,80,${0.3 + rand() * 0.16})`;
      ctx.beginPath();
      ctx.ellipse(x + 7 * s + l * 7 * s, y - 8 * s - l * 5 * s, 7 * s, 3 * s, -0.6 + rand() * 0.4, 0, Math.PI * 2);
      ctx.fill();
    }
    // 每簇 3-4 朵五瓣小花
    const petals = 3 + Math.round(rand());
    for (let f = 0; f < petals; f++) {
      const fx = x + (14 + f * 11) * s;
      const fy = y - (18 + f * 6) * s;
      const fr = (4 + rand() * 2) * s;
      const col = f % 2 ? "rgba(156,68,60,.55)" : "rgba(176,96,96,.5)";
      for (let pt = 0; pt < 5; pt++) {
        const a = (pt / 5) * Math.PI * 2 + rand() * 0.3;
        ctx.fillStyle = col;
        ctx.beginPath();
        ctx.arc(fx + Math.cos(a) * fr * 0.9, fy + Math.sin(a) * fr * 0.9, fr * 0.72, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.fillStyle = "rgba(196,166,96,.55)";
      ctx.beginPath();
      ctx.arc(fx, fy, fr * 0.5, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  // 折痕（少而轻，别看起来像拼板）
  for (let i = 0; i < 2; i++) {
    const off = rand() * size;
    const grad = ctx.createLinearGradient(off - 10, 0, off + 10, 0);
    grad.addColorStop(0, "rgba(255,250,238,0)");
    grad.addColorStop(0.5, `rgba(255,250,238,${0.025 + rand() * 0.02})`);
    grad.addColorStop(1, "rgba(255,250,238,0)");
    ctx.fillStyle = grad;
    ctx.fillRect(off - 10, 0, 20, size);
  }
  // 茶渍
  for (let i = 0; i < 9; i++) {
    ctx.strokeStyle = `rgba(96,72,46,${0.05 + rand() * 0.05})`;
    ctx.lineWidth = 1 + rand() * 1.5;
    ctx.beginPath();
    ctx.ellipse(rand() * size, rand() * size, 6 + rand() * 14, 4 + rand() * 9, rand(), 0, Math.PI * 2);
    ctx.stroke();
  }
  speckle(ctx, size, 500, 0.03);
  return c;
}

// 西堂屋大衣橱、电视柜的橙红松木（据 11-28 实拍：红橙底、粗木纹、清漆微亮、棱角磨白）
function pineWoodCanvas(size: number) {
  const c = canvas(size);
  const ctx = c.getContext("2d")!;
  const rand = mulberry32(59);
  const g = ctx.createLinearGradient(0, 0, size, size);
  g.addColorStop(0, "#a76435");
  g.addColorStop(0.5, "#9c5b2c");
  g.addColorStop(1, "#8c4d23");
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, size, size);
  // 粗木纹：深褐与橙亮纹交错，带缓慢弧线
  for (let i = 0; i < 96; i++) {
    const y = rand() * size;
    const amp = 2 + rand() * 8;
    ctx.strokeStyle = rand() > 0.28 ? `rgba(44,21,8,${0.07 + rand() * 0.12})` : `rgba(214,146,88,${0.06 + rand() * 0.09})`;
    ctx.lineWidth = 0.8 + rand() * 2.6;
    ctx.beginPath();
    for (let x = 0; x <= size; x += 16) {
      const yy = y + Math.sin(x * 0.012 + i) * amp + (rand() - 0.5) * 2;
      if (x === 0) ctx.moveTo(x, yy);
      else ctx.lineTo(x, yy);
    }
    ctx.stroke();
  }
  // 节疤
  for (let i = 0; i < 4; i++) {
    const x = rand() * size;
    const y = rand() * size;
    ctx.strokeStyle = "rgba(52,24,10,.32)";
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.ellipse(x, y, 4 + rand() * 7, 3 + rand() * 4, rand(), 0, Math.PI * 2);
    ctx.stroke();
  }
  // 清漆反光斜带
  const sheen = ctx.createLinearGradient(0, 0, size, size);
  sheen.addColorStop(0, "rgba(255,226,190,.06)");
  sheen.addColorStop(0.45, "rgba(255,226,190,.015)");
  sheen.addColorStop(0.55, "rgba(255,226,190,.05)");
  sheen.addColorStop(1, "rgba(255,226,190,0)");
  ctx.fillStyle = sheen;
  ctx.fillRect(0, 0, size, size);
  // 棱角磨白、磕碰
  for (let i = 0; i < 16; i++) {
    ctx.fillStyle = rand() > 0.5 ? `rgba(232,206,170,${0.05 + rand() * 0.08})` : `rgba(60,30,14,${0.06 + rand() * 0.09})`;
    ctx.fillRect(rand() * size, rand() * size, 2 + rand() * 14, 1 + rand() * 2.4);
  }
  speckle(ctx, size, 620, 0.03);
  return c;
}

// 大衣橱两侧玻璃门里的绿底粉花布（据 11-28 实拍：灰绿底、大簇粉玫瑰与深绿叶、
// 竖织纹，玻璃上有一道斜反光）：面板约 0.47 m 宽、贴图横 0.75 次，
// 花簇要按 8–10 cm 的大花画，远看才成"花布"
function greenFloralCanvas(size: number) {
  const c = canvas(size);
  const ctx = c.getContext("2d")!;
  const rand = mulberry32(61);
  const g = ctx.createLinearGradient(0, 0, 0, size);
  g.addColorStop(0, "#93a186");
  g.addColorStop(0.55, "#849578");
  g.addColorStop(1, "#77896c");
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, size, size);
  // 竖织纹
  for (let x = 0; x < size; x += 4) {
    ctx.fillStyle = `rgba(238,238,220,${0.02 + rand() * 0.025})`;
    ctx.fillRect(x, 0, 1.4, size);
  }
  // 花枝：大簇粉花 + 叶 + 花苞
  const sprig = (x: number, y: number, s: number, a: number) => {
    ctx.strokeStyle = "rgba(58,78,48,.8)";
    ctx.lineWidth = s * 0.05;
    ctx.beginPath();
    ctx.moveTo(x - Math.cos(a) * s, y + Math.sin(a) * s);
    ctx.quadraticCurveTo(x, y + s * 0.2, x + Math.cos(a) * s * 0.9, y - Math.sin(a) * s * 0.7);
    ctx.stroke();
    for (let k = 0; k < 6; k++) {
      const t = (k + 0.5) / 6;
      const lx = x + Math.cos(a) * (t - 0.5) * s * 1.9;
      const ly = y - Math.sin(a) * (t - 0.5) * s * 1.4 + s * 0.1;
      ctx.fillStyle = `rgba(${58 + Math.round(rand() * 24)},${88 + Math.round(rand() * 22)},${46 + Math.round(rand() * 16)},${0.65 + rand() * 0.25})`;
      ctx.beginPath();
      ctx.ellipse(lx, ly, s * 0.2, s * 0.085, a + (k % 2 ? 0.9 : -0.9), 0, Math.PI * 2);
      ctx.fill();
    }
    // 主花
    const petals = ["rgba(196,132,156,.92)", "rgba(216,160,180,.9)", "rgba(172,106,132,.85)"];
    for (let layer = 0; layer < 3; layer++) {
      const pr = s * (0.34 - layer * 0.08);
      for (let k = 0; k < 6; k++) {
        const pa = (k / 6) * Math.PI * 2 + layer * 0.4;
        ctx.fillStyle = petals[layer];
        ctx.beginPath();
        ctx.ellipse(x + Math.cos(pa) * pr * 0.75, y + Math.sin(pa) * pr * 0.75, pr * 0.55, pr * 0.34, pa, 0, Math.PI * 2);
        ctx.fill();
      }
    }
    ctx.fillStyle = "rgba(228,198,122,.95)";
    ctx.beginPath();
    ctx.arc(x, y, s * 0.08, 0, Math.PI * 2);
    ctx.fill();
    // 两个侧花苞
    for (const sb of [-1, 1]) {
      const bx = x + Math.cos(a + sb * 0.9) * s * 0.9;
      const by = y - Math.sin(a + sb * 0.9) * s * 0.7;
      ctx.fillStyle = "rgba(186,120,140,.85)";
      ctx.beginPath();
      ctx.ellipse(bx, by, s * 0.075, s * 0.115, a, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = "rgba(150,92,110,.7)";
      ctx.beginPath();
      ctx.ellipse(bx, by + s * 0.09, s * 0.05, s * 0.06, a, 0, Math.PI * 2);
      ctx.fill();
    }
  };
  // 3×3 网格微抖动布花，另有碎白点
  for (let gx = 0; gx < 3; gx++) {
    for (let gy = 0; gy < 3; gy++) {
      sprig(
        (gx + 0.5 + (rand() - 0.5) * 0.5) * (size / 3),
        (gy + 0.5 + (rand() - 0.5) * 0.5) * (size / 3),
        50 + rand() * 34,
        -0.9 + rand() * 1.8
      );
    }
  }
  for (let i = 0; i < 7; i++) sprig(rand() * size, rand() * size, 34 + rand() * 22, -0.9 + rand() * 1.8);
  for (let i = 0; i < 26; i++) {
    ctx.fillStyle = `rgba(246,238,226,${0.12 + rand() * 0.15})`;
    ctx.beginPath();
    ctx.arc(rand() * size, rand() * size, 1 + rand() * 1.6, 0, Math.PI * 2);
    ctx.fill();
  }
  // 玻璃上的斜反光
  const gl = ctx.createLinearGradient(0, size * 0.55, size * 0.9, 0);
  gl.addColorStop(0, "rgba(236,244,236,0)");
  gl.addColorStop(0.42, "rgba(236,244,236,.09)");
  gl.addColorStop(0.5, "rgba(255,255,250,.14)");
  gl.addColorStop(0.6, "rgba(236,244,236,.05)");
  gl.addColorStop(1, "rgba(236,244,236,0)");
  ctx.fillStyle = gl;
  ctx.fillRect(0, 0, size, size);
  speckle(ctx, size, 320, 0.03);
  return c;
}

// 大衣橱中间的穿衣镜：银灰玻璃 + 一道斜光，极淡的室内倒影
function mirrorCanvas(size: number) {
  const c = canvas(size);
  const ctx = c.getContext("2d")!;
  const rand = mulberry32(67);
  const g = ctx.createLinearGradient(0, 0, size * 0.35, size);
  g.addColorStop(0, "#dde3e0");
  g.addColorStop(0.4, "#ccd5d2");
  g.addColorStop(0.75, "#bfc9c7");
  g.addColorStop(1, "#b2bdbb");
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, size, size);
  // 极淡的室内倒影：对面白墙的亮块
  const refl = ctx.createLinearGradient(0, size * 0.2, 0, size * 0.9);
  refl.addColorStop(0, "rgba(246,242,230,.22)");
  refl.addColorStop(0.5, "rgba(236,232,220,.1)");
  refl.addColorStop(1, "rgba(200,196,184,0)");
  ctx.fillStyle = refl;
  ctx.fillRect(size * 0.1, size * 0.2, size * 0.8, size * 0.7);
  // 一道斜光
  ctx.fillStyle = "rgba(255,255,250,.22)";
  ctx.beginPath();
  ctx.moveTo(size * 0.1, 0);
  ctx.lineTo(size * 0.3, 0);
  ctx.lineTo(size * 0.08, size);
  ctx.lineTo(-size * 0.06, size);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = "rgba(255,255,250,.1)";
  ctx.beginPath();
  ctx.moveTo(size * 0.4, 0);
  ctx.lineTo(size * 0.46, 0);
  ctx.lineTo(size * 0.24, size);
  ctx.lineTo(size * 0.18, size);
  ctx.closePath();
  ctx.fill();
  speckle(ctx, size, 100, 0.01);
  return c;
}

// 西堂屋床罩：浅粉底、白/深粉提花枝纹与小碎花、布料起伏（据 11-28 实拍）
function pinkQuiltCanvas(size: number) {
  const c = canvas(size);
  const ctx = c.getContext("2d")!;
  const rand = mulberry32(73);
  const g = ctx.createLinearGradient(0, 0, size, size);
  g.addColorStop(0, "#e2a9b6");
  g.addColorStop(0.5, "#d99ba9");
  g.addColorStop(1, "#d08e9f");
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, size, size);
  // 提花：浅色花枝网纹
  for (let i = 0; i < 18; i++) {
    const x = rand() * size;
    const y = rand() * size;
    const s = 20 + rand() * 22;
    ctx.strokeStyle = "rgba(250,232,236,.28)";
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.moveTo(x, y + s);
    ctx.quadraticCurveTo(x + s * 0.3, y, x - s * 0.2, y - s);
    ctx.stroke();
    for (let k = 0; k < 5; k++) {
      const a = rand() * Math.PI * 2;
      ctx.fillStyle = "rgba(252,238,240,.24)";
      ctx.beginPath();
      ctx.ellipse(x + (rand() - 0.5) * s * 1.3, y + (rand() - 0.5) * s * 1.3, s * 0.18, s * 0.11, a, 0, Math.PI * 2);
      ctx.fill();
    }
    // 深粉小碎花
    ctx.fillStyle = "rgba(178,98,118,.22)";
    for (let k = 0; k < 4; k++) {
      ctx.beginPath();
      ctx.arc(x + (rand() - 0.5) * s * 2.4, y + (rand() - 0.5) * s * 2.4, 1.6 + rand() * 2, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  // 布料起伏的亮暗
  for (let i = 0; i < 9; i++) {
    ctx.fillStyle = rand() > 0.5 ? "rgba(255,238,242,.06)" : "rgba(118,50,66,.045)";
    ctx.beginPath();
    ctx.ellipse(rand() * size, rand() * size, 30 + rand() * 70, 14 + rand() * 30, rand() * 3, 0, Math.PI * 2);
    ctx.fill();
  }
  speckle(ctx, size, 380, 0.03);
  return c;
}

// 床裙：浅粉百褶（竖向深浅褶）
function pinkSkirtCanvas(size: number) {
  const c = canvas(size);
  const ctx = c.getContext("2d")!;
  const rand = mulberry32(79);
  const g = ctx.createLinearGradient(0, 0, 0, size);
  g.addColorStop(0, "#e0a6b2");
  g.addColorStop(0.5, "#d795a3");
  g.addColorStop(1, "#cc8796");
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, size, size);
  const pleat = 24;
  for (let x = 0; x < size; x += pleat) {
    const gg = ctx.createLinearGradient(x, 0, x + pleat, 0);
    gg.addColorStop(0, "rgba(118,50,66,.13)");
    gg.addColorStop(0.35, "rgba(255,232,236,.12)");
    gg.addColorStop(0.65, "rgba(255,232,236,.03)");
    gg.addColorStop(1, "rgba(108,42,58,.15)");
    ctx.fillStyle = gg;
    ctx.fillRect(x, 0, pleat, size);
  }
  speckle(ctx, size, 240, 0.03);
  return c;
}

// 枕头条纹：米白底 + 窄色条（老式印花枕巾的"条子布"，别做成包装纸那种宽色带）
function pillowStripeCanvas(size: number, cool: boolean) {
  const c = canvas(size);
  const ctx = c.getContext("2d")!;
  const rand = mulberry32(cool ? 83 : 89);
  const base = cool ? "#e6ebe6" : "#e9e1cf";
  const g = ctx.createLinearGradient(0, 0, 0, size);
  g.addColorStop(0, shade(base, 1.03));
  g.addColorStop(0.5, base);
  g.addColorStop(1, shade(base, 0.95));
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, size, size);
  // 隐格织纹
  for (let i = 0; i < size; i += 6) {
    ctx.fillStyle = "rgba(255,255,248,.05)";
    ctx.fillRect(0, i, size, 2);
    ctx.fillStyle = "rgba(120,110,90,.035)";
    ctx.fillRect(i, 0, 2, size);
  }
  const bands = cool
    ? [
        { at: 0.18, w: 0.07, c: "#9dbfba" },
        { at: 0.34, w: 0.02, c: "#7fa6a1" },
        { at: 0.66, w: 0.07, c: "#9dbfba" },
        { at: 0.82, w: 0.02, c: "#7fa6a1" },
      ]
    : [
        { at: 0.16, w: 0.09, c: "#b8503f" },
        { at: 0.32, w: 0.025, c: "#5f8a52" },
        { at: 0.5, w: 0.06, c: "#d3ac56" },
        { at: 0.68, w: 0.025, c: "#5f8a52" },
        { at: 0.84, w: 0.09, c: "#b8503f" },
      ];
  for (const b of bands) {
    ctx.fillStyle = b.c;
    ctx.fillRect((b.at - b.w / 2) * size, 0, b.w * size, size);
    ctx.fillStyle = "rgba(60,40,30,.18)";
    ctx.fillRect((b.at - b.w / 2) * size, 0, 1.5, size);
    ctx.fillRect((b.at + b.w / 2) * size - 1.5, 0, 1.5, size);
  }
  // 旧与织物杂点
  ctx.fillStyle = "rgba(120,100,80,.05)";
  ctx.fillRect(0, 0, size, size);
  speckle(ctx, size, 320, 0.03);
  return c;
}

// 老式彩电的灰米色塑料外壳：发黄、竖向流痕、磨亮划痕
function crtPlasticCanvas(size: number) {
  const c = canvas(size);
  const ctx = c.getContext("2d")!;
  const rand = mulberry32(97);
  const g = ctx.createLinearGradient(0, 0, 0, size);
  g.addColorStop(0, "#c8c6bd");
  g.addColorStop(0.55, "#b8b6ac");
  g.addColorStop(1, "#a5a399");
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, size, size);
  for (let i = 0; i < 18; i++) {
    const x = rand() * size;
    ctx.strokeStyle = `rgba(${rand() > 0.5 ? "118,106,80" : "88,88,84"},${0.04 + rand() * 0.05})`;
    ctx.lineWidth = 2 + rand() * 8;
    ctx.beginPath();
    ctx.moveTo(x, rand() * size * 0.3);
    ctx.lineTo(x + (rand() - 0.5) * 10, size);
    ctx.stroke();
  }
  for (let i = 0; i < 26; i++) {
    ctx.fillStyle = rand() > 0.5 ? `rgba(250,246,232,${0.05 + rand() * 0.08})` : `rgba(76,70,58,${0.04 + rand() * 0.06})`;
    ctx.fillRect(rand() * size, rand() * size, 4 + rand() * 26, 1 + rand() * 2);
  }
  speckle(ctx, size, 700, 0.04);
  return c;
}

// 关机状态的显像管屏：墨绿黑玻璃、左上斜反光、细雪花点
function crtScreenCanvas(size: number) {
  const c = canvas(size);
  const ctx = c.getContext("2d")!;
  const rand = mulberry32(101);
  const g = ctx.createLinearGradient(0, 0, size, size);
  g.addColorStop(0, "#454b47");
  g.addColorStop(0.55, "#2f3532");
  g.addColorStop(1, "#232826");
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, size, size);
  ctx.fillStyle = "rgba(186,200,192,.10)";
  ctx.beginPath();
  ctx.moveTo(0, size * 0.1);
  ctx.lineTo(size * 0.35, 0);
  ctx.lineTo(size * 0.62, 0);
  ctx.lineTo(size * 0.1, size * 0.55);
  ctx.closePath();
  ctx.fill();
  for (let i = 0; i < 220; i++) {
    ctx.fillStyle = `rgba(200,208,198,${0.015 + rand() * 0.03})`;
    ctx.fillRect(rand() * size, rand() * size, 1 + rand() * 1.6, 1 + rand() * 1.6);
  }
  return c;
}

function groundCanvas(size: number, base: string, seed: number) {
  const c = canvas(size);
  const ctx = c.getContext("2d")!;
  const rand = mulberry32(seed);
  ctx.fillStyle = base;
  ctx.fillRect(0, 0, size, size);
  for (let i = 0; i < 90; i++) {
    ctx.fillStyle = shade(base, 0.78 + rand() * 0.38);
    ctx.globalAlpha = 0.25 + rand() * 0.35;
    ctx.beginPath();
    ctx.ellipse(rand() * size, rand() * size, 8 + rand() * 46, 5 + rand() * 28, rand() * 3, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;
  for (let i = 0; i < 220; i++) {
    const x = rand() * size;
    const y = rand() * size;
    ctx.fillStyle = rand() > 0.5 ? "rgba(90,75,55,.35)" : "rgba(240,225,195,.3)";
    ctx.beginPath();
    ctx.arc(x, y, 0.8 + rand() * 2.4, 0, Math.PI * 2);
    ctx.fill();
  }
  speckle(ctx, size, 2000, 0.05);
  return c;
}

function concreteCanvas(size: number) {
  const c = canvas(size);
  const ctx = c.getContext("2d")!;
  ctx.fillStyle = "#b5b1a6";
  ctx.fillRect(0, 0, size, size);
  const rand = mulberry32(77);
  for (let i = 0; i < 40; i++) {
    ctx.fillStyle = `rgba(120,115,104,${0.04 + rand() * 0.07})`;
    ctx.beginPath();
    ctx.ellipse(rand() * size, rand() * size, 20 + rand() * 50, 10 + rand() * 30, rand() * 3, 0, Math.PI * 2);
    ctx.fill();
  }
  speckle(ctx, size, 3500, 0.05);
  return c;
}

function cementCanvas(size: number) {
  const c = canvas(size);
  const ctx = c.getContext("2d")!;
  const rand = mulberry32(97);
  const base = "#a3a099";
  ctx.fillStyle = base;
  ctx.fillRect(0, 0, size, size);
  // 大面积深浅（日晒、潮气）
  for (let i = 0; i < 55; i++) {
    ctx.fillStyle = shade(base, 0.86 + rand() * 0.22);
    ctx.globalAlpha = 0.25 + rand() * 0.3;
    ctx.beginPath();
    ctx.ellipse(rand() * size, rand() * size, 18 + rand() * 70, 12 + rand() * 40, rand() * 3, 0, Math.PI * 2);
    ctx.fill();
  }
  // 后来抹的水泥补块
  for (let i = 0; i < 7; i++) {
    const w = 40 + rand() * 120;
    const h = 30 + rand() * 90;
    const x = rand() * (size - w);
    const y = rand() * (size - h);
    ctx.globalAlpha = 0.32 + rand() * 0.25;
    ctx.fillStyle = rand() > 0.5 ? "#b4b1a7" : "#94918a";
    ctx.fillRect(x, y, w, h);
    ctx.globalAlpha = 0.5;
    ctx.strokeStyle = "rgba(80,76,70,.5)";
    ctx.lineWidth = 1.2;
    ctx.strokeRect(x, y, w, h);
  }
  ctx.globalAlpha = 1;
  // 细裂缝
  ctx.strokeStyle = "rgba(72,68,62,.4)";
  for (let i = 0; i < 12; i++) {
    ctx.lineWidth = 0.8 + rand() * 0.7;
    let x = rand() * size;
    let y = rand() * size;
    ctx.beginPath();
    ctx.moveTo(x, y);
    const steps = 3 + Math.floor(rand() * 5);
    for (let s = 0; s < steps; s++) {
      x += (rand() - 0.5) * 46;
      y += (rand() - 0.5) * 46;
      ctx.lineTo(x, y);
    }
    ctx.stroke();
  }
  // 颗粒与深浅斑
  for (let i = 0; i < 500; i++) {
    ctx.fillStyle = rand() > 0.5 ? "rgba(70,66,60,.18)" : "rgba(232,228,218,.16)";
    ctx.fillRect(rand() * size, rand() * size, 1 + rand() * 3, 1 + rand() * 3);
  }
  speckle(ctx, size, 3000, 0.05);
  return c;
}

function stoneCanvas(size: number) {
  const c = canvas(size);
  const ctx = c.getContext("2d")!;
  ctx.fillStyle = "#9c968a";
  ctx.fillRect(0, 0, size, size);
  const rand = mulberry32(31);
  for (let i = 0; i < 5000; i++) {
    ctx.fillStyle = rand() > 0.5 ? `rgba(70,66,58,${0.08 + rand() * 0.12})` : `rgba(235,230,218,${0.08 + rand() * 0.1})`;
    const s = 0.6 + rand() * 2;
    ctx.fillRect(rand() * size, rand() * size, s, s);
  }
  return c;
}

function rubbleCanvas(size: number) {
  const c = canvas(size);
  const ctx = c.getContext("2d")!;
  // 大块条石墙基：浅灰条石、灰白砂浆细缝，石面有錾痕
  ctx.fillStyle = "#c4bfb3";
  ctx.fillRect(0, 0, size, size);
  const rand = mulberry32(61);
  const rows = 8;
  const rh = size / rows;
  for (let r = 0; r < rows; r++) {
    let x = -rh * rand();
    while (x < size) {
      const w = rh * (1.3 + rand() * 1.3);
      const jx = 3 + rand() * 3;
      const x1 = x + jx;
      const x2 = x + w - jx;
      const y1 = r * rh + 2 + rand() * 2.5;
      const y2 = (r + 1) * rh - 2 - rand() * 2.5;
      const rw = x2 - x1;
      const rhh = y2 - y1;
      const cx = (x1 + x2) / 2;
      const cy = (y1 + y2) / 2;
      const pick = rand();
      const base = pick > 0.88 ? "#b0a698" : pick > 0.66 ? "#c0bbaf" : pick > 0.34 ? "#b3aea1" : "#a9a498";
      ctx.fillStyle = shade(base, 0.94 + rand() * 0.12);
      ctx.beginPath();
      ctx.roundRect(x1, y1, rw, rhh, 2 + rand() * 2.5);
      ctx.fill();
      // 石面斑驳
      for (let k = 0; k < 3; k++) {
        ctx.fillStyle = rand() > 0.5 ? `rgba(72,66,58,${0.04 + rand() * 0.06})` : `rgba(235,230,218,${0.05 + rand() * 0.06})`;
        ctx.beginPath();
        ctx.ellipse(cx + (rand() - 0.5) * rw * 0.6, cy + (rand() - 0.5) * rhh * 0.5, rw * (0.18 + rand() * 0.2), rhh * (0.16 + rand() * 0.2), rand() * 3, 0, Math.PI * 2);
        ctx.fill();
      }
      // 錾痕
      for (let k = 0; k < 2; k++) {
        const hx = x1 + 10 + rand() * (rw - 24);
        const hy = y1 + 8 + rand() * (rhh - 16);
        ctx.strokeStyle = rand() > 0.5 ? "rgba(255,252,244,.06)" : "rgba(66,60,50,.07)";
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.moveTo(hx, hy);
        ctx.lineTo(hx + 6 + rand() * 14, hy + (rand() - 0.5) * 4);
        ctx.stroke();
      }
      ctx.strokeStyle = "rgba(112,106,96,.42)";
      ctx.lineWidth = 3;
      ctx.stroke();
      // 上沿细亮边、下沿阴影
      ctx.fillStyle = "rgba(250,246,238,.18)";
      ctx.fillRect(x1 + 5, y1 + 3, rw - 10, 3);
      ctx.fillStyle = "rgba(90,84,74,.16)";
      ctx.fillRect(x1 + 4, y2 - 8, rw - 8, 5);
      x += w;
    }
  }
  // 墙脚返潮与雨痕
  for (let i = 0; i < 9; i++) {
    const x = rand() * size;
    const g = ctx.createLinearGradient(0, 0, 0, size);
    g.addColorStop(0, "rgba(58,54,46,.1)");
    g.addColorStop(1, "rgba(58,54,46,0)");
    ctx.fillStyle = g;
    ctx.fillRect(x, 0, 2 + rand() * 6, size * (0.3 + rand() * 0.6));
  }
  // 整体蒙一层陈年灰（乘算），墙脚再压一道返潮暗角
  ctx.globalCompositeOperation = "multiply";
  ctx.fillStyle = "rgb(240,236,229)";
  ctx.fillRect(0, 0, size, size);
  for (let i = 0; i < 4; i++) {
    const x = rand() * size;
    const y = rand() * size;
    const r = 60 + rand() * 140;
    const g = ctx.createRadialGradient(x, y, 0, x, y, r);
    g.addColorStop(0, `rgba(168,158,142,${0.22 + rand() * 0.25})`);
    g.addColorStop(1, "rgba(255,255,255,0)");
    ctx.fillStyle = g;
    ctx.fillRect(x - r, y - r, r * 2, r * 2);
  }
  ctx.globalCompositeOperation = "source-over";
  const damp = ctx.createLinearGradient(0, size, 0, size * 0.72);
  damp.addColorStop(0, "rgba(84,76,66,.14)");
  damp.addColorStop(1, "rgba(52,46,38,0)");
  ctx.fillStyle = damp;
  ctx.fillRect(0, size * 0.72, size, size * 0.28);
  speckle(ctx, size, 2600, 0.055);
  return c;
}

// 毛石墙基顶上的一皮竖砖（立砖找平层）：一皮高约 0.125 m（约两皮顺砖）、露砖面宽约 0.053 m
// 贴图横向一个重复单元约 2 m（33 块竖砖），纵向即砖层净高
function soldierCanvas() {
  const w = 1024;
  const h = 64;
  const c = document.createElement("canvas");
  c.width = w;
  c.height = h;
  const ctx = c.getContext("2d")!;
  ctx.fillStyle = "#bcb3a4";
  ctx.fillRect(0, 0, w, h);
  const rand = mulberry32(97);
  const cols = 33;
  const bw = w / cols;
  // 与砖墙同调、同做浅（据 11-27 批注「墙面材质颜色太重」）
  const tones = ["#b0876f", "#a67c66", "#b8927a", "#98705b", "#ac8772", "#bd977d"];
  for (let i = 0; i < cols; i++) {
    const x = i * bw;
    const pick = rand();
    const base = tones[Math.floor(rand() * tones.length)];
    const f = 0.97 + rand() * 0.1;
    let fill: string;
    if (pick > 0.86) fill = tone(base, f, "#9c8f84", 0.3);
    else if (pick < 0.14) fill = shade(base, f * 0.82);
    else fill = shade(base, f);
    const x1 = x + 1.6 + rand();
    const x2 = x + bw - 1.6 - rand();
    const y1 = 2 + rand() * 1.5;
    const y2 = h - 2 - rand() * 2.5;
    ctx.fillStyle = fill;
    ctx.fillRect(x1, y1, x2 - x1, y2 - y1);
    // 竖砖立面的受光明暗
    const g = ctx.createLinearGradient(x1, 0, x2, 0);
    g.addColorStop(0, "rgba(255,244,226,.06)");
    g.addColorStop(0.4, "rgba(255,244,226,0)");
    g.addColorStop(1, "rgba(40,26,18,.08)");
    ctx.fillStyle = g;
    ctx.fillRect(x1, y1, x2 - x1, y2 - y1);
    // 顶缝压暗、底部泛碱
    ctx.fillStyle = "rgba(46,32,22,.11)";
    ctx.fillRect(x1, y1, x2 - x1, 2);
    if (rand() > 0.7) {
      ctx.fillStyle = `rgba(214,204,186,${0.05 + rand() * 0.07})`;
      ctx.fillRect(x1, y2 - 5 - rand() * 8, x2 - x1, 4 + rand() * 7);
    }
    // 麻点与缺角
    for (let k = 0; k < 12; k++) {
      ctx.fillStyle = rand() > 0.5 ? `rgba(58,36,24,${0.05 + rand() * 0.09})` : `rgba(238,228,208,${0.04 + rand() * 0.08})`;
      ctx.fillRect(x1 + rand() * (x2 - x1), y1 + rand() * (y2 - y1), 1 + rand() * 1.6, 1 + rand() * 1.6);
    }
    if (rand() > 0.7) {
      const cw = 2 + rand() * 4;
      ctx.fillStyle = "#c2b8a8";
      ctx.beginPath();
      ctx.moveTo(x2, y2);
      ctx.lineTo(x2, y2 - cw * 0.8);
      ctx.lineTo(x2 - cw, y2);
      ctx.closePath();
      ctx.fill();
    }
  }
  // 上下沿被砂浆和墙压出的脏污
  const dirt = ctx.createLinearGradient(0, 0, 0, h);
  dirt.addColorStop(0, "rgba(48,36,26,.12)");
  dirt.addColorStop(0.22, "rgba(48,36,26,0)");
  dirt.addColorStop(0.78, "rgba(48,36,26,0)");
  dirt.addColorStop(1, "rgba(48,36,26,.1)");
  ctx.fillStyle = dirt;
  ctx.fillRect(0, 0, w, h);
  for (let i = 0; i < 380; i++) {
    ctx.fillStyle = rand() > 0.5 ? "rgba(40,26,16,.05)" : "rgba(255,250,235,.045)";
    const s = 1 + rand() * 2.2;
    ctx.fillRect(rand() * w, rand() * h, s, s);
  }
  return c;
}

function rustCanvas(size: number) {
  const c = canvas(size);
  const ctx = c.getContext("2d")!;
  const rand = mulberry32(43);
  ctx.fillStyle = "#82502e";
  ctx.fillRect(0, 0, size, size);
  // 大面积锈斑：深赭与亮锈交错
  for (let i = 0; i < 46; i++) {
    const x = rand() * size;
    const y = rand() * size;
    const r = 20 + rand() * 90;
    const g = ctx.createRadialGradient(x, y, 0, x, y, r);
    const dark = rand() > 0.45;
    g.addColorStop(0, dark ? `rgba(66,36,20,${0.3 + rand() * 0.3})` : `rgba(178,104,52,${0.3 + rand() * 0.35})`);
    g.addColorStop(1, "rgba(0,0,0,0)");
    ctx.fillStyle = g;
    ctx.fillRect(x - r, y - r, r * 2, r * 2);
  }
  // 竖向锈水流痕
  for (let i = 0; i < 8; i++) {
    const x = rand() * size;
    const a = 0.06 + rand() * 0.1;
    const g = ctx.createLinearGradient(0, 0, 0, size);
    g.addColorStop(0, `rgba(84,44,24,${a})`);
    g.addColorStop(0.7, `rgba(84,44,24,${a * 0.5})`);
    g.addColorStop(1, "rgba(84,44,24,0)");
    ctx.fillStyle = g;
    ctx.fillRect(x, rand() * size * 0.4, 1 + rand() * 3, size);
  }
  // 锈颗粒与麻点
  for (let i = 0; i < 2600; i++) {
    const r = rand();
    ctx.fillStyle =
      r > 0.7
        ? `rgba(160,96,52,${0.1 + rand() * 0.25})`
        : r > 0.35
          ? `rgba(48,26,16,${0.12 + rand() * 0.25})`
          : `rgba(196,128,72,${0.06 + rand() * 0.12})`;
    const s = 0.8 + rand() * 2.6;
    ctx.fillRect(rand() * size, rand() * size, s, s);
  }
  speckle(ctx, size, 1200, 0.05);
  return c;
}

function barkCanvas(size: number) {  const c = canvas(size);
  const ctx = c.getContext("2d")!;
  ctx.fillStyle = "#4c3524";
  ctx.fillRect(0, 0, size, size);
  const rand = mulberry32(9);
  for (let i = 0; i < 110; i++) {
    const x = rand() * size;
    ctx.strokeStyle = rand() > 0.4 ? `rgba(25,15,8,${0.2 + rand() * 0.35})` : `rgba(120,92,64,${0.12 + rand() * 0.2})`;
    ctx.lineWidth = 1 + rand() * 4;
    ctx.beginPath();
    ctx.moveTo(x, -10);
    for (let y = 0; y < size + 10; y += 30) {
      ctx.lineTo(x + (rand() - 0.5) * 14 + Math.sin(y * 0.03 + i) * 6, y);
    }
    ctx.stroke();
  }
  speckle(ctx, size, 1200, 0.06);
  return c;
}

function plasterCanvas(size: number) {
  const c = canvas(size);
  const ctx = c.getContext("2d")!;
  // 室内白灰墙 / 白吊顶：暖白底、淡淡水渍与细裂纹，不刷成纯白新漆
  ctx.fillStyle = "#ebe5d6";
  ctx.fillRect(0, 0, size, size);
  const rand = mulberry32(53);
  for (let i = 0; i < 14; i++) {
    ctx.fillStyle = `rgba(150,130,100,${0.02 + rand() * 0.035})`;
    ctx.beginPath();
    ctx.ellipse(rand() * size, rand() * size, 18 + rand() * 44, 10 + rand() * 24, rand() * 3, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.strokeStyle = "rgba(120,100,75,.07)";
  ctx.lineWidth = 0.8;
  for (let i = 0; i < 5; i++) {
    ctx.beginPath();
    let x = rand() * size;
    let y = rand() * size;
    ctx.moveTo(x, y);
    for (let j = 0; j < 6; j++) {
      x += (rand() - 0.5) * 26;
      y += rand() * 22;
      ctx.lineTo(x, y);
    }
    ctx.stroke();
  }
  speckle(ctx, size, 1600, 0.03);
  return c;
}

// 里间屋旧墙皮（11-28 批注「里间屋的墙皮太白了，做旧一些」）：
// 底子发灰发黄，大片灰褐水渍与做饭油烟，夹着起皮的白斑和细裂纹；比白灰再暗一档
function plasterAgedCanvas(size: number) {
  const c = canvas(size);
  const ctx = c.getContext("2d")!;
  ctx.fillStyle = "#d1c5ad";
  ctx.fillRect(0, 0, size, size);
  const rand = mulberry32(151);
  // 大片灰褐烟渍/水渍
  for (let i = 0; i < 36; i++) {
    const r = 88 + rand() * 40;
    const g = 80 + rand() * 34;
    const b = 64 + rand() * 28;
    ctx.fillStyle = `rgba(${r | 0},${g | 0},${b | 0},${0.05 + rand() * 0.06})`;
    ctx.beginPath();
    ctx.ellipse(rand() * size, rand() * size, 26 + rand() * 84, 16 + rand() * 48, rand() * 3, 0, Math.PI * 2);
    ctx.fill();
  }
  // 起皮的白斑（旧灰层剥落处）
  for (let i = 0; i < 20; i++) {
    ctx.fillStyle = `rgba(226,219,201,${0.1 + rand() * 0.16})`;
    ctx.beginPath();
    ctx.ellipse(rand() * size, rand() * size, 6 + rand() * 24, 4 + rand() * 13, rand() * 3, 0, Math.PI * 2);
    ctx.fill();
  }
  // 细裂纹比白灰多一倍
  ctx.strokeStyle = "rgba(104,87,65,.14)";
  ctx.lineWidth = 0.8;
  for (let i = 0; i < 12; i++) {
    ctx.beginPath();
    let x = rand() * size;
    let y = rand() * size;
    ctx.moveTo(x, y);
    for (let j = 0; j < 7; j++) {
      x += (rand() - 0.5) * 30;
      y += rand() * 24;
      ctx.lineTo(x, y);
    }
    ctx.stroke();
  }
  // 靠下更脏：竖向油污淡痕
  for (let i = 0; i < 6; i++) {
    const x = rand() * size;
    const g = ctx.createLinearGradient(0, size, 0, size * 0.4);
    g.addColorStop(0, "rgba(96,82,62,0.10)");
    g.addColorStop(1, "rgba(96,82,62,0)");
    ctx.fillStyle = g;
    ctx.fillRect(x, size * 0.5, size * 0.04, size * 0.5);
  }
  speckle(ctx, size, 3200, 0.055);
  return c;
}

// 室内地板砖（据 11-28 实拍批注「地面材质：地板砖和地面颜色」）：
// 0.5 m 方砖、褪色玫瑰粉底、云斑与细麻点、米灰砖缝，整体蒙灰不发亮
function floorTileCanvas(size: number) {
  const c = canvas(size);
  const ctx = c.getContext("2d")!;
  const rand = mulberry32(77);
  const n = 4; // 贴图 2 m 见方 = 4×4 块 0.5 m 砖
  const cell = size / n;
  const grout = 3;
  ctx.fillStyle = "#c0b3a1";
  ctx.fillRect(0, 0, size, size);
  const bases = ["#cfa99c", "#d2aea2", "#c9a294", "#d5b3a6"];
  for (let i = 0; i < n; i++) {
    for (let j = 0; j < n; j++) {
      const x = i * cell + grout / 2;
      const y = j * cell + grout / 2;
      const w = cell - grout;
      ctx.fillStyle = bases[Math.floor(rand() * bases.length)];
      ctx.fillRect(x, y, w, w);
      // 烧制不匀的云斑，压在砖内免得贴图接缝处断开
      for (let k = 0; k < 7; k++) {
        const rr = 10 + rand() * 30;
        const rx = x + rr + rand() * Math.max(1, w - rr * 2);
        const ry = y + rr + rand() * Math.max(1, w - rr * 2);
        const grad = ctx.createRadialGradient(rx, ry, 0, rx, ry, rr);
        grad.addColorStop(0, rand() > 0.45 ? "rgba(122,80,68,.15)" : "rgba(246,225,210,.17)");
        grad.addColorStop(1, "rgba(0,0,0,0)");
        ctx.fillStyle = grad;
        ctx.beginPath();
        ctx.arc(rx, ry, rr, 0, Math.PI * 2);
        ctx.fill();
      }
      // 细麻点：老地砖的杂色颗粒
      for (let k = 0; k < 110; k++) {
        const dark = rand() > 0.4;
        ctx.fillStyle = dark ? `rgba(96,62,52,${0.05 + rand() * 0.12})` : `rgba(255,242,228,${0.05 + rand() * 0.1})`;
        const s = 0.8 + rand() * 2.2;
        ctx.fillRect(x + rand() * w, y + rand() * w, s, s);
      }
      ctx.strokeStyle = "rgba(92,68,54,.12)";
      ctx.lineWidth = 1;
      ctx.strokeRect(x + 0.5, y + 0.5, w - 1, w - 1);
    }
  }
  // 几道浅划痕
  ctx.strokeStyle = "rgba(80,60,50,.1)";
  ctx.lineWidth = 0.8;
  for (let k = 0; k < 6; k++) {
    const x = rand() * size;
    const y = rand() * size;
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.lineTo(x + (rand() - 0.5) * 160, y + (rand() - 0.5) * 160);
    ctx.stroke();
  }
  // 整体薄灰：不是新瓷砖的亮
  ctx.fillStyle = "rgba(150,130,112,.04)";
  ctx.fillRect(0, 0, size, size);
  return c;
}

// 八十年代人造革椅面：淡黄底、红蓝小花束，表面一层塑料光与磨白
function floralVinylCanvas(size: number) {
  const c = canvas(size);
  const ctx = c.getContext("2d")!;
  const rand = mulberry32(53);
  const g = ctx.createLinearGradient(0, 0, size, size);
  g.addColorStop(0, "#eadfb0");
  g.addColorStop(0.5, "#e2d29a");
  g.addColorStop(1, "#ecdaa6");
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, size, size);

  const bloom = (x: number, y: number, s: number) => {
    ctx.fillStyle = "rgba(74,96,56,.7)";
    for (let k = 0; k < 3; k++) {
      const a = rand() * Math.PI * 2;
      ctx.beginPath();
      ctx.ellipse(x + Math.cos(a) * s * 0.55, y + Math.sin(a) * s * 0.55, s * 0.34, s * 0.14, a, 0, Math.PI * 2);
      ctx.fill();
    }
    const colors = ["#a8342e", "#c0523c", "#3f5c86", "#b8402f"];
    for (let k = 0; k < 4; k++) {
      const a = (k / 4) * Math.PI * 2 + rand() * 0.4;
      ctx.fillStyle = colors[Math.floor(rand() * colors.length)];
      ctx.beginPath();
      ctx.ellipse(x + Math.cos(a) * s * 0.28, y + Math.sin(a) * s * 0.28, s * 0.26, s * 0.18, a, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.fillStyle = "#e3c04e";
    ctx.beginPath();
    ctx.arc(x, y, s * 0.14, 0, Math.PI * 2);
    ctx.fill();
  };

  const n = 4;
  for (let i = 0; i < n; i++) {
    for (let j = 0; j < n; j++) {
      const x = ((i + 0.5 + (j % 2) * 0.5) / n) * size;
      const y = ((j + 0.5) / n) * size;
      bloom(x % size, y, size * (0.05 + rand() * 0.02));
    }
  }
  for (let k = 0; k < 60; k++) {
    ctx.fillStyle = `rgba(60,86,126,${0.25 + rand() * 0.3})`;
    ctx.beginPath();
    ctx.arc(rand() * size, rand() * size, 1 + rand() * 2.4, 0, Math.PI * 2);
    ctx.fill();
  }
  const sheen = ctx.createLinearGradient(0, 0, 0, size);
  sheen.addColorStop(0, "rgba(255,252,232,.16)");
  sheen.addColorStop(0.45, "rgba(255,252,232,.03)");
  sheen.addColorStop(0.55, "rgba(255,252,232,.12)");
  sheen.addColorStop(1, "rgba(255,252,232,.02)");
  ctx.fillStyle = sheen;
  ctx.fillRect(0, 0, size, size);
  for (let k = 0; k < 8; k++) {
    ctx.fillStyle = `rgba(250,246,228,${0.05 + rand() * 0.08})`;
    ctx.beginPath();
    ctx.ellipse(rand() * size, rand() * size, 8 + rand() * 30, 4 + rand() * 14, rand() * 3, 0, Math.PI * 2);
    ctx.fill();
  }
  return c;
}

// 老式电扇的奶油色塑料（11-28 立式风扇）：发黄的象牙白，竖向流黄污渍、
// 灰道、细划痕与锈点，不做新塑料的清亮
function fanPlasticCanvas(size: number) {
  const c = canvas(size);
  const ctx = c.getContext("2d")!;
  const rand = mulberry32(89);
  const g = ctx.createLinearGradient(0, 0, 0, size);
  g.addColorStop(0, "#ded7c2");
  g.addColorStop(0.55, "#d6cdb4");
  g.addColorStop(1, "#c9bfa5");
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, size, size);
  // 竖向流黄污渍、发灰的水痕
  for (let i = 0; i < 24; i++) {
    const x = rand() * size;
    const tone = rand() > 0.45 ? "136,116,78" : "96,94,84";
    ctx.strokeStyle = `rgba(${tone},${0.04 + rand() * 0.07})`;
    ctx.lineWidth = 2 + rand() * 10;
    ctx.beginPath();
    ctx.moveTo(x, rand() * size * 0.4);
    ctx.bezierCurveTo(x + 6, size * 0.4, x - 8, size * 0.7, x + (rand() - 0.5) * 16, size);
    ctx.stroke();
  }
  // 磕碰划痕：磨白与磨黑各一半
  for (let i = 0; i < 34; i++) {
    ctx.strokeStyle = rand() > 0.5 ? `rgba(255,251,238,${0.12 + rand() * 0.16})` : `rgba(84,72,52,${0.08 + rand() * 0.1})`;
    ctx.lineWidth = 0.8 + rand() * 1.4;
    const x = rand() * size;
    const y = rand() * size;
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.lineTo(x + (rand() - 0.5) * 70, y + (rand() - 0.5) * 70);
    ctx.stroke();
  }
  speckle(ctx, size, 420, 0.04);
  return c;
}

// 东堂屋旧白漆家具（大衣橱门/白床架/照片框/纸盒，据 11-28 实拍）：
// 暖白偏米、半哑光，边上发黄、蒙灰、细划痕，不做新家具的亮白
function whiteLacquerCanvas(size: number) {
  const c = canvas(size);
  const ctx = c.getContext("2d")!;
  const rand = mulberry32(71);
  const g = ctx.createLinearGradient(0, 0, 0, size);
  g.addColorStop(0, "#eae4d6");
  g.addColorStop(0.6, "#e4ddcc");
  g.addColorStop(1, "#ddd5c1");
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, size, size);
  // 竖向流痕与泛黄
  for (let i = 0; i < 10; i++) {
    const x = rand() * size;
    const t = ctx.createLinearGradient(0, rand() * size * 0.3, 0, size);
    t.addColorStop(0, "rgba(170,150,110,0)");
    t.addColorStop(1, `rgba(170,150,110,${0.03 + rand() * 0.05})`);
    ctx.fillStyle = t;
    ctx.fillRect(x, 0, 4 + rand() * 16, size);
  }
  // 细划痕与磕碰
  for (let i = 0; i < 26; i++) {
    ctx.strokeStyle = rand() > 0.5 ? `rgba(120,104,80,${0.04 + rand() * 0.06})` : `rgba(255,252,242,${0.1 + rand() * 0.12})`;
    ctx.lineWidth = 0.6 + rand() * 1.2;
    const x = rand() * size;
    const y = rand() * size;
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.lineTo(x + (rand() - 0.5) * 60, y + (rand() - 0.5) * 24);
    ctx.stroke();
  }
  speckle(ctx, size, 620, 0.035);
  return c;
}

// 东堂屋大衣橱的粉色柜板（据 11-28 实拍：两侧柜板是压花粉色，中间两扇白门）：
// 褪色玫粉底、斜向塑料贴面的反光、浅浅的白色小花枝，边角磨白
function pinkPanelCanvas(size: number) {
  const c = canvas(size);
  const ctx = c.getContext("2d")!;
  const rand = mulberry32(37);
  const g = ctx.createLinearGradient(0, 0, size, size);
  g.addColorStop(0, "#c990a5");
  g.addColorStop(0.5, "#c0869c");
  g.addColorStop(1, "#b87e93");
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, size, size);
  // 贴面斜光
  const sheen = ctx.createLinearGradient(0, 0, size, size * 0.6);
  sheen.addColorStop(0, "rgba(255,236,242,.12)");
  sheen.addColorStop(0.45, "rgba(255,236,242,.02)");
  sheen.addColorStop(0.55, "rgba(255,236,242,.09)");
  sheen.addColorStop(1, "rgba(255,236,242,0)");
  ctx.fillStyle = sheen;
  ctx.fillRect(0, 0, size, size);
  // 压花小枝：淡白花瓣，低对比
  for (let i = 0; i < 9; i++) {
    const x = rand() * size;
    const y = rand() * size;
    const a = rand() * Math.PI * 2;
    ctx.strokeStyle = "rgba(248,236,238,.16)";
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.quadraticCurveTo(x + Math.cos(a) * 16, y + Math.sin(a) * 16, x + Math.cos(a) * 30, y + Math.sin(a) * 8);
    ctx.stroke();
    for (let k = 0; k < 4; k++) {
      ctx.fillStyle = "rgba(250,240,242,.14)";
      ctx.beginPath();
      ctx.ellipse(x + Math.cos(a) * 26 + (rand() - 0.5) * 14, y + Math.sin(a) * 10 + (rand() - 0.5) * 14, 3.4, 2.2, rand() * 3, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  // 边角磨损与灰
  for (let i = 0; i < 18; i++) {
    ctx.fillStyle = rand() > 0.5 ? `rgba(240,228,228,${0.06 + rand() * 0.08})` : `rgba(96,64,72,${0.03 + rand() * 0.05})`;
    ctx.fillRect(rand() * size, rand() * size, 2 + rand() * 10, 1 + rand() * 3);
  }
  speckle(ctx, size, 520, 0.03);
  return c;
}

// 东堂屋床上的印花床单（据 11-28 实拍）：米底、褪色的橙红/橄榄碎花，布料起皱发旧
function bedPrintCanvas(size: number) {
  const c = canvas(size);
  const ctx = c.getContext("2d")!;
  const rand = mulberry32(29);
  ctx.fillStyle = "#ddd2bc";
  ctx.fillRect(0, 0, size, size);
  // 织物经纬
  ctx.strokeStyle = "rgba(150,136,110,.05)";
  ctx.lineWidth = 1;
  for (let i = 0; i < size; i += 6) {
    ctx.beginPath();
    ctx.moveTo(i, 0);
    ctx.lineTo(i, size);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(0, i);
    ctx.lineTo(size, i);
    ctx.stroke();
  }
  // 碎花簇
  const bloom = (x: number, y: number, s: number) => {
    for (let k = 0; k < 5; k++) {
      const a = (k / 5) * Math.PI * 2 + rand() * 0.4;
      ctx.fillStyle = `rgba(${168 + Math.floor(rand() * 30)},${86 + Math.floor(rand() * 26)},${58 + Math.floor(rand() * 20)},${0.16 + rand() * 0.12})`;
      ctx.beginPath();
      ctx.ellipse(x + Math.cos(a) * s * 0.5, y + Math.sin(a) * s * 0.5, s * 0.3, s * 0.16, a, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.fillStyle = "rgba(186,150,66,.22)";
    ctx.beginPath();
    ctx.arc(x, y, s * 0.13, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = "rgba(96,104,64,.2)";
    ctx.lineWidth = 1;
    for (let k = 0; k < 3; k++) {
      const a = rand() * Math.PI * 2;
      ctx.beginPath();
      ctx.moveTo(x, y);
      ctx.quadraticCurveTo(x + Math.cos(a) * s * 0.6, y + Math.sin(a) * s * 0.6, x + Math.cos(a + 0.6) * s, y + Math.sin(a + 0.6) * s);
      ctx.stroke();
    }
  };
  for (let i = 0; i < 13; i++) bloom(rand() * size, rand() * size, 14 + rand() * 16);
  // 洗旧的白斑与褶皱
  for (let i = 0; i < 8; i++) {
    ctx.fillStyle = `rgba(246,240,226,${0.07 + rand() * 0.09})`;
    ctx.beginPath();
    ctx.ellipse(rand() * size, rand() * size, 26 + rand() * 60, 10 + rand() * 26, rand() * 3, 0, Math.PI * 2);
    ctx.fill();
  }
  speckle(ctx, size, 500, 0.03);
  return c;
}

// 东堂屋床脚的红旗毯（据 11-28 实拍）：正红绒面、四角金色团花与双线金边，踩得发暗
function redMatCanvas(size: number) {
  const c = canvas(size);
  const ctx = c.getContext("2d")!;
  const rand = mulberry32(47);
  const g = ctx.createLinearGradient(0, 0, size, size);
  g.addColorStop(0, "#a5241b");
  g.addColorStop(0.5, "#9a1f17");
  g.addColorStop(1, "#8d1b14");
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, size, size);
  // 绒面深浅
  for (let i = 0; i < 26; i++) {
    ctx.fillStyle = rand() > 0.5 ? `rgba(70,10,8,${0.05 + rand() * 0.07})` : `rgba(196,66,40,${0.05 + rand() * 0.06})`;
    ctx.beginPath();
    ctx.ellipse(rand() * size, rand() * size, 14 + rand() * 40, 8 + rand() * 20, rand() * 3, 0, Math.PI * 2);
    ctx.fill();
  }
  // 双线金边
  ctx.strokeStyle = "rgba(198,158,78,.5)";
  ctx.lineWidth = 3;
  ctx.strokeRect(size * 0.07, size * 0.09, size * 0.86, size * 0.82);
  ctx.lineWidth = 1.4;
  ctx.strokeRect(size * 0.1, size * 0.12, size * 0.8, size * 0.76);
  // 四角金团花
  const corner = (x: number, y: number) => {
    ctx.strokeStyle = "rgba(198,158,78,.42)";
    ctx.lineWidth = 1.6;
    for (let k = 0; k < 8; k++) {
      const a = (k / 8) * Math.PI * 2;
      ctx.beginPath();
      ctx.ellipse(x + Math.cos(a) * 0.03 * size, y + Math.sin(a) * 0.03 * size, 0.016 * size, 0.008 * size, a, 0, Math.PI * 2);
      ctx.stroke();
    }
    ctx.fillStyle = "rgba(198,158,78,.35)";
    ctx.beginPath();
    ctx.arc(x, y, 0.008 * size, 0, Math.PI * 2);
    ctx.fill();
  };
  corner(size * 0.16, size * 0.2);
  corner(size * 0.84, size * 0.2);
  corner(size * 0.16, size * 0.8);
  corner(size * 0.84, size * 0.8);
  // 中央淡金团花
  ctx.strokeStyle = "rgba(198,158,78,.24)";
  ctx.lineWidth = 2;
  for (let k = 0; k < 10; k++) {
    const a = (k / 10) * Math.PI * 2;
    ctx.beginPath();
    ctx.ellipse(size / 2 + Math.cos(a) * size * 0.05, size / 2 + Math.sin(a) * size * 0.05, size * 0.03, size * 0.014, a, 0, Math.PI * 2);
    ctx.stroke();
  }
  // 踩踏发亮的磨白与绒毛
  for (let i = 0; i < 14; i++) {
    ctx.fillStyle = `rgba(216,150,120,${0.03 + rand() * 0.05})`;
    ctx.beginPath();
    ctx.ellipse(rand() * size, rand() * size, 10 + rand() * 26, 5 + rand() * 14, rand() * 3, 0, Math.PI * 2);
    ctx.fill();
  }
  speckle(ctx, size, 700, 0.03);
  return c;
}

// 东堂屋婚床的红底白点被面（据 11-28 实拍「东堂屋的床」）：大红被面、
// 白色小圆点错排，中央一颗大红心印花，布面起皱、日晒泛白
function redDotQuiltCanvas(size: number) {
  const c = canvas(size);
  const ctx = c.getContext("2d")!;
  const rand = mulberry32(223);
  const g = ctx.createLinearGradient(0, 0, size, size);
  g.addColorStop(0, "#a92a2e");
  g.addColorStop(0.5, "#b23335");
  g.addColorStop(1, "#9a262b");
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, size, size);
  const step = size / 9;
  for (let row = 0; row < 10; row++) {
    for (let col = 0; col < 10; col++) {
      const x = col * step + (row % 2 ? step / 2 : 0);
      const y = row * step;
      ctx.fillStyle = `rgba(246,240,232,${0.72 + rand() * 0.16})`;
      ctx.beginPath();
      ctx.arc(x, y, step * (0.09 + rand() * 0.02), 0, Math.PI * 2);
      ctx.fill();
    }
  }
  const heart = (hx: number, hy: number, hs: number) => {
    ctx.beginPath();
    ctx.moveTo(hx, hy + hs * 0.4);
    ctx.bezierCurveTo(hx - hs, hy - hs * 0.2, hx - hs * 0.5, hy - hs * 0.8, hx, hy - hs * 0.22);
    ctx.bezierCurveTo(hx + hs * 0.5, hy - hs * 0.8, hx + hs, hy - hs * 0.2, hx, hy + hs * 0.4);
    ctx.closePath();
  };
  heart(size * 0.5, size * 0.56, size * 0.17);
  ctx.fillStyle = "rgba(120,24,30,.55)";
  ctx.fill();
  ctx.strokeStyle = "rgba(246,238,230,.5)";
  ctx.lineWidth = size * 0.012;
  ctx.stroke();
  // 褶皱明暗与磨白
  for (let i = 0; i < 10; i++) {
    const x = rand() * size;
    ctx.strokeStyle = rand() > 0.5 ? "rgba(255,236,230,.07)" : "rgba(80,18,22,.12)";
    ctx.lineWidth = 2 + rand() * 5;
    ctx.beginPath();
    ctx.moveTo(x, 0);
    ctx.bezierCurveTo(x + (rand() - 0.5) * 60, size * 0.35, x + (rand() - 0.5) * 60, size * 0.7, x + (rand() - 0.5) * 30, size);
    ctx.stroke();
  }
  for (let i = 0; i < 12; i++) {
    ctx.fillStyle = `rgba(228,170,150,${0.03 + rand() * 0.04})`;
    ctx.beginPath();
    ctx.ellipse(rand() * size, rand() * size, 10 + rand() * 30, 6 + rand() * 16, rand() * Math.PI, 0, Math.PI * 2);
    ctx.fill();
  }
  speckle(ctx, size, 320, 0.02);
  return c;
}

// 东堂屋床头被垛上靠着的两幅婚纱照（据 11-28 实拍，左幅海景白纱、右幅粉色背景）：
// 只做柔焦的场面气氛，不画人脸；白纱、深色西装各成一团浅影
function weddingPhotoCanvas(size: number, sea: boolean) {
  const c = canvas(size);
  const ctx = c.getContext("2d")!;
  const rand = mulberry32(sea ? 13 : 17);
  if (sea) {
    const sky = ctx.createLinearGradient(0, 0, 0, size * 0.72);
    sky.addColorStop(0, "#cadee8");
    sky.addColorStop(0.7, "#e7edf0");
    sky.addColorStop(1, "#cfdde2");
    ctx.fillStyle = sky;
    ctx.fillRect(0, 0, size, size * 0.72);
    ctx.fillStyle = "#94aeb8";
    ctx.fillRect(0, size * 0.72, size, size * 0.28);
    ctx.fillStyle = "rgba(226,232,230,.5)";
    ctx.fillRect(0, size * 0.7, size, size * 0.035);
    // 白纱拱门
    ctx.strokeStyle = "rgba(250,250,246,.8)";
    ctx.lineWidth = size * 0.02;
    ctx.beginPath();
    ctx.arc(size * 0.47, size * 0.6, size * 0.26, Math.PI * 1.06, Math.PI * 1.94);
    ctx.stroke();
    ctx.strokeStyle = "rgba(250,250,246,.35)";
    ctx.lineWidth = size * 0.012;
    ctx.beginPath();
    ctx.arc(size * 0.47, size * 0.6, size * 0.3, Math.PI * 1.08, Math.PI * 1.92);
    ctx.stroke();
  } else {
    const bg = ctx.createRadialGradient(size * 0.5, size * 0.45, size * 0.05, size * 0.5, size * 0.5, size * 0.7);
    bg.addColorStop(0, "#e9c6cf");
    bg.addColorStop(1, "#c58c9c");
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, size, size);
    // 虚化的花团
    for (let i = 0; i < 18; i++) {
      ctx.fillStyle = `rgba(244,222,228,${0.12 + rand() * 0.18})`;
      ctx.beginPath();
      ctx.arc(rand() * size, rand() * size * 0.65, size * (0.02 + rand() * 0.05), 0, Math.PI * 2);
      ctx.fill();
    }
  }
  // 两个人影：白裙与深色西装，柔边
  const figure = (x: number, y: number, s: number, dress: string) => {
    ctx.fillStyle = dress;
    ctx.beginPath();
    ctx.ellipse(x, y + s * 1.1, s * 0.5, s * 1.15, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = "rgba(214,178,150,.55)";
    ctx.beginPath();
    ctx.arc(x, y - s * 0.15, s * 0.24, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = "rgba(58,44,40,.75)";
    ctx.beginPath();
    ctx.ellipse(x, y - s * 0.4, s * 0.26, s * 0.16, 0, 0, Math.PI * 2);
    ctx.fill();
  };
  figure(size * 0.42, size * 0.6, size * 0.1, "rgba(250,248,242,.92)");
  figure(size * 0.58, size * 0.58, size * 0.11, "rgba(52,50,58,.88)");
  // 照片整体柔光与噪点
  ctx.fillStyle = "rgba(255,252,246,.05)";
  ctx.fillRect(0, 0, size, size);
  speckle(ctx, size, 260, 0.02);
  return c;
}

// 红纸春联：chars 默认竖排逐字，横批横排；旧年褪色、手写墨字
function paperCanvas(w: number, h: number, chars: string, vertical = true) {
  const c = document.createElement("canvas");
  c.width = w;
  c.height = h;
  const ctx = c.getContext("2d")!;
  const rand = mulberry32(67 + chars.length * 7 + (vertical ? 0 : 1000));
  // 褪色红纸：上下日晒更淡，中间略深
  const g = ctx.createLinearGradient(0, 0, 0, h);
  g.addColorStop(0, "#8f3428");
  g.addColorStop(0.35, "#a63d2f");
  g.addColorStop(0.75, "#b0473a");
  g.addColorStop(1, "#8d3a2e");
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, w, h);
  // 洇水与晒白斑
  for (let i = 0; i < 26; i++) {
    ctx.fillStyle = rand() > 0.5 ? `rgba(220,180,160,${0.05 + rand() * 0.09})` : `rgba(90,30,22,${0.06 + rand() * 0.1})`;
    ctx.beginPath();
    ctx.ellipse(rand() * w, rand() * h, 6 + rand() * 26, 10 + rand() * 60, (rand() - 0.5) * 0.3, 0, Math.PI * 2);
    ctx.fill();
  }
  // 粘贴起皱的竖向折痕
  for (let i = 0; i < 7; i++) {
    const x = rand() * w;
    ctx.strokeStyle = rand() > 0.5 ? "rgba(245,225,205,.08)" : "rgba(60,18,12,.12)";
    ctx.lineWidth = 1 + rand() * 2;
    ctx.beginPath();
    ctx.moveTo(x, 0);
    ctx.lineTo(x + (rand() - 0.5) * 6, h);
    ctx.stroke();
  }
  // 手写墨字：竖排自上而下，横批自左向右；逐字微抖动、洇墨
  const n = chars.length;
  const cell = (vertical ? h : w) / n;
  const size = Math.floor((vertical ? w : h) * 0.7);
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.font = `600 ${size}px "STKaiti", "Kaiti SC", "KaiTi", "Songti SC", serif`;
  for (let i = 0; i < n; i++) {
    const x = vertical ? w / 2 + (rand() - 0.5) * 4 : cell * (i + 0.5) + (rand() - 0.5) * 4;
    const y = vertical ? cell * (i + 0.5) + (rand() - 0.5) * 4 : h / 2 + (rand() - 0.5) * 3;
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate((rand() - 0.5) * 0.03);
    const s = 1 + (rand() - 0.5) * 0.05;
    ctx.scale(s, s);
    ctx.shadowColor = "rgba(30,10,6,.45)";
    ctx.shadowBlur = 3;
    ctx.fillStyle = `rgba(26,13,9,${0.76 + rand() * 0.12})`;
    ctx.fillText(chars[i], 0, 0);
    ctx.restore();
  }
  // 笔画被日晒褪出的缺口
  for (let i = 0; i < 150; i++) {
    ctx.fillStyle = `rgba(176,71,58,${0.25 + rand() * 0.4})`;
    ctx.fillRect(rand() * w, rand() * h, 1 + rand() * 2.5, 1 + rand() * 2.5);
  }
  // 纸纤维与脏点
  for (let i = 0; i < 900; i++) {
    ctx.fillStyle = rand() > 0.5 ? `rgba(40,16,12,${0.05 + rand() * 0.08})` : `rgba(240,220,200,${0.04 + rand() * 0.06})`;
    ctx.fillRect(rand() * w, rand() * h, 1 + rand() * 2, 1 + rand() * 2);
  }
  return c;
}

function fieldCanvas(size: number) {
  const c = canvas(size);
  const ctx = c.getContext("2d")!;
  const rand = mulberry32(19);
  ctx.fillStyle = "#ab9560";
  ctx.fillRect(0, 0, size, size);
  for (let i = 0; i < 70; i++) {
    ctx.fillStyle = shade("#ab9560", 0.78 + rand() * 0.4);
    ctx.globalAlpha = 0.3;
    ctx.fillRect(0, rand() * size, size, 2 + rand() * 8);
  }
  ctx.globalAlpha = 1;
  for (let i = 0; i < 2600; i++) {
    const x = rand() * size;
    const y = rand() * size;
    ctx.strokeStyle = rand() > 0.6 ? "rgba(110,120,70,.4)" : "rgba(90,70,40,.35)";
    ctx.lineWidth = 0.7;
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.lineTo(x + (rand() - 0.5) * 3, y - 2 - rand() * 4);
    ctx.stroke();
  }
  return c;
}

// 绿白格塑料桌布（据 11-28 实拍：八仙桌上铺的方格塑料布，垂下的四角）：
// 米白底上经纬绿条交织成格子（叠加处偏深），布面有塑料的斜反光、折痕与磨损脏点
function checkClothCanvas(size: number) {
  const c = canvas(size);
  const ctx = c.getContext("2d")!;
  const rand = mulberry32(311);
  const cells = 8;
  const cell = size / cells;
  ctx.fillStyle = "#e6e2d2";
  ctx.fillRect(0, 0, size, size);
  // 经纬绿条：单层中绿、交叉处更深；旧塑料布偏灰、发黄
  ctx.fillStyle = "rgba(86,128,82,.46)";
  for (let i = 0; i < cells; i += 2) {
    ctx.fillRect(i * cell, 0, cell, size);
    ctx.fillRect(0, i * cell, size, cell);
  }
  // 格线交界压深、方格中心提亮
  ctx.strokeStyle = "rgba(58,88,56,.16)";
  ctx.lineWidth = 1.5;
  for (let i = 0; i <= cells; i++) {
    ctx.beginPath();
    ctx.moveTo(i * cell, 0);
    ctx.lineTo(i * cell, size);
    ctx.moveTo(0, i * cell);
    ctx.lineTo(size, i * cell);
    ctx.stroke();
  }
  // 塑料布的编织细纹与斜反光
  for (let i = 0; i < 420; i++) {
    ctx.fillStyle = rand() > 0.5 ? "rgba(255,255,255,.05)" : "rgba(40,70,42,.04)";
    const x = rand() * size;
    const y = rand() * size;
    ctx.fillRect(x, y, 1 + rand() * 10, 1);
  }
  const sheen = ctx.createLinearGradient(0, 0, size, size);
  sheen.addColorStop(0, "rgba(255,255,250,0)");
  sheen.addColorStop(0.42, "rgba(255,255,250,.1)");
  sheen.addColorStop(0.52, "rgba(255,255,250,.02)");
  sheen.addColorStop(1, "rgba(255,255,250,0)");
  ctx.fillStyle = sheen;
  ctx.fillRect(0, 0, size, size);
  // 折痕：摊开叠放的软折，横竖都有一点
  for (let i = 0; i < 16; i++) {
    const x0 = rand() * size;
    const y0 = rand() * size;
    const len = size * (0.15 + rand() * 0.45);
    const ang = (rand() - 0.5) * 0.5 + (rand() > 0.5 ? 0 : Math.PI / 2);
    const dx = Math.cos(ang) * len;
    const dy = Math.sin(ang) * len;
    ctx.strokeStyle = rand() > 0.5 ? "rgba(70,90,66,.1)" : "rgba(255,253,244,.16)";
    ctx.lineWidth = 1 + rand() * 2.5;
    ctx.beginPath();
    ctx.moveTo(x0, y0);
    ctx.quadraticCurveTo(x0 + dx * 0.5 + (rand() - 0.5) * 18, y0 + dy * 0.5 + (rand() - 0.5) * 18, x0 + dx, y0 + dy);
    ctx.stroke();
  }
  // 油渍、灰印与使用磨白
  for (let i = 0; i < 34; i++) {
    ctx.fillStyle = rand() > 0.5 ? `rgba(112,100,72,${0.04 + rand() * 0.06})` : `rgba(255,252,238,${0.05 + rand() * 0.07})`;
    ctx.beginPath();
    ctx.ellipse(rand() * size, rand() * size, 4 + rand() * 26, 3 + rand() * 18, rand() * Math.PI, 0, Math.PI * 2);
    ctx.fill();
  }
  for (let i = 0; i < 640; i++) {
    ctx.fillStyle = rand() > 0.5 ? `rgba(66,56,38,${0.05 + rand() * 0.08})` : `rgba(250,248,236,${0.05 + rand() * 0.06})`;
    ctx.fillRect(rand() * size, rand() * size, 1 + rand() * 2, 1 + rand() * 2);
  }
  return c;
}

// 里间屋单人床的蓝白格床单（据 11-28 实拍）：白底泛灰、蓝条经纬交叠，
// 洗得发软、有磨白和淡污渍；同款布也用作盆架上搭的格子毛巾（靠 UV 加密）
function plaidBlueCanvas(size: number) {
  const c = canvas(size);
  const ctx = c.getContext("2d")!;
  const rand = mulberry32(163);
  ctx.fillStyle = "#e8e5da";
  ctx.fillRect(0, 0, size, size);
  // 织物经纬
  ctx.strokeStyle = "rgba(120,124,118,.045)";
  ctx.lineWidth = 1;
  for (let i = 0; i < size; i += 3) {
    ctx.beginPath();
    ctx.moveTo(i, 0);
    ctx.lineTo(i, size);
    ctx.moveTo(0, i);
    ctx.lineTo(size, i);
    ctx.stroke();
  }
  // 格：宽蓝条经纬交叠（交处自然更深），条心压一道细白线
  const period = 128;
  ctx.fillStyle = "rgba(62,96,158,.5)";
  for (let i = 0; i < size / period; i++) {
    const p = i * period + period / 2;
    ctx.fillRect(p - 27, 0, 54, size);
    ctx.fillRect(0, p - 27, size, 54);
  }
  ctx.fillStyle = "rgba(40,64,120,.3)";
  for (let i = 0; i < size / period; i++) {
    const p = i * period + period / 2;
    ctx.fillRect(p - 31, 0, 6, size);
    ctx.fillRect(0, p - 31, size, 6);
  }
  ctx.fillStyle = "rgba(240,238,230,.42)";
  for (let i = 0; i < size / period; i++) {
    const p = i * period + period / 2;
    ctx.fillRect(p - 2, 0, 4, size);
    ctx.fillRect(0, p - 2, size, 4);
  }
  // 洗旧的退色与褶印
  for (let i = 0; i < 18; i++) {
    ctx.fillStyle = rand() > 0.5 ? `rgba(244,241,232,${0.06 + rand() * 0.08})` : `rgba(108,102,88,${0.03 + rand() * 0.04})`;
    ctx.beginPath();
    ctx.ellipse(rand() * size, rand() * size, 18 + rand() * 52, 8 + rand() * 24, rand() * Math.PI, 0, Math.PI * 2);
    ctx.fill();
  }
  for (let i = 0; i < 9; i++) {
    const y = rand() * size;
    ctx.strokeStyle = rand() > 0.5 ? "rgba(255,254,248,.14)" : "rgba(90,88,78,.08)";
    ctx.lineWidth = 1 + rand() * 2;
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.bezierCurveTo(size * 0.3, y + (rand() - 0.5) * 20, size * 0.7, y + (rand() - 0.5) * 20, size, y + (rand() - 0.5) * 8);
    ctx.stroke();
  }
  speckle(ctx, size, 520, 0.03);
  return c;
}

// 里间屋北墙的浅蓝印花布（据实拍：旧床单钉在墙上当墙围，蓝底白团花、
// 竖拼缝、上下发黄）：只做褪色的团花与斜枝，不追求具体花样
function blueClothCanvas(size: number) {
  const c = canvas(size);
  const ctx = c.getContext("2d")!;
  const rand = mulberry32(173);
  const g = ctx.createLinearGradient(0, 0, size, size * 0.7);
  g.addColorStop(0, "#c6d6dd");
  g.addColorStop(0.5, "#bccdd5");
  g.addColorStop(1, "#b2c4cd");
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, size, size);
  // 布面经纬与横向搭痕
  ctx.strokeStyle = "rgba(120,140,148,.05)";
  ctx.lineWidth = 1;
  for (let i = 0; i < size; i += 4) {
    ctx.beginPath();
    ctx.moveTo(0, i);
    ctx.lineTo(size, i);
    ctx.stroke();
  }
  // 白团花：一圈花瓣 + 花心
  const medallion = (x: number, y: number, s: number) => {
    ctx.save();
    ctx.translate(x, y);
    ctx.fillStyle = "rgba(246,246,240,.5)";
    for (let k = 0; k < 8; k++) {
      const a = (k / 8) * Math.PI * 2 + rand() * 0.15;
      ctx.beginPath();
      ctx.ellipse(Math.cos(a) * s * 0.62, Math.sin(a) * s * 0.62, s * 0.34, s * 0.2, a, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.fillStyle = "rgba(250,250,244,.66)";
    ctx.beginPath();
    ctx.arc(0, 0, s * 0.26, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = "rgba(116,146,132,.3)";
    ctx.lineWidth = 1.4;
    for (let k = 0; k < 4; k++) {
      const a = rand() * Math.PI * 2;
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.quadraticCurveTo(Math.cos(a) * s * 0.8, Math.sin(a) * s * 0.8, Math.cos(a + 0.5) * s * 1.15, Math.sin(a + 0.5) * s * 1.15);
      ctx.stroke();
      ctx.fillStyle = "rgba(206,152,150,.34)";
      ctx.beginPath();
      ctx.ellipse(Math.cos(a + 0.5) * s * 1.15, Math.sin(a + 0.5) * s * 1.15, s * 0.1, s * 0.07, a, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  };
  for (let i = 0; i < 7; i++) medallion(size * (0.12 + (i % 4) * 0.26) + rand() * 24, size * (0.2 + Math.floor(i / 4) * 0.46) + rand() * 16, 30 + rand() * 12);
  // 竖拼缝
  for (const sx of [size * 0.34, size * 0.68]) {
    ctx.strokeStyle = "rgba(238,242,240,.35)";
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(sx, 0);
    ctx.lineTo(sx, size);
    ctx.stroke();
    ctx.strokeStyle = "rgba(92,110,120,.14)";
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(sx + 2, 0);
    ctx.lineTo(sx + 2, size);
    ctx.stroke();
  }
  // 上下沿发黄、旧痕
  const edge = ctx.createLinearGradient(0, 0, 0, size);
  edge.addColorStop(0, "rgba(196,180,138,.22)");
  edge.addColorStop(0.16, "rgba(196,180,138,0)");
  edge.addColorStop(0.86, "rgba(186,172,132,0)");
  edge.addColorStop(1, "rgba(186,172,132,.2)");
  ctx.fillStyle = edge;
  ctx.fillRect(0, 0, size, size);
  for (let i = 0; i < 14; i++) {
    ctx.fillStyle = rand() > 0.5 ? "rgba(240,240,232,.08)" : "rgba(94,102,100,.05)";
    ctx.beginPath();
    ctx.ellipse(rand() * size, rand() * size, 16 + rand() * 40, 8 + rand() * 20, rand() * Math.PI, 0, Math.PI * 2);
    ctx.fill();
  }
  speckle(ctx, size, 620, 0.025);
  return c;
}

// 东堂屋沙发的棕叶印花靠枕布（据 11-28 实拍「东堂屋的沙发效果」）：
// 米白旧布底，斜向枝上长棕叶，叶身描中脉；洗得发软、边角泛黄
function sofaLeafCanvas(size: number) {
  const c = canvas(size);
  const ctx = c.getContext("2d")!;
  const rand = mulberry32(191);
  const g = ctx.createLinearGradient(0, 0, size, size);
  g.addColorStop(0, "#e5ddca");
  g.addColorStop(0.55, "#ddd4c0");
  g.addColorStop(1, "#d5cbb6");
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, size, size);
  // 经纬织纹
  ctx.lineWidth = 1;
  for (let i = 0; i < size; i += 4) {
    ctx.strokeStyle = "rgba(255,252,242,.04)";
    ctx.beginPath();
    ctx.moveTo(i, 0);
    ctx.lineTo(i, size);
    ctx.stroke();
  }
  for (let i = 0; i < size; i += 3) {
    ctx.strokeStyle = "rgba(122,108,88,.045)";
    ctx.beginPath();
    ctx.moveTo(0, i);
    ctx.lineTo(size, i);
    ctx.stroke();
  }
  const leaf = (x: number, y: number, len: number, ang: number, fill: string) => {
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(ang);
    ctx.fillStyle = fill;
    ctx.beginPath();
    ctx.ellipse(len * 0.5, 0, len * 0.5, len * 0.18, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = "rgba(88,64,46,.5)";
    ctx.lineWidth = Math.max(1, len * 0.022);
    ctx.beginPath();
    ctx.moveTo(len * 0.02, 0);
    ctx.lineTo(len * 0.96, 0);
    ctx.stroke();
    for (let k = 1; k <= 3; k++) {
      const px = len * (0.16 + k * 0.21);
      ctx.beginPath();
      ctx.moveTo(px, 0);
      ctx.quadraticCurveTo(px + len * 0.08, -len * 0.06, px + len * 0.14, -len * 0.12);
      ctx.moveTo(px, 0);
      ctx.quadraticCurveTo(px + len * 0.08, len * 0.06, px + len * 0.14, len * 0.12);
      ctx.stroke();
    }
    ctx.restore();
  };
  const sprig = (x0: number, y0: number, s: number, ang: number) => {
    ctx.save();
    ctx.translate(x0, y0);
    ctx.rotate(ang);
    ctx.strokeStyle = "rgba(96,70,50,.55)";
    ctx.lineWidth = Math.max(1.1, s * 0.011);
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.quadraticCurveTo(s * 0.3, -s * 0.14, s * 0.66, -s * 0.04);
    ctx.stroke();
    for (let i = 0; i < 4; i++) {
      const p = 0.08 + (i / 3) * 0.5;
      const bx = s * p;
      const by = -s * 0.07 * Math.sin(p * Math.PI);
      const side = i % 2 ? 1 : -1;
      leaf(
        bx,
        by,
        s * (0.24 + rand() * 0.05),
        side * (0.72 + rand() * 0.22) + (rand() - 0.5) * 0.12,
        rand() > 0.5 ? "rgba(138,104,74,.78)" : "rgba(110,80,56,.72)"
      );
    }
    ctx.restore();
  };
  const cell = size / 2;
  for (let gy = 0; gy < 3; gy++) {
    for (let gx = 0; gx < 2; gx++) {
      sprig(gx * cell + cell * 0.14, gy * cell + cell * 0.64, cell * 1.02, -0.4 + (rand() - 0.5) * 0.14);
    }
  }
  // 洗旧褪色、磨白与边角泛黄
  for (let i = 0; i < 16; i++) {
    ctx.fillStyle = rand() > 0.5 ? "rgba(246,242,230,.07)" : "rgba(126,110,88,.04)";
    ctx.beginPath();
    ctx.ellipse(rand() * size, rand() * size, 18 + rand() * 46, 10 + rand() * 26, rand() * Math.PI, 0, Math.PI * 2);
    ctx.fill();
  }
  const edge = ctx.createLinearGradient(0, 0, 0, size);
  edge.addColorStop(0, "rgba(196,180,138,.14)");
  edge.addColorStop(0.14, "rgba(196,180,138,0)");
  edge.addColorStop(0.86, "rgba(186,172,132,0)");
  edge.addColorStop(1, "rgba(186,172,132,.12)");
  ctx.fillStyle = edge;
  ctx.fillRect(0, 0, size, size);
  speckle(ctx, size, 480, 0.025);
  return c;
}

// 东堂屋沙发的细条纹靠枕布（据实拍）：米白底、棕褐与奶白竖条宽窄相间，旧布泛黄
function sofaStripeCanvas(size: number) {
  const c = canvas(size);
  const ctx = c.getContext("2d")!;
  const rand = mulberry32(197);
  const g = ctx.createLinearGradient(0, 0, 0, size);
  g.addColorStop(0, "#e7dfcc");
  g.addColorStop(0.5, "#e0d7c2");
  g.addColorStop(1, "#d9cfb9");
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, size, size);
  const bands = [
    { at: 0.05, w: 0.05, c: "rgba(120,94,68,.82)" },
    { at: 0.125, w: 0.016, c: "rgba(150,126,98,.7)" },
    { at: 0.24, w: 0.085, c: "rgba(246,241,228,.78)" },
    { at: 0.365, w: 0.03, c: "rgba(132,104,76,.8)" },
    { at: 0.48, w: 0.055, c: "rgba(168,138,104,.68)" },
    { at: 0.6, w: 0.018, c: "rgba(246,241,228,.72)" },
    { at: 0.725, w: 0.07, c: "rgba(118,92,66,.8)" },
    { at: 0.85, w: 0.028, c: "rgba(194,170,138,.72)" },
    { at: 0.955, w: 0.05, c: "rgba(246,241,228,.58)" },
  ];
  for (const b of bands) {
    ctx.fillStyle = b.c;
    ctx.fillRect((b.at - b.w / 2) * size, 0, b.w * size, size);
  }
  // 条纹边缘的走线小点与洗旧
  for (let i = 0; i < 26; i++) {
    ctx.strokeStyle = `rgba(120,100,78,${0.05 + rand() * 0.05})`;
    ctx.lineWidth = 1;
    const x = rand() * size;
    ctx.beginPath();
    ctx.moveTo(x, 0);
    ctx.lineTo(x + (rand() - 0.5) * 4, size);
    ctx.stroke();
  }
  for (let i = 0; i < 12; i++) {
    ctx.fillStyle = rand() > 0.5 ? "rgba(250,246,234,.06)" : "rgba(130,112,86,.04)";
    ctx.beginPath();
    ctx.ellipse(rand() * size, rand() * size, 14 + rand() * 40, 8 + rand() * 22, rand() * Math.PI, 0, Math.PI * 2);
    ctx.fill();
  }
  speckle(ctx, size, 380, 0.025);
  return c;
}

// 东堂屋北墙的“娃娃壁画”（据 11-28 实拍）：白卡纸边的粉红海报，
// 上方 BABY 字样、两个戴蓝帽的娃娃，纸面日晒褪色、四角有胶带印
function babyPosterCanvas(size: number) {
  const c = canvas(size);
  const ctx = c.getContext("2d")!;
  const rand = mulberry32(211);
  // 白卡纸边
  ctx.fillStyle = "#efe9dd";
  ctx.fillRect(0, 0, size, size);
  const m = size * 0.035;
  const w = size - m * 2;
  const bg = ctx.createLinearGradient(0, m, 0, size - m);
  bg.addColorStop(0, "#c23a5c");
  bg.addColorStop(0.55, "#d84a6c");
  bg.addColorStop(1, "#e8a2b2");
  ctx.fillStyle = bg;
  ctx.fillRect(m, m, w, w);
  // 背景的小爱心与波点
  for (let i = 0; i < 22; i++) {
    ctx.fillStyle = `rgba(250,232,238,${0.12 + rand() * 0.16})`;
    ctx.beginPath();
    ctx.arc(m + rand() * w, m + rand() * w * 0.6, 2 + rand() * 5, 0, Math.PI * 2);
    ctx.fill();
  }
  // BABY 字样
  ctx.fillStyle = "rgba(252,252,250,.94)";
  ctx.font = `bold ${Math.floor(size * 0.088)}px Georgia, "Times New Roman", serif`;
  ctx.textAlign = "left";
  ctx.textBaseline = "top";
  ctx.fillText("BABY", m + w * 0.055, m + w * 0.04);
  ctx.strokeStyle = "rgba(92,124,176,.55)";
  ctx.lineWidth = Math.max(1.5, size * 0.004);
  ctx.strokeText("BABY", m + w * 0.055, m + w * 0.04);
  // 两只娃娃：蓝帽、粉脸、蓝衣
  const baby = (x: number, y: number, s: number, tilt: number) => {
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(tilt);
    // 蓝帽
    ctx.fillStyle = "#4c6da8";
    ctx.beginPath();
    ctx.arc(0, 0, s * 0.54, Math.PI, Math.PI * 2);
    ctx.fill();
    ctx.fillRect(-s * 0.54, -s * 0.03, s * 1.08, s * 0.14);
    ctx.fillStyle = "rgba(240,244,252,.8)";
    ctx.fillRect(-s * 0.55, s * 0.08, s * 1.1, s * 0.07);
    // 脸
    ctx.fillStyle = "#efc3a6";
    ctx.beginPath();
    ctx.arc(0, s * 0.3, s * 0.42, 0, Math.PI * 2);
    ctx.fill();
    // 眼、嘴、腮红
    ctx.fillStyle = "rgba(70,52,46,.85)";
    for (const sxs of [-1, 1]) {
      ctx.beginPath();
      ctx.arc(sxs * s * 0.15, s * 0.27, s * 0.035, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.strokeStyle = "rgba(150,80,80,.8)";
    ctx.lineWidth = Math.max(1.2, s * 0.03);
    ctx.beginPath();
    ctx.arc(0, s * 0.36, s * 0.12, 0.25, Math.PI - 0.25);
    ctx.stroke();
    ctx.fillStyle = "rgba(226,128,136,.4)";
    for (const sxs of [-1, 1]) {
      ctx.beginPath();
      ctx.ellipse(sxs * s * 0.26, s * 0.4, s * 0.08, s * 0.05, 0, 0, Math.PI * 2);
      ctx.fill();
    }
    // 蓝色小衣
    ctx.fillStyle = "#6b8cc4";
    ctx.beginPath();
    ctx.ellipse(0, s * 1.08, s * 0.64, s * 0.4, 0, Math.PI, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = "rgba(240,244,252,.6)";
    ctx.beginPath();
    ctx.arc(0, s * 1.12, s * 0.1, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  };
  baby(size * 0.34, size * 0.55, size * 0.13, -0.06);
  baby(size * 0.68, size * 0.55, size * 0.13, 0.05);
  // 日晒褪色、折痕
  for (let i = 0; i < 14; i++) {
    ctx.fillStyle = rand() > 0.5 ? `rgba(255,238,230,${0.04 + rand() * 0.05})` : `rgba(140,60,66,${0.03 + rand() * 0.04})`;
    ctx.beginPath();
    ctx.ellipse(m + rand() * w, m + rand() * w, 10 + rand() * 34, 6 + rand() * 18, rand() * Math.PI, 0, Math.PI * 2);
    ctx.fill();
  }
  for (let i = 0; i < 4; i++) {
    const x = m + rand() * w;
    ctx.strokeStyle = rand() > 0.5 ? "rgba(255,250,244,.12)" : "rgba(90,40,44,.1)";
    ctx.lineWidth = 1 + rand() * 1.5;
    ctx.beginPath();
    ctx.moveTo(x, m);
    ctx.lineTo(x + (rand() - 0.5) * 10, size - m);
    ctx.stroke();
  }
  // 四角胶带印
  const tape = (x: number, y: number, a: number) => {
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(a);
    ctx.fillStyle = "rgba(232,220,180,.55)";
    ctx.fillRect(-size * 0.05, -size * 0.014, size * 0.1, size * 0.028);
    ctx.restore();
  };
  tape(m + 6, m + 4, -0.7);
  tape(size - m - 6, m + 4, 0.7);
  tape(m + 6, size - m - 4, 0.7);
  tape(size - m - 6, size - m - 4, -0.7);
  speckle(ctx, size, 300, 0.02);
  return c;
}

// 东屋厨房砖地面（据 11-28 实拍）：旧红砖顺铺、灰土缝，砖面磨得发灰，
// 油污水渍、掉角碎砖；2 m 见方贴图，8 列 × 16 行（砖 0.25 × 0.125）
function wingBrickFloorCanvas(size: number) {
  const c = canvas(size);
  const ctx = c.getContext("2d")!;
  const rand = mulberry32(503);
  ctx.fillStyle = "#786a50";
  ctx.fillRect(0, 0, size, size);
  const cols = 8;
  const rows = 16;
  const bw = size / cols;
  const bh = size / rows;
  const tones = ["#b0935f", "#a2854f", "#bb9e6b", "#947a4c", "#a98c5a", "#9c7f4e", "#8a7147"];
  for (let row = 0; row < rows; row++) {
    const offset = row % 2 ? -bw / 2 : 0;
    for (let col = -1; col <= cols; col++) {
      const x = col * bw + offset;
      const y = row * bh;
      const base = tones[Math.floor(rand() * tones.length)];
      const inset = 1.6 + rand() * 1.6;
      ctx.fillStyle = shade(base, 0.92 + rand() * 0.16);
      ctx.fillRect(x + inset, y + inset, bw - inset * 2, bh - inset * 2);
      // 踩磨出来的一侧浅色
      ctx.fillStyle = `rgba(238,228,200,${0.03 + rand() * 0.05})`;
      ctx.fillRect(x + inset, y + inset, bw - inset * 2, bh * 0.34);
      ctx.fillStyle = "rgba(38,26,18,.14)";
      ctx.fillRect(x + inset, y + bh - inset * 2, bw - inset * 2, inset);
      // 掉角
      if (rand() > 0.8) {
        ctx.fillStyle = "#786a50";
        ctx.beginPath();
        ctx.moveTo(x + bw - inset * 2, y + bh - inset * 2);
        ctx.lineTo(x + bw - inset * 2 - bw * 0.16, y + bh - inset * 2);
        ctx.lineTo(x + bw - inset * 2, y + bh - inset * 2 - bh * 0.3);
        ctx.closePath();
        ctx.fill();
      }
      // 局部烟黑 / 油渍
      if (rand() > 0.86) {
        ctx.fillStyle = `rgba(48,34,24,${0.08 + rand() * 0.1})`;
        ctx.fillRect(x + inset + rand() * bw * 0.4, y + inset + rand() * bh * 0.3, bw * 0.3, bh * 0.5);
      }
    }
  }
  // 大块油污 / 水渍
  for (let i = 0; i < 10; i++) {
    const x = rand() * size;
    const y = rand() * size;
    const r = 20 + rand() * 70;
    const g = ctx.createRadialGradient(x, y, 0, x, y, r);
    const dark = rand() > 0.35;
    g.addColorStop(0, dark ? `rgba(46,34,24,${0.06 + rand() * 0.09})` : `rgba(226,218,200,${0.05 + rand() * 0.07})`);
    g.addColorStop(1, "rgba(0,0,0,0)");
    ctx.fillStyle = g;
    ctx.fillRect(x - r, y - r, r * 2, r * 2);
  }
  // 扫帚扫过的浅痕
  for (let i = 0; i < 16; i++) {
    const x = rand() * size;
    const y = rand() * size;
    const len = 30 + rand() * 100;
    ctx.strokeStyle = `rgba(226,218,202,${0.04 + rand() * 0.05})`;
    ctx.lineWidth = 1 + rand() * 2;
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.quadraticCurveTo(x + len * 0.5, y + (rand() - 0.5) * 12, x + len, y);
    ctx.stroke();
  }
  // 整体蒙灰
  ctx.globalCompositeOperation = "multiply";
  ctx.fillStyle = "rgb(218,204,174)";
  ctx.fillRect(0, 0, size, size);
  ctx.globalCompositeOperation = "source-over";
  speckle(ctx, size, 2600, 0.05);
  return c;
}

// 灶头水泥抹面（据 11-28 实拍）：灰白水泥抹得平但不匀，烟熏发黄发黑、抹痕与裂纹
function stoveCementCanvas(size: number) {
  const c = canvas(size);
  const ctx = c.getContext("2d")!;
  const rand = mulberry32(617);
  ctx.fillStyle = "#867f72";
  ctx.fillRect(0, 0, size, size);
  for (let i = 0; i < 40; i++) {
    const x = rand() * size;
    const y = rand() * size;
    const r = 16 + rand() * 80;
    const g = ctx.createRadialGradient(x, y, 0, x, y, r);
    const light = rand() > 0.5;
    g.addColorStop(0, light ? `rgba(204,198,184,${0.12 + rand() * 0.16})` : `rgba(84,78,66,${0.16 + rand() * 0.2})`);
    g.addColorStop(1, "rgba(0,0,0,0)");
    ctx.fillStyle = g;
    ctx.fillRect(x - r, y - r, r * 2, r * 2);
  }
  for (let i = 0; i < 12; i++) {
    const x = rand() * size;
    const y = rand() * size;
    const r = 30 + rand() * 90;
    const g = ctx.createRadialGradient(x, y, 0, x, y, r);
    g.addColorStop(0, `rgba(62,50,36,${0.12 + rand() * 0.16})`);
    g.addColorStop(1, "rgba(72,58,40,0)");
    ctx.fillStyle = g;
    ctx.fillRect(x - r, y - r, r * 2, r * 2);
  }
  // 抹子痕
  for (let i = 0; i < 10; i++) {
    const y = rand() * size;
    ctx.strokeStyle = `rgba(232,226,212,${0.06 + rand() * 0.08})`;
    ctx.lineWidth = 1 + rand() * 2;
    ctx.beginPath();
    ctx.moveTo(rand() * size * 0.4, y);
    ctx.bezierCurveTo(size * 0.35, y - 8 + rand() * 16, size * 0.65, y - 8 + rand() * 16, size * (0.7 + rand() * 0.3), y);
    ctx.stroke();
  }
  // 细裂纹
  for (let i = 0; i < 6; i++) {
    let x = rand() * size;
    let y = rand() * size;
    ctx.strokeStyle = `rgba(54,45,34,${0.26 + rand() * 0.18})`;
    ctx.lineWidth = 0.8 + rand() * 0.8;
    ctx.beginPath();
    ctx.moveTo(x, y);
    for (let s = 0; s < 5; s++) {
      x += (rand() - 0.5) * 40;
      y += 10 + rand() * 22;
      ctx.lineTo(x, y);
    }
    ctx.stroke();
  }
  speckle(ctx, size, 1600, 0.045);
  return c;
}

// 灶后墙面的烟熏：中心浓、边缘散开、往上收细的烟柱；透明贴片
function sootCanvas(size: number) {
  const c = canvas(size);
  const ctx = c.getContext("2d")!;
  const rand = mulberry32(733);
  ctx.clearRect(0, 0, size, size);
  for (let i = 0; i < 14; i++) {
    const x = size * (0.25 + rand() * 0.5);
    const y = size * (0.3 + rand() * 0.4);
    const r = size * (0.12 + rand() * 0.22);
    const g = ctx.createRadialGradient(x, y, 0, x, y, r);
    g.addColorStop(0, `rgba(38,30,24,${0.16 + rand() * 0.14})`);
    g.addColorStop(1, "rgba(38,30,24,0)");
    ctx.fillStyle = g;
    ctx.fillRect(x - r, y - r, r * 2, r * 2);
  }
  for (let i = 0; i < 5; i++) {
    const x = size * (0.35 + rand() * 0.3);
    const g = ctx.createLinearGradient(0, 0, 0, size);
    g.addColorStop(0, "rgba(40,32,26,0)");
    g.addColorStop(0.5, `rgba(40,32,26,${0.06 + rand() * 0.06})`);
    g.addColorStop(1, "rgba(40,32,26,0)");
    ctx.fillStyle = g;
    ctx.fillRect(x, 0, size * 0.03, size);
  }
  return c;
}

// 里间屋水缸角旧炉子留下的浓烟灰（11-28 批注「水缸处的墙面之前是放炉子的，墙面更黑」）：
// 下重上轻的烟柱、左右羽化；比灶后烟熏贴片更黑更整
function sootHeavyCanvas(size: number) {
  const c = canvas(size);
  const ctx = c.getContext("2d")!;
  ctx.clearRect(0, 0, size, size);
  const rand = mulberry32(1492);
  const plume = (x: number, y: number, r: number, a: number) => {
    const g = ctx.createRadialGradient(x, y, 0, x, y, r);
    g.addColorStop(0, `rgba(20,16,13,${a})`);
    g.addColorStop(0.55, `rgba(24,19,15,${a * 0.55})`);
    g.addColorStop(1, "rgba(24,19,15,0)");
    ctx.fillStyle = g;
    ctx.fillRect(x - r, y - r, r * 2, r * 2);
  };
  // 炉子位置的积灰：底部一团浓黑，向上收成歪斜的烟柱
  plume(size * 0.52, size * 0.9, size * 0.42, 0.7);
  plume(size * 0.5, size * 0.78, size * 0.34, 0.55);
  let px = size * 0.5;
  for (let i = 0; i < 9; i++) {
    const t = i / 8;
    const y = size * (0.74 - t * 0.52);
    px += (rand() - 0.5) * size * 0.06;
    plume(px, y, size * (0.2 - t * 0.12), 0.42 - t * 0.32);
  }
  // 斑驳烟渍
  for (let i = 0; i < 60; i++) {
    const x = size * (0.2 + rand() * 0.6);
    const y = size * (0.45 + rand() * 0.55);
    ctx.fillStyle = `rgba(18,14,11,${0.03 + rand() * 0.08})`;
    ctx.beginPath();
    ctx.ellipse(x, y, size * (0.01 + rand() * 0.05), size * (0.008 + rand() * 0.03), rand() * 3, 0, Math.PI * 2);
    ctx.fill();
  }
  // 细密烟点，免得太像一块平滑阴影
  for (let i = 0; i < 1200; i++) {
    const x = rand() * size;
    const y = size * (0.35 + rand() * 0.65);
    ctx.fillStyle = `rgba(12,9,7,${0.02 + rand() * 0.05})`;
    ctx.fillRect(x, y, 1 + rand() * 2, 1 + rand() * 2);
  }
  // 左右与上缘羽化，避免露出贴片方边
  const mx = ctx.createLinearGradient(0, 0, size, 0);
  mx.addColorStop(0, "rgba(0,0,0,1)");
  mx.addColorStop(0.22, "rgba(0,0,0,0)");
  mx.addColorStop(0.78, "rgba(0,0,0,0)");
  mx.addColorStop(1, "rgba(0,0,0,1)");
  const my = ctx.createLinearGradient(0, 0, 0, size);
  my.addColorStop(0, "rgba(0,0,0,0.85)");
  my.addColorStop(0.35, "rgba(0,0,0,0)");
  ctx.globalCompositeOperation = "destination-out";
  ctx.fillStyle = mx;
  ctx.fillRect(0, 0, size, size);
  ctx.fillStyle = my;
  ctx.fillRect(0, 0, size, size);
  ctx.globalCompositeOperation = "source-over";
  return c;
}

// 大黄狗的短毛：土黄底 + 深浅毛丝，脊背一带略深
function dogFurCanvas(size: number) {
  const c = canvas(size);
  const ctx = c.getContext("2d")!;
  const rand = mulberry32(911);
  const g = ctx.createLinearGradient(0, 0, 0, size);
  g.addColorStop(0, "#a97a45");
  g.addColorStop(0.45, "#bd8c52");
  g.addColorStop(1, "#a8773f");
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, size, size);
  for (let i = 0; i < 2600; i++) {
    const x = rand() * size;
    const y = rand() * size;
    const len = size * (0.01 + rand() * 0.03);
    const light = rand() < 0.42;
    ctx.strokeStyle = light
      ? `rgba(226,190,132,${0.1 + rand() * 0.22})`
      : `rgba(112,76,40,${0.08 + rand() * 0.22})`;
    ctx.lineWidth = size * 0.0016;
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.lineTo(x + (rand() - 0.5) * size * 0.006, y + len);
    ctx.stroke();
  }
  for (let i = 0; i < 9; i++) {
    const x = rand() * size;
    const y = rand() * size;
    const r = size * (0.03 + rand() * 0.06);
    const rg = ctx.createRadialGradient(x, y, 0, x, y, r);
    rg.addColorStop(0, `rgba(96,62,32,${0.1 + rand() * 0.12})`);
    rg.addColorStop(1, "rgba(96,62,32,0)");
    ctx.fillStyle = rg;
    ctx.fillRect(x - r, y - r, r * 2, r * 2);
  }
  speckle(ctx, size, 500, 0.05);
  return c;
}

// 红色渔网（南屋棚下堆的旧网）：透明底上斜交网绳，夹几股褪色蓝绿线
// 旧渔网：褪成灰白的尼龙网（11-28 批注「红色太扎眼，改成灰色」）。
// 颜色画布做成不透明底，镂空交给单独的 alphaMap，避免透明底在某些显卡上被当成白色/黑色实体。
function fishnetCanvas(size: number, mode: "color" | "alpha" = "color") {
  const c = canvas(size);
  const ctx = c.getContext("2d")!;
  const rand = mulberry32(377);
  const alpha = mode === "alpha";
  ctx.fillStyle = alpha ? "#000" : "#6b675e";
  ctx.fillRect(0, 0, size, size);
  const step = size / 16;
  const colors = ["#9a9486", "#8a8476", "#aaa496", "#7c776c"];
  for (let k = -16; k < 32; k++) {
    for (const dir of [1, -1]) {
      const faded = rand() < 0.06;
      const idx = Math.floor(rand() * colors.length);
      ctx.strokeStyle = alpha ? "#ffffff" : faded ? "#6e6a60" : colors[idx];
      ctx.lineWidth = size * (0.007 + rand() * 0.004);
      ctx.beginPath();
      if (dir === 1) {
        ctx.moveTo(k * step, 0);
        ctx.lineTo(k * step + size, size);
      } else {
        ctx.moveTo(k * step, 0);
        ctx.lineTo(k * step - size, size);
      }
      ctx.stroke();
    }
  }
  // 网结
  for (let y = 0; y < 16; y++) {
    for (let x = 0; x < 16; x++) {
      const px = x * step + (y % 2) * step * 0.5;
      const py = y * step * 0.5;
      const shade = 0.5 + rand() * 0.4;
      ctx.fillStyle = alpha ? "#ffffff" : `rgba(84,79,70,${shade})`;
      ctx.beginPath();
      ctx.arc(px, py, size * 0.009, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  return c;
}

// 干草 / 秸秆：淡黄底上密集细草秆
function strawCanvas(size: number) {
  const c = canvas(size);
  const ctx = c.getContext("2d")!;
  const rand = mulberry32(624);
  ctx.fillStyle = "#c3aa67";
  ctx.fillRect(0, 0, size, size);
  const tones = ["#d6c083", "#b59a58", "#e0cc93", "#a88c4d", "#cdb26c"];
  for (let i = 0; i < 900; i++) {
    const x = rand() * size;
    const y = rand() * size;
    const len = size * (0.05 + rand() * 0.3);
    const ang = Math.PI / 2 + (rand() - 0.5) * 0.5;
    ctx.strokeStyle = tones[Math.floor(rand() * tones.length)];
    ctx.lineWidth = size * (0.0015 + rand() * 0.002);
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.lineTo(x + Math.cos(ang) * len, y + Math.sin(ang) * len);
    ctx.stroke();
  }
  speckle(ctx, size, 260, 0.05);
  return c;
}

function makeTexture(key: MatKey): THREE.Texture {
  let c: HTMLCanvasElement;
  switch (key) {
    case "brickRed":
      // 底色提亮去艳：实拍砖墙是发灰的浅土红、灰缝发白（据 11-27 批注「墙面材质颜色太重」）
      // 砖层高：实拍 36 行砖 ≈ 2.15 m（正是加高 30cm 前的砖墙高）→ 一皮约 0.06 m；
      // 窗下石基到窗台 0.3 m 也正好 5 皮。贴图 2 m 见方取 8 列（砖长 0.25）33 行（皮高 0.0606）
      // （据 11-27 实拍批注「这是 36 行砖」「这里有 5 层砖」）
      c = bricks(512, "#b39082", "#bfb6a6", 8, 33, 11);
      break;
    case "rubble":
      c = rubbleCanvas(1024);
      break;
    case "soldier":
      c = soldierCanvas();
      break;
    case "pathBrick":
      c = bricks(512, "#9a5c46", "#a99f8e", 5, 11, 37);
      break;
    case "wingBrickFloor":
      c = wingBrickFloorCanvas(512);
      break;
    case "stoveCement":
      c = stoveCementCanvas(512);
      break;
    case "soot":
      c = sootCanvas(256);
      break;
    case "sootHeavy":
      c = sootHeavyCanvas(512);
      break;
    case "roofTile":
      c = roofCanvas(512);
      break;
    case "woodDoor":
      c = woodCanvas(512, "#3f6449", 5, true, true);
      break;
    case "woodWindow":
      c = woodCanvas(512, "#4b7a55", 8, false, true);
      break;
    case "woodFurniture":
      // 老榆木/红松家具：暗赭褐底、深色木纹，不做新漆的亮
      c = woodCanvas(512, "#7a5236", 41, true);
      break;
    case "woodTable":
      c = woodTableCanvas(512);
      break;
    case "woodPolish":
      // 老椅子清漆木框：比柜子浅一档的蜜色
      c = woodCanvas(512, "#96653a", 44, false);
      break;
    case "floorTile":
      c = floorTileCanvas(1024);
      break;
    case "floralVinyl":
      c = floralVinylCanvas(512);
      break;
    case "fanPlastic":
      c = fanPlasticCanvas(256);
      break;
    case "whiteLacquer":
      c = whiteLacquerCanvas(512);
      break;
    case "pinkPanel":
      c = pinkPanelCanvas(512);
      break;
    case "bedPrint":
      c = bedPrintCanvas(512);
      break;
    case "redMat":
      c = redMatCanvas(512);
      break;
    case "redDotQuilt":
      c = redDotQuiltCanvas(512);
      break;
    case "photoSea":
      c = weddingPhotoCanvas(512, true);
      break;
    case "photoFlower":
      c = weddingPhotoCanvas(512, false);
      break;
    case "babyPoster":
      c = babyPosterCanvas(512);
      break;
    case "pineWood":
      c = pineWoodCanvas(512);
      break;
    case "greenFloral":
      c = greenFloralCanvas(512);
      break;
    case "mirrorGlass":
      c = mirrorCanvas(512);
      break;
    case "pinkQuilt":
      c = pinkQuiltCanvas(512);
      break;
    case "pinkSkirt":
      c = pinkSkirtCanvas(256);
      break;
    case "pillowStripeA":
      c = pillowStripeCanvas(256, true);
      break;
    case "pillowStripeB":
      c = pillowStripeCanvas(256, false);
      break;
    case "crtPlastic":
      c = crtPlasticCanvas(512);
      break;
    case "crtScreen":
      c = crtScreenCanvas(256);
      break;
    case "steelGreen":
      c = woodCanvas(256, "#3a6a54", 9, true, true);
      break;
    case "rustIron":
      c = rustCanvas(512);
      break;
    case "plaster":
      c = plasterCanvas(512);
      break;
    case "plasterAged":
      c = plasterAgedCanvas(512);
      break;
    case "concrete":
      c = concreteCanvas(512);
      break;
    case "yardCement":
      c = cementCanvas(512);
      break;
    case "yardGround":
      c = groundCanvas(512, "#b3a184", 13);
      break;
    case "field":
      c = fieldCanvas(512);
      break;
    case "stone":
      c = stoneCanvas(512);
      break;
    case "bark":
      c = barkCanvas(512);
      break;
    case "tablecloth":
      c = checkClothCanvas(256);
      break;
    case "cabinetTop":
      c = cabinetTopCanvas(512);
      break;
    case "coffeeCloth":
      c = coffeeClothCanvas(512);
      break;
    case "sofaShell":
      c = sofaShellCanvas(512);
      break;
    case "ivoryFabric":
      c = ivoryFabricCanvas(512);
      break;
    case "plaidBlue":
      c = plaidBlueCanvas(512);
      break;
    case "blueCloth":
      c = blueClothCanvas(512);
      break;
    case "sofaLeaf":
      c = sofaLeafCanvas(512);
      break;
    case "sofaStripe":
      c = sofaStripeCanvas(256);
      break;
    case "coupletUp":
      c = paperCanvas(180, 1116, "天增岁月人增寿");
      break;
    case "coupletDown":
      c = paperCanvas(180, 1116, "春满乾坤福满门");
      break;
    case "banner":
      c = paperCanvas(780, 180, "迎春接福", false);
      break;
    case "dogFur":
      c = dogFurCanvas(512);
      break;
    case "fishnet":
      c = fishnetCanvas(256);
      break;
    case "straw":
      c = strawCanvas(256);
      break;
    default:
      c = canvas(64);
      break;
  }
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  // 移动端降级：各向异性过滤 4 → 2
  tex.anisotropy = isCoarsePointer() ? 2 : 4;
  return tex;
}

function getTexture(key: MatKey) {
  let t = textureCache.get(key);
  if (!t) {
    t = makeTexture(key);
    textureCache.set(key, t);
  }
  return t;
}

let fishnetAlphaTex: THREE.CanvasTexture | null = null;
function fishnetAlphaTexture() {
  if (!fishnetAlphaTex) {
    fishnetAlphaTex = new THREE.CanvasTexture(fishnetCanvas(256, "alpha"));
    fishnetAlphaTex.wrapS = THREE.RepeatWrapping;
    fishnetAlphaTex.wrapT = THREE.RepeatWrapping;
    fishnetAlphaTex.anisotropy = isCoarsePointer() ? 2 : 4;
  }
  return fishnetAlphaTex;
}

export function mat(key: MatKey, rx = 1, ry = 1, rot = 0): THREE.MeshStandardMaterial {
  const cfg = CONFIG[key];
  const id = `${key}:${rx.toFixed(2)}:${ry.toFixed(2)}:${rot.toFixed(2)}`;
  const cached = materialCache.get(id);
  if (cached) return cached;

  let m: THREE.MeshStandardMaterial;
  if (!TEXTURED.has(key)) {
    m = new THREE.MeshStandardMaterial({
      color: cfg.color ?? "#888888",
      roughness: cfg.roughness,
      metalness: cfg.metalness ?? 0,
      transparent: key === "glass" || key === "glassClear",
      opacity: key === "glass" ? 0.42 : key === "glassClear" ? 0.26 : 1,
    });
  } else {
    const map = getTexture(key).clone();
    map.needsUpdate = true;
    map.repeat.set(rx, ry);
    if (rot) {
      map.center.set(0.5, 0.5);
      map.rotation = rot;
    }
    let alphaMap: THREE.CanvasTexture | undefined;
    if (key === "fishnet") {
      alphaMap = fishnetAlphaTexture().clone();
      alphaMap.needsUpdate = true;
      alphaMap.repeat.set(rx, ry);
      if (rot) {
        alphaMap.center.set(0.5, 0.5);
        alphaMap.rotation = rot;
      }
    }
    m = new THREE.MeshStandardMaterial({
      map,
      alphaMap,
      roughness: cfg.roughness,
      metalness: cfg.metalness ?? 0,
      transparent: key === "soot" || key === "sootHeavy",
      depthWrite: key !== "soot" && key !== "sootHeavy",
      // 渔网用 alphaMap 镂空（保留投影，透明面片叠不出排序问题）
      alphaTest: key === "fishnet" ? 0.5 : 0,
    });
    if (cfg.bump) {
      m.bumpMap = map;
      m.bumpScale = cfg.bump;
    }
  }
  m.userData = { key, rx, ry, rot };
  materialCache.set(id, m);
  if (TEXTURED.has(key)) {
    if (!variants.has(key)) variants.set(key, new Set());
    variants.get(key)!.add(m);
  }
  return m;
}

export async function applyUserTextures() {
  if (typeof window === "undefined") return;
  try {
    const res = await fetch("/textures/manifest.json", { cache: "no-store" });
    if (!res.ok) return;
    const manifest = (await res.json()) as Record<string, string>;
    const loader = new THREE.TextureLoader();
    await Promise.all(
      Object.entries(manifest).map(async ([key, file]) => {
        if (!file || !TEXTURED.has(key as MatKey)) return;
        try {
          const tex = await loader.loadAsync(`/textures/${file}`);
          tex.colorSpace = THREE.SRGBColorSpace;
          tex.wrapS = THREE.RepeatWrapping;
          tex.wrapT = THREE.RepeatWrapping;
          tex.anisotropy = isCoarsePointer() ? 2 : 4;
          for (const m of variants.get(key as MatKey) ?? []) {
            const t = tex.clone();
            t.needsUpdate = true;
            const { rx, ry, rot } = m.userData as { rx: number; ry: number; rot?: number };
            t.repeat.set(rx, ry);
            if (rot) {
              t.center.set(0.5, 0.5);
              t.rotation = rot;
            }
            m.map = t;
            if (CONFIG[key as MatKey].bump) m.bumpMap = t;
            m.needsUpdate = true;
          }
        } catch {
          // 单个照片缺失时保留程序化材质
        }
      })
    );
  } catch {
    // 没有 manifest 时静默回退到程序化材质
  }
}
