// No motion scripts, and nothing that the page's security policy would block
// (spec: 2026-12-02-live-site-design.md, constraints and 6-7).
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync, existsSync } from "node:fs";
import { page, pages } from "./helpers.mjs";

// The 1.x motion scripts are gone (1 Jan 2027: the hover dots, then the Lineage panel and its moving dots).
test("no page loads live.js or init.js, and the files are gone", () => {
  for (const u of pages()) {
    const p = page(u);
    assert.equal(p.querySelector('script[src="/assets/js/live.js"], script[src="/assets/js/init.js"]'), null, u);
  }
  assert.equal(existsSync(new URL("../_site/assets/js/live.js", import.meta.url)), false);
  assert.equal(existsSync(new URL("../_site/assets/js/init.js", import.meta.url)), false);
});

test("no built page has a style attribute or an inline script", () => {
  for (const u of pages()) {
    const p = page(u);
    assert.equal(p.querySelectorAll("[style]").length, 0, u);
    assert.equal(p.querySelectorAll("script:not([src]):not([type='application/ld+json'])").length, 0, u);
  }
});

test("DESIGN.md has each section once", () => {
  const heads = readFileSync(new URL("../DESIGN.md", import.meta.url), "utf8").split(/\r?\n/).filter((l) => /^#{1,2} /.test(l));
  assert.deepEqual(heads.filter((h, i) => heads.indexOf(h) !== i), [], "repeated headings");
});
