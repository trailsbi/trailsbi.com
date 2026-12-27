// Pictures of the 2.0 tool for the site's product windows and cards, in light and dark: each page a run
// wrote (src/samples/live/), drawn 1200 by 720 at 1.5x, in the tool's own Appearance. Lineage also picks
// an item first, so the picture shows what feeds it and what uses it.
//   python tools/shop-runs.py   then   npm run build   then   node tools/tool-screens.mjs
// Writes src/img/tool/<name>-<theme>.jpg. Run in CI (.github/workflows/preview.yml), where Chromium is.
import { mkdirSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { chromium } from "playwright";
import { startServer } from "./serve.mjs";

const SHOTS = [
  { name: "scan", page: "/samples/live/shop-scan.html" },
  { name: "diff", page: "/samples/live/shop-diff.html" },
  { name: "scan-clean", page: "/samples/live/shop-scan-clean.html" },
  { name: "lineage", page: "/samples/live/shop-lineage.html", pick: "Total Sales" },
];
const out = (f) => fileURLToPath(new URL(`../src/img/tool/${f}`, import.meta.url));
mkdirSync(out(""), { recursive: true });
const server = await startServer(0);
const base = `http://127.0.0.1:${server.address().port}`;
const browser = await chromium.launch();
try {
  for (const theme of ["light", "dark"]) {
    const ctx = await browser.newContext({ viewport: { width: 1200, height: 720 }, deviceScaleFactor: 1.5, colorScheme: theme });
    for (const s of SHOTS) {
      const p = await ctx.newPage();
      await p.goto(base + s.page, { waitUntil: "networkidle" });
      await p.evaluate((t) => document.documentElement.setAttribute("data-theme", t), theme);
      await p.waitForTimeout(500);
      if (s.pick) {
        const card = p.getByText(s.pick, { exact: true }).first();
        if (await card.count()) { await card.click(); await p.waitForTimeout(600); }
      }
      await p.mouse.move(1199, 719);
      await p.screenshot({ type: "jpeg", quality: 82, path: out(`${s.name}-${theme}.jpg`) });
      console.log(`${s.name}-${theme}.jpg`);
      await p.close();
    }
    await ctx.close();
  }
} finally {
  await browser.close();
  server.close();
}
