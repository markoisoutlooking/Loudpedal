
(function(){
"use strict";
if (!window.CONTROLS) return;
var $ = function(id){ return document.getElementById(id); }, K = CONTROLS.kit, Q = K.Q, M = K.M, cl = K.cl, box = K.box, circ = K.circ, cap = K.cap, poly = K.poly, H = 122, W = 918, on = false, bc = document.body.classList;
var probe = document.createElement("div"); probe.id = "cdProbe"; document.body.appendChild(probe);
var root = document.createElement("div"); root.id = "cdash"; root.innerHTML = '<canvas id="cdBg" aria-hidden="true"></canvas><div id="cdNight"></div><div id="cdSweep"><i></i><i></i></div>'; document.body.appendChild(root);
var css = document.createElement("style"); document.head.appendChild(css); var bg = $("cdBg"), sweeps = root.querySelectorAll("#cdSweep i");
var step = function(v, to, up, down){ return v < to ? Math.min(to, v + up) : Math.max(to, v - (down || up)); };

/* ---------------------------------------------------------------------
   1. Where everything sits, in design units (918 wide on merk's phone size)
   --------------------------------------------------------------------- */
var IDS = ["steerLeft", "steerRight", "pedalClutch", "sigLeftBtn", "hazardPadBtn", "sigRightBtn", "hudLights", "hudWipe", "hudHorn", "hudNos", "uiCameraBtn", "uiSoundBtn", "uiMenuBtn", "startBtn", "stageBrake"], homes = [], place = {}, was = "";
function plan(){
  var auto = bc.contains("auto-box"), nos = bc.contains("has-nos"), ss = cl(parseFloat(getComputedStyle(document.documentElement).getPropertyValue("--steer-scale")) || 1, .8, 1.25), sw = Math.round(68 * ss), sl = place.sl, sr = place.sr, p = { sl:sl, sr:sr }, x;
  p.steerLeft = [sl + 10, 27, sw, 90]; p.steerRight = [sl + 15 + sw, 27, sw, 90]; x = sl + 22 + sw * 2; if (!auto){ p.pedalClutch = [x + 2, 22, 68, 97]; x += 74; }
  var R = W - sr; p.pedalGas = [R - 76, 14, 68, 105]; p.pedalBrake = [R - 148, 14, 68, 105]; p.shifter = [R - 312, 15, 150, 104]; if (auto) p.shifter = [R - 316, 58, 160, 56];
  p.stageBrake = [R - 392, 47, 74, 72]; p.startBtn = [R - 470, 43, 74, 74];
  /* the switch bank takes what is left in the middle */
  var a = x + 6, b = R - 478, w = Math.min(b - a, 290), c = 5, k = Math.floor(w / c), x0 = Math.round((a + b - k * c) / 2); p.bank = [x0, 46, k * c, 72];
  ["sigLeftBtn", "hazardPadBtn", "sigRightBtn", "hudLights", "hudWipe", "hudHorn", "uiCameraBtn", "uiSoundBtn"].concat(nos ? ["hudNos", "uiMenuBtn"] : ["uiMenuBtn"]).forEach(function(id, i){ var r = i >= c ? 1 : 0, j = i - r * c, wide = !nos && i === 8 ? 2 : 1; p[id] = [x0 + j * k, 46 + r * 36, k * wide, 36]; });
  p.auto = auto; p.nos = nos; return p;
}
/* the top edge of the dashboard: a hood on the left, low in the middle, rising to the console */
function edge(p){ var a = p.sl + 236, b = W - p.sr - 410, c = W - p.sr - 318; return { a:a, b:b, c:c, lo:35, l:14, r:4 }; }
function trace(c, p, d, close){ var e = edge(p); d = d || 0; if (close !== 2) c.beginPath(); c.moveTo(0, e.l + d + 5); c.bezierCurveTo(60, e.l + d - 2, e.a - 90, e.l + d - 2, e.a - 46, e.l + d + 5); c.bezierCurveTo(e.a - 10, e.l + d + 12, e.a - 6, e.lo + d, e.a + 44, e.lo + d); c.lineTo(e.b - 26, e.lo + d); c.bezierCurveTo(e.b + 30, e.lo + d, e.c - 44, e.r + d, e.c + 16, e.r + d); c.lineTo(W, e.r + d); if (close){ c.lineTo(W, H + 2); c.lineTo(0, H + 2); c.closePath(); } }
function dock(){
  var rules = "", R = function(sel, q){ return "#cdash " + sel + "{position:absolute !important;left:" + q[0] + "px !important;top:" + q[1] + "px !important;right:auto !important;bottom:auto !important;width:" + q[2] + "px !important;height:" + q[3] + "px !important;min-width:0 !important;min-height:0 !important;max-width:none !important;margin:0 !important;padding:0 !important;transform:none !important;z-index:1 !important;}"; };
  IDS.forEach(function(id){ if (place[id]) rules += R("#" + id, place[id]) + (id === "startBtn" ? R("#startBtn:not(.on)", place[id]) : ""); });
  rules += R("#pedalGas", place.pedalGas) + R("#pedalBrake", place.pedalBrake) + "#cdash .pedals-card{position:absolute !important;left:0 !important;top:0 !important;right:auto !important;bottom:auto !important;width:0 !important;height:0 !important;z-index:1 !important;}#cdash .shifter{position:absolute !important;left:" + place.shifter[0] + "px !important;top:" + place.shifter[1] + "px !important;right:auto !important;bottom:auto !important;width:" + place.shifter[2] + "px !important;margin:0 !important;z-index:1 !important;}body.auto-box #cdash #pedalClutch{display:none !important;}";
  css.textContent = rules;
}
function moveIn(){ if (homes.length) return; IDS.map($).concat(document.querySelector(".pedals-card"), document.querySelector(".shifter")).forEach(function(el){ if (!el) return; var m = document.createComment("home"); el.parentNode.insertBefore(m, el); homes.push([el, m]); root.appendChild(el); }); }
function moveOut(){ homes.forEach(function(q){ q[1].parentNode.insertBefore(q[0], q[1]); q[1].remove(); }); homes = []; css.textContent = ""; }

/* ---------------------------------------------------------------------
   2. The dashboard itself: padded leather, a trim strip, footwells
   --------------------------------------------------------------------- */
var tiles = {};
function tile(c, id, m, tex, flat){ if (!tiles[id]){ var p = new K.Pic(96, 96), n = m.length - 1; for (var y = 0; y < p.h; y++) for (var x = 0; x < p.w; x++){ var e = Math.min(p.w - x, 24) / 24, v = (tex ? tex(x, y) : 0) * (tex === K.woody || tex === K.brush ? e : 1); p.put(x, y, m[cl(Math.round((flat + v) * n), 0, n)]); } tiles[id] = p.done(); } var q = c.createPattern(tiles[id], "repeat"); q.setTransform(new DOMMatrix([1 / Q, 0, 0, 1 / Q, 0, 0])); return q; }
var LOOK = { rubber:["black", "dark"], metal:["leather", "steel"], chrome:["leather", "steel"], gated:["leather", "carbon"], wood:["tan", "wood"], carbon:["black", "carbon"] };
function paint(){
  var p = place, car = K.car(), pl = car.sp[2], t = K.trim(), look = LOOK[pl] || LOOK.rubber, c = bg.getContext("2d"), g, i; bg.width = W * Q; bg.height = H * Q; c.setTransform(Q, 0, 0, Q, 0, 0); c.imageSmoothingEnabled = false;
  var lin = function(y0, y1, a){ g = c.createLinearGradient(0, y0, 0, y1); a.forEach(function(q){ g.addColorStop(q[0], q[1]); }); return g; }, rr = function(q, d, r){ c.beginPath(); c.roundRect(q[0] - d, q[1] - d, q[2] + d * 2, q[3] + d * 2, r); };
  var skin = tile(c, "skin" + look[0], M[look[0]], pl === "rubber" ? K.grain : K.hide, look[0] === "tan" ? .56 : .46), trimT = tile(c, "trim" + look[1], M[look[1]], { steel:K.brush, dark:K.brush, wood:K.woody, carbon:K.weave }[look[1]], { steel:.56, dark:.4, wood:.5, carbon:.34 }[look[1]]), chrome = function(y, h){ return lin(y, y + h, [[0, "#ffffff"], [.3, "#c3cad3"], [.55, "#3a424d"], [.75, "#7f8894"], [1, "#1a1e24"]]); };
  /* shadow it throws on the road */
  c.save(); c.shadowColor = "rgba(0,0,0,.75)"; c.shadowBlur = 10 * Q; c.fillStyle = "#050608"; trace(c, p, 2, 1); c.fill(); c.restore();
  c.fillStyle = "#030405"; trace(c, p, -1.5, 1); c.fill(); trace(c, p, 0, 1); c.save(); c.clip();
  c.fillStyle = skin; c.fillRect(0, 0, W, H); c.fillStyle = lin(0, H, [[0, "rgba(255,255,255,.1)"], [.35, "rgba(0,0,0,.05)"], [1, "rgba(0,0,0,.5)"]]); c.fillRect(0, 0, W, H);
  /* the rolled top pad: light on its shoulder, dark where it turns under */
  [[1, 3, "rgba(255,255,255,.10)"], [3, 4, "rgba(255,255,255,.22)"], [5, 3, "rgba(255,255,255,.10)"], [8, 3, "rgba(255,255,255,.04)"], [12, 3, "rgba(0,0,0,.28)"], [14.5, 2.5, "rgba(0,0,0,.6)"]].forEach(function(q){ c.strokeStyle = q[2]; c.lineWidth = q[1]; trace(c, p, q[0]); c.stroke(); });
  /* the seam: two rows of thread */
  var st = K.hue(t.stitch || (pl === "rubber" ? "#5b6470" : "tint")); c.setLineDash([3.5, 2.5]); [[10, 1], [19, 1]].forEach(function(q){ c.lineWidth = 1.4; c.strokeStyle = "rgba(0,0,0,.7)"; trace(c, p, q[0] + .8); c.stroke(); c.lineWidth = 1; c.strokeStyle = "rgba(" + st + ",.85)"; trace(c, p, q[0]); c.stroke(); }); c.setLineDash([]);
  /* the trim strip runs behind the switches and the start button, edged in metal */
  var s0 = p.bank[0] - 8, s1 = p.stageBrake[0] - 1, sq = [s0, 41, s1 - s0, 90];
  c.save(); c.shadowColor = "rgba(0,0,0,.8)"; c.shadowBlur = 5 * Q; rr(sq, 1.5, 9); c.fillStyle = chrome(39, 60); c.fill(); c.restore(); rr(sq, 0, 8); c.fillStyle = trimT; c.fill(); c.fillStyle = lin(41, H, [[0, "rgba(255,255,255,.2)"], [.12, "rgba(255,255,255,.02)"], [1, "rgba(0,0,0,.45)"]]); c.fill();
  var well = function(q, r, floor){ rr(q, 2.5, r + 2); c.fillStyle = lin(q[1], q[1] + q[3], [[0, "#07080a"], [.7, "#20252c"], [1, "#69727e"]]); c.fill(); rr(q, 0, r); c.fillStyle = "#050608"; c.fill(); c.save(); c.clip(); if (floor){ c.fillStyle = tile(c, "mat", M.rubber, function(x, y){ return (x >> 1) % 4 === 0 ? -.12 : (y >> 1) % 6 === 0 ? .08 : 0; }, .34); c.globalAlpha = .9; c.fillRect(q[0], q[1], q[2], q[3]); c.globalAlpha = 1; c.fillStyle = lin(q[1], q[1] + q[3], [[0, "rgba(0,0,0,.95)"], [.4, "rgba(0,0,0,.72)"], [1, "rgba(0,0,0,.12)"]]); c.fillRect(q[0], q[1], q[2], q[3]); } c.strokeStyle = "rgba(0,0,0,.8)"; c.lineWidth = 5; rr(q, 1, r); c.stroke(); c.restore(); };
  well([p.bank[0] - 3, p.bank[1] - 3, p.bank[2] + 6, 78], 6);
  /* footwells for the pedals, with a rubber mat */
  if (!p.auto) well([p.pedalClutch[0], 34, 68, H], 9, 1); var fx = p.pedalBrake[0] - 1, fw = p.pedalGas[0] + 69 - fx; well([fx, 21, fw, H], 10, 1);
  /* the socket of the start button */
  var cx = p.startBtn[0] + 37, cy = p.startBtn[1] + 37; g = c.createRadialGradient(cx, cy, 34, cx, cy, 47); g.addColorStop(0, "rgba(0,0,0,.85)"); g.addColorStop(1, "rgba(0,0,0,0)"); c.fillStyle = g; c.fillRect(cx - 48, cy - 48, 96, 96);
  /* automatic: a metal name plate above the selector */
  if (p.auto){ var q = [p.shifter[0] + 4, 26, 152, 25]; c.save(); c.shadowColor = "#000"; c.shadowBlur = 6; rr(q, 0, 5); c.fillStyle = trimT; c.fill(); c.restore(); c.strokeStyle = "rgba(0,0,0,.6)"; c.lineWidth = 1; c.stroke(); var name = String({ ambulance:"Ambulance", fire:"Fire truck" }[S.workCar] || (BODIES[S.bodyIdx] || {}).name || "").toUpperCase(), z = 15, dark = look[1] === "steel"; do c.font = 'italic 800 ' + z + 'px "Barlow Race","Barlow Game",sans-serif'; while (c.measureText(name).width > 138 && --z > 8); c.textAlign = "center"; c.textBaseline = "middle"; c.fillStyle = dark ? "rgba(255,255,255,.6)" : "rgba(0,0,0,.8)"; c.fillText(name, q[0] + 76, 40); c.fillStyle = dark ? "#15181d" : "#eef1f5"; c.fillText(name, q[0] + 76, 39); }
  c.restore();
  c.strokeStyle = "rgba(255,255,255,.22)"; c.lineWidth = .8; trace(c, p, .5); c.stroke();
  /* the reflections stay inside the dashboard's outline */
  var P = []; [0, 60, 120].forEach(function(x){ P.push([x, edge(p).l + 4]); }); var e = edge(p); P.push([e.a - 46, e.l + 6], [e.a - 14, e.l + 14], [e.a + 14, e.lo - 1], [e.a + 44, e.lo], [e.b - 26, e.lo], [e.b + 14, e.lo - 6], [e.c - 20, e.r + 4], [e.c + 16, e.r], [W, e.r], [W, H], [0, H]); var clip = "polygon(" + P.map(function(q){ return q[0] + "px " + (q[1] + 1) + "px"; }) + ")"; $("cdSweep").style.clipPath = clip; $("cdNight").style.clipPath = clip;
}

/* ---------------------------------------------------------------------
   3. The parts, redrawn as real car hardware
   --------------------------------------------------------------------- */
var night = function(){ return bc.contains("cd-dark"); }, lamps = -9, sweep = function(i){ var t = performance.now() / 1000 - lamps - .1 - i * .06; return t > 0 && t < .75 ? 1 : 0; };
var easeBy = {}, ease = function(id, to, up, down){ var v = easeBy[id] || 0; return easeBy[id] = step(v, to, up, down); };
/* a rocker switch: two faces that tilt when you press, a printed symbol, a small lamp */
function rocker(name, last){ return function(c, w, h, v){ var a = v.split("/"), press = +a[0], glow = +a[1], dark = +a[2]; K.show(c, K.cached(["rk", name, w, h, v].join(), function(){
  var p = new K.Pic(w, h), f = box(w / 2, h / 2, w / 2 - 1, h / 2 - 1, 3.5), T = { left:K.GREEN, right:K.GREEN, hazard:K.RED, power:K.RED, light:K.GREEN, horn:K.AMBER, camera:K.AMBER, menu:K.AMBER, sound:K.RED, mute:K.RED, nos:K.CYAN, wipe:K.CYAN }[name], u = press / 3;
  /* the top half leans away and the bottom half catches light; pressing flips that */
  p.shape(f, M.black, { soft:3, flat:.36 - u * .12, pop:.8, rim:.5, inset:u > .6, tex:function(x, y){ var q = (y / Q - h / 2) / h; return -q * (.2 - u * .34) + K.grain(x, y) * .6; } });
  p.near(function(x, y){ return Math.max(f(x, y) + 1.5, y - 3.2 - u); }, 0, function(x, y){ this.put(x, y, [255, 255, 255], .18 * (1 - u * .8)); });
  var tint = name === "hazard" ? [255, 96, 78] : dark ? [255, 186, 96] : [232, 236, 241], C = glow ? T.map(function(q, i){ return Math.round(tint[i] + (Math.min(255, q + 50) - tint[i]) * glow / 4); }) : tint, y = h / 2 - 3 + u * 1.4;
  if (name === "menu") K.say(p, "MENU", w / 2, y, w > 60 ? 17 : 13.5, { c:C, lit:dark ? tint : null }); else if (name === "nos") K.say(p, "N2O", w / 2, y, 16, { c:C, lit:dark ? tint : null }); else { var nm = name === "sound" && glow > 2 ? "mute" : name; if (K.hasPaint(nm)) K.painted(p, nm, w / 2, y, 21, glow > 1 || dark ? 1 : .92, glow > 1 ? T : dark ? tint : null); else K.icon(p, nm, w / 2, y, 20, C, null, glow > 1 ? T : dark ? tint : null); }
  var ly = h - 6 + u, lb = box(w / 2, ly, 8, 1.4, 1); p.shape(function(x, y){ return lb(x, y) - 1; }, M.slot, { soft:1, inset:1, ink:0 }); if (glow) p.glow(lb, T, 7, glow * .2); p.fill(lb, T.map(function(q){ return q * (.16 + glow * .21); })); if (glow === 4) p.fill(function(x, y){ return lb(x, y) + .8; }, [255, 255, 255], .6); return p.done(); })); }; }
/* steering: a big leather-faced key in a metal frame that sinks and lights up */
function steerKey(dir){ return function(c, w, h, v){ var a = v.split("/"), u = +a[0] / 4, dark = +a[1]; K.show(c, K.cached(["sk", dir, w, h, v].join(), function(){
  var p = new K.Pic(w, h), t = K.trim(), hw = w / 2 - 1, X = function(q){ return w / 2 + dir * q * hw; }, F = poly([[X(-.88), 6], [X(.55), 6], [X(.9), h * .3], [X(.9), h * .7], [X(.55), h - 6], [X(-.88), h - 6]], 5), In = function(k){ return function(x, y){ return F(x, y) + k; }; }, rim = t.rim === M.dark ? M.steel : t.rim, face = t.body === M.carbon ? M.leather : t.body;
  p.shape(F, rim, { soft:3, chrome:1 }); p.fill(In(2.6), [2, 3, 4]); if (u) p.glow(In(3), K.AMBER2, 7, u * .8);
  var G = function(x, y){ return F(x, y - u * 2) + 4 + u * 1.2; }; p.shape(G, face, { soft:12, flat:(face === M.tan ? .52 : .4) - u * .1, tex:face === M.black ? K.grain : K.hide, pop:1.1, rim:.4, ink:0, inset:u > .7 });
  var st = K.hue(t.stitch || "tint"); p.near(function(x, y){ return G(x, y) + 5; }, .3, function(x, y, d){ if (d > -.6 && (x + y) % 7 < 4) this.put(x, y, st, .8); });
  /* the arrow is a metal inlay, lit from behind */
  var m = h / 2 + u * 2, s = h * .23, A = poly([[X(.42), m], [X(-.06), m - s], [X(-.06), m - s * .42], [X(-.52), m - s * .42], [X(-.52), m + s * .42], [X(-.06), m + s * .42], [X(-.06), m + s]], 1.6); p.shadow(A, 0, 1.5, 3, .8); p.shape(function(x, y){ return A(x, y) - 1.4; }, M.slot, { soft:1.4, inset:1, flat:.2, ink:0 });
  if (u || dark) p.glow(A, K.AMBER2, 8, Math.max(u, .5) * .75); if (u > .4 || dark) p.near(A, 0, function(x, y){ this.put(x, y, [255, 206 - (y / Q - m + s) * .8, 104]); }); else p.shape(A, M.steel, { soft:2.6, flat:.62, tex:K.brush, ink:0 });
  p.shine(function(x, y){ return Math.max(G(x, y) + 2, y - m + 14 + (x - w / 2) * dir * .2); }, 6, m, .13 * (1 - u)); return p.done(); })); }; }
/* pedals: brushed aluminium with rubber grips on sporty cars, a ribbed rubber block in a metal frame on old ones */
var SIZE = { gas:[21, 34], brake:[27, 21], clutch:[27, 21] };
function pad(name, deep){ return K.cached(["dp", name, deep].join(), function(){
  var s = 1 - deep * .02, hw = SIZE[name][0] * s, hh = SIZE[name][1] * s, w = 72, h = 92, m = 36, n = 44, p = new K.Pic(w, h), tall = name === "gas", pl = K.car().sp[2], old = pl === "wood" || pl === "chrome" || pl === "rubber", i, j, lb = { gas:"GAS", brake:"BRAKE", clutch:"CLUTCH" }[name];
  var f = tall ? poly([[m - hw + 7, n - hh + 4], [m + hw - 5, n - hh + 4], [m + hw - 4, n + hh - 4], [m - hw + 4, n + hh - 4]], 4) : poly([[m - hw + 6, n - hh + 4], [m + hw - 6, n - hh + 4], [m + hw - 4, n + hh - 5], [m - hw + 4, n + hh - 5]], 4), In = function(k){ return function(x, y){ return f(x, y) + k; }; };
  p.shadow(f, 2, 9 - deep, 9, .85); p.shape(function(x, y){ return f(x, y - 3); }, M.dark, { soft:3, flat:.3 });
  if (old){ p.shape(f, M.steel, { soft:2.6, chrome:1 }); p.shape(In(2.8), M.rubber, { soft:4, flat:.46, pop:1, tex:K.grain }); var lo = n - hh + 6, hi = n + hh - 17 * s; for (j = lo; j < hi; j += 5.5) p.shape(function(x, y){ return Math.max(cap(m - hw, j, m + hw, j, 1.7)(x, y), f(x, y) + 5.5); }, M.rubber, { soft:1.8, flat:.66, pop:1.2, ink:.6 }); }
  else { p.shape(f, M.steel, { soft:3.4, flat:.55, tex:K.brush, pop:1, rim:.4 }); p.shine(function(x, y){ return Math.max(f(x, y) + 3, x + y * .5 - m - n * .5 + 2); }, n - hh, n + hh, .3); var top = n - hh + 9 * s, rows = tall ? 4 : 2; for (j = 0; j < rows; j++) p.shape(cap(m - hw + 9, top + j * 9.8 * s, m + hw - 9, top + j * 9.8 * s, 2.9), M.rubber, { soft:2.6, flat:.5, pop:1.1, tex:K.grain }); [[-1, 1], [1, 1]].forEach(function(q){ if (tall) K.screw(p, m + q[0] * (hw - 7), n + hh - 19 * s); }); }
  K.say(p, lb, m, n + hh - 8.5 * s, (tall ? 14 : 13) * s, old ? { c:K.WHITE } : { c:[14, 17, 22], cut:1 }); return p.done(); }); }
function pedal(name){ return function(c, w, h, v){
  var col = name === "gas" ? K.GREEN : name === "brake" ? K.RED : [82, 186, 255], P = SIZE[name], m = w / 2 - 2, lo = h - P[1] - 5, hi = P[1] + 20, cy = lo + (hi - lo) * v, z = name === "clutch" ? K.bite() : [0, 0], i, n = 20, y0 = h - 7, st = (h - 30) / n;
  /* the arm swings from its hinge under the dashboard */
  var end = cy - P[1] * .4, bend = m + 5; [["#020304", 11, 1], ["#262c34", 8, 0], ["#525c68", 5, -.5], ["#98a2ae", 1.5, -2]].forEach(function(q){ c.strokeStyle = q[0]; c.lineWidth = q[1]; c.beginPath(); c.moveTo(bend + q[2], 8); c.quadraticCurveTo(bend + q[2] + 1, 8 + (end - 8) * .6, m + q[2], end); c.stroke(); });
  /* how far it is down: a thin strip of light on the wall */
  for (i = 0; i < n; i++){ var a = (i + 1) / n, lit = v >= a - .03, zone = z[1] > z[0] && a > z[0] && a - .05 < z[1]; c.fillStyle = lit ? "rgb(" + col + ")" : zone ? "rgba(82,186,255,.62)" : "rgba(160,172,190,.13)"; c.fillRect(w - 5, Math.round((y0 - (i + 1) * st) * Q) / Q, zone && !lit ? 3.5 : 2.5, st - 1); }
  K.show(c, pad(name, Math.round(v * 5)), m - 36, cy - 44); }; }
/* handbrake: leather grip, chrome button, a boot that stretches as it comes up */
function brakeLever(c, w, h, v){ K.show(c, K.cached(["dh", v, w, h].join(), function(){
  var p = new K.Pic(w, h), t = K.trim(), u = v / 8, px = 14, py = h - 22, a = -.14 - u * .5, dx = Math.cos(a), dy = Math.sin(a), at = function(q, r){ return [px + dx * q - dy * (r || 0), py + dy * q + dx * (r || 0)]; }, L = w - 24, e = at(L - 6), g = at(20), b = at(L), hideM = t.body === M.tan ? M.tan : M.leather, rim = t.rim === M.dark ? M.steel : t.rim, i;
  p.shadow(cap(px, py, b[0], b[1], 7, 8), 1, 7, 7, .8); p.shape(box(24, h - 17, 22, 7, 6), rim, { soft:2, chrome:1 }); p.shape(box(24, h - 17, 20, 5.200, 4.500), M.slot, { soft:3, inset:1 });
  for (i = 0; i < 6; i++){ var q = at(4 + i * 3.4), k = i / 5; p.shape(cap(q[0] - (1 - k) * 7, q[1] + 3 - k * 2, q[0] + (1 - k) * 8, q[1] + 6 - k * 5, 7 - k * 1.500), hideM, { soft:3.500, flat:.34 + (i % 2) * .1, pop:1.1, tex:K.hide }); }
  p.shape(cap(at(17)[0], at(17)[1], b[0], b[1], 3.600), M.steel, { soft:3.600, chrome:1 }); p.shape(cap(g[0] + dx * 3, g[1] + dy * 3, e[0], e[1], 6, 7.800), hideM, { soft:8, flat:.46, pop:1.15, tex:K.hide, rim:.6 }); for (i = 26; i < L - 8; i += 4){ var s = at(i, -.500); p.rect(s[0], s[1], 2, 1, K.hue(t.stitch || "#9aa3ae"), .9); }
  [21, L - 4].forEach(function(q, i){ var r = 5.500 + i * 2, k = at(q, r), n = at(q, -r); p.shape(cap(k[0], k[1], n[0], n[1], 1.700), rim, { soft:1.700, chrome:1 }); }); var z = at(L + 1), z2 = at(L + 5 - u * 2.500); if (u > .5) p.glow(cap(z[0], z[1], z2[0], z2[1], 4), K.RED, 7, .8); p.shape(cap(z[0], z[1], z2[0], z2[1], 4), M.red, { soft:4, flat:.5 + u * .14, pop:1 });
  K.say(p, "HANDBRAKE", w / 2 + 1, h - 5, 11.500, { c:u > .5 ? [255, 120, 100] : [214, 220, 228], lit:u > .5 ? K.RED : null }); return p.done(); })); }

function wire(){
  var by = {}; CONTROLS.parts.forEach(function(p){ by[p.el.id] = p; }); var held = {}, blink = function(){ return S._sigPhase === undefined ? 1 : S._sigPhase ? 0 : 1; }, dk = function(){ return night() ? 1 : 0; }, is = function(id){ return $(id).getAttribute("aria-pressed") === "true"; };
  var lampOf = { sigLeftBtn:function(){ return is("sigLeftBtn") || S.hazard ? blink() : 0; }, sigRightBtn:function(){ return is("sigRightBtn") || S.hazard ? blink() : 0; }, hazardPadBtn:function(){ return is("hazardPadBtn") ? blink() : 0; }, hudLights:function(){ return is("hudLights"); }, hudWipe:function(){ return (S.wipe || 0) / 2; }, uiSoundBtn:function(){ return S.sound === false; }, startBtn:function(){ return 1; } };
  [["sigLeftBtn", "left"], ["hazardPadBtn", "hazard"], ["sigRightBtn", "right"], ["hudLights", "light"], ["hudWipe", "wipe"], ["hudHorn", "horn"], ["uiCameraBtn", "camera"], ["uiSoundBtn", "sound"], ["uiMenuBtn", "menu"], ["hudNos", "nos"], ["startBtn", "power"]].forEach(function(q, i){ var id = q[0], el = $(id), p = by[id]; if (!el || !p) return;
    ["pointerdown", "pointerup", "pointercancel", "pointerleave"].forEach(function(t){ el.addEventListener(t, function(){ held[id] = t === "pointerdown" ? performance.now() + 110 : held[id] > 1e9 ? 0 : held[id] || 0; if (t === "pointerdown") held[id + "d"] = 1; else held[id + "d"] = 0; }); });
    p.alt = { draw:rocker(q[1]), state:function(){ var down = held[id + "d"] || performance.now() < (held[id] || 0), l = lampOf[id] ? lampOf[id]() : id === "hudNos" ? !el.classList.contains("empty") : down; if (sweep(i)) l = id === "uiSoundBtn" ? 0 : 1; return ease(id, down ? 3 : 0, 1.5, .5) + 0 === 0 ? "0/" + Math.ceil(ease(id + "l", l * 4, 1.3, .6)) + "/" + dk() : Math.ceil(easeBy[id]) + "/" + Math.ceil(ease(id + "l", l * 4, 1.3, .6)) + "/" + dk(); } }; });
  [["steerLeft", -1], ["steerRight", 1]].forEach(function(q){ by[q[0]].alt = { draw:steerKey(q[1]), state:function(){ return Math.ceil(ease(q[0], S.steerBtn === q[1] ? 4 : 0, 1.4, .6)) + "/" + dk(); } }; });
  /* pedals follow the thumb, then settle with a little spring of their own */
  [["pedalClutch", "clutch"], ["pedalBrake", "brake"], ["pedalGas", "gas"]].forEach(function(q){ var th = $(q[0]).querySelector(".thumb"), x = 0, v = 0; by[q[0]].alt = { draw:pedal(q[1]), num:1, state:function(){ var to = cl((parseFloat(th.style.bottom) || 0) / 100, 0, 1); v += (to - x) * .3; v *= .62; x += v; if (Math.abs(to - x) < .004 && Math.abs(v) < .004){ x = to; v = 0; } return Math.round(cl(x, -.03, 1.02) * 100) / 100; } }; });
  var hx = 0, hv = 0; by.stageBrake.alt = { draw:brakeLever, num:1, state:function(){ hv += ((S.handbrake ? 1 : 0) - hx) * .22; hv *= .7; hx += hv; return Math.round(cl(hx, 0, 1.18) * 8); } };
}

/* ---------------------------------------------------------------------
   4. Every frame: fits the screen, shakes with the engine, slides the light
   --------------------------------------------------------------------- */
var n = 0, ran = false, kick = 0, kv = 0, gear = 0, moved = "", wasKind = "", key = "", scale = 1, up = 0;
function fit(){
  var w = probe.offsetWidth, h = probe.offsetHeight, gas = $("pedalGas"), g = getComputedStyle(gas), want = w > h && !bc.contains("rl-cock") && gas.offsetWidth > 0 && g.visibility !== "hidden" && +g.opacity > .05;   /* no pedals on screen (breakdown help, dyno, photo): the other buttons go back to their own places */
  if (!bc.contains("cd-look")){ bc.add("cd-look"); CONTROLS.dirty(); }      /* every button has the dashboard look, also upright and where the dashboard itself is away */
  if (want !== on){ on = want; bc.toggle("cd-on", on); if (on) moveIn(); else moveOut(); CONTROLS.dirty(); if (window.__realism && __realism.redraw) __realism.redraw(); key = was = ""; }
  var see = on && (clear || S.camera !== "chase" && S.camera !== "cockpit"); if (see !== bc.contains("cd-clear")) bc.toggle("cd-clear", see);
  var help = $("rsHelp"); tall = !on && w > h && bc.contains("rs-on") && help && help.offsetHeight ? 1 - (help.offsetHeight + 14) / h : 0;      /* breakdown help lies along the bottom too */
  var dark = !!(window.PX ? PX.dark : typeof PX !== "undefined" && PX.dark); if (dark !== night()) bc.toggle("cd-dark", dark);
  if (!on) return; var cs = getComputedStyle(probe); scale = cl(w / 918, .72, 1.2); up = parseFloat(cs.paddingBottom) || 0; W = Math.round(w / scale); tall = 1 - (up + (H - 14) * scale) / h;
  place.sl = Math.round((parseFloat(cs.paddingLeft) || 0) / scale); place.sr = Math.round((parseFloat(cs.paddingRight) || 0) / scale); place = plan(); var k = JSON.stringify(place) + W; if (k !== was){ was = k; root.style.width = W + "px"; root.style.height = H + "px"; dock(); key = ""; }
  var c = K.car(), k2 = [c.sp.join(), c.tint, S.bodyIdx].join(); if (k2 !== key){ key = k2; paint(); }
}
function frame(now){
  requestAnimationFrame(frame); if (bc.contains("ui-home")){ n = 0; return; } var kind = bc.contains("auto-box") + "/" + bc.contains("rl-cock") + bc.contains("rs-on") + bc.contains("on-dyno") + S.camera + clear + S.bodyIdx; if (n++ % 15 === 0 || kind !== wasKind){ wasKind = kind; fit(); } if (!on) return;
  var run = S.engineOn && !(S.cranking > 0); if (run && !ran) lamps = now / 1000; ran = run; if (S.gear !== gear){ gear = S.gear; kv += 1.1; }
  /* cranking shakes hard, a cold or broken engine is rough, a healthy one is smooth, so the buttons stay still under your fingers */
  var amp = S.cranking > 0 ? 1.1 : run && S.pistonBroken ? .5 : 0; kv += -kick * .25; kv *= .74; kick += kv; if (Math.abs(kick) < .02 && Math.abs(kv) < .02) kick = kv = 0; if (S.uiPaused) amp = 0;
  var tf = "translate(" + (amp * .5 * Math.sin(now * .083)).toFixed(2) + "px," + (-up + kick + amp * Math.sin(now * .11)).toFixed(2) + "px) scale(" + scale.toFixed(4) + ")"; if (tf !== moved) root.style.transform = moved = tf;
  /* street lights at night, sun between the trees by day */
  var gap = W * .8, off = (S.distance || 0) * 34 % (gap * 2); for (var i = 0; i < 2; i++){ var x = W - (off + i * gap) % (gap * 2); sweeps[i].style.transform = "translate3d(" + x.toFixed(1) + "px,0,0)"; }
  if (run){ var cv = $("startBtn").querySelector("canvas:not(.ctl)"); if (cv) CONTROLS.start(cv, cv.getContext("2d"), { push:window.__engine ? __engine.push() : true, turn:window.__engine && __engine.keyTurn && !__engine.push() ? __engine.keyTurn() : 2 / 3, run:true, power:!!(typeof eng === "function" && eng().electric), now:now }); }
}
/* the camera button has one step more: side view with the dashboard, side view with see-through controls, then the other cameras */
$("cameraBtn").addEventListener("click", function(e){ if (!on || S.camera !== "chase"){ clear = false; return; } clear = !clear; if (clear){ e.stopImmediatePropagation(); say("See-through controls."); } }, true);
addEventListener("DOMContentLoaded", function(){ wire(); requestAnimationFrame(frame); if (document.fonts && document.fonts.load) document.fonts.load('italic 800 16px "Barlow Race"', "A").then(function(){ key = ""; }, function(){}); });
/* top(): how far down the screen the road may reach, 0 to 1, or 0 when nothing is in the way */
var tall = 0, clear = false; window.DASH = { clear:function(){ return clear; }, scale:function(){ return on ? scale : 0; },  on:function(){ return on; }, top:function(){ return tall; }, repaint:function(){ key = ""; } };
})();
