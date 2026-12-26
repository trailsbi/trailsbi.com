// The Markdown copy of each page, for agents (lib/markdown-copy.js), and the head links that point agents to
// the sitemap and llms.txt (Adnaan, 26 Dec 2026).
import { test } from "node:test";
import assert from "node:assert/strict";
import { existsSync, readFileSync } from "node:fs";
import { page, pages, raw, fileFor } from "./helpers.mjs";
import { markdownUrl, htmlToMarkdown } from "../lib/markdown-copy.js";

const listed = () => [...raw("/sitemap.xml").toString().matchAll(/<loc>https:\/\/trailsbi\.com([^<]*)<\/loc>/g)].map((m) => m[1]);

test("a page's copy is its address without the last slash, with .md", () => {
  assert.equal(markdownUrl("/"), "/index.md");
  assert.equal(markdownUrl("/docs/commands/"), "/docs/commands.md");
  assert.equal(markdownUrl("/samples/live/x.html"), "/samples/live/x.md");
});

test("every listed page links its Markdown copy, and the copy is there", () => {
  for (const u of listed()) {
    const href = page(u).querySelector('link[rel="alternate"][type="text/markdown"]')?.getAttribute("href");
    assert.equal(href, markdownUrl(u), `${u}: no link to its Markdown copy`);
    assert.ok(existsSync(fileFor(href)), `${u}: ${href} wasn't written`);
  }
});

test("pages that aren't listed have no Markdown copy", () => {
  assert.ok(!page("/404.html").querySelector('link[type="text/markdown"]'));
  assert.ok(!existsSync(fileFor("/404.md")));
});

test("a copy holds the page's text with one title, and none of the site's menus", () => {
  for (const u of listed()) {
    const md = readFileSync(fileFor(markdownUrl(u)), "utf8");
    const prose = md.replace(/^ *```[\s\S]*?^ *```/gm, "");
    assert.equal(prose.match(/^# /gm)?.length, 1, `${markdownUrl(u)}: not one title`);
    assert.ok(md.trimEnd().endsWith(`This page on the web: https://trailsbi.com${u}`), `${markdownUrl(u)}: no address`);
    assert.ok(!/Docs menu|On this page|Skip to content/.test(md), `${markdownUrl(u)}: has the site's menus`);
    assert.ok(!/(^|[^\\])<[a-z][^>]*>/im.test(prose.replace(/`[^`\n]*`/g, "")), `${markdownUrl(u)}: has HTML`);
  }
  const setup = readFileSync(fileFor("/setup.md"), "utf8");
  assert.match(setup, /^`pip install trailsbi`$/m);
});

test("llms.txt names each page's Markdown copy", () => {
  const txt = raw("/llms.txt").toString();
  for (const u of listed()) assert.ok(txt.includes(`([Markdown](https://trailsbi.com${markdownUrl(u)}))`), `llms.txt: ${u}`);
});

test("every page's head points to the sitemap and llms.txt", () => {
  for (const u of pages()) {
    const doc = page(u);
    assert.equal(doc.querySelector('link[rel="sitemap"]')?.getAttribute("href"), "/sitemap.xml", u);
    assert.equal(doc.querySelector('link[rel="describedby"]')?.getAttribute("href"), "/llms.txt", u);
  }
});

test("the converter keeps lists, code, tables and links, and leaves out buttons and hidden parts", () => {
  const md = htmlToMarkdown(
    `<title>T | TrailsBI</title><main><p>Run <code>a</code> &amp; <a href="/x/">see</a>.</p><button>Copy</button>` +
      `<div aria-hidden="true">art</div><ol><li>One</li><li>Two</li></ol>` +
      `<table><thead><tr><th>A</th><th>B</th></tr></thead><tbody><tr><td>1</td><td>x | y</td></tr></tbody></table>` +
      `<pre><code>line &lt;1&gt;\n  line 2</code></pre></main>`,
    { url: "/p/" },
  );
  assert.equal(
    md,
    "# T\n\nRun `a` & [see](https://trailsbi.com/x/).\n\n1. One\n2. Two\n\n| A | B |\n| --- | --- |\n| 1 | x \\| y |\n\n" +
      "```\nline <1>\n  line 2\n```\n\nThis page on the web: https://trailsbi.com/p/\n",
  );
});
