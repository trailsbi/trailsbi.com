import { test } from "node:test";
import assert from "node:assert/strict";
import { existsSync, readFileSync } from "node:fs";
import { basename, join } from "node:path";
import { files } from "./helpers.mjs";

// The site's own stylesheets. trailsbi.css is the 2.0 design system's file, shared with the tool, and is
// checked against the tool's copy instead. The site-*.css that pages load are made from these (lib/css-bundles.js).
const all = () => files(".css").filter((f) => f.replace(/\\/g, "/").includes("/assets/css/") && !/^site[-.]/.test(basename(f)));
const sheets = () => all().filter((f) => basename(f) !== "trailsbi.css");
const css = (f) => readFileSync(f, "utf8").replace(/\/\*[\s\S]*?\*\//g, "");

test("the stylesheets exist, with the design system's first", () => {
  const names = all().map((f) => basename(f)).sort();
  for (const n of ["trailsbi.css", "base.css", "components.css", "tokens.css"]) assert.ok(names.includes(n), `${n} missing`);
  const bundles = readFileSync(new URL("../lib/css-bundles.js", import.meta.url), "utf8");
  assert.match(bundles, /COMMON = \["trailsbi\.css", "tokens\.css"/);
});

test("trailsbi.css is the 2.0 design system's file, unchanged", (t) => {
  // The design system's own repo (trailsbi/trailsbi-design-system, private), next to this one or at
  // TRAILSBI_DESIGN_DIR. Skipped where it isn't checked out, as in CI.
  const tool = join(process.env.TRAILSBI_DESIGN_DIR || "../trailsbi-design-system", "assets", "trailsbi.css");
  if (!existsSync(tool)) return t.skip("no trailsbi-design-system checkout");
  const ours = new URL("../src/assets/css/trailsbi.css", import.meta.url);
  assert.equal(readFileSync(ours, "utf8"), readFileSync(tool, "utf8"), "run node tools/sync-design-system.mjs");
});

test("no raw colours outside the design system: every colour is a --tb- token", () => {
  for (const f of sheets()) {
    const hex = css(f).match(/#[0-9a-fA-F]{3,8}\b/g);
    assert.equal(hex, null, `${basename(f)} has raw colours: ${hex}`);
  }
});

test("fonts come from the tokens only", () => {
  const allowed = ["var(--sans)", "var(--mono)", "var(--display)", "inherit"];
  for (const f of sheets()) {
    for (const m of css(f).matchAll(/font-family:\s*([^;}]+)/g)) {
      const v = m[1].trim();
      assert.ok(allowed.includes(v) || /^"(Inter|Plus Jakarta Sans|JetBrains Mono)"$/.test(v), `${basename(f)} font-family: ${v}`);
    }
  }
});

test("no glass, conic or radial washes in the site's sheets", () => {
  for (const f of sheets()) {
    const s = css(f);
    for (const bad of [/conic-gradient/, /radial-gradient/, /backdrop-filter/]) assert.ok(!bad.test(s), `${basename(f)} uses ${bad}`);
  }
});

test("headings: nothing heavier than the boards' 800", () => {
  for (const f of all()) for (const m of css(f).matchAll(/font(?:-weight)?:\s*(\d{3})\b/g)) assert.ok(Number(m[1]) <= 800, `${basename(f)}: weight ${m[1]}`);
});

// No plus marks anywhere (the user, 4 Dec 2026): no --plus token and nothing that draws one.
test("no stylesheet has or uses the plus mark", () => {
  for (const f of all()) {
    const s = css(f);
    assert.ok(!s.includes("--plus"), `${basename(f)} still has --plus`);
    assert.ok(!s.includes("M5.5 0v11M0 5.5h11"), `${basename(f)} still draws a plus`);
  }
});

// Every bundle a page loads still parses: each selector closes its brackets, and every rule the design system
// keeps is whole (the bundle once split ":is(a, b)" at its comma, and the browser dropped the rest of the file).
test("every page stylesheet is whole: brackets close in each selector and block", async () => {
  const { bundles } = await import("../lib/css-bundles.js");
  for (const { name, css: text } of bundles()) {
    let depth = 0;
    for (const m of text.replace(/"[^"]*"|'[^']*'/g, '""').matchAll(/([^{}]*)([{}])/g)) {
      if (m[2] === "{") {
        const sel = m[1];
        const opens = (sel.match(/[([]/g) || []).length, closes = (sel.match(/[)\]]/g) || []).length;
        assert.equal(opens, closes, `${name}.css: brackets don't close in "${sel.trim().slice(0, 80)}"`);
        depth++;
      } else depth--;
      assert.ok(depth >= 0, `${name}.css: a block closes twice`);
    }
    assert.equal(depth, 0, `${name}.css: a block is left open`);
  }
});

test("the page stylesheets keep the design system's :is() and :where() rules whole", async () => {
  const { bundles } = await import("../lib/css-bundles.js");
  const v2 = bundles().find((b) => b.name === "site-v2").css;
  assert.ok(v2.includes('.tb-segment>button:is([aria-pressed="true"],[aria-selected="true"]){'), "the segment's pressed rule is whole");
  assert.doesNotMatch(v2, /:(is|where|not)\([^)]*\{/);
});
