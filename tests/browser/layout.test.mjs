import { test } from "node:test";
import assert from "node:assert/strict";
import { open } from "./setup.mjs";

const blockStorage = () => {
  Object.defineProperty(window, "localStorage", { get() { throw new Error("storage blocked"); } });
};
const denyClipboard = () => {
  Object.defineProperty(navigator, "clipboard", { value: { writeText: () => Promise.reject(new Error("denied")) } });
};

// Code is set in the reader's system monospace font: Cascadia or Consolas on Windows, but wider fonts
// on Linux and macOS (DejaVu Sans Mono, SF Mono). Courier New has the same width as those, so commands
// that must fit a box are checked in it as well as in the default font.
const WIDE_MONO = `document.addEventListener("DOMContentLoaded", () => document.documentElement.style.setProperty("--mono", '"Courier New", monospace'));`;

test("with storage blocked, the installer switch still works", async () => {
  const { page, context, errors } = await open("/support/", {}, blockStorage);
  await page.evaluate(() => document.querySelector('[data-pm="uv"]').closest("details")?.setAttribute("open", ""));
  await page.click('[data-pm="uv"]');
  const cmd = await page.textContent("code[data-pip]");
  assert.equal(cmd.trim(), "uv tool upgrade trailsbi");
  assert.deepEqual(errors, []);
  await context.close();
});

test("with the clipboard denied, Copy selects the command instead", async () => {
  const { page, context } = await open("/support/", {}, denyClipboard);
  const btn = page.locator("[data-copy]").first();
  const target = await btn.getAttribute("data-copy");
  const text = (await page.textContent(`#${target}`)).trim();
  await btn.click();
  await page.waitForTimeout(100);
  const selected = await page.evaluate(() => getSelection().toString().trim());
  assert.equal(selected, text);
  assert.notEqual((await btn.textContent()).trim(), "Copied");
  await context.close();
});

// Copy (the user, 3 Dec 2026): a teal tick shows in the button instead of the word "Copied"; the button
// keeps its size, and a screen reader hears "Copied".
const allowClipboard = () => {
  Object.defineProperty(navigator, "clipboard", { value: { writeText: (t) => { window.__copied = t; return Promise.resolve(); } } });
};
test("Copy shows a teal tick in place of its word, at the same size, then goes back", async () => {
  const { page, context } = await open("/", { viewport: { width: 1440, height: 900 } }, allowClipboard);
  const btn = page.locator(".hero [data-copy]").first();
  const look = () => btn.evaluate((b) => {
    const probe = document.createElement("i"); probe.style.setProperty("color", "var(--teal)"); document.body.append(probe);
    const teal = getComputedStyle(probe).color; probe.remove();
    const tick = getComputedStyle(b, "::after"), box = b.getBoundingClientRect();
    return { text: b.textContent.trim(), label: b.getAttribute("aria-label"), w: Math.round(box.width), h: Math.round(box.height),
      word: getComputedStyle(b).color, tick: tick.content, tickColor: tick.borderBottomColor, tickW: tick.borderBottomWidth, teal };
  });
  const before = await look();
  await btn.click();
  await page.waitForTimeout(150);
  const after = await look();
  assert.equal(await page.evaluate(() => window.__copied), (await page.textContent("#" + (await btn.getAttribute("data-copy")))).trim());
  assert.notEqual(after.text, "Copied", "the button still says Copied");
  assert.equal(after.label, "Copied", "a screen reader is not told it copied");
  assert.equal(after.word, "rgba(0, 0, 0, 0)", "the word still shows next to the tick");
  assert.ok(after.tick !== "none" && after.tick !== "normal", "no tick drawn");
  assert.equal(after.tickColor, after.teal, "the tick is not teal");
  assert.notEqual(after.tickW, "0px");
  assert.deepEqual([after.w, after.h], [before.w, before.h], "the button changed size");
  await page.mouse.move(2, 2);
  await page.waitForTimeout(1700);
  const back = await look();
  assert.equal(back.label, "Copy");
  assert.equal(back.word, before.word, "the word did not come back");
  assert.ok(back.tick === "none" || back.tick === "normal", "the tick stays");
  await context.close();
});

test("the site is dark without JavaScript, even in a light system", async () => {
  const { page, context } = await open("/support/", { colorScheme: "light", javaScriptEnabled: false });
  const bg = await page.evaluate(() => getComputedStyle(document.body).backgroundColor);
  assert.equal(bg, "rgb(14, 21, 30)"); // #0E151E, the report's dark background
  await context.close();
});

for (const path of ["/support/", "/"]) {
  test(`no horizontal scroll at 320px on ${path}`, async () => {
    const { page, context } = await open(path, { viewport: { width: 320, height: 800 } });
    const w = await page.evaluate(() => document.documentElement.scrollWidth);
    assert.ok(w <= 320, `scrollWidth ${w}`);
    await context.close();
  });
}

for (const w of [1440, 390]) {
  test(`home hero at ${w}px: the offline note sits under the install command, centred, smaller, as on the tool pages`, async () => {
    const { page, context } = await open("/", { viewport: { width: w, height: 900 } });
    const r = await page.evaluate(() => {
      const box = (s) => document.querySelector(s).getBoundingClientRect();
      const c = box(".hero .install .cmd"), f = document.querySelector(".hero .hero-note"), b = f.getBoundingClientRect();
      const mid = (k) => k.left + k.width / 2, size = (el) => parseFloat(getComputedStyle(el).fontSize);
      return { gap: b.top - c.bottom, dx: Math.abs(mid(b) - mid(c)), w: b.width, align: getComputedStyle(f).textAlign,
        smaller: size(f) < size(document.querySelector(".hero .lede")) };
    });
    assert.ok(r.gap >= 24 && r.gap <= 56, `the note is ${r.gap}px under the command`);
    assert.ok(r.dx < 2, `the note is ${r.dx}px off centre`);
    assert.ok(r.w <= 640, `the note is ${r.w}px wide`);
    assert.equal(r.align, "center");
    assert.ok(r.smaller, "the note is not smaller than the lede");
    await context.close();
  });
}


test("home setup intro fits on one line at 1440px", async () => {
  const { page, context } = await open("/", { viewport: { width: 1440, height: 900 } });
  const lines = await page.evaluate(() => {
    const p = document.querySelector("#steps-h + .intro");
    return Math.round(p.getBoundingClientRect().height / parseFloat(getComputedStyle(p).lineHeight));
  });
  assert.equal(lines, 1);
  await context.close();
});

test("home security intro fits on one line at 1440px", async () => {
  const { page, context } = await open("/", { viewport: { width: 1440, height: 900 } });
  const lines = await page.evaluate(() => {
    const p = document.querySelector("#band-h + .intro");
    return Math.round(p.getBoundingClientRect().height / parseFloat(getComputedStyle(p).lineHeight));
  });
  assert.equal(lines, 1);
  await context.close();
});

for (const [w, cols] of [[1440, 3], [900, 2], [390, 1]]) {
  test(`problems page at ${w}px: ${cols} card${cols > 1 ? "s" : ""} per row, each drawing above its question`, async () => {
    const { page, context } = await open("/problems/", { viewport: { width: w, height: 900 } });
    const cards = await page.evaluate(() => [...document.querySelectorAll("main .qs > li")].map((li) => {
      const art = li.querySelector(".la").getBoundingClientRect(), h = li.querySelector("h2").getBoundingClientRect(), card = li.getBoundingClientRect();
      return { top: Math.round(card.top), artAbove: art.bottom <= h.top, artFull: art.width >= card.width - 2 && art.top - card.top <= 1, divider: getComputedStyle(li.querySelector(".la")).borderBottomWidth };
    }));
    const firstRow = cards.filter((c) => c.top === cards[0].top).length;
    assert.equal(firstRow, cols, `${firstRow} cards in the first row`);
    for (const c of cards) {
      assert.ok(c.artAbove, "drawing is not above the question");
      assert.ok(c.artFull, "drawing does not fill the top of the card");
      assert.equal(c.divider, "0px", "a line still divides the drawing from the text");
    }
    await context.close();
  });
}

// The questions are a stack of cards: the top one in full, two edges peeking out below it (drawn by the
// stack, so they are not links too small to click), the other cards hidden; every card as tall as the
// tallest, so the stack does not jump as it turns.
for (const [w, h] of [[1440, 900], [390, 844]]) {
  test(`home question stack at ${w}px: the top card, two edges peeking out below it, the other cards hidden`, async () => {
    const { page, context } = await open("/", { viewport: { width: w, height: h } });
    await page.evaluate(() => { document.documentElement.style.scrollBehavior = "auto"; document.querySelector(".qstack").scrollIntoView({ block: "center" }); });
    await page.mouse.move(2, 2);
    await page.waitForTimeout(700);
    const r = await page.evaluate(() => {
      const ul = document.querySelector(".qstack"), lis = [...ul.children], at = (k) => lis.find((l) => l.classList.contains(k));
      const box = (el) => { const b = el.getBoundingClientRect(); return { l: Math.round(b.left), t: Math.round(b.top), b: Math.round(b.bottom), w: Math.round(b.width), h: Math.round(b.height) }; };
      const edge = (which) => { const cs = getComputedStyle(ul, which), u = ul.getBoundingClientRect(); return { b: Math.round(u.bottom - parseFloat(cs.bottom)), w: Math.round(u.width - parseFloat(cs.left) - parseFloat(cs.right)), content: cs.content }; };
      return { s: [{ ...box(at("s0")), op: Number(getComputedStyle(at("s0")).opacity) }, edge("::before"), edge("::after")],
        rest: lis.filter((l) => !l.classList.contains("s0")).map((l) => Number(getComputedStyle(l).opacity)),
        heights: new Set(lis.map((l) => l.offsetHeight)).size, ul: box(ul), quoteSize: parseFloat(getComputedStyle(at("s0").querySelector(".quote p")).fontSize) };
    });
    const [a, b, c] = r.s;
    assert.equal(a.op, 1, "the top card is not shown in full");
    assert.ok(b.b - a.b >= 8 && c.b - b.b >= 8, `the cards behind do not peek out below: bottoms ${a.b}, ${b.b}, ${c.b}`);
    assert.ok(b.w < a.w && c.w < b.w, "the cards behind are not smaller");
    assert.ok(b.content !== "none" && c.content !== "none", "the edges behind are not drawn");
    assert.ok(r.rest.every((o) => o === 0), `more than one card shows: ${r.rest}`);
    assert.equal(r.heights, 1, "the cards are not all the same height");
    assert.ok(r.ul.b >= c.b - 1, "the stack's box does not hold the peeking cards");
    assert.ok(r.quoteSize >= 18, `the top quote is ${r.quoteSize}px`);
    await context.close();
  });
}

test("home question stack: clicking the top card opens its problem page", async () => {
  const { page, context } = await open("/", { viewport: { width: 1440, height: 900 } });
  await page.evaluate(() => { document.documentElement.style.scrollBehavior = "auto"; document.querySelector(".qstack").scrollIntoView({ block: "center" }); });
  await page.click(".qstack > li.s0 blockquote");
  await page.waitForURL("**/power-bi-where-used/");
  await context.close();
});

for (const [w, h] of [[1440, 900], [1470, 800], [1280, 720], [1024, 640]]) test(`home question stack fits the screen with its heading at ${w}x${h}`, async () => {
  const { page, context } = await open("/", { viewport: { width: w, height: h } });
  const r = await page.evaluate(async () => {
    document.documentElement.style.scrollBehavior = "auto";
    const sec = document.querySelector("[aria-labelledby=qs-h]");
    scrollTo(0, scrollY + sec.getBoundingClientRect().top);
    await new Promise((res) => setTimeout(res, 300));
    return { h: Math.round(sec.getBoundingClientRect().height) };
  });
  assert.ok(r.h <= h, `the questions section is ${r.h}px tall on a ${h}px screen`);
  await context.close();
});

test("home on a laptop: the hero and the tools section fill the screen, the rest fit their content, and scrolling snaps", async () => {
  const { page, context } = await open("/", { viewport: { width: 1440, height: 900 } });
  const r = await page.evaluate(() => ({
    snap: getComputedStyle(document.documentElement).scrollSnapType,
    header: Math.round(document.querySelector(".top").getBoundingClientRect().height),
    sections: [...document.querySelectorAll("main > section")].map((s) => ({
      label: s.getAttribute("aria-labelledby") ?? s.className,
      h: Math.round(s.getBoundingClientRect().height),
      inner: Math.round(s.querySelector(":scope > .wrap")?.getBoundingClientRect().height ?? 0),
      pad: parseFloat(getComputedStyle(s).paddingTop) + parseFloat(getComputedStyle(s).paddingBottom),
      align: getComputedStyle(s).scrollSnapAlign,
    })),
  }));
  assert.match(r.snap, /y mandatory/);
  assert.deepEqual(r.sections.map((s) => s.label), ["hero", "tools-h", "qs-h", "band-h", "steps-h"]);
  const full = ["hero", "tools-h"]; // the tools section is full height (the user, 9 Dec 2026); questions, setup and trust fit their content
  r.sections.forEach((s, i) => {
    if (s.label === "hero") {
      assert.doesNotMatch(s.align, /start/, "the hero snaps on its own and hides the header");
      return;
    }
    assert.match(s.align, /start/, `${s.label} does not snap`);
    if (full.includes(s.label)) assert.ok(s.h >= 900 - 1, `${s.label} is ${s.h}px tall`);
    else assert.ok(Math.abs(s.h - (s.inner + s.pad)) <= 1, `${s.label} is ${s.h}px tall for ${s.inner + s.pad}px of content`);
  });
  await context.close();
});

for (const [w, h] of [[1440, 900], [1280, 720]]) {
  test(`home at ${w}x${h}: every section heading has the same size`, async () => {
    const { page, context } = await open("/", { viewport: { width: w, height: h } });
    const r = await page.evaluate(() => ({
      sizes: [...document.querySelectorAll("main > section[aria-labelledby]")].map((s) => document.getElementById(s.getAttribute("aria-labelledby"))).filter((h) => !h.classList.contains("vh") && !h.classList.contains("tool-h")).map((h) => [h.id, getComputedStyle(h).fontSize]),
      introGap: getComputedStyle(document.querySelector("#steps-h + .intro")).marginBottom,
      qsGap: Math.round(document.querySelector("#qs-h + .qstack").getBoundingClientRect().top - document.querySelector("#qs-h").getBoundingClientRect().bottom),
    }));
    const qs = r.sizes.find(([id]) => id === "qs-h")[1];
    for (const [id, size] of r.sizes) assert.equal(size, qs, `#${id} is ${size}, the questions heading ${qs}`);
    assert.equal(`${r.qsGap}px`, r.introGap, "the question cards sit at a different distance from their heading");
    await context.close();
  });
}

test("home on a phone scrolls freely, without snapping", async () => {
  const { page, context } = await open("/", { viewport: { width: 390, height: 844 } });
  assert.doesNotMatch(await page.evaluate(() => getComputedStyle(document.documentElement).scrollSnapType), /mandatory/);
  await context.close();
});


test("home on a laptop: the page opens and snaps back with the header in view", async () => {
  const { page, context } = await open("/", { viewport: { width: 1440, height: 900 } });
  await page.waitForTimeout(300);
  assert.equal(await page.evaluate(() => Math.round(document.querySelector(".top").getBoundingClientRect().top)), 0);
  assert.match(await page.evaluate(() => getComputedStyle(document.querySelector(".top")).scrollSnapAlign), /start/);
  await context.close();
});

test("home on a laptop: scrolling up from the questions lands on the tools section", async () => {
  const { page, context } = await open("/", { viewport: { width: 1440, height: 900 } });
  await page.evaluate(async () => {
    document.documentElement.style.scrollBehavior = "auto";
    scrollTo(0, scrollY + document.querySelector("[aria-labelledby=qs-h]").getBoundingClientRect().top);
    await new Promise((r) => setTimeout(r, 300));
  });
  await page.keyboard.press("ArrowUp");
  await page.waitForTimeout(1200);
  assert.ok(Math.abs(await page.evaluate(() => document.querySelector("section.tools-sec").getBoundingClientRect().top)) < 1, "the tools section is not in view");
  await context.close();
});

for (const w of [1024, 1200, 1440]) {
  test(`home hero at ${w}px: both install commands show in full, in a wide monospace font too`, async () => {
    for (const [font, init] of [["default", ""], ["wide", WIDE_MONO]]) {
      for (const pm of ["pip", "uv"]) {
        const { page, context } = await open("/", { viewport: { width: w, height: 800 } }, `${init} try { localStorage.setItem("trailsbi-installer", "${pm}"); } catch (e) {}`);
        const r = await page.evaluate(() => {
          const code = document.querySelector(".hero .install code");
          const col = document.querySelector(".hero .hero-text").getBoundingClientRect(), row = [...document.querySelector(".hero .install").children].map((k) => k.getBoundingClientRect());
          return { text: code.textContent.trim(), clipped: code.scrollWidth > code.clientWidth, overflow: Math.max(...row.map((k) => k.right)) > col.right + 0.5 };
        });
        assert.ok(r.text.startsWith(pm), `the ${pm} command is not shown`);
        assert.ok(!r.clipped, `${font} font: "${r.text}" is cut off`);
        assert.ok(!r.overflow, `${font} font: the install row runs past its column`);
        await context.close();
      }
    }
  });
}

test("home hero: the lede is dimmer than the headline", async () => {
  const { page, context } = await open("/", { viewport: { width: 1440, height: 900 } });
  const r = await page.evaluate(() => ({
    h1: getComputedStyle(document.querySelector(".hero h1")).color,
    lede: getComputedStyle(document.querySelector(".hero .lede")).color,
  }));
  assert.notEqual(r.lede, r.h1, "the lede is the same colour as the headline");
  await context.close();
});

test("home hero: on desktop each tool's sentence in the lede takes exactly one line; on a phone they run on as one paragraph", async () => {
  for (const [w, h, own] of [[1440, 900, true], [1280, 800, true], [1024, 768, true], [390, 844, false]]) {
    const { page, context } = await open("/", { viewport: { width: w, height: h } });
    const r = await page.evaluate(() => {
      const lede = document.querySelector(".hero .lede");
      const lh = parseFloat(getComputedStyle(lede).lineHeight);
      return { lh, beats: [...lede.querySelectorAll(".beat")].map((b) => ({ display: getComputedStyle(b).display, height: b.getBoundingClientRect().height })),
      };
    });
    assert.equal(r.beats.length, 3, `${w}px: three beats`);
    for (const b of r.beats) {
      if (own) assert.ok(b.display === "block" && b.height <= r.lh * 1.2, `${w}px: a beat is ${b.display}, ${b.height}px tall for a ${r.lh}px line`);
      else assert.equal(b.display, "inline", `${w}px: a beat is ${b.display}`);
    }
    await context.close();
  }
});

test("home hero: the tool names in the lede stand out, brighter and bolder than the words around them", async () => {
  const { page, context } = await open("/", { viewport: { width: 1440, height: 900 } });
  const r = await page.evaluate(() => {
    const lede = getComputedStyle(document.querySelector(".hero .lede"));
    const h1 = getComputedStyle(document.querySelector(".hero h1"));
    return { lede: [lede.color, lede.fontWeight], h1: h1.color,
      names: [...document.querySelectorAll(".hero .lede strong")].map((s) => [getComputedStyle(s).color, getComputedStyle(s).fontWeight]) };
  });
  assert.equal(r.names.length, 3);
  for (const [color, weight] of r.names) {
    assert.equal(color, r.h1, "a name is not the headline's bright ink");
    assert.ok(Number(weight) >= 600 && Number(weight) > Number(r.lede[1]), `name weight ${weight}, lede ${r.lede[1]}`);
  }
  await context.close();
});

test("home hero on a laptop: the headline, lede and install row are centred on the section, with no side panel", async () => {
  const { page, context } = await open("/", { viewport: { width: 1440, height: 900 } });
  const r = await page.evaluate(() => {
    const cx = (b) => (b.left + b.right) / 2, box = (q) => document.querySelector(q).getBoundingClientRect();
    const range = (el) => { const rg = document.createRange(); rg.selectNodeContents(el); return rg.getBoundingClientRect(); };
    return { section: cx(box("section.hero")), h1: cx(range(document.querySelector(".hero h1"))), lede: cx(range(document.querySelector(".hero .lede"))),
      install: cx(box(".hero .install")), panel: !!document.querySelector(".hero .answer, .hero figure") };
  });
  for (const k of ["h1", "lede", "install"]) assert.ok(Math.abs(r[k] - r.section) <= 2, `${k} centre ${r[k]}, section centre ${r.section}`);
  assert.equal(r.panel, false, "the hero still has a side panel");
  await context.close();
});

// Setup on a laptop: two rows of plain boxes, like the command boxes (the user, 3 Dec 2026: no plus
// marks, no lines out to the frame). Steps 1 and 2 side by side, Step 3 below across the width.
test("home setup on a laptop: Steps 1 and 2 side by side, Step 3 across the width below, as plain boxes", async () => {
  const { page, context } = await open("/", { viewport: { width: 1440, height: 900 } });
  const r = await page.evaluate(() => {
    const ol = document.querySelector("[aria-labelledby=steps-h] .steps"), ps = (el, which) => getComputedStyle(el, which);
    const box = (el) => { const b = el.getBoundingClientRect(); return { l: Math.round(b.left), r: Math.round(b.right), t: Math.round(b.top), b: Math.round(b.bottom) }; };
    const lis = [...ol.children];
    return { s: lis.map(box), wrap: box(ol),
      borders: lis.map((li) => [ps(li).borderTopWidth, ps(li).borderRightWidth, ps(li).borderBottomWidth, ps(li).borderLeftWidth]),
      bg: lis.map((li) => ps(li).backgroundColor), cmdBg: ps(document.querySelector(".tools-sec .install .cmd")).backgroundColor,
      marks: [ps(ol, "::before").content, ps(ol, "::after").content, ...lis.flatMap((li) => [ps(li, "::before").content, ps(li, "::after").content])] };
  });
  const [a, b, c] = r.s;
  assert.equal(a.t, b.t, "steps 1 and 2 are not side by side");
  assert.ok(Math.abs((a.r - a.l) - (b.r - b.l)) <= 2, "steps 1 and 2 are not the same width");
  assert.ok(b.l - a.r >= 12 && c.t - a.b >= 12, "the boxes touch");
  assert.ok(Math.abs(c.l - a.l) <= 1 && Math.abs(c.r - b.r) <= 1, `step 3 runs ${c.l} to ${c.r}, not ${a.l} to ${b.r}`);
  assert.ok(a.l >= r.wrap.l && b.r <= r.wrap.r, "a box reaches past the page frame");
  for (const bd of r.borders) assert.deepEqual(bd, ["1px", "1px", "1px", "1px"], "a step is not a box");
  assert.deepEqual(r.bg, [r.cmdBg, r.cmdBg, r.cmdBg], "the steps are not the command boxes' colour");
  assert.ok(r.marks.every((m) => m === "none" || m === "normal"), `plus marks or lines are still drawn: ${r.marks}`);
  await context.close();
});

// The trust band and the embed section on a laptop: plain boxes like the command boxes (the user,
// 3 Dec 2026: no plus marks, no lines out to the frame).
const noMarks = (marks) => marks.every((m) => m === "none" || m === "normal");
for (const scheme of ["dark"]) test("home trust band on a laptop: the six facts as plain boxes in three columns, in the band's colours", async () => {
  const { page, context } = await open("/", { viewport: { width: 1440, height: 900 }, colorScheme: scheme });
  const r = await page.evaluate(() => {
    const band = document.querySelector("section.band"), sheet = band.querySelector(".sheet"), facts = band.querySelector(".facts"), ps = (el, which) => getComputedStyle(el, which);
    const cells = [...facts.children], wrap = band.querySelector(":scope > .wrap").getBoundingClientRect();
    return {
      sheet: [ps(sheet).borderTopWidth, ps(sheet).backgroundColor],
      cols: new Set(cells.map((c) => Math.round(c.getBoundingClientRect().left))).size, rows: new Set(cells.map((c) => Math.round(c.getBoundingClientRect().top))).size,
      gap: Math.round(cells[1].getBoundingClientRect().left - cells[0].getBoundingClientRect().right),
      borders: cells.map((c) => [ps(c).borderTopWidth, ps(c).borderRightWidth, ps(c).borderBottomWidth, ps(c).borderLeftWidth].join(" ")),
      inside: cells.every((c) => { const b = c.getBoundingClientRect(); return b.left >= wrap.left - 1 && b.right <= wrap.right + 1; }),
      marks: [sheet, facts, ...cells].flatMap((el) => [ps(el, "::before").content, ps(el, "::after").content]),
      colours: { dt: ps(facts.querySelector("dt")).color, h2: ps(band.querySelector("h2")).color, dd: ps(facts.querySelector("dd")).color, intro: ps(band.querySelector(".intro")).color },
    };
  });
  assert.equal(r.sheet[0], "0px", "the facts still sit in one sheet");
  assert.deepEqual([r.cols, r.rows], [3, 2], "the facts are not three columns in two rows");
  assert.ok(r.gap >= 12, "the boxes touch");
  assert.ok(r.borders.every((b) => b === "1px 1px 1px 1px"), `a fact is not a box: ${r.borders}`);
  assert.ok(r.inside, "a box reaches past the page frame");
  assert.ok(noMarks(r.marks), `plus marks or lines are still drawn: ${r.marks}`);
  assert.equal(r.colours.dt, r.colours.h2, "fact titles are not in the band's heading colour");
  assert.equal(r.colours.dd, r.colours.intro, "fact text is not in the band's text colour");
  await context.close();
});

test("home setup on a laptop: Step 3's tools are three columns, each its name over its command box", async () => {
  const { page, context } = await open("/", { viewport: { width: 1440, height: 900 } });
  const r = await page.evaluate(() => {
    const runs = document.querySelector(".steps > .st-3 .runs"), lis = [...runs.children], ps = (el, which) => getComputedStyle(el, which);
    return { cols: lis.map((li) => { const b = li.getBoundingClientRect(); return { t: Math.round(b.top), w: Math.round(b.width) }; }),
      dividers: lis.map((li) => ps(li).borderLeftWidth), marks: [ps(runs, "::before").content, ps(runs, "::after").content],
      cmds: lis.map((li) => { const c = li.querySelector(".cmd"), h = li.querySelector("h4"); return [ps(c).borderTopWidth, Math.round(c.getBoundingClientRect().top - h.getBoundingClientRect().bottom) >= 0]; }) };
  });
  assert.equal(new Set(r.cols.map((c) => c.t)).size, 1, "the tools are not on one row");
  assert.ok(Math.max(...r.cols.map((c) => c.w)) - Math.min(...r.cols.map((c) => c.w)) <= 2, "the columns are not the same width");
  assert.deepEqual(r.dividers, ["0px", "0px", "0px"], "lines divide the columns");
  assert.ok(r.marks.every((m) => m === "none" || m === "normal"), "plus marks or lines are still drawn");
  assert.deepEqual(r.cmds, [["1px", true], ["1px", true], ["1px", true]], "a command is not a box under its tool's name");
  await context.close();
});

for (const [w, h] of [[1440, 900], [1280, 720], [1024, 640], [820, 1100], [390, 844]]) {
  test(`home setup at ${w}px: every command shows whole, without a scrollbar or a broken word`, async () => {
    const { page, context } = await open("/", { viewport: { width: w, height: h } });
    for (const u of ["/"]) {
    if (u !== "/") await page.goto(new URL(u, page.url()).href);
    const cut = await page.evaluate(() => [...document.querySelectorAll(".steps .cmd code, #visual .cmd code")].filter((c) => c.scrollWidth > c.clientWidth + 1).map((c) => `${c.textContent}: ${c.scrollWidth} > ${c.clientWidth}`));
    assert.deepEqual(cut, []);
    const split = await page.evaluate(() => [...document.querySelectorAll(".steps .cmd code, #visual .cmd code")].filter((c) => c.scrollHeight > c.clientHeight + 1 || ![...c.querySelectorAll(".w")].length && c.getClientRects().length && c.offsetHeight > parseFloat(getComputedStyle(c).lineHeight) * 1.5 || [...c.querySelectorAll(".w")].some((w) => w.getClientRects().length > 1)).map((c) => c.textContent));
    assert.deepEqual(split, [], `${u}: a command breaks inside a word`);
    }
    await context.close();
  });
}

test("problems on a laptop: cells at the left edge draw the frame line over their drawings", async () => {
  const { page, context } = await open("/problems/", { viewport: { width: 1440, height: 900 } });
  const left = (sel) => page.evaluate((sel) => [...document.querySelectorAll(sel)].map((el) => getComputedStyle(el).borderLeftWidth), sel);
  assert.deepEqual(await left("main .qs.cards > li:nth-child(3n + 1)"), ["1px", "1px"], "problems: no line at the left edge");
  await context.close();
});

test("problems page on a laptop: hovering a card tints the whole cell, drawing included", async () => {
  const { page, context } = await open("/problems/", { viewport: { width: 1440, height: 900 } });
  const bg = () => page.evaluate(() => { const li = document.querySelector("main .qs.cards > li"); return [getComputedStyle(li).backgroundColor, getComputedStyle(li.querySelector(".la")).backgroundColor]; });
  const [cellBefore, artBefore] = await bg();
  await page.hover("main .qs.cards > li:first-child h2");
  await page.waitForTimeout(250);
  const [cellAfter, artAfter] = await bg();
  assert.notEqual(cellAfter, cellBefore, "the cell does not change on hover");
  assert.equal(artAfter, cellAfter, "the drawing panel does not take the hover tint");
  await context.close();
});

for (const w of [1440, 390]) {
  test(`problems page at ${w}px: clicking a card's drawing opens its page`, async () => {
    const { page, context } = await open("/problems/", { viewport: { width: w, height: 900 } });
    const box = await page.locator("main .qs.cards > li:nth-child(2) svg.la").boundingBox();
    await page.mouse.click(box.x + box.width / 2, box.y + box.height / 2); // the card's link covers the drawing
    await page.waitForURL("**/power-bi-impact-analysis-rename-delete/");
    await context.close();
  });
}

for (const [w, h, size] of [[1440, 900, 68], [1280, 800, 64], [390, 844, 34]]) {
  test(`home hero at ${w}x${h}: the headline is ${size}px and the install row is still on screen`, async () => {
    const { page, context } = await open("/", { viewport: { width: w, height: h } });
    const r = await page.evaluate(() => ({ fs: parseFloat(getComputedStyle(document.querySelector(".hero h1")).fontSize), install: document.querySelector(".hero .install").getBoundingClientRect().bottom }));
    assert.ok(Math.abs(r.fs - size) <= 1, `headline is ${r.fs}px`);
    assert.ok(r.install <= h, `install row ends at ${r.install}px on a ${h}px screen`);
    await context.close();
  });
}

test("features page on a laptop: two columns of cells, the last one across both, screenshots inset and lined up with the text", async () => {
  const { page, context } = await open("/features/", { viewport: { width: 1440, height: 900 } });
  const r = await page.evaluate(() => {
    const grid = document.querySelector("main .fgrid").getBoundingClientRect();
    return [...document.querySelectorAll("main .fcard")].map((c) => {
      const b = c.getBoundingClientRect(), img = c.querySelector(".shot img").getBoundingClientRect(), t = c.querySelector(".fcard-txt"), ts = getComputedStyle(t), tb = t.getBoundingClientRect();
      return { w: b.width / grid.width, top: Math.round(img.top - b.top), left: Math.round(img.left - b.left), textLeft: Math.round(tb.left + parseFloat(ts.paddingLeft) - b.left),
        plus: (getComputedStyle(c, "::before").backgroundImage.match(/svg\+xml/g) || []).length };
    });
  });
  assert.equal(r.length, 7);
  r.slice(0, 6).forEach((c, i) => assert.ok(Math.abs(c.w - 0.5) < 0.01, `card ${i} is ${(c.w * 100).toFixed(1)}% wide`));
  assert.ok(Math.abs(r[6].w - 1) < 0.01, "the last card does not span both columns");
  for (const c of r) {
    assert.ok(c.top >= 16, `only ${c.top}px above a screenshot`);
    assert.ok(Math.abs(c.left - c.textLeft) <= 1, `screenshot starts at ${c.left}px, text at ${c.textLeft}px`);
  }
  assert.deepEqual(r.map((c) => c.plus), [0, 0, 0, 0, 0, 0, 0], "plus marks are still drawn (none on the site since 4 Dec 2026)");
  await context.close();
});

test("features page: clicking a card's screenshot opens its page, and hovering tints the card", async () => {
  const { page, context } = await open("/features/", { viewport: { width: 1440, height: 900 } });
  const before = await page.evaluate(() => getComputedStyle(document.querySelectorAll("main .fcard")[1]).backgroundColor);
  await page.hover("main .fcard:nth-child(2) h2");
  await page.waitForTimeout(250);
  assert.notEqual(await page.evaluate(() => getComputedStyle(document.querySelectorAll("main .fcard")[1]).backgroundColor), before, "no hover tint");
  const box = await page.locator("main .fcard:nth-child(2) .shot img").boundingBox();
  await page.mouse.click(box.x + box.width / 2, box.y + box.height / 2);
  await page.waitForURL("**/features/lineage/");
  await context.close();
});

for (const u of ["/blog/impact-analysis-which-visuals-break/", "/power-bi-where-used/", "/features/power-bi-visual/"]) { // the views' pages are in the docs now
  test(`${u}: the side box shows the pip command, even after a reader picked uv elsewhere`, async () => {
    for (const [font, init] of [["default", ""], ["wide", WIDE_MONO]]) {
      const { page, context } = await open(u, { viewport: { width: 1440, height: 900 } }, `${init} try { localStorage.setItem("trailsbi-installer", "uv"); } catch (e) {}`);
      const r = await page.evaluate(() => { const c = document.querySelector(".article-side .cmd code"); return { text: c.textContent.trim(), clipped: c.scrollWidth > c.clientWidth }; });
      assert.equal(r.text, "pip install trailsbi");
      assert.ok(!r.clipped, `${font} font: the command is cut off`);
      await context.close();
    }
  });
}

test("sample page on a laptop: an odd last view spans both columns, image at full width and the caption below", async () => {
  const { page, context } = await open("/samples/human-resources/lineage/", { viewport: { width: 1440, height: 900 } });
  const r = await page.evaluate(() => {
    const g = document.querySelector("main .view-cards").getBoundingClientRect(), f = [...document.querySelectorAll("main .view-cards > figure")], last = f.at(-1);
    const fb = last.getBoundingClientRect(), fs = getComputedStyle(last), img = last.querySelector(".shot").getBoundingClientRect(), cap = last.querySelector("figcaption").getBoundingClientRect();
    return { n: f.length, last: fb.width / g.width, imgW: img.width, inner: last.clientWidth - parseFloat(fs.paddingLeft) - parseFloat(fs.paddingRight), below: cap.top >= img.bottom };
  });
  assert.equal(r.n % 2, 1, "this test needs an odd number of views");
  assert.ok(Math.abs(r.last - 1) < 0.01, `the last view is ${(r.last * 100).toFixed(1)}% of the grid`);
  assert.ok(Math.abs(r.imgW - r.inner) <= 2, `the image is ${r.imgW}px in a ${r.inner}px cell`);
  assert.ok(r.below, "the caption is not below the image");
  await context.close();
});

for (const w of [320, 375, 414]) {
  test(`header at ${w}px: the Install button shows and the header fits on one row`, async () => {
    const { page, context } = await open("/", { viewport: { width: w, height: 800 } });
    const r = await page.evaluate(() => {
      const btn = document.querySelector(".top .btn-install"), b = btn.getBoundingClientRect(), wrap = document.querySelector(".top .wrap").getBoundingClientRect();
      const kids = [...document.querySelectorAll(".top .brand, .top .right > *")].filter((k) => getComputedStyle(k).display !== "none").map((k) => k.getBoundingClientRect());
      return { visible: getComputedStyle(btn).display !== "none" && b.width > 0, right: Math.max(...kids.map((k) => k.right)), wrapRight: wrap.right, tops: new Set(kids.map((k) => Math.round(k.top + k.height / 2))).size, scroll: document.documentElement.scrollWidth };
    });
    assert.ok(r.visible, "no Install button");
    assert.ok(r.right <= r.wrapRight + 0.5 && r.scroll <= w, `header runs to ${r.right}px on a ${w}px screen`);
    assert.equal(r.tops, 1, "the header wraps onto two rows");
    await context.close();
  });
}

for (const w of [390, 850]) {
  test(`home at ${w}px: every section has space above and below its content, and sections meet without gaps`, async () => {
    const { page, context } = await open("/", { viewport: { width: w, height: 900 } });
    const r = await page.evaluate(() => {
      const secs = [...document.querySelectorAll("main > section")];
      const rows = secs.map((s) => {
        const b = s.getBoundingClientRect(), inner = s.querySelector(":scope > .wrap, :scope > .tour-stick > .wrap").getBoundingClientRect();
        return { id: s.getAttribute("aria-labelledby") ?? s.className, top: Math.round(inner.top - b.top), bottom: Math.round(b.bottom - inner.bottom), edge: [b.top, b.bottom] };
      });
      const foot = document.querySelector(".foot").getBoundingClientRect().top;
      return { rows, gaps: rows.slice(1).map((r, i) => Math.round(r.edge[0] - rows[i].edge[1])), footGap: Math.round(foot - rows.at(-1).edge[1]) };
    });
    for (const s of r.rows) {
      assert.ok(s.top >= 32, `${s.id}: ${s.top}px above its content`);
      assert.ok(s.bottom >= 32, `${s.id}: ${s.bottom}px below its content`);
    }
    assert.deepEqual(r.gaps, r.gaps.map(() => 0), `gaps between sections: ${r.gaps}`);
    assert.equal(r.footGap, 0, `${r.footGap}px between the last section and the footer`);
    await context.close();
  });
}

// No frame lines at the content column's edges on home (the user, 7 Dec 2026), but the line between
// sections stays (the user, 8 Dec 2026). No plus marks on the site (the user, 4 Dec 2026).
test("home on a laptop has lines between sections but none at its edges, and no plus marks", async () => {
  const { page, context } = await open("/", { viewport: { width: 1440, height: 900 } });
  const r = await page.evaluate(() => [...document.querySelectorAll("main > section")].map((sec) => {
    const b = getComputedStyle(sec, "::before"), cs = getComputedStyle(sec);
    return {
      label: sec.getAttribute("aria-labelledby") ?? sec.className,
      sides: b.content === "none" ? "0px" : b.borderLeftWidth + " " + b.borderRightWidth,
      top: cs.borderTopWidth, sec: sec.classList.contains("sec"),
      plus: getComputedStyle(sec, "::after").backgroundImage,
    };
  }));
  for (const s of r) {
    assert.match(s.sides, /^0px( 0px)?$/, `side lines in ${s.label} (${s.sides})`);
    assert.equal(s.top, s.sec ? "1px" : "0px", s.sec ? `no line above ${s.label}` : `a line above ${s.label}`);
    assert.doesNotMatch(s.plus, /svg+xml/, `plus marks at the top of ${s.label}`);
  }
  await context.close();
});

// The user, 8 Dec 2026: no side lines on the Scan and Diff pages either.
test("Scan and Diff on a laptop have no side lines", async () => {
  for (const u of ["/scan/", "/diff/", "/lineage/"]) {
    const { page, context } = await open(u, { viewport: { width: 1440, height: 900 } });
    const f = await page.evaluate(() => { const b = getComputedStyle(document.querySelector("main"), "::before"); return b.content === "none" ? "none" : b.borderLeftWidth + " " + b.borderRightWidth; });
    assert.match(f, /^(none|0px 0px)$/, `${u}: side lines (${f})`);
    await context.close();
  }
});

// The user, 8 Dec 2026: their hero fills the screen under the header, as on home.
// Phones too (the user, 8 Dec 2026).
test("Scan and Diff on a laptop and a phone: the hero fills the screen under the header", async () => {
  for (const [u, viewport] of ["/scan/", "/diff/", "/lineage/"].flatMap((u) => [[u, { width: 1440, height: 900 }], [u, { width: 375, height: 812 }]])) {
    const { page, context } = await open(u, { viewport });
    const r = await page.evaluate(() => ({ hero: document.querySelector("main > .hero").getBoundingClientRect(), top: document.querySelector(".top").getBoundingClientRect().bottom, vh: innerHeight }));
    assert.ok(Math.abs(r.hero.top - r.top) <= 1 && Math.abs(r.hero.bottom - r.vh) <= 2, `${u}: hero ${Math.round(r.hero.top)} to ${Math.round(r.hero.bottom)}, screen ${Math.round(r.top)} to ${r.vh}`);
    await context.close();
  }
});

// The user, 8 Dec 2026: the title ("TrailsBI Scan traces ...") and the command centred, the title in home's hero
// title font; no panel (the user, 8 Dec 2026).
test("Scan and Diff on a laptop: the title and command centred", async () => {
  const { page: home, context: hc } = await open("/", { viewport: { width: 1440, height: 900 } });
  const title = await home.evaluate(() => { const cs = getComputedStyle(document.querySelector(".hero h1")); return [cs.fontSize, cs.fontWeight, cs.fontFamily, cs.lineHeight].join(" / "); });
  await hc.close();
  for (const u of ["/scan/", "/diff/", "/lineage/"]) {
    const { page, context } = await open(u, { viewport: { width: 1440, height: 900 } });
    const r = await page.evaluate(() => {
      const box = (el) => el.getBoundingClientRect(), mid = (b) => b.left + b.width / 2;
      const hero = document.querySelector("main > .hero"), wrap = box(hero.querySelector(".wrap"));
      const h1 = hero.querySelector("h1");
      const lc = getComputedStyle(h1);
      return { line: [lc.fontSize, lc.fontWeight, lc.fontFamily, lc.lineHeight].join(" / "), centre: mid(wrap), h1: mid(box(h1)),
        cmd: mid(box(hero.querySelector(".install .cmd"))) };
    });
    assert.equal(r.line, title, `${u}: the title is not in home's hero title font`);
    for (const k of ["h1", "cmd"]) assert.ok(Math.abs(r[k] - r.centre) <= 2, `${u}: the ${k} is not centred (${Math.round(r[k])} vs ${Math.round(r.centre)})`);
    await context.close();
  }
});

// The user, 8 Dec 2026: the live sample report across the content width, as tall as the report, so the page
// scrolls rather than the frame; dark like the site, even where the computer is set to light.
test("Scan and Diff show their live sample report, as wide as the content and as tall as the report", async () => {
  for (const u of ["/scan/", "/diff/"]) {
    const { page, context } = await open(u, { viewport: { width: 1440, height: 900 }, colorScheme: "light" });
    const frame = page.locator("iframe.sample-frame");
    await frame.scrollIntoViewIfNeeded();
    await page.waitForFunction(() => { const f = document.querySelector("iframe.sample-frame"); return f.contentDocument?.readyState === "complete" && f.dataset.fit === "true"; }, null, { timeout: 10000 });
    const r = await page.evaluate(() => {
      const f = document.querySelector("iframe.sample-frame"), b = f.getBoundingClientRect(), w = f.closest(".wrap"), cs = getComputedStyle(w);
      const inner = w.getBoundingClientRect().width - parseFloat(cs.paddingLeft) - parseFloat(cs.paddingRight);
      const d = f.contentDocument, notes = [...d.querySelectorAll(".note")].filter((n) => n.getClientRects().length).length;
      return { w: b.width, inner, h: b.height, doc: d.documentElement.scrollHeight, title: d.title, bg: getComputedStyle(d.body).backgroundColor,
        notes, bars: d.documentElement.scrollHeight > d.documentElement.clientHeight || d.documentElement.scrollWidth > d.documentElement.clientWidth || getComputedStyle(d.documentElement).overflow !== "hidden" };
    });
    assert.ok(Math.abs(r.w - r.inner) <= 1, `${u}: frame ${r.w}px wide, content ${r.inner}px`);
    assert.ok(Math.abs(r.h - r.doc) <= 4, `${u}: frame ${r.h}px tall, report ${r.doc}px`); // its border
    assert.match(r.title, /TrailsBI (Scan|Diff)/);
    // No notes under the report and no scroll bars in the frame (the user, 8 Dec 2026).
    assert.equal(r.notes, 0, `${u}: the report's notes still show`);
    assert.equal(r.bars, false, `${u}: the frame can show scroll bars`);
    const [R, G, B] = r.bg.match(/\d+/g).map(Number);
    assert.ok(R + G + B < 120, `${u}: the report is light (${r.bg})`);
    await context.close();
  }
});

// The user, 8 Dec 2026: Scan and Diff snap from section to section as home does: the header holds the hero in
// view, then each section snaps to the top; a section taller than the screen (the sample report) scrolls through.
test("Scan and Diff on a laptop snap from section to section, as home does", async () => {
  for (const u of ["/", "/scan/", "/diff/", "/lineage/"]) {
    const { page, context } = await open(u, { viewport: { width: 1440, height: 900 } });
    const r = await page.evaluate(() => ({ type: getComputedStyle(document.documentElement).scrollSnapType, top: getComputedStyle(document.querySelector(".top")).scrollSnapAlign,
      secs: [...document.querySelectorAll("main > section")].map((x) => [x.getAttribute("aria-labelledby") ?? x.getAttribute("aria-label"), getComputedStyle(x).scrollSnapAlign]) }));
    assert.equal(r.type, "y mandatory", u);
    assert.equal(r.top, "start", u);
    // Lineage's tour too: one screen now that it plays by itself (the user, 8 Dec 2026).
    r.secs.forEach(([name, align], i) => assert.equal(align, i === 0 ? "none" : "start", `${u}: ${name ?? "the hero"} snaps ${align}`));
    await context.close();
  }
});

// Reports from TrailsBI 1.8.0 and earlier link to /#visual, later ones to /lineage/#visual. The embed section
// is hidden for now (the user, 8 Dec 2026), so both open the visual's own page, at its setup.
test("old #visual links open the visual's page at its setup", async () => {
  for (const u of ["/#visual", "/lineage/#visual"]) {
    const { page, context } = await open(u, { viewport: { width: 1440, height: 900 } });
    await page.waitForURL("**/features/power-bi-visual/#get-the-visual", { timeout: 5000 });
    assert.ok(await page.evaluate(() => document.querySelector("#get-the-visual")), `${u}: no setup heading`);
    await context.close();
  }
});

// The user, 8 Dec 2026: on a tool's page the three steps sit in one row.
test("Scan and Diff on a laptop: the three setup steps in one row", async () => {
  for (const u of ["/scan/", "/diff/", "/lineage/"]) {
    const { page, context } = await open(u, { viewport: { width: 1440, height: 900 } });
    const tops = await page.evaluate(() => [...document.querySelectorAll(".steps.setup > li")].map((l) => Math.round(l.getBoundingClientRect().top)));
    assert.equal(tops.length, 3);
    assert.ok(tops.every((t) => t === tops[0]), `${u}: steps at ${tops}`);
    await context.close();
  }
});
// On a phone they stack, as on home (the user, 8 Dec 2026: three thin columns at 440px).
test("Scan and Diff on a phone: the setup steps stack in one column", async () => {
  for (const u of ["/scan/", "/diff/", "/lineage/"]) {
    const { page, context } = await open(u, { viewport: { width: 440, height: 800 } });
    const xs = await page.evaluate(() => [...document.querySelectorAll(".steps.setup > li")].map((l) => Math.round(l.getBoundingClientRect().left)));
    assert.ok(xs.every((x) => x === xs[0]), `${u}: steps start at ${xs}`);
    await context.close();
  }
});

// The user, 8 Dec 2026: a copy icon in place of the word "Copy", on every page; screen readers still hear "Copy".
test("every Copy button is an icon, a square, labelled Copy", async () => {
  for (const u of ["/", "/scan/", "/setup/", "/support/", "/docs/diff/"]) {
    const { page, context } = await open(u, { viewport: { width: 1440, height: 900 } });
    const r = await page.$$eval("button.copy", (bs) => bs.map((b) => { const box = b.getBoundingClientRect(); return { text: b.textContent.trim(), label: b.getAttribute("aria-label"), svg: !!b.querySelector("svg"), w: Math.round(box.width), h: Math.round(box.height) }; }));
    assert.ok(r.length > 0, `${u}: no Copy button`);
    for (const b of r) {
      assert.equal(b.text, "", `${u}: the button still has a word`);
      assert.ok(b.svg, `${u}: no icon`);
      assert.equal(b.label, "Copy");
      if (b.w) assert.equal(b.w, b.h, `${u}: the button is ${b.w}x${b.h}`);
    }
    await context.close();
  }
});


// Also Check sits as far under its heading as the setup steps under their line (the user, 9 Dec 2026).
test("Scan, Lineage and Diff on a laptop: the Also Check cards are as far under their heading as the setup steps under their intro", async () => {
  for (const u of ["/scan/", "/lineage/", "/diff/"]) {
    const { page, context } = await open(u, { viewport: { width: 1440, height: 900 } });
    const r = await page.evaluate(() => {
      const gap = (a, c) => Math.round(document.querySelector(c).getBoundingClientRect().top - document.querySelector(a).getBoundingClientRect().bottom);
      return { also: gap("#also-h", ".also-grid"), steps: gap("#steps-h + .intro", "[aria-labelledby=steps-h] .steps") };
    });
    assert.equal(r.also, r.steps, `${u}: Also Check cards ${r.also}px under the heading, the steps ${r.steps}px under their intro`);
    await context.close();
  }
});

// Questions: no dividers between or around the questions, on every page (the user, 9 Dec 2026).
test("Questions have no dividers, on the tool pages and everywhere else", async () => {
  for (const u of ["/scan/", "/lineage/", "/diff/", "/power-bi-where-used/", "/compare/power-bi-lineage-view/", "/alternatives/measure-killer/"]) {
    const { page, context } = await open(u, { viewport: { width: 1440, height: 900 } });
    const lines = await page.evaluate(() => [...document.querySelectorAll(".faq details")].flatMap((d) => { const cs = getComputedStyle(d); return [cs.borderTopWidth, cs.borderBottomWidth]; }).filter((w) => w !== "0px"));
    assert.deepEqual(lines, [], `${u}: dividers`);
    await context.close();
  }
});

// The header's current page is underlined in teal (the user, 9 Dec 2026).
test("header: the current page's link has a teal underline, the others none, not even on hover", async () => {
  for (const u of ["/lineage/", "/docs/", "/blog/"]) {
    const { page, context } = await open(u, { viewport: { width: 1440, height: 900 } });
    const r = await page.evaluate(() => {
      const teal = getComputedStyle(document.documentElement).getPropertyValue("--teal").trim();
      const probe = document.createElement("i"); probe.style.color = teal; document.body.append(probe);
      const tealRgb = getComputedStyle(probe).color; probe.remove();
      return [...document.querySelectorAll(".top nav a, .top .gh")].map((a) => {
        const cs = getComputedStyle(a);
        return { cur: a.getAttribute("aria-current") === "page", line: cs.textDecorationLine.includes("underline"), teal: cs.textDecorationColor === tealRgb, thick: cs.textDecorationThickness };
      });
    });
    const cur = r.filter((x) => x.cur);
    assert.equal(cur.length, 1, `${u}: no single current link`);
    assert.ok(cur[0].line && cur[0].teal && cur[0].thick === "2px", `${u}: the current link is not underlined in teal: ${JSON.stringify(cur[0])}`);
    assert.ok(r.filter((x) => !x.cur).every((x) => !x.line), `${u}: another link is underlined`);
    // Hover underlines nothing (the user, 9 Dec 2026).
    const other = page.locator('.top nav a:not([aria-current="page"])').first();
    await other.hover();
    assert.equal(await other.evaluate((a) => getComputedStyle(a).textDecorationLine), "none", `${u}: hover underlines a link`);
    await context.close();
  }
});

// The Scan title's found words (the user, 9 Dec 2026: mockup C): a 3px teal stroke under each; on hover the
// stroke rises to fill the word and the word turns dark.
test("/scan/ title: the found words have a teal stroke under them that fills the word on hover", async () => {
  const { page, context } = await open("/scan/", { viewport: { width: 1440, height: 900 } });
  const st = (i) => page.evaluate((i) => {
    const s = document.querySelectorAll(".hero h1 .find")[i], cs = getComputedStyle(s), b = getComputedStyle(s, "::before");
    const a = getComputedStyle(s, "::after");
    return { stroke: a.height + " " + a.backgroundColor, color: cs.color, fill: b.transform, bg: b.backgroundColor };
  }, i);
  const rest = await st(1);
  assert.match(rest.stroke, /^3px rgb/);
  assert.equal(rest.fill, "matrix(1, 0, 0, 0, 0, 0)", "the fill shows at rest");
  const box = await page.locator(".hero h1 .find").nth(1).boundingBox();
  await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2);
  await page.waitForTimeout(600);
  const on = await st(1);
  assert.equal(on.fill, "matrix(1, 0, 0, 1, 0, 0)", "the fill does not rise on hover");
  assert.notEqual(on.color, rest.color, "the word does not turn dark");
  assert.equal((await st(0)).fill, "matrix(1, 0, 0, 0, 0, 0)", "another word fills too");
  await context.close();
});

// A comma after a found word stays on the word's line (seen 9 Dec 2026: ", keys" began a line at 1440px).
for (const u of ["/scan/", "/lineage/", "/diff/"]) for (const w of [1440, 1280, 1024, 390]) test(`${u} title at ${w}px: no line starts with a comma`, async () => {
  const { page, context } = await open(u, { viewport: { width: w, height: 900 } });
  const bad = await page.evaluate(() => {
    const h1 = document.querySelector(".hero h1"), out = [];
    const walk = document.createTreeWalker(h1, NodeFilter.SHOW_TEXT);
    for (let n; (n = walk.nextNode());) for (let i = 0; i < n.data.length; i++) {
      if (!/[,.]/.test(n.data[i])) continue;
      const r = document.createRange(); r.setStart(n, i); r.setEnd(n, i + 1);
      const c = r.getBoundingClientRect(), prev = n.previousSibling || n.parentNode.previousSibling;
      if (i === 0 && prev && prev.nodeType === 1) { const p = prev.getBoundingClientRect(); if (Math.abs(p.bottom - c.bottom) > 4) out.push(n.data.slice(0, 12)); }
    }
    return out;
  });
  assert.deepEqual(bad, [], "a comma or full stop begins a line");
  await context.close();
});

// The fill hugs the letters and the stroke sits close under them (the user, 9 Dec 2026: "too much padding").
for (const u of ["/scan/", "/lineage/", "/diff/"]) test(`${u} title: the found words' fill box is compact, its stroke at its bottom`, async () => {
  const { page, context } = await open(u, { viewport: { width: 1440, height: 900 } });
  const r = await page.evaluate(() => {
    const s = document.querySelector(".hero h1 .find"), box = s.getBoundingClientRect(), fs = parseFloat(getComputedStyle(s).fontSize);
    const px = (el, side) => parseFloat(getComputedStyle(s, el)[side]);
    const fillTop = box.top + px("::before", "top"), fillBottom = box.bottom - px("::before", "bottom");
    const strokeBottom = box.bottom - px("::after", "bottom");
    return { fill: (fillBottom - fillTop) / fs, gap: Math.abs(strokeBottom - fillBottom), stroke: getComputedStyle(s, "::after").height };
  });
  assert.ok(r.fill <= 0.95, `the fill is ${r.fill.toFixed(2)}em tall`);
  assert.equal(r.stroke, "3px");
  assert.ok(r.gap < 1, `the stroke is ${r.gap}px off the fill's bottom`);
  await context.close();
});
