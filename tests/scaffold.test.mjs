import { test } from "node:test";
import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { readFileSync } from "node:fs";
import { raw, exists } from "./helpers.mjs";

test("samples live pages are byte-identical", () => {
  const lines = readFileSync(new URL("./fixtures/samples-live.sha256", import.meta.url), "utf8").trim().split("\n");
  assert.equal(lines.length, 18); // the Scan and Diff page of each sample (tools/sample-runs.py) joined the nine (the user, 9 Dec 2026)
  for (const line of lines) {
    const [hash, name] = line.trim().split(/\s+\*?/);
    const got = createHash("sha256").update(raw(`/samples/live/${name}`)).digest("hex");
    assert.equal(got, hash, `samples/live/${name} changed`);
  }
});

test("CNAME is trailsbi.com", () => {
  assert.equal(raw("/CNAME").toString().trim(), "trailsbi.com");
});

test("old URLs exist", () => {
  for (const u of ["/", "/samples/", "/setup/", "/support/", "/privacy/", "/404.html"]) {
    assert.ok(exists(u), `${u} missing`);
  }
});
