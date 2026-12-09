import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { page, exists, draftsSite } from "./helpers.mjs";

const site = JSON.parse(readFileSync(new URL("../src/_data/site.json", import.meta.url), "utf8"));
const LIVE = ["/features/lineage/", "/features/workspace/", "/features/model/", "/features/reports/", "/features/health/", "/features/ai-readiness/", "/features/power-bi-visual/"];
const PROBLEMS = ["/power-bi-where-used/", "/find-unused-columns-measures-power-bi/", "/power-bi-impact-analysis-rename-delete/",
  "/power-bi-column-level-lineage/", "/inherited-power-bi-model/", "/document-power-bi-model/"];

for (const url of LIVE) {
  test(`${url} has a heading, a figure, problem links and a sample to open`, () => {
    const main = page(url).querySelector(".article-main");
    assert.ok(main.querySelector("h1"), "no h1");
    assert.ok(main.querySelector("figure img"), "no figure");
    const answers = main.querySelector("#answers-these-questions");
    assert.ok(answers, "no Answers these questions section");
    const links = main.querySelectorAll(".answers a").map((a) => a.getAttribute("href"));
    assert.ok(links.some((h) => PROBLEMS.includes(h)), "links to no live problem page");
    const sample = main.querySelector(".sample-link");
    assert.ok(sample, "no sample link");
    assert.match(sample.querySelector("a").getAttribute("href"), /^\/samples\/live\/[a-z]+\.html$/);
    assert.match(sample.text, /open the \w[\w ]* view/i);
  });
}

// The views' pages are in the docs, in its Lineage section (the user, 8 Dec 2026): the docs' menu beside
// them, the page marked in it, and "Docs / Lineage" above the title. Their addresses stay.
const VIEWS = { "/features/lineage/": "Lineage view", "/features/workspace/": "Workspace view", "/features/model/": "Model view",
  "/features/reports/": "Reports view", "/features/health/": "Health view", "/features/ai-readiness/": "AI Readiness view" };
for (const [url, title] of Object.entries(VIEWS)) {
  test(`${url} is in the docs' Lineage section, with the docs' menu beside it`, () => {
    const p = page(url), nav = p.querySelector(".docs-nav");
    assert.ok(nav, "no docs menu");
    const heads = nav.querySelectorAll("h2").map((h) => h.text.trim());
    const lineage = nav.querySelectorAll("ul")[heads.indexOf("Lineage")];
    const link = lineage?.querySelectorAll("a").find((a) => a.getAttribute("href") === url);
    assert.equal(link?.text.trim(), title, "not listed under Lineage");
    assert.equal(link.getAttribute("aria-current"), "page");
    const crumbs = p.querySelector(".article-main .crumbs");
    assert.equal(crumbs.querySelector("a").getAttribute("href"), "/docs/");
    assert.match(crumbs.text.replace(/\s+/g, " ").trim(), /^Docs \/ Lineage$/);
  });
}

test("workspace page explains --split", () => {
  assert.ok(page("/features/workspace/").text.includes("--split"));
});

test("visual page links to the Marketplace listing and the visual's releases", () => {
  const hrefs = page("/features/power-bi-visual/").querySelectorAll("a").map((a) => a.getAttribute("href"));
  assert.ok(hrefs.includes(site.marketplace));
  assert.ok(hrefs.includes(site.visualRepo + "/releases/latest"));
});

test("features hub is a grid of cards: a real screenshot, then the view's name and description", () => {
  const cards = page("/features/").querySelectorAll("main .fgrid > li.fcard");
  assert.deepEqual(cards.map((c) => c.querySelector("h2 a").getAttribute("href")), ["/features/workspace/", "/features/lineage/", ...LIVE.slice(2)], "Workspace first, then Lineage");
  const shapes = cards.map((c) => {
    assert.ok(c.querySelector(".fcard-txt p").text.trim().length > 40, "no description");
    assert.equal(c.querySelector("svg.la"), null, "line drawing instead of a screenshot");
    const img = c.querySelector(".shot img");
    assert.ok(img, `${c.querySelector("h2").text.trim()}: no screenshot`);
    for (const a of ["alt", "width", "height"]) assert.ok(img.getAttribute(a), `screenshot ${a}`);
    return img.getAttribute("src");
  });
  assert.equal(new Set(shapes).size, shapes.length, "two features share a screenshot");
  assert.equal(shapes[1], "/samples/img/cma-lineage.jpg", "the Lineage card does not show the compact one-screen view");
});

test("features hub links every live feature page, AI Readiness included", () => {
  const hrefs = page("/features/").querySelectorAll("main a").map((a) => a.getAttribute("href"));
  for (const u of LIVE) assert.ok(hrefs.includes(u), `hub misses ${u}`);
  assert.ok(page("/features/ai-readiness/").querySelector("h1"), "AI Readiness page is not live");
});

// The docs home's Lineage section shows the six views as cards, each with its own drawing (the user, 9 Dec
// 2026); the Lineage guides (Workspaces, Leave pages out, Show it in Power BI, Saved runs) are in the menu.
test("docs home: the Lineage section is the six views' cards, each with its own drawing", () => {
  const sec = page("/docs/").querySelectorAll(".docs-main section").find((s) => s.querySelector("h2")?.text.trim() === "Lineage");
  const cards = sec.querySelectorAll(".docs-cards > li").map((c) => [c.querySelector("h3 a").getAttribute("href"), c.querySelector("svg")?.getAttribute("class")]);
  assert.deepEqual(cards, ["lineage", "workspace", "model", "reports", "health", "ai-readiness"].map((v) => [`/features/${v}/`, `da da-view-${v}`]));
});
