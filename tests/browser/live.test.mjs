// Motion on the site. In 1.9 home and the tool pages had the particle field, the tools tabs and playing
// panels; 2.0 shows still pictures there, and no page has the old hover dots (live-cards.test.mjs).
// Everything works without JavaScript and with reduced motion (spec: 2026-12-02-live-site-design.md, 4-7).
import { test } from "node:test";
import assert from "node:assert/strict";
import { ctx, open } from "./setup.mjs";

const LIVE = ["/", "/scan/", "/lineage/", "/diff/"];
const titles = (page) => page.evaluate(() => [...document.querySelectorAll("main h2:not(.vh)")]
  .map((h) => ({ id: h.id, filter: getComputedStyle(h).filter, opacity: getComputedStyle(h).opacity })));

test("without JavaScript, every section title on the live pages is sharp and fully visible", async () => {
  for (const u of LIVE) {
    const { page, context } = await open(u, { javaScriptEnabled: false });
    for (const t of await titles(page)) assert.deepEqual([t.filter, t.opacity], ["none", "1"], `${u} #${t.id}`);
    await context.close();
  }
});

test("with reduced motion, html has no .motion class and titles are sharp", async () => {
  for (const u of LIVE) {
    const { page, context } = await open(u, { reducedMotion: "reduce" });
    assert.equal(await page.evaluate(() => document.documentElement.classList.contains("motion")), false, u);
    for (const t of await titles(page)) assert.deepEqual([t.filter, t.opacity], ["none", "1"], `${u} #${t.id}`);
    await context.close();
  }
});

test("no console errors or CSP violations on the live pages", async () => {
  const context = await ctx.browser.newContext({ viewport: { width: 1440, height: 900 } });
  const p = await context.newPage();
  const problems = [];
  p.on("pageerror", (e) => problems.push(String(e)));
  p.on("console", (m) => { if (m.type() === "error") problems.push(m.text()); });
  for (const u of LIVE) {
    await p.goto(ctx.base + u, { waitUntil: "load" });
    await p.evaluate(async () => { document.documentElement.style.scrollBehavior = "auto"; scrollTo(0, document.body.scrollHeight); await new Promise((r) => setTimeout(r, 300)); });
  }
  await context.close();
  assert.deepEqual(problems, []);
});

// 2.0 (the boards, 26 Dec 2026): home and the tool pages show still pictures of the tool in place of the
// particle field, the tools tabs and the playing panels. Nothing draws or moves on them, and they load no
// motion script.
test("home and the tool pages: no canvas, no motion script, and nothing animates", async () => {
  for (const u of LIVE) {
    const { page, context } = await open(u, { viewport: { width: 1440, height: 900 } });
    await page.waitForTimeout(500);
    const r = await page.evaluate(() => ({
      canvas: document.querySelectorAll("main canvas").length,
      scripts: [...document.scripts].map((s) => s.getAttribute("src")).filter((s) => /\/(live|init)\.js$/.test(s || "")),
      running: document.getAnimations().filter((a) => a.playState === "running" && a.effect?.getTiming().iterations === Infinity).length,
      motion: document.documentElement.classList.contains("motion"),
    }));
    assert.deepEqual(r, { canvas: 0, scripts: [], running: 0, motion: false }, u);
    await context.close();
  }
});

test("only home and the tool pages have the field", async () => {
  for (const u of ["/setup/"]) {
    const { page, context } = await open(u);
    assert.equal(await page.locator("canvas.field").count(), 0, u);
    await context.close();
  }
});

// The Scan and Diff pages show what the tool printed for the Shop test project, as text in a code panel
// that scrolls inside itself on a phone; the page never scrolls sideways.
for (const w of [1440, 390]) {
  test(`Scan and Diff at ${w}px: the terminal shows the tool's own lines, scrolling inside its panel`, async () => {
    for (const [u, cmd] of [["/scan/", "trailsbi scan"], ["/diff/", "trailsbi diff"]]) {
      const { page, context } = await open(u, { viewport: { width: w, height: 900 } });
      const r = await page.evaluate(() => { const t = document.querySelector(".p-term"), b = t.getBoundingClientRect(); return { text: t.textContent, lines: t.textContent.split("\n").length, overflow: getComputedStyle(t).overflowX, inside: b.right <= document.documentElement.clientWidth + 0.5, page: document.documentElement.scrollWidth }; });
      assert.ok(r.text.includes(cmd), `${u}: the terminal doesn't run ${cmd}`);
      assert.ok(r.lines >= 8, `${u}: ${r.lines} lines`);
      assert.equal(r.overflow, "auto", u);
      assert.ok(r.inside && r.page <= w, `${u}: the terminal runs past the screen`);
      await context.close();
    }
  });
}
