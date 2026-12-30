// Light or dark: what the reader chose with the switch, otherwise what their device is set to.
const root = document.documentElement, device = matchMedia('(prefers-color-scheme:dark)');
export const isDark = () => (root.dataset.mode ? root.dataset.mode === 'dark' : device.matches);

// the browser's own bars: the page says which colour goes with which mode
const bars = [...document.querySelectorAll<HTMLMetaElement>('meta[name=theme-color]')], [light, dark] = bars.map((m) => m.content);

const tell = () => {
  document.querySelectorAll<HTMLElement>('.mode').forEach((b) => { b.title = b.ariaLabel = `Switch to ${isDark() ? 'light' : 'dark'} mode`; });
  bars.forEach((m) => { m.content = isDark() ? dark : light; });
};
const flip = () => {
  const next = isDark() ? 'light' : 'dark';
  // choosing what the device already has means following the device again
  const same = (next === 'dark') === device.matches;
  if (same) delete root.dataset.mode; else root.dataset.mode = next;
  try { if (same) localStorage.removeItem('mode'); else localStorage.setItem('mode', next); } catch { /* storage is blocked: it lasts for this page */ }
  tell();
};
/** Fetches the picture of the other mode, so that switching never shows an empty sky. */
let coming: Promise<unknown> | undefined;
const warm = () => (coming ??= Promise.all([...document.querySelectorAll('.scene')].map((s) => {
  const style = getComputedStyle(s), [now, other] = isDark() ? ['night', 'dusk'] : ['dusk', 'night'];
  // the browser has already chosen the shape and size: ask for the same one of the other mode
  const shape = ['-tall', '-large', ''].find((end) => style.getPropertyValue(`--${now}${end}`).trim() && same(style.backgroundImage, style.getPropertyValue(`--${now}${end}`))) ?? '';
  const set = style.getPropertyValue(`--${other}${shape}`), choices = [...set.matchAll(/url\(["']?([^"')]+)["']?\)\s*([\d.]*)/g)].map((m) => [m[1], Number(m[2]) || 1] as const);
  const image = new Image(); image.src = (choices.find(([, x]) => x >= devicePixelRatio) ?? choices.at(-1)!)[0];
  return image.decode().catch(() => {});
})));
const names = (css: string) => [...css.matchAll(/[\w-]+\.[\w-]+\.avif|[\w-]+\.avif/g)].map((m) => m[0]).join();
const same = (shown: string, wanted: string) => names(shown) === names(wanted);

export function modeSwitch(button: HTMLElement) {
  for (const sign of ['pointerenter', 'focus', 'touchstart']) button.addEventListener(sign, warm, { passive: true });
  button.addEventListener('click', async () => {
    await Promise.race([warm(), new Promise((go) => setTimeout(go, 1200))]);
    coming = undefined;
    if (!document.startViewTransition || matchMedia('(prefers-reduced-motion:reduce)').matches) return flip();
    root.classList.add('turning');
    const turn = document.startViewTransition(flip);
    turn.ready.catch(() => {}); // a second click cuts the first one short
    turn.finished.finally(() => root.classList.remove('turning'));
  });
  device.addEventListener('change', tell);
  // coming back to a page the browser had kept, after switching on another one
  addEventListener('pageshow', (e) => {
    if (!e.persisted) return;
    try { const saved = localStorage.getItem('mode'); if (saved) root.dataset.mode = saved; else delete root.dataset.mode; } catch { /* nothing saved */ }
    tell();
  });
  tell();
}
