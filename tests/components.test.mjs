import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { parse } from "node-html-parser";
import { draftsSite } from "./helpers.mjs";

const icons = JSON.parse(readFileSync(new URL("../src/_data/icons.json", import.meta.url), "utf8"));
const answer = JSON.parse(readFileSync(new URL("../src/_data/answer.json", import.meta.url), "utf8"));
const itemKey = (i) => (i.kind === "column" ? `column:${i.table}[${i.label}]` : `${i.kind}:${i.label}`);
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

test("answer panel: Upstream card, the measure, Downstream card, in order", () => {
  const panel = gallery().querySelector("#g-answer .answer");
  const parts = panel.querySelectorAll(".flow-h, .focus").map((e) => e.text.trim().split(/\s+/)[0]);
  assert.deepEqual(parts, ["Upstream", answer.measure.label.split(" ")[0], "Downstream"]);
  assert.equal(panel.querySelector(".focus .chip").text.trim(), answer.measure.label);
  const chips = panel.querySelectorAll(".flow .chip").length;
  const expected = [...answer.upstream, ...answer.downstream].reduce((n, r) => n + r.items.length, 0);
  assert.equal(chips, expected);
});

test("answer panel lays each kind out as one layer of the tree", () => {
  const panel = gallery().querySelector("#g-answer .answer");
  const [up, down] = panel.querySelectorAll(".flow");
  const names = (card) => card.querySelectorAll(".grp > dt").map((e) => e.text.trim());
  assert.deepEqual(names(up), ["Sources", "Tables", "Columns", "Measures"]);
  assert.deepEqual(names(down), answer.downstream.map((g) => g.group));
  for (const g of answer.downstream) assert.ok(g.items.length, `${g.group}: an empty kind is left out of the tree`);
  const kinds = { Sources: "c-source", Tables: "c-table", Columns: "c-column", Measures: "c-measure", Visuals: "c-visual", Pages: "c-page" };
  for (const g of panel.querySelectorAll(".grp")) {
    const want = kinds[g.querySelector("dt").text.trim()];
    for (const c of g.querySelectorAll(".chip")) assert.ok(c.classList.contains(want), `${c.text.trim()} is not ${want}`);
  }
});

test("answer panel draws one dotted box per side, with the kinds as rows inside, not boxes", () => {
  const css = readFileSync(new URL("../src/assets/css/components.css", import.meta.url), "utf8");
  const rule = (sel) => (css.match(new RegExp(`(?:^|\\n)${sel.replace(/[.+]/g, "\\$&")} \\{([^}]*)\\}`)) ?? [])[1] ?? "";
  assert.match(rule(".flow"), /dotted/, ".flow is the dotted box");
  assert.doesNotMatch(rule(".grp"), /border/, "a kind is a row, not a box");
  assert.ok(!css.includes(".grp + .grp::"), "no arrows between kinds");
});

test("answer panel names each column under its table, and says the table to screen readers", () => {
  const panel = gallery().querySelector("#g-answer .answer");
  const cols = answer.upstream.find((g) => g.group === "Columns").items;
  for (const c of cols) {
    const chip = panel.querySelector(`.chip[data-node="${c.id}"]`);
    assert.equal(chip.querySelector(".vh").text.trim(), `${c.table} table,`);
    assert.equal(chip.text.replace(chip.querySelector(".vh").text, "").trim(), c.label);
  }
});

test("upstream measures sit at the outer edges of their row", () => {
  const panel = gallery().querySelector("#g-answer .answer");
  assert.ok(panel.querySelector(".up .grp.g-measures"), "measures layer is marked");
  const css = readFileSync(new URL("../src/assets/css/components.css", import.meta.url), "utf8");
  assert.match(css, /\.up \.g-measures dd \{[^}]*justify-content: space-between/);
});

test("the panel traces Units YoY Change", () => {
  assert.equal(answer.measure.label, "Units YoY Change");
});

test("answer panel has no subtitle or count line; the sample is credited in the footer", () => {
  const panel = gallery().querySelector("#g-answer .answer");
  assert.equal(panel.querySelector("header .src"), null);
  assert.ok(!/\d+ visuals? on \d+ pages?/.test(panel.text), "count line still shown");
  const foot = panel.querySelector("footer");
  assert.ok(foot.querySelector(".src").text.includes(answer.sample.name));
  assert.equal(foot.querySelector("a").getAttribute("href"), answer.sample.href);
});

test("answer.json is the real lineage of the measure in the sample report", () => {
  const html = readFileSync(new URL("../src/samples/live/cma.html", import.meta.url), "utf8");
  const data = JSON.parse(html.match(/<script id="data" type="application\/json">([\s\S]*?)<\/script>/)[1]);
  const byId = Object.fromEntries(data.nodes.map((n) => [n.id, n]));
  const target = data.nodes.find((n) => n.type === "measure" && n.label === answer.measure.label);
  assert.ok(target, "measure not in the sample");
  const walk = (dir) => {
    const seen = new Set(); const q = [target.id];
    while (q.length) {
      const id = q.shift();
      for (const [a, b, role] of data.edges) {
        const next = dir === "up" ? (b === id && role !== "home" ? a : null) : (a === id ? b : null);
        if (next && !seen.has(next)) { seen.add(next); q.push(next); }
      }
    }
    return [...seen].map((id) => byId[id]);
  };
  const label = (n) => (n.type === "column" ? `${n.table}[${n.label}]` : n.type === "source" ? n.sub : n.label);
  const tally = (nodes) => {
    const out = {};
    for (const n of nodes) { const k = `${n.type}:${label(n)}`; out[k] = (out[k] ?? 0) + 1; }
    return out;
  };
  const kindOf = { source: "source", table: "table", column: "column", measure: "measure", visual: "visual", page: "page" };
  const fromJson = (groups) => {
    const out = {};
    for (const g of groups) for (const i of g.items) out[itemKey(i)] = i.count ?? 1;
    return out;
  };
  assert.deepEqual(fromJson(answer.upstream), tally(walk("up")));
  assert.deepEqual(fromJson(answer.downstream), tally(walk("down")));
});

test("answer panel links: every line is a real link in the sample, and together they keep every path", () => {
  const html = readFileSync(new URL("../src/samples/live/cma.html", import.meta.url), "utf8");
  const data = JSON.parse(html.match(/<script id="data" type="application\/json">([\s\S]*?)<\/script>/)[1]);
  const label = (n) => (n.type === "column" ? `${n.table}[${n.label}]` : n.type === "source" ? n.sub : n.label);
  const items = [...answer.upstream, ...answer.downstream].flatMap((g) => g.items);
  const nodes = { focus: `measure:${answer.measure.label}` };
  for (const i of items) nodes[i.id] = itemKey(i);
  assert.equal(new Set(Object.keys(nodes)).size, items.length + 1, "node ids are unique");
  const key = Object.fromEntries(data.nodes.map((n) => [n.id, `${n.type}:${label(n)}`]));
  const inPanel = new Set(Object.values(nodes));
  const upKeys = new Set(answer.upstream.flatMap((g) => g.items).map(itemKey));
  const downKeys = new Set(answer.downstream.flatMap((g) => g.items).map(itemKey));
  // Real links between objects in the panel, leaving out upstream objects' own uses downstream.
  const real = new Set(data.edges.map(([a, b]) => [key[a], key[b]])
    .filter(([a, b]) => inPanel.has(a) && inPanel.has(b) && !(upKeys.has(a) && downKeys.has(b)))
    .map(([a, b]) => `${a}>${b}`));
  const drawn = answer.edges.map(([a, b]) => { assert.ok(nodes[a] && nodes[b], `unknown node in ${a}>${b}`); return `${nodes[a]}>${nodes[b]}`; });
  for (const e of drawn) assert.ok(real.has(e), `${e} is not a link in the sample`);
  const reach = (edges) => {
    const out = new Set();
    const adj = {};
    for (const e of edges) { const [a, b] = e.split(">"); (adj[a] ??= []).push(b); }
    for (const start of Object.keys(adj)) {
      const q = [start]; const seen = new Set();
      while (q.length) for (const n of adj[q.shift()] ?? []) if (!seen.has(n)) { seen.add(n); q.push(n); out.add(`${start}>${n}`); }
    }
    return out;
  };
  assert.deepEqual([...reach(drawn)].sort(), [...reach([...real])].sort(), "a path the sample has is missing");
});

test("answer panel hands the links to the page and marks each chip with its node", () => {
  const panel = gallery().querySelector("#g-answer .answer");
  assert.deepEqual(JSON.parse(panel.querySelector("[data-edges]").getAttribute("data-edges")), answer.edges);
  const ids = panel.querySelectorAll(".chip[data-node]").map((c) => c.getAttribute("data-node")).sort();
  const want = ["focus", ...[...answer.upstream, ...answer.downstream].flatMap((g) => g.items.map((i) => i.id))].sort();
  assert.deepEqual(ids, want);
});
