import { markdownUrl } from "./markdown-copy.js";

// Groups the listed pages into the sections of /llms.txt (https://llmstxt.org), in the order an agent
// should read them. A page that fits no section goes under "More", so a new kind of page is never lost.
// "Optional" is last: the llms.txt convention says an agent with little room can skip it.
const SECTIONS = [
  ["Tools", (i) => i.url === "/" || i.url === "/setup/" || i.inputPath.endsWith("/components.njk") || i.url.startsWith("/lineage/")],
  ["Power BI questions", (i) => /\/src\/(problems|compare)\//.test(i.inputPath.replace(/\\/g, "/").replace(/^\.\//, "/"))],
  ["Docs", (i) => i.url.startsWith("/docs/")],
  ["Rules", (i) => i.url.startsWith("/rules/")],
  ["Design partners", (i) => i.url === "/design-partners/"],
  ["Articles", (i) => i.url.startsWith("/blog/")],
  ["About the project", (i) => ["/about/", "/changelog/", "/trust/", "/support/", "/feedback/", "/privacy/", "/terms/"].includes(i.url)],
];
const OPTIONAL = ["Optional", (i) => i.url.startsWith("/samples/")];

// Pages that lead their section, in this order; the rest keep the collection's order.
const FIRST = ["/", "/lineage/", "/scan/", "/diff/", "/setup/", "/problems/", "/docs/", "/rules/", "/blog/"];
const rank = (p) => (FIRST.includes(p.url) ? FIRST.indexOf(p.url) : FIRST.length);

const title = (i) => String(i.data.question || i.data.title || i.url).replace(/\s*\|\s*TrailsBI$/, "");

/** [{ name, pages: [{ title, url, description, markdown }] }] for the listed pages, empty sections left out. */
export function llmsSections(items = []) {
  const rules = [...SECTIONS, ["More", () => true], OPTIONAL];
  const out = rules.map(([name]) => ({ name, pages: [] }));
  for (const i of items) {
    // Samples go to Optional before the catch-all can take them.
    const at = OPTIONAL[1](i) ? rules.length - 1 : rules.findIndex(([, test]) => test(i));
    // Every listed page has a Markdown copy (lib/markdown-copy.js) when it's built as HTML.
    const markdown = String(i.outputPath || "").endsWith(".html") ? markdownUrl(i.url) : "";
    out[at].pages.push({ title: title(i), url: i.url, description: i.data.description || "", markdown });
  }
  for (const s of out) s.pages = s.pages.map((p, n) => [p, n]).sort(([a, n], [b, m]) => rank(a) - rank(b) || n - m).map(([p]) => p);
  return out.filter((s) => s.pages.length);
}
