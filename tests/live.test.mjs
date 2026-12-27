// Motion only on the live pages, and nothing that the page's security policy would block
// (spec: 2026-12-02-live-site-design.md, constraints and 6-7).
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { page, pages } from "./helpers.mjs";

const LIVE = ["/scan/", "/lineage/", "/diff/", "/blog/", "/samples/", "/feedback/", "/design-partners/", "/support/", "/changelog/", "/problems/"]; // not home since 2.0 (it shows pictures, not panels); Problems (the user, 10 Dec 2026), Articles, Samples and a sample's Lineage views, Feedback, Design partners, Support and Changelog: hover dots (the user, 9 Dec 2026)

test("live.js and init.js load only on the live pages", () => {
  for (const u of pages()) {
    const p = page(u), on = LIVE.includes(u) || /^\/samples\/[a-z-]+\/lineage\/$/.test(u); // and every sample's Lineage page
    assert.equal(!!p.querySelector('script[src="/assets/js/live.js"][defer]'), on, `${u}: live.js`);
    assert.equal(!!p.querySelector('script[src="/assets/js/init.js"]'), on, `${u}: init.js`);
  }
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
