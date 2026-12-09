// /lineage/: the demo and the features tour, which moved here from home
// (spec: 2026-12-02-live-site-design.md, 4 and 5).
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { page } from "./helpers.mjs";

const answer = JSON.parse(readFileSync(new URL("../src/_data/answer.json", import.meta.url), "utf8"));
const site = JSON.parse(readFileSync(new URL("../src/_data/site.json", import.meta.url), "utf8"));
const lineage = () => page("/lineage/");

// After More, before the footer, for now (the user, 8 Dec 2026).
// The demo, then the tour, after What it answers and before the security band (the user, 9 Dec 2026).
test("/lineage/: the demo and then the tour come after What it answers", () => {
  const ids = lineage().querySelectorAll("main > section").map((s) => s.getAttribute("aria-labelledby"));
  assert.deepEqual(ids.slice(ids.indexOf("answers-h"), ids.indexOf("answers-h") + 4), ["answers-h", "demo-h", "tour-h", "band-h"]);
  assert.equal(lineage().querySelector("#tour-h").text.trim(), "Analyze your reports");
});

// The user, 8 Dec 2026: Offline and private's text in the hero, small, under the command, on all three tool
// pages, ending "Visit our trust page". Scan reports typed rows, so it says imported data, not data.
test("every tool's hero says it runs offline, in small text under the command, with a link to the trust page", () => {
  for (const u of ["/scan/", "/lineage/", "/diff/"]) {
    const hero = page(u).querySelector("main > .hero");
    const note = hero.querySelector(".tool-text > p.hero-note");
    assert.ok(note, `${u}: no note in the hero`);
    assert.match(note.text, /runs on your machine\. It makes no network calls.*never its imported data\./, u);
    const a = note.querySelector("a");
    assert.equal(a?.getAttribute("href"), "/trust/", u);
    assert.equal(a.text.trim(), "Visit our trust page", u);
    const kids = hero.querySelector(".tool-text").childNodes.filter((n) => n.tagName);
    assert.ok(kids.indexOf(note) > kids.findIndex((n) => n.classList?.contains("install")), `${u}: the note is not under the command`);
  }
  assert.equal(lineage().querySelector("#private-h"), null, "the Offline and private section is still there");
  assert.equal(lineage().querySelector("#visual"), null, "the embed section still shows");
  assert.equal(lineage().querySelector("#inside-h"), null, "What's in it is still there"); // the user, 9 Dec 2026
});

test("only /lineage/ has the demo and tour", () => {
  for (const u of ["/scan/", "/diff/", "/"]) assert.equal(page(u).querySelector(".demo, .tour"), null, u);
});

// The hero's Lineage panel shows the map of the measure the answer data names (tools/live-screens.mjs picks it).
test("the lineage panel's picture is of the real measure", () => {
  const tool = readFileSync(new URL("../tools/live-screens.mjs", import.meta.url), "utf8");
  assert.ok(tool.includes(`getByText("${answer.measure.label}", { exact: true })`), `live-screens.mjs does not pick ${answer.measure.label}`);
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

test("the tour's title is for screen readers only, and its names are where it starts", () => {
  const h = lineage().querySelector("#tour-h");
  assert.ok(h.classList.contains("vh"), "the title still shows");
  assert.equal(lineage().querySelector("section.tour .tour-marks"), null, "the scroll steps are still there");
});

test("features tour: the five report views in order, each with its text and a screenshot", () => {
  const tour = lineage().querySelector("section.tour");
  const items = tour.querySelectorAll(".tour-list > li");
  assert.deepEqual(items.map((li) => li.querySelector("h3").text.trim()), ["Lineage", "Model", "Reports", "Health", "AI Readiness"]);
  const VIEWS = ["lineage", "model", "reports", "health", "ai"];
  items.forEach((li, k) => {
    assert.ok(li.querySelector("p").text.trim().length > 40, "no description");
    const imgs = li.querySelectorAll("img");
    assert.deepEqual(imgs.map((i) => i.getAttribute("src")), [`/img/tour/${VIEWS[k]}-dark.jpg`], "one screenshot, in the site's dark theme");
    for (const img of imgs) {
      assert.match(img.getAttribute("alt"), new RegExp(li.querySelector("h3").text.trim()));
      assert.equal(img.getAttribute("loading"), "lazy");
    }
  });
  const view = tour.querySelectorAll(".tour-view img");
  assert.deepEqual(view.map((i) => i.getAttribute("src")), items.flatMap((li) => li.querySelectorAll("img").map((i) => i.getAttribute("src"))), "the big view shows the same screenshots");
  assert.equal(items[0].classList.contains("on"), true, "the first view starts highlighted");
  assert.ok(tour.querySelector(".tour-view > .tour-pic.on"), "the first screenshot starts shown");
});

test("features tour links each view to its page", () => {
  const links = lineage().querySelectorAll("section.tour .tour-list > li").map((li) => li.querySelector("h3 a")?.getAttribute("href") ?? null);
  assert.deepEqual(links, ["/features/lineage/", "/features/model/", "/features/reports/", "/features/health/", "/features/ai-readiness/"]);
});

test("the page policy allows frames only from YouTube's privacy-enhanced player", () => {
  const csp = lineage().querySelector('meta[http-equiv="Content-Security-Policy"]').getAttribute("content");
  assert.match(csp, /frame-src 'self' https:\/\/www\.youtube-nocookie\.com(;|$)/);
});
