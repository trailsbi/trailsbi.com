// The moving parts of the four live pages: the particle field, the tools tabs
// and the tool heroes. Each works without JavaScript and with reduced motion
// (spec: 2026-12-02-live-site-design.md, 4-7).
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

test("turning reduced motion on while the page is open removes .motion", async () => {
  const { page, context } = await open("/");
  assert.equal(await page.evaluate(() => document.documentElement.classList.contains("motion")), true);
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.waitForFunction(() => !document.documentElement.classList.contains("motion"), null, { timeout: 5000 }).catch(() => {});
  assert.equal(await page.evaluate(() => document.documentElement.classList.contains("motion")), false);
  await context.close();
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

// The particle field behind the home hero (spec 4): drawn only while it is on screen in a visible
// tab, never with reduced motion, and never more than twice the pixels of its box.
const running = (page) => page.evaluate(() => document.querySelector("canvas.field")?.dataset.running);

test("the field draws on home and stops when scrolled away or the tab is hidden", async () => {
  const { page, context } = await open("/", { viewport: { width: 1280, height: 800 } });
  await page.waitForTimeout(300);
  assert.equal(await running(page), "true", "drawing at the top of home");
  await page.evaluate(() => { document.documentElement.style.scrollBehavior = "auto"; scrollTo(0, document.body.scrollHeight); });
  await page.waitForTimeout(400);
  assert.equal(await running(page), "false", "still drawing with the hero off screen");
  await page.evaluate(() => scrollTo(0, 0));
  await page.waitForTimeout(400);
  assert.equal(await running(page), "true", "did not start again back at the top");
  await page.evaluate(() => { Object.defineProperty(document, "hidden", { configurable: true, get: () => true }); document.dispatchEvent(new Event("visibilitychange")); });
  await page.waitForTimeout(200);
  assert.equal(await running(page), "false", "still drawing in a hidden tab");
  await context.close();
});

// The field rises to the headline (the user, 4 Dec 2026): its top row sits level with the top of the
// h1, within one row of the grid, at every width.
test("the field's top row is level with the top of the headline", async () => {
  for (const [w, h] of [[1440, 900], [1280, 800], [390, 844]]) {
    const { page, context } = await open("/", { viewport: { width: w, height: h } });
    await page.waitForTimeout(500);
    const r = await page.evaluate(() => {
      const c = document.querySelector("canvas.field"), d = c.getContext("2d").getImageData(0, 0, c.width, c.height).data;
      const s = c.height / c.getBoundingClientRect().height, h1 = document.querySelector(".hero h1").getBoundingClientRect().top - c.getBoundingClientRect().top;
      for (let y = 0; y < c.height; y++) for (let x = 0; x < c.width; x++) if (d[(y * c.width + x) * 4 + 3] > 0) return { top: y / s, h1 };
      return { top: Infinity, h1 };
    });
    assert.ok(Math.abs(r.top - r.h1) <= 14, `${w}px: the field starts at ${Math.round(r.top)}px, the headline at ${Math.round(r.h1)}px`);
    await context.close();
  }
});
// The hero field (the user, 3 Dec 2026): the same kind of dots as the cards in place of the waves. A
// still grid of round grey dots, full and larger at the bottom, thinning out and shrinking upward, with
// a few teal ones that light up and fade; only the teal ones change.
const fieldDots = (page) => page.evaluate(() => {
  const c = document.querySelector("canvas.field"), W = c.width, H = c.height;
  const px = c.getContext("2d").getImageData(0, 0, W, H).data;
  const teal = (k) => px[k + 1] - px[k] > 50 && px[k + 2] - px[k] > 30;
  // Round grey dots as connected groups of drawn pixels: their size and height.
  const seen = new Uint8Array(W * H), dots = [];
  let tealPx = 0;
  for (let i = 0; i < W * H; i++) {
    const k = i * 4;
    if (px[k + 3] < 25) continue;
    if (teal(k)) { tealPx++; continue; }
    if (seen[i]) continue;
    let n = 0, sy = 0, peak = 0, wasTeal = false; const stack = [i]; seen[i] = 1;
    while (stack.length) {
      const j = stack.pop(), x = j % W, y = (j - x) / W;
      n++; sy += y; peak = Math.max(peak, px[j * 4 + 3]);
      for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
        const nx = x + dx, ny = y + dy, m = ny * W + nx;
        if (nx < 0 || ny < 0 || nx >= W || ny >= H || seen[m] || px[m * 4 + 3] < 25) continue;
        if (teal(m * 4)) { wasTeal = true; continue; }
        seen[m] = 1; stack.push(m);
      }
    }
    if (!wasTeal) dots.push({ n, y: sy / n / H, peak });
  }
  const grey = [], lit = [];
  for (let i = 0; i < W * H; i += 7) if (px[i * 4 + 3] >= 25) (teal(i * 4) ? lit : grey).push(i);
  return { dots, tealPx, grey: grey.join(","), lit: lit.join(","), W, H };
});

test("the hero field: still round grey dots, fuller and larger at the bottom, with teal ones that light up", async () => {
  const { page, context } = await open("/", { viewport: { width: 1440, height: 900 }, deviceScaleFactor: 1 });
  await page.waitForTimeout(800);
  const a = await fieldDots(page);
  const ys = a.dots.map((d) => d.y), top = Math.min(...ys), bottom = Math.max(...ys), band = (bottom - top) / 3;
  const low = a.dots.filter((d) => d.y >= bottom - band), high = a.dots.filter((d) => d.y <= top + band);
  const mean = (ds) => ds.reduce((s, d) => s + d.n, 0) / ds.length;
  assert.ok(a.dots.length > 300, `only ${a.dots.length} dots`);
  assert.ok(low.length > 2.5 * high.length, `the bottom third has ${low.length} dots, the top third ${high.length}`);
  assert.ok(mean(low) > 2 * mean(high), `dots are ${mean(low).toFixed(1)}px at the bottom and ${mean(high).toFixed(1)}px at the top`);
  assert.ok(Math.max(...a.dots.map((d) => d.n)) <= 40, "a grey dot is larger than a 7px circle");
  // Two greys, as on the cards (the user, 4 Dec 2026): among the bottom third, a strong and a light shade.
  const top3 = Math.max(...low.map((d) => d.peak));
  const strong = low.filter((d) => d.peak >= 0.85 * top3).length, light = low.filter((d) => d.peak <= 0.6 * top3).length;
  assert.ok(strong >= 0.15 * low.length && light >= 0.4 * low.length, `not two greys: ${strong} strong and ${light} light of ${low.length}`);
  // A little less dense (the user, 4 Dec 2026): the bottom row is not every cell.
  const cols = Math.floor(a.W / 14) + 1, last = a.dots.filter((d) => d.y >= bottom - 6 / a.H).length;
  assert.ok(last <= 0.85 * cols && last >= 0.55 * cols, `the bottom row has ${last} dots of ${cols} cells`);
  const seenTeal = [a.tealPx];
  let b = a;
  for (let k = 0; k < 5; k++) { await page.waitForTimeout(500); b = await fieldDots(page); seenTeal.push(b.tealPx); }
  assert.ok(seenTeal.some((n) => n > 0), "no teal dots");
  assert.ok(new Set(seenTeal).size > 2, "the teal dots do not change");
  // Grey that a teal dot covered in the first frame is left out: it shows again once the teal one goes.
  const ga = new Set(a.grey.split(",")), la = new Set(a.lit.split(",")), gb = b.grey.split(",").filter((i) => !la.has(i));
  const kept = gb.filter((i) => ga.has(i)).length / gb.length;
  // Some grey dots fade out and come back (the user, 4 Dec 2026), so not all of them match; a moved grid matches far fewer.
  assert.ok(kept > 0.85, `the grey dots move: only ${(kept * 100).toFixed(1)}% stayed`);
  await context.close();
});

// Three times as many teal dots lit at once (the user, 4 Dec 2026): about one dot in 17, not one in 50.
test("the hero field: about one dot in 17 is lit teal at a time", async () => {
  const { page, context } = await open("/", { viewport: { width: 1440, height: 900 }, deviceScaleFactor: 1 });
  await page.waitForTimeout(1500);
  let sum = 0, dots = 0;
  for (let k = 0; k < 10; k++) { const f = await fieldDots(page); sum += f.tealPx; dots = f.dots.length; await page.waitForTimeout(300); }
  const perDot = sum / 10 / dots;
  assert.ok(perDot >= 1.3, `${(sum / 10).toFixed(0)} teal pixels on average for ${dots} dots: too few lit`);
  await context.close();
});

// Grey dots blink too (the user, 4 Dec 2026): three times as many as the teal ones fade out and come back.
test("the hero field: some grey dots fade out and come back", async () => {
  const { page, context } = await open("/", { viewport: { width: 1440, height: 900 }, deviceScaleFactor: 1 });
  await page.waitForTimeout(1500);
  const masks = [];
  for (let k = 0; k < 8; k++) { const f = await fieldDots(page); masks.push({ grey: new Set(f.grey.split(",")), lit: new Set(f.lit.split(",")) }); await page.waitForTimeout(400); }
  // Every grey pixel seen in any frame; one that is neither grey nor teal in a frame has faded out there.
  const all = new Set(masks.flatMap((m) => [...m.grey]));
  const gone = masks.map((m) => [...all].filter((i) => !m.grey.has(i) && !m.lit.has(i)));
  const share = gone.map((g) => g.length / all.size);
  assert.ok(share.every((x) => x > 0.028), `too few grey dots fade: ${share.map((x) => (x * 100).toFixed(1)).join(", ")}%`);
  assert.ok(share.every((x) => x < 0.15), `too many grey dots fade: ${share.map((x) => (x * 100).toFixed(1)).join(", ")}%`);
  // And come back: some faded in the first frame are grey again by the last.
  const back = gone[0].filter((i) => masks[masks.length - 1].grey.has(i)).length;
  assert.ok(back > 0, "the faded grey dots never come back");
  await context.close();
});

test("with reduced motion the field never draws", async () => {
  const { page, context } = await open("/", { reducedMotion: "reduce" });
  await page.waitForTimeout(300);
  const f = await page.evaluate(() => { const c = document.querySelector("canvas.field"); return c && { running: c.dataset.running, width: c.width }; });
  assert.ok(f, "no canvas.field on home");
  assert.notEqual(f.running, "true");
  assert.equal(f.width, 0, "the canvas was sized for drawing");
  await context.close();
});

test("the field's backing store follows its box, at most 2x", async () => {
  const context = await ctx.browser.newContext({ viewport: { width: 1280, height: 800 }, deviceScaleFactor: 3 });
  const page = await context.newPage();
  await page.goto(ctx.base + "/");
  await page.waitForTimeout(300);
  const size = () => page.evaluate(() => { const c = document.querySelector("canvas.field"); return { w: c.width, h: c.height, cw: c.clientWidth, ch: c.clientHeight }; });
  for (const vp of [null, { width: 900, height: 700 }]) {
    if (vp) { await page.setViewportSize(vp); await page.waitForTimeout(400); }
    const s = await size();
    assert.ok(s.w > s.cw && s.w <= 2 * s.cw + 1, `width ${s.w} for a ${s.cw}px box`);
    assert.ok(s.h > s.ch && s.h <= 2 * s.ch + 1, `height ${s.h} for a ${s.ch}px box`);
  }
  await context.close();
});

test("only home and the tool pages have the field", async () => {
  for (const u of ["/setup/"]) {
    const { page, context } = await open(u);
    assert.equal(await page.locator("canvas.field").count(), 0, u);
    await context.close();
  }
});

// Home: one section per tool. toSec scrolls one into view, with the pointer out of the way.
// Home: open the tool in the tools section, and keep it open when its loop ends (the section would open
// the next tool), so its panel can be watched loop after loop.
async function toSec(page, slug) {
  await page.evaluate((s) => {
    document.documentElement.style.scrollBehavior = "auto"; document.documentElement.style.scrollSnapType = "none";
    document.querySelector(".tools-sec").scrollIntoView({ block: "start" });
    document.querySelector(`.tools-list > li[data-tool="${s}"] .tool-open`).click();
    document.querySelector(`.tool-panel[data-tool="${s}"] .live-panel`).addEventListener("live-loop", (e) => e.stopPropagation());
  }, slug);
  await page.mouse.move(2, 2);
}

// Home's tools section (the user, 9 Dec 2026: mockup C, playing by itself with a progress bar at the
// bottom of the open tool). The open tool's panel says how long its loop takes ("live-run") and when it
// has ended ("live-loop"); the bar fills over that time and the next tool opens, Scan again after Diff.
const toolsState = (page) => page.evaluate(() => {
  const s = document.querySelector(".tools-sec");
  return {
    on: [...s.querySelectorAll(".tools-list > li")].filter((li) => li.classList.contains("on")).map((li) => li.dataset.tool),
    expanded: [...s.querySelectorAll(".tool-open")].map((b) => b.getAttribute("aria-expanded")),
    more: [...s.querySelectorAll(".tool-more")].filter((m) => getComputedStyle(m).display !== "none").length,
    panels: [...s.querySelectorAll(".tool-panel")].filter((p) => getComputedStyle(p).display !== "none").map((p) => p.dataset.tool),
  };
});
const endLoop = (page, slug) => page.evaluate((t) => document.querySelector(`.tool-panel[data-tool="${t}"] .live-panel`)
  .dispatchEvent(new CustomEvent("live-loop", { bubbles: true })), slug);
async function toTools(page) {
  await page.evaluate(() => { document.documentElement.style.scrollBehavior = "auto"; document.documentElement.style.scrollSnapType = "none"; document.querySelector(".tools-sec").scrollIntoView({ block: "start" }); });
  await page.waitForTimeout(300);
}

test("home's tools open in turn when the open one's panel ends its loop, a teal bar filling along the open one's bottom", async () => {
  const { page, context } = await open("/", { viewport: { width: 1280, height: 800 } });
  await toTools(page);
  assert.deepEqual(await toolsState(page), { on: ["scan"], expanded: ["true", "false", "false"], more: 1, panels: ["scan"] });
  const bar = await page.evaluate(() => {
    const li = document.querySelector(".tools-list > li.on"), b = li.querySelector(".tool-progress"), cs = getComputedStyle(b);
    const r = b.getBoundingClientRect(), l = li.getBoundingClientRect();
    return { bg: cs.backgroundColor, teal: getComputedStyle(document.documentElement).getPropertyValue("--teal").trim(), anim: cs.animationName, state: cs.animationPlayState,
      bottom: r.bottom - l.bottom, h: r.height, w: b.offsetWidth - li.offsetWidth, time: getComputedStyle(document.querySelector(".tools-sec")).getPropertyValue("--tools-time").trim() };
  });
  assert.equal(bar.anim, "tour-fill", "the open tool's bar is not filling");
  assert.equal(bar.state, "running");
  assert.ok(Math.abs(bar.bottom - 1) < 1 && bar.h === 2 && bar.w === 0, `the bar is not along the open tool's bottom: ${JSON.stringify(bar)}`);
  assert.match(bar.time, /^\d+ms$/, "the bar's time is not the panel's loop");
  assert.ok(parseInt(bar.time) > 5000, `the bar fills in only ${bar.time}`);
  // Hovering the list does not pause it (the user, 8 Dec 2026, on the Lineage tour).
  await page.hover(".tools-list > li:nth-child(2) .tool-open");
  assert.equal(await page.evaluate(() => getComputedStyle(document.querySelector(".tools-list > li.on .tool-progress")).animationPlayState), "running", "hover paused it");
  // A loop that ends in a tool that is not open changes nothing.
  await endLoop(page, "diff");
  assert.deepEqual((await toolsState(page)).on, ["scan"]);
  for (const [from, to] of [["scan", "lineage"], ["lineage", "diff"], ["diff", "scan"]]) {
    await endLoop(page, from);
    const st = await toolsState(page);
    assert.deepEqual([st.on, st.panels, st.more], [[to], [to], 1], `after ${from}'s loop`);
    assert.equal(st.expanded.filter((e) => e === "true").length, 1);
  }
  // Clicking a name opens it at once.
  await page.click('.tools-list > li[data-tool="diff"] .tool-open');
  assert.deepEqual(await toolsState(page), { on: ["diff"], expanded: ["false", "false", "true"], more: 1, panels: ["diff"] });
  await context.close();
});

test("home's tools hold while the section is off screen, and do not play with reduced motion; without JavaScript every tool is open", async () => {
  let { page, context } = await open("/", { viewport: { width: 1280, height: 800 } });
  await page.evaluate(() => window.scrollTo(0, document.body.scrollHeight));
  await page.waitForTimeout(400);
  assert.equal(await page.evaluate(() => getComputedStyle(document.querySelector(".tools-list > li.on .tool-progress")).animationPlayState), "paused", "the bar fills off screen");
  await context.close();
  ({ page, context } = await open("/", { viewport: { width: 1280, height: 800 }, reducedMotion: "reduce" }));
  await toTools(page);
  const still = await page.evaluate(() => { const cs = getComputedStyle(document.querySelector(".tools-list > li.on .tool-progress")); return { anim: cs.animationName, t: cs.transform }; });
  assert.equal(still.anim, "none", "the bar fills with reduced motion");
  await page.click('.tools-list > li[data-tool="lineage"] .tool-open');
  assert.deepEqual((await toolsState(page)).on, ["lineage"], "clicking does not open it with reduced motion");
  await context.close();
  ({ page, context } = await open("/", { viewport: { width: 1280, height: 800 }, javaScriptEnabled: false }));
  const st = await toolsState(page);
  assert.deepEqual([st.more, st.panels], [3, ["scan", "lineage", "diff"]], "without JavaScript not every tool is open");
  assert.equal(await page.evaluate(() => [...document.querySelectorAll(".tool-progress")].filter((b) => getComputedStyle(b).display !== "none").length), 0, "a bar shows without JavaScript");
  await context.close();
});

// Tool page heroes (spec 5): the panel plays, holds and plays again; the pause button stops the loop.
const cls = (page, sel) => page.evaluate((s) => document.querySelector(s).className, sel);

test("tool heroes and home's Scan, Diff and Lineage panels play, loop, and pause with their button", async () => {
  for (const [u, sel, slug] of [["/", '.tool-panel[data-tool="scan"] .live-panel', "scan"], ["/", '.tool-panel[data-tool="diff"] .live-panel', "diff"], ["/", '.tool-panel[data-tool="lineage"] .live-panel', "lineage"]]) {
    const { page, context } = await open(u, { viewport: { width: 1280, height: 800 } });
    if (slug) await toSec(page, slug);
    await page.waitForTimeout(300);
    assert.match(await cls(page, sel), /\bplay\b/, `${u}: not playing on load`);
    await page.waitForFunction((s) => document.querySelector(s).classList.contains("done"), sel, { timeout: 12000 });
    // After the run, Scan and Diff show their page scrolled top to bottom (up to about 13 s), and Lineage its
    // map panned there and back (up to about 25 s), before playing again.
    await page.waitForFunction((s) => document.querySelector(s).classList.contains("play"), sel, { timeout: 30000 });
    await page.click(`${sel} .live-pause`);
    assert.match(await cls(page, sel), /\bdone\b/, `${u}: pausing did not show the end state`);
    assert.equal(await page.evaluate((s) => document.querySelector(`${s} .live-pause`).getAttribute("aria-pressed"), sel), "true");
    await page.waitForTimeout(4500);
    assert.doesNotMatch(await cls(page, sel), /\bplay\b/, `${u}: the loop went on while paused`);
    await context.close();
  }
});

// After the run, Scan and Diff switch to the page the run wrote, hold it 3 s, and play the terminal again.
// Pausing on the page goes back to the finished terminal.
const screen = (page, sel) => page.evaluate((s) => {
  const panel = document.querySelector(s), pic = panel.querySelector(".live-html");
  return { html: panel.classList.contains("html"), play: panel.classList.contains("play"), shown: getComputedStyle(pic).opacity === "1" && getComputedStyle(pic).visibility !== "hidden" };
}, sel);
test("Scan and Diff show the whole page they wrote after each run: the top first, then a steady scroll to its bottom, then the terminal plays again", async () => {
  for (const [u, sel, slug] of [["/", '.tool-panel[data-tool="scan"] .live-panel', "scan"], ["/", '.tool-panel[data-tool="diff"] .live-panel', "diff"]]) {
    const { page, context } = await open(u, { viewport: { width: 1280, height: 800 } });
    if (slug) await toSec(page, slug);
    await page.waitForFunction((s) => document.querySelector(s).classList.contains("done"), sel, { timeout: 15000 });
    assert.equal((await screen(page, sel)).shown, false, `${u}: the page shows before the run ends`);
    await page.waitForFunction((s) => document.querySelector(s).classList.contains("html"), sel, { timeout: 2500 });
    // Where the picture sits in the screen, every frame, until the panel leaves the page.
    const rec = await page.evaluate((s) => new Promise((done) => {
      const panel = document.querySelector(s), scr = panel.querySelector(".live-screen"), img = panel.querySelector(".live-html img"), t0 = performance.now(), out = [];
      (function frame() {
        const a = scr.getBoundingClientRect(), b = img.getBoundingClientRect();
        out.push({ t: performance.now() - t0, top: b.top - a.top, bottom: b.bottom - a.bottom, w: b.width - a.width, op: Number(getComputedStyle(panel.querySelector(".live-html")).opacity) });
        if (panel.classList.contains("html")) requestAnimationFrame(frame); else done(out);
      })();
    }), sel);
    const last = rec[rec.length - 1], dist = -last.top;
    assert.ok(rec.every((r) => Math.abs(r.w) < 1), `${u}: the picture is not as wide as the screen`);
    assert.ok(rec.filter((r) => r.t > 600).every((r) => r.op === 1), `${u}: the page is not on show`);
    assert.ok(rec.filter((r) => r.t < 800).every((r) => Math.abs(r.top) < 1), `${u}: the page does not start at its top`);
    assert.ok(rec.every((r, i) => i === 0 || r.top <= rec[i - 1].top + 0.5), `${u}: the page scrolls back up`);
    assert.ok(Math.abs(last.bottom) < 2, `${u}: the scroll stops ${last.bottom}px from the page's bottom`);
    assert.ok(dist > 300, `${u}: the page scrolled only ${dist}px`);
    const start = rec.find((r) => r.top < -1).t, end = rec.find((r) => Math.abs(r.bottom) < 2).t, speed = dist / ((end - start) / 1000);
    assert.ok(speed > 100 && speed < 140, `${u}: the page scrolls at ${Math.round(speed)}px/s, not about 120`);
    assert.ok(last.t - end >= 1000, `${u}: the bottom shows for only ${Math.round(last.t - end)} ms`);
    assert.ok(last.t < 20000, `${u}: the page shows for ${Math.round(last.t)} ms`);
    await page.waitForFunction((s) => document.querySelector(s).classList.contains("play"), sel, { timeout: 2000 });
    // Pause while the page shows: back to the finished terminal, and it stays there.
    await page.waitForFunction((s) => document.querySelector(s).classList.contains("html"), sel, { timeout: 20000 });
    await page.waitForTimeout(1500);
    await page.click(`${sel} .live-pause`);
    await page.waitForTimeout(700);
    const r = await screen(page, sel);
    assert.ok(!r.html && !r.shown && !r.play, `${u}: pausing did not go back to the terminal`);
    await page.waitForTimeout(3500);
    assert.equal((await screen(page, sel)).html, false, `${u}: the page came back while paused`);
    await context.close();
  }
});

test("tool heroes with reduced motion or no JavaScript show the end state", async () => {
  for (const u of ["/lineage/"]) { // Scan and Diff play no panel (the user, 8 Dec 2026)
    for (const opts of [{ reducedMotion: "reduce" }, { javaScriptEnabled: false }]) {
      const { page, context } = await open(u, opts);
      await page.waitForTimeout(300);
      const hidden = await page.evaluate(() => [...document.querySelectorAll(".hero .live-panel :is(.ln, .grp, .focus)")].filter((el) => getComputedStyle(el).opacity !== "1").length);
      assert.equal(hidden, 0, `${u} ${JSON.stringify(opts)}`);
      assert.equal(await page.isVisible(".hero .live-pause"), false, `${u}: a pause button with nothing to pause`);
      assert.equal(await page.evaluate(() => [...document.querySelectorAll(".live-html")].filter((el) => getComputedStyle(el).display !== "none" && getComputedStyle(el).opacity !== "0").length), 0, `${u}: the page picture shows`);
      await context.close();
    }
  }
});

// Lineage works like Scan and Diff (the user, 5 Dec 2026): the terminal runs trailsbi lineage, then the
// lineage map of the page that run wrote fills the screen's height and pans from left to right, holds,
// pans back from right to left, and the terminal plays again.
test("Lineage plays its run, then pans its map from left to right and back, then the terminal plays again", async () => {
  for (const [u, sel, slug] of [["/", '.tool-panel[data-tool="lineage"] .live-panel', "lineage"]]) { // /lineage/ shows the report itself (the user, 8 Dec 2026)
    const { page, context } = await open(u, { viewport: { width: 1280, height: 800 } });
    if (slug) await toSec(page, slug);
    await page.waitForFunction((s) => document.querySelector(s).classList.contains("done"), sel, { timeout: 15000 });
    assert.equal((await screen(page, sel)).shown, false, `${u}: the map shows before the run ends`);
    await page.waitForFunction((s) => document.querySelector(s).classList.contains("html"), sel, { timeout: 2500 });
    const rec = await page.evaluate((s) => new Promise((done) => {
      const panel = document.querySelector(s), scr = panel.querySelector(".live-screen"), img = panel.querySelector(".live-html img"), t0 = performance.now(), out = [];
      (function frame() {
        const a = scr.getBoundingClientRect(), b = img.getBoundingClientRect();
        out.push({ t: performance.now() - t0, left: b.left - a.left, right: b.right - a.right, h: b.height - a.height, sh: a.height, op: Number(getComputedStyle(panel.querySelector(".live-html")).opacity) });
        if (panel.classList.contains("html")) requestAnimationFrame(frame); else done(out);
      })();
    }), sel);
    assert.ok(rec.every((r) => Math.abs(r.h) < 1), `${u}: the map is not as tall as the screen`);
    assert.ok(rec[0].sh >= 400, `${u}: the screen is only ${rec[0].sh}px tall, too small to read the map`);
    assert.ok(rec.filter((r) => r.t > 600).every((r) => r.op === 1), `${u}: the map is not on show`);
    assert.ok(rec.filter((r) => r.t < 800).every((r) => Math.abs(r.left) < 1), `${u}: the map does not start at its left edge`);
    // The turn: the frame where the map is furthest left, which must be its right edge.
    const far = rec.reduce((k, r, i) => (r.left < rec[k].left ? i : k), 0);
    assert.ok(far > 0 && Math.abs(rec[far].right) < 2, `${u}: the map never reaches its right edge`);
    const out = rec.slice(0, far + 1), back = rec.slice(far);
    assert.ok(out.every((r, i) => i === 0 || r.left <= out[i - 1].left + 0.5), `${u}: the map goes back before reaching its right edge`);
    assert.ok(back.every((r, i) => i === 0 || r.left >= back[i - 1].left - 0.5), `${u}: the map turns again on its way back`);
    assert.ok(Math.abs(rec[rec.length - 1].left) < 2, `${u}: the map does not come back to its left edge`);
    const dist = -rec[far].left, start = rec.find((r) => r.left < -1).t, speed = dist / ((rec[far].t - start) / 1000);
    assert.ok(dist > 600, `${u}: the map panned only ${dist}px`);
    assert.ok(speed > 100 && speed < 140, `${u}: the map pans at ${Math.round(speed)}px/s, not about 120`);
    await page.waitForFunction((s) => document.querySelector(s).classList.contains("play"), sel, { timeout: 2000 });
    await context.close();
  }
});

// How it works and its steps that lit up in turn are gone from /lineage/ (the user, 8 Dec 2026).

// If live.js never runs (blocked, failed), nothing may stay half-built.
test("without live.js, no control shows that does nothing", async () => {
  for (const u of ["/", "/scan/", "/lineage/"]) {
    const context = await ctx.browser.newContext({ viewport: { width: 1280, height: 800 } });
    await context.route("**/assets/js/live.js", (r) => r.abort());
    const page = await context.newPage();
    await page.goto(ctx.base + u);
    await page.waitForTimeout(300);
    for (const sel of [".live-pause"]) assert.equal(await page.locator(sel).filter({ visible: true }).count(), 0, `${u}: ${sel} shows`);
    await context.close();
  }
});

// Home's tools section, each tool open in turn: its command wraps instead of scrolling and reads right;
// on a laptop the panel is right of the list, level with it; on a phone it comes under the list; nothing
// scrolls sideways.
test("home tools section: each open tool's command wraps, the panel beside the list on a laptop, under it on a phone", async () => {
  for (const [w, h] of [[1440, 900], [1280, 800], [390, 844]]) {
    const { page, context } = await open("/", { viewport: { width: w, height: h } });
    for (const slug of ["scan", "lineage", "diff"]) {
      await toSec(page, slug);
      const r = await page.evaluate((s) => {
        const list = document.querySelector(".tools-list").getBoundingClientRect();
        const panel = document.querySelector(`.tool-panel[data-tool="${s}"] .live-panel`).getBoundingClientRect();
        const c = document.querySelector(`.tools-list > li[data-tool="${s}"] .cmd code`);
        return { list: { r: list.right, t: list.top, b: list.bottom }, panel: { l: panel.left, t: panel.top },
          scrolls: c.scrollWidth > c.clientWidth + 1, text: c.textContent, overflow: document.documentElement.scrollWidth - innerWidth };
      }, slug);
      assert.ok(!r.scrolls, `${w}px ${slug}: the command scrolls instead of wrapping`);
      assert.match(r.text, new RegExp(`^trailsbi ${slug} "D:\\\\Reports\\\\Sales"`), `${w}px ${slug}: the command reads ${r.text}`);
      if (w >= 1024) {
        assert.ok(r.panel.l > r.list.r, `${w}px ${slug}: the panel is not right of the list`);
        assert.ok(Math.abs(r.panel.t - r.list.t) < 2, `${w}px ${slug}: the list and the panel do not start level`);
      } else {
        assert.ok(r.panel.t >= r.list.b - 1, `${w}px ${slug}: the panel is not under the list`);
      }
      assert.ok(r.overflow <= 0, `${w}px ${slug}: the page scrolls sideways by ${r.overflow}px`);
    }
    await context.close();
  }
});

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
