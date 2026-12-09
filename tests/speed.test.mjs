// What a phone downloads before a page looks finished: the fonts, the stylesheet and the screenshots.
import { test } from "node:test";
import assert from "node:assert/strict";
import { statSync } from "node:fs";
import { exists, fileFor, page, pages, raw, sheetsOf } from "./helpers.mjs";



test("each page loads one stylesheet, and it is there", () => {
  for (const url of pages()) {
    const sheets = sheetsOf(url);
    assert.equal(sheets.length, 1, `${url} loads ${sheets.join(", ")}`);
    assert.ok(exists(sheets[0]), `${url}: ${sheets[0]} is missing`);
  }
});

test("a page's stylesheet holds every rule of the files it was made from, in order", () => {
  const css = raw("/assets/css/site-pages-docs.css").toString("utf8");
  const at = ["--paper:", "@font-face", ".btn", ".routes", ".docs-nav"].map((s) => css.indexOf(s));
  assert.ok(at.every((i) => i >= 0), `missing: ${at}`);
  assert.deepEqual([...at].sort((a, b) => a - b), at, "tokens, base, components, pages, docs: in that order");
});

test("one font everywhere: Outfit, one small file, preloaded", () => {
  const css = raw(sheetsOf("/")[0]).toString("utf8");
  const faces = [...css.matchAll(/@font-face\s*{[^}]*}/g)].map((m) => m[0]);
  assert.equal(faces.length, 1, "one @font-face");
  assert.match(faces[0], /font-family:\s*"Outfit"/);
  const file = faces[0].match(/url\("([^"]+)"\)/)[1];
  assert.equal(file, "/assets/fonts/outfit-latin-wght.woff2");
  assert.ok(statSync(fileFor(file)).size < 48 * 1024, `${file} is ${Math.round(statSync(fileFor(file)).size / 1024)} KB`);
  assert.doesNotMatch(css, /Inter|Source Serif|--serif|italic/, "a trace of the old fonts");
  assert.match(css, /h1, h2, h3, h4 {[^}]*font-family: var\(--sans\)/);
  const preloaded = page("/").querySelectorAll('link[rel="preload"][as="font"]').map((l) => l.getAttribute("href"));
  assert.deepEqual(preloaded, [file]);
});

test("large screenshots have a copy half as wide for phones", () => {
  let seen = 0;
  for (const url of pages()) {
    for (const img of page(url).querySelectorAll("img")) {
      const src = img.getAttribute("src") ?? "";
      if (!src.endsWith(".jpg") || Number(img.getAttribute("width")) < 1200) continue;
      // The Lineage panel's map is shown at the screen's height and panned, wider than any phone copy.
      if (img.closest(".live-html")) continue;
      seen++;
      const small = src.replace(/\.jpg$/, "-800.jpg");
      assert.ok(exists(small), `${url}: no ${small}`);
      assert.equal(img.getAttribute("srcset"), `${small} 800w, ${src} ${img.getAttribute("width")}w`, `${url}: ${src}`);
      assert.ok(img.getAttribute("sizes"), `${url}: ${src} has no sizes`);
    }
  }
  assert.ok(seen > 50, `only ${seen} large screenshots found`);
});
