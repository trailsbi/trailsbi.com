import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { parse } from "node-html-parser";
import { draftsSite } from "./helpers.mjs";

const icons = JSON.parse(readFileSync(new URL("../src/_data/icons.json", import.meta.url), "utf8"));
const ds = readFileSync(new URL("../src/assets/css/trailsbi.css", import.meta.url), "utf8");
const darkBlock = ds.slice(ds.indexOf('[data-theme="dark"]{'), ds.indexOf("@media (prefers-color-scheme: dark)"));
const gallery = () => draftsSite().page("/_dev/components/");

test("icons.json's dark colours match the 2.0 entity colours (trailsbi.css)", () => {
  const name = { calc: "calculated" };
  for (const [kind, hex] of Object.entries(icons.colors.dark)) {
    if (kind === "model" || kind === "report") continue; // 2.0 draws these in the table and visual colours
    assert.match(darkBlock, new RegExp(`--tb-entity-${name[kind] || kind}:\\s*${hex}`, "i"), `--tb-entity-${kind}`);
  }
  for (const name of ["db", "measure", "column", "table", "page", "v_matrix", "v_slicer", "calcgroup", "query"]) {
    assert.ok(icons.icons[name], `icon ${name} missing`);
  }
});

test("chip renders the type class and the report icon", () => {
  const chip = gallery().querySelector("#g-chip .chip");
  assert.ok(chip.classList.contains("c-measure"));
  assert.equal(chip.querySelector("svg").innerHTML.trim(), parse(icons.icons.measure).toString().trim());
  assert.equal(chip.text.trim(), "Units Sold");
});

test("figure renders callout markers, caption entries and a credit", () => {
  const fig = gallery().querySelector("#g-figure figure");
  assert.equal(fig.querySelectorAll(".pins circle").length, 3);
  assert.equal(fig.querySelectorAll("figcaption ol li").length, 3);
  assert.match(fig.querySelector("figcaption .credit").text, /^Figure 1\./);
  const img = fig.querySelector("img");
  for (const a of ["alt", "width", "height"]) assert.ok(img.getAttribute(a), `img ${a}`);
});

test("faq renders one details per item", () => {
  assert.equal(gallery().querySelectorAll("#g-faq details").length, 2);
});

test("cmd with uv renders the installer switch and a copy button", () => {
  const box = gallery().querySelector("#g-cmd .cmd");
  assert.equal(box.querySelector("code").getAttribute("data-uv"), "uv tool install trailsbi");
  assert.equal(box.querySelectorAll("[data-pm]").length, 2);
  assert.equal(box.querySelector("[data-copy]").getAttribute("data-copy"), box.querySelector("code").id);
});

// The 1.9 answer panel (its lineage tree and moving dots) went on 1 Jan 2027 (the user: "Yes remove it").
test("the component gallery has no answer panel", () => {
  assert.equal(gallery().querySelector(".answer, .tree"), null);
});

// A severity badge draws its icon, as in the tool (design decision, 28 Dec 2026): sync-icons reads the
// ICONS.update blocks of icons.py too, where the sev_ icons are.
test("icons.json has the severity icons, so no severity badge is drawn empty", () => {
  for (const k of ["sev_error", "sev_warning", "sev_info", "sev_pass"]) assert.ok(icons.icons[k], `${k} is missing`);
});
