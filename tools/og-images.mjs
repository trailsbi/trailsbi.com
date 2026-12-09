// Social images (1200 x 630) for the live problem pages and the component pages, from
// src/_data/questions.json, src/_data/components.json and the drawings in lib/lineage-art.js. Writes src/img/og/<slug>.png and manifest.json; the build tests
// fail if the questions or drawings change without re-running this.
// Usage: npm run og   (needs Playwright's Chromium: npx playwright install chromium)
import { mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import { chromium } from "playwright";
import { lineageArt, ogComponentsHash, ogInputsHash } from "../lib/lineage-art.js";

const root = new URL("../", import.meta.url);
const read = (p) => readFileSync(new URL(p, root), "utf8");
const live = JSON.parse(read("src/_data/questions.json")).filter((q) => !q.draft);
const components = JSON.parse(read("src/_data/components.json"));
const images = [...live.map((q) => ({ slug: q.slug, h: q.q, p: q.a, art: q.art })),
  ...components.map((c) => ({ slug: c.slug, h: c.name, p: c.line.replace(/ (\S+)$/, " $1"), art: c.art }))];
const font = (f) => pathToFileURL(fileURLToPath(new URL(`src/assets/fonts/${f}`, root))).href;
const logo = read("src/_includes/partials/logo.svg.njk").replace(/\{[#%][\s\S]*?[#%]\}/g, "");
const esc = (s) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;");
const nb = (s) => esc(s).replace(/Power BI/g, "Power&nbsp;BI");

const css = `
@font-face { font-family: "Outfit"; font-weight: 400 700; src: url("${font("outfit-latin-wght.woff2")}"); }
${read("src/assets/css/tokens.css").split("@media")[0]}
${read("src/assets/css/components.css").slice(read("src/assets/css/components.css").indexOf("/* Lineage line drawings"))}
* { box-sizing: border-box; }
body { margin: 0; }
.og { width: 1200px; height: 630px; position: relative; overflow: hidden; padding: 64px 72px; background: var(--paper-2); color: var(--ink-2); font-family: var(--sans); -webkit-font-smoothing: antialiased; }
.og .brand svg { height: 40px; width: auto; display: block; }
.og h1 { margin: 84px 0 18px; max-width: 600px; color: var(--ink); font: 600 64px/1.08 var(--sans); letter-spacing: -0.02em; }
.og p { margin: 0; max-width: 540px; font-size: 24px; line-height: 1.45; }
.og .url { position: absolute; left: 72px; bottom: 56px; color: var(--link); font-size: 22px; font-weight: 500; }
.og .la { position: absolute; right: 56px; top: 50%; transform: translateY(-46%); width: 470px; height: auto; }
`;

const out = new URL("src/img/og/", root);
mkdirSync(out, { recursive: true });
const tmp = mkdtempSync(join(tmpdir(), "trailsbi-og-"));
const browser = await chromium.launch();
try {
  const page = await (await browser.newContext({ viewport: { width: 1200, height: 630 }, colorScheme: "light" })).newPage();
  for (const q of images) {
    const file = join(tmp, `${q.slug}.html`);
    writeFileSync(file, `<!doctype html><meta charset="utf-8"><style>${css}</style>
<div class="og"><div class="brand">${logo}</div><h1>${nb(q.h)}</h1><p>${nb(q.p)}</p><span class="url">trailsbi.com</span>${lineageArt(q.art)}</div>`);
    await page.goto(pathToFileURL(file).href);
    await page.evaluate(() => document.fonts.ready);
    await page.screenshot({ path: fileURLToPath(new URL(`${q.slug}.png`, out)) });
    console.log(`src/img/og/${q.slug}.png`);
  }
} finally {
  await browser.close();
  rmSync(tmp, { recursive: true, force: true });
}
writeFileSync(new URL("manifest.json", out), JSON.stringify({ inputs: ogInputsHash(live), components: ogComponentsHash(components) }, null, 2) + "\n");
