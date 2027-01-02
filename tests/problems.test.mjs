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

// As the Questions board lays it out (design decision, 2 Jan 2027): a card per question with its icon, the
// question, the short answer and "Read the answer", the whole card one link to the article.
test("problems hub shows each question as a card: icon, question, answer and a link", () => {
  const cards = page("/problems/").querySelectorAll("main .q-cards > li.q-card > a");
  assert.deepEqual(cards.map((c) => c.getAttribute("href")).sort(), ["/power-bi-where-used/", ...Object.keys(LIVE)].sort());
  for (const c of cards) {
    const url = c.getAttribute("href");
    assert.ok(c.querySelector(".q-icon svg"), `${url}: no icon`);
    assert.ok(c.querySelector("h2").text.trim().length > 10, `${url}: no question`);
    assert.ok(c.querySelector(".q-text p").text.trim().length > 40, `${url}: no answer`);
    assert.match(c.querySelector(".read").text, /^Read the answer/);
    assert.equal(c.querySelectorAll("a, blockquote, .quote").length, 0, `${url}: a link or a quote inside the card`);
  }
});

test("Copilot page exists only in drafts builds and says structural readiness", () => {
  const doc = draftsSite().page("/power-bi-copilot-readiness-check/");
  assert.match(doc.querySelector(".article-main").text, /structural readiness/);
});

test("problems hub heading in sentence case, with the board's line under it", () => {
  const doc = page("/problems/");
  assert.equal(doc.querySelector("h1").text.trim(), "Real questions by Power BI developers");
  assert.match(doc.querySelector("h1 + .lede").text, /^The questions that come up on every forum/);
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
