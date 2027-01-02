// Diff's words with the tool's entity icons, as the Diff site board shows them (design decision, 2 Jan 2027):
// "column Category in Product" becomes the column icon and Category, then in, the table icon and Product.
// Escapes everything it is given; returns HTML for the page.
import { readFileSync } from "node:fs";

const icons = JSON.parse(readFileSync(new URL("../src/_data/icons.json", import.meta.url), "utf8")).icons;
const esc = (s) => String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
const KIND = { column: "column", measure: "measure", table: "table", page: "page", visual: "visual" };
const ICON = { column: "column", measure: "measure", table: "table", page: "page", visual: "v_generic" };
export function ent(kind, name) {
  return `<span class="h-ent c-${KIND[kind]}"><svg viewBox="0 0 24 24" aria-hidden="true" focusable="false">${icons[ICON[kind]]}</svg><span class="vh">${kind} </span>${esc(name)}</span>`;
}
// "column X in T", "column X to Y in T", "measure X in T", optionally followed by " (...)".
const OBJ = /^(column|measure|table) (.+?)(?: to (.+?))? in (.+?)( \(.+\))?$/;
export function object(text) {
  const m = String(text).match(OBJ);
  if (!m) return esc(text);
  const [, kind, name, to, table, note] = m;
  return `${ent(kind, name)}${to ? ` to ${esc(to)}` : ""} in ${ent("table", table)}${note ? `<span class="h-note">${esc(note)}</span>` : ""}`;
}
// A cause: "Removing column Category in Product".
export function cause(text) {
  const m = String(text).match(/^(\w+) (.*)$/);
  return m ? `${esc(m[1])} ${object(m[2])}` : esc(text);
}
// What a change breaks: "Page Overview: Clustered column chart".
export function where(text) {
  const m = String(text).match(/^Page (.+?): (.+)$/);
  return m ? `Page ${ent("page", m[1])} ${ent("visual", m[2])}` : esc(text);
}
// A health line: "New: Rule: Name in Table (it was removed)" or "Fixed: Rule: Table".
export function finding(text) {
  const m = String(text).match(/^(New|Fixed): (.+?): (.+?)(?: in (.+?))?( \(.+\))?$/);
  if (!m) return esc(text);
  const [, state, rule, name, table, note] = m;
  const obj = table ? `${ent("column", name)} in ${ent("table", table)}` : ent("table", name);
  return `<span class="tb-badge ${state === "New" ? "p-new" : "p-fixed"}">${state}</span> ${esc(rule)}: ${obj}${note ? `<span class="h-note">${esc(note)}</span>` : ""}`;
}
