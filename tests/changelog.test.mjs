// The changelog page: the tool's CHANGELOG.md in two columns, dates on the left and changes on the right,
// with an image for each change that can be seen (src/_data/changelogImages.json).
import { test } from "node:test";
import assert from "node:assert/strict";
import { existsSync, readFileSync, statSync } from "node:fs";
import { changes } from "../lib/changelog.js";
import { page, raw, exists } from "./helpers.mjs";
import release from "../src/_data/release.js";

const images = JSON.parse(readFileSync(new URL("../src/_data/changelogImages.json", import.meta.url), "utf8"));
const IMG = [{ start: "Graph view", file: "graph.jpg", alt: "The graph", width: 10, height: 5 }];
const main = () => page("/changelog/").querySelector("main");

test("a change that starts with bold text is an entry of its own, with that as its title", () => {
  const [a, b] = changes("- **Graph view** Lineage has a `switch`.\n- **Dark theme.** It follows the system.\n", IMG);
  assert.deepEqual([a.title, a.html.trim(), a.image.file], ["Graph view", "<p>Lineage has a <code>switch</code>.</p>", "graph.jpg"]);
  assert.deepEqual([b.title, b.html.trim(), b.image], ["Dark theme", "<p>It follows the system.</p>", undefined]);
});

test("when the text goes on as the same sentence, it keeps the title's words", () => {
  const [a] = changes("- **Scope** groups models by workspace.\n", []);
  assert.deepEqual([a.title, a.html.trim()], ["Scope", "<p>Scope groups models by workspace.</p>"]);
});

test("code in a title stays code, and a colon after it goes", () => {
  const [a] = changes("- **Cleanup and `--filter`**: marks pages.\n", []);
  assert.deepEqual([a.title, a.titleHtml, a.html.trim()], ["Cleanup and --filter", "Cleanup and <code>--filter</code>", "<p>marks pages.</p>"]);
});

test("changes without a title are one list, unless they have an image", () => {
  const got = changes("- one\n- two\n- Graph view in the header\n- three\n", IMG);
  assert.deepEqual(got.map((g) => [g.title, g.html.replace(/\s+/g, " ").trim(), g.image?.file]), [
    [undefined, "<ul> <li>one</li> <li>two</li> </ul>", undefined],
    [undefined, "<p>Graph view in the header</p>", "graph.jpg"],
    [undefined, "<ul> <li>three</li> </ul>", undefined],
  ]);
});

test("a list inside a change stays with it, unless its items have titles of their own", () => {
  const [a] = changes("- **Graph view** A switch.\n  - Uses the filters.\n", []);
  assert.match(a.html, /<li>Uses the filters\.<\/li>/);
  const got = changes("First release.\n\n- One page, with views:\n  - **Lineage**: where from.\n  - **Model**: all tables.\n- And more\n", []);
  assert.deepEqual(got.map((g) => [g.title, g.html.replace(/\s+/g, " ").trim()]), [
    [undefined, "<p>First release.</p>"],
    [undefined, "<p>One page, with views:</p>"],
    ["Lineage", "<p>where from.</p>"],
    ["Model", "<p>all tables.</p>"],
    [undefined, "<ul> <li>And more</li> </ul>"],
  ]);
});

test("HTML in the changelog is shown, not run", () => {
  assert.match(changes("- **X** <script>alert(1)</script>\n", [])[0].html, /&lt;script&gt;/);
});

test("each date has its changes beside it, and only the newest is marked New", () => {
  const days = main().querySelectorAll(".changelog > section");
  for (const d of days) assert.ok(d.querySelector(".when h2 time") && d.querySelector(".what"), "two columns");
  assert.deepEqual(days.map((d) => d.querySelectorAll(".new").length), days.map((_, i) => (i ? 0 : 1)));
  assert.ok(main().querySelectorAll(".change h3").length > 8);
});

test("every image of a released version is on the page, once. One without a version is for the next release", () => {
  const shown = main().querySelectorAll(".change img").map((i) => i.getAttribute("src"));
  const versions = release().releases.map((r) => r.version);
  for (const i of images) {
    if (versions.includes(i.version)) assert.ok(shown.includes("/img/changelog/" + i.file), `${i.version}: no change starts with "${i.start}"`);
  }
  assert.ok(shown.length >= 14, `${shown.length} images`);
  assert.equal(new Set(shown).size, shown.length, "an image is there twice");
});

test("the images exist, are described, sized as they are, and stay small", () => {
  for (const i of images) {
    const f = new URL("../src/img/changelog/" + i.file, import.meta.url);
    assert.ok(existsSync(f), i.file);
    assert.ok(statSync(f).size < 220 * 1024, `${i.file} is ${Math.round(statSync(f).size / 1024)} KB`);
    assert.ok(i.alt.length >= 30 && i.alt.length <= 200, `${i.file}: alt text of ${i.alt.length}`);
    const b = readFileSync(f);
    let at = 2; // JPEG: the first start-of-frame block has the size
    while (at < b.length && !(b[at + 1] >= 0xc0 && b[at + 1] <= 0xc3)) at += 2 + b.readUInt16BE(at + 2);
    assert.deepEqual([b.readUInt16BE(at + 7), b.readUInt16BE(at + 5)], [i.width, i.height], `${i.file}: its size`);
  }
  for (const img of main().querySelectorAll(".change img")) assert.equal(img.getAttribute("loading"), "lazy");
});

test("links to a change lead to it", () => {
  for (const a of main().querySelectorAll(".change h3 a")) assert.ok(main().querySelector(`[id="${a.getAttribute("href").slice(1)}"]`));
  const ids = main().querySelectorAll("[id]").map((e) => e.id);
  assert.equal(new Set(ids).size, ids.length);
  assert.ok(exists("/changelog/") && raw("/changelog/").includes("releases.atom"), "no feed");
});

// The title, the line and the update command sit in a card of their own (the user, 9 Dec 2026).
test("changelog: the title, the current version line and the update command are in one card above the releases", () => {
  const card = page("/changelog/").querySelector("main .changelog-intro");
  assert.ok(card, "no card");
  assert.ok(card.querySelector(".changelog-head h1") && card.querySelector(".lede") && card.querySelector(".cmd code"), "the card misses the title, the line or the command");
  assert.ok(card.nextElementSibling?.classList.contains("changelog"), "the releases do not follow the card");
});
