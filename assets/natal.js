// The Christmas 2026 scene: the pebble skips from one shore to the other, and
// every touch on the water lights something. Drawn here, loaded from nobody;
// like the rest of the site, this file never talks to the network.
(function () {
  var root = document.documentElement;
  var canvas = document.getElementById('scene');
  var ctx = canvas.getContext('2d');
  var reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var lines = Array.prototype.slice.call(document.querySelectorAll('.line'));
  var stone = new Image();
  var W, H, sea, stars, houses, flakes, start = 0, last = 0;

  // Fixed seed: the same village and sky on every phone and after a resize.
  function rng(seed) { return function () { seed = (seed * 16807) % 2147483647; return seed / 2147483647; }; }

  var FIRST = 700;                               // the first throw, ms
  var HOPS = [900, 780, 680, 590, 520];          // time in the air, ms
  var LAND = HOPS.reduce(function (a, b) { return a + b; }, FIRST);
  var TEXT_AT = [900, 1700, 3300, 5200, 7600, 10000, 13000, 14500];

  function layout() {
    var dpr = Math.min(window.devicePixelRatio || 1, 2);
    W = window.innerWidth; H = window.innerHeight; sea = H * 0.76;
    canvas.width = W * dpr; canvas.height = H * dpr;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    var r = rng(24), i;
    stars = [];
    for (i = 0; i < 90; i++) stars.push({ x: r() * W, y: r() * sea * 0.85, s: 0.5 + r() * 1.1, p: r() * 6.3 });
    houses = [];
    var n = Math.max(9, Math.min(26, Math.round(W / 40)));
    for (i = 0; i < n; i++) houses.push({ x: (i + 0.25 + r() * 0.5) * W / n, w: 11 + r() * 8, h: 8 + r() * 7, hop: Math.floor(r() * HOPS.length), d: r() * 500 });
    flakes = [];
    var f = Math.round(Math.min(130, W * H / 5200));
    for (i = 0; i < f; i++) flakes.push({ x: r() * W, y: r() * H, s: 0.8 + r() * 2, v: 14 + r() * 26, p: r() * 6.3 });
  }

  function touch(i) {                            // where the i-th hop ends
    var k = (i + 1) / HOPS.length;
    return { x: W * (0.08 + 0.79 * k), y: H * (0.93 - 0.07 * Math.sin(k * Math.PI)) };
  }
  function touchTime(i) { var t = FIRST; for (var j = 0; j <= i; j++) t += HOPS[j]; return t; }

  function glow(x, y, rad, a, rgb) {
    if (a <= 0) return;
    var g = ctx.createRadialGradient(x, y, 0, x, y, rad);
    g.addColorStop(0, 'rgba(' + rgb + ',' + a + ')'); g.addColorStop(1, 'rgba(' + rgb + ',0)');
    ctx.fillStyle = g; ctx.fillRect(x - rad, y - rad, rad * 2, rad * 2);
  }
  function clamp(v) { return v < 0 ? 0 : v > 1 ? 1 : v; }

  function draw(t, dt) {
    var i, a, g = ctx.createLinearGradient(0, 0, 0, sea);
    g.addColorStop(0, '#0E1626'); g.addColorStop(1, '#2C3D5C');
    ctx.fillStyle = g; ctx.fillRect(0, 0, W, sea + 1);
    for (i = 0; i < stars.length; i++) {
      var s = stars[i];
      ctx.globalAlpha = 0.45 + 0.35 * Math.sin(t / 900 + s.p);
      ctx.fillStyle = '#FFF6E4'; ctx.beginPath(); ctx.arc(s.x, s.y, s.s, 0, 6.3); ctx.fill();
    }
    ctx.globalAlpha = 1;

    // The far shore, its village dark until the pebble comes by.
    ctx.fillStyle = '#1B2943'; ctx.beginPath(); ctx.moveTo(0, sea);
    for (i = 0; i <= 40; i++) ctx.lineTo(W * i / 40, sea - 16 - H * 0.035 * (1 + Math.sin(i * 0.55 + 1) * 0.6 + Math.sin(i * 0.21) * 0.5));
    ctx.lineTo(W, sea); ctx.fill();
    ctx.fillStyle = '#D9E2EE'; ctx.fillRect(0, sea - 3, W, 3);

    g = ctx.createLinearGradient(0, sea, 0, H);
    g.addColorStop(0, '#263A59'); g.addColorStop(1, '#0F1930');
    ctx.fillStyle = g; ctx.fillRect(0, sea, W, H - sea);

    for (i = 0; i < houses.length; i++) {
      var h = houses[i], base = sea - 3;
      ctx.fillStyle = '#101A2E'; ctx.fillRect(h.x, base - h.h, h.w, h.h);
      ctx.fillStyle = '#E8EEF6'; ctx.beginPath();
      ctx.moveTo(h.x - 2, base - h.h); ctx.lineTo(h.x + h.w / 2, base - h.h - 7); ctx.lineTo(h.x + h.w + 2, base - h.h); ctx.fill();
      a = clamp((t - touchTime(h.hop) - h.d) / 600);
      if (a > 0) {
        ctx.fillStyle = 'rgba(255,205,120,' + a + ')';
        ctx.fillRect(h.x + h.w / 2 - 2, base - h.h * 0.7, 4, 4);
        glow(h.x + h.w / 2, base - h.h * 0.55, 20, 0.45 * a, '255,190,100');
        ctx.fillStyle = 'rgba(255,200,120,' + 0.16 * a + ')';
        ctx.fillRect(h.x + h.w / 2 - 1.5 + Math.sin(t / 700 + i) * 1.2, sea + 3, 3, 18 + h.h);
      }
    }

    // Rings on the water, and the small light each touch leaves behind.
    for (i = 0; i < HOPS.length - 1; i++) {
      var p = touch(i), since = t - touchTime(i);
      if (since < 0) continue;
      for (var k = 0; k < 3; k++) {
        var q = (since - k * 260) / 2400;
        if (q <= 0 || q >= 1) continue;
        ctx.strokeStyle = 'rgba(220,232,246,' + 0.55 * (1 - q) + ')'; ctx.lineWidth = 1.4;
        ctx.beginPath(); ctx.ellipse(p.x, p.y, 6 + 62 * q, 2 + 15 * q, 0, 0, 6.3); ctx.stroke();
      }
      a = clamp(since / 900); var bob = Math.sin(t / 1100 + i * 1.7) * 1.6;
      glow(p.x, p.y + bob, 30, 0.5 * a, '255,186,104');
      ctx.fillStyle = 'rgba(255,226,170,' + a + ')'; ctx.beginPath(); ctx.arc(p.x, p.y + bob, 2.6, 0, 6.3); ctx.fill();
    }

    // The two near banks, in snow: one it leaves from, one it lands on.
    ctx.fillStyle = '#DCE5F0';
    ctx.beginPath(); ctx.moveTo(0, H * 0.925); ctx.quadraticCurveTo(W * 0.11, H * 0.93, W * 0.17, H); ctx.lineTo(0, H); ctx.fill();
    ctx.beginPath(); ctx.moveTo(W, H * 0.915); ctx.quadraticCurveTo(W * 0.76, H * 0.93, W * 0.66, H); ctx.lineTo(W, H); ctx.fill();

    var size = Math.max(46, Math.min(74, W * 0.13));
    if (stone.complete && stone.naturalWidth && t > FIRST) {
      var from = { x: -size, y: H * 0.88 }, x, y, rot = 0, tt = FIRST, done = true;
      for (i = 0; i < HOPS.length; i++) {
        var to = touch(i);
        if (t < tt + HOPS[i]) {
          var u = (t - tt) / HOPS[i];
          x = from.x + (to.x - from.x) * u;
          y = from.y + (to.y - from.y) * u - Math.sin(u * Math.PI) * H * (0.15 - i * 0.022);
          rot = -0.18 + u * 0.36; done = false; break;
        }
        tt += HOPS[i]; from = to;
      }
      if (done) { x = from.x; y = from.y; glow(x, y - size * 0.3, size * 1.7, 0.4 * clamp((t - LAND) / 1200), '255,190,110'); }
      ctx.save(); ctx.translate(x, y - size * 0.38); ctx.rotate(rot);
      ctx.drawImage(stone, -size / 2, -size * 0.445, size, size * 0.89); ctx.restore();
    }

    for (i = 0; i < flakes.length; i++) {
      var f = flakes[i];
      f.y += f.v * dt; if (f.y > H + 4) { f.y = -4; }
      ctx.globalAlpha = 0.35 + f.s * 0.17; ctx.fillStyle = '#FFFFFF';
      ctx.beginPath(); ctx.arc(f.x + Math.sin(t / 1600 + f.p) * 9, f.y, f.s, 0, 6.3); ctx.fill();
    }
    ctx.globalAlpha = 1;
  }

  function frame(now) {
    if (!start) { start = now; last = now; }
    var t = now - start;
    draw(t, Math.min(0.05, (now - last) / 1000)); last = now;
    for (var i = 0; i < lines.length; i++) if (t > TEXT_AT[i]) lines[i].classList.add('in');
    requestAnimationFrame(frame);
  }

  layout();
  var width = W;
  window.addEventListener('resize', function () {
    // iOS fires resize as its bars slide away; redraw only for a real change.
    if (window.innerWidth === width && Math.abs(window.innerHeight - H) < 120) return;
    width = window.innerWidth; layout(); if (reduce) draw(60000, 0);
  });
  stone.onload = function () { if (reduce) draw(60000, 0); };
  stone.src = 'assets/pebble.png';

  if (reduce) { root.classList.add('no-anim'); draw(60000, 0); return; }
  document.querySelector('.again').addEventListener('click', function () {
    lines.forEach(function (l) { l.classList.remove('in'); });
    window.scrollTo(0, 0); start = 0;
  });
  requestAnimationFrame(frame);
})();
