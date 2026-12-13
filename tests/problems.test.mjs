import { test } from "node:test";
import assert from "node:assert/strict";
import { assertArticle, page, exists, draftsSite } from "./helpers.mjs";

const LIVE = {
  "/find-unused-columns-measures-power-bi/": ["Why it's hard to tell in Power BI", "How to find them with TrailsBI"],
  "/power-bi-impact-analysis-rename-delete/": ["Why renames break reports", "How to check before you change it"],
  "/power-bi-column-level-lineage/": ["What Power BI and Purview show", "How to get it with TrailsBI"],
  "/inherited-power-bi-model/": ["Where to start", "How TrailsBI helps"],
  "/document-power-bi-model/": ["Why it's still a chore", "How to document it with TrailsBI"],
};

for (const [url, sections] of Object.entries(LIVE)) {
  test(`${url} follows the article structure`, () => assertArticle(url, sections));
}

test("rename page names the exact error message", () => {
  assert.ok(page("/power-bi-impact-analysis-rename-delete/").text.includes("Something's wrong with one or more fields"));
});

test("column lineage page states Purview's limits", () => {
  const t = page("/power-bi-column-level-lineage/").text;
  assert.ok(t.includes("Azure SQL Database"));
  assert.ok(t.includes("12 November 2027"));
});

test("unused-columns page promises no speed-up and says 'not referenced'", () => {
  const main = page("/find-unused-columns-measures-power-bi/").querySelector(".article-main").clone();
  for (const q of main.querySelectorAll("blockquote")) q.remove();
  assert.match(main.text, /not referenced/);
  for (const w of [/faster/i, /speed up/i, /performance boost/i]) assert.ok(!w.test(main.text), `says ${w}`);
});

test("problems hub links every live problem page and not the draft", () => {
  const hrefs = page("/problems/").querySelectorAll(".article-main a, main a").map((a) => a.getAttribute("href"));
  for (const u of ["/power-bi-where-used/", ...Object.keys(LIVE)]) assert.ok(hrefs.includes(u), `hub misses ${u}`);
  assert.ok(!hrefs.includes("/power-bi-copilot-readiness-check/"));
  assert.ok(!exists("/power-bi-copilot-readiness-check/"));
});

// Laid out like the Samples page (the user, 10 Dec 2026): a box per question, the article's screenshot beside it.
test("problems hub shows each question as a Samples box: question, answer, a link and the article's screenshot", () => {
  const boxes = page("/problems/").querySelectorAll("main .card.post-feature.problem-feature");
  assert.deepEqual(boxes.map((c) => c.querySelector("h2 a").getAttribute("href")).sort(), ["/power-bi-where-used/", ...Object.keys(LIVE)].sort());
  for (const c of boxes) {
    const url = c.querySelector("h2 a").getAttribute("href");
    assert.ok(c.querySelector(".post-text .lede").text.trim().length > 40, `${url}: no answer`);
    assert.equal(c.querySelector(".sample-links a.read").getAttribute("href"), url);
    assert.match(c.querySelector(".sample-links a.read").text, /^Read the answer/);
    const shot = c.querySelector("a.post-shot");
    assert.equal(shot.getAttribute("href"), url);
    const img = shot.querySelector("img");
    for (const a of ["width", "height"]) assert.ok(img.getAttribute(a), `${url}: screenshot ${a}`);
    assert.ok(img.hasAttribute("alt"), `${url}: screenshot alt`);
    const fig = page(url).querySelector(".article-main figure img").getAttribute("src");
    assert.equal(img.getAttribute("src"), fig, `${url}: not the article's screenshot`);
    assert.equal(c.querySelectorAll("svg.la, blockquote, .quote").length, 0, `${url}: a drawing or a quote`);
  }
});

test("Copilot page exists only in drafts builds and says structural readiness", () => {
  const doc = draftsSite().page("/power-bi-copilot-readiness-check/");
  assert.match(doc.querySelector(".article-main").text, /structural readiness/);
});

test("problems hub heading matches the home question section, with no subtitle", () => {
  const doc = page("/problems/");
  assert.equal(doc.querySelector("h1").text.trim(), page("/").querySelector("#qs-h").text.trim());
  assert.equal(doc.querySelector("h1 + .lede"), null);
});

// Brought up to date with the three tools (the user, 10 Dec 2026): each page says which release it applies to,
// and each command names the tool it runs.
test("each problem page applies to TrailsBI 1.9, and its commands name trailsbi lineage", () => {
  for (const url of ["/power-bi-where-used/", ...Object.keys(LIVE)]) {
    const main = page(url).querySelector(".article-main");
    assert.match(main.querySelector(".meta").text, /Applies to TrailsBI 1\.9 /, url);
    for (const code of main.querySelectorAll(".cmd code")) {
      const c = code.text.replace(/&quot;/g, '"').trim();
      if (c.startsWith("trailsbi ")) assert.match(c, /^trailsbi lineage /, `${url}: ${c}`);
    }
  }
});
