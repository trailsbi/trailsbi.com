// Line drawings of lineage for the home question cards and the social images.
// Each drawing is a few chips (the report's icon in its type colour, with a blank label bar)
// joined by org-chart lines. Colours come from CSS classes (components.css, .la), so the same
// SVG follows light and dark mode and needs no inline styles under the page's CSP.
import { readFileSync } from "node:fs";
import { createHash } from "node:crypto";

const icons = JSON.parse(readFileSync(new URL("../src/_data/icons.json", import.meta.url), "utf8")).icons;
const W = 84, H = 28;

// chips: [x, y, kind, icon, opts]; links: [from, to, opts]. Drawing space is 440 wide.
export const ART = {
  used: {
    chips: [[178, 18, "measure", "measure", { hi: 1 }], [20, 120, "visual", "v_matrix"], [178, 120, "visual", "v_bar"], [336, 120, "visual", "v_line"],
            [80, 230, "page", "page"], [270, 230, "page", "page"]],
    links: [[0, 1], [0, 2], [0, 3], [1, 4], [2, 4], [3, 5]],
  },
  unused: {
    chips: [[178, 18, "table", "table"], [6, 120, "column", "column"], [118, 120, "column", "column"], [230, 120, "column", "column", { dead: 1 }],
            [342, 120, "column", "column"], [60, 230, "visual", "v_bar"], [290, 230, "visual", "v_matrix"]],
    links: [[0, 1], [0, 2], [0, 3], [0, 4], [1, 5], [2, 5], [4, 6]],
  },
  rename: {
    chips: [[178, 18, "column", "column", { hi: 1 }], [40, 160, "visual", "v_bar", { warn: 1 }], [178, 160, "visual", "v_matrix", { warn: 1 }],
            [316, 160, "visual", "v_line", { warn: 1 }]],
    links: [[0, 1, { broken: 1 }], [0, 2, { broken: 1 }], [0, 3, { broken: 1 }]],
  },
  chain: {
    chips: [[10, 14, "source", "db"], [86, 70, "table", "table"], [162, 126, "column", "column", { hi: 1 }], [238, 182, "measure", "measure"], [314, 238, "visual", "v_bar"]],
    links: [[0, 1], [1, 2], [2, 3], [3, 4]],
  },
  inherit: {
    chips: [[178, 18, "model", "ws_model", { hi: 1 }], [20, 110, "table", "table"], [178, 110, "table", "table"], [336, 110, "table", "table"],
            [0, 200, "measure", "measure"], [96, 200, "column", "column"], [230, 200, "measure", "measure"], [356, 200, "visual", "v_bar"]],
    links: [[0, 1], [0, 2], [0, 3], [1, 4], [1, 5], [2, 6], [3, 7]],
  },
  doc: {
    chips: [[0, 14, "table", "table"], [0, 66, "column", "column"], [0, 118, "measure", "measure"], [0, 170, "model", "relationship"]],
    links: [],
    doc: { x: 250, y: 0, w: 176, h: 212 },
  },
  ready: {
    chips: [[178, 18, "model", "ws_model", { hi: 1 }], [40, 130, "table", "table", { ok: 1 }], [178, 130, "column", "column", { warn: 1 }], [316, 130, "measure", "measure", { ok: 1 }]],
    links: [[0, 1], [0, 2], [0, 3]],
  },
  secret: {
    chips: [[178, 18, "model", "ws_model", { hi: 1 }], [40, 130, "source", "key", { warn: 1 }], [178, 130, "query", "query", { ok: 1 }],
            [316, 130, "table", "table", { warn: 1 }]],
    links: [[0, 1], [0, 2], [0, 3]],
  },
};

const n = (v) => Math.round(v * 10) / 10;

/** The drawing as an SVG string: <svg class="la la-ID">. */
export function lineageArt(id) {
  const art = ART[id];
  if (!art) throw new Error(`No lineage drawing "${id}"`);
  const { chips, links, doc } = art;
  const box = (i) => { const [x, y] = chips[i]; return { x, y, cx: x + W / 2, b: y + H, cy: y + H / 2 }; };
  const marker = `la-ah-${id}`;
  let s = "";
  for (const [f, t, o = {}] of links) {
    const a = box(f), b = box(t), y1 = a.b, y2 = b.y - 3, dx = b.cx - a.cx, r = Math.min(6, Math.abs(dx) / 2), sg = dx > 0 ? 1 : -1, ym = y1 + r + 1;
    const d = Math.abs(dx) < 1 ? `M${a.cx} ${y1}V${y2}` :
      `M${a.cx} ${y1}V${n(ym - r)}Q${a.cx} ${n(ym)} ${n(a.cx + sg * r)} ${n(ym)}H${n(b.cx - sg * r)}Q${b.cx} ${n(ym)} ${b.cx} ${n(ym + r)}V${y2}`;
    if (o.broken) {
      const mid = n((ym + y2) / 2 + 10);
      s += `<path class="la-l" d="${d}"/><rect class="la-mask" x="${b.cx - 8}" y="${mid - 9}" width="16" height="18"/>`;
      s += `<path class="la-x" d="M${b.cx - 5} ${mid - 5}l10 10M${b.cx + 5} ${mid - 5}l-10 10"/>`;
    } else {
      s += `<path class="la-l" marker-end="url(#${marker})" d="${d}"/>`;
    }
  }
  if (doc) {
    const ty = doc.y + doc.h / 2;
    chips.forEach((c, i) => {
      const a = box(i), x1 = a.x + W;
      s += `<path class="la-l" marker-end="url(#${marker})" d="M${x1} ${a.cy}C${x1 + 50} ${a.cy} ${doc.x - 50} ${ty} ${doc.x - 3} ${ty}"/>`;
    });
    s += `<g class="la-doc" transform="translate(${doc.x} ${doc.y})"><rect class="la-box" x=".5" y=".5" width="${doc.w - 1}" height="${doc.h - 1}" rx="6"/>`;
    s += `<g class="k-page"><rect class="la-edge" width="3" height="${doc.h}" rx="1.5"/><g class="la-i" transform="translate(12 12) scale(.8)">${icons.page}</g></g>`;
    s += `<rect class="la-bar" x="40" y="18" width="90" height="7" rx="3.5"/>`;
    ["table", "column", "measure", "model"].forEach((k, j) => {
      const y = 60 + j * 32;
      s += `<rect class="la-edge k-${k}" x="14" y="${y - 12}" width="3" height="18" rx="1.5"/><rect class="la-bar" x="24" y="${y - 7}" width="${120 - j * 14}" height="6" rx="3"/>`;
      s += `<rect class="la-bar la-bar2" x="24" y="${y + 3}" width="${80 + j * 9}" height="4" rx="2"/>`;
    });
    s += `</g>`;
  }
  chips.forEach(([x, y, kind, icon, o = {}], i) => {
    const cls = ["la-c", `k-${kind}`, o.hi && "hi", o.dead && "dead"].filter(Boolean).join(" ");
    s += `<g class="${cls}" transform="translate(${x} ${y})">`;
    s += `<rect class="la-box" x=".5" y=".5" width="${W - 1}" height="${H - 1}" rx="5"${o.dead ? ' stroke-dasharray="4 3"' : ""}/>`;
    if (!o.dead) s += `<rect class="la-edge" width="3" height="${H}" rx="1.5"/>`;
    s += `<g class="la-i" transform="translate(9 6) scale(.67)">${icons[icon]}</g>`;
    s += `<rect class="la-bar" x="30" y="${H / 2 - 3}" width="${W - 42}" height="6" rx="3"/>`;
    if (o.warn) s += `<g class="la-w" transform="translate(${W - 8} -8) scale(.62)">${icons.missing}</g>`;
    if (o.ok) s += `<g class="la-ok" transform="translate(${W - 8} -8) scale(.62)">${icons.ui_check}</g>`;
    s += `</g>`;
  });
  const bottom = Math.max(...chips.map((c) => c[1]), doc ? doc.y + doc.h - H : 0) + H + 10;
  return `<svg class="la la-${id}" viewBox="-12 -12 464 ${bottom + 12}" aria-hidden="true" focusable="false">` +
    `<defs><marker id="${marker}" viewBox="0 0 8 8" refX="7" refY="4" markerWidth="6" markerHeight="6" orient="auto"><path class="la-ahp" d="M0 0L8 4L0 8z"/></marker></defs>${s}</svg>`;
}

/** Fingerprint of what the social images show; tools/og-images.mjs stores it next to the images. */
export function ogInputsHash(questions) {
  const shown = questions.map(({ slug, q, a, art }) => ({ slug, q, a, art: ART[art] }));
  return createHash("sha256").update(JSON.stringify({ v: 1, shown })).digest("hex").slice(0, 16);
}

/** The same for the components' social images (src/_data/components.json). */
export function ogComponentsHash(components) {
  const shown = components.map(({ slug, name, line, art }) => ({ slug, name, line, art: ART[art] }));
  return createHash("sha256").update(JSON.stringify({ v: 1, shown })).digest("hex").slice(0, 16);
}
