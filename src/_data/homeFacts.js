// What the 2.0 homepage says about Scan and Diff, taken from the real runs in live.json (which
// tests/live-panels.test.mjs checks against what the tool printed): the Scan counts and secrets, and the
// first line of the Diff report.
import { existsSync, readFileSync } from "node:fs";
import { join } from "node:path";

export default function () {
  const live = JSON.parse(readFileSync(new URL("./live.json", import.meta.url), "utf8"));
  const lines = (tool) => live[tool].lines.map((l) => l.text);
  const scan = lines("scan");
  const count = (re) => Number((scan.find((l) => re.test(l)) || "").match(re)?.[1] ?? 0);
  const secrets = live.scan.lines.filter((l) => l.kind === "find").map((l) => {
    const [kind, where, file, found] = l.text.trim().split(/\s{2,}/);
    return { kind, where, file, found };
  });
  const headline = lines("diff").map((l) => l.trim()).find((l) => /break|Nothing TrailsBI checks breaks/.test(l));
  return { ...facts(live, scan, count, secrets, headline), cards: cards(live, scan, secrets) };
}

// The live parts in the three "Three questions" cards (design system FeatureCard, 30 Dec 2026): small working parts
// of each tool at real size, from the same real runs. Scan: the first line and two secrets. Lineage: a chain of three
// in the Store Sales page the tool wrote (a column, the measure that uses it, and the measure that one feeds), with
// the path lit. Diff: the headline, the first rename and the visuals it breaks. Anything not found fails the build.
function cards(live, scan, secrets) {
  const found = scan.map((l) => l.trim()).find((l) => /secrets? found in \d+ files?/.test(l));
  if (!found || secrets.length < 2) throw new Error("homeFacts: the Scan run has no 'N secrets found' line or fewer than 2 secrets");
  // Beside this file in src/; a test that builds a copy of _data alone reads it from the repo's src/.
  const own = new URL("../samples/live/ss.html", import.meta.url);
  const page = readFileSync(existsSync(own) ? own : join(process.cwd(), "src", "samples", "live", "ss.html"), "utf8");
  const data = JSON.parse(page.match(/<script id="data" type="application\/json">([\s\S]*?)<\/script>/)[1]);
  const byId = new Map(data.nodes.map((n) => [n.id, n]));
  const feeds = (id) => data.edges.filter((e) => e[1] === id).map((e) => byId.get(e[0])).filter(Boolean);
  const pick = (type, label, table) => data.nodes.find((n) => n.type === type && n.label === label && (!table || n.table === table));
  const end = pick("measure", "Total Sales Var", "Sales"), mid = pick("measure", "Sales TY", "Sales");
  if (!end || !mid || !feeds(end.id).includes(mid)) throw new Error("homeFacts: Store Sales has no Sales TY feeding Total Sales Var");
  const col = feeds(mid.id).find((n) => n.type === "column");
  if (!col) throw new Error("homeFacts: no column feeds Sales TY in Store Sales");
  const diff = live.diff.lines.map((l) => l.text);
  const at = diff.findIndex((l) => /^\s*Renaming column .+ to .+ in .+ breaks:$/.test(l));
  if (at < 0) throw new Error("homeFacts: the Diff run has no 'Renaming column ... breaks:' line");
  const [, from, to, table] = diff[at].trim().match(/^Renaming column (.+) to (.+) in (.+) breaks:$/);
  const visuals = [];
  for (let i = at + 1; i < diff.length && /^\s{4}/.test(diff[i]); i++) {
    const m = diff[i].trim().match(/^Page (.+): (.+)$/);
    if (m) visuals.push({ page: m[1], visual: m[2] });
  }
  if (visuals.length < 2) throw new Error("homeFacts: the first rename in the Diff run breaks fewer than 2 visuals");
  const headline = diff.map((l) => l.trim()).find((l) => /break/.test(l));
  return {
    scan: { line: found, rows: secrets.slice(0, 2) },
    lineage: [
      { name: col.label, kind: `${col.table} column`, icon: "column" },
      { name: mid.label, kind: "measure", icon: "measure" },
      { name: end.label, kind: "measure, selected", icon: "measure" },
    ],
    diff: { headline, change: `${table}[${from}] was renamed to ${table}[${to}].`, visuals: visuals.slice(0, 2) },
  };
}

function facts(live, scan, count, secrets, headline) {
  return {
    scanKpis: [
      { n: count(/(\d+) secrets? found/), label: "Secrets", bad: true },
      { n: count(/Typed rows: (\d+)/), label: "Typed rows" },
      { n: count(/Picked values: (\d+)/), label: "Picked values" },
    ],
    secrets,
    diffHeadline: headline,
  };
}
