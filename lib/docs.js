// Reads the docs: the Markdown files in a trailsbi checkout's docs/ folder, in the order of docs/nav.json.
// They read well on GitHub as they are; here their links become links between pages, commands get a Copy
// button, and every section is listed for the search. Anything that leads nowhere stops the build.
import { existsSync, readFileSync, readdirSync } from "node:fs";
import { join, posix } from "node:path";
import markdownIt from "markdown-it";
import { DOCS_ART } from "./docs-art.js";

const COMMAND = /^(trailsbi|pip|uv|python) /;

/** The id GitHub gives a heading. `seen` counts the ones a page has already. */
function headingId(text, seen) {
  const id = text.toLowerCase().replace(/[^\p{L}\p{N}\p{M}\s_-]/gu, "").trim().replace(/\s/g, "-");
  const n = seen.get(id) ?? 0;
  seen.set(id, n + 1);
  return n ? `${id}-${n}` : id;
}

/** A token's text as it's read, without markup. */
function plain(token) {
  if (!token.children) return token.content;
  return token.children.map((t) => (t.type.endsWith("break") ? " " : t.content)).join("");
}

/** The commands of a block that has nothing else, each with what is said about it, or null. */
function commands(token) {
  const lines = token.content.split("\n").filter((l) => l.trim());
  if (token.info.trim() || !lines.length || !lines.every((l) => COMMAND.test(l))) return null;
  return lines.map((l) => /^(.*?)(?: {2,}(.+))?$/.exec(l.trimEnd()).slice(1, 3));
}

const md = markdownIt({ html: false });
const esc = md.utils.escapeHtml;
md.renderer.rules.table_open = () => '<div class="table-wrap" tabindex="0"><table>\n';
md.renderer.rules.table_close = () => "</table></div>\n";
md.renderer.rules.code_block = (tokens, i) => `<pre tabindex="0"><code>${esc(tokens[i].content)}</code></pre>\n`;
md.renderer.rules.fence = (tokens, i, _options, env) => {
  const list = commands(tokens[i]);
  if (!list) return `<pre tabindex="0"><code>${esc(tokens[i].content)}</code></pre>\n`;
  const items = list.map(([command, about]) => {
    const id = `cmd-${++env.commands}`;
    const box = `<div class="cmd"><code id="${id}" tabindex="0">${esc(command)}</code><button class="copy" type="button" data-copy="${id}" aria-label="Copy" title="Copy"><svg viewBox="0 0 16 16" width="15" height="15" aria-hidden="true" focusable="false"><rect x="5.5" y="5.5" width="8.5" height="8.5" rx="1.5" fill="none" stroke="currentColor" stroke-width="1.4"/><path d="M10.5 3.5V3A1.5 1.5 0 0 0 9 1.5H3A1.5 1.5 0 0 0 1.5 3v6A1.5 1.5 0 0 0 3 10.5h.5" fill="none" stroke="currentColor" stroke-width="1.4"/></svg></button></div>`;
    return `<li>${box}${about ? `<p>${esc(about)}</p>` : ""}</li>`;
  });
  return `<ul class="cmds">${items.join("")}</ul>\n`;
};

/** A file's tokens without its title, its headings, and its sections for the search. */
function parseFile(text) {
  const tokens = md.parse(text, {});
  if (tokens[0]?.type === "heading_open" && tokens[0].tag === "h1") tokens.splice(0, 3);
  const seen = new Map(), headings = [];
  const sections = [{ id: "", heading: "", words: [] }];
  tokens.forEach((t, i) => {
    if (t.type === "heading_open") {
      const text = plain(tokens[i + 1]);
      const id = headingId(text, seen);
      t.attrSet("id", id);
      headings.push({ id, text, level: Number(t.tag.slice(1)) });
      sections.push({ id, heading: text, words: [] });
    } else if ((t.type === "inline" && tokens[i - 1]?.type !== "heading_open") || t.type === "fence" || t.type === "code_block") {
      sections.at(-1).words.push(plain(t).replace(/\s+/g, " ").trim());
    }
  });
  return { tokens, headings, sections };
}

/**
 * @param {string} dir  a trailsbi checkout
 * @param {{github: string, version: string, site: string}} opts
 * @returns {{pages: object[], sections: object[], search: object[], home: number[], linked: string[]}}
 *   all empty when it has no docs; linked are the site's own pages that the menu lists
 */
export function readDocs(dir, { github, version, site }) {
  const folder = join(dir, "docs");
  if (!existsSync(join(folder, "nav.json"))) return { pages: [], sections: [], search: [], home: [], linked: [] };
  const nav = JSON.parse(readFileSync(join(folder, "nav.json"), "utf8"));

  const pages = [], search = [];
  const sections = nav.sections.map((section) => ({
    name: section.name,
    home: section.home, // how the docs home shows it: big or small cards, a list, or not
    pages: section.pages.map((entry) => {
      const { title, description, art } = entry;
      if (art && !DOCS_ART[art]) throw new Error(`docs/nav.json: no drawing "${art}" for ${title}`);
      if (entry.url) return { title, url: entry.url, description, art };
      if (!existsSync(join(folder, entry.file))) throw new Error(`docs/nav.json lists ${entry.file}, which isn't in docs/`);
      const slug = entry.slug ?? entry.file.replace(/\.md$/, "");
      const page = { title, file: entry.file, slug, url: `/docs/${slug}/`, section: section.name, description, art };
      pages.push(Object.assign(page, parseFile(readFileSync(join(folder, entry.file), "utf8").replace(/\r\n/g, "\n"))));
      return page;
    }),
  }));
  const byFile = new Map(pages.map((p) => [p.file, p]));
  for (const f of readdirSync(folder)) {
    if (f.endsWith(".md") && !byFile.has(f)) throw new Error(`docs/${f} isn't in docs/nav.json`);
  }

  function href(page, link) {
    const fail = (why) => { throw new Error(`docs/${page.file}: ${link} ${why}`); };
    if (link.startsWith(site + "/")) return link.slice(site.length);
    if (/^[a-z]+:/i.test(link)) return link;
    const [path, hash] = link.split("#");
    const target = path ? byFile.get(path) : page;
    if (target) {
      if (hash && !target.headings.some((h) => h.id === hash)) fail("leads to a heading that isn't there");
      return (path ? target.url : "") + (hash ? "#" + hash : "");
    }
    const file = posix.normalize(posix.join("docs", decodeURIComponent(path)));
    if (file.startsWith("..") || !existsSync(join(dir, file))) fail("leads to a file that isn't there");
    return `${github}/blob/v${version}/${file}${hash ? "#" + hash : ""}`;
  }

  pages.forEach((page, i) => {
    for (const token of page.tokens) {
      for (const t of token.children ?? []) {
        if (t.type === "image") throw new Error(`docs/${page.file}: a picture, which the docs can't show yet`);
        if (t.type === "link_open") t.attrSet("href", href(page, t.attrGet("href")));
      }
    }
    page.html = md.renderer.render(page.tokens, md.options, { commands: 0 });
    page.toc = page.headings.filter((h) => h.level === 2).map(({ id, text }) => ({ id, text }));
    page.prev = pages[i - 1] ?? null;
    page.next = pages[i + 1] ?? null;
  });

  for (const entry of sections.flatMap((s) => s.pages)) {
    if (!entry.file) search.push({ t: entry.title, h: "", u: entry.url, x: entry.description });
    else {
      for (const s of entry.sections) {
        const text = s.id ? s.words : [entry.description, ...s.words];
        search.push({ t: entry.title, h: s.heading, u: entry.url + (s.id ? "#" + s.id : ""), x: text.join(" ") });
      }
    }
  }
  for (const page of pages) for (const k of ["tokens", "headings", "sections"]) delete page[k];
  const linked = sections.flatMap((s) => s.pages).filter((p) => !p.file).map((p) => p.url);
  return { pages, sections, search, home: [1], linked };
}
