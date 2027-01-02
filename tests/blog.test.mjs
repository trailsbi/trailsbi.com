import { test } from "node:test";
import assert from "node:assert/strict";
import { page, raw, exists, draftsSite } from "./helpers.mjs";

const LIVE = ["/blog/impact-analysis-which-visuals-break/", "/blog/do-unused-columns-slow-power-bi/", "/blog/somethings-wrong-with-one-or-more-fields/", "/blog/find-report-level-measures-power-bi/"]; // the last two published 13 Dec 2026
const DRAFT = "/blog/copilot-descriptions-semantic-model/";
const PROBLEMS = /^\/(power-bi-|find-unused|inherited|document)/;

// The articles page (the user, 9 Dec 2026): the latest article on its own with the developer quote it
// answers (mockup B), the next four as cards (mockup A), the rest as rows under "More articles" (mockup B).
const hub = () => page("/blog/");
const links = (doc) => doc.querySelectorAll(".post-feature > a, .post-cards > li > a, .post-rows > li > a").map((a) => a.getAttribute("href"));
const TOOLS = ["Scan", "Lineage", "Diff"];

test("blog index lists the live posts, newest first, with dates", () => {
  assert.deepEqual([...links(hub())].sort(), [...LIVE].sort());
  const dates = hub().querySelectorAll(".post-feature time, .post-cards time, .post-rows time").map((t) => t.getAttribute("datetime"));
  assert.equal(dates.length, LIVE.length);
  assert.deepEqual(dates, [...dates].sort().reverse());
});

test("the latest article stands on its own: its tool, question, lede, date and reading time, and the developer quote it answers", () => {
  const f = hub().querySelector("main .post-feature > a");
  assert.ok(f, "no latest article");
  // The tool as a small tag (the Articles board, design decision, 2 Jan 2027).
  assert.ok(TOOLS.map((t) => `TrailsBI ${t}`).includes(f.querySelector("p.post-tag").text.replace(/\s+/g, " ").trim()), "no tool tag");
  assert.ok(f.querySelector("h2").text.trim().length > 10, "no question");
  assert.ok(f.querySelector("p.lede").text.trim().length > 40, "no lede");
  assert.match(f.querySelector(".meta-line").text.replace(/\s+/g, " "), /\d{1,2} \w+ 20\d\d · \d+ minute read/);
  const q = f.querySelector(".post-q");
  assert.equal(q.querySelector(".lab"), null, "the quote still has a label over it"); // the user, 9 Dec 2026
  assert.ok(q.querySelector("blockquote.quote mark.hl"), "the quote has no highlight");
  assert.equal(q.querySelector("blockquote a"), null, "a link inside the article link");
  assert.equal(f.querySelectorAll("a").length, 0, "a link inside the article link");
});

test("the next four articles are cards, and any older ones rows under More articles", () => {
  const n = LIVE.length;
  const cards = hub().querySelectorAll(".post-cards > li > a");
  assert.equal(cards.length, Math.min(4, n - 1));
  for (const c of cards) {
    assert.ok(TOOLS.map((t) => `TrailsBI ${t}`).includes(c.querySelector("p.post-tag").text.replace(/\s+/g, " ").trim()), "a card has no tool tag");
    assert.ok(c.querySelector("h2") && c.querySelector("p.post-lede") && c.querySelector("time[datetime]"), "a card misses its question, lede or date");
    assert.match(c.querySelector(".post-foot").text.replace(/\s+/g, " "), /\d+ minute read/);
  }
  const rows = hub().querySelectorAll(".post-rows > li > a");
  assert.equal(rows.length, Math.max(0, n - 5));
  assert.equal(!!hub().querySelector("#more-h"), n > 5, "More articles shows without older articles, or not with them");
});

for (const url of LIVE) {
  test(`${url} has dates, sources, a problem link and BlogPosting data`, () => {
    const doc = page(url);
    const main = doc.querySelector(".article-main");
    assert.ok(main.querySelector(".meta .published time[datetime]"), "no published date");
    assert.ok(main.querySelector(".meta time[datetime]"), "no updated date");
    assert.ok(main.querySelectorAll(".refs a").length >= 3, "fewer than 3 sources");
    assert.ok(main.querySelectorAll(".body a").some((a) => PROBLEMS.test(a.getAttribute("href") ?? "")), "no link to a problem page");
    const ld = doc.querySelectorAll('script[type="application/ld+json"]').map((s) => JSON.parse(s.text));
    const post = ld.find((b) => b["@type"] === "BlogPosting");
    assert.ok(post?.datePublished, "no BlogPosting with datePublished");
  });
}

test("the feed is XML and lists only live posts", () => {
  const xml = raw("/blog/feed.xml").toString();
  assert.match(xml, /^<\?xml/);
  for (const u of LIVE) assert.ok(xml.includes("https://trailsbi.com" + u), `feed misses ${u}`);
  assert.ok(!xml.includes(DRAFT));
});

test("the Copilot post is a draft", () => {
  assert.ok(!exists(DRAFT));
  assert.ok(draftsSite().page(DRAFT).querySelector("h1"));
});

// The articles page is called Articles, as in the header (the user, 9 Dec 2026), in its title and the crumbs too.
test("the articles page and its posts' crumbs say Articles, not Blog", () => {
  const hub = page("/blog/");
  assert.equal(hub.querySelector("h1").text.trim(), "Articles");
  assert.equal(hub.querySelector("title").text.trim(), "Articles | TrailsBI");
  for (const u of ["/blog/", "/blog/impact-analysis-which-visuals-break/", "/blog/do-unused-columns-slow-power-bi/"]) {
    assert.ok(!page(u).querySelector("nav[aria-label=Breadcrumb], .crumbs")?.text.includes("Blog"), `${u}: the crumbs still say Blog`);
  }
});
