// /lineage/: the demo and the features tour, which moved here from home (live-site plan, Task 5). The
// demo's caption strip runs between the page's frame lines.
import { test } from "node:test";
import assert from "node:assert/strict";
import { open } from "./setup.mjs";

test("/lineage/ demo: nothing loads from YouTube until play, then the player replaces the image", async () => {
  const { page, context, errors } = await open("/lineage/", { viewport: { width: 1440, height: 900 } });
  const outside = [];
  await page.route(/youtube/, (r) => { outside.push(r.request().url()); r.abort(); });
  await page.reload({ waitUntil: "networkidle" });
  assert.deepEqual(outside, [], "requested YouTube before play");
  await page.click("section.demo .play-link");
  const src = await page.getAttribute("section.demo iframe", "src");
  assert.match(src, /^https:\/\/www\.youtube-nocookie\.com\/embed\/[\w-]+\?autoplay=1/);
  // As little of YouTube's own player as it allows (the user, 9 Dec 2026): no control bar or chapters, no
  // captions forced on, no notes over the video, no related videos at the end.
  const q = new URL(src).searchParams;
  for (const [k, v] of [["controls", "0"], ["rel", "0"], ["iv_load_policy", "3"], ["cc_load_policy", "0"], ["playsinline", "1"]]) assert.equal(q.get(k), v, `${k} is not ${v}`);
  const box = await page.locator("section.demo iframe").boundingBox();
  assert.ok(Math.abs(box.width / box.height - 16 / 9) < 0.02, `player is ${box.width}x${box.height}`);
  assert.equal(await page.locator("section.demo .pins").count() === 0 || await page.locator("section.demo .pins").isHidden(), true, "markers still over the player");
  assert.deepEqual(errors, []);
  await context.close();
});

{
  test("features tour has the same background as the demo section", async () => {
    const { page, context } = await open("/lineage/", { viewport: { width: 1440, height: 900 } });
    const r = await page.evaluate(() => ["section.tour", "section.demo"].map((q) => getComputedStyle(document.querySelector(q)).backgroundColor));
    assert.equal(r[0], r[1]);
    assert.notEqual(r[0], "rgba(0, 0, 0, 0)", "the tour has no background of its own");
    await context.close();
  });
}

// The tour (the user, 8 Dec 2026): no title on screen; on top, the five views' names in a row and under
// them one cell with the selected view's text; then its screenshot. It plays by itself, a teal line
// filling along the top of the selected name, and moves on when the line is full.
const tourState = (page) => page.evaluate(() => {
  const t = document.querySelector("section.tour");
  return {
    live: t.classList.contains("live"),
    on: [...t.querySelectorAll(".tour-list > li")].findIndex((li) => li.classList.contains("on") && li.getAttribute("aria-current") === "true"),
    shown: [...t.querySelectorAll(".tour-view > .tour-pic")].map((i) => getComputedStyle(i).opacity === "1"),
    picked: [...t.querySelectorAll(".tour-view > .tour-pic")].map((i) => i.classList.contains("on") && !i.hasAttribute("aria-hidden")), // fading in
  };
});
const toTour = (page) => page.evaluate(async () => {
  document.documentElement.style.scrollBehavior = "auto";
  scrollTo(0, scrollY + document.querySelector("section.tour").getBoundingClientRect().top);
  await new Promise((r) => setTimeout(r, 400));
});
// The site's CSP allows no added style sheets; the CSSOM is fine.
const fast = (page) => page.evaluate(() => document.querySelector("section.tour").style.setProperty("--tour-time", "500ms"));

for (const [w, h] of [[1024, 640], [1280, 720], [1440, 900]]) {
  test(`features tour at ${w}x${h}: the names in a row on top, the text under them, then the screenshot right under them, filling the screen`, async () => {
    const { page, context } = await open("/lineage/", { viewport: { width: w, height: h } });
    await toTour(page);
    const r = await page.evaluate(() => {
      const t = document.querySelector("section.tour"), box = (el) => el.getBoundingClientRect();
      const names = [...t.querySelectorAll(".tour-list > li h3")].map(box);
      const texts = [...t.querySelectorAll(".tour-list > li p")];
      const shownText = texts.filter((p) => getComputedStyle(p).display !== "none" && box(p).height > 0);
      const view = box(t.querySelector(".tour-view")), list = box(t.querySelector(".tour-list"));
      return {
        live: t.classList.contains("live"),
        title: box(t.querySelector("h2")).height,
        tops: names.map((b) => Math.round(b.top)), widths: names.map((b) => Math.round(b.width)),
        namesBottom: Math.max(...names.map((b) => b.bottom)),
        lefts: names.map((b) => b.left),
        shown: texts.map((p) => shownText.includes(p)),
        text: shownText[0] && { top: box(shownText[0]).top, left: box(shownText[0]).left, right: box(shownText[0]).right, bottom: box(shownText[0]).bottom },
        list: { left: list.left, right: list.right, top: list.top, bottom: list.bottom },
        view: { top: view.top, bottom: view.bottom, mid: (view.left + view.right) / 2, w: view.width },
        sec: { top: box(t).top, bottom: box(t).bottom },
      };
    });
    assert.ok(r.live, "tour script did not start");
    assert.ok(r.title <= 1, "the title still shows");
    assert.ok(r.tops.every((x) => x === r.tops[0]), `the names are not in one row: ${r.tops}`);
    assert.ok(r.lefts.every((l, i) => i === 0 || l > r.lefts[i - 1]), "the names are not left to right");
    assert.ok(Math.max(...r.widths) - Math.min(...r.widths) <= 1, `the names' columns differ: ${r.widths}`);
    assert.deepEqual(r.shown, [true, false, false, false, false], "not just the selected view's text shows");
    assert.ok(r.text.top >= r.namesBottom - 1, "the text is not under the names");
    assert.ok(r.text.left - r.list.left < 40 && r.list.right - r.text.right < 400, "the text does not run across the row");
    // Right under them, no gap (the user, 8 Dec 2026).
    assert.ok(Math.abs(r.view.top - r.list.bottom) <= 1, `${Math.round(r.view.top - r.list.bottom)}px between the text and the screenshot`);
    assert.ok(Math.abs(r.view.mid - (r.list.left + r.list.right) / 2) <= 2, "the screenshot is not centred");
    assert.ok(Math.abs(r.view.w - (r.list.right - r.list.left)) <= 1, `the screenshot is ${Math.round(r.view.w)}px wide, the names ${Math.round(r.list.right - r.list.left)}px`);
    assert.ok(r.view.bottom <= h && r.list.top >= 0, `the tour runs ${Math.round(r.list.top)} to ${Math.round(r.view.bottom)} on a ${h}px screen`);
    // The section fills the screen (the user, 8 Dec 2026).
    assert.ok(Math.abs(r.sec.bottom - r.sec.top - h) <= 1, `the tour is ${Math.round(r.sec.bottom - r.sec.top)}px tall on a ${h}px screen`);
    await context.close();
  });
}

test("features tour plays by itself, one view after another, and starts again after the last", async () => {
  const { page, context } = await open("/lineage/", { viewport: { width: 1440, height: 900 } });
  await fast(page);
  await toTour(page);
  const seen = [];
  for (let k = 0; k < 40 && seen.length < 7; k++) {
    const s = await tourState(page);
    if (seen.at(-1) !== s.on) { seen.push(s.on); assert.deepEqual(s.picked, [0, 1, 2, 3, 4].map((i) => i === s.on), `view ${s.on} shows the wrong screenshot`); }
    await page.waitForTimeout(150);
  }
  assert.deepEqual(seen.slice(0, 7), [0, 1, 2, 3, 4, 0, 1]);
  await context.close();
});

test("features tour keeps playing with the mouse over it", async () => {
  // The user, 8 Dec 2026: no pause on hover.
  const { page, context } = await open("/lineage/", { viewport: { width: 1440, height: 900 } });
  await fast(page);
  await toTour(page);
  const box = await page.locator("section.tour .tour-view").boundingBox();
  await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2);
  await page.waitForTimeout(1300);
  assert.notEqual((await tourState(page)).on, 0, "the tour stopped while the mouse was over it");
  await context.close();
});

test("features tour: a teal line fills along the bottom of the selected name while it plays", async () => {
  const { page, context } = await open("/lineage/", { viewport: { width: 1440, height: 900 } });
  await toTour(page);
  await page.waitForTimeout(1500);
  const r = await page.evaluate(() => {
    const cs = getComputedStyle(document.querySelector(".tour-list > li.on h3"), "::before");
    const other = getComputedStyle(document.querySelector(".tour-list > li:not(.on) h3"), "::before");
    const d = document.createElement("div"); d.style.color = "var(--teal)"; document.body.append(d); const teal = getComputedStyle(d).color; d.remove();
    const scale = new DOMMatrix(cs.transform === "none" ? undefined : cs.transform).a;
    return { bar: cs.backgroundColor, teal, scale, bottom: cs.bottom, other: new DOMMatrix(other.transform === "none" ? undefined : other.transform).a, otherBg: other.backgroundColor };
  });
  assert.equal(r.bar, r.teal);
  assert.equal(r.bottom, "-1px", "the line is not along the bottom of the tab"); // the user, 9 Dec 2026
  assert.ok(r.scale > 0.05 && r.scale < 0.95, `the line is ${r.scale} full, not filling`);
  assert.ok(r.other === 0 || r.otherBg === "rgba(0, 0, 0, 0)", "a name that is not selected has a line");
  await context.close();
});

// The user, 8 Dec 2026: hovering a name shows the same teal line along its top as the selected one, no tint.
test("features tour: hovering a name draws the teal line along its top, with no tint", async () => {
  const { page, context } = await open("/lineage/", { viewport: { width: 1440, height: 900 } });
  await toTour(page);
  const sel = "section.tour .tour-list > li:nth-child(4) h3";
  const state = () => page.evaluate((sel) => {
    const h = document.querySelector(sel), cs = getComputedStyle(h, "::after");
    const d = document.createElement("div"); d.style.color = "var(--teal)"; document.body.append(d); const teal = getComputedStyle(d).color; d.remove();
    return { bg: getComputedStyle(h).backgroundColor, line: cs.borderTopStyle === "solid" && cs.borderTopWidth === "1px" ? cs.borderTopColor : "none", scale: 1, teal };
  }, sel);
  await page.mouse.move(2, 2);
  const before = await state();
  const b = await page.locator(sel).boundingBox();
  await page.mouse.move(b.x + b.width / 2, b.y + b.height / 2);
  await page.waitForTimeout(300);
  const on = await state();
  assert.equal(on.bg, before.bg, "the name is tinted on hover");
  assert.equal(on.line, on.teal, "no teal line on hover");
  assert.equal(on.scale, 1, "the line is not full");
  await context.close();
});

// The user, 9 Dec 2026: the selected name looks like an open tab: a thin teal line over its top and down
// both sides, and no line under it, so it opens into the text.
test("features tour: the selected name is an open tab, outlined in teal with no line under it", async () => {
  const { page, context } = await open("/lineage/", { viewport: { width: 1440, height: 900 } });
  await toTour(page);
  for (const k of [1, 3, 5]) {
    await page.click(`section.tour .tour-list > li:nth-child(${k}) h3`, { position: { x: 6, y: 6 } });
    await page.mouse.move(2, 2);
    const r = await page.evaluate(() => {
      const h = document.querySelector(".tour-list > li.on h3"), cs = getComputedStyle(h), tab = getComputedStyle(h, "::after");
      const d = document.createElement("div"); d.style.color = "var(--teal)"; document.body.append(d); const teal = getComputedStyle(d).color; d.remove();
      const hb = h.getBoundingClientRect(), list = h.closest(".tour-list").getBoundingClientRect();
      return { under: cs.borderBottomColor, teal,
        tab: [tab.borderTopWidth, tab.borderRightWidth, tab.borderBottomWidth, tab.borderLeftWidth], color: [tab.borderTopColor, tab.borderLeftColor, tab.borderRightColor],
        left: Math.round(hb.left + parseFloat(tab.left)) >= Math.round(list.left), right: Math.round(hb.right - parseFloat(tab.right)) <= Math.round(list.right) };
    });
    assert.equal(r.under, "rgba(0, 0, 0, 0)", `view ${k}: a line under the selected name`);
    assert.deepEqual(r.tab, ["1px", "1px", "0px", "1px"], `view ${k}: not outlined on the top and sides only`);
    assert.deepEqual(r.color, [r.teal, r.teal, r.teal], `view ${k}: the outline is not teal`);
    assert.ok(r.left && r.right, `view ${k}: the tab runs past the row`);
  }
  await context.close();
});

test("features tour: clicking a name shows that view at once", async () => {
  const { page, context } = await open("/lineage/", { viewport: { width: 1440, height: 900 } });
  await toTour(page);
  await page.click("section.tour .tour-list > li:nth-child(3) h3", { position: { x: 6, y: 6 } });
  await page.waitForTimeout(500);
  const s = await tourState(page);
  assert.equal(s.on, 2);
  assert.deepEqual(s.shown, [false, false, true, false, false]);
  assert.match(page.url(), /\/lineage\/$/, "clicking the name left the page");
  await context.close();
});

test("features tour does not play by itself for people who ask for less motion", async () => {
  const { page, context } = await open("/lineage/", { viewport: { width: 1440, height: 900 }, reducedMotion: "reduce" });
  await fast(page);
  await toTour(page);
  await page.waitForTimeout(1500);
  assert.equal((await tourState(page)).on, 0);
  await context.close();
});

test("/lineage/ on a laptop: the features tour shows each screenshot's full width, trimmed from the bottom at most", async () => {
  const { page, context } = await open("/lineage/", { viewport: { width: 1440, height: 900 } });
  await toTour(page);
  const r = await page.evaluate(async () => {
    const imgs = [...document.querySelectorAll(".tour-view img")];
    for (const i of imgs) { i.loading = "eager"; await i.decode().catch(() => {}); }
    return imgs.map((i) => {
      const box = i.getBoundingClientRect(), cs = getComputedStyle(i);
      const scale = Math.max(box.width / i.naturalWidth, box.height / i.naturalHeight);
      return { src: i.getAttribute("src"), drawnW: Math.round(i.naturalWidth * (cs.objectFit === "cover" ? scale : box.width / i.naturalWidth)), boxW: Math.round(box.width), pos: cs.objectPosition };
    });
  });
  for (const s of r) {
    assert.ok(Math.abs(s.drawnW - s.boxW) <= 1, `${s.src} is drawn ${s.drawnW}px wide in a ${s.boxW}px frame`);
    assert.match(s.pos, / 0%$|top$/, `${s.src} is not pinned to the top`);
  }
  await context.close();
});

for (const scheme of ["light", "dark"]) {
  test(`features tour screenshots are the dark ones, whatever the system theme (${scheme})`, async () => {
    const { page, context } = await open("/lineage/", { viewport: { width: 1440, height: 900 }, colorScheme: scheme });
    await toTour(page);
    const shown = await page.evaluate(() => [...document.querySelectorAll(".tour img")].filter((i) => getComputedStyle(i).display !== "none").map((i) => i.getAttribute("src")));
    assert.ok(shown.length > 0, "no screenshot shows");
    for (const src of shown) assert.match(src, /-dark\.jpg$/, src);
    await context.close();
  });
}

test("features tour on a laptop: square screenshot corners, and the names and text framed on top and at the sides, as wide as the row", async () => {
  const { page, context } = await open("/lineage/", { viewport: { width: 1440, height: 900 } });
  await toTour(page);
  const r = await page.evaluate(() => {
    const t = document.querySelector("section.tour"), ol = t.querySelector(".tour-list");
    const strip = getComputedStyle(ol, "::before"), box = ol.getBoundingClientRect();
    const names = [...ol.querySelectorAll("li h3")];
    return {
      radius: getComputedStyle(t.querySelector(".tour-view")).borderTopLeftRadius,
      strip: [strip.borderTopWidth, strip.borderRightWidth, strip.borderBottomWidth, strip.borderLeftWidth],
      left: Math.round(box.left + parseFloat(strip.left)), right: Math.round(box.right - parseFloat(strip.right)), rowL: Math.round(box.left), rowR: Math.round(box.right),
      edges: names.map((h) => [getComputedStyle(h).borderLeftWidth, getComputedStyle(h).borderRightWidth]),
      under: names.map((h) => getComputedStyle(h).borderBottomWidth),
    };
  });
  assert.equal(r.radius, "0px", "the screenshot still has round corners");
  // A line above and at both sides of the names and text, none under the text (the user, 8 Dec 2026).
  assert.deepEqual(r.strip, ["1px", "1px", "0px", "1px"], "the names and text are not framed on top and at the sides only");
  assert.ok(Math.abs(r.left - r.rowL) <= 1 && Math.abs(r.right - r.rowR) <= 1, `strip runs ${r.left} to ${r.right}, the row ${r.rowL} to ${r.rowR}`);
  assert.deepEqual(r.edges, [["0px", "0px"], ["1px", "0px"], ["1px", "0px"], ["1px", "0px"], ["1px", "0px"]], "the names are not divided by hairlines, or the row has side lines");
  assert.deepEqual(r.under, ["1px", "1px", "1px", "1px", "1px"], "no hairline between the names and the text");
  await context.close();
});

test("/lineage/ on a phone: the features tour is a plain list with each screenshot under its text", async () => {
  const { page, context } = await open("/lineage/", { viewport: { width: 390, height: 844 } });
  const r = await page.evaluate(() => {
    const t = document.querySelector("section.tour");
    return {
      height: t.getBoundingClientRect().height,
      view: getComputedStyle(t.querySelector(".tour-view")).display,
      shots: [...t.querySelectorAll(".tour-list > li")].map((li) => [...li.querySelectorAll("img")].filter((i) => getComputedStyle(i).display !== "none" && i.getBoundingClientRect().width > 300).length === 1),
    };
  });
  assert.equal(r.view, "none", "the big view still shows on a phone");
  assert.deepEqual(r.shots, [true, true, true, true, true]);
  assert.ok(r.height < 844 * 5, "the tour is still five screens tall");
  await context.close();
});

// The user, 8 Dec 2026: See it in Action fills the screen, as the tour does.
test("/lineage/ on a laptop: the demo section is a screen tall", async () => {
  const { page, context } = await open("/lineage/", { viewport: { width: 1440, height: 900 } });
  const h = await page.evaluate(() => document.querySelector("section.demo").getBoundingClientRect().height);
  assert.ok(Math.abs(h - 900) <= 1, `the demo section is ${Math.round(h)}px tall`);
  await context.close();
});

test("/lineage/ demo video is capped at 880px wide and centred at 1440px", async () => {
  const { page, context } = await open("/lineage/", { viewport: { width: 1440, height: 900 } });
  const r = await page.evaluate(() => { const b = document.querySelector("section.demo .shot").getBoundingClientRect(); return { w: Math.round(b.width), mid: Math.round(b.left + b.width / 2) }; });
  assert.ok(r.w <= 880, `video is ${r.w}px wide`);
  assert.ok(Math.abs(r.mid - 720) <= 8, `video centre at ${r.mid}px`);
  await context.close();
});

for (const w of [1440, 1100]) {
  test(`/lineage/ demo at ${w}px: square video corners, a hairline strip around the captions as wide as them, no plus marks`, async () => {
    const { page, context } = await open("/lineage/", { viewport: { width: w, height: 900 } });
    const r = await page.evaluate(() => {
      const sec = document.querySelector("section.demo"), ol = sec.querySelector("figcaption ol"), shot = sec.querySelector(".shot");
      const ps = (el, which) => getComputedStyle(el, which);
      const plus = (cs) => (cs.backgroundImage.match(/svg\+xml/g) || []).length;
      const strip = ps(ol, "::before"), frame = ps(document.querySelector("main"), "::before");
      const secBox = document.querySelector("main").getBoundingClientRect(), olBox = ol.getBoundingClientRect(), shotBox = shot.getBoundingClientRect();
      const lis = [...ol.children];
      return {
        radius: ps(shot).borderBottomLeftRadius,
        strip: [strip.borderTopWidth, strip.borderBottomWidth],
        stripLeft: Math.round(olBox.left + parseFloat(strip.left)), stripRight: Math.round(olBox.right - parseFloat(strip.right)),
        frameLeft: Math.round(secBox.left + parseFloat(frame.left)), frameRight: Math.round(secBox.right - parseFloat(frame.right)),
        stripPlus: plus(ps(ol, "::after")),
        olLeft: Math.round(olBox.left), olRight: Math.round(olBox.right),
        edges: lis.map((li) => [ps(li).borderLeftWidth, ps(li).borderRightWidth]),
        liPlus: lis.map((li) => plus(ps(li, "::after"))),
        olMatchesShot: Math.abs(olBox.left - shotBox.left) <= 1 && Math.abs(olBox.right - shotBox.right) <= 1,
        touching: Math.abs(olBox.top - shotBox.bottom) <= 1,
      };
    });
    assert.equal(r.radius, "0px", "the video still has round corners");
    assert.deepEqual(r.strip, ["1px", "1px"], "no hairlines above and below the captions");
    // No side lines on the tool pages now (the user, 8 Dec 2026): the strip lines up with them only where they are drawn.
    // The lines above and below run the captions' width, no further (the user, 8 Dec 2026).
    assert.ok(Math.abs(r.stripLeft - r.olLeft) <= 1 && Math.abs(r.stripRight - r.olRight) <= 1, `strip runs ${r.stripLeft} to ${r.stripRight}, the captions ${r.olLeft} to ${r.olRight}`);
    assert.equal(r.stripPlus, 0, "plus marks where the strip meets the frame");
    assert.deepEqual(r.edges, [["1px", "0px"], ["1px", "0px"], ["1px", "1px"]], "the captions are not divided by hairlines");
    assert.deepEqual(r.liPlus, [0, 0, 0], "plus marks are still drawn at the caption dividers");
    assert.ok(r.olMatchesShot && r.touching, "the caption strip does not sit right under the video, edge to edge");
    await context.close();
  });
}

// On home the three panels take turns in one place (the user, 9 Dec 2026), each as tall as the list
// beside it, so the section keeps its height as the tools change.
for (const [w, h] of [[1440, 900], [1024, 768]]) {
  test(`home at ${w}px: every tool's panel is as tall as the list beside it`, async () => {
    const { page, context } = await open("/", { viewport: { width: w, height: h } });
    await page.waitForTimeout(300);
    for (const t of ["scan", "lineage", "diff"]) {
      await page.click(`.tools-list > li[data-tool="${t}"] .tool-open`);
      const r = await page.evaluate((t) => ({ list: document.querySelector(".tools-list").getBoundingClientRect().height, panel: document.querySelector(`.tool-panel[data-tool="${t}"] .live-panel`).getBoundingClientRect().height }), t);
      assert.ok(Math.abs(r.panel - r.list) <= 1, `${t}: panel ${Math.round(r.panel)}px, list ${Math.round(r.list)}px`);
    }
    await context.close();
  });
}
