// Copies the TrailsBI 2.0 design system's built files from its own repo (trailsbi/trailsbi-design-system,
// checked out at ../trailsbi-design-system or TRAILSBI_DESIGN_DIR) into the site, so the site and the tool
// draw from one file: assets/trailsbi.css -> src/assets/css/,
// and Inter -> src/assets/fonts/. Run it after the design system changes;
// tests/css.test.mjs fails while the copies differ.
import { copyFileSync, existsSync } from "node:fs";
import { join, resolve } from "node:path";

const from = join(resolve(process.env.TRAILSBI_DESIGN_DIR || "../trailsbi-design-system"), "assets");
if (!existsSync(from)) { console.error(`No design system at ${from}`); process.exit(1); }
const copies = [
  ["trailsbi.css", "src/assets/css/trailsbi.css"],
  ["fonts/inter-latin-wght-normal.woff2", "src/assets/fonts/inter-latin-wght.woff2"],
];
for (const [a, b] of copies) { copyFileSync(join(from, a), b); console.log(`${a} -> ${b}`); }
