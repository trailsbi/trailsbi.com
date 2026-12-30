// The docs in a real browser: search, the menu on phones, and the columns. The latest release may have
// no docs yet, and then the site has none either.
import { test } from "node:test";
import assert from "node:assert/strict";
import { chromium } from "playwright";
import { ctx, open } from "./setup.mjs";
import { exists } from "../helpers.mjs";

const skip = !exists("/docs/");
const HOME = "/docs/";
const PAGE = "/docs/diff/";

test("docs search finds a page by its title and opens it with the keyboard", { skip }, async () => {
  const { page, context, errors } = await open(HOME);
  await page.keyboard.press("/");
  assert.equal(await page.evaluate(() => document.activeElement.id), "docs-search");
  await page.keyboard.type("compare ver");
  const first = page.locator("#docs-results a").first();
  await first.waitFor();
  assert.equal(await first.getAttribute("href"), PAGE);
  await page.keyboard.press("ArrowDown");
  assert.equal(await page.evaluate(() => document.activeElement.getAttribute("href")), PAGE);
  await page.keyboard.press("ArrowUp");
  assert.equal(await page.evaluate(() => document.activeElement.id), "docs-search");
  await page.keyboard.press("Enter");
  await page.waitForURL("**" + PAGE);
  assert.deepEqual(errors, []);
  await context.close();
});

test("docs search finds headings and text, says when there is nothing, and Escape closes it", { skip }, async () => {
  const { page, context } = await open(HOME);
  const box = page.locator("#docs-search");
  await box.fill("what counts as a change");
  await page.locator('#docs-results a[href="/docs/diff/#what-counts-as-a-change"]').waitFor();
  await box.fill("xyzzy");
  await page.locator("#docs-results", { hasText: "Nothing found" }).waitFor();
  await page.keyboard.press("Escape");
  assert.ok(!(await page.locator("#docs-results").isVisible()));
  assert.equal(await box.inputValue(), "");
  await context.close();
});

test("docs search: a section isn't found by its page's title alone", { skip }, async () => {
  const { page, context } = await open(HOME);
  await page.locator("#docs-search").fill("compare versions");
  await page.locator(`#docs-results a[href="${PAGE}"]`).waitFor();
  assert.equal(await page.locator('#docs-results a[href="/docs/diff/#what-breaks"]').count(), 0);
  await context.close();
});

test("docs search: what somebody types is text, never markup", { skip }, async () => {
  const { page, context, errors } = await open(HOME);
  await page.locator("#docs-search").fill('<img src=x onerror="window.hit=1">');
  await page.locator("#docs-results", { hasText: "Nothing found" }).waitFor();
  assert.equal(await page.evaluate(() => window.hit), undefined);
  assert.deepEqual(errors, []);
  await context.close();
});

test("docs search: a slash typed in the box stays a slash", { skip }, async () => {
  const { page, context } = await open(HOME);
  await page.locator("#docs-search").focus();
  await page.keyboard.type("a/b");
  assert.equal(await page.locator("#docs-search").inputValue(), "a/b");
  await context.close();
});

test("docs on a laptop: menu, text and On this page in three columns, all inside the frame", { skip }, async () => {
  const { page, context } = await open(PAGE, { viewport: { width: 1440, height: 900 } });
  const b = async (s) => page.locator(s).boundingBox();
  const [nav, main, toc] = [await b(".docs-nav"), await b(".docs-main"), await b(".docs-toc")];
  assert.ok(nav.x + nav.width < main.x && main.x + main.width < toc.x);
  assert.ok(main.width >= 560, `text column ${main.width}px`);
  assert.ok(!(await page.locator(".docs-menu > summary").isVisible()));
  await page.mouse.wheel(0, 1500);
  await page.waitForTimeout(200);
  assert.ok((await b(".docs-nav")).y >= 0, "the menu scrolls away");
  await context.close();
});

test("docs on a laptop: the menu is open even when it was closed on a narrow window", { skip }, async () => {
  const { page, context } = await open(PAGE, { viewport: { width: 700, height: 900 } });
  assert.ok(!(await page.locator(".docs-nav").isVisible()));
  await page.setViewportSize({ width: 1280, height: 900 });
  await page.locator(".docs-nav").waitFor({ state: "visible" });
  await context.close();
});

for (const w of [320, 390, 820]) {
  test(`docs at ${w}px: the menu is closed, opens with a click, and leads to a page`, { skip }, async () => {
    const { page, context } = await open(HOME, { viewport: { width: w, height: 800 } });
    assert.ok(!(await page.locator(".docs-nav").isVisible()));
    assert.ok((await page.locator("#docs-search").boundingBox()).y < 220, "the search is far down");
    await page.locator(".docs-menu > summary").click();
    await page.locator(`.docs-nav a[href="${PAGE}"]`).click();
    await page.waitForURL("**" + PAGE);
    assert.ok(!(await page.locator(".docs-toc").isVisible()));
    await context.close();
  });
  test(`docs at ${w}px: results fit the screen`, { skip }, async () => {
    for (const u of [HOME, PAGE]) {
      const { page, context } = await open(u, { viewport: { width: w, height: 800 } });
      if (u === PAGE) await page.locator(".docs-menu > summary").click();
      await page.locator("#docs-search").fill("saved run");
      await page.locator("#docs-results a").first().waitFor();
      assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), u);
      await context.close();
    }
  });
}

test("docs without JavaScript: the menu is there, and no search box that does nothing", { skip }, async () => {
  for (const [w, u] of [[390, PAGE], [1280, PAGE], [390, HOME], [1280, HOME]]) {
    const { page, context } = await open(u, { javaScriptEnabled: false, viewport: { width: w, height: 800 } });
    assert.ok(await page.locator(".docs-nav").isVisible(), `${w}px`);
    assert.ok(!(await page.locator("#docs-search").isVisible()), `${w}px`);
    await context.close();
  }
});

test("docs in print: no menu, search or On this page", { skip }, async () => {
  const { page, context } = await open(PAGE);
  await page.emulateMedia({ media: "print" });
  for (const s of [".docs-menu", ".docs-toc", "header.top"]) assert.ok(!(await page.locator(s).first().isVisible()), s);
  assert.ok(await page.locator("h1").isVisible());
  await context.close();
});

for (const [w, cols] of [[1440, 2], [1100, 2], [820, 2], [390, 1], [320, 1]]) {
  test(`docs home at ${w}px: the search, two big cards, eight small ones and a list, nothing cut off`, { skip }, async () => {
    const { page, context } = await open(HOME, { viewport: { width: w, height: 900 } });
    const r = await page.evaluate(() => {
      const box = (el) => el.getBoundingClientRect(), all = (s) => [...document.querySelectorAll(s)];
      const big = all(".docs-big > li"), small = all(".docs-small > li");
      const space = small.map((c) => { const s = c.querySelector(".docs-art svg"), m = box(s.querySelector(".da-main")), b = box(s.querySelector(".da-back")); return [m.left - box(c).left, box(c.querySelector("h3")).left - b.right]; });
      const cols = (list) => new Set(list.map((c) => Math.round(box(c).left))).size;
      const size = (list) => new Set(list.map((c) => `${Math.round(box(c.querySelector("svg")).width)}x${Math.round(box(c.querySelector("svg")).height)}`)).size;
      const cs = getComputedStyle(small[0].querySelector(".docs-art"));
      return {
        n: [big.length, small.length, all(".docs-list > li").length],
        cols: [cols(big), cols(small)],
        near: space.filter(([l, r]) => l < 20 || r < 20 || Math.abs(l - r) > 2).map((x) => x.map(Math.round)),
        // the guides are grouped by component (Lineage, Diff, Scan): within a group the cards are one height
        heights: Math.max(...all(".docs-small").map((g) => new Set([...g.children].map((c) => Math.round(box(c).height))).size)),
        sizes: [size(big), size(small)],
        left: small.filter((c) => box(c.querySelector("svg")).right <= box(c.querySelector("h3")).left).length,
        cut: [...big, ...small].filter((c) => { const s = box(c.querySelector("svg")); return [".da-main", ".da-back"].some((q) => { const b = box(c.querySelector(q)); return b.left < s.left - 1 || b.right > s.right + 1; }); }).length,
        over: all(".docs-cards > li").filter((c) => c.scrollWidth > c.clientWidth).length,
        plain: [cs.backgroundColor, cs.borderRightWidth],
        search: [Math.round(box(document.getElementById("docs-search")).height), Math.round(box(document.getElementById("docs-search")).width), Math.round(box(document.querySelector(".docs-main")).width), box(document.getElementById("docs-search")).bottom < box(big[0]).top],
      };
    });
    assert.deepEqual(r.n, [2, 8, 7]); // Scan 1, Lineage's six views (the user, 9 Dec 2026), Diff 1; list +2: Python, MCP for Agents (1.9.3); +1: Rules
    assert.deepEqual(r.cols, [cols, cols]);
    assert.deepEqual(r.near, [], "a small card's drawing has the same space on both sides, 20px or more");
    assert.equal(r.heights, 1, "the small cards differ in height");
    assert.deepEqual([r.sizes, r.left, r.cut, r.over], [[1, 1], 8, 0, 0]);
    assert.deepEqual(r.plain, ["rgba(0, 0, 0, 0)", "0px"], "a small card's drawing has no panel and no line");
    assert.ok(r.search[0] >= 48 && r.search[1] >= Math.min(r.search[2], 480) - 1 && r.search[3], `search ${r.search}`);
    await context.close();
  });
}

test("docs home: the menu's and the footer's headings are those of every docs page", { skip }, async () => {
  const sizes = [];
  for (const u of [HOME, PAGE]) {
    const { page, context } = await open(u);
    sizes.push(await page.evaluate(() => [".docs-nav h2", ".foot h2"].map((s) => { const c = getComputedStyle(document.querySelectorAll(s)[1]); return [c.fontSize, c.marginTop, c.marginBottom]; })));
    await context.close();
  }
  assert.deepEqual(sizes[0], sizes[1]);
});

test("docs home: the drawings are one set: same height, same place, same distance to the shape behind", { skip }, async () => {
  const { page, context } = await open(HOME, { viewport: { width: 1440, height: 900 } });
  const all = await page.evaluate(() => [...document.querySelectorAll(".docs-cards svg")].map((svg) => {
    const m = svg.getScreenCTM(); // of the drawing, which a small card shows the middle of
    const b = (s) => { const r = svg.querySelector(s).getBoundingClientRect(); return { x: (r.x - m.e) / m.a, y: (r.y - m.f) / m.d, w: r.width / m.a, h: r.height / m.d }; };
    const main = b(".da-main"), back = b(".da-back");
    const n = (v) => Math.round(v * 2) / 2;
    return { dx: n(back.x - main.x), dy: n(back.y - main.y), y: n(main.y), h: n(main.h), center: n((main.x + back.x + back.w) / 2) };
  }));
  for (const one of all) assert.deepEqual(one, all[0]);
  assert.ok(Math.abs(all[0].center - 180) <= 1, `centered at ${all[0].center}`);
  await context.close();
});

test("the menu stays when you follow any of its links, and while you scroll", { skip }, async () => {
  const { page, context } = await open(HOME, { viewport: { width: 1280, height: 800 } });
  const links = await page.locator(".docs-nav a").evaluateAll((as) => as.map((a) => a.getAttribute("href")));
  for (const href of links) {
    await page.goto(ctx.base + href);
    assert.equal(await page.locator(".docs-nav a[aria-current=page]").getAttribute("href"), href);
    for (const y of [0, 600, 100000]) {
      await page.evaluate((top) => scrollTo(0, top), y);
      await page.waitForTimeout(60);
      // On a short page the menu reaches the end of its column and goes up with it, which is right.
      const r = await page.evaluate(() => { const m = document.querySelector(".docs-menu"); const box = m.getBoundingClientRect(); return { nav: box.top, end: m.parentElement.getBoundingClientRect().bottom - box.bottom }; });
      assert.ok(r.nav >= -1 || Math.abs(r.end) <= 1, `${href} at ${y}: the menu is at ${r.nav}`);
    }
  }
  await context.close();
});

for (const w of [1024, 1280, 1440]) {
  test(`pages with the menu at ${w}px: nothing runs under the menu or past the frame`, { skip }, async () => {
    const { page, context } = await open(HOME, { viewport: { width: w, height: 800 } });
    for (const href of await page.locator(".docs-nav a").evaluateAll((as) => as.map((a) => a.getAttribute("href")))) {
      await page.goto(ctx.base + href);
      const out = await page.evaluate(() => {
        const main = document.querySelector(".docs-main");
        const line = main.getBoundingClientRect().left + parseFloat(getComputedStyle(main, "::before").left);
        const probe = document.createElement("div"); probe.className = "wrap"; document.querySelector("main").append(probe); const wrap = probe.getBoundingClientRect().right; probe.remove(); // the site's content column
        return [...document.querySelectorAll(".docs-main *")].filter((el) => !el.closest(".cmd code, pre, .table-wrap")).filter((el) => {
          const r = el.getBoundingClientRect();
          return r.width && (r.left < line - 0.5 || r.right > wrap + 0.5);
        }).map((el) => `${el.tagName}.${el.className}`).slice(0, 3);
      });
      assert.deepEqual(out, [], href);
    }
    await context.close();
  });
}

test("docs home: clicking anywhere on a card opens its page", { skip }, async () => {
  const { page, context } = await open(HOME);
  const card = page.locator(`.docs-cards > li:has(a[href="${PAGE}"])`);
  await card.scrollIntoViewIfNeeded();
  const box = await card.boundingBox();
  await page.mouse.click(box.x + 30, box.y + 30);
  await page.waitForURL("**" + PAGE);
  await context.close();
});

for (const w of [861, 900, 1024]) {
  test(`header at ${w}px: with Docs in it, everything fits on one row`, { skip }, async () => {
    const { page, context } = await open(HOME, { viewport: { width: w, height: 800 } });
    const r = await page.evaluate(() => {
      const wrap = document.querySelector(".top .tb-topnav").getBoundingClientRect();
      const kids = [...document.querySelectorAll(".top .brand, .top .tb-topnav__links a, .top .right > *")].filter((k) => k.getBoundingClientRect().width).map((k) => k.getBoundingClientRect());
      return { right: Math.max(...kids.map((k) => k.right)), edge: wrap.right, lines: Math.max(...kids.map((k) => k.height)) };
    });
    assert.ok(r.right <= r.edge + 0.5, `runs to ${r.right} of ${r.edge}`);
    assert.ok(r.lines <= 44, `a label wraps: ${r.lines}px`);
    await context.close();
  });
}

test("docs: the menu's scrollbar is a thin bar without a background or arrows, and takes no room from the text", { skip }, async () => {
  const browser = await chromium.launch({ ignoreDefaultArgs: ["--hide-scrollbars"] }); // Playwright hides them
  const r = {};
  for (const height of [1600, 480]) { // 2.0: the menu has more pages, so a tall screen is 1600px
    const page = await browser.newPage({ viewport: { width: 1280, height } });
    await page.goto(ctx.base + PAGE);
    r[height] = await page.evaluate(() => {
      const nav = document.querySelector(".docs-nav"), bar = (part) => getComputedStyle(nav, "::-webkit-scrollbar" + part);
      return {
        scrolls: nav.scrollHeight > nav.clientHeight, bar: nav.offsetWidth - nav.clientWidth,
        track: bar("-track").backgroundColor, buttons: bar("-button").display, text: nav.querySelector("a").getBoundingClientRect().width,
        lines: Math.max(...[...nav.querySelectorAll("a")].map((a) => Math.round(a.getBoundingClientRect().height))),
      };
    });
  }
  await browser.close();
  assert.deepEqual([r[1600].scrolls, r[480].scrolls], [false, true]);
  assert.ok(r[480].bar > 0 && r[480].bar <= 6, `the bar is ${r[480].bar}px wide`);
  assert.deepEqual([r[480].track, r[480].buttons], ["rgba(0, 0, 0, 0)", "none"]);
  assert.ok(r[480].lines <= r[1600].lines, "a label wraps because of the bar");
});
