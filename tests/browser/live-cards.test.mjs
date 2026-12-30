// The hover dots on the live pages' cards, the 2.0 cards' hover, and the tool headings. 1.9's question stack
// and dotted security shield are gone from home in 2.0 (its question cards and facts: layout.test.mjs).
// Split from live.test.mjs so the two run side by side in CI.
import { test } from "node:test";
import assert from "node:assert/strict";
import { ctx, open } from "./setup.mjs";

// The live pages' cards (the user, 3 Dec 2026; Articles, 9 Dec 2026): on hover a field of small dots fades in at
// the bottom right, in the theme's greys with a few teal ones that light up at random, and the border darkens (2.0).
// In 2.0 home and the tool pages have plain cards (layout.test.mjs); these are the cards on Articles.
const DOT_PAGE = "/blog/";
const DOT_CARDS = ".post-feature, .post-cards > li";

const dotState = (page, i, cards = DOT_CARDS) => page.evaluate(([sel, i]) => {
  const card = document.querySelectorAll(sel)[i], c = card.querySelector(":scope > canvas.dots");
  const probe = document.createElement("i"); probe.style.setProperty("color", "var(--teal)"); document.body.append(probe);
  const teal = getComputedStyle(probe).color; probe.style.setProperty("color", "var(--tb-border-control)"); const control = getComputedStyle(probe).color; probe.remove();
  if (!c) return { canvas: false };
  const px = c.width && c.height ? c.getContext("2d").getImageData(0, 0, c.width, c.height).data : [];
  let drawn = 0; const tealAt = [];
  for (let k = 0; k < px.length; k += 4) {
    if (px[k + 3] < 40) continue;
    drawn++;
    if (px[k + 1] - px[k] > 50 && px[k + 2] - px[k] > 30 && px[k + 3] > 200) tealAt.push(k / 4);
  }
  return { canvas: true, opacity: Number(getComputedStyle(c).opacity), hidden: c.getAttribute("aria-hidden"),
    border: getComputedStyle(card).borderTopColor, bg: getComputedStyle(card).backgroundColor, teal, control, drawn, tealAt: tealAt.filter((_, n) => n % 7 === 0).join(",") };
}, [cards, i]);

test("hovering an article card fades in its dots, with teal ones that come and go, and a darker border", async () => {
  const { page, context } = await open(DOT_PAGE, { viewport: { width: 1440, height: 900 } });
  const n = await page.locator(DOT_CARDS).count();
  assert.ok(n >= 3, `${n} cards`);
  for (let i = 0; i < n; i++) {
    const card = page.locator(DOT_CARDS).nth(i);
    // In the middle of the window, so the corner the pointer goes to is on screen.
    await card.evaluate((el) => { document.documentElement.style.scrollBehavior = "auto"; el.scrollIntoView({ block: "center" }); });
    await page.mouse.move(2, 2);
    await page.waitForTimeout(450);
    const before = await dotState(page, i);
    assert.ok(before.canvas, `card ${i + 1} has no dots`);
    assert.equal(before.hidden, "true");
    assert.equal(before.opacity, 0, `card ${i + 1}: the dots show before hover`);
    assert.notEqual(before.border, before.control, `card ${i + 1}: dark border before hover`);
    const b = await card.boundingBox();
    await page.mouse.move(b.x + b.width - 6, b.y + b.height - 6);
    await page.waitForTimeout(600);
    const on = await dotState(page, i);
    assert.equal(on.opacity, 1, `card ${i + 1}: the dots did not fade in`);
    assert.equal(on.border, on.control, `card ${i + 1}: the border does not darken on hover`); // 2.0: the boards' hover edge
    assert.equal(on.bg, before.bg, `card ${i + 1}: the background changes on hover`);
    assert.ok(on.drawn > 200, `card ${i + 1}: almost nothing drawn (${on.drawn} pixels)`);
    if (i === 0 || i === 1) {
      const seen = new Set([on.tealAt]);
      for (let k = 0; k < 6; k++) { await page.waitForTimeout(500); seen.add((await dotState(page, i)).tealAt); }
      assert.ok([...seen].some((s) => s !== ""), `card ${i + 1}: no teal dots`);
      assert.ok(seen.size > 2, `card ${i + 1}: the teal dots stay still`);
    }
  }
  await page.mouse.move(2, 2);
  await page.waitForTimeout(600);
  assert.equal((await dotState(page, n - 1)).opacity, 0, "the dots stay after the pointer leaves");
  await context.close();
});

test("reduced motion: the hover dots show still, teal ones included, and nothing moves", async () => {
  const { page, context } = await open(DOT_PAGE, { viewport: { width: 1440, height: 900 }, reducedMotion: "reduce" });
  const card = page.locator(DOT_CARDS).first();
  await card.scrollIntoViewIfNeeded();
  const b = await card.boundingBox();
  await page.mouse.move(b.x + b.width - 6, b.y + b.height - 6);
  await page.waitForTimeout(100);
  const a = await dotState(page, 0);
  assert.equal(a.opacity, 1, "the dots did not show");
  assert.ok(a.tealAt !== "", "no teal dots");
  await page.waitForTimeout(2000);
  assert.equal((await dotState(page, 0)).tealAt, a.tealAt, "the teal dots moved");
  await context.close();
});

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

// The articles' latest article and cards hover with a darker border and the dots, and so do the boxes on Samples,
// Feedback and Design partners (the user, 9 Dec 2026). The tool pages' cards are plain in 2.0.
test("hovering a card on Articles, Samples, Feedback, Design partners, Support or Changelog: a darker border and the dots, with the card's own background", async () => {
  for (const [u, sel] of [["/blog/", ".post-feature"], ["/blog/", ".post-cards > li"],
    ["/samples/", ".post-feature"], ["/feedback/", ".box-cards > li"], ["/design-partners/", ".box-cards > li"],
    ["/support/", ".box-cards > li"], ["/support/", ".box-note"], ["/feedback/", ".box-note"], ["/design-partners/", ".box-note"],
    ["/samples/human-resources/lineage/", ".view-cards > figure"], ["/changelog/", ".changelog-intro"]]) {
    const { page, context } = await open(u, { viewport: { width: 1440, height: 900 } });
    await page.locator(sel).first().scrollIntoViewIfNeeded();
    await page.mouse.move(2, 2);
    await page.waitForTimeout(400);
    const before = await dotState(page, 0, sel);
    assert.ok(before.canvas, `${u}: the card has no dots`);
    assert.equal(before.opacity, 0, u);
    const b = await page.locator(sel).first().boundingBox();
    await page.mouse.move(b.x + b.width - 8, b.y + b.height - 8);
    await page.waitForTimeout(600);
    const on = await dotState(page, 0, sel);
    assert.equal(on.opacity, 1, `${u}: the dots did not fade in`);
    assert.equal(on.border, on.control, `${u}: the border does not darken`);
    assert.equal(on.bg, before.bg, `${u}: the background changes on hover`);
    await context.close();
  }
});

// The greys show on every card, in a dark and a light theme.
for (const scheme of ["dark", "light"]) test(`the hover dots' greys show on the latest article and on a card (${scheme})`, async () => {
  const { page, context } = await open(DOT_PAGE, { viewport: { width: 1440, height: 900 }, reducedMotion: "reduce", colorScheme: scheme });
  const contrast = async (i) => {
    const card = page.locator(DOT_CARDS).nth(i);
    await card.scrollIntoViewIfNeeded();
    const b = await card.boundingBox();
    await page.mouse.move(b.x + b.width - 6, b.y + b.height - 6);
    await page.waitForTimeout(100);
    return page.evaluate(([sel, i]) => {
      // Each drawn pixel laid over the card's background: how many stand out from it by 30+ in a channel.
      const card = document.querySelectorAll(sel)[i], c = card.querySelector("canvas.dots"), px = c.getContext("2d").getImageData(0, 0, c.width, c.height).data;
      const bg = getComputedStyle(card).backgroundColor.match(/[0-9.]+/g).map(Number);
      let drawn = 0, seen = 0;
      for (let k = 0; k < px.length; k += 4) {
        if (px[k + 3] < 20) continue;
        drawn++;
        const a = px[k + 3] / 255;
        if ([0, 1, 2].some((ch) => Math.abs(px[k + ch] * a + bg[ch] * (1 - a) - bg[ch]) >= 30)) seen++;
      }
      return seen / drawn;
    }, [DOT_CARDS, i]);
  };
  const feature = await contrast(0), card = await contrast(1);
  assert.ok(feature > 0.8, `only ${Math.round(feature * 100)}% of the latest article's dots show`);
  assert.ok(card > 0.8, `only ${Math.round(card * 100)}% of the card's dots show`);
  await context.close();
});

// The hover dots are circles, not squares (the user, 3 Dec 2026): the solid top row of a 7px grey dot is 3 to 5px,
// where a square's is its full 7px.
test("the hover dots are round", async () => {
  const { page, context } = await open(DOT_PAGE, { viewport: { width: 1440, height: 900 }, reducedMotion: "reduce", deviceScaleFactor: 1 });
  const card = page.locator(DOT_CARDS).first();
  await card.scrollIntoViewIfNeeded();
  const b = await card.boundingBox();
  await page.mouse.move(b.x + b.width - 6, b.y + b.height - 6);
  await page.waitForTimeout(100);
  const tops = await page.evaluate((sel) => {
    const c = document.querySelector(sel).querySelector("canvas.dots"), W = c.width, H = c.height;
    const px = c.getContext("2d").getImageData(0, 0, W, H).data, at = (x, y) => (y * W + x) * 4;
    const grey = (k) => px[k + 3] > 0 && Math.abs(px[k] - px[k + 1]) < 20 && Math.abs(px[k + 1] - px[k + 2]) < 20;
    const runs = [];
    // A dot's top row: grey pixels with nothing grey right above them; measure the solid part of the run.
    for (let y = 1; y < H && runs.length < 20; y++) for (let x = 0; x < W && runs.length < 20; x++) {
      const k = at(x, y);
      if (!grey(k) || grey(at(x, y - 1)) || (x > 0 && grey(at(x - 1, y)))) continue;
      let n = 0, solid = 0, max = 0;
      while (x + n < W && grey(at(x + n, y))) { max = Math.max(max, px[at(x + n, y) + 3]); n++; }
      for (let i = 0; i < n; i++) if (px[at(x + i, y) + 3] >= 0.8 * max) solid++;
      runs.push(solid);
    }
    return runs;
  }, DOT_CARDS);
  assert.ok(tops.length >= 10, "too few dots to measure");
  assert.ok(tops.every((n) => n <= 5), `square tops: ${tops}`);
  await context.close();
});

// The cards' dots get smaller going up, as in the hero (the user, 4 Dec 2026).
test("the card hover dots are larger at the bottom than at the top of their field", async () => {
  const { page, context } = await open(DOT_PAGE, { viewport: { width: 1440, height: 900 }, reducedMotion: "reduce", deviceScaleFactor: 1 });
  const card = page.locator(DOT_CARDS).nth(1);
  await card.scrollIntoViewIfNeeded();
  const b = await card.boundingBox();
  await page.mouse.move(b.x + b.width - 6, b.y + b.height - 6);
  await page.waitForTimeout(100);
  const r = await page.evaluate((sel) => {
    const c = document.querySelectorAll(sel)[1].querySelector("canvas.dots"), W = c.width, H = c.height;
    const px = c.getContext("2d").getImageData(0, 0, W, H).data, seen = new Uint8Array(W * H), dots = [];
    const grey = (i) => px[i * 4 + 3] >= 25 && Math.abs(px[i * 4] - px[i * 4 + 1]) < 20;
    for (let i = 0; i < W * H; i++) {
      if (seen[i] || !grey(i)) continue;
      let n = 0, sy = 0; const st = [i]; seen[i] = 1;
      while (st.length) {
        const j = st.pop(), x = j % W, y = (j - x) / W; n++; sy += y;
        for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
          const nx = x + dx, ny = y + dy, m = ny * W + nx;
          if (nx >= 0 && ny >= 0 && nx < W && ny < H && !seen[m] && grey(m)) { seen[m] = 1; st.push(m); }
        }
      }
      dots.push({ n, y: sy / n });
    }
    const ys = dots.map((d) => d.y), lo = Math.min(...ys), hi = Math.max(...ys), band = (hi - lo) / 3;
    const mean = (ds) => ds.reduce((t, d) => t + d.n, 0) / ds.length;
    return { bottom: mean(dots.filter((d) => d.y >= hi - band)), top: mean(dots.filter((d) => d.y <= lo + band)), count: dots.length };
  }, DOT_CARDS);
  assert.ok(r.count >= 20, `only ${r.count} dots`);
  assert.ok(r.bottom > 1.8 * r.top, `dots are ${r.bottom.toFixed(1)}px at the bottom and ${r.top.toFixed(1)}px at the top`);
  await context.close();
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
