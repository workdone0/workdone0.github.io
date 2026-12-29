// How "Read next" finds its article. Each article is cut into short overlapping passages, every passage is
// compared with every other one, and the more words two passages share, the closer they are.

const STOP = new Set(('a an and are as at be been but by can could did do does for from had has have he her his how i if in ' +
  'into is it its itself just like me more most my no not of on one only or other our out over own same she so some than that ' +
  'the their them then there these they this those to too up very was we were what when where which while who why will with ' +
  'would you your don doesn didn isn aren wasn weren won ve ll re').split(' '));

/** Plain words of a markdown body, without links, images, code, formulas and tags. */
export const plain = (md: string) => md
  .replace(/```[\s\S]*?```/g, ' ').replace(/\$\$[\s\S]*?\$\$|\$[^$\n]+\$/g, ' ').replace(/!\[[^\]]*\]\([^)]*\)/g, ' ').replace(/<figcaption>.*?<\/figcaption>/gs, ' ')
  .replace(/\]\([^)]*\)/g, ' ').replace(/<[^>]+>/g, ' ');
export const words = (md: string) => plain(md).toLowerCase().match(/\p{L}[\p{L}\p{N}]*/gu) ?? [];
const stem = (w: string) => w.replace(/(ing|ed|ies|es|s|ly|al)$/, '').slice(0, 6);

/** Longer articles get more passages, but only by the square root, so a short one still has room. */
export const passages = (count: number) => Math.max(21, Math.round(Math.sqrt(count)));

export interface Weave { size: number; from: number[]; parts: number[]; at(i: number, j: number): number }

export function weave(bodies: string[]): Weave {
  const vectors: Map<string, number>[] = [], owner: number[] = [], from: number[] = [], parts: number[] = [];
  bodies.forEach((body, k) => {
    // a passage reaches 26 words each way, less in a very short article, where they would all be the same one
    const all = words(body), n = passages(all.length), step = all.length / n, reach = Math.max(Math.min(26, all.length / 8), step * 1.5);
    from.push(vectors.length); parts.push(n);
    for (let p = 0; p < n; p++) {
      const mid = (p + 0.5) * step, v = new Map<string, number>();
      for (let w = Math.max(0, Math.ceil(mid - reach)); w < Math.min(all.length, mid + reach); w++) {
        if (STOP.has(all[w]) || all[w].length < 3) continue;
        const near = 1 - Math.abs(w - mid) / reach;
        v.set(stem(all[w]), (v.get(stem(all[w])) ?? 0) + near);
      }
      vectors.push(v); owner.push(k);
    }
  });
  const size = vectors.length, seen = new Map<string, number>();
  for (const v of vectors) for (const w of v.keys()) seen.set(w, (seen.get(w) ?? 0) + 1);
  for (const v of vectors) {
    let sum = 0;
    for (const [w, x] of v) { const y = Math.sqrt(x) * Math.log(size / seen.get(w)!) ** 0.8; v.set(w, y); sum += y * y; }
    const len = Math.sqrt(sum) || 1;
    for (const [w, x] of v) v.set(w, x / len);
  }
  const m = new Float64Array(size * size);
  for (let i = 0; i < size; i++) for (let j = i; j < size; j++) {
    let dot = 0;
    for (const [w, x] of vectors[i]) dot += x * (vectors[j].get(w) ?? 0);
    m[i * size + j] = m[j * size + i] = dot;
  }
  // spread the values by rank, so close passages stand out whatever the texts are
  const sorted = Float64Array.from(m).sort(), zero = sorted.findIndex((x) => x > 1e-6);
  const rank = (x: number) => {
    let a = 0, b = sorted.length;
    while (a < b) { const c = (a + b) >> 1; sorted[c] < x ? (a = c + 1) : (b = c); }
    return Math.max(0, (a - zero) / (sorted.length - zero));
  };
  const value = m.map((x) => (x > 1e-6 ? 0.7 * rank(x) ** 5 + 0.3 * Math.min(1, x) ** 0.6 : 0));
  return { size, from, parts, at: (i, j) => value[i * size + j] };
}
