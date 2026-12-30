// Draws every picture on the site: npm run draw. The big ones are drawn side by side, one process each, and all of it takes under a minute.
import { spawn } from 'node:child_process'; import { mkdir, writeFile } from 'node:fs/promises'; import { fileURLToPath } from 'node:url';
import sharp from 'sharp';
import { crayons, layouts, scene } from './scene.mjs'; import * as bits from './bits.mjs';
const pictures = new URL('../../src/pictures/', import.meta.url), open = new URL('../../public/', import.meta.url), path = (name, base = pictures) => fileURLToPath(new URL(name, base));
/** how wide each one is saved, and how much detail it keeps: more in the small ones, where it shows */
const sizes = { wide: [[1440, 50], [2160, 44], [2880, 36]], tall: [[1080, 44]], strip: [[1440, 50], [2880, 40]] };
const pixels = (s, page) => { const B = [1, 3, 5].map((i) => parseInt(page.slice(i, i + 2), 16)), out = Buffer.alloc(s.w * s.h * 3); for (let i = 0; i < s.w * s.h; i++) for (let k = 0; k < 3; k++) out[i * 3 + k] = B[k] + (255 * Math.min(1, Math.max(0, s.c[i * 3 + k])) - B[k]) * s.a[i]; return sharp(out, { raw: { width: s.w, height: s.h, channels: 3 } }); };
const small = async (s, name, width) => pixelsClear(s).resize({ width }).webp({ quality: 72, alphaQuality: 70 }).toFile(path(name));
const pixelsClear = (s) => { const out = Buffer.alloc(s.w * s.h * 4); for (let i = 0; i < s.w * s.h; i++) { for (let k = 0; k < 3; k++) out[i * 4 + k] = 255 * Math.min(1, Math.max(0, s.c[i * 3 + k])); out[i * 4 + 3] = 255 * Math.min(1, s.a[i]); } return sharp(out, { raw: { width: s.w, height: s.h, channels: 4 } }); };

const [, , name, time] = process.argv;
if (name) {
  const whole = await pixels(scene(name, time), crayons[time].page).png().toBuffer();
  await Promise.all(sizes[name].map(([width, quality]) => sharp(whole).resize({ width }).avif({ quality, effort: 4 }).toFile(path(`${name}-${time}-${width}.avif`))));
  // the picture people see when a link is shared
  if (name === 'wide' && time === 'dusk') await sharp(whole).resize({ width: 1200 }).extract({ left: 0, top: 10, width: 1200, height: 630 }).jpeg({ quality: 82, mozjpeg: true }).toFile(path('card.jpg', open));
} else {
  await mkdir(pictures, { recursive: true });
  const one = (...args) => new Promise((done, fail) => spawn(process.execPath, [fileURLToPath(import.meta.url), ...args], { stdio: 'inherit' }).on('exit', (code) => (code ? fail(new Error(`${args.join(' ')} was not drawn`)) : done())));
  const icon = await pixels(bits.icon(), '#3a3f78').png().toBuffer();
  await Promise.all([
    ...Object.keys(layouts).flatMap((n) => Object.keys(crayons).map((t) => one(n, t))),
    bits.grain(256, .3).webp({ quality: 1, alphaQuality: 45 }).toFile(path('grain.webp')),
    small(bits.underline('#d9542f'), 'stroke-orange.webp', 600), small(bits.underline('#fff3d6'), 'stroke-cream.webp', 600), small(bits.underline('#f2a05a'), 'stroke-gold.webp', 600),
    small(bits.petal(), 'petal.webp', 80), small(bits.firefly(), 'firefly.webp', 48), small(bits.half(), 'half.webp', 80),
    sharp(icon).resize(96).png({ palette: true, colours: 64 }).toFile(path('favicon.png', open)), sharp(icon).resize(180).png({ palette: true, colours: 128 }).toFile(path('apple-touch-icon.png', open)),
  ]);
}
