// The Christmas 2026 scene: a pebble is thrown from this shore, skips over the
// water and is gone in the dark of the other side, where the village lights up.
// The landscape is our own 3D render (natal-terra: by moonlight, natal-luzes:
// its lamps alone, on black); the water is worked out here, live, from the same
// camera. Nothing comes from anyone else, and this file never talks to the network.
(function () {
  var root = document.documentElement;
  var glc = document.getElementById('water'), cv = document.getElementById('scene');
  var ctx = cv.getContext('2d');
  var reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var lines = Array.prototype.slice.call(document.querySelectorAll('.line'));

  // The render's camera: 4 m above the water, the far shore 110 m away,
  // 2400x720 pixels, focal length 2078 px, shoreline 4 px above its bottom edge.
  var TW = 2400, TH = 720, FOCAL = 2078, EYE = 4, SHORE = 75.6;
  var W, H, sea, k, hor, focal, flakes = [], drops = [], start = 0, last = 0;

  // The throw: distance from the viewer (m), sideways (m) and time (ms) of each touch.
  var T0 = 900;
  var HITS = [[13, -1.3, 760], [24, -1.2, 740], [37, -0.4, 700], [51, 0.8, 650], [65, 2.3, 590], [78, 3.7, 520], [90, 4.9, 450]];
  var t = T0; HITS.forEach(function (h) { t += h[2]; h[3] = t; });
  var GONE = t + 700, LIGHTS = GONE + 250;
  var TEXT_AT = [700, 1500, 3600, 5600, 8400, 10600, 13800, 15200];

  function layout() {
    var dpr = Math.min(window.devicePixelRatio || 1, 2);
    W = window.innerWidth; H = window.innerHeight; sea = Math.round(H * 0.775);
    // Tall enough to read on a phone, wide enough to fill a desktop.
    k = Math.max(H * 0.31 / TH, W / TW, 0.30);
    hor = sea - SHORE * k; focal = FOCAL * k;
    cv.width = W * dpr; cv.height = H * dpr; ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    glc.width = Math.round(W * dpr * quality); glc.height = Math.round(H * dpr * quality);
    flakes = []; var n = Math.round(Math.min(150, W * H / 4600));
    for (var i = 0; i < n; i++) { var z = Math.pow(Math.random(), 2.2); flakes.push({ x: Math.random() * W, y: Math.random() * H, r: 0.7 + z * 3.4, v: 16 + z * 52, p: Math.random() * 6.3, a: 0.75 - z * 0.42 }); }
  }
  function project(x, y, z) { return [W / 2 + x * focal / z, hor + (EYE - y) * focal / z, focal / z]; }

  /* ---------- the landscape and the water ---------- */
  var VS = 'attribute vec2 p;void main(){gl_Position=vec4(p,0.,1.);}';
  var FS = [
    'precision highp float;',
    'uniform vec2 res;uniform float t,sea,hor,k,focal,lit;uniform sampler2D land,lamps;uniform vec4 rip[7];',
    'float h1(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}',
    'float ns(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h1(i),h1(i+vec2(1,0)),f.x),mix(h1(i+vec2(0,1)),h1(i+vec2(1,1)),f.x),f.y);}',
    'float fb(vec2 p){return ns(p)*.55+ns(p*2.1+7.)*.28+ns(p*4.3+3.)*.17;}',
    'vec3 sky(vec2 q,float st){float u=clamp(q.y/sea,0.,1.);',
    ' vec3 c=mix(vec3(.030,.048,.095),vec3(.155,.215,.330),u*u);',
    ' float cl=smoothstep(.48,.95,fb(vec2(q.x/focal*5.+t*.004,q.y/focal*13.)));c=mix(c,vec3(.17,.215,.30),cl*.38);',
    ' if(st>0.){vec2 g=q/7.;vec2 id=floor(g);float r=h1(id);if(r>.968){vec2 o=fract(g)-.5-(vec2(h1(id+3.),h1(id+9.))-.5)*.6;float m=(r-.968)/.032;',
    '  c+=vec3(.95,.96,1.)*exp(-dot(o,o)*(150.-90.*m*m))*(.25+.75*m*m)*(.75+.25*sin(t*(1.+m*2.)+r*900.))*(1.-cl*.8)*(1.-u*.55);}}',
    ' return c;}',
    // One look at the far side; q is in CSS pixels, above the waterline.
    'vec3 far(vec2 q,float st){vec3 c=sky(q,st);vec2 uv=vec2(.5+(q.x-res.x*.5)/(2400.*k),((sea-q.y)/k+4.4)/720.);',
    ' if(uv.y<1.&&uv.x>0.&&uv.x<1.){vec4 a=texture2D(land,uv);c=mix(c,a.rgb,a.a);',
    '  float on=smoothstep(0.,.35,lit*1.7-abs(uv.x-.527)*1.4-ns(vec2(uv.x*26.,3.))*.35);',
    '  c=1.-(1.-c)*(1.-texture2D(lamps,uv).rgb*on);}',
    ' return c;}',
    'uniform float px;',
    'void main(){vec2 q=vec2(gl_FragCoord.x,0.)/px;q.y=res.y-gl_FragCoord.y/px;',
    ' if(q.y<sea){gl_FragColor=vec4(far(q,1.),1.);return;}',
    ' float z=4.*focal/(q.y-hor);vec2 w=vec2((q.x-res.x*.5)*z/focal,z);',
    // Small wind waves; finer ones fade with distance or they would shimmer.
    ' vec2 e=vec2(.06,0.);float s=t*.55;vec2 a=w*vec2(.55,.9)+vec2(s*.35,s);vec2 b=w*vec2(1.7,2.6)+vec2(-s*.6,s*1.5);',
    ' float near=exp(-z/26.);',
    ' vec2 n=vec2(ns(a+e.xy)-ns(a-e.xy),ns(a+e.yx)-ns(a-e.yx))*.22+vec2(ns(b+e.xy)-ns(b-e.xy),ns(b+e.yx)-ns(b-e.yx))*.16*near;',
    ' n*=.55+.7*ns(w*.07+t*.03);',
    ' float foam=0.;for(int i=0;i<7;i++){vec4 r=rip[i];if(r.z<=0.)continue;vec2 d=w-r.xy;float l=length(d)+.001;float f=r.z*1.5+.15;float x=l-f;',
    '  float en=exp(-x*x/(.22+r.z*.55))*exp(-r.z*.75);n+=d/l*sin(x*(7.5-min(r.z,3.)*1.4))*en*.20;foam+=exp(-x*x*16.)*exp(-r.z*2.6)*.35;}',
    ' vec3 c=vec3(0.);float up=2.*sea-q.y;',
    ' for(int i=0;i<4;i++){float j=(float(i)+h1(gl_FragCoord.xy+float(i)*17.))/4.-.5;vec2 r=vec2(q.x+n.x*focal*.55,up+n.y*focal*1.5+j*(3.+8.*(1.-near)));r.y=min(r.y,sea-1.-abs(r.y-sea)*step(sea,r.y));c+=far(r,0.);}c*=.25;',
    ' float ct=4./sqrt(z*z+16.);float fr=.10+.90*pow(1.-ct,3.2);',
    ' c=mix(vec3(.012,.024,.046),c*vec3(.86,.93,1.),fr);',
    ' c+=vec3(.55,.66,.82)*foam;c+=vec3(.10,.13,.19)*max(0.,n.y*3.)*near;',
    ' c=mix(c,vec3(.10,.14,.21),smoothstep(90.,111.,z)*.22);',
    ' gl_FragColor=vec4(c,1.);}'
  ].join('\n');

  var quality = 1, gl = glc.getContext('webgl', { antialias: false, alpha: false }), U = {}, imgs = 0, ready = false;
  var land = new Image(), lamps = new Image(), stone = new Image();
  function shader(type, src) { var s = gl.createShader(type); gl.shaderSource(s, src); gl.compileShader(s); if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(s)); return s; }
  function setup() {
    var p = gl.createProgram(); gl.attachShader(p, shader(gl.VERTEX_SHADER, VS)); gl.attachShader(p, shader(gl.FRAGMENT_SHADER, FS)); gl.linkProgram(p);
    if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw new Error('link'); gl.useProgram(p);
    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
    gl.enableVertexAttribArray(0); gl.bindAttribLocation(p, 0, 'p'); gl.vertexAttribPointer(gl.getAttribLocation(p, 'p'), 2, gl.FLOAT, false, 0, 0);
    ['res', 't', 'sea', 'hor', 'k', 'focal', 'lit', 'px', 'land', 'lamps', 'rip'].forEach(function (n) { U[n] = gl.getUniformLocation(p, n); });
    [land, lamps].forEach(function (im, i) {
      gl.activeTexture(gl.TEXTURE0 + i); gl.bindTexture(gl.TEXTURE_2D, gl.createTexture()); gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, true);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, im);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
    });
    gl.uniform1i(U.land, 0); gl.uniform1i(U.lamps, 1);
  }
  function ease(v) { v = v < 0 ? 0 : v > 1 ? 1 : v; return v * v * (3 - 2 * v); }

  function drawFar(ms) {
    var lit = ease((ms - LIGHTS) / 3600);
    if (gl) {
      gl.viewport(0, 0, glc.width, glc.height);
      gl.uniform2f(U.res, W, H); gl.uniform1f(U.px, glc.width / W); gl.uniform1f(U.t, ms / 1000); gl.uniform1f(U.sea, sea); gl.uniform1f(U.hor, hor);
      gl.uniform1f(U.k, k); gl.uniform1f(U.focal, focal); gl.uniform1f(U.lit, lit);
      var r = []; HITS.forEach(function (h) { var a = (ms - h[3]) / 1000; r.push(h[1], h[0], a > 0 && a < 9 ? a : 0, 0); });
      gl.uniform4fv(U.rip, r); gl.drawArrays(gl.TRIANGLES, 0, 3); return;
    }
    // No WebGL: the same picture with a still reflection.
    var g = ctx.createLinearGradient(0, 0, 0, sea); g.addColorStop(0, '#080C18'); g.addColorStop(1, '#283754'); ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
    var w = TW * k, h = TH * k, x = (W - w) / 2;
    [0, 1].forEach(function (flip) {
      ctx.save(); ctx.translate(0, sea); if (flip) ctx.scale(1, -1); ctx.globalAlpha = flip ? 0.55 : 1;
      ctx.drawImage(land, x, -h, w, h); ctx.globalCompositeOperation = 'lighter'; ctx.globalAlpha *= lit; ctx.drawImage(lamps, x, -h, w, h); ctx.restore();
    });
  }

  /* ---------- the pebble, its drops and the snow ---------- */
  function drawStone(ms, dt) {
    var i, from = [3.2, 1.9, -0.7], ts = T0, x, y, z, rot;     // z, height, sideways at the hand
    for (i = 0; i <= HITS.length; i++) {
      var lastHop = i === HITS.length, to = lastHop ? [99, 5.9, 0, GONE] : HITS[i];
      if (ms >= ts && ms < to[3]) {
        var u = (ms - ts) / (to[3] - ts); z = from[0] + (to[0] - from[0]) * u; x = from[2] + (to[1] - from[2]) * u;
        y = i === 0 ? from[1] * (1 - u * u) + 0.9 * u * (1 - u) : (1.75 - i * 0.2) * 4 * u * (1 - u);
        rot = ms / 260;
        var p = project(x, y, z), s = 0.95 * p[2], fade = 1 - ease((z - 80) / 17);
        // Its reflection first, then the stone, dimmer the deeper it goes into the night.
        var q = project(x, -y, z);
        if (i > 0 || u > 0.6) { ctx.globalAlpha = 0.28 * fade; ctx.save(); ctx.translate(q[0], q[1]); ctx.scale(1, -0.9); ctx.drawImage(stone, -s / 2, -s * 0.445, s, s * 0.89); ctx.restore(); }
        ctx.globalAlpha = fade; ctx.save(); ctx.translate(p[0], p[1] - s * 0.2); ctx.rotate(Math.sin(rot) * 0.22 - 0.1); ctx.drawImage(stone, -s / 2, -s * 0.445, s, s * 0.89); ctx.restore(); ctx.globalAlpha = 1;
        break;
      }
      ts = to[3]; from = [to[0], 0, to[1]];
    }
    HITS.forEach(function (h) {
      if (ms < h[3] || h.done) return; h.done = true; if (ms - h[3] > 300) return;
      for (var j = 0; j < 34; j++) { var a = Math.random() * 6.3, v = 0.4 + Math.random() * 1.3; drops.push({ x: h[1], y: 0, z: h[0], vx: Math.cos(a) * v * 0.8, vz: 1.2 + Math.sin(a) * v, vy: 1.2 + Math.random() * 2.6, r: 0.006 + Math.random() * 0.016 }); }
    });
    for (i = drops.length - 1; i >= 0; i--) {
      var d = drops[i]; d.vy -= 9.8 * dt; d.x += d.vx * dt; d.y += d.vy * dt; d.z += d.vz * dt;
      if (d.y < 0) { drops.splice(i, 1); continue; }
      var c = project(d.x, d.y, d.z); ctx.fillStyle = 'rgba(196,212,236,0.55)'; ctx.beginPath(); ctx.ellipse(c[0], c[1], Math.max(0.5, d.r * c[2]), Math.max(0.7, d.r * c[2] * 1.5), 0, 0, 6.3); ctx.fill();
    }
  }
  var dot = document.createElement('canvas'); dot.width = dot.height = 32;
  (function () { var c = dot.getContext('2d'), g = c.createRadialGradient(16, 16, 0, 16, 16, 16); g.addColorStop(0, 'rgba(240,245,255,1)'); g.addColorStop(0.35, 'rgba(236,242,255,0.7)'); g.addColorStop(1, 'rgba(230,238,255,0)'); c.fillStyle = g; c.fillRect(0, 0, 32, 32); })();
  function drawSnow(ms, dt) {
    flakes.forEach(function (f) {
      f.y += f.v * dt; f.x += Math.sin(ms / 2600 + f.p) * f.r * 3 * dt; if (f.y > H + 6) { f.y = -6; f.x = Math.random() * W; }
      ctx.globalAlpha = f.a; ctx.drawImage(dot, f.x + Math.sin(ms / 1500 + f.p) * 6 - f.r, f.y - f.r, f.r * 2, f.r * 2);
    }); ctx.globalAlpha = 1;
  }
  function draw(ms, dt) { ctx.clearRect(0, 0, W, H); drawFar(ms); drawStone(ms, dt); drawSnow(ms, dt); }

  var slow = 0, count = 0;
  function frame(now) {
    if (!start) { start = now; last = now; }
    var gap = now - last, ms = now - start; last = now;
    // A phone that cannot keep up gets a softer water, not a stutter.
    if (gap > 0 && gap < 400) { count++; if (gap > 27) slow++; if (count === 45) { if (slow > 22 && quality > 0.4) { quality *= 0.7; var keep = flakes; layout(); flakes = keep; } slow = count = 0; } }
    draw(ms, Math.min(0.05, gap / 1000));
    for (var i = 0; i < lines.length; i++) if (ms > TEXT_AT[i]) lines[i].classList.add('in');
    requestAnimationFrame(frame);
  }
  function begin() {
    if (++imgs < 3) return;
    if (gl) { try { setup(); } catch (e) { gl = null; } }
    ready = true; layout(); root.classList.add('ready');
    if (reduce) draw(60000, 0); else requestAnimationFrame(frame);
  }
  [land, lamps, stone].forEach(function (im) { im.onload = begin; im.onerror = function () { root.classList.remove('play'); }; });
  land.src = 'assets/natal-terra.webp'; lamps.src = 'assets/natal-luzes.webp'; stone.src = 'assets/pebble.png';

  var width = window.innerWidth;
  window.addEventListener('resize', function () {
    // iOS fires resize as its bars slide away; redraw only for a real change.
    if (!ready || (window.innerWidth === width && Math.abs(window.innerHeight - H) < 120)) return;
    width = window.innerWidth; layout(); if (reduce) draw(60000, 0);
  });
  if (reduce) { root.classList.add('no-anim'); return; }
  document.querySelector('.again').addEventListener('click', function () {
    lines.forEach(function (l) { l.classList.remove('in'); });
    HITS.forEach(function (h) { h.done = false; }); drops = []; window.scrollTo(0, 0); start = 0;
  });
})();
