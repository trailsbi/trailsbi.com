import { test } from "node:test";
import assert from "node:assert/strict";
import { page, pages, exists } from "./helpers.mjs";

const PAGES = {
  "/alternatives/measure-killer/": "Measure Killer",
  "/compare/power-bi-lineage-view/": "Power BI's lineage view",
};

for (const [url, tool] of Object.entries(PAGES)) {
  test(`${url}: credits ${tool} first, sources every claim, shows the checked date`, () => {
    const main = page(url).querySelector(".article-main");
    // The two sides as boxes under "Each is stronger at something" (design decision, 2 Jan 2027).
    const h2s = main.querySelectorAll(".vs-box h3").map((h) => h.text.trim());
    assert.ok(main.querySelectorAll("h2").some((h) => h.text.trim() === "Each is stronger at something"));
    const stronger = h2s.indexOf(`Where ${tool} is stronger`);
    const helps = h2s.indexOf("Where TrailsBI helps");
    assert.ok(stronger >= 0, `no "Where ${tool} is stronger" (${h2s.join(" | ")})`);
    assert.ok(helps > stronger, "TrailsBI section must come after the other tool's");
    const rows = main.querySelectorAll(".compare-table tbody tr");
    assert.ok(rows.length >= 4, "fewer than 4 comparison rows");
    for (const r of rows) assert.ok(r.querySelector("td.src a[href^='https://']"), `row without a source: ${r.text.trim().slice(0, 50)}`);
    assert.match(main.text, /Checked on \d{1,2} \w+ 20\d\d/);
  });
}

test("Measure Killer page states its price with the date checked", () => {
  const t = page("/alternatives/measure-killer/").querySelector(".article-main").text;
  assert.match(t, /\$\d+/);
});

test("comparison pages show no breadcrumb line now that there is no hub to go back to", () => {
  for (const u of Object.keys(PAGES)) assert.equal(page(u).querySelector("nav.crumbs"), null, `${u} still shows a breadcrumb line`);
});

test("there is no compare hub: the footer links both comparison pages directly, and nothing links to /compare/", () => {
  assert.ok(!exists("/compare/"), "the compare hub is still built");
  const footer = page("/").querySelectorAll("footer a").map((a) => a.getAttribute("href"));
  for (const u of Object.keys(PAGES)) assert.ok(footer.includes(u), `the footer misses ${u}`);
  for (const u of pages()) assert.ok(!page(u).querySelectorAll("a").some((a) => a.getAttribute("href") === "/compare/"), `${u} links to /compare/`);
});

test("comparison pages as the Compare board: a Compare pill, questions open, Related and both invitations at the end", () => {
  for (const u of Object.keys(PAGES)) {
    const main = page(u).querySelector(".article-main");
    assert.equal(main.querySelector(".article-kicker").text, "Compare");
    assert.equal(main.querySelectorAll(".faq details").length, 0, `${u}: the questions are closed`);
    assert.ok(main.querySelectorAll(".faq-open h3").length >= 2);
    assert.ok(main.querySelector("#related + ul.related a"));
    assert.equal(main.querySelectorAll(".article-invite .try").length, 2);
    assert.equal(page(u).querySelector(".article-side .try"), null, `${u}: the side still has the invitations`);
  }
});
