# workdone0.dev

My personal website: a hand-drawn ride on a Royal Enfield Classic 350, from morning to night, with a few notes about me, my projects and my hobbies along the way.

Built with [Astro](https://astro.build/). Plain SVG, CSS and a little JavaScript, no animation libraries. Deployed to GitHub Pages.

## Development

```bash
npm install
npm run dev     # http://localhost:4321
npm run build
```

## Updating things

- **Résumé:** replace `public/resume.pdf` with the new file (keep the name) and push. The site links to `/resume.pdf`.
- **Writing:** the latest three posts come from `src/data/writings.json`, which the deploy workflow refreshes from Substack (`npm run sync:writings` does it locally).
- **The ride:** everything lives in `src/pages/index.astro`. Each note along the road is an `<article class="card">` whose `data-x` is its position on the road.

## License

MIT. See [LICENSE](LICENSE).
