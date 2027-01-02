import { test } from "node:test";
import assert from "node:assert/strict";
import { page, pages, raw, exists } from "./helpers.mjs";

const SAMPLES = { cma: "competitive-marketing-analysis", hr: "human-resources", rs: "regional-sales",
  ra: "retail-analysis", ss: "store-sales", ws: "multiple-workspaces" };

test("samples page intro says what the samples are and what opening one shows", () => {
  assert.equal(page("/samples/").querySelector("h1 + .lede").text.trim(), "TrailsBI pages built from Microsoft's public Power BI samples. Open one to see what TrailsBI writes, without installing anything.");
});

// Samples as the Samples board lays them out (design decision, 2 Jan 2027): a card per sample, its picture on top,
// with links to its Scan, Lineage and Diff pages (Multiple Workspaces has no Diff).
test("samples page: a card per sample with its picture and links to its Scan, Lineage and Diff pages", () => {
  const boxes = page("/samples/").querySelectorAll("main .s-cards > li.s-card");
  assert.equal(boxes.length, Object.keys(SAMPLES).length);
  for (const [k, b] of boxes.entries()) {
    const [id, slug] = Object.entries(SAMPLES)[k], base = `/samples/${slug}/`;
    const img = b.querySelector(".s-shot img");
    assert.match(img.getAttribute("src"), /^\/samples\/img\/.+-800\.jpg$/);
    assert.ok(exists(img.getAttribute("src")), img.getAttribute("src"));
    for (const a of ["alt", "width", "height"]) assert.ok(img.getAttribute(a) !== null, `card image ${a}`);
    assert.ok(b.querySelector(".s-text h2 + .s-lede"), "no summary under the title");
    const links = b.querySelectorAll(".s-links a").map((a) => [a.text.replace(/\s*→$/, "").trim(), a.getAttribute("href")]);
    const want = [["Scan", `${base}scan/`], ["Lineage", `${base}lineage/`], ...(id === "ws" ? [] : [["Diff", `${base}diff/`]])];
    assert.deepEqual(links, want, slug);
  }
});

test("sample pages don't show the Reports visuals detail view", () => {
  for (const slug of Object.values(SAMPLES)) {
    const main = page(`/samples/${slug}/lineage/`).querySelector("main");
    assert.ok(!/Visuals Detail View/.test(main.text), `${slug}: still shows the visuals detail view`);
    assert.equal(main.querySelectorAll('img[src$="-visuals.jpg"]').length, 0, `${slug}: still has the visuals screenshot`);
  }
});

test("each sample has its own page with the live report, findings and every view", () => {
  for (const [id, slug] of Object.entries(SAMPLES)) {
    const doc = page(`/samples/${slug}/lineage/`);
    const main = doc.querySelector("main");
    assert.ok(main.querySelectorAll("a").some((a) => a.getAttribute("href") === `/samples/live/${id}.html`), `${slug}: no live link`);
    assert.ok(main.querySelectorAll("figure img").length >= 3, `${slug}: views missing`);
    for (const img of main.querySelectorAll("figure img")) assert.match(img.getAttribute("src"), /^\/samples\/img\//);
    const crumbs = doc.querySelectorAll('script[type="application/ld+json"]').map((s) => JSON.parse(s.text)).find((b) => b["@type"] === "BreadcrumbList");
    assert.deepEqual(crumbs.itemListElement.map((e) => e.name).slice(-2), ["Samples", `${main.querySelector("h1").text.trim()}: Lineage`]);
  }
});

// Each sample has a page per tool (the user, 9 Dec 2026): what the sample is, a switch between its pages,
// then its Lineage views with a button to the report, or its Scan or Diff report embedded.
test("each sample's Scan and Diff pages embed their report under the sample's description", () => {
  for (const [id, slug] of Object.entries(SAMPLES)) {
    for (const tool of id === "ws" ? ["scan"] : ["scan", "diff"]) {
      const main = page(`/samples/${slug}/${tool}/`).querySelector("main"), report = `/samples/live/${id}-${tool}.html`;
      assert.ok(main.querySelector(".sample-intro h1 + .lede"), `${slug} ${tool}: no description`);
      assert.equal(main.querySelector("iframe.sample-frame")?.getAttribute("src"), report, `${slug} ${tool}: no embedded report`);
      assert.ok(main.querySelector("iframe.sample-frame").getAttribute("title"), `${slug} ${tool}: the frame has no title`);
      assert.equal(main.querySelectorAll("a.btn").length, 0, `${slug} ${tool}: a report button on a page that embeds the report`);
      assert.ok(exists(report), `${report} is not built`);
      assert.equal(main.querySelector(".sample-switch [aria-current]").text.trim().toLowerCase(), tool);
    }
    assert.equal(exists(`/samples/${slug}/diff/`), id !== "ws", `${slug}: a Diff page where there should${id === "ws" ? "n't" : ""} be one`);
    const lineage = page(`/samples/${slug}/lineage/`).querySelector("main");
    const moved = page(`/samples/${slug}/`); // the old address sends browsers and search engines to Lineage
    assert.match(moved.querySelector('meta[http-equiv="refresh"]')?.getAttribute("content") ?? "", new RegExp(`url=/samples/${slug}/lineage/$`));
    assert.equal(moved.querySelector('link[rel="canonical"]').getAttribute("href"), `https://trailsbi.com/samples/${slug}/lineage/`);
    assert.equal(moved.querySelector('meta[name="robots"]').getAttribute("content"), "noindex");
    assert.equal(lineage.querySelector(".sample-switch [aria-current]").text.trim(), "Lineage");
    assert.equal(lineage.querySelectorAll("iframe").length, 0, `${slug}: the Lineage page embeds something`);
    assert.equal(lineage.querySelectorAll(".found, .tool-sec").length, 0, `${slug}: the Lineage page still has the findings or tool sections`);
  }
});

// The installation page keeps every install route; the Windows PATH fix moved to the support page's
// "not recognized" answer (the user took it off the page, 3 Dec 2026).
test("installation page keeps every install route, and the PATH fix is on the support page", () => {
  const main = page("/setup/").querySelector("main"), t = main.toString();
  assert.equal(main.querySelector("h1").text.trim(), "Installation");
  for (const s of ["pip install trailsbi", "uv tool install trailsbi", "trailsbi.pyz"]) assert.ok(t.includes(s), `installation misses ${s}`);
  for (const s of ["is not on PATH", "path-warning", "Edit environment variables"]) assert.ok(!t.includes(s), `installation still has ${s}`);
  const answer = page("/support/").querySelectorAll("main details").find((d) => d.querySelector("summary").text.includes("is not recognized"));
  assert.ok(answer, "no 'not recognized' answer on support");
  for (const s of ["Edit environment variables for your account", "\\Scripts", "uv tool update-shell", "python -m trailsbi"]) assert.ok(answer.toString().includes(s), `the support answer misses ${s}`);
  assert.equal(answer.querySelector('a[href="/setup/"]'), null, "the support answer still sends people to the installation page for the fix");
});

test("support page links issues and private security reports", () => {
  const hrefs = page("/support/").querySelectorAll("main a").map((a) => a.getAttribute("href"));
  assert.ok(hrefs.some((h) => h.includes("/issues")));
  assert.ok(hrefs.some((h) => h.includes("/security/advisories/new")));
});

test("404 page points to home, problems and samples", () => {
  const hrefs = page("/404.html").querySelectorAll("main a").map((a) => a.getAttribute("href"));
  for (const h of ["/", "/problems/", "/samples/"]) assert.ok(hrefs.includes(h), `404 misses ${h}`);
});

test("no page outside samples/live still uses the old inline styles", () => {
  for (const u of pages()) {
    const html = raw(u.endsWith("/") ? u + "index.html" : u).toString();
    assert.ok(!/<style[\s>]/.test(html), `${u} has an inline <style>`);
  }
});

// The user, 8 Dec 2026: the page is for people who know Power BI, not Python, pip or a terminal. It
// starts with what they need first: PowerShell, a check for Python, and where to get Python with no admin
// rights; the "not recognized" fix stays on support, one click away.
test("installation starts with what a Power BI user needs first: PowerShell and Python", () => {
  const main = page("/setup/").querySelector("main");
  const h2 = main.querySelector("h1").parentNode.querySelectorAll("h2").map((h) => h.text.trim()); // the page's own, not the docs menu's
  assert.equal(h2[0], "Before you start", `the first section is ${h2[0]}`);
  assert.ok(h2.indexOf("Install") > 0);
  const before = main.querySelector(".prereq");
  assert.ok(before, "no steps before installing");
  const all = before.parentNode.text.replace(/\s+/g, " "), t = all.slice(all.indexOf("Before you start"), all.indexOf("Install With"));
  for (const s of ["PowerShell", "python --version", "Python 3.9 or later", "Microsoft Store", "Python Install Manager", "no admin rights", "pip"])
    assert.ok(t.includes(s), `the steps don't mention ${s}`);
  assert.ok(main.querySelector('a[href="/support/#not-recognized"]'), "no link to the 'not recognized' fix");
  assert.ok(page("/support/").querySelector("details#not-recognized"), "support has no #not-recognized answer");
});
