// Screenshots of built pages at 390, 768 and 1440 px, light and dark, into .shots/.
// Usage: node tools/shots.mjs [/path/ ...]   (no paths = every page)
// SHOT_WIDTHS="1440,390" and SHOT_THEMES="light" narrow the set; SHOT_JPEG=1 writes small JPEGs instead.
import { mkdirSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { chromium } from "playwright";
import { startServer } from "./serve.mjs";
import { pages } from "../tests/helpers.mjs";

const paths = process.argv.slice(2).length ? process.argv.slice(2) : pages();
const widths = (process.env.SHOT_WIDTHS || "390,768,1440").split(",").map(Number);
const themes = (process.env.SHOT_THEMES || "light,dark").split(",");
const out = new URL("../.shots/", import.meta.url);
mkdirSync(out, { recursive: true });

const server = await startServer(0);
const base = `http://127.0.0.1:${server.address().port}`;
const browser = await chromium.launch();
try {
  for (const theme of themes) {
    for (const width of widths) {
      const context = await browser.newContext({ viewport: { width, height: 900 }, colorScheme: theme });
      const page = await context.newPage();
      for (const p of paths) {
        await page.goto(base + p, { waitUntil: "networkidle" });
        // Scroll to the end and back, so lazy pictures load before the full-page picture is taken.
        await page.evaluate(async () => { for (let y = 0; y < document.body.scrollHeight; y += 600) { window.scrollTo(0, y); await new Promise((r) => setTimeout(r, 60)); } window.scrollTo(0, 0); });
        await page.waitForTimeout(400);
        const jpeg = !!process.env.SHOT_JPEG;
        const name = (p.replace(/^\/|\/$/g, "").replace(/[\/.]/g, "_") || "home") + `-${width}-${theme}.${jpeg ? "jpg" : "png"}`;
        await page.screenshot({ path: fileURLToPath(new URL(name, out)), fullPage: true, ...(jpeg ? { type: "jpeg", quality: 70 } : {}) });
        console.log(name);
      }
      await context.close();
    }
  }
} finally {
  await browser.close();
  server.close();
}
