# TrailsBI website design system

Direction: **the field manual.** The site reads like an expert technical reference from a respected publisher, not a SaaS landing page. Authority comes from depth, evidence and restraint: real screenshots as captioned figures, verified quotes with sources, plain facts, honest limits. One bold element per page; everything around it stays quiet.

Since December 2026 the four pages that sell (home, /scan/, /lineage/, /diff/) are also **live**: the tools are shown working, in panels that play on their own, over a dark page with one accent. The reading pages (docs, articles, problems, blog, the rest) keep the field manual's restraint and only share the dark colours. Spec: `D:\TrailsBI\specs\2026-12-02-live-site-design.md`.

This direction is based on the brand kit (`D:\TrailsBI\Branding`), the TrailsBI report's own visual language and an approved mockup (`field-manual-v6.html`). It was not benchmarked against a library of real sites.

Every page uses the token names below, never raw values. The tokens live in `src/assets/css/tokens.css`.

## Colour

The site has one theme, dark (since December 2026), and no theme switch. It uses the same colours as the dark theme of the report TrailsBI writes, so the site and the live samples match (a browser test checks the site's surfaces and text against a generated sample).

| Token | Value | Role |
|---|---|---|
| `--paper` | `#0E151E` | Page background, cards |
| `--paper-2` | `#141D28` | Surfaces: live panels, answer panel, command boxes, limits box, selected item |
| `--ink` | `#E3E9F0` | Headings, body emphasis, primary button fill |
| `--ink-2` | `#C2CCD7` | Body text |
| `--muted` | `#97A5B4` | Meta lines, captions, labels, footer legal |
| `--line` | `#2B3848` | Borders and dividers |
| `--link` | `#6FE0D5` | Links (AA on `--paper`) |
| `--teal` | `#4FD1C5` | Focus ring, quote rule, the logo accent. Not for body text |
| `--band` | `#0A1017` | The one dark band per page (home: security facts) |
| `--on-band` / `--on-band-muted` | `#E6ECF3` / `#97A5B4` | Text on the band; links on the band use `--mint` `#4FD1C5` |
| `--bad` | `#F07474` | Errors only |

**Item-type colours**, identical to the TrailsBI report (`trailsbi/src/trailsbi/web/styles.css`), used only for entity icons and their card edges. Keep them in sync with the report when it changes.

| Token | Value | Items (report icon) |
|---|---|---|
| `--t-source` | `#5DB39B` | Data sources (`db`, `file`, `folder`, `web`, `cloud`, `script`, `manual`) |
| `--t-query` | `#A68BD8` | Power Query queries and partitions (`query`), parameters and expressions (`parameter`) |
| `--t-table` | `#64A0E6` | Tables (`table`), hierarchies (`v_tree`) |
| `--t-column` | `#5AB6D0` | Columns (`column`) |
| `--t-calc` | `#DBA34C` | Calculated columns (`calccolumn`) and calculated tables (`calctable`) |
| `--t-measure` | `#E27CB1` | Measures (`measure`); report-level measures in thin reports use the same colour with the dashed `rmeasure` icon |
| `--t-calcgroup` | `#E88D61` | Calculation groups (`calcgroup`) and calculation items (`calcitem`) |
| `--t-visual` | `#79BC69` | Visuals (the `v_*` icon for the visual type, e.g. `v_column`, `v_line`, `v_table`, `v_card`) |
| `--t-page` | `#A3AFBB` | Pages (`page`, `allpages`); also roles, annotations and other model objects in the Model view |
| `--t-model` | `#7AA7E6` | Semantic models (`ws_model`) and relationships (`relationship`), in the Workspace and Model views |
| `--t-report` | `#7DBB6B` | Reports (`nav_report`), in the Workspace view |

`--bad` (above) marks broken references and missing fields (`missing` icon), as in the report.

Rules: no gradients, no tinted washes behind sections, no glass. Teal is for links and focus, not decoration. Text contrast at least 4.5:1 (3:1 for 24px and up).

## Typography

One family, self-hosted (since December 2026):
- **Outfit** (variable, OFL, weights 400 to 700 kept): everything. Headings (h1 700, h2 to h4 600, letter-spacing -0.02em; nothing heavier than 700), body, UI, navigation, captions, quotes (upright: Outfit has no italic), FAQ questions, fact titles, the share images. One Latin subset, `src/assets/fonts/outfit-latin-wght.woff2` (37 KB), preloaded, `font-display: swap`. Made by `tools/subset-fonts.py` from the full file in `tools/fonts/` (from github.com/google/fonts, with its licence).
- Code: the system monospace stack `ui-monospace, "Cascadia Code", Consolas, monospace`. No web font, and never used outside code.

| Token | Size / line height | Family, weight | Use |
|---|---|---|---|
| `--fs-display` | `clamp(34px, 5vw, 68px)` / 1.06 | Outfit 700 | Home H1 |
| `--fs-h1` | `clamp(34px, 4.2vw, 52px)` / 1.08 | Outfit 700 | Page H1 |
| `--fs-h2` | `clamp(28px, 3vw, 38px)` / 1.15 | Outfit 600 | Home section titles |
| `--fs-h2-article` | 28px / 1.2 | Outfit 600 | Article section titles |
| `--fs-h3` | 21 to 23px / 1.25 | Outfit 600 | Question rows, steps, cards |
| `--fs-lede` | 19 to 20px / 1.55 | Outfit 400, `--ink-2` | First paragraph under an H1 |
| `--fs-body` | 17px / 1.6 | Outfit 400, `--ink-2` | Body text |
| `--fs-small` | 14 to 15px / 1.5 | Outfit 400, `--muted` | Meta, captions, footer, side column |

Reading width: body text at most 38em. Headings use `text-wrap: balance`, paragraphs `pretty`. Sentence case everywhere.

Avoid: accenting one word of a headline in another colour or weight; all-caps labels; small labels above headings ("eyebrows"); letter-spaced caps.

## Spacing and layout

- 4px base. Steps in use: 4, 8, 12, 16, 20, 24, 28, 32, 40, 48, 56, 64, 72, 80.
- Content width `--wrap: 1160px`, side padding `clamp(16px, 4vw, 40px)`.
- Section spacing: 72px between home sections (48px under 980px); 48px above article H2s.
- Laptops: frame lines at the content column's edges and hairlines between sections and cells on every page but home; home has no frame lines at the edges (the user, 7 Dec 2026) but keeps the hairlines between sections (8 Dec 2026) and cells. No plus marks anywhere, where lines meet or elsewhere (the user, 4 Dec 2026).
- Everything is left-aligned, except the home hero (headline, sub-line, install command and the small line under it centred over the dot field; on desktop the sub-line gives each tool its own line, tool names in `--ink` 600) and the selected item in the answer panel.
- The home hero has no button: under the install command, the tool pages' offline note, said of TrailsBI ("TrailsBI runs on your machine. … Visit our trust page", linking /trust/), 48px below, centred, at most 640px, `--muted` at `--fs-small` (the user, 9 Dec 2026, in place of "100% offline · free & open source · GitHub").
- Article pages: article column plus a 260px side column (sticky from 980px up), 64px gap; single column below 980px with the side column after the article.

## Shape and depth

| Token | Value | Use |
|---|---|---|
| `--r` | 6px | Buttons, inputs, command boxes, figures, the limits box |
| `--r-card` | 12px | Upstream/Downstream cards and other content cards |
| `--r-panel` | 16px | The answer panel frame |
| `--r-pill` | 999px | The selected item in the answer panel |
| (chips) | 5px | Entity chips |

Shadows: none at rest. Depth comes from `--paper-2` surfaces and `--line` borders. The only shadow is the 3px `--paper` halo around figure callout markers.

## Components

**Header.** 64px, bottom border `--line`. Logo (mark plus "TrailsBI"), links from nav.json: Scan, Lineage, Diff, then Docs and Articles at the right (15px, `--ink-2`), GitHub, and the primary **Install** button. No Samples link (the samples are only Lineage's for now; the user took it out on 3 Dec 2026): the Lineage section and /lineage/ link to them. Below 860px the links go into a menu. The current page's link has a 2px `--teal` underline 8px below it; hover only darkens a link to `--ink`, with no underline (the user, 9 Dec 2026).

**Buttons.** Primary: `--ink` fill, `--paper` text, `--r`, 42px (36px in the header). Quiet: transparent, `--ink` text, `--line` border that turns `--ink` on hover. Focus: 2px `--teal` outline, 2px offset. Disabled: 50% opacity, no hover. Labels say what happens ("Install", "Open a sample report", "Copy"). No arrows appended to labels.

**Links.** `--link`, underlined with 3px offset; underline thickens on hover.

**Command box.** `--paper-2`, `--line` border, `--r`; the command in monospace and a "Copy" button that shows a `--teal` tick in place of its word for 1.5s (the button keeps its size; a screen reader hears "Copied"). The pip/uv switch sits inside the box where an install command appears; the choice is remembered (`trailsbi-installer`).

**Live panel** (home tool sections, tool page heroes): a tool's real output, played line by line.
- Frame: `--paper-2`, 1px `--line` border, square corners. No header row (the user took it out, 3 Dec 2026): the figure is named for screen readers ("TrailsBI Scan running on …"), and the **Pause** button sits in the footer, before the report link.
- Body: monospace 13.5px. The command first, after a teal `$ ` prompt, typed in; then each line fades in. Findings and breaks in `--bad`, summaries in `--ink` 600.
- Lines are copied from `tests/fixtures/live-output.json`, which `tools/live-output.py` captures from the real tool; `tests/live-panels.test.mjs` checks every line.
- Scan and Diff: 600ms after the last line, the screen fades (0.4s) to a picture of the whole page that run wrote. Its top shows for 1 s, then it scrolls at a steady 120px/s to the page's bottom, which holds 1.5 s (a CSS transform on its own layer, no GIF or video: the user chose this, 3 Dec 2026); then the terminal plays again. The pages are on the site as the tool wrote them (`src/samples/live/ss-scan.html`, `ss-diff.html`, also from `tools/live-output.py`); `tools/live-screens.mjs` takes the pictures (840 wide, full height, at 1.5x, dark theme, lazy-loaded) and writes their sizes to `liveScreens.json`. Those pages open with the same lockup as the tool sections: logo, divider, tool name, and end with a "Become a design partner" line (the tool writes both). The Diff sample has four changes: a column renamed, a measure removed, one rewritten, one added.
- Footer, on every panel: "From <sample>" in `--muted` 11px and an "Open this sample report" link. Scan's names only the sample (the user took out "with made-up secrets planted"); its screen-reader name still says the secrets were planted.
- Without JavaScript or with reduced motion the panel shows its end state, all text in place.

**Tools section** (home, after the hero; the user chose mockup C, 9 Dec 2026; full height on laptops, its content centred): "Before you share, change or publish" over "Scan finds what shouldn't leave, Lineage shows what a change touches, Diff tells you what it breaks." (the user, 9 Dec 2026), then a list on the left (5fr) and the open tool's live panel on the right (7fr); under 960px the panel comes under the list.
- The list: Scan, Lineage, Diff, each a 1px `--line` box with its heading as a button: the TrailsBI logo, a 2px `--line` divider and the tool's name at 30px (the name at the size of the logo's TrailsBI, on its baseline; it reads "TrailsBI Scan"). Folded tools show the name only, in `--muted` (`--ink` on hover).
- The open tool also shows its line from `pitch` in components.json (17px, `--ink-2`), its command (it wraps between words), "What it answers?" (600, `--fs-small`, `--ink`) over its four `answers` (teal bullets), and no buttons (the user, 9 Dec 2026). On laptops the list and the panel are one height, 520px, for all three tools; the open tool takes the extra height.
- It plays by itself: the open tool's panel plays its run and its page (Scan and Diff scroll it, Lineage pans its map), and a 2px teal line fills along the open tool's bottom over exactly that loop (live.js says how long as each loop starts, about 12 s for Scan, 30 s for Lineage, 17 s for Diff on a laptop); when the loop ends the next tool opens, Scan again after Diff. Clicking a name opens it at once. The line holds while the section is off screen or the panel is paused; never on hover. With reduced motion nothing plays and the line is full; without JavaScript every tool is open with all three panels.
- On laptops the open panel is as tall as the list, so the section keeps its height as the tools change. The other panels are not drawn, so they do not play.

**Lineage panel** (the home Lineage section and the /lineage/ hero): a live panel like Scan's and Diff's (the user, 5 Dec 2026, in place of the answer diagram). The terminal runs `trailsbi lineage "Competitive Marketing Analysis"`; then the screen shows the lineage map of the page that run wrote (`src/samples/live/cma-lineage.html`), in the dark theme, with Units YoY Change picked: the map alone, its column headings kept, none of the report's header, toolbar or side panel (`tools/live-screens.mjs`). The screen is at least 460px tall and the map fills its height; it shows its left edge for 1 s, pans at a steady 120px/s to its right edge, holds 1.5 s, pans back at the same speed, holds 1 s at its left edge, and the terminal plays again. It has a Pause like the others.

**Answer panel** (the /lineage/ hero, played as a live panel):
- Frame: `--paper-2`, `--line` border, `--r-panel`, 18px padding.
- Question in Outfit 600 24px; the entity name in an inline tag. Source line under it in `--fs-small`.
- **Upstream card** (heading "Upstream", note "what the measure reads"): rows "Source" and "Depends on".
- The **selected item** centred on a short vertical `--line` connector between the cards: a pill chip, 15.5px 600, bordered in its type colour.
- **Downstream card** (heading "Downstream", note "what uses the measure"): rows "Used by" and "On pages".
- Cards: `--paper`, `--line` border, `--r-card`. Row labels in `--muted` 13.5px, 96px column.
- Footer line: the counts ("4 visuals on 2 pages, 1 report") and a link to the sample.
- Content comes from a real TrailsBI run on a Microsoft sample.

**Entity chip.** `--paper` fill, `--line` border, 3px left edge in the item's type colour, 5px radius, 14px text in `--ink`. Icon 16px, the report's own SVG icon (from `trailsbi/src/trailsbi/icons.py`), stroke 2, round caps, coloured with the type token.

**Figure.** Screenshot in a `--line` border with `--r`. Numbered callout markers (26px `--ink` circles, `--paper` number, 3px `--paper` halo) placed on the image; numbered caption entries below in a 3-column grid (1 column on mobile; markers hidden under 520px, captions stay). A credit line: "Figure N. …" in `--muted`. Numbers are used because captions refer to points on the image.

**Question row** (home): two columns. Left: the question as an H3 link and one line of answer. Right: a verified quote in Outfit 500 19px, upright, with a 3px `--teal` left rule and a source line in `--muted`. Rows separated by `--line`.

**Steps.** Only for real sequences. On the tool pages: "Step 1", "Step 2", "Step 3" in `--muted` 14px above an H3, three columns (one on mobile), and a teal line along the top of each step draws in turn once they are in view. Home setup: plain boxes like the command boxes (`--paper-2`, 1px `--line`, no plus marks, no lines out to the frame) in two rows: Steps 1 and 2 side by side, Step 3 across the width with a column per tool (its name over `trailsbi <tool> "Sales.pbip"`); one column on phones. Commands wrap between words rather than scroll.

**Home security band and the embed section.** The same plain boxes: the six security facts are boxes (1px `--band-line`, `--sheet` fill, the band's heading and text colours) in three columns (one on phones), the shield peeking out behind the top row. The shield is drawn with dots (live.js, canvas) in the card dots' grid and sizes: on a 12px grid, 6px dots follow the outline and the tick in the band's two greys (`--on-band-muted` at 70% and 36%), smaller and fainter dots (4px, then 2.4px) scatter on both sides of the line and thin out, and three teal dots on the outline light up with a faint ring and fade in turn. Still with reduced motion; without JavaScript and in print the 1.2px line shield shows instead; none on phones. Home runs: hero, the tools section, the questions, the security band, then setup last before the footer. The embed section lives on /lineage/ (after "What's in it") until every tool can embed; old `/#visual` links forward there. It is two equal columns on laptops with its ordinary buttons and an ordinary command box. No plus marks, no centre line, no lines out to the frame. Commands wrap between words rather than scroll.

**Card hover (home questions, security and setup).** The same on all three: the card keeps its background, the border turns `--teal`, and a field of dots (circles) on a 12px grid fades in, 7px across in its bottom row and smaller going up to 2.4px, at the bottom right (62% wide, 78% tall), densest in the corner and thinning out: `--muted` (`--on-band-muted` in the band) at 36% and 70%, on whole pixels, with four teal dots that light up and go out one at a time, each with a faint ring around it. Drawn by live.js on a canvas only while the pointer is on the card; still (teal dots included) with reduced motion; not printed.

**Facts (on the band).** A definition list in three columns: title in Outfit 600 19px white, text in `--on-band-muted`, a `#2C3D5E` top rule per fact.

**Article meta.** Updated date, reading time and "Applies to…" as separate items with gaps between them (no dot separators).

**Limits box** ("What it doesn't see"). `--paper-2` surface, `--r`, 22px 24px padding, H2 at 22px, a plain bullet list.

**FAQ.** `<details>` rows between `--line` rules; question in Outfit 600 18px.

**Sources.** Numbered list in 14.5px; in-text citations as superscript numbers linking to them.

**Side column.** "Try it" box (command box), "On this page" links, "Related" links, headings in Outfit 600 13.5px `--muted`.

**Footer.** Top border `--line`. Six columns: about (logo and one sentence), Product, Problems, Compare, Resources, Trust. Headings Outfit 600 14px `--ink`; links `--ink-2`. Legal row below a `--line` rule: version (links to changelog), licence, trademark notice. Two columns on mobile with the about block full width.

## Imagery and icons

- Imagery is real TrailsBI output on Microsoft's public samples: screenshots at 2x, cropped to the point, captioned as figures. No stock photos, no illustrations, no fake browser chrome.
- Icons: only the TrailsBI report's own icon set, for entities and views. No icon tiles, no decorative icons beside headings, no emoji.
- The demo video is a linked poster image (opens YouTube), never an embed.

## Motion

Reading pages: none on load. Motion only answers an action: `<details>` opening, the copy confirmation.

The live pages (home, /scan/, /lineage/, /diff/, and for their hover dots Articles, Samples, Feedback, Design partners, Support and Changelog) load `live.js` and `live.css` and may also move on their own:
- the dot field in the home hero (running edge to edge), from the top of the headline (its top row level with the h1, measured on the page) to the hero's bottom edge, the same kind of dots as the card hover: a still 14px grid of round `--muted` dots in the cards' two shades (70% and 36%), 80% of cells filled and dots 5px across at the bottom, fewer, smaller and fainter going up (down to 1.8px); about one dot in 17 lights up `--teal` with a faint ring (at least nine at a time), fades, and another lights up elsewhere; three times as many grey dots do the opposite, fading out and back in over 1.8 to 4.2 s;
- the panels in home's tool sections and in each tool page's hero, which play the tool's real output;
- the steps of "How it works", which light up in turn once;
- the questions stack: the six quote cards (`--paper-2`, 1px `--line`, quote in Outfit 18 to 30px, the full width of the page) sit in one stack, in a section as tall as its content. The top card shows in full, with two edges peeking out 14px and 28px below it, a little narrower (drawn by the stack, not real cards, so no link shows only a sliver); the other cards wait unseen exactly under it, and each new top card rises into place from the edges. The top card's highlight (`highlight` in questions.json, the quote's own words) is marked word by word like a marker would, a solid teal-tinted band (`--teal` 30% over `--paper-2`) behind the words, 140ms apart, with no glow; 5.2 s after it arrived the card rises and fades and the next comes to the top, round and round, the first again after the last. It turns only while on screen in a visible tab; it does not stop under the pointer; focus inside it holds it, and focusing a card brings it to the top. Under it, carousel dots, one per card: the top card's in `--teal`, the rest `--muted`, 8px in a 24px button; clicking one brings its card to the top. No Pause button (the user's call). Hover turns its border `--teal` and shows the card dots (below); the card keeps its background. Without JavaScript, with reduced motion and in print the cards are a plain list, the phrases highlighted, and no dots.

Rules for all of them:
- Every starting state is written under `html.motion`, which `init.js` sets before first paint only when JavaScript runs and `prefers-reduced-motion` is not `reduce`. Without it, everything shows its end state. States that only `live.js` can finish (pause buttons and the like) also wait for `html.live-on`, which `live.js` sets when it runs, so a blocked script or a printout shows a plain, finished page.
- Anything that moves for more than 5 seconds has a visible pause button. One exception, by the user's choice: the Lineage panels' dots. Nothing plays off screen or in a hidden tab, and nothing moves focus.
- No style attributes and no inline scripts: state is classes, numbers go through `el.style.setProperty`.
- Panels are real text from the tools' real output, never video.

## Banned patterns

These make a page read as generated and are not used anywhere:
- Eyebrow labels above headings; all-caps or letter-spaced labels.
- 01 / 02 / 03 numbering on anything that isn't a sequence (the home tool sections have none).
- Gradients, glass, resting shadows, tinted section washes. One exception: the teal glow rising behind the home hero.
- Grids of identical icon cards.
- Emoji.
- Monospace outside code.
- Default assistant palettes (purple-blue gradients, cream with terracotta, black with acid green).
- More than one typeface (code uses the system monospace stack).
- One word of a headline accented in another colour or weight.
- Arrows appended to link or button text; meta strings joined with middle dots (one exception, by the user's choice: the home hero's small line).
- Fade-and-slide or blur entrances on scroll: titles and content show as they are (the user removed the titles' blur, 9 Dec 2026).
- Centred hero over a fake browser frame.

**No side lines** on the docs, the pages with the docs' menu (Changelog, Trust, Privacy, Support, Setup and the view pages), Articles and the articles, Samples, Feedback and Design partners, as on home and the tool pages (the user, 9 Dec 2026). The docs' menu keeps its own line.

**Docs home, Lineage section**: the six views as small cards, each with its own line drawing (`view-*` in lib/docs-art.js: the field between its sources and visuals, reports around a model, two related tables, a page of visuals, a checklist, a question with a spark). The Lineage guides (Workspaces, Leave pages out, Show it in Power BI, Saved runs) are in the menu only (the user, 9 Dec 2026).

**Questions** (every page with them): no dividers between or around the questions (the user, 9 Dec 2026).

**Changelog**: the title, RSS, the version line and the update command sit in one card (`--paper-2`, 1px `--line`) above the releases, with no line between them; it hovers with the teal border and the dots (the user, 9 Dec 2026).

**Articles page** (`/blog/`, called Articles in its heading, title and crumbs; the user, 9 Dec 2026). Under the title and lede: the latest article on its own, a hairline box in two parts, its text on the left (7fr: the tool it is about as logo | name at 24px from `tool` in its front matter, the question at 34px, the lede, the date and reading time) and on the right (5fr, on `--paper`) the developer quote it answers, with no label over it: the quote of the first problem page in its `related`, with that page's highlight in teal. Then the next four articles as cards, two to a row: the tool, the question (24px), the lede, and a footer line with the date and reading time and a teal "Read →". Any older ones are rows under "More articles": date | question and lede | Read. The whole box, card or row is the link; the box and cards hover with the teal border and the dots (live.js). One column under 860px.
**Problems page** (the user, 10 Dec 2026): laid out like the Samples page. Each published question is a Samples box: the question, its one-line answer and "Read the answer →" on the left, the article's own screenshot on the right (it links to the article too), with the hover dots. No line drawings and no frame lines. The articles have no side frame lines either.

**Lineage's view pages** (the user, 10 Dec 2026) live at /lineage/<view>/: /lineage/graph/ (the Lineage view), /lineage/workspace/, /lineage/model/, /lineage/reports/, /lineage/health/, /lineage/ai-readiness/ and /lineage/power-bi-visual/. There is no Features page and no redirect from the old /features/ addresses. Scan and Diff will have theirs under /scan/ and /diff/.

**Samples page** (the user, 9 Dec 2026): every sample in the Articles feature box: its kicker, title and summary on the left with a footer of teal links to its Scan, Lineage and Diff pages (Multiple Workspaces has no Diff), and its first screenshot on the right, on `--paper`. Each sample has a page per tool, at /samples/<name>/scan/, /lineage/ and /diff/, under the same head (kicker, title, summary and a Scan | Lineage | Diff switch). Scan and Diff: one line on what it ran on, then the report itself in a frame as tall as the report, with no button. Lineage: the stats, a button to the report and every view as Articles' cards with the hover dots, two to a row. Scan runs on a copy with made-up secrets, Diff on a copy with four changes (tools/sample-runs.py). The old /samples/<name>/ sends visitors to Lineage (noindex, canonical to Lineage, not in the sitemap).

**Feedback, Design partners and Support** (the user, 9 Dec 2026): their lists as Articles' cards, three to a row (Support: the first across the page, the other two under it), each ending in a footer line with where it goes and a teal link; the note under them is a box like theirs. Cards and note hover with the teal border and the dots.

**Trust** (the user, 9 Dec 2026): short to read. "In short" first, then a few plain lines per section; the exact files, paths and switches a security reviewer needs are under a closed "The details".

**The card** (the user, 9 Dec 2026): every box that turns teal at the edge on hover uses one class, `.card` (components.css: a `--line` border on `--paper-2`, teal on hover; on the dark band, `--band-line` on `--sheet`). live.js puts the hover dots in every `.card` on the live pages. A list gives its cards their padding and layout, never their border, background or hover. Used by home's question, security and setup cards, the tool pages' answers and "also" cards, Articles' feature and cards, the Samples boxes, a sample's Lineage views, Feedback, Design partners, Support (cards and note) and the Changelog intro.

**Links that leave the site** open in a new tab with `rel="noopener"` (lib/external-links.js, on every built page; the user, 9 Dec 2026).

**Scan and Diff pages** (the user, 8 Dec 2026). One design for both, built from home's parts (partials `tool-heading`, `security-band`, `setup-steps`, `component-end`): a hero over the home hero's dot field and glow stacked and centred: "[TrailsBI logo] | Scan" in home's tool-section size, the title "TrailsBI Scan traces ..." in home's hero title font, and its command; no animation, What it answers, the live sample report in a frame across the content width, with no heading, as tall as the report (live.js) and dark like the site (CSP frame-src 'self'), the security band, Setup in 3, 2, 1 with only that tool's command in step 3, then Questions and More as before. No side lines, and the hero fills the screen under the header on laptops, as on home. /lineage/ keeps its own page.

**Tool titles** (the user, 9 Dec 2026, mockup C): in the /scan/, /lineage/ and /diff/ hero titles, the words for what each tool finds (`finds` in components.json; the `markFinds` filter wraps them in `span.find`) have a 3px `--teal` stroke close under the letters (.14em above the line box's bottom). On hover a `--teal` fill rises from the stroke to cover the letters, kept compact (from .24em below the top, under 0.95em tall), in .35s and the words turn `--paper`; no motion with reduced motion. Each marked phrase stays on one line and a comma after it stays with it. A reading cursor that fills the words in turn exists only as a mockup (`specs/site-look/mockups/scan-title-reading.html`); it is not on the site.

### Scan and Diff: snapping, phone hero and steps (8 Dec 2026)
- On laptops the page snaps from section to section as home does; the sample report, taller than the screen, scrolls through before the security band.
- The hero fills the screen under the 65px header on phones too (`100svh - 65px`).
- Setup in 3, 2, 1 puts its three steps in one row on a tool's page (home keeps two rows).
- Lineage uses the same page design (8 Dec 2026), with See it in Action (the demo) right after What it answers, then its tour of the five views in place of the sample report (the user, 9 Dec 2026). The tour has no title on screen (it is there for screen readers); on top, the five names in a row of equal columns, under them one cell across the row with the selected view's text, then its screenshot. It plays by itself while on screen: a teal line fills along the top of the selected name (7s) and the next view comes up, the first after the last; it does not pause on hover (the user, 8 Dec 2026), clicking a name shows that view, and with reduced motion it does not play. A hairline above and at both sides of the names and text (the row's width), between the names and under them; none under the text. The section is a screen tall and snaps like the others; the screenshot sits right under the text, as wide as the names, trimmed from the bottom where the screen is short (the user, 8 Dec 2026). The tour comes before the security band. The demo's caption strip's lines run the captions' width only (the user, 8 Dec 2026). See it in Action is a screen tall too. Nothing after More: What's in it is gone too (the user, 9 Dec 2026). No How it works; the embed section is hidden until every view is in the visual, and the tool's #visual links go to /lineage/power-bi-visual/#get-the-visual (init.js); Offline and private's text sits in the hero of all three tool pages, small and muted, 48px under the command, ending "Visit our trust page" (the user, 8 Dec 2026). The six views' pages (/features/<view>/) keep their addresses but sit in the docs' Lineage section: the docs menu beside them, "Docs / Lineage" above the title and On this page on the right. What it answers cards hover like home's: a teal border and the dots. The tour's names show the teal top line on hover, no tint. The selected name is an open tab: a thin teal line over its top and down both sides, no line under it (9 Dec 2026). Its progress line fills along the tab's open bottom. Every tool page ends with Questions, then Also Check: a card for each of the other two tools (logo, name, line; the whole card a link), hovering like home's cards, in place of More (9 Dec 2026). The demo's YouTube player opens with controls=0, rel=0, iv_load_policy=3, cc_load_policy=0, playsinline=1: YouTube's title and logo still show at the start and when paused.
- Diff and Scan reports on a phone: the About button stays top right; the title goes under the name, the date under that.
