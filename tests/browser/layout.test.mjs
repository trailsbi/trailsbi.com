import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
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

// Copy (the user, 3 Dec 2026; 2.0 boards): a tick shows in the button in place of its icon, at the same size,
// and a screen reader hears "Copied", then the button's own label again. In home's dark install box the tick
// is the box's own text colour; in a light command box it is teal.
const allowClipboard = () => {
  Object.defineProperty(navigator, "clipboard", { value: { writeText: (t) => { window.__copied = t; return Promise.resolve(); } } });
};
for (const [u, sel, tone] of [["/", ".h-install [data-copy]", "--tb-brand-text"], ["/support/", ".cmd [data-copy]", "--teal"]]) {
  test(`Copy on ${u} shows a tick in place of its icon, at the same size, then goes back`, async () => {
    const { page, context } = await open(u, { viewport: { width: 1440, height: 900 } }, allowClipboard);
    const btn = page.locator(sel).first();
    await btn.scrollIntoViewIfNeeded();
    const look = () => btn.evaluate((b, tone) => {
      const probe = document.createElement("i"); probe.style.setProperty("color", `var(${tone})`); b.parentElement.append(probe);
      const want = getComputedStyle(probe).color; probe.remove();
      const tick = getComputedStyle(b, "::after"), box = b.getBoundingClientRect();
      return { label: b.getAttribute("aria-label"), w: Math.round(box.width), h: Math.round(box.height),
        icon: getComputedStyle(b).color, tick: tick.content, tickColor: tick.borderBottomColor, tickW: tick.borderBottomWidth, want };
    }, tone);
    const before = await look();
    assert.match(before.label, /^Copy/);
    await btn.click();
    await page.waitForTimeout(150);
    const after = await look();
    assert.equal(await page.evaluate(() => window.__copied), (await page.textContent("#" + (await btn.getAttribute("data-copy")))).trim());
    assert.equal(after.label, "Copied", "a screen reader is not told it copied");
    assert.equal(after.icon, "rgba(0, 0, 0, 0)", "the icon still shows next to the tick");
    assert.ok(after.tick !== "none" && after.tick !== "normal", "no tick drawn");
    assert.equal(after.tickColor, after.want, `the tick is not ${tone}`);
    assert.notEqual(after.tickW, "0px");
    assert.deepEqual([after.w, after.h], [before.w, before.h], "the button changed size");
    await page.mouse.move(2, 2);
    await page.waitForTimeout(1700);
    const back = await look();
    assert.equal(back.label, before.label, "the button's own label did not come back");
    assert.equal(back.icon, before.icon, "the icon did not come back");
    assert.ok(back.tick === "none" || back.tick === "normal", "the tick stays");
    await context.close();
  });
}

// 2.0 (the user's boards, 26 Dec 2026): light by default. Without JavaScript the site follows the system,
// light in a light system and dark in a dark one, with the design system's surface colours.
for (const [scheme, bg] of [["light", "rgb(255, 255, 255)"], ["dark", "rgb(23, 24, 27)"]]) {
  test(`without JavaScript the site is ${scheme} in a ${scheme} system`, async () => {
    for (const u of ["/", "/support/"]) {
      const { page, context } = await open(u, { colorScheme: scheme, javaScriptEnabled: false });
      assert.equal(await page.evaluate(() => getComputedStyle(document.body).backgroundColor), bg, u); // --tb-surface
      await context.close();
    }
  });
}

// The footer's Appearance switch: System, Light or Dark; the choice holds on the next page.
test("the footer's Appearance switch picks Dark, then Light, and the next page keeps it", async () => {
  const { page, context } = await open("/", { colorScheme: "light", viewport: { width: 1440, height: 900 } });
  const bg = () => page.evaluate(() => getComputedStyle(document.body).backgroundColor);
  await page.locator('[data-theme-switch] [data-theme-choice="dark"]').click();
  assert.equal(await bg(), "rgb(23, 24, 27)");
  await page.goto(page.url().replace(/\/$/, "/support/"));
  assert.equal(await bg(), "rgb(23, 24, 27)", "the next page went back to light");
  await page.locator('[data-theme-switch] [data-theme-choice="light"]').click();
  assert.equal(await bg(), "rgb(255, 255, 255)");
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
  test(`home hero at ${w}px: the offline note sits under the install row, centred, smaller than the lede`, async () => {
    const { page, context } = await open("/", { viewport: { width: w, height: 900 } });
    const r = await page.evaluate(() => {
      const c = document.querySelector(".h-hero .h-actions").getBoundingClientRect(), f = document.querySelector(".h-hero .h-small"), b = f.getBoundingClientRect();
      const range = document.createRange(); range.selectNodeContents(f); const t = range.getBoundingClientRect();
      const hero = document.querySelector(".h-hero").getBoundingClientRect();
      const mid = (k) => k.left + k.width / 2, size = (el) => parseFloat(getComputedStyle(el).fontSize);
      return { gap: b.top - c.bottom, dx: Math.abs(mid(t) - mid(hero)), align: getComputedStyle(f).textAlign,
        smaller: size(f) < size(document.querySelector(".h-hero .h-lead")) };
    });
    assert.ok(r.gap >= 8 && r.gap <= 40, `the note is ${r.gap}px under the install row`);
    assert.ok(r.dx < 2, `the note is ${r.dx}px off centre`);
    assert.equal(r.align, "center");
    assert.ok(r.smaller, "the note is not smaller than the lede");
    await context.close();
  });
}

test("home steps intro fits on one line at 1440px", async () => {
  const { page, context } = await open("/", { viewport: { width: 1440, height: 900 } });
  const lines = await page.evaluate(() => {
    const p = [...document.querySelectorAll(".h-sec")].find((s) => s.querySelector(".h-steps")).querySelector(".h-sub");
    return Math.round(p.getBoundingClientRect().height / parseFloat(getComputedStyle(p).lineHeight));
  });
  assert.equal(lines, 1);
  await context.close();
});

// The security section (the site boards, design decision, 2 Jan 2027): the trust page is a card in the grid, two
// cells wide, after the six facts; the heading stands alone on its row.
test("home security: the trust page card sits in the grid, two cells wide, after the six facts", async () => {
  const { page, context } = await open("/", { viewport: { width: 1440, height: 900 } });
  const r = await page.evaluate(() => {
    const box = document.querySelector(".h-facts"), cells = [...box.children], card = box.querySelector("a.h-trust-card");
    const one = cells[0].getBoundingClientRect(), c = card.getBoundingClientRect();
    return { last: cells[cells.length - 1] === card, href: card.getAttribute("href"), wide: Math.round(c.width / one.width), text: card.textContent.replace(/\s+/g, " ").trim() };
  });
  assert.ok(r.last, "the card is not the last cell");
  assert.equal(r.href, "/trust/");
  assert.equal(r.wide, 2);
  assert.match(r.text, /^Read our trust page What TrailsBI reads, and what it never touches\./);
  await context.close();
});

// Install and run (design decision, 2 Jan 2027): Agent prompt and Manual installation tabs, the prompt picked as
// the page opens. The prompt shows its first lines until "Read the whole prompt" opens it, and Copy prompt copies it.
for (const w of [1440, 390]) test(`home install at ${w}px: the agent prompt first, opened in full on request, the steps behind Manual installation`, async () => {
  const { page, context } = await open("/", { viewport: { width: w, height: 900 } });
  const shown = () => page.evaluate(() => [...document.querySelectorAll(".h-install-run [data-pane]")].filter((p) => getComputedStyle(p).display !== "none").map((p) => p.getAttribute("data-pane")));
  assert.deepEqual(await shown(), ["agent"]);
  const h = () => page.locator(".h-prompt-text").first().evaluate((e) => e.getBoundingClientRect().height);
  const short = await h();
  assert.equal(await page.locator(".h-copy-prompt").first().getAttribute("data-copy"), await page.locator(".h-prompt-text").first().getAttribute("id"));
  await page.locator(".h-prompt-more").first().click();
  assert.ok(await h() > short * 3, `the prompt opens from ${short}px to ${await h()}px`);
  assert.match(await page.locator(".h-prompt-text").first().textContent(), /trailsbi\.com\/samples\/competitive-marketing-analysis\.zip[\s\S]*<path to my \.pbip file>/);
  await page.locator('.h-itabs [data-show="manual"]').click();
  assert.deepEqual(await shown(), ["manual"]);
  assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), "the page scrolls sideways");
  await context.close();
});

// Problems is laid out like the Samples page (the user, 10 Dec 2026).
for (const [w, side] of [[1440, true], [390, false]]) {
  test(`problems page at ${w}px: each question's text ${side ? "beside" : "above"} its screenshot, and the screenshot opens its page`, async () => {
    const { page, context } = await open("/problems/", { viewport: { width: w, height: 900 } });
    const boxes = await page.evaluate(() => [...document.querySelectorAll("main .problem-feature")].map((b) => {
      const t = b.querySelector(".post-text").getBoundingClientRect(), s = b.querySelector(".post-shot img").getBoundingClientRect();
      return { beside: s.left >= t.right - 1, below: s.top >= t.bottom - 1 };
    }));
    assert.equal(boxes.length, 6);
    for (const b of boxes) assert.ok(side ? b.beside : b.below, JSON.stringify(b));
    const shot = page.locator("main .problem-feature:nth-of-type(2) .post-shot img");
    await shot.scrollIntoViewIfNeeded();
    const box = await shot.boundingBox();
    await page.mouse.click(box.x + box.width / 2, box.y + box.height / 2);
    await page.waitForURL("**/power-bi-impact-analysis-rename-delete/");
    await context.close();
  });
}

// The three questions (2.0 boards): one card per tool, each with a live part of the tool at real size (30 Dec), its logo and name,
// the question, the command and a link to its page. Three in a row on a laptop, one under another on a phone.
for (const [w, row] of [[1440, true], [390, false]]) {
  test(`home's three questions at ${w}px: a card each for Scan, Lineage and Diff, ${row ? "in one row" : "one under another"}`, async () => {
    const { page, context } = await open("/", { viewport: { width: w, height: 900 } });
    const r = await page.evaluate(() => [...document.querySelectorAll(".h-cards > .h-card")].map((c) => {
      const b = c.getBoundingClientRect();
      return { top: Math.round(b.top), left: Math.round(b.left), h: Math.round(b.height), q: c.querySelector("h3").textContent.trim(),
        tool: c.querySelector(".h-tool-name").textContent.trim(), href: c.querySelector("a").getAttribute("href"),
        img: !!c.querySelector(".h-inset.h-live > *") && !c.querySelector(".h-inset img"), cmd: c.querySelector(".h-cmd code").textContent.trim() };
    }));
    assert.deepEqual(r.map((c) => c.tool), ["Scan", "Lineage", "Diff"]);
    assert.deepEqual(r.map((c) => c.href), ["/scan/", "/lineage/", "/diff/"]);
    for (const c of r) {
      assert.ok(c.q.endsWith("?"), `${c.tool}: the heading is not a question`);
      assert.ok(c.img, `${c.tool}: no live part (or a picture in its place)`);
      assert.ok(c.cmd.startsWith(`trailsbi ${c.tool.toLowerCase()} `), `${c.tool}: the command is ${c.cmd}`);
    }
    if (row) {
      assert.ok(r.every((c) => c.top === r[0].top && c.h === r[0].h), `cards at ${r.map((c) => c.top)}, ${r.map((c) => c.h)}px tall`);
    } else {
      assert.ok(r.every((c) => c.left === r[0].left), `cards start at ${r.map((c) => c.left)}`);
      assert.ok(r[1].top > r[0].top && r[2].top > r[1].top, "the cards are not one under another");
    }
    await context.close();
  });
}

test("home's question cards: each card's link opens its tool's page", async () => {
  for (const t of ["scan", "lineage", "diff"]) {
    const { page, context } = await open("/", { viewport: { width: 1440, height: 900 } });
    const link = page.locator(`.h-card a[href="/${t}/"]`);
    await link.scrollIntoViewIfNeeded();
    await link.click();
    await page.waitForURL(`**/${t}/`);
    await context.close();
  }
});

// The commands on the cards keep to one line and can be read whole: they scroll inside their box when the card
// is narrow, never past it, in the default and a wide monospace font.
for (const [w, h] of [[1440, 900], [1024, 640], [390, 844]]) {
  test(`home's question cards at ${w}x${h}: each command stays inside its card on one line`, async () => {
    for (const init of [null, WIDE_MONO]) {
      const { page, context } = await open("/", { viewport: { width: w, height: h } }, init);
      const bad = await page.evaluate(() => [...document.querySelectorAll(".h-card")].map((c) => {
        const cmd = c.querySelector(".h-cmd"), b = cmd.getBoundingClientRect(), card = c.getBoundingClientRect();
        const lines = Math.round(cmd.querySelector("code").getBoundingClientRect().height / parseFloat(getComputedStyle(cmd).lineHeight || 16));
        return (b.right > card.right + 0.5 || b.left < card.left - 0.5 || cmd.clientHeight > 60) ? `${cmd.textContent.trim()}: ${Math.round(b.left)}-${Math.round(b.right)} in ${Math.round(card.left)}-${Math.round(card.right)}, ${cmd.clientHeight}px tall` : null;
      }).filter(Boolean));
      assert.deepEqual(bad, [], init ? "Courier New" : "default font");
      await context.close();
    }
  });
}

// 2.0 (the boards): home and the tool pages scroll freely, with no snapping, on a laptop and a phone; the
// hero starts under the floating header, which stays 12px from the top.
for (const u of ["/", "/scan/", "/lineage/", "/diff/"]) {
  test(`${u} scrolls freely on a laptop and a phone, without snapping`, async () => {
    for (const [w, h] of [[1440, 900], [390, 844]]) {
      const { page, context } = await open(u, { viewport: { width: w, height: h } });
      const r = await page.evaluate(() => ({ snap: getComputedStyle(document.documentElement).scrollSnapType, kids: [...document.querySelectorAll("main > section")].map((s) => getComputedStyle(s).scrollSnapAlign).filter((a) => a !== "none") }));
      assert.doesNotMatch(r.snap, /mandatory|proximity/, `${u} at ${w}px`);
      assert.deepEqual(r.kids, [], `${u} at ${w}px: sections snap`);
      await context.close();
    }
  });
}

for (const [w, h] of [[1440, 900], [1280, 720], [390, 844]]) {
  test(`home at ${w}x${h}: every section heading has the same size, and each section's text sits the same distance under it`, async () => {
    const { page, context } = await open("/", { viewport: { width: w, height: h } });
    const r = await page.evaluate(() => ({
      sizes: [...document.querySelectorAll("main .h-h2")].map((h) => [h.textContent.trim().slice(0, 24), getComputedStyle(h).fontSize]),
      gaps: [...document.querySelectorAll("main .h-h2 + .h-sub")].map((p) => Math.round(p.getBoundingClientRect().top - p.previousElementSibling.getBoundingClientRect().bottom)),
    }));
    assert.ok(r.sizes.length >= 5, `${r.sizes.length} section headings`);
    for (const [t, size] of r.sizes) assert.equal(size, r.sizes[0][1], `"${t}" is ${size}, the first heading ${r.sizes[0][1]}`);
    assert.ok(r.gaps.every((g) => g === r.gaps[0]), `the text under the headings is ${r.gaps}px under them`);
    await context.close();
  });
}

test("home on a phone scrolls freely, without snapping", async () => {
  const { page, context } = await open("/", { viewport: { width: 390, height: 844 } });
  assert.doesNotMatch(await page.evaluate(() => getComputedStyle(document.documentElement).scrollSnapType), /mandatory/);
  await context.close();
});

test("home on a laptop: the page opens at the top, with the floating header 12px from the top, the hero under it, and the header still in view when scrolled", async () => {
  const { page, context } = await open("/", { viewport: { width: 1440, height: 900 } });
  const r = await page.evaluate(() => ({ y: scrollY, top: Math.round(document.querySelector(".top").getBoundingClientRect().top), header: document.querySelector(".top").getBoundingClientRect().bottom, title: document.querySelector(".h-title").getBoundingClientRect().top }));
  assert.equal(r.y, 0);
  assert.equal(r.top, 12, `the header is ${r.top}px from the top`);
  assert.ok(r.title > r.header + 40, "the headline is under the header");
  await page.evaluate(() => { document.documentElement.style.scrollBehavior = "auto"; scrollTo(0, 2000); });
  await page.waitForTimeout(100);
  const scrolled = await page.evaluate(() => Math.round(document.querySelector(".top").getBoundingClientRect().top));
  assert.equal(scrolled, 12, `scrolled, the header is ${scrolled}px from the top`);
  await context.close();
});

// The product window under the hero (2.0 boards): a Scan, Lineage, Diff switch above it shows one tool's
// picture at a time, Lineage first. Without JavaScript the switch stays hidden and Lineage shows.
test("home's product window: Lineage first, and the switch shows one tool's picture at a time", async () => {
  const { page, context } = await open("/", { viewport: { width: 1440, height: 900 } });
  const state = () => page.evaluate(() => ({
    pressed: [...document.querySelectorAll(".h-switch [data-show]")].filter((b) => b.getAttribute("aria-pressed") === "true").map((b) => b.dataset.show),
    shown: [...document.querySelectorAll(".h-stage .h-pane")].filter((p) => getComputedStyle(p).display !== "none").map((p) => p.dataset.pane),
    img: [...document.querySelectorAll(".h-stage .h-pane")].filter((p) => getComputedStyle(p).display !== "none").map((p) => [...p.querySelectorAll("img")].some((i) => i.getBoundingClientRect().height > 200 && i.complete && i.naturalWidth > 0)),
    hidden: document.querySelector(".h-switch").hidden,
  }));
  const loaded = (t) => page.waitForFunction((t) => [...document.querySelectorAll(`.h-stage .h-pane[data-pane="${t}"] img`)].some((i) => i.complete && i.naturalWidth > 0 && i.getBoundingClientRect().height > 200), t);
  await loaded("lineage");
  assert.deepEqual(await state(), { pressed: ["lineage"], shown: ["lineage"], img: [true], hidden: false });
  for (const t of ["scan", "diff", "lineage"]) {
    await page.click(`.h-switch [data-show="${t}"]`);
    await loaded(t);
    assert.deepEqual(await state(), { pressed: [t], shown: [t], img: [true], hidden: false }, t);
  }
  await context.close();
});

test("home's product window without JavaScript: no switch, and Lineage's picture shows", async () => {
  const { page, context } = await open("/", { viewport: { width: 1440, height: 900 }, javaScriptEnabled: false });
  const r = await page.evaluate(() => ({
    switch: getComputedStyle(document.querySelector(".h-switch")).display,
    shown: [...document.querySelectorAll(".h-stage .h-pane")].filter((p) => getComputedStyle(p).display !== "none").map((p) => p.dataset.pane),
  }));
  assert.deepEqual(r, { switch: "none", shown: ["lineage"] });
  await context.close();
});

for (const w of [1440, 1200, 1024, 390, 320]) {
  test(`home hero at ${w}px: the install command shows in full on one line, in a wide monospace font too`, async () => {
    for (const init of [null, WIDE_MONO]) {
      const { page, context } = await open("/", { viewport: { width: w, height: 900 } }, init);
      const r = await page.evaluate(() => {
        const box = document.querySelector(".h-install"), c = box.querySelector("code"), b = box.getBoundingClientRect(), k = c.getBoundingClientRect(), copy = box.querySelector(".copy").getBoundingClientRect();
        return { text: c.textContent, inside: k.left >= b.left && k.right <= copy.left + 0.5, lines: k.height <= parseFloat(getComputedStyle(c).fontSize) * 1.6 ? 1 : 2, cut: c.scrollWidth > c.clientWidth + 1, onScreen: b.right <= innerWidth && b.left >= 0 };
      });
      assert.equal(r.text, "pip install trailsbi");
      assert.ok(r.inside && !r.cut && r.lines <= 1 && r.onScreen, `${init ? "Courier New" : "default font"}: ${JSON.stringify(r)}`);
      await context.close();
    }
  });
}

test("home hero: the lede and the headline's second sentence are dimmer than the headline", async () => {
  const { page, context } = await open("/", { viewport: { width: 1440, height: 900 } });
  const r = await page.evaluate(() => {
    const lum = (el) => { const [r, g, b] = getComputedStyle(el).color.match(/[\d.]+/g).map(Number); return 0.2126 * r + 0.7152 * g + 0.0722 * b; };
    const h1 = document.querySelector(".h-title");
    return { h1: lum(h1), second: lum(h1.querySelector("span")), lede: lum(document.querySelector(".h-lead")) };
  });
  // Light theme: dimmer is lighter.
  assert.ok(r.second > r.h1 + 20, `the second sentence is not dimmer: ${JSON.stringify(r)}`);
  assert.ok(r.lede > r.h1 + 20, `the lede is not dimmer: ${JSON.stringify(r)}`);
  await context.close();
});

// The lede (2.0 boards): at most 640px wide, two lines on a laptop.
test("home hero: the lede is at most 640px wide and two lines on a laptop", async () => {
  for (const [w, most] of [[1440, 2], [1280, 2]]) {
    const { page, context } = await open("/", { viewport: { width: w, height: 900 } });
    const r = await page.evaluate(() => { const p = document.querySelector(".h-lead"), b = p.getBoundingClientRect(); return { w: b.width, lines: Math.round(b.height / parseFloat(getComputedStyle(p).lineHeight)) }; });
    assert.ok(r.w <= 640.5, `${w}px: the lede is ${r.w}px wide`);
    assert.ok(r.lines <= most, `${w}px: the lede takes ${r.lines} lines`);
    await context.close();
  }
});

// The New pill above the headline leads to the MCP server's setup.
test("home hero: the New pill above the headline is one link, to the AI assistant setup", async () => {
  const { page, context } = await open("/", { viewport: { width: 1440, height: 900 } });
  const r = await page.evaluate(() => { const a = document.querySelector(".h-hero .h-new"), b = a.getBoundingClientRect(), h = document.querySelector(".h-title").getBoundingClientRect(); return { href: a.getAttribute("href"), above: b.bottom <= h.top, badge: a.querySelector(".tb-badge")?.textContent.trim(), radius: parseFloat(getComputedStyle(a).borderTopLeftRadius) >= b.height / 2 - 1 }; });
  assert.ok(r.href === "/docs/agents/" || r.href.startsWith("https://github.com/"), r.href);
  assert.deepEqual([r.above, r.badge, r.radius], [true, "New", true]);
  await context.close();
});

test("home hero on a laptop: the pill, headline, lede, install row and note are centred on the page", async () => {
  const { page, context } = await open("/", { viewport: { width: 1440, height: 900 } });
  const off = await page.evaluate(() => {
    const mid = innerWidth / 2 - (innerWidth - document.documentElement.clientWidth) / 2;
    return [".h-new", ".h-title", ".h-lead", ".h-actions", ".h-hero .h-small"].map((s) => {
      const el = document.querySelector(s), r = document.createRange(); r.selectNodeContents(el);
      const b = s === ".h-actions" ? (() => { const kids = [...el.children].map((k) => k.getBoundingClientRect()); return { left: Math.min(...kids.map((k) => k.left)), right: Math.max(...kids.map((k) => k.right)) }; })() : (s === ".h-new" ? el.getBoundingClientRect() : r.getBoundingClientRect());
      return [s, Math.round(Math.abs((b.left + b.right) / 2 - mid))];
    }).filter(([, d]) => d > 2);
  });
  assert.deepEqual(off, []);
  await context.close();
});

// Running in three steps (2.0 boards): three rounded boxes in one row on a laptop, one under another on a
// phone; home's third step switches between the three tools' commands.
for (const [w, row] of [[1440, true], [390, false]]) {
  test(`home steps at ${w}px: three numbered boxes ${row ? "in one row" : "one under another"}`, async () => {
    const { page, context } = await open("/", { viewport: { width: w, height: 900 } });
    await page.locator('.h-itabs [data-show="manual"]').click();
    const r = await page.evaluate(() => [...document.querySelectorAll(".h-steps > li")].map((li) => { const b = li.getBoundingClientRect(); return { n: li.querySelector(".h-n").textContent, top: Math.round(b.top), left: Math.round(b.left), radius: parseFloat(getComputedStyle(li).borderTopLeftRadius) }; }));
    assert.deepEqual(r.map((s) => s.n), ["01", "02", "03"]);
    assert.ok(r.every((s) => s.radius > 0), "a step has square corners");
    if (row) assert.ok(r.every((s) => s.top === r[0].top), `steps at ${r.map((s) => s.top)}`);
    else assert.ok(r.every((s) => s.left === r[0].left) && r[1].top > r[0].top, `steps at ${r.map((s) => [s.left, s.top])}`);
    await context.close();
  });
}

// Built to pass a security review (2.0 boards): six facts and the trust page card as hairline cells in one rounded
// box, four columns on a laptop and one on a phone (design decision, 2 Jan 2027).
for (const [w, cols] of [[1440, 4], [390, 1]]) {
  test(`home security facts at ${w}px: six facts and the trust card in ${cols} column${cols > 1 ? "s" : ""}, hairline cells in one rounded box`, async () => {
    const { page, context } = await open("/", { viewport: { width: w, height: 900 } });
    const r = await page.evaluate(() => {
      const box = document.querySelector(".h-facts"), cs = getComputedStyle(box), cells = [...box.children].map((c) => c.getBoundingClientRect());
      return { n: cells.length, cols: new Set(cells.map((c) => Math.round(c.left))).size, gap: cs.rowGap, radius: parseFloat(cs.borderTopLeftRadius), heads: [...box.querySelectorAll("h3")].map((h) => h.textContent) };
    });
    assert.equal(r.n, 7);
    assert.equal(r.cols, cols);
    assert.equal(r.gap, "1px");
    assert.ok(r.radius > 0, "the box has square corners");
    assert.ok(r.heads.includes("Runs offline") && r.heads.includes("Deterministic"), r.heads.join(", "));
    await context.close();
  });
}

// Steps 2 and 3 (the user, 31 Dec 2026; the design system's tb-cmdpick): a switch above one command box. Step 3's
// switch is Scan, Lineage and Diff, opening on Scan; the box shows only the picked command, on one line, and
// scrolls sideways in its box when it is long, with the copy button where it was. Step 2's pip or uv switch sits
// above its box the same way.
for (const w of [1440, 390]) test(`home steps at ${w}px: Scan, Lineage and Diff switch the one command in step 3`, async () => {
  const { page, context } = await open("/", { viewport: { width: w, height: 900 } });
  await page.locator('.h-itabs [data-show="manual"]').click();
  const step = page.locator(".h-steps > li:nth-child(3)");
  const read = () => step.evaluate((li) => {
    const seg = li.querySelector(".tb-cmdpick > .tb-segment"), box = li.querySelector(".tb-cmdbox"), code = box.querySelector("code"), copy = box.querySelector(".copy");
    const sb = seg.getBoundingClientRect(), bb = box.getBoundingClientRect(), cb = copy.getBoundingClientRect();
    return { labels: [...seg.querySelectorAll("button")].map((b) => b.textContent), on: seg.querySelector('[aria-pressed="true"]').textContent,
      cmd: code.textContent, lines: Math.round(code.getBoundingClientRect().height / parseFloat(getComputedStyle(code).lineHeight)),
      above: sb.bottom <= bb.top, copyIn: cb.right <= bb.right + 0.5 && cb.left >= bb.left, copyTarget: copy.getAttribute("data-copy") === code.id,
      boxes: li.querySelectorAll(".tb-cmdbox").length };
  });
  let r = await read();
  assert.deepEqual(r.labels, ["Scan", "Lineage", "Diff"]);
  assert.equal(r.on, "Scan");
  assert.equal(r.cmd, 'trailsbi scan "Sales.pbip"');
  assert.ok(r.above && r.boxes === 1 && r.copyTarget, JSON.stringify(r));
  for (const [tool, cmd] of [["Lineage", 'trailsbi lineage "Sales.pbip"'], ["Diff", 'trailsbi diff "Sales-old.pbip" "Sales.pbip"']]) {
    await step.getByRole("button", { name: tool, exact: true }).click();
    r = await read();
    assert.equal(r.on, tool);
    assert.equal(r.cmd, cmd);
    assert.equal(r.lines, 1, `${tool}: the command wraps`);
    assert.ok(r.copyIn, `${tool}: the copy button left its box`);
  }
  const pip = await page.locator(".h-steps > li:nth-child(2)").evaluate((li) => {
    const seg = li.querySelector(".tb-cmdpick > .tb-segment"), box = li.querySelector(".tb-cmdbox");
    return { labels: [...seg.querySelectorAll("button")].map((b) => b.textContent), above: seg.getBoundingClientRect().bottom <= box.getBoundingClientRect().top, cmd: box.querySelector("code").textContent };
  });
  assert.deepEqual(pip, { labels: ["pip", "uv"], above: true, cmd: "pip install trailsbi" });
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

// The headline is the boards' display size, 80px, down to 44px on a phone; the install row is on screen.
for (const [w, h, size] of [[1440, 900, 80], [1280, 800, 80], [390, 844, 44]]) {
  test(`home hero at ${w}x${h}: the headline is ${size}px and the install row is still on screen`, async () => {
    const { page, context } = await open("/", { viewport: { width: w, height: h } });
    const r = await page.evaluate(() => ({ size: parseFloat(getComputedStyle(document.querySelector(".h-title")).fontSize), bottom: document.querySelector(".h-actions").getBoundingClientRect().bottom }));
    assert.equal(r.size, size);
    assert.ok(r.bottom <= h, `the install row ends at ${r.bottom}px on a ${h}px screen`);
    await context.close();
  });
}

for (const u of ["/blog/impact-analysis-which-visuals-break/", "/power-bi-where-used/", "/lineage/power-bi-visual/"]) { // the views' pages are in the docs now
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
      const btn = document.querySelector(".top .btn-install"), b = btn.getBoundingClientRect(), wrap = document.querySelector(".top .tb-topnav").getBoundingClientRect();
      const kids = [...document.querySelectorAll(".top .brand, .top .right > *")].filter((k) => getComputedStyle(k).display !== "none").map((k) => k.getBoundingClientRect());
      return { visible: getComputedStyle(btn).display !== "none" && b.width > 0, right: Math.max(...kids.map((k) => k.right)), wrapRight: wrap.right, tops: new Set(kids.map((k) => Math.round(k.top + k.height / 2))).size, scroll: document.documentElement.scrollWidth };
    });
    assert.ok(r.visible, "no Install button");
    assert.ok(r.right <= r.wrapRight + 0.5 && r.scroll <= w, `header runs to ${r.right}px on a ${w}px screen`);
    assert.equal(r.tops, 1, "the header wraps onto two rows");
    await context.close();
  });
}

// Sections (2.0 boards): 140px apart on a laptop and 80px on a phone; nothing in a section runs into the next.
for (const [w, gap] of [[1440, 140], [850, 140], [390, 80]]) {
  test(`home at ${w}px: sections are ${gap}px apart and don't overlap`, async () => {
    const { page, context } = await open("/", { viewport: { width: w, height: 900 } });
    const r = await page.evaluate(() => {
      const secs = [...document.querySelectorAll("main > .h-sec")];
      return { pads: secs.map((s) => getComputedStyle(s).paddingTop), overlap: secs.slice(1).map((s, i) => Math.round(s.getBoundingClientRect().top - secs[i].getBoundingClientRect().bottom)).filter((d) => d < 0) };
    });
    assert.ok(r.pads.length >= 6, `${r.pads.length} sections`);
    assert.deepEqual([...new Set(r.pads)], [`${gap}px`]);
    assert.deepEqual(r.overlap, []);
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

// The tool pages' hero (2.0 boards): a centred title with no label above it (1 Jan 2027), the lede and its command, then the
// product window with that tool's own report, under the floating header.
test("Scan, Lineage and Diff on a laptop and a phone: the hero starts under the header, then the tool's window", async () => {
  for (const u of ["/scan/", "/lineage/", "/diff/"]) for (const [w, h] of [[1440, 900], [390, 844]]) {
    const { page, context } = await open(u, { viewport: { width: w, height: h } });
    const r = await page.evaluate(() => {
      const header = document.querySelector(".top").getBoundingClientRect().bottom, eyebrow = document.querySelector(".p-hero h1").getBoundingClientRect(), win = document.querySelector(".h-stage .h-window").getBoundingClientRect(), hero = document.querySelector(".p-hero").getBoundingClientRect();
      return { gap: Math.round(eyebrow.top - header), after: Math.round(win.top - hero.bottom), name: document.querySelectorAll(".p-hero .tb-eyebrow").length };
    });
    assert.ok(r.gap >= 40, `${u} at ${w}px: the hero starts ${r.gap}px under the header`);
    assert.ok(r.after >= 0 && r.after <= 40, `${u} at ${w}px: the window is ${r.after}px under the hero`);
    assert.equal(r.name, 0, `${u}: the label is back`);
    await context.close();
  }
});

test("Scan, Lineage and Diff on a laptop: the title and command centred", async () => {
  for (const u of ["/scan/", "/lineage/", "/diff/"]) {
    const { page, context } = await open(u, { viewport: { width: 1440, height: 900 } });
    const r = await page.evaluate(() => {
      const mid = document.querySelector(".p-hero").getBoundingClientRect(), c = (mid.left + mid.right) / 2;
      const text = (el) => { const r = document.createRange(); r.selectNodeContents(el); return r.getBoundingClientRect(); };
      const off = (b) => Math.round(Math.abs((b.left + b.right) / 2 - c));
      const kids = [...document.querySelector(".p-actions").children].map((k) => k.getBoundingClientRect());
      return { title: off(text(document.querySelector(".p-title"))), cmd: off({ left: Math.min(...kids.map((k) => k.left)), right: Math.max(...kids.map((k) => k.right)) }), align: getComputedStyle(document.querySelector(".p-title")).textAlign };
    });
    assert.equal(r.align, "center", u);
    assert.ok(r.title <= 2 && r.cmd <= 2, `${u}: title ${r.title}px, the command and Read the docs ${r.cmd}px off centre`);
    await context.close();
  }
});

// Each tool page's window shows that tool's own report, as a picture in the page's theme (screens.json).
const screens = JSON.parse(readFileSync(new URL("../../src/_data/screens.json", import.meta.url), "utf8"));
const productPages = JSON.parse(readFileSync(new URL("../../src/_data/productPages.json", import.meta.url), "utf8"));
for (const scheme of ["light", "dark"]) {
  test(`Scan, Lineage and Diff in a ${scheme} system: the window shows the tool's own report picture, as wide as the content`, async () => {
    for (const u of ["/scan/", "/lineage/", "/diff/"]) {
      const { page, context } = await open(u, { viewport: { width: 1440, height: 900 }, colorScheme: scheme });
      await page.waitForFunction(() => [...document.querySelectorAll(".h-stage img")].some((i) => i.getBoundingClientRect().height > 0 && i.complete && i.naturalWidth > 0));
      const r = await page.evaluate(() => {
        const shown = [...document.querySelectorAll(".h-stage img")].filter((i) => i.getBoundingClientRect().height > 0);
        const win = document.querySelector(".h-stage .h-window").getBoundingClientRect(), stage = document.querySelector(".h-stage"), pad = parseFloat(getComputedStyle(stage).paddingLeft);
        return { n: shown.length, src: shown[0]?.getAttribute("src"), dark: shown[0]?.classList.contains("shot-dark"), w: Math.round(win.width), room: Math.round(Math.min(1200, stage.clientWidth - 2 * pad)) };
      });
      assert.equal(r.n, 1, `${u}: ${r.n} pictures show`);
      const want = screens[productPages[u.replaceAll("/", "")].window][scheme];
      assert.equal(r.src, want, `${u}: the picture is ${r.src}`);
      assert.ok(Math.abs(r.w - r.room) <= 1, `${u}: the window is ${r.w}px of ${r.room}`);
      await context.close();
    }
  });
}

// Reports from TrailsBI 1.8.0 and earlier link to /#visual, later ones to /lineage/#visual. The embed section
// is hidden for now (the user, 8 Dec 2026), so both open the visual's own page, at its setup.
test("old #visual links open the visual's page at its setup", async () => {
  for (const u of ["/#visual", "/lineage/#visual"]) {
    const { page, context } = await open(u, { viewport: { width: 1440, height: 900 } });
    await page.waitForURL("**/lineage/power-bi-visual/#get-the-visual", { timeout: 5000 });
    assert.ok(await page.evaluate(() => document.querySelector("#get-the-visual")), `${u}: no setup heading`);
    await context.close();
  }
});

// The user, 8 Dec 2026: on a tool's page the three steps sit in one row.
test("Scan, Lineage and Diff on a laptop: the three setup steps in one row, the third with the tool's command", async () => {
  for (const u of ["/scan/", "/diff/", "/lineage/"]) {
    const { page, context } = await open(u, { viewport: { width: 1440, height: 900 } });
    const r = await page.evaluate(() => ({ tops: [...document.querySelectorAll(".h-steps > li")].map((l) => Math.round(l.getBoundingClientRect().top)), run: document.querySelector(".h-steps > li:nth-child(3) code")?.textContent.replace(/\s+/g, " ").trim() }));
    assert.equal(r.tops.length, 3);
    assert.ok(r.tops.every((t) => t === r.tops[0]), `${u}: steps at ${r.tops}`);
    assert.ok(r.run?.startsWith(`trailsbi ${u.replaceAll("/", "")} `), `${u}: step 3 runs ${r.run}`);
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

// The user, 8 Dec 2026: a copy icon in place of the word "Copy", on every page; screen readers hear "Copy",
// or on home's hero "Copy install command".
test("every Copy button is an icon, a square, labelled Copy", async () => {
  for (const u of ["/", "/scan/", "/setup/", "/support/", "/docs/diff/"]) {
    const { page, context } = await open(u, { viewport: { width: 1440, height: 900 } });
    const r = await page.$$eval("button.copy", (bs) => bs.map((b) => { const box = b.getBoundingClientRect(); return { text: b.textContent.trim(), label: b.getAttribute("aria-label"), svg: !!b.querySelector("svg"), w: Math.round(box.width), h: Math.round(box.height) }; }));
    assert.ok(r.length > 0, `${u}: no Copy button`);
    for (const b of r) {
      assert.equal(b.text, "", `${u}: the button still has a word`);
      assert.ok(b.svg, `${u}: no icon`);
      assert.match(b.label, /^Copy( install command)?$/);
      if (b.w) assert.equal(b.w, b.h, `${u}: the button is ${b.w}x${b.h}`);
    }
    await context.close();
  }
});

// Also check (2.0 boards): the other two tools as boxes with their logo and name, in a row on a laptop, each
// one link to its page.
test("Scan, Lineage and Diff on a laptop: Also check shows the other two tools, side by side, each one link", async () => {
  for (const u of ["/scan/", "/lineage/", "/diff/"]) {
    const { page, context } = await open(u, { viewport: { width: 1440, height: 900 } });
    const r = await page.evaluate(() => [...document.querySelectorAll(".p-also > a.p-also-card")].map((a) => ({ href: a.getAttribute("href"), top: Math.round(a.getBoundingClientRect().top), logo: !!a.querySelector(".h-logo svg") })));
    const others = ["/scan/", "/lineage/", "/diff/"].filter((x) => x !== u);
    assert.deepEqual(r.map((a) => a.href), others, u);
    assert.ok(r.every((a) => a.top === r[0].top && a.logo), `${u}: ${JSON.stringify(r)}`);
    const card = page.locator(`.p-also > a[href="${others[0]}"]`);
    await card.scrollIntoViewIfNeeded();
    const box = await card.boundingBox();
    await page.mouse.click(box.x + box.width - 16, box.y + box.height - 12);
    await page.waitForURL(`**${others[0]}`);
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

// The 2.0 top bar (boards): the current page's link is in the emphasis colour, the others in the body colour,
// none underlined, not even on hover.
test("header: the current page's link stands out in the emphasis colour, no link is underlined, not even on hover", async () => {
  for (const u of ["/lineage/", "/docs/", "/blog/"]) {
    const { page, context } = await open(u, { viewport: { width: 1440, height: 900 } });
    const look = () => page.evaluate(() => [...document.querySelectorAll(".top .tb-topnav__links a, .top .gh")].map((a) => {
      const cs = getComputedStyle(a); return { href: a.getAttribute("href"), cur: a.getAttribute("aria-current") === "page", line: cs.textDecorationLine.includes("underline"), color: cs.color };
    }));
    const r = await look();
    const cur = r.filter((x) => x.cur), rest = r.filter((x) => !x.cur);
    assert.equal(cur.length, 1, `${u}: no single current link`);
    assert.ok(rest.every((x) => x.color !== cur[0].color), `${u}: another link looks current`);
    assert.ok(r.every((x) => !x.line), `${u}: a link is underlined`);
    const other = page.locator(`.top .tb-topnav__links a[href="${rest[0].href}"]`);
    await other.hover();
    await page.waitForTimeout(200);
    const hovered = (await look()).find((x) => x.href === rest[0].href);
    assert.equal(hovered.line, false, `${u}: hover underlines ${rest[0].href}`);
    await context.close();
  }
});

// The tool pages' titles (2.0 boards): the display face at 72px on a laptop, 44px on a phone, centred, at most
// three lines on a laptop.
for (const [w, size, most] of [[1440, 72, 3], [390, 44, 7]]) {
  test(`Scan, Lineage and Diff titles at ${w}px: ${size}px, centred, at most ${most} lines`, async () => {
    for (const u of ["/scan/", "/lineage/", "/diff/"]) {
      const { page, context } = await open(u, { viewport: { width: w, height: 900 } });
      const r = await page.evaluate(() => { const h = document.querySelector(".p-title"), cs = getComputedStyle(h), b = h.getBoundingClientRect(); return { size: parseFloat(cs.fontSize), lines: Math.round(b.height / parseFloat(cs.lineHeight)), align: cs.textAlign, face: cs.fontFamily }; });
      assert.equal(r.size, size, u);
      assert.ok(r.lines <= most, `${u}: ${r.lines} lines`);
      assert.equal(r.align, "center", u);
      assert.match(r.face, /Plus Jakarta Sans/, u);
      await context.close();
    }
  });
}

// A comma or full stop never begins a line of a tool page's title (seen 9 Dec 2026: ", keys" began a line at 1440px).
for (const u of ["/scan/", "/lineage/", "/diff/"]) for (const w of [1440, 1280, 1024, 390]) test(`${u} title at ${w}px: no line starts with a comma`, async () => {
  const { page, context } = await open(u, { viewport: { width: w, height: 900 } });
  const bad = await page.evaluate(() => {
    const h1 = document.querySelector(".p-title"), out = [];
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

// Google renders a page in a viewport thousands of pixels tall. A section sized to the screen grew with it and its
// centred text sat far below the header, so Search Console's live test showed a blank page (the user, 20 Dec 2026).
for (const [w, h] of [[412, 8000], [1024, 9300]]) {
  test(`a search engine's ${w}x${h} viewport: each page opens on its title, and no section grows with the viewport`, async () => {
    for (const u of ["/", "/lineage/", "/diff/", "/scan/"]) {
      const { page, context } = await open(u, { viewport: { width: w, height: h } });
      const r = await page.evaluate(() => ({ h1: document.querySelector("h1").getBoundingClientRect().top,
        tall: [...document.querySelectorAll("main > section")].filter((s) => s.offsetHeight >= innerHeight - 65).map((s) => s.className) }));
      assert.ok(r.h1 < 700, `${u}: the title starts ${Math.round(r.h1)}px down`);
      assert.deepEqual(r.tall, [], `${u}: sections as tall as the viewport`);
      await context.close();
    }
  });
}
