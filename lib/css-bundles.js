// Each page loads one stylesheet, so a phone waits for one file, not four or five. It's made from
// trailsbi.css, tokens.css, base.css and components.css, then the page's extraCss in order. src/css-bundles.njk
// writes one for each mix of extraCss the pages use (the cssBundles data), and the cssBundle filter names it.
//
// trailsbi.css is the 2.0 design system, shared with the tool and kept byte for byte in src/. Most of it is
// the tool's own components (map cards, the Cleanup bar, model lists), which no site page draws, so the bundle
// leaves out every rule whose selector names only tb- classes that nothing in the site uses: not a template,
// a data file, a script or this folder. Rules with no tb- class (tokens, themes, base) always stay. Then
// comments and spaces go, so the largest pages keep under the 200 KB budget (the user, 9 Dec 2026).
import { readFileSync, readdirSync, statSync } from "node:fs";
import { join } from "node:path";
import { fileURLToPath } from "node:url";

const COMMON = ["trailsbi.css", "tokens.css", "base.css", "components.css"];
const MIXES = [[], ["v2.css"], ["pages.css"], ["docs.css"], ["pages.css", "docs.css"], ["pages.css", "live.css"], ["pages.css", "live.css", "docs.css"]]; // the last: Changelog and Support, live pages that keep the docs menu (the user, 9 Dec 2026)

export const bundleName = (extra = []) => ["site", ...extra.map((s) => s.replace(/\.css$/, ""))].join("-");

const root = fileURLToPath(new URL("..", import.meta.url));
const TEXT = /\.(njk|md|json|js|mjs|css|html|11tydata\.js)$/;
function files(dir, out = []) {
  for (const n of readdirSync(dir)) {
    const p = join(dir, n);
    if (statSync(p).isDirectory()) { if (!/[\\/]samples[\\/]live$/.test(p) && n !== "node_modules") files(p, out); }
    else if (TEXT.test(n) && n !== "trailsbi.css") out.push(p);
  }
  return out;
}
// Every tb- class the site's own files name.
export function usedClasses() {
  const used = new Set();
  for (const f of [...files(join(root, "src")), ...files(join(root, "lib")), join(root, "eleventy.config.js")]) {
    for (const m of readFileSync(f, "utf8").matchAll(/tb-[a-z0-9_-]+/g)) used.add(m[0]);
  }
  // A class built in a template, like tb-badge--{{ tone }}, shows as its prefix: keep every class it starts.
  for (const c of [...used]) if (c.endsWith("-")) used.add(`prefix:${c}`);
  return used;
}
const isUsed = (cls, used) => used.has(cls) || [...used].some((u) => u.startsWith("prefix:") && cls.startsWith(u.slice(7)));

// The top-level blocks of a stylesheet: [prelude, body] pairs, @media and @supports bodies split again.
function blocks(css) {
  const out = [];
  let i = 0;
  while (i < css.length) {
    const open = css.indexOf("{", i);
    if (open < 0) break;
    let depth = 1, k = open + 1;
    while (depth && k < css.length) { if (css[k] === "{") depth++; else if (css[k] === "}") depth--; k++; }
    out.push([css.slice(i, open).trim(), css.slice(open + 1, k - 1)]);
    i = k;
  }
  return out;
}
// A selector part is alive if every tb- class it needs is used. Classes inside :not() don't need to be.
// Splits a selector list at its own commas, not those inside :is(), :where(), :not() or [attr="a,b"].
function selectorParts(sel) {
  const out = []; let depth = 0, quote = "", start = 0;
  for (let i = 0; i < sel.length; i++) {
    const c = sel[i];
    if (quote) { if (c === quote) quote = ""; continue; }
    if (c === '"' || c === "'") quote = c;
    else if (c === "(" || c === "[") depth++;
    else if (c === ")" || c === "]") depth--;
    else if (c === "," && depth === 0) { out.push(sel.slice(start, i).trim()); start = i + 1; }
  }
  out.push(sel.slice(start).trim());
  return out;
}
const alive = (part, used) => [...part.replace(/:not\([^)]*\)/g, "").matchAll(/\.(tb-[a-z0-9_-]+)/g)].every((m) => isUsed(m[1], used));
function prune(css, used) {
  return blocks(css).map(([sel, body]) => {
    if (/^@(media|supports|container)/.test(sel)) {
      const inner = prune(body, used);
      return inner.trim() ? `${sel}{${inner}}` : "";
    }
    if (sel.startsWith("@")) return `${sel}{${body}}`;
    const parts = selectorParts(sel).filter((s) => alive(s, used));
    return parts.length ? `${parts.join(",")}{${body}}` : "";
  }).join("\n");
}
const minify = (css) => css.replace(/\s+/g, " ").replace(/\s*([{};,>])\s*/g, "$1").replace(/;}/g, "}").trim();

export function bundles() {
  const used = usedClasses();
  const read = (f) => {
    let css = readFileSync(new URL(`../src/assets/css/${f}`, import.meta.url), "utf8").replace(/\r\n/g, "\n").replace(/\/\*[\s\S]*?\*\//g, ""); // the comments stay in src/
    if (f === "trailsbi.css") css = prune(css, used);
    return minify(css);
  };
  return MIXES.map((extra) => ({ name: bundleName(extra), css: [...COMMON, ...extra].map(read).join("\n") + "\n" }));
}
