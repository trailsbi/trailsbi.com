// The Competitive Marketing Analysis sample as a Power BI project, served for the AI agent install steps
// (1 Jan 2027): Microsoft's sample with its data cache and machine settings taken out, MIT license and README in.
import { test } from "node:test";
import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { readFileSync, existsSync } from "node:fs";
import { join } from "node:path";
import { SITE } from "./helpers.mjs";

test("the Competitive Marketing Analysis sample zip is served whole at /samples/competitive-marketing-analysis.zip", () => {
  const f = join(SITE, "samples", "competitive-marketing-analysis.zip");
  assert.ok(existsSync(f), "the zip is not in the built site");
  assert.equal(createHash("sha256").update(readFileSync(f)).digest("hex"), "2b2285502149eb5d4312d5b598b3c13d2886a1597c4b8fb744fca3b327c01459");
});
