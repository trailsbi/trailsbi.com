// Pictures of each sample's Lineage page (src/samples/live/<id>.html, from tools/sample-lineage.py) for
// the sample pages, the views tour and the product windows: each view the sample page shows, the page
// drawn at 1920 by 1080 and saved at 1600 by 900, in the light theme; Store Sales and the workspace
// overview in dark too, for the windows that follow the reader's theme. Also writes what each view says
// (its visible text) to .superpowers/sample-facts.json, so the captions can be checked against it.
//   python tools/sample-lineage.py   then   npm run build   then   node tools/sample-screens.mjs
// Writes src/samples/img/<id>-<view>.jpg (and <id>-<view>-dark.jpg). Run in CI, where Chromium is.
import { mkdirSync, writeFileSync, readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { chromium } from "playwright";
import { startServer } from "./serve.mjs";

const out = (f) => fileURLToPath(new URL(`../src/samples/img/${f}`, import.meta.url));
const factsFile = fileURLToPath(new URL("../.superpowers/sample-facts.json", import.meta.url));
mkdirSync(out(""), { recursive: true });
mkdirSync(fileURLToPath(new URL("../.superpowers/", import.meta.url)), { recursive: true });

// What each sample picks, as its captions in src/_data/samples.json say: the measure traced in Detailed,
// the one in Graph and the table in Diagram.
const ALL = {
  ss: { trace: "Total Sales Var", graph: "Sales TY", table: "Sales" },
  cma: { trace: "Revenue", graph: "Units YoY Change %", table: "Product" },
  hr: { trace: "EmpCount", graph: "Actives", table: "Employee" },
  rs: { trace: "Revenue Won", graph: "Revenue Won", table: "Opportunities" },
  ra: { trace: "TotalSales", graph: "TotalSalesTY", table: "Sales" },
};
// TRAILSBI_SAMPLES=cma,ss draws only those samples (and ws only when it is named).
const WANT = (process.env.TRAILSBI_SAMPLES || "").split(",").filter(Boolean);
const PICKS = Object.fromEntries(Object.entries(ALL).filter(([id]) => !WANT.length || WANT.includes(id)));
const DARK = new Set(["cma-trace", "ss-lineage", "ss-trace", "ss-graph", "ss-model", "ss-reports", "ss-health", "ws-overview", "ss-cards", "ss-mono", "rs-trace"]);
// Views drawn for one sample only: the Lineage page's own pictures, so no picture shows twice there (the user,
// 31 Dec 2026). Cards: Store Sales on the Map in Detailed with Details closed, every card's counts in view.
// Mono: Store Sales in Compact with entity color off.
const ONLY = { cards: "ss", mono: "ss" };

const sleep = (p, ms) => p.waitForTimeout(ms);
async function tab(p, name) { await p.locator(`[data-tab="${name}"]`).first().click(); await sleep(p, 700); }
async function press(p, sel) { const b = p.locator(sel).first(); if (await b.count() && await b.isVisible()) { await b.click(); await sleep(p, 600); } }
async function pick(p, text) {
  const hit = p.getByText(text, { exact: true }).filter({ visible: true }).first();
  if (await hit.count()) { await hit.click(); await sleep(p, 800); return true; }
  console.log(`  could not find "${text}"`);
  return false;
}
// Picks an item through the page's own search: Enter moves to the next match and traces it, so Enter is
// pressed until the Details panel names the item, of the kind asked for (a column and a measure can share
// a name). Clears the search box after, so the picture shows the trace and not the search.
async function find(p, text, kind = "Measure") {
  await p.locator("#q").fill(text);
  await sleep(p, 400);
  for (let i = 0; i < 60; i++) {
    await p.locator("#q").press("Enter");
    await sleep(p, 450);
    // The 2.0 Details pane: its kind, then its name, then the first fact (the table, or for a table its
    // description or Columns).
    const body = await p.evaluate(() => ["#panel", "#wsPanel"].map((s) => document.querySelector(s)?.textContent || "").join("\n"));
    if (new RegExp(`${kind}${text.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}( Used as a filter|Hidden)?(Table|Kind|Columns|Description|Workspace)`).test(body)) {
      await p.locator("#q").fill("");
      await sleep(p, 700);
      return true;
    }
  }
  console.log(`  search did not reach ${kind} "${text}"`);
  await p.locator("#q").fill("");
  return pick(p, text);
}
async function text(p) { return (await p.evaluate(() => document.body.innerText)).replace(/\n{2,}/g, "\n").slice(0, 6000); }

const VIEWS = {
  lineage: async (p) => { await tab(p, "graph"); await press(p, "#lnMap"); await press(p, "#dCompact"); },
  trace: async (p, k) => { await tab(p, "graph"); await press(p, "#lnMap"); await press(p, "#dDetailed"); await find(p, k.trace); await press(p, "#sideShow"); },
  // The Graph is drawn on a canvas, so the item is picked on the Map first; the pick carries over.
  graph: async (p, k) => { await tab(p, "graph"); await press(p, "#lnMap"); await press(p, "#dCompact"); await find(p, k.graph); await press(p, "#lnGraph"); await sleep(p, 1800); },
  model: async (p) => { await tab(p, "model"); await press(p, "#mdList"); },
  diagram: async (p, k) => { await tab(p, "model"); await press(p, "#mdDiag"); await sleep(p, 1200); await pick(p, k.table); },
  reports: async (p) => { await tab(p, "report"); },
  health: async (p) => { await tab(p, "health"); },
  ai: async (p) => { await tab(p, "ai"); },
  summary: async (p) => { await tab(p, "sum"); },
  cards: async (p) => { await tab(p, "graph"); await press(p, "#lnMap"); await press(p, "#dDetailed"); await find(p, "Sales TY"); await press(p, "#sideHide"); },
  // Mono through the page's saved Appearance (trailsbi.icons), read when the page loads; taken off again after.
  mono: async (p) => { await p.evaluate(() => localStorage.setItem("trailsbi.icons", "mono")); await p.reload({ waitUntil: "networkidle" }); await p.evaluate((t) => document.documentElement.setAttribute("data-theme", t), p.__theme); await sleep(p, 600); await tab(p, "graph"); await press(p, "#lnMap"); await press(p, "#dCompact"); await find(p, "Sales LY"); await press(p, "#sideHide"); },
};

const server = await startServer(0);
const base = `http://127.0.0.1:${server.address().port}`;
const browser = await chromium.launch();
const facts = {};
const SCALE = 1600 / 1920;

async function open(ctx, id, theme) {
  const p = await ctx.newPage();
  await p.goto(`${base}/samples/live/${id}.html`, { waitUntil: "networkidle" });
  await p.evaluate((t) => document.documentElement.setAttribute("data-theme", t), theme);
  await sleep(p, 600);
  return p;
}
async function snap(p, name) {
  await p.mouse.move(1919, 1079);
  await p.screenshot({ type: "jpeg", quality: 84, path: out(`${name}.jpg`) });
  console.log(`${name}.jpg`);
}

try {
  for (const theme of ["light", "dark"]) {
    const ctx = await browser.newContext({ viewport: { width: 1920, height: 1080 }, deviceScaleFactor: SCALE, colorScheme: theme, acceptDownloads: true });
    for (const [id, k] of Object.entries(PICKS)) {
      for (const [view, go] of Object.entries(VIEWS)) {
        const name = `${id}-${view}`;
        if (ONLY[view] && ONLY[view] !== id) continue;
        if (theme === "dark" && !DARK.has(name)) continue;
        const p = await open(ctx, id, theme);
        try {
          p.__theme = theme;
          await go(p, k);
          await snap(p, theme === "dark" ? `${name}-dark` : name);
          await p.evaluate(() => localStorage.removeItem("trailsbi.icons"));
          if (theme === "light") facts[name] = await text(p);
        } catch (e) { console.log(`  ${name}: ${e.message.split("\n")[0]}`); }
        await p.close();
      }
      // Export: the Diagram saved as a picture twice, with names and with them hidden, side by side.
      if (theme === "light") {
        const p = await open(ctx, id, theme);
        try {
          await VIEWS.diagram(p, k);
          const files = [];
          for (const mask of [false, true]) {
            await p.locator(".dexp-btn").filter({ visible: true }).first().click();
            await sleep(p, 300);
            const box = p.locator(".dexp-pop .dexp-mask").filter({ visible: true }).first();
            if ((await box.isChecked()) !== mask) await box.click();
            const [dl] = await Promise.all([p.waitForEvent("download"), p.locator('.dexp-pop [data-exp="png"]').filter({ visible: true }).first().click()]);
            const f = fileURLToPath(new URL(`../.superpowers/${id}-export-${mask ? "masked" : "named"}.png`, import.meta.url));
            await dl.saveAs(f);
            files.push(readFileSync(f).toString("base64"));
            await p.keyboard.press("Escape");
          }
          const q = await ctx.newPage();
          await q.setContent(`<body style="margin:0;background:#eef1f5;display:flex;flex-direction:column;gap:28px;align-items:center;justify-content:center;height:1080px;padding:32px 48px;box-sizing:border-box">${files.map((b) => `<img src="data:image/png;base64,${b}" style="width:auto;height:auto;max-width:100%;max-height:480px;min-height:300px;object-fit:contain;background:#fff;border-radius:8px;box-shadow:0 1px 3px #0002">`).join("")}</body>`);
          await sleep(q, 400);
          await q.screenshot({ type: "jpeg", quality: 84, path: out(`${id}-export.jpg`) });
          console.log(`${id}-export.jpg`);
          await q.close();
        } catch (e) { console.log(`  ${id}-export: ${e.message.split("\n")[0]}`); }
        await p.close();
      }
    }
    // Multiple Workspaces: the Workspace view with a model picked, Scope open, and a measure traced.
    const ws = [
      ["ws-overview", async (p) => { await tab(p, "ws"); await press(p, "#dDetailed"); await sleep(p, 800); await find(p, "Competitive Marketing Analysis", "Semantic model"); }],
      ["ws-scope", async (p) => { await tab(p, "graph"); await press(p, "#scopeBtn"); }],
      ["ws-graph", async (p) => { await tab(p, "graph"); await press(p, "#lnMap"); await press(p, "#dCompact"); await find(p, "Units YoY Change %"); await press(p, "#lnGraph"); await sleep(p, 1800); }],
    ];
    for (const [name, go] of (WANT.length && !WANT.includes("ws") ? [] : ws)) {
      if (theme === "dark" && !DARK.has(name)) continue;
      const p = await open(ctx, "ws", theme);
      try {
        await go(p);
        await snap(p, theme === "dark" ? `${name}-dark` : name);
        if (theme === "light") facts[name] = await text(p);
      } catch (e) { console.log(`  ${name}: ${e.message.split("\n")[0]}`); }
      await p.close();
    }
    await ctx.close();
  }
} finally {
  writeFileSync(factsFile, JSON.stringify(facts, null, 1));
  await browser.close();
  server.close();
}
