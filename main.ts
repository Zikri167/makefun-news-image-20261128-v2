import * as fs from "node:fs";
import * as path from "node:path";
import * as zlib from "node:zlib";

// THE WORLD TODAY - Saturday 28 November 2026.
// One 1024x1024 newspaper front page, drawn entirely by this program
// with its own 5x7 bitmap letterforms. No network, no clock, no
// unseeded randomness: two runs write identical bytes.

const W = 1024;
const H = 1024;
const buf = new Uint8Array(W * H * 3);

type RGB = [number, number, number];

function hex(h: string): RGB {
  return [
    parseInt(h.slice(1, 3), 16),
    parseInt(h.slice(3, 5), 16),
    parseInt(h.slice(5, 7), 16),
  ];
}
function mix(a: RGB, b: RGB, t: number): RGB {
  return [
    Math.round(a[0] + (b[0] - a[0]) * t),
    Math.round(a[1] + (b[1] - a[1]) * t),
    Math.round(a[2] + (b[2] - a[2]) * t),
  ];
}
function setPx(x: number, y: number, c: RGB): void {
  if (x < 0 || y < 0 || x >= W || y >= H) return;
  const i = (y * W + x) * 3;
  buf[i] = c[0]; buf[i + 1] = c[1]; buf[i + 2] = c[2];
}
function rect(x: number, y: number, w: number, h: number, c: RGB): void {
  const x0 = Math.max(0, Math.floor(x));
  const y0 = Math.max(0, Math.floor(y));
  const x1 = Math.min(W, Math.ceil(x + w));
  const y1 = Math.min(H, Math.ceil(y + h));
  for (let yy = y0; yy < y1; yy++) {
    for (let xx = x0; xx < x1; xx++) setPx(xx, yy, c);
  }
}
function circle(cx: number, cy: number, r: number, c: RGB): void {
  const x0 = Math.floor(cx - r); const x1 = Math.ceil(cx + r);
  const y0 = Math.floor(cy - r); const y1 = Math.ceil(cy + r);
  for (let y = y0; y <= y1; y++) {
    for (let x = x0; x <= x1; x++) {
      const dx = x - cx; const dy = y - cy;
      if (dx * dx + dy * dy <= r * r) setPx(x, y, c);
    }
  }
}
function hline(x0: number, x1: number, y: number, c: RGB): void {
  for (let x = Math.min(x0, x1); x <= Math.max(x0, x1); x++) setPx(x, y, c);
}
// Scanline polygon fill (even-odd), deterministic.
function poly(pts: Array<[number, number]>, c: RGB): void {
  let minY = H; let maxY = 0;
  for (const p of pts) { minY = Math.min(minY, p[1]); maxY = Math.max(maxY, p[1]); }
  for (let y = Math.max(0, Math.floor(minY)); y <= Math.min(H - 1, Math.ceil(maxY)); y++) {
    const xs: number[] = [];
    for (let i = 0; i < pts.length; i++) {
      const a = pts[i]; const b = pts[(i + 1) % pts.length];
      if ((a[1] <= y && b[1] > y) || (b[1] <= y && a[1] > y)) {
        const t = (y - a[1]) / (b[1] - a[1]);
        xs.push(a[0] + t * (b[0] - a[0]));
      }
    }
    xs.sort((p, q) => p - q);
    for (let k = 0; k + 1 < xs.length; k += 2) {
      hline(Math.ceil(xs[k]), Math.floor(xs[k + 1]), y, c);
    }
  }
}
function tri(x1: number, y1: number, x2: number, y2: number, x3: number, y3: number, c: RGB): void {
  poly([[x1, y1], [x2, y2], [x3, y3]], c);
}
// Deterministic pseudo-random in [0,1) from an integer seed.
function rnd(n: number): number {
  let x = (n * 2654435761) >>> 0;
  x ^= x >>> 15; x = (x * 2246822519) >>> 0; x ^= x >>> 13;
  return (x >>> 0) / 4294967296;
}

// ---- Letterforms: original 5x7 bitmap glyphs, drawn by this program ----
const G: Record<string, string[]> = {
  A: ["01110", "10001", "10001", "11111", "10001", "10001", "10001"],
  B: ["11110", "10001", "10001", "11110", "10001", "10001", "11110"],
  C: ["01110", "10001", "10000", "10000", "10000", "10001", "01110"],
  D: ["11110", "10001", "10001", "10001", "10001", "10001", "11110"],
  E: ["11111", "10000", "10000", "11110", "10000", "10000", "11111"],
  F: ["11111", "10000", "10000", "11110", "10000", "10000", "10000"],
  G: ["01110", "10001", "10000", "10111", "10001", "10001", "01111"],
  H: ["10001", "10001", "10001", "11111", "10001", "10001", "10001"],
  I: ["01110", "00100", "00100", "00100", "00100", "00100", "01110"],
  J: ["00111", "00010", "00010", "00010", "00010", "10010", "01100"],
  K: ["10001", "10010", "10100", "11000", "10100", "10010", "10001"],
  L: ["10000", "10000", "10000", "10000", "10000", "10000", "11111"],
  M: ["10001", "11011", "10101", "10101", "10001", "10001", "10001"],
  N: ["10001", "11001", "10101", "10011", "10001", "10001", "10001"],
  O: ["01110", "10001", "10001", "10001", "10001", "10001", "01110"],
  P: ["11110", "10001", "10001", "11110", "10000", "10000", "10000"],
  Q: ["01110", "10001", "10001", "10001", "10101", "10010", "01101"],
  R: ["11110", "10001", "10001", "11110", "10100", "10010", "10001"],
  S: ["01111", "10000", "10000", "01110", "00001", "00001", "11110"],
  T: ["11111", "00100", "00100", "00100", "00100", "00100", "00100"],
  U: ["10001", "10001", "10001", "10001", "10001", "10001", "01110"],
  V: ["10001", "10001", "10001", "10001", "10001", "01010", "00100"],
  W: ["10001", "10001", "10001", "10101", "10101", "11011", "10001"],
  X: ["10001", "10001", "01010", "00100", "01010", "10001", "10001"],
  Y: ["10001", "10001", "01010", "00100", "00100", "00100", "00100"],
  Z: ["11111", "00001", "00010", "00100", "01000", "10000", "11111"],
  "0": ["01110", "10001", "10011", "10101", "11001", "10001", "01110"],
  "1": ["00100", "01100", "00100", "00100", "00100", "00100", "01110"],
  "2": ["01110", "10001", "00001", "00110", "01000", "10000", "11111"],
  "3": ["11110", "00001", "00001", "01110", "00001", "00001", "11110"],
  "4": ["00010", "00110", "01010", "10010", "11111", "00010", "00010"],
  "5": ["11111", "10000", "11110", "00001", "00001", "10001", "01110"],
  "6": ["00110", "01000", "10000", "11110", "10001", "10001", "01110"],
  "7": ["11111", "00001", "00010", "00100", "01000", "01000", "01000"],
  "8": ["01110", "10001", "10001", "01110", "10001", "10001", "01110"],
  "9": ["01110", "10001", "10001", "01111", "00001", "00010", "01100"],
  " ": ["00000", "00000", "00000", "00000", "00000", "00000", "00000"],
  ".": ["00000", "00000", "00000", "00000", "00000", "01100", "01100"],
  ",": ["00000", "00000", "00000", "00000", "01100", "00100", "01000"],
  ":": ["00000", "01100", "01100", "00000", "01100", "01100", "00000"],
  "-": ["00000", "00000", "00000", "01110", "00000", "00000", "00000"],
  "+": ["00000", "00100", "00100", "01110", "00100", "00100", "00000"],
  "%": ["11001", "11010", "00010", "00100", "01000", "01011", "10011"],
  "&": ["01100", "10010", "10100", "01000", "10101", "10010", "01101"],
  "/": ["00001", "00010", "00010", "00100", "01000", "01000", "10000"],
  "(": ["00010", "00100", "01000", "01000", "01000", "00100", "00010"],
  ")": ["01000", "00100", "00010", "00010", "00010", "00100", "01000"],
  "'": ["00100", "00100", "01000", "00000", "00000", "00000", "00000"],
  "$": ["00100", "01111", "10100", "01110", "00101", "11110", "00100"],
  "!": ["00100", "00100", "00100", "00100", "00100", "00000", "00100"],
  "\u2022": ["00000", "00000", "01100", "01100", "01100", "00000", "00000"],
};
function textW(s: string, sc: number): number {
  return s.length * 6 * sc - sc;
}
function text(x: number, y: number, s: string, sc: number, c: RGB): void {
  let cx = x;
  for (const ch of s) {
    const g = G[ch] || G[" "];
    for (let r = 0; r < 7; r++) {
      for (let col = 0; col < 5; col++) {
        if (g[r][col] === "1") rect(cx + col * sc, y + r * sc, sc, sc, c);
      }
    }
    cx += 6 * sc;
  }
}
function textC(cx: number, y: number, s: string, sc: number, c: RGB): void {
  text(cx - Math.floor(textW(s, sc) / 2), y, s, sc, c);
}
function chip(x: number, y: number, s: string, bg: RGB, fg: RGB): number {
  const w = textW(s, 2) + 16;
  rect(x, y, w, 22, bg);
  text(x + 8, y + 4, s, 2, fg);
  return w;
}

// ---- Colours ----
const PAPER = hex("#F6F1E3");
const INK = hex("#141414");
const NAVY = hex("#12203A");
const GOLD = hex("#C9A227");
const GOLDL = hex("#E8C84A");
const RED = hex("#A31621");
const WHITE = hex("#FFFFFF");
const GREY = hex("#3A3A3A");

// ---- Lead scene: sunset, layered mountains, school, layered smoke ----
function leadScene(x: number, y: number, w: number, h: number): void {
  const stops: Array<[number, RGB]> = [
    [0, hex("#2E2450")], [0.35, hex("#7A2E4A")],
    [0.62, hex("#D95D2B")], [1, hex("#F2A93B")],
  ];
  for (let yy = 0; yy < h; yy++) {
    const t = yy / h;
    let a = stops[0]; let b = stops[stops.length - 1]; let f = 0;
    for (let i = 0; i + 1 < stops.length; i++) {
      if (t >= stops[i][0] && t <= stops[i + 1][0]) {
        a = stops[i]; b = stops[i + 1];
        f = (t - a[0]) / (b[0] - a[0]); break;
      }
    }
    rect(x, y + yy, w, 1, mix(a[1], b[1], f));
  }
  // Low sun, sitting in a gap between the ridges.
  circle(x + 770, y + 182, 42, hex("#F2C14E"));
  circle(x + 770, y + 182, 30, hex("#FDE9A8"));
  // Far mountains.
  poly([[x, y + h], [x + 130, y + 138], [x + 250, y + 205], [x + 370, y + 128],
    [x + 500, y + 215], [x + 640, y + 148], [x + 760, y + 205], [x + 880, y + 132],
    [x + w, y + 198], [x + w, y + h]], hex("#4A2E5A"));
  // Near mountains.
  poly([[x, y + h], [x + 110, y + 180], [x + 270, y + 222], [x + 420, y + 172],
    [x + 600, y + 226], [x + 780, y + 178], [x + w, y + 222], [x + w, y + h]], hex("#33243F"));
  // Ground.
  rect(x, y + h - 34, w, 34, hex("#6B4226"));
  rect(x, y + h - 34, w, 3, hex("#4A2C16"));
  // School building, left: cream walls, red roof, window grid, door.
  const bx = x + 62; const by = y + 128; const bw = 330; const bh = 90;
  rect(bx, by, bw, bh, hex("#EDE3C8"));
  rect(bx - 6, by - 4, bw + 12, 10, hex("#8C2F26"));
  tri(bx - 6, by - 4, bx + bw / 2, by - 34, bx + bw + 6, by - 4, hex("#A63A2E"));
  rect(bx, by + bh - 2, bw, 2, hex("#5A2E1E"));
  for (let r = 0; r < 2; r++) {
    for (let c = 0; c < 5; c++) {
      const wx = bx + 18 + c * 62; const wy = by + 16 + r * 34;
      rect(wx, wy, 30, 24, hex("#2A2A33"));
      rect(wx + 3, wy + 3, 10, 8, hex("#7A86A8"));
    }
  }
  rect(bx + 148, by + 58, 34, 32, hex("#5A2E1E"));
  circle(bx + 165, by + 74, 3, GOLDL);
  // Flagpole + flag beside the school.
  rect(bx + bw + 26, by - 62, 4, 152, hex("#2A2A2A"));
  tri(bx + bw + 30, by - 62, bx + bw + 30, by - 34, bx + bw + 78, by - 48, hex("#B01E24"));
  // Explosion fireball to the right of the school, raised clear of
  // the ground line with a wide outer glow so the blast reads whole.
  const ex = x + 600; const ey = y + 152;
  circle(ex, ey, 78, hex("#C22E0A"));
  circle(ex, ey, 62, hex("#E83E12"));
  circle(ex - 8, ey + 6, 48, hex("#F27A1A"));
  circle(ex - 4, ey + 2, 32, hex("#FFC21A"));
  circle(ex, ey, 16, hex("#FFF3A0"));
  circle(ex + 118, ey + 18, 26, hex("#F27A1A"));
  circle(ex + 118, ey + 18, 14, hex("#FFC21A"));
  // Layered smoke rising and drifting left over the school.
  const smoke: Array<[number, number, number, RGB]> = [
    [ex - 10, ey - 52, 44, hex("#5A5A5A")], [ex + 34, ey - 78, 50, hex("#6E6E6E")],
    [ex - 6, ey - 108, 40, hex("#828282")], [ex + 58, ey - 118, 36, hex("#4E4E4E")],
    [ex - 58, ey - 66, 32, hex("#767676")], [ex + 92, ey - 84, 30, hex("#8A8A8A")],
    [ex + 22, ey - 116, 28, hex("#9A9A9A")],
  ];
  for (const s of smoke) circle(s[0], s[1], s[2], s[3]);
  // Flying debris, deterministic.
  for (let i = 0; i < 26; i++) {
    const dx = x + 480 + Math.floor(rnd(i + 7) * 420);
    const dy = y + 30 + Math.floor(rnd(i + 101) * 170);
    const sz = 3 + Math.floor(rnd(i + 203) * 5);
    rect(dx, dy, sz, sz, i % 3 === 0 ? hex("#FFC21A") : hex("#1E1E1E"));
  }
  // Rubble at the foot of the blast.
  tri(ex - 90, y + h - 34, ex - 40, y + h - 62, ex + 10, y + h - 34, hex("#3A2A22"));
  tri(ex + 20, y + h - 34, ex + 70, y + h - 58, ex + 120, y + h - 34, hex("#4A352A"));
  tri(ex - 150, y + h - 34, ex - 110, y + h - 52, ex - 60, y + h - 34, hex("#2E211A"));
}

// ---- Panel scenes ----
function droneScene(x: number, y: number, w: number, h: number): void {
  rect(x, y, w, h, hex("#0C1226"));
  for (let i = 0; i < 42; i++) {
    const sx = x + 8 + Math.floor(rnd(i + 11) * (w - 16));
    const sy = y + 6 + Math.floor(rnd(i + 57) * 44);
    rect(sx, sy, 2, 2, i % 5 === 0 ? GOLDL : WHITE);
  }
  circle(x + w - 52, y + 22, 14, hex("#E8E4C8"));
  circle(x + w - 58, y + 18, 12, hex("#0C1226"));
  // Searchlight beams.
  tri(x + 60, y + h, x + 150, y + 8, x + 178, y + 8, hex("#3A4A6E"));
  tri(x + 300, y + h, x + 360, y + 12, x + 384, y + 12, hex("#3A4A6E"));
  // Drones: dark bodies, rotor dots, red lights.
  const drones: Array<[number, number, number]> = [
    [x + 90, y + 26, 1], [x + 210, y + 16, 1], [x + 320, y + 30, 1],
    [x + 160, y + 44, 0], [x + 400, y + 18, 0],
  ];
  for (const d of drones) {
    rect(d[0] - 8, d[1] - 2, 16, 4, hex("#1A1A1A"));
    rect(d[0] - 12, d[1] - 5, 5, 2, WHITE); rect(d[0] + 7, d[1] - 5, 5, 2, WHITE);
    circle(d[0], d[1] + 1, 3, hex("#E83E12"));
  }
  // City silhouette.
  const city = hex("#1E2A4A");
  rect(x, y + h - 22, w, 22, city);
  const towers: Array<[number, number, number]> = [[20, 34, 26], [70, 44, 20], [130, 30, 24], [200, 40, 18], [280, 32, 26], [350, 42, 20], [410, 30, 22]];
  for (const t of towers) rect(x + t[0], y + h - t[1], t[2], t[1], hex("#141D33"));
  for (let i = 0; i < 18; i++) {
    rect(x + 12 + Math.floor(rnd(i + 301) * (w - 24)), y + h - 20 + Math.floor(rnd(i + 401) * 14), 3, 3, GOLDL);
  }
}
function riyadhScene(x: number, y: number, w: number, h: number): void {
  const top = hex("#E8A34A"); const bot = hex("#7A3A5A");
  for (let yy = 0; yy < h; yy++) rect(x, y + yy, w, 1, mix(top, bot, yy / h));
  circle(x + 400, y + 18, 12, hex("#FFF3C8"));
  // Skyline: pale towers against dusk.
  const tw = hex("#2E2E3A");
  rect(x + 12, y + 34, 34, h - 34, tw); rect(x + 58, y + 22, 28, h - 22, tw);
  rect(x + 300, y + 30, 30, h - 30, tw); rect(x + 344, y + 40, 40, h - 40, tw);
  rect(x + 400, y + 26, 26, h - 26, tw);
  // Kingdom Centre-style tower with a pointed arch top.
  rect(x + 150, y + 8, 44, h - 8, hex("#23232E"));
  tri(x + 150, y + 8, x + 194, y + 8, x + 172, y - 2, hex("#23232E"));
  rect(x + 166, y + 18, 12, 26, hex("#E8A34A"));
  for (let i = 0; i < 22; i++) {
    rect(x + 8 + Math.floor(rnd(i + 501) * (w - 16)), y + 34 + Math.floor(rnd(i + 601) * 30), 3, 3, GOLDL);
  }
  // Intercept burst high over the city, missile trail falling away.
  const bx = x + 250; const by = y + 22;
  circle(bx, by, 22, hex("#E83E12")); circle(bx, by, 16, hex("#FFC21A"));
  circle(bx, by, 9, hex("#FFF3A0")); circle(bx, by, 4, hex("#E83E12"));
  for (let i = 0; i < 12; i++) {
    const a = (i / 12) * Math.PI * 2;
    rect(Math.floor(bx + Math.cos(a) * 26), Math.floor(by + Math.sin(a) * 26), 4, 4, hex("#FFC21A"));
  }
  poly([[bx + 10, by + 12], [bx + 22, by + 30], [bx + 15, by + 33], [bx + 3, by + 15]], hex("#F2E8C8"));
  circle(bx + 58, by + 56, 12, hex("#8A8A8A")); circle(bx + 74, by + 63, 9, hex("#6E6E6E"));
  rect(x, y + h - 8, w, 8, hex("#1E1E26"));
}
function gazaScene(x: number, y: number, w: number, h: number): void {
  rect(x, y, w, h, hex("#DDE8E8"));
  circle(x + 400, y + 16, 14, hex("#FFF3C8"));
  // Clinic: white walls, red cross on the wall and on a flag.
  const cx = x + 130; const cy = y + 22; const cw = 210; const ch = 44;
  rect(cx, cy, cw, ch, hex("#F2F2F2"));
  rect(cx - 6, cy - 4, cw + 12, 8, hex("#8C2F26"));
  rect(cx + 12, cy + 12, 10, 10, hex("#5A5A5A")); rect(cx + 32, cy + 12, 10, 10, hex("#5A5A5A"));
  rect(cx + 160, cy + 12, 10, 10, hex("#5A5A5A")); rect(cx + 180, cy + 12, 10, 10, hex("#5A5A5A"));
  rect(cx + 92, cy + 30, 26, ch - 30, hex("#5A3A2A"));
  // Red cross emblem.
  rect(cx + 100, cy + 8, 6, 18, hex("#C81E2B")); rect(cx + 94, cy + 14, 18, 6, hex("#C81E2B"));
  rect(cx + cw + 14, cy - 14, 3, 30, hex("#2A2A2A"));
  rect(cx + cw + 17, cy - 14, 26, 14, WHITE);
  rect(cx + cw + 24, cy - 11, 4, 8, hex("#C81E2B")); rect(cx + cw + 21, cy - 8, 10, 4, hex("#C81E2B"));
  // Cracked, damaged wall at the right and rubble below.
  poly([[x + 360, y + 30], [x + 390, y + 26], [x + 396, y + h - 10], [x + 356, y + h - 10]], hex("#B8B0A0"));
  poly([[x + 372, y + 30], [x + 380, y + 44], [x + 368, y + 56], [x + 378, y + h - 10]], hex("#3A3A3A"));
  tri(x + 30, y + h, x + 70, y + h - 18, x + 110, y + h, hex("#8A8378"));
  tri(x + 90, y + h, x + 130, y + h - 14, x + 170, y + h, hex("#6E6860"));
  tri(x + 380, y + h, x + 420, y + h - 16, x + 452, y + h, hex("#8A8378"));
  rect(x, y + h - 6, w, 6, hex("#5A544C"));
}
function victoriaScene(x: number, y: number, w: number, h: number): void {
  rect(x, y, w, h, hex("#BFE3F2"));
  circle(x + 410, y + 16, 13, hex("#FFF3C8"));
  // Distant parliament-style roofline.
  rect(x + 20, y + 48, 120, 18, hex("#7A9AB0"));
  tri(x + 20, y + 48, x + 140, y + 48, x + 80, y + 30, hex("#5A7A90"));
  // Ballot box, blue, with a white ballot going in and a green tick.
  const bx = x + 190; const by = y + 30; const bw = 110; const bh = 36;
  rect(bx, by, bw, bh, hex("#1E4A8C"));
  rect(bx - 6, by - 6, bw + 12, 8, hex("#16386B"));
  rect(bx + 40, by - 4, 30, 4, hex("#0E0E0E"));
  poly([[bx + 44, by - 26], [bx + 74, by - 28], [bx + 78, by - 4], [bx + 48, by - 2]], WHITE);
  rect(bx + 54, by - 22, 16, 3, hex("#1E4A8C")); rect(bx + 54, by - 16, 16, 3, hex("#1E4A8C"));
  // Green tick on the box.
  poly([[bx + 12, by + 20], [bx + 22, by + 30], [bx + 40, by + 8], [bx + 34, by + 6], [bx + 22, by + 22], [bx + 18, by + 16]], hex("#1E9E4A"));
  // Voters: simple silhouettes queuing.
  const sil = hex("#2E3A4A");
  for (let i = 0; i < 3; i++) {
    const sx = x + 330 + i * 38;
    circle(sx + 8, y + 34, 7, sil); rect(sx, y + 42, 16, 24, sil);
  }
  // Confetti dots.
  for (let i = 0; i < 16; i++) {
    const dx = x + 10 + Math.floor(rnd(i + 701) * 160);
    const dy = y + 8 + Math.floor(rnd(i + 801) * 40);
    rect(dx, dy, 4, 4, i % 3 === 0 ? hex("#C81E2B") : i % 3 === 1 ? GOLDL : hex("#1E4A8C"));
  }
  rect(x, y + h - 6, w, 6, hex("#2E5A3A"));
}

// ---- Page ----
function panel(px: number, py: number, scene: (x: number, y: number, w: number, h: number) => void,
  chipText: string, chipBg: RGB, l1: string, l2: string, sub: string): void {
  const pw = 472; const ph = 162;
  rect(px, py, pw, ph, INK);
  rect(px + 2, py + 2, pw - 4, ph - 4, WHITE);
  scene(px + 2, py + 2, pw - 4, 74);
  chip(px + 12, py + 12, chipText, chipBg, WHITE);
  text(px + 12, py + 84, l1, 3, INK);
  text(px + 12, py + 108, l2, 3, INK);
  rect(px + 12, py + 134, pw - 24, 2, GOLD);
  text(px + 12, py + 142, sub, 2, GREY);
}
function briefItem(x: number, y: number, lead: string, rest: string): void {
  text(x, y, lead, 2, GOLDL);
  text(x + textW(lead + " ", 2), y, rest, 2, WHITE);
}

function draw(): void {
  rect(0, 0, W, H, PAPER);
  // Masthead.
  rect(0, 0, W, 102, NAVY);
  rect(0, 102, W, 6, GOLD);
  textC(512, 16, "THE WORLD TODAY", 6, WHITE);
  textC(512, 68, "SATURDAY 28 NOVEMBER 2026", 2, GOLDL);
  rect(24, 78, 120, 2, GOLD); rect(W - 144, 78, 120, 2, GOLD);
  text(24, 64, "WORLD EDITION", 1, hex("#9AB0D0"));
  text(W - 24 - textW("NO. 332", 1), 64, "NO. 332", 1, hex("#9AB0D0"));
  // Lead frame.
  rect(20, 118, 984, 392, INK);
  rect(23, 121, 978, 386, WHITE);
  leadScene(23, 121, 978, 252);
  rect(23, 373, 978, 3, INK);
  chip(38, 386, "AFGHANISTAN - KUNAR", RED, WHITE);
  chip(913, 386, "7 DEAD", INK, WHITE);
  text(38, 412, "BLAST BESIDE AFGHAN", 5, INK);
  text(38, 448, "SCHOOL KILLS 7 PUPILS", 5, INK);
  text(38, 490, "EXPLOSIVES DEPOT BLAST INJURES NEARLY 100", 2, GREY);
  // Four panels, 2 x 2.
  panel(20, 518, droneScene, "RUSSIA-UKRAINE", hex("#1E2A4A"), "RECORD DRONE NIGHT", "OVER RUSSIA", "1,246 DRONES DOWNED IN ONE NIGHT");
  panel(532, 518, riyadhScene, "SAUDI ARABIA", hex("#7A3A2E"), "HOUTHI MISSILE DOWNED", "OVER RIYADH", "THIRD ATTACK ON KINGDOM IN 72 HOURS");
  panel(20, 692, gazaScene, "GAZA", hex("#5A1E24"), "ISRAELI STRIKE KILLS", "2 MSF STAFF IN GAZA", "17 MSF STAFF NOW DEAD IN GAZA");
  panel(532, 692, victoriaScene, "AUSTRALIA", hex("#1E4A3A"), "LIBERALS END 12 YEARS", "OF LABOR IN VICTORIA", "FIRST ELECTED WOMAN PREMIER");
  // IN BRIEF strip: 8 items, 2 columns x 4 rows.
  rect(20, 866, 984, 102, NAVY);
  rect(20, 866, 984, 4, GOLD);
  text(36, 878, "IN BRIEF", 3, GOLDL);
  briefItem(180, 880, "TAIWAN", "VOTES AS 33 JETS FLY");
  briefItem(600, 880, "PERU", "HELICOPTER CRASH, 8 DEAD");
  briefItem(180, 902, "SPAIN", "VOTES SUNDAY, RIGHT LEADS");
  briefItem(600, 902, "US", "SINKS PACIFIC ARCHER");
  briefItem(180, 924, "GERMANY", "PASSES 556BN BUDGET");
  briefItem(600, 924, "UGANDA", "TRIALS MRNA EBOLA VACCINE");
  briefItem(180, 946, "KENYA", "CULT LEADER GUILTY");
  briefItem(600, 946, "MARKETS", "STOCKS RISE SHARPLY");
  // Market ticker.
  rect(0, 974, W, 50, hex("#0A0A0A"));
  textC(512, 989, "S+P 500 +1.6 PCT   NASDAQ +2.3 PCT   MARKETS RISE", 3, GOLDL);
}

// ---- PNG writer (stdlib zlib only) ----
const CRC_TABLE: number[] = [];
for (let n = 0; n < 256; n++) {
  let c = n;
  for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
  CRC_TABLE[n] = c >>> 0;
}
function crc32(b: Buffer): number {
  let c = 0xffffffff;
  for (let i = 0; i < b.length; i++) c = CRC_TABLE[(c ^ b[i]) & 0xff] ^ (c >>> 8);
  return (c ^ 0xffffffff) >>> 0;
}
function chunk(type: string, data: Buffer): Buffer {
  const len = Buffer.alloc(4); len.writeUInt32BE(data.length, 0);
  const td = Buffer.concat([Buffer.from(type, "ascii"), data]);
  const crc = Buffer.alloc(4); crc.writeUInt32BE(crc32(td), 0);
  return Buffer.concat([len, td, crc]);
}
function writePng(outPath: string): void {
  draw();
  const raw = Buffer.alloc(H * (1 + W * 3));
  for (let y = 0; y < H; y++) {
    raw[y * (1 + W * 3)] = 0;
    raw.set(buf.subarray(y * W * 3, (y + 1) * W * 3), y * (1 + W * 3) + 1);
  }
  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(W, 0); ihdr.writeUInt32BE(H, 4);
  ihdr[8] = 8; ihdr[9] = 2; ihdr[10] = 0; ihdr[11] = 0; ihdr[12] = 0;
  const png = Buffer.concat([
    Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]),
    chunk("IHDR", ihdr),
    chunk("IDAT", zlib.deflateSync(raw, { level: 9 })),
    chunk("IEND", Buffer.alloc(0)),
  ]);
  fs.mkdirSync(path.dirname(outPath), { recursive: true });
  fs.writeFileSync(outPath, png);
}

const outDir = process.env.MAKEFUN_OUTPUT_DIR || "/output";
const outPath = path.join(outDir, "entry.png");
writePng(outPath);
console.log("wrote " + outPath);
