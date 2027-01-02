// The filter of /rules/ (design decision, 2 Jan 2027): words and severity. Every word has to be in the rule's
// name, ID or description. Each category shows its first three rules until "Show all" is pressed; a search or
// a severity shows every rule that matches.
(function () {
  var bar = document.getElementById("rule-filter");
  var q = document.getElementById("rule-q"), seg = document.getElementById("rule-sev");
  var count = document.getElementById("rule-count");
  var sev = "";
  var sections = [].slice.call(document.querySelectorAll(".rule-view"));
  var cats = [].slice.call(document.querySelectorAll(".rule-cat"));
  var items = [].slice.call(document.querySelectorAll(".rule-list li")).map(function (li) {
    var id = li.getAttribute("data-id");
    return { li: li, sev: li.getAttribute("data-sev"), text: (li.textContent + " " + id + " " + id.replace(/_/g, " ")).toLowerCase() };
  });
  bar.hidden = false;

  function show() {
    var words = q.value.toLowerCase().split(/\s+/).filter(Boolean), n = 0, filtered = words.length > 0 || sev !== "";
    items.forEach(function (i) {
      i.on = (!sev || i.sev === sev) && words.every(function (w) { return i.text.indexOf(w) >= 0; });
      if (i.on) n++;
    });
    cats.forEach(function (c) {
      var open = filtered || c.classList.contains("open"), k = 0;
      [].forEach.call(c.querySelectorAll(".rule-list li"), function (li) {
        var it = items.find(function (i) { return i.li === li; });
        li.hidden = !it.on || (!open && k >= 3);
        if (it.on) k++;
      });
      var all = c.querySelector(".rule-all");
      if (all) all.hidden = open || k <= 3;
      c.hidden = k === 0;
    });
    sections.forEach(function (s) { s.hidden = !s.querySelector(".rule-cat:not([hidden])"); });
    count.textContent = !n ? "No rule matches." : n === items.length ? n + " rules" : n + " of " + items.length + " rules";
  }
  q.addEventListener("input", show);
  seg.addEventListener("click", function (e) {
    var b = e.target.closest("button");
    if (!b) return;
    sev = b.getAttribute("data-sev");
    [].forEach.call(seg.querySelectorAll("button"), function (x) { x.setAttribute("aria-pressed", String(x === b)); });
    show();
  });
  cats.forEach(function (c) {
    var all = c.querySelector(".rule-all");
    if (all) all.addEventListener("click", function () { c.classList.add("open"); show(); });
  });
  show(); // also what the browser filled in again on Back
})();
