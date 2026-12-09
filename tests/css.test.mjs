import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { basename } from "node:path";
import { files } from "./helpers.mjs";

// Only the new stylesheets; the legacy fonts.css goes away in this task.
// The site-*.css that pages load are made from these (lib/css-bundles.js), so they aren't checked again.
const sheets = () => files(".css").filter((f) => f.replace(/\\/g, "/").includes("/assets/css/") && !/^site[-.]/.test(basename(f)));
const css = (f) => readFileSync(f, "utf8").replace(/\/\*[\s\S]*?\*\//g, "");

test("new stylesheets exist", () => {
  const names = sheets().map((f) => basename(f)).sort();
  for (const n of ["base.css", "components.css", "tokens.css"]) assert.ok(names.includes(n), `${n} missing`);
});

test("no banned decoration; the one gradient is the home hero's glow", () => {
  const glows = [];
  for (const f of sheets()) {
    const s = css(f);
    for (const m of s.matchAll(/([^{}]+)\{[^}]*radial-gradient/g)) glows.push(`${basename(f)}: ${m[1].trim()}`);
    for (const bad of [/linear-gradient/, /conic-gradient/, /backdrop-filter/, /text-transform:\s*uppercase/]) {
      assert.ok(!bad.test(s), `${basename(f)} uses ${bad}`);
    }
    for (const m of s.matchAll(/letter-spacing:\s*(-?[\d.]+)em/g)) {
      assert.ok(Number(m[1]) <= 0.02, `${basename(f)} letter-spacing ${m[1]}em`);
    }
  }
  assert.deepEqual(glows, ["pages.css: :is(.home, .tool-page) .hero"], "spec 2026-12-02-live-site-design.md 9: one gradient, the home hero's glow (on Scan and Diff too: the user, 8 Dec 2026)");
});

test("the only shadow is the figure marker halo", () => {
  for (const f of sheets()) {
    for (const m of css(f).matchAll(/box-shadow:\s*([^;}]+)/g)) {
      assert.ok(["none", "0 0 0 3px var(--paper)"].includes(m[1].trim()), `${basename(f)} box-shadow: ${m[1]}`);
    }
  }
});

test("only Outfit and the system monospace stack", () => {
  const allowed = [
    'var(--sans)', 'var(--mono)', 'inherit',
  ];
  for (const f of sheets()) {
    for (const m of css(f).matchAll(/font-family:\s*([^;}]+)/g)) {
      const v = m[1].trim();
      const ok = allowed.includes(v) || v === '"Outfit"';
      assert.ok(ok, `${basename(f)} font-family: ${v}`);
    }
    for (const m of css(f).matchAll(/--(sans|serif|mono):\s*([^;]+)/g)) {
      const expected = {
        sans: '"Outfit", "Segoe UI", system-ui, sans-serif',
        serif: null,
        mono: 'ui-monospace, "Cascadia Code", Consolas, monospace',
      }[m[1]];
      assert.equal(m[2].trim(), expected, `--${m[1]} in ${basename(f)}`);
    }
  }
});

test("hex colours only in tokens.css", () => {
  for (const f of sheets()) {
    if (basename(f) === "tokens.css") continue;
    const hex = css(f).match(/#[0-9a-fA-F]{3,8}\b/g);
    assert.equal(hex, null, `${basename(f)} has raw colours: ${hex}`);
  }
});

test("headings are not too heavy: h1 700, h2 to h4 600, nothing above 700", () => {
  const base = css(sheets().find((f) => basename(f) === "base.css"));
  assert.match(base, /h1, h2, h3, h4 {[^}]*font-weight: 600;/);
  assert.match(base, /\nh1 { font-weight: 700; }/);
  for (const f of sheets()) for (const m of css(f).matchAll(/font(?:-weight)?:\s*(\d{3})\b/g)) assert.ok(Number(m[1]) <= 700, `${basename(f)}: weight ${m[1]}`);
});

// No plus marks anywhere (the user, 4 Dec 2026): no --plus token and nothing that draws one.
test("no stylesheet has or uses the plus mark", () => {
  for (const f of sheets()) {
    const s = css(f);
    assert.ok(!s.includes("--plus"), `${basename(f)} still has --plus`);
    assert.ok(!s.includes("M5.5 0v11M0 5.5h11"), `${basename(f)} still draws a plus`);
  }
});
