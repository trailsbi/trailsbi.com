// Every link that leaves trailsbi.com opens in a new tab (the user, 9 Dec 2026), with rel="noopener" so the
// page it opens can't reach back into this one. Links within the site, mailto and anchors stay as they are.
import { test } from "node:test";
import assert from "node:assert/strict";
import { externalLinks } from "../lib/external-links.js";
import { page, pages } from "./helpers.mjs";

test("externalLinks opens outside links in a new tab and leaves the site's own links alone", () => {
  assert.equal(externalLinks('<a href="https://github.com/trailsbi">x</a>'), '<a href="https://github.com/trailsbi" target="_blank" rel="noopener">x</a>');
  assert.equal(externalLinks('<a class="btn" href="http://example.com/a?b=1">x</a>'), '<a class="btn" href="http://example.com/a?b=1" target="_blank" rel="noopener">x</a>');
  assert.equal(externalLinks('<a href="https://x.example" rel="me">x</a>'), '<a href="https://x.example" rel="me noopener" target="_blank">x</a>');
  for (const same of ['<a href="/docs/">x</a>', '<a href="#top">x</a>', '<a href="mailto:a@b.example">x</a>',
    '<a href="https://trailsbi.com/blog/">x</a>', '<a href="https://www.trailsbi.com/">x</a>', '<a href="https://x.example" target="_self">x</a>',
    '<link rel="alternate" href="https://x.example/feed">']) assert.equal(externalLinks(same), same);
});

test("on every built page, every outside link opens in a new tab with rel=noopener", () => {
  const bad = [];
  for (const u of pages()) {
    for (const a of page(u).querySelectorAll("a[href]")) {
      const href = a.getAttribute("href");
      if (!/^https?:\/\//.test(href) || /^https?:\/\/(www\.)?trailsbi\.com(\/|$)/.test(href)) continue;
      if (a.getAttribute("target") !== "_blank" || !/\bnoopener\b/.test(a.getAttribute("rel") ?? "")) bad.push(`${u} ${href}`);
    }
  }
  assert.deepEqual(bad.slice(0, 10), []);
});
