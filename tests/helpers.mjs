// Helpers for tests that read the built site in _site/.
import { readFileSync, existsSync, readdirSync, statSync } from "node:fs";
import { join, relative, sep } from "node:path";
import { parse } from "node-html-parser";

export const SITE = new URL("../_site/", import.meta.url).pathname.replace(/^\/([A-Za-z]:)/, "$1");

/** File path in _site for a URL path ("/x/" -> x/index.html). */
export function fileFor(urlPath) {
  let p = decodeURIComponent(urlPath.split("#")[0].split("?")[0]);
  if (p.endsWith("/")) p += "index.html";
  return join(SITE, p);
}

export function exists(urlPath) {
  return existsSync(fileFor(urlPath));
}

export function raw(urlPath) {
  return readFileSync(fileFor(urlPath));
}

/** Parsed HTML of a built page. */
export function page(urlPath) {
  return parse(raw(urlPath).toString("utf8"), { comment: false });
}

function walk(dir, out = []) {
  for (const name of readdirSync(dir)) {
    const full = join(dir, name);
    if (statSync(full).isDirectory()) walk(full, out);
    else out.push(full);
  }
  return out;
}

/** URL paths of every built HTML page, excluding the generated sample reports. */
export function pages({ includeSamples = false, includeMoved = false } = {}) {
  return walk(SITE)
    .filter((f) => f.endsWith(".html"))
    // A moved page (a sample's old address) is only a pointer to the new one, with no layout to check.
    .filter((f) => includeMoved || !readFileSync(f, "utf8").includes('http-equiv="refresh"'))
    .map((f) => "/" + relative(SITE, f).split(sep).join("/"))
    .map((u) => (u.endsWith("/index.html") ? u.slice(0, -"index.html".length) : u))
    .filter((u) => includeSamples || !u.startsWith("/samples/live/"))
    .sort();
}

/** Every file under _site with a given extension. */
export function files(ext) {
  return walk(SITE).filter((f) => f.endsWith(ext));
}

import { spawnSync } from "node:child_process";
import { mkdtempSync } from "node:fs";
import { tmpdir } from "node:os";
import { fileURLToPath } from "node:url";

let draftsDir = null;
/** Builds the site with DRAFTS=1 into a temporary folder once per test process; returns a page() reader for it. */
export function draftsSite() {
  if (!draftsDir) {
    draftsDir = mkdtempSync(join(tmpdir(), "trailsbi-drafts-"));
    const root = fileURLToPath(new URL("../", import.meta.url));
    const r = spawnSync(process.execPath, ["tools/build-drafts.mjs", `--output=${draftsDir}`, "--quiet"], { cwd: root, encoding: "utf8" });
    if (r.status !== 0) throw new Error("drafts build failed:\n" + r.stderr);
  }
  return {
    dir: draftsDir,
    page(urlPath) {
      let p = urlPath.endsWith("/") ? urlPath + "index.html" : urlPath;
      return parse(readFileSync(join(draftsDir, p), "utf8"), { comment: false });
    },
  };
}

import assert from "node:assert/strict";

/**
 * Structural checks shared by problem pages: H1 is the question, body sections then the fixed
 * sections in order, citations resolve, FAQ structured data matches, related links, no "unused"
 * outside quotes, and the side column has the install command.
 */
export function assertArticle(urlPath, bodySections) {
  const doc = page(urlPath);
  const main = doc.querySelector(".article-main");
  assert.ok(main, `${urlPath}: no .article-main`);
  const h1 = main.querySelector("h1").text.trim();
  assert.ok(h1.length > 10, `${urlPath}: H1 "${h1}"`);
  assert.ok(main.querySelector(".lede"), `${urlPath}: no lede`);
  assert.ok(main.querySelector(".meta time[datetime]"), `${urlPath}: no updated date`);
  const h2s = main.querySelectorAll("h2").map((h) => h.text.trim());
  const expected = [...bodySections, "What it doesn't see", "Questions", "Sources"];
  let i = -1;
  for (const s of expected) {
    const at = h2s.indexOf(s);
    assert.ok(at > i, `${urlPath}: section "${s}" missing or out of order (${h2s.join(" | ")})`);
    i = at;
  }
  for (const a of main.querySelectorAll('sup a[href^="#r"]')) {
    const id = a.getAttribute("href").slice(1);
    assert.ok(main.querySelector(`[id="${id}"]`), `${urlPath}: citation ${id} has no source`);
  }
  const ld = doc.querySelectorAll('script[type="application/ld+json"]').map((s) => JSON.parse(s.text));
  const faqLd = ld.find((b) => b["@type"] === "FAQPage");
  const faqHtml = main.querySelectorAll(".faq details");
  assert.ok(faqHtml.length >= 3, `${urlPath}: ${faqHtml.length} FAQ items`);
  assert.equal(faqLd?.mainEntity.length, faqHtml.length, `${urlPath}: FAQ structured data`);
  assert.ok(ld.some((b) => b["@type"] === "TechArticle"), `${urlPath}: no TechArticle`);
  assert.ok(doc.querySelectorAll(".related a").length >= 2, `${urlPath}: fewer than 2 related links`);
  const text = main.clone();
  for (const q of text.querySelectorAll("blockquote, .refs")) q.remove();
  assert.ok(!/\bunused\b/i.test(text.text), `${urlPath}: says "unused" outside a quote`);
  assert.equal(doc.querySelector(".article-side .cmd code")?.text.trim(), "pip install trailsbi", `${urlPath}: no pip install command in the side column`);
}

/** The stylesheets a built page links to. */
export const sheetsOf = (url) => page(url).querySelectorAll('link[rel="stylesheet"]').map((l) => l.getAttribute("href"));

// Width and height of a JPEG, from its first frame header (SOF0 to SOF15, not DHT, JPG or DAC).
export function jpegSize(buf) {
  assert.equal(buf.readUInt16BE(0), 0xffd8, "not a JPEG");
  for (let i = 2; i < buf.length; ) {
    const marker = buf[i + 1], len = buf.readUInt16BE(i + 2);
    if (marker >= 0xc0 && marker <= 0xcf && ![0xc4, 0xc8, 0xcc].includes(marker)) return [buf.readUInt16BE(i + 7), buf.readUInt16BE(i + 5)];
    i += 2 + len;
  }
  throw new Error("no frame header in JPEG");
}
