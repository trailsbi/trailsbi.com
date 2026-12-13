import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { page, pages, exists, draftsSite } from "./helpers.mjs";

const site = JSON.parse(readFileSync(new URL("../src/_data/site.json", import.meta.url), "utf8"));
const LIVE = ["/lineage/graph/", "/lineage/workspace/", "/lineage/model/", "/lineage/reports/", "/lineage/health/", "/lineage/ai-readiness/", "/lineage/power-bi-visual/"];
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
// them, the page marked in it, and "Docs / Lineage" above the title. They live at /lineage/<view>/ (the user, 10 Dec 2026).
const VIEWS = { "/lineage/graph/": "Lineage view", "/lineage/workspace/": "Workspace view", "/lineage/model/": "Model view",
  "/lineage/reports/": "Reports view", "/lineage/health/": "Health view", "/lineage/ai-readiness/": "AI Readiness view" };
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

// Features was retired with no redirects (the user, 10 Dec 2026): nothing of it is left.
test("there is no /features/ page, and no page links to one", () => {
  assert.ok(!exists("/features/"), "/features/ is still built");
  for (const url of pages()) {
    const bad = page(url).querySelectorAll("a").map((a) => a.getAttribute("href") ?? "").filter((h) => h.includes("/features/"));
    assert.deepEqual(bad, [], `${url} links to Features`);
  }
});

test("the visual's page is under Lineage, with Lineage in its crumbs", () => {
  const crumbs = page("/lineage/power-bi-visual/").querySelector(".article-main .crumbs");
  assert.equal(crumbs.querySelector("a").getAttribute("href"), "/lineage/");
  assert.match(crumbs.text.replace(/\s+/g, " ").trim(), /^Lineage \/ The TrailsBI visual$/);
});

test("workspace page explains --split", () => {
  assert.ok(page("/lineage/workspace/").text.includes("--split"));
});

test("visual page links to the Marketplace listing and the visual's releases", () => {
  const hrefs = page("/lineage/power-bi-visual/").querySelectorAll("a").map((a) => a.getAttribute("href"));
  assert.ok(hrefs.includes(site.marketplace));
  assert.ok(hrefs.includes(site.visualRepo + "/releases/latest"));
});

// The docs home's Lineage section shows the six views as cards, each with its own drawing (the user, 9 Dec
// 2026); the Lineage guides (Workspaces, Leave pages out, Show it in Power BI, Saved runs) are in the menu.
test("docs home: the Lineage section is the six views' cards, each with its own drawing", () => {
  const sec = page("/docs/").querySelectorAll(".docs-main section").find((s) => s.querySelector("h2")?.text.trim() === "Lineage");
  const cards = sec.querySelectorAll(".docs-cards > li").map((c) => [c.querySelector("h3 a").getAttribute("href"), c.querySelector("svg")?.getAttribute("class")]);
  assert.deepEqual(cards, ["lineage", "workspace", "model", "reports", "health", "ai-readiness"].map((v) => [`/lineage/${v === "lineage" ? "graph" : v}/`, `da da-view-${v}`]));
});
