import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { exists, page } from "./helpers.mjs";

const nav = JSON.parse(readFileSync(new URL("../src/_data/nav.json", import.meta.url), "utf8"));
const site = JSON.parse(readFileSync(new URL("../src/_data/site.json", import.meta.url), "utf8"));
const CSP = "default-src 'self'; img-src 'self' data: https://trailsbi.goatcounter.com; style-src 'self'; script-src 'self'; connect-src 'self' https://trailsbi.goatcounter.com; base-uri 'self'; form-action 'none'; frame-src 'self' https://www.youtube-nocookie.com";
const DOCS = exists("/docs/"); // the release may have no docs yet
const TRADEMARK = "Power BI is a trademark of Microsoft. TrailsBI is not affiliated with or endorsed by Microsoft.";

test("header links follow nav.json and include Install", () => {
  const header = page("/support/").querySelector("header.top");
  assert.ok(header, "no header.top");
  const links = header.querySelectorAll("nav a").map((a) => a.getAttribute("href"));
  assert.deepEqual(links, nav.filter((n) => !n.right && (!n.docs || DOCS)).map((n) => n.href));
  assert.deepEqual(links, ["/scan/", "/lineage/", "/diff/"], "the three components, and no Samples (they are Lineage samples, linked from the footer and /lineage/)");
  for (const gone of ["/problems/"]) assert.ok(!header.querySelectorAll("a").some((a) => a.getAttribute("href") === gone), `${gone} is still in the header`);
  const install = header.querySelectorAll("a").find((a) => a.text.trim() === "Install");
  assert.equal(install?.getAttribute("href"), "/setup/");
});

test("header: Docs and Articles sit on the right, just before GitHub; the phone menu has them too", () => {
  const header = page("/support/").querySelector("header.top");
  const right = header.querySelectorAll(".right > a").map((a) => [a.text.trim(), a.getAttribute("href")]);
  assert.deepEqual(right.slice(0, DOCS ? 3 : 2), [...(DOCS ? [["Docs", "/docs/"]] : []), ["Articles", "/blog/"], ["GitHub", site.github]]);
  assert.ok(!header.querySelectorAll("nav a").some((a) => a.getAttribute("href") === "/docs/"), "Docs are still in the main menu");
  assert.ok(!header.querySelectorAll("nav a").some((a) => a.getAttribute("href") === "/blog/"), "the blog is still in the main menu");
  assert.ok(!header.text.includes("Blog"), "the header still says Blog");
  const menu = header.querySelectorAll(".menu li a").map((a) => a.text.trim());
  assert.deepEqual(menu, ["Scan", "Lineage", "Diff", ...(DOCS ? ["Docs"] : []), "Articles", "GitHub"], "phone menu: no Blog, Changelog or Install (the Install button sits beside it)");
  assert.equal(page("/blog/").querySelector(".right > a[href='/blog/']").getAttribute("aria-current"), "page");
});

test("footer has four link columns, trademark and version link", () => {
  const footer = page("/support/").querySelector("footer.foot");
  assert.ok(footer, "no footer.foot");
  const heads = footer.querySelectorAll("h2, h3, h4").map((h) => h.text.trim());
  assert.deepEqual(heads, ["Product", "Resources", "Compare", "Privacy & Trust"]);
  const cols = footer.querySelectorAll(".cols > div:not(.about)").map((c) => c.querySelectorAll("a").map((a) => a.text.trim()));
  assert.deepEqual(cols, [["Scan", "Lineage", "Diff", "Samples", "Power BI Visual", "Changelog"], ["Installation", ...(DOCS ? ["Docs"] : []), "Articles", "Feedback", "Design Partners"], ["Power BI Lineage", "Measure Killer"], ["About", "Trust", "Privacy", "Terms", "Support", "Contact"]]);
  assert.equal(footer.querySelector(".about p").text.trim(), "End-to-end Data Lineage, Model Health and AI Readiness for Power BI");
  assert.ok(footer.text.replace(/\s+/g, " ").includes(TRADEMARK));
  assert.ok(footer.querySelector('a[href="/changelog/"]'), "no version link to /changelog/");
});

test("content security policy meta is present", () => {
  const meta = page("/support/").querySelector('meta[http-equiv="Content-Security-Policy"]');
  assert.equal(meta?.getAttribute("content"), CSP);
});

test("no resources load from another origin", () => {
  const doc = page("/support/");
  const fetched = doc.querySelectorAll("link[href]").filter((l) =>
    /\b(stylesheet|preload|modulepreload|icon|apple-touch-icon|manifest)\b/.test(l.getAttribute("rel") ?? ""));
  for (const el of [...doc.querySelectorAll("script[src], img[src], source[src], iframe"), ...fetched]) {
    const url = el.getAttribute("src") ?? el.getAttribute("href") ?? "";
    assert.ok(!/^(https?:)?\/\//.test(url), `external resource: ${el.tagName} ${url}`);
  }
});

// The user, 8 Dec 2026: the browser's black triangles on folding sections looked broken. A small grey
// chevron that turns when open, as in the TrailsBI pages; the header's menu keeps its own look.
test("folding sections open with a small grey chevron, not the browser's triangle", () => {
  const css = readFileSync(new URL("../src/assets/css/base.css", import.meta.url), "utf8");
  assert.match(css, /(^|[}\s])summary \{[^}]*list-style: none/, "the browser's triangle is still drawn");
  assert.match(css, /summary::-webkit-details-marker \{ display: none; \}/, "Safari's triangle is still drawn");
  assert.match(css, /(^|[}\s])summary::before \{[^}]*var\(--muted\)[^}]*rotate\(-45deg\)/, "no grey chevron");
  assert.match(css, /details\[open\] > summary::before \{[^}]*rotate\(45deg\)/, "the chevron does not turn when open");
  assert.match(css, /\.menu summary::before \{ content: none; \}/, "the header's menu gets a chevron too");
});
