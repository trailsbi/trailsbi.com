// Social images (1200 x 630, drawn at 2x) for the live problem pages and the component pages, from
// src/_data/questions.json, src/_data/components.json and a picture of the 2.0 tool for each page (PICTURES below:
// the same pictures the site's product windows show, drawn in CI). The look is the TrailsBI 2.0 social frame
// (trailsbi-social/2.0-kit, 30 Dec 2026): the 2.0 design system's tokens and fonts, light theme, the logo top left,
// the tool's name in the site's quiet badge top right, the headline in Plus Jakarta Sans 800, the picture in the
// site's product window, "Free · Open source" bottom left and trailsbi.com in the accent colour bottom right.
// Writes src/img/og/<slug>.jpg, src/og.jpg (home) and manifest.json; the build tests fail if the questions change without re-running this.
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
// The home page's image (src/og.jpg, the default for every page without its own): the home headline and lead,
// read from src/index.njk so the image says what the page says (Adnaan, 30 Dec 2026).
const home = read("src/index.njk");
const homeH = home.match(/<h1 class="h-title">([^<]*)<span>([^<]*)<\/span><\/h1>/);
const homeP = home.match(/<p class="h-lead">([^<]*)<\/p>/);
const strip = (s) => s.replace(/&#39;|&rsquo;/g, "\u2019").replace(/'/g, "\u2019").trim();
images.push({ slug: "home", h: strip(homeH[1]), h2: strip(homeH[2]), p: strip(homeP[1]), chip: "Scan · Lineage · Diff", home: true });
// Each image's picture of the 2.0 tool (light theme) and the part of it to keep in view: [x0, y0, x1, y1] in the
// picture's own pixels, small enough that the picture reads at link-preview size. The window crops the rest,
// keeping that part whole.
const PICTURES = {
  "where-used": ["src/samples/img/ws-overview.jpg", [190, 40, 1300, 420]],
  "rename-impact": ["src/img/tool/diff-light.jpg", [60, 480, 1300, 800]],
  "unused-columns": ["src/samples/img/ss-health.jpg", [190, 40, 1100, 450]],
  "column-lineage": ["src/samples/img/ss-trace.jpg", [200, 520, 1100, 880]],
  "inherited-model": ["src/samples/img/hr-graph.jpg", [300, 100, 1150, 880]],
  "document-model": ["src/samples/img/ra-diagram.jpg", [190, 80, 1100, 500]],
  "lineage": ["src/samples/img/ss-trace.jpg", [560, 480, 1600, 900]],
  "scan": ["src/img/tool/scan-light.jpg", [40, 100, 1100, 560]],
  "diff": ["src/img/tool/diff-light.jpg", [0, 60, 1100, 560]],
  "home": ["src/samples/img/ss-trace.jpg", [200, 480, 1290, 900]],
};
const fileUrl = (p) => pathToFileURL(fileURLToPath(new URL(p, root))).href;
const font = (f) => fileUrl(`src/assets/fonts/${f}`);
const logo = read("src/_includes/partials/logo.svg.njk").replace(/\{[#%][\s\S]*?[#%]\}/g, "");
const esc = (s) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;");
const nb = (s) => esc(s).replace(/Power BI/g, "Power&nbsp;BI");
// The design system's tokens (light theme), as the site uses them.
const tokens = read("src/assets/css/trailsbi.css").match(/:root, \[data-theme="light"\]\{[^}]*\}/)[0];
const fonts = read("src/assets/css/trailsbi.css").match(/:root\{[^}]*\}/)[0];

// Place a picture in a box so that its focus part shows whole and the box is filled (as social.py does).
function placement([w, h], [fx0, fy0, fx1, fy1], bw, bh) {
  let fw = fx1 - fx0, fh = fy1 - fy0;
  if (fw / fh < bw / bh) { const nw = (fh * bw) / bh; fx0 -= (nw - fw) / 2; fw = nw; } else { fh = (fw * bh) / bw; }
  if (fw > w) { fh *= w / fw; fw = w; }
  if (fh > h) { fw *= h / fh; fh = h; }
  fx0 = Math.max(0, Math.min(fx0, w - fw)); fy0 = Math.max(0, Math.min(fy0, h - fh));
  const k = bw / fw;
  return `width:${(w * k).toFixed(1)}px;height:${(h * k).toFixed(1)}px;left:${(-fx0 * k).toFixed(1)}px;top:${(-fy0 * k).toFixed(1)}px`;
}
// JPEG size, read from its SOF marker, so the script needs no image library.
function jpegSize(path) {
  const b = readFileSync(new URL(path, root));
  for (let i = 2; i < b.length;) {
    const m = b[i + 1], len = b.readUInt16BE(i + 2);
    if (m >= 0xc0 && m <= 0xcf && ![0xc4, 0xc8, 0xcc].includes(m)) return [b.readUInt16BE(i + 7), b.readUInt16BE(i + 5)];
    i += 2 + len;
  }
  throw new Error(`no size in ${path}`);
}
const WIN = { w: 600 - 20, h: 406 - 20 };
const WIN_HOME = { w: 500 - 20, h: 406 - 20 };  // the product window's picture, inside its 10px frame

const css = `
@font-face { font-family: "Inter"; font-weight: 100 900; src: url("${font("inter-latin-wght.woff2")}"); }
@font-face { font-family: "Plus Jakarta Sans"; font-weight: 200 800; src: url("${font("plus-jakarta-sans-latin-wght.woff2")}"); }
${fonts}
${tokens}
* { box-sizing: border-box; }
body { margin: 0; }
.og { width: 1200px; height: 630px; position: relative; overflow: hidden; padding: 48px 56px 44px; display: flex; flex-direction: column;
  background: var(--tb-surface); color: var(--tb-text); font-family: var(--tb-font-sans); -webkit-font-smoothing: antialiased; }
.og .top { display: flex; justify-content: space-between; align-items: center; }
.og .top svg { height: 36px; width: auto; display: block; --logo-ink: var(--tb-logo-ink); --logo-acc: var(--tb-logo-accent); }
.og .chip { background: var(--tb-surface-subtle); border: 1px solid var(--tb-border); color: var(--tb-text-emphasis);
  font-weight: 600; font-size: 18px; line-height: 1; padding: 11px 20px; border-radius: 999px; }
.og .mid { flex: 1; display: flex; align-items: center; gap: 40px; }
.og .text { flex: 1; min-width: 0; }
.og h1 { margin: 0 0 18px; color: var(--tb-text-emphasis); font: 800 50px/1.08 var(--tb-font-display); letter-spacing: -0.03em; }
.og p { margin: 0; font-size: 21px; line-height: 1.48; }
.og .win { width: 600px; height: 406px; flex: none; padding: 10px; border-radius: 20px; background: var(--tb-surface-ground);
  border: 1px solid var(--tb-border); box-shadow: 0 12px 40px rgba(11, 18, 32, 0.08); }
.og .pic { position: relative; width: 100%; height: 100%; overflow: hidden; border-radius: 12px; border: 1px solid var(--tb-border); background: var(--tb-surface); }
.og .pic img { position: absolute; max-width: none; }
.og.tool h1 { font-size: 46px; }
.og.home h1 { font-size: 40px; line-height: 1.1; }
.og.home h1 span { color: var(--tb-text-subtle); }
.og.home p { font-size: 19px; }
.og.home .win { width: 500px; }
.og.tool p { font-size: 20px; }
.og .foot { display: flex; justify-content: space-between; align-items: baseline; }
.og .free { color: var(--tb-text-subtle); font-weight: 600; font-size: 21px; }
.og .site { color: var(--tb-accent); font-weight: 650; font-size: 25px; }
`;

const out = new URL("src/img/og/", root);
mkdirSync(out, { recursive: true });
const tmp = mkdtempSync(join(tmpdir(), "trailsbi-og-"));
const browser = await chromium.launch(process.env.CHROMIUM ? { executablePath: process.env.CHROMIUM } : {});
try {
  const page = await (await browser.newContext({ viewport: { width: 1200, height: 630 }, deviceScaleFactor: 2, colorScheme: "light" })).newPage();
  for (const q of images) {
    const file = join(tmp, `${q.slug}.html`);
    const [src, focus] = PICTURES[q.slug] || PICTURES.lineage;
    const win = q.home ? WIN_HOME : WIN;
    const pos = placement(jpegSize(src), focus, win.w, win.h);
    writeFileSync(file, `<!doctype html><meta charset="utf-8"><style>${css}</style>
<div class="og${q.tool ? " tool" : ""}${q.home ? " home" : ""}">
<div class="top">${logo}<span class="chip">${esc(q.chip)}</span></div>
<div class="mid"><div class="text"><h1>${nb(q.h)}${q.h2 ? ` <span>${nb(q.h2)}</span>` : ""}</h1><p>${nb(q.p)}</p></div><div class="win"><div class="pic"><img src="${fileUrl(src)}" alt="" style="${pos}"></div></div></div>
<div class="foot"><span class="free">Free · Open source</span><span class="site">trailsbi.com</span></div></div>`);
    await page.goto(pathToFileURL(file).href);
    await page.evaluate(() => document.fonts.ready);
    await page.waitForTimeout(200);
    const dest = q.home ? new URL("src/og.jpg", root) : new URL(`${q.slug}.jpg`, out);
    await page.screenshot({ path: fileURLToPath(dest), type: "jpeg", quality: 90 });
    console.log(fileURLToPath(dest).replace(fileURLToPath(root), ""));
  }
} finally {
  await browser.close();
  rmSync(tmp, { recursive: true, force: true });
}
writeFileSync(new URL("manifest.json", out), JSON.stringify({ inputs: ogInputsHash(live), components: ogComponentsHash(components) }, null, 2) + "\n");
