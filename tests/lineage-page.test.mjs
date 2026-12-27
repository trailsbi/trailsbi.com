// /lineage/: the demo and the views tour, which moved here from home
// (spec: 2026-12-02-live-site-design.md, 4 and 5).
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { page } from "./helpers.mjs";

const site = JSON.parse(readFileSync(new URL("../src/_data/site.json", import.meta.url), "utf8"));
const lineage = () => page("/lineage/");

// 2.0: the demo stays on /lineage/, after the feature rows and before the views; the views tour is now the
// boards' view cards, each linking its page (tests/component-pages.test.mjs).
test("only /lineage/ has the demo", () => {
  for (const u of ["/scan/", "/diff/", "/"]) assert.equal(page(u).querySelector(".demo"), null, u);
  assert.ok(lineage().querySelector("section.demo"));
});

test("demo screenshot shows Units YoY Change and plays the demo", () => {
  const fig = lineage().querySelector("section.demo .fig");
  const link = fig.querySelector(".shot a");
  assert.equal(link.getAttribute("href"), site.demo);
  assert.ok(link.querySelector(".play"), "no play button on the image");
  assert.match(link.getAttribute("aria-label") ?? "", /demo/i);
  assert.match(fig.querySelector("img").getAttribute("alt"), /Units YoY Change selected/);
  assert.ok(fig.querySelector("figcaption").text.includes("The selected measure, Units YoY Change."));
});

test("demo section: its own band, a 16:9 Lineage image that plays the video in place", () => {
  const sec = lineage().querySelector("section.demo");
  assert.ok(sec, "no demo section");
  const img = sec.querySelector(".fig img");
  assert.equal(img.getAttribute("src"), "/img/demo-lineage.jpg");
  assert.equal(img.getAttribute("width") / img.getAttribute("height"), 16 / 9);
  const link = sec.querySelector(".play-link");
  assert.equal(link.getAttribute("data-video"), site.demoId);
  assert.equal(link.getAttribute("href"), site.demo, "works without JavaScript: links to YouTube");
  assert.equal(sec.querySelector("h2").text.trim(), "See it in Action");
  assert.equal(sec.querySelector("figcaption .credit"), null, "figure caption line still shown");
});

test("the page policy allows frames only from YouTube's privacy-enhanced player", () => {
  const csp = lineage().querySelector('meta[http-equiv="Content-Security-Policy"]').getAttribute("content");
  assert.match(csp, /frame-src 'self' https:\/\/www\.youtube-nocookie\.com(;|$)/);
});
