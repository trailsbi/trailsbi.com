import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { page, pages, exists } from "./helpers.mjs";
import release from "../src/_data/release.js";

const site = JSON.parse(readFileSync(new URL("../src/_data/site.json", import.meta.url), "utf8"));
const rel = release();

test("trust page states the release facts and what is not done yet", () => {
  const main = page("/trust/").querySelector("main");
  const t = main.text;
  for (const s of ["SHA256SUMS.txt", "trusted publishing", "cache.abf"]) assert.ok(t.includes(s), `missing ${s}`);
  const notDone = main.querySelector("#not-done-today");
  assert.ok(notDone, "no 'Not done today' section");
  const list = notDone.parentNode.querySelector("#not-done-today + ul, #not-done-today ~ ul");
  const nd = (list ?? notDone.nextElementSibling).text;
  for (const s of ["Code signing", "SBOM", "provenance"]) assert.ok(nd.includes(s), `not-done list misses ${s}`);
  assert.ok(!/hash(es)? (are|is) not/i.test(t), "claims hashes are missing");
  assert.ok(main.querySelector('a[href="/privacy/"]'), "no link to privacy");
});

test("privacy page exists in the new layout", () => {
  assert.ok(page("/privacy/").querySelector('meta[http-equiv="Content-Security-Policy"]'));
  assert.ok(page("/privacy/").querySelector("h1"));
});

test("the roadmap page is gone; the changelog is in the footer, not the header", () => {
  assert.ok(!exists("/roadmap/"), "the roadmap page is still built");
  const home = page("/");
  assert.ok(!home.querySelectorAll("header.top a").some((a) => a.getAttribute("href") === "/changelog/"), "the changelog is still in the header");
  assert.ok(home.querySelectorAll("footer.foot a").some((a) => a.text.trim() === "Changelog" && a.getAttribute("href") === "/changelog/"), "no Changelog in the footer");
  for (const u of pages()) {
    const hrefs = page(u).querySelectorAll("a").map((a) => a.getAttribute("href"));
    assert.ok(!hrefs.includes("/roadmap/"), `${u} still links to the roadmap`);
  }
});

test("changelog is headed by date, newest first, with each release under its date and no version labels", () => {
  const main = page("/changelog/").querySelector("main");
  const days = main.querySelectorAll(".changelog > section");
  const dates = days.map((d) => d.querySelector("h2 time").getAttribute("datetime"));
  assert.deepEqual(dates, [...new Set(rel.releases.map((r) => r.date))], "one section per release date, newest first");
  for (const d of days) {
    assert.doesNotMatch(d.querySelector("h2").text, /Version/, "a date heading still names a version");
    for (const h of d.querySelectorAll("h3")) assert.doesNotMatch(h.text, /\bv?\d+\.\d+\.\d+\b/, "an entry still has a version label");
    const ids = d.querySelectorAll(".release").map((r) => r.getAttribute("id"));
    const want = rel.releases.filter((r) => r.date === d.querySelector("h2 time").getAttribute("datetime")).map((r) => r.anchor);
    assert.deepEqual(ids, want, `releases on ${d.querySelector("h2").text.trim()}`);
  }
  assert.ok(days.some((d) => d.querySelectorAll(".release").length > 1), "no date groups two releases");
});

test("changelog has an anchor per release", () => {
  const main = page("/changelog/").querySelector("main");
  for (const r of rel.releases) assert.ok(main.querySelector(`[id="${r.anchor}"]`), `no #${r.anchor}`);
});

test("feedback page gives the three routes", () => {
  const main = page("/feedback/").querySelector("main");
  const hrefs = main.querySelectorAll("a").map((a) => a.getAttribute("href"));
  assert.ok(hrefs.some((h) => h.startsWith(site.github + "/issues")), "no GitHub issues link");
  assert.ok(main.text.includes(site.email));
  if (site.discussions) assert.ok(hrefs.includes(site.discussions));
  else assert.match(main.text, /ideas.*GitHub Issues/is);
});

test("the page is called Trust, at /trust/, and nothing links to /security/", () => {
  assert.equal(page("/trust/").querySelector("h1").text.trim(), "Trust");
  assert.ok(!exists("/security/"), "old /security/ page still built");
  for (const u of pages()) {
    const hrefs = page(u).querySelectorAll("a").map((a) => a.getAttribute("href"));
    assert.ok(!hrefs.includes("/security/"), `${u} links to /security/`);
  }
  const foot = page("/").querySelectorAll(".foot a").filter((a) => a.getAttribute("href") === "/trust/");
  assert.deepEqual(foot.map((a) => a.text.trim()), ["Trust"]);
});

test("privacy page says the demo video loads from YouTube only when played", () => {
  const t = page("/privacy/").querySelector("main").text;
  assert.match(t, /youtube-nocookie\.com/);
  assert.match(t, /only when you press play/);
});

// What the saved runs, diff and scan changed. SECURITY.md in the trailsbi repository has the same facts.
const text = (u) => page(u).querySelector("main").text.replace(/\s+/g, " ");

test("neither page says any more that the HTML page is all TrailsBI writes, or that all it holds is names and code", () => {
  for (const u of ["/trust/", "/privacy/"]) {
    assert.doesNotMatch(text(u), /only file it creates is the HTML page|Writes the HTML report only/);
    for (const s of ["trailsbi diff", "trailsbi scan"]) assert.ok(text(u).includes(s), `${u} misses ${s}`);
  }
});

test("both pages say that runs are saved by default, what is in them, where, and how to turn it off", () => {
  for (const u of ["/trust/", "/privacy/"]) {
    const t = text(u);
    assert.match(t, /[Ee]ach run saves a snapshot/);
    assert.ok(t.includes("%LOCALAPPDATA%\\TrailsBI\\runs"));
    for (const s of ["TRAILSBI_HISTORY=off", "--no-save", "trailsbi runs --all --delete all", "latest 20 unnamed runs"]) {
      assert.ok(t.includes(s), `${u} misses ${s}`);
    }
  }
  const t = text("/trust/");
  assert.ok(t.includes("~/Library/Application Support/TrailsBI/runs"));
  assert.ok(t.includes("~/.local/share/trailsbi/runs"));
  assert.match(t, /Build servers save nothing unless/);
});

test("both pages say that a typed password is shown, also in the TrailsBI table, and that scan looks for them", () => {
  assert.match(text("/trust/"), /show the project as it is/);
  assert.match(text("/trust/"), /can't recognize every one/);
  assert.match(text("/privacy/"), /such as a password, is in the page, saved runs and diffs/);
  assert.match(text("/privacy/"), /The TrailsBI table holds[^.]*passwords/);
  for (const u of ["/trust/", "/privacy/"]) assert.doesNotMatch(text(u), /\b(masks?|masked|redact)/i);
});

test("neither page promises what isn't in the release", () => {
  for (const u of ["/trust/", "/privacy/"]) assert.doesNotMatch(text(u), /--fail-on|Git versions/);
});

test("wherever the site says that the page or the TrailsBI table holds names and DAX, it names typed passwords too", () => {
  const found = [];
  for (const u of pages()) {
    for (const m of text(u).matchAll(/holds[^.]*names, DAX[^.]*\./g)) found.push([u, m[0]]);
  }
  assert.deepEqual([...new Set(found.map(([u]) => u))].sort(),
    [...(exists("/docs/embed/") ? ["/docs/embed/"] : []), "/document-power-bi-model/", "/features/power-bi-visual/", "/inherited-power-bi-model/"]); // /lineage/'s embed section is hidden (the user, 8 Dec 2026)
  for (const [u, s] of found) assert.match(s, /typed into the project, such as a password/, u);
});

test("the inherited model page says that a run is saved, and not that the page is all TrailsBI writes", () => {
  const t = text("/inherited-power-bi-model/");
  assert.doesNotMatch(t, /only reads the files and writes one HTML page/);
  assert.match(t, /saves a snapshot of the run in your user profile/);
});

test("the visual's page names scan before you embed", () => {
  assert.match(text("/features/power-bi-visual/"), /trailsbi scan/);
});
