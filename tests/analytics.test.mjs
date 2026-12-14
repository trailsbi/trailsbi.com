import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { page, pages } from "./helpers.mjs";

// The user, 14 Dec 2026: count visits (design partner page, referrers, UTM tags) with a free, cookieless
// service and no consent banner; no Google Analytics. GoatCounter, its script served from this site.
const site = JSON.parse(readFileSync(new URL("../src/_data/site.json", import.meta.url), "utf8"));
const GC = "https://trailsbi.goatcounter.com";

test("site.json names the GoatCounter site", () => {
  assert.equal(site.analytics, GC);
});

test("every page with the site layout counts the visit with the local GoatCounter script", () => {
  let n = 0;
  for (const u of pages()) {
    const doc = page(u);
    if (!doc.querySelector('meta[http-equiv="Content-Security-Policy"]')) continue;
    const s = doc.querySelectorAll("script[data-goatcounter]");
    assert.equal(s.length, 1, `${u}: ${s.length} counting scripts`);
    assert.equal(s[0].getAttribute("data-goatcounter"), `${GC}/count`, u);
    assert.equal(s[0].getAttribute("src"), "/assets/js/count.js", u);
    n++;
  }
  assert.ok(n > 20, `only ${n} pages checked`);
  assert.equal(page("/design-partners/").querySelectorAll("script[data-goatcounter]").length, 1);
});

test("no Google Analytics, tag manager or other analytics service anywhere", () => {
  for (const u of pages()) {
    const html = page(u).toString();
    assert.doesNotMatch(html, /googletagmanager|google-analytics|gtag\(|plausible\.io|cloudflareinsights/, u);
  }
});

test("the security policy lets the counter reach GoatCounter and nothing else new", () => {
  const csp = page("/").querySelector('meta[http-equiv="Content-Security-Policy"]').getAttribute("content");
  assert.match(csp, /script-src 'self';/, "scripts still only from this site");
  assert.match(csp, new RegExp(`connect-src 'self' ${GC.replace(/\./g, "\\.")};`));
  assert.match(csp, new RegExp(`img-src 'self' data: ${GC.replace(/\./g, "\\.")};`));
});

test("the privacy policy names GoatCounter and what it receives, and no longer says the site has no analytics", () => {
  const main = page("/privacy/").querySelector("main");
  const t = main.text.replace(/\s+/g, " ");
  assert.ok(main.querySelector('a[href="https://www.goatcounter.com/help/privacy"]'), "no link to GoatCounter's privacy policy");
  for (const s of ["without cookies", "utm_source", "country", "does not store your IP address", "Finland and Germany"]) assert.ok(t.includes(s), `privacy misses ${s}`);
  assert.doesNotMatch(t, /No cookies, analytics/);
  assert.doesNotMatch(t, /website collect nothing/);
  assert.doesNotMatch(page("/trust/").querySelector("main").text, /this website collect nothing/);
});

test("clicks on Book 30 minutes and Email us count as GoatCounter events, since Cal.com and mail apps are not on this site", () => {
  const dp = page("/design-partners/").querySelector("main");
  assert.equal(dp.querySelector(`a[href="${site.partnerBooking}"]`).getAttribute("data-goatcounter-click"), "book-call");
  assert.equal(dp.querySelector('a.btn[href^="mailto:"]').getAttribute("data-goatcounter-click"), "email-us");
  assert.equal(page("/").querySelector(`main a[href="${site.partnerBooking}"]`).getAttribute("data-goatcounter-click"), "book-call-home");
});
