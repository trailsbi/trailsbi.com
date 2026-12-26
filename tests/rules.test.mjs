// The rule pages: docs/rules/ in the trailsbi repository, read by lib/docs.js and built at /rules/.
import { test } from "node:test";
import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { cpSync, existsSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { parse } from "node-html-parser";
import { readDocs } from "../lib/docs.js";
import { exists, page, pages } from "./helpers.mjs";

const ROOT = fileURLToPath(new URL("../", import.meta.url));
const FIXTURE = join(ROOT, "tests", "fixtures", "trailsbi");
const OPTS = { github: "https://github.com/trailsbi/trailsbi", version: "2.0.0", site: "https://trailsbi.com" };

function changed(edit) {
  const dir = mkdtempSync(join(tmpdir(), "trailsbi-rules-"));
  cpSync(FIXTURE, dir, { recursive: true });
  edit(join(dir, "docs", "rules"));
  return dir;
}

function build(dir) {
  const out = mkdtempSync(join(tmpdir(), "trailsbi-site-"));
  const r = spawnSync(process.execPath, ["node_modules/@11ty/eleventy/cmd.cjs", `--output=${out}`, "--quiet"], {
    cwd: ROOT, encoding: "utf8", env: { ...process.env, TRAILSBI_DIR: dir },
  });
  assert.equal(r.status, 0, r.stderr);
  return { out, read: (p) => readFileSync(join(out, p), "utf8"), has: (p) => existsSync(join(out, p)) };
}

test("each rule has its page's address, its first sentence and links that lead to pages", () => {
  const { rules, search } = readDocs(FIXTURE, OPTS);
  assert.deepEqual(rules.map((r) => [r.url, r.title, r.viewName]), [["/rules/a-b-rule/", "Name things", "Health"], ["/rules/ai-thing/", "Describe things", "AI Readiness"]]);
  assert.match(rules[0].description, /^A thing without a name can't be found/);
  assert.deepEqual(parse(rules[0].html).querySelectorAll("a").map((a) => a.getAttribute("href")), ["/rules/ai-thing/#how-to-fix-it", "/docs/scan/"]);
  assert.deepEqual(search.filter((s) => s.x.includes("A_(B)_RULE")).map((s) => s.u), ["/rules/a-b-rule/"]);
});

for (const [what, edit, says] of [
  ["a rule without a page", (d) => rmSync(join(d, "ai-thing.md")), /AI_THING/],
  ["a page without a rule", (d) => writeFileSync(join(d, "x.md"), "# X\n"), /rules\/x\.md/],
  ["a link that leads nowhere", (d) => writeFileSync(join(d, "ai-thing.md"), "# T\n\nSee [x](nope.md).\n\n## How to fix it\n\nx\n"), /ai-thing\.md.*nope\.md/s],
  ["a page that starts with a heading", (d) => writeFileSync(join(d, "ai-thing.md"), "# T\n\n## What it checks\n\nx\n"), /ai-thing\.md/],
]) test(`${what} stops the build`, () => {
  const dir = changed(edit);
  assert.throws(() => readDocs(dir, OPTS), says);
  rmSync(dir, { recursive: true });
});

test("the site has the list, a page for each rule, and links to them from both views", () => {
  const { out, read } = build(FIXTURE);
  const list = parse(read("rules/index.html"));
  assert.deepEqual(list.querySelectorAll(".rule-list a").map((a) => a.getAttribute("href")), ["/rules/a-b-rule/", "/rules/ai-thing/"]);
  assert.deepEqual(list.querySelectorAll(".rule-view h2").map((h) => h.id), ["health-rules", "ai-readiness-rules"]);
  const d = parse(read("rules/a-b-rule/index.html"));
  assert.equal(d.querySelector("title").text, "Name things | TrailsBI rules for Power BI");
  assert.equal(d.querySelectorAll("h1").length, 1);
  const meta = d.querySelector(".rule-meta").text;
  for (const s of ["Warning", "Health", "Needs VertiPaq statistics", "A_(B)_RULE"]) assert.ok(meta.includes(s), s);
  assert.ok(!meta.includes("Not in the score"));
  assert.ok(parse(read("rules/ai-thing/index.html")).querySelector(".rule-meta").text.includes("Not in the score"));
  for (const f of ["lineage/health/index.html", "lineage/ai-readiness/index.html"]) assert.match(read(f), /href="\/rules\//, f);
  for (const f of ["sitemap.xml", "llms.txt"]) assert.ok(read(f).includes("https://trailsbi.com/rules/a-b-rule/"), f);
  assert.match(read("llms.txt"), /^## Rules$/m);
  rmSync(out, { recursive: true });
});

test("a release without rule pages builds as before, and nothing links to them", () => {
  const dir = changed((d) => rmSync(d, { recursive: true }));
  const { out, read, has } = build(dir);
  assert.ok(!has("rules"));
  for (const f of ["lineage/health/index.html", "lineage/ai-readiness/index.html", "sitemap.xml", "llms.txt"]) assert.doesNotMatch(read(f), /(["(]|\.com)\/rules\//, f);
  rmSync(out, { recursive: true });
  rmSync(dir, { recursive: true });
});

test("every rule page of this build says how to fix it", { skip: !exists("/rules/") }, () => {
  const all = pages().filter((u) => /^\/rules\/.+/.test(u));
  assert.equal(all.length, page("/rules/").querySelectorAll(".rule-list li").length);
  for (const u of all) for (const id of ["what-it-checks", "why-it-matters", "example", "how-to-fix-it", "when-to-leave-it"]) {
    assert.ok(page(u).querySelector(`.docs-body h2[id="${id}"]`), `${u}: no #${id}`);
  }
});
