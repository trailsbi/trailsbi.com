// The docs' menu and search. The search reads /docs/search.json, a list of every section: t its page's
// title, h its heading, u where it is and x its text. Nothing leaves the site.
(function () {
  var menu = document.querySelector(".docs-menu");
  var wide = matchMedia("(min-width: 1024px)");
  // The docs home has no menu (design decision, 2 Jan 2027), only the search.
  function fit() { if (menu) menu.open = wide.matches; }
  fit();
  wide.addEventListener("change", fit);
  // The docs home has its search in the text, which comes after this script.
  document.addEventListener("DOMContentLoaded", search);

  function search() {
  var box = document.querySelector(".docs-search");
  var input = document.getElementById("docs-search");
  var results = document.getElementById("docs-results");
  var status = document.getElementById("docs-status");
  var MOST = 8;
  var sections = null, loading = null;
  box.hidden = false;

  function load() {
    loading = loading || fetch("/docs/search.json")
      .then(function (r) { if (!r.ok) throw new Error(r.status); return r.json(); })
      .then(function (list) { sections = list; }, function () { loading = null; });
    return loading;
  }

  function words(text) { return text.toLowerCase().split(/[^\p{L}\p{N}_-]+/u).filter(Boolean); }

  // Every word has to be there, and in a section not only in its page's title. A title counts more than a
  // heading, and a heading more than the text.
  function score(s, wanted) {
    var t = s.t.toLowerCase(), h = s.h.toLowerCase(), x = s.x.toLowerCase(), sum = 0, own = !s.h;
    for (var i = 0; i < wanted.length; i++) {
      var w = wanted[i], n = (t.indexOf(w) >= 0 ? (s.h ? 2 : 12) : 0) + (h.indexOf(w) >= 0 ? 8 : 0) + (x.indexOf(w) >= 0 ? 1 : 0);
      if (!n) return 0;
      own = own || h.indexOf(w) >= 0 || x.indexOf(w) >= 0;
      sum += n;
    }
    if (!own) return 0;
    var all = wanted.join(" ");
    if ((s.h ? h : t).indexOf(all) >= 0) sum += 10;
    return sum;
  }

  function add(parent, tag, text) {
    var el = document.createElement(tag);
    if (text) el.textContent = text;
    parent.appendChild(el);
    return el;
  }

  // The text around the first word that was found, with that word marked.
  function excerpt(parent, text, wanted) {
    var low = text.toLowerCase(), at = -1, len = 0;
    wanted.forEach(function (w) { var i = low.indexOf(w); if (i >= 0 && (at < 0 || i < at)) { at = i; len = w.length; } });
    var span = add(parent, "span");
    if (at < 0) { span.textContent = text.slice(0, 110) + (text.length > 110 ? "…" : ""); return; }
    var from = Math.max(0, at - 40);
    if (from) from = text.indexOf(" ", from) + 1 > at ? at : text.indexOf(" ", from) + 1;
    span.appendChild(document.createTextNode((from ? "…" : "") + text.slice(from, at)));
    add(span, "mark", text.slice(at, at + len));
    var end = at + len + 70;
    span.appendChild(document.createTextNode(text.slice(at + len, end) + (end < text.length ? "…" : "")));
  }

  function show() {
    var wanted = words(input.value);
    results.textContent = "";
    if (!wanted.length && !input.value.trim()) { results.hidden = true; status.textContent = ""; return; }
    results.hidden = false;
    if (!sections) {
      add(results, "p", "The search could not be loaded.");
      status.textContent = results.textContent;
      return;
    }
    var found = sections
      .map(function (s, i) { return { s: s, i: i, n: wanted.length ? score(s, wanted) : 0 }; })
      .filter(function (f) { return f.n; })
      .sort(function (a, b) { return b.n - a.n || a.i - b.i; })
      .slice(0, MOST);
    if (!found.length) {
      add(results, "p", "Nothing found.");
      status.textContent = "Nothing found";
      return;
    }
    var list = add(results, "ul");
    found.forEach(function (f) {
      var a = add(add(list, "li"), "a", f.s.h ? f.s.t + ": " + f.s.h : f.s.t);
      a.href = f.s.u;
      excerpt(a, f.s.x, wanted);
    });
    status.textContent = found.length + (found.length === 1 ? " result" : " results");
  }

  function close() { input.value = ""; show(); }
  function links() { return [].slice.call(results.querySelectorAll("a")); }

  input.addEventListener("focus", load);
  input.addEventListener("input", function () { Promise.resolve(sections || load()).then(show); });
  box.addEventListener("keydown", function (e) {
    var all = links(), at = all.indexOf(document.activeElement);
    if (e.key === "Escape") { e.preventDefault(); close(); input.focus(); }
    else if (e.key === "ArrowDown" && all.length) { e.preventDefault(); all[Math.min(at + 1, all.length - 1)].focus(); }
    else if (e.key === "ArrowUp" && at >= 0) { e.preventDefault(); (at ? all[at - 1] : input).focus(); }
    else if (e.key === "Enter" && document.activeElement === input && all.length) { e.preventDefault(); location.href = all[0].href; }
  });
  // A heading on this page: its result closes the list, and on a phone the menu.
  results.addEventListener("click", function (e) {
    var a = e.target.closest("a");
    if (a && a.pathname === location.pathname) { close(); fit(); }
  });
  document.addEventListener("click", function (e) { if (!box.contains(e.target)) results.hidden = true; });
  input.addEventListener("click", function () { if (input.value.trim()) results.hidden = false; });
  document.addEventListener("keydown", function (e) {
    if (e.key !== "/" || e.ctrlKey || e.metaKey || e.altKey || /^(input|textarea|select)$/i.test(e.target.tagName)) return;
    e.preventDefault();
    if (menu && menu.contains(box)) menu.open = true;
    input.focus();
  });
  }
})();
