// Screenshots for the features tour (on /lineage/), in the dark theme the site uses, from the live
// Competitive Marketing Analysis sample. Needs the site built and served:
//   node tools/serve.mjs 8080   then   node tools/tour-shots.mjs
// Writes src/img/tour/<view>-<theme>.jpg at 1600x900 (the report drawn at 1920x1080).
import { chromium } from "playwright";
import { writeFileSync, mkdirSync, rmSync } from "node:fs";
import { fileURLToPath, pathToFileURL } from "node:url";

const base = process.argv[2] || "http://127.0.0.1:8080";
const out = (f) => fileURLToPath(new URL(`../src/img/tour/${f}`, import.meta.url));
const tmp = fileURLToPath(new URL("../.superpowers/tour-shots/", import.meta.url));
mkdirSync(tmp, { recursive: true });
const SCALE = 1600 / 1920;
const shot = { type: "jpeg", quality: 86 };

// Opens the Product table in the Details list, as a reader would on their first look.
async function expandProduct(p) {
  const row = p.locator("button, [role=button], summary, div", { hasText: /^\s*Product\s*table/ }).filter({ visible: true }).last();
  await row.click();
  await p.waitForTimeout(500);
}

const browser = await chromium.launch();
for (const theme of ["dark"]) {
  const ctx = await browser.newContext({ viewport: { width: 1920, height: 1080 }, deviceScaleFactor: SCALE, colorScheme: theme });
  const p = await ctx.newPage();
  await p.goto(`${base}/samples/live/cma.html`);
  await p.waitForTimeout(1200);
  const view = async (name) => { await p.getByRole("button", { name, exact: true }).first().click(); await p.waitForTimeout(700); };
  const fit = async () => { await p.locator('[aria-label="Fit to screen"]:visible').first().click(); await p.waitForTimeout(900); };

  await view("Lineage");
  await p.getByRole("button", { name: "Compact", exact: true }).click();
  await fit();
  await p.mouse.move(1919, 1079);
  await p.screenshot({ ...shot, path: out(`lineage-${theme}.jpg`) });

  await view("Model");
  await p.getByRole("button", { name: "Details", exact: true }).click();
  await p.waitForTimeout(500);
  await expandProduct(p);
  await p.mouse.move(1919, 1079);
  await p.screenshot({ ...shot, path: `${tmp}details-${theme}.jpg` });

  // The diagram is drawn at a higher density, so it stays sharp once scaled to the full width.
  const hi = await browser.newContext({ viewport: { width: 1920, height: 1080 }, deviceScaleFactor: 1.25, colorScheme: theme });
  const d = await hi.newPage();
  await d.goto(`${base}/samples/live/cma.html`);
  await d.waitForTimeout(1200);
  await d.getByRole("button", { name: "Model", exact: true }).first().click();
  await d.waitForTimeout(500);
  await d.getByRole("button", { name: "Diagram", exact: true }).click();
  await d.waitForTimeout(900);
  await d.locator('[aria-label="Fit to screen"]:visible').first().click();
  await d.waitForTimeout(900);
  await d.locator(".dcanvas .dhead", { hasText: /^Product$/ }).first().click();
  await d.waitForTimeout(600);
  await d.mouse.move(1919, 1079);
  const clip = await d.evaluate(() => {
    const canvas = [...document.querySelectorAll(".dcanvas")].find((e) => e.getBoundingClientRect().width > 0).getBoundingClientRect();
    const title = [...document.querySelectorAll("*")].find((e) => e.children.length === 0 && /\d+ relationships/.test(e.textContent) && e.getBoundingClientRect().width > 0).getBoundingClientRect();
    // From the diagram's title down to just below the Product table, so the Details list keeps its share.
    const product = [...document.querySelectorAll(".dcanvas .dcard")].find((c) => c.querySelector(".dhead")?.textContent.trim() === "Product").getBoundingClientRect();
    const x = canvas.left - 16, y = title.top - 14;
    return { x, y, width: canvas.width + 32, height: product.bottom + 18 - y };
  });
  await d.screenshot({ ...shot, quality: 92, path: `${tmp}diagram-${theme}.jpg`, clip });
  await hi.close();

  for (const [name, file] of [["Reports", "reports"], ["Health", "health"], ["AI Readiness", "ai"]]) {
    await view(name);
    await p.mouse.move(1919, 1079);
    await p.screenshot({ ...shot, path: out(`${file}-${theme}.jpg`) });
  }

  // Model: the top of the Details list above the diagram canvas, scaled to the full width.
  const dh = Math.round(clip.height * 1600 / clip.width), top = 900 - dh - 1;
  const url = (f) => pathToFileURL(f).href;
  const line = theme === "dark" ? "#26344F" : "#D5DCE4";
  const html = `<!doctype html><style>html,body{margin:0}.c{width:1600px;height:900px;display:flex;flex-direction:column}
.a{height:${top}px;background:url(${url(`${tmp}details-${theme}.jpg`)}) left top/1600px 900px no-repeat}
.b{height:${dh}px;background:url(${url(`${tmp}diagram-${theme}.jpg`)}) left top/1600px ${dh}px no-repeat;border-top:1px solid ${line}}</style>
<div class="c"><div class="a"></div><div class="b"></div></div>`;
  writeFileSync(`${tmp}model-${theme}.html`, html);
  const mp = await browser.newPage({ viewport: { width: 1600, height: 900 } });
  await mp.goto(url(`${tmp}model-${theme}.html`));
  await mp.waitForLoadState("load");
  await mp.screenshot({ ...shot, path: out(`model-${theme}.jpg`) });
  await mp.close();
  await ctx.close();
}
await browser.close();
rmSync(tmp, { recursive: true, force: true });
console.log("tour screenshots written to src/img/tour/");
