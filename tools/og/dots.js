/* The site's dot field (home hero and card hover), drawn still for a picture.
   <canvas class="dots" data-grid="28" data-max="10" data-anchor="br" data-cover=".62,.8" data-seed="7"></canvas>
   anchor: where the field is densest: br (bottom right), bl, b (bottom, full width), r, l.
   cover: share of the width and height the field fills, from the anchor.
   Grey dots in the site's two shades of --muted (70% and 36%), a few --teal dots with a faint ring. */
(function () {
  function rng(seed) {
    let s = seed >>> 0 || 1;
    return function () { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; };
  }
  function draw(c) {
    const box = c.parentElement.getBoundingClientRect();
    const W = Math.round(box.width), H = Math.round(box.height) - (+c.dataset.bottom || 0);  // data-bottom keeps the dots clear of a footer
    const dpr = window.devicePixelRatio || 1;
    c.width = W * dpr; c.height = H * dpr;
    c.style.width = W + "px"; c.style.height = H + "px";
    const g = c.getContext("2d");
    g.scale(dpr, dpr);
    const grid = +c.dataset.grid || 28;
    const max = +c.dataset.max || 10;
    const anchor = c.dataset.anchor || "br";
    const [cw, ch] = (c.dataset.cover || ".62,.8").split(",").map(Number);
    const teals = +c.dataset.teals || 6;
    const r = rng(+c.dataset.seed || 7);
    const lit = [];
    for (let y = grid / 2; y < H; y += grid) {
      for (let x = grid / 2; x < W; x += grid) {
        let fx, fy;
        const ny = y / H, nx = x / W;
        fy = (ny - (1 - ch)) / ch;               // 0 at the field's top, 1 at the bottom
        if (anchor === "br") fx = (nx - (1 - cw)) / cw;
        else if (anchor === "bl") fx = (cw - nx) / cw;
        else if (anchor === "r") { fx = (nx - (1 - cw)) / cw; fy = 1 - Math.abs(ny - .5) * 2 / ch; }
        else if (anchor === "l") { fx = (cw - nx) / cw; fy = 1 - Math.abs(ny - .5) * 2 / ch; }
        else fx = 1;                              // b: full width
        if (fx <= 0 || fy <= 0) continue;
        const t = Math.min(1, fx) * Math.min(1, fy); // 0..1, densest at the anchor
        if (r() > 0.15 + 0.7 * t) continue;          // thins out away from the anchor
        const size = 1.8 + (max - 1.8) * Math.pow(t, 1.3);
        const alpha = r() < 0.5 ? 0.70 : 0.36;
        g.fillStyle = "rgba(151,165,180," + (alpha * (0.45 + 0.55 * t)).toFixed(3) + ")";
        g.beginPath(); g.arc(Math.round(x), Math.round(y), size / 2, 0, Math.PI * 2); g.fill();
        if (t > 0.35) lit.push([x, y, size]);
      }
    }
    for (let i = 0; i < teals && lit.length; i++) {
      const [x, y, size] = lit.splice(Math.floor(r() * lit.length), 1)[0];
      g.fillStyle = "#4FD1C5";
      g.beginPath(); g.arc(Math.round(x), Math.round(y), size / 2 + 0.5, 0, Math.PI * 2); g.fill();
      g.strokeStyle = "rgba(79,209,197,.28)"; g.lineWidth = Math.max(1.5, size / 4);
      g.beginPath(); g.arc(Math.round(x), Math.round(y), size * 1.25, 0, Math.PI * 2); g.stroke();
    }
  }
  function all() { document.querySelectorAll("canvas.dots").forEach(draw); }
  (document.fonts ? document.fonts.ready : Promise.resolve()).then(all);
})();
