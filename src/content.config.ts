import { defineCollection } from 'astro:content';
import { glob } from 'astro/loaders';
import { z } from 'astro/zod';

export const collections = {
  posts: defineCollection({
    loader: glob({ pattern: '**/index.md', base: './src/content/posts', generateId: ({ entry }) => entry.split('/').at(-2)! }),
    schema: ({ image }) => z.object({
      title: z.string(),
      description: z.string(),
      date: z.coerce.date(),
      /** nested with slashes, 'Maths / Maths for ML / Linear algebra'; 'Featured' puts it on the homepage */
      tags: z.array(z.string()).default([]),
      /** place within its tag, for articles meant to be read in a row */
      order: z.number().optional(),
      cover: image().optional(),
      draft: z.boolean().default(false),
    }),
  }),
};
