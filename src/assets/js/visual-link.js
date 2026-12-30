// Runs first on home and /lineage/, which have no motion script in 2.0.
// Reports from TrailsBI 1.8.0 and earlier link to /#visual, later ones to /lineage/#visual. The embed section
// is hidden for now (the user, 8 Dec 2026), so both go to the visual's page, at its setup.
if (location.hash === "#visual" && (location.pathname === "/" || location.pathname === "/lineage/")) location.replace("/lineage/power-bi-visual/#get-the-visual");
