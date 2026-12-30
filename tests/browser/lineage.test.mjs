// /lineage/: the demo and, in 2.0, a card per view in place of 1.9's views tour; and home's feature rows.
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

// One page, every view (2.0 boards, in place of 1.9's views tour): a card per view with a picture of it, its
// name and a line on it, each one link to the view's page. Four in a row on a laptop, two on a tablet, one on
// a phone; the pictures follow the page's theme.
for (const [w, cols] of [[1440, 4], [1024, 2], [390, 1]]) {
  test(`/lineage/ views at ${w}px: a card per view, ${cols} to a row, each with its picture`, async () => {
    const { page, context } = await open("/lineage/", { viewport: { width: w, height: 900 } });
    const r = await page.evaluate(() => [...document.querySelectorAll(".p-views > a.p-view")].map((a) => {
      const b = a.getBoundingClientRect(), img = [...a.querySelectorAll("img")].find((i) => getComputedStyle(i).display !== "none");
      return { href: a.getAttribute("href"), name: a.querySelector("h3").textContent.trim(), top: Math.round(b.top), left: Math.round(b.left), img: !!img && img.getBoundingClientRect().height > 40 };
    }));
    assert.deepEqual(r.map((v) => v.href), ["/lineage/workspace/", "/lineage/model/", "/lineage/reports/", "/lineage/health/"]);
    assert.ok(r.every((v) => v.img), "a card has no picture");
    assert.equal(new Set(r.map((v) => v.left)).size, cols, `cards start at ${r.map((v) => v.left)}`);
    await context.close();
  });
}

test("/lineage/ views: clicking anywhere on a card opens its view's page", async () => {
  const { page, context } = await open("/lineage/", { viewport: { width: 1440, height: 900 } });
  const card = page.locator('.p-views > a[href="/lineage/model/"]');
  await card.scrollIntoViewIfNeeded();
  const box = await card.boundingBox();
  await page.mouse.click(box.x + box.width - 16, box.y + box.height - 12);
  await page.waitForURL("**/lineage/model/");
  await context.close();
});

for (const scheme of ["light", "dark"]) {
  test(`/lineage/ views in a ${scheme} system: each card shows its ${scheme} picture`, async () => {
    const { page, context } = await open("/lineage/", { viewport: { width: 1440, height: 900 }, colorScheme: scheme });
    const shown = await page.evaluate(() => [...document.querySelectorAll(".p-views img")].filter((i) => getComputedStyle(i).display !== "none").map((i) => i.classList.contains("shot-dark") ? "dark" : "light"));
    assert.equal(shown.length, 4);
    // A view with one picture for both themes shows it in both.
    assert.ok(shown.every((s) => s === scheme || s === "light"), shown.join(", "));
    assert.ok(scheme === "light" ? shown.every((s) => s === "light") : shown.includes("dark"), shown.join(", "));
    await context.close();
  });
}

// See it in Action (2.0): the demo picture fills the section's content width at 16:9, with rounded corners, and
// its three numbered notes under it.
for (const w of [1440, 1100]) {
  test(`/lineage/ demo at ${w}px: the video fills the content width at 16:9, rounded, with its three notes under it`, async () => {
    const { page, context } = await open("/lineage/", { viewport: { width: w, height: 900 } });
    const r = await page.evaluate(() => {
      const sec = document.querySelector("section.demo"), pad = parseFloat(getComputedStyle(sec).paddingLeft), shot = sec.querySelector(".shot"), b = shot.getBoundingClientRect();
      const ol = sec.querySelector("figcaption ol"), o = ol.getBoundingClientRect();
      return { w: Math.round(b.width), room: Math.round(sec.clientWidth - 2 * pad), ratio: b.width / b.height, radius: parseFloat(getComputedStyle(shot).borderTopLeftRadius), notes: ol.children.length, under: o.top >= b.bottom - 1 };
    });
    assert.ok(Math.abs(r.w - r.room) <= 2, `the video is ${r.w}px of ${r.room}`);
    assert.ok(Math.abs(r.ratio - 16 / 9) < 0.02, `the video is ${r.ratio.toFixed(2)}:1`);
    assert.ok(r.radius > 0, "the video has square corners");
    assert.equal(r.notes, 3);
    assert.ok(r.under, "the notes are not under the video");
    await context.close();
  });
}

// Home's feature rows (2.0 boards): the text on one side and the tool's output on the other, centred on each
// other, the sides swapping from row to row; on a phone the text comes first and the output under it.
for (const [w, side] of [[1440, true], [1024, true], [390, false]]) {
  test(`home feature rows at ${w}px: text and output ${side ? "side by side, swapping sides" : "one under the other, text first"}`, async () => {
    const { page, context } = await open("/", { viewport: { width: w, height: 900 } });
    const r = await page.evaluate(() => [...document.querySelectorAll("section.h-feature")].map((s) => {
      const t = s.querySelector(".h-feature-text").getBoundingClientRect(), o = s.querySelector(".h-feature-text ~ *, .h-feature-text + *") ?? [...s.children].find((k) => !k.matches(".h-feature-text"));
      const b = o.getBoundingClientRect();
      return { textLeft: t.left < b.left, mid: Math.round(Math.abs((t.top + t.bottom) / 2 - (b.top + b.bottom) / 2)), stacked: t.bottom <= b.top + 1 };
    }));
    assert.equal(r.length, 3);
    if (side) {
      assert.deepEqual(r.map((x) => x.textLeft), [true, false, true], "the sides don't swap");
      assert.ok(r.every((x) => x.mid <= 2), `text and output off centre by ${r.map((x) => x.mid)}px`);
    } else {
      assert.ok(r.every((x) => x.stacked), "the text is not above the output");
    }
    await context.close();
  });
}
