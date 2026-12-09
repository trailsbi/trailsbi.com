// The pictures the live panels switch to after their run, in the dark theme. Scan and Diff: the whole
// page each run wrote (src/samples/live/ss-scan.html and ss-diff.html, from tools/live-output.py); the
// panel scrolls it from top to bottom. Lineage: the lineage map of the page its run wrote
// (src/samples/live/cma-lineage.html) with the measure Units YoY Change picked, the map alone, with its
// column headings but none of the page's header, toolbar or side panel, down to the last row its lineage
// lights up; the panel pans it from left to right and back.
//   py -3 tools/live-output.py   then   node tools/live-screens.mjs
// Writes src/img/live/scan.jpg and diff.jpg: the page drawn 840 wide, its full height, at 1.5x so it
// stays sharp; src/img/live/lineage.jpg, the map at its own size (the panel shows it smaller); and
// src/_data/liveScreens.json with each picture's size in CSS pixels, for its <img>.
import { chromium } from "playwright";
import { mkdirSync, writeFileSync } from "node:fs";
import { fileURLToPath, pathToFileURL } from "node:url";

const file = (p) => fileURLToPath(new URL(`../src/${p}`, import.meta.url));
mkdirSync(file("img/live"), { recursive: true });

const sizes = {};
const browser = await chromium.launch();
const ctx = await browser.newContext({ viewport: { width: 840, height: 1000 }, deviceScaleFactor: 1.5, colorScheme: "dark" });
for (const name of ["scan", "diff"]) {
  const p = await ctx.newPage();
  await p.goto(pathToFileURL(file(`samples/live/ss-${name}.html`)).href);
  await p.waitForTimeout(800);
  await p.mouse.move(839, 0);
  const height = await p.evaluate(() => Math.ceil(document.documentElement.scrollHeight));
  await p.screenshot({ type: "jpeg", quality: 78, fullPage: true, path: file(`img/live/${name}.jpg`) });
  sizes[name] = { width: 840, height };
  await p.close();
}
// Lineage: the map at 100% in a window wide and tall enough to hold it all.
{
  const p = await (await browser.newContext({ viewport: { width: 3400, height: 2100 }, colorScheme: "dark" })).newPage();
  await p.goto(pathToFileURL(file("samples/live/cma-lineage.html")).href);
  await p.waitForTimeout(800);
  await p.getByText("Lineage", { exact: true }).first().click();
  await p.waitForTimeout(600);
  await p.locator("#canvas").getByText("Units YoY Change", { exact: true }).first().click();
  await p.waitForTimeout(600);
  await p.mouse.move(0, 0);
  // The map alone, over the whole window, on the page's own background.
  const bg = await p.evaluate(() => getComputedStyle(document.body).backgroundColor);
  await p.addStyleTag({ content: `#canvas { position: fixed !important; inset: 0 !important; z-index: 99999 !important; overflow: visible !important; background: ${bg} !important; }` });
  await p.waitForTimeout(400);
  const box = await p.evaluate(() => {
    const r = (sel) => [...document.querySelectorAll(sel)].map((g) => g.getBoundingClientRect());
    const lit = r("#svg g.n.up, #svg g.n.down, #svg g.n.focus"), all = r("#svg g.n"), heads = r("#svg text.colhead");
    return { top: Math.min(...heads.map((b) => b.top)), bottom: Math.max(...lit.map((b) => b.bottom)), left: Math.min(...all.map((b) => b.left)), right: Math.max(...all.map((b) => b.right)) };
  });
  const clip = { x: Math.max(0, Math.floor(box.left - 20)), y: Math.max(0, Math.floor(box.top - 16)) };
  clip.width = Math.ceil(box.right + 20) - clip.x;
  clip.height = Math.ceil(box.bottom + 4) - clip.y;
  await p.screenshot({ type: "jpeg", quality: 80, clip, path: file("img/live/lineage.jpg") });
  sizes.lineage = { width: clip.width, height: clip.height };
}
await browser.close();
writeFileSync(file("_data/liveScreens.json"), JSON.stringify(sizes, null, 2) + "\n");
console.log(JSON.stringify(sizes));
