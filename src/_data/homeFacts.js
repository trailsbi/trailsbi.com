// What the 2.0 homepage says about Scan and Diff, taken from the real runs in live.json (which
// tests/live-panels.test.mjs checks against what the tool printed): the Scan counts and secrets, and the
// first line of the Diff report.
import { readFileSync } from "node:fs";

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
