(function(){
"use strict";
if (!window.CONTROLS || !window.DASH || typeof CARKIND === "undefined") return;
var K = CONTROLS.kit, Q = K.Q, cl = K.cl, bc = document.body.classList, $ = function(id){ return document.getElementById(id); };
var GOLD = [255, 226, 140], INK = [43, 34, 25], RGB = function(h){ return [parseInt(h.substr(1, 2), 16), parseInt(h.substr(3, 2), 16), parseInt(h.substr(5, 2), 16)]; };

var LOOK = { si:{ age:1, hb:"turn" }, wo:{ age:1, hb:"pull" }, s0c:{ age:0, hb:"pull" }, s0m:{ age:0, hb:"pull" }, s1c:{ age:1, hb:"turn" }, s2r:{ age:2 }, s2m:{ age:2, pale:1 }, s2g:{ age:2, pale:1 }, s2c:{ age:2 }, ra:{ age:2 }, l0c:{ age:0, hb:"pull", ivory:1 }, l0w:{ age:0, hb:"pull", ivory:1 }, l2w:{ age:2, warm:1 } };
var now = { id:"" };
function find(){
  var b = BODIES[S.bodyIdx] || {}, c = CARKIND.of(b.style), t = c.trim, old = c.year < 1986, n;
  n = c.kind === "simple" ? "si" : c.kind === "work" ? "wo" : c.kind === "luxury" ? (old ? t === "wood" ? "l0w" : "l0c" : "l2w") : old ? t === "chrome" ? "s0c" : "s0m" : c.race ? "ra" : c.year < 2008 ? "s1c" : { carbon:"s2c", gated:"s2g", rubber:"s2r" }[t] || "s2m";
  var paint = S.look && /^#[0-9a-f]{6}$/i.test(S.look.paint) ? S.look.paint : "#3f9c96", cab = n === "l0c" ? paint : c.cabin, id = [n, cab, c.thread].join();
  if (id !== now.id){ if (n !== now.n){ for (var q in raw) if (q !== "kn" && q.indexOf(n) !== 0) delete raw[q]; got = {}; asked = ""; }      /* only the pictures of the car you drive stay unpacked */
    now = { id:id, n:n, look:LOOK[n], kind:c.kind, cabin:RGB(cab), thread:RGB(c.thread || "#5a5d62") }; tinted = {}; } return now; }
var raw = {}, tinted = {}, asked = "", got = {};
function im(k){ var P = window.DASH_PICS, q = raw[k]; if (!P || !P[k]) return null; if (!q){ q = raw[k] = new Image(); q.src = P[k]; } return q.complete && q.naturalWidth ? q : null; }
function ready(){
  var n = find().n; if (got[n]) return true; if (asked !== n){ asked = n; if (window.LPK && LPK.need) LPK.need("dash:" + n); }
  var all = ["a", "a_m", "s", "s_m"].map(function(q){ return im(n + q); }).every(Boolean); if (all && im("kn")) got[n] = true; return !!got[n]; }
function tint(k){
  if (tinted[k]) return tinted[k]; var p = im(k), m = im(k + "_m"); if (!p) return null; if (!m) return p; var c = document.createElement("canvas"), g, w = c.width = p.naturalWidth, h = c.height = p.naturalHeight, a, d, e, i, j, u, v, A = now.cabin, B = now.thread;
  g = c.getContext("2d", { willReadFrequently:true }); g.imageSmoothingEnabled = true; g.drawImage(m, 0, 0, w, h); e = g.getImageData(0, 0, w, h).data; g.clearRect(0, 0, w, h); g.drawImage(p, 0, 0); a = g.getImageData(0, 0, w, h); d = a.data;
  for (i = 0; i < d.length; i += 4){ u = e[i] / 255; v = e[i + 1] / 255; if (u < .04 && v < .04) continue; for (j = 0; j < 3; j++) d[i + j] *= 1 + u * (A[j] / 137 - 1) + v * (B[j] / 188 - 1); }
  g.putImageData(a, 0, 0); return tinted[k] = c; }
var AT = { w:[10, 11, 200, 200], sk:[235, 7, 200, 102], hb:[446, 13, 80, 60], key:[546, 33, 28, 48], igk:[583, 12, 74, 74], igp:[668, 12, 74, 74], brake:[763, 3, 56, 50], gas:[819, 3, 44, 76], g4:[236, 115, 146, 102], g5:[386, 115, 146, 102], g6:[536, 115, 146, 102], g7:[686, 115, 146, 102], t:[6, 227, 156, 58], b:[166, 227, 156, 58], d:[326, 227, 156, 58], grip:[528, 232, 40, 40], dial:[586, 227, 48, 48], ku:[650, 229, 51, 35.5], kd:[706, 229, 51, 35.5], mu:[762, 229, 37, 35.5], md:[804, 229, 37, 35.5] };
AT.clutch = AT.brake; var KNOB = ["ball", "white", "eight", "wood", "metal", "truck", "tall"];
function put(c, part, x, y, w, h, crop){ var s = tint(now.n + "s"), a = AT[part]; if (crop) a = [a[0] + crop[0], a[1] + crop[1], crop[2], crop[3]]; if (s) c.drawImage(s, a[0] * Q, a[1] * Q, a[2] * Q, a[3] * Q, x, y, w || a[2], h || a[3]); }
var night = function(){ return bc.contains("cd-dark"); }, seat = function(){ return bc.contains("seat-on") && DASH.on(); };
function dim(c, w, h, a){ c.save(); c.globalCompositeOperation = "source-atop"; c.fillStyle = "rgba(4,7,17," + (a || .64) + ")"; c.fillRect(0, 0, w, h); c.restore(); }
function txt(c, t, x, y, size, col, lit){ var w = String(t).length * size * .62 + 20, h = size * 1.4 + 18, p = K.cached(["cdt", t, size, col, lit].join(), function(){ var q = new K.Pic(w, h); K.say(q, t, w / 2, h / 2, size, { c:col, lit:lit || null }); return q.done(); }); K.show(c, p, x - w / 2, y - h / 2); }

var ROW = ["sigLeftBtn", "hazardPadBtn", "sigRightBtn", "hudLights", "hudWipe", "uiCameraBtn", "uiSoundBtn", "uiMenuBtn"];
var ss = 1;
function plan(auto){
  var p = { auto:auto, sl:0, sr:0 }, k = auto ? 51 : 37, x0 = auto ? 214 : 273.5, st = seat(); ss = cl(parseFloat(getComputedStyle(document.documentElement).getPropertyValue("--steer-scale")) || 1, .8, 1.12);
  if (st){ p.steerLeft = [10, 26, 72, 90]; p.hudHorn = [83, 26, 42, 90]; p.steerRight = [126, 26, 72, 90]; }
  else { var cx = 104 * ss + 2, cy = 120 - 28 * ss; p.steerLeft = [2, cy - 92 * ss, cx - 3, 120 - cy + 92 * ss]; p.steerRight = [cx, cy - 92 * ss, 100 * ss, 120 - cy + 92 * ss]; p.hudHorn = [cx - 27 * ss, cy - 27 * ss, 54 * ss, 54 * ss]; p.wheel = [cx, cy]; }
  ROW.forEach(function(id, i){ p[id] = [x0 + i % 4 * k, 47.5 + (i >> 2) * 35.2, k, 35.2]; });
  p.startBtn = [422.5, 43, 74, 74]; p.stageBrake = [495, 47, 75, 73]; p.pedalBrake = [730, 17, 64, 99]; p.pedalGas = [796, 17, 64, 99]; if (!auto) p.pedalClutch = [207, 25, 62, 93]; p.shifter = auto ? [570, 60, 152, 54] : [574, 18, 142, 98]; return p; }
var TOP = [[[0, 206], [30, 203], [110, 199], [205, 205], [250, 217], [400, 217], [560, 190]], [[0, 206], [60, 203], [110, 203], [200, 207], [250, 216], [400, 216], [560, 196]]];
function top(x){ var P = TOP[now.look.age === 2 ? 1 : 0], y = P[0][1]; for (var i = 0; i < 6; i++){ var a = P[i], b = P[i + 1], t = cl((x - a[0]) / (b[0] - a[0]), 0, 1); if (x >= a[0]) y = a[1] + (b[1] - a[1]) * t * t * (3 - 2 * t); } return y - 182; }
function outline(fl, fr){ var o = [], x; for (x = -Math.ceil(fl); x <= 870 + fr; x += 14) o.push([x, top(x)]); o.push([870 + fr, top(870)], [870 + fr, 121], [-Math.ceil(fl), 121]); return o; }

function paint(bg, p, fl, fr){
  var W = 870 + fl + fr, c = bg.getContext("2d"), s = tint(now.n + (p.auto ? "a" : "m")) || tint(now.n + "a"), i, x; bg.width = Math.round(W * Q); bg.height = 120 * Q; c.setTransform(Q, 0, 0, Q, fl * Q, 0); c.imageSmoothingEnabled = true;
   c.save(); c.shadowColor = "rgba(0,0,0,.8)"; c.shadowBlur = 9 * Q; c.drawImage(s, 0, 0, 870, 120); c.restore();
  if (fl > 0){ c.save(); c.scale(-1, 1); c.drawImage(s, 0, 0, Math.min(fl, 30) * Q, 240, 0, 0, fl, 120); c.restore(); } if (fr > 0) c.drawImage(s, 864 * Q, 0, 4 * Q, 240, 869, 0, fr + 1, 120);
  if (seat()) put(c, "sk", 4, 20);
  if (p.auto && !night()) badge(c);
  if (night()){ dim(c, 870 + fr, 120, .66); if (p.auto) badge(c, 1); if (fl) { c.save(); c.globalCompositeOperation = "source-atop"; c.fillStyle = "rgba(4,7,17,.66)"; c.fillRect(-fl, 0, fl, 120); c.restore(); }
    if (now.look.age === 2 && now.n !== "ra"){ var col = now.look.warm ? "255,206,140" : "120,232,255"; [[7, .10], [3.5, .22], [1.4, .95]].forEach(function(q){ c.strokeStyle = "rgba(" + col + "," + q[1] + ")"; c.lineWidth = q[0]; c.beginPath(); for (x = -fl; x <= 870 + fr; x += 6){ if (x >= 206 && x < 424 && p.auto || !p.auto && x >= 206 && x < 428){ i = 1; continue; } if (i !== 0 || x === -fl){ c.moveTo(x, top(x) + 17.4); i = 0; } else c.lineTo(x, top(x) + 17.4); } c.stroke(); i = 1; }); } }
}
function badge(c, dark){
  var name = String({ ambulance:"Ambulance", fire:"Fire truck" }[S.workCar] || (BODIES[S.bodyIdx] || {}).name || ""), k = now.kind, enamel = /^(l0c|s0c|s0m)$/.test(now.n), x = k === "simple" ? 677 : 646, y = 41.5, max = k === "simple" ? 88 : 132, z = 15, w; if (now.n !== "l0c") name = name.toUpperCase();
  do c.font = "italic 800 " + z + 'px "Barlow Race","Barlow Game",sans-serif'; while ((w = c.measureText(name).width) > max && --z > 8);
  c.textAlign = "center"; c.textBaseline = "middle"; var t = function(col, dx, dy){ c.fillStyle = col; c.fillText(name, x + dx, y + 1 + dy); };
  if (k === "simple"){ var A = now.cabin, lum = (A[0] + A[1] + A[2]) / 3; t(!dark && lum > 96 ? "rgba(255,255,255,.18)" : "rgba(0,0,0,.6)", 0, .8); t(dark ? "#8f938f" : lum > 96 ? "#1b1c1a" : "#b9bcbd", 0, 0); return; }
  if (k === "work" || enamel){ var e = enamel, r = e ? 9.500 : 2.500; c.save(); c.shadowColor = "#000"; c.shadowBlur = 5; c.fillStyle = e ? "#cfd6dc" : "#8d9088"; c.beginPath(); c.roundRect(x - w / 2 - 11, y - 9.500, w + 22, 19, r); c.fill(); c.restore(); c.fillStyle = e ? "#0d1f24" : "#23261f"; c.beginPath(); c.roundRect(x - w / 2 - 9.500, y - 8, w + 19, 16, Math.max(1.500, r - 1.500)); c.fill(); if (!e) [-1, 1].forEach(function(q){ c.fillStyle = "#c9ccc4"; c.beginPath(); c.arc(x + q * (w / 2 + 6), y, 1.300, 0, 7); c.fill(); }); t("rgba(0,0,0,.7)", 0, 1); t(dark ? "#aeb2ab" : e ? "#e9eef2" : "#e6e2d2", 0, 0); return; }
  if (dark){ t("rgba(0,0,0,.9)", .6, 1); t("#8f9aa6", 0, 0); return; }
  if (now.look.pale){ t("rgba(255,255,255,.55)", .3, .8); t("#101318", 0, 0); return; } t("rgba(0,0,0,.9)", .8, 1.300); t("#ffffff", -.3, -.4); t("#c3cad3", 0, 0); }

var TONE = { left:K.GREEN, right:K.GREEN, hazard:K.RED, light:K.GREEN, horn:K.AMBER, camera:K.AMBER, menu:K.AMBER, sound:K.RED, mute:K.RED, wipe:K.CYAN };
var stand = function(){ return !DASH.on() || bc.contains("cd-clear"); };                /* no dash behind the buttons: they bring their own faces */
function face(name){ return function(c, w, h, v){                                         /* a switch. v = how far down / how bright / night */
  var a = v.split("/"), u = +a[0] / 3, glow = +a[1], dark = +a[2], age = now.look.age, ivory = now.look.ivory, big = w > 44, x = w / 2, y = age === 0 ? h / 2 : h / 2 - 3.200, col = TONE[name], horn = name === "horn", alone = stand(), wheel = horn && DASH.on() && !seat();
  if (wheel){ if (u > .1){ var r = w / 2; [[r * .96, .16], [r * .80, .30]].forEach(function(q){ c.fillStyle = "rgba(" + K.AMBER2 + "," + q[1] * u + ")"; c.beginPath(); c.arc(x, h / 2, q[0], 0, 7); c.fill(); }); } return; }
  if (!(horn && seat())){ if (alone || u > .3) put(c, u > .3 ? big ? "kd" : "md" : big ? "ku" : "mu", 0, 0, w, h); if (dark && (alone || u > .3)) dim(c, w, h); } else { y = h / 2; if (u > .1){ c.fillStyle = "rgba(0,0,0," + .34 * u + ")"; c.beginPath(); c.roundRect(2, 2, w - 4, h - 4, 5); c.fill(); } }
  K.show(c, K.cached(["cdf", name, w, h, v, now.n, alone].join(), function(){
    var p = new K.Pic(w, h), t = dark ? [255, 186, 96] : [240, 243, 247], lit = glow > 1, C = glow ? col.map(function(q, i){ return Math.round(t[i] + (Math.min(255, q + 50) - t[i]) * glow / 4); }) : t, s = age === 0 ? 17.5 : big ? 20 : 18, yy = y + u * 1.200, lens = K.circ(x, yy, 11.5);
    if (age === 0 && name !== "menu" && lit) p.glow(lens, col, 8, glow * .2);
    if (name === "menu") K.say(p, "MENU", x, yy, big ? 14.5 : 11.5, { c:ivory && !dark && !alone ? INK : C, lit:dark ? t : null });
    else { var nm = name === "sound" && glow > 2 ? "mute" : name; if (K.hasPaint(nm)) K.painted(p, nm, x, yy, s + (horn ? 2 : 0), 1, lit ? col : dark ? t : null); else K.icon(p, nm, x, yy, s, C, null, lit ? col : dark ? t : null); }
    if (age && !horn){ var lb = age === 1 ? K.box(x, h / 2 + 13 + u * .8, big ? 9 : 7.500, 1.300, .6) : K.box(x, h / 2 + 9.400, big ? 17 : 12, .8, .8); if (age === 1 || glow){ if (glow) p.glow(lb, col, 8, glow * .22); p.fill(lb, col.map(function(q){ return q * (.18 + glow * .205); })); if (glow === 4) p.fill(function(q, r){ return lb(q, r) + .7; }, [255, 255, 255], .5); } }
    return p.done(); })); }; }
function steer(dir){ return function(c, w, h, v){
  var a = v.split("/"), u = +a[0] / 4, dark = +a[1], hot = u > .3 || dark;
  if (DASH.on() && !seat()){ K.show(c, K.cached(["cda", dir, w, h, v, now.n, ss].join(), function(){
    var p = new K.Pic(w, h), R = 88 * ss, cy = 92 * ss, cx = dir < 0 ? w + 2 : -2, old = now.look.age === 0, rr = R * (old ? .80 : now.n === "l2w" || now.look.age === 1 ? .655 : .60), w0 = old ? .60 : .50, w1 = .98, P = [], i, n = 8, k = ss * 1.05, Z = function(r, t){ return [cx + dir * Math.sin(t) * r, cy - Math.cos(t) * r]; };
    for (i = 0; i <= n; i++) P.push(Z(rr + 2.100 * k, w0 + (w1 - w0) * i / n)); P.push(Z(rr + 6 * k, w1), Z(rr, w1 + .22), Z(rr - 6 * k, w1)); for (i = n; i >= 0; i--) P.push(Z(rr - 2.100 * k, w0 + (w1 - w0) * i / n)); var f = K.poly(P, .5);
    p.shadow(f, 0, 1.500, 4, .7); if (hot) p.glow(f, K.AMBER2, 9, Math.max(u, .4) * .8); p.fill(function(x, y){ return f(x, y) - 1.300; }, [4, 5, 7], .8); p.fill(f, u > .3 ? [255, 216, 120] : dark ? [255, 176, 74] : [244, 246, 249]); return p.done(); })); return; }
  put(c, "sk", 0, 0, w, h, dir < 0 ? [6, 6, 72, 90] : [122, 6, 72, 90]); if (u){ c.fillStyle = "rgba(0,0,0," + .30 * u + ")"; c.beginPath(); c.roundRect(1, 1, w - 2, h - 2, 6); c.fill(); } if (dark) dim(c, w, h);
  K.show(c, K.cached(["cdk", dir, w, h, v, now.look.ivory].join(), function(){ var p = new K.Pic(w, h), m = h / 2 + u * 2, s = Math.min(h * .23, w * .30), X = function(q){ return w / 2 + dir * q * s * 1.500; }, A = K.poly([[X(.85), m], [X(0), m - s], [X(0), m - s * .42], [X(-.80), m - s * .42], [X(-.80), m + s * .42], [X(0), m + s * .42], [X(0), m + s]], 1.500);
    if (hot) p.glow(A, K.AMBER2, 9, Math.max(u, .45) * .8); else p.shadow(A, 0, 1.500, 3, .6); p.fill(A, u > .3 ? [255, 216, 120] : dark ? [255, 176, 74] : now.look.ivory ? INK : [240, 243, 247]); return p.done(); })); }; }
var HALF = { gas:[20, 33], brake:[26, 20], clutch:[26, 20] }, NAME = { gas:"GAS", brake:"BRAKE", clutch:"CLUTCH" };
function pedal(name){ return function(c, w, h, v){
  var k = DASH.on() ? 1 : Math.min(w / 66, h / 99, 1.300), P = HALF[name], m = w / 2 - 1, hh = P[1] * k, cy = hh + 17 * k + (h - 2 * hh - 24 * k) * v, col = name === "gas" ? K.GREEN : name === "brake" ? K.RED : [82, 186, 255], z = name === "clutch" ? K.bite() : [0, 0], i, n = 16, y0 = h - 6, st = (h - 25) / n, dark = night(), y1 = cy - hh * .45, y9 = name === "clutch" && DASH.on() ? 20 : 8 * k;
  [["#020304", 10], ["#23272e", 7], ["#4a525d", 3.500], ["#8a939f", 1.200]].forEach(function(q, j){ c.strokeStyle = q[0]; c.lineWidth = q[1] * k; c.lineCap = "butt"; c.beginPath(); c.moveTo(m + (6 - j * .5) * k, y9); c.quadraticCurveTo(m + (6 - j * .5) * k, y9 + (y1 - y9) * .6, m + 2 - j * .4, y1); c.stroke(); });
  var a = AT[name], s = (1 - v * .06) * k; put(c, name, m - 28 * s + (name === "gas" ? 6 * s : 0), cy - (name === "gas" ? 38 : 25) * s, a[2] * s, a[3] * s); if (dark) dim(c, w, h, .5);
  for (i = 0; i < n; i++){ var e = (i + 1) / n, lit = v >= e - .03, zone = z[1] > z[0] && e > z[0] && e - .06 < z[1]; c.fillStyle = lit ? "rgb(" + col + ")" : zone ? "rgba(82,186,255,.62)" : "rgba(160,172,190,.16)"; c.fillRect(w - 4.500, Math.round((y0 - (i + 1) * st) * Q) / Q, zone && !lit ? 3.500 : 2.500, st - 1); }
  var size = (name === "clutch" ? 11.5 : 12.5) * k, bw = (NAME[name].length * 6.300 + 7) * k, y = cy + hh - 9.200 * s; c.fillStyle = "rgba(6,8,11,.88)"; c.beginPath(); c.roundRect(m - bw / 2, y - 7.300 * k, bw, 14.600 * k, 3); c.fill(); txt(c, NAME[name], m, y, size, K.WHITE); }; }
function handbrake(c, w, h, v){
  var u = +v / 8, on = u > .5, k = DASH.on() ? 1 : Math.min(w / 80, h / 73, 1.400), how = now.look.hb; c.save(); if (!DASH.on()) c.translate((w - 80 * k) / 2, (h - 73 * k) / 2); c.scale(k, k);
  if (how === "turn"){ c.save(); c.translate(16, 47); c.rotate(-u * .26); put(c, "hb", -16, -43); c.restore(); } else { var s = how === "pull" ? 1 + u * .11 : 1 - u * .03; c.save(); c.translate(39, 28); c.scale(s, s); if (u && how === "pull"){ c.shadowColor = "rgba(0,0,0,.7)"; c.shadowBlur = 8 * Q; c.shadowOffsetY = 5 * Q * u; } put(c, "hb", -39, -24); c.restore(); }
  if (night()) dim(c, 80, 73, .55);
  if (!how){ c.strokeStyle = on ? "#ff5a42" : night() ? "#d8f6ff" : "#f2f5f8"; c.lineWidth = 1.300; c.beginPath(); c.arc(39, 29.500, 9.500, 0, 7); c.stroke(); txt(c, "P", 39, 29.500, 13, on ? [255, 110, 84] : K.WHITE, on ? K.RED : null); }
  c.fillStyle = "rgba(9,11,14,.74)"; c.beginPath(); c.roundRect(12, 61.500, 55, 11, 2.500); c.fill(); txt(c, "HANDBRAKE", 39.500, 67, 9.500, on ? [255, 120, 100] : [226, 231, 237], on ? K.RED : null); c.restore(); }

var start0 = CONTROLS.start, lever0 = CONTROLS.lever;
CONTROLS.start = function(cv, c, o){
  if (!on()){ cv._d = 0; return start0(cv, c, o); }
  var dark = night(), down = o.push && o.turn > .4, step = Math.round(cl(o.turn, 0, 1) * 30), sw = o.run && !o.push ? Math.round(Math.sin(o.now / 260) * 3 * (1.2 + Math.abs(S.steer || 0) * 2.5)) : 0, beat = Math.round((.55 + .45 * Math.sin(o.now / 330)) * 8), spin = Math.round(o.now / 45), id = [now.id, dark, down, step, sw, o.run, o.push, o.dead, o.power, o.crank ? spin : o.run ? 0 : beat].join(); if (cv._k === id && cv._d) return; cv._k = id; cv._d = 1;
  if (cv.width !== 74 * Q){ cv.width = cv.height = 74 * Q; } c.setTransform(Q, 0, 0, Q, 0, 0); c.imageSmoothingEnabled = true; c.clearRect(0, 0, 74, 74); c.save(); c.shadowColor = "rgba(0,0,0,.7)"; c.shadowBlur = 5; if (o.push) put(c, "igp", 0, 0); else put(c, "igk", 0, 0); c.restore();
  var col = o.crank || o.run ? K.GREEN : o.dead ? [90, 98, 110] : o.push ? K.RED : K.AMBER2, i, a, e, n = o.push ? 40 : 24, r = o.push ? 28.6 : 33.200;
  if (o.push){ if (down){ c.fillStyle = "rgba(0,0,0,.35)"; c.beginPath(); c.arc(37, 37, 27, 0, 7); c.fill(); } if (dark) dim(c, 74, 74, .5); }
  else {
    if (dark) dim(c, 74, 74); var ivory = now.look.ivory && !dark, on2 = [step < 5, step >= 5 && step < 15, step >= 15 && step < 27, step >= 27], at = S.keyPos;
    [["OFF", -1.28, [214, 220, 227]], ["ACC", -.52, K.CYAN], ["ON", .24, K.GREEN], ["START", 1.04, K.AMBER]].forEach(function(q, j){ var hot = at === j; txt(c, q[0], 37 + Math.sin(q[1]) * 22, 37 - Math.cos(q[1]) * 22, 8, hot ? ivory ? [176, 34, 22] : q[2] : ivory ? [70, 58, 42] : [186, 193, 202], hot && !ivory ? q[2] : null); });
    c.save(); c.translate(37, 37); c.rotate(-1.05 + step / 30 * 2.1 + sw * .012); c.shadowColor = "rgba(0,0,0,.6)"; c.shadowBlur = 4; c.shadowOffsetY = 3; put(c, "key", -14, -16); c.restore(); if (dark) dim(c, 0, 0); }
  for (i = 0; i < n; i++){ a = i / n * Math.PI * 2 - Math.PI / 2; e = o.crank ? Math.pow(1 - ((o.now / 700 - i / n + 2) % 1), 2) : o.dead ? .25 : o.run ? o.push ? .55 : 0 : .25 + .75 * beat / 8; if (e < .04) continue; c.fillStyle = "rgba(" + col + "," + (e * .30).toFixed(2) + ")"; c.fillRect(37 + Math.cos(a) * r - 2, 37 + Math.sin(a) * r - 2, 4, 4); c.fillStyle = "rgba(" + col + "," + (.12 + e * .88).toFixed(2) + ")"; c.fillRect(37 + Math.cos(a) * r - 1, 37 + Math.sin(a) * r - 1, 2, 2); }
  if (o.push){ txt(c, o.power ? "POWER" : "START", 37, 32, 13, K.WHITE, dark ? [255, 255, 255] : null); txt(c, o.power ? "ON" : "STOP", 37, 45, 11, [158, 172, 188]); } };

CONTROLS.lever = function(cv, c, o){
  if (o.bike || !on()) return lever0(cv, c, o); CONTROLS.wear(o);
  var W = o.auto ? 152 : 142, H = o.auto ? 54 : 98, k = W / 98, dark = night(), x = o.x * k, y, lit = dark || now.look.age === 2 && !now.look.warm ? [143, 243, 255] : GOLD, gl = lit === GOLD ? K.AMBER2 : [70, 200, 235], plain = now.look.ivory && !dark ? INK : dark ? [196, 142, 74] : K.WHITE;
  if (dark && now.look.age < 2 || now.look.warm){ lit = GOLD; gl = K.AMBER2; }
  if (cv.width !== W * Q || cv.height !== H * Q){ cv.width = W * Q; cv.height = H * Q; } c.setTransform(Q, 0, 0, Q, 0, 0); c.imageSmoothingEnabled = true; c.clearRect(0, 0, W, H);
  var mark = function(t, mx, my, hot, s){ txt(c, t, mx, my, hot ? s + 2 : s, hot ? now.look.ivory && !dark ? [176, 34, 22] : lit : plain, hot && !(now.look.ivory && !dark) ? gl : null); }, T = ["R", "N", "D"], X = [18, 49, 80].map(function(q){ return q * k; });
  if (o.auto){
    var how = o.sp[4]; put(c, how === "buttons" ? "b" : how === "dial" ? "d" : "t", -2, -2); if (dark) dim(c, W, H);
    if (how === "buttons"){ T.forEach(function(t, i){ var hot = o.g === i - 1; if (hot){ c.fillStyle = "rgba(" + gl + ",.20)"; c.beginPath(); c.roundRect(X[i] - 19, 6, 38, 42, 4); c.fill(); } mark(t, X[i], 25, hot, 18); }); return; }
    if (how === "dial"){ c.save(); c.translate(W / 2, H / 2); c.rotate((o.x - 49) / 31 * .95); put(c, "dial", -24, -24); if (dark) dim(c, 0, 0); c.fillStyle = "rgb(" + gl + ")"; c.fillRect(-1.300, -20, 2.600, 8); c.restore(); mark("R", 26, H / 2, o.g === -1, 17); mark("D", W - 26, H / 2, o.g === 1, 17); mark("N", W / 2, H / 2 + 1, o.g === 0, 12); return; }
    T.forEach(function(t, i){ mark(t, X[i], 42, o.g === i - 1, 15); }); c.save(); c.shadowColor = "rgba(0,0,0,.75)"; c.shadowBlur = 5; c.shadowOffsetY = 3; if (dark) c.filter = "brightness(.55)"; put(c, "grip", x - 20, -4); c.restore(); return; }
  var n = 0, s; for (s in o.slot) if (+s > 0) n++; put(c, "g" + cl(n, 4, 7), -2, -2); if (dark) dim(c, W, H);
  for (s in o.slot) mark(s === "-1" ? "R" : s, o.col[o.slot[s][0]] * k, o.slot[s][1] < 0 ? 9.500 : H - 9.500, o.g === +s, 13);
  y = o.y * H / 68; var i = Math.max(0, KNOB.indexOf(o.sp[3])), kn = im("kn"); if (!kn) return; c.save(); c.translate(x, y); if (o.bad){ c.fillStyle = "rgba(255,60,40,.55)"; c.beginPath(); c.arc(0, 0, 23, 0, 7); c.fill(); } c.shadowColor = "rgba(0,0,0,.8)"; c.shadowBlur = 8; c.shadowOffsetX = 3; c.shadowOffsetY = 6; if (dark) c.filter = "brightness(.6)"; c.drawImage(kn, i * 48 * Q, 0, 48 * Q, 48 * Q, -24, -24, 48, 48); c.restore();
  var pale = /white|metal|eight/.test(o.sp[3]); txt(c, o.g < 0 ? "R" : o.g === 0 ? "N" : o.g, x, y - 1, 13, pale ? [22, 25, 32] : K.WHITE, null); };

var wheel = document.createElement("canvas"), wk = "", turn = 0, tf = ""; wheel.id = "cdWheel"; wheel.setAttribute("aria-hidden", "true"); $("cdash").insertBefore(wheel, $("cdSweep"));
function on(){ return typeof onBike === "function" && !onBike() && ready(); }
function dress(p){                                                       /* the wheel: painted once, then only turned */
  if (!p.wheel) return; var k = [now.id, night(), ss].join(); if (k !== wk){ wk = k; wheel.width = wheel.height = 400; var c = wheel.getContext("2d"); c.setTransform(Q, 0, 0, Q, 0, 0); put(c, "w", 0, 0); if (night()) dim(c, 200, 200, .6);
    var q = new K.Pic(40, 40); K.painted(q, "horn", 20, 20, 20, 1, night() ? [255, 186, 96] : null); K.show(c, q.done(), 80, 80); wheel.style.left = p.wheel[0] - 100 * ss + "px"; wheel.style.top = p.wheel[1] - 100 * ss + "px"; wheel.style.width = wheel.style.height = 200 * ss + "px"; } }
var held = {}; ["steerLeft", "steerRight"].forEach(function(id){ var e = $(id), set = function(){ var k = Object.keys(held); S.steerBtn = k.length ? held[k[k.length - 1]] : 0; };
  e.addEventListener("pointerdown", function(q){ held[q.pointerId] = id === "steerLeft" ? -1 : 1; });
  e.addEventListener("pointermove", function(q){ if (!held[q.pointerId]) return; var a = $("steerLeft").getBoundingClientRect(), b = $("steerRight").getBoundingClientRect(), up = document.body.classList.contains("rot"), d = up ? q.clientY - (a.bottom + b.top) / 2 : q.clientX - (a.right + b.left) / 2; if (Math.abs(d) > 7 && Math.sign(d) !== held[q.pointerId]){ held[q.pointerId] = Math.sign(d); set(); } });
  ["pointerup", "pointercancel", "lostpointercapture"].forEach(function(t){ e.addEventListener(t, function(q){ if (held[q.pointerId]){ delete held[q.pointerId]; set(); } }); }); });
function spin(dt){ var want = cl(S.steer || 0, -1, 1) * (1 - .45 * cl(Math.abs(S.speed || 0) / 60, 0, 1)) * 74 + (S.yaw || 0) * -30; turn += (want - turn) * Math.min(1, dt * 11); var t = "rotate(" + turn.toFixed(1) + "deg)"; if (t !== tf) wheel.style.transform = tf = t; }
var seen = "", last = 0;
function changed(){ var k = [on(), now.id, night(), seat(), bc.contains("cd-clear"), bc.contains("auto-box") || !!im(now.n + "m"), S.workCar].join(); if (k === seen) return false; seen = k; wk = ""; CONTROLS.dirty(); if (window.__realism && __realism.redraw) __realism.redraw(); var b = $("startBtn").querySelector("canvas:not(.ctl)"); if (b) b._k = ""; return true; }
window.CARDASH = { on:on, plan:plan, paint:function(bg, p, fl, fr){ paint(bg, p, fl, fr); dress(p); }, outline:outline, changed:changed, spin:function(t){ spin(Math.min(.05, (t - last) / 1000)); last = t; }, now:function(){ return now; } };
addEventListener("DOMContentLoaded", function(){
  var F = { steerLeft:steer(-1), steerRight:steer(1), pedalClutch:pedal("clutch"), pedalBrake:pedal("brake"), pedalGas:pedal("gas"), stageBrake:handbrake }; [["sigLeftBtn", "left"], ["hazardPadBtn", "hazard"], ["sigRightBtn", "right"], ["hudLights", "light"], ["hudWipe", "wipe"], ["hudHorn", "horn"], ["uiCameraBtn", "camera"], ["uiSoundBtn", "sound"], ["uiMenuBtn", "menu"]].forEach(function(q){ F[q[0]] = face(q[1]); });
  CONTROLS.parts.forEach(function(p){ var f = F[p.el.id], a = p.alt; if (/^shift(Up|Down)$/.test(p.el.id)){ var o = p.draw; p.draw = function(c, w, h, v){ if (!on()) return o(c, w, h, v); put(c, "sk", 0, 0, w, h, [6, 6, 72, 90]); if (night()) dim(c, w, h); }; return; } if (!f || !a) return; var d = a.draw; a.draw = function(c, w, h, v){ if (on()){ c.save(); c.imageSmoothingEnabled = true; f(c, w, h, v); c.restore(); } else d(c, w, h, v); }; }); });
})();
