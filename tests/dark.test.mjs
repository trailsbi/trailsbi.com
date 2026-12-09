// The site has one theme, dark, with the report's colours (spec: 2026-12-02-live-site-design.md, 1).
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { exists, page, pages, raw, sheetsOf } from "./helpers.mjs";

const tokens = readFileSync(new URL("../src/assets/css/tokens.css", import.meta.url), "utf8");

test("the site has one theme: dark", () => {
  const css = raw(sheetsOf("/")[0]).toString("utf8");
  assert.doesNotMatch(css, /prefers-color-scheme|data-theme/);
  assert.match(css, /color-scheme:\s*dark/);
  assert.match(css, /--paper:\s*#0E151E/i);
});

test("no page has a theme switch or a light screenshot", () => {
  for (const u of pages()) {
    const p = page(u);
    assert.equal(p.querySelector("#themeBtn"), null, u);
    assert.equal(p.querySelectorAll("img.th-light, img[src*='-light']").length, 0, u);
    assert.equal(p.querySelectorAll('script[src*="theme-init"]').length, 0, u);
  }
  assert.ok(!exists("/assets/js/theme-init.js"));
});

function luminance(hex) {
  const [r, g, b] = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255)
    .map((c) => (c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4));
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}
const ratio = (a, b) => { const [hi, lo] = [luminance(a), luminance(b)].sort((x, y) => y - x); return (hi + 0.05) / (lo + 0.05); };
const token = (name) => tokens.match(new RegExp(`${name}:\\s*(#[0-9A-Fa-f]{6})`))[1];

test("every text token meets 4.5:1 on --paper and --paper-2", () => {
  for (const bg of ["--paper", "--paper-2"]) {
    for (const fg of ["--ink", "--ink-2", "--muted", "--link", "--teal", "--bad"]) {
      const r = ratio(token(fg), token(bg));
      assert.ok(r >= 4.5, `${fg} on ${bg}: ${r.toFixed(2)}`);
    }
  }
});
