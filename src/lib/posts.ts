import { getCollection, type CollectionEntry } from 'astro:content';
import { site } from '../site.ts';
import { weave, words, type Weave } from './weave.ts';

type Entry = CollectionEntry<'posts'>;
const newest = (a: Entry, b: Entry) => +b.data.date - +a.data.date;
const path = (tag: string) => tag.split('/').map((t) => t.trim()).filter(Boolean);
const slug = (name: string) => name.toLowerCase().replace(/[^\p{L}\p{N}]+/gu, '-').replace(/^-|-$/g, '');
const isFeatured = (tag: string) => slug(tag) === 'featured';

const entries = async () => (await getCollection('posts', (p) => import.meta.env.DEV || !p.data.draft)).sort(newest);

/** The homepage: up to eight articles tagged Featured, newest first. With none tagged, simply the newest. */
export async function getFeatured() {
  const list = await entries(), featured = list.filter((p) => p.data.tags.some(isFeatured));
  return { heading: featured.length ? 'Featured' : 'Latest', posts: (featured.length ? featured : list.filter((p) => !p.data.draft)).slice(0, 8) };
}

const likeness = (w: Weave, a: number, b: number) => {
  let sum = 0;
  for (let i = 0; i < w.parts[a]; i++) for (let j = 0; j < w.parts[b]; j++) sum += w.at(w.from[a] + i, w.from[b] + j);
  return sum / (w.parts[a] * w.parts[b]);
};

export async function getPosts() {
  const list = await entries(), posts = list.map((entry) => ({ entry, id: entry.id, ...entry.data })), w = weave(list.map((p) => p.body ?? ''));
  return posts.map((post, i) => {
    // the next one in its tag when the tag has an order, otherwise the article that shares the most with this one
    const series = post.order === undefined ? [] : posts.filter((p) => p.order !== undefined && p.tags[0] === post.tags[0]).sort((a, b) => a.order! - b.order!);
    const near = posts.map((_, j) => j).filter((j) => j !== i && posts[j].draft === post.draft).sort((a, b) => likeness(w, i, b) - likeness(w, i, a))[0];
    return {
      ...post,
      minutes: Math.max(1, Math.round(words(post.entry.body ?? '').length / 220)),
      trails: post.tags.filter((t) => !isFeatured(t)).map((t) => path(t).map((name, d, all) => ({ name, href: `/articles/#${all.slice(0, d + 1).map(slug).join('/')}` }))),
      next: series[series.indexOf(post) + 1] ?? posts[near],
    };
  });
}

export interface Tag { name: string; id: string; tags: Tag[]; posts: Entry[]; count: number }

/** Every tag with the tags and articles inside it. An article can sit in several places. */
export async function getTags() {
  const list = await entries(), root: Tag = { name: '', id: '', tags: [], posts: [], count: 0 };
  for (const post of list) {
    const tags = post.data.tags.filter((t) => !isFeatured(t));
    for (const tag of tags.length ? tags : ['Other']) {
      let at = root;
      for (const name of path(tag)) {
        const id = `${at.id && `${at.id}/`}${slug(name)}`;
        let next = at.tags.find((t) => t.id === id);
        if (!next) at.tags.push((next = { name, id, tags: [], posts: [], count: 0 }));
        at = next;
      }
      if (!at.posts.includes(post)) at.posts.push(post);
    }
  }
  const order = site.tagOrder.map((t) => path(t).map(slug).join('/'));
  const place = (t: Tag) => (order.includes(t.id) ? order.indexOf(t.id) : t.id === 'other' ? Infinity : order.length);
  const settle = (t: Tag): Set<Entry> => {
    t.tags.sort((a, b) => place(a) - place(b) || a.name.localeCompare(b.name));
    t.posts.sort((a, b) => (a.data.order ?? Infinity) - (b.data.order ?? Infinity) || newest(a, b));
    const all = new Set([...t.posts, ...t.tags.flatMap((k) => [...settle(k)])]);
    t.count = all.size;
    return all;
  };
  settle(root);
  return { root, newest: list.find((p) => !p.data.draft) ?? list[0] };
}

export const day = (d: Date) => d.toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' });
