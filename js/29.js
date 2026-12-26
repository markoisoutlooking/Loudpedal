
/* =====================================================================
   THE SHOP IN DETAILED PIXEL ART. The room, the light in it, what is
   outside its windows, the lift, the mechanic and the cars.
   Pictures come from SHOP_PICS (96h3z). Outside and the light follow
   the time and weather picked in the game (S.cond).
   IX, IY are places on the room picture, 1920 x 640; its things stand
   on the line FLOOR.
   ===================================================================== */
window.SHOP_ROOM = (function(){
"use strict";
var TAU = Math.PI * 2, FLOOR = 455, IW = 1920, IH = 640, P = window.SHOP_PICS, pics = {}, KS = new WeakMap();
function kit(c){ var k = KS.get(c); if (!k) KS.set(c, k = engKit(c)); return k; }
function scale(c){ return Math.max(.2, c.getTransform().a); }
function mk(w, h){ var c = document.createElement("canvas"); c.width = Math.max(1, Math.round(w)); c.height = Math.max(1, Math.round(h)); return c; }
function img(n){ var i = pics[n]; if (!i){ i = pics[n] = new Image(); i.src = P[n]; } return i.complete && i.naturalWidth ? i : null; }
function add(c, fn){ c.save(); c.globalCompositeOperation = "lighter"; fn(); c.restore(); }
/* decode the pictures while nothing else is going on, so the first visit does not wait */
setTimeout(function(){ ["atlas", "room", "day", "night", "store"].forEach(img); }, 2500);

/* ---------- the time and weather picked in the game ---------- */
function sky(){ var k = S.cond; if (k === "cycle"){ var p = ((S.time || 0) % 240) / 240; k = p < .38 ? "day" : p < .52 ? "sunset" : p < .86 ? "night" : "sunset"; } return LIGHT[k] ? k : "day"; }
/* room: light that is everywhere; lamp: how much the lamps matter; sun: light through the door; thing: light on cars and people */
var LIGHT = {
  day:    { room:"#f1f3f8", lamp:.10, sun:["255,244,214", .30], thing:"#ffffff" }, desert:{ room:"#f8efe2", lamp:.10, sun:["255,232,184", .34], thing:"#fff8ee" },
  sunset: { room:"#b28c94", lamp:.42, sun:["255,150,80", .34], thing:"#f3d6cc" },  night: { room:"#363f64", lamp:.86, sun:["110,140,220", .07], thing:"#b4bbd8" },
  rain:   { room:"#97a3b4", lamp:.46, sun:["190,210,230", .10], thing:"#d9dfe8" }, storm: { room:"#59647c", lamp:.70, sun:["150,170,200", .06], thing:"#bfc6d8" },
  snow:   { room:"#cbd5e4", lamp:.26, sun:["225,238,255", .22], thing:"#eef2fa" }, fog:   { room:"#a9b3ba", lamp:.40, sun:["215,225,228", .16], thing:"#dfe4e8" } };

/* ---------- what is outside, 1536 x 512 ---------- */
var out = null, outKey = "";
function outside(){
  var k = sky(), im = img(k === "night" ? "night" : "day"); if (!im) return null; if (outKey === k) return out; outKey = k; out = mk(1536, 512); var c = out.getContext("2d"), g, fill = function(op, f, a, y0, y1){ c.globalCompositeOperation = op; c.globalAlpha = a; c.fillStyle = f; c.fillRect(0, y0 || 0, 1536, (y1 || 512) - (y0 || 0)); c.globalAlpha = 1; c.globalCompositeOperation = "source-over"; }, lin = function(l){ g = c.createLinearGradient(0, 0, 0, 512); l.forEach(function(q){ g.addColorStop(q[0], q[1]); }); return g; }; c.drawImage(im, 0, 0, 1536, 512);
  if (k === "sunset"){ fill("saturation", "#808080", .55); fill("multiply", lin([[0, "#6a4a92"], [.28, "#e0707a"], [.46, "#ffb566"], [.60, "#a8627a"], [1, "#6a4860"]]), 1); g = c.createRadialGradient(1180, 228, 6, 1180, 228, 420); g.addColorStop(0, "rgba(255,244,200,1)"); g.addColorStop(.07, "rgba(255,214,130,.85)"); g.addColorStop(1, "rgba(255,120,60,0)"); fill("lighter", g, .75); }
  if (k === "rain" || k === "storm"){ fill("saturation", "#808080", .75); fill("multiply", k === "rain" ? lin([[0, "#7d8996"], [.5, "#b4bfc8"], [1, "#7c8791"]]) : lin([[0, "#323a4a"], [.5, "#6d7888"], [1, "#454e5c"]]), 1); }
  if (k === "snow"){ fill("saturation", "#808080", .7); fill("screen", "#c3cfdf", .55); fill("screen", lin([[0, "rgba(255,255,255,0)"], [.62, "rgba(255,255,255,0)"], [.72, "rgba(255,255,255,.75)"], [1, "rgba(255,255,255,.55)"]]), 1); }
  if (k === "fog") fill("source-over", lin([[0, "rgba(190,202,206,.72)"], [.45, "rgba(208,216,218,.93)"], [1, "rgba(196,206,208,.62)"]]), 1);
  if (k === "desert") fill("multiply", "#ffe2b4", .8); return out;
}
/* the holes in the room picture, and which bit of outside is seen through each */
var HOLES = [[36, 82, 390, 68, 60, 176, 408, 71], [522, 82, 369, 68, 560, 176, 386, 71], [1385, 118, 389, 264, 880, 132, 554, 376]];

/* ---------- the room with its light on, 1920 x 640, once for every kind of light ---------- */
var lit = null, litKey = "", tint = null, tintKey = "";
var LAMPS = [185, 687, 1115, 1550];
function room(){
  var im = img("room"), k = sky(), o = outside(); if (!im || !o) return null; if (litKey === k) return lit; litKey = k; var L = LIGHT[k], c, m, g, A = "rgba(255,238,206,"; lit = lit || mk(IW, IH); c = lit.getContext("2d"); c.globalCompositeOperation = "copy"; c.drawImage(im, 0, 0); c.globalCompositeOperation = "source-over";
  /* how much light falls where */
  var lm = mk(480, 160); m = lm.getContext("2d"); m.scale(.25, .25); m.fillStyle = L.room; m.fillRect(0, 0, IW, IH); m.globalCompositeOperation = "lighter";
  LAMPS.forEach(function(x){ m.save(); m.beginPath(); m.moveTo(x - 90, 30); m.lineTo(x + 90, 30); m.lineTo(x + 330, IH); m.lineTo(x - 330, IH); m.clip(); g = m.createLinearGradient(0, 30, 0, IH); g.addColorStop(0, A + L.lamp * .8 + ")"); g.addColorStop(.6, A + L.lamp * .42 + ")"); g.addColorStop(1, A + L.lamp * .14 + ")"); m.fillStyle = g; m.fillRect(0, 0, IW, IH); m.restore(); g = m.createRadialGradient(x, 60, 10, x, 60, 420); g.addColorStop(0, A + L.lamp * .7 + ")"); g.addColorStop(1, A + "0)"); m.fillStyle = g; m.fillRect(0, 0, IW, IH); });
  g = m.createRadialGradient(1130, 190, 20, 1130, 190, 330); g.addColorStop(0, "rgba(255,196,120," + L.lamp * .9 + ")"); g.addColorStop(1, "rgba(255,170,90,0)"); m.fillStyle = g; m.fillRect(760, 0, 740, IH);
  c.imageSmoothingEnabled = true; c.imageSmoothingQuality = "high"; c.globalCompositeOperation = "multiply"; c.filter = "blur(6px)"; c.drawImage(lm, 0, 0, IW, IH); c.filter = "none"; c.globalCompositeOperation = "destination-in"; c.drawImage(im, 0, 0);
  /* the lamps themselves and the counter's lights stay bright */
  add(c, function(){ LAMPS.forEach(function(x){ g = c.createRadialGradient(x, 36, 2, x, 36, 170); g.addColorStop(0, A + (.30 + L.lamp * .4) + ")"); g.addColorStop(1, A + "0)"); c.save(); c.translate(0, 36); c.scale(1, .42); c.translate(0, -36); c.fillStyle = g; c.fillRect(x - 170, -140, 340, 350); c.restore(); }); });
  /* daylight lies on the floor under the door, and the floor shows the view upside down */
  c.save(); c.beginPath(); c.moveTo(1375, 384); c.lineTo(1785, 384); c.lineTo(1860, 600); c.lineTo(1330, 600); c.clip(); c.globalAlpha = .26; c.globalCompositeOperation = "screen"; c.translate(0, 764); c.scale(1, -.9); c.drawImage(o, 880, 132, 554, 376, 1385, 118 + 285, 389, 264); c.restore();
  add(c, function(){ var s = L.sun; [[1387, 1772, 380, -560, 1.0], [40, 420, 380, 210, .55], [526, 888, 380, 210, .55]].forEach(function(q, i){ g = c.createLinearGradient(0, 384, 0, 640); g.addColorStop(0, "rgba(" + s[0] + "," + s[1] * q[4] + ")"); g.addColorStop(1, "rgba(" + s[0] + ",0)"); c.fillStyle = g; for (var n = 0; n < (i ? 3 : 1); n++){ var W = q[1] - q[0], a = i ? q[0] + n * W / 3 + 6 : q[0], b = i ? a + W / 3 - 14 : q[1], sh = i ? 150 : -330; c.beginPath(); c.moveTo(a + (i ? 40 : 0), 388); c.lineTo(b + (i ? 40 : 0), 388); c.lineTo(b + sh, 640); c.lineTo(a + sh - (i ? 0 : 90), 640); c.fill(); } }); });
  return lit;
}
/* ---------- what the pump guy and the shop guy wear. The p_ pieces come in red and navy; dress() recolors them and adds the rest ---------- */
var WEAR = "race", SHEET = 738, sheets = {}, OUTFIT = {
  driver:{ shirt:"#24272e", trim:"#c9342a", pants:"#3a4a63", boots:"#e6e2d8", cap:"#3a271b", beanie:1, bare:1, sleeve:1, band:"#c9342a" },          /* the player */
  crew:  { shirt:"#e8741c", trim:"#eceadc", pants:"#2c3a55", boots:"#3b3026", cap:"#e8741c", brim:"#c45a10", stripe:"#eef0c4", sleeve:1 },   /* roadside help */
  red:   null,
  race:  { shirt:"#2b2f38", trim:"#ffc82e", pants:"#2b2f38", boots:"#3a3d44", cap:"#23262d", brim:"#ffc82e", stripe:"#ffc82e", headset:1 },
  old:   { shirt:"#5f7f9c", trim:"#d8d3c4", pants:"#5f7f9c", boots:"#6d4527", cap:"#7a5a38", brim:"#7a5a38", hair:"#b9b6b0", beard:1, sleeve:1 },
  street:{ shirt:"#7b828c", trim:"#eceef1", pants:"#6f93bd", boots:"#eef0f2", cap:"#e8641c", beanie:1, sleeve:1, shades:1 } };
function dress(im, who){                                       /* only the rows of the sheet with people on them, SHEET is where they start */
  if (sheets[who]) return sheets[who]; var o = OUTFIT[who], cv = sheets[who] = mk(im.naturalWidth, im.naturalHeight - SHEET), c = cv.getContext("2d", { willReadFrequently:true }), rgb = function(h){ return [1, 3, 5].map(function(i){ return parseInt(h.substr(i, 2), 16); }); }; c.drawImage(im, 0, -SHEET); if (!o) return cv;
  Object.keys(P.at).filter(function(n){ return /^p_/.test(n) && !/mask|torch|wrench|rag/.test(n); }).forEach(function(n){
    var q = [P.at[n][0], P.at[n][1] - SHEET, P.at[n][2], P.at[n][3]], w = q[2], h = q[3], D = c.getImageData(q[0], q[1], w, h), d = D.data, far = /2$/.test(n) ? .72 : 1, kind = n.replace(/2$/, "").slice(2), x, y, i, r, g, b, v, put = function(col, v, floor){ col = rgb(col); d[i] = Math.min(255, col[0] * v + (floor || 0)); d[i + 1] = Math.min(255, col[1] * v + (floor || 0)); d[i + 2] = Math.min(255, col[2] * v + (floor || 0)); };
    for (y = 0; y < h; y++) for (x = 0; x < w; x++){
      i = (y * w + x) * 4; if (d[i + 3] < 8) continue; r = d[i]; g = d[i + 1]; b = d[i + 2]; v = Math.max(r, g, b); var red = r > 52 && r > g * 1.95 && r > b * 1.7, cream = v > 105 && r < g * 1.25 && r >= b, skin = !red && r > 60 && r > g * 1.18 && g > b * 1.05, dark = v < 40;
      if (kind === "head"){
        if (y < 38 && red){ var peak = x > 57 && y > 21; if (o.beanie && x > 61){ d[i + 3] = 0; continue; } put(peak ? o.brim || o.cap : o.cap, v / 178); if (o.bare){ var hs = pxHash(Math.floor(x * .8 - y * .5) * 3.1); put(o.cap, .55 + hs * .75 + (y < 9 ? .35 : 0)); } else if (o.beanie && y > 22) put(o.cap, v / 178 * ((x >> 1) % 2 ? 1.12 : .84)); }
        else if (o.beanie && y < 36 && x > 61) d[i + 3] = 0;
        else if (y < 30 && cream) put(o.bare ? o.cap : o.trim, o.bare ? .9 : v / 228);
        else if (o.hair && !skin && v < 82 && x < 36 && y > 26 && v > 16) put(o.hair, .35 + v / 74);
        else if (o.beard && skin && y > 49 && x > 30 + Math.max(0, 56 - y) * 1.2 && x < 63 && y < 75 && !(y > 59 && y < 62 && x > 52)) { var e = Math.min(1, (y - 49) / 7); if (y < 56 && x > 47) continue; var z = pxHash(x * 3.7 + y * 11.3); put(o.hair, (.62 + v / 520 + z * .24) * (.8 + .2 * e)); }
      }
      else if (kind === "boot"){ if (!dark) put(o.boots, Math.pow(v / 100, .8) * far / .95); }
      else if (kind === "torso" || kind === "upper"){ if (red) put(o.shirt, v / 176 * (far < 1 ? 1 : 1)); else if (cream) put(o.trim, v / 228); else if (o.sleeve && kind === "upper" && skin) put(o.shirt, v / 236); }
      else if (kind === "fore" || kind === "fist"){ if (o.sleeve && skin && y < h * .60) put(o.shirt, v / 236 * (y > h * .54 ? .72 : 1)); }
      else if (v > 26 && !(kind === "hip" && y < 15)) put(o.pants, v / 66 * (o.pants === "#2b2f38" ? 1.1 : .92));
    }
    c.putImageData(D, q[0], q[1]); c.save(); c.beginPath(); c.rect(q[0], q[1], w, h); c.clip(); c.translate(q[0], q[1]); c.globalCompositeOperation = "source-atop"; var F = function(col, pts){ c.fillStyle = col; c.beginPath(); pts.forEach(function(p, i){ c[i ? "lineTo" : "moveTo"](p[0], p[1]); }); c.closePath(); c.fill(); };
    if (o.stripe){ c.globalAlpha = far < 1 ? .6 : .92; if (kind === "torso"){ F(o.stripe, [[2, 88], [80, 76], [80, 83], [3, 96]]); F("#f3f4f6", [[3, 98], [80, 85], [80, 87], [3, 101]]); } if (kind === "thigh") F(o.stripe, [[30, 0], [35, 0], [33, 136], [28, 136]]); if (kind === "shin") F(o.stripe, [[19, 0], [24, 0], [22, 107], [17, 107]]); c.globalAlpha = 1; }
    if (o.band && far === 1 || o.band && kind === "upper"){ c.globalAlpha = .95; if (kind === "torso"){ F(o.band, [[2, 70], [80, 58], [80, 66], [2, 79]]); F("#e9ebee", [[2, 81], [80, 68], [80, 70], [2, 84]]); c.fillStyle = "rgba(210,215,222,.7)"; c.fillRect(75, 22, 1.4, 118); } if (kind === "upper") F(o.band, [[30, 0], [36, 0], [35, 97], [30, 97]]); c.globalAlpha = 1; }
    if (kind === "torso" && who === "street"){ c.fillStyle = "rgba(20,24,30,.55)"; c.fillRect(40, 96, 38, 1.5); c.fillStyle = "#eceef1"; c.fillRect(66, 26, 1.6, 26); c.fillRect(71, 26, 1.6, 22); }
    if (kind === "torso" && who === "old"){ c.fillStyle = "rgba(24,30,40,.75)"; c.fillRect(77, 20, 1.2, 120); }
    c.globalCompositeOperation = "source-over";
    if (kind === "head" && o.headset){ c.strokeStyle = "#0b0d11"; c.lineWidth = 6; c.beginPath(); c.moveTo(27, 42); c.quadraticCurveTo(24, 16, 34, 2); c.stroke(); c.strokeStyle = "#59626e"; c.lineWidth = 3; c.stroke(); c.fillStyle = "#0b0d11"; c.beginPath(); c.ellipse(28, 45, 10, 12, 0, 0, 7); c.fill(); c.fillStyle = "#ffc82e"; c.beginPath(); c.ellipse(28, 45, 7.6, 9.6, 0, 0, 7); c.fill(); c.fillStyle = "#23262d"; c.beginPath(); c.ellipse(28, 45, 4.6, 6.4, 0, 0, 7); c.fill(); c.strokeStyle = "#0b0d11"; c.lineWidth = 2.6; c.beginPath(); c.moveTo(31, 54); c.quadraticCurveTo(42, 68, 59, 62); c.stroke(); c.fillStyle = "#0b0d11"; c.beginPath(); c.ellipse(60, 61.5, 4, 2.8, 0, 0, 7); c.fill(); }
    if (kind === "head" && o.shades){ c.fillStyle = "#0b0d11"; c.fillRect(30, 38, 24, 2.4); F("#0b0d11", [[46, 36], [63, 36], [62, 45], [57, 47], [49, 46]]); F("#3b6f9a", [[49, 38], [56, 38], [52, 44], [50, 44]]); }
    c.restore();
  });
  return cv;
}
/* people in an outfit, in the light of the room; bright: as painted, for places that light things themselves */
var lits = {};
function people(who, bright){ var im = img("atlas"), k = sky(), id = who; if (!im) return null; var cv = dress(im, who); if (bright || LIGHT[k].thing === "#ffffff") return cv; var v = lits[id] || (lits[id] = mk(cv.width, cv.height)); if (v.sky === k) return v; v.sky = k; var c = v.getContext("2d"); c.globalCompositeOperation = "copy"; c.drawImage(cv, 0, 0); c.globalCompositeOperation = "multiply"; c.fillStyle = LIGHT[k].thing; c.fillRect(0, 0, v.width, v.height); c.globalCompositeOperation = "destination-in"; c.drawImage(cv, 0, 0); return v; }
/* every part, person and tool in the same light */
function atlas(){ var im = img("atlas"), k = sky(); if (!im) return null; if (tintKey === k) return tint; tintKey = k; tint = tint || mk(im.naturalWidth, im.naturalHeight); var c = tint.getContext("2d"); c.globalCompositeOperation = "copy"; c.drawImage(im, 0, 0); if (LIGHT[k].thing !== "#ffffff"){ c.globalCompositeOperation = "multiply"; c.fillStyle = LIGHT[k].thing; c.fillRect(0, 0, tint.width, tint.height); c.globalCompositeOperation = "destination-in"; c.drawImage(im, 0, 0); } c.globalCompositeOperation = "source-over"; return tint; }
/* draw one thing from the atlas: x is its middle, y its foot, h its height */
function put(c, n, x, y, h, flip, bright){ var a = bright ? img("atlas") : atlas(), q = P.at[n]; if (!a || !q) return 0; var w = q[2] * h / q[3]; c.imageSmoothingEnabled = true; c.imageSmoothingQuality = "high"; if (flip){ c.save(); c.translate(x, 0); c.scale(-1, 1); c.drawImage(a, q[0], q[1], q[2], q[3], -w / 2, y - h, w, h); c.restore(); } else c.drawImage(a, q[0], q[1], q[2], q[3], x - w / 2, y - h, w, h); return w; }

/* ---------- the room on the screen: the part of the picture from x0 to x1 fills the width, its floor line on gy ---------- */
var V = null;
function fit(w, gy, x0, x1){ x0 = x0 || 0; x1 = x1 || IW; var s = w / (x1 - x0), ox = -x0 * s, oy = gy - FLOOR * s; return { s:s, w:w, gy:gy, x:function(v){ return v * s + ox; }, y:function(v){ return v * s + oy; } }; }
var NIGHTCAR = { t:0 };
function back(c, w, h, gy, dark, x0, x1, t){
  V = fit(w, gy, x0, x1); var r = room(), o = outside(), s = V.s; c.fillStyle = "#101216"; c.fillRect(0, 0, w, h); if (!r) return V; c.imageSmoothingEnabled = true; c.imageSmoothingQuality = "high"; var k = sky();
  HOLES.forEach(function(q, i){ var X = V.x(q[0]), Y = V.y(q[1]), W = q[2] * s, H = q[3] * s; if (X > w || X + W < 0) return; c.save(); c.beginPath(); c.rect(X, Y, W, H); c.clip(); c.drawImage(o, q[4], q[5], q[6], q[7], X, Y, W, H); weather(c, X, Y, W, H, k, t || 0, i); c.restore(); });
  var top = V.y(0), end = V.y(IH); c.drawImage(r, V.x(0), top, IW * s, IH * s);
  if (top > 0){ var cg = c.createLinearGradient(0, 0, 0, top); cg.addColorStop(0, "#0b0c10"); cg.addColorStop(1, "#1a1c21"); c.fillStyle = cg; c.fillRect(0, 0, w, top + 1); for (var i = 1; i * 46 * s * 2 < top; i++){ var by = top - i * 92 * s; c.fillStyle = "#262a31"; c.fillRect(0, by, w, 14 * s); c.fillStyle = "#3a4049"; c.fillRect(0, by, w, 2 * s); c.fillStyle = "#07080b"; c.fillRect(0, by + 14 * s, w, 3 * s); } } if (end < h) c.drawImage(r, 0, 610, IW, 30, V.x(0), end - 1, IW * s, h - end + 2);
  if (dark){ c.fillStyle = "rgba(8,11,17," + dark + ")"; c.fillRect(0, 0, w, h); } return V;
}
/* rain, snow, stars, lightning and the cars that pass by the door */
function weather(c, X, Y, W, H, k, t, i){
  var n, a, b;
  if (i === 2){ var trip = t % 9 / 3.2, way = Math.floor(t / 9) % 2; if (trip < 1.15){ var id = (Math.floor(t / 9) * 7) % BODIES.length, L = W * .34, q = car(L * scale(c), { i:id, paint:["#c22d25", "#dfe6ee", "#2f6db3", "#e8b62c", "#3a414b"][id % 5], lit:k === "night" || k === "storm" || k === "rain", far:1 }), z = L / q.cv.width, px = way ? X + W - trip * (W + L) : X - L + trip * (W + L); c.save(); if (way){ c.translate(px + L, 0); c.scale(-1, 1); c.translate(-px, 0); px = px; } c.drawImage(q.cv, px, Y + H * .985 - q.h * z, L, q.cv.height * z); if (k === "night") add(c, function(){ var g = c.createRadialGradient(px + L, Y + H * .9, 1, px + L, Y + H * .9, L * .6); g.addColorStop(0, "rgba(255,240,200,.65)"); g.addColorStop(1, "rgba(255,240,200,0)"); c.fillStyle = g; c.fillRect(px + L * .4, Y, L * 1.2, H); }); c.restore(); } }
  if (k === "night") add(c, function(){ for (n = 0; n < 16; n++){ a = pxHash(n * 3 + i * 50); b = pxHash(n * 7 + i * 31); c.fillStyle = "rgba(" + (i < 2 || b < .5 ? "225,235,255," : "255,214,140,") + (.5 + .5 * Math.sin(t * (1 + a * 3) + n)) * .8 + ")"; c.fillRect(X + a * W, Y + (i < 2 ? b * H * .6 : b < .5 ? b * H * .5 : H * (.50 + b * .16)), 1, 1); } });
  if (k === "rain" || k === "storm"){ c.strokeStyle = "rgba(205,222,240,.55)"; c.lineWidth = .7; c.beginPath(); for (n = 0; n < W / 2.6; n++){ a = pxHash(n + i * 97) * W * 1.1; b = (pxHash(n * 5) + t * (2.1 + pxHash(n) * .8)) % 1; c.moveTo(X + a - b * 5, Y + b * H * 1.1 - 6); c.lineTo(X + a - b * 5 - 1.4, Y + b * H * 1.1 + 2); } c.stroke(); }
  if (k === "storm" && t % 7 < .5 && pxHash(Math.floor(t * 18)) > .45){ c.fillStyle = "rgba(225,235,255,.6)"; c.fillRect(X, Y, W, H); }
  if (k === "snow"){ c.fillStyle = "rgba(255,255,255,.95)"; for (n = 0; n < W / 3; n++){ a = pxHash(n + i * 61); b = (pxHash(n * 9) + t * (.10 + a * .10)) % 1; c.fillRect(X + ((a * W + Math.sin(t + n) * 4) % W), Y + b * H, 1.3, 1.3); } }
}
/* ---------- what moves in the room: light, dust, the fan ---------- */
function live(c, w, h, gy, t, soft){
  if (!V || !lit) return; var k = sky(), L = LIGHT[k], K = kit(c), s = V.s, a = soft || 1, i;
  add(c, function(){ LAMPS.forEach(function(x, n){ var X = V.x(x), Y = V.y(40); if (X < -80 || X > w + 80) return; var on = n === 1 && t % 11 < .5 && pxHash(Math.floor(t * 20)) > .5 ? 0 : 1; c.globalAlpha = a * on * (.06 + L.lamp * .20); c.fillStyle = K.lin(0, Y, 0, gy + 16, ["rgba(255,244,218,1)", "rgba(255,240,210,.25)", "rgba(255,240,210,0)"]); c.beginPath(); c.moveTo(X - 82 * s, Y); c.lineTo(X + 82 * s, Y); c.lineTo(X + 230 * s, gy + 16); c.lineTo(X - 230 * s, gy + 16); c.fill(); });
    /* sunbeams with dust in them */
    c.globalAlpha = a * L.sun[1] * (.7 + .1 * Math.sin(t * .4)); [[40, 420], [526, 888]].forEach(function(q){ for (i = 0; i < 3; i++){ var W = (q[1] - q[0]) / 3, x = V.x(q[0] + i * W + 8), e = V.x(q[0] + (i + 1) * W - 8), y = V.y(84), y1 = V.y(520); if (e < 0 || x > w) continue; c.fillStyle = K.lin(0, y, 0, y1, ["rgba(" + L.sun[0] + ",.55)", "rgba(" + L.sun[0] + ",0)"]); c.beginPath(); c.moveTo(x, y); c.lineTo(e, y); c.lineTo(e + 150 * s, y1); c.lineTo(x + 150 * s, y1); c.fill(); } }); c.globalAlpha = a;
    for (i = 0; i < 36; i++){ var p = (pxHash(i) + t * (.004 + pxHash(i + 40) * .010)) % 1, v = (pxHash(i + 9) + t * .012 * (1 + pxHash(i + 3))) % 1; c.fillStyle = "rgba(255,240,206," + (.34 * Math.sin(v * Math.PI)).toFixed(2) + ")"; c.fillRect(p * w + Math.sin(t * .5 + i) * 6, gy * (.1 + v * .9), 1, 1); } });
  /* the wall fan turns */
  var FX = V.x(1866), FY = V.y(235), R = 34 * s; if (FX < w + 40 && FX > -40){ c.save(); c.beginPath(); c.arc(FX, FY, R, 0, 7); c.clip(); c.translate(FX, FY); c.rotate(t * 7); c.drawImage(lit, 1866 - 38, 235 - 38, 76, 76, -38 * s, -38 * s, 76 * s, 76 * s); c.restore(); }
}
/* a neon word */
function neon(c, s, x, y, px, col, t, seed){ var on = (t + (seed || 0) * 3.7) % 9 < .45 && pxHash(Math.floor(t * 16)) > .45 ? .25 : 1; c.save(); c.font = "800 " + px + "px 'Barlow Race','Barlow Game',sans-serif"; c.textAlign = "center"; c.textBaseline = "middle"; c.lineJoin = "round"; c.globalCompositeOperation = "lighter"; c.strokeStyle = col; [[.42, .10], [.24, .20], [.10, .75]].forEach(function(q){ c.globalAlpha = q[1] * on; c.lineWidth = px * q[0]; c.strokeText(s, x, y); }); c.globalAlpha = on; c.lineWidth = px * .035; c.strokeStyle = "#fff"; c.strokeText(s, x, y); c.restore(); }

/* ---------- cars, finished to match the room ---------- */
var cars = [];
function polish(cv, m, gy){
  var c = cv.getContext("2d"), w = cv.width, h = cv.height, g, sil = mk(w, h), z = sil.getContext("2d"), r = Math.max(1, Math.round(w / 420)), i;
  c.save(); c.setTransform(1, 0, 0, 1, 0, 0); c.globalCompositeOperation = "source-atop"; g = c.createLinearGradient(0, m, 0, gy); g.addColorStop(0, "rgba(255,255,255,.26)"); g.addColorStop(.22, "rgba(255,255,255,.04)"); g.addColorStop(.52, "rgba(10,12,30,0)"); g.addColorStop(.86, "rgba(8,10,26,.36)"); g.addColorStop(1, "rgba(4,6,16,.55)"); c.fillStyle = g; c.fillRect(0, 0, w, h);
  /* the ceiling lamps slide along the shoulder */
  c.globalCompositeOperation = "overlay"; for (i = 0; i < 5; i++){ var x = w * (.12 + i * .19); g = c.createRadialGradient(x, 0, 1, x, 0, w * .10); g.addColorStop(0, "rgba(255,255,255,.55)"); g.addColorStop(1, "rgba(255,255,255,0)"); c.save(); c.translate(0, gy * .56); c.scale(1, .16); c.fillStyle = g; c.fillRect(x - w * .1, -w * .1, w * .2, w * .2); c.restore(); }
  z.drawImage(cv, 0, 0); z.globalCompositeOperation = "source-in"; z.fillStyle = "#0a0c12"; z.fillRect(0, 0, w, h);
  c.globalCompositeOperation = "destination-over"; [[-r, 0], [r, 0], [0, -r], [0, r], [-r, -r], [r, -r], [-r, r], [r, r]].forEach(function(q){ c.drawImage(sil, q[0], q[1]); }); c.restore();
  var col = LIGHT[sky()].thing; if (col !== "#ffffff"){ z.globalCompositeOperation = "copy"; z.drawImage(cv, 0, 0); c.save(); c.globalCompositeOperation = "multiply"; c.fillStyle = col; c.fillRect(0, 0, w, h); c.globalCompositeOperation = "destination-in"; c.drawImage(sil, 0, 0); c.restore(); }
}
function car(L, spec){                                              /* L in canvas dots; spec {} is the player's car, { i, paint, look } another one */
  spec = spec || {}; L = Math.max(24, Math.min(1000, Math.round(L / 2) * 2)); var i = spec.i === undefined ? S.bodyIdx : spec.i, own = spec.i === undefined, b = BODIES[i], key = [L, i, own ? JSON.stringify(S.look) : spec.look ? JSON.stringify(spec.look) : spec.paint, own ? Math.round(S.damage) : 0, own ? Math.round((S.dirtLevel || 0) * 8) : 0, spec.rot || 0, spec.lit ? 1 : 0, sky()].join(), had = cars.find(function(q){ return q.key === key; }); if (had) return had;
  var o = own ? LOOKS.opts(S.look, i) : spec.look ? LOOKS.opts(spec.look, i) : {}, f = pxSolidFit(b.style, o, L, 1e9, 1e9), m = 14, cv = mk(L + m * 2, Math.ceil(f.b.h * f.L) + m * 2), c = cv.getContext("2d"), gy = cv.height - m;
  var at = pxCar(c, Math.round(cv.width / 2 + f.off), gy, Math.round(f.L), b.style, own ? S.look.paint : spec.paint, Object.assign({}, o, { wheelRot:.6 + (spec.rot || 0) * TAU / 30, time:0, bounce:0, seed:7, lights:!!spec.lit, dirt:own ? S.dirtLevel || 0 : 0, damage:own ? S.damage : 0, lenM:b.len }));
  polish(cv, m, gy); var q = { key:key, cv:cv, h:gy, m:m, L:f.L, fit:f, at:at }; cars.unshift(q); if (cars.length > 18) cars.pop(); return q;
}
/* the car between x0 and x1, its wheels up above the floor, with the floor's reflection and what is under it */
function park(c, x0, x1, gy, up, floor){
  var k = scale(c), q = car((x1 - x0) * k), w = q.cv.width / k, h = q.cv.height / k, x = (x0 + x1) / 2 - w / 2, y = gy - up - q.h / k, L = x1 - x0; c.imageSmoothingEnabled = true; c.imageSmoothingQuality = "high";
  if (up > L * .05){ var xr = x + q.at.wxR / k, xf = x + q.at.wxF / k, by = gy - up - L * .055; c.fillStyle = "#14171d"; c.fillRect(xr, by - L * .02, xf - xr, L * .022); put(c, "gearbox_auto", xf - L * .16, by + L * .045, L * .075); put(c, "exh", xr + L * .06, by + L * .04, L * .07); c.fillStyle = "#59626e"; c.fillRect(xr + L * .11, by + L * .008, xf - xr - L * .30, L * .010); }
  if (floor){ c.save(); c.beginPath(); c.rect(x0 - 20, floor, x1 - x0 + 40, 200); c.clip(); c.globalAlpha = .20; c.translate(0, floor * 2 + up * .4); c.scale(1, -1); c.drawImage(q.cv, x, y + up * .4, w, h); c.restore(); } c.drawImage(q.cv, x, y, w, h); return { h:(q.h - q.m) / k };
}
/* ---------- the lift: two posts behind the car, their arms under it ---------- */
function posts(c, x0, x1, gy, top, W){ [x0, x1].forEach(function(x, i){ c.fillStyle = "rgba(0,0,0,.35)"; c.beginPath(); c.ellipse(x, gy, W * 1.7, 3, 0, 0, 7); c.fill(); var a = atlas(), q = P.at.post; if (!a) return; var w = W * 3.1, foot = w * .42, cut = 70; c.save(); if (i){ c.translate(x * 2, 0); c.scale(-1, 1); } c.drawImage(a, q[0], q[1], q[2], q[3] - cut, x - w * .60, top, w, gy - foot - top + 1); c.drawImage(a, q[0], q[1] + q[3] - cut, q[2], cut, x - w * .60, gy - foot, w, foot + 3); c.restore(); }); }
function arms(c, x0, x1, y, L){ var a = atlas(), q = P.at.arm, w = Math.min(L * .30, (x1 - x0) * .52), h = w * q[3] / q[2]; if (!a) return; [x0, x1].forEach(function(x, i){ c.save(); if (i){ c.translate(x * 2, 0); c.scale(-1, 1); } c.drawImage(a, q[0], q[1], q[2], q[3], x - w * .09, y, w, h); c.restore(); }); }

/* ---------- the mechanic, about 92 s tall: the pump attendant's clothes and way of moving, in detail. He is a puppet: every piece is a picture (p_... in SHOP_PICS)
   that turns around a joint, so nothing jumps from one drawing to the next. Sizes are in hundredths of his height, y up, feet at 0. JOINT: where the joint is on each piece.
   busy: true welds overhead, "reach" turns a wrench, "counter" is the one in the parts store. Gives where the torch is ---------- */
var JOINT = {head:[6.36,16.62],mask:[4.43,16.9],torso:[10.25,32.98],upper:[5.09,4.0],fore:[3.81,3.17],fist:[3.81,3.1],thigh:[7.62,5.24],shin:[4.87,3.11],boot:[4.56,7.34],hip:[7.79,2.5],rag:[2.89,0.44],wrench:[3.16,15.05],torch:[4.84,13.58]}, PER = 4.4, folk = new WeakMap();
function mix(a, b, k){ return a.map(function(v, i){ return v + (b[i] - v) * k; }); }
function ease(u){ u = clamp(u, 0, 1); return u * u * (3 - 2 * u); }
/* the bend between two bones: from a towards b, side says which way it points */
function bend(a, b, l1, l2, side){ var dx = b[0] - a[0], dy = b[1] - a[1], n = Math.hypot(dx, dy) || 1e-6, m = clamp(n, Math.abs(l1 - l2) + .5, l1 + l2 - .05); dx *= m / n; dy *= m / n; var u = (l1 * l1 - l2 * l2 + m * m) / (2 * m), h = Math.sqrt(Math.max(0, l1 * l1 - u * u)) * side; return [[a[0] + dx / m * u - dy / m * h, a[1] + dy / m * u + dx / m * h], [a[0] + dx, a[1] + dy]]; }
/* one step: the foot rolls from heel to toe on the floor, then swings forward */
function foot(p){ p -= Math.floor(p); if (p < .6){ var u = p / .6; return [18 - 36 * u, 4 + Math.max(0, u - .72) * 13, u < .15 ? -.32 * (1 - u / .15) : Math.max(0, u - .72) * 2.4]; } u = (p - .6) / .4; return [-18 + 36 * ease(u), 4 + 3.6 * (1 - u) + 5 * Math.sin(u * Math.PI), .67 * (1 - u) * (1 - u) - .32 * u * u]; }
/* what he does with nothing to do: [near hand, far hand, lean, look, wiping] */
function idle(t, counter){
  var u = t % 19, sway = Math.sin(t * .8) * .5;
  if (counter) return u < 8 ? [[14, 54.5], [18, 55], .10, Math.sin(t * .6) * .05, 0] : u < 13 ? [[14 + Math.sin(t * 5) * 2, 61 + Math.cos(t * 5)], [16 - Math.sin(t * 5) * 1.4, 60], .04, .20, 1] : [[2 + sway, 47.5], [17, 55], .05, -.06, 0];
  return u < 6 ? [[-1 + sway, 47.6], [7 + sway, 47.8], 0, Math.sin(t * .7) * .05, 0] : u < 12 ? [[13 + Math.sin(t * 5) * 2.2, 60 + Math.cos(t * 5) * 1.2], [15 - Math.sin(t * 5) * 1.6, 59], .05, .24, 1] : u < 15.5 ? [[-.5, 48], [6, 48], -.03, -.20, 0] : [[4.5, 52.5], [7, 48], 0, .04, 0];
}
function man(c, x, gy, s, t, dir, walk, busy){
  var m = folk.get(c.canvas); if (!m || t < m.t || t - m.t > .6){ m = { t:t, x:x, w:0, b:walk ? 1 : 0, a:0, f:dir < 0 ? -1 : 1, near:[-1, 47.6], far:[7, 47.8], lean:0, look:0, does:"" }; folk.set(c.canvas, m); }
  var dt = t - m.t, H = 92 * s, k = H / 100, counter = busy === "counter", weld = busy === true, work = weld || busy === "reach", to = function(v, g, r){ return v + (g - v) * (1 - Math.exp(-dt * r)); };
  m.w += Math.min(Math.abs(x - m.x) / (H * .6), .2); m.x = x; m.t = t; m.b = to(m.b, walk ? 1 : 0, 9); m.a = to(m.a, work ? 1 : 0, 7); m.f = to(m.f, dir < 0 ? -1 : 1, 13); if (work) m.does = weld ? "weld" : "reach";
  var g = m.does === "weld" && work ? [[15 + Math.sin(t * 2.3) * .8, 97 + Math.sin(t * 3.1) * .5], [13.5 + Math.sin(t * 2.3) * .8, 88], -.05, -.16, 0] : work ? [[19 + Math.cos(t * 4.4) * 2.4, 84 + Math.sin(t * 4.4) * 2.6], [19, 74], .05 + Math.sin(t * 4.4) * .012, -.10, 0] : idle(t, counter), r = 1 - Math.exp(-dt * 8); m.near = mix(m.near, g[0], r); m.far = mix(m.far, g[1], r); m.lean = to(m.lean, g[2], 7); m.look = to(m.look, g[3], 6);
  var b = m.b, breath = Math.sin(t * 1.9) * .3, gait = Math.cos(m.w * TAU), lean = m.lean * (1 - b) + .06 * b, hip = mix([-.2 + Math.sin(t * .7) * .3, 50], [0, 48.4 + Math.cos((m.w - .3) * 2 * TAU) * 1.1], b), fN = mix([-2.8, 4, 0], foot(m.w), b), fF = mix([5.4, 4, 0], foot(m.w + .5), b);
  var P = rig(hip, lean, breath), wipes = g[4] && b < .3 && m.a < .3, tipAt = null;
  c.fillStyle = "rgba(4,6,10,.42)"; c.beginPath(); c.ellipse(x, gy, 19 * s, 3 * s, 0, 0, TAU); c.fill();
  P.fN = fN; P.fF = fF; P.near = mix(m.near, P.swing(P.shN, -.42 * gait), b); P.far = mix(m.far, P.swing(P.shF, .42 * gait), b); P.tip = lean * .5 + m.look * (1 - b); P.mask = m.does === "weld" && m.a > .5; P.fistN = m.a > .5 || wipes; P.fistF = wipes || m.a > .5; P.rag = wipes ? null : Math.sin(m.w * 2 * TAU) * .16 * b + .05;
  body(c, x, gy + 1, k, (m.f < 0 ? -1 : 1) * Math.max(.4, Math.abs(m.f)), P, function(grip, piece){
    if (m.a > .5){ if (m.does === "weld"){ c.strokeStyle = "#0c0e12"; c.lineWidth = 1.5; c.lineCap = "round"; c.beginPath(); c.moveTo(grip[0] - 1, -grip[1] + 3); c.bezierCurveTo(grip[0] + 4, -grip[1] + 34, grip[0] - 3 + Math.sin(t) * 1.4, -28, -13, -1); c.stroke(); c.save(); c.translate(grip[0], -grip[1]); c.scale(-1, 1); c.translate(-grip[0], grip[1]); piece("torch", grip, -.35); c.restore(); tipAt = [grip[0] + 8.2, grip[1] + 11]; } else piece("wrench", grip, .5 + Math.sin(t * 4.4) * .34); }
    if (wipes) piece("rag", [grip[0], grip[1] + 2.4], -.2 + Math.sin(t * 5) * .22); });
  tipAt = tipAt || [22, 108]; return { x:x + (dir < 0 ? -1 : 1) * tipAt[0] * k, y:gy - tipAt[1] * k };
}
/* the puppet itself, for anyone who works out his own pose (the gas station in 96j does). rig() gives the shoulders; then set
   fN, fF feet (from foot()), near, far wrists, tip of the head, and if wanted fistN, fistF, mask, rag (its swing, or null).
   who is an outfit (the pump guy's if left out), bright skips the room's light. held(grip, piece) draws what is in the near hand, in hundredths of his height with y down. False until the pictures are loaded */
function rig(hip, lean, breath){
  var turn = function(p, a, at){ var u = Math.sin(a), v = Math.cos(a); return [at[0] + p[0] * v + p[1] * u, at[1] - p[0] * u + p[1] * v]; }, T = function(p){ return turn(p, lean, hip); };
  return { hip:hip, lean:lean, breath:breath, T:T, shN:T([-3.6, 25.6 + breath]), shF:T([3, 25.2 + breath]), tip:0, rag:null, swing:function(q, a){ var o = [q[0] + Math.sin(a) * 15.2, q[1] - Math.cos(a) * 15.2]; return [o[0] + Math.sin(a + .42) * 13, o[1] - Math.cos(a + .42) * 13]; } };
}
function body(c, x, y, k, face, q, held){
  var folk = window.FOLK && FOLK.has(q.who) ? q.who : "", light = q.bright, size = folk ? FOLK.size(folk) : [1, 1], at0 = people(folk ? "red" : q.who || WEAR, q.bright), hip = q.hip, T = q.T, aN = bend(q.shN, q.near, 15.2, 13, -1), aF = bend(q.shF, q.far, 15.2, 13, -1); if (!at0) return false;
  c.save(); c.translate(x, y); c.scale(face * k * size[0], k * size[1]); c.imageSmoothingEnabled = true; c.imageSmoothingQuality = "high";
  var piece = function(n, p, a, dark, from){ if (folk && FOLK.piece(c, folk, n, p, a, dark, light)) return; var q = P.at["p_" + n + (dark ? "2" : "")], j = JOINT[n]; if (!q) return; from = Math.round((from || 0) * q[3]); c.save(); c.translate(p[0], -p[1]); c.rotate(a); c.drawImage(at0, q[0], q[1] - SHEET + from, q[2], q[3] - from, -j[0], -j[1] + from / PER, q[2] / PER, (q[3] - from) / PER); c.restore(); };
  var down = function(p, q){ return Math.atan2(-(q[0] - p[0]), -(q[1] - p[1])); };
  var leg = function(h, f, dark){ var j = bend(h, f, 23.4, 22.6, 1); piece("boot", j[1], f[2], dark); piece("thigh", h, down(h, j[0]), dark); piece("shin", j[0], down(j[0], j[1]), dark); };
  var arm = function(p, A, dark, fist){ piece("upper", p, down(p, A[0]), dark); piece(fist ? "fist" : "fore", A[0], down(A[0], A[1]), dark); };
  arm(q.shF, aF, true, q.fistF); leg([hip[0] + 1.6, hip[1] - 1], q.fF, true); piece("hip", [hip[0] + .4, hip[1] - 1], q.lean * .4); leg([hip[0] - .8, hip[1] - 1], q.fN, false);
  var nk = T([1, 29.6 + q.breath]); piece("head", nk, q.tip, false, q.mask ? .74 : 0); if (q.mask) piece("mask", [nk[0] + .6, nk[1] + .8], q.tip);
  piece("torso", T([0, .4 + q.breath * .5]), q.lean); if (q.rag !== null) piece("rag", [hip[0] - 6.4, hip[1] - 1], q.rag);
  var u = Math.hypot(aN[1][0] - aN[0][0], aN[1][1] - aN[0][1]) || 1; if (held) held([aN[1][0] + (aN[1][0] - aN[0][0]) / u * 4.4, aN[1][1] + (aN[1][1] - aN[0][1]) / u * 4.4], piece);
  arm(q.shN, aN, false, q.fistN); c.restore(); return true;
}
/* ---------- sparks: one shower a scene. They fall, bounce and die ---------- */
var hot = [];
function shower(x, y, n, way, floor){ for (var i = 0; i < n && hot.length < 220; i++){ var a = (way || 0) + (Math.random() - .5) * 1.7, v = 40 + Math.random() * 130; hot.push({ x:x, y:y, vx:Math.sin(a) * v, vy:-Math.cos(a) * v * .8, l:.35 + Math.random() * .6, f:floor }); } }
function sparks(c, dt, g){ if (!hot.length) return; c.save(); c.globalCompositeOperation = "lighter"; c.lineCap = "round"; hot = hot.filter(function(q){ q.l -= dt; q.vy += (g || 300) * dt; q.x += q.vx * dt; q.y += q.vy * dt; if (q.f && q.y > q.f && q.vy > 0){ q.y = q.f; q.vy *= -.42; q.vx *= .7; } var a = clamp(q.l * 2.4, 0, 1); [[2.2, "rgba(255,120,20," + a * .30 + ")"], [.8, q.l > .4 ? "rgba(255,248,214," + a + ")" : "rgba(255,170,60," + a + ")"]].forEach(function(z){ c.lineWidth = z[0]; c.strokeStyle = z[1]; c.beginPath(); c.moveTo(q.x, q.y); c.lineTo(q.x - q.vx * .022, q.y - q.vy * .022); c.stroke(); }); return q.l > 0; }); c.restore(); }
/* the white-blue light of a welder */
function arc(c, x, y, r, t){ var K = kit(c), f = .55 + pxHash(Math.floor(t * 40)) * .45; c.save(); c.globalCompositeOperation = "lighter"; c.globalAlpha = f; c.fillStyle = K.rad(x, y, r, ["rgba(235,248,255,1)", [.08, "rgba(150,205,255,.8)"], [.35, "rgba(70,140,255,.22)"], [1, "rgba(40,90,255,0)"]]); c.fillRect(x - r, y - r, r * 2, r * 2); c.lineWidth = .8; c.strokeStyle = "rgba(225,242,255,.9)"; for (var i = 0; i < 6; i++){ var a = pxHash(Math.floor(t * 30) + i) * TAU, l = r * (.12 + pxHash(Math.floor(t * 30) + i * 7) * .2); c.beginPath(); c.moveTo(x, y); c.lineTo(x + Math.cos(a) * l, y + Math.sin(a) * l); c.stroke(); } c.restore(); }
return { parts:{ P:P, JOINT:JOINT, PER:PER, img:img }, outfits:OUTFIT, polish:polish, back:back, live:live, fit:fit, sky:sky, light:function(){ return LIGHT[sky()]; }, img:img, atlas:atlas, put:put, outside:outside, weather:weather, neon:neon, car:car, park:park, posts:posts, arms:arms, man:man, rig:rig, body:body, wear:function(n){ if (n in OUTFIT) WEAR = n; return WEAR; }, foot:foot, shower:shower, sparks:sparks, arc:arc, kit:kit, scale:scale, get lit(){ return lit; }, calm:function(){ hot = []; } };
})();

/* =====================================================================
   PARTS IN THE SAME LOOK. Every shelf, button and box that shows a part
   asks PART_ART.item; it now draws the detailed picture. The finish says
   which stage it is: worn gray, plain, then a color.
   ===================================================================== */
(function(){
"use strict";
var old = PART_ART.item, SPIN = { disc:1 }, made = {}, SHADE = { cal:["grayscale(1) brightness(.8)", "", "hue-rotate(48deg) brightness(1.25)", "hue-rotate(212deg) brightness(1.15)"], susp:["grayscale(1) brightness(.62)", "hue-rotate(-45deg)", "hue-rotate(165deg)", ""], nos:["", "", "hue-rotate(50deg)", "hue-rotate(140deg)"] };
var STAGE = ["grayscale(1) brightness(.72)", "", "sepia(.55) hue-rotate(175deg) saturate(1.7) brightness(1.08)", "sepia(.75) saturate(2.1) hue-rotate(-8deg) brightness(1.1)"];
var HUE = [0, 215, 45, 140, 270, null, 22];
function engine(id){ var E = ENGINES.find(function(e){ return e.id === id; }) || eng(), l = bayLayout(E), h = HUE[ENGINES.indexOf(E) % 7]; return [l === "electric" ? "e_ev" : l === "rotary" ? "e_rotary" : l === "flat" ? "e_flat" : l === "v" ? /super|blown|blower/i.test(E.name + " " + (E.short || "")) ? "e_blown" : E.cyl >= 10 ? "e_v12" : E.cyl === 8 ? "e_v8" : "e_v6" : E.cyl >= 5 ? "e_i6" : "e_i4", h === null ? "saturate(.12)" : h ? "hue-rotate(" + h + "deg)" + (h === 45 ? " brightness(1.35)" : "") : ""]; }
function which(k, n){ if (k === "engine") return engine(n); if (k === "gearbox") return [n === "auto" ? "gearbox_auto" : "gearbox_manual", ""]; if (k === "tire") return ["tire", { slick:"brightness(.8)", drag:"sepia(.3)" }[n] || ""]; if (!SHOP_PICS.at[k]) return null; return [k, typeof n === "number" ? (SHADE[k] || STAGE)[clamp(n | 0, 0, 3)] : ""]; }
function pic(q){ var key = q.join("|"), cv = made[key], im = SHOP_ROOM.img("atlas"), a = SHOP_PICS.at[q[0]]; if (cv || !im) return cv; cv = made[key] = document.createElement("canvas"); cv.width = a[2]; cv.height = a[3]; var c = cv.getContext("2d"); if (q[1] && "filter" in c) c.filter = q[1]; c.drawImage(im, a[0], a[1], a[2], a[3], 0, 0, a[2], a[3]); return cv; }
PART_ART.item = function(K, k, n, t){
  var q = which(k, n), cv = q && pic(q), c = K.c; if (!cv) return old.apply(this, arguments); var s = Math.min(130 / cv.width, 100 / cv.height), w = cv.width * s, h = cv.height * s; c.save(); c.imageSmoothingEnabled = true; c.imageSmoothingQuality = "high"; c.rotate(SPIN[k] ? t * .5 : Math.sin(t * 1.1 + w) * .022); c.drawImage(cv, -w / 2, -h / 2, w, h);
  /* a band of light runs over the metal now and then */
  var u = (t * .32 + w * .01) % 2.2; if (u < 1.2){ var x = -w * .75 + u * w * 1.25; c.beginPath(); c.moveTo(x, -h / 2); c.lineTo(x + w * .13, -h / 2); c.lineTo(x - w * .05, h / 2); c.lineTo(x - w * .18, h / 2); c.clip(); c.globalCompositeOperation = "lighter"; c.globalAlpha = .55; c.drawImage(cv, -w / 2, -h / 2, w, h); } c.restore();
};
PART_ART.sprite = function(k, n){ var q = which(k, n); return q && pic(q); };
})();
