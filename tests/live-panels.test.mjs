// The live panels show what TrailsBI really prints: every line in src/_data/live.json is a line of
// the output that tools/live-output.py captured from the tool (spec: 2026-12-02-live-site-design.md, 6).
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

test("the scan panel says its secrets were planted, so nobody takes them for Microsoft's sample", () => {
  assert.match(live.scan.sample, /planted/);
  // The user took it out of the footer (3 Dec 2026); the panel's name still says so.
  for (const url of ["/"]) assert.match(page(url).querySelector('.live-panel[data-live="scan"]').getAttribute("aria-label"), /planted/, `${url}: the panel's name does not say so`);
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

test("the panels render every line, in order, with the command and a pause button", () => {
  for (const [tool, url] of [["scan", "/"], ["diff", "/"], ["lineage", "/"]]) {
    const panel = page(url).querySelector(`.live-panel[data-live="${tool}"]`);
    assert.ok(panel, `${url}: no ${tool} panel`);
    // The parser keeps a <pre>'s content as raw text, so parse the terminal's markup on its own.
    const term = parse(panel.querySelector("pre.live-term").innerHTML);
    assert.equal(norm(term.querySelector(".k-cmd").text), norm(live[tool].command));
    assert.deepEqual(term.querySelectorAll(".ln:not(.k-cmd)").map((l) => norm(l.text)), live[tool].lines.map((l) => norm(l.text)));
    // No header row (the user took it out, 3 Dec 2026): the panel is named for screen readers, and its
    // Pause sits in the footer, next to the report link.
    assert.equal(panel.querySelector("figcaption, .live-head"), null, `${url}: the panel still has a header`);
    assert.equal(panel.getAttribute("aria-label"), `${live[tool].name} running on ${live[tool].sample}`);
    assert.ok(panel.querySelector("footer.live-foot button.live-pause[aria-pressed='false']"), `${url}: no pause button in the footer`);
  }
});

test("the diff panel lists every change its summary counts", () => {
  const sum = live.diff.lines.find((l) => /\d+ changes:/.test(l.text));
  assert.ok(sum, "no change summary");
  assert.equal(live.diff.lines.filter((l) => l.kind === "change").length, Number(sum.text.match(/(\d+) changes:/)[1]));
});

// After its run, each Scan and Diff panel switches to the page that run wrote (the report itself is on
// the site, byte for byte, and the panel shows a picture of its top), and its footer links to it.
test("scan and diff panels end on the page their run wrote, and link to it under the panel", () => {
  for (const tool of ["scan", "diff"]) {
    const p = live[tool];
    assert.equal(p.report, `/samples/live/ss-${tool}.html`);
    assert.equal(p.screen, `/img/live/${tool}.jpg`);
    const report = readFileSync(new URL(`../src${p.report}`, import.meta.url), "utf8");
    assert.match(report, new RegExp(`TrailsBI ${tool === "scan" ? "Scan" : "Diff"} ${out.tool.replace(/\./g, "\.")}`), `${p.report} is not from the run the panel shows`);
    assert.ok(existsSync(new URL(`../src${p.screen}`, import.meta.url)), `no ${p.screen}`);
    for (const url of ["/"]) { // Scan and Diff play no panel on their own pages (the user, 8 Dec 2026)
      const panel = page(url).querySelector(`.live-panel[data-live="${tool}"]`);
      const img = panel.querySelector(".live-screen .live-html img");
      assert.equal(img?.getAttribute("src"), p.screen, `${url}: no picture of the page`);
      assert.ok(Number(img.getAttribute("width")) > 0 && Number(img.getAttribute("height")) > 0 && Number(img.getAttribute("width")) < 1200, `${url}: the picture has no size`);
      assert.ok(panel.querySelector(".live-screen pre.live-term"), `${url}: the terminal is not in the screen`);
      const foot = panel.querySelector("footer.live-foot");
      assert.equal(norm(foot?.querySelector(".src")?.text ?? ""), "From Microsoft's Store Sales sample", `${url}: no source line`);
      assert.equal(foot.querySelector(`a[href="${p.report}"]`)?.text.trim(), "Open this sample report", `${url}: no link to the report`);
    }
  }
});

// The panel scrolls the picture from the top of the page to the bottom, so the picture is the whole page,
// and its <img> carries that page's size (src/_data/liveScreens.json, written with the picture).
function jpegSize(buf) {
  for (let i = 2; i < buf.length; ) {
    const m = buf[i + 1], len = buf.readUInt16BE(i + 2);
    if (m >= 0xc0 && m <= 0xc3) return { height: buf.readUInt16BE(i + 5), width: buf.readUInt16BE(i + 7) };
    i += 2 + len;
  }
}
test("scan and diff pictures are their whole page, and each <img> has that page's size", () => {
  const sizes = JSON.parse(readFileSync(new URL("../src/_data/liveScreens.json", import.meta.url), "utf8"));
  for (const tool of ["scan", "diff"]) {
    const px = jpegSize(readFileSync(new URL(`../src/img/live/${tool}.jpg`, import.meta.url)));
    assert.equal(sizes[tool].width, 840);
    assert.ok(Math.abs(px.width / 1.5 - sizes[tool].width) <= 1 && Math.abs(px.height / 1.5 - sizes[tool].height) <= 1, `${tool}.jpg is ${px.width}x${px.height}, not 1.5x ${JSON.stringify(sizes[tool])}`);
    assert.ok(sizes[tool].height > 1200, `${tool}: the picture is only the top of the page`);
    for (const url of ["/"]) { // Scan and Diff play no panel on their own pages (the user, 8 Dec 2026)
      const img = page(url).querySelector(`.live-panel[data-live="${tool}"] .live-html img`);
      assert.deepEqual([Number(img.getAttribute("width")), Number(img.getAttribute("height"))], [sizes[tool].width, sizes[tool].height], `${url}: the <img> size is not the picture's`);
    }
  }
});

// Lineage works like Scan and Diff (the user, 5 Dec 2026): the terminal runs trailsbi lineage, then the
// panel shows the lineage map of the page that run wrote, the map alone with its column headings, and
// pans it from left to right and back. It takes the place of the old answer panel on home and /lineage/.
test("the lineage panel runs trailsbi lineage, then shows the map of the page its run wrote", () => {
  const p = live.lineage, sizes = JSON.parse(readFileSync(new URL("../src/_data/liveScreens.json", import.meta.url), "utf8"));
  assert.match(p.command, /^trailsbi lineage "Competitive Marketing Analysis"$/);
  assert.ok(p.lines.some((l) => /^Wrote /.test(l.text)), "the run does not say what it wrote");
  assert.equal(p.report, "/samples/live/cma-lineage.html");
  assert.equal(p.screen, "/img/live/lineage.jpg");
  const report = readFileSync(new URL(`../src${p.report}`, import.meta.url), "utf8");
  assert.match(report, new RegExp(`TrailsBI Lineage ${out.tool.replace(/\./g, "\\.")}`), `${p.report} is not from the run the panel shows`);
  const px = jpegSize(readFileSync(new URL("../src/img/live/lineage.jpg", import.meta.url)));
  assert.deepEqual([px.width, px.height], [sizes.lineage.width, sizes.lineage.height], "the <img> size is not the picture's");
  assert.ok(px.width > 2.5 * px.height, `lineage.jpg is ${px.width}x${px.height}: not a wide map`);
  for (const url of ["/"]) { // /lineage/ shows the report itself (the user, 8 Dec 2026)
    const panel = page(url).querySelector('.live-panel[data-live="lineage"]');
    assert.ok(panel, `${url}: no lineage panel`);
    assert.equal(page(url).querySelector(".answer, .tree"), null, `${url}: the old answer panel is still there`);
    const img = panel.querySelector(".live-screen .live-html img");
    assert.equal(img?.getAttribute("src"), p.screen, `${url}: no picture of the map`);
    assert.deepEqual([Number(img.getAttribute("width")), Number(img.getAttribute("height"))], [sizes.lineage.width, sizes.lineage.height]);
    const foot = panel.querySelector("footer.live-foot");
    assert.equal(norm(foot?.querySelector(".src")?.text ?? ""), "From Microsoft's Competitive Marketing Analysis sample", `${url}: no source line`);
    assert.equal(foot.querySelector(`a[href="${p.report}"]`)?.text.trim(), "Open this sample report", `${url}: no link to the report`);
  }
});

// Scan no longer looks for merge conflicts (the user, 5 Dec 2026): not in its output, its panel, the page
// its run wrote, the /scan/ page, the trust page or home.
test("nothing on the site says Scan finds merge conflicts", () => {
  assert.doesNotMatch(out.scan, /onflict/, "the captured Scan output has merge conflicts");
  assert.ok(!live.scan.lines.some((l) => /onflict/.test(l.text) || l.kind === "conflict"), "the scan panel shows merge conflicts");
  assert.doesNotMatch(readFileSync(new URL("../src/samples/live/ss-scan.html", import.meta.url), "utf8"), /[Mm]erge conflict/, "ss-scan.html lists merge conflicts");
  for (const url of ["/scan/", "/trust/", "/"]) assert.doesNotMatch(page(url).querySelector("main").text, /[Mm]erge conflict/, `${url} mentions merge conflicts`);
});
