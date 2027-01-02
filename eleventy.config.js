// Eleventy configuration for trailsbi.com. Input src/, output _site/.
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import * as entities from "./lib/entities.js";
import { dirname, join, resolve } from "node:path";
import pluginRss from "@11ty/eleventy-plugin-rss";
import yaml from "js-yaml";
import markdownIt from "markdown-it";
import { jsonldFor } from "./lib/jsonld.js";
import { releaseChanges } from "./lib/changelog.js";
import { lastChanged, readDocs } from "./lib/docs.js";
import { docsArt } from "./lib/docs-art.js";
import { lineageArt } from "./lib/lineage-art.js";
import release from "./src/_data/release.js";
import { bundleName, bundles } from "./lib/css-bundles.js";
import { externalLinks } from "./lib/external-links.js";
import { headlineStops } from "./lib/headline-stops.js";
import { phoneImages } from "./lib/phone-images.js";
import { llmsSections } from "./lib/llms.js";
import { htmlToMarkdown, markdownUrl } from "./lib/markdown-copy.js";

const esc = (t) => String(t).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");

export default function (eleventyConfig) {
  // Files copied as they are. samples/live holds generated TrailsBI reports and must stay byte-identical.
  for (const p of [
    "src/samples/live",
    "src/img",
    "src/assets/fonts",
    "src/assets/js",
    "src/assets/css",
    "src/favicon.svg",
    "src/apple-touch-icon.png",
    "src/og.jpg",
    "src/CNAME",
  ]) {
    eleventyConfig.addPassthroughCopy(p);
  }
  eleventyConfig.addPassthroughCopy("src/samples/img");
  // Microsoft's Competitive Marketing Analysis sample as a Power BI project, for the AI agent install steps (1 Jan 2027).
  eleventyConfig.addPassthroughCopy("src/samples/competitive-marketing-analysis.zip");

  // Drafts are built only with DRAFTS=1, so they never reach the live site.
  eleventyConfig.addPreprocessor("drafts", "*", (data) => {
    if (data.draft && process.env.DRAFTS !== "1") return false;
  });

  eleventyConfig.addPlugin(pluginRss);
  eleventyConfig.addNunjucksGlobal("jsonldFor", jsonldFor);
  // The docs of the same trailsbi checkout as the changelog. Empty when it has none, and then nothing links to them.
  eleventyConfig.addGlobalData("docs", () => {
    const site = JSON.parse(readFileSync(new URL("./src/_data/site.json", import.meta.url), "utf8"));
    const dir = process.env.TRAILSBI_DIR ?? "../trailsbi";
    return readDocs(resolve(dir), { github: site.github, version: release().version, site: site.url });
  });
  eleventyConfig.addDataExtension("yml,yaml", (contents) => yaml.load(contents));

  // Markdown for strings that come from data (the tool's CHANGELOG), and small list helpers.
  const md = markdownIt({ html: false, linkify: true });
  eleventyConfig.addFilter("releaseChanges", releaseChanges);
  eleventyConfig.addFilter("entCause", entities.cause);
  eleventyConfig.addFilter("entWhere", entities.where);
  eleventyConfig.addFilter("entObject", entities.object);
  eleventyConfig.addFilter("entFinding", entities.finding);
  eleventyConfig.addFilter("withCode", (changes = []) => changes.filter((c) => c.code && c.code.length));
  eleventyConfig.addFilter("md", (text = "") => md.render(text));
  eleventyConfig.addFilter("firstLine", (text = "") => {
    const line = text.split("\n").find((l) => l.trim().startsWith("- ")) || "";
    return line.replace(/^-\s*/, "").replace(/\*\*/g, "").replace(/`/g, "").trim();
  });
  eleventyConfig.addFilter("head", (arr = [], n = 1) => arr.slice(0, n));
  // A tool's title with the words it finds in a <span class="find"> each (the Scan page's title, 9 Dec 2026);
  // a word not in the text fails the build.
  eleventyConfig.addFilter("markFinds", (text = "", words = []) => {
    let html = esc(text);
    for (const w of words ?? []) {
      const e = esc(w);
      if (!html.includes(e)) throw new Error(`"${w}" is not in "${text}"`);
      html = html.replace(e, `<span class="find">${e}</span>`);
    }
    return html;
  });
  eleventyConfig.addFilter("cssBundle", bundleName);
  // The components whose page lists this problem page (src/_data/components.json), for its "Answered by" line.
  eleventyConfig.addFilter("answeredBy", (components, url) => (components ?? []).filter((c) => c.problems.includes(url)));
  eleventyConfig.addGlobalData("cssBundles", bundles);
  eleventyConfig.addTransform("phoneImages", function (content) {
    return (this.page.outputPath || "").endsWith(".html") ? phoneImages(content, resolve("src")) : content;
  });
  // Links that leave the site open in a new tab (lib/external-links.js).
  eleventyConfig.addTransform("externalLinks", function (content) {
    return (this.page.outputPath || "").endsWith(".html") ? externalLinks(content) : content;
  });
  // A display headline's full stops sit against their word (lib/headline-stops.js).
  eleventyConfig.addTransform("headlineStops", function (content) {
    return (this.page.outputPath || "").endsWith(".html") ? headlineStops(content) : content;
  });

  // {% quote "id" %}: a verified quote from src/_data/quotes.json. Unknown or unverified ids fail the build.
  const quotesFile = new URL("./src/_data/quotes.json", import.meta.url);
  // {% quote "id", true %}: the short form for question cards, the source only (no date, no link).
  // {% quote "id", true, ["a phrase"] %}: and the words to highlight (home's stack of question cards).
  // Each phrase becomes a <mark class="hl"> with one span per word; a phrase not in the quote fails the build.
  eleventyConfig.addShortcode("quote", (id, card = false, highlight = []) => {
    const quotes = JSON.parse(readFileSync(quotesFile, "utf8"));
    const q = quotes[id];
    if (!q) throw new Error(`Unknown quote id "${id}" (add it to src/_data/quotes.json from the verification checklist)`);
    if (!["OK", "FIX"].includes(q.status)) throw new Error(`Quote "${id}" is not verified (status ${q.status})`);
    const src = card ? `${esc(q.source)}.` : `${esc(q.source)}, ${esc(q.date)}. <a href="${esc(q.url)}">Read the thread</a>`;
    let text = esc(q.text);
    for (const phrase of highlight ?? []) {
      const p = esc(phrase), at = text.indexOf(p);
      if (at < 0) throw new Error(`Quote "${id}" has no "${phrase}" to highlight (highlights must be the quote's own words)`);
      const words = p.split(/\s+/).map((w) => `<span class="w">${w}</span>`).join(" ");
      text = `${text.slice(0, at)}<mark class="hl">${words}</mark>${text.slice(at + p.length)}`;
    }
    return `<blockquote class="quote"><p>“${text}”</p><cite>${src}</cite></blockquote>`;
  });
  // {% lineageArt "id" %}: a line drawing of lineage from lib/lineage-art.js.
  eleventyConfig.addShortcode("lineageArt", (id) => lineageArt(id));
  // {% docsArt "id" %}: the drawing on a card of the docs home, from lib/docs-art.js.
  eleventyConfig.addShortcode("docsArt", (id) => docsArt(id));
  // JSON for a <script type="application/ld+json"> block, safe against "</script>".
  eleventyConfig.addFilter("ldjson", (obj) => JSON.stringify(obj).replace(/</g, "\\u003c"));
  // Article helpers: ids on body <h2>s, the list of those headings, and reading time.
  const slug = (t) => t.toLowerCase().replace(/<[^>]+>/g, "").replace(/&[a-z#0-9]+;/g, "").replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
  eleventyConfig.addFilter("headingIds", (html = "") =>
    html.replace(/<h2>([\s\S]*?)<\/h2>/g, (_, inner) => `<h2 id="${slug(inner)}">${inner}</h2>`));
  eleventyConfig.addFilter("headings", (html = "") =>
    [...html.matchAll(/<h2 id="([^"]+)">([\s\S]*?)<\/h2>/g)].map((m) => ({ id: m[1], text: m[2].replace(/<[^>]+>/g, "") })));
  eleventyConfig.addFilter("readingTime", (html = "") =>
    Math.max(1, Math.round(html.replace(/<[^>]+>/g, " ").split(/\s+/).filter(Boolean).length / 220)));
  eleventyConfig.addFilter("readableDate", (d) => {
    const date = d instanceof Date ? d : new Date(d + "T00:00:00Z");
    return date.toLocaleDateString("en-GB", { day: "numeric", month: "long", year: "numeric", timeZone: "UTC" });
  });
  // A site file's last change in git (the docs' Updated date), and the page before and after one in the docs' menu.
  eleventyConfig.addFilter("siteUpdated", (inputPath = "") => lastChanged(".", inputPath.replace(/^\.\//, "")));
  eleventyConfig.addFilter("menuAround", (order = [], url = "") => {
    const i = order.findIndex((o) => o.url === url);
    return i < 0 ? { prev: null, next: null } : { prev: order[i - 1] ?? null, next: order[i + 1] ?? null };
  });
  eleventyConfig.addFilter("isoDate", (d) => {
    const date = d instanceof Date ? d : new Date(d);
    return date.toISOString().slice(0, 10);
  });
  // Pages that belong in the sitemap and llms.txt: built, not drafts, not excluded, not the 404 page.
  eleventyConfig.addFilter("listed", (items) =>
    items.filter((i) => i.url && !i.data.draft && !i.data.eleventyExcludeFromCollections && i.url !== "/404.html"),
  );
  eleventyConfig.addFilter("llmsSections", llmsSections);

  // A Markdown copy of each listed page, for agents (lib/markdown-copy.js). A page's head links its copy
  // (partials/head.njk); after the build, each page with that link gets its copy written where it points.
  eleventyConfig.addFilter("markdownUrl", markdownUrl);
  eleventyConfig.on("eleventy.after", ({ dir, results }) => {
    const site = JSON.parse(readFileSync(new URL("./src/_data/site.json", import.meta.url), "utf8"));
    for (const r of results ?? []) {
      if (!r.outputPath?.endsWith(".html")) continue;
      const href = /<link rel="alternate" type="text\/markdown" href="([^"]+)">/.exec(r.content)?.[1];
      if (!href) continue;
      const file = join(dir.output, href);
      mkdirSync(dirname(file), { recursive: true });
      writeFileSync(file, htmlToMarkdown(r.content, { url: r.url, site: site.url }));
    }
  });

  return {
    dir: { input: "src", output: "_site", includes: "_includes", data: "_data" },
    templateFormats: ["njk", "md"],
    markdownTemplateEngine: "njk",
    htmlTemplateEngine: "njk",
  };
}
