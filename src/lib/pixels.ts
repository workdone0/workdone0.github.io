// A small kit for pixel art. A picture is a grid of colour numbers, and every number has one colour at dusk and one at night,
// so the same drawing serves both modes: only the colours behind the numbers change.
import { SIZE, RUNS } from './moon.ts';

export const hash = (x: number, y = 0, s = 0) => {
  let h = Math.imul(x | 0, 374761393) ^ Math.imul(y | 0, 668265263) ^ Math.imul(s | 0, 1274126177);
  h = Math.imul(h ^ (h >>> 13), 1274126177); h ^= h >>> 16;
  return (h >>> 0) / 4294967296;
};
export const random = (seed: number) => { let i = 0; return () => hash(++i, seed, 77); };
export const mix = (a: number, b: number, t: number) => a + (b - a) * t;
export const clamp = (x: number, a = 0, b = 1) => Math.min(b, Math.max(a, x));
export const smooth = (a: number, b: number, x: number) => { const t = clamp((x - a) / (b - a)); return t * t * (3 - 2 * t); };
export const noise = (x: number, y: number, s = 0) => {
  const i = Math.floor(x), j = Math.floor(y), u = x - i, v = y - j, a = u * u * (3 - 2 * u), b = v * v * (3 - 2 * v);
  return mix(mix(hash(i, j, s), hash(i + 1, j, s), a), mix(hash(i, j + 1, s), hash(i + 1, j + 1, s), a), b);
};
export const fbm = (x: number, y: number, s = 0, octaves = 4) => {
  let sum = 0, a = 0.5, all = 0;
  for (let i = 0; i < octaves; i++) { sum += a * noise(x, y, s + i); all += a; a /= 2; x *= 2.03; y *= 2.03; }
  return sum / all;
};

const BAYER = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5];
export const bayer = (x: number, y: number) => (BAYER[((y & 3) << 2) | (x & 3)] + 0.5) / 16;
/** A value from 0 to n-1 as one of n tones. Between two tones there is a checked edge; `soft` is how wide it is. */
export const tone = (v: number, x: number, y: number, n: number, soft: number) => {
  v = clamp(v, 0, n - 1);
  const i = Math.floor(v), f = (v - i - 0.5) / soft + 0.5;
  return Math.min(n - 1, i + (f > bayer(x, y) ? 1 : 0));
};

export class Palette {
  dusk = ['#000000']; night = ['#000000'];
  /** A run of neighbouring tones, from shade to light. Gives back the number of the first. */
  add(dusk: string, night: string) { const at = this.dusk.length; this.dusk.push(...dusk.split(' ').map((c) => `#${c}`)); this.night.push(...night.split(' ').map((c) => `#${c}`)); return at; }
}
export const rgb = (hex: string) => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16));

export class Grid {
  w: number; h: number; d: Uint8Array; /** what leaves on one side comes back on the other */ round: boolean;
  constructor(w: number, h: number, round = false) { this.w = w; this.h = h; this.d = new Uint8Array(w * h); this.round = round; }
  set(x: number, y: number, c: number) { x = Math.floor(x); y = Math.floor(y); if (this.round) x = ((x % this.w) + this.w) % this.w; if (x >= 0 && y >= 0 && x < this.w && y < this.h) this.d[y * this.w + x] = c; }
  rect(x: number, y: number, w: number, h: number, c: number) { for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) this.set(x + i, y + j, c); }
  line(x0: number, y0: number, x1: number, y1: number, c: number) {
    const n = Math.max(1, Math.round(Math.max(Math.abs(x1 - x0), Math.abs(y1 - y0))));
    for (let i = 0; i <= n; i++) this.set(mix(x0, x1, i / n), mix(y0, y1, i / n), c);
  }
}

/** The real moon in five tones: a photograph brought down to 96 by 96 squares and written as runs. */
export function moon(g: Grid, cx: number, cy: number, r: number, c: number) {
  const face: number[] = [];
  for (const ch of RUNS) { const k = (ch === '~' ? 92 : ch.charCodeAt(0)) - 35; for (let i = 0; i <= k % 18; i++) face.push(Math.floor(k / 18)); }
  for (let y = -r; y < r; y++) for (let x = -r; x < r; x++) {
    if (Math.hypot(x + 0.5, y + 0.5) > r - 0.2) continue;
    const k = (SIZE / 2 / r) * 0.97;
    g.set(cx + x, cy + y, c + face[Math.floor((y + 0.5) * k + SIZE / 2) * SIZE + Math.floor((x + 0.5) * k + SIZE / 2)]);
  }
}

/** A heap of cloud with a flat foot, lit from (lx, ly), in n tones starting at c. */
export function cloud(g: Grid, cx: number, base: number, w: number, h: number, c: number, n: number, seed: number, lx: number, ly: number) {
  const r = random(seed), left = Math.floor(cx - w * 0.62), top = Math.floor(base - h * 1.3), W = Math.ceil(w * 1.24), H = Math.ceil(base - top) + 1, Z = new Float32Array(W * H);
  const height = (u: number) => Math.pow(Math.max(0, 1 - u * u), 0.8) * (0.45 + 0.75 * noise(u * 2.6 + 9, seed, 5)) * h;
  const puff = (px: number, py: number, q: number, z: number) => {
    for (let y = Math.max(0, Math.floor(py - q - top)); y <= Math.min(H - 1, py + q - top); y++) for (let x = Math.max(0, Math.floor(px - q - left)); x <= Math.min(W - 1, px + q - left); x++) {
      const dx = x + left + 0.5 - px, dy = y + top + 0.5 - py, d = q * q - dx * dx - dy * dy;
      if (d > 0) Z[y * W + x] = Math.max(Z[y * W + x], z + Math.sqrt(d));
    }
  };
  const count = Math.round(w / 5);
  for (let i = 0; i < count; i++) {
    const u = ((i + r()) / count) * 2 - 1, t = height(u), q = clamp(t * 0.42, 3, h * 0.36) * (0.75 + 0.4 * r());
    for (let y = 0; y < t; y += q * 0.8) puff(cx + (u * w) / 2 + (r() - 0.5) * q, base - Math.min(y, t - q * 0.6), q * (1 - (0.15 * y) / t), 6 + r() * h * 0.1);
  }
  for (let i = 0; i < count * 3.2; i++) {
    const u = r() * 2 - 1, t = height(u), k = 0.35 + 0.65 * Math.sqrt(r()), q = (2 + r() * h * 0.1) * (1.1 - 0.3 * k);
    puff(cx + (u * w) / 2, base - t * k - q * 0.2, q, 5 + r() * h * 0.18);
  }
  // lit twice: broadly, as one body, and finely, puff by puff
  const blur = (Q: Float32Array, k: number) => {
    const T = new Float32Array(W * H), O = new Float32Array(W * H);
    for (let y = 0; y < H; y++) for (let x = -k, a = 0; x < W; x++) { if (x + k < W) a += Q[y * W + x + k]; if (x - k > 0) a -= Q[y * W + x - k - 1]; if (x >= 0) T[y * W + x] = a / (2 * k + 1); }
    for (let x = 0; x < W; x++) for (let y = -k, a = 0; y < H; y++) { if (y + k < H) a += T[(y + k) * W + x]; if (y - k > 0) a -= T[(y - k - 1) * W + x]; if (y >= 0) O[y * W + x] = a / (2 * k + 1); }
    return O;
  };
  const wide = Math.max(2, Math.round(h * 0.07)), fine = blur(blur(Z, 1), 1), broad = blur(blur(Z, wide), wide);
  const lit = (Q: Float32Array, x: number, y: number, d: number) => {
    const at = (i: number, j: number) => Q[clamp(j, 0, H - 1) * W + clamp(i, 0, W - 1)], gx = (at(x + d, y) - at(x - d, y)) / (2 * d), gy = (at(x, y + d) - at(x, y - d)) / (2 * d);
    return (-gx * lx - gy * ly) / Math.hypot(gx, gy, 1);
  };
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    if (!Z[y * W + x]) continue;
    const up = (base - y - top) / h, u = (x + left - cx) / (w / 2);
    const t = (0.5 + lit(broad, x, y, 2) * 0.5 + lit(fine, x, y, 1) * 0.2 + (up - 0.5) * 0.6 + u * Math.sign(lx) * 0.1) * (smooth(-0.05, 0.5, up) * 0.5 + 0.5);
    g.set(x + left, y + top, c + tone(t * (n - 0.4), x, y, n, 0.12));
  }
}

/** Long flat evening clouds. */
export function streaks(g: Grid, cx: number, y: number, w: number, rows: number, c: number, n: number, seed: number) {
  const r = random(seed);
  for (let k = 0; k < rows; k++) {
    const u = ((k + 0.5) / rows) * 2 - 1, half = (w / 2) * Math.pow(1 - Math.abs(u) ** 1.7, 0.8) * (0.7 + 0.3 * r()), off = (r() - 0.5) * w * 0.12;
    for (let x = -half; x < half; x++) if (noise((x + cx) / 15, (y + k) * 1.3, seed) > 0.24 + 0.34 * (x / half) ** 2) g.set(cx + x + off, y + k, c + clamp(Math.round((1 - k / rows) * (n - 1) + noise(x / 9, y + k, seed + 4) - 0.5), 0, n - 1));
  }
}

// a poppy at seven sizes: 1 is its shade, 4 its light and 5 its dark heart
const POPPY = ['3', '43/32', '.44./3432/.22.', '.443./44332/35532/.221.', '..443../.444332/4435532/3355521/.32221.',
  '..4433.../.44443322/444335322/443555322/333555221/.3322221./...111...', '...44433.../.4444433322/44444333322/44433553322/44335555322/33335553221/.333222221./...222111..'].map((s) => s.split('/'));
// a daisy and a sprig of lavender at the same sizes: 1 is shade, 3 light, and 4 the yellow heart of a daisy
const DAISY = ['1', '2', '32/21', '.3./343/.2.', '.33./3443/3442/.21.', '.3.3./33333/34443/23432/.2.2.', '.33.33./3333333/.34443./3344433/.23432./.22.22.'].map((s) => s.split('/'));
const LAVENDER = ['2', '3/2', '3/2/1', '.3/32/21/.1', '.3./.32/321/.21/.1.', '.3./.32/321/.21/321/.1.', '.3./.32/321/.21/321/.21/.1.'].map((s) => s.split('/'));
export interface Flower { x: number; y: number; size: number; stalk: number; flip: boolean; shade: number; /** 0 a poppy, 1 a daisy, 2 lavender */ kind: number }
/** `tones` holds the first colour of each kind. */
export function flower(g: Grid, f: Flower, tones: number[], stem: number, lean = 0) {
  const shape = [POPPY, DAISY, LAVENDER][f.kind][f.size], w = shape[0].length, red = tones[f.kind];
  if (f.stalk) for (let i = 0; i < f.stalk; i++) g.set(f.x + (w >> 1) + (i < f.stalk / 2 ? lean : 0), f.y + shape.length + i, stem);
  shape.forEach((row, j) => { for (let i = 0; i < w; i++) { const ch = row[f.flip ? w - 1 - i : i]; if (ch !== '.') g.set(f.x + i + lean, f.y + j, f.kind ? red + +ch - 1 : ch === '5' ? red + 4 : red + clamp(+ch - 1 - f.shade, 0, 3)); } });
}

/** The ground below `crest`: patches of grass in six tones with blades along their edges. Gives back its flowers, far ones first. */
export function meadow(g: Grid, crest: (x: number) => number, grass: number, seed: number, near: number, deep: number) {
  const r = random(seed + 50), flowers: Flower[] = [];
  const shade = (x: number, d: number) => 3.7 - d * 2.3 + (fbm(x / (16 + d * 46), d * 9 + x / 300, seed, 3) - 0.5) * 8;
  for (let x = 0; x < g.w; x++) { const top = Math.round(crest(x)); for (let y = top; y < g.h; y++) { const d = (y - top) / deep; g.set(x, y, grass + tone(shade(x, d) - 0.7, x, y, 6, 0.1)); } }
  for (let dy = 0; dy < 220; dy += 0.9 + dy * 0.03) {
    const d = dy / deep, long = 1.6 + d * 9 * near;
    for (let i = 0; i < g.w * (0.24 / (1 + d * 2 * near)); i++) { // a clump: two or three blades of one tone
      const x = r() * g.w, y = crest(x) + dy + r() * 2, c = grass + clamp(Math.round(shade(x, d) - 0.2 + (r() - 0.5) * 1.1), 0, 5), blades = d < 0.12 ? 1 : 2 + Math.round(r());
      if (y > g.h + 14) continue;
      for (let k = 0; k < blades; k++) { const l = long * (0.55 + r() * 0.8), q = x + (k - blades / 2) * 1.6; g.line(q, y, q + (k - (blades - 1) / 2) * l * 0.28 + l * 0.12, y - l, c); }
    }
    for (let i = 0; i < (g.w * 0.15) / (1 + d * 3.6 * near); i++) {
      const x = r() * g.w, y = crest(x) + dy + r() * 2 - long * 0.8, s = d * near * (0.75 + r() * 0.5), size = s < 0.12 ? 0 : s < 0.24 ? 1 : s < 0.4 ? 2 : s < 0.6 ? 3 : s < 0.85 ? 4 : s < 1.2 ? 5 : 6;
      const poppies = fbm(x / (40 + d * 60), d * 5 + 3, seed + 21, 3) + (r() - 0.5) * 0.22, other = noise(x / (26 + d * 50), d * 4, seed + 33);
      const kind = poppies > 0.5 && r() > 0.12 ? 0 : other > 0.68 && r() < 0.6 ? 1 : other < 0.34 && r() < 0.8 ? 2 : 3;
      if (kind > 2 || y > g.h) continue;
      const room = 1 + size * 1.7; // so that each one can be made out
      if (flowers.some((f) => Math.abs(f.x - x) < room && Math.abs(f.y - y) < room * 0.7)) continue;
      flowers.push({ x: Math.round(x), y: Math.round(y), size, stalk: size > 1 ? Math.round(3 + s * 11) : 0, flip: r() < 0.5, shade: r() < 0.25 ? 1 : 0, kind });
    }
  }
  return flowers;
}

/** How leaves lie in tufts: each tuft is light on the side of the moon and dark where it covers the next. Gives -2 to 1. */
export function tuft(x: number, y: number, seed: number, wide = 6, high = 4.5) {
  // bent a little, so that the tufts do not lie in rows
  const bend = noise(x / 8, y / 8, seed + 2) - 0.5; x += bend * wide * 1.4; y += (noise(x / 9, y / 7, seed + 3) - 0.5) * high * 2.6;
  const i = Math.floor(x / wide), j = Math.floor(y / high);
  let first = 9, second = 9, u = 0, v = 0;
  for (let b = j - 1; b <= j + 1; b++) for (let a = i - 1; a <= i + 1; a++) {
    const dx = x / wide - a - 0.15 - hash(a, b, seed) * 0.7, dy = y / high - b - 0.15 - hash(a, b, seed + 1) * 0.7, d = Math.hypot(dx, dy);
    if (d < first) { second = first; first = d; u = dx; v = dy; } else if (d < second) second = d;
  }
  const light = u * 0.8 - v;
  return second - first < 0.1 ? (light < 0 ? -2 : -1) : light > 0.3 ? 1 : light < -0.25 ? -1 : 0;
}

/** A pine, as tall as `h`. */
export function pine(g: Grid, x: number, foot: number, h: number, c: number) {
  for (let i = 0; i < h; i++) { const half = Math.floor(((i % 3) * 0.7 + i * 0.42) * 0.62); for (let q = -half; q <= half; q++) g.set(x + q, foot - h + i, c); }
}
