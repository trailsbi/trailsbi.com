// Pictures for the /lineage/ page, as the Lineage site board lays them out (design decision, 2 Jan 2027):
// Microsoft's Competitive Marketing Analysis sample (src/samples/live/cma.html, from tools/sample-lineage.py)
// with Units Previous Year picked. Whole windows: the hero (Map, Compact cards, Details open), the Graph,
// the model diagram and the views in the "One page" tabs. Parts of the page: cards, the Details pane, the
// Filters pane, Appearance and the top of Health. Light and dark, drawn at 1920 by 1080 and saved at 1600
// by 900 (parts at their own size, 2x).
//   python tools/sample-lineage.py   then   npm run build   then   node tools/lineage-page-screens.mjs
// Writes src/samples/img/lin-<name>.jpg and lin-<name>-dark.jpg, and src/_data/linShots.json with the size
// of each part picture.
import { existsSync, readFileSync, writeFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { chromium } from "playwright";
import { startServer } from "./serve.mjs";

const out = (f) => fileURLToPath(new URL(`../src/samples/img/${f}`, import.meta.url));
const sizesFile = fileURLToPath(new URL("../src/_data/linShots.json", import.meta.url));
const PICK = "Units Previous Year";
const sleep = (p, ms) => p.waitForTimeout(ms);
async function tab(p, name) { await p.locator(`[data-tab="${name}"]`).first().click(); await sleep(p, 700); }
async function press(p, sel) { const b = p.locator(sel).first(); if (await b.count() && await b.isVisible()) { await b.click(); await sleep(p, 600); } }
async function find(p, text, kind = "Measure") {
  await p.locator("#q").fill(text);
  await sleep(p, 400);
  for (let i = 0; i < 60; i++) {
    await p.locator("#q").press("Enter");
    await sleep(p, 350);
    const body = await p.evaluate(() => ["#panel", "#wsPanel"].map((s) => document.querySelector(s)?.textContent || "").join("\n"));
    if (body.includes(`${kind}${text}Table`)) { await p.locator("#q").fill(""); await sleep(p, 700); return true; }
  }
  throw new Error(`search did not reach ${kind} "${text}"`);
}
const map = async (p, { side = true, detailed = false } = {}) => { await tab(p, "graph"); await press(p, "#lnMap"); await press(p, detailed ? "#dDetailed" : "#dCompact"); await find(p, PICK); await press(p, side ? "#sideShow" : "#sideHide"); };

// Whole windows.
const WINDOWS = {
  hero: (p) => map(p),
  graph: async (p) => { await map(p); await press(p, "#lnGraph"); await sleep(p, 1800); },
  diagram: async (p) => { await tab(p, "model"); await press(p, "#mdDiag"); await sleep(p, 1200); },
  lineage: (p) => map(p, { side: false }),
  model: async (p) => { await tab(p, "model"); await press(p, "#mdList"); },
  reports: async (p) => { await tab(p, "report"); },
  health: async (p) => { await tab(p, "health"); },
  ai: async (p) => { await tab(p, "ai"); },
};
// Parts: a box on the page, found after the steps, taken at its own size.
const PARTS = {
  cards: [(p) => map(p, { side: false, detailed: true }), async (p) => {
    const c = p.locator("g.n.focus").first();
    const b = await c.boundingBox();
    return { x: Math.max(0, b.x - 260), y: Math.max(0, b.y - 170), width: 760, height: 400 };
  }],
  chain: [(p) => map(p), async (p) => { const b = await p.locator("#side").boundingBox(); return { ...b, height: Math.min(b.height, 640) }; }],
  filters: [async (p) => { await tab(p, "report"); }, async (p) => p.evaluate(() => {
    const f = [...document.querySelectorAll(".rfilters")].find((e) => e.offsetParent);
    const r = f.getBoundingClientRect();
    const bottom = Math.max(...[...f.querySelectorAll("*")].filter((e) => e.offsetParent && !e.children.length).map((e) => e.getBoundingClientRect().bottom));
    return { x: r.x, y: r.y, width: r.width, height: Math.min(r.height, bottom - r.y + 16) };
  })],
  appearance: [async (p) => { await press(p, "#setBtn"); await p.locator("#setNav").getByText("Appearance", { exact: true }).first().click(); await sleep(p, 700); }, async (p) => p.evaluate(() => {
    const s = [...document.querySelectorAll('#tab-set .setpage[data-page="appearance"] .tb-setpanel')].map((e) => e.getBoundingClientRect());
    return { x: s[0].x - 16, y: s[0].y - 16, width: s[0].width + 32, height: s[s.length - 1].bottom - s[0].y + 32 };
  })],
  "health-top": [async (p) => { await tab(p, "health"); }, async (p) => { const b = await p.locator("#healthDoc").boundingBox(); return { ...b, height: Math.min(b.height, 330) }; }],
};

const server = await startServer(0);
const base = `http://127.0.0.1:${server.address().port}`;
const browser = await chromium.launch();
const sizes = existsSync(sizesFile) ? JSON.parse(readFileSync(sizesFile, "utf8")) : {};
const only = (process.env.LIN || "").split(",").filter(Boolean);
try {
  for (const theme of ["light", "dark"]) {
    for (const [kind, set] of [["window", WINDOWS], ["part", PARTS]]) {
      const ctx = await browser.newContext({ viewport: { width: 1920, height: 1080 }, deviceScaleFactor: kind === "window" ? 1600 / 1920 : 2, colorScheme: theme });
      for (const [name, step] of Object.entries(set)) {
        if (only.length && !only.includes(name)) continue;
        const p = await ctx.newPage();
        try {
          await p.goto(`${base}/samples/live/cma.html`, { waitUntil: "networkidle" });
          await p.evaluate((t) => document.documentElement.setAttribute("data-theme", t), theme);
          await sleep(p, 600);
          const file = out(`lin-${name}${theme === "dark" ? "-dark" : ""}.jpg`);
          if (kind === "window") {
            await step(p);
            await p.mouse.move(1919, 1079);
            await p.screenshot({ type: "jpeg", quality: 84, path: file });
          } else {
            await step[0](p);
            await p.mouse.move(1919, 1079);
            const clip = await step[1](p);
            await p.screenshot({ type: "jpeg", quality: 88, path: file, clip });
            if (theme === "light") sizes[name] = { width: Math.round(clip.width), height: Math.round(clip.height) };
          }
          console.log(file.split("/").pop());
        } catch (e) { console.log(`  ${name} (${theme}): ${e.message.split("\n")[0]}`); }
        await p.close();
      }
      await ctx.close();
    }
  }
} finally {
  if (Object.keys(sizes).length) writeFileSync(sizesFile, JSON.stringify(sizes, null, 1) + "\n");
  await browser.close();
  server.close();
}
