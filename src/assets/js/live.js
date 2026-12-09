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

// The dot field behind the home hero: the same kind of dots as the cards' hover field. A still grid of
// round grey dots in two shades from the top of the headline down to the hero's bottom edge: most
// cells filled near the bottom, fewer, smaller and fainter going up. About one dot in 17 lights up teal
// at a time (three times as many, the user, 4 Dec 2026), with a faint ring, fades, and another lights
// up somewhere else; three times as many grey dots do the opposite, fading out and back in (the user,
// 4 Dec 2026). Frames are drawn only while the hero
// is on screen in a visible tab and motion is wanted; the backing store is at most twice the canvas's
// CSS size, and the grey dots are drawn once per size into a buffer.
(function () {
  var c = document.querySelector(".hero > canvas.field");
  if (!c || !c.getContext) return;
  var L = window.TrailsLive, g = c.getContext("2d"), hero = c.parentElement;
  var buf = document.createElement("canvas"), bg = buf.getContext("2d");
  var PITCH = 14, on = false, raf = 0, w = 0, h = 0, dpr = 1, dots = [], slots = [], fades = [], teal = "#4FD1C5";
  c.dataset.running = "false";

  // The same field for the same size: a small seeded generator, not Math.random.
  function rng(seed) {
    return function () {
      seed = (seed + 0x6d2b79f5) | 0;
      var t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }
  function dot(ctx, x, y, r) { ctx.beginPath(); ctx.arc(x * dpr, y * dpr, r * dpr, 0, Math.PI * 2); ctx.fill(); }

  function size() {
    var cs = getComputedStyle(c);
    teal = cs.getPropertyValue("--teal").trim() || teal;
    var grey = cs.getPropertyValue("--muted").trim() || "#97A5B4";
    dpr = Math.min(window.devicePixelRatio || 1, 2);
    w = c.clientWidth; h = c.clientHeight;
    c.width = buf.width = Math.round(w * dpr); c.height = buf.height = Math.round(h * dpr);
    // The top row sits level with the top of the headline (the user, 4 Dec 2026).
    var h1 = hero.querySelector("h1");
    var y0 = h1 ? Math.max(0, h1.getBoundingClientRect().top - c.getBoundingClientRect().top) : h * 0.25, rows = Math.max(2, Math.floor((h - y0) / PITCH) + 1), cols = Math.floor(w / PITCH) + 1;
    var x0 = (w - (cols - 1) * PITCH) / 2, r = rng(rows * 1000 + cols);
    dots = [];
    for (var j = 0; j < rows; j++) {
      // z: 0 at the top row, 1 at the bottom one.
      var z = j / (rows - 1), p = 0.12 + 0.68 * Math.pow(z, 1.3), rad = 0.9 + 1.6 * z;
      for (var k = 0; k < cols; k++) {
        if (r() >= p) continue;
        // Two greys, as on the cards (70% and 36%), both fainter going up.
        dots.push({ x: x0 + k * PITCH, y: y0 + rad + j * PITCH, r: rad, a: (r() < 0.3 ? 0.7 : 0.36) * (0.45 + 0.55 * z) });
      }
    }
    bg.clearRect(0, 0, buf.width, buf.height);
    bg.fillStyle = grey;
    dots.forEach(function (d) { bg.globalAlpha = d.a; dot(bg, d.x, d.y, d.r); });
    bg.globalAlpha = 1;
    var n = Math.max(9, Math.round(dots.length / 17));
    [[slots, n], [fades, 3 * n]].forEach(function (e) {
      var list = e[0], m = e[1];
      while (list.length < m) list.push({ start: null });
      list.length = m;
      list.forEach(function (s) { s.start = null; });
    });
  }

  function pick(slot, ts, first) {
    slot.d = dots[Math.floor(Math.random() * dots.length)];
    slot.dur = 1800 + Math.random() * 2400;
    slot.start = ts + (first ? -Math.random() * slot.dur : Math.random() * 1500);
  }
  // How far along a slot's dot is, 0 to 1 and back (sin²), or -1 when it is between dots.
  function phase(s, ts) {
    if (s.start === null) pick(s, ts, true);
    var p = (ts - s.start) / s.dur;
    if (p >= 1) { pick(s, ts, false); return -1; }
    if (p <= 0 || !s.d) return -1;
    return Math.pow(Math.sin(Math.PI * p), 2);
  }
  function frame(ts) {
    g.clearRect(0, 0, c.width, c.height);
    g.drawImage(buf, 0, 0);
    // Grey dots that fade out and back in: erased from the frame, as far as they have faded.
    g.globalCompositeOperation = "destination-out";
    fades.forEach(function (s) {
      var a = phase(s, ts);
      if (a < 0) return;
      g.globalAlpha = a; dot(g, s.d.x, s.d.y, s.d.r + 0.6);
    });
    g.globalCompositeOperation = "source-over";
    g.fillStyle = teal;
    slots.forEach(function (s) {
      var a = phase(s, ts);
      if (a < 0) return;
      var r = Math.max(s.d.r, 1.6);
      // A faint ring around the lit dot, then the dot itself.
      g.globalAlpha = 0.22 * a; dot(g, s.d.x, s.d.y, r + 2.5);
      g.globalAlpha = a; dot(g, s.d.x, s.d.y, r);
    });
    g.globalAlpha = 1;
  }

  function loop(ts) { frame(ts); raf = requestAnimationFrame(loop); }
  function start() {
    if (raf || !on || L.reduced()) return;
    size();
    c.dataset.running = "true";
    raf = requestAnimationFrame(loop);
  }
  function stop() {
    if (raf) cancelAnimationFrame(raf);
    raf = 0;
    c.dataset.running = "false";
  }
  L.visible(hero, function (v) { on = v; if (v) start(); else stop(); });
  L.onReducedChange(function (r) {
    if (!r) { start(); return; }
    stop(); c.width = 0; c.height = 0;
  });
  if (window.ResizeObserver) new ResizeObserver(function () { if (raf) size(); }).observe(hero);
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

// Every .card on the live pages (components.css): on hover a field of small dots fades in at the bottom right
// (live.css), in the theme's greys, with a few teal ones that light up and go out at random. With
// reduced motion the same field shows still. Drawn only while the pointer is on the card.
(function () {
  var L = window.TrailsLive, cards = document.querySelectorAll(".card");
  var CELL = 12, SQ = 7, TEALS = 4, LIFE = 1800, FADE = 450;
  // The same field every time for a card: a small seeded generator, not Math.random.
  function rng(seed) {
    return function () {
      seed = (seed + 0x6d2b79f5) | 0;
      var t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }
  Array.prototype.forEach.call(cards, function (card, idx) {
    var c = document.createElement("canvas");
    c.className = "dots";
    c.setAttribute("aria-hidden", "true");
    c.width = 0; c.height = 0;
    card.classList.add("has-dots");
    card.appendChild(c);
    var g = c.getContext("2d"), cells = [], teals = [], w = 0, h = 0, raf = 0, hover = false, leftAt = 0, col = {};
    function layout() {
      var b = c.getBoundingClientRect(), dpr = window.devicePixelRatio || 1;
      var cs = getComputedStyle(c);
      col = { grey: cs.getPropertyValue("--dot").trim(), hi: cs.getPropertyValue("--dot-hi").trim() };
      if (Math.round(b.width) === w && Math.round(b.height) === h) return;
      w = Math.round(b.width); h = Math.round(b.height);
      c.width = w * dpr; c.height = h * dpr;
      g.setTransform(dpr, 0, 0, dpr, 0, 0);
      cells = []; teals = [];
      var cols = Math.floor(w / CELL), rows = Math.floor(h / CELL), r = rng(idx + 7);
      for (var i = 0; i < cols; i++) for (var j = 0; j < rows; j++) {
        // Denser toward the bottom right corner, thinning out to nothing.
        var x = cols > 1 ? i / (cols - 1) : 1, y = rows > 1 ? j / (rows - 1) : 1;
        var d = Math.sqrt((1 - x) * (1 - x) + (1 - y) * (1 - y)) / Math.SQRT2;
        var p = 0.62 * Math.pow(Math.max(0, 1 - d * 1.2), 1.4);
        // Whole pixels, so the dots sit evenly on the grid.
        // Smaller going up, as in the hero: 7px across in the bottom row, 2.4px in the top one.
        if (r() < p) cells.push({ x: Math.round(w - (cols - i) * CELL + (CELL - SQ) / 2), y: Math.round(h - (rows - j) * CELL + (CELL - SQ) / 2), d: 2.4 + 4.6 * y, dark: r() < 0.3 });
      }
      // Still teal ones for reduced motion: the first few of the field, spread out.
      for (var k = 0; k < TEALS && cells.length; k++) teals.push({ cell: cells[Math.floor((k + 0.5) * cells.length / TEALS)], t0: -Infinity });
    }
    // A round dot of diameter d, centred on the cell's square.
    function dot(cell, d) {
      g.beginPath();
      g.arc(cell.x + SQ / 2, cell.y + SQ / 2, d / 2, 0, Math.PI * 2);
      g.fill();
    }
    function respawn(t, now) { t.cell = cells[Math.floor(Math.random() * cells.length)]; t.t0 = now; }
    function draw(now, still) {
      g.clearRect(0, 0, w, h);
      // One grey at two strengths, so the dots show as clearly on the dark band as on the cards.
      g.fillStyle = col.grey;
      cells.forEach(function (s) {
        g.globalAlpha = s.dark ? 0.7 : 0.36;
        dot(s, s.d);
      });
      g.fillStyle = col.hi;
      teals.forEach(function (t) {
        if (!t.cell) return;
        var a = 1;
        if (!still) {
          var age = now - t.t0;
          if (age < 0) return;
          a = age < FADE ? age / FADE : age > LIFE - FADE ? Math.max(0, (LIFE - age) / FADE) : 1;
        }
        // A faint ring around the lit one, then the dot itself.
        g.globalAlpha = 0.22 * a;
        dot(t.cell, Math.max(t.cell.d, 4) + 5);
        g.globalAlpha = a;
        dot(t.cell, Math.max(t.cell.d, 4));
      });
      g.globalAlpha = 1;
    }
    function frame(now) {
      raf = 0;
      teals.forEach(function (t) { if (now - t.t0 >= LIFE) respawn(t, now); });
      draw(now, false);
      // Keep going while the pointer is on the card, and through the fade out after it leaves.
      if (hover || now - leftAt < 500) raf = requestAnimationFrame(frame);
    }
    card.addEventListener("pointerenter", function () {
      hover = true;
      layout();
      if (!cells.length) return;
      if (L.reduced()) { draw(0, true); return; }
      var now = performance.now();
      // Staggered, so the teal ones come and go one at a time.
      teals.forEach(function (t, k) { t.cell = cells[Math.floor(Math.random() * cells.length)]; t.t0 = now - k * (LIFE / TEALS) + 120; });
      if (!raf) raf = requestAnimationFrame(frame);
    });
    card.addEventListener("pointerleave", function () { hover = false; leftAt = performance.now(); });
  });
})();

// The security band's shield, drawn with dots (the user, 4 Dec 2026): dots on the cards' 12px grid and
// in their sizes (6px on the line, 4px and 2.4px around it) follow the shield's outline and its tick, in
// the band's two greys, with smaller and fainter dots scattered on both sides of the line; three teal
// dots on the outline light up and fade in turn. The line shield
// (the SVG) stays in the page for no JavaScript and print, hidden once the dots are drawn. Still with
// reduced motion; frames only while the band is on screen in a visible tab.
(function () {
  var svg = document.querySelector(".band .sheet-shield");
  if (!svg || !window.Path2D) return;
  var L = window.TrailsLive, c = document.createElement("canvas"), wrap = svg.parentNode;
  c.className = "sheet-dots";
  c.setAttribute("aria-hidden", "true");
  c.width = 0; c.height = 0;
  wrap.insertBefore(c, svg.nextSibling);
  wrap.classList.add("dotted");
  var paths = Array.prototype.map.call(svg.querySelectorAll("path"), function (p) { return new Path2D(p.getAttribute("d")); });
  var g = c.getContext("2d"), P = 12, LIFE = 2400, FADE = 600;
  var dots = [], line = [], slots = [], size = 0, dpr = 1, col = {}, on = false, raf = 0;
  function rng(seed) {
    return function () {
      seed = (seed + 0x6d2b79f5) | 0;
      var t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }
  // Which grid points a stroke of the shield `w` viewBox units wide covers.
  function band(s, w) {
    var m = document.createElement("canvas"); m.width = m.height = s;
    var mg = m.getContext("2d");
    mg.scale(s / 24, s / 24); mg.lineCap = mg.lineJoin = "round"; mg.lineWidth = w;
    paths.forEach(function (p) { mg.stroke(p); });
    var d = mg.getImageData(0, 0, s, s).data;
    return function (x, y) { return d[(Math.round(y) * s + Math.round(x)) * 4 + 3] > 128; };
  }
  function layout() {
    var cs = getComputedStyle(c), s = Math.round(c.getBoundingClientRect().width);
    col = { grey: cs.getPropertyValue("--dot").trim(), hi: cs.getPropertyValue("--dot-hi").trim() };
    if (!s || s === size) return;
    size = s; dpr = Math.min(window.devicePixelRatio || 1, 2);
    c.width = c.height = Math.round(s * dpr);
    var core = band(s, 1.05), near = band(s, 2.5), far = band(s, 3.9), r = rng(5);
    dots = []; line = [];
    for (var y = P / 2; y < s; y += P) for (var x = P / 2; x < s; x += P) {
      var d = null;
      if (core(x, y)) { d = { x: x, y: y, r: 3, a: r() < 0.3 ? 0.7 : 0.36 }; line.push(d); }
      else if (near(x, y)) { if (r() < 0.6) d = { x: x, y: y, r: 2, a: r() < 0.3 ? 0.55 : 0.3 }; }
      else if (far(x, y)) { if (r() < 0.35) d = { x: x, y: y, r: 1.2, a: 0.3 }; }
      if (d) dots.push(d);
    }
    // Still teal dots for reduced motion, spread along the outline.
    slots = [0.12, 0.47, 0.81].map(function (f) { return { d: line[Math.floor(f * line.length)], t0: -Infinity }; });
  }
  function dot(x, y, rad) { g.beginPath(); g.arc(x * dpr, y * dpr, rad * dpr, 0, Math.PI * 2); g.fill(); }
  function draw(now, still) {
    g.clearRect(0, 0, c.width, c.height);
    g.fillStyle = col.grey;
    dots.forEach(function (d) { g.globalAlpha = d.a; dot(d.x, d.y, d.r); });
    g.fillStyle = col.hi;
    slots.forEach(function (sl) {
      if (!sl.d) return;
      var a = 1;
      if (!still) {
        var age = now - sl.t0;
        if (age < 0) return;
        a = age < FADE ? age / FADE : age > LIFE - FADE ? Math.max(0, (LIFE - age) / FADE) : 1;
      }
      // A faint ring around the lit dot, then the dot itself.
      g.globalAlpha = 0.22 * a; dot(sl.d.x, sl.d.y, 5.5);
      g.globalAlpha = a; dot(sl.d.x, sl.d.y, 3);
    });
    g.globalAlpha = 1;
  }
  function frame(now) {
    slots.forEach(function (sl) { if (now - sl.t0 >= LIFE) { sl.d = line[Math.floor(Math.random() * line.length)]; sl.t0 = now; } });
    draw(now, false);
    raf = requestAnimationFrame(frame);
  }
  function update() {
    if (raf) { cancelAnimationFrame(raf); raf = 0; }
    layout();
    if (!line.length) return;
    if (L.reduced()) { draw(0, true); return; }
    if (!on) return;
    var now = performance.now();
    // Staggered, so the teal dots come and go one at a time.
    slots.forEach(function (sl, k) { sl.t0 = now - k * (LIFE / slots.length); });
    raf = requestAnimationFrame(frame);
  }
  L.visible(c.closest(".band") || wrap, function (v) { on = v; update(); });
  L.onReducedChange(update);
  if (window.ResizeObserver) new ResizeObserver(function () { size = 0; update(); }).observe(c);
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
