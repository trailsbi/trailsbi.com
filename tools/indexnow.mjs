// Tells search engines (Bing, Yandex, Seznam, Naver and others that share IndexNow) which pages changed,
// so they recrawl them in hours instead of days. Run by .github/workflows/pages.yml:
//
//   node tools/indexnow.mjs changed [_site]   before deploy: the pages whose built HTML differs from the live
//                                             site, new pages, and pages gone from the sitemap (every page when
//                                             INDEXNOW_ALL=true). Prints them,
//                                             and writes urls=<json> to $GITHUB_OUTPUT when it is set.
//   URLS='[...]' node tools/indexnow.mjs submit
//                                             after deploy: waits until the key file is live, then pings.
//
// The key is site.json's indexnowKey, served at /<key>.txt (src/indexnow-key.njk). It is public by design.
import { readFileSync, appendFileSync, existsSync } from "node:fs";
import { join } from "node:path";

const site = JSON.parse(readFileSync(new URL("../src/_data/site.json", import.meta.url), "utf8"));
const host = new URL(site.url).host;
const key = site.indexnowKey;
const keyLocation = `${site.url}/${key}.txt`;
const ENDPOINT = "https://api.indexnow.org/indexnow";

const locs = (xml) => [...xml.matchAll(/<loc>([^<]+)<\/loc>/g)].map((m) => m[1].trim());

async function get(url) {
  try {
    const res = await fetch(url, { signal: AbortSignal.timeout(20000), redirect: "manual" });
    return { status: res.status, body: res.ok ? Buffer.from(await res.arrayBuffer()) : null };
  } catch {
    return { status: 0, body: null };
  }
}

/** The built file for a page URL on the site. */
function built(dir, url) {
  let p = decodeURIComponent(new URL(url).pathname);
  if (p.endsWith("/")) p += "index.html";
  return join(dir, p);
}

async function changed(dir) {
  const now = locs(readFileSync(join(dir, "sitemap.xml"), "utf8"));
  // INDEXNOW_ALL=true (the workflow's "Send every page to IndexNow" box): every page, changed or not.
  if (process.env.INDEXNOW_ALL === "true") return [...now].sort();
  const live = await get(`${site.url}/sitemap.xml`);
  const before = live.body ? locs(live.body.toString("utf8")) : [];
  const out = before.filter((u) => !now.includes(u)); // gone: engines should drop them
  const queue = [...now];
  // A few at a time, to be gentle with GitHub Pages.
  await Promise.all(Array.from({ length: 6 }, async () => {
    for (let u; (u = queue.shift()); ) {
      const file = built(dir, u);
      const { body } = await get(u);
      if (!body || !existsSync(file) || !body.equals(readFileSync(file))) out.push(u);
    }
  }));
  return out.sort();
}

async function submit(urls) {
  if (!urls.length) return console.log("IndexNow: nothing changed, no ping.");
  // Engines fetch the key file to check the ping; on the first deploy it is brand new, so wait for it.
  for (let i = 0; ; i++) {
    const res = await get(keyLocation);
    if (res.body && res.body.toString("utf8").trim() === key) break;
    if (i >= 30) throw new Error(`IndexNow: ${keyLocation} is not live after 5 minutes (status ${res.status})`);
    await new Promise((r) => setTimeout(r, 10000));
  }
  const res = await fetch(ENDPOINT, {
    method: "POST",
    headers: { "Content-Type": "application/json; charset=utf-8" },
    body: JSON.stringify({ host, key, keyLocation, urlList: urls.slice(0, 10000) }),
    signal: AbortSignal.timeout(30000),
  });
  const text = await res.text();
  // 200 and 202 are both success (202: the key is still being checked). 429: too many pings, try next time.
  if (res.status === 429) return console.log(`::warning::IndexNow said too many requests (429); ${urls.length} URLs not sent.`);
  if (!res.ok) throw new Error(`IndexNow: ${res.status} ${text}`);
  console.log(`IndexNow: sent ${urls.length} URLs (${res.status}).`);
}

const [cmd, arg] = process.argv.slice(2);
if (cmd === "changed") {
  const urls = await changed(arg ?? "_site");
  console.log(urls.length ? `Changed:\n${urls.join("\n")}` : "No pages changed.");
  if (process.env.GITHUB_OUTPUT) appendFileSync(process.env.GITHUB_OUTPUT, `urls=${JSON.stringify(urls)}\n`);
} else if (cmd === "submit") {
  await submit(JSON.parse(process.env.URLS || "[]"));
} else {
  console.error("Usage: node tools/indexnow.mjs changed [_site] | submit (URLS='[...]')");
  process.exit(2);
}
