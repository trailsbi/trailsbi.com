// What the /scan/ and /diff/ pages show of the tool's runs on its Shop test project: parsed from what the
// tool printed (tests/fixtures/shop-output.json, from tools/shop-runs.py), so every line is the tool's own.
import { readFileSync } from "node:fs";
import { join } from "node:path";

// From the site's root, where every build runs, so a test's copy of _data finds it too.
const out = JSON.parse(readFileSync(join(process.cwd(), "tests", "fixtures", "shop-output.json"), "utf8"));
const clean = (text) => text.split(/\r?\n/).filter((l) => !/^Help shape|^Wrote /.test(l));

function section(lines, title) {
  const i = lines.findIndex((l) => l === title);
  if (i < 0) return [];
  const rest = lines.slice(i + 1);
  const end = rest.findIndex((l) => l && !l.startsWith(" "));
  return (end < 0 ? rest : rest.slice(0, end)).filter((l) => l.trim());
}

export default function () {
  const scan = clean(out.scan), diff = clean(out.diff);
  const num = (re) => Number((scan.find((l) => re.test(l)) || "").match(re)?.[1] ?? 0);
  const secrets = section(scan, "Secrets").map((l) => { const [kind, where, file, found] = l.trim().split(/\s{2,}/); return { kind, where, file, found }; });
  const breaks = [];
  for (const l of section(diff, "Broken by this change")) {
    if (/^ {2}\S/.test(l)) breaks.push({ cause: l.trim().replace(/ breaks:$/, ""), what: [] });
    else breaks.at(-1).what.push(l.trim());
  }
  const changes = [];
  for (const l of section(diff, "What changed")) {
    const m = l.match(/^ {2}(\w+)\s+(.*)$/);
    if (m && !/^[+-] /.test(l.trim())) { const [what, effect] = m[2].split(/: (?=breaks|\d+ visuals|may)/); changes.push({ verb: m[1], what, effect: effect || "", code: [] }); }
    else changes.at(-1).code.push(l.trim());
  }
  const summary = diff.slice(diff.findIndex((l) => /^ {2}\S/.test(l))).filter((l, i, a) => i < a.findIndex((x) => x === "")).map((l) => l.trim());
  return {
    tool: out.tool,
    scanCommand: 'trailsbi scan "D:\\Reports\\Shop"',
    scanLines: scan.filter((l, i) => !(l === "" && scan[i - 1] === "")),
    scanFirst: scan.find((l) => /secrets? found|No secrets/.test(l)).trim(),
    scanKpis: [
      { n: num(/(\d+) secrets? found/), label: "Secrets", bad: true },
      { n: num(/Typed rows: (\d+)/), label: "Typed rows" },
      { n: num(/Picked values: (\d+)/), label: "Picked values" },
    ],
    secrets,
    diffCommand: 'trailsbi diff "D:\\Reports\\Shop 1" "D:\\Reports\\Shop"',
    // The start of the printout, up to its Health list, which runs to a screen of its own.
    diffLines: (() => {
      const lines = diff.filter((l, i) => !(l === "" && diff[i - 1] === ""));
      const cut = lines.indexOf("Health");
      const head = cut > 0 ? lines.slice(0, cut) : lines;
      while (head.length && head[head.length - 1] === "") head.pop();
      return head;
    })(),
    diffHeadline: summary[0],
    diffSummary: summary.slice(1),
    breaks,
    changes,
    alreadyBroken: section(diff, "Already broken before").map((l) => l.trim()),
    health: section(diff, "Health").map((l) => l.trim()),
  };
}
