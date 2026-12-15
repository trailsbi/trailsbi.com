// The landing pages of TrailsBI's components, /lineage/, /scan/ and /diff/, built from src/_data/components.json.
import { test } from "node:test";
import assert from "node:assert/strict";
import { existsSync, readFileSync } from "node:fs";
import { exists, fileFor, jpegSize, page } from "./helpers.mjs";
const live = JSON.parse(readFileSync(new URL("../src/_data/live.json", import.meta.url), "utf8"));
const screens = JSON.parse(readFileSync(new URL("../src/_data/liveScreens.json", import.meta.url), "utf8"));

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

test("each component has its page", () => {
  const all = components();
  for (const c of all) {
    const url = `/${c.slug}/`;
    assert.ok(exists(url), `${url} is missing`);
    const doc = page(url);
    // The hero title is the tool's line, starting with its name (the user, 8 Dec 2026).
    assert.equal(doc.querySelector("h1").text.trim(), `TrailsBI ${c.pitch}`, url);
    assert.equal(doc.querySelector("title").text, c.title, url);
    assert.equal(doc.querySelector('meta[name="description"]').getAttribute("content"), c.description, url);
    const box = doc.querySelectorAll(".hero .cmd").find((b) => b.querySelector("code").text === c.command);
    assert.ok(box, `${url}: no command box with ${c.command}`);
    assert.ok(box.querySelector("button.copy"), `${url}: the command has no Copy button`);
    assert.match(c.command, new RegExp(`^trailsbi ${c.slug}( |$)`));
    const links = hrefs(doc);
    for (const other of all.filter((o) => o !== c)) assert.ok(links.includes(`/${other.slug}/`), `${url}: no link to /${other.slug}/`);
    assert.ok(links.includes("/trust/"), `${url}: no link to /trust/`);
    // More (docs, problems, the other tools) is gone; Also Check has the other two tools (the user, 9 Dec 2026).
    for (const id of ["answers", "faq", "also"]) assert.ok(doc.querySelector(`#${id}-h`), `${url}: no #${id}-h section`);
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

// 1200 x 630 drawn at 2x, as a JPEG: LinkedIn blurred the 1x PNGs (Adnaan, 15 Dec 2026).
test("each page has its own share image, 1200 x 630 at 2x", () => {
  for (const c of components()) {
    const og = page(`/${c.slug}/`).querySelector('meta[property="og:image"]').getAttribute("content");
    assert.equal(og, `https://trailsbi.com/img/og/${c.slug}.jpg?v=3`);
    assert.deepEqual(jpegSize(readFileSync(fileFor(`/img/og/${c.slug}.jpg`))), [2400, 1260], `${c.slug}.jpg`);
    // LinkedIn makes the large card only when it knows the size; without it, /scan/ got a blurred 160 px thumbnail.
    const meta = (p) => page(`/${c.slug}/`).querySelector(`meta[property="og:image:${p}"]`)?.getAttribute("content");
    assert.deepEqual([meta("width"), meta("height"), meta("type")], ["2400", "1260", "image/jpeg"], `${c.slug}: og:image size`);
  }
});

// The tour links its five views; Workspace is in the docs' menu (What's in it is gone: the user, 9 Dec 2026).
test("Lineage links its views' pages from the tour", () => {
  const links = hrefs(page("/lineage/"));
  for (const f of ["lineage", "model", "reports", "health", "ai-readiness"]) {
    const url = `/lineage/${f === "lineage" ? "graph" : f}/`;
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

// The user, 8 Dec 2026: Scan and Diff are the same page. A hero over the home hero's field and glow with
// a title ("TrailsBI Scan traces ...") and its command; what it answers; the whole sample report it wrote
// (the user, 8 Dec 2026: no animation on these pages); the security band from home, and home's setup with only its own command in step 3; then the
// questions and More as before. Built from home's parts, not copies.
// Lineage too (the user, 8 Dec 2026), with what only it has after More, before the footer, for now.
test("Scan, Diff and Lineage pages: home's tool section as the hero, what it answers, the security band, the setup", () => {
  const home = page("/");
  // Lineage: the tour in place of the sample report, and the demo back after More (the user, 8 Dec 2026).
  // Then the demo, before the security band (the user, 8 Dec 2026).
  const sample = { lineage: ["demo-h", "tour-h"] };
  // No How it works, the embed section hidden, Offline and private in the hero (the user, 8 Dec 2026).
  const extra = {}; // and no What's in it (the user, 9 Dec 2026)
  for (const c of components()) {
    const p = page(`/${c.slug}/`), main = p.querySelector("main");
    assert.ok(p.querySelector("body").classList.contains("tool-page"), c.slug);
    const sections = main.querySelectorAll(":scope > section");
    assert.deepEqual(sections.map((x) => x.getAttribute("aria-labelledby") ?? x.classList.value.join(" ")),
      [`${c.slug}-h`, "answers-h", ...(sample[c.slug] ?? ["sec sample"]), "band-h", "steps-h", "faq-h", "also-h", ...(extra[c.slug] ?? [])], c.slug);
    const hero = sections[0];
    assert.ok(hero.classList.contains("hero") && hero.querySelector(":scope > canvas.field"), `${c.slug}: no field behind the hero`);
    // "[TrailsBI logo] | Scan" above the title, not a heading itself (the user, 8 Dec 2026).
    const brand = hero.querySelector("p.tool-h");
    assert.ok(brand?.querySelector(".tool-logo svg") && brand.querySelector(".tool-bar"), `${c.slug}: no logo and divider above the title`);
    assert.equal(brand.querySelector(".tool-name").text.trim(), c.short);
    assert.ok(hero.toString().indexOf("tool-h") < hero.toString().indexOf("<h1"), `${c.slug}: the logo is not above the title`);
    assert.equal(hero.querySelector(".lede"), null);
    assert.equal(hero.querySelector("h1").text.trim(), `TrailsBI ${c.pitch}`);
    assert.equal(hero.querySelector(".install .cmd code").text, c.command);
    assert.equal(p.querySelector(".live-panel"), null, `${c.slug}: the page still plays a panel`);
    // The live sample report itself, across the content width, with no heading or line above it (the user,
    // 8 Dec 2026).
    if (c.slug === "lineage") assert.equal(p.querySelector("iframe.sample-frame"), null, "Lineage still shows the sample report");
    else {
      const lv = live[c.slug], sample = sections[2], frame = sample.querySelector("iframe.sample-frame");
      assert.equal(frame?.getAttribute("src"), lv.report, `${c.slug}: the sample section does not show the live report`);
      assert.match(frame.getAttribute("title"), new RegExp(lv.from.replace(/[.']/g, ".")), `${c.slug}: the frame's title does not say what it is`);
      assert.equal(sample.querySelector("h2, p, figure"), null, `${c.slug}: the sample section has more than the report`);
      assert.equal(sample.getAttribute("aria-label"), "Sample report");
    }
    assert.equal(hero.querySelector(".tool-answers, .actions"), null, `${c.slug}: the hero has more than its heading, line and command`);
    assert.equal(sections[1].querySelectorAll(".answers-grid > li").length, c.questions.length, c.slug);
    const same = (sel) => assert.equal(p.querySelector(sel)?.toString(), home.querySelector(sel)?.toString(), `${c.slug}: ${sel} differs from home's`);
    same("section.band .sheet");
    same("#band-h");
    same(".steps.setup .st-1");
    same(".steps.setup .st-2");
    const runs = p.querySelectorAll(".steps.setup .st-3 .runs > li");
    assert.equal(runs.length, 1, `${c.slug}: step 3 shows ${runs.length} commands`);
    assert.equal(runs[0].querySelector("code").text, `trailsbi ${c.slug} "Sales.pbip"`);
    assert.equal(runs[0].querySelector("h4"), null, `${c.slug}: the tool's name is over its own command`); // the user, 8 Dec 2026
  }
});

test("the components' share images are up to date with their names, lines and drawings", async () => {
  const { ogComponentsHash } = await import("../lib/lineage-art.js");
  const manifest = JSON.parse(readFileSync(new URL("../src/img/og/manifest.json", import.meta.url), "utf8"));
  assert.equal(manifest.components, ogComponentsHash(components()), "components changed: run npm run og");
});

// The user, 9 Dec 2026: in place of More, "Also Check": a card for each of the other two tools, the whole
// card a link to its page, with its logo, name and line.
test("each tool's page ends with Also Check: a card for each of the other two tools", () => {
  const all = components();
  for (const c of all) {
    const p = page(`/${c.slug}/`);
    assert.equal(p.querySelector("#more-h"), null, `${c.slug}: More is still there`);
    const sec = p.querySelector('section[aria-labelledby="also-h"]');
    assert.equal(sec.querySelector("h2").text.trim(), "Also Check");
    const cards = sec.querySelectorAll(".also-grid > li");
    const others = all.filter((o) => o !== c);
    assert.equal(cards.length, 2, c.slug);
    cards.forEach((li, k) => {
      const o = others[k], a = li.querySelector(":scope > a");
      assert.equal(a?.getAttribute("href"), `/${o.slug}/`, `${c.slug}: card ${k + 1} does not link to /${o.slug}/`);
      assert.ok(a.querySelector(".tool-h .tool-logo svg"), `${c.slug}: no logo on the ${o.short} card`);
      assert.equal(a.querySelector(".tool-name").text.trim(), o.short);
      assert.equal(a.querySelector(".tool-h + p").text.trim(), o.line);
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

// The Scan, Lineage and Diff titles mark what each finds (the user, 9 Dec 2026: mockup C): a teal stroke under
// each, which rises to fill the words on hover. The titles' words stay the same.
test("tool titles mark what they find; the home title marks nothing", () => {
  const marks = {
    "/scan/": [["passwords", "keys", "typed data"], "TrailsBI Scan traces passwords, keys and typed data in your project, before you share it."],
    "/lineage/": [["comes from", "where it goes", "model health", "AI readiness"], "TrailsBI Lineage shows where every field comes from and where it goes, model health and AI readiness."],
    "/diff/": [["breaks", "before you publish"], "TrailsBI Diff tells you what a change breaks, before you publish your reports to a broader audience."],
  };
  for (const [u, [words, text]] of Object.entries(marks)) {
    const h1 = page(u).querySelector("main h1");
    assert.deepEqual(h1.querySelectorAll("span.find").map((s) => s.text), words, u);
    assert.equal(h1.text.replace(/\s+/g, " ").trim(), text, u);
  }
  assert.equal(page("/").querySelector("main .find"), null, "/");
});
