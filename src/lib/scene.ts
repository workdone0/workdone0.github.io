// The picture on every page: a red tree on a hill of poppies by a lake, under a full moon, drawn square by square when the site is built.
// The same code draws it again in the browser to keep it moving, so the first moving frame is exactly the still picture.
import { clamp, cloud, fbm, flower, Grid, hash, meadow, moon, noise, Palette, pine, random, smooth, streaks, tone, tuft } from './pixels.ts';

interface Layout {
  w: number; h: number; /** where the far hills begin */ horizon: number; moon: [x: number, y: number, r: number];
  /** the foot of the tree, and its size */ tree: [x: number, size: number];
  /** the hill it stands on: how far down the ground is, how much it rises, how broadly */ hill: [ground: number, rise: number, broad: number];
  /** the house across the lake */ house: number;
  /** size of clouds and far hills */ far: number; near: number; petals: number;
}
export const layouts = {
  /** the homepage */
  wide: { w: 1000, h: 360, horizon: 276, moon: [830, 178, 46], tree: [750, 0.94], hill: [305, 44, 160], house: 500, far: 1, near: 1.7, petals: 42 },
  /** the homepage on a phone or an upright tablet, with room for the words above the tree */
  tall: { w: 400, h: 400, horizon: 338, moon: [292, 260, 29], tree: [240, 0.76], hill: [361, 28, 70], house: 162, far: 0.7, near: 1.7, petals: 22 },
  /** the top of the other pages */
  strip: { w: 960, h: 150, horizon: 120, moon: [779, 86, 21], tree: [735, 0.46], hill: [137, 13, 110], house: 604, far: 0.55, near: 1.3, petals: 16 },
  /** what people see when a link is shared */
  card: { w: 400, h: 210, horizon: 160, moon: [322, 88, 36], tree: [256, 0.86], hill: [183, 26, 100], house: 84, far: 0.8, near: 1.6, petals: 16 },
} satisfies Record<string, Layout>;
export type Name = keyof typeof layouts;
/** A part of the picture that has words on it. */
export type Words = [left: number, top: number, right: number, bottom: number];

// every tone twice, dusk and night, from shade to light
const colours = new Palette();
const SKY = colours.add('4b4374 584b7d 675485 785e8c 8a6891 9d7395 b07f98 c38c9b d59b9f e5ada5 f1c1ae f8d3b9', '070a20 0a0e29 0e1333 13193e 19204a 202856 283162 313b6e 3c4679 495384 58628f 69739a');
const MOON = colours.add('e3a9a2 ecbcac f5cfb9 fbdfc7 ffefda', 'a5a8c4 c3c5d4 dcdde0 f0efe6 fffdf2');
const CLOUD = colours.add('6f5a88 8a6a93 a87b9a c88f9f e5a9a4 fac8b2', '141a3e 1c2450 273062 353f74 475288 6470a2');
const RIDGE = colours.add('46386a 57467a 6d5589 846694 9c789c b48ba3', '0a0e2a 10153a 171d48 1f2757 293265 353f73');
const WATER = colours.add('58497c 7c608f a57a9b cf969f eeb8a8 fbd5b8', '0b1030 131a42 1f2856 33406f 55638f 8b97bd');
const STAR = colours.add('b79fb6 8a779f 6c5a86', 'dfe4ff 7f89bd 2c3566');
const LEAF = colours.add('3a1637 5a2044 802b4a a93c4d cd524f e9775c ffa87a ffcf9e', '0a0819 160f2b 251738 392047 542f5a 77456a a0687f cb9aa6');
const PETAL = colours.add('d2504c f0835f', '9a5876 cf95a4');
const BARK = colours.add('1f142e 32223f 4b3350 6d4a5e b0776f', '04050e 0a0c1e 151a33 242b4d 5f6b98');
const GRASS = colours.add('221f3b 2a2d49 364153 48555c 626a62 868070 b09a7c', '070918 0a0d20 0f1329 151a34 1d2442 2a3354 414c74');
const RED = colours.add('7d2440 a93046 d4454c f0705c 2b1530', '2c1230 44183a 642243 8a3350 0b0716');
const DAISY = colours.add('b58ea4 e8c3bd ffe9d8 e59a4f', '3f4a7c 7480b2 b4bee2 6e6a78');
const LAVENDER = colours.add('5b4c8c 7f6bb2 a893d4', '1f2860 35418a 5563b2');
const STEM = colours.add('2f3850', '0c1024');
const CAT = colours.add('1a1026 d99a84', '04050e 8f9ac8');
const HOUSE = colours.add('261a3a 453258 ffe0a0 c3a0b2', '050818 121838 ffcb78 465089');
const BIRD = colours.add('4d3c6a', '4d3c6a');
const FIREFLY = colours.add('fff0a8 a8a070', 'fff0a8 6f7650');
export { colours };

// the heaps of leaves, from the foot of the tree: across, up, wide and high
const HEAPS = [[-58, 44, 96, 34], [46, 40, 104, 36], [-30, 66, 100, 40], [30, 72, 110, 44], [-2, 94, 96, 40], [-74, 30, 60, 22], [78, 26, 62, 22]];
// a cat seen from behind, and its tail at rest and flicked; a smaller one for the low picture
const CATS = [{ body: '.1..2./.1112./.1112./..12../.1112./11112./111122/111112/111111', tails: [[[-1, 8], [-2, 8], [-3, 7], [-3, 6]], [[-1, 8], [-2, 8], [-3, 8], [-4, 7]]] }, { body: '1.2/112/112/1112/1111', tails: [[[-1, 4], [-2, 3]], [[-1, 4], [-2, 4]]] }];

export function draw(name: Name) {
  const l: Layout = layouts[name], { w, h, horizon, far } = l, [mx, my, mr] = l.moon, [tx, size] = l.tree, [ground, rise, broad] = l.hill;
  // from the back to the front: the sky, the clouds, which pass over it, the land, and the leaves
  const sky = new Grid(w, h), clouds = new Grid(Math.round(w * 1.3), h, true), land = new Grid(w, h), leaves = new Grid(w, h), out = new Grid(w, h);

  // the sky, a little lighter round the moon. It stays dark until close to the horizon, so that white words can be read on it.
  // A pale band crosses it: high thin cloud at dusk, the Milky Way at night. It fades out at the very top, where the picture has to run
  // into the plain colour behind it when a page is taller
  const band = (x: number, y: number) => { const d = (y - horizon * 0.05 - (x - tx + w * 0.4) * 0.34) / (horizon * 0.2); return Math.exp(-d * d) * smooth(0.36, 0.75, fbm(x / 60 + y / 90, y / 34, 61)); };
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) sky.set(x, y, SKY + tone(Math.pow(Math.min(y, horizon) / horizon, 2.9) * 11.2 + 1.5 * Math.exp(-Math.max(0, Math.hypot(x - mx, y - my) - mr) / (mr * 0.55)) + (y < horizon * 0.8 ? band(x, y) * 1.5 * smooth(0, 16, y) : 0), x, y, 12, 0.55));
  const r = random(4), stars: { x: number; y: number; n: number; sky: number; bright: boolean; wide: boolean }[] = [];
  for (let i = 0; i < (w * horizon) / 800; i++) {
    const x = 1 + Math.floor(r() * (w - 2)), y = 1 + Math.floor(Math.pow(r(), 1.5) * horizon * 0.6), bright = r() < 0.28, n = y * w + x;
    if (Math.hypot(x - mx, y - my) < mr * 1.5 || sky.d[n] >= STAR || (i > (w * horizon) / 1300 && band(x, y) < 0.3)) continue;
    stars.push({ x, y, n, sky: sky.d[n], bright, wide: bright && r() < 0.3 });
    sky.d[n] = STAR + 1;
  }
  moon(sky, mx, my, mr, MOON);

  cloud(clouds, tx - 220 * far, horizon + 2, 220 * far, 44 * far, CLOUD, 6, 5, 0.8, -0.5);
  for (let x = tx - 470 * far, s = 13; x > -150 * far; x -= 300 * far, s += 9) cloud(clouds, x, horizon + 2, 280 * far, 32 * far, CLOUD, 6, s, 0.8, -0.5);
  for (let x = tx + 270 * far, s = 34; x < w * 1.3 - 150 * far; x += 280 * far, s += 9) cloud(clouds, x, horizon + 2, 260 * far, 38 * far, CLOUD, 6, s, -0.8, -0.5);
  streaks(clouds, mx - mr * 0.2, my + Math.round(mr * 0.47), mr * 3.2, Math.max(3, Math.round(mr / 9)), CLOUD + 2, 4, 3);
  streaks(clouds, mx + mr * 2.6, my - Math.round(mr * 0.3), mr * 2.2, Math.max(3, Math.round(mr / 8)), CLOUD + 2, 3, 8);
  streaks(clouds, tx - 150 * far, horizon - 62 * far, 150 * far, Math.max(3, Math.round(5 * far)), CLOUD + 2, 4, 12);

  // the mountains, each range darker and nearer, with mist at their feet; those of the first catch the light on one side
  const shore = Math.round(horizon + 9 * far), crest = (x: number) => ground - Math.exp(-(((x - tx) / broad) ** 2)) * rise + (noise(x / 40, 3, 2) - 0.5) * 5 * Math.min(1, far * 1.2);
  const peak = (x: number) => { const v = noise(x / (44 * far), 7, 71), k = noise(x / (17 * far), 9, 72), low = 1 - 0.75 * Math.exp(-(((x - tx - 20 * size) / (55 * size)) ** 2)); return horizon + (6 - low * 26 * (1 - Math.abs(v * 2 - 1)) ** 1.4 * 0.8 - low * 7 * (1 - Math.abs(k * 2 - 1))) * far; };
  for (let x = 0; x < w; x++) {
    const top = Math.round(peak(x)), low = Math.round(horizon + (3 - (fbm(x / (56 * far), 11, 31) - 0.4) * 26) * far);
    for (let y = top; y < shore; y++) land.set(x, y, RIDGE + tone(2.5 + (noise((x + (y - top) * 0.9) / (5.5 * far), 4, 73) > 0.52 ? 1 : 0) + smooth(top + 6 * far, shore - 5 * far, y) * 2.4, x, y, 6, 0.4));
    for (let y = low; y < shore; y++) land.set(x, y, RIDGE + tone(1.3 + smooth(low + 3 * far, shore, y) * 2.2, x, y, 6, 0.5));
    if (hash(x, 1, 74) < 0.5 && noise(x / (26 * far), 2, 75) > 0.42) pine(land, x, low + 1, Math.round((2 + hash(x, 2, 74) * 4) * Math.max(far, 0.7)), RIDGE + 1);
  }
  // the lake: the mountains upside down along the far side, then the glow over them, then the dark of the sky higher up
  const water: number[] = [];
  for (let x = 0; x < w; x++) for (let y = shore; y < Math.min(h, crest(x) + 3); y++) {
    const v = (y - shore) / (ground - shore);
    land.set(x, y, WATER + tone((v < 0.42 ? 0.9 + smooth(0.08, 0.42, v) * 3.6 : 4.5 - smooth(0.42, 1.1, v) * 2.6) + (noise(x / 13, y * 1.9, 76) - 0.5) * 1.7, x, y, 6, 0.35));
    water.push(y * w + x);
  }
  // the woods on the far shore
  for (let x = 0; x < w; x++) if (hash(x, 3, 77) < 0.62 && noise(x / (34 * far), 5, 78) > 0.4 && (x < l.house - 5 * far || x > l.house + 15 * far)) {
    const high = Math.round((3 + hash(x, 4, 77) * 7) * far * smooth(0.36, 0.62, noise(x / (34 * far), 5, 78)) + 1);
    pine(land, x, shore + 1, high, RIDGE);
    for (let i = 1; i < high * 0.7; i++) if (hash(x, i, 79) < 0.75) land.set(x + (i % 3 === 2 ? 1 : 0), shore + i, WATER + (i < high * 0.45 ? 0 : 1));
  }
  // a house among them, with its light on
  const hx = l.house, hs = far < 0.6 ? 0 : 1, roof = hs ? ['...111111..', '..11111111.', '.1111111111', '..22222222.', '..23322332.', '..23322332.', '..22222222.'] : ['.111.', '11111', '.232.', '.222.'];
  roof.forEach((row, j) => { for (let i = 0; i < row.length; i++) if (row[i] !== '.') land.set(hx + i, shore + 1 - roof.length + j, HOUSE + +row[i] - 1); });
  if (hs) land.rect(hx + 8, shore - 9, 2, 4, HOUSE);

  // the hill, with its flowers; the grass is darker under the tree, and lighter along the top, where the moon reaches it
  const flowers = meadow(land, crest, GRASS, 3, l.near, 100), swaying = flowers.filter((f) => f.size > 1), tones = [RED, DAISY, LAVENDER];
  const foot = crest(tx) + 5 * size, b = random(9);
  for (let x = 0; x < w; x++) for (let y = Math.floor(crest(x)) - 3; y < h; y++) {
    const n = y * w + x, c = land.d[n], d = y - crest(x);
    if (c < GRASS || c > GRASS + 5) continue;
    const under = 1 - Math.hypot((x - tx + 16 * size) / (92 * size), (y - foot - 7 * size) / (11 * size)), shine = d < 1.5 && noise(x / 9, 1, 80) > 0.3 && Math.abs(x - tx - 60 * size) < broad * 1.1;
    land.d[n] = under > 0 ? Math.max(GRASS, c - (under * 3 > hash(x, y, 81) + 0.4 ? 2 : 1)) : shine ? Math.min(GRASS + 6, c + 2) : c;
  }
  for (const f of flowers) if (f.size < 2) flower(land, f, tones, STEM);
  for (let i = 0; i < 90 * size; i++) { const x = tx + (b() + b() + b() - 1.7) * 90 * size, y = crest(x) + 2 + b() * b() * 24 * size; land.set(x, y, PETAL + (b() < 0.4 ? 1 : 0)); }

  // the tree: a trunk that forks three times, then its leaves in heaps, each lit from the moon
  const limb = (x: number, y: number, a: number, long: number, wide: number, forks: number) => {
    for (let i = 0; i < Math.round(long); i++) {
      // it broadens into its roots
      const half = (wide * (1 - (i / long) * 0.35)) / 2 + (forks === 3 ? Math.max(0, 5 * size - i) ** 1.5 * 0.5 : 0);
      for (let q = -half; q <= half; q++) {
        const side = q / Math.max(1, half), bark = noise((x + q) / 1.6, y / 5, 82);
        land.set(x + q, y, BARK + (side > 0.8 && half > 1.2 ? 4 : clamp(Math.round(side * 1.3 + 1.1 + (bark - 0.5) * 1.6), 0, 3)));
      }
      a += (b() - 0.5) * 0.1 + (Math.sin(a) > -0.35 ? (Math.cos(a) > 0 ? -0.06 : 0.06) : 0);
      x += Math.cos(a); y += Math.sin(a);
    }
    const arms = forks > 2 ? 3 : 2;
    if (forks) for (let i = 0; i < arms; i++) limb(x, y, a + (i - (arms - 1) / 2) * (0.75 + b() * 0.3), long * (0.62 + b() * 0.2), wide * 0.6, forks - 1);
  };
  limb(tx, foot, -1.57, 32 * size, 10 * size, 3);
  HEAPS.forEach(([dx, up, wide, high], s) => {
    const heap = new Grid(w, h), cx = tx + dx * size, base = foot - up * size, W = wide * size, H = high * size, has = (x: number, y: number) => x >= 0 && x < w && y >= 0 && y < h && heap.d[y * w + x];
    cloud(heap, cx, base, W, H, LEAF, 7, 40 + s, 0.75, -0.6);
    for (let y = Math.max(0, Math.floor(base - H * 1.4)); y < Math.min(h, base + 2); y++) for (let x = Math.max(0, Math.floor(cx - W * 0.65)); x < Math.min(w, cx + W * 0.65); x++) {
      const c = has(x, y), gap = noise(x / 3.2, y / 2.4, 40 + s), one = hash(x >> 1, y, 40 + s);
      // sky shows through at the edges, and the undersides hang unevenly
      if (!c || gap < 0.12 || (gap < 0.3 && !(has(x, y - 3) && has(x, y + 3) && has(x - 3, y) && has(x + 3, y))) || (y > base - 5 * size && noise(x / 5, 2, 40 + s) * 9 * size > base - y + 2)) continue;
      leaves.set(x, y, clamp(c + tuft(x, y, 90 + s, 6.5 * Math.max(0.7, size), 4.6 * Math.max(0.7, size)) + (one > 0.88 ? 1 : one < 0.1 ? -1 : 0), LEAF, LEAF + 7));
    }
  });
  // no loose leaves: whatever hangs in the air by itself goes
  const met = new Uint8Array(w * h);
  leaves.d.forEach((c, i) => {
    if (!c || met[i]) return;
    const piece = [i]; met[i] = 1;
    for (let k = 0; k < piece.length; k++) for (const n of [piece[k] - 1, piece[k] + 1, piece[k] - w, piece[k] + w]) if (leaves.d[n] && !met[n]) { met[n] = 1; piece.push(n); }
    if (piece.length < 160 * size) for (const n of piece) leaves.d[n] = 0;
  });
  const crown: number[] = [], blades: number[] = [];
  leaves.d.forEach((c, i) => { if (c) crown.push(i); });
  land.d.forEach((c, i) => { if (c >= GRASS && c < GRASS + 5 && i / w > horizon) blades.push(i); });
  // how readily each blade takes the light, a few squares of it at a time, so that patches of light have no edges
  const takes = Float32Array.from(blades, (n) => 0.04 + hash(n % w, Math.floor(n / w) >> 2, 26)), stirs = Float32Array.from(crown, (n) => 0.04 + hash((n % w) >> 1, Math.floor(n / w), 28));
  // when each square of the sky moves on to the next bit of cloud
  const turns = Float32Array.from({ length: w * shore }, (_, n) => hash(n % w, Math.floor(n / w), 27));
  const lake = water.filter((n) => land.d[n] >= WATER && land.d[n] < WATER + 5), top = Math.max(0, Math.floor(Math.min(...stars.map((s) => s.y), my - mr)));

  // a cat under the tree, looking at the moon
  const { body, tails } = CATS[size < 0.6 ? 1 : 0], rows = body.split('/'), kx = Math.round(tx + 25 * size), ky = Math.round(crest(kx)) - rows.length + 1;
  const cat = (t: number) => {
    rows.forEach((row, j) => { for (let i = 0; i < row.length; i++) if (row[i] !== '.') out.set(kx + i, ky + j, CAT + +row[i] - 1); });
    for (const [x, y] of tails[t % 9 > 7.6 && Math.floor(t * 3) % 2 ? 1 : 0]) out.set(kx + x, ky + y, CAT);
  };

  // petals leave the left side of the tree and come down across the meadow, each on its own way, over and over
  const p = random(21), petals = Array.from({ length: l.petals }, () => ({
    x: tx - (10 + p() * 75) * size, y: foot - (34 + p() * 62) * size, fast: 7 + p() * 6, fall: 1.5 + p() * 1.6, wave: 2 + p() * 4 * size, phase: p() * 60, big: p() < 0.45,
  }));
  const drift = (t: number) => petals.forEach((q, i) => {
    // how long one lasts: until it is on the grass, or out of the picture
    const long = Math.min((q.x + 4) / q.fast, (crest(Math.max(0, q.x - 160)) + 10 - q.y) / q.fall), age = (t + q.phase * (long / 60)) % long;
    const x = Math.floor(q.x - q.fast * age - Math.sin(age * 0.5 + i) * 3), y = Math.floor(q.y + q.fall * age + Math.sin(age * 0.8 + i * 2) * q.wave);
    if (y > crest(x) + 12 * far) return;
    out.set(x, y, PETAL + (i % 2));
    // the bigger ones turn over as they go
    if (q.big) { const turn = Math.floor(t * 2.5 + i) % 3; out.set(x + 1, y + (turn === 1 ? -1 : turn === 2 ? 1 : 0), PETAL + 1); }
  });

  // at dusk a few birds go home past the moon; at night fireflies come out over the grass, and now and then a star falls
  const clear = (x: number, y: number, words: Words[], near = 4) => !words.some(([a, c, d, e]) => x > a - near && x < d + near && y > c - 2 && y < e + 2);
  const birds = (t: number, words: Words[]) => {
    const way = w + 120, lead = (tx - 105 * far + t * 6) % way;
    for (let i = 0; i < 7; i++) {
      const row = Math.ceil(i / 2), x = Math.round(lead - row * 9 * Math.max(0.6, far) - hash(i, 1, 91) * 4), y = Math.round(horizon - (58 + (lead / way) * 34) * far + (i % 2 ? -1 : 1) * row * 4 * far + Math.sin(t * 0.7 + i) * 1.2);
      if (!clear(x, y, words, 6)) continue;
      const wing = [-1, 0, 1, 0][Math.floor(t * 5 + hash(i, 2, 91) * 4) % 4];
      out.set(x, y, BIRD); out.set(x - 1, y + (wing > 0 ? 0 : wing), BIRD); out.set(x + 1, y + (wing > 0 ? 0 : wing), BIRD);
      if (far > 0.6) { out.set(x - 2, y + wing, BIRD); out.set(x + 2, y + wing, BIRD); }
    }
  };
  const lights = Array.from({ length: Math.round(w / 32) }, (_, i) => { const x = hash(i, 5, 92) * w; return { x, y: crest(x) - 8 * size + hash(i, 6, 92) ** 1.4 * (h - crest(x)) * 0.8, slow: 3.5 + hash(i, 7, 92) * 4 }; });
  const fireflies = (t: number) => lights.forEach((f, i) => {
    const on = Math.sin((t / f.slow + hash(i, 8, 92)) * Math.PI * 2);
    if (on < 0.1) return;
    const x = Math.round(f.x + Math.sin(t * 0.21 + i * 2) * 9), y = Math.round(f.y + Math.sin(t * 0.33 + i) * 4);
    if (on > 0.75) for (const [a, c] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) out.set(x + a, y + c, FIREFLY + 1);
    out.set(x, y, FIREFLY + (on > 0.4 ? 0 : 1));
  });
  const falling = (t: number, words: Words[]) => {
    const turn = Math.floor(t / 19), age = (t % 19) - 11, x = hash(turn, 1, 93) * w, y = (0.12 + hash(turn, 2, 93) * 0.4) * horizon;
    if (age < 0 || age > 0.8) return;
    for (let i = 0; i < 16; i++) { const k = age * 62 - i, a = x - k, c = y + k * 0.45; if (k > 0 && clear(a, c, words) && Math.hypot(a - mx, c - my) > mr + 2) out.set(a, c, STAR + (i < 4 ? 0 : i < 10 ? 1 : 2)); }
  };

  /** Draws the moment `t` seconds in, at dusk or at night. The stars are all faint until it is known where the words are:
   *  those near words go, so that nobody reads them as full stops, and the bright ones shine. */
  const at = (t: number, night = false, words?: Words[]) => {
    out.d.set(sky.d);
    if (words) stars.forEach((s, i) => {
      if (sky.d[s.n] !== STAR + 1) return;
      const shines = s.bright && hash(i, Math.floor(t * 0.9 + i * 0.37), 5) < 0.88, open = clear(s.x, s.y, words);
      out.d[s.n] = open ? STAR + (shines ? 0 : 1) : s.sky;
      if (open && shines && s.wide) for (const n of [s.n - 1, s.n + 1, s.n - w, s.n + w]) out.d[n] = STAR + 2;
    });
    if (night) falling(t, words ?? []);
    // the clouds go by, a square every seven seconds, each part of them in its own time: all together they would jerk
    const W = clouds.w;
    for (let y = top; y < shore; y++) for (let x = 0, n = y * w; x < w; x++, n++) { const c = clouds.d[y * W + ((x + Math.floor(t * 0.15 + turns[n])) % W)]; if (c) out.d[n] = c; }
    if (!night) birds(t, words ?? []);
    for (let n = Math.floor(top) * w; n < out.d.length; n++) if (land.d[n]) out.d[n] = land.d[n];
    // light comes and goes on the lake, and lies under the window of the house
    for (const n of lake) { const x = n % w, y = (n / w) | 0; if (noise(x / 6 + y * 3.1, t * 0.45 + y * 1.7, 24) > 0.7) out.d[n]++; }
    for (let i = 1; i < 6 * far + 1; i++) if (i % 2 || Math.floor(t * 1.5 + i) % 3) out.set(hx + (hs ? 3 : 1) + (Math.floor(t * 1.2 + i * 1.7) % 2), shore + i, HOUSE + 2);
    if (hs) for (let i = 0; i < 9; i++) { const up = (t * 1.6 + i * 1.6) % 14.4; if (up < 12 || i % 2) out.set(hx + 8 - up * 0.35 - Math.sin(up * 0.6 + t * 0.3) * 0.8, shore - 10 - up, HOUSE + 3); }
    // light from between the clouds wanders over the grass the way they go, about two and a half squares a second: any faster is restless
    const glow: number[] = [], cols = Math.ceil(w / 4);
    blades.forEach((n, i) => { const x = n % w, y = (n / w) | 0, k = (y >> 1) * cols + (x >> 2); if ((glow[k] ??= smooth(0.48, 0.9, noise(x / 90 + t * 0.028, y / 24, 25))) > takes[i]) out.d[n]++; });
    cat(t);
    // the wind stirs the leaves as slowly as the light crosses the grass, and bends the flowers now and then
    crown.forEach((n, i) => { const c = leaves.d[n]; out.d[n] = c < LEAF + 7 && c > LEAF && smooth(0.48, 0.9, noise((n % w) / 24 + t * 0.1, n / w / 13, 23)) > stirs[i] ? c + 1 : c; });
    drift(t);
    for (const f of swaying) flower(out, f, tones, STEM, noise(f.x / 70 + t * 0.12, f.y / 40, 15) > 0.62 ? -1 : 0);
    if (night) fireflies(t);
    return out.d;
  };
  return { w, h, at, out: out.d };
}
