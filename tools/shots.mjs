// Screenshots of built pages at 390, 768 and 1440 px, in the site's one theme (dark), into .shots/.
// Usage: node tools/shots.mjs [/path/ ...]   (no paths = every page)
import { mkdirSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { chromium } from "playwright";
import { startServer } from "./serve.mjs";
import { pages } from "../tests/helpers.mjs";

const paths = process.argv.slice(2).length ? process.argv.slice(2) : pages();
const widths = [390, 768, 1440];
const out = new URL("../.shots/", import.meta.url);
mkdirSync(out, { recursive: true });

const server = await startServer(0);
const base = `http://127.0.0.1:${server.address().port}`;
const browser = await chromium.launch();
try {
  for (const theme of ["dark"]) {
    for (const width of widths) {
      const context = await browser.newContext({ viewport: { width, height: 900 }, colorScheme: theme });
      const page = await context.newPage();
      for (const p of paths) {
        await page.goto(base + p, { waitUntil: "networkidle" });
        const name = (p.replace(/^\/|\/$/g, "").replace(/[\/.]/g, "_") || "home") + `-${width}-${theme}.png`;
        await page.screenshot({ path: fileURLToPath(new URL(name, out)), fullPage: true });
        console.log(name);
      }
      await context.close();
    }
  }
} finally {
  await browser.close();
  server.close();
}
