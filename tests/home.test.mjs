import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { page, draftsSite } from "./helpers.mjs";

const site = JSON.parse(readFileSync(new URL("../src/_data/site.json", import.meta.url), "utf8"));
const components = JSON.parse(readFileSync(new URL("../src/_data/components.json", import.meta.url), "utf8"));
import release from "../src/_data/release.js";
const version = release().version;
const home = () => page("/");

test("headline", () => {
  assert.equal(home().querySelector("h1").text.replace(/\u00a0|&nbsp;/g, " ").trim(), "Your 10x Productivity tools for accelerated end-to-end Power BI development");
  assert.match(home().querySelector("h1").innerHTML, /Power(&nbsp;|\u00a0)BI/, "Power BI stays on one line");
  assert.equal(home().querySelector("title").text.trim(), "TrailsBI: free tools for Power BI projects, Lineage, Scan and Diff");
});

test("hero lede: one paragraph, one beat per tool, each tool's name stressed", () => {
  assert.deepEqual(home().querySelectorAll(".hero .lede").map((p) => p.text.trim()), [
    "Scan traces passwords, keys and typed data in your project, before you share it. Lineage shows where every field comes from and where it goes, model health and AI readiness. Diff tells you what a change breaks, before you publish your reports to a broader audience.",
  ]);
  assert.deepEqual(home().querySelectorAll(".hero .lede strong").map((s) => s.text), ["Scan", "Lineage", "Diff"]);
  assert.deepEqual(home().querySelectorAll(".hero .lede .beat").map((s) => s.querySelector("strong")?.text), ["Scan", "Lineage", "Diff"], "one beat per tool, each starting with its name");
});

// One section per tool after the hero, each like its tool page's hero: the words on the left, the tool
// working on the right. The heading is the TrailsBI logo, a divider and the tool's name.
const PITCH = {
  scan: "Scan traces passwords, keys and typed data in your project, before you share it.",
  lineage: "Lineage shows where every field comes from and where it goes, model health and AI readiness.",
  diff: "Diff tells you what a change breaks, before you publish your reports to a broader audience.",
};
// One section for the three tools (the user, 9 Dec 2026: mockup C): a list on the left, each tool's logo |
// name, and for the open one its line, command, questions and docs; the open tool's live panel on the right.
test("Scan, Lineage and Diff share one section after the hero: a list of the three, and the open one's live panel", () => {
  const sections = home().querySelectorAll("main > section");
  assert.ok(sections[0].classList.contains("hero"));
  const s = sections[1];
  assert.ok(s.classList.contains("tools-sec"), "the second section is not the tools section");
  assert.equal(s.getAttribute("aria-labelledby"), "tools-h");
  assert.equal(s.querySelector("h2#tools-h").text.trim(), "Before you share, change or publish");
  assert.equal(s.querySelector("#tools-h + .intro").text.trim(), "Scan finds what shouldn't leave, Lineage shows what a change touches, Diff tells you what it breaks.");
  const items = s.querySelectorAll(".tools-list > li");
  assert.deepEqual(items.map((li) => li.getAttribute("data-tool")), ["scan", "lineage", "diff"]);
  assert.ok(items[0].classList.contains("on") && items[0].getAttribute("aria-current") === "true", "Scan is not open first");
  items.forEach((li) => {
    const slug = li.getAttribute("data-tool"), name = slug[0].toUpperCase() + slug.slice(1);
    const h = li.querySelector(`h3#${slug}-h`);
    const btn = h.querySelector("button.tool-open");
    assert.ok(btn, `${name}: the name does not open it`);
    assert.equal(btn.getAttribute("aria-expanded"), slug === "scan" ? "true" : "false");
    assert.ok(btn.querySelector(".tool-logo svg") && btn.querySelector(".tool-bar[aria-hidden=true]"), `${name}: no logo and divider`);
    assert.equal(h.text.replace(/\s+/g, " ").trim(), `TrailsBI ${name}`);
    const more = li.querySelector(".tool-more");
    assert.equal(btn.getAttribute("aria-controls"), more.getAttribute("id"));
    assert.equal(more.querySelector(".lede").text.trim(), PITCH[slug]);
    assert.ok(more.querySelector(".cmd code").text.startsWith(`trailsbi ${slug} `), `${name}: no command`);
    assert.equal(more.querySelectorAll(".btn, .actions").length, 0, `${name}: buttons under the questions`); // removed (the user, 9 Dec 2026)
    assert.ok(li.querySelector(":scope > .tool-progress[aria-hidden=true]"), `${name}: no progress bar`);
    const panel = s.querySelector(`.tools-panels > .tool-panel[data-tool="${slug}"] .live-panel[data-live="${slug}"]`);
    assert.ok(panel?.querySelector("button.live-pause"), `${name}: no live panel with a pause button`);
    assert.match(panel.querySelector("footer").text.replace(/\s+/g, " "), /^\s*From Microsoft's [\w ]+ sample\s*(Pause\s*)?Open this sample report\s*$/, `${name}: no sample line under the panel`);
  });
  assert.equal(home().querySelectorAll(".tool-sec").length, 0, "the three sections are still there");
});

const ANSWERS = {
  scan: ["Is there any saved keys in the project?", "Is it safe to push the project to Git?", "Is there any typed data in the queries?", "Which values are picked in filters?"],
  lineage: ["Where is this measure used?", "Where does this number come from?", "Which columns can I safely remove?", "Is the model ready for Copilot?"],
  diff: ["What breaks if I rename this?", "What changed since the last version?", "Which visuals may show different numbers?", "What does this pull request change?"],
};
test("each tool lists the questions it answers, after its command", () => {
  for (const [slug, qs] of Object.entries(ANSWERS)) {
    const text = home().querySelector(`.tools-list > li[data-tool="${slug}"] .tool-more`);
    const box = text.querySelector(".install + .tool-answers");
    assert.ok(box, `${slug}: no questions after the command`);
    assert.equal(box.querySelector("h4")?.text.trim(), "What it answers?");
    assert.deepEqual(box.querySelectorAll("li").map((li) => li.text.trim()), qs, `${slug}: not its questions`);
  }
});

// The offline note as on the tool pages (the user, 9 Dec 2026), in place of "100% offline · free & open source · GitHub".
test("hero has the install command, the uv variant, the offline note with the trust page link under it, and no button or version line", () => {
  const hero = home().querySelector(".hero");
  const code = hero.querySelector("code[data-pip]");
  assert.equal(code.getAttribute("data-pip"), "pip install trailsbi");
  assert.equal(code.getAttribute("data-uv"), "uv tool install trailsbi");
  assert.equal(hero.querySelector(".btn"), null, "the Sample Report button is still in the hero");
  const note = hero.querySelector(".install + p.hero-note");
  assert.ok(note, "no offline note under the install command");
  assert.equal(note.text.replace(/\s+/g, " ").trim(), "TrailsBI runs on your machine. It makes no network calls, sends no telemetry and needs no sign-in, and it reads your project's metadata, never its imported data. Visit our trust page");
  assert.equal(note.querySelector("a")?.getAttribute("href"), "/trust/");
  assert.equal(hero.querySelector(".facts-line"), null, "the old facts line is still there");
  assert.ok(!hero.text.includes(`Version ${version}`), "the version line is still in the hero");
  assert.equal(hero.querySelector(".meta-line"), null);
});

// The questions are a stack of cards (live.js turns them one by one; without it they are a list), in
// the order of `area` in questions.json.
const STACK = ["/power-bi-where-used/", "/power-bi-column-level-lineage/", "/power-bi-impact-analysis-rename-delete/",
  "/find-unused-columns-measures-power-bi/", "/inherited-power-bi-model/", "/document-power-bi-model/"];

test("questions section: the six people's quotes as a stack of cards, each card a link to its problem page", () => {
  const cards = home().querySelectorAll(".qstack > li.qs-card");
  assert.deepEqual(cards.map((c) => c.querySelector("a").getAttribute("href")), STACK);
  for (const c of cards) {
    const a = c.querySelector("a.qcard");
    assert.ok(a, "the card is not one link");
    assert.equal(a.querySelectorAll("blockquote").length, 1, "one quote per card");
    assert.equal(c.querySelectorAll("svg.la, h3, .txt").length, 0, "the card shows more than the quote");
    assert.equal(a.querySelectorAll("a").length, 0, "a link inside the card link");
  }
});

test("question cards name their problem for screen readers", () => {
  const qs = JSON.parse(readFileSync(new URL("../src/_data/questions.json", import.meta.url), "utf8"));
  for (const c of home().querySelectorAll(".qstack > li")) {
    const q = qs.find((x) => x.url === c.querySelector("a").getAttribute("href")).q;
    assert.equal(c.querySelector(".vh").text.trim(), q);
  }
});

test("question card quotes show the source only: no date, no thread link", () => {
  for (const cite of home().querySelectorAll(".qstack cite")) {
    assert.doesNotMatch(cite.text, /\b(19|20)\d\d\b/, `dated: ${cite.text.trim()}`);
    assert.equal(cite.querySelector("a"), null, `thread link in: ${cite.text.trim()}`);
  }
});

test("the Copilot card appears on the Problems page only in drafts builds, after the six", () => {
  const live = ["/power-bi-where-used/", "/power-bi-impact-analysis-rename-delete/", "/find-unused-columns-measures-power-bi/",
    "/power-bi-column-level-lineage/", "/inherited-power-bi-model/", "/document-power-bi-model/"];
  const rows = draftsSite().page("/problems/").querySelectorAll(".problem-feature").map((r) => r.querySelector("h2 a").getAttribute("href"));
  assert.deepEqual(rows, [...live, "/power-bi-copilot-readiness-check/"]);
  assert.equal(draftsSite().page("/").querySelectorAll(".qstack > li").length, 6, "home stays at the six live problems in drafts builds");
});

// Home order (the user, 3 Dec 2026): the tools, the questions, the security band, then setup last
// before the footer. The embed section moved to /lineage/ until it works for every tool.
test("home: the tools, the questions, the security band, the setup steps, then the design partner ask; the embed section is on /lineage/", () => {
  assert.deepEqual(home().querySelectorAll("main > section").map((s) => s.getAttribute("aria-labelledby") ?? s.getAttribute("class")),
    ["hero", "tools-h", "qs-h", "band-h", "steps-h", "dp-h"]);
  assert.equal(home().querySelectorAll(".steps > li").length, 3);
  assert.ok(home().querySelector(".band a[href='/trust/']"));
  assert.equal(home().querySelector("#visual"), null, "the embed section is still on home");
  // Hidden on /lineage/ too until every view is in the visual (the user, 8 Dec 2026).
  for (const u of ["/scan/", "/diff/", "/lineage/"]) assert.equal(page(u).querySelector("#visual"), null, `${u} has the embed section`);
});

test("home structured data is a SoftwareApplication with the current version", () => {
  const ld = home().querySelectorAll('script[type="application/ld+json"]').map((s) => JSON.parse(s.text));
  const app = ld.find((b) => b["@type"] === "SoftwareApplication");
  assert.ok(app, "no SoftwareApplication");
  assert.equal(app.softwareVersion, version);
  assert.equal(app.name, "TrailsBI");
  for (const name of ["Lineage", "Scan", "Diff"]) assert.ok(app.description.includes(name), `the description doesn't name ${name}`);
});

test("home has no demo or tour (they are on /lineage/), and no answer panel (Lineage plays like Scan and Diff)", () => {
  assert.equal(home().querySelector(".demo, .tour"), null);
  assert.equal(home().querySelector(".answer"), null);
});

test("questions section heading", () => {
  assert.equal(home().querySelector("#qs-h").text.trim(), "Real Questions by Power BI Developers");
});

// The words to highlight on each card come from `highlight` in questions.json; the quote's text stays
// exactly as verified. Each phrase is a <mark> with one span per word, so the words are marked in turn.
// The phrases the user picked for each card, 3 Dec 2026.
const HIGHLIGHT = {
  "/power-bi-where-used/": ["which reports use which measures?"],
  "/power-bi-column-level-lineage/": ["table and column specific lineage", "tool to show where tables and columns are used, not just models"],
  "/power-bi-impact-analysis-rename-delete/": ["Model changes like rename don't flow out to all the reports"],
  "/find-unused-columns-measures-power-bi/": ["60%+ of the fields in my models aren't being used"],
  "/inherited-power-bi-model/": ['"star destroyer schema"'],
  "/document-power-bi-model/": ["way to retrieve all measures from one pbix file"],
};
const unesc = (t) => t.replace(/&#39;|&apos;/g, "'").replace(/&quot;/g, '"').replace(/&amp;/g, "&");

test("every card highlights its chosen phrases word by word, the quote's text unchanged, and no pause button", () => {
  const quotes = JSON.parse(readFileSync(new URL("../src/_data/quotes.json", import.meta.url), "utf8"));
  const qs = JSON.parse(readFileSync(new URL("../src/_data/questions.json", import.meta.url), "utf8"));
  const cards = home().querySelectorAll(".qstack > li");
  assert.deepEqual(cards[0].querySelectorAll("mark.hl .w").map((w) => w.text), ["which", "reports", "use", "which", "measures?"]);
  for (const c of cards) {
    const item = qs.find((x) => x.url === c.querySelector("a").getAttribute("href"));
    assert.deepEqual(c.querySelectorAll("mark.hl").map((m) => unesc(m.text.trim())), HIGHLIGHT[item.url], `${item.url}: highlighted phrases`);
    assert.deepEqual(c.querySelectorAll("mark.hl .w").map((w) => unesc(w.text)), HIGHLIGHT[item.url].flatMap((h) => h.split(/\s+/)), `${item.url}: not one span per word`);
    assert.equal(unesc(c.querySelector("blockquote p").text), `“${quotes[item.quote].text}”`, `${item.url}: the quote's text changed`);
  }
  assert.equal(home().querySelector(".q-pause, .q-foot"), null, "the questions still have a pause button");
  // Carousel dots under the stack, one per card, to bring that card to the top; the first is current.
  const dots = home().querySelectorAll(".qstack + .q-dots[role=group] > button[type=button]");
  assert.deepEqual(dots.map((d) => d.getAttribute("aria-label")), cards.map((_, i) => `Question ${i + 1} of ${cards.length}`));
  assert.deepEqual(dots.map((d) => d.getAttribute("aria-current")), cards.map((_, i) => (i === 0 ? "true" : "false")));
  assert.equal(home().querySelector(".q-dot, .bento"), null, "the signal on the grid is still there");
});

test("questions section has no subtitle: the cards follow the heading", () => {
  assert.equal(home().querySelector("#qs-h + .intro"), null);
  assert.ok(home().querySelector("#qs-h + .qstack"));
});

test("setup steps: title and three numbered steps, with no background art", () => {
  assert.equal(home().querySelector("#steps-h").text.trim(), "Setup in 3, 2, 1...");
  const steps = home().querySelectorAll(".steps > li");
  assert.deepEqual(steps.map((s) => s.querySelector("h3").text.trim()),
    ["Step 1: Save as a Power BI project", "Step 2: Install TrailsBI", "Step 3: Run it on the project"]);
  for (const s of steps) {
    assert.equal(s.querySelector(".step-ic"), null, "icon tiles were removed");
    // The Copy buttons' icons are not art (the user, 8 Dec 2026).
    assert.deepEqual(s.querySelectorAll("svg").filter((g) => !g.closest(".copy")), [], "background art is still there");
  }
});

// Two rows (the user, 3 Dec 2026): Steps 1 and 2, then Step 3 across the width with a column per tool,
// each with its own command. Step 2 keeps the install command.
test("setup step 3 has a column for Scan, Lineage and Diff, each with its own command", () => {
  const [s1, s2, s3] = home().querySelectorAll(".steps > li");
  assert.deepEqual([s1, s2, s3].map((s) => s.getAttribute("class")), ["card st-1", "card st-2", "card st-3"]);
  assert.equal(s1.querySelector(".cmd"), null);
  assert.equal(s2.querySelector(".cmd code").text.trim(), "pip install trailsbi");
  const runs = s3.querySelectorAll(".runs > li");
  assert.deepEqual(runs.map((r) => r.querySelector("h4").text.trim()), ["Scan", "Lineage", "Diff"]);
  assert.deepEqual(runs.map((r) => r.querySelector(".cmd code").text.trim()), ['trailsbi scan "Sales.pbip"', 'trailsbi lineage "Sales.pbip"', 'trailsbi diff "Sales.pbip"']);
  assert.equal(s3.querySelectorAll(".cmd").length, 3, "step 3 has a command outside the tool columns");
  assert.equal(new Set(home().querySelectorAll(".steps code").map((c) => c.getAttribute("id"))).size, 4, "the commands' ids are not unique");
});

test("no 'All the problems' link under the question cards", () => {
  assert.ok(!home().querySelector("main").text.includes("All the problems TrailsBI answers"));
});

test("security band intro", () => {
  assert.equal(home().querySelector("#band-h + .intro").text.trim(),
    "We understand that your Enterprise IP is yours to protect. You can trust TrailsBI. Trust");
  assert.equal(home().querySelector("#band-h + .intro a").text.trim(), "Trust");
});

test("the trust band puts the six facts on a review sheet with a grey shield behind it", () => {
  const band = home().querySelector(".band");
  const sheet = band.querySelector(".sheet");
  assert.ok(sheet, "no review sheet");
  assert.equal(sheet.querySelectorAll(".facts > div").length, 6);
  const shield = band.querySelector(".sheet-wrap > svg.sheet-shield");
  assert.ok(shield, "no shield behind the sheet");
  assert.equal(shield.getAttribute("aria-hidden"), "true");
  assert.equal(band.querySelectorAll(".seal, .band-shield, .fact-ic").length, 0);
});

test("the page policy allows frames only from YouTube's privacy-enhanced player", () => {
  const csp = home().querySelector('meta[http-equiv="Content-Security-Policy"]').getAttribute("content");
  assert.match(csp, /frame-src 'self' https:\/\/www\.youtube-nocookie\.com(;|$)/);
});
