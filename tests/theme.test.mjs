// TrailsBI 2.0: light by default, dark when the system asks for it, and an Appearance switch in the footer
// (System, Light, Dark) that sets data-theme on <html> (src/assets/js/theme.js).
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { exists, page, pages, raw, sheetsOf } from "./helpers.mjs";

const ds = readFileSync(new URL("../src/assets/css/trailsbi.css", import.meta.url), "utf8");
const block = (start, end) => ds.slice(ds.indexOf(start), ds.indexOf(end, ds.indexOf(start) + 1));
const LIGHT = block(':root, [data-theme="light"]{', '[data-theme="dark"]{');
const DARK = block('[data-theme="dark"]{', "@media (prefers-color-scheme: dark)");

test("the site has light and dark, from the design system", () => {
  const css = raw(sheetsOf("/")[0]).toString("utf8");
  assert.match(css, /\[data-theme="dark"\]/);
  assert.match(css, /prefers-color-scheme: ?dark/);
  assert.match(css, /--paper: ?var\(--tb-surface\)/);
});

test("every page loads the theme script in its head and has the footer's Appearance switch", () => {
  for (const u of pages()) {
    const p = page(u);
    const s = p.querySelector('head script[src="/assets/js/theme.js"]');
    assert.ok(s, `${u}: no theme.js in head`);
    assert.ok(!s.hasAttribute("defer") && !s.hasAttribute("async"), `${u}: theme.js must run before the page draws`);
    const sw = p.querySelector("footer [data-theme-switch]");
    assert.ok(sw, `${u}: no Appearance switch`);
    assert.deepEqual(sw.querySelectorAll("[data-theme-choice]").map((b) => b.getAttribute("data-theme-choice")), ["system", "light", "dark"], u);
  }
  assert.ok(exists("/assets/js/theme.js"));
});

function luminance(hex) {
  const [r, g, b] = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255)
    .map((c) => (c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4));
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}
const ratio = (a, b) => { const [hi, lo] = [luminance(a), luminance(b)].sort((x, y) => y - x); return (hi + 0.05) / (lo + 0.05); };
const token = (css, name) => css.match(new RegExp(`--tb-${name}:\\s*(#[0-9A-Fa-f]{6})`))[1];

test("text colours meet 4.5:1 on the page and its surfaces, in both themes", () => {
  for (const [theme, css] of [["light", LIGHT], ["dark", DARK]]) {
    for (const bg of ["surface", "surface-subtle", "surface-muted"]) {
      for (const fg of ["text-emphasis", "text", "text-subtle", "accent", "danger"]) {
        const r = ratio(token(css, fg), token(css, bg));
        assert.ok(r >= 4.5, `${theme}: ${fg} on ${bg}: ${r.toFixed(2)}`);
      }
    }
  }
});
