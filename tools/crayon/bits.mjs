// The small things: the grain that letters get, the strokes under links, a petal, a firefly, the light switch and the icon.
import sharp from 'sharp';
import { Sheet, hex, paper, clamp, rng } from './kit.mjs';
import { crayons } from './scene.mjs';
const wax = { streak: .28, mult: .1, soft: .38, film: .14, edge: .6 };

/** The tooth of the paper as a mask that tiles: laid over letters, it makes them crayon. */
export const grain = (size, least) => { const t = paper(size, 1, 61), out = Buffer.alloc(size * size * 4); for (let i = 0; i < size * size; i++) out[i * 4 + 3] = 255 * (least + (1 - least) * clamp((t[i] - .04) / .3)); return sharp(out, { raw: { width: size, height: size, channels: 4 } }); };
export const underline = (colour) => { const s = new Sheet(900, 48, { grain: 1, seed: 70 }); for (let i = 0; i < 2; i++) s.line([[12 + i * 9, 26 - i * 4], [450, 22 + i * 3], [886 - i * 14, 25 + i * 2]], { ...wax, color: hex(colour), width: 14, p: 1, wander: 3 }); return s; };
const round = (w, h, rx, ry, colour, width, o = {}) => { const s = new Sheet(w, h, { grain: 1, seed: 71 }); s.fill([0, 0, w, h], (x, y) => (((x - w / 2) / rx) ** 2 + ((y - h / 2) / ry) ** 2 < 1 ? { color: hex(colour(x / w)), p: 1.15, angle: .4 } : null), { ...wax, gap: 7, len: 70, width, step: 5, over: 3, mult: .2, ...o }); return s; };
export const petal = () => round(120, 90, 46, 27, (x) => (x > .58 ? '#f0705a' : '#c4242a'), 15);
export const firefly = () => { const s = new Sheet(72, 72, { grain: 1, seed: 71 }); for (const [c, w, r] of [['#ffc95c', 34, 7], ['#fff3c4', 17, 4]]) s.line([[36 - r, 37], [36 + r, 34]], { ...wax, color: hex(c), width: w, p: 1.4, mult: 0, wander: .5, step: 3, taper: 0 }); return s; };
/** a disc, half of it filled in; used as a mask, so its colour does not matter */
export const half = () => { const s = new Sheet(120, 120, { grain: 1, seed: 72 }), ring = []; for (let a = 0; a <= 6.6; a += .12) ring.push([60 + 47 * Math.cos(a), 60 + 47 * Math.sin(a)]); s.line(ring, { ...wax, color: [0, 0, 0], width: 10, p: 1.1, wander: 1.4, step: 5, taper: 0 }); s.fill([56, 0, 120, 120], (x, y) => (x > 59 && Math.hypot(x - 60, y - 60) < 46 ? { color: [0, 0, 0], p: 1.2, angle: 1.4 } : null), { ...wax, gap: 6, len: 60, width: 12, step: 5, over: 0 }); return s; };
/** the icon: the moon and one poppy, simple enough for a browser tab */
export const icon = () => {
  const k = crayons.dusk, s = new Sheet(512, 512, { grain: 1, seed: 73 }), all = [-40, 0, 552, 512], o = { ...wax, step: 9 };
  for (const [c, w] of [['#4a4a86', 40], ['#3a3f78', 34]]) s.fill(all, () => ({ color: hex(c), p: 1.15, angle: -.08 }), { ...o, gap: 16, len: 260, width: w, film: .4 });
  s.fill([0, 300, 512, 512], (x, y) => (y > 372 + 14 * Math.sin(x / 90) ? { color: hex('#e8806a'), p: 1.1, angle: .03 } : null), { ...o, gap: 14, len: 200, width: 34, film: .4, mult: 0 });
  const moon = (c, w, a) => s.fill([170, 30, 490, 350], (x, y) => (Math.hypot(x - 330, y - 190) < 146 ? { color: hex(c), p: 1.15, angle: Math.atan2(y - 190, x - 330) + a } : null), { ...o, gap: 9, len: 120, width: w, over: 0, mult: 0 }); moon(k.moonUnder, 32, 1.8); moon(k.moon, 24, 1.57);
  const fx = 170, fy = 330, S = rng(3); s.line([[fx, fy], [fx + 14, 512]], { ...o, color: hex('#3d5a4c'), width: 26, p: 1.2, mult: 0, taper: 0 });
  for (let i = 0; i < 15; i++) { const a = Math.PI * (.93 + 1.14 * i / 14); s.line([[fx, fy + 24], [fx + Math.cos(a) * 138 * (.9 + .15 * S()), fy + 24 + Math.sin(a) * 122 * (.9 + .15 * S())]], { ...o, color: hex(i % 4 === 1 ? '#f0705a' : '#d62f2c'), width: 58, p: 1.2, mult: 0, wander: 2, taper: 0 }); }
  s.fill([fx - 60, fy - 26, fx + 60, fy + 40], (x, y) => (((x - fx) / 44) ** 2 + ((y - fy - 4) / 27) ** 2 < 1 ? { color: hex(k.heart), p: 1.2, angle: .2 } : null), { ...o, gap: 7, len: 60, width: 18, over: 0, mult: 0 });
  return s;
};
