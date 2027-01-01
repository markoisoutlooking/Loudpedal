window.NAV = (function(){
"use strict";
var $ = function(i){ return document.getElementById(i); }, N = { dest:"" }, body = document.body, SEE = 1000, BACK = 130;
var PIC = { garage:"bay", store:"shelf", shop:"lift", toll:"toll", dealer:"tag", mine:"tools", auction:"gavel", crews:"flags" }, COL = { service:["#1d56a0","#3f86dc"], place:["#1f6b45","#3fa56d"], dest:["#ffd21f","#fff0a0"], job:["#c96a08","#f0a040"], alarm:["#b3170f","#f0564a"] };
var icon = function(p){ return p.gas ? eng().electric ? "ev" : "gas" : PIC[p.id] || "map"; };
var far = function(m){ return roadFar(m); };
var trip = function(){ return window.LP_ROADS && LP_ROADS.on; };
var here = function(g, w){ return g < 0 && g > -w ? 0 : g; };
function job(){
  var d = S.distance, m = S.mode, g; if (trip()) return null;
  if (m === "taxi" && isFinite(S.taxiDist)) return { id:"job" + S.taxiState, icon:S.taxiState === "pickup" ? "taxiup" : "taxidrop", name:S.taxiState === "pickup" ? "Passenger" : "Drop off here", gap:here(S.taxiDist - d, 16), kind:"job", side:2 };
  if (m === "delivery") return S.deliveryLeft > 0 ? { id:"job", icon:"parcel", name:"Deliver here", gap:S.deliveryLeft, kind:"job", side:1 } : null;
  if (m === "ambulance") return { id:"job" + !!(window.RESCUE && RESCUE.carry), icon:window.RESCUE && RESCUE.carry ? "hosp" : "medic", name:window.RESCUE && RESCUE.carry ? "Hospital" : "Accident", gap:here(S.incidentDist - d, 22), kind:"alarm", side:window.RESCUE && RESCUE.carry ? 1 : 2 };
  if (m === "fire") return { id:"job", icon:"hose", name:"House on fire", gap:here(S.incidentDist - d, 22), kind:"alarm", side:1 };
  if (m === "drawbridge" && S.bridgeGapAt > d) return { id:"br", icon:"bridge", name:"Drawbridge", gap:S.bridgeGapAt - d, kind:"service" };
  if (m === "airace" || m === "championship") return { id:"fin", icon:"flags", name:"Finish", gap:Math.max(0, (S.raceFinish || 1200) - d), kind:"dest" };
  if (m === "touge" && S.opponents && S.opponents[0]){ g = S.opponents[0].dist - d; return { id:"riv", icon:"helmet", name:g < 0 ? "Rival behind you" : "Rival", gap:g, kind:"job" }; }
  if (m === "tunnel"){ g = 700 - (d % 700); return S.inTunnel ? { id:"tin", icon:"tunnel", name:"Tunnel ends", gap:430 - (d % 700), kind:"service" } : { id:"tun", icon:"tunnel", name:"Tunnel", gap:d < 60 ? 60 - d : g, kind:"service" }; }
  return null;
}
function score(){
  var m = S.mode; if (trip()) return "";
  if (m === "weave") return Math.round(S.weaveScore || 0) + " x" + (S.weaveCombo || 1).toFixed(1);
  if (m === "city" || m === "rushhour") return S.nearMiss ? S.nearMiss + (S.nearMiss === 1 ? " near miss" : " near misses") : "";
  if (m === "delivery") return S.deliveryLeft > 0 ? Math.max(0, Math.round(100 - (S.damage - S.deliveryDamage0) * 2)) + "% intact" : "Delivered";
  if (m === "taxi") return S.taxiFare > 0 ? fmtMoney(payOf(S.taxiFare)) : "";
  if (m === "ambulance") return Math.round(callTime()) + " s"; if (m === "fire") return "Water " + Math.round(S.sprayLeft) + "%";
  if (m === "airace" || m === "championship") return "Place " + S.racePos + " of 4";
  return "";
}
var ROADPIC = { highway:"toll", country:"steer", village:"home", city:"go", mountain:"peak", coast:"palm", desert:"cact", forest:"deer", tunnel:"tunnel", bridge:"bridge" };
N.marks = function(){
  var o = [], j = job(), d = S.distance; if (trip()){ var K = LP_ROADS.next && LP_ROADS.next(); if (K) o.push({ id:"seg" + K.no, icon:ROADPIC[K.id] || "map", name:K.name, gap:K.gap, kind:"place" }); return o; }
  if (RING.on() && !S.career_run) RING.ahead(4200, BACK).forEach(function(q){ o.push({ id:q.p.id, icon:icon(q.p), name:q.p.name, gap:q.gap, kind:q.p.id === N.dest ? "dest" : q.p.gas || q.p.toll ? "service" : "place", side:q.p.toll ? 0 : 1, ring:1 }); });
  if (j) o.push(j); return o.sort(function(a, b){ return a.gap - b.gap; });
};
N.next = function(M){
  M = M || N.marks(); var j = M.filter(function(q){ return !q.ring; })[0]; if (j) return j;
  var A = M.filter(function(q){ return q.gap > -20; }); if (N.dest){ var g = RING.at(N.dest, S.distance - 25) - S.distance, p = RING.by[N.dest]; return { id:N.dest, icon:icon(p), name:p.name, gap:g, kind:"dest", side:1, ring:1 }; }
  var low = S.fuel < 16, gas = A.filter(function(q){ return q.icon === icon({ gas:1 }); })[0]; if (low && gas) return Object.assign({}, gas, { kind:"alarm", name:eng().electric ? "Charger, battery is low" : "Gas, tank is low" });
  if (S.engBlown || S.pistonBroken || S.boxBroken){ var w = RING.at("shop", S.distance - 7) - S.distance; return { id:"shop", icon:"lift", name:"Workshop", gap:w, kind:"alarm", side:1, ring:1 }; }
  return A[0] || null;
};
var said = "", lastGap = 1e9;
N.to = function(id){ N.dest = id && RING.by[id] ? id : ""; said = ""; lastGap = 1e9; };
var word = function(p){ return p.gas ? eng().electric ? "the charger" : "the gas station" : p.say || "the " + p.name.toLowerCase(); };
function guide(){
  if (!N.dest || !RING.on() || S.uiPaused) return; var p = RING.by[N.dest], g = RING.at(N.dest, S.distance - 25) - S.distance;
  if (g > lastGap + 2000){ said = ""; say("You passed " + word(p) + ". It comes round again in " + far(g) + "."); }
  else if (g < 520 && g > 300 && said !== "far"){ said = "far"; say(word(p).replace(/^./, function(c){ return c.toUpperCase(); }) + " in " + far(g) + ", on the left."); beep(1); }
  else if (g < 170 && g > 40 && S.speed > 12 && said !== "near"){ said = "near"; say("Slow down. " + word(p).replace(/^./, function(c){ return c.toUpperCase(); }) + " is on the left."); beep(2); }
  else if (Math.abs(g) < 14 && Math.abs(S.speed) < 1.2){ N.dest = ""; beep(3); }
  lastGap = g;
}
function beep(n){ if (window.NAV_SND) NAV_SND(n); }
var el = document.createElement("button"); el.id = "navBox"; el.type = "button"; el.setAttribute("aria-label", "Road ahead. Tap for the map"); el.innerHTML = "<canvas></canvas>"; document.querySelector(".stage").parentNode.appendChild(el);
var cv = el.firstChild, c = cv.getContext("2d"), cur = null, old = null, turn = 1, shown = 0, W = 0, H = 0, D = 1, txt = "";
var GL = { ev:["0001100","0011000","0110000","1111110","0001100","0011000","0110000","1100000"], gas:["1111100","1000100","1000110","1111101","1111101","1111101","1111110","1111100"], home:["0001000","0011100","0111110","1111111","0111110","0100010","0100010","0100010"], tools:["0110110","0110110","0011100","0001000","0001000","0001000","0011100","0011100"], shelf:["1111111","1010101","1111111","1000001","1101011","1111111","1000001","1111111"], tag:["0001111","0011101","0111111","1111111","1111110","0111100","0011000","0000000"], coins:["0011100","0110110","1101011","1011001","1101011","0110110","0011100","0000000"], flag:["1111000","1111111","1001111","1111111","1000000","1000000","1000000","1000000"], go:["0001000","0011100","0111110","0011100","0011100","0011100","0011100","0000000"] };
var LIKE = { lift:"tools", garage:"home", key:"tag", gavel:"coins", flags:"flag", helmet:"flag", train:"go", toll:"coins", drink:"shelf", home:"home", gas:"gas", tools:"tools" };
function glyph(g, k, x, y, s, ink){ var b = GL[k] || GL[LIKE[k]] || GL.go, u = s * .72 / 8, X = x + (s - 7 * u) / 2, Y = y + (s - 8 * u) / 2; g.fillStyle = ink || "#fff"; b.forEach(function(r, j){ for (var i = 0; i < 7; i++) if (r[i] === "1") g.fillRect(X + i * u, Y + j * u, u + .3, u + .3); }); }
function pic(k, x, y, s, a){ c.globalAlpha = a; if (!LONG.pic(c, k, x, y, s)) glyph(c, k, x, y, s); c.globalAlpha = 1; }
var F1 = "'Barlow Race','Barlow Game',sans-serif", F2 = "'Barlow Game',sans-serif";
function rr(x, y, w, h, r){ c.beginPath(); c.moveTo(x + r, y); c.arcTo(x + w, y, x + w, y + h, r); c.arcTo(x + w, y + h, x, y + h, r); c.arcTo(x, y + h, x, y, r); c.arcTo(x, y, x + w, y, r); c.closePath(); }
function fit(t, w, size, f){ c.font = f(size); while (size > 10 && c.measureText(t).width > w){ size -= .5; c.font = f(size); } }
function face(q, a, dy, sc){
  var h = 39, col = COL[q.kind] || COL.place, dark = q.kind === "dest", ink = dark ? "#15130a" : "#fff", going = OUT.busy ? OUT.place === q.id : !!(S.pull && S.pull.ph === "in" && q.icon === icon({ gas:1 })), near = q.gap < 75 && q.gap > -7 && q.side && Math.abs(S.speed) > .5; c.save(); c.globalAlpha = a; c.translate(0, dy);
  c.fillStyle = "#0a0d12"; rr(0, 0, W, h, 5); c.fill(); c.fillStyle = col[0]; rr(1, 1, W - 2, h - 2, 4.5); c.fill(); c.fillStyle = col[1]; c.fillRect(5, 1.6, W - 10, 1); c.strokeStyle = dark ? "rgba(20,18,8,.55)" : "rgba(255,255,255,.80)"; c.lineWidth = 1; rr(3, 3, W - 6, h - 6, 3); c.stroke();
  pic(q.icon, 6, 3.5, 32, a); c.globalAlpha = a; var x = 44, sw = 0, right = W - 34;
  if (sc){ c.font = "italic 800 13.5px " + F1; sw = c.measureText(sc).width; }
  c.textBaseline = "alphabetic"; c.fillStyle = ink; c.textAlign = "left"; var t = going ? "Pulling in" : q.side && q.gap < -5 ? "Just passed" : near ? q.side === 2 ? "Now, right" : "Now, left" : q.gap < 0 ? far(-q.gap) : far(q.gap); if (near && !LONG.still && (S.time * 3 | 0) % 2) c.globalAlpha = a * .45; c.font = "italic 800 20px " + F1; c.fillText(t, x, 20); var tw = c.measureText(t).width; c.globalAlpha = a;
  if (sc && x + tw + 8 + sw < right){ c.font = "italic 800 13.5px " + F1; c.textAlign = "right"; c.fillStyle = dark ? "#4a3d00" : "#ffe27a"; c.fillText(sc, right - 2, 19); c.textAlign = "left"; }
  c.fillStyle = ink; fit(q.name + (q.side && q.gap > 0 && !near && !going ? q.side === 2 ? ", on the right" : ", on the left" : ""), right - x - 2, 13.5, function(s){ return "700 " + s + "px " + F2; }); c.fillText(q.name + (q.side && q.gap > 0 && !near && !going ? q.side === 2 ? ", on the right" : ", on the left" : ""), x, 33.5);
  c.restore();
}
function mapSign(x, y, dark){ var k = dark ? "#15130a" : "#fff"; c.save(); c.translate(x, y); c.strokeStyle = k; c.lineWidth = 1.6; c.lineJoin = "round"; c.beginPath(); c.moveTo(0, 3); c.lineTo(6, 0); c.lineTo(12, 3); c.lineTo(18, 0); c.lineTo(18, 13); c.lineTo(12, 16); c.lineTo(6, 13); c.lineTo(0, 16); c.closePath(); c.stroke(); c.beginPath(); c.moveTo(6, 0); c.lineTo(6, 13); c.moveTo(12, 3); c.lineTo(12, 16); c.stroke(); c.restore(); }
N.paint = function(){ var p = S.look && S.look.paint; return typeof p === "string" && p[0] === "#" ? p : "#e8352b"; };
var ROADS = /^(police|freeroam|offroad|rally|hill|train|topspeed)$/;
function on(){ if (body.classList.contains("ui-home") || S.mode === "dyno" || S.mode === "mechanic") return 0; if (S.career_run && !job()) return 0; if (window.STRIP && STRIP.on || window.CREWS && CREWS.run) return 0; if (window.PASS && PASS.on) return 1; return (trip() ? LP_ROADS.next && LP_ROADS.next() : RING.on() || job()) ? 2 : ROADS.test(S.mode) ? 1 : 0; }
function strip(M){ var h = 43, y = H - h; c.fillStyle = "#0a0d12"; rr(0, y, W, h, 4); c.fill(); c.save(); rr(1.2, y + 1.2, W - 2.4, h - 2.4, 3); c.clip(); LONG.draw(c, 0, y, W, h, D, { marks:M, go:N.dest && RING.on() ? RING.at(N.dest, S.distance) - S.distance : 0 }); c.restore(); }
var tk = 0, t0 = 0, was = -1;
function step(t){
  requestAnimationFrame(step); var dt = Math.min(.1, (t - t0) / 1000); if (dt < .030) return; t0 = t; var want = on(), road = want === 1; if (want !== was){ was = want; body.classList.toggle("nav-on", want === 2); body.classList.toggle("nav-road", road); el.setAttribute("aria-label", road ? "Road ahead" : "Road ahead. Tap for the map"); tk = 0; } if (!want || S.uiPaused && shown) { shown = S.uiPaused ? shown : 0; return; }
  if (body.classList.contains("out-on") || body.classList.contains("note-on")) return; if (!(tk++ % 12)){ guide(); var w = el.clientWidth, h = el.clientHeight, z = Math.min(3, devicePixelRatio || 1) * (body.__z || 1); if (w && (w !== W || h !== H || z !== D)){ W = w; H = h; D = z; cv.width = Math.round(w * z); cv.height = Math.round(h * z); } } if (!W) return;
  c.setTransform(D, 0, 0, D, 0, 0); c.clearRect(0, 0, W, H); if (road){ strip([]); return; }
  var M = N.marks(), q = N.next(M), sc = score(); if (!q) q = { id:"none", icon:"map", name:"Open road", gap:0, kind:"place" };
  if (!cur || cur.id !== q.id || cur.kind !== q.kind){ old = cur; turn = cur ? 0 : 1; if (cur && shown) beep(0); } cur = q; turn = LONG.still ? 1 : Math.min(1, turn + dt / .42); shown = 1;
  c.save(); c.beginPath(); c.rect(0, 0, W, 40); c.clip(); var e = 1 - Math.pow(1 - turn, 3); if (old && turn < 1) face(old, 1, -40 * e, ""); face(q, 1, old && turn < 1 ? 40 * (1 - e) : 0, sc); if (RING.on() && !S.career_run && !trip()) mapSign(W - 27, 12, q.kind === "dest"); c.restore(); strip(M);
}
requestAnimationFrame(step);
el.addEventListener("click", function(){ N.open(); });

var o = document.createElement("div"); o.id = "uiMap"; o.className = "ui-overlay"; o.setAttribute("role", "dialog"); o.setAttribute("aria-label", "Map"); o.innerHTML = '<div class="mw"><div class="mv"><canvas></canvas><button type="button" class="mb0" data-sg="">Back</button></div><div class="ms"><h3>Where to?</h3><div class="ml"></div><button type="button" class="mg" data-sg="">Guide me there</button></div></div>'; $("uiHome").parentNode.appendChild(o);
var mv = o.querySelector(".mv"), mc = mv.firstChild, m2 = mc.getContext("2d"), list = o.querySelector(".ml"), go = o.querySelector(".mg"), pick = "", live = 0, map = null, mkey = "", NP = 1296;
var P0 = [[62,200],[74,150],[128,122],[178,84],[250,48],[330,66],[404,44],[500,44],[570,78],[576,140],[540,176],[578,226],[530,262],[440,240],[350,262],[262,244],[180,268],[98,254]], G = null;      /* the same line as tools/mapgen.js */
function geo(){ var n = P0.length, q = [], i, k, j; for (i = 0; i < n; i++){ var a = P0[(i + n - 1) % n], b = P0[i], e = P0[(i + 1) % n], f = P0[(i + 2) % n]; for (k = 0; k < 60; k++){ var t = k / 60, t2 = t * t, t3 = t2 * t; q.push([0, 1].map(function(z){ return .5 * (2 * b[z] + (-a[z] + e[z]) * t + (2 * a[z] - 5 * b[z] + 4 * e[z] - f[z]) * t2 + (-a[z] + 3 * b[z] - 3 * e[z] + f[z]) * t3); })); } }
  var cum = [0]; for (i = 1; i <= q.length; i++){ var A = q[i - 1], B = q[i % q.length]; cum.push(cum[i - 1] + Math.hypot(B[0] - A[0], B[1] - A[1])); } var T = cum[q.length], r = []; for (i = 0, j = 0; i < NP; i++){ var s = i / NP * T; while (cum[j + 1] < s) j++; var u = (s - cum[j]) / (cum[j + 1] - cum[j]), U = q[j], V = q[(j + 1) % q.length]; r.push([U[0] + (V[0] - U[0]) * u, U[1] + (V[1] - U[1]) * u]); } return r; }
N.xy = function(m){ G = G || geo(); var f = RING.pos(m) / RING.L * NP, i = Math.floor(f) % NP, u = f - Math.floor(f), a = G[i], b = G[(i + 1) % NP]; return [a[0] + (b[0] - a[0]) * u, a[1] + (b[1] - a[1]) * u, Math.atan2(b[1] - a[1], b[0] - a[0])]; };
function theme(){ var m = { highway:"highway", weave:"highway", city:"city", taxi:"city", delivery:"city", rushhour:"rushhour", mountain:"mountain", coast:"coast", desert:"desert" }[S.mode] || "drive"; return m + (LONG.snow() && m !== "desert" ? "_s" : "") + (WEA.night() ? "_n" : ""); }
function rows(){ list.innerHTML = ""; RING.ahead(RING.L).forEach(function(q){ if (list.querySelector('[data-id="' + q.p.id + '"]')) return; var b = document.createElement("button"), k = document.createElement("canvas"); b.type = "button"; b.className = "mr"; b.dataset.id = q.p.id; b.dataset.sg = ""; k.width = k.height = 108; b.appendChild(k); var s = document.createElement("span"), i = document.createElement("i"); s.textContent = q.p.name; i.textContent = far(q.gap); b.appendChild(s); b.appendChild(i); b.addEventListener("click", function(){ pick = pick === q.p.id ? "" : q.p.id; mark(); }); list.appendChild(b); var tr = 0, im = function(){ var g = k.getContext("2d"); g.clearRect(0, 0, 108, 108); if (SIGNS.draw(k, icon(q.p), 0)) return; glyph(g, icon(q.p), 6, 6, 96); if (tr++ < 40) setTimeout(im, 250); }; im(); }); }
function mark(){ list.querySelectorAll(".mr").forEach(function(b){ b.setAttribute("aria-pressed", String(b.dataset.id === pick)); }); var same = pick && pick === N.dest; go.disabled = !pick; go.classList.toggle("stop", !!same); go.textContent = same ? "Stop guiding" : "Guide me there"; var r = pick && list.querySelector('[data-id="' + pick + '"]'); if (r){ var y = r.offsetTop - list.offsetTop; if (y < list.scrollTop || y + 48 > list.scrollTop + list.clientHeight) list.scrollTop = Math.max(0, y - 60); } }
function ringPath(g, ox, oy, s){ G = G || geo(); g.beginPath(); for (var i = 0; i < NP; i += 8) i ? g.lineTo(ox + G[i][0] * s, oy + G[i][1] * s) : g.moveTo(ox + G[i][0] * s, oy + G[i][1] * s); g.closePath(); }
function haze(){ var c = document.createElement("canvas"), g = c.getContext("2d"); c.width = 640; c.height = 300; g.fillStyle = WEA.night() ? "rgba(24,34,52,.45)" : "rgba(222,231,240,.55)"; g.fillRect(0, 0, 640, 300); g.globalCompositeOperation = "destination-out"; ringPath(g, 0, 0, 1); g.lineWidth = 14; g.lineJoin = "round"; g.stroke(); return c; }
var view = null; function draw(t){
  if (!live) return; requestAnimationFrame(draw); if (t - (draw.t || 0) < 33) return; draw.t = t; var w = mv.clientWidth, h = mv.clientHeight, z = Math.min(3, devicePixelRatio || 1); if (!w) return; if (mc.width !== Math.round(w * z) || mc.height !== Math.round(h * z)){ mc.width = Math.round(w * z); mc.height = Math.round(h * z); }
  var s = Math.min(w / 640, h / 300), big = Math.max(w / 640, h / 300); if (big / s < 1.16) s = big; var ox = (w - 640 * s) / 2, oy = (h - 300 * s) / 2, g = m2; view = { s:s, ox:ox, oy:oy }; g.setTransform(z, 0, 0, z, 0, 0); g.imageSmoothingEnabled = false; g.fillStyle = "#17202b"; g.fillRect(0, 0, w, h); if (map && map.complete && map.naturalWidth) { g.drawImage(map, ox, oy, 640 * s, 300 * s); if (map.haze) g.drawImage(map.haze, ox, oy, 640 * s, 300 * s); } else {      /* the land is still coming: the road ring on plain ground */
    g.fillStyle = "#3f5a3a"; g.fillRect(ox, oy, 640 * s, 300 * s); g.lineJoin = "round"; [[13, "#1c232b"], [9, "#565d66"]].forEach(function(l){ ringPath(g, ox, oy, s); g.lineWidth = l[0] * s; g.strokeStyle = l[1]; g.stroke(); }); }
  var X = function(p){ return [ox + p[0] * s, oy + p[1] * s]; }, d = S.distance, now = t / 1000, sel = pick || N.dest;
  if (sel){ var g1 = RING.at(sel, d - 25) - d, st = 14, q, k; for (var pass = 0; pass < 2; pass++){ g.beginPath(); for (k = 0; k <= g1; k += st){ q = X(N.xy(d + k)); k ? g.lineTo(q[0], q[1]) : g.moveTo(q[0], q[1]); } g.lineCap = g.lineJoin = "round"; g.lineWidth = pass ? 4.4 : 7.4; g.strokeStyle = pass ? "#ffd21f" : "rgba(10,12,16,.75)"; g.stroke(); } g.setLineDash([3, 13]); g.lineDashOffset = LONG.still ? 0 : -now * 26; g.lineWidth = 2.4; g.strokeStyle = "#fff"; g.stroke(); g.setLineDash([]); }
  RING.P.forEach(function(p){ if (!RING.shown(p)) return; var a = N.xy(p.at), n = [Math.sin(a[2]), -Math.cos(a[2])], u = X([a[0] + n[0] * (p.toll ? 0 : 19), a[1] + n[1] * (p.toll ? 0 : 17) - (p.toll ? 6 : 14)]), on = p.id === sel, r = on ? 14 : 11; u[0] = Math.max(16, Math.min(w - 16, u[0])); u[1] = Math.max(18, u[1]); p._xy = u;
    var z2 = on ? 24 : 19, kd = on ? "dest" : p.gas || p.toll ? "service" : "place"; g.fillStyle = "#0a0d12"; g.beginPath(); g.moveTo(u[0] - 5, u[1] + z2 / 2); g.lineTo(u[0], u[1] + z2 / 2 + 8); g.lineTo(u[0] + 5, u[1] + z2 / 2); g.fill(); if (!LONG.plate(g, u[0], u[1], z2, kd, icon(p))) glyph(g, icon(p), u[0] - z2 / 2, u[1] - z2 / 2, z2, on ? "#15130a" : "#fff"); g.imageSmoothingEnabled = false;
    if (on){ g.font = "800 14px " + F2; g.textAlign = "center"; var L = p.name, lw = g.measureText(L).width + 14, lx = Math.max(lw / 2 + 4, Math.min(w - lw / 2 - 4, u[0])), ly = u[1] - r - 13 < 14 ? u[1] + r + 18 : u[1] - r - 13; g.fillStyle = "#ffd21f"; g.fillRect(lx - lw / 2, ly - 10, lw, 20); g.fillStyle = "#15130a"; g.textBaseline = "middle"; g.fillText(L, lx, ly + 1); } });
  if (!sel){ g.beginPath(); for (var a1 = 0; a1 <= 1000; a1 += 14){ var q1 = X(N.xy(d + a1)); a1 ? g.lineTo(q1[0], q1[1]) : g.moveTo(q1[0], q1[1]); } g.lineCap = "round"; g.lineWidth = 7 * s; g.strokeStyle = "rgba(255,255,255,.20)"; g.stroke(); }
  AROUND.list(150, 320).forEach(function(e){ if (e.k === "parked" || e.k === "cross") return; var q = N.xy(e.dist), l = clamp(e.lat, -1, 1) * 3.5, u = X([q[0] - Math.sin(q[2]) * l, q[1] + Math.cos(q[2]) * l]); g.fillStyle = "#0a0d12"; g.fillRect(u[0] - 2.8, u[1] - 2.8, 5.6, 5.6); g.fillStyle = e.color; g.fillRect(u[0] - 1.9, u[1] - 1.9, 3.8, 3.8); });
  var me = N.xy(d), side = clamp(S.lat || 0, -1, 1) * (S.mode === "highway" ? 5 : 3.5), pt = X([me[0] - Math.sin(me[2]) * side, me[1] + Math.cos(me[2]) * side]), pu = LONG.still ? 0 : (now * .8) % 1; g.strokeStyle = "rgba(255,255,255," + (.8 * (1 - pu)) + ")"; g.lineWidth = 2; g.beginPath(); g.arc(pt[0], pt[1], 9 + pu * 15, 0, 7); g.stroke(); g.save(); g.translate(pt[0], pt[1]); g.rotate(me[2]); LONG.you(g, 0, 0, 22, z); g.restore();
}
N.open = function(){
  if (!RING.on() || trip() || S.career_run || body.classList.contains("ui-home") || window.OUT && OUT.busy) return; if (S.chase){ say("No time for the map. Lose the police first."); return; } if (S.speed > 1.5 && S.wreck) return;
  pick = N.dest; var k = theme(); if (mkey !== k){ mkey = k; map = new Image(); map.src = (window.RING_MAPS || {})[k] || ""; map.haze = /_s/.test(k) && haze(); } rows(); mark(); list.scrollTop = 0; mark(); __ui.open("uiMap"); live = 1; requestAnimationFrame(draw); beep(4);
};
N.close = function(){ live = 0; __ui.close("uiMap"); };
o.querySelector(".mb0").addEventListener("click", N.close);
go.addEventListener("click", function(){ if (pick === N.dest){ N.to(""); pick = ""; mark(); return; } N.to(pick); N.close(); var p = RING.by[N.dest]; say("Guiding you to " + word(p) + ". " + far(RING.at(p, S.distance) - S.distance) + "."); });
mc.addEventListener("click", function(e){ var x = e.offsetX, y = e.offsetY; var b = null, bd = 30; RING.P.forEach(function(p){ if (!p._xy || !RING.shown(p)) return; var q = Math.hypot(p._xy[0] - x, p._xy[1] - y); if (q < bd){ bd = q; b = p; } }); if (b){ pick = b.id; mark(); } });
addEventListener("keydown", function(e){ if (e.repeat || /INPUT|SELECT|TEXTAREA/.test(e.target.tagName)) return; if (live && e.key === "Escape"){ e.stopPropagation(); N.close(); } }, true);
var r0 = resetMode; resetMode = function(){ var k = N.dest; lastGap = 1e9; said = ""; var r = r0.apply(this, arguments); if (!RING.on()) N.dest = ""; cur = null; return r; };
var e0 = OUT.enter; OUT.enter = function(id){ if (id === N.dest) N.dest = ""; return e0.apply(this, arguments); };
N.shut = function(){ live = 0; };
return N;
})();
