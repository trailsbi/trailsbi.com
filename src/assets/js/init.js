// Runs before first paint on the four live pages: marks the page for motion, unless the reader asked
// for less. Every animation's starting state is written under html.motion, so without this script, or
// with reduced motion, everything shows finished. States that only live.js can finish also wait for
// html.live-on, which live.js sets when it runs.
try {
  if (!matchMedia("(prefers-reduced-motion: reduce)").matches) document.documentElement.classList.add("motion");
} catch (e) { /* no matchMedia: no motion */ }
