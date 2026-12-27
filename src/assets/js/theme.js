// Appearance (2.0): light by default, dark when the system asks for it, unless the visitor picked Light or
// Dark in the footer's switch. Loaded in <head>, before the page draws, so it never flashes the wrong theme.
// The choice is remembered on this device only (localStorage "trailsbi-theme"); nothing leaves the browser.
(function () {
  var KEY = "trailsbi-theme";
  var root = document.documentElement;
  function saved() { try { return localStorage.getItem(KEY) || "system"; } catch (e) { return "system"; } }
  function apply(choice) {
    if (choice === "light" || choice === "dark") root.setAttribute("data-theme", choice);
    else root.removeAttribute("data-theme");
  }
  apply(saved());
  document.addEventListener("DOMContentLoaded", function () {
    var box = document.querySelector("[data-theme-switch]");
    if (!box) return;
    var buttons = box.querySelectorAll("[data-theme-choice]");
    function mark(choice) { buttons.forEach(function (b) { b.setAttribute("aria-pressed", String(b.getAttribute("data-theme-choice") === choice)); }); }
    mark(saved());
    box.hidden = false;
    buttons.forEach(function (b) {
      b.addEventListener("click", function () {
        var choice = b.getAttribute("data-theme-choice");
        try { if (choice === "system") localStorage.removeItem(KEY); else localStorage.setItem(KEY, choice); } catch (e) { /* private mode: this page only */ }
        apply(choice); mark(choice);
      });
    });
  });
})();
