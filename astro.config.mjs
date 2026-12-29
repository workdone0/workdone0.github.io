import { defineConfig } from 'astro/config';
import sitemap from '@astrojs/sitemap';
import { unified } from '@astrojs/markdown-remark';
import remarkMath from 'remark-math';
import rehypeKatex from 'rehype-katex';
import { site } from './src/site.ts';

// the picture at the top of an article loads straight away, the rest when they are close
const firstImage = () => (tree) => {
  const find = (n) => (n.tagName === 'img' ? n : n.children?.map(find).find(Boolean));
  const top = tree.children.filter((n) => n.type === 'element')[0], img = top && find(top);
  if (img) Object.assign(img.properties, { loading: 'eager', fetchpriority: 'high' });
};

export default defineConfig({
  site: site.url,
  trailingSlash: 'always',
  integrations: [sitemap()],
  devToolbar: { enabled: false },
  build: { inlineStylesheets: 'always' },
  image: { layout: 'constrained' },
  markdown: {
    processor: unified({ remarkPlugins: [remarkMath], rehypePlugins: [rehypeKatex, firstImage] }),
    shikiConfig: { themes: { light: 'github-light-high-contrast', dark: 'github-dark-high-contrast' }, defaultColor: false },
  },
});
