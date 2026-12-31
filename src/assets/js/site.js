// Copy buttons and the pip/uv switch. Works when storage or the clipboard is blocked.
(function () {
  function store(key, value) { try { localStorage.setItem(key, value); } catch (e) { /* not remembered */ } }
  function read(key) { try { return localStorage.getItem(key); } catch (e) { return null; } }

  // Installer: every command with data-pip / data-uv follows the switch.
  function useInstaller(pm) {
    document.querySelectorAll("code[data-pip]").forEach(function (c) {
      var v = c.getAttribute("data-" + pm);
      if (v) c.textContent = v;
    });
    document.querySelectorAll("[data-pm]").forEach(function (b) {
      b.setAttribute("aria-pressed", String(b.getAttribute("data-pm") === pm));
    });
  }
  if (read("trailsbi-installer") === "uv") useInstaller("uv");

  // Lineage trees: draw a line for each [from, to] in data-edges, between the chips marked data-node.
  // Like the lines in the TrailsBI report, each is one smooth curve with no elbows and no arrowheads (the
  // moving dots in live.js show which way it runs): from the bottom of the parent into the top of the
  // child, or straight across between chips side by side. A tree whose CSS sets --flow: across has its
  // layers as columns, left to right: its curves run from the parent's right edge into the child's left,
  // and two chips one above the other in a column get a straight line down the part they share.
  var NS = "http://www.w3.org/2000/svg";
  function drawTree(tree) {
    var edges;
    try { edges = JSON.parse(tree.getAttribute("data-edges")); } catch (e) { return; }
    var svg = tree.querySelector("svg.links");
    if (!svg) {
      svg = document.createElementNS(NS, "svg");
      svg.setAttribute("class", "links");
      svg.setAttribute("aria-hidden", "true");
      svg.setAttribute("focusable", "false");
      tree.insertBefore(svg, tree.firstChild);
    }
    var box = tree.getBoundingClientRect();
    svg.setAttribute("viewBox", "0 0 " + box.width + " " + box.height);
    svg.setAttribute("width", box.width);
    svg.setAttribute("height", box.height);
    function rect(id) {
      var el = tree.querySelector('[data-node="' + id + '"]');
      if (!el) return null;
      var r = el.getBoundingClientRect();
      return { l: r.left - box.left, r: r.right - box.left, t: r.top - box.top, b: r.bottom - box.top, cx: Math.round(r.left - box.left + r.width / 2), cy: r.top - box.top + r.height / 2 };
    }
    function n(v) { return Math.round(v * 10) / 10; }
    var across = getComputedStyle(tree).getPropertyValue("--flow").trim() === "across";
    var paths = "";
    edges.forEach(function (e) {
      var a = rect(e[0]), b = rect(e[1]), d;
      if (!a || !b) return;
      if (across && a.l < b.r && b.l < a.r) { // one above the other in a column
        var down = a.cy < b.cy, x = Math.round((Math.max(a.l, b.l) + Math.min(a.r, b.r)) / 2);
        d = "M" + x + " " + n(down ? a.b : a.t) + "V" + n(down ? b.t : b.b);
      } else if (across) {
        var xm = n((a.r + b.l) / 2);
        d = Math.abs(b.cy - a.cy) < 1 ? "M" + n(a.r) + " " + n(a.cy) + "H" + n(b.l)
          : "M" + n(a.r) + " " + n(a.cy) + "C" + xm + " " + n(a.cy) + " " + xm + " " + n(b.cy) + " " + n(b.l) + " " + n(b.cy);
      } else if (Math.abs(a.cy - b.cy) < 4) { // side by side in a row
        d = a.cx < b.cx ? "M" + n(a.r) + " " + n(a.cy) + "H" + n(b.l) : "M" + n(a.l) + " " + n(a.cy) + "H" + n(b.r);
      } else {
        var ym = n((a.b + b.t) / 2);
        d = Math.abs(b.cx - a.cx) < 1 ? "M" + a.cx + " " + n(a.b) + "V" + n(b.t)
          : "M" + a.cx + " " + n(a.b) + "C" + a.cx + " " + ym + " " + b.cx + " " + ym + " " + b.cx + " " + n(b.t);
      }
      paths += '<path class="link" d="' + d + '"/>';
    });
    svg.innerHTML = paths;
  }
  var trees = document.querySelectorAll("[data-edges]");
  function drawTrees() { trees.forEach(drawTree); }
  if (trees.length) {
    drawTrees();
    if (document.fonts && document.fonts.ready) document.fonts.ready.then(drawTrees);
    if (window.ResizeObserver) {
      var ro = new ResizeObserver(drawTrees);
      trees.forEach(function (t) { ro.observe(t); });
    } else {
      window.addEventListener("resize", drawTrees);
    }
  }

  document.addEventListener("click", function (e) {
    // Demo video: nothing loads from YouTube until someone presses play; then the
    // privacy-enhanced player replaces the image in the same 16:9 box.
    var play = e.target.closest && e.target.closest("a[data-video]");
    if (play) {
      e.preventDefault();
      var shot = play.closest(".shot");
      var frame = document.createElement("iframe");
      frame.src = "https://www.youtube-nocookie.com/embed/" + encodeURIComponent(play.getAttribute("data-video")) + "?autoplay=1&controls=0&rel=0&iv_load_policy=3&cc_load_policy=0&playsinline=1&modestbranding=1";
      // As little of YouTube's player as it allows (the user, 9 Dec 2026). Its title and logo still show at the
      // start and when paused: only a video hosted here would drop them.
      frame.title = "TrailsBI demo video";
      frame.allow = "autoplay; encrypted-media; picture-in-picture; fullscreen";
      frame.allowFullscreen = true;
      frame.referrerPolicy = "strict-origin-when-cross-origin";
      play.replaceWith(frame);
      if (shot) shot.classList.add("playing");
      frame.focus();
      return;
    }
    // A command picker's switch (Scan, Lineage or Diff): its box shows the picked command, which Copy copies.
    var pick = e.target.closest && e.target.closest("[data-pick]");
    if (pick) {
      var box = document.getElementById(pick.getAttribute("data-pick"));
      if (box) { box.textContent = pick.getAttribute("data-cmd"); box.scrollLeft = 0; }
      pick.parentNode.querySelectorAll("[data-pick]").forEach(function (b) { b.setAttribute("aria-pressed", String(b === pick)); });
      return;
    }
    var pmBtn = e.target.closest && e.target.closest("[data-pm]");
    if (pmBtn) {
      var pm = pmBtn.getAttribute("data-pm");
      useInstaller(pm);
      store("trailsbi-installer", pm);
      return;
    }
    var cp = e.target.closest && e.target.closest("[data-copy]");
    if (!cp) return;
    var el = document.getElementById(cp.getAttribute("data-copy"));
    if (!el) return;
    var text = el.textContent.trim();
    function select() {
      var r = document.createRange();
      r.selectNodeContents(el);
      var s = getSelection();
      s.removeAllRanges();
      s.addRange(r);
    }
    // A tick in place of the icon (components.css): teal, or the install box's own text colour on home; the button keeps its size, and a screen
    // reader hears "Copied".
    // Its own label comes back after, like "Copy install command" on home.
    function copied() {
      clearTimeout(cp.copiedTimer);
      if (!cp.hasAttribute("data-label")) cp.setAttribute("data-label", cp.getAttribute("aria-label") || "Copy");
      cp.classList.add("done");
      cp.setAttribute("aria-label", "Copied");
      cp.copiedTimer = setTimeout(function () { cp.classList.remove("done"); cp.setAttribute("aria-label", cp.getAttribute("data-label")); }, 1500);
    }
    try {
      navigator.clipboard.writeText(text).then(copied, select);
    } catch (x) {
      select();
    }
  });
})();

// Features tour (/lineage/): on laptops the five names sit in a row on top, the selected one's text and
// screenshot under them. It plays by itself while it is on screen: the selected name's teal line fills
// (CSS) and, when it is full, the next view comes up, the first again after the last. Clicking a name
// shows that view at once. No autoplay for reduced motion.
(function () {
  var tour = document.querySelector(".tour");
  if (!tour || !window.matchMedia) return;
  var items = [].slice.call(tour.querySelectorAll(".tour-list > li"));
  var shots = [].slice.call(tour.querySelectorAll(".tour-view > .tour-pic"));
  var wide = matchMedia("(min-width: 1024px) and (min-height: 640px)");
  var still = matchMedia("(prefers-reduced-motion: reduce)");
  var cur = 0, seen = false;
  function show(i) {
    cur = i;
    items.forEach(function (li, k) {
      li.classList.toggle("on", k === i);
      if (k === i) li.setAttribute("aria-current", "true"); else li.removeAttribute("aria-current");
    });
    shots.forEach(function (pic, k) {
      pic.classList.toggle("on", k === i);
      if (k === i) pic.removeAttribute("aria-hidden"); else pic.setAttribute("aria-hidden", "true");
    });
    // Start the line again: take the animation off for a frame, then put it back.
    tour.classList.remove("playing");
    void tour.offsetWidth;
    if (!still.matches) tour.classList.add("playing");
  }
  function pause() { tour.classList.toggle("paused", !seen); } // off screen; never on hover (the user, 8 Dec 2026)
  items.forEach(function (li, k) {
    var h = li.querySelector("h3");
    h.addEventListener("click", function (e) {
      if (!wide.matches) return;
      e.preventDefault();
      show(k);
    });
    h.addEventListener("animationend", function (e) {
      if (e.animationName === "tour-fill" && k === cur && wide.matches) show((cur + 1) % items.length);
    });
  });
  if (window.IntersectionObserver) {
    new IntersectionObserver(function (es) { seen = es[0].isIntersecting; pause(); }, { threshold: 0.5 }).observe(tour);
  } else seen = true;
  tour.classList.add("live");
  pause();
  show(0);
})();

// Home's tools (the user, 9 Dec 2026): one open at a time, its live panel on the right. The open panel
// says as each loop starts how long it takes (live.js, "live-run"); a teal line fills along the open
// tool's bottom over that time, and when the loop ends ("live-loop") the next tool opens, Scan again
// after Diff. Clicking a name opens it. The line holds while the section is off screen or the panel is
// paused, never on hover. No autoplay for reduced motion (the panels do not play then either).
(function () {
  var sec = document.querySelector(".tools-sec");
  if (!sec) return;
  var items = [].slice.call(sec.querySelectorAll(".tools-list > li"));
  var panels = [].slice.call(sec.querySelectorAll(".tool-panel"));
  var still = window.matchMedia && matchMedia("(prefers-reduced-motion: reduce)");
  var cur = 0, seen = !window.IntersectionObserver, held = false;
  function restart() {
    sec.classList.remove("playing");
    void sec.offsetWidth;
    if (!(still && still.matches)) sec.classList.add("playing");
  }
  function show(i) {
    cur = i;
    items.forEach(function (li, k) {
      li.classList.toggle("on", k === i);
      if (k === i) li.setAttribute("aria-current", "true"); else li.removeAttribute("aria-current");
      li.querySelector(".tool-open").setAttribute("aria-expanded", k === i ? "true" : "false");
    });
    panels.forEach(function (p, k) { p.classList.toggle("on", k === i); });
    restart();
  }
  function pause() { sec.classList.toggle("paused", !seen || held); }
  function from(e) { var p = e.target.closest(".tool-panel"); return p ? panels.indexOf(p) : -1; }
  items.forEach(function (li, k) {
    li.querySelector(".tool-open").addEventListener("click", function () { show(k); });
  });
  sec.addEventListener("live-run", function (e) {
    if (from(e) !== cur) return;
    sec.style.setProperty("--tools-time", e.detail.ms + "ms");
    held = false;
    pause();
    restart();
  });
  sec.addEventListener("live-loop", function (e) {
    if (from(e) === cur) show((cur + 1) % items.length);
  });
  sec.addEventListener("click", function (e) {
    var b = e.target.closest(".live-pause");
    if (!b || from(e) !== cur) return;
    held = b.getAttribute("aria-pressed") === "true";
    pause();
  });
  if (window.IntersectionObserver) {
    new IntersectionObserver(function (es) { seen = es[es.length - 1].isIntersecting; pause(); }).observe(sec);
  }
  sec.classList.add("live");
  pause();
  show(0);
})();

// A sample's Scan or Diff report, embedded on its page (the user, 9 Dec 2026): the frame grows to the
// report's full height, so the page scrolls and the frame doesn't. The report is on this site, so its
// height can be read; if it can't, the frame keeps its CSS height and scrolls inside.
(function () {
  document.querySelectorAll("iframe.sample-frame").forEach(function (frame) {
    function fit() {
      try {
        var doc = frame.contentDocument;
        if (doc && doc.documentElement) frame.style.height = doc.documentElement.scrollHeight + 2 + "px";
      } catch (e) { /* not readable: keep the CSS height */ }
    }
    frame.addEventListener("load", function () {
      fit();
      try { new ResizeObserver(fit).observe(frame.contentDocument.documentElement); } catch (e) { /* fitted once */ }
    });
  });
})();

// The 2.0 product windows (home and the tool pages): a Scan, Lineage, Diff switch above the window shows one
// tool's picture at a time. Without JavaScript the switch stays hidden and the first open pane shows.
(function () {
  document.querySelectorAll("[data-show]").forEach(function (b) { b.closest("[hidden]") && b.closest("[hidden]").removeAttribute("hidden"); });
  document.addEventListener("click", function (e) {
    var b = e.target.closest && e.target.closest("[data-show]");
    if (!b) return;
    var stage = b.closest("section"), name = b.getAttribute("data-show");
    stage.querySelectorAll("[data-show]").forEach(function (x) { x.setAttribute("aria-pressed", String(x === b)); });
    stage.querySelectorAll("[data-pane]").forEach(function (p) { p.classList.toggle("on", p.getAttribute("data-pane") === name); });
  });
})();
