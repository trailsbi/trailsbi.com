// Runs before first paint on the four live pages: marks the page for motion, unless the reader asked
// for less. Every animation's starting state is written under html.motion, so without this script, or
// with reduced motion, everything shows finished. States that only live.js can finish also wait for
// html.live-on, which live.js sets when it runs.
try {
  if (!matchMedia("(prefers-reduced-motion: reduce)").matches) document.documentElement.classList.add("motion");
} catch (e) { /* no matchMedia: no motion */ }
// Reports from TrailsBI 1.8.0 and earlier link to /#visual, later ones to /lineage/#visual. The embed section
// is hidden for now (the user, 8 Dec 2026), so both go to the visual's page, at its setup.
if (location.hash === "#visual" && (location.pathname === "/" || location.pathname === "/lineage/")) location.replace("/features/power-bi-visual/#get-the-visual");
