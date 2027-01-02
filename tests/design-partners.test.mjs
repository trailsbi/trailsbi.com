import { test } from "node:test";
import assert from "node:assert/strict";
import { page, pages } from "./helpers.mjs";

const MAIL = "partner@trailsbi.com";
const main = () => page("/design-partners/").querySelector("main");
const mailBtn = () => main().querySelector('a.btn[href^="mailto:"]');

test("the design partners page opens an email with its subject and optional questions", () => {
  const url = new URL(mailBtn().getAttribute("href").replace(/&amp;/g, "&"));
  assert.equal(url.protocol, "mailto:");
  assert.equal(url.pathname, MAIL);
  const href = mailBtn().getAttribute("href");
  assert.ok(!href.includes("+") && href.length < 1500, "a mail app would show plus signs, or cut it");
  assert.equal(url.searchParams.get("subject"), "TrailsBI - Design Partner Opportunity");
  assert.deepEqual(url.searchParams.get("body").split("\r\n").filter(Boolean), [
    "Hi,",
    "(Every question is optional. Just saying hi is fine.)",
    "What I do with Power BI, and who depends on it:",
    "The last time Power BI work took far longer than it should have:",
    "How I get by today (tools, spreadsheets, asking someone):",
    "If I had a magic wand, the one thing I'd never do by hand again:",
  ]);
});

test("the address can be copied, for people whose browser opens no mail app", () => {
  const code = main().querySelector(".cmd code");
  assert.equal(code.text, MAIL);
  assert.equal(main().querySelector(".cmd .copy").getAttribute("data-copy"), code.getAttribute("id"));
});

test("the page has its intro, two grids of six cards, and no number of partners", () => {
  const t = main().text.replace(/\s+/g, " ");
  assert.ok(t.includes("We at TrailsBI are on a mission to 10x your productivity by rethinking how teams work with Power BI today. We are on the lookout for design partners to shape what comes next."));
  assert.deepEqual(main().querySelectorAll("h2").map((h) => h.text), ["Is this you?", "What you get", "What we ask"]);
  // The roles as cards with an icon, and what you get as one numbered grid (design decision, 2 Jan 2027).
  assert.equal(main().querySelectorAll(".box-cards").length, 1);
  assert.equal(main().querySelectorAll(".box-cards li h3").length, 6);
  assert.equal(main().querySelectorAll(".box-cards li .dp-icon svg").length, 6);
  assert.deepEqual(main().querySelectorAll(".dp-grid li .dp-num").map((n) => n.text), ["01", "02", "03", "04", "05", "06"]);
  assert.doesNotMatch(t, /\b(five|5) (teams|design partners|partners)/i);
  assert.match(t, /Don't send project files/);
  assert.ok(main().querySelector('a[href="/privacy/"]'));
});

test("no page has a form, and the security policy still blocks them", () => {
  for (const u of pages()) {
    const doc = page(u);
    assert.equal(doc.querySelectorAll("form").length, 0, u);
    const csp = doc.querySelector('meta[http-equiv="Content-Security-Policy"]');
    if (csp) assert.ok(csp.getAttribute("content").includes("form-action 'none'"), u);
  }
});

test("the footer links to it under Resources", () => {
  const col = page("/").querySelectorAll("footer.foot .tb-footer__cols > div").find((d) => d.querySelector("h2")?.text === "Resources");
  assert.ok(col.querySelectorAll("a").some((a) => a.getAttribute("href") === "/design-partners/" && a.text === "Design partners"));
});

test("the privacy policy says what is kept of a design partner, and no longer that nothing is", () => {
  const t = page("/privacy/").querySelector("main").text.replace(/\s+/g, " ");
  assert.ok(t.includes(MAIL));
  assert.match(t, /If you write to us as a design partner, at .*, we keep your email and our notes/);
  assert.match(t, /delete them when you ask/);
  assert.doesNotMatch(t, /because we hold none|collects nothing about you/);
  assert.doesNotMatch(page("/trust/").querySelector("main").text, /collects nothing about you/);
  assert.match(t, /If you book a call with us, you book it on Cal\.com/);
  assert.ok(page("/privacy/").querySelector('main a[href="https://cal.com/privacy"]'), "no link to Cal.com's privacy policy");
  assert.match(t, /we delete the booking from Cal\.com too/);

});

// The ask in more places (the user, 13 Dec 2026): booking first, and the ask on home, articles, docs and samples.
const BOOK = "https://cal.com/trailsbi/design-partner";

test("the design partners page books a call first, then offers email", () => {
  const btns = main().querySelectorAll(".write a.btn");
  assert.equal(btns[0].getAttribute("href"), BOOK);
  assert.equal(btns[0].text, "Book 30 minutes");
  assert.ok(btns[1].getAttribute("href").startsWith("mailto:"));
});

test("home ends with the ask: a call to book and the design partners page", () => {
  const sec = page("/").querySelector("main").querySelectorAll("section").at(-1);
  assert.equal(sec.querySelector("h2").text, "Bring the Power BI task you dread."); // the 2.0 boards
  assert.ok(sec.querySelector(`a.tb-btn[href="${BOOK}"]`));
  assert.ok(sec.querySelector('a[href="/design-partners/"]'));
});

// Samples ends with the homepage's band, not a gray box of its own (the user, 31 Dec 2026).
test("the samples page ends with the homepage's design partner band", () => {
  const band = page("/samples/").querySelector("main .samples-band .tb-band");
  assert.ok(band, "no band");
  assert.equal(band.querySelector("h2").text, "Bring the Power BI task you dread.");
  assert.ok(band.querySelector(`a.tb-btn[href="${BOOK}"]`) && band.querySelector('a.tb-btn[href="/design-partners/"]'));
  assert.doesNotMatch(page("/samples/").querySelector("main").text, /Want this on your own Power BI/);
});

test("every article, doc and the samples page link to the design partners page, without a number", () => {
  const want = pages().filter((u) => /^\/(blog|docs|problems)\/./.test(u) || u === "/samples/");
  const missing = want.filter((u) => {
    const doc = page(u);
    const isPage = doc.querySelector(".article-side, .docs-main") || u === "/samples/";
    return isPage && !doc.querySelector('main a[href="/design-partners/"]');
  });
  assert.deepEqual(missing, []);
  for (const u of want) assert.doesNotMatch(page(u).querySelector("main")?.text ?? "", /\b(five|5) (teams|design partners|partners)\b/i, u);
});
