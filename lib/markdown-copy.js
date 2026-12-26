// A Markdown copy of each page, for agents (26 Dec 2026). GitHub Pages can't answer "Accept: text/markdown"
// with another file, so each page instead links its copy from its head:
//   <link rel="alternate" type="text/markdown" href="/docs/install.md">
// and /llms.txt lists them. The copy holds the page's own text, the <main> element, without the site's
// header, footer, menus, buttons or drawings.
import { parse } from "node-html-parser";

/** The address of a page's Markdown copy: "/" -> "/index.md", "/docs/install/" -> "/docs/install.md". */
export function markdownUrl(url = "/") {
  if (url === "/") return "/index.md";
  if (url.endsWith("/")) return url.slice(0, -1) + ".md";
  if (url.endsWith(".html")) return url.slice(0, -".html".length) + ".md";
  return url + ".md";
}

// Left out of the copy: what does something on screen, draws, or only finds the way around the site.
const SKIP = new Set(["script", "style", "noscript", "template", "svg", "canvas", "button", "form", "input", "select",
  "textarea", "label", "nav", "dialog", "video", "audio", "source", "track", "map", "object", "embed"]);
const BLOCK = new Set(["address", "article", "aside", "blockquote", "details", "div", "dl", "dt", "dd", "fieldset",
  "figcaption", "figure", "footer", "h1", "h2", "h3", "h4", "h5", "h6", "header", "hgroup", "hr", "iframe", "li",
  "main", "ol", "p", "pre", "section", "summary", "table", "ul", "search"]);

const tag = (n) => (n.tagName || n.rawTagName || "").toLowerCase();
const isEl = (n) => n.nodeType === 1;
const isText = (n) => n.nodeType === 3;
const attr = (n, k) => n.getAttribute?.(k);
// The site's own chrome inside <main>: the docs menu and search, "On this page" lists, and the animated demos
// (their words are in the page around them).
const CHROME = /(^|\s)(docs-left|docs-search|docs-toc|toc|crumbs|live-screen|skip-link)(\s|$)/;
const hidden = (n) => attr(n, "hidden") !== undefined || attr(n, "aria-hidden") === "true" || CHROME.test(attr(n, "class") || "");

const ENTITIES = { amp: "&", lt: "<", gt: ">", quot: '"', apos: "'", nbsp: "\u00a0" };
const decode = (s) =>
  s.replace(/&(#x[0-9a-f]+|#[0-9]+|[a-z]+);/gi, (m, e) =>
    e[0] === "#" ? String.fromCodePoint(e[1].toLowerCase() === "x" ? parseInt(e.slice(2), 16) : Number(e.slice(1))) : ENTITIES[e.toLowerCase()] ?? m);
const squash = (s) => s.replace(/\s+/g, " ");
// Only the marks that would otherwise turn the page's own words into emphasis, code or an HTML tag.
const escapeText = (s) => s.replace(/([\\*_`])/g, "\\$1").replace(/<(?=[a-z/!?])/gi, "\\<");

function code(text) {
  const ticks = Math.max(0, ...[...text.matchAll(/`+/g)].map((m) => m[0].length)) + 1;
  const fence = "`".repeat(ticks);
  return text.startsWith("`") || text.endsWith("`") ? `${fence} ${text} ${fence}` : `${fence}${text}${fence}`;
}

// Two elements side by side with no space between them, such as a label and a link drawn apart by the CSS,
// read as one word in plain text: put a space between them.
const join = (out, next, prev) =>
  prev && isEl(prev) && /[\w).\]*`]$/.test(out) && /^[\w[!*`(]/.test(next) ? `${out} ${next}` : out + next;

// An inline element that holds blocks: a card that is one link around a quote and its question.
const holdsBlocks = (n) => n.querySelectorAll?.("*").some((d) => BLOCK.has(tag(d)));

class Converter {
  constructor(base) {
    this.base = base;
  }

  href(h) {
    if (!h) return "";
    if (/^(mailto|tel):/i.test(h)) return h;
    try {
      return new URL(h, this.base).href;
    } catch {
      return h;
    }
  }

  /** The inline Markdown of a node's children, on one line. */
  inline(node) {
    let out = "", prev = null;
    for (const c of node.childNodes) {
      out = join(out, this.inlineNode(c), prev);
      prev = c;
    }
    return out;
  }

  inlineNode(n) {
    if (isText(n)) return escapeText(squash(n.text));
    if (!isEl(n) || hidden(n)) return "";
    const t = tag(n);
    if (SKIP.has(t)) return "";
    switch (t) {
      case "br":
        return " ";
      case "code":
      case "kbd":
      case "samp": {
        const text = squash(n.text).trim();
        return text ? code(text) : "";
      }
      case "strong":
      case "b": {
        const inner = this.inline(n).trim();
        return inner ? `**${inner}**` : "";
      }
      case "em":
      case "i":
      case "cite": {
        const inner = this.inline(n).trim();
        return inner ? `*${inner}*` : "";
      }
      case "a": {
        const inner = this.inline(n).trim() || squash(attr(n, "aria-label") || "").trim();
        const href = this.href(attr(n, "href"));
        if (!inner) return "";
        return href ? `[${inner}](${href})` : inner;
      }
      case "span":
        // A rule's severity chip, which follows the rule's name with no space.
        if (/(^|\s)sev(\s|$)/.test(attr(n, "class") || "")) return ` (${squash(n.text).trim()})`;
        return this.inline(n);
      case "img": {
        const alt = squash(attr(n, "alt") || "").trim();
        const src = this.href(attr(n, "src"));
        return alt && src ? `![${alt.replace(/[[\]]/g, "")}](${src})` : "";
      }
      default:
        return this.inline(n);
    }
  }

  /** The blocks of a node's children, as Markdown strings. Loose text and inline elements make paragraphs. */
  blocks(node) {
    const out = [];
    let para = "";
    const flush = () => {
      const p = para.replace(/[ \t]+/g, " ").trim();
      if (p) out.push(p);
      para = "";
    };
    let prev = null;
    for (const c of node.childNodes) {
      if (isEl(c) && BLOCK.has(tag(c))) {
        flush();
        if (!hidden(c)) out.push(...this.block(c));
      } else if (isEl(c) && !hidden(c) && !SKIP.has(tag(c)) && holdsBlocks(c)) {
        flush();
        const inner = this.blocks(c);
        const href = tag(c) === "a" ? this.href(attr(c, "href")) : "";
        // The card's last plain line becomes its link; a card with none gets the address as one.
        if (href && inner.length && !/^([#>|!`-]|\d+\.)/.test(inner.at(-1))) inner.push(`[${inner.pop()}](${href})`);
        else if (href) inner.push(`[${href}](${href})`);
        out.push(...inner);
      } else {
        para = join(para, this.inlineNode(c), prev);
      }
      prev = c;
    }
    flush();
    return out.filter(Boolean);
  }

  block(n) {
    const t = tag(n);
    if (/^h[1-6]$/.test(t)) {
      const text = this.inline(n).replace(/\s+/g, " ").trim();
      return text ? [`${"#".repeat(Number(t[1]))} ${text}`] : [];
    }
    switch (t) {
      case "figcaption":
        // A caption can hold a list (the numbered notes under a screenshot).
        if (n.childNodes.some((c) => isEl(c) && BLOCK.has(tag(c)))) return this.blocks(n);
      // falls through
      case "p":
      case "summary":
      case "dt": {
        const text = this.inline(n).replace(/\s+/g, " ").trim();
        if (!text) return [];
        return [t === "summary" || t === "dt" ? `**${text.replace(/^\*\*(.*)\*\*$/, "$1")}**` : text];
      }
      case "hr":
        return ["---"];
      case "pre": {
        // From the markup, so it reads the same whether the parser keeps <pre> as raw text or as elements.
        const text = decode(n.innerHTML.replace(/<[^>]*>/g, "")).replace(/^\n/, "").replace(/\s+$/, "");
        if (!text) return [];
        const fence = "`".repeat(Math.max(3, ...[...text.matchAll(/`{3,}/g)].map((m) => m[0].length + 1)));
        return [`${fence}\n${text}\n${fence}`];
      }
      case "blockquote":
        return [this.blocks(n).join("\n\n").split("\n").map((l) => (l ? `> ${l}` : ">")).join("\n")];
      case "ul":
      case "ol":
        return [this.list(n, t === "ol")];
      case "table":
        return [this.table(n)];
      case "iframe": {
        const title = squash(attr(n, "title") || "").trim();
        const src = this.href(attr(n, "src"));
        return title && src ? [`[${title}](${src})`] : [];
      }
      default:
        return this.blocks(n);
    }
  }

  list(n, ordered) {
    const items = n.childNodes.filter((c) => isEl(c) && tag(c) === "li" && !hidden(c));
    let at = Number(attr(n, "start")) || 1;
    return items
      .map((li) => {
        const marker = ordered ? `${at++}.` : "-";
        const body = this.blocks(li).join("\n\n");
        if (!body) return "";
        const pad = " ".repeat(marker.length + 1);
        return `${marker} ${body.split("\n").map((l, i) => (i && l ? pad + l : l)).join("\n")}`;
      })
      .filter(Boolean)
      .join("\n");
  }

  table(n) {
    const rows = n.querySelectorAll("tr").map((tr) =>
      tr.childNodes.filter((c) => isEl(c) && ["th", "td"].includes(tag(c)))
        .map((c) => this.blocks(c).join(" ").replace(/\s+/g, " ").replace(/\|/g, "\\|").trim()));
    const width = Math.max(0, ...rows.map((r) => r.length));
    if (!width) return "";
    const line = (r) => `| ${Array.from({ length: width }, (_, i) => r[i] ?? "").join(" | ")} |`;
    const [head, ...body] = rows;
    return [line(head), line(Array(width).fill("---")), ...body.map(line)].join("\n");
  }
}

/**
 * The Markdown copy of a built page: its <main>, headed by its title if <main> has no <h1>, and ending with
 * the page's own address. `url` is the page's address on the site, `site` the site's origin.
 */
export function htmlToMarkdown(html, { url = "/", site = "https://trailsbi.com", title = "" } = {}) {
  const root = parse(html, { comment: false, blockTextElements: { script: true, style: true, noscript: true } });
  const main = root.querySelector("main") ?? root.querySelector("body") ?? root;
  const pageUrl = new URL(url, site).href;
  const level = (b) => /^(#{1,6}) /.exec(b ?? "")?.[1].length ?? 0;
  // A heading with nothing under it, such as "On this page" over the list left out, goes too.
  const blocks = new Converter(pageUrl).blocks(main)
    .filter((b, i, all) => !level(b) || (level(all[i + 1]) === 0 ? i + 1 < all.length : level(all[i + 1]) > level(b)));
  if (!blocks.some((b) => b.startsWith("# "))) {
    const name = title || squash(root.querySelector("title")?.text || "").replace(/\s*\|\s*TrailsBI$/, "").trim();
    if (name) blocks.unshift(`# ${name}`);
  }
  blocks.push(`This page on the web: ${pageUrl}`);
  return blocks.join("\n\n").replace(/\n{3,}/g, "\n\n") + "\n";
}
