// Each page loads one stylesheet, so a phone waits for one file, not four or five. It's made from
// trailsbi.css, tokens.css, base.css and components.css, then the page's extraCss in order. src/css-bundles.njk
// writes one for each mix of extraCss the pages use (the cssBundles data), and the cssBundle filter names it.
import { readFileSync } from "node:fs";

const COMMON = ["trailsbi.css", "tokens.css", "base.css", "components.css"]; // trailsbi.css: the 2.0 design system, shared with the tool
const MIXES = [[], ["home.css"], ["pages.css"], ["docs.css"], ["pages.css", "docs.css"], ["pages.css", "live.css"], ["pages.css", "live.css", "docs.css"]]; // the last: Changelog and Support, live pages that keep the docs menu (the user, 9 Dec 2026)

export const bundleName = (extra = []) => ["site", ...extra.map((s) => s.replace(/\.css$/, ""))].join("-");

export function bundles() {
  const read = (f) => readFileSync(new URL(`../src/assets/css/${f}`, import.meta.url), "utf8").replace(/\r\n/g, "\n").replace(/\/\*[\s\S]*?\*\//g, "").replace(/\n\s*\n+/g, "\n").trim(); // the comments stay in src/
  return MIXES.map((extra) => ({ name: bundleName(extra), css: [...COMMON, ...extra].map(read).join("\n\n") + "\n" }));
}
