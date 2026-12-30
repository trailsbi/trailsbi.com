// The picture at the top of the tool's README: the homepage hero and the top of its Lineage window, light,
// at twice the pixels, into .shots/readme-hero.jpg (the preview workflow keeps it on preview-shots).
// Usage: node tools/readme-hero.mjs   (after npm run build)
import { mkdirSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { chromium } from "playwright";
import { startServer } from "./serve.mjs";

const out = new URL("../.shots/", import.meta.url);
mkdirSync(out, { recursive: true });
const server = await startServer(0);
const browser = await chromium.launch();
try {
  const context = await browser.newContext({ viewport: { width: 1440, height: 1200 }, deviceScaleFactor: 2, colorScheme: "light" });
  const page = await context.newPage();
  await page.goto(`http://127.0.0.1:${server.address().port}/`, { waitUntil: "networkidle" });
  await page.evaluate(() => document.fonts.ready);
  await page.waitForFunction(() => [...document.querySelectorAll('.h-pane[data-pane="lineage"] img')].some((i) => i.complete && i.naturalWidth > 0));
  const clip = await page.evaluate(() => {
    const pill = document.querySelector(".h-hero .h-new").getBoundingClientRect(), win = document.querySelector(".h-stage .h-window").getBoundingClientRect();
    const top = Math.round(pill.top - 64);
    return { x: 0, y: top, width: 1440, height: Math.round(win.top + 300 - top) };
  });
  await page.screenshot({ path: fileURLToPath(new URL("readme-hero.jpg", out)), clip, type: "jpeg", quality: 88 });
  console.log("readme-hero.jpg", JSON.stringify(clip));
} finally {
  await browser.close();
  server.close();
}
