// The scene: a full moon over a field of poppies, at dusk and at night. Both are the same drawing, stroke for stroke, with other crayons.
import { Sheet, hex, rng, noise, fbm, mix, smooth } from './kit.mjs';

/** The crayons. The sky goes from `sky[0]` at the top to the last one at the horizon; `under` is rubbed on first and shows through the grain. */
export const crayons = {
  dusk: { page: '#fbf5ea', sky: ['#2c3566', '#574a8f', '#8a5f9e', '#c96f8e', '#e8806a', '#f2a05a', '#f8c98a', '#fdeec6'], under: ['#4a4a86', '#7663a6', '#a679ae', '#dc93a4', '#f2a68c', '#f8c084', '#fbd9a6', '#fdeec6'],
    moon: '#fdeec6', moonUnder: '#fbdfae', seas: '#f8c98a', hills: ['#8a5f9e', '#574a8f', '#2c3566'], hillsUnder: '#6d62a0', ground: '#54506a', shade: ['#2a2140', '#452a52'], grass: ['#3d5a4c', '#6d7a45'], tips: '#f2a05a', petals: ['#d62f2c', '#e8806a', '#9c1f2f'], heart: '#2a2140', stem: '#6d7a45' },
  night: { page: '#0d1128', sky: ['#11173f', '#18204f', '#212b63', '#2c3878', '#3a478c', '#4d5ca2', '#6b7bbd', '#96a4d8'], under: ['#1a2150', '#232c62', '#2d3876', '#3a478c', '#4a589f', '#6070b4', '#808fcb', '#a6b2e0'],
    moon: '#f8f2dc', moonUnder: '#dcd9dc', seas: '#c3c3d6', glow: '#7f8fd0', hills: ['#3a478c', '#212b63', '#141a45'], hillsUnder: '#1d2658', ground: '#121838', shade: ['#070a1c', '#0f1434'], grass: ['#1c3350', '#34506e'], tips: '#8a9cd0', petals: ['#a3324a', '#cf6272', '#5a1c3c'], heart: '#070a1c', stem: '#34506e', stars: ['#fff6dc', '#cdd7ff', '#ffe0a6'] },
};
/** moon: across, down, radius. field: how far below the horizon it starts, and how deep it is. words: where the stars stay small */
export const layouts = {
  wide: { w: 2880, h: 1560, horizon: 1130, moon: [2110, 560, 172], field: [85, 370], rise: 2300, poppies: 330, big: 24, cloud: .62, dark: .3, words: (x, y) => (x < 1800 && y < 720) || (x > 2200 && y < 340) },
  tall: { w: 1080, h: 2080, horizon: 1640, moon: [770, 1130, 158], field: [85, 370], rise: 900, poppies: 130, big: 24, cloud: .42, dark: 0, words: (x, y) => y < 900 },
  strip: { w: 2880, h: 640, horizon: 440, moon: [2110, 292, 92], field: [40, 150], rise: 2300, poppies: 300, big: 13, cloud: .5, dark: .06, words: (x, y) => y < 190 },
};

export function scene(name, time) {
  const l = layouts[name], k = crayons[time], { w: W, h: H, horizon: HZ, moon: M } = l, s = new Sheet(W, H, { grain: 1, seed: 11 }), R = rng(5);
  const sky = k.sky.map(hex), under = k.under.map(hex), one = (c) => hex(c), [far, mid, near] = k.hills.map(hex), [shadeA, shadeB] = k.shade.map(hex), [green, moss] = k.grass.map(hex), [red, coral, deep] = k.petals.map(hex), tips = one(k.tips), heart = one(k.heart), stem = one(k.stem);
  const rise = HZ / 1130, hor = (x) => HZ - (40 * Math.sin(x / 900 + .6) + 26 * noise(x / 330, 3)) * Math.min(1, rise * 1.2), field = (x) => HZ + l.field[0] - 70 * Math.min(1, rise) * Math.exp(-(((x - l.rise) / 700) ** 2)) + 26 * rise * Math.sin(x / 520) + 10 * noise(x / 90, 5), bottom = (x) => HZ + l.field[1] - (60 * noise(x / 140, 8) + 40 * noise(x / 40, 2)) * Math.min(1, l.field[1] / 260);
  const wax = { streak: .28, mult: .35, soft: .38, film: .14, edge: .6, step: 11, over: 8, stray: .12 };

  // the sky: long strokes that lean with the clouds and go round the moon
  const steps = [.2, .42, .58, .72, .84, .95, 9], cloud = (x, y) => fbm(x / 620 + 4, y / 120 + 2, 5), ring = M[2] / 172;
  const lift = (x, y) => y / HZ + (cloud(x, y) - .5) * l.cloud * smooth(0, .5, y / HZ) - (name === 'tall' ? .1 * smooth(1, .4, y / HZ) : .02) - l.dark * (1 - smooth(1000, 2050, x)) * smooth(HZ * .95, HZ * .6, y);
  const at = (stray, colours) => (x, y) => {
    if (x < -170 || x > W + 170 || y > hor(x) + 6) return null; const dm = Math.hypot(x - M[0], y - M[1]); if (dm < M[2] - 4) return null;
    const up = lift(x, y) + stray * (R() - .5) + .3 * Math.exp(-dm / (150 * ring)), i = steps.findIndex((t) => up < t), slope = (hor(x + 20) - hor(x - 20)) / 40 * y / HZ - (cloud(x + 30, y) - cloud(x - 30, y)) * .9;
    let a = dm < 330 * ring ? mix(Math.atan2(y - M[1], x - M[0]) + Math.PI / 2, slope, smooth(200 * ring, 330 * ring, dm)) : slope; while (a > Math.PI / 2) a -= Math.PI; while (a < -Math.PI / 2) a += Math.PI;
    return { color: colours[i], p: .62 + .3 * noise(x / 180, y / 60), angle: a };
  };
  const all = [-160, 0, W + 160, HZ + 30], full = (f, p) => (x, y) => { const q = f(x, y); if (q) q.p = p ?? q.p * .85; return q; };
  // pressed hardest at the top, where the words are: bare paper there would show through the letters
  const firm = (f) => (x, y) => { const q = f(x, y); if (q) q.p = mix(1.5, 1.05, smooth(HZ * .45, HZ * .7, y)); return q; };
  for (const [gap, width] of [[13, 34], [15, 32]]) s.fill(all, firm(at(.05, under)), { ...wax, gap, len: 260, width, op: .9, mult: 0, film: .3 });
  const round = [M[0] - M[2] * 2.2, M[1] - M[2] * 2.2, M[0] + M[2] * 2.2, M[1] + M[2] * 2.2], near2 = (f) => (x, y) => (Math.hypot(x - M[0], y - M[1]) > M[2] * 2.1 ? null : f(x, y));
  s.fill(round, near2(full(at(.05, under), 1.1)), { ...wax, gap: 11, len: 110 * ring, width: 26 * ring, op: .9, mult: 0, film: .3, over: 0 }); // strokes that turn leave gaps
  s.fill(all, at(.1, sky), { ...wax, gap: 12, len: 210, width: 24, op: .95 });
  s.fill(all, at(.26, sky), { ...wax, gap: 15, len: 170, width: 17, op: .92 });
  s.fill(all, full(at(.14, sky)), { ...wax, gap: 22, len: 130, width: 12, mult: .15 });

  if (k.stars) { // small dabs, with a few pressed harder
    const S = rng(19), cs = k.stars.map(hex), n = Math.round(W * HZ / 21000);
    for (let i = 0; i < n; i++) { const x = S() * W, y = S() * HZ * .86, big = S() ** 5, hue = cs[Math.floor(S() * 3)]; if (Math.hypot(x - M[0], y - M[1]) < M[2] * 1.7) continue; const quiet = l.words(x, y), r = quiet ? 1.6 : 1.8 + 4.6 * big;
      s.line([[x - r * .6, y], [x + r * .6, y + r * .3]], { ...wax, color: hue, width: r * 2, p: quiet ? .7 : .85 + .4 * big, mult: 0, wander: .3, step: 3, taper: 0 });
      if (!quiet && big > .35) for (const [a, b] of [[1, 0], [0, 1]]) s.line([[x - a * r * 3.4, y - b * r * 3.4], [x + a * r * 3.4, y + b * r * 3.4]], { ...wax, color: hue, width: 3, p: .8, mult: 0, wander: .4, step: 4 }); }
  }
  if (k.glow) s.fill(round, near2((x, y) => { const dm = Math.hypot(x - M[0], y - M[1]) - M[2]; if (dm < -4 || y > hor(x)) return null; const p = .62 * Math.exp(-dm / (62 * ring)); return p < .07 ? null : { color: one(k.glow), p, angle: Math.atan2(y - M[1], x - M[0]) + Math.PI / 2 }; }), { ...wax, gap: 11, len: 120 * ring, width: 13 * ring, over: 0, mult: 0, op: .8 });
  // the moon, rubbed in circles, twice so that no sky shows through
  const disc = [M[0] - M[2] - 8, M[1] - M[2] - 8, M[0] + M[2] + 8, M[1] + M[2] + 8], on = (f) => (x, y) => { const dx = (x - M[0]) / M[2], dy = (y - M[1]) / M[2]; return Math.hypot(dx, dy) > .985 ? null : f(dx, dy); };
  s.fill(disc, on((dx, dy) => ({ color: one(k.moonUnder), p: 1.5, angle: Math.atan2(dy, dx) + Math.PI / 2 + .3 })), { ...wax, gap: 7, len: 70 * ring, width: 24, over: 0, mult: 0, film: .5 });
  s.line([[M[0] - 12 * ring, M[1]], [M[0] + 12 * ring, M[1] + 3]], { ...wax, color: one(k.moonUnder), width: 44 * ring, p: 1.6, mult: 0, taper: 0 });
  s.fill(disc, on((dx, dy) => ({ color: one(k.moon), p: .95, angle: Math.atan2(dy, dx) + Math.PI / 2 })), { ...wax, gap: 8, len: 90 * ring, width: 15, over: 0, mult: 0 });
  s.fill(disc, on((dx, dy) => { const p = .5 * smooth(.5, .66, fbm(dx * 2.1 + 7, dy * 2.1 + 3, 4)) + .3 * smooth(-.1, 1, dx * .7 - dy * .7); return p < .08 ? null : { color: one(k.seas), p, angle: -.7 }; }), { ...wax, gap: 10, len: 60 * ring, width: 11, over: 0, mult: .3, op: .75 });

  // hills, then the field: upright strokes, lighter along the top where they catch the sky
  const land = [-120, HZ - 90, W + 120, HZ + l.field[0] + 90], deepness = Math.max(60, l.field[0] + 15);
  s.fill(land, (x, y) => (y < hor(x) || y > field(x) + 12 ? null : { color: one(k.hillsUnder), p: 1.05, angle: 0 }), { ...wax, gap: 13, len: 200, width: 30, over: 0, mult: 0, film: .3 });
  s.fill(land, (x, y) => { if (y < hor(x) || y > field(x) + 12) return null; const t = (y - hor(x)) / deepness; return { color: t < .16 ? far : t < .5 ? mid : near, p: .9, angle: (hor(x + 20) - hor(x - 20)) / 40 }; }, { ...wax, gap: 9, len: 150, width: 17, over: 2, mult: .15 });
  const depth = l.field[1] - l.field[0], small = Math.min(1, .45 + depth / 520), area = [-20, HZ, W + 20, H];
  const grass = (dark) => (x, y) => { const e = y - field(x); if (e < 0 || y > bottom(x)) return null; const t = e / depth, n = noise(x / 130, y / 50); return { color: dark ? (n > .5 ? shadeA : shadeB) : t < .1 ? (n > .5 ? moss : tips) : n > .62 ? moss : green, p: dark ? .95 : mix(.8, .5, t), angle: 1.57 + .3 * Math.sin(x / 260) + .25 * (n - .5) }; };
  s.fill(area, (x, y) => (y < field(x) || y > bottom(x) - 12 ? null : { color: one(k.ground), p: 1, angle: 1.5 }), { ...wax, gap: 16, len: 90 * small, width: 26, over: 0, mult: 0 });
  s.fill(area, grass(1), { ...wax, gap: 13, len: 80 * small, width: 17 * small, over: 4 }); s.fill(area, grass(1), { ...wax, gap: 16, len: 70 * small, width: 15 * small, over: 4 }); s.fill(area, grass(0), { ...wax, gap: 15, len: 64 * small, width: 9 * small, mult: .05, stray: .5 });

  // poppies: small far away, thick and bright near
  const pops = []; for (let i = 0; i < l.poppies; i++) { const t = R() ** 1.5, x = R() * W, y = field(x) + 10 + t * (depth - 30); if (noise(x / 260 + 2, y / 80) < .36 && t < .6) continue; pops.push([x, y, t]); } pops.sort((a, b) => a[1] - b[1]);
  for (const [x, y, t] of pops) {
    const r = mix(4.5, l.big, t) * (.8 + .4 * R()); if (y > bottom(x) - 8) continue;
    if (r > 8.5) s.line([[x, y + r * .4], [x + (R() - .5) * r, y + r * 3]], { ...wax, color: stem, width: 3 + r / 8, p: .9, mult: 0, wander: 1.5, step: 7 });
    const n = Math.round(3 + r / 4); for (let i = 0; i < n; i++) { const a = Math.PI + (i + .5) / n * Math.PI + (R() - .5) * .4; s.line([[x, y + r * .25], [x + Math.cos(a) * r, y + Math.sin(a) * r * .72]], { ...wax, color: i % 4 === 1 ? coral : red, width: Math.max(4.5, r * .62), p: 1.15, mult: 0, wander: .8, step: 5, taper: 0 }); }
    if (r > 8.8) { s.line([[x - r * .7, y + r * .22], [x + r * .7, y + r * .26]], { ...wax, color: deep, width: r * .3, p: .9, mult: .1, wander: 1, step: 5 }); s.line([[x - r * .1, y], [x + r * .14, y + r * .06]], { ...wax, color: heart, width: r * .34, p: 1.1, mult: 0, wander: .2, step: 3, taper: 0 }); }
  }
  return s;
}
