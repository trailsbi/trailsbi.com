// The 2.0 homepage (the site boards' Homepage, 26 Dec 2026): what it says, and that its facts are the tool's.
import { test } from "node:test";
import assert from "node:assert/strict";
import { existsSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { page } from "./helpers.mjs";

const home = () => page("/").querySelector("main");
const site = JSON.parse(readFileSync(new URL("../src/_data/site.json", import.meta.url), "utf8"));
const mcp = JSON.parse(readFileSync(new URL("../src/_data/mcp.json", import.meta.url), "utf8"));
const live = JSON.parse(readFileSync(new URL("../src/_data/live.json", import.meta.url), "utf8"));
const norm = (s) => s.replace(/\s+/g, " ").trim();
const TOOL = process.env.TRAILSBI_DIR || "../trailsbi";

test("hero: the headline, the line under it, the install command and a sample", () => {
  const m = home();
  assert.equal(norm(m.querySelector("h1").text), "Tracing data back to its source used to take days. Now it takes seconds.");
  assert.equal(m.querySelectorAll("h1").length, 1);
  assert.equal(m.querySelector(".h-install code").text, "pip install trailsbi");
  assert.ok(m.querySelector('.h-install button.copy[data-copy="cmd-hero"]'));
  assert.equal(m.querySelector('.h-actions a[href="/samples/"]').text.trim(), "Open a sample report");
  assert.match(m.querySelector(".h-new").getAttribute("href"), /^\/docs\/agents\/$|github\.com/);
});

test("the product window shows Lineage first, with a switch for the three tools", () => {
  const m = home();
  assert.deepEqual(m.querySelectorAll(".h-switch [data-show]").map((b) => b.getAttribute("data-show")), ["scan", "lineage", "diff"]);
  assert.equal(m.querySelector(".h-switch [aria-pressed=true]").getAttribute("data-show"), "lineage");
  assert.equal(m.querySelector(".h-window .h-pane.on").getAttribute("data-pane"), "lineage");
  for (const img of m.querySelectorAll(".h-window img.shot-light")) assert.ok(img.getAttribute("alt"), "a picture without alt text");
});

test("three cards, one per tool: its question, its command and its page", () => {
  const cards = home().querySelectorAll(".h-card");
  assert.deepEqual(cards.map((c) => c.querySelector("h3").text), ["Is anything secret in it?", "Where does this number come from?", "What does this change break?"]);
  assert.deepEqual(cards.map((c) => c.querySelector(".tb-card__link").getAttribute("href")), ["/scan/", "/lineage/", "/diff/"]);
  for (const c of cards) assert.match(c.querySelector(".h-cmd code").text, /^trailsbi (scan|lineage|diff) /);
});

test("the Scan findings on home are the real run's", () => {
  const m = home();
  const rows = m.querySelectorAll(".h-table tbody tr").map((r) => r.querySelectorAll("td").map((d) => norm(d.text)));
  const found = live.scan.lines.filter((l) => l.kind === "find").map((l) => l.text.trim().split(/\s{2,}/));
  assert.equal(rows.length, found.length);
  rows.forEach((r, i) => { assert.equal(r[0], found[i][0]); assert.equal(r[1], `${found[i][1]} ${found[i][2]}`); assert.equal(r[2], found[i][3]); });
  for (const r of rows) assert.match(r[2], /^.{2}\*{5}$/, "a secret shown with more than two characters");
  const printed = live.scan.lines.map((l) => l.text);
  for (const k of m.querySelectorAll(".h-kpis .tb-kpi")) {
    const n = k.querySelector(".tb-kpi__value").text, label = k.querySelector(".tb-kpi__label").text;
    assert.ok(printed.some((l) => l.includes(n) && (label === "Secrets" ? /secrets? found/.test(l) : l.includes(label))), `${label}: ${n} is not in the run`);
  }
});

test("the Diff first line on home is the real run's", () => {
  const first = norm(home().querySelector(".h-v-bad").text);
  assert.ok(live.diff.lines.some((l) => norm(l.text) === first), first);
});

// 1 Jan 2027: the MCP card names no tools and has no example answer; Set it up stands alone under it.
test("the MCP card lists no tools, there is no example answer, and the registry name is the tool's own", (t) => {
  assert.equal(home().querySelectorAll(".h-tools, .h-chat").length, 0);
  assert.ok(home().querySelector(".h-mcp-more > .h-setup"), "Set it up in Claude Code is missing");
  const server = join(TOOL, "src", "trailsbi", "mcp_server.py");
  if (!existsSync(server)) return t.skip("no tool checkout");
  assert.equal(JSON.parse(readFileSync(join(TOOL, "server.json"), "utf8")).name, mcp.registry);
});

test("the security facts, the steps and the trust page", () => {
  const m = home();
  assert.deepEqual(m.querySelectorAll(".h-facts h3").map((h) => h.text), ["Runs offline", "Reads metadata, not data", "No admin rights", "Open source", "Tested where you run it", "Deterministic"]);
  assert.ok(m.querySelector('a[href="/trust/"]'));
  assert.deepEqual(m.querySelectorAll(".h-steps h3").map((h) => h.text), ["Save as a Power BI project", "Install TrailsBI", "Run a tool on the project"]);
});

test("the versions and dependencies home claims are the tool's", (t) => {
  const py = join(TOOL, "pyproject.toml");
  if (!existsSync(py)) return t.skip("no tool checkout");
  const toml = readFileSync(py, "utf8");
  assert.match(toml, /requires-python = ">=3\.9"/);
  assert.match(toml, /Python :: 3\.14/);
  assert.match(toml, /\ndependencies = \[\]/, "home says standard library only");
  assert.match(norm(home().text), /Python 3\.9 to 3\.14/);
});

test("home ends with the band: book a call or become a design partner", () => {
  const band = home().querySelectorAll("section").at(-1).querySelector(".tb-band");
  assert.ok(band);
  assert.ok(band.querySelector(`a[href="${site.partnerBooking}"]`));
  assert.ok(band.querySelector('a[href="/design-partners/"]'));
});

// The three cards show live parts of the tools, not pictures (design system FeatureCard, 30 Dec 2026), from the
// real runs: the Scan line and two secrets, a chain of three in Store Sales, and the Diff headline with its visuals.
test("the three cards' live parts are the real runs'", () => {
  const [scanCard, lineageCard, diffCard] = home().querySelectorAll(".h-card");
  for (const c of [scanCard, lineageCard, diffCard]) assert.ok(!c.querySelector(".h-inset img"), "a picture in a card");
  const found = live.scan.lines.filter((l) => l.kind === "find").map((l) => l.text.trim().split(/\s{2,}/));
  assert.equal(norm(scanCard.querySelector(".h-live-head").text), live.scan.lines[1].text.trim());
  const rows = scanCard.querySelectorAll(".h-live-table tr").slice(1).map((r) => r.querySelectorAll("td").map((d) => norm(d.text)));
  assert.deepEqual(rows, found.slice(0, 2).map((f) => [f[0], f[1], f[3]]));
  assert.deepEqual(lineageCard.querySelectorAll(".h-live-name").map((n) => n.text), ["ScenarioID", "Sales TY", "Total Sales Var"]);
  assert.equal(norm(diffCard.querySelector(".h-live-head").text), live.diff.lines[0].text.trim());
  for (const t of [scanCard, lineageCard, diffCard].map((c) => c.querySelector(".h-live").text)) assert.ok(t.trim().length > 20);
});
