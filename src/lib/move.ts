// Keeps the picture moving, twelve pictures a second, as pixel art has always moved: petals, wind in the leaves, light on the lake
// and, slowly, on the grass, clouds, stars, birds at dusk and fireflies at night. It rests when it is out of view, and stays still for people who asked for less motion.
import { isDark } from './mode.ts';
import { bayer, rgb } from './pixels.ts';
import { colours, draw, layouts, type Name, type Words } from './scene.ts';

const EVERY = 1000 / 12, TURN = 1300;
const packed = (list: string[]) => Uint32Array.from(list, (c) => { const [r, g, b] = rgb(c); return (255 << 24 | b << 16 | g << 8 | r) >>> 0; });

export function move(canvas: HTMLCanvasElement) {
  const box = canvas.parentElement!, still = matchMedia('(prefers-reduced-motion:reduce)');
  const dusk = packed(colours.dusk), night = packed(colours.night), brush = canvas.getContext('2d', { alpha: false })!;
  let name: Name | undefined, scene: ReturnType<typeof draw>, words: Words[] = [], image: ImageData, squares: Uint32Array;
  let dark = isDark() ? 1 : 0, time = 0, last = 0, drawn = 0, seen = true, due = 0;

  /** The stylesheet decides which picture goes with this window; this one follows it. */
  const fit = () => {
    const w = Number(getComputedStyle(box).getPropertyValue('--w')), now = (Object.keys(layouts) as Name[]).find((n) => layouts[n].w === w)!;
    if (now !== name) {
      name = now; scene = draw(name);
      canvas.width = scene.w; canvas.height = scene.h;
      image = brush.createImageData(scene.w, scene.h); squares = new Uint32Array(image.data.buffer);
    }
    words = read(); paint();
    canvas.classList.add('on');
  };
  /** Where the words over the picture are, in squares of the picture. */
  const read = () => {
    const b = canvas.getBoundingClientRect(), k = scene.w / b.width, found: Words[] = [];
    const texts = document.createTreeWalker(box.parentElement!, NodeFilter.SHOW_TEXT), range = document.createRange();
    while (texts.nextNode()) { range.selectNodeContents(texts.currentNode); for (const l of range.getClientRects()) found.push([(l.left - b.left) * k, (l.top - b.top) * k, (l.right - b.left) * k, (l.bottom - b.top) * k]); }
    return found;
  };
  const paint = () => {
    const { w, h, out } = scene;
    scene.at(time, dark > 0.5, words);
    if (dark === 0 || dark === 1) { const c = dark ? night : dusk; for (let i = 0; i < out.length; i++) squares[i] = c[out[i]]; }
    // night falls from the top of the sky, square by square, and morning comes back up the same way
    else for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) squares[y * w + x] = (dark * 1.02 > (y / h) * 0.62 + bayer(x, y) * 0.38 ? night : dusk)[out[y * w + x]];
    brush.putImageData(image, 0, 0);
  };
  const step = (now: number) => {
    due = 0;
    const goal = isDark() ? 1 : 0, gone = now - last, turning = dark !== goal;
    last = now;
    if (turning) dark = still.matches ? goal : Math.min(1, Math.max(0, dark + (goal ? gone : -gone) / TURN));
    if (!still.matches) time += Math.min(100, gone) / 1000;
    if (now - drawn >= EVERY - 4 && !still.matches) {
      drawn = now;
      paint();
    } else if (turning) paint();
    go();
  };
  const go = () => { if (!due && seen && (!still.matches || dark !== (isDark() ? 1 : 0))) due = requestAnimationFrame(step); };
  /** from a rest: the time spent resting does not count */
  const wake = () => { if (!due) last = performance.now(); go(); };

  fit();
  new IntersectionObserver(([e]) => { seen = e.isIntersecting; wake(); }).observe(box);
  new MutationObserver(wake).observe(document.documentElement, { attributeFilter: ['data-mode'] });
  matchMedia('(prefers-color-scheme:dark)').addEventListener('change', wake);
  still.addEventListener('change', wake);
  addEventListener('resize', fit);
}
