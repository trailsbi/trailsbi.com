// The six problem questions: one data file feeds the home cards, the line art and the social images.
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync, existsSync } from "node:fs";
import { jpegSize, page } from "./helpers.mjs";
import { lineageArt, ART, ogInputsHash } from "../lib/lineage-art.js";

const questions = JSON.parse(readFileSync(new URL("../src/_data/questions.json", import.meta.url), "utf8"));
const live = questions.filter((q) => !q.draft);

test("every question has a drawing, and every drawing is valid for the page's security policy", () => {
  for (const q of questions) assert.ok(ART[q.art], `${q.slug}: no drawing "${q.art}"`);
  for (const id of Object.keys(ART)) {
    const svg = lineageArt(id);
    assert.match(svg, /^<svg class="la /);
    assert.doesNotMatch(svg, /\sstyle=/, "inline styles are blocked by the CSP");
    assert.doesNotMatch(svg, /#[0-9a-f]{6}/i, "colours come from the CSS tokens, not the SVG");
  }
});

test("drawings use ids unique to each drawing", () => {
  const ids = live.flatMap((q) => [...lineageArt(q.art).matchAll(/\sid="([^"]+)"/g)].map((m) => m[1]));
  assert.equal(new Set(ids).size, ids.length, `duplicate ids: ${ids}`);
});

test("each live problem page has its own 1200x630 social image, drawn at 2x", () => {
  for (const q of live) {
    const og = page(q.url).querySelector('meta[property="og:image"]').getAttribute("content");
    assert.equal(og, `https://trailsbi.com/img/og/${q.slug}.jpg?v=3`, q.url);
    const file = new URL(`../src/img/og/${q.slug}.jpg`, import.meta.url);
    assert.ok(existsSync(file), `missing ${q.slug}.jpg: run npm run og`);
    assert.deepEqual(jpegSize(readFileSync(file)), [2400, 1260], `${q.slug}.jpg size`);
  }
});

test("social images are up to date with the question text and drawings", () => {
  const manifest = JSON.parse(readFileSync(new URL("../src/img/og/manifest.json", import.meta.url), "utf8"));
  assert.equal(manifest.inputs, ogInputsHash(live), "questions or drawings changed: run npm run og");
});
