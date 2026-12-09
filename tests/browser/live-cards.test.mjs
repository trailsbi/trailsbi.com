// The live pages' questions stack and the hover dots on cards, the security shield and the tool headings.
// Split from live.test.mjs so the two run side by side in CI.
import { test } from "node:test";
import assert from "node:assert/strict";
import { ctx, open } from "./setup.mjs";

// The questions section: a stack of cards. The top card's highlight is marked word by word, then the
// card leaves and the next one comes to the top, in order, round and round. Only while the stack is in
// view in a visible tab, round and round (no Pause: the user took it out, 3 Dec 2026); with reduced motion it is a plain list.
async function toQs(page) {
  await page.evaluate(() => { const d = document.documentElement; d.style.scrollBehavior = "auto"; d.style.scrollSnapType = "none"; document.querySelector(".qstack").scrollIntoView({ block: "center" }); });
  await page.mouse.move(2, 2);
}
const qsState = (page) => page.evaluate(() => {
  const lis = [...document.querySelectorAll(".qstack > li")];
  return { top: lis.findIndex((l) => l.classList.contains("s0")), pause: !!document.querySelector(".q-pause"), stacked: document.querySelector(".qstack").classList.contains("stacked") };
});

for (const [w, h] of [[1440, 900], [390, 844]]) {
  test(`questions at ${w}px: the top card's highlight is marked word by word, then the next card comes to the top, in order`, async () => {
    const { page, context } = await open("/", { viewport: { width: w, height: h } });
    await toQs(page);
    const out = await page.evaluate(() => new Promise((done) => {
      const lis = [...document.querySelectorAll(".qstack > li")], words = [...lis[0].querySelectorAll("mark.hl .w")], t0 = performance.now(), out = [];
      (function frame() {
        out.push({ t: performance.now() - t0, top: lis.findIndex((l) => l.classList.contains("s0")), on: words.map((x) => x.classList.contains("on")),
          vis: lis.map((l) => Number(getComputedStyle(l).opacity) > 0.5) });
        const tops = new Set(out.map((r) => r.top));
        if (!(tops.has(2) && out[out.length - 1].top === 2) && performance.now() - t0 < 20000) requestAnimationFrame(frame);
        else done(out);
      })();
    }));
    const order = out.map((r) => r.top).filter((v, i, a) => v !== a[i - 1]);
    assert.deepEqual(order.slice(0, 3), [0, 1, 2], `the cards do not come to the top in order: ${order}`);
    // Each word lights before the next one, and all are lit before the card leaves.
    const firstOn = out[0].on.map((_, k) => out.find((r) => r.on[k])?.t);
    assert.ok(firstOn.every((t) => t !== undefined), "not every highlighted word is marked");
    const shadows = await page.evaluate(() => [...document.querySelectorAll("mark.hl .w")].map((w) => getComputedStyle(w).textShadow).filter((s) => s !== "none"));
    assert.deepEqual(shadows, [], "a highlighted word glows");
    for (let k = 1; k < firstOn.length; k++) assert.ok(firstOn[k] > firstOn[k - 1], `word ${k} lights before word ${k - 1}`);
    const turn1 = out.find((r) => r.top === 1).t;
    assert.ok(turn1 > 3500 && turn1 < 8000, `the first card stayed ${Math.round(turn1)} ms`);
    // One card shows at a time (two while one leaves and the next arrives).
    for (const r of out) {
      const shown = r.vis.map((v, i) => v ? i : -1).filter((i) => i >= 0);
      assert.ok(shown.length <= 2, `at ${Math.round(r.t)} ms the cards shown are ${shown}`);
    }
    await context.close();
  });
}

test("questions: after the last card the first comes back, round and round, even with the pointer resting on the stack", async () => {
  const { page, context } = await open("/", { viewport: { width: 1440, height: 900 } });
  await toQs(page);
  assert.equal((await qsState(page)).pause, false, "there is still a pause button");
  const box = await page.locator(".qstack > li.s0 .qcard").boundingBox();
  await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2);
  const order = await page.evaluate(() => new Promise((done) => {
    const lis = [...document.querySelectorAll(".qstack > li")], t0 = performance.now(), seen = [];
    (function frame() {
      const top = lis.findIndex((l) => l.classList.contains("s0"));
      if (seen[seen.length - 1] !== top) seen.push(top);
      if (seen.length < lis.length + 2 && performance.now() - t0 < 45000) requestAnimationFrame(frame); else done(seen);
    })();
  }));
  assert.deepEqual(order, [0, 1, 2, 3, 4, 5, 0, 1], `the cards came to the top as ${order}`);
  await context.close();
});

// The dots under the stack: the current card's dot is teal and the others muted; clicking a dot brings
// its card to the top, and the stack goes on from there.
test("questions: the dots follow the top card, teal for it and muted for the rest, and clicking one brings its card to the top", async () => {
  const { page, context } = await open("/", { viewport: { width: 1440, height: 900 } });
  await toQs(page);
  const dots = () => page.evaluate(() => {
    const probe = (v) => { const i = document.createElement("i"); i.style.color = getComputedStyle(document.documentElement).getPropertyValue(v).trim(); document.body.append(i); const c = getComputedStyle(i).color; i.remove(); return c; };
    const teal = probe("--teal"), muted = probe("--muted"), lis = [...document.querySelectorAll(".qstack > li")];
    return { top: lis.findIndex((l) => l.classList.contains("s0")), shown: getComputedStyle(document.querySelector(".q-dots")).display !== "none",
      dots: [...document.querySelectorAll(".q-dots button")].map((b) => ({ cur: b.getAttribute("aria-current"), c: getComputedStyle(b, "::before").backgroundColor, w: b.getBoundingClientRect().width })), teal, muted };
  });
  let d = await dots();
  assert.ok(d.shown, "the dots do not show");
  assert.ok(d.dots.every((x) => x.w >= 24), "a dot is smaller than 24px to click");
  const check = (d) => d.dots.forEach((x, i) => {
    assert.equal(x.cur, i === d.top ? "true" : "false", `dot ${i}: aria-current ${x.cur} with card ${d.top} on top`);
    assert.equal(x.c, i === d.top ? d.teal : d.muted, `dot ${i} colour with card ${d.top} on top`);
  });
  await page.waitForTimeout(400);
  check(await dots());
  await page.waitForFunction(() => document.querySelectorAll(".qstack > li")[1].classList.contains("s0"), null, { timeout: 9000 });
  await page.waitForTimeout(400);
  check(await dots());
  await page.click(".q-dots button:nth-child(5)");
  await page.mouse.move(2, 2);
  await page.waitForTimeout(400);
  d = await dots();
  assert.equal(d.top, 4, "clicking the fifth dot did not bring the fifth card to the top");
  check(d);
  await page.waitForFunction(() => document.querySelectorAll(".qstack > li")[5].classList.contains("s0"), null, { timeout: 9000 });
  await context.close();
});

test("questions with reduced motion: a plain list of all six, the phrases highlighted", async () => {
  const { page, context } = await open("/", { viewport: { width: 1440, height: 900 }, reducedMotion: "reduce" });
  await toQs(page);
  await page.waitForTimeout(1500);
  const s = await qsState(page);
  assert.ok(!s.stacked, `it moves: ${JSON.stringify(s)}`);
  assert.equal(await page.evaluate(() => getComputedStyle(document.querySelector(".q-dots")).display), "none", "the dots show without the stack");
  const r = await page.evaluate(() => {
    const lis = [...document.querySelectorAll(".qstack > li")];
    const teal = getComputedStyle(document.documentElement).getPropertyValue("--teal").trim();
    const probe = document.createElement("i"); probe.style.color = teal; document.body.append(probe); const tealRgb = getComputedStyle(probe).color; probe.remove();
    return { tops: lis.map((l) => Math.round(l.getBoundingClientRect().top)), vis: lis.map((l) => getComputedStyle(l).opacity), hl: [...document.querySelectorAll("mark.hl .w")].map((w) => [getComputedStyle(w).backgroundColor, getComputedStyle(w).textShadow]) };
  });
  assert.equal(new Set(r.tops).size, 6, `the cards overlap: ${r.tops}`);
  assert.ok(r.vis.every((v) => v === "1"), `a card is hidden: ${r.vis}`);
  assert.ok(r.hl.length && r.hl.every(([bg, sh]) => bg !== "rgba(0, 0, 0, 0)" && sh === "none"), `the phrases are not highlighted, or glow: ${JSON.stringify(r.hl[0])}`);
  await context.close();
});

// Setup and security cards (the user, 3 Dec 2026): on hover a field of small squares fades in at the
// bottom right, in the theme's greys with a few teal ones that light up at random, and the border
// turns teal, as on the question cards.
const DOT_CARDS = ".steps.setup > li, .band .facts > div";
const dotState = (page, i, cards = DOT_CARDS) => page.evaluate(([sel, i]) => {
  const card = document.querySelectorAll(sel)[i], c = card.querySelector(":scope > canvas.dots");
  const probe = document.createElement("i"); probe.style.setProperty("color", "var(--teal)"); document.body.append(probe);
  const teal = getComputedStyle(probe).color; probe.remove();
  if (!c) return { canvas: false };
  const px = c.width && c.height ? c.getContext("2d").getImageData(0, 0, c.width, c.height).data : [];
  let drawn = 0; const tealAt = [];
  for (let k = 0; k < px.length; k += 4) {
    if (px[k + 3] < 40) continue;
    drawn++;
    if (px[k + 1] - px[k] > 50 && px[k + 2] - px[k] > 30 && px[k + 3] > 200) tealAt.push(k / 4);
  }
  return { canvas: true, opacity: Number(getComputedStyle(c).opacity), hidden: c.getAttribute("aria-hidden"),
    border: getComputedStyle(card).borderTopColor, bg: getComputedStyle(card).backgroundColor, teal, drawn, tealAt: tealAt.filter((_, n) => n % 7 === 0).join(",") };
}, [cards, i]);

test("hovering a setup or security card fades in its dots, with teal ones that come and go, and a teal border", async () => {
  const { page, context } = await open("/", { viewport: { width: 1440, height: 900 } });
  const n = await page.locator(DOT_CARDS).count();
  assert.equal(n, 9, "three setup cards and six security facts");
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
    assert.notEqual(before.border, before.teal, `card ${i + 1}: teal border before hover`);
    const b = await card.boundingBox();
    await page.mouse.move(b.x + b.width - 6, b.y + b.height - 6);
    await page.waitForTimeout(600);
    const on = await dotState(page, i);
    assert.equal(on.opacity, 1, `card ${i + 1}: the dots did not fade in`);
    assert.equal(on.border, on.teal, `card ${i + 1}: the border is not teal on hover`);
    assert.equal(on.bg, before.bg, `card ${i + 1}: the background changes on hover`);
    assert.ok(on.drawn > 200, `card ${i + 1}: almost nothing drawn (${on.drawn} pixels)`);
    if (i === 0 || i === 3) {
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
  const { page, context } = await open("/", { viewport: { width: 1440, height: 900 }, reducedMotion: "reduce" });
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

// The question cards hover the same way (the user, 3 Dec 2026): a teal border and the dots, no tint.
test("hovering the top question card: a teal border and the dots, with the card's own background", async () => {
  const { page, context } = await open("/", { viewport: { width: 1440, height: 900 } });
  const sel = ".qstack > li.s0 > .qcard";
  await page.locator(".qstack").scrollIntoViewIfNeeded();
  await page.mouse.move(2, 2);
  await page.waitForTimeout(400);
  const before = await dotState(page, 0, sel);
  assert.ok(before.canvas, "the question card has no dots");
  assert.equal(before.opacity, 0);
  const b = await page.locator(sel).boundingBox();
  await page.mouse.move(b.x + b.width - 8, b.y + b.height - 8);
  await page.waitForTimeout(600);
  const on = await dotState(page, 0, sel);
  assert.equal(on.opacity, 1, "the dots did not fade in");
  assert.equal(on.border, on.teal, "the border is not teal");
  assert.equal(on.bg, before.bg, "the background changes on hover");
  assert.ok(on.drawn > 200, `almost nothing drawn (${on.drawn} pixels)`);
  assert.ok(await page.evaluate(() => { const v = document.querySelector(".qstack > li.s0 .vh"); return getComputedStyle(v).position === "absolute" && v.getBoundingClientRect().width <= 1; }), "the hidden question text shows");
  await context.close();
});

// The user, 8 Dec 2026: What it answers on every tool's page hovers like home's cards: a teal border and the dots.
// The articles' latest article and cards hover the same way, and so do the boxes on Samples, Feedback and
// Design partners (the user, 9 Dec 2026).
test("hovering a What it answers or Also Check card on a tool's page, or an article on Articles: a teal border and the dots, with the card's own background", async () => {
  for (const [u, sel] of [...["/scan/", "/lineage/", "/diff/"].flatMap((u) => [[u, ".answers-grid > li"], [u, ".also-grid > li"]]), ["/blog/", ".post-feature"], ["/blog/", ".post-cards > li"],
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
    assert.equal(on.border, on.teal, `${u}: the border is not teal`);
    assert.equal(on.bg, before.bg, `${u}: the background changes on hover`);
    await context.close();
  }
});

// The greys show on every card: on the dark security band as clearly as on the setup cards.
for (const scheme of ["dark", "light"]) test(`the hover dots' greys show on the security band as on the setup cards (${scheme})`, async () => {
  const { page, context } = await open("/", { viewport: { width: 1440, height: 900 }, reducedMotion: "reduce", colorScheme: scheme });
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
  const setup = await contrast(0), band = await contrast(3);
  assert.ok(band > 0.8, `only ${Math.round(band * 100)}% of the security card's dots show`);
  assert.ok(setup > 0.8, `only ${Math.round(setup * 100)}% of the setup card's dots show`);
  await context.close();
});

// The hover dots are circles, not squares (the user, 3 Dec 2026): the solid top row of a 7px grey dot is 3 to 5px,
// where a square's is its full 7px.
test("the hover dots are round", async () => {
  const { page, context } = await open("/", { viewport: { width: 1440, height: 900 }, reducedMotion: "reduce", deviceScaleFactor: 1 });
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
  const { page, context } = await open("/", { viewport: { width: 1440, height: 900 }, reducedMotion: "reduce", deviceScaleFactor: 1 });
  const card = page.locator(DOT_CARDS).nth(2);
  await card.scrollIntoViewIfNeeded();
  const b = await card.boundingBox();
  await page.mouse.move(b.x + b.width - 6, b.y + b.height - 6);
  await page.waitForTimeout(100);
  const r = await page.evaluate((sel) => {
    const c = document.querySelectorAll(sel)[2].querySelector("canvas.dots"), W = c.width, H = c.height;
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

// The security band's shield, drawn with dots (the user, 4 Dec 2026, "A+"): round dots along the
// outline and the tick, smaller ones scattered around them, teal ones that come and go; the line
// shield stays for no JavaScript.
const shieldDots = (page) => page.evaluate(() => {
  const c = document.querySelector(".band canvas.sheet-dots"), svg = document.querySelector(".band .sheet-shield");
  if (!c) return { canvas: false, svgVisible: getComputedStyle(svg).visibility !== "hidden" && getComputedStyle(svg).display !== "none" };
  const W = c.width, H = c.height, px = c.getContext("2d").getImageData(0, 0, W, H).data, seen = new Uint8Array(W * H), sizes = [];
  const teal = (i) => px[i * 4 + 1] - px[i * 4] > 50 && px[i * 4 + 2] - px[i * 4] > 30;
  let tealAt = [];
  for (let i = 0; i < W * H; i++) {
    if (px[i * 4 + 3] < 25) continue;
    if (teal(i)) { if (px[i * 4 + 3] > 200) tealAt.push(i); continue; }
    if (seen[i]) continue;
    let n = 0; const st = [i]; seen[i] = 1;
    while (st.length) {
      const j = st.pop(), x = j % W, y = (j - x) / W; n++;
      for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
        const nx = x + dx, ny = y + dy, m = ny * W + nx;
        if (nx >= 0 && ny >= 0 && nx < W && ny < H && !seen[m] && px[m * 4 + 3] >= 25 && !teal(m)) { seen[m] = 1; st.push(m); }
      }
    }
    sizes.push(n);
  }
  const cb = c.getBoundingClientRect(), sb = svg.getBoundingClientRect();
  return { canvas: true, sizes, tealAt: tealAt.filter((_, k) => k % 5 === 0).join(","),
    sameBox: ["left", "top", "width", "height"].every((k) => Math.abs(cb[k] - sb[k]) <= 1),
    svgVisible: getComputedStyle(svg).visibility !== "hidden", hidden: c.getAttribute("aria-hidden") };
});

test("the security shield is drawn with dots: an outline, smaller dots around it, teal dots that come and go", async () => {
  const { page, context } = await open("/", { viewport: { width: 1440, height: 900 }, deviceScaleFactor: 2 });
  await page.locator(".band").scrollIntoViewIfNeeded();
  await page.waitForTimeout(800);
  const a = await shieldDots(page);
  assert.ok(a.canvas, "no dotted shield");
  assert.equal(a.hidden, "true");
  assert.ok(a.sameBox, "the dotted shield is not where the line shield was");
  assert.equal(a.svgVisible, false, "the line shield still shows under the dots");
  // In the cards' sizes (the user, 4 Dec 2026): the line's dots are as large as the cards' bottom ones,
  // 6 to 7px across (at 2x, about 113 to 154 pixels), the dots around them clearly smaller.
  const big = Math.max(...a.sizes), large = a.sizes.filter((n) => n >= 0.75 * big).length, small = a.sizes.filter((n) => n <= 0.55 * big).length;
  assert.ok(big >= 90 && big <= 160, `the outline's dots cover ${big} pixels, not the cards' 6 to 7px`);
  assert.ok(large >= 45, `only ${large} outline dots`);
  assert.ok(small >= 30, `only ${small} smaller dots around the outline`);
  const seen = new Set([a.tealAt]);
  for (let k = 0; k < 6; k++) { await page.waitForTimeout(600); seen.add((await shieldDots(page)).tealAt); }
  assert.ok([...seen].some((s) => s !== ""), "no teal dots");
  assert.ok(seen.size > 2, "the teal dots stay still");
  await context.close();
});

test("the dotted shield: still with reduced motion, the line shield without JavaScript, none on a phone", async () => {
  let { page, context } = await open("/", { viewport: { width: 1440, height: 900 }, reducedMotion: "reduce" });
  await page.locator(".band").scrollIntoViewIfNeeded();
  await page.waitForTimeout(300);
  const a = await shieldDots(page);
  assert.ok(a.canvas && a.tealAt !== "", "no still dotted shield with teal dots");
  await page.waitForTimeout(1500);
  assert.equal((await shieldDots(page)).tealAt, a.tealAt, "the teal dots move with reduced motion");
  await context.close();
  ({ page, context } = await open("/", { viewport: { width: 1440, height: 900 }, javaScriptEnabled: false }));
  const b = await shieldDots(page);
  assert.ok(!b.canvas && b.svgVisible, "without JavaScript the line shield does not show");
  await context.close();
  ({ page, context } = await open("/", { viewport: { width: 390, height: 844 } }));
  assert.equal(await page.evaluate(() => { const c = document.querySelector(".band canvas.sheet-dots"); return c ? getComputedStyle(c).display : "none"; }), "none", "the dotted shield shows on a phone");
  await context.close();
});

// No page dot grid on home (the user tried it, 4 Dec 2026, and took it out: too much, distracting).
test("home has no dot grid behind the sections", async () => {
  const { page, context } = await open("/", { viewport: { width: 1440, height: 900 } });
  assert.equal(await page.locator("canvas.page-dots").count(), 0, "home draws a page dot grid");
  await context.close();
});

// Home's tool headings (the user, 5 Dec 2026): the tool's name at the size of the logo's TrailsBI, its
// capitals as tall as the wordmark's and on the same baseline.
test("home tool headings: the tool's name matches the logo's TrailsBI in size and baseline", async () => {
  for (const w of [1440, 390]) {
    const { page, context } = await open("/", { viewport: { width: w, height: 900 } });
    await page.evaluate(() => document.fonts.ready);
    const r = await page.evaluate(() => ["scan", "lineage", "diff"].map((slug) => {
      const h = document.querySelector(`#${slug}-h`), bi = [...h.querySelectorAll("svg path")].pop().getBoundingClientRect(), name = h.querySelector(".tool-name") ?? h;
      const probe = document.createElement("span");
      probe.style.setProperty("display", "inline-block"); probe.style.setProperty("width", "0"); probe.style.setProperty("height", "0");
      name.appendChild(probe); const base = probe.getBoundingClientRect().bottom; probe.remove();
      const cs = getComputedStyle(name), c = document.createElement("canvas").getContext("2d");
      c.font = `${cs.fontWeight} ${cs.fontSize} ${cs.fontFamily}`;
      return { slug, wordCap: bi.bottom - bi.top, wordBase: bi.bottom, nameCap: c.measureText("H").actualBoundingBoxAscent, nameBase: base };
    }));
    for (const x of r) {
      assert.ok(Math.abs(x.nameCap - x.wordCap) <= 1.5, `${w}px ${x.slug}: capitals ${x.nameCap.toFixed(1)}px against the wordmark's ${x.wordCap.toFixed(1)}px`);
      assert.ok(Math.abs(x.nameBase - x.wordBase) <= 1, `${w}px ${x.slug}: baseline ${x.nameBase.toFixed(1)} against the wordmark's ${x.wordBase.toFixed(1)}`);
    }
    await context.close();
  }
});
