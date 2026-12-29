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
export function modeSwitch(button: HTMLElement) {
  let done: ReturnType<typeof setTimeout> | undefined;
  button.addEventListener('click', () => {
    if (matchMedia('(prefers-reduced-motion:reduce)').matches) return flip();
    root.classList.add('turning');
    // a moving picture turns to night by itself, square by square, while the page changes colour round it
    if (document.querySelector('.scene canvas.on')) { flip(); clearTimeout(done); done = setTimeout(() => root.classList.remove('turning'), 1300); }
    else if (document.startViewTransition) document.startViewTransition(flip).finished.finally(() => root.classList.remove('turning'));
    else { flip(); root.classList.remove('turning'); }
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
