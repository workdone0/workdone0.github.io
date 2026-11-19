import { defineConfig } from 'astro/config'
import sitemap from '@astrojs/sitemap'

// https://docs.astro.build/en/reference/configuration-reference/
export default defineConfig({
  site: 'https://workdone0.dev',
  integrations: [sitemap()],
})
