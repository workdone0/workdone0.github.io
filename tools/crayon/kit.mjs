import sharp from 'sharp';
export const rng = (s) => () => { s |= 0; s = s + 0x6D2B79F5 | 0; let t = Math.imul(s ^ s >>> 15, 1 | s); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
export const clamp = (x, a = 0, b = 1) => x < a ? a : x > b ? b : x;
export const mix = (a, b, t) => a + (b - a) * t;
export const smooth = (a, b, x) => { const t = clamp((x - a) / (b - a)); return t * t * (3 - 2 * t); };
export const hex = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16) / 255);
const N = 512, tab = new Float32Array(N * N); { const r = rng(77); for (let i = 0; i < N * N; i++) tab[i] = r(); }
export function noise(x, y) { const xi = Math.floor(x), yi = Math.floor(y); let fx = x - xi, fy = y - yi; fx = fx * fx * (3 - 2 * fx); fy = fy * fy * (3 - 2 * fy);
  const a = xi & 511, b = (xi + 1) & 511, c = (yi & 511) * N, d = ((yi + 1) & 511) * N; return (tab[a + c] * (1 - fx) + tab[b + c] * fx) * (1 - fy) + (tab[a + d] * (1 - fx) + tab[b + d] * fx) * fy; }
export const fbm = (x, y, o = 5) => { let s = 0, a = .5, t = 0; for (let i = 0; i < o; i++) { s += a * noise(x, y); t += a; a *= .5; const nx = x * 1.6 - y * 1.2 + 17.3; y = x * 1.2 + y * 1.6 + 9.1; x = nx; } return s / t; };
function blur(src, w, h, r) { // wraps, so the paper tiles
  const tmp = new Float32Array(w * h), out = new Float32Array(w * h), n = 2 * r + 1;
  for (let y = 0; y < h; y++) { let s = 0; for (let k = -r; k <= r; k++) s += src[y * w + ((k + w) % w)]; for (let x = 0; x < w; x++) { tmp[y * w + x] = s / n; s += src[y * w + (x + r + 1) % w] - src[y * w + (x - r + w) % w]; } }
  for (let x = 0; x < w; x++) { let s = 0; for (let k = -r; k <= r; k++) s += tmp[((k + h) % h) * w + x]; for (let y = 0; y < h; y++) { out[y * w + x] = s / n; s += tmp[((y + r + 1) % h) * w + x] - tmp[((y - r + h) % h) * w + x]; } }
  return out; }
/** the tooth of the paper, evened out so that a pressure of p leaves pigment on a share p of it */
export function paper(size, r, seed) { const R = rng(seed), n = size * size, white = () => { const a = new Float32Array(n); for (let i = 0; i < n; i++) a[i] = R() - .5; return a; };
  const norm = (a) => { let s = 0; for (const v of a) s += v * v; s = Math.sqrt(s / n); return a.map((v) => v / s); };
  const fine = norm(blur(blur(white(), size, size, r), size, size, r)), wide = norm(blur(blur(white(), size, size, r * 3), size, size, r * 3)), dust = norm(white());
  const h = new Float32Array(n); for (let i = 0; i < n; i++) h[i] = fine[i] + wide[i] * .28 + dust[i] * .4;
  const sorted = Float32Array.from(h).sort(), out = new Float32Array(n); for (let i = 0; i < n; i++) { let lo = 0, hi = n; while (lo < hi) { const m = (lo + hi) >> 1; if (sorted[m] < h[i]) lo = m + 1; else hi = m; } out[i] = lo / n; } return out; }
const P = 1024, papers = {};
export class Sheet {
  constructor(w, h, { grain = 1, seed = 5 } = {}) { this.w = w; this.h = h; const n = w * h; this.c = new Float32Array(n * 3); this.a = new Float32Array(n); this.buf = new Float32Array(n); this.v = new Float32Array(n); this.s = new Float32Array(n); this.hit = new Int32Array(n); this.tooth = papers[grain + '/' + seed] ??= paper(P, grain, seed); this.R = rng(seed + 100); this.count = 0; }
  /** pts: [x, y, width factor, pressure factor] */
  stroke(pts, { color, width = 6, p = .6, streak = .3, mult = .5, op = 1, soft = .4, film = .12, edge = .55 }) {
    const { w, h, buf, v, s, hit, c, a, tooth } = this; let n = 0, len = 0; const sd = this.R() * 500; this.count++;
    for (let i = 0; i + 1 < pts.length; i++) { const [x0, y0, w0 = 1, p0 = 1] = pts[i], [x1, y1, w1 = 1, p1 = 1] = pts[i + 1], dx = x1 - x0, dy = y1 - y0, l2 = dx * dx + dy * dy || 1e-6, l = Math.sqrt(l2), m = width / 2 * Math.max(w0, w1) + 1;
      const xa = Math.max(0, Math.floor(Math.min(x0, x1) - m)), xb = Math.min(w - 1, Math.ceil(Math.max(x0, x1) + m)), ya = Math.max(0, Math.floor(Math.min(y0, y1) - m)), yb = Math.min(h - 1, Math.ceil(Math.max(y0, y1) + m));
      for (let y = ya; y <= yb; y++) for (let x = xa; x <= xb; x++) { const px = x - x0, py = y - y0, t = clamp((px * dx + py * dy) / l2), ex = px - dx * t, ey = py - dy * t, d = Math.sqrt(ex * ex + ey * ey), hw = width / 2 * (w0 + (w1 - w0) * t); if (d >= hw + .5) continue;
        const u = d / hw, k = (p0 + (p1 - p0) * t) * p * (u < edge ? 1 : Math.max(0, 1 - (u - edge) / (1.02 - edge) * .8)) * Math.min(1, hw + .5 - d), j = y * w + x;
        if (k > buf[j]) { if (!buf[j]) hit[n++] = j; buf[j] = k; v[j] = (px * dy - py * dx > 0 ? u : -u); s[j] = len + t * l; } }
      len += l; }
    for (let q = 0; q < n; q++) { const j = hit[q], x = j % w, y = (j / w) | 0; let k = buf[j]; buf[j] = 0; k *= 1 - streak + 2 * streak * noise(v[j] * 3.2 + sd, s[j] / 46 + sd);
      const T = tooth[(y & 1023) * P + (x & 1023)], al = clamp((T - 1 + k) / soft + film * k) * op; if (al <= 0) continue;
      const A = a[j], out = al + A * (1 - al); for (let i = 0; i < 3; i++) { const u = c[j * 3 + i], o = color[i]; const over = A > 0 ? mix(o, u * o, mult * A) : o; c[j * 3 + i] = (over * al + u * A * (1 - al)) / out; } a[j] = out; } }
  /** a hand-drawn line through points: it wanders, and its pressure changes */
  line(pts, o = {}) { const R = this.R, sd = R() * 900, w = o.wander ?? 1.5, out = []; let L = 0; const seg = []; for (let i = 0; i + 1 < pts.length; i++) { const l = Math.hypot(pts[i + 1][0] - pts[i][0], pts[i + 1][1] - pts[i][1]); seg.push(l); L += l; }
    let d = 0; for (let i = 0; i < seg.length; i++) { const n = Math.max(1, Math.round(seg[i] / (o.step ?? 7))); for (let k = 0; k <= (i === seg.length - 1 ? n : n - 1); k++) { const t = k / n, x = mix(pts[i][0], pts[i + 1][0], t), y = mix(pts[i][1], pts[i + 1][1], t), q = (d + seg[i] * t) / (L || 1), taper = o.taper === 0 ? 1 : Math.min(1, .45 + q * 7, .3 + (1 - q) * 6);
        out.push([x + (noise((d + seg[i] * t) / 38 + sd, 3) - .5) * 2 * w, y + (noise((d + seg[i] * t) / 38 + sd, 90) - .5) * 2 * w, (pts[i][2] ?? 1) * (.7 + .3 * taper), (pts[i][3] ?? 1) * taper * (.82 + .36 * noise((d + seg[i] * t) / 60 + sd, 40))]); } d += seg[i]; }
    this.stroke(out, o); }
  /** covers an area with strokes. at(x, y) gives null outside, or { color, p, angle }; len, gap and width are in pixels */
  fill(box, at, { gap = 7, len = 90, width = 8, step = 8, jitter = .9, over = 6, ...o }) { const [x0, y0, x1, y1] = box, R = this.R, seeds = [], stepL = Math.max(gap, len * .55); 
    for (let y = y0; y < y1; y += gap) for (let x = x0 + R() * stepL; x < x1; x += stepL) seeds.push([x + (R() - .5) * stepL * jitter, y + (R() - .5) * gap * 2]);
    for (let i = seeds.length - 1; i > 0; i--) { const j = Math.floor(R() * (i + 1)); [seeds[i], seeds[j]] = [seeds[j], seeds[i]]; }
    for (const [sx, sy] of seeds) { const f = at(sx, sy); if (!f || f.p <= .02) continue; const L = len * (.55 + R() * .8) * (f.len ?? 1), dA = (R() - .5) * (o.stray ?? .14); const walk = (dir) => { const pts = []; let x = sx, y = sy, left = L / 2, extra = R() * over, ang = f.angle + dA; while (left > 0) { x += Math.cos(ang) * step * dir; y += Math.sin(ang) * step * dir; const g = at(x, y); if (!g) { if (extra <= 0) break; extra -= step; pts.push([x, y, 1, f.p * .6]); } else { pts.push([x, y, 1, g.p]); let da = g.angle + dA - ang; da = Math.atan2(Math.sin(da), Math.cos(da)); if (Math.abs(da) > Math.PI / 2) da -= Math.sign(da) * Math.PI; ang += da * .5; } left -= step; } return pts; };
      const b = walk(-1).reverse(), e = walk(1), pts = [...b, [sx, sy, 1, f.p], ...e]; if (pts.length < 2) continue; const n = pts.length; pts.forEach((q, i) => { const t = Math.min(i, n - 1 - i) / Math.max(2, n * .18); q[3] *= Math.min(1, .35 + t * .65); }); this.stroke(pts, { ...o, width: width * (.75 + R() * .5) * (f.w ?? 1), color: f.color, p: 1 }); } }
  async save(file, { bg, q = 82, box, width, png } = {}) { const { w, h, c, a } = this, B = bg && hex(bg), out = Buffer.alloc(w * h * 4); for (let i = 0; i < w * h; i++) { const A = a[i]; for (let k = 0; k < 3; k++) out[i * 4 + k] = 255 * clamp(B ? mix(B[k], c[i * 3 + k], A) : c[i * 3 + k]); out[i * 4 + 3] = B ? 255 : Math.round(255 * clamp(A)); }
    let im = sharp(out, { raw: { width: w, height: h, channels: 4 } }); if (box) im = im.extract({ left: box[0], top: box[1], width: box[2], height: box[3] }); if (width) im = sharp(await im.png().toBuffer()).resize({ width }); await (png ? im.png() : im.webp({ quality: q, alphaQuality: 80, effort: 5 })).toFile(file); return file; }
}
