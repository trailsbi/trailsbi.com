// What TrailsBI really prints: every line in src/_data/live.json is a line of the output that
// tools/live-output.py captured from the tool. Since 2.0 the homepage shows these runs as text and
// pictures (homeFacts.js), not as playing terminal panels.
import { test } from "node:test";
import assert from "node:assert/strict";
import { existsSync, readFileSync } from "node:fs";
import { parse } from "node-html-parser";
import { page } from "./helpers.mjs";

const out = JSON.parse(readFileSync(new URL("./fixtures/live-output.json", import.meta.url), "utf8"));
const live = JSON.parse(readFileSync(new URL("../src/_data/live.json", import.meta.url), "utf8"));
const norm = (s) => s.replace(/\s+/g, " ").trim();

for (const tool of ["scan", "diff", "lineage"]) {
  test(`every ${tool} panel line is a line the tool really printed`, () => {
    const printed = out[tool].split(/\r?\n/).map(norm);
    assert.ok(live[tool].lines.length >= 5, "too few lines to tell the story");
    for (const l of live[tool].lines) assert.ok(printed.includes(norm(l.text)), l.text);
  });
}

test("scan shows passwords masked to two characters, never in full", () => {
  const all = live.scan.lines.map((l) => l.text).join("\n");
  assert.doesNotMatch(all, /Example-Only-1|Another-Example-2/);
  assert.ok(live.scan.lines.some((l) => l.kind === "find"));
  for (const l of live.scan.lines.filter((x) => x.kind === "find")) assert.match(l.text, /\b\w{2}\*+$/, l.text);
});

// Scan looks for three kinds of thing (merge conflicts left it, 5 Dec 2026); the panel shows a few of each
// that the terminal reports.
test("the scan panel shows a few of every kind Scan finds: secrets, typed rows, picked values", () => {
  const text = (re) => live.scan.lines.find((l) => re.test(l.text))?.text;
  const count = (re) => Number((text(re) ?? "").match(/(\d+)/)?.[1] ?? 0);
  const rows = (title) => {
    const i = live.scan.lines.findIndex((l) => l.text === title);
    if (i < 0) return [];
    const out = [];
    for (const l of live.scan.lines.slice(i + 1)) { if (!/^\s{2}\S/.test(l.text)) break; out.push(l); }
    return out;
  };
  const secrets = rows("Secrets");
  assert.equal(secrets.length, count(/secrets? found/), "the secrets listed are not the secrets counted");
  assert.ok(secrets.length >= 3 && secrets.length <= 4, `${secrets.length} secrets: a few, not the whole panel`);
  assert.ok(new Set(secrets.map((l) => l.text.trim().split(/\s{2,}/)[0])).size === secrets.length, "two secrets of one kind");
  assert.ok(secrets.every((l) => l.kind === "find"));
  assert.ok(count(/Typed rows: \d/) >= 3, "too few typed rows");
  assert.ok(count(/Picked values: \d/) >= 2, "too few picked values");
});

test("the scan run says its secrets were planted, and so does home under its findings", () => {
  assert.match(live.scan.sample, /planted/);
  assert.match(page("/").querySelector(".h-feature .h-from").text, /made-up secrets planted/);
});

test("diff names breaking visuals for more than one change", () => {
  assert.ok(live.diff.lines.filter((l) => l.kind === "break").length >= 4);
  assert.ok(live.diff.lines.filter((l) => /breaks:$/.test(l.text)).length >= 2);
});

test("the captured output comes from the tool version in the trailsbi repo", (t) => {
  const brand = new URL("../../trailsbi/src/trailsbi/brand.py", import.meta.url);
  if (!existsSync(brand)) return t.skip("no trailsbi repo next to the site");
  assert.equal(out.tool, readFileSync(brand, "utf8").match(/VERSION = "([^"]+)"/)[1], "run py -3 tools/live-output.py again");
});

test("the diff panel lists every change its summary counts", () => {
  const sum = live.diff.lines.find((l) => /\d+ changes:/.test(l.text));
  assert.ok(sum, "no change summary");
  assert.equal(live.diff.lines.filter((l) => l.kind === "change").length, Number(sum.text.match(/(\d+) changes:/)[1]));
});

// Scan no longer looks for merge conflicts (the user, 5 Dec 2026): not in its output, its panel, the page
// its run wrote, the /scan/ page, the trust page or home.
test("nothing on the site says Scan finds merge conflicts", () => {
  assert.doesNotMatch(out.scan, /onflict/, "the captured Scan output has merge conflicts");
  assert.ok(!live.scan.lines.some((l) => /onflict/.test(l.text) || l.kind === "conflict"), "the scan panel shows merge conflicts");
  assert.doesNotMatch(readFileSync(new URL("../src/samples/live/ss-scan.html", import.meta.url), "utf8"), /[Mm]erge conflict/, "ss-scan.html lists merge conflicts");
  for (const url of ["/scan/", "/trust/", "/"]) assert.doesNotMatch(page(url).querySelector("main").text, /[Mm]erge conflict/, `${url} mentions merge conflicts`);
});
