# TrailsBI website design system (2.0)

Since TrailsBI 2.0 the site and the tool share one design system. The site follows the 2.0 site boards
(home, Scan, Lineage, Diff and the 18 reading layouts) and the tool's own pages; the site's own content and
real facts win over any mockup text.

## Where it comes from

- **The design system** is its own private repo, trailsbi/trailsbi-design-system, checked out next to this
  one (or at `TRAILSBI_DESIGN_DIR`). `tools/sync-design-system.mjs` copies its `assets/trailsbi.css` byte for
  byte to `src/assets/css/trailsbi.css`; `tests/css.test.mjs` checks the two match where that checkout
  exists (CI has none, so there it skips). Never edit the copy: change the design system and sync.
- **Tokens** are the `--tb-` custom properties and **components** the `tb-` classes in `trailsbi.css`.
  `src/assets/css/tokens.css` is a bridge: the older names (`--paper`, `--ink`, `--line`, `--teal`, `--t-*`,
  `--sans`, `--display`, `--mono`) point at `--tb-` tokens, so older rules follow the 2.0 colours. New rules
  use `--tb-` tokens directly. A test fails on any raw colour outside the design system.

## Themes

Light is the default; dark follows `prefers-color-scheme`, or the footer's Appearance switch, which
`src/assets/js/theme.js` stores and sets as `data-theme` on `<html>` before the page draws.
`data-icons="mono"` turns the item-type colours grey, as in the tool. Product pictures have a light and a
dark copy (`src/_data/screens.json`); the dark one shows when the page is dark.

## Type

Inter for text, Plus Jakarta Sans (800) for headlines and big numbers, JetBrains Mono for code, all served
from `src/assets/fonts/` as latin subsets (licences in `OFL.txt`). Ligatures are off in code, so `--` stays
two characters. Reading pages: headline 44px, lead 19px, section heads 24px bold, text 16px at 1.65 to 1.7.

## Page types

- **Selling pages** (home, /scan/, /lineage/, /diff/): `src/index.njk` and `src/components.njk` with
  `src/assets/css/v2.css` (`h-` and `p-` classes): the product window with its switch, feature rows, the
  security band, the three steps and the closing band. Every figure on them comes from a real run
  (`homeFacts.js`, `shopFacts.js`), never typed in.
- **Docs and reading pages** (docs, setup, support, trust, privacy, terms, about, rules, changelog):
  the docs menu at 248px, the text up to 760px and "On this page" at 200px (`docs.css`). The menu's open
  page is filled; commands are dark panels on `--tb-code-surface` with a copy button.
- **Articles, problems and comparisons**: the text with a 220px side column (`pages.css`), same type and
  code rules (`components.css`, the 2.0 reading layer at its end).

## Pictures

All pictures of the tool are its own 2.0 pages, drawn in CI (`.github/workflows/preview.yml`), because
Chromium is not available everywhere the site is built:

- `tools/shop-runs.py` then `tools/tool-screens.mjs`: the Shop test project for the Scan and Diff windows.
- `tools/live-output.py`, `tools/sample-runs.py`, `tools/sample-lineage.py` then `tools/sample-screens.mjs`:
  Microsoft's samples (from `../Reports`) for the sample pages and the Lineage windows. The captions in
  `src/_data/samples.json` name what each picture picks, and every number in them is checked against the
  page the tool wrote.
- `tools/phone-images.py` then makes the 800px copies.

## Rules that stay

- Strict CSP: no inline styles or scripts (a test checks).
- Every URL, the Markdown copy of every page with its head link, the sitemap and llms.txt links, and the
  Content-Signal line in robots.txt stay as they are.
- No person is named as behind TrailsBI.
