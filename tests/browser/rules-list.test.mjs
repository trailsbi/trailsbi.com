// The rules list as the Rules board (design decision, 2 Jan 2027): three rules a category until Show all,
// and the severity buttons and the search show every rule that matches.
import { test } from "node:test";
import assert from "node:assert/strict";
import { open } from "./setup.mjs";

test("the rules list shows three a category, Show all opens one, and a severity or a search shows every match", async (t) => {
  const { page, context } = await open("/rules/", { viewport: { width: 1440, height: 900 } });
  if (!(await page.locator(".rule-cat").count())) { await context.close(); return t.skip("this build has no rules"); }
  const visible = (cat) => cat.locator(".rule-list li:visible").count();
  const big = page.locator(".rule-cat:has(.rule-all)").first();
  assert.equal(await visible(big), 3);
  const n = await big.locator(".rule-list li").count();
  await big.locator(".rule-all").click();
  assert.equal(await visible(big), n);
  assert.equal(await big.locator(".rule-all").isVisible(), false);
  await page.locator('#rule-sev button[data-sev="error"]').click();
  assert.equal(await page.locator('#rule-sev button[data-sev="error"]').getAttribute("aria-pressed"), "true");
  const shown = await page.locator(".rule-list li:visible").evaluateAll((l) => l.map((li) => li.getAttribute("data-sev")));
  assert.ok(shown.length > 3 && shown.every((s) => s === "error"), "the Errors button shows other rules, or too few");
  assert.equal(await page.locator(".rule-all:visible").count(), 0);
  await page.locator('#rule-sev button[data-sev=""]').click();
  await page.fill("#rule-q", "floating point");
  assert.ok((await page.locator(".rule-list li:visible").count()) >= 1);
  await page.fill("#rule-q", "");
  assert.equal(await visible(page.locator(".rule-cat:has(.rule-all)").nth(1)), 3);
  await context.close();
});
