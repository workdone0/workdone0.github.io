# Shubham Kumar

My site: a short introduction, my articles, and where to find me. Built with [Astro](https://astro.build).

```bash
npm install      # once
npm run dev      # http://localhost:4321, drafts included
npm run build    # writes the finished site to dist/, drafts left out
```

## Write an article

Make a folder in `src/content/posts`. Its name becomes the address: `my-article` is served at `/my-article/`.
Put its images in the same folder, and the text in `index.md`:

```md
---
title: "My article"
description: "One sentence, shown under the title on the homepage and in link previews."
date: 2027-01-20
tags:
  - Maths / Maths for ML / Linear algebra
  - Featured
order: 1             # optional: its place within the tag, for articles meant to be read in a row
cover: ./cover.jpg   # optional, for link previews
draft: true          # optional: visible with npm run dev, never published
---
```

### Tags

Tags are the headings on the Articles page, and a slash puts one tag inside another, as deep as you like. Writing a new tag
is enough to create it; it disappears when no article uses it.

- An article can have several tags and then shows up in each place.
- `Featured` is special: it puts the article on the homepage (the newest eight) and is never shown as a tag.
  With nothing featured, the homepage shows your newest articles under "Latest" instead.
- Articles in a tag go newest first, unless they have an `order`. With an `order`, "Read next" leads to the next one.
- The order of the tags themselves is `tagOrder` in `src/site.ts`.
- Folders inside `posts` are only for tidiness: `posts/maths/my-article` is still served at `/my-article/`.

Maths works in the text: `$a^2 + b^2$` inline, or between `$$` lines. So do code blocks. For money, write `\$5`, or two prices
in one paragraph turn into a formula.

## The picture

A red tree on a hill of poppies by a lake, under a full moon, in pixel art: at dusk in light mode and at night in dark mode. The homepage
shows it in full; the other pages have a low view of it at the top. On article pages it keeps still, so nothing moves while someone reads.

- It is one drawing with two sets of colours, not two pictures. `src/lib/scene.ts` draws it in numbers, and each number has a dusk colour
  and a night colour. To change a colour, change it in the list near the top of that file; to move the moon, the tree, the
  hill or the house, change `layouts` just above it.
- `src/lib/pixels.ts` is the kit it is drawn with: clouds, pines, grass, flowers, tufts of leaves and the soft checked edges between
  colours. `src/lib/moon.ts` is the real moon brought down to 96 by 96 squares, from [a photo](https://unsplash.com/photos/green-mountain-during-night-time-JkdJ4cSQi0I)
  by Adi Ulici, free to use under the [Unsplash License](https://unsplash.com/license).
- The site build draws the still pictures (`src/pages/scene`), 15 to 50 KB each, including the one people see when a link is shared. An
  article shows its `cover` instead, if it has one.
- `src/lib/move.ts` takes over from the still picture once the page has loaded, twelve pictures a second: petals, wind in the leaves,
  light on the lake and, slowly, on the grass, clouds, a cat's tail, birds at dusk, fireflies and a falling star at night. It rests when it is out of view,
  and nothing moves for people who asked for less motion. Stars, birds and the falling star keep away from the words.
- `src/components/Scene.astro` puts it on a page and picks the size of the squares, so that they always cover whole pixels of the screen.

## Read next

At the end of an article comes the one closest to it, unless its tag has an order. When the site is built, `src/lib/weave.ts` cuts every
article into short passages and compares each one with all the others; the more words two articles share, the closer they are.

## Light and dark

The site follows the reader's device until they use the switch in the header; their choice is remembered on that device. Colours
are written as `light-dark(light, dark)`, nearly all of them in `src/styles/global.css`, and `src/lib/mode.ts` does the switching.

## Email link

"Email", under "Say hello" at the foot of every page, opens the reader's email program. Many people have none set up, and then a
click would do nothing, so `src/lib/mail.ts` also copies the address and says so next to the link.

## Resume

The text is `resume/resume.html`. After changing it, run `npm run resume` (it needs Chrome) to remake `public/resume.pdf`, the file
people download from the site, and check that it still fits one page. It is kept plain so that applicant tracking systems can read it;
the note at the top of the file says what to keep in mind.

## Put it online

`.github/workflows/deploy.yml` builds the site and publishes it on GitHub Pages after every push to `main`. The domain is set in the
repository, under Settings, Pages.

## Change things

- Introduction, projects, links and domain: `src/site.ts`
- Fonts: the first lines of `src/styles/global.css`. [Paper Mono](https://paper.design/mono) is used for everything except the text of an
  article, which is in CMU Concrete because it has italics. Both are free to use; their licences are beside them in `src/fonts`.
- Colours: `src/styles/global.css`
