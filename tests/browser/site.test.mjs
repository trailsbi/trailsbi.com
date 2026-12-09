// Whole-site checks in a real browser, over every built page.
import { test } from "node:test";
import assert from "node:assert/strict";
import AxeBuilder from "@axe-core/playwright";
import { chromium } from "playwright";
import { ctx } from "./setup.mjs";
import { pages } from "../helpers.mjs";

const ALL = pages();

test("every page: no overflow at 320px, nothing past the content edge at 1440px", async () => {
  const narrow = await ctx.browser.newContext({ viewport: { width: 320, height: 800 } });
  const wide = await ctx.browser.newContext({ viewport: { width: 1440, height: 900 } });
  const pn = await narrow.newPage();
  const pw = await wide.newPage();
  const problems = [];
  for (const u of ALL) {
    await pn.goto(ctx.base + u);
    const w = await pn.evaluate(() => document.documentElement.scrollWidth);
    if (w > 320) problems.push(`${u}: scrollWidth ${w} at 320px`);
    await pw.goto(ctx.base + u);
    const edge = await pw.evaluate(() => {
      const wrap = document.querySelector(".top .wrap");
      const pad = parseFloat(getComputedStyle(wrap).paddingRight);
      const limit = wrap.getBoundingClientRect().right - pad + 1;
      const out = [];
      for (const el of document.querySelectorAll("main *")) {
        if (!el.closest(".wrap") || el.matches(".wrap") || el.querySelector(".wrap")) continue;
        if (el.closest(".table-wrap, pre, .cmd code, .band")) continue;
        // The Lineage panel's map pans inside its screen, which clips it.
        if (el.closest(".live-html")) continue;
        // Hairline grids and lists reach the frame on purpose; what is inside their cells is still checked.
        const GRIDS = ".changelog, .fgrid, .qs.cards, .routes";
        if (el.matches(`${GRIDS}, :is(${GRIDS}) > *, .qcard`)) continue;
        if (el.closest(`:is(${GRIDS}) > *`) && el.closest(".la, .shot")) continue; // drawings and screenshots fill their cell
        const r = el.getBoundingClientRect(), cs = getComputedStyle(el);
        const right = r.right - (parseFloat(cs.paddingRight) || 0) - (parseFloat(cs.borderRightWidth) || 0); // where its content ends
        if (r.width && right > limit) out.push(`${el.tagName.toLowerCase()}.${el.className}`);
      }
      return out.slice(0, 3);
    });
    if (edge.length) problems.push(`${u}: past content edge at 1440px: ${edge.join(", ")}`);
  }
  await narrow.close();
  await wide.close();
  assert.deepEqual(problems, []);
});

// The hairline pattern from the home page, on every page at laptop width: frame lines at the content
// column's edges, and boxes with square corners. Controls keep their rounding (buttons, chips, the copy
// button and the pip/uv switch), as on the home page.
test("every page on a laptop: frame lines at the content edges, and no rounded boxes", async () => {
  const context = await ctx.browser.newContext({ viewport: { width: 1440, height: 900 } });
  const p = await context.newPage();
  const problems = [];
  for (const u of ALL) {
    await p.goto(ctx.base + u);
    // No side lines on home and the tool pages (the user, 7 and 8 Dec 2026), nor on the docs, the pages
    // with the docs' menu, Articles and the articles (the user, 9 Dec 2026).
    const bare = ["/", "/scan/", "/diff/", "/lineage/"].includes(u) || u.startsWith("/blog/") || await p.evaluate(() => !!document.querySelector("main .docs") || document.body.classList.contains("no-frame")); // pages that drop the frame lines on purpose (Samples, Feedback, Design partners; the user, 9 Dec 2026)
    if (bare) {
      if (await p.evaluate(() => getComputedStyle(document.querySelector("main"), "::before").content !== "none")) problems.push(`${u}: side lines`);
      continue;
    }
    const r = await p.evaluate(() => {
      const main = document.querySelector("main"), wrap = document.querySelector(".top .wrap").getBoundingClientRect();
      const f = getComputedStyle(main, "::before"), mb = main.getBoundingClientRect();
      const header = document.querySelector(".top").getBoundingClientRect().bottom, foot = document.querySelector(".foot").getBoundingClientRect().top;
      const reach = Math.abs(mb.top - header) <= 1 && Math.abs(mb.bottom - foot) <= 1;
      const frame = reach && f.content !== "none" && f.borderLeftWidth === "1px" && f.borderRightWidth === "1px" &&
        Math.abs(mb.left + parseFloat(f.left) - wrap.left) <= 1 && Math.abs(mb.right - parseFloat(f.right) - wrap.right) <= 1;
      const rounded = [];
      for (const el of main.querySelectorAll("*")) {
        if (el.closest("button, .btn, .chip, .tag, .copy, .switch, input, select, textarea, .la, svg, .pins, kbd")) continue;
        const cs = getComputedStyle(el);
        if (parseFloat(cs.borderTopLeftRadius) === 0 || cs.display === "inline") continue;
        const boxed = ["Top", "Right", "Bottom", "Left"].every((sd) => parseFloat(cs[`border${sd}Width`]) > 0) || cs.backgroundColor !== "rgba(0, 0, 0, 0)" || el.matches(".shot");
        if (boxed && el.getBoundingClientRect().width > 120) rounded.push(`${el.tagName.toLowerCase()}.${[...el.classList].join(".")}`);
      }
      return { frame, rounded: [...new Set(rounded)].slice(0, 4) };
    });
    if (!r.frame) problems.push(`${u}: no frame lines from the header to the footer`);
    if (r.rounded.length) problems.push(`${u}: rounded ${r.rounded.join(", ")}`);
  }
  await context.close();
  assert.deepEqual(problems, []);
});

test("inner pages on a laptop: grids and lists are hairline cells from frame to frame, with no gaps", async () => {
  const context = await ctx.browser.newContext({ viewport: { width: 1440, height: 900 } });
  const p = await context.newPage();
  const GRIDS = { "/features/": ".fgrid", "/problems/": ".qs.cards", 
    "/changelog/": ".changelog" }; // Articles, Samples, sample views, Feedback and Design partners are cards (live-cards.test.mjs)
  const problems = [];
  for (const [u, sel] of Object.entries(GRIDS)) {
    await p.goto(ctx.base + u);
    const r = await p.evaluate((sel) => {
      const el = document.querySelector(`main ${sel}`), wrap = document.querySelector(".top .wrap").getBoundingClientRect(), b = el.getBoundingClientRect(), cs = getComputedStyle(el);
      const menu = document.querySelector(".docs-main"); // on a page with the docs' menu, from the line beside it
      const from = menu ? menu.getBoundingClientRect().left + parseFloat(getComputedStyle(menu, "::before").left) : wrap.left;
      return { left: Math.round(b.left - from), right: Math.round(wrap.right - b.right), gap: [cs.rowGap, cs.columnGap].filter((g) => g !== "normal" && g !== "0px") };
    }, sel);
    if (Math.abs(r.left) > 1 || Math.abs(r.right) > 1) problems.push(`${u} ${sel}: ${r.left}px / ${r.right}px from the frame`);
    if (r.gap.length) problems.push(`${u} ${sel}: gap ${r.gap.join(" ")}`);
  }
  await context.close();
  assert.deepEqual(problems, []);
});

// Every card on the site tints when the pointer is over it, except home's question, security and setup
// cards, and the boxes of Articles, Samples, sample views, Feedback, Design partners and Support: those keep their background
// and turn teal at the edge, with dots (live-cards.test.mjs).
const CARDS = [ // the Lineage tour's names draw a teal line instead (lineage.test.mjs)
  ["/problems/", ".qs.cards > li"], ["/features/", ".fcard"],
  ...(ALL.includes("/docs/") ? [["/docs/", ".docs-cards > li"]] : [])];
for (const scheme of ["dark"]) {
  test(`every card tints on hover on a laptop`, async () => {
    const context = await ctx.browser.newContext({ viewport: { width: 1440, height: 900 }, colorScheme: scheme, reducedMotion: "reduce" });
    const p = await context.newPage();
    const problems = [];
    for (const [u, sel] of CARDS) {
      await p.goto(ctx.base + u);
      const card = p.locator(`main ${sel}`).first();
      await card.scrollIntoViewIfNeeded();
      const bg = () => card.evaluate((el) => getComputedStyle(el).backgroundColor);
      await p.mouse.move(0, 0);
      const before = await bg();
      const box = await card.boundingBox();
      await p.mouse.move(box.x + box.width - 12, box.y + box.height - 12);
      await p.waitForTimeout(250);
      if ((await bg()) === before) problems.push(`${u} ${sel}`);
    }
    await context.close();
    assert.deepEqual(problems, [], "these cards do not change on hover");
  });
}

test("hub grids on a laptop: every cell's text and screenshot have the same space on the left and right", async () => {
  const context = await ctx.browser.newContext({ viewport: { width: 1440, height: 900 } });
  const p = await context.newPage();
  const problems = [];
  for (const [u, cell, parts] of [["/features/", ".fcard", ".shot img, .fcard-txt h2"], ["/problems/", ".qs.cards > li", ".txt h2"]]) {
    await p.goto(ctx.base + u);
    const r = await p.evaluate(([cell, parts]) => [...document.querySelectorAll(`main ${cell}`)].flatMap((c, i) => {
      const b = c.getBoundingClientRect();
      return [...c.querySelectorAll(parts)].map((el) => {
        const e = el.getBoundingClientRect(), range = document.createRange();
        range.selectNodeContents(el.closest(".fcard-txt, .txt") ?? el);
        const box = el.matches("img") ? e : (() => { const t = el.parentElement, ts = getComputedStyle(t), tb = t.getBoundingClientRect(); return { left: tb.left + parseFloat(ts.paddingLeft), right: tb.right - parseFloat(ts.paddingRight) }; })();
        return { i, what: el.tagName.toLowerCase(), left: Math.round(box.left - b.left), right: Math.round(b.right - box.right) };
      });
    }), [cell, parts]);
    for (const x of r) if (Math.abs(x.left - x.right) > 2) problems.push(`${u} cell ${x.i} ${x.what}: ${x.left}px left, ${x.right}px right`);
  }
  await context.close();
  assert.deepEqual(problems, []);
});

// Articles (the user, 9 Dec 2026): the latest article, each card and each row is one link.
test("articles: clicking anywhere in the latest article or a card opens its page; on a laptop the cards are two to a row and on a phone one", async () => {
  for (const [w, h] of [[1440, 900], [390, 844]]) {
    const context = await ctx.browser.newContext({ viewport: { width: w, height: h } });
    const p = await context.newPage();
    for (const sel of [".post-feature > a", ".post-cards > li > a"]) {
      await p.goto(ctx.base + "/blog/");
      const a = p.locator(`main ${sel}`).first(), href = await a.getAttribute("href");
      await a.scrollIntoViewIfNeeded();
      const box = await a.boundingBox();
      await p.mouse.click(box.x + box.width - 20, box.y + box.height - 12);
      await p.waitForURL(`**${href}`);
    }
    await p.goto(ctx.base + "/blog/");
    const r = await p.evaluate(() => ({
      feature: getComputedStyle(document.querySelector(".post-feature > a")).gridTemplateColumns.split(" ").length,
      cards: getComputedStyle(document.querySelector(".post-cards")).gridTemplateColumns.split(" ").length,
      sharp: [...document.querySelectorAll(".post-feature h2, .post-cards h2")].every((h) => getComputedStyle(h).filter === "none"),
    }));
    assert.deepEqual(r, { feature: w > 900 ? 2 : 1, cards: w > 900 ? 2 : 1, sharp: true }, `at ${w}px`);
    await context.close();
  }
});

// The site and the report TrailsBI writes share one dark palette: the site's surfaces and text use the
// report's own values, read from a generated sample page.
test("dark mode: the site uses the report's background, panel, line and text colours", async () => {
  const context = await ctx.browser.newContext({ viewport: { width: 1440, height: 900 }, colorScheme: "dark" });
  const p = await context.newPage();
  await p.goto(ctx.base + "/samples/live/cma.html");
  const report = await p.evaluate(() => { const cs = getComputedStyle(document.documentElement); return Object.fromEntries(["--ground", "--paper", "--card-line", "--ink", "--muted", "--brand-ink"].map((k) => [k, cs.getPropertyValue(k).trim().toLowerCase()])); });
  await p.goto(ctx.base + "/");
  const site = await p.evaluate(() => { const cs = getComputedStyle(document.documentElement); return Object.fromEntries(["--paper", "--paper-2", "--line", "--ink", "--muted", "--teal"].map((k) => [k, cs.getPropertyValue(k).trim().toLowerCase()])); });
  await context.close();
  assert.deepEqual(
    { page: site["--paper"], panel: site["--paper-2"], line: site["--line"], ink: site["--ink"], muted: site["--muted"], teal: site["--teal"] },
    { page: report["--ground"], panel: report["--paper"], line: report["--card-line"], ink: report["--ink"], muted: report["--muted"], teal: report["--brand-ink"] });
});

// Phones and tablets: card grids are cells divided by hairlines that run edge to edge, like laptops.
for (const w of [390, 820]) {
  test(`card grids at ${w}px are edge-to-edge hairline cells`, async () => {
    const context = await ctx.browser.newContext({ viewport: { width: w, height: 900 } });
    const p = await context.newPage();
    const problems = [];
    for (const [u, grid] of [["/problems/", ".qs.cards"], ["/features/", ".fgrid"]]) {
      await p.goto(ctx.base + u);
      const r = await p.evaluate((grid) => {
        const g = document.querySelector(`main ${grid}`), gb = g.getBoundingClientRect(), cs = getComputedStyle(g), vw = document.documentElement.clientWidth;
        const cells = [...g.children].map((c) => { const s = getComputedStyle(c); return { radius: parseFloat(s.borderTopLeftRadius), border: s.borderTopWidth }; });
        const short = Math.round(gb.right - Math.max(...[...g.children].map((c) => c.getBoundingClientRect().right)));
        return { short, left: Math.round(gb.left), right: Math.round(vw - gb.right), gap: cs.rowGap, rounded: cells.filter((c) => c.radius > 0).length, bordered: cells.filter((c) => c.border !== "0px").length };
      }, grid);
      if (r.left !== 0 || r.right !== 0) problems.push(`${u} ${grid}: ${r.left}px / ${r.right}px from the screen edges`);
      if (r.short > 1) problems.push(`${u} ${grid}: the cells end ${r.short}px before the grid`);
      if (r.gap !== "1px") problems.push(`${u} ${grid}: gap ${r.gap}`);
      if (r.rounded || r.bordered) problems.push(`${u} ${grid}: ${r.rounded} rounded, ${r.bordered} bordered cells`);
    }
    await context.close();
    assert.deepEqual(problems, []);
  });
}

// Phones and tablets use the same square, hairline look as laptops: no rounded boxes on any page.
test("every page on a phone: no rounded boxes", async () => {
  const context = await ctx.browser.newContext({ viewport: { width: 390, height: 844 } });
  const p = await context.newPage();
  const problems = [];
  for (const u of ALL) {
    await p.goto(ctx.base + u);
    const rounded = await p.evaluate(() => {
      const out = [];
      for (const el of document.querySelector("main").querySelectorAll("*")) {
        if (el.closest("button, .btn, .chip, .tag, .copy, .switch, .pm, input, select, textarea, svg, .pins, .play, kbd, summary")) continue;
        const cs = getComputedStyle(el);
        if (parseFloat(cs.borderTopLeftRadius) === 0 || cs.display === "inline" || cs.display === "none") continue;
        const boxed = ["Top", "Right", "Bottom", "Left"].every((sd) => parseFloat(cs[`border${sd}Width`]) > 0) || cs.backgroundColor !== "rgba(0, 0, 0, 0)" || el.matches(".shot, img");
        if (boxed && el.getBoundingClientRect().width > 120) out.push(`${el.tagName.toLowerCase()}.${[...el.classList].join(".")}`);
      }
      return [...new Set(out)].slice(0, 6);
    });
    if (rounded.length) problems.push(`${u}: ${rounded.join(", ")}`);
  }
  await context.close();
  assert.deepEqual(problems, []);
});

for (const scheme of ["dark"]) {
  test(`every page passes axe`, async () => {
    const context = await ctx.browser.newContext({ colorScheme: scheme });
    const p = await context.newPage();
    const problems = [];
    for (const u of ALL) {
      await p.goto(ctx.base + u);
      // A live panel's lines fade in for a moment while it plays; check its finished state.
      await p.waitForFunction(() => !document.querySelector(".live-panel.play"), null, { timeout: 15000 }).catch(() => {});
      const r = await new AxeBuilder({ page: p }).withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa"]).analyze();
      for (const v of r.violations) problems.push(`${u}: ${v.id} (${v.nodes.length}) ${v.nodes[0]?.target}`);
    }
    await context.close();
    assert.deepEqual(problems, []);
  });
}

test("no page requests anything from another origin; images are sized; pages stay under budget", async () => {
  const problems = [];
  for (const u of ALL) {
    // A new context for each page is a first visit with an empty cache. Every body is counted
    // before the total is checked.
    const context = await ctx.browser.newContext();
    const p = await context.newPage();
    const bodies = [];
    p.on("request", (req) => {
      if (!req.url().startsWith(ctx.base) && !req.url().startsWith("data:")) problems.push(`external request: ${req.url()}`);
    });
    p.on("response", (res) => {
      if (["document", "stylesheet", "script"].includes(res.request().resourceType())) {
        bodies.push(res.body().then((b) => b.length, () => 0));
      }
    });
    await p.goto(ctx.base + u, { waitUntil: "networkidle" });
    const bytes = (await Promise.all(bodies)).reduce((a, b) => a + b, 0);
    // 200 KB uncompressed (the user, 9 Dec 2026): the shared stylesheet and live.js put the largest pages at about 185.
    if (bytes > 200 * 1024) problems.push(`${u}: ${Math.round(bytes / 1024)} KB of HTML, CSS and JS`);
    const bad = await p.evaluate(() => [...document.querySelectorAll("img")]
      .filter((i) => !i.getAttribute("width") || !i.getAttribute("height") || !i.hasAttribute("alt")).map((i) => i.src));
    for (const b of bad) problems.push(`${u}: image without width, height or alt: ${b}`);
    await context.close();
  }
  assert.deepEqual(problems, []);
});

test("the page's scrollbar is a 12px bar without a background or arrows, in a light or dark system", async () => {
  const browser = await chromium.launch({ ignoreDefaultArgs: ["--hide-scrollbars"] }); // Playwright hides them
  try {
    for (const colorScheme of ["light", "dark"]) {
      const page = await browser.newPage({ viewport: { width: 1280, height: 700 }, colorScheme });
      await page.goto(ctx.base + "/");
      const r = await page.evaluate(() => {
        const bar = (part) => getComputedStyle(document.documentElement, "::-webkit-scrollbar" + part);
        return { width: innerWidth - document.documentElement.clientWidth, track: bar("-track").backgroundColor, buttons: bar("-button").display, thumb: bar("-thumb").backgroundColor };
      });
      assert.equal(r.width, 12, `${colorScheme}: the bar is ${r.width}px wide`);
      assert.deepEqual([r.track, r.buttons], ["rgba(0, 0, 0, 0)", "none"], colorScheme);
      assert.notEqual(r.thumb, "rgba(0, 0, 0, 0)", `${colorScheme}: the bar can't be seen`);
      await page.close();
    }
  } finally {
    await browser.close();
  }
});

// No plus marks on any page (the user, 4 Dec 2026): no element or pseudo-element paints the plus drawing.
test("no page on a laptop draws a plus mark", async () => {
  const context = await ctx.browser.newContext({ viewport: { width: 1440, height: 900 } });
  const p = await context.newPage();
  const problems = [];
  for (const u of ALL) {
    await p.goto(ctx.base + u);
    const found = await p.evaluate(() => {
      const out = [];
      for (const el of document.querySelectorAll("body, body *")) {
        for (const which of [null, "::before", "::after"]) {
          if (getComputedStyle(el, which).backgroundImage.includes("M5.5 0v11M0 5.5h11")) out.push(`${el.tagName.toLowerCase()}.${[...el.classList].join(".")}${which ?? ""}`);
        }
      }
      return [...new Set(out)].slice(0, 3);
    });
    if (found.length) problems.push(`${u}: ${found.join(", ")}`);
  }
  await context.close();
  assert.deepEqual(problems, []);
});
