// The filter of /rules/: words, view and severity. Every word has to be in the rule's name, ID or description.
(function () {
  var bar = document.getElementById("rule-filter");
  var q = document.getElementById("rule-q"), view = document.getElementById("rule-view"), sev = document.getElementById("rule-sev");
  var count = document.getElementById("rule-count");
  var sections = [].slice.call(document.querySelectorAll(".rule-view"));
  var items = [].slice.call(document.querySelectorAll(".rule-list li")).map(function (li) {
    var id = li.getAttribute("data-id");
    return { li: li, sev: li.getAttribute("data-sev"), view: li.closest(".rule-view").getAttribute("data-view"),
             text: (li.textContent + " " + id + " " + id.replace(/_/g, " ")).toLowerCase() };
  });
  bar.hidden = false;

  function show() {
    var words = q.value.toLowerCase().split(/\s+/).filter(Boolean), n = 0;
    items.forEach(function (i) {
      var on = (!view.value || i.view === view.value) && (!sev.value || i.sev === sev.value) &&
        words.every(function (w) { return i.text.indexOf(w) >= 0; });
      i.li.hidden = !on;
      if (on) n++;
    });
    document.querySelectorAll(".rule-cat").forEach(function (c) { c.hidden = !c.querySelector("li:not([hidden])"); });
    sections.forEach(function (s) { s.hidden = !s.querySelector("li:not([hidden])"); });
    count.textContent = !n ? "No rule matches." : n === items.length ? n + " rules" : n + " of " + items.length + " rules";
  }
  q.addEventListener("input", show);
  view.addEventListener("change", show);
  sev.addEventListener("change", show);
  show(); // also what the browser filled in again on Back
})();
