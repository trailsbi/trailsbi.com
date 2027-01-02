// The landing pages of TrailsBI's components, /lineage/, /scan/ and /diff/, built from src/_data/components.json.
import { test } from "node:test";
import assert from "node:assert/strict";
import { existsSync, readFileSync } from "node:fs";
import { parse } from "node-html-parser";
import { exists, fileFor, jpegSize, page } from "./helpers.mjs";
const live = JSON.parse(readFileSync(new URL("../src/_data/live.json", import.meta.url), "utf8"));
const pages2 = JSON.parse(readFileSync(new URL("../src/_data/productPages.json", import.meta.url), "utf8"));

const DATA = new URL("../src/_data/components.json", import.meta.url);
const components = () => {
  assert.ok(existsSync(DATA), "src/_data/components.json is missing");
  return JSON.parse(readFileSync(DATA, "utf8"));
};
const ld = (doc) => doc.querySelectorAll('script[type="application/ld+json"]').map((s) => JSON.parse(s.text));
const hrefs = (doc) => doc.querySelectorAll("main a").map((a) => a.getAttribute("href"));

test("there are three components, in the order Scan, Lineage, Diff", () => {
  assert.deepEqual(components().map((c) => [c.slug, c.name, c.short]), [
    ["scan", "TrailsBI Scan", "Scan"],
    ["lineage", "TrailsBI Lineage", "Lineage"],
    ["diff", "TrailsBI Diff", "Diff"],
  ]);
  const lines = Object.fromEntries(components().map((c) => [c.slug, c.line]));
  assert.deepEqual(lines, {
    lineage: "Where every field comes from and where it goes, model health and AI readiness.",
    scan: "Passwords, keys and typed data in your project, before you share it.",
    diff: "What a change breaks, before your users find out.",
  });
});

test("each component has its page, with the 2.0 boards' headline, its command, its questions and Also check", () => {
  const all = components();
  for (const c of all) {
    const url = `/${c.slug}/`;
    assert.ok(exists(url), `${url} is missing`);
    const doc = page(url);
    assert.equal(doc.querySelector("h1").text.trim(), pages2[c.slug].h1, url);
    assert.equal(doc.querySelector("main .p-hero .tb-eyebrow"), null, `${url}: the hero has its old label`); // gone, 1 Jan 2027
    assert.equal(doc.querySelector("title").text, c.title, url);
    assert.equal(doc.querySelector('meta[name="description"]').getAttribute("content"), c.description, url);
    assert.equal(doc.querySelector(".p-hero .p-cmd code").text, pages2[c.slug].command, url);
    assert.match(pages2[c.slug].command, new RegExp(`^trailsbi ${c.slug} `));
    const links = hrefs(doc);
    for (const other of all.filter((o) => o !== c)) assert.ok(links.includes(`/${other.slug}/`), `${url}: no link to /${other.slug}/`);
    assert.ok(links.includes("/trust/"), `${url}: no link to /trust/`);
    for (const id of ["faq", "also"]) assert.ok(doc.querySelector(`#${id}-h`), `${url}: no #${id}-h section`);
    assert.equal(doc.querySelectorAll(".faq details").length, c.faq.length, url);
  }
});

test("structured data names each one, free, with its FAQ and a breadcrumb", () => {
  for (const c of components()) {
    const blocks = ld(page(`/${c.slug}/`));
    const app = blocks.find((b) => b["@type"] === "SoftwareApplication");
    assert.ok(app, `${c.slug}: no SoftwareApplication`);
    assert.equal(app.name, c.name);
    assert.equal(app.url, `https://trailsbi.com/${c.slug}/`);
    assert.equal(app.offers.price, "0");
    assert.equal(app.isAccessibleForFree, true);
    const faq = blocks.find((b) => b["@type"] === "FAQPage");
    assert.deepEqual(faq.mainEntity.map((q) => q.name), c.faq.map((f) => f.q));
    const crumbs = blocks.find((b) => b["@type"] === "BreadcrumbList").itemListElement.map((i) => i.name);
    assert.deepEqual(crumbs, ["Home", c.name]);
  }
});

// 1200 x 630 drawn at 2x, as a JPEG: LinkedIn blurred the 1x PNGs (15 Dec 2026).
test("each page has its own share image, 1200 x 630 at 2x", () => {
  for (const c of components()) {
    const og = page(`/${c.slug}/`).querySelector('meta[property="og:image"]').getAttribute("content");
    assert.equal(og, `https://trailsbi.com/img/og/${c.slug}.jpg?v=6`);
    assert.deepEqual(jpegSize(readFileSync(fileFor(`/img/og/${c.slug}.jpg`))), [2400, 1260], `${c.slug}.jpg`);
    // LinkedIn makes the large card only when it knows the size; without it, /scan/ got a blurred 160 px thumbnail.
    const meta = (p) => page(`/${c.slug}/`).querySelector(`meta[property="og:image:${p}"]`)?.getAttribute("content");
    assert.deepEqual([meta("width"), meta("height"), meta("type")], ["2400", "1260", "image/jpeg"], `${c.slug}: og:image size`);
  }
});

test("Lineage links each view's page", () => {
  const links = hrefs(page("/lineage/"));
  for (const url of ["/lineage/graph/", "/lineage/model/", "/lineage/reports/", "/lineage/health/", "/lineage/ai-readiness/", "/lineage/workspace/"]) {
    assert.ok(links.includes(url), `no link to ${url}`);
  }
});

// No tool page plays a panel; Lineage's sample report is on the page instead (the user, 8 Dec 2026).
test("no tool page plays a live panel, and none has the old answer panel", () => {
  for (const c of components()) {
    const p = page(`/${c.slug}/`);
    assert.equal(p.querySelector(".live-panel"), null, c.slug);
    assert.equal(p.querySelector(".hero .answer, .hero figure.fig"), null, c.slug);
  }
});

test("/lineage/ has no How it works (the user, 8 Dec 2026)", () => {
  assert.equal(page("/lineage/").querySelector("#how-h"), null);
});

// 2.0 (the site boards, 26 Dec 2026): a hero with the tool's name, headline, line and command; the product
// window; the boards' feature rows; then home's security facts, its steps with this tool's command in step 3,
// the questions, Also check and the closing band. Built from home's parts (src/_includes/v2/), not copies.
test("Scan, Diff and Lineage pages: hero, window, feature rows, then home's security facts, steps and band", () => {
  const home = page("/");
  for (const c of components()) {
    const p = page(`/${c.slug}/`);
    assert.ok(p.querySelector("main .h-stage .h-window img"), `${c.slug}: no product window`);
    assert.deepEqual(p.querySelectorAll(".p-row h3").map((h) => h.text.trim()), pages2[c.slug].rows.map((r) => r.h), c.slug);
    assert.deepEqual(p.querySelectorAll(".h-facts h3").map((h) => h.text), home.querySelectorAll(".h-facts h3").map((h) => h.text), `${c.slug}: the security facts differ from home's`);
    const run = p.querySelectorAll(".h-steps li")[2].querySelector("code");
    assert.match(run.text, new RegExp(`^trailsbi ${c.slug} `), `${c.slug}: step 3 runs another tool`);
    assert.ok(p.querySelector("main section:last-of-type .tb-band"), `${c.slug}: no closing band`);
  }
});

test("the components' share images are up to date with their names, lines and drawings", async () => {
  const { ogComponentsHash } = await import("../lib/lineage-art.js");
  const manifest = JSON.parse(readFileSync(new URL("../src/img/og/manifest.json", import.meta.url), "utf8"));
  assert.equal(manifest.components, ogComponentsHash(components()), "components changed: run npm run og");
});

test("each tool's page has Also check: a card for each of the other two tools", () => {
  const all = components();
  for (const c of all) {
    const p = page(`/${c.slug}/`);
    const cards = p.querySelectorAll(".p-also > a");
    const others = all.filter((o) => o !== c);
    assert.equal(p.querySelector("#also-h").text.trim(), "Also check");
    assert.deepEqual(cards.map((a) => a.getAttribute("href")), others.map((o) => `/${o.slug}/`), c.slug);
    cards.forEach((a, k) => {
      assert.ok(a.querySelector(".h-logo svg"), `${c.slug}: no logo on the ${others[k].short} card`);
      assert.equal(a.querySelector(".h-tool-name").text.trim(), others[k].short);
      assert.equal(a.querySelector(".h-tool + p").text.trim(), others[k].line);
    });
  }
});

test("each live problem page links to the component that answers it", () => {
  const owners = {};
  for (const c of components()) for (const p of c.problems) (owners[p] ??= []).push(`/${c.slug}/`);
  assert.deepEqual(owners["/power-bi-impact-analysis-rename-delete/"], ["/lineage/", "/diff/"]);
  for (const [url, slugs] of Object.entries(owners)) {
    const links = page(url).querySelectorAll("a").map((a) => a.getAttribute("href"));
    for (const s of slugs) assert.ok(links.includes(s), `${url} doesn't link to ${s}`);
  }
});

// Features was retired with no redirects (the user, 10 Dec 2026): its pages are now under /lineage/.
test("nothing else moved: every address in the sitemap of 2 December 2026 is still there, but Features", () => {
  const before = readFileSync(new URL("./fixtures/sitemap-2026-12-02.txt", import.meta.url), "utf8").split(/\r?\n/).filter(Boolean);
  assert.equal(before.length, 48);
  for (const url of before) {
    if (url.startsWith("/features/")) assert.ok(!exists(url), `${url} is still built`);
    else assert.ok(exists(url), `${url} is gone`);
  }
});

test("the sitemap and llms.txt list the component pages", () => {
  const sitemap = readFileSync(fileFor("/sitemap.xml"), "utf8");
  const llms = readFileSync(fileFor("/llms.txt"), "utf8");
  for (const c of components()) {
    assert.ok(sitemap.includes(`https://trailsbi.com/${c.slug}/`), `sitemap: /${c.slug}/`);
    assert.ok(llms.includes(`https://trailsbi.com/${c.slug}/`), `llms.txt: /${c.slug}/`);
  }
});

test("the Scan and Diff pages show the tool's own Shop runs", () => {
  const out = JSON.parse(readFileSync(new URL("./fixtures/shop-output.json", import.meta.url), "utf8"));
  const norm = (t) => t.replace(/\s+/g, " ").trim();
  for (const [slug, text] of [["scan", out.scan], ["diff", out.diff]]) {
    const printed = text.split(/\r?\n/).map(norm);
    const term = parse(page(`/${slug}/`).querySelector(".p-term").innerHTML); // a <pre>'s content is raw text to the parser
    const lines = term.text.split("\n").map(norm).filter((l) => l && !l.startsWith("PS D:"));
    for (const l of lines) assert.ok(printed.includes(l), `${slug}: "${l}" is not what the tool printed`);
  }
  for (const td of page("/scan/").querySelectorAll(".h-table tbody td.tb-mono")) assert.match(td.text, /^.{2}\*{5}$/);
  assert.ok(norm(out.diff).includes(norm(page("/diff/").querySelector(".h-v-bad").text)));
});

// Each picture shows once on the Lineage page (31 Dec 2026: the same Store Sales picture was there four times).
// Since 2 Jan 2027 they are the Competitive Marketing Analysis sample's, as the Lineage board lays them out.
test("the Lineage page shows each picture once", () => {
  const srcs = page("/lineage/").querySelectorAll("main img.shot-light").map((i) => i.getAttribute("src"))
    .filter((s) => s.includes("/samples/img/"));
  assert.ok(srcs.length >= 14, srcs.join(" "));
  assert.equal(new Set(srcs).size, srcs.length, srcs.join(" "));
  for (const k of ["hero", "graph", "cards", "chain", "diagram", "filters", "appearance", "health-top"]) assert.ok(srcs.includes(`/samples/img/lin-${k}.jpg`), `no lin-${k}`);
});
