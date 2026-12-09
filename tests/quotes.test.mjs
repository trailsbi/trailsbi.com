import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync, mkdtempSync, mkdirSync, writeFileSync, rmSync, cpSync } from "node:fs";
import { spawnSync } from "node:child_process";
import { tmpdir } from "node:os";
import { join, relative } from "node:path";
import { fileURLToPath } from "node:url";
import { draftsSite } from "./helpers.mjs";

const quotes = JSON.parse(readFileSync(new URL("../src/_data/quotes.json", import.meta.url), "utf8"));

test("every quote is verified, linked and dated", () => {
  for (const [id, q] of Object.entries(quotes)) {
    assert.ok(["OK", "FIX"].includes(q.status), `${id}: status ${q.status}`);
    assert.match(q.url, /^https:\/\//, `${id}: url`);
    assert.ok(q.date && q.source && q.text, `${id}: missing fields`);
  }
});

test("the quote shortcode renders text, source and link", () => {
  const bq = draftsSite().page("/_dev/components/").querySelector("#g-quote blockquote");
  const q = quotes["reddit-r2"];
  assert.ok(bq.querySelector("p").text.includes(q.text.slice(0, 40)));
  assert.equal(bq.querySelector("cite a").getAttribute("href"), q.url);
  assert.ok(bq.querySelector("cite").text.includes(q.date));
});

test("an unknown quote id fails the build", () => {
  const root = fileURLToPath(new URL("../", import.meta.url));
  mkdirSync(join(root, "tests", "scratch"), { recursive: true });
  const work = mkdtempSync(join(root, "tests", "scratch", "quote-"));
  const rel = relative(root, work);
  try {
    cpSync(join(root, "src", "_data"), join(work, "_data"), { recursive: true });
    cpSync(join(root, "src", "_includes"), join(work, "_includes"), { recursive: true });
    writeFileSync(join(work, "bad.md"), "---\npermalink: /bad/\n---\n{% quote \"no-such-quote\" %}\n");
    const r = spawnSync(process.execPath, [join(root, "node_modules/@11ty/eleventy/cmd.cjs"),
      `--config=${join(root, "eleventy.config.js")}`, `--input=${rel}`, `--output=${join(rel, "_out")}`, "--quiet"],
      { cwd: root, encoding: "utf8" });
    assert.notEqual(r.status, 0, "build should fail");
    assert.match(r.stderr + r.stdout, /no-such-quote/);
  } finally {
    rmSync(join(root, "tests", "scratch"), { recursive: true, force: true });
  }
});

// A card's highlighted phrases must be words the person actually wrote: a phrase that is not in the verified
// quote fails the build, so a typo never shows a made-up highlight.
test("a highlight that is not in the quote fails the build", () => {
  const root = fileURLToPath(new URL("../", import.meta.url));
  mkdirSync(join(root, "tests", "scratch"), { recursive: true });
  const work = mkdtempSync(join(root, "tests", "scratch", "hl-"));
  const rel = relative(root, work);
  try {
    cpSync(join(root, "src", "_data"), join(work, "_data"), { recursive: true });
    cpSync(join(root, "src", "_includes"), join(work, "_includes"), { recursive: true });
    writeFileSync(join(work, "bad.md"), "---\npermalink: /bad/\n---\n{% quote \"reddit-r2\", true, [\"which dashboards use which tables?\"] %}\n");
    const r = spawnSync(process.execPath, [join(root, "node_modules/@11ty/eleventy/cmd.cjs"),
      `--config=${join(root, "eleventy.config.js")}`, `--input=${rel}`, `--output=${join(rel, "_out")}`, "--quiet"],
      { cwd: root, encoding: "utf8" });
    assert.notEqual(r.status, 0, "build should fail");
    assert.match(r.stderr + r.stdout, /which dashboards use which tables\?/);
  } finally {
    rmSync(join(root, "tests", "scratch"), { recursive: true, force: true });
  }
});
