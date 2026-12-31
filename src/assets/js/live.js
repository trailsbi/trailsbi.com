// The moving parts of home, /scan/, /lineage/ and /diff/ (spec: 2026-12-02-live-site-design.md).
// Loaded only on those pages, deferred. Nothing here writes a style attribute in the HTML: state is
// classes, and the few numbers go through the CSSOM (el.style.setProperty), which the page policy allows.

// Shared helpers: whether motion is wanted, and when an element is on screen with its tab visible.
(function () {
  var root = document.documentElement;
  // html.live-on: live.js is running. The CSS starting states that only live.js can finish (pause
  // buttons and the like) wait for it, so a blocked script leaves a plain page.
  root.classList.add("live-on");
  var mq = window.matchMedia ? matchMedia("(prefers-reduced-motion: reduce)") : null;
  var listeners = [];
  function reduced() { return !mq || mq.matches; }
  function changed() {
    root.classList.toggle("motion", !reduced());
    listeners.forEach(function (fn) { fn(reduced()); });
  }
  if (mq) {
    if (mq.addEventListener) mq.addEventListener("change", changed);
    else if (mq.addListener) mq.addListener(changed);
  }

  // fn() once, when at least `threshold` of el is in view. Without IntersectionObserver, at once.
  function inView(el, fn, threshold) {
    if (!window.IntersectionObserver) { fn(); return; }
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (en) { if (en.isIntersecting) { io.disconnect(); fn(); } });
    }, { threshold: threshold == null ? 0.3 : threshold });
    io.observe(el);
  }

  // fn(on) whenever el comes on or goes off screen, or its tab is hidden or shown again.
  function visible(el, fn) {
    var onScreen = !window.IntersectionObserver, last = null;
    function report() {
      var on = onScreen && !document.hidden;
      if (on !== last) { last = on; fn(on); }
    }
    if (window.IntersectionObserver) {
      new IntersectionObserver(function (entries) {
        onScreen = entries[entries.length - 1].isIntersecting;
        report();
      }).observe(el);
    }
    document.addEventListener("visibilitychange", report);
    report();
  }

  window.TrailsLive = {
    reduced: reduced,
    onReducedChange: function (fn) { listeners.push(fn); },
    inView: inView,
    visible: visible,
  };
})();

// Live panels: play(panel) reveals the panel's lines in turn, typing the command first; it adds .play
// while running and .done at the end. finish(panel) jumps to the end. A Lineage panel is never
// revealed: it shows whole, and its dots move (below).
(function () {
  var L = window.TrailsLive;
  function items(panel) { return panel.querySelectorAll(".ln, .grp, .focus"); }
  function finish(panel) {
    clearTimeout(panel.liveTimer);
    items(panel).forEach(function (el) { el.classList.add("on"); });
    panel.classList.remove("play");
    panel.classList.add("done");
  }
  function play(panel, done) {
    clearTimeout(panel.liveTimer);
    if (L.reduced() || panel.querySelector(".tree")) { finish(panel); if (done) done(); return; }
    var list = items(panel), i = 0;
    list.forEach(function (el) { el.classList.remove("on"); });
    panel.classList.remove("done");
    panel.classList.add("play");
    function next() {
      if (i >= list.length) {
        panel.liveTimer = setTimeout(function () { finish(panel); if (done) done(); }, 400);
        return;
      }
      var el = list[i++], wait = 380;
      if (el.classList.contains("k-cmd")) {
        var n = el.textContent.length;
        el.style.setProperty("--n", n);
        wait = n * 35 + 350;
      }
      el.classList.add("on");
      panel.liveTimer = setTimeout(next, wait);
    }
    next();
  }
  // How long play(panel) takes, in ms (0 when it shows the panel whole).
  function runMs(panel) {
    if (L.reduced() || panel.querySelector(".tree")) return 0;
    return [].reduce.call(items(panel), function (t, el) {
      return t + (el.classList.contains("k-cmd") ? el.textContent.length * 35 + 350 : 380);
    }, 400);
  }
  L.play = play;
  L.finish = finish;
  L.runMs = runMs;
})();

// Tool page heroes and home's tool sections: the panel plays, holds 3 s at its end, and plays again,
// while it is on screen. A panel with the page its run wrote (Scan, Diff) shows that page instead,
// BEAT ms after the last line: its top for TOP ms, then a steady scroll at SPEED px/s to its bottom,
// which holds for END ms; then the terminal plays again. Lineage shows its lineage map the same way but
// sideways (the user, 5 Dec 2026): its left edge for TOP ms, a steady pan at SPEED px/s to its right
// edge, END ms there, the same pan back to its left edge, TOP ms there; then the terminal plays again.
// Its pause button stops the loop at the finished terminal; pressed again, the loop resumes.
(function () {
  var L = window.TrailsLive;
  document.querySelectorAll(".hero .live-panel, .tool-sec .live-panel, .tools-sec .live-panel").forEach(function (panel) {
    var btn = panel.querySelector(".live-pause"), page = panel.querySelector(".live-html"), BEAT = 600, TOP = 1000, SPEED = 120, END = 1500;
    var img = page && page.querySelector("img"), sideways = panel.classList.contains("live-lineage");
    var paused = false, on = false, running = false, timer = 0;
    function halt() { clearTimeout(timer); running = false; panel.classList.remove("html"); }
    // Home's tools section opens the next tool when this one's loop ends: "live-run" says, as each loop
    // starts, how long it will take (detail.ms); "live-loop" says it has ended.
    function tell(name, ms) { panel.dispatchEvent(new CustomEvent(name, { bubbles: true, detail: { ms: ms } })); }
    function distance() {
      var b = img.getBoundingClientRect();
      return Math.max(0, sideways ? b.width - page.clientWidth : b.height - page.clientHeight);
    }
    function loopMs() {
      if (!page) return L.runMs(panel) + 3000;
      var ms = Math.round(distance() / SPEED * 1000);
      return L.runMs(panel) + BEAT + TOP + ms + END + (sideways ? ms + TOP : 0);
    }
    function looped() { tell("live-loop"); cycle(); }
    // The picture goes back to its top while it is hidden, then fades in and scrolls.
    function show() {
      var prop = sideways ? "--scroll-x" : "--scroll-y";
      panel.classList.remove("scrolling");
      img.style.setProperty(prop, "0px");
      panel.classList.add("html");
      timer = setTimeout(function () {
        var dist = distance(), ms = Math.round(dist / SPEED * 1000);
        img.style.setProperty("--scroll-ms", ms + "ms");
        panel.classList.add("scrolling");
        void img.offsetWidth;
        img.style.setProperty(prop, -dist + "px");
        if (!sideways) { timer = setTimeout(looped, ms + END); return; }
        timer = setTimeout(function () {
          img.style.setProperty(prop, "0px");
          timer = setTimeout(looped, ms + TOP);
        }, ms + END);
      }, TOP);
    }
    function cycle() {
      clearTimeout(timer);
      panel.classList.remove("html");
      if (paused || !on || L.reduced()) { running = false; return; }
      running = true;
      tell("live-run", loopMs());
      L.play(panel, function () {
        if (!page) { timer = setTimeout(looped, 3000); return; }
        timer = setTimeout(show, BEAT);
      });
    }
    if (L.reduced()) L.finish(panel);
    if (btn) btn.addEventListener("click", function () {
      paused = !paused;
      btn.setAttribute("aria-pressed", paused ? "true" : "false");
      btn.textContent = paused ? "Play" : "Pause";
      if (paused) { halt(); L.finish(panel); } else cycle();
    });
    L.visible(panel, function (v) {
      on = v;
      if (v && !running) cycle();
      if (!v) halt();
    });
    L.onReducedChange(function (r) { if (r) { halt(); L.finish(panel); } });
  });
})();

// Lineage panels: glowing dots run along the diagram's lines, from each object to the next, the way the
// data flows. One dot per line, all in step: every dot leaves its object at the same moment and reaches
// the next one TRAVEL ms later, whatever its line's length; then they all rest REST ms and go again. The
// shared progress (0 to 1, empty while resting) is on the layer's data-t. They run only while the panel
// is on screen in a visible tab and motion is wanted.
// Lineage panels have no Pause: the diagram stays still and only the dots move. site.js redraws the lines
// on resize; the dots follow whatever lines are there.
(function () {
  var L = window.TrailsLive, NS = "http://www.w3.org/2000/svg", TRAVEL = 1800, REST = 600, FADE = 0.06;
  document.querySelectorAll(".live-panel .tree").forEach(function (tree) {
    var panel = tree.closest(".live-panel");
    var svg = document.createElementNS(NS, "svg"), dots = [], sig = "", raf = 0, on = false;
    svg.setAttribute("class", "dots");
    svg.setAttribute("aria-hidden", "true");
    svg.setAttribute("focusable", "false");
    tree.appendChild(svg);

    function sync() {
      var links = tree.querySelector("svg.links"), paths = links ? links.querySelectorAll("path.link") : [];
      var s = (links ? links.getAttribute("viewBox") : "") + "|" + [].map.call(paths, function (p) { return p.getAttribute("d"); }).join();
      if (s === sig) return;
      sig = s;
      svg.setAttribute("viewBox", links ? links.getAttribute("viewBox") : "0 0 0 0");
      while (svg.firstChild) svg.removeChild(svg.firstChild);
      dots = [].map.call(paths, function (p) {
        var c = document.createElementNS(NS, "circle");
        c.setAttribute("r", "3.2");
        c.setAttribute("opacity", "0");
        svg.appendChild(c);
        return { p: p, c: c, len: p.getTotalLength() };
      });
    }
    function frame(ts) {
      sync();
      var t = (ts % (TRAVEL + REST)) / TRAVEL;
      if (t > 1) {
        svg.setAttribute("data-t", "");
        dots.forEach(function (d) { d.c.setAttribute("opacity", "0"); });
      } else {
        var o = Math.min(1, t / FADE, (1 - t) / FADE).toFixed(2);
        svg.setAttribute("data-t", t.toFixed(4));
        dots.forEach(function (d) {
          var pt = d.p.getPointAtLength(t * d.len);
          d.c.setAttribute("cx", pt.x.toFixed(1));
          d.c.setAttribute("cy", pt.y.toFixed(1));
          d.c.setAttribute("opacity", o);
        });
      }
      raf = requestAnimationFrame(frame);
    }
    function update() {
      var go = on && !L.reduced();
      if (go && !raf) raf = requestAnimationFrame(frame);
      if (!go && raf) { cancelAnimationFrame(raf); raf = 0; }
      if (L.reduced()) dots.forEach(function (d) { d.c.setAttribute("opacity", "0"); });
    }
    L.visible(panel, function (v) { on = v; update(); });
    L.onReducedChange(update);
  });
})();

// "How it works": the steps light up in turn, 400 ms apart, once they come into view.
(function () {
  var L = window.TrailsLive;
  document.querySelectorAll("[data-steps]").forEach(function (ol) {
    L.inView(ol, function () {
      [].forEach.call(ol.children, function (li, i) { setTimeout(function () { li.classList.add("in"); }, i * 400); });
    });
  });
})();

// Home questions: a stack of cards that take turns. The top card's highlight is marked word by word
// (WORD ms apart, LEAD ms after it arrives); DWELL ms after it arrived it rises away and the next card
// comes to the top, round and round. It turns only while the stack is on screen in a visible tab and
// motion is wanted (not under the pointer: it never stops there). Focus inside it holds it, and focusing
// a card brings it to the top. The dots under it follow the top card; clicking one brings its card to the
// top and the stack goes on from there. With reduced motion the cards stay a plain list.
(function () {
  var L = window.TrailsLive, ul = document.querySelector(".qstack");
  if (!L || !ul) return;
  var dots = [].slice.call(document.querySelectorAll(".q-dots button"));
  var lis = [].slice.call(ul.children), n = lis.length, DWELL = 5200, LEAD = 450, WORD = 140, OUT = 500;
  var top = 0, timers = [], on = false, held = false;
  function later(fn, ms) { timers.push(setTimeout(fn, ms)); }
  function words(li) { return [].slice.call(li.querySelectorAll("mark.hl .w")); }
  function place() {
    lis.forEach(function (li, i) { li.classList.toggle("s0", i === top); });
    dots.forEach(function (d, i) { d.setAttribute("aria-current", i === top ? "true" : "false"); });
  }
  // Stop every timer, and finish what they were doing: no card stays half gone, only the top card is highlighted.
  function halt() {
    timers.forEach(clearTimeout); timers = [];
    lis.forEach(function (li, i) {
      li.classList.remove("out", "in");
      if (i !== top) words(li).forEach(function (w) { w.classList.remove("on"); });
    });
  }
  function cycle() {
    words(lis[top]).forEach(function (w, k) { later(function () { w.classList.add("on"); }, LEAD + k * WORD); });
    later(turn, DWELL);
  }
  function turn() {
    var old = lis[top];
    old.classList.add("out");
    top = (top + 1) % n;
    place();
    var now = lis[top];
    now.classList.add("in");
    later(function () { now.classList.remove("in"); old.classList.remove("out"); words(old).forEach(function (w) { w.classList.remove("on"); }); }, OUT);
    cycle();
  }
  function stacked() { return !L.reduced(); }
  function update() {
    halt();
    ul.classList.toggle("stacked", stacked());
    if (stacked()) { place(); if (on && !held) cycle(); }
    else lis.forEach(function (li) { li.classList.remove("s0"); words(li).forEach(function (w) { w.classList.remove("on"); }); });
  }
  dots.forEach(function (d, i) {
    d.addEventListener("click", function () { if (i !== top) { halt(); top = i; update(); } });
  });
  ul.addEventListener("focusin", function (e) {
    var i = lis.indexOf(e.target.closest(".qstack > li"));
    if (i >= 0 && i !== top) { halt(); top = i; }
    held = true; update();
  });
  ul.addEventListener("focusout", function (e) { if (!ul.contains(e.relatedTarget)) { held = false; update(); } });
  L.visible(ul, function (v) { on = v; update(); });
  L.onReducedChange(update);
})();

// Scan and Diff pages: the live sample report, as tall as the page in it, so the page scrolls rather than the
// frame, and dark like the site (the user, 8 Dec 2026). Same origin, so its height can be read and its theme set;
// the height again when the window changes width.
(function () {
  var f = document.querySelector("iframe.sample-frame");
  if (!f) return;
  function fit() {
    var d = f.contentDocument;
    if (!d || !d.documentElement) return;
    d.documentElement.setAttribute("data-theme", "dark"); // dark like the site, whatever the computer's setting
    // Just the report: not its closing notes, and no scroll bars of its own (the user, 8 Dec 2026).
    d.querySelectorAll(".note").forEach(function (n) { n.hidden = true; n.style.setProperty("display", "none"); });
    d.documentElement.style.setProperty("overflow", "hidden");
    f.style.setProperty("height", "0px");
    f.style.setProperty("height", d.documentElement.scrollHeight + (f.offsetHeight - f.clientHeight) + "px"); // and its border
    f.dataset.fit = "true";
  }
  f.addEventListener("load", fit);
  if (f.contentDocument && f.contentDocument.readyState === "complete") fit();
  var t = 0;
  window.addEventListener("resize", function () { clearTimeout(t); t = setTimeout(fit, 150); });
})();
