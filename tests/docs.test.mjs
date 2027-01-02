// The docs: Markdown in the trailsbi repository, read by lib/docs.js and built at /docs/.
import { test } from "node:test";
import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { cpSync, existsSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { parse } from "node-html-parser";
import { readDocs } from "../lib/docs.js";
import { DOCS_ART, docsArt } from "../lib/docs-art.js";
import { exists, page, pages } from "./helpers.mjs";

const ROOT = fileURLToPath(new URL("../", import.meta.url));
const FIXTURE = join(ROOT, "tests", "fixtures", "trailsbi");
const OPTS = { github: "https://github.com/trailsbi/trailsbi", version: "2.0.0", site: "https://trailsbi.com" };
const docs = readDocs(FIXTURE, OPTS);
const docsOf = (dir) => readDocs(dir, OPTS);
const html = (slug) => parse(docs.pages.find((p) => p.slug === slug).html);

/** A copy of the fixture, changed. */
function changed(edit) {
  const dir = mkdtempSync(join(tmpdir(), "trailsbi-docs-"));
  cpSync(FIXTURE, dir, { recursive: true });
  edit(join(dir, "docs"));
  return dir;
}

/** The site, built in a temporary folder from a trailsbi checkout. */
function build(dir) {
  const out = mkdtempSync(join(tmpdir(), "trailsbi-site-"));
  const r = spawnSync(process.execPath, ["node_modules/@11ty/eleventy/cmd.cjs", `--output=${out}`, "--quiet"], {
    cwd: ROOT, encoding: "utf8", env: { ...process.env, TRAILSBI_DIR: dir },
  });
  return { out, r, read: (p) => readFileSync(join(out, p), "utf8"), has: (p) => existsSync(join(out, p)) };
}

test("the menu has the sections and pages of nav.json, in order", () => {
  assert.deepEqual(docs.sections.map((s) => [s.name, s.pages.map((p) => [p.title, p.url])]), [
    ["Get started", [["Install", "/setup/"]]],
    ["Guides", [["Compare versions", "/docs/diff/"], ["Security check", "/docs/scan/"]]],
  ]);
  assert.deepEqual(docs.pages.map((p) => [p.section, p.url]), [["Guides", "/docs/diff/"], ["Guides", "/docs/scan/"]]);
});

test("the page's own title is in its file only: the site shows the menu's", () => {
  assert.equal(html("diff").querySelector("h1"), null);
});

// Previous and next follow the menu, the site's own pages in it included (design decision, 2 Jan 2027).
test("each page knows the one before and after it in the menu", () => {
  const [diff, scan] = docs.pages;
  assert.deepEqual([diff.prev?.url, diff.next?.url, scan.prev?.url, scan.next], ["/setup/", "/docs/scan/", "/docs/diff/", null]);
  assert.deepEqual(docs.order.map((o) => o.url), ["/setup/", "/docs/diff/", "/docs/scan/"]);
  assert.match(diff.edit, /\/edit\/main\/docs\/impact\.md$/);
});

test("headings have the ids GitHub gives them, so a link works in both places", () => {
  assert.deepEqual(html("diff").querySelectorAll("h2").map((h) => h.id), ["two-folders", "two-folders-1"]);
  assert.deepEqual(html("scan").querySelectorAll("h2, h3").map((h) => h.id), ["the-json", "whats-in-it"]);
  assert.deepEqual(docs.pages[0].toc, [{ id: "two-folders", text: "Two folders" }, { id: "two-folders-1", text: "Two folders" }]);
});

test("links go to the page on the site, to GitHub at this release, or where they say", () => {
  const links = Object.fromEntries(html("diff").querySelectorAll("a").map((a) => [a.text, a.getAttribute("href")]));
  assert.deepEqual(links, {
    scan: "/docs/scan/#the-json",
    security: "https://github.com/trailsbi/trailsbi/blob/v2.0.0/SECURITY.md",
    "the schema": "https://github.com/trailsbi/trailsbi/blob/v2.0.0/docs/schemas/a.schema.json",
    below: "#two-folders",
    "the site": "/lineage/",
  });
  assert.equal(html("scan").querySelector("a").getAttribute("href"), "https://example.com/x");
});

for (const [what, text, says] of [
  ["a file that isn't there", "[x](nope.md)", /scan\.md.*nope\.md/s],
  ["a heading that isn't there", "[x](impact.md#nope)", /scan\.md.*impact\.md#nope/s],
  ["a heading of its own that isn't there", "[x](#nope)", /scan\.md.*#nope/s],
  ["a file outside the repository", "[x](../../secret.txt)", /scan\.md.*secret\.txt/s],
  ["a picture", "![x](a.png)", /scan\.md.*picture/s],
]) test(`a page with ${what} stops the build`, () => {
  const dir = changed((d) => writeFileSync(join(d, "scan.md"), `# S\n\nText ${text}\n\n## The JSON\n`));
  assert.throws(() => readDocs(dir, OPTS), says);
  rmSync(dir, { recursive: true });
});

test("a file that nav.json doesn't list stops the build, and so does one that it lists and isn't there", () => {
  let dir = changed((d) => writeFileSync(join(d, "extra.md"), "# Extra\n"));
  assert.throws(() => readDocs(dir, OPTS), /extra\.md/);
  rmSync(dir, { recursive: true });
  dir = changed((d) => rmSync(join(d, "scan.md")));
  assert.throws(() => readDocs(dir, OPTS), /scan\.md/);
  rmSync(dir, { recursive: true });
});

test("HTML and template code in the text are shown, not run", () => {
  const cell = html("diff").querySelectorAll("td")[1];
  assert.equal(cell.querySelector("b"), null);
  assert.equal(cell.text.replace(/&lt;/g, "<").replace(/&gt;/g, ">"), "<b>Not bold</b> {{ site.url }} {% raw %}");
});

test("a block of commands is a list, each with Copy and what it does", () => {
  const list = html("diff").querySelector(".cmds");
  assert.deepEqual(list.querySelectorAll("li").map((li) => [li.querySelector("code").text.replace(/&quot;/g, '"'), li.querySelector("p")?.text]), [
    ['trailsbi diff "D:\\Reports\\Sales"', "the project, with its last saved run"],
    ['trailsbi diff "D:\\Production" "D:\\Test"', "two folders"],
  ]);
  for (const b of html("diff").querySelectorAll(".copy")) assert.ok(html("diff").querySelector(`code[id="${b.getAttribute("data-copy")}"]`));
});

test("one command has Copy, and other code is a block that scrolls", () => {
  assert.equal(html("diff").querySelectorAll(".cmds").length, 2);
  assert.equal(html("scan").querySelectorAll(".cmds").length, 0);
  assert.equal(html("scan").querySelector("pre").getAttribute("tabindex"), "0");
  assert.equal(html("diff").querySelector("table").parentNode.getAttribute("class"), "table-wrap");
});

test("search has the text of every section, with where it is", () => {
  const found = docs.search.filter((s) => s.x.includes("wombats"));
  assert.deepEqual(found.map((s) => [s.t, s.h, s.u]), [["Compare versions", "Two folders", "/docs/diff/#two-folders-1"]]);
  assert.ok(found[0].x.includes("wombats & kangaroos"), "text as it's read, not as HTML");
  assert.ok(docs.search.some((s) => s.u === "/setup/" && s.t === "Install"));
  assert.ok(docs.search.some((s) => s.u === "/docs/diff/" && s.x.includes('trailsbi diff "D:\\Reports\\Sales"')));
});

test("a trailsbi without docs has none", () => {
  const dir = changed((d) => rmSync(d, { recursive: true }));
  assert.deepEqual(readDocs(dir, OPTS), { pages: [], sections: [], search: [], home: [], linked: [], order: [], rules: [], ruleIndex: [] });
  rmSync(dir, { recursive: true });
});

test("with docs, the site has the pages, the menu entries, the index and the sitemap entries", () => {
  const { out, r, read, has } = build(FIXTURE);
  assert.equal(r.status, 0, r.stderr);
  for (const f of ["docs/index.html", "docs/diff/index.html", "docs/scan/index.html", "docs/search.json"]) assert.ok(has(f), f);
  const d = parse(read("docs/diff/index.html"));
  assert.equal(d.querySelector("title").text, "Compare versions | TrailsBI docs for Power BI");
  assert.equal(d.querySelector("h1").text, "Compare versions");
  assert.equal(d.querySelector(".docs-nav a[aria-current=page]").getAttribute("href"), "/docs/diff/");
  assert.equal(d.querySelector("header.top .tb-topnav__links a[aria-current=page]").getAttribute("href"), "/docs/");
  assert.deepEqual(d.querySelectorAll(".docs-toc a").map((a) => a.getAttribute("href")), ["#two-folders", "#two-folders-1"]);
  assert.equal(d.querySelector(".docs-next").getAttribute("href"), "/docs/scan/");
  for (const f of ["docs/index.html", "docs/diff/index.html"]) assert.doesNotMatch(parse(read(f)).querySelector(".docs-main").text, /2\.0\.0/, `${f} names a version`);
  assert.ok(d.querySelector("td").text.includes("a|b"));
  assert.ok(d.querySelector(".docs-body").text.includes("{{ site.url }}"), "the text went through the template engine");
  assert.ok(parse(read("index.html")).querySelectorAll(".foot a").some((a) => a.getAttribute("href") === "/docs/"));
  const home = parse(read("docs/index.html"));
  for (const u of ["/setup/", "/docs/diff/"]) assert.ok(home.querySelector(`.docs-main a[href="${u}"]`), u);
  for (const u of ["/docs/", "/docs/diff/", "/docs/scan/"]) {
    assert.ok(read("sitemap.xml").includes(`<loc>https://trailsbi.com${u}</loc>`), u);
    assert.ok(read("llms.txt").includes(`https://trailsbi.com${u})`), u);
  }
  assert.deepEqual(JSON.parse(read("docs/search.json")), docs.search);
  assert.ok(!read("sitemap.xml").includes("search.json"));
  rmSync(out, { recursive: true });
});

// The docs home as its board lays it out (design decision, 2 Jan 2027): the title and a line, the search, then every
// section of nav.json as text cards, every page of it, and no menu beside it.
test("docs home: title, a line and the search on top, then every section as text cards", () => {
  const dir = changed((d) => {
    const nav = JSON.parse(readFileSync(join(d, "nav.json"), "utf8"));
    nav.sections.push({ name: "Reference", home: "list", pages: [{ title: "T", url: "/trust/", description: "About T" }] });
    nav.sections.push({ name: "Help", pages: [{ title: "Support", url: "/support/", description: "x" }] });
    writeFileSync(join(d, "nav.json"), JSON.stringify(nav));
  });
  const { out, r, read } = build(dir);
  assert.equal(r.status, 0, r.stderr);
  const home = parse(read("docs/index.html"));
  assert.deepEqual(home.querySelectorAll(".docs-main section").map((s) => [s.querySelector("h2").text, s.querySelectorAll(".docs-cards > li").map((c) => [c.querySelector("h3 a").getAttribute("href"), c.querySelector("p").text])]), [
    ["Get started", [["/setup/", docsOf(dir).sections[0].pages[0].description]]],
    ["Guides", docsOf(dir).sections[1].pages.map((p) => [p.url, p.description])],
    ["Reference", [["/trust/", "About T"]]],
    ["Help", [["/support/", "x"]]],
  ]);
  assert.equal(home.querySelectorAll(".docs-cards svg").length, 0, "a card still has a drawing");
  assert.equal(home.querySelector("h1").text, "Docs");
  assert.ok(home.querySelector(".lede"), "no line under the title");
  assert.equal(home.querySelector(".docs-nav"), null, "the docs home has the menu");
  const inside = home.querySelector(".docs-main").innerHTML;
  assert.ok(inside.indexOf('id="docs-search"') > 0 && inside.indexOf('id="docs-search"') < inside.indexOf("docs-cards"), "the search isn't on top");
  for (const id of ["docs-search", "docs-results", "docs-status"]) assert.equal(home.querySelectorAll(`[id="${id}"]`).length, 1, id);
  assert.ok(home.querySelectorAll("header.top a").some((a) => a.getAttribute("href") === "/docs/"));
  const diff = parse(read("docs/diff/index.html"));
  assert.ok(diff.querySelector(".docs-left #docs-search"), "a page has the search in its menu");
  assert.ok(!diff.querySelectorAll(".docs-nav a").some((a) => a.getAttribute("href") === "/docs/"), "Home is still in the menu");
  assert.ok(diff.querySelectorAll(".docs-nav a").some((a) => a.getAttribute("href") === "/support/"), "Help isn't in the menu");
  rmSync(out, { recursive: true });
  rmSync(dir, { recursive: true });
});

test("search engines: every docs page may be indexed, says what it is, and is dated by its release", () => {
  const { out, r, read } = build(FIXTURE);
  assert.equal(r.status, 0, r.stderr);
  assert.doesNotMatch(read("robots.txt"), /Disallow/);
  const xml = read("sitemap.xml"), home = parse(read("docs/index.html")), titles = [];
  for (const p of [{ url: "/docs/", title: "TrailsBI docs" }, ...docs.pages]) {
    const d = parse(read(p.url.slice(1) + "index.html"));
    const at = (s, a) => d.querySelector(s)?.getAttribute(a);
    assert.equal(d.querySelector('meta[name="robots"]'), null, p.url);
    assert.equal(at('link[rel="canonical"]', "href"), "https://trailsbi.com" + p.url);
    titles.push(d.querySelector("title").text);
    assert.match(titles.at(-1), /Power BI/, p.url);
    assert.ok(titles.at(-1).startsWith(p.title) && titles.at(-1).length <= 65, titles.at(-1));
    assert.ok(xml.includes(`<loc>https://trailsbi.com${p.url}</loc><lastmod>2027-01-05</lastmod>`), `${p.url}: its date in the sitemap`);
    assert.ok(home.querySelectorAll("a").some((a) => a.getAttribute("href") === p.url), `${p.url}: no link from the docs home`);
    assert.equal(d.querySelectorAll("h1").length, 1, p.url);
    const ld = d.querySelectorAll('script[type="application/ld+json"]').map((s) => JSON.parse(s.text));
    assert.deepEqual(ld.find((b) => b["@type"] === "BreadcrumbList").itemListElement.map((i) => i.item).at(-1), "https://trailsbi.com" + p.url);
    if (p.url === "/docs/") continue;
    const article = ld.find((b) => b["@type"] === "TechArticle");
    assert.deepEqual([article.headline, article.url, article.dateModified, article.description], [p.title, "https://trailsbi.com" + p.url, "2027-01-05", p.description]);
    assert.ok(read("llms.txt").includes(`[${p.title}](https://trailsbi.com${p.url}): ${p.description}`), p.url);
  }
  assert.equal(new Set(titles).size, titles.length, "two pages have one title");
  rmSync(out, { recursive: true });
});

test("docs drawings: plain SVG without inline styles or colours, and no id twice", () => {
  const all = Object.keys(DOCS_ART).map(docsArt);
  for (const svg of all) assert.doesNotMatch(svg, /style=|#[0-9a-f]{3,6}"|<script|href=/i);
  const ids = all.flatMap((s) => [...s.matchAll(/\sid="([^"]+)"/g)].map((m) => m[1]));
  assert.equal(new Set(ids).size, ids.length);
});

test("a page of the site that the menu lists has the menu too, with the page marked; other pages don't", () => {
  const { out, r, read } = build(FIXTURE);
  assert.equal(r.status, 0, r.stderr);
  const setup = parse(read("setup/index.html"));
  assert.equal(setup.querySelector(".docs-nav a[aria-current=page]").getAttribute("href"), "/setup/");
  assert.ok(setup.querySelector('link[href="/assets/css/site-pages-docs.css"]') && setup.querySelector('script[src="/assets/js/docs.js"]'));
  assert.equal(setup.querySelectorAll("h1").length, 1);
  for (const f of ["support/index.html", "feedback/index.html", "404.html"]) assert.equal(parse(read(f)).querySelector(".docs-nav"), null, f);
  rmSync(out, { recursive: true });
});

test("a drawing that isn't there stops the build", () => {
  const dir = changed((d) => writeFileSync(join(d, "nav.json"), readFileSync(join(d, "nav.json"), "utf8").replace('"art": "diff"', '"art": "nope"')));
  assert.throws(() => readDocs(dir, OPTS), /nope/);
  rmSync(dir, { recursive: true });
});

test("without docs, the site builds and nothing links to them", () => {
  const dir = changed((d) => rmSync(d, { recursive: true }));
  const { out, r, read, has } = build(dir);
  assert.equal(r.status, 0, r.stderr);
  assert.ok(!has("docs"));
  for (const f of ["index.html", "setup/index.html", "sitemap.xml", "llms.txt"]) assert.doesNotMatch(read(f), /(["(]|\.com)\/docs\//, f);
  rmSync(out, { recursive: true });
  rmSync(dir, { recursive: true });
});

test("every docs page of this build has the menu, the search and one title", { skip: !exists("/docs/") }, () => {
  for (const u of pages().filter((x) => x.startsWith("/docs/"))) {
    const d = page(u);
    assert.ok((u === "/docs/" || d.querySelector(".docs-nav")) && d.querySelector("#docs-search"), u);
    assert.equal(d.querySelectorAll("h1").length, 1, u);
  }
});
