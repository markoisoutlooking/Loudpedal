
/* =====================================================================
   THE TURNTABLE: a car drawn from any side. The pictures come from the
   same maker as the car on the road (P3), one for each small step of a
   full turn. They are painted a few milliseconds per frame, so the first
   lap waits for its pictures and every later lap runs freely.
   ===================================================================== */
var TURNTABLE = (function(){
"use strict";
var N = 96, TILT = .13, sets = [];
function get(i, look, L){                                          /* all pictures of one car in one look at one size */
  var a = pxSolidAsk(BODIES[i].style, look.paint, L, LOOKS.opts(look, i)), key = a.key + JSON.stringify(look) + JSON.stringify(LOOKS.opts(look, i).brk || 0), s = sets.find(function(q){ return q.key === key; });
  if (s){ sets.splice(sets.indexOf(s), 1); sets.push(s); return s; }
  s = { key:key, brk:LOOKS.opts(look, i).brk, a:a, s:a.s, L:L, hero:a.s.turn || .56, look:look, i:i, pic:[], n:0, at:0 }; sets.push(s); if (sets.length > 9) sets.shift();
  sets.filter(function(q){ return q.n > 1; }).sort(function(a, b){ return b.at - a.at; }).slice(2).forEach(function(q){ q.pic = q.pic[0] ? [q.pic[0]] : []; q.n = q.pic.length; q.job = null; }); return s;
}
function ask(s, n){ return Object.assign({}, s.a.o, { turn:s.hero + n * Math.PI * 2 / N, tilt:TILT, level:0, near:0 }); }
function put(s, n, r){ if (!s.pic[n]){ s.pic[n] = r; s.n++; } return r; }
function now(s, n){ return s.pic[n] || put(s, n, P3.render(s.s, s.a.color, s.L, ask(s, n))); }
/* paint what comes next in the direction it turns, for ms milliseconds */
function work(s, from, dir, ms, max){                             /* max = how many pictures are enough */
  var end = performance.now() + ms, k, n; s.at = end;
  while (s.n < (max || N) && performance.now() < end){
    if (!s.job){ for (k = 0; k < N; k++){ n = ((from + dir * k) % N + N) % N; if (!s.pic[n]) break; } s.job = { n:n, g:P3.slices(s.s, s.a.color, s.L, ask(s, n)) }; }
    var r = s.job.g.next(); if (r.done){ put(s, s.job.n, r.value); s.job = null; }
  }
}
/* draw picture n with the middle of the car on (cx, gy) */
function draw(c, s, n, cx, gy, o){
  var r = now(s, n), t = s.hero + n * Math.PI * 2 / N, ca = Math.cos(t), sa = Math.sin(t), S3 = s.s, k = r.k, mid = r.at(500, 0, 0), px = Math.round(cx - mid[0]), py = Math.round(gy - mid[1]), bob = Math.round((o.bob || 0) + clamp(s.look.stance || 0, -1, 1) * -s.L * .012);
  var at = function(x, y, z){ var p = r.at(x, y, z); return [px + p[0], py + p[1] + bob]; }, hw = P3.T(S3, "hw", 500) + (S3.wz || 0), front = sa > -.12, back = sa < .12, side = ca >= 0 ? 1 : -1;
  [[16, .22], [-14, .40]].forEach(function(q){ var g = q[0]; pxPoly(c, [at(10 - g, 0, hw + g), at(990 + g, 0, hw + g), at(990 + g, 0, -hw - g), at(10 - g, 0, -hw - g)].map(function(p){ return [p[0], p[1] - bob]; }), function(){ return "rgba(6,8,12," + q[1] + ")"; }); });
  var tips = p3Tips(S3, s.a.o.kit).map(function(q){ var p = at(q.p[0], q.p[1], q.p[2]), e = at(q.p[0] + q.d[0] * 100, q.p[1] + q.d[1] * 100, q.p[2] + q.d[2] * 100), dx = e[0] - p[0], dy = e[1] - p[1], h = Math.hypot(dx, dy) || 1; return { x:p[0], y:p[1], ux:dx / h, uy:dy / h, far:clamp(h / (100 * k), .45, 1), behind:q.d[2] * ca + q.d[0] * sa < 0 && q.d[1] < .5 }; });
  var fire = function(b){ if (o.flame) tips.forEach(function(q, i){ if (q.behind !== b) return; var f = Math.floor(o.time * 24), len = s.L * (.11 + pxHash(f + i * 7) * .08) * q.far, wd = s.L * .017;
    [["#c8330f", 1, 1.15], ["#ff7a1a", .84, .95], ["#ffc21a", .58, .7], ["#fff3b0", .32, .45]].forEach(function(l){ for (var v = 0; v < len * l[1]; v++){ var z = v / (len * l[1]), h = Math.max(1, Math.round(wd * l[2] * (.7 + 1.3 * z) * Math.sqrt(1 - z) * 2)); c.fillStyle = l[0]; c.fillRect(Math.round(q.x + q.ux * v - h / 2), Math.round(q.y + q.uy * v - h / 2), h, h); } }); }); };
  fire(true); c.drawImage(r.cv, px, py + bob); fire(false);
  /* wheels on the side we see, laid into the plane of the car's side */
  if (Math.abs(ca) > .10) S3.ax.forEach(function(ax, i){
    var R = p3R(S3, ax), z = side * (P3.T(S3, "hw", ax) - 8 + (S3.wz || 0) + p3Poke(S3, s.a.o.kit)), m = at(ax, R, z), a = at(ax - R, R, z), b = at(ax + R, R, z), d = at(ax, 0, z), u = at(ax, R * 2, z), q = 2 * R * k, wr = Math.max(2, Math.round(R * k)), art = CAR_ART[BODIES[s.i].style] || {}, O = s.look, own = O.wheel && !art.lifted && !art.cage && !art.box, wk = own ? O.wheel : S3.wheel;
    c.save(); c.translate(m[0], m[1] - bob); c.transform((b[0] - a[0]) / q, (b[1] - a[1]) / q, (d[0] - u[0]) / q, (d[1] - u[1]) / q, 0, 0);
    pxDrawWheel(c, 0, 0, wr, (o.rot || 0) * .33 / Math.max(.2, R * BODIES[s.i].len / 1000), wk, O.rim || !own && S3.rimCol || (wk === "chrome" ? "#ccd4de" : "#c3ccd6"), O.caliper || S3.caliper || "#b3231b", 0, 0, 1, i, O.rimSize, s.brk); if (S3.pro && wr > 7) pxWheelDepth(c, wr, (PX_RIMS[wk] || PX_RIMS.five).rr * (O.rimSize || 1)); c.restore(); });
  var glow = function(p, col, rad){ [1, .62, .3].forEach(function(m){ pxDisc(c, Math.round(p[0]), Math.round(p[1]), Math.max(1, Math.round(rad * k * m)), col); }); }, B = S3.beam, tY = (S3.tail.y0 + S3.tail.y1) / 2, hT = P3.T(S3, "hw", 14);
  if (o.lights){ var lc = O2(s.look.lampCol); if (front) [1, -1].forEach(function(d){ var p = at(B[0], B[1], B[2] * d); glow(p, "rgba(" + lc + ",.26)", 58); glow(p, "rgba(" + lc + ",.95)", 13); }); if (back) [1, -1].forEach(function(d){ var p = at(4, tY, hT * .72 * d); glow(p, s.look.tailCol ? "rgba(" + pxRGB(s.look.tailCol).slice(0, 3).join() + ",.30)" : "rgba(255,48,36,.30)", 34); glow(p, s.look.tailCol || "#ff4a3a", 10); }); }
  if (o.blink) [1, -1].forEach(function(d){ var p = front ? at(1000, B[1] - 14, P3.T(S3, "hw", 996) * .9 * d) : at(0, tY, hT * .86 * d); glow(p, "rgba(255,160,30,.40)", 26); glow(p, "#ffb52e", 11); });
  return { at:at, tips:tips, k:k, x:px, y:py + bob, pic:r.cv };
}
function O2(col){ return col ? pxRGB(col).slice(0, 3).join() : "255,243,205"; }
return { N:N, TILT:TILT, get:get, now:now, work:work, draw:draw };
})();

/* =====================================================================
   THE SHOWROOM around it. Painted once: the street outside, then the
   room in front with real holes for the windows, so the traffic passes
   behind the glass.
   ===================================================================== */
var SHOWROOM = (function(){
"use strict";
var g, W, H, gy, hz, hd = 92, made = "", out, room, cars = [];
function R(x, y, w, h, col){ g.fillStyle = col; g.fillRect(Math.round(x), Math.round(y), Math.round(w), Math.round(h)); }
function cv(w, h){ var c = document.createElement("canvas"); c.width = w; c.height = h; g = c.getContext("2d"); g.imageSmoothingEnabled = false; return c; }
function oval(c, cx, cy, rx, ry, col){ c.fillStyle = col; for (var y = -Math.ceil(ry); y <= ry; y++){ var q = 1 - y * y / (ry * ry); if (q <= 0) continue; var x = Math.round(rx * Math.sqrt(q)); c.fillRect(Math.round(cx) - x, Math.round(cy) + y, x * 2, 1); } }
function street(night){
  out = cv(W, hz); var sky = night ? ["#0b1024","#111832","#1a2342","#283255","#3a3f66","#55496c"] : ["#4f94cf","#69a7da","#86bae3","#a3cbe9","#bfdbee","#d8e8f0"], n = sky.length, y0 = hd - 6, sh = hz - 24 - y0, i, x, y;
  for (y = y0; y < hz; y++){ var f = clamp((y - y0) / sh, 0, .999) * n, a = Math.floor(f), d = ((y & 1) ? .3 : .7) < f - a && a < n - 1 ? 1 : 0; R(0, y, W, 1, sky[a + d]); }
  if (night) for (i = 0; i < 40; i++) R(pxHash(i) * W, y0 + pxHash(i + 60) * sh * .5, 1, 1, "rgba(255,255,255," + (.3 + pxHash(i + 9) * .6) + ")");
  [[.55, 26, night ? "#1c2440" : "#8fb0c9", 3], [.82, 34, night ? "#141a2f" : "#6a8aa5", 11]].forEach(function(l, q){ for (x = -10, i = 0; x < W; i++){ var bw = l[1] * (.7 + pxHash(i * 3 + l[3]) * .8), bh = sh * l[0] * (.45 + pxHash(i * 5 + l[3]) * .55), top = hz - 24 - bh; R(x, top, bw - 1, bh, l[2]); R(x, top, 2, bh, pxShade(l[2], .14)); R(x + bw - 4, top, 3, bh, pxShade(l[2], -.12)); if (pxHash(i + l[3]) > .6) R(x + bw / 2, top - 8, 2, 8, l[2]);
      for (y = top + 5; y < hz - 34; y += 7) for (var u = x + 5; u < x + bw - 7; u += 6){ var on = pxHash(u * 7 + y * 3) > (night ? .52 : .3); if (on) R(u, y, 3, 4, night ? pxHash(u + y) > .8 ? "#9fd4ff" : "#ffd27a" : q ? "#a9c6d9" : "#abc6d8"); } x += bw; } });
  /* pavement, trees and road */
  R(0, hz - 28, W, 6, night ? "#30343f" : "#a7a9a6"); R(0, hz - 28, W, 1, night ? "#4a4f5e" : "#c9cac5"); R(0, hz - 22, W, 22, night ? "#1a1d25" : "#4b5059"); for (x = 4; x < W; x += 30) R(x, hz - 13, 14, 1, night ? "#8b7a34" : "#e9c84a");
  for (x = 24, i = 0; x < W; x += 74, i++){ R(x, hz - 50, 3, 24, night ? "#15130f" : "#5b4632"); for (var k = 0; k < 7; k++) pxDisc(g, Math.round(x + 1 + (pxHash(i * 9 + k) - .5) * 20), Math.round(hz - 56 + (pxHash(i * 5 + k) - .5) * 15), 6, [night ? "#16261f" : "#3f7a3b", night ? "#1b3026" : "#55933f", night ? "#122019" : "#336632"][k % 3]);
    var lx = x + 38; R(lx, hz - 74, 2, 48, night ? "#0f1218" : "#4b525c"); R(lx, hz - 74, 10, 2, night ? "#0f1218" : "#4b525c"); if (night){ R(lx + 6, hz - 72, 5, 2, "#fff1b8"); g.globalAlpha = .10; for (k = 0; k < 5; k++) R(lx + 6 - k * 4, hz - 70 + k * 9, 5 + k * 8, 9, "#ffe9a0"); g.globalAlpha = 1; } }
}
function inside(night){
  room = cv(W, H); var x, y, i, cx = W / 2;
  /* ceiling with light panels running away from us */
  R(0, 0, W, hd - 26, night ? "#12141b" : "#232732"); for (y = 0; y < hd - 26; y += 13) R(0, y, W, 1, night ? "#0c0e13" : "#1a1d26");
  [-1.65, -.62, .62, 1.65].forEach(function(q){ for (y = 0; y < hd - 30; y++){ var f = 1 - y / (hd - 30) * .55, a = cx + q * 118 * f, w = 32 * f; if (y % 22 < 17){ R(a - w / 2 - 1, y, w + 2, 1, night ? "#1f2430" : "#aeb6c4"); R(a - w / 2, y, w, 1, night ? "#2c3344" : y % 22 === 0 ? "#dfe5ee" : "#fbfcff"); } } });
  /* the beam the sign hangs on */
  R(0, hd - 28, W, 28, night ? "#171a22" : "#2b303c"); R(0, hd - 28, W, 1, night ? "#2c3240" : "#495163"); R(0, hd - 3, W, 1, "#ffd21f"); R(0, hd - 2, W, 2, "#0d0f14");
  /* window posts, sill and glass */
  var step = Math.max(92, W / 4.4); for (x = cx - step * 2.5; x < W + 9; x += step){ R(x - 4, hd, 8, hz - hd, night ? "#1b1f29" : "#3a404e"); R(x - 4, hd, 2, hz - hd, night ? "#2d3444" : "#667087"); R(x + 3, hd, 1, hz - hd, "#12151c"); }
  R(0, hd + 30, W, 2, night ? "#1b1f29" : "#3a404e"); R(0, hd + 30, W, 1, night ? "#2d3444" : "#667087"); R(0, hz - 9, W, 9, night ? "#1d212b" : "#444b5a"); R(0, hz - 9, W, 1, night ? "#363e50" : "#7b859b"); R(0, hz - 2, W, 2, "#14171e");
  g.fillStyle = night ? "rgba(150,180,255,.05)" : "rgba(255,255,255,.12)"; for (i = 0; i < 5; i++) for (y = hd; y < hz - 9; y++) g.fillRect(Math.round(i * step - 20 - (y - hd) * .5 + (i % 2) * 24), y, i % 2 ? 6 : 16, 1);
  /* polished floor: tiles run to one point, the wall shines in it */
  var a = night ? [38, 42, 54] : [122, 128, 140], b = night ? [16, 18, 24] : [52, 57, 68]; for (y = hz; y < H; y++){ var f = Math.pow((y - hz) / (H - hz), .7); R(0, y, W, 1, "rgb(" + a.map(function(v, q){ return Math.round(v + (b[q] - v) * f); }).join() + ")"); }
  g.save(); g.beginPath(); g.rect(0, hz, W, H - hz); g.clip(); var pic = cv(W, H); g.drawImage(out, 0, 0); g.drawImage(room, 0, 0); g = room.getContext("2d");
  for (y = 0; y < H - hz; y++){ var sy = hz - 1 - Math.round(y * 1.15); if (sy < 0) break; g.globalAlpha = .34 * Math.pow(1 - y / (H - hz), 1.2) + .03; g.drawImage(pic, 0, sy, W, 1, Math.round(Math.sin(y * 1.7) * .7), hz + y, W, 1); } g.globalAlpha = 1;
  var vp = hz - 70, ink = night ? "rgba(6,8,12,.55)" : "rgba(28,32,42,.42)"; for (i = -14; i <= 14; i++) for (y = hz; y < H; y++) R(cx + i * 46 * (y - vp) / (H - vp) * 1.25, y, 1, 1, ink); for (i = 1; i < 9; i++){ y = hz + (H - hz) * Math.pow(i / 9, 1.7); R(0, y, W, 1, ink); }
  g.restore(); R(0, hz, W, 2, "rgba(0,0,0,.35)");
  /* display stands with a wheel, and plants, at both sides */
  [26, W - 26].forEach(function(x, i){ R(x - 17, hz + 4, 34, 6, "#0f1218"); R(x - 15, hz - 2, 30, 8, night ? "#262b37" : "#d9dee6"); R(x - 15, hz - 2, 30, 2, night ? "#3a4254" : "#ffffff"); R(x - 15, hz + 4, 30, 2, night ? "#171a22" : "#98a2b3"); R(x - 2, hz - 10, 4, 9, "#5d6675"); });
  [62, W - 62].forEach(function(x, i){ for (var k = 0; k < 13; k++){ var q = (k - 6) / 6, l = 27 - Math.abs(q) * 8; for (y = 0; y < l; y++) R(x + q * y * .62 + (y > l * .7 ? q * 3 : 0), hz - 8 - y, 2, 1, [night ? "#1d3a2a" : "#2f7a44", night ? "#234a33" : "#43995a", night ? "#152c20" : "#23613a"][k % 3]); } R(x - 7, hz - 8, 15, 14, night ? "#2a2e39" : "#e4e7ec"); R(x - 7, hz - 8, 15, 2, night ? "#3d4455" : "#ffffff"); R(x + 4, hz - 6, 4, 12, night ? "#1b1e27" : "#a9b1be"); });
  if (night){ var v = g.createLinearGradient(0, 0, 0, H); v.addColorStop(0, "rgba(4,6,12,.30)"); v.addColorStop(.5, "rgba(4,6,12,.05)"); v.addColorStop(1, "rgba(4,6,12,.35)"); g.fillStyle = v; g.fillRect(0, 0, W, H); }
}
function set(w, h, night){ var key = [w, h, night].join(); if (key === made) return; made = key; W = w; H = h; gy = Math.round(h * .775); hz = gy - 34; street(night); inside(night); signs = {}; }
/* the lit sign: hard-edged letters with a halo in the brand's colour */
var signs = {};
/* the LED wall behind the car. a, b = the brand now and the one before, p = how far the change is */
function wall(c, a, b, p, t, night, col){
  var x = Math.round(W * .15), w = W - x * 2, y = hd + 6, h = hz - hd - 20, put = function(id, dy){ var s = id && EMBLEM.strip(id, h); if (!s) return; var at = -((t * 26) % s.width); for (; at < w; at += s.width) c.drawImage(s, Math.round(x + at), y + dy); };
  R2(c, x - 5, y - 5, w + 10, h + 10, "#0a0c11"); R2(c, x - 5, y - 5, w + 10, 1, "#5b6577"); R2(c, x - 3, y - 3, w + 6, h + 6, "#1b1f29"); [.14, .86].forEach(function(f){ R2(c, x + w * f, hd - 3, 5, 5, "#0a0c11"); });
  c.save(); c.beginPath(); c.rect(x, y, w, h); c.clip(); R2(c, x, y, w, h, "#07090d"); if (p < 1) put(b, -Math.round(p * h)); put(a, Math.round((1 - p) * h));
  /* bands of light run over the lamps */
  c.globalCompositeOperation = "lighter"; var q = pxRGB(col).slice(0, 3).join(), m = (t * 70) % (w + 160) - 80; [["rgba(" + q + ",.18)", 0, 34], ["rgba(255,255,255,.09)", 40, 6]].forEach(function(z){ c.fillStyle = z[0]; c.beginPath(); c.moveTo(x + m + z[1], y); c.lineTo(x + m + z[1] + z[2], y); c.lineTo(x + m + z[1] + z[2] - h * .5, y + h); c.lineTo(x + m + z[1] - h * .5, y + h); c.fill(); }); if (p < 1){ c.fillStyle = "rgba(255,255,255," + (.5 * (1 - p)).toFixed(2) + ")"; c.fillRect(x, y + Math.round((1 - p) * h) - 2, w, 4); }
  c.restore();
  /* its light falls on the floor */
  c.save(); c.globalCompositeOperation = "lighter"; var g = c.createLinearGradient(0, hz, 0, hz + 26); g.addColorStop(0, "rgba(" + q + "," + (night ? .16 : .09) + ")"); g.addColorStop(1, "rgba(" + q + ",0)"); c.fillStyle = g; c.beginPath(); c.moveTo(x, hz); c.lineTo(x + w, hz); c.lineTo(x + w + 30, hz + 26); c.lineTo(x - 30, hz + 26); c.fill(); c.restore();
}
function R2(c, x, y, w, h, col){ c.fillStyle = col; c.fillRect(Math.round(x), Math.round(y), Math.round(w), Math.round(h)); }
/* light strips on the ceiling beam and along the wall; run = a pulse that races outward when the car changes */
function strips(c, col, run, t, night){
  var q = pxRGB(col).slice(0, 3).join(), n = 44, i, u = W / n; c.save(); c.globalCompositeOperation = "lighter"; if (run >= 1){ c.fillStyle = "rgba(" + q + "," + (.40 + .10 * Math.sin(t * 2.2)).toFixed(2) + ")"; c.fillRect(0, hd - 3, W, 2); c.fillRect(0, hz - 2, W, 2); } else for (i = 0; i < n; i++){ var d = Math.abs(i + .5 - n / 2) / (n / 2), k = run < 1 ? Math.max(0, 1 - Math.abs(d - run * 1.25) * 5) : 0, a = .38 + .10 * Math.sin(t * 2.2 - d * 5) + k * .6; c.fillStyle = "rgba(" + q + "," + Math.min(1, a).toFixed(2) + ")"; c.fillRect(Math.round(i * u), hd - 3, Math.ceil(u) - 1, 2); c.fillRect(Math.round(i * u), hz - 2, Math.ceil(u) - 1, 2); if (k > .1){ c.fillStyle = "rgba(255,255,255," + (k * .8).toFixed(2) + ")"; c.fillRect(Math.round(i * u), hd - 3, Math.ceil(u) - 1, 2); c.fillRect(Math.round(i * u), hz - 2, Math.ceil(u) - 1, 2); } } c.restore();
}
function sign(c, words, col, t, sold){
  var k = words + col, s = signs[k]; if (!s){ s = signs[k] = cv(W, 40); g.letterSpacing = "2px"; g.font = "italic 800 25px " + (getComputedStyle(document.documentElement).getPropertyValue("--head") || "sans-serif"); g.textAlign = "center"; g.textBaseline = "middle"; g.fillStyle = "#fff"; s.tw = g.measureText(words).width; g.fillText(words, W / 2, 20); var im = g.getImageData(0, 0, W, 40), D = im.data, on = [], i, q = pxRGB(col); for (i = 3; i < D.length; i += 4) on.push(D[i] > 105);
    for (var y = 0; y < 40; y++) for (var x = 0; x < W; x++){ i = y * W + x; var j = i * 4, hit = 0; if (on[i]){ var top = !on[i - W]; D[j] = top ? 255 : 255 - (255 - q[0]) * .28; D[j+1] = top ? 255 : 255 - (255 - q[1]) * .28; D[j+2] = top ? 255 : 255 - (255 - q[2]) * .28; D[j+3] = 255; continue; } for (var r = 1; r < 6 && !hit; r++) if (on[i - r] || on[i + r] || on[i - W * r] || on[i + W * r]) hit = 6 - r; D[j] = q[0]; D[j+1] = q[1]; D[j+2] = q[2]; D[j+3] = hit === 5 ? 0 : hit * 17; } g.putImageData(im, 0, 0); if (!document.fonts.check('800 25px "Barlow Race"')) delete signs[k]; }
  c.globalAlpha = t < .5 && Math.floor(t * 22) % 3 === 0 ? .25 : 1; c.drawImage(s, sold ? 0 : 20, hd - 35); c.globalAlpha = 1; return W / 2 - s.tw / 2 - 4;
}
function traffic(c, t, dt, night){
  if (!cars.length) [["hatch", "#e2b93b", 1], ["sedan", "#dfe3e8", -1], ["taxi", "#eab308", 1], ["bus", "#b3392f", -1], ["muscle", "#7c1d1d", 1], ["van", "#5f86a8", -1]].forEach(function(q, i){ cars.push({ s:q[0], col:q[1], d:q[2], x:pxHash(i * 3 + 1) * 700 - 100, v:26 + pxHash(i) * 24 }); });
  cars.forEach(function(q){ var b = BODIES.find(function(z){ return z.style === q.s; }), L = Math.round(b.len * 13); q.x += q.d * q.v * dt; if (q.x > W + 160) q.x = -130; if (q.x < -160) q.x = W + 130; if (q.x < -L - 10 || q.x > W + L + 10) return;
    c.save(); c.translate(Math.round(q.x), 0); c.scale(q.d, 1); pxCar(c, -L / 2, hz - (q.d > 0 ? 11 : 17), L, q.s, q.col, { wheelRot:q.x / 8 * q.d, time:t, lights:night, night:night, lenM:b.len }); c.restore(); });
}
function back(c, t, dt, night){
  c.drawImage(out, 0, 0); if (!night) for (var i = 0; i < 4; i++){ var x = (pxHash(i + 2) * (W + 120) + t * (2 + i)) % (W + 120) - 80, y = hd + 10 + i * 9; c.fillStyle = "rgba(255,255,255,.75)"; [[0, 3, 46, 4], [8, 0, 26, 4], [14, -3, 13, 4]].forEach(function(q){ c.fillRect(Math.round(x + q[0]), y + q[1], q[2], q[3]); }); }
  traffic(c, t, dt, night); c.drawImage(room, 0, 0);
  [26, W - 26].forEach(function(x, i){ pxDrawWheel(c, x, hz - 23, 14, t * (i ? -1.1 : 1.1), i ? "mesh" : "star", i ? "#d4a017" : "#c7d0dc", "#b3231b", 0, 0, 1, 0, 1); });
}
/* the round stage. turn = how far it has gone round, col = colour of the lamps in its edge */
function table(c, turn, rx, col, t, night){
  var cx = W / 2, ry = rx * .155, i, q = pxRGB(col).slice(0, 3).join();
  oval(c, cx, gy + 9, rx + 14, ry + 7, "rgba(4,6,10,.35)"); if (night) oval(c, cx, gy + 5, rx + 26, ry + 11, "rgba(" + q + ",.10)");
  oval(c, cx, gy + 7, rx, ry, "#14171e"); oval(c, cx, gy + 4, rx, ry, "#262b36"); oval(c, cx, gy, rx, ry, "#e2e8f0"); oval(c, cx, gy, rx - 2, ry - 1, night ? "#2a2f3b" : "#535b6a"); oval(c, cx, gy, rx * .84, ry * .84, night ? "#343a48" : "#646d7e"); oval(c, cx, gy, rx * .82, ry * .82, night ? "#2f3542" : "#5a6272");
  for (i = 0; i < 24; i++){ var a = i * Math.PI / 12 - turn, x = Math.cos(a), y = Math.sin(a); c.fillStyle = i % 6 ? night ? "#4b5467" : "#87909f" : "#ffd21f"; for (var r = .88; r < .97; r += .012) c.fillRect(Math.round(cx + x * rx * r), Math.round(gy + y * ry * r), i % 6 ? 1 : 2, 1); }
  for (i = 0; i < 60; i++){ a = i * Math.PI / 30 - turn; y = Math.sin(a); if (y < .05) continue; var on = (i + Math.floor(t * 9)) % 5 < 2; c.fillStyle = on ? col : "#3a4150"; c.fillRect(Math.round(cx + Math.cos(a) * rx) - 1, Math.round(gy + y * ry + 3), 4, 3); if (on){ c.fillStyle = "rgba(" + q + ",.22)"; c.fillRect(Math.round(cx + Math.cos(a) * rx) - 3, Math.round(gy + y * ry + 7), 7, 3); } }
}
/* lamps above, shining down on the stage */
function beams(c, t, night){ if (!night) return; c.save(); c.globalCompositeOperation = "lighter"; [-1, 1].forEach(function(d){ var top = W / 2 + d * W * .33, end = W / 2 + d * 20 + Math.sin(t * .6 + d) * 26; for (var y = hd; y < gy; y += 2){ var f = (y - hd) / (gy - hd), w = 10 + f * 120; c.fillStyle = "rgba(255,244,214," + (.085 * (1 - f * .6)).toFixed(3) + ")"; c.fillRect(Math.round(top + (end - top) * f - w / 2), y, Math.round(w), 2); } }); c.restore(); }
return { set:set, back:back, wall:wall, strips:strips, get hz(){ return hz; }, table:table, sign:sign, beams:beams, oval:oval, get gy(){ return gy; }, get hd(){ return hd; } };
})();

/* =====================================================================
   THE LOGOS as things in the room: a metal badge that can turn like a
   coin, and the picture that runs over the big LED wall.
   ===================================================================== */
var EMBLEM = (function(){
"use strict";
var arts = {}, made = {};
Object.keys(BRANDS).forEach(function(id){ var im = arts[id] = new Image(); im.src = "data:image/svg+xml," + encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" width="192" height="192" viewBox="0 0 24 24">' + BRAND_ART[id] + "</svg>"); });
function ready(id){ return arts[id] && arts[id].complete && arts[id].naturalWidth; }
function badge(id, px){
  var k = id + px; if (made[k]) return made[k]; if (!ready(id)) return null;
  var cv = document.createElement("canvas"), c = cv.getContext("2d"), r = px / 2, g; cv.width = cv.height = px; c.translate(r, r); var ball = function(q, f){ c.fillStyle = f; c.beginPath(); c.arc(0, 0, r * q, 0, 7); c.fill(); };
  g = c.createConicGradient(-2.2, 0, 0); [["#f7f9fb",0],["#8d97a3",.12],["#e6ebf0",.25],["#5a636e",.42],["#c6ced6",.55],["#737d88",.68],["#fbfdff",.82],["#98a2ad",.92],["#f7f9fb",1]].forEach(function(q){ g.addColorStop(q[1], q[0]); });
  ball(1, "#0b0d11"); ball(.96, g); ball(.84, "#0b0d11"); g = c.createRadialGradient(-r * .2, -r * .35, r * .05, 0, 0, r * .84); g.addColorStop(0, "#4a5260"); g.addColorStop(.6, "#232833"); g.addColorStop(1, "#12151b"); ball(.80, g);
  c.strokeStyle = BRANDS[id].col; c.lineWidth = Math.max(1, r * .045); c.beginPath(); c.arc(0, 0, r * .77, 0, 7); c.stroke(); var z = r * 1.08; c.drawImage(arts[id], -z / 2, -z / 2, z, z);
  c.beginPath(); c.arc(0, 0, r * .8, 0, 7); c.clip(); g = c.createLinearGradient(0, -r * .8, 0, 0); g.addColorStop(0, "rgba(255,255,255,.28)"); g.addColorStop(1, "rgba(255,255,255,0)"); c.fillStyle = g; c.fillRect(-r, -r, px, r); return made[k] = cv;
}
/* a = how far the coin has turned, D = its size */
function coin(c, id, x, y, D, a){
  var b = badge(id, D < 48 ? 40 : 96); if (!b) return; var w = Math.max(2, Math.abs(Math.cos(a)) * D), e = Math.round(Math.abs(Math.sin(a)) * D * .11), d = Math.sin(a) * Math.cos(a) < 0 ? -1 : 1, i;
  c.save(); c.imageSmoothingEnabled = true; for (i = e; i > 0; i--){ c.fillStyle = i === e ? "#3b434e" : i % 2 ? "#a9b3be" : "#7b8590"; c.beginPath(); c.ellipse(x + d * i, y, w / 2, D / 2, 0, 0, 7); c.fill(); }
  c.drawImage(b, x - w / 2, y - D / 2, w, D); var gl = Math.sin(a * 2 + .6); if (gl > .9){ c.globalAlpha = (gl - .9) * 2.5; c.fillStyle = "#fff"; c.beginPath(); c.ellipse(x, y, w / 2, D / 2, 0, 0, 7); c.fill(); } c.restore();
}
/* one stretch of the LED wall: the logo, then the name, in small lamps */
function strip(id, h){
  var k = id + "/" + h; if (made[k]) return made[k]; if (!ready(id)) return null; var col = pxRGB(BRANDS[id].col), D = Math.round(h * .74), cv = document.createElement("canvas"), c = cv.getContext("2d"), font = "italic 800 " + Math.round(h * .62) + "px " + (getComputedStyle(document.documentElement).getPropertyValue("--head") || "sans-serif"), words = BRANDS[id].name.toUpperCase(), x, y;
  c.font = font; c.letterSpacing = "2px"; var tw = Math.ceil(c.measureText(words).width), w = tw + D + 52; cv.width = w; cv.height = h; var mix = function(f, a){ return "rgba(" + [col[0] * f, col[1] * f, col[2] * f].map(Math.round).join() + "," + a + ")"; };
  c.fillStyle = "#0a0c12"; c.fillRect(0, 0, w, h); var g = c.createLinearGradient(0, 0, 0, h); g.addColorStop(0, mix(.24, 1)); g.addColorStop(1, mix(.78, 1)); c.fillStyle = g; c.fillRect(0, 0, w, h);
  c.drawImage(arts[id], 14, (h - D) / 2, D, D); c.font = font; c.letterSpacing = "2px"; c.textBaseline = "middle"; c.fillStyle = "rgba(255,255,255,.90)"; c.fillText(words, D + 30, h / 2 + 2);
  c.fillStyle = "rgba(4,6,10,.28)"; for (y = 2; y < h; y += 3) c.fillRect(0, y, w, 1); for (x = 2; x < w; x += 3) c.fillRect(x, 0, 1, h); if (document.fonts.check('800 25px "Barlow Race"')) made[k] = cv; return cv;
}
return { ready:ready, badge:badge, coin:coin, strip:strip };
})();

window.DEALER = (function(){
"use strict";
var $ = function(id){ return document.getElementById(id); }, U = window.__ui, mk = function(cls, html, fn){ var b = document.createElement("button"); b.className = cls; b.innerHTML = html; b.addEventListener("click", fn); return b; };
var sel = 0, kind = "all", brand = "", paint = "", trade = false, night = false, lights = false, list = [], thumbs = [], seen = null;
/* what moves: pos = turntable step (a fraction), hold = seconds before it starts to turn */
var set = null, pos = 0, dir = 1, hold = 0, wheel = 0, drag = null, signAt = 0, signOf = "", party = null, puffs = [], raf = 0, last = 0, slow = 0, frames = 0;
/* how one car makes way for the next. mv = the move that is running, gone = the cars on their way out,
   X = how far the row of cars is pushed sideways, beside = the cars left and right of this one */
var mv = null, gone = [], X = 0, GAP = .80, beside = {}, swap = null, fade = null, turned = 0, tabR = 0, scr = null, nums = [];
/* the brand on show: mark = when it changed, was = the brand before; tint = the colour of the lamps; say = a sound that waits until the browsing stops */
var mark = -9, markWas = "", tint = [255, 210, 31], lit = 0, run = 1, glint = 9, say = 0, saidAt = -9e9, headSpin = 1, headAt = 0, sparks = [];
function snd(name, o){ return !!(window.uiSnd && uiSnd(name, o)); }
function announce(){ clearTimeout(say); say = setTimeout(function(){ if (isOpen() && performance.now() - saidAt > 1800){ saidAt = performance.now(); snd("brand", { ms:700 }); } }, 420); }
var calm = window.matchMedia ? matchMedia("(prefers-reduced-motion:reduce)") : { matches:false };
function out(p, k){ return 1 - Math.pow(1 - clamp(p, 0, 1), k); }
var KINDS = [["all","All"],["cash","I can buy"],["owned","Mine"],["Starter","Starter"],["Family","Family"],["Work","Work"],["Sport","Sport"],["Special","Special"],["Exotic","Exotic"]];
var isOpen = function(){ return $("uiDealer").classList.contains("open"); }, B = function(){ return BODIES[sel]; };
var engine = function(b){ return ENGINES.find(function(e){ return e.id === b.sig; }) || eng(); };
var tradeOf = function(){ var m = CARLOT.mine(); return m !== sel ? CARLOT.worth(m) : 0; };
function look(i){ if (i === undefined) i = sel; if (bodyOwned(i)) return i === S.bodyIdx ? S.look : LOOKS.lookOf(i); return Object.assign(LOOKS.stock(i), paint && i === sel ? { paint:paint } : {}); }

/* ---------- the list ---------- */
function match(i){ var b = BODIES[i]; return (!brand || b.brand === brand) && (kind === "all" || (kind === "owned" ? bodyOwned(i) : kind === "cash" ? !bodyOwned(i) && b.price <= S.money : b.tier === kind)); }
function filters(){
  if (!$("dKinds").firstChild){
    KINDS.forEach(function(k){ var b = mk("d-b", k[1], function(){ kind = k[0]; filters(); strip(true); }); b.dataset.kind = k[0]; $("dKinds").appendChild(b); });
    Object.keys(BRANDS).forEach(function(id){ var b = mk("d-b", brandLogo(id, 28), function(){ brand = brand === id ? "" : id; filters(); strip(true); }); b.dataset.brand = id; b.setAttribute("aria-label", BRANDS[id].name); $("dBrands").appendChild(b); });
  }
  [].forEach.call($("dKinds").children, function(b){ b.setAttribute("aria-pressed", String(kind === b.dataset.kind)); }); [].forEach.call($("dBrands").children, function(b){ b.setAttribute("aria-pressed", String(brand === b.dataset.brand)); });
}
function state(i){ return i === S.bodyIdx && bodyOwned(i) ? "Driving now" : bodyOwned(i) ? "Yours" : fmtMoney(BODIES[i].price); }
function strip(jump){
  list = BODIES.map(function(_, i){ return i; }).filter(match).sort(function(a, b){ return BODIES[a].price - BODIES[b].price || a - b; });
  var el = $("dStrip"), at = el.scrollLeft; el.innerHTML = ""; thumbs = []; if (seen) seen.disconnect(); seen = new IntersectionObserver(function(es){ es.forEach(function(e){ if (e.isIntersecting && !e.target.done && thumbs.indexOf(e.target) < 0) thumbs.push(e.target); }); }, { root:el, rootMargin:"0px 260px" });
  list.forEach(function(i){ var b = mk("d-car", '<canvas width="110" height="46"></canvas><b></b><span></span>' + brandLogo(BODIES[i].brand, 20), function(){ pick(i); }); b.dataset.car = i; b.setAttribute("role", "option"); b.children[1].textContent = BODIES[i].name; b.children[2].textContent = state(i); b.setAttribute("aria-selected", String(i === sel)); el.appendChild(b); seen.observe(b); });
  if (!list.length){ el.innerHTML = '<p id="dNone">' + (kind === "cash" ? "Nothing here fits your cash yet. Drive and win races to earn more." : "No cars like that here.") + "</p>"; return; }
  var m = document.createElement("i"); m.id = "dMark"; m.style.transition = "none"; el.appendChild(m);
  if (jump && list.indexOf(sel) < 0) pick(list[0]); else { el.scrollLeft = at; show(!jump); sides(); } if (jump) enter([].filter.call(el.querySelectorAll(".d-car"), function(b){ return b.offsetLeft + 112 > el.scrollLeft; }).slice(0, 8), 1); m.offsetWidth; m.style.transition = "";
}
function show(still){
  var el = $("dStrip"), on = el.querySelector('[data-car="' + sel + '"]'), m = $("dMark"); if (m) m.style.display = on ? "" : "none"; if (!on) return; if (m) m.style.transform = "translateX(" + on.offsetLeft + "px)";
  var to = clamp(on.offsetLeft - (el.clientWidth - on.offsetWidth) / 2, 0, el.scrollWidth - el.clientWidth); if (still || calm.matches){ scr = null; el.scrollLeft = to; } else scr = { a:el.scrollLeft, b:to, t:0 };
}
$("dStrip").addEventListener("pointerdown", function(){ scr = null; }); $("dStrip").addEventListener("wheel", function(){ scr = null; }, { passive:true });
/* things come in one after another */
function enter(els, d){
  if (calm.matches) return; [].forEach.call(els, function(e, i){ if (!e.animate) return; if (e._in) e._in.cancel();
    e._in = e.animate([{ opacity:0, transform:"translateX(" + 26 * d + "px)" }, { opacity:1, transform:"none" }], { duration:380, delay:Math.min(i, 8) * 25, easing:"cubic-bezier(.22,1,.36,1)", fill:"backwards" }); });
}
/* a number that runs to its new value */
function count(e, a, b, f){ nums = nums.filter(function(q){ return q.e !== e; }); if (calm.matches || a === b || !raf){ e.textContent = f(b); return; } nums.push({ e:e, a:a, b:b, f:f, t:0 }); }
function thumb(b, rot, bob){
  var c = b.firstChild.getContext("2d"), i = +b.dataset.car, L = i === sel ? look() : bodyOwned(i) ? LOOKS.lookOf(i) : LOOKS.stock(i), o = LOOKS.opts(L, i), f = pxSolidFit(BODIES[i].style, o, 102, 36); c.clearRect(0, 0, 110, 46);
  pxCar(c, Math.round(55 + f.off), 41, Math.round(f.L), BODIES[i].style, L.paint, Object.assign(o, { wheelRot:rot || .6, time:1, lenM:BODIES[i].len, bounce:bob || 0 })); b.done = true;
}

/* ---------- choosing a car ---------- */
function pick(i, still, d){
  if (i === sel && set && !still) return; var from = set, a = list.indexOf(sel), z = list.indexOf(i), glide = !still && set && !calm.matches; if (!d) d = z < a ? -1 : 1; var far = a < 0 || z < 0 || Math.abs(z - a) > 1 && Math.abs(z - a) < list.length - 1 ? 2 : 1, q = { set:from, p:pos, slot:0 };
  sel = i; paint = ""; trade = false; swap = null; shutAsk();
  if (BODIES[i].brand !== signOf){ signAt = mark = performance.now() / 1000; markWas = signOf; headSpin = 0; if (!still) announce(); } signOf = BODIES[i].brand; run = 0; glint = still ? .4 : -.3; party = null; $("dBig").className = ""; S.hearRevAt = 0; build(); mv = null;
  if (!glide){ gone = []; X = 0; }
  else { gone.push(q); gone.forEach(function(g){ g.slot -= d * far; }); gone = gone.filter(function(g){ return Math.abs(g.slot) < 4; }); X = clamp(X + d * far, -2.4, 2.4); mv = { t:0, a:X }; }
  pos = 0; dir = 1; hold = still ? .6 : 1;
  document.querySelectorAll(".d-car").forEach(function(b){ var was = b.getAttribute("aria-selected") === "true", on = +b.dataset.car === sel; b.setAttribute("aria-selected", String(on)); if (was && !on) b.done = false, thumbs.push(b); }); show(still); sides(); info(!still); if (still) return;
  enter([$("dLogo"), $("dHead").children[1], $("dPrice"), $("dTrait"), $("dFacts"), $("dVers")].filter(function(e){ return e.style.display !== "none"; }), d);
}
function size(i){ if (i === undefined) i = sel; var b = BODIES[i], o = LOOKS.opts(look(i), i), w = $("dCanvas").width, room = SHOWROOM.gy - SHOWROOM.hd + 6; var q = pxSolidBox(b.style, o); return Math.max(60, Math.floor(Math.min(w * .74, room / (q.h * 1.06)) / 2) * 2); }
function build(){ if (!isOpen() || !SHOWROOM.gy) return; var s = TURNTABLE.get(sel, look(), size()); if (s !== set) set = s; }
/* the cars left and right get their first picture ready, so the next one is there at once */
function sides(){ beside = {}; var n = list.length, at = list.indexOf(sel); if (!isOpen() || !set || n < 2 || at < 0) return; [1, -1].forEach(function(d){ var i = list[(at + d + n) % n]; beside[d] = TURNTABLE.get(i, look(i), size(i)); }); }
var bars = {}, shown = { price:0, cash:0 };
function bar(label, unit, val, was, top, low, txt){                         /* low = a smaller number is better */
  var f = function(v){ return clamp(low ? 1.06 - v / top : v / top, .04, 1) * 100; }, d = val - was, same = Math.abs(d) < (top > 50 ? .5 : .005) || sel === CARLOT.mine();
  var was0 = bars[label] || 0; bars[label] = f(val);
  return '<div class="d-st"><span>' + label + '</span><i><u style="width:' + was0 + '%" data-w="' + f(val) + '"></u><s style="left:' + f(was) + '%"></s></i><em>' + txt(val) + unit + (same ? "" : ' <small class="' + ((d > 0) !== !!low ? "up" : "dn") + '">' + (d > 0 ? "+" : "−") + txt(Math.abs(d)) + "</small>") + "</em></div>";
}
function info(run){
  var b = B(), mine = CARLOT.mine(), m = BODIES[mine], e = engine(b), own = bodyOwned(sel), n0 = function(v){ return Math.round(v).toLocaleString(); }, n100 = function(v){ return String(Math.round(v * 100)); }, k = BRANDS[b.brand];
  count($("dCash"), shown.cash, S.money, fmtMoney); shown.cash = S.money; $("dHead").style.setProperty("--bc", k ? k.col : "#ffd21f"); $("dMarkBig").innerHTML = brandLogo(b.brand, 120); $("dName").textContent = b.name; $("dBrand").textContent = k ? b.year + " " + k.name + ", " + k.from + (b.kind ? " · " + b.kind : "") : b.year + " · " + b.tier;
  if (own || !run) count($("dPrice"), 0, 0, function(){ return own ? state(sel) : fmtMoney(b.price); }); else count($("dPrice"), shown.price, b.price, fmtMoney); shown.price = own ? 0 : b.price; $("dTrait").textContent = b.trait + ". " + (k ? k.line : "");
  $("dEng").replaceChildren(ENGINE_INFO.button(e.id)); $("dFacts").textContent = [b.drive.toUpperCase(), b.sig === "ev" ? "One speed" : window.__box ? (__box.stock(sel) === "auto" ? "Automatic" : "Manual") : "", carHasAids(sel) ? "" : "No ABS or traction control"].filter(Boolean).join(" · ");
  var fam = BODIES.map(function(_, i){ return i; }).filter(function(i){ return (BODIES[i].like || BODIES[i].style) === (b.like || b.style); }), v = $("dVers"); v.innerHTML = ""; v.style.display = fam.length > 1 ? "" : "none"; fam.forEach(function(i){ var q = mk("d-b", BODIES[i].kind || "Original", function(){ if (list.indexOf(i) < 0){ kind = "all"; brand = ""; filters(); strip(); } pick(i); }); q.dataset.ver = i; q.setAttribute("aria-pressed", String(i === sel)); v.appendChild(q); });
  $("dPaintBox").style.display = own ? "none" : ""; var P = $("dPaint"), now = look().paint; P.innerHTML = ""; if (!own) (LOOKS.COLOURS.indexOf(LOOKS.stock(sel).paint) < 0 ? [LOOKS.stock(sel).paint] : []).concat(LOOKS.COLOURS).forEach(function(h){ var q = mk("", "", function(){ var old = set; paint = h; build(); if (old && old !== set && !mv && !calm.matches) { swap = { set:old, t:0, col:pxRGB(h).slice(0, 3).join() }; snd("spray", { ms:420 }); } P.querySelectorAll("button").forEach(function(z){ z.setAttribute("aria-pressed", String(z === q)); }); }); q.style.background = h; q.setAttribute("aria-label", "Colour " + h); q.setAttribute("aria-pressed", String(h === now)); P.appendChild(q); });
  $("dVs").textContent = sel === mine ? "The car you drive" : "White line: your " + m.name; var pw = function(q){ return peakStats(engine(q)).pp; };
  $("dStats").innerHTML = bar("Power", " hp", pw(b), pw(m), 1100, 0, n0) + bar("Weight", " kg", b.massKg, m.massKg, 3600, 1, n0) + bar("Grip", "", b.grip, m.grip, 1.4, 0, n100) + bar("Brakes", "", b.brake, m.brake, 1.55, 0, n100) + bar("Steering", " s", b.lane, m.lane, 1.7, 1, function(v){ return v.toFixed(2); });
  requestAnimationFrame(function(){ requestAnimationFrame(function(){ $("dStats").querySelectorAll("u").forEach(function(u){ u.style.width = u.dataset.w + "%"; }); }); });
  var s = $("dSell"); s.style.display = own && b.price > 0 ? "" : "none"; s.disabled = !CARLOT.canSell(sel); s.textContent = s.disabled ? "You can't sell your only car" : "Sell it for " + fmtMoney(CARLOT.worth(sel)); $("dTest").style.display = own ? "none" : ""; pay();
}
function pay(){
  var b = B(), y = $("dBuy"), own = bodyOwned(sel), short = b.price - S.money; y.classList.toggle("no", !own && short > tradeOf());
  y.innerHTML = own ? (sel === S.bodyIdx ? "Drive it" : "Get in and drive") : short <= 0 ? "Buy it" : short <= tradeOf() ? "Buy with trade-in" : "Need " + fmtMoney(short) + " more"; if (!own && short <= 0) y.insertAdjacentHTML("beforeend", "<small>" + fmtMoney(b.price) + "</small>");
}

/* ---------- buying and selling: always one clear question first ---------- */
function shutAsk(){ $("dAsk").className = ""; }
function ask(title, rows, yes, fn, extra){
  var a = $("dAsk"); a.innerHTML = '<h3 id="dAskT"></h3>'; a.firstChild.textContent = title; rows.forEach(function(r){ var l = document.createElement("div"); l.className = "d-line"; l.innerHTML = "<span></span><b></b>"; l.firstChild.textContent = r[0]; l.lastChild.textContent = r[1]; a.appendChild(l); }); if (extra) a.appendChild(extra);
  var two = document.createElement("div"); two.className = "d-two"; var no = mk("d-b", "Not now", shutAsk), ok = mk("d-b", yes || "", fn); no.id = "dAskNo"; ok.id = "dAskYes"; ok.disabled = !yes; two.appendChild(no); two.appendChild(ok); a.appendChild(two); a.className = "on";
}
function askBuy(){
  var b = B(), mine = CARLOT.mine(), t = tradeOf(), rows = [[b.name, fmtMoney(b.price)]], x = null; if (S.money < b.price) trade = true;
  if (trade) rows.push(["Your " + BODIES[mine].name, "−" + fmtMoney(t)]); rows.push(["Cash after", fmtMoney(S.money + (trade ? t : 0) - b.price)]);
  if (t){ x = mk("d-b", "Trade in my " + BODIES[mine].name + "<small>" + (trade ? "Yes, it goes to the dealer" : "No, I keep it") + "</small>", function(){ trade = !trade; askBuy(); }); x.id = "dTrade"; x.setAttribute("aria-pressed", String(trade)); x.disabled = S.money < b.price; }
  ask(S.money < b.price ? "Buy it and trade in your car?" : "Buy this car?", rows, trade ? "Trade and buy" : "Buy", buy, x);
}
function buy(){
  var l = look(), m = trade ? CARLOT.mine() : -1; if (!CARLOT.buy(sel, l, m)) return; shutAsk(); if (!snd("sold", { ms:2500 }) && window.sfx) sfx("buy"); var t = performance.now() / 1000; trade = false; paint = "";
  party = { t:t, bits:[] }; for (var i = 0; i < 90; i++) party.bits.push([pxHash(i), pxHash(i + 200), pxHash(i + 400)]); signAt = t; hold = 2.5; pos = 0; $("dBig").innerHTML = brandLogo(B().brand, 52) + "It's yours!<small></small>"; $("dBig").lastChild.textContent = B().name; $("dBig").className = "on"; setTimeout(function(){ if (party && party.t === t) $("dBig").className = ""; }, 3200); strip(); info(); build();
}
function askSell(){ var v = CARLOT.worth(sel); ask("Sell your " + B().name + "?", [["You get", fmtMoney(v)], ["Cash after", fmtMoney(S.money + v)]], "Sell", function(){ if (!CARLOT.sell(sel)) return; shutAsk(); if (window.sfx) sfx("buy"); strip(true); build(); info(); }); }
function go(i){ equipBody(i, true); close(); U.start(true); }
function test(){ var i = sel, l = look(); if (!CARLOT.test(i, l, function(){ if (document.body.classList.contains("ui-home")) return; U.home(); open(i); $("dHint").textContent = "Like it? It can be yours."; $("dHint").style.opacity = 1; })) return; close(true); U.start(true); S.testDriveUntil = performance.now() + 30000; }
$("dBuy").addEventListener("click", function(){ if (bodyOwned(sel)) go(sel); else if (S.money + tradeOf() >= B().price) askBuy(); else ask("Not enough cash yet", [[B().name, fmtMoney(B().price)], ["You have", fmtMoney(S.money)], ["With your car traded in", fmtMoney(S.money + tradeOf())]], "", null); });
$("dSell").addEventListener("click", askSell); $("dTest").addEventListener("click", test); $("dHear").addEventListener("click", function(){ CARLOT.hear(sel); });
$("dClose").addEventListener("click", function(){ close(); });
function step(d){ if (list.length) pick(list[(Math.max(0, list.indexOf(sel)) + d + list.length) % list.length], false, d); }
$("dPrev").addEventListener("click", function(){ step(-1); }); $("dNext").addEventListener("click", function(){ step(1); });
$("dLights").addEventListener("click", function(){ lights = !lights; this.setAttribute("aria-pressed", String(lights)); }); $("dNight").addEventListener("click", function(){ var c = $("dCanvas"); if (!calm.matches && c.width){ snd("neon"); fade = { cv:document.createElement("canvas"), t:0 }; fade.cv.width = c.width; fade.cv.height = c.height; fade.cv.getContext("2d").drawImage(c, 0, 0); } night = !night; this.setAttribute("aria-pressed", String(night)); });
/* a finger turns the car by hand; let go and it carries on that way. A finger on the car
   pulls the row of cars along, and a finger on the turntable below it turns the car. */
var st = $("dStage"), hintAt = 0, hint = function(){ clearTimeout(hintAt); hintAt = setTimeout(function(){ $("dHint").style.opacity = 0; }, 4500); $("dHint").textContent = "Swipe for the next car. Drag the turntable to turn it."; $("dHint").style.opacity = 1; };
function spot(e){ var r = st.getBoundingClientRect(); return document.body.classList.contains("rot") ? [e.clientY - r.top, r.right - e.clientX] : [e.clientX - r.left, e.clientY - r.top]; }
st.addEventListener("pointerdown", function(e){ if (e.target.closest("button")) return; var q = spot(e), low = q[1] > (SHOWROOM.gy - 12) * st.clientWidth / $("dCanvas").width; drag = { id:e.pointerId, x:q[0], p:pos, X:X, row:!low, v:0, t:performance.now(), l:q[0] }; if (drag.row){ mv = null; if (list.length < 2) drag.X = 0; } try{ st.setPointerCapture(e.pointerId); }catch(x){} });
st.addEventListener("pointermove", function(e){
  if (!drag || e.pointerId !== drag.id) return; var x = spot(e)[0], d = x - drag.x, was = pos, t = performance.now(); if (Math.abs(d) > 8) $("dHint").style.opacity = 0;
  if (drag.row){ if (t > drag.t){ drag.v += ((x - drag.l) / (t - drag.t) - drag.v) * .5; drag.t = t; drag.l = x; } X = clamp(drag.X + d / st.clientWidth / GAP, -1.05, 1.05) * (list.length < 2 ? .2 : 1); return; }
  pos = drag.p + d / st.clientWidth * TURNTABLE.N * .75; if (pos !== was) dir = pos > was ? 1 : -1; });
["pointerup","pointercancel"].forEach(function(n){ st.addEventListener(n, function(e){
  if (!drag || e.pointerId !== drag.id) return; var g = drag; drag = null; hold = .5; if (!g.row) return; var v = performance.now() - g.t > 90 ? 0 : g.v, d = list.length < 2 || n === "pointercancel" ? 0 : Math.abs(v) > .35 ? -Math.sign(v) : Math.abs(X) > .3 ? -Math.sign(X) : 0;
  if (d){ step(d); if (window.uiSnd) uiSnd("flip", { dir:d, ms:380, motion:"glide" }); } else if (X) mv = { t:0, a:X };
}); });

/* ---------- one frame ---------- */
var carCv = document.createElement("canvas");
function smoke(c, behind){ puffs.forEach(function(p){ if (p.b === behind) pxDisc(c, Math.round(p.x), Math.round(p.y), 2 + Math.round(p.t * 7), "rgba(" + (p.c || "190,196,206") + "," + (.26 * (1 - p.t / 1.1)).toFixed(2) + ")"); }); }
function frame(now){
  raf = isOpen() ? requestAnimationFrame(frame) : 0; if (!raf) return; var t = (now || performance.now()) / 1000, dt = clamp(t - last, 0, .05), N = TURNTABLE.N; last = t;
  var cv = $("dCanvas"), cw = cv.clientWidth, ch = cv.clientHeight; if (!cw) return; var px = Math.max(1, cw / 440), w = Math.round(cw / px), h = Math.round(ch / px), c = cv.getContext("2d"); if (cv.width !== w || cv.height !== h){ cv.width = carCv.width = w; cv.height = carCv.height = h; set = null; } SHOWROOM.set(w, h, night); if (!set){ build(); sides(); }
  c.imageSmoothingEnabled = false; var b = B(), gy = SHOWROOM.gy, k = BRANDS[b.brand] || { name:"Loud Pedal", col:"#ffd21f" }, hear = S.hearRevAt && S.hearBodyIdx === sel ? (performance.now() - S.hearRevAt) / 1000 : 0;
  /* the move from one car to the next */
  var pull = drag && drag.row, m2 = w / (set.L / b.len) / .33, X1 = X, free = false, wasPos = pos, home = function(q, f){ var d = q.p; d -= N * Math.round(d / N); var np = q.p - d * Math.min(1, dt * f), n = ((Math.round(np) % N) + N) % N; if (q.set.pic[n]) q.p = np; };
  if (mv){ mv.t += dt; X = mv.a * (1 - out(mv.t / .38, 5)); if (mv.t >= .38){ X = 0; mv = null; gone = []; } }
  wheel += (X - X1) * GAP * m2; gone.forEach(function(q){ home(q, 10); });
  if (pull){ var cur = { set:set, p:pos }; home(cur, 8); pos = cur.p; }
  free = !mv && !X && !pull;
  /* wait, then turn; a step whose picture isn't painted yet makes the table wait */
  if (!free) ;
  else if (!drag){ if (hold > 0) hold -= dt; else { var nx = pos + dir * dt * N / 10, n = ((Math.round(nx) % N) + N) % N; if (set.pic[n]) pos = nx; } }
  turned += pos - wasPos; if (drag && !pull) turned = pos; var want = ((Math.round(pos) % N) + N) % N; if (drag && !set.pic[want]) TURNTABLE.now(set, want);
  slow += ((dt > .024 ? 1 : 0) - slow) * .1; var ms = mv || pull ? 3 : slow > .5 ? 5 : 8, near = [beside[1], beside[-1]].find(function(q){ return q && !q.pic[0]; }); if (near && set.pic[want]) TURNTABLE.work(near, 0, 1, ms, 1); else TURNTABLE.work(set, want, dir, ms);
  if (thumbs.length && !mv){ var q = thumbs.shift(); if (q.isConnected) thumb(q); }
  var sold = party && t - party.t < 6, aim = pxRGB(sold && Math.floor(t * 5) % 2 ? "#ffd21f" : k.col); tint = tint.map(function(v, i){ return v + (aim[i] - v) * Math.min(1, dt * 9); }); var col = "#" + tint.map(function(v){ return (256 + Math.round(clamp(v, 0, 255))).toString(16).slice(1); }).join(""); run = Math.min(1, run + dt * 1.7); if (sold && run >= 1) run = 0; if (!mv && !pull) glint += dt; lit += dt;
  SHOWROOM.back(c, t, dt, night); SHOWROOM.wall(c, b.brand, markWas, calm.matches ? 1 : out((t - mark) / .45, 4), t, night, col); SHOWROOM.strips(c, col, calm.matches ? 1 : run, t, night);
  var sx = SHOWROOM.sign(c, sold ? "SOLD!" : k.name.toUpperCase(), sold ? "#ff3b30" : k.col, t - signAt, sold), ma = t - mark, sy = SHOWROOM.hd - 16;
  /* the badge: comes spinning at us in front of the wall, lands with sparks, then flies up to its place beside the name */
  if (BRANDS[b.brand]){ var gx = w / 2, gyy = (SHOWROOM.hd + SHOWROOM.hz) / 2 - 8, big = Math.max(8, Math.min(96, SHOWROOM.hz - SHOWROOM.hd)), f1 = out(ma / .45, 3), f2 = calm.matches ? 1 : 1 - Math.pow(1 - clamp((ma - .62) / .36, 0, 1), 3);
    if (ma >= .45 && ma - dt < .45 && !calm.matches) for (var si = 0; si < 22; si++) sparks.push({ x:gx, y:gyy, vx:Math.cos(si * .2856) * (60 + pxHash(si) * 90), vy:Math.sin(si * .2856) * (50 + pxHash(si + 40) * 70), t:0, g:60, c:si % 3 ? col : "#ffffff" });
    if (ma >= .45 && ma < .85 && !calm.matches){ var rr = (ma - .45) / .4; c.globalAlpha = 1 - rr; c.strokeStyle = col; c.lineWidth = 3; c.beginPath(); c.arc(gx, gyy, big * (.5 + rr * .8), 0, 7); c.stroke(); c.globalAlpha = 1; }
    if (!sold || f2 < 1) EMBLEM.coin(c, b.brand, gx + (sx - gx) * f2, gyy + (sy - gyy) * f2, f2 >= 1 ? 36 : (f1 * big) * (1 - f2) + 36 * f2, f2 >= 1 ? Math.sin(t * 1.1) * .75 : (1 - f1) * 7 + f2 * Math.PI * 2); }
  var tr = Math.min(w * .47, set.L * .62); tabR = tabR ? tabR + (tr - tabR) * Math.min(1, dt * 12) : tr; SHOWROOM.table(c, turned * Math.PI * 2 / N, tabR, col, t, night); if (window.uiLoop && Math.abs(pos - wasPos) > .001 && Math.abs(pos - wasPos) < 4) uiLoop("table", drag ? .7 : .4); SHOWROOM.beams(c, t, night);
  /* revving: the body shakes, smoke comes out of the pipes, and engines that would pop show a flame */
  var full = hear > 1.45 && hear < 3.2, rev = full || hear > .55 && hear < 1.1, pop = 0; if (hear > 3.2 && hear < 4) try{ var pp = popsOf(engine(b)); pop = pp ? pp.lift : 0; }catch(e){}
  var bob = rev ? Math.round(Math.sin(t * 60) * .8) : hear ? Math.round(Math.sin(t * 34) * .55) : 0, o = { time:t, bob:bob, rot:wheel, lights:lights || night || !!(party && t - party.t < 4), blink:party && t - party.t < 3 && Math.floor((t - party.t) * 4) % 2 === 0, flame:pop > .3 && Math.floor(t * 9) % 3 === 0 };
  /* streaks of light while the cars slide past */
  var fast = clamp(Math.abs(X - X1) / Math.max(dt, .008) * .22, 0, 1); if (fast > .08 && !calm.matches){ c.save(); c.globalCompositeOperation = "lighter"; for (var li = 0; li < 14; li++){ var ll = w * (.18 + pxHash(li + 5) * .3) * fast, lx = ((pxHash(li) * w * 1.6 + X * w * (1.2 + pxHash(li + 9))) % (w * 1.6) + w * 1.6) % (w * 1.6) - w * .3; c.fillStyle = li % 3 ? "rgba(" + tint.map(Math.round).join() + "," + (.5 * fast).toFixed(2) + ")" : "rgba(255,255,255," + (.4 * fast).toFixed(2) + ")"; c.fillRect(Math.round(lx), Math.round(SHOWROOM.hd + 14 + pxHash(li + 20) * (gy - SHOWROOM.hd)), Math.round(ll), li % 4 ? 1 : 2); } c.restore(); }
  /* cars on their way out, and the cars left and right in the row */
  var at = function(k){ return w / 2 + k * GAP * w; }, dim = function(r, s, k){ if (k < .02) return; if (!s.dark){ var q = document.createElement("canvas"); q.width = r.pic.width; q.height = r.pic.height; var g = q.getContext("2d"); g.drawImage(r.pic, 0, 0); g.globalCompositeOperation = "source-in"; g.fillStyle = "#0b0e15"; g.fillRect(0, 0, q.width, q.height); s.dark = q; } c.globalAlpha = Math.min(1, k) * .5; c.drawImage(s.dark, r.x, r.y); c.globalAlpha = 1; };
  [-1, 1].forEach(function(d){ var q = beside[d], k = d + X; if (!q || !q.pic[0] || Math.abs(k) > 1.3 || gone.some(function(g){ return g.slot === d; })) return; dim(TURNTABLE.draw(c, q, 0, at(k), gy - Math.round(7 * Math.min(1, Math.abs(k))), { time:t, rot:wheel, lights:night }), q, Math.abs(k)); });
  gone.forEach(function(q){ var k = q.slot + X; if (Math.abs(k) > 1.3) return; var r = TURNTABLE.draw(c, q.set, ((Math.round(q.p) % N) + N) % N, at(k), gy - Math.round(7 * Math.min(1, Math.abs(k))), { time:t, rot:wheel, lights:night }); if (Math.round(q.p) % N === 0) dim(r, q.set, Math.abs(k)); });
  var x = carCv.getContext("2d"); x.imageSmoothingEnabled = false; x.clearRect(0, 0, w, h); var r, part = function(edge, first, fn){ x.save(); x.beginPath(); var a = edge + h * .07, z = edge - h * .07, far = first ? -w : w * 2; x.moveTo(far, 0); x.lineTo(a, 0); x.lineTo(z, h); x.lineTo(far, h); x.closePath(); x.clip(); var q = fn(); x.restore(); return q; };
  var cx = at(X), cy = gy - Math.round(7 * Math.min(1, Math.abs(X))), me = function(){ return TURNTABLE.draw(x, set, want, cx, cy, o); }, edge = 0;
  if (swap){ swap.t += dt; edge = w / 2 - set.L * .62 + set.L * 1.24 * out(swap.t / .42, 2); TURNTABLE.now(swap.set, want); part(edge, false, function(){ return TURNTABLE.draw(x, swap.set, want, cx, cy, o); }); r = part(edge, true, me); x.save(); x.globalCompositeOperation = "source-atop"; x.fillStyle = "rgba(255,255,255,.75)"; for (var yy = 0; yy < h; yy += 2) x.fillRect(Math.round(edge + h * .07 - yy * .14) - 3, yy, 5, 2); x.restore(); for (var mi = 0; mi < 3; mi++) puffs.push({ b:false, x:edge + (pxHash(t * 91 + mi) - .5) * 14, y:gy - pxHash(t * 57 + mi) * set.L * .32, vx:30, vy:-6, t:.25, c:swap.col }); if (swap.t > .42) swap = null; }
  else r = me();
  puffs = puffs.filter(function(p){ p.t += dt; p.x += p.vx * dt; p.y += p.vy * dt; p.vx *= .97; p.vy -= 12 * dt; return p.t < 1.1; }); smoke(c, true);
  /* a strip of light slides over the paint every few seconds */
  if (glint > 6) glint = 0; var gl = glint / .9; if (gl >= 0 && gl < 1 && free && !swap){ x.save(); x.globalCompositeOperation = "source-atop"; for (var i = 0; i < h; i += 2){ x.fillStyle = "rgba(255,255,255,.17)"; x.fillRect(Math.round(-60 + gl * (w + 160) - i * .45), i, 26, 2); x.fillRect(Math.round(-22 + gl * (w + 160) - i * .45), i, 7, 2); } x.restore(); }
  c.drawImage(carCv, 0, 0);
  var sp = (glint - .45) / .5; if (sp > 0 && sp < 1 && free && Math.sin(set.hero + want * Math.PI * 2 / N) > 0 && set.s.beam){ var hb = set.s.beam, hp = r.at(hb[0], hb[1], hb[2]), hr = Math.round(Math.sin(sp * Math.PI) * 11); c.fillStyle = "rgba(255,255,255,.95)"; for (var ri = 0; ri <= hr; ri++){ var rt = ri < hr * .35 ? 1 : 0; [[1, 0], [-1, 0], [0, 1], [0, -1]].forEach(function(d){ c.fillRect(Math.round(hp[0] + d[0] * ri) - rt * Math.abs(d[1]), Math.round(hp[1] + d[1] * ri) - rt * Math.abs(d[0]), 1 + 2 * rt * Math.abs(d[1]), 1 + 2 * rt * Math.abs(d[0])); }); } }
  if (rev && r.tips.length && Math.random() < dt * 40){ var p = r.tips[Math.floor(Math.random() * r.tips.length)]; puffs.push({ b:p.behind, x:p.x, y:p.y, vx:p.ux * 38, vy:p.uy * 20 - 5, t:0 }); }
  smoke(c, false);
  if (party && t - party.t < 2.6 && !calm.matches) [-1, 1].forEach(function(d){ for (var fi = 0; fi < 3; fi++) sparks.push({ x:w / 2 + d * tabR * .97, y:gy + 2, vx:(Math.random() - .5) * 46, vy:-130 - Math.random() * 90, t:0, g:230, c:["#fff3b0", "#ffd21f", "#ff9a1a"][fi] }); });
  sparks = sparks.filter(function(p){ p.t += dt; p.vy += p.g * dt; p.x += p.vx * dt; p.y += p.vy * dt; return p.t < 1.1; }); if (sparks.length){ c.save(); c.globalCompositeOperation = "lighter"; sparks.forEach(function(p){ c.globalAlpha = 1 - p.t / 1.1; c.fillStyle = p.c; c.fillRect(Math.round(p.x), Math.round(p.y), 2, 2); c.globalAlpha *= .5; c.fillRect(Math.round(p.x - p.vx * .025), Math.round(p.y - p.vy * .025), 2, 2); }); c.restore(); }
  if (party && !calm.matches) [.75, 1.12, 1.31, 1.78].forEach(function(z, i){ var fl = (t - party.t - z) / .22; if (fl < 0 || fl > 1) return; var fx = w * [.16, .86, .30, .72][i], fy = SHOWROOM.hz - 26; c.save(); c.globalCompositeOperation = "lighter"; c.globalAlpha = (1 - fl) * (1 - fl); c.fillStyle = "rgba(255,255,255,.16)"; c.fillRect(0, 0, w, h); [[34, .2], [18, .5], [8, 1]].forEach(function(q){ c.fillStyle = "rgba(240,248,255," + q[1] + ")"; c.beginPath(); c.arc(fx, fy, q[0], 0, 7); c.fill(); }); c.fillStyle = "#fff"; c.fillRect(fx - 44, fy - 1, 88, 2); c.fillRect(fx - 1, fy - 26, 2, 52); c.restore(); });
  if (party){ var a = t - party.t; if (a > 5) { if (a > 6.2) party = null; } else party.bits.forEach(function(p, i){ var y = -20 - p[1] * 90 + a * (70 + p[2] * 60), xx = p[0] * w + Math.sin(a * 3 + i) * 7; if (y > h) return; c.fillStyle = ["#ffd21f","#e8342b","#38bdf8","#4df07a","#ffffff"][i % 5]; c.fillRect(Math.round(xx), Math.round(y), 2 + Math.round(Math.abs(Math.sin(a * 6 + i)) * 3), 3); }); }
  /* coming in: the lamps go on from left to right */
  if (lit < .8 && !calm.matches){ for (var lz = 0; lz < 4; lz++){ var la = lit - .10 - lz * .14, dk = la < 0 ? .86 : la < .05 ? .2 : la < .10 ? .6 : 0; if (dk){ c.fillStyle = "rgba(5,7,12," + dk + ")"; c.fillRect(Math.floor(w * lz / 4), 0, Math.ceil(w / 4), h); } } }
  if (headSpin < 1 || ++headAt % 6 === 0){ headSpin = Math.min(1, headSpin + dt * 1.5); var hc = $("dLogo").firstChild.getContext("2d"); hc.clearRect(0, 0, 108, 108); if (b.brand) EMBLEM.coin(hc, b.brand, 54, 54, 100, headSpin < 1 && !calm.matches ? (1 - out(headSpin, 3)) * -6.28 : calm.matches ? 0 : Math.sin(t * 1.1) * .4); }
  if (fade){ fade.t += dt; if (fade.t > .4 || fade.cv.width !== w) fade = null; else { c.globalAlpha = 1 - out(fade.t / .4, 2); c.drawImage(fade.cv, 0, 0); c.globalAlpha = 1; } }
  if (scr){ scr.t += dt; $("dStrip").scrollLeft = scr.a + (scr.b - scr.a) * out(scr.t / .42, 5); if (scr.t > .42) scr = null; }
  nums = nums.filter(function(q){ q.t += dt; var p = out(q.t / .45, 3); q.e.textContent = q.f(p >= 1 ? q.b : Math.round((q.a + (q.b - q.a) * p) / 100) * 100); return p < 1; });
  /* the chosen card moves too */
  var on = document.querySelector('.d-car[aria-selected="true"]'); if (on && free && ++frames % 3 === 0) thumb(on, t * 9, Math.round(Math.sin(t * 8) * .6));
}

/* the road behind this screen can't be seen, so it isn't drawn */
var road = drawRoad; drawRoad = function(){ if (!isOpen()) return road.apply(this, arguments); };

/* ---------- ways in and out ---------- */
function open(i){
  CARLOT.endTest(); sel = i === undefined ? S.bodyIdx : i; kind = "all"; brand = ""; paint = ""; night = S.cond === "night"; $("dNight").setAttribute("aria-pressed", String(night)); set = null; mv = null; gone = []; X = 0; swap = fade = null; tabR = 0; lit = 0; sparks = []; signOf = ""; party = null; $("dBig").className = ""; puffs = [];
  U.open("uiDealer"); shutAsk(); filters(); strip(); pick(sel, true); if (!calm.matches && $("dPanel").animate){ $("dPanel").animate([{ transform:"translateX(8%)", opacity:0 }, { transform:"none", opacity:1 }], { duration:380, easing:"cubic-bezier(.22,1,.36,1)" }); } snd("neon"); announce(); hint(); if (!raf){ last = performance.now() / 1000; raf = requestAnimationFrame(frame); }
}
function close(keep){ S.hearRevAt = 0; clearTimeout(say); U.close("uiDealer"); if (!keep && window.__saveGame) __saveGame(); U.sync(); }
$("uiDealerBtn").addEventListener("click", function(){ open(); }); $("srDealer").addEventListener("click", function(){ closeDrawer(); open(); });
window.renderShowroom = function(){ if (isOpen() && !$("dAsk").classList.contains("on")) { info(); build(); } };
return { open:open, close:close, pick:function(i){ kind = "all"; brand = ""; filters(); strip(); pick(i); }, get car(){ return sel; }, get ready(){ return set ? set.n : 0; }, get pos(){ return pos; }, get settled(){ return !mv && !X; }, hint:hint };
})();
