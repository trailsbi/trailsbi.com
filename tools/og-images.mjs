// Social images (1200 x 630, drawn at 2x) for the live problem pages and the component pages, from
// src/_data/questions.json, src/_data/components.json and a real TrailsBI screenshot for each page
// (tools/og/shots/<slug>.jpg: the live samples in the dark theme). The look is the TrailsBI Social design
// system's (Adnaan, 14 Dec 2026): the site's logo top left, a teal topic chip top right, "Free · Open source"
// bottom left, trailsbi.com in teal bottom right, the dot field (tools/og/dots.js) to every edge.
// Writes src/img/og/<slug>.jpg and manifest.json; the build tests fail if the questions change without re-running this.
// Drawn at 2x (2400 x 1260) and saved as JPEG: LinkedIn shrinks a 1200 x 630 PNG into a blurred card, so the
// Diff, Scan and Lineage cards came out soft (Adnaan, 15 Dec 2026). The page is still laid out at 1200 x 630.
// Usage: npm run og   (needs Playwright's Chromium: npx playwright install chromium)
import { mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import { chromium } from "playwright";
import { ogComponentsHash, ogInputsHash } from "../lib/lineage-art.js";

const root = new URL("../", import.meta.url);
const read = (p) => readFileSync(new URL(p, root), "utf8");
const live = JSON.parse(read("src/_data/questions.json")).filter((q) => !q.draft);
const components = JSON.parse(read("src/_data/components.json"));
// The topic chip: the tool that answers the question, or "Free tool" on a tool's own page.
const toolFor = (q) => (components.find((c) => (c.answers || []).includes(q.q)) || { short: "Lineage" }).short;
const images = [...live.map((q) => ({ slug: q.slug, h: q.q, p: q.a, chip: `TrailsBI ${toolFor(q)}` })),
  ...components.map((c) => ({ slug: c.slug, h: c.name, p: c.line.replace(/ (\S+)$/, "\u00a0$1"), chip: "Free tool", tool: true }))];
const shot = (slug) => pathToFileURL(fileURLToPath(new URL(`tools/og/shots/${slug}.jpg`, root))).href;
const dots = read("tools/og/dots.js");
const font = (f) => pathToFileURL(fileURLToPath(new URL(`src/assets/fonts/${f}`, root))).href;
const logo = read("src/_includes/partials/logo.svg.njk").replace(/\{[#%][\s\S]*?[#%]\}/g, "");
const esc = (s) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;");
const nb = (s) => esc(s).replace(/Power BI/g, "Power&nbsp;BI");

const css = `
@font-face { font-family: "Outfit"; font-weight: 400 700; src: url("${font("outfit-latin-wght.woff2")}"); }
${read("src/assets/css/tokens.css").split("@media")[0]}
* { box-sizing: border-box; }
body { margin: 0; }
.og { width: 1200px; height: 630px; position: relative; overflow: hidden; padding: 48px 56px 44px; display: flex; flex-direction: column;
  background: var(--paper); color: var(--ink-2); font-family: var(--sans); -webkit-font-smoothing: antialiased; }
.og .dots { position: absolute; inset: 0; z-index: 0; }
.og > :not(.dots) { position: relative; z-index: 1; }
.og .top { display: flex; justify-content: space-between; align-items: center; }
.og .top svg { height: 40px; width: auto; display: block; --logo-ink: var(--ink); --logo-acc: var(--teal); }
.og .chip { background: var(--teal); color: var(--paper); font-weight: 600; font-size: 20px; line-height: 1; padding: 10px 18px; border-radius: 999px; }
.og .mid { flex: 1; display: flex; align-items: center; gap: 44px; }
.og .text { flex: 1; min-width: 0; }
.og h1 { margin: 0 0 16px; color: var(--ink); font: 600 50px/1.08 var(--sans); letter-spacing: -0.015em; }
.og p { margin: 0; font-size: 22px; line-height: 1.45; }
.og .shot { width: 560px; flex: none; border: 2px solid var(--line); background: var(--paper-2); }
.og .shot img { display: block; width: 100%; aspect-ratio: 1.8; object-fit: cover; object-position: left top; }
.og.tool .mid { gap: 36px; }
.og.tool .shot { width: 720px; }  /* the tool pages: more picture, less text (Adnaan, 14 Dec 2026) */
.og.tool h1 { font-size: 46px; }
.og.tool p { font-size: 20px; }
.og .foot { display: flex; justify-content: space-between; align-items: baseline; }
.og .free { color: var(--ink); font-weight: 600; font-size: 22px; }
.og .site { color: var(--teal); font-weight: 600; font-size: 28px; }
`;

const out = new URL("src/img/og/", root);
mkdirSync(out, { recursive: true });
const tmp = mkdtempSync(join(tmpdir(), "trailsbi-og-"));
const browser = await chromium.launch(process.env.CHROMIUM ? { executablePath: process.env.CHROMIUM } : {});
try {
  const page = await (await browser.newContext({ viewport: { width: 1200, height: 630 }, deviceScaleFactor: 2, colorScheme: "light" })).newPage();
  for (const q of images) {
    const file = join(tmp, `${q.slug}.html`);
    writeFileSync(file, `<!doctype html><meta charset="utf-8"><style>${css}</style>
<div class="og${q.tool ? " tool" : ""}"><canvas class="dots" data-grid="26" data-max="9" data-anchor="br" data-cover=".42,1" data-seed="${q.slug.length}"></canvas>
<div class="top">${logo}<span class="chip">${esc(q.chip)}</span></div>
<div class="mid"><div class="text"><h1>${nb(q.h)}</h1><p>${nb(q.p)}</p></div><div class="shot"><img src="${shot(q.slug)}" alt=""></div></div>
<div class="foot"><span class="free">Free · Open source</span><span class="site">trailsbi.com</span></div></div>
<script>${dots}</script>`);
    await page.goto(pathToFileURL(file).href);
    await page.evaluate(() => document.fonts.ready);
    await page.waitForTimeout(200);
    await page.screenshot({ path: fileURLToPath(new URL(`${q.slug}.jpg`, out)), type: "jpeg", quality: 90 });
    console.log(`src/img/og/${q.slug}.jpg`);
  }
} finally {
  await browser.close();
  rmSync(tmp, { recursive: true, force: true });
}
writeFileSync(new URL("manifest.json", out), JSON.stringify({ inputs: ogInputsHash(live), components: ogComponentsHash(components) }, null, 2) + "\n");
