window.SHOP_ROOM = (function(){
"use strict";
var TAU = Math.PI * 2, FLOOR = 455, IW = 1920, IH = 640, P = window.SHOP_PICS, pics = {}, KS = new WeakMap();
function kit(c){ var k = KS.get(c); if (!k) KS.set(c, k = engKit(c)); return k; }
function scale(c){ return Math.max(.2, c.getTransform().a); }
function mk(w, h){ var c = document.createElement("canvas"); c.width = Math.max(1, Math.round(w)); c.height = Math.max(1, Math.round(h)); return c; }
function img(n){ var i = pics[n]; if (!i){ i = pics[n] = new Image(); i.src = P[n]; } return i.complete && i.naturalWidth ? i : null; }
function add(c, fn){ c.save(); c.globalCompositeOperation = "lighter"; fn(); c.restore(); }
setTimeout(function(){ ["atlas"].forEach(img); }, 2500);

function sky(){ var k = WEA.night() ? "night" : S.cond; if (k === "cycle"){ var p = ((S.time || 0) % 240) / 240; k = p < .38 ? "day" : p < .52 ? "sunset" : p < .86 ? "night" : "sunset"; } return LIGHT[k] ? k : "day"; }
var LIGHT = {
  day:    { room:"#f1f3f8", lamp:.10, sun:["255,244,214", .30], thing:"#ffffff" }, desert:{ room:"#f8efe2", lamp:.10, sun:["255,232,184", .34], thing:"#fff8ee" },
  sunset: { room:"#b28c94", lamp:.42, sun:["255,150,80", .34], thing:"#f3d6cc" },  night: { room:"#363f64", lamp:.86, sun:["110,140,220", .07], thing:"#b4bbd8" },
  rain:   { room:"#97a3b4", lamp:.46, sun:["190,210,230", .10], thing:"#d9dfe8" }, storm: { room:"#59647c", lamp:.70, sun:["150,170,200", .06], thing:"#bfc6d8" },
  snow:   { room:"#cbd5e4", lamp:.26, sun:["225,238,255", .22], thing:"#eef2fa" }, fog:   { room:"#a9b3ba", lamp:.40, sun:["215,225,228", .16], thing:"#dfe4e8" } };

function indoor(){ return ["uiWorkshop", "uiBiz"].some(function(i){ var e = document.getElementById(i); return e && e.classList.contains("open"); }); }
function thing(){ return indoor() ? BRICK.thing(sky()) : LIGHT[sky()].thing; }

var out = null, outKey = "", street = null, streetKey = "", dim = null;
function road(){ var k = sky(), im = BRICK.more(k === "night" ? "night" : "day"); if (!im) return null; if (streetKey === k) return street; streetKey = k; street = weathered(street || mk(BRICK.OUT[2], BRICK.OUT[3]), im, k); dim = BRICK.HOLES.map(function(q, n){ var W = q[2] / 4, H = q[3] / 4, a = mk(W / 2, H / 2), v = dim && dim[n] || mk(W + 10, H), c = v.getContext("2d"), g; a.getContext("2d").drawImage(street, q[0] - BRICK.OUT[0], q[1] - BRICK.OUT[1], q[2], q[3], 0, 0, a.width, a.height); c.setTransform(1, 0, 0, 1, 0, 0); c.globalCompositeOperation = "copy"; c.imageSmoothingEnabled = true; c.save(); c.translate(0, v.height); c.scale(1, -1); c.drawImage(a, 0, 0, v.width, v.height); c.restore(); c.globalCompositeOperation = "destination-in";
    [[v.width, 0, .09, .91], [0, v.height, .22, .55]].forEach(function(e){ g = c.createLinearGradient(0, 0, e[0], e[1]); g.addColorStop(0, "rgba(0,0,0,0)"); g.addColorStop(e[2], "#000"); g.addColorStop(e[3], "#000"); g.addColorStop(1, "rgba(0,0,0," + (e[1] ? .45 : 0) + ")"); c.fillStyle = g; c.fillRect(0, 0, v.width, v.height); }); c.globalCompositeOperation = "source-over"; return v; }); return street; }
if(window.LPK)LPK.onLeave(["uiMyGarage", "uiWorkshop", "uiStore", "uiYard", "uiBiz", "uiCrews", "uiAuction"],function(){out=street=dim=tint=null;outKey=streetKey=tintKey='';});
function outside(){
  var k = sky(), im = img(k === "night" ? "night" : "day"); if (!im) return null; if (outKey === k) return out; outKey = k; out = weathered(mk(1536, 512), im, k); return out;
}
function weathered(o, im, k){
  var W = o.width, H = o.height, c = o.getContext("2d"), g, fill = function(op, f, a, y0, y1){ c.globalCompositeOperation = op; c.globalAlpha = a; c.fillStyle = f; c.fillRect(0, y0 || 0, W, (y1 || H) - (y0 || 0)); c.globalAlpha = 1; c.globalCompositeOperation = "source-over"; }, lin = function(l){ g = c.createLinearGradient(0, 0, 0, H); l.forEach(function(q){ g.addColorStop(q[0], q[1]); }); return g; }; c.drawImage(im, 0, 0, W, H);
  if (k === "sunset"){ fill("saturation", "#808080", .55); fill("multiply", lin([[0, "#6a4a92"], [.28, "#e0707a"], [.46, "#ffb566"], [.60, "#a8627a"], [1, "#6a4860"]]), 1); g = c.createRadialGradient(W * .77, H * .445, 6, W * .77, H * .445, H * .82); g.addColorStop(0, "rgba(255,244,200,1)"); g.addColorStop(.07, "rgba(255,214,130,.85)"); g.addColorStop(1, "rgba(255,120,60,0)"); fill("lighter", g, .75); }
  if (k === "rain" || k === "storm"){ fill("saturation", "#808080", .75); fill("multiply", k === "rain" ? lin([[0, "#7d8996"], [.5, "#b4bfc8"], [1, "#7c8791"]]) : lin([[0, "#323a4a"], [.5, "#6d7888"], [1, "#454e5c"]]), 1); }
  if (k === "snow"){ fill("saturation", "#808080", .7); fill("screen", "#c3cfdf", .55); fill("screen", lin([[0, "rgba(255,255,255,0)"], [.62, "rgba(255,255,255,0)"], [.72, "rgba(255,255,255,.75)"], [1, "rgba(255,255,255,.55)"]]), 1); }
  if (k === "fog") fill("source-over", lin([[0, "rgba(190,202,206,.72)"], [.45, "rgba(208,216,218,.93)"], [1, "rgba(196,206,208,.62)"]]), 1);
  if (k === "desert") fill("multiply", "#ffe2b4", .8); return o;
}
var WEAR = "race", SHEET = 624, sheets = {}, OUTFIT = {
  driver:{ shirt:"#24272e", trim:"#c9342a", pants:"#3a4a63", boots:"#e6e2d8", cap:"#3a271b", beanie:1, bare:1, sleeve:1, band:"#c9342a" },          /* the player, until their own person (96h7b) can be painted */
  walker:{ shirt:"#3f5a48", trim:"#d8d3c4", pants:"#3a4a63", boots:"#e6e2d8", cap:"#3a271b", beanie:1, bare:1, sleeve:1 },   /* somebody crossing the street */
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
var lits = {};
function people(who, bright){ var im = img("atlas"), k = sky(), id = who; if (!im) return null; var cv = dress(im, who); var T = thing(), key = k + T; if (bright || T === "#ffffff") return cv; var v = lits[id] || (lits[id] = mk(cv.width, cv.height)); if (v.sky === key) return v; v.sky = key; var c = v.getContext("2d"); c.globalCompositeOperation = "copy"; c.drawImage(cv, 0, 0); c.globalCompositeOperation = "multiply"; c.fillStyle = T; c.fillRect(0, 0, v.width, v.height); c.globalCompositeOperation = "destination-in"; c.drawImage(cv, 0, 0); return v; }
var tint = null, tintKey = "";
function atlas(){ var im = img("atlas"), T = thing(); if (!im) return null; if (tint && tintKey === T) return tint; tintKey = T; tint = tint || mk(im.naturalWidth, im.naturalHeight); var c = tint.getContext("2d"); c.globalCompositeOperation = "copy"; c.drawImage(im, 0, 0); if (T !== "#ffffff"){ c.globalCompositeOperation = "multiply"; c.fillStyle = T; c.fillRect(0, 0, tint.width, tint.height); c.globalCompositeOperation = "destination-in"; c.drawImage(im, 0, 0); } c.globalCompositeOperation = "source-over"; return tint; }
function put(c, n, x, y, h, flip, bright){ var a = bright ? img("atlas") : atlas(), q = P.at[n]; if (!a || !q) return 0; var w = q[2] * h / q[3]; c.imageSmoothingEnabled = true; c.imageSmoothingQuality = "high"; if (flip){ c.save(); c.translate(x, 0); c.scale(-1, 1); c.drawImage(a, q[0], q[1], q[2], q[3], -w / 2, y - h, w, h); c.restore(); } else c.drawImage(a, q[0], q[1], q[2], q[3], x - w / 2, y - h, w, h); return w; }

var V = null;
function fit(w, gy, x0, x1){ x0 = x0 || 0; x1 = x1 || IW; var s = w / (x1 - x0), ox = -x0 * s, oy = gy - FLOOR * s; return { s:s, w:w, gy:gy, x:function(v){ return v * s + ox; }, y:function(v){ return v * s + oy; } }; }
function back(c, w, h, gy, dark, x0, x1, t, n){
  V = fit(w, gy, x0, x1); var s = V.s, k = sky(), O = BRICK.OUT; c.fillStyle = "#101216"; c.fillRect(0, 0, w, h); var o = road(); c.imageSmoothingEnabled = true; c.imageSmoothingQuality = "high";
  if (o) BRICK.HOLES.forEach(function(q, i){ var X = V.x(q[0]), Y = V.y(q[1]), W = q[2] * s, H = q[3] * s; if (X > w || X + W < 0) return; c.save(); c.beginPath(); c.rect(X, Y, W, H); c.clip(); c.drawImage(o, q[0] - O[0], q[1] - O[1], q[2], q[3], X, Y, W, H); weather(c, X, Y, W, H, k, t || 0, i ? 2 : 0); c.restore(); });
  var gloss = BRICK.behind(c, V, w, h, k, n) && o ? [0, 0, .42, .50, .62][n || BRICK.level] * (k === "night" ? .25 : 1) : 0; if (gloss) BRICK.HOLES.forEach(function(q, i){ var X = V.x(q[0] - 20), W = (q[2] + 40) * s; if (X > w || X + W < 0) return; c.save(); c.globalCompositeOperation = "multiply"; c.globalAlpha = gloss * (i ? 1 : .7); c.drawImage(dim[i], X, V.y(i ? 418 : 430), W, 330 * s); c.restore(); });
  if (dark){ c.fillStyle = "rgba(8,11,17," + dark + ")"; c.fillRect(0, 0, w, h); } return V;
}
var skip = -1;      /* a car whose picture wasn't ready when its turn came stays away this time */
function carBy(c, X, Y, W, H, k, t){ var no = Math.floor(t / 9), trip = t % 9 / 3.2, way = no % 2, out = trip < 1.15, id = ((out ? no : no + 1) * 7) % BODIES.length, L = W * .66, q = car(L * scale(c), { i:id, paint:["#c22d25", "#dfe6ee", "#2f6db3", "#e8b62c", "#3a414b"][id % 5], lit:k === "night" || k === "storm" || k === "rain", far:1, later:1 }), z, px; if (!out) return;      /* while the street is empty the next one gets painted */
  if (!q) skip = no; if (skip === no) return; z = L / q.cv.width; px = way ? X + W - trip * (W + L) : X - L + trip * (W + L); c.save(); if (way){ c.translate(px + L, 0); c.scale(-1, 1); c.translate(-px, 0); px = px; } c.drawImage(q.cv, px, Y + H * .985 - q.h * z, L, q.cv.height * z); if (k === "night") add(c, function(){ var g = c.createRadialGradient(px + L, Y + H * .9, 1, px + L, Y + H * .9, L * .6); g.addColorStop(0, "rgba(255,240,200,.65)"); g.addColorStop(1, "rgba(255,240,200,0)"); c.fillStyle = g; c.fillRect(px + L * .4, Y, L * 1.2, H); }); c.restore(); }
function weather(c, X, Y, W, H, k, t, i){
  var n, a, b;
  if (i === 2) carBy(c, X, Y, W, H, k, t);
  if (k === "night") add(c, function(){ for (n = 0; n < 16; n++){ a = pxHash(n * 3 + i * 50); b = pxHash(n * 7 + i * 31); c.fillStyle = "rgba(" + (i < 2 || b < .5 ? "225,235,255," : "255,214,140,") + (.5 + .5 * Math.sin(t * (1 + a * 3) + n)) * .8 + ")"; c.fillRect(X + a * W, Y + (i < 2 ? b * H * .6 : b < .5 ? b * H * .5 : H * (.50 + b * .16)), 1, 1); } });
  if (k === "rain" || k === "storm"){ c.strokeStyle = "rgba(205,222,240,.55)"; c.lineWidth = .7; c.beginPath(); for (n = 0; n < W / 2.6; n++){ a = pxHash(n + i * 97) * W * 1.1; b = (pxHash(n * 5) + t * (2.1 + pxHash(n) * .8)) % 1; c.moveTo(X + a - b * 5, Y + b * H * 1.1 - 6); c.lineTo(X + a - b * 5 - 1.4, Y + b * H * 1.1 + 2); } c.stroke(); }
  if (k === "storm" && t % 7 < .5 && pxHash(Math.floor(t * 18)) > .45){ c.fillStyle = "rgba(225,235,255,.6)"; c.fillRect(X, Y, W, H); }
  if (k === "snow"){ c.fillStyle = "rgba(255,255,255,.95)"; for (n = 0; n < W / 3; n++){ a = pxHash(n + i * 61); b = (pxHash(n * 9) + t * (.10 + a * .10)) % 1; c.fillRect(X + ((a * W + Math.sin(t + n) * 4) % W), Y + b * H, 1.3, 1.3); } }
}
function live(c, w, h, gy, t, soft, n){
  if (!V || !BRICK.has(n)) return; BRICK.live(c, V, w, h, gy, sky(), t, soft || 1, n);
  if (t - welded < .12 && t >= welded){ c.save(); c.globalCompositeOperation = "lighter"; c.globalAlpha = .10 + .16 * pxHash(Math.floor(t * 40)); c.fillStyle = "#8fb8ff"; c.fillRect(0, 0, w, h); c.restore(); }
}
function neon(c, s, x, y, px, col, t, seed){ var on = (t + (seed || 0) * 3.7) % 9 < .45 && pxHash(Math.floor(t * 16)) > .45 ? .25 : 1; c.save(); c.font = "800 " + px + "px 'Barlow Race','Barlow Game',sans-serif"; c.textAlign = "center"; c.textBaseline = "middle"; c.lineJoin = "round"; c.globalCompositeOperation = "lighter"; c.strokeStyle = col; [[.42, .10], [.24, .20], [.10, .75]].forEach(function(q){ c.globalAlpha = q[1] * on; c.lineWidth = px * q[0]; c.strokeText(s, x, y); }); c.globalAlpha = on; c.lineWidth = px * .035; c.strokeStyle = "#fff"; c.strokeText(s, x, y); c.restore(); }

var cars = [], turnAt = 0;
function polish(cv, m, gy){
  var c = cv.getContext("2d"), w = cv.width, h = cv.height, g, sil = mk(w, h), z = sil.getContext("2d"), r = Math.max(1, Math.round(w / 420)), i;
  c.save(); c.setTransform(1, 0, 0, 1, 0, 0); c.globalCompositeOperation = "source-atop"; g = c.createLinearGradient(0, m, 0, gy); g.addColorStop(0, "rgba(255,255,255,.26)"); g.addColorStop(.22, "rgba(255,255,255,.04)"); g.addColorStop(.52, "rgba(10,12,30,0)"); g.addColorStop(.86, "rgba(8,10,26,.36)"); g.addColorStop(1, "rgba(4,6,16,.55)"); c.fillStyle = g; c.fillRect(0, 0, w, h);
  z.drawImage(cv, 0, 0);
  c.globalCompositeOperation = "overlay"; for (i = 0; i < 5; i++){ var x = w * (.12 + i * .19); g = c.createRadialGradient(x, 0, 1, x, 0, w * .10); g.addColorStop(0, "rgba(255,255,255,.55)"); g.addColorStop(1, "rgba(255,255,255,0)"); c.save(); c.translate(0, gy * .56); c.scale(1, .16); c.fillStyle = g; c.fillRect(x - w * .1, -w * .1, w * .2, w * .2); c.restore(); }
  c.setTransform(1, 0, 0, 1, 0, 0); c.globalCompositeOperation = "destination-in"; c.drawImage(sil, 0, 0); z.globalCompositeOperation = "source-in"; z.fillStyle = "#0a0c12"; z.fillRect(0, 0, w, h);
  c.globalCompositeOperation = "destination-over"; [[-r, 0], [r, 0], [0, -r], [0, r], [-r, -r], [r, -r], [-r, r], [r, r]].forEach(function(q){ c.drawImage(sil, q[0], q[1]); }); c.restore();
  var col = thing(); if (col !== "#ffffff"){ z.globalCompositeOperation = "copy"; z.drawImage(cv, 0, 0); c.save(); c.globalCompositeOperation = "multiply"; c.fillStyle = col; c.fillRect(0, 0, w, h); c.globalCompositeOperation = "destination-in"; c.drawImage(sil, 0, 0); c.restore(); }
}
function car(L, spec){                                              /* L in canvas dots; spec {} is the player's car, { i, paint, look } another one. later: a car outside the window. The room doesn't wait for it: nothing comes back until it is painted, a little each frame */
  spec = spec || {}; L = Math.max(24, Math.min(1000, Math.round(L / 2) * 2)); var i = spec.i === undefined ? S.bodyIdx : spec.i, own = spec.i === undefined, b = BODIES[i], re = own || spec.look ? P3D.real(i) : {}, key = [L, i, own ? JSON.stringify(S.look) : spec.look ? JSON.stringify(spec.look) : spec.paint, P3D.code(re.hurt || null), Math.round((re.dirt || 0) * 8), re.flat ? [re.flat.at, re.flat.soft, re.flat.step].join("-") : "", spec.rot || 0, spec.lit ? 1 : 0, sky(), thing()].join(), had = cars.find(function(q){ return q.key === key; }); if (had) return had;
  var o = own ? LOOKS.opts(S.look, i) : spec.look ? LOOKS.opts(spec.look, i) : {}, f = pxSolidFit(b.style, spec.rot === undefined ? o : Object.assign({ rider:true }, o), L, 1e9, 1e9), m = 14, full = Object.assign({}, o, { wheelRot:.6 + (spec.rot || 0) * TAU / 30, time:0, bounce:0, seed:7, lights:!!spec.lit, lenM:b.len, rider:!own && spec.rot !== undefined }, re);
  if (spec.later && !BIKES.of(b.style)){ var ask = pxSolidAsk(b.style, spec.paint, Math.max(16, Math.round(Math.round(f.L) / 2) * 2), full), now = performance.now(); if (!P3_PIC.has(ask.key)){ pxSolidQueue(ask); if (now - turnAt > 10){ turnAt = now; pxSolidWork(4); } return null; } }
  var cv = mk(L + m * 2, Math.ceil(f.b.h * f.L) + m * 2), c = cv.getContext("2d"), gy = cv.height - m, at = pxCar(c, Math.round(cv.width / 2 + f.off), gy, Math.round(f.L), b.style, own ? S.look.paint : spec.paint, full);
  polish(cv, m, gy); var q = { key:key, cv:cv, h:gy, m:m, L:f.L, fit:f, at:at }; cars.unshift(q); if (cars.length > 18) cars.pop(); return q;
}
function park(c, x0, x1, gy, up, floor, shine){
  var k = scale(c), q = car((x1 - x0) * k), w = q.cv.width / k, h = q.cv.height / k, x = (x0 + x1) / 2 - w / 2, y = gy - up - q.h / k, L = x1 - x0; c.imageSmoothingEnabled = true; c.imageSmoothingQuality = "high";
  if (up > L * .05){ var xr = x + q.at.wxR / k, xf = x + q.at.wxF / k, by = gy - up - L * .055; c.fillStyle = "#14171d"; c.fillRect(xr, by - L * .02, xf - xr, L * .022); put(c, "gearbox_auto", xf - L * .16, by + L * .045, L * .075); put(c, "exh", xr + L * .06, by + L * .04, L * .07); c.fillStyle = "#59626e"; c.fillRect(xr + L * .11, by + L * .008, xf - xr - L * .30, L * .010); }
  if (floor){ c.save(); c.beginPath(); c.rect(x0 - 20, floor, x1 - x0 + 40, 200); c.clip(); c.globalAlpha = shine === undefined ? .20 : shine; c.translate(0, floor * 2 + up * .4); c.scale(1, -1); c.drawImage(q.cv, x, y + up * .4, w, h); c.restore(); } c.drawImage(q.cv, x, y, w, h); return { h:(q.h - q.m) / k, y:gy - up, xr:x + q.at.wxR / k, xf:x + q.at.wxF / k };
}
var JOINT = {head:[6.36,16.62],mask:[4.43,16.9],torso:[10.25,32.98],upper:[5.09,4.0],fore:[3.81,3.17],fist:[3.81,3.1],thigh:[7.62,5.24],shin:[4.87,3.11],boot:[4.56,7.34],hip:[7.79,2.5],rag:[2.89,0.44],wrench:[3.16,15.05],torch:[4.84,13.58]}, PER = 4.4, folk = new WeakMap();
function mix(a, b, k){ return a.map(function(v, i){ return v + (b[i] - v) * k; }); }
function ease(u){ u = clamp(u, 0, 1); return u * u * (3 - 2 * u); }
function bend(a, b, l1, l2, side){ var dx = b[0] - a[0], dy = b[1] - a[1], n = Math.hypot(dx, dy) || 1e-6, m = clamp(n, Math.abs(l1 - l2) + .5, l1 + l2 - .05); dx *= m / n; dy *= m / n; var u = (l1 * l1 - l2 * l2 + m * m) / (2 * m), h = Math.sqrt(Math.max(0, l1 * l1 - u * u)) * side; return [[a[0] + dx / m * u - dy / m * h, a[1] + dy / m * u + dx / m * h], [a[0] + dx, a[1] + dy]]; }
function foot(p){ p -= Math.floor(p); if (p < .6){ var u = p / .6; return [18 - 36 * u, 4 + Math.max(0, u - .72) * 13, u < .15 ? -.32 * (1 - u / .15) : Math.max(0, u - .72) * 2.4]; } u = (p - .6) / .4; return [-18 + 36 * ease(u), 4 + 3.6 * (1 - u) + 5 * Math.sin(u * Math.PI), .67 * (1 - u) * (1 - u) - .32 * u * u]; }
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
  P.fN = fN; P.fF = fF; P.gait = b > .3 ? m.w : undefined; P.near = mix(m.near, P.swing(P.shN, -.42 * gait), b); P.far = mix(m.far, P.swing(P.shF, .42 * gait), b); P.tip = lean * .5 + m.look * (1 - b); P.mask = m.does === "weld" && m.a > .5; P.fistN = m.a > .5 || wipes; P.fistF = wipes || m.a > .5; P.rag = wipes ? null : Math.sin(m.w * 2 * TAU) * .16 * b + .05;
  body(c, x, gy + 1, k, (m.f < 0 ? -1 : 1) * Math.max(.4, Math.abs(m.f)), P, function(grip, piece){
    if (m.a > .5){ if (m.does === "weld"){ c.strokeStyle = "#0c0e12"; c.lineWidth = 1.5; c.lineCap = "round"; c.beginPath(); c.moveTo(grip[0] - 1, -grip[1] + 3); c.bezierCurveTo(grip[0] + 4, -grip[1] + 34, grip[0] - 3 + Math.sin(t) * 1.4, -28, -13, -1); c.stroke(); c.save(); c.translate(grip[0], -grip[1]); c.scale(-1, 1); c.translate(-grip[0], grip[1]); piece("torch", grip, -.35); c.restore(); tipAt = [grip[0] + 8.2, grip[1] + 11]; } else piece("wrench", grip, .5 + Math.sin(t * 4.4) * .34); }
    if (wipes) piece("rag", [grip[0], grip[1] + 2.4], -.2 + Math.sin(t * 5) * .22); });
  tipAt = tipAt || [22, 108]; return { x:x + (dir < 0 ? -1 : 1) * tipAt[0] * k, y:gy - tipAt[1] * k };
}
function rig(hip, lean, breath){
  var turn = function(p, a, at){ var u = Math.sin(a), v = Math.cos(a); return [at[0] + p[0] * v + p[1] * u, at[1] - p[0] * u + p[1] * v]; }, T = function(p){ return turn(p, lean, hip); };
  return { hip:hip, lean:lean, breath:breath, T:T, shN:T([-3.6, 25.6 + breath]), shF:T([3, 25.2 + breath]), tip:0, rag:null, swing:function(q, a){ var o = [q[0] + Math.sin(a) * 15.2, q[1] - Math.cos(a) * 15.2]; return [o[0] + Math.sin(a + .42) * 13, o[1] - Math.cos(a + .42) * 13]; } };
}
function body(c, x, y, k, face, q, held){
  var mine = (q.who || WEAR) === "driver" && window.DRIVER && DRIVER.id(DRIVER.show || "foot", face < 0 || q.turn), folk = mine || (window.FOLK && FOLK.has(q.who) ? q.who : ""), light = q.bright, size = folk ? FOLK.size(folk) : [1, 1], at0 = people(folk ? "red" : q.who || WEAR, q.bright), hip = q.hip, T = q.T, hurt = mine && DRIVER.limp(q, !!held, face < 0), aN = bend(q.shN, q.near, 15.2, 13, -1), aF = bend(q.shF, q.far, 15.2, 13, -1); if (!at0) return false;
  c.save(); c.translate(x, y); c.scale(face * k * size[0], k * size[1]); c.imageSmoothingEnabled = true; c.imageSmoothingQuality = "high";
  var piece = function(n, p, a, dark, from){ if (folk && FOLK.piece(c, folk, n, p, a, dark, light)) return; var q = P.at["p_" + n + (dark ? "2" : "")], j = JOINT[n]; if (!q) return; from = Math.round((from || 0) * q[3]); c.save(); c.translate(p[0], -p[1]); c.rotate(a); c.drawImage(at0, q[0], q[1] - SHEET + from, q[2], q[3] - from, -j[0], -j[1] + from / PER, q[2] / PER, (q[3] - from) / PER); c.restore(); };
  var down = function(p, q){ return Math.atan2(-(q[0] - p[0]), -(q[1] - p[1])); };
  var leg = function(h, f, dark){ var j = bend(h, f, 23.4, 22.6, 1); piece("boot", j[1], f[2], dark); piece("thigh", h, down(h, j[0]), dark); piece("shin", j[0], down(j[0], j[1]), dark); };
  var arm = function(p, A, dark, fist){ piece("upper", p, down(p, A[0]), dark); piece(fist ? "fist" : "fore", A[0], down(A[0], A[1]), dark); };
  if (q.only === "arm"){ arm(q.shN, aN, false, q.fistN); c.restore(); return true; }      /* the hand once more, over what it holds */
  if (hurt && hurt.crutchF) DRIVER.crutch(c, hurt.crutchF, true); arm(q.shF, aF, true, q.fistF || hurt && hurt.crutchF); if (hurt && hurt.slingF) DRIVER.sling(c, q, aF, true); leg([hip[0] + 1.6, hip[1] - 1], q.fF, true); piece("hip", [hip[0] + .4, hip[1] - 1], q.seat === undefined ? q.lean * .4 : q.seat); leg([hip[0] - .8, hip[1] - 1], q.fN, false);
  var nk = T([1, 29.6 + q.breath]); piece("head", nk, q.tip, false, q.mask ? .74 : 0); if (q.mask) piece("mask", [nk[0] + .6, nk[1] + .8], q.tip);
  piece("torso", T([0, .4 + q.breath * .5]), q.lean); if (q.rag !== null) piece("rag", [hip[0] - 6.4, hip[1] - 1], q.rag);
  var u = Math.hypot(aN[1][0] - aN[0][0], aN[1][1] - aN[0][1]) || 1; if (held) held([aN[1][0] + (aN[1][0] - aN[0][0]) / u * 4.4, aN[1][1] + (aN[1][1] - aN[0][1]) / u * 4.4], piece);
  if (hurt && hurt.crutchN) DRIVER.crutch(c, hurt.crutchN, false); arm(q.shN, aN, false, q.fistN || hurt && hurt.crutchN); if (hurt && hurt.slingN) DRIVER.sling(c, q, aN, false); c.restore(); return true;
}
var hot = [];
function shower(x, y, n, way, floor){ for (var i = 0; i < n && hot.length < 220; i++){ var a = (way || 0) + (Math.random() - .5) * 1.7, v = 40 + Math.random() * 130; hot.push({ x:x, y:y, vx:Math.sin(a) * v, vy:-Math.cos(a) * v * .8, l:.35 + Math.random() * .6, f:floor }); } }
function sparks(c, dt, g){ if (!hot.length) return; c.save(); c.globalCompositeOperation = "lighter"; c.lineCap = "round"; hot = hot.filter(function(q){ q.l -= dt; q.vy += (g || 300) * dt; q.x += q.vx * dt; q.y += q.vy * dt; if (q.f && q.y > q.f && q.vy > 0){ q.y = q.f; q.vy *= -.42; q.vx *= .7; } var a = clamp(q.l * 2.4, 0, 1); [[2.2, "rgba(255,120,20," + a * .30 + ")"], [.8, q.l > .4 ? "rgba(255,248,214," + a + ")" : "rgba(255,170,60," + a + ")"]].forEach(function(z){ c.lineWidth = z[0]; c.strokeStyle = z[1]; c.beginPath(); c.moveTo(q.x, q.y); c.lineTo(q.x - q.vx * .022, q.y - q.vy * .022); c.stroke(); }); return q.l > 0; }); c.restore(); }
var welded = -9;
function arc(c, x, y, r, t){ welded = t;  var K = kit(c), f = .55 + pxHash(Math.floor(t * 40)) * .45; c.save(); c.globalCompositeOperation = "lighter"; c.globalAlpha = f; c.fillStyle = K.rad(x, y, r, ["rgba(235,248,255,1)", [.08, "rgba(150,205,255,.8)"], [.35, "rgba(70,140,255,.22)"], [1, "rgba(40,90,255,0)"]]); c.fillRect(x - r, y - r, r * 2, r * 2); c.lineWidth = .8; c.strokeStyle = "rgba(225,242,255,.9)"; for (var i = 0; i < 6; i++){ var a = pxHash(Math.floor(t * 30) + i) * TAU, l = r * (.12 + pxHash(Math.floor(t * 30) + i * 7) * .2); c.beginPath(); c.moveTo(x, y); c.lineTo(x + Math.cos(a) * l, y + Math.sin(a) * l); c.stroke(); } c.restore(); }
return { parts:{ P:P, JOINT:JOINT, PER:PER, img:img }, outfits:OUTFIT, polish:polish, back:back, live:live, fit:fit, sky:sky, light:function(){ var L = LIGHT[sky()], T = thing(); return T === L.thing ? L : Object.assign({}, L, { thing:T }); }, img:img, atlas:atlas, put:put, outside:outside, weather:weather, neon:neon, car:car, park:park, road:road, man:man, /* one real size for people: his scale where a metre is that many dots. He is 1.78 m, drawn 87 high */ size:function(m){ return m * .0205; }, rig:rig, body:body, wear:function(n){ if (n in OUTFIT) WEAR = n; return WEAR; }, foot:foot, shower:shower, sparks:sparks, arc:arc, kit:kit, scale:scale, get lit(){ return BRICK.has(); }, calm:function(){ hot = []; } };
})();

(function(){
"use strict";
var old = PART_ART.item, made = {}, SHADE = { cal:["grayscale(1) brightness(.8)", "", "hue-rotate(48deg) brightness(1.25)", "hue-rotate(212deg) brightness(1.15)"], susp:["grayscale(1) brightness(.62)", "hue-rotate(-45deg)", "hue-rotate(165deg)", ""] };
var STAGE = ["grayscale(1) brightness(.72)", "", "sepia(.55) hue-rotate(175deg) saturate(1.7) brightness(1.08)", "sepia(.75) saturate(2.1) hue-rotate(-8deg) brightness(1.1)"];
var HUE = [0, 215, 45, 140, 270, null, 22];
function engine(id){ var E = ENGINES.find(function(e){ return e.id === id; }) || eng(), l = bayLayout(E), h = HUE[ENGINES.indexOf(E) % 7]; return [l === "electric" ? "e_ev" : l === "rotary" ? "e_rotary" : l === "flat" ? "e_flat" : l === "v" ? /super|blown|blower/i.test(E.name + " " + (E.short || "")) ? "e_blown" : E.cyl >= 10 ? "e_v12" : E.cyl === 8 ? "e_v8" : "e_v6" : E.cyl >= 5 ? "e_i6" : "e_i4", h === null ? "saturate(.12)" : h ? "hue-rotate(" + h + "deg)" + (h === 45 ? " brightness(1.35)" : "") : ""]; }
var TIRE = ["street", "sport", "slick", "rain", "winter", "offroad"];
function which(k, n){ if (k === "pipe" && onBike()) k = "bpipe"; var P = window.SHOP_PARTS, i = k === "engine" ? Math.max(0, ENGINE_LIST.order().indexOf(n)) : k === "gearbox" ? n === "auto" ? 1 : 0 : k === "tire" ? Math.max(0, TIRE.indexOf(n)) : typeof n === "number" ? n | 0 : 1; if (P[k + "_" + i]) return [k + "_" + i, ""]; for (var j = i; j >= 0; j--) if (P[k + "_" + j]) return [k + "_" + j, ""]; return P[k + "_1"] ? [k + "_1", "grayscale(1) brightness(.5)"] : null; }
function pic(q){ var key = q.join("|"), g = made[key], im; if (!g){ im = new Image(); im.src = SHOP_PARTS[q[0]]; made[key] = g = { im:im }; } im = g.im; if (!im.complete || !im.naturalWidth) return null; if (!q[1]) return im; if (!g.cv){ var cv = g.cv = document.createElement("canvas"); cv.width = im.naturalWidth; cv.height = im.naturalHeight; var c = cv.getContext("2d"); if ("filter" in c) c.filter = q[1]; c.drawImage(im, 0, 0); } return g.cv; }
PART_ART.item = function(K, k, n, t){
  var q = which(k, n), cv = q && pic(q), c = K.c; if (!cv) return q ? undefined : old.apply(this, arguments); var s = Math.min(130 / cv.width, 100 / cv.height), w = cv.width * s, h = cv.height * s; c.save(); c.imageSmoothingEnabled = true; c.imageSmoothingQuality = "high"; c.rotate(Math.sin(t * 1.1 + w) * .022); c.drawImage(cv, -w / 2, -h / 2, w, h);
  var u = (t * .32 + w * .01) % 2.2; if (u < 1.2){ var x = -w * .75 + u * w * 1.25; c.beginPath(); c.moveTo(x, -h / 2); c.lineTo(x + w * .13, -h / 2); c.lineTo(x - w * .05, h / 2); c.lineTo(x - w * .18, h / 2); c.clip(); c.globalCompositeOperation = "lighter"; c.globalAlpha = .55; c.drawImage(cv, -w / 2, -h / 2, w, h); } c.restore();
};
PART_ART.sprite = function(k, n){ var q = which(k, n); return q && pic(q); };
})();
