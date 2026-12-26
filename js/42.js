
(function(){
"use strict";
var $ = function(id){ return document.getElementById(id); };
var Q = 2;                                                            /* dots per screen unit */

/* ---------------------------------------------------------------------
   1. A small shape renderer: a distance function per shape, lit from the
      top left, colours picked from a ramp
   --------------------------------------------------------------------- */
var rgb = function(h){ return [parseInt(h.substr(1, 2), 16), parseInt(h.substr(3, 2), 16), parseInt(h.substr(5, 2), 16)]; };
var ramp = function(){ var a = [].map.call(arguments, rgb), o = []; a.forEach(function(c, i){ o.push(c); var d = a[i + 1]; if (d) [.25, .5, .75].forEach(function(t){ o.push(c.map(function(v, k){ return Math.round(v + (d[k] - v) * t); })); }); }); return o; };
var M = {
  steel:  ramp("#0d0f13","#2a2f37","#515963","#7d858f","#a7aeb8","#d3d8df","#ffffff"),
  dark:   ramp("#050608","#12151a","#20252c","#323942","#4a535e","#737e8b","#c2cad4"),
  brass:  ramp("#1c1003","#4a2f0c","#7d5519","#ae7f2e","#d6a94d","#f2d387","#fff8dd"),
  black:  ramp("#040507","#0e1115","#181c22","#242931","#343b45","#525c6a","#9aa5b4"),
  rubber: ramp("#030405","#0a0c0f","#121519","#1c2025","#2a2f37","#404853","#6b7583"),
  leather:ramp("#050404","#100d0c","#1c1817","#2a2422","#3d3532","#5d524d","#978a82"),
  tan:    ramp("#1c0d05","#40210f","#6a3a1b","#92562c","#b67744","#d69f6b","#f4d3aa"),
  carbon: ramp("#030405","#090b0e","#121519","#1d2126","#2e343c","#4d5661","#a3aebb"),
  wood:   ramp("#170803","#36170a","#5a2b12","#80441d","#a8652f","#cf9050","#f6cf96"),
  ivory:  ramp("#3d3728","#7d735a","#b5ab90","#dcd3bb","#efe9d8","#faf7ee","#ffffff"),
  red:    ramp("#1e0302","#520b07","#8c1810","#c12a1c","#e64936","#f9836b","#ffd9cd"),
  slot:   ramp("#010102","#030406","#07090c","#0c0f13","#141820","#232a34","#465060")
};
var L = (function(){ var v = [-.42, -.66, .62], n = Math.hypot(v[0], v[1], v[2]); return v.map(function(q){ return q / n; }); })();
var cl = function(v, a, b){ return v < a ? a : v > b ? b : v; };
var box = function(cx, cy, hw, hh, r){ return function(x, y){ var a = Math.abs(x - cx) - hw + r, b = Math.abs(y - cy) - hh + r; return Math.hypot(Math.max(a, 0), Math.max(b, 0)) + Math.min(Math.max(a, b), 0) - r; }; };
var circ = function(cx, cy, r){ return function(x, y){ return Math.hypot(x - cx, y - cy) - r; }; };
var cap = function(x0, y0, x1, y1, r0, r1){ if (r1 === undefined) r1 = r0; return function(x, y){ var dx = x1 - x0, dy = y1 - y0, t = cl(((x - x0) * dx + (y - y0) * dy) / (dx * dx + dy * dy || 1), 0, 1); return Math.hypot(x - x0 - dx * t, y - y0 - dy * t) - r0 - (r1 - r0) * t; }; };
var poly = function(p, r){ return function(x, y){ var d = 1e9, s = 1; for (var i = 0, j = p.length - 1; i < p.length; j = i++){ var ex = p[j][0] - p[i][0], ey = p[j][1] - p[i][1], wx = x - p[i][0], wy = y - p[i][1], t = cl((wx * ex + wy * ey) / (ex * ex + ey * ey), 0, 1), bx = wx - ex * t, by = wy - ey * t; d = Math.min(d, bx * bx + by * by); var c1 = y >= p[i][1], c2 = y < p[j][1], c3 = ex * wy > ey * wx; if (c1 && c2 && c3 || !c1 && !c2 && !c3) s = -s; } return s * Math.sqrt(d) - (r || 0); }; };
var any = function(a){ return function(x, y){ var d = 1e9; for (var i = 0; i < a.length; i++){ var e = a[i](x, y); if (e < d) d = e; } return d; }; };
function Pic(w, h){ this.w = Math.round(w * Q); this.h = Math.round(h * Q); this.d = new Uint8ClampedArray(this.w * this.h * 4); }
Pic.prototype = {
  put:function(x, y, c, a){
    if (x < 0 || y < 0 || x >= this.w || y >= this.h) return; var i = (y * this.w + x) * 4, d = this.d, b = d[i + 3] / 255, o; if (a === undefined) a = 1; o = a + b * (1 - a); if (!o) return;
    for (var k = 0; k < 3; k++) d[i + k] = (c[k] * a + d[i + k] * b * (1 - a)) / o; d[i + 3] = o * 255; },
  /* visits every dot closer than `reach` to the shape; whole tiles that are too far away are skipped */
  near:function(f, reach, go){ var T = 8, half = T / 2 / Q, far = half * 1.42 + reach; for (var ty = 0; ty < this.h; ty += T) for (var tx = 0; tx < this.w; tx += T){ if (f(tx / Q + half, ty / Q + half) > far) continue;
      for (var y = ty; y < ty + T && y < this.h; y++) for (var x = tx; x < tx + T && x < this.w; x++){ var d = f((x + .5) / Q, (y + .5) / Q); if (d < reach) go.call(this, x, y, d); } } return this; },
  /* soft = how far the rounded edge reaches in, flat = brightness of the top face, tex(x,y) = extra brightness (in dots), chrome, inset, ink = outline width */
  shape:function(f, m, o){
    o = o || {}; var soft = o.soft || 2, flat = o.flat === undefined ? .5 : o.flat, ink = o.ink === undefined ? .5 : o.ink, a = o.a === undefined ? 1 : o.a, n = m.length - 1, pop = o.pop || .75, e0 = .3;
    return this.near(f, ink || 1e-6, function(x, y, d){
      if (d >= 0){ this.put(x, y, [2, 3, 4], a); return; }
      var k = 1 - Math.min(1, -d / soft), v = flat;
      if (k > 0){
        var px = (x + .5) / Q, py = (y + .5) / Q, gx = f(px + e0, py) - f(px - e0, py), gy = f(px, py + e0) - f(px, py - e0), g = Math.hypot(gx, gy) || 1; gx /= g; gy /= g; if (o.inset){ gx = -gx; gy = -gy; }
        if (o.chrome){ var e = -gy * k - gx * k * .25; v = e > .8 ? .8 : e > .35 ? 1 : e > .1 ? .82 : e > -.12 ? .5 : e > -.4 ? .1 : e > -.75 ? .34 : .6; if (o.dim) v *= o.dim; }
        else { var nz = Math.sqrt(1 - k * k); v = flat + (gx * k * L[0] + gy * k * L[1] + nz * L[2] - L[2]) * pop; if (o.rim && k > .55) v += Math.max(0, gy * .8 + gx * .5) * (k - .55) * o.rim; }
      }
      if (o.tex) v += o.tex(x, y, d); this.put(x, y, m[cl(Math.round(v * n), 0, n)], a); }); },
  shadow:function(f, dx, dy, r, a){ return this.near(function(x, y){ return f(x - dx, y - dy); }, r, function(x, y, d){ var q = cl((r - d) / r, 0, 1); this.put(x, y, [0, 0, 0], q * q * (3 - 2 * q) * a); }); },
  glow:function(f, c, r, a){ return this.near(f, r, function(x, y, d){ d = Math.abs(d); if (d < r) this.put(x, y, c, Math.pow(1 - d / r, 2) * a); }); },
  fill:function(f, c, a){ return this.near(f, 0, function(x, y){ this.put(x, y, c, a); }); },
  /* a soft reflection: a bright shape that fades downwards */
  shine:function(f, y0, y1, a){ return this.near(f, 0, function(x, y){ var t = cl(((y + .5) / Q - y0) / (y1 - y0), 0, 1); this.put(x, y, [255, 255, 255], a * (1 - t)); }); },
  rect:function(x, y, w, h, c, a){ x = Math.round(x * Q); y = Math.round(y * Q); w = Math.round(w * Q); h = Math.round(h * Q); for (var j = 0; j < h; j++) for (var i = 0; i < w; i++) this.put(x + i, y + j, c, a); return this; },
  mask:function(m, x, y, top, low, a){ x = Math.round(x * Q); y = Math.round(y * Q); for (var j = 0; j < m.h; j++) for (var i = 0; i < m.w; i++) if (m.on(i, j)){ var t = (j - m.y0) / (m.y1 - m.y0 || 1); this.put(x + i, y + j, low ? top.map(function(v, k){ return v + (low[k] - v) * t; }) : top, a); } return this; },
  lineAt:function(f, c, a){ return this.near(f, 0, function(x, y, d){ if (d > -.8) this.put(x, y, c, a || .9); }); },
  done:function(){ var c = document.createElement("canvas"); c.width = this.w; c.height = this.h; c.getContext("2d").putImageData(new ImageData(this.d, this.w, this.h), 0, 0); return c; }
};
/* lettering and icons: drawn by the browser, then cut to whole dots so they sit in the pixel art */
var masks = {};
function stencil(id, w, h, draw){
  if (masks[id]) return masks[id]; var c = document.createElement("canvas"), g, a, m, y; c.width = Math.ceil(w * Q); c.height = Math.ceil(h * Q); g = c.getContext("2d", { willReadFrequently:true }); g.scale(Q, Q); draw(g); a = g.getImageData(0, 0, c.width, c.height).data;
  m = { w:c.width, h:c.height, y0:c.height, y1:0, on:function(x, y){ return a[(y * c.width + x) * 4 + 3] > 115; } }; for (y = 0; y < m.h; y++) for (var x = 0; x < m.w; x++) if (m.on(x, y)){ m.y0 = Math.min(m.y0, y); m.y1 = Math.max(m.y1, y); } return masks[id] = m; }
var FONT = ' "Barlow Race","Barlow Game",sans-serif';
/* text centred on cx, cy. o: c colour, low = colour at the bottom, lit = glow colour, cut = engraved */
function say(p, t, cx, cy, size, o){
  t = String(t); var w = t.length * size * .62 + 8, h = size * 1.4, m = stencil(["t", t, size].join(), w, h, function(g){ g.font = "italic 800 " + size + "px" + FONT; g.textAlign = "center"; g.textBaseline = "alphabetic"; g.fillText(t, w / 2, h * .76); }), x = cx - w / 2, y = cy - (m.y0 + m.y1 + 1) / 2 / Q;
  if (o.lit){ var bx = box(cx, cy, Math.max(1, size * .16 * t.length), size * .3, 2); p.near(bx, 8, function(i, j, d){ d = Math.max(0, d); this.put(i, j, o.lit, Math.pow(1 - d / 8, 2) * .42); }); }
  if (o.cut){ p.mask(m, x, y - .5, [0, 0, 0], null, .55); p.mask(m, x, y + .5, [255, 255, 255], null, .5); } else p.mask(m, x + .5, y + .5, [0, 0, 0], null, .85); p.mask(m, x, y, o.c, o.low); }

/* textures: x and y are in dots */
var hash = function(x, y){ var n = Math.sin(x * 12.9898 + y * 78.233) * 43758.5453; return n - Math.floor(n); };
var grain = function(x, y){ var n = hash(x, y); return n > .9 ? .05 : n < .1 ? -.05 : 0; };
var hide = function(x, y){ var a = hash(Math.floor((x + (y >> 2) % 2 * 2) / 4), y >> 2), e = (x + (y >> 2) % 2 * 2) % 4 === 0 || y % 4 === 0; return (a - .5) * .06 - (e && a > .3 ? .035 : 0); };
var weave = function(x, y){ var u = x >> 2, v = y >> 2, up = (u + v) % 4 < 2, t = (up ? x : y) & 3; return (up ? .13 : -.03) - Math.abs(t - 1.5) * .025; };
var brush = function(x, y){ return (hash(7, y) - .5) * .06 + (hash(x >> 5, y + 90) - .5) * .035 + Math.sin((x * .7 + y) / 46) * .04; };
var woody = function(x, y){ var v = Math.sin(y * .32 + Math.sin(x * .021) * 3.4 + Math.sin(x * .06 + y * .1) * .9); return v * .1 + (hash(x >> 3, y) - .5) * .07; };

/* ---------------------------------------------------------------------
   2. Trim, by car: the edge, the face, the stitching
   --------------------------------------------------------------------- */
var TRIM = {
  rubber: { rim:M.dark,  body:M.black,   tex:grain, flat:.4,  shine:.05 },
  metal:  { rim:M.steel, body:M.leather, tex:hide,  flat:.42, stitch:"#c9ced6", shine:.06 },
  chrome: { rim:M.steel, body:M.leather, tex:hide,  flat:.44, stitch:"#d8cfb8", shine:.08 },
  gated:  { rim:M.steel, body:M.leather, tex:hide,  flat:.38, stitch:"tint",    shine:.06 },
  wood:   { rim:M.brass, body:M.tan,     tex:hide,  flat:.4,  stitch:"#f1dcb4", shine:.08 },
  carbon: { rim:M.dark,  body:M.carbon,  tex:weave, flat:.34, line:"tint",      shine:.09 }
};
M.gold = [[60, 34, 0], [150, 92, 8], [226, 152, 26], [255, 196, 70], [255, 232, 160]];
var car = { sp:["eco","twin","rubber","ball","tbar"], tint:"#ff9a5c" }, WHITE = [250, 251, 253], GREY = [168, 178, 192], AMBER = [255, 196, 70], AMBER2 = [255, 138, 24], RED = [255, 72, 52], GREEN = [70, 236, 124], CYAN = [96, 214, 255];
var trim = function(){ return TRIM[car.sp[2]] || TRIM.rubber; }, hue = function(h){ return h === "tint" ? rgb(car.tint) : rgb(h); };
/* a console panel: metal edge, dark gap, soft face */
function panel(w, h, o){
  o = o || {}; var p = new Pic(w, h), t = trim(), r = o.r || 10, f = box(w / 2, h / 2, w / 2 - .5, h / 2 - .5, r), g = box(w / 2, h / 2, w / 2 - 4, h / 2 - 4, r - 3.5), body = o.body || t.body;
  p.shape(f, t.rim, { soft:3.2, chrome:1, dim:t.rim === M.dark ? .8 : 1 }); p.fill(function(x, y){ return g(x, y) - 1; }, [2, 3, 4]);
  p.shape(g, body, { soft:3.5, flat:o.flat || t.flat, tex:o.tex || (o.body ? null : t.tex), pop:.7, ink:0 });
  var gl = poly([[0, 0], [w * .72, 0], [w * .38, h], [0, h]]); p.shine(function(x, y){ return Math.max(g(x, y) + 1, gl(x, y)); }, 0, h * .9, o.shine === undefined ? t.shine : o.shine);
  if (!o.plain && t.stitch && Math.min(w, h) > 50) stitch(p, w, h, 7.5, hue(t.stitch));
  if (!o.plain && t.line && Math.min(w, h) > 38) p.near(box(w / 2, h / 2, w / 2 - 6, h / 2 - 6, r - 5), .25, function(x, y, d){ if (d > -.55) this.put(x, y, hue(t.line), .7); });
  return p;
}
function stitch(p, w, h, i, c){
  var put = function(x, y, ax){ p.rect(x + (ax ? 0 : .5), y + (ax ? .5 : 0), ax ? 3 : 1, ax ? 1 : 3, [0, 0, 0], .6); p.rect(x, y, ax ? 3 : 1, ax ? 1 : 3, c, .82); }, a;
  for (a = i + 5; a < w - i - 7; a += 5){ put(a, i, 1); put(a, h - i - 1, 1); } for (a = i + 5; a < h - i - 7; a += 5){ put(i, a, 0); put(w - i - 1, a, 0); } }
function screw(p, x, y){ p.shadow(circ(x, y, 3), .5, 1, 2, .5); p.shape(circ(x, y, 3), M.steel, { soft:1.6, flat:.6 }); for (var i = 0; i < 3; i++){ var a = i * 1.047 + .3; p.shape(cap(x - Math.cos(a) * 1.3, y - Math.sin(a) * 1.3, x + Math.cos(a) * 1.3, y + Math.sin(a) * 1.3, .45), M.slot, { ink:0, flat:.1 }); } }
function lamp(p, x, y, w, on, c){ p.shape(box(x, y, w / 2 + 1, 2, 1.5), M.slot, { soft:1.5, inset:1, flat:.3 }); if (on) p.glow(box(x, y, w / 2, .5, .5), c, 5, .6); p.shape(box(x, y, w / 2, 1, 1), on ? [c, c, c.map(function(v){ return Math.min(255, v + 90); })] : M.rubber, { soft:1, flat:on ? .6 : .55, ink:0 }); }

/* ---------------------------------------------------------------------
   3. The gear lever
   --------------------------------------------------------------------- */
var PLATE = { rubber:[M.black, grain, .36], metal:[M.steel, brush, .27], chrome:[M.steel, brush, .36], gated:[M.steel, brush, .31], wood:[M.wood, woody, .5], carbon:[M.carbon, weave, .32] };
var KNOB = { ball:[M.leather, hide, .36], white:[M.ivory, null, .62], eight:[M.black, null, .2], wood:[M.wood, woody, .5], metal:[M.steel, null, .5], truck:[M.rubber, null, .42], tall:[M.red, null, .46] };
var knobs = {}, base = {}, grips = {};
function ball(p, x, y, r, k, bad){ var f = circ(x, y, r); p.shape(f, bad ? M.red : k[0], { soft:r, flat:k[2] + .1, pop:1.05, tex:k[1], rim:.55 }); p.shine(function(a, b){ return Math.max(f(a, b) + 1.6, Math.hypot((a - x + r * .14) / 1.05, (b - y + r * .56) / .52) - r * .62); }, y - r, y + r * .05, .75); }
function knob(kind, bad, t){
  var id = [kind, bad, t, car.sp[2]].join(); if (knobs[id]) return knobs[id];
  var m = 24, p = new Pic(48, 48), k = KNOB[kind], r = kind === "truck" ? 18 : 17.5, c = WHITE, low = GREY, tr = trim();
  p.shadow(circ(m, m, r - 2), 3, 6, 7, .62);
  if (kind === "tall"){ p.shape(circ(m, m, r), M.steel, { soft:3, chrome:1 }); ball(p, m, m, r - 2, k, bad); }
  else if (kind === "metal"){ p.shape(circ(m, m, r), M.steel, { soft:4, flat:.5, tex:function(x, y){ var a = Math.atan2(y / Q - m, x / Q - m); return Math.sin(a * 40) > .1 ? .12 : -.18; } }); ball(p, m, m, r - 3, k, bad); }
  else if (kind === "truck"){ p.shape(any([0, 1, 2, 3, 4, 5].map(function(i){ var a = i * 1.047 + .52; return circ(m + Math.cos(a) * 9, m + Math.sin(a) * 9, 8); })), M.rubber, { soft:7, flat:.46, pop:1, rim:.4 }); p.shape(circ(m, m, 11.5), M.steel, { soft:1.8, chrome:1 }); p.shape(circ(m, m, 9.5), bad ? M.red : M.black, { soft:3, flat:.28, ink:0 }); c = AMBER; low = AMBER2; }
  else ball(p, m, m, r, k, bad);
  if (kind === "eight"){ p.shape(circ(m, m, 9), M.ivory, { soft:3, flat:.8, ink:0 }); c = [20, 22, 28]; low = null; }
  if (kind === "ball"){ p.shape(circ(m, m, 11), M.steel, { soft:1.8, chrome:1 }); p.shape(circ(m, m, 9.2), bad ? M.red : M.black, { soft:3, flat:.24, ink:0 }); for (var i = 0; i < 28; i++){ var a = i * .2244; if (i % 2) p.rect(m + Math.cos(a) * 13.4 - .5, m + Math.sin(a) * 13.4 - .5, 1, 1, hue(tr.stitch || "#8b929c"), .8); } }
  if (kind === "white" || kind === "metal"){ c = [20, 23, 30]; low = null; }
  say(p, t, m, m, 17, { c:c, low:low, cut:!low }); return knobs[id] = p.done();
}
function trench(p, f){                                                  /* a slot milled into the plate, with a polished edge */
  var g = function(x, y){ return f(x, y) - 2.6; }; p.shadow(g, 0, 0, 5, .35); p.shape(g, trim().rim === M.brass ? M.brass : M.steel, { soft:2.4, chrome:1, dim:car.sp[2] === "rubber" || car.sp[2] === "carbon" ? .72 : 1 });
  p.shape(f, M.slot, { soft:4, flat:.2, inset:1, pop:1.2, ink:0 }); p.near(function(x, y){ return Math.max(f(x, y) + .4, -f(x, y - 5)); }, 0, function(x, y){ this.put(x, y, [0, 0, 0], .55); }); }
function mark(p, t, x, y, on, s){
  if (on){ p.shape(box(x, y, 10, 8.5, 3), M.slot, { soft:2.5, inset:1, flat:.24, pop:1.2 }); say(p, t, x, y, s || 15, { c:[255, 226, 140], low:AMBER2, lit:AMBER2 }); return; }
  var pl = PLATE[car.sp[2]], pale = pl[0] === M.steel && pl[2] > .5; say(p, t, x, y, s || 15, pale ? { c:[16, 19, 24], cut:1 } : { c:WHITE, low:GREY }); }
function plate(o, W, H, boot){
  var id = [boot, o.id, o.auto, o.g, car.sp.join(), car.tint].join(); if (base[id]) return base[id]; if (Object.keys(base).length > 24) base = {};
  var pl = PLATE[car.sp[2]], p = panel(W, H, { r:16, body:pl[0], tex:pl[1], flat:pl[2], plain:1, shine:pl[0] === M.steel ? .2 : .1 }), T = ["R", "N", "D"], AX = o.ax, i, s;
  [[12, 12], [W - 12, 12], [12, H - 12], [W - 12, H - 12]].forEach(function(q){ screw(p, q[0], q[1]); });
  if (!(o.auto && o.sp[4] === "buttons")) p.near(box(W / 2, H / 2, W / 2 - 6.5, H / 2 - 6.5, 11), .25, function(x, y, d){ if (d > -.75) this.put(x, y, hue("tint"), .8); });
  if (boot) trench(p, box(98, 68, 80, 40, 15));
  if (o.auto && o.sp[4] === "buttons") T.forEach(function(t, i){
    var on = o.g === i - 1, x = AX[i], y = on ? 34 : 32; p.shape(box(x, 34, 27, 25, 7), M.slot, { soft:3, inset:1, flat:.22, pop:1 }); if (on) p.glow(box(x, 34, 25, 22, 6), AMBER2, 5, .7); p.shape(box(x, y, 24.5, 21.5, 5.5), M.black, { soft:4, flat:on ? .34 : .46, tex:grain, rim:.4 });
    p.shine(function(a, b){ return box(x, y, 23, 20, 4.5)(a, b); }, y - 21, y - 2, on ? .08 : .16); say(p, t, x, y - 4, 23, on ? { c:[255, 226, 140], low:AMBER2, lit:AMBER2 } : { c:WHITE, low:GREY }); lamp(p, x, y + 14, 18, on, AMBER2); });
  else if (o.auto && o.sp[4] === "dial"){
    p.shadow(circ(98, 34, 27), 2, 4, 6, .5); p.shape(circ(98, 34, 28), M.slot, { soft:3, inset:1, flat:.2 }); p.shape(circ(98, 34, 26), M.steel, { soft:5, flat:.5, tex:function(x, y){ var a = Math.atan2(y / Q - 34, x / Q - 98); return Math.hypot(x / Q - 98, y / Q - 34) > 21 ? Math.sin(a * 44) > 0 ? .14 : -.24 : 0; } });
    p.shape(circ(98, 34, 20.5), M.steel, { soft:2, chrome:1 }); p.shape(circ(98, 34, 18.5), M.steel, { soft:18, flat:.42, ink:0, tex:function(x, y){ var a = Math.atan2(y / Q - 34, x / Q - 98); return Math.cos(a * 2 + .9) * .2; } });
    mark(p, "R", 48, 34, o.g === -1, 20); mark(p, "D", 148, 34, o.g === 1, 20); say(p, "N", 98, 34, 17, o.g === 0 ? { c:[255, 226, 140], low:AMBER2, lit:AMBER2 } : { c:WHITE, low:GREY }); }
  else if (o.auto){ trench(p, cap(AX[0], 25, AX[2], 25, 4.5)); T.forEach(function(t, i){ mark(p, t, AX[i], 51, o.g === i - 1, 15); }); }
  else { var co = o.col.map(function(v){ return v * 2; }), t = o.top * 2, m = o.mid * 2, b = o.bot * 2, set = [cap(co[0], m, co[co.length - 1], m, 5)];
    for (s in o.slot) set.push(cap(co[o.slot[s][0]], m, co[o.slot[s][0]], o.slot[s][1] < 0 ? t : b, 5)); if (!boot) trench(p, any(set)); for (s in o.slot) mark(p, s === "-1" ? "R" : s, co[o.slot[s][0]], o.slot[s][1] < 0 ? 14 : 122, o.g === +s, 14); }
  return base[id] = p.done();
}
function grip(){                                                       /* automatic: a leather T-handle with a polished button */
  var kn = car.sp[3], tr = trim(), id = [kn, car.sp[2], car.tint].join(); if (grips[id]) return grips[id]; var p = new Pic(64, 60), k = KNOB[kn], f = box(32, 24, 18, 15.5, 8), c = hue(tr.stitch || "#b9c0ca"), i;
  p.shadow(f, 3, 6, 7, .62); p.shape(f, k[0], { soft:10, flat:k[2] + .1, pop:1, tex:k[1], rim:.5 }); p.shine(function(x, y){ return Math.max(f(x, y) + 2, y - 17); }, 8, 18, .42);
  p.shape(box(32, 23, 9.5, 6.5, 3.5), M.slot, { soft:2, inset:1, flat:.3 }); p.shape(box(32, 22.5, 8, 5, 2.8), M.steel, { soft:3, chrome:1 }); p.shape(box(32, 22.5, 5, 2, 1), M.steel, { soft:2, flat:.8, ink:0 });
  if (kn === "ball" || kn === "truck" || kn === "wood") for (i = 0; i < 6; i++){ p.rect(18 + i * 5, 34, 3, 1, [0, 0, 0], .6); p.rect(18 + i * 5, 33.5, 3, 1, c, .9); } return grips[id] = p.done(); }
/* a pleated leather boot: it stretches and folds as the lever moves (the open metal gate has none) */
function bootAt(c, x, y){
  var t = trim(), m = t.body === M.tan ? M.tan : M.leather, n = 7, nx = 98 + (x - 98) * .9, ny = 68 + (y - 68) * .8, i, k, e, cx, cy, hw, hh, g, css = function(v){ return "rgb(" + m[cl(Math.round(v * (m.length - 1)), 0, m.length - 1)] + ")"; };
  for (i = 0; i <= n; i++){ k = i / n; e = Math.pow(k, .8); cx = 98 + (nx - 98) * e; cy = 68 + (ny - 68) * e; hw = 80 + (10 - 80) * e; hh = 40 + (10 - 40) * e;
    [[0, .16], [1, .4 + k * .12]].forEach(function(q, j){ g = c.createLinearGradient(cx - hw * .4, cy - hh, cx + hw * .4, cy + hh); g.addColorStop(0, css(q[1] + (j ? .3 : 0))); g.addColorStop(.3, css(q[1] + (j ? .12 : 0))); g.addColorStop(.7, css(q[1] - (j ? .06 : 0))); g.addColorStop(1, css(j ? .24 : .02)); c.fillStyle = g; c.beginPath(); c.roundRect(cx - hw + q[0], cy - hh + q[0], (hw - q[0]) * 2, (hh - q[0]) * 2, Math.min(hh - q[0], 15)); c.fill(); }); }
  c.fillStyle = hueCss(t.stitch || "#8b929c"); for (i = 0; i < 9; i++){ k = i / 9; c.fillRect(98 + (nx - 98) * k - .5, 30 + (ny - 10 - 30) * k, 1, 2); }
  c.lineCap = "round"; [["#050608", 11], ["#59626d", 8], ["#aab2bc", 5], ["#f2f5f8", 1.6]].forEach(function(q, i){ c.strokeStyle = q[0]; c.lineWidth = q[1]; c.beginPath(); c.moveTo(nx - (i > 1 ? 1 : 0), ny); c.lineTo(x - (i > 1 ? 1 : 0), y); c.stroke(); });
}
var hueCss = function(h){ return "rgb(" + hue(h) + ")"; }, body = document.body.classList;
/* called by drawLever in 96c with everything it knows; x and y are in the lever's own 98-wide space */
function lever(cv, c, o){
  var W = 196, H = o.auto ? 68 : 136; if (cv.width !== W * Q || cv.height !== H * Q){ cv.width = W * Q; cv.height = H * Q; }
  if (car.tint !== o.tint || car.sp !== o.sp){ car = { sp:o.sp, tint:o.tint }; dirty(); }
  o.ax = o.ax.map(function(v){ return v * 2; }); c.setTransform(Q, 0, 0, Q, 0, 0); c.imageSmoothingEnabled = false; c.clearRect(0, 0, W, H); var put = function(im, x, y){ c.drawImage(im, Math.round(x * Q) / Q, Math.round(y * Q) / Q, im.width / Q, im.height / Q); }; var soft = !o.auto && body.contains("cd-on") && o.sp[2] !== "gated"; put(plate(o, W, H, soft), 0, 0); var x = o.x * 2, y = o.y * 2; if (soft) bootAt(c, x, y);
  if (o.auto){
    if (o.sp[4] === "buttons") return;
    if (o.sp[4] === "dial"){ var a = (x - 98) / 62 * 1.5 - Math.PI / 2, dot = function(col, r, s){ c.fillStyle = col; for (; r < 24.5; r += .5) c.fillRect(Math.round((98 + Math.cos(a) * r - s / 2) * Q) / Q, Math.round((34 + Math.sin(a) * r - s / 2) * Q) / Q, s, s); }; dot("#0a0b0e", 18.500, 5); dot("#ffb32e", 19.500, 3); return; }
    put(grip(), x - 32, 1); return; }
  put(knob(o.sp[3], o.bad, o.g < 0 ? "R" : o.g === 0 ? "N" : o.g), x - 24, y - 25);
}

/* ---------------------------------------------------------------------
   4. Pedals, handbrake, steering keys, switches
   --------------------------------------------------------------------- */
var parts = [], pads = {};
function dirty(){ parts.forEach(function(p){ p.key = ""; }); pads = {}; }
function part(el, draw, state, num){ if (!el) return; var c = document.createElement("canvas"); c.className = "ctl"; c.setAttribute("aria-hidden", "true"); el.insertBefore(c, el.firstChild); parts.push({ el:el, c:c, x:c.getContext("2d"), draw:draw, state:state, num:num, key:"" }); return parts[parts.length - 1]; }
function cached(id, make){ return pads[id] || (pads[id] = make()); }
var show = function(c, im, x, y){ c.drawImage(im, Math.round((x || 0) * Q) / Q, Math.round((y || 0) * Q) / Q, im.width / Q, im.height / Q); };
var PAD = { gas:[24, 34], brake:[29, 22], clutch:[27, 22] }, TINT = { gas:GREEN, brake:RED, clutch:[82, 186, 255] };
function plateOf(name, m, n, hw, hh){                                  /* outline: the gas is a tall organ pedal, the others are wide with cut corners */
  return name === "gas" ? poly([[m - hw + 9, n - hh + 4], [m + hw - 5, n - hh + 4], [m + hw - 3, n - hh + 10], [m + hw - 4, n + hh - 4], [m - hw + 5, n + hh - 4], [m - hw + 4, n + hh - 12]], 4)
    : poly([[m - hw + 9, n - hh + 4], [m + hw - 9, n - hh + 4], [m + hw - 4, n - hh + 10], [m + hw - 7, n + hh - 4], [m - hw + 7, n + hh - 4], [m - hw + 4, n - hh + 10]], 4); }
function pad(name, deep, label){                                       /* smaller as it goes away from you, and its edge lights up */
  return cached(["pad", name, deep].join(), function(){
    var s = 1 - deep * .022, hw = PAD[name][0] * s, hh = PAD[name][1] * s, W = 82, H = 94, m = W / 2, n = 42, p = new Pic(W, H), f = plateOf(name, m, n, hw, hh), C = TINT[name], i, j;
    p.shadow(f, 3, 9 - deep, 8, .7); if (deep) p.glow(f, C, 7, .25 + deep * .13);
    p.shape(function(x, y){ return f(x, y - 2.500); }, M.dark, { soft:3, flat:.34 }); p.shape(f, M.steel, { soft:3, chrome:1 });
    p.shape(function(x, y){ return f(x, y) + 3; }, trim().body === M.carbon ? M.carbon : M.dark, { soft:3, flat:.32, tex:trim().body === M.carbon ? weave : brush, ink:.5 });
    p.near(function(x, y){ return f(x, y) + 4.5; }, .25, function(x, y, d){ if (d > -.9) this.put(x, y, C, .55 + deep * .09); });
    var hole = function(x, y, r){ p.shape(circ(x, y, r + 1.3), M.steel, { soft:1.300, chrome:1, ink:0 }); p.shape(circ(x, y, r), M.slot, { soft:2, inset:1, flat:.1, ink:0 }); };
    if (name === "gas"){ for (j = 0; j < 4; j++) for (i = -1; i < 2; i++) hole(m + i * hw * .45, n - hh * .66 + j * hh * .33, 2.500); say(p, label, m, n + hh * .62, 17 * s, { c:WHITE, low:GREY }); }
    else { for (i = -2; i < 3; i++) hole(m + i * hw * .31, n - hh * .5, 2.300); for (i = -2; i < 3; i++) hole(m + i * hw * .29, n + hh * .56, 2.300); say(p, label, m, n + 1, 15.5 * s, { c:WHITE, low:GREY }); }
    p.shine(function(x, y){ return Math.max(f(x, y) + 3.500, x + y * .55 - (m + n * .55) + hw * .2); }, n - hh, n + hh, .16); return p.done(); }); }
function drawPedal(name, label){ return function(c, w, h, v){
  var bz = $("biteZone"), C = TINT[name], b0 = 0, b1 = 0; if (name === "clutch" && bz){ b0 = (parseFloat(bz.style.bottom) || 0) / 100; b1 = b0 + (parseFloat(bz.style.height) || 0) / 100; }
  var P = PAD[name], m = (w - 9) / 2, y0 = 8, y1 = h - 4, X = w - 7, lo = y1 - P[1] - 2, hi = 14 + P[1], cy = lo + (hi - lo) * v;
  show(c, cached(["rail", name, w, h].join(), function(){                /* the hinge, a soft shadow behind it, and the slot for the lights */
    var p = new Pic(w, h); p.near(box(m, h / 2 + 4, m - 12, h / 2 - 14, 14), 9, function(x, y, d){ this.put(x, y, [4, 6, 9], .5 * cl((9 - d) / 14, 0, 1)); });
    p.shape(cap(m - 13, 7, m + 13, 7, 4.5), M.steel, { soft:4, chrome:1 }); p.shape(circ(m - 13, 7, 2.2), M.slot, { soft:1, inset:1, ink:0 }); p.shape(circ(m + 13, 7, 2.2), M.slot, { soft:1, inset:1, ink:0 });
    p.shape(box(X + 2.500, h / 2 + 2, 4, h / 2 - 5, 4), M.dark, { soft:1.500, chrome:1, dim:.8 }); p.shape(box(X + 2.500, h / 2 + 2, 2.800, h / 2 - 6.200, 2.800), M.slot, { soft:2, inset:1, flat:.2, ink:0 }); return p.done(); }));
  var n = 18, g0 = h - 7, step = (h - 17) / n; for (var i = 0; i < n; i++){ var a = (i + 1) / n, on = v >= a - .03, zone = b1 > b0 && a > b0 && a - .055 < b1, k = on ? 1 : zone ? .5 : .14; c.fillStyle = "rgb(" + (on || zone ? C : [150, 165, 185]).map(function(q){ return Math.round(q * k); }) + ")"; c.fillRect(X + .5, Math.round((g0 - (i + 1) * step) * Q) / Q + .5, 4, Math.round((step - 1) * Q) / Q); }
  var arm = Math.max(1, cy - 11); [["#020304", 6, 12], ["#4b535e", 5, 10], ["#8b939e", 4, 5], ["#e6eaef", 3, 1.5], ["#1d2127", -3, 2]].forEach(function(q){ c.fillStyle = q[0]; c.fillRect(m - q[1], 10, q[2], arm); });
  /* behind the pedal: it shows once the pedal is up, and slides under it on the way down */
  if (b1 > b0) show(c, cached("bite", function(){ var p = new Pic(34, 14), f = box(17, 7, 16, 6, 6); p.shape(f, M.slot, { soft:2, flat:.3 }); p.lineAt(f, C); say(p, "BITE", 17, 7, 10.5, { c:[190, 232, 255], lit:C }); return p.done(); }), m - 17, cl(g0 - (b0 + b1) / 2 * (h - 17) - 7, 30, h - 15));
  show(c, pad(name, Math.round(v * 5), label), m - 41, cy - 42);
}; }
function drawBrakeLever(c, w, h, v){                                    /* handbrake: the lever swings up while you hold it */
  var on = v > .5; show(c, cached(["hb", v, w, h].join(), function(){
    var p = new Pic(w, h), tr = trim(), px = 13, py = h - 24, a = -.2 - v * .5, dx = Math.cos(a), dy = Math.sin(a), at = function(q){ return [px + dx * q, py + dy * q]; }, e = at(w - 27), g = at(15), b = at(w - 19), body = tr.body === M.carbon || tr.body === M.black ? M.leather : tr.body, all = cap(px, py, b[0], b[1], 7, 9);
    p.near(all, 5, function(x, y, d){ this.put(x, y, [4, 6, 9], .5 * cl((5 - d) / 8, 0, 1)); }); if (on) p.glow(cap(px, py, b[0], b[1], 5, 8), RED, 7, .75); p.shadow(all, 1, 6, 5, .5);
    p.shape(cap(px, py, b[0], b[1], 3.500), M.steel, { soft:3.500, chrome:1 }); p.shape(circ(px, py, 10), tr.rim === M.dark ? M.steel : tr.rim, { soft:2.500, chrome:1 }); p.shape(circ(px, py, 7.2), M.black, { soft:4, flat:.4, tex:grain }); screw(p, px, py);
    p.shape(cap(g[0], g[1], e[0], e[1], 6.500, 8.500), body, { soft:8, flat:.44, pop:1.1, tex:hide, rim:.6 }); for (var q = 17; q < w - 30; q += 4){ var s = at(q); p.rect(s[0] - dy * 3.500, s[1] + dx * 3.500, 2, 1, hue(tr.stitch || "#ff5a44"), .95); }
    [14, w - 27].forEach(function(q, i){ var k = at(q), r = 5.500 + i * 2; p.shape(cap(k[0] + dy * r, k[1] - dx * r, k[0] - dy * r, k[1] + dx * r, 1.900), tr.rim === M.dark ? M.steel : tr.rim, { soft:1.900, chrome:1 }); }); var z = at(w - 24); p.shape(cap(z[0], z[1], b[0], b[1], 4.200), M.red, { soft:4, flat:on ? .66 : .5, pop:1 });
    var lb = box(w / 2, h - 7.500, w / 2 - 1, 7, 7); p.shape(lb, on ? M.red : M.slot, { soft:2.500, flat:on ? .36 : .3 }); p.lineAt(lb, on ? RED : [120, 130, 145], .8); say(p, "HANDBRAKE", w / 2, h - 7.500, 12, { c:WHITE, low:on ? [255, 214, 206] : GREY }); return p.done(); })); }
var ICON = {                                                          /* on a 24 grid, filled unless it starts with "s" and a line width */
  left:"M2.500 12 12 3.500v5h9v7h-9v5z", right:"M21.500 12 12 3.500v5H3v7h9v5z", hazard:"s2.3M12 3.500 22 20.500H2zM12 10l4.400 7.300H7.600z",
  light:"s2.200M13 5.500c5 0 8 2.700 8 6.500s-3 6.500-8 6.500zM2 7h7.500M2 12h7.500M2 17h7.500", horn:"M2 9h5l10-6v18L7 15H2zM19.500 8.500c2.600 2 2.600 5 0 7zM5 16.500h4V21H6.500z", camera:"s2.100M3 7.500h4.500L9.500 4.500h5l2 3H21v12H3zM12 9.600a3.700 3.700 0 1 0 .01 0z",
  sound:"M2 9h4l6-5v16l-6-5H2zM14.500 8.500c2.500 2 2.500 5 0 7l1.300 1.700c4-3.200 4-7.200 0-10.400zM17.800 4.800l-1 1.500c4.300 3.200 4.300 8.200 0 11.400l1 1.500c5.800-4.200 5.800-10.200 0-14.400z", mute:"M2 9h4l6-5v16l-6-5H2zM15.200 8.200l-1.400 1.400 2.400 2.400-2.400 2.400 1.400 1.400 2.400-2.400 2.400 2.400 1.400-1.400-2.400-2.400 2.400-2.400-1.400-1.400-2.400 2.400z",
  wipe:"s2.1M2.500 10C7 4.500 17 4.500 21.500 10L17.500 16.500C14.500 13.800 9.500 13.800 6.500 16.500zM12.500 20.500 7.500 8", menu:"M3 5h18v2.600H3zM3 10.700h18v2.600H3zM3 16.400h18V19H3z", power:"s2.500M12 2.500v9M7 5.800a8 8 0 1 0 10 0" };
/* the same switches in colour, drawn in layers from back to front: [path, colour at the top, colour at the bottom] */
var BLADE = [235, 240, 248], INK = [16, 19, 26], PAINT = {
  camera:[["M2.500 7h4.700l1.800-3h6l1.800 3h4.700v13h-19z", [214, 221, 232], [122, 132, 150]], ["M2.500 10.300h19v2.200h-19z", [255, 92, 72], [214, 48, 38]], ["M12 8a5.700 5.700 0 1 0 .01 0z", INK, INK], ["M12 9.400a4.300 4.300 0 1 0 .01 0z", [98, 190, 255], [28, 92, 200]], ["M10.300 10.600h2.200v2.200h-2.200z", [255, 255, 255], [220, 240, 255]]],
  horn:[["M2 8.700h5.500L16 3v17l-8.500-5.700H2z", [255, 216, 92], [214, 134, 24]], ["M4 14.300h4v6H5z", [196, 120, 28], [150, 84, 16]], ["M14.500 3.800h2.600v15.400h-2.600z", [255, 240, 178], [240, 176, 60]], ["M19 7.500c3 2.500 3 6 0 8.500l1.300 1.600c4.200-3.400 4.200-8.300 0-11.700z", [255, 255, 255], [214, 222, 234]]],
  light:[["M12.500 4.500c6 0 9.500 3 9.500 7.500s-3.500 7.500-9.500 7.500z", [250, 252, 255], [150, 164, 186]], ["M14 7c3.500 0 5.600 2 5.600 5s-2.100 5-5.600 5z", [255, 230, 120], [255, 176, 40]], ["M1.500 5.400h9v2.300h-9zM1.500 10.900h9v2.300h-9zM1.500 16.400h9v2.300h-9z", [120, 220, 255], [52, 150, 240]]],
  wipe:[["M1.500 9.800C7 3 17 3 22.500 9.800L18 18C14.500 15 9.500 15 6 18z", [150, 222, 255], [50, 128, 214]], ["M5 9.200C8 6.600 11 6 13.500 6.200L8.800 13.200 7 13.800z", [226, 246, 255], [168, 220, 250]], ["M11.700 21.500 5.800 7.200l2-.8 6 14.300z", BLADE, [160, 170, 186]], ["M10.800 19.600h4v3h-4z", INK, INK]],
  sound:[["M2 8.700h4.500L12.500 3.500v17l-6-5.200H2z", [240, 244, 250], [140, 150, 168]], ["M2 8.700h2.200v6.600H2z", [150, 160, 178], [98, 108, 126]], ["M14.800 8.400c2.300 2 2.300 5.200 0 7.200l1.300 1.600c3.700-3.200 3.700-7.200 0-10.400zM18 4.700l-1.200 1.500c4.400 3.300 4.400 8.300 0 11.600l1.200 1.500c5.800-4.300 5.800-10.300 0-14.600z", [255, 214, 70], [255, 160, 30]]],
  mute:[["M2 8.700h4.500L12.500 3.500v17l-6-5.200H2z", [200, 206, 216], [112, 122, 140]], ["M15.600 7.800l-1.700 1.700 2.500 2.500-2.500 2.500 1.700 1.700 2.500-2.500 2.500 2.500 1.700-1.700-2.500-2.500 2.500-2.500-1.700-1.700-2.500 2.500z", [255, 104, 84], [214, 40, 32]]],
  hazard:[["M12 2.200 23.200 21.500H.8z", [255, 104, 84], [206, 34, 28]], ["M12 7 19 19H5z", [255, 240, 232], [255, 214, 200]], ["M10.900 10.500h2.200v4.700h-2.200zM10.900 16.200h2.200v1.900h-2.200z", [206, 34, 28], [180, 24, 20]]] };
function painted(p, name, cx, cy, size, k, lit){
  if (lit) p.near(circ(cx, cy, size * .2), size * .6, function(x, y, e){ this.put(x, y, lit, Math.pow(1 - Math.max(0, e) / (size * .6), 2) * .5); });
  PAINT[name].forEach(function(l, i){ var m = stencil(["p", name, i, size].join(), size, size, function(g){ g.scale(size / 24, size / 24); g.fill(new Path2D(l[0]), "evenodd"); }), dim = function(q){ return q * k; };
    if (!i) [[-1, 0], [1, 0], [0, -1], [0, 1.500]].forEach(function(o){ p.mask(m, cx - size / 2 + o[0], cy - size / 2 + o[1], [6, 8, 12], null, .85); }); p.mask(m, cx - size / 2, cy - size / 2, l[1].map(dim), l[2].map(dim)); }); }
function icon(p, name, cx, cy, size, c, low, lit){
  var d = ICON[name], s = /^s([\d.]+)/.exec(d), m = stencil(["i", name, size].join(), size, size, function(g){ g.scale(size / 24, size / 24); var q = new Path2D(s ? d.slice(s[0].length) : d); if (s){ g.lineWidth = +s[1]; g.stroke(q); } else g.fill(q, "evenodd"); });
  if (lit) p.near(circ(cx, cy, size * .2), size * .6, function(x, y, e){ this.put(x, y, lit, Math.pow(1 - Math.max(0, e) / (size * .6), 2) * .5); }); p.mask(m, cx - size / 2 + .5, cy - size / 2 + 1, [0, 0, 0], null, .8); p.mask(m, cx - size / 2, cy - size / 2, c, low); }
var TONE = { wipe:CYAN, left:GREEN, right:GREEN, hazard:RED, light:CYAN, horn:AMBER, camera:WHITE, sound:WHITE, menu:WHITE, power:RED };
function drawSwitch(name){ return function(c, w, h, v){
  var on = v === "1", nm = name === "sound" && on ? "mute" : name, lit = on && name !== "sound" || name === "power", A = name === "camera" || name === "menu" ? AMBER : TONE[name];
  show(c, cached(["sw", nm, w, h, lit].join(), function(){
    var p = new Pic(w, h), t = trim(), cx = w / 2, cy = h / 2 - 1, R = Math.min(w, h) / 2 - 2, wide = name === "menu", f = wide ? box(cx, cy, w / 2 - 2, R, R) : circ(cx, cy, R), In = function(k){ return function(x, y){ return f(x, y) + k; }; }, m = name === "power" ? M.red : t.body === M.tan ? M.tan : M.black;
    p.shadow(f, 0, 3, 4, .55); p.shape(f, t.rim === M.dark ? M.steel : t.rim, { soft:2.600, chrome:1 }); p.fill(In(2.600), [2, 3, 4]); p.fill(In(3.200), A.map(function(q){ return q * (lit ? 1 : .26); })); if (lit) p.glow(In(3.500), A, 5, .8); p.fill(In(4.800), [2, 3, 4]);
    p.shape(In(5.300), m, { soft:on ? 7 : 9, inset:on && nm !== "mute", flat:name === "power" ? .46 : .36, pop:.9, rim:.6, ink:0, tex:t.body === M.carbon && m === M.black ? weave : null }); p.shine(function(x, y){ return Math.max(f(x, y) + 7, y - cy + 2); }, cy - R + 5, cy - 1, on ? .08 : .3);
    var T = TONE[name], top = name === "power" ? WHITE : T.map(function(q){ return Math.min(255, q + (lit ? 80 : 20)); }), low = name === "power" ? [255, 220, 214] : T.map(function(q){ return q * (lit ? 1 : .8); });
    if (wide){ icon(p, "menu", 21, cy, 18, top, low); say(p, "MENU", 55, cy, 19, { c:top, low:low }); } else if (PAINT[nm]) painted(p, nm, cx, cy, Math.min(24, Math.round(R * 1.15)), lit || on ? 1 : .9, lit && T); else icon(p, nm, cx, cy, 20, top, low, lit && name !== "power" && T); return p.done(); }));
}; }
function drawSteer(dir){ return function(c, w, h, v){
  var on = v === "1"; show(c, cached(["st", dir, w, h, on].join(), function(){
    var p = new Pic(w, h), cx = w / 2, cy = h / 2 - 2 + (on ? 2 : 0), t = trim(), hw = w / 2 - 3, hh = h / 2 - 6, X = function(q){ return cx + dir * q * hw; }, rim = t.rim === M.dark ? M.steel : t.rim;
    var f = poly([[X(-.86), cy - hh * .78], [X(.12), cy - hh + 5], [X(.4), cy - hh * .82], [X(.86), cy], [X(.4), cy + hh * .82], [X(.12), cy + hh - 5], [X(-.86), cy + hh * .78], [X(-.62), cy]], 5), In = function(k){ return function(x, y){ return f(x, y) + k; }; };
    p.shadow(f, 1, 5, 5, .6); p.shape(In(0), rim, { soft:3.600, chrome:1 }); p.fill(In(3.400), [2, 3, 4]); if (on) p.glow(In(4), AMBER2, 8, .9); p.shape(In(4.200), t.body, { soft:6, inset:on, flat:on ? .3 : t.flat, tex:t.tex, pop:.9, rim:.5, ink:0 }); p.lineAt(In(6.500), hue(t.stitch || "tint"), .55);
    p.shine(function(x, y){ return Math.max(In(5.500)(x, y), y - cy + 6 + (x - cx) * dir * .25); }, cy - hh, cy, on ? .06 : .16);
    [-.3, .2].forEach(function(o, i){ var s = hh * .34, u = 9 / hw, a = poly([[X(o + .36), cy], [X(o - .02), cy - s], [X(o - .02 - u), cy - s], [X(o + .36 - u), cy], [X(o - .02 - u), cy + s], [X(o - .02), cy + s]], 1.200); p.shadow(a, 1, 2, 3, .7); if (on) p.glow(a, AMBER2, 8, .8); p.shape(a, on ? M.gold : i ? M.red : M.steel, { soft:3, flat:on ? .7 : i ? .6 : .72, pop:.8 }); }); return p.done(); })); }; }
/* ---------------------------------------------------------------------
   5. Starting the engine: a red push button, or a key in a lock
   --------------------------------------------------------------------- */
var starts = {}, turned = function(f, a){ var c = Math.cos(a), s = Math.sin(a); return function(x, y){ x -= 54; y -= 54; return f(54 + x * c + y * s, 54 - x * s + y * c); }; };
function hub(){                                                        /* the knurled ring both of them sit in */
  var p = new Pic(108, 108), t = trim(), rim = t.rim === M.dark ? M.steel : t.rim; p.shadow(circ(54, 54, 47), 0, 4, 6, .7);
  p.shape(circ(54, 53, 50), rim, { soft:4, flat:.5, pop:1, tex:function(x, y, d){ return d > -5 ? Math.sin(Math.atan2(y / Q - 53, x / Q - 54) * 60) > 0 ? .16 : -.26 : 0; } }); p.shape(circ(54, 53, 45), rim, { soft:3, chrome:1 }); p.shape(circ(54, 53, 42), M.slot, { soft:5, inset:1, flat:.22, pop:1.1 }); return p; }
function startButton(down, power, dead){
  var id = ["push", down, power, dead, car.sp[2]].join(); if (starts[id]) return starts[id]; var p = hub(), r = down ? 32 : 33.500, y = down ? 54 : 52.500, f = circ(54, y, r);
  p.shadow(circ(54, y, r), 0, down ? 1 : 4, 6, .8); p.shape(circ(54, y, r + 1), M.steel, { soft:2.500, chrome:1 });
  p.shape(circ(54, y, r - 1.500), dead ? M.black : M.red, { soft:9, flat:down ? .4 : .5, pop:.8, rim:.5, tex:function(a, b){ var q = Math.atan2(b / Q - y, a / Q - 54); return Math.cos(q * 2 + 1.2) * .11 + (hash(0, Math.round(Math.hypot(a / Q - 54, b / Q - y) * 2)) - .5) * .05; } });
  p.lineAt(circ(54, y, r - 9), [255, 150, 130], .35); p.shine(function(a, b){ return Math.max(f(a, b) + 4, Math.hypot((a - 54) / 1.25, b - y + r * .72) - r * .62); }, y - r, y - r * .1, down ? .16 : .42);
  say(p, power ? "ELECTRIC" : "ENGINE", 54, y - 14.500, power ? 11 : 12.500, { c:WHITE, low:[255, 220, 212] }); say(p, power ? "POWER" : "START", 54, y + 1.500, 22, { c:WHITE, low:[255, 226, 220] }); say(p, power ? "ON" : "STOP", 54, y + 17.500, 12.500, { c:WHITE, low:[255, 214, 204] }); return starts[id] = p.done(); }
function keyLock(step, sw){ sw = sw || 0;                                                /* step 0 to 15, OFF 0, ACC 5, ON 10, START 15: how far the key has turned */
  var id = ["key", step, sw, car.sp[2], car.tint].join(); if (starts[id]) return starts[id]; var lockId = "lock" + car.sp[2], q, a = -1.05 + step / 15 * 2.1, t = trim(), rim = t.rim === M.dark ? M.steel : t.rim;
  if (!starts[lockId]){ q = hub(); [["OFF", -1.05, WHITE], ["ACC", -.35, CYAN], ["ON", .35, AMBER], ["START", 1.05, GREEN]].forEach(function(m){ var sx = Math.sin(m[1]), cy = Math.cos(m[1]); q.shape(cap(54 + sx * 24.500, 53 - cy * 24.500, 54 + sx * 27.500, 53 - cy * 27.500, 1.200), [m[2], m[2]], { ink:.5 }); say(q, m[0], 54 + sx * (m[1] > 0 ? 31 : 33.500), 53 - cy * 35, m[1] > 0 ? 9.500 : 10.500, { c:m[2], lit:m[1] > 0 ? GREEN : null }); });
    q.shape(circ(54, 54, 22), rim, { soft:3, chrome:1 }); q.shape(circ(54, 54, 18.500), M.steel, { soft:18, flat:.42, ink:0, tex:function(x, y){ return Math.cos(Math.atan2(y / Q - 54, x / Q - 54) * 2 + .9) * .2; } }); starts[lockId] = q; }
  var p = new Pic(108, 108); p.d.set(starts[lockId].d); p.shape(turned(box(54, 54, 3.500, 15, 1.500), a), M.slot, { soft:2, inset:1, flat:.15 });
  var bow = turned(poly([[49, 34], [59, 34], [63, 40], [61, 58], [58, 73], [50, 73], [47, 58], [45, 40]], 3.500), a), ex = 54 - Math.sin(a) * 15, ey = 54 + Math.cos(a) * 15, ring = function(x, y){ return Math.abs(Math.hypot(x - ex, y - ey - 6) - 6) - 1.100; }, fx = ex + sw * 1.5, fob = box(fx + 1, ey + 23 - Math.abs(sw) * .3, 7.500, 10.500, 3.500);
  p.shadow(bow, 3, 7, 6, .65); p.shape(bow, rim, { soft:2.500, chrome:1 }); p.shape(function(x, y){ return bow(x, y) + 2.300; }, M.black, { soft:6, flat:.36, pop:1.1, tex:grain, rim:.5 }); p.shine(function(x, y){ return Math.max(bow(x, y) + 3.500, x + y - 100); }, 30, 62, .3);
  var badge = turned(circ(54, 46, 6), a); p.shape(badge, rim, { soft:1.600, chrome:1 }); p.shape(turned(circ(54, 46, 4.300), a), M.red, { soft:4, flat:.5, ink:0 }); p.fill(turned(poly([[55.500, 42.500], [51.700, 46.600], [53.800, 46.600], [52.700, 49.700], [56.400, 45.300], [54.300, 45.300]]), a), WHITE);
  p.shape(turned(circ(54, 68, 2.800), a), M.slot, { soft:1, inset:1, flat:.1 }); p.shape(ring, M.steel, { soft:1.100, chrome:1 }); p.shadow(fob, 2, 4, 4, .5); p.shape(fob, t.body === M.tan ? M.tan : M.red, { soft:4, flat:.44, tex:hide, rim:.5 }); for (q = 0; q < 4; q++){ p.rect(fx - 4, ey + 15.500 + q * 4.500, 1, 2.500, WHITE, .85); p.rect(fx + 5.500, ey + 15.500 + q * 4.500, 1, 2.500, WHITE, .85); } say(p, "LP", fx + 1.200, ey + 23, 9, { c:WHITE }); return starts[id] = p.done(); }
/* called by drawStart in 96c2 every frame while the engine is off */
function start(cv, c, o){
  if (cv.width !== 108 * Q){ cv.width = cv.height = 108 * Q; } var down = o.turn > .4, beat = .55 + .45 * Math.sin(o.now / 330), step = Math.round(cl(o.turn, 0, 1) * 15), sw = o.run ? Math.round(Math.sin(o.now / 260) * (1.2 + Math.abs(S.steer || 0) * 2.5)) : 0, k = [o.run, sw, o.push, o.push ? down : step, o.dead, o.power, o.crank, o.push || o.crank ? Math.round(o.now / 45) : o.run ? 0 : Math.round(beat * 8), car.sp[2]].join(); if (k === cv._k) return; cv._k = k;
  c.setTransform(Q, 0, 0, Q, 0, 0); c.imageSmoothingEnabled = false; c.clearRect(0, 0, 108, 108); show(c, o.push ? startButton(down, o.power, o.dead) : keyLock(step, sw));
  /* ring of lights: breathes red while it waits, chases green while it cranks */
  var n = 44, C = o.crank || o.run ? GREEN : o.dead ? [90, 98, 110] : o.push ? RED : AMBER2, r = o.push ? 38.700 : 47.500, spin = o.now / 700 % 1; for (var i = 0; i < n; i++){ var a = i / n * Math.PI * 2 - Math.PI / 2, e = o.crank ? Math.pow(1 - ((spin - i / n + 2) % 1), 2) : o.dead ? .3 : o.run ? .6 : .3 + .7 * beat; if (!o.push && !o.crank && i % 2) continue; var x = Math.round((54 + Math.cos(a) * r - 1.5) * Q) / Q, y = Math.round((53 + Math.sin(a) * r - 1.5) * Q) / Q; c.fillStyle = "rgba(" + C + "," + (e * .28).toFixed(2) + ")"; c.fillRect(x - 1.5, y - 1.5, 6, 6); c.fillStyle = "rgba(" + C + "," + (.15 + e * .85).toFixed(2) + ")"; c.fillRect(x, y, 3, 3); if (e > .6){ c.fillStyle = "rgba(255,255,255,.55)"; c.fillRect(x + 1, y + 1, 1, 1); } }
}
var plain = function(c, w, h){ show(c, cached(["pl", w, h].join(), function(){ return panel(w, h, { r:9, plain:1 }).done(); })); };

function tick(){
  requestAnimationFrame(tick); if (document.body.classList.contains("ui-home")) return;
  for (var i = 0, made = 0; i < parts.length && made < 4; i++){ var p = parts[i], a = p.alt && body.contains("cd-look") ? p.alt : p, v = String(a.state()); if (p.key && p.v === v && --p.wait > 0) continue; var w = p.el.offsetWidth, h = p.el.offsetHeight; p.v = v; p.wait = 20; if (!w || !h) continue; var k = w + "/" + h + "/" + v; if (k === p.key) continue; p.key = k; made++;      /* a few a frame, so a new car never causes a hitch */
    if (p.c.width !== w * Q || p.c.height !== h * Q){ p.c.width = w * Q; p.c.height = h * Q; } p.x.setTransform(Q, 0, 0, Q, 0, 0); p.x.clearRect(0, 0, w, h); p.x.imageSmoothingEnabled = false; a.draw(p.x, w, h, p.num || a.num ? +v : v); }
}
function fresh(){ masks = {}; knobs = {}; base = {}; grips = {}; starts = {}; dirty(); var r = window.__realism; if (r && r.redraw) r.redraw(); }
addEventListener("DOMContentLoaded", function(){
  var press = function(id){ return function(){ return $(id).getAttribute("aria-pressed") === "true" ? 1 : 0; }; }, held = {};
  [["Clutch", "clutch"], ["Brake", "brake"], ["Gas", "gas"]].forEach(function(q){ var el = $("pedal" + q[0]), t = el.querySelector(".thumb"); part(el, drawPedal(q[1], q[0].toUpperCase()), function(){ return cl(Math.round((parseFloat(t.style.bottom) || 0) / 2) / 50, 0, 1); }, 1); });
  var hb = 0; part($("stageBrake"), drawBrakeLever, function(){ var to = S.handbrake ? 1 : 0; hb += cl(to - hb, -.17, .17); if (Math.abs(to - hb) < .02) hb = to; return Math.round(hb * 6) / 6; }, 1);
  [["steerLeft", -1], ["steerRight", 1]].forEach(function(q){ part($(q[0]), drawSteer(q[1]), function(){ return S.steerBtn === q[1] ? 1 : 0; }); });
  if ($("hudWipe")) part($("hudWipe"), drawSwitch("wipe"), press("hudWipe")); part($("sigLeftBtn"), drawSwitch("left"), press("sigLeftBtn")); part($("sigRightBtn"), drawSwitch("right"), press("sigRightBtn")); part($("hazardPadBtn"), drawSwitch("hazard"), press("hazardPadBtn")); if ($("hudLights")) part($("hudLights"), drawSwitch("light"), press("hudLights"));
  [["hudHorn", "horn"], ["uiCameraBtn", "camera"], ["uiMenuBtn", "menu"]].forEach(function(q){ var b = $(q[0]); if (!b) return; ["pointerdown", "pointerup", "pointercancel", "pointerleave"].forEach(function(t){ b.addEventListener(t, function(){ held[q[0]] = t === "pointerdown" ? 1 : 0; }); }); part(b, drawSwitch(q[1]), function(){ return held[q[0]] || 0; }); });
  part($("uiSoundBtn"), drawSwitch("sound"), function(){ return S.sound === false ? 1 : 0; }); part($("startBtn"), drawSwitch("power"), function(){ return $("startBtn").classList.contains("on") ? 0 : 2; });
  [$("hudNos"), $("shiftUp"), $("shiftDown")].forEach(function(b){ part(b, plain, function(){ return 0; }); });
  document.body.classList.add("ctl-on"); if (document.fonts && document.fonts.load) document.fonts.load('italic 800 16px "Barlow Race"', "BRAKE 123").then(fresh, fresh); tick();
});
window.CONTROLS = { lever:lever, start:start, fresh:fresh, dirty:dirty, parts:parts, kit:{ Q:Q, M:M, Pic:Pic, L:L, cl:cl, box:box, circ:circ, cap:cap, poly:poly, any:any, say:say, icon:icon, painted:painted, hasPaint:function(n){ return !!PAINT[n]; }, screw:screw, trim:trim, hue:hue, PLATE:PLATE, cached:cached, show:show, WHITE:WHITE, GREY:GREY, AMBER:AMBER, AMBER2:AMBER2, RED:RED, GREEN:GREEN, CYAN:CYAN,
  hide:hide, grain:grain, weave:weave, brush:brush, woody:woody, car:function(){ return car; }, bite:function(){ var z = $("biteZone"), a = z ? (parseFloat(z.style.bottom) || 0) / 100 : 0; return [a, a + (z ? (parseFloat(z.style.height) || 0) / 100 : 0)]; } } };
})();
