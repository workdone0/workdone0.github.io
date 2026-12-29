import rss from '@astrojs/rss';
import type { APIContext } from 'astro';
import { getPosts } from '../lib/posts.ts';
import { site } from '../site.ts';

export async function GET(context: APIContext) {
  const posts = await getPosts();
  return rss({
    title: site.name, description: site.intro, site: context.site!,
    items: posts.map((p) => ({ title: p.title, description: p.description, pubDate: p.date, link: `/${p.id}/` })),
  });
}
