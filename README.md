The TrailsBI website, built with [Eleventy](https://www.11ty.dev/) and served by GitHub Pages at https://trailsbi.com

The tool lives at https://github.com/trailsbi/trailsbi

## Work on the site

Needs Node 24 and a checkout of the tool next to this one (`../trailsbi`), which the site reads its version and changelog from.

```
npm ci
npm run build          # writes _site/
npm run serve          # serves _site/ at http://127.0.0.1:8080/
npm run build:drafts   # also builds draft pages (draft: true), for review only
```

Checks:

```
npm test               # build output: structure, metadata, quotes, drafts
npm run test:browser   # Playwright: phone widths, accessibility, no external requests
node tools/check-links.mjs
npm run shots -- /some/page/   # screenshots in .shots/ at 390, 768 and 1440 px, light and dark
npm run og             # re-renders src/img/og/*.png (problem page social images) after editing src/_data/questions.json
```

## Changelog images

Every visual change in the tool's `CHANGELOG.md` has an image on `/changelog/`. Before a release, go through its entries: a new view, control, page or layout, or a changed look, needs one. Changes to rules, commands or files don't.

1. Build the page with the version that brought the change, on Microsoft's samples, and take a 1600 px wide JPEG under 220 KB that shows the change.
2. Save it in `src/img/changelog/` and add it to `src/_data/changelogImages.json`: `version`, `start` (the words the entry starts with, title included), `file`, `alt`, `width` and `height`.
3. Run `python tools/phone-images.py`, then `npm run build` and `npm test`.

## Where things are

- `DESIGN.md`: the visual system. Colours, type, spacing and components; every page follows it.
- `src/`: pages (Markdown and Nunjucks), `_data/` (site facts, verified quotes, roadmap, icons), `_includes/` (layouts and components), `assets/` (CSS, JS, fonts).
- `src/samples/live/`: generated TrailsBI reports, copied byte for byte. Never edit them.
- `src/_data/quotes.json`: every community quote on the site. Only quotes checked on the live page go in.
- `src/_data/roadmap.yml`: the public roadmap.
- `lib/markdown-copy.js`: the Markdown copy of each page for agents (`/setup/` gets `/setup.md`), written after the build, linked from each page's head and listed in `llms.txt`.
- `tools/sync-icons.mjs`: refreshes `src/_data/icons.json` from the tool's icons and colours.
- `docs/superpowers/`: the redesign's design document and plan (not published).

Pushing to `main` builds, checks and deploys the site (`.github/workflows/pages.yml`). It also rebuilds daily to pick up new tool releases.
