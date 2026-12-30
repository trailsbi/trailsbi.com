// Accuracy guards from the final review: claims the site must not make, and quotes that must
// go through the verified-quote system.
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { page, pages, raw, exists } from "./helpers.mjs";

// Power BI's own UI text, quoted so readers can recognise it; not community quotes.
const UI_STRINGS = ["Something's wrong with one or more fields", "Store reports using enhanced metadata format (PBIR)"];
// The changelog renders the tool's CHANGELOG verbatim, history included.
const SKIP = new Set(["/changelog/"]);

function prose(urlPath) {
  const main = page(urlPath).querySelector("main").clone();
  for (const el of main.querySelectorAll("blockquote, cite, .refs, code, pre, .cmd, .compare-table")) el.remove();
  return main.text.replace(/\s+/g, " ");
}

test("no quotation of 7 or more words outside the verified quote blocks", () => {
  const found = [];
  // Rule pages quote sample questions, descriptions and Power BI messages, never people.
  for (const u of pages().filter((x) => !SKIP.has(x) && !x.startsWith("/rules/"))) {
    for (const m of prose(u).matchAll(/[“"]([^”"]{10,})[”"]/g)) {
      if (UI_STRINGS.includes(m[1].trim())) continue;
      if (UI_STRINGS.includes(m[1].trim())) continue;
      if (m[1].trim().split(/\s+/).length >= 7) found.push(`${u}: "${m[1].trim()}"`);
    }
  }
  assert.deepEqual(found, []);
});

const OVERCLAIMS = [
  [/how well Copilot/i, "AI readiness is structural, not how well Copilot understands"],
  [/fields nothing uses/i, "say what TrailsBI can see: nothing in the reports you give it uses"],
  [/same page every time/i, "the page has a timestamp; findings are what repeat"],
  [/across all the reports built on your model/i, "only the reports you give it"],
];

test("no page makes the overclaims the review found", () => {
  const found = [];
  for (const u of pages().filter((x) => !SKIP.has(x))) {
    const t = page(u).querySelector("main").text.replace(/\s+/g, " ");
    for (const [re, why] of OVERCLAIMS) if (re.test(t)) found.push(`${u}: ${re} (${why})`);
  }
  assert.deepEqual(found, []);
});

test("trust page lists every file --embed changes", () => {
  const t = page("/trust/").querySelector("main").text;
  for (const f of ["report.json", "pages.json", "CustomVisuals", "visual.json"]) assert.ok(t.includes(f), `trust page misses ${f}`);
});

test("the trust page doesn't point to a roadmap the site no longer has", () => {
  assert.doesNotMatch(page("/trust/").querySelector("main").text, /roadmap/i);
});

test("while the Copilot pages are drafts, hub and feed descriptions don't promise Copilot content", () => {
  if (exists("/power-bi-copilot-readiness-check/")) return;
  for (const u of ["/blog/", "/problems/"]) {
    const d = page(u).querySelector('meta[name="description"]').getAttribute("content");
    assert.ok(!/copilot/i.test(d), `${u} description mentions Copilot`);
    const lede = page(u).querySelector(".lede")?.text ?? "";
    assert.ok(!/copilot/i.test(lede), `${u} lede mentions Copilot`);
  }
  const subtitle = raw("/blog/feed.xml").toString().match(/<subtitle>(.*?)<\/subtitle>/)[1];
  assert.ok(!/copilot/i.test(subtitle), "feed subtitle mentions Copilot");
});

// The tool links to /lineage/#visual; with the embed section hidden (the user, 8 Dec 2026) visual-link.js, on
// home and /lineage/, sends it to the visual's page, which has the manual steps.
test("the #visual links the tool writes lead to the visual's manual steps", () => {
  const js = readFileSync(new URL("../src/assets/js/visual-link.js", import.meta.url), "utf8");
  assert.match(js, /\/lineage\/power-bi-visual\/#get-the-visual/);
  for (const u of ["/", "/lineage/"]) assert.ok(page(u).querySelector('script[src="/assets/js/visual-link.js"]'), `${u} doesn't load visual-link.js`);
  const steps = page("/lineage/power-bi-visual/").querySelector("main").text;
  assert.match(steps, /TrailsBI\.pbiviz/);
  assert.match(steps, /Visualizations pane/);
});

test("pre blocks scroll inside their box", () => {
  const css = readFileSync(new URL("../src/assets/css/base.css", import.meta.url), "utf8");
  assert.match(css, /\bpre\s*\{[^}]*overflow-x:\s*auto/);
});
