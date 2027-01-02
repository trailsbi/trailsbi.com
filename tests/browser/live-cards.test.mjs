// The 2.0 cards' hover, and the tool headings. 1.9's hover dots, hero dot field and dotted security shield are
// gone in 2.0 (the user, 1 Jan 2027: "these dots are from old design"); a card's hover only darkens its edge.
// Split from live.test.mjs so the two run side by side in CI.
import { test } from "node:test";
import assert from "node:assert/strict";
import { ctx, open } from "./setup.mjs";

// 2.0 (the boards): the links that are boxes on home and the tool pages show the pointer by a darker border,
// with their own background: the New pill above home's headline and the Also check cards.
test("hovering home's New pill or an Also check card: a darker border and the same background", async () => {
  for (const [u, sel] of [["/", ".h-new"], ["/scan/", ".p-also-card"], ["/lineage/", ".p-also-card"], ["/diff/", ".p-also-card"]]) {
    const { page, context } = await open(u, { viewport: { width: 1440, height: 900 }, reducedMotion: "reduce" });
    const el = page.locator(`main ${sel}`).first();
    await el.scrollIntoViewIfNeeded();
    await page.mouse.move(2, 2);
    const look = () => el.evaluate((e) => ({ border: getComputedStyle(e).borderTopColor, bg: getComputedStyle(e).backgroundColor }));
    const before = await look();
    const b = await el.boundingBox();
    await page.mouse.move(b.x + b.width - 8, b.y + b.height / 2);
    await page.waitForTimeout(250);
    const on = await look();
    assert.notEqual(on.border, before.border, `${u} ${sel}: the border doesn't change`);
    assert.equal(on.bg, before.bg, `${u} ${sel}: the background changes`);
    await context.close();
  }
});

// Every card on the site hovers with a darker edge, its own background and no dots (1 Jan 2027), light and dark.
for (const scheme of ["dark", "light"]) test(`hovering a card on Articles, Samples, Feedback, Design partners, Support or Changelog: a darker border, the same background and no dots (${scheme})`, async () => {
  for (const [u, sel] of [["/blog/", ".post-feature"], ["/blog/", ".post-cards > li"],
    ["/samples/", ".post-feature"], ["/feedback/", ".box-cards > li"], ["/design-partners/", ".box-cards > li"],
    // Support's and Feedback's notes are plain filled notes, not cards, as their boards show (design decision, 2 Jan 2027).
    ["/support/", ".box-cards > li"], ["/design-partners/", ".box-note"],
    ["/samples/human-resources/lineage/", ".view-cards > figure"], ["/changelog/", ".changelog-intro"], ["/problems/", ".post-feature, .post-cards > li"]]) {
    const { page, context } = await open(u, { viewport: { width: 1440, height: 900 }, colorScheme: scheme });
    const el = page.locator(sel).first();
    if (!(await el.count())) { await context.close(); continue; }
    await el.scrollIntoViewIfNeeded();
    await page.mouse.move(2, 2);
    await page.waitForTimeout(250);
    const look = () => el.evaluate((e) => ({ border: getComputedStyle(e).borderTopColor, bg: getComputedStyle(e).backgroundColor, dots: e.querySelectorAll("canvas, .dots").length }));
    const before = await look();
    const b = await el.boundingBox();
    await page.mouse.move(b.x + b.width - 8, b.y + b.height - 8);
    await page.waitForTimeout(400);
    const on = await look();
    assert.notEqual(on.border, before.border, `${u} ${sel}: the border does not darken`);
    assert.equal(on.bg, before.bg, `${u} ${sel}: the background changes on hover`);
    assert.equal(on.dots, 0, `${u} ${sel}: the card has dots`);
    await context.close();
  }
});

// No dot field anywhere: not behind home's hero, not in the security band, not on any card.
test("no page draws the old dots: no hero field, no dotted shield, no card dots", async () => {
  for (const u of ["/", "/scan/", "/lineage/", "/diff/", "/blog/", "/samples/", "/design-partners/", "/feedback/"]) {
    const { page, context } = await open(u, { viewport: { width: 1440, height: 900 } });
    await page.waitForTimeout(300);
    const n = await page.evaluate(() => document.querySelectorAll("canvas.field, canvas.page-dots, .sheet-dots, .has-dots, .card > canvas.dots").length);
    assert.equal(n, 0, `${u}: old dots on the page`);
    await context.close();
  }
});

// No page dot grid on home (the user tried it, 4 Dec 2026, and took it out: too much, distracting).
test("home has no dot grid behind the sections", async () => {
  const { page, context } = await open("/", { viewport: { width: 1440, height: 900 } });
  assert.equal(await page.locator("canvas.page-dots").count(), 0, "home draws a page dot grid");
  await context.close();
});

// The tool name beside the logo (2.0 boards), on home's question cards and the Also check cards: the logo, a
// hairline, then the tool's name, centred on one line; screen readers hear "TrailsBI Scan".
test("tool headings: the logo, a hairline and the tool's name on one line, read as TrailsBI and the name", async () => {
  for (const [u, sel] of [["/", ".h-card .h-tool"], ["/scan/", ".p-also-card .h-tool"]]) for (const w of [1440, 390]) {
    const { page, context } = await open(u, { viewport: { width: w, height: 900 } });
    await page.evaluate(() => document.fonts.ready);
    const r = await page.evaluate((sel) => [...document.querySelectorAll(sel)].map((t) => {
      const logo = t.querySelector(".h-logo svg").getBoundingClientRect(), name = t.querySelector(".h-tool-name"), n = name.getBoundingClientRect();
      return { name: name.textContent.trim(), heard: t.querySelector(".vh")?.textContent.trim(), mid: Math.abs((logo.top + logo.bottom) / 2 - (n.top + n.bottom) / 2), after: n.left >= logo.right, line: getComputedStyle(name).borderLeftWidth };
    }), sel);
    assert.ok(r.length >= 2, `${u}: ${r.length} headings`);
    for (const x of r) {
      assert.equal(x.heard, `TrailsBI ${x.name}`, `${u} at ${w}px`);
      assert.ok(x.mid <= 2 && x.after, `${u} at ${w}px ${x.name}: not on the logo's line`);
      assert.equal(x.line, "1px", `${u} at ${w}px ${x.name}: no hairline`);
    }
    await context.close();
  }
});
