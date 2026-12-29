// Email links open the reader's email program. Many people have none, and then the browser does nothing at all,
// so a click also copies the address and says so next to the link.
const note = document.querySelector<HTMLElement>('.note')!;
let done: ReturnType<typeof setTimeout> | undefined;

document.addEventListener('click', async (e) => {
  const link = (e.target as Element).closest<HTMLAnchorElement>('a[href^="mailto:"]');
  if (!link) return;
  const address = decodeURIComponent(link.pathname);
  let copied = true;
  try { await navigator.clipboard.writeText(address); } catch { copied = false; } // not allowed: the address is still there to read
  note.textContent = copied ? `Copied ${address}` : address;
  // below a link in a menu, above any other, so that it covers no links, and never past the edge
  const at = link.getBoundingClientRect(), below = link.closest('nav');
  note.style.left = `${Math.max(12, Math.min(at.left, document.documentElement.clientWidth - note.offsetWidth - 12)) + scrollX}px`;
  note.style.top = `${(below ? at.bottom + 8 : at.top - note.offsetHeight - 10) + scrollY}px`;
  note.classList.add('on');
  clearTimeout(done);
  done = setTimeout(() => note.classList.remove('on'), 5000);
});
