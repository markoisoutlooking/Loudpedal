window.PLACE_ROAD = (function(){
"use strict";
var A = PLACE_ART, shut = {}, api = { y:0, lat:-2.2, open:shut };
function want(q){ if (window.OUT && OUT.place === q.id) return OUT.door; return q.id === "garage" ? 0 : 1; }
api.k = function(q){ return shut[q.id] === undefined ? (shut[q.id] = want(q)) : shut[q.id]; };
function shutter(c, e, q, at){
  var k = api.k(q), D = PX.fine || 1, p = e.ppm, x = e.onX(at), base = e.ground(at) + api.y, h = A.DH * p, w = A.DW * p, d = h * (1 - k), n = clamp((PXL.n || 0) * .72, 0, .8), R = function(X, Y, W, H, col){ c.fillStyle = col; c.fillRect(Math.round(X * D) / D, Math.round(Y * D) / D, Math.max(1 / D, Math.round(W * D) / D), Math.max(1 / D, Math.round(H * D) / D)); }, mix = function(a){ return "rgb(" + a.map(function(v, i){ return Math.round(v * (1 - n) + [16, 20, 38][i] * n); }).join() + ")"; };
  var L = x - w / 2, T = base - h, sl = .17 * p; if (d > 1){ R(L, T, w, d, mix([150, 160, 172])); for (var y = d; y > 0; y -= sl){ var hh = Math.min(sl, y); R(L, T + y - hh, w, 1 / D, mix([204, 212, 220])); R(L, T + y - 1 / D, w, 1 / D, mix([92, 102, 114])); } R(L, T + d - .12 * p, w, .12 * p, mix([58, 66, 76])); R(L + w / 2 - .2 * p, T + d - .09 * p, .4 * p, .04 * p, mix([220, 226, 232])); }
  R(L - .1 * p, T - .06 * p, w + .2 * p, .16 * p, mix([70, 78, 90]));
}
api.within = function(c, e){ var q = OUT.room && RING.by[OUT.place]; if (!q) return false; var p = e.ppm, at = OUT.bayAt, x = e.onX(at), base = e.ground(at) + api.y; c.save(); c.beginPath(); c.rect(x - A.DW * p / 2, base - A.DH * p, A.DW * p, A.DH * p + 40 * p); c.clip(); return true; };
api.guest = null;
function spots(d){ var g = api.guest, l = []; if (g) l.push({ q:g.q, at:g.at }); if (RING.on()) RING.P.forEach(function(q){ var at = RING.at(q, d); if (RING.shown(q) && !(g && g.q === q && Math.abs(at - g.at) < 600)) l.push({ q:q, at:at }); }); return l; }
api.draw = function(c, e, over){
  if (!RING.on() && !api.guest) return; var D = OUT.busy;
  spots(S.distance - 60).forEach(function(n){ var q = n.q, at = n.at; if (q.art === undefined || !RING.here(q)) return; var x = e.onX(at); if (x < -90 || x > e.VW + 90) return; var mine = D && OUT.place === q.id && OUT.inside; if (!!mine !== !!over) return;
    if (!over){ shutter(c, e, q, at); return; }
    shutter(c, e, q, at); });
};
api.scene = function(c, E, V, off){
  if (window.TRAVEL) TRAVEL.draw(c, E, V, off);
  if (!RING.on() && !api.guest || document.body.classList.contains("ui-home")) return; var ppm = E.ppm, T = E.T[4], h = Math.max(8, Math.round(E.verge * .86)), top = E.top, wq = PX.wq || 1, box = function(x, y, w, H, col){ c.fillStyle = col; c.fillRect(Math.round(x), Math.round(y), Math.max(1, Math.round(w)), Math.max(1, Math.round(H))); };
  api.wy = top - h; api.y = (top - h - E.Y0) / wq; api.lat = (top - h - .10 * ppm - E.Y0) / E.lanePx;
  var fast = S.mode === "highway" || S.mode === "weave" || S.mode === "rushhour";
  spots(off / ppm - 40).forEach(function(n){ var q = n.q, at = n.at, x = Math.round(at * ppm) - off, sx = Math.round((at - 200) * ppm) - off, dyA = function(d){ return V.hilly ? Math.round(V.ground(d) - E.Y0) : 0; };
    if (api.guest && api.guest.q === q){ sx = -1e4; at += 1e6; }      /* you just left it: no signs that lead to it */
    if (sx > -120 && sx < E.VW + 120) api.sign(c, E, q, sx, top - Math.round(E.verge * .45) + dyA(at - 200), T);
    var bx = Math.round((at - 500) * ppm) - off; if (bx > -260 && bx < E.VW + 260) api.board(c, E, q, bx, top - Math.round(E.verge * .45) + dyA(at - 500), T, false);      /* a gantry would hang behind the guide and the dials */
    if (q.art === undefined) return;
    if (x < -8 * ppm || x > E.VW + 16 * ppm) return; var dy = dyA(n.at), l = Math.round(2.9 * ppm), run = Math.round(2.2 * ppm);
    for (var y = 0; y < h; y++){ var k = y / h, a = Math.round(run * k * k); box(x - l - a, top + dy - h + y, l * 2 + a * 2, 1, T.c("#a3a29a", k > .84 ? -.14 : (y % 6 === 0 ? -.05 : 0))); }
    for (var i = -1; i < 2; i++) box(x + i * Math.round(1.9 * ppm), top + dy - h, 1, h, T.c("#84837b")); box(x - Math.round(.5 * ppm), top + dy - Math.round(h * .5), Math.round(.8 * ppm), 2, T.c("#5f5e58"));
    var o = PWS.get(E, PWS.P.place, 4, q.art); if (o) PWS.put(c, o, x, top - h + dy); });
};
api.board = function(c, E, q, x, y, T, over){
  var key = (over ? "pg" : "pb") + q.id + S.units, M = E.pl || (E.pl = {}), o = M[key], z = E.z, lit = E.G.lit > .35; if (!o){
    var from = q.at - 500, N = RING.P.filter(RING.shown).map(function(p){ return { p:p, gap:RING.at(p, from) - from }; }).sort(function(a, b){ return a.gap - b.gap; }).slice(0, over ? 2 : 3), ink = lit ? T.e("#f2f6f0") : T.c("#f2f6f0"), green = lit ? T.e("#1f6b45") : T.c("#1f6b45"), g, k;
    o = M[key] = document.createElement("canvas"); var tx = function(s, X, Y, col, kk){ X = Math.round(X); Y = Math.round(Y); PWS.text({ g:g, ax:0, ay:0 }, s, X, Y, col, kk); g.fillStyle = col; for (var i = 0; i < s.length; i++) if (s[i] === ".") g.fillRect(X + (i * 4 + 1) * kk, Y + 4 * kk, kk, kk); }, b = function(X, Y, W, H, col){ g.fillStyle = col; g.fillRect(Math.round(X), Math.round(Y), Math.max(1, Math.round(W)), Math.max(1, Math.round(H))); };
    if (over){ var s = PWS.get(E, PWS.P.gantry, 4, 0); if (!s){ M[key] = 0; return; } o.width = s.cv.width; o.height = s.cv.height; o.ax = s.ax; o.ay = s.ay; g = o.getContext("2d"); g.drawImage(s.cv, 0, 0); var h = 112 * z; k = Math.max(1, Math.round(z * 1.3));
      N.forEach(function(n, i){ var X = s.ax + (20 + i * 72) * z, w = 64 * z, Y = s.ay - h - 3 * z, H = 27 * z, nm = n.p.name.toUpperCase().replace("MY ", ""), f = roadFar(n.gap).toUpperCase(), kk = nm.length * 4 * k > w - 8 ? Math.max(1, k - 1) : k; b(X, Y, w, H, T.c("#e6e8e2")); b(X + 1, Y + 1, w - 2, H - 2, green); tx(nm, X + 5, Y + 4 * z, ink, kk); tx(f, X + 5, Y + H - 6 * k - 3 * z, lit ? T.e("#ffd23a") : T.c("#ffd23a"), k); }); }
    else { k = z > 1.05 ? 2 : 1; var W = 0, L = N.map(function(n){ var a = [n.p.name.toUpperCase(), roadFar(n.gap).toUpperCase()]; W = Math.max(W, (a[0].length + a[1].length + 2) * 4 * k); return a; }); W += 10 * k; var Hh = L.length * 8 * k + 6 * k, p = Math.round(30 * z); o.width = W + 2; o.height = Hh + p; o.ax = W / 2; o.ay = Hh + p - 2; g = o.getContext("2d");
      b(W * .16, Hh - 2, 3, p + 2, T.c("#77828a")); b(W * .82, Hh - 2, 3, p + 2, T.c("#77828a")); b(0, 0, W, Hh, T.c("#e9ebe4")); b(1, 1, W - 2, Hh - 2, green); L.forEach(function(a, i){ tx(a[0], 5 * k, 4 * k + i * 8 * k, ink, k); tx(a[1], W - 5 * k - a[1].length * 4 * k + k, 4 * k + i * 8 * k, lit ? T.e("#ffd23a") : T.c("#ffd23a"), k); }); } }
  if (o) c.drawImage(o, Math.round(x - o.ax), Math.round((over ? E.top : y) - o.ay)); };
api.sign = function(c, E, q, x, y, T){ var key = "ps" + q.id + S.units, M = E.pl || (E.pl = {}), o = M[key], z = E.z, k = z > 1.05 ? 2 : 1, t = [q.name.toUpperCase(), S.units === "kmh" ? "200 M" : "600 FT"];
  if (!o){ var w = Math.max(t[0].length, t[1].length) * 4 * k + 14 * k, h = 14 * k + 9 * k, p = Math.round(26 * z), lit = E.G.lit > .35; o = M[key] = document.createElement("canvas"); o.width = w + 2; o.height = h + p; var g = o.getContext("2d"), b = function(X, Y, W, H, col){ g.fillStyle = col; g.fillRect(Math.round(X), Math.round(Y), Math.max(1, Math.round(W)), Math.max(1, Math.round(H))); }, tx = function(s, Y, col){ PWS.text({ g:g, ax:0, ay:0 }, s, Math.round((w - s.length * 4 * k) / 2) + 1, Y, col, k); };
    b(w * .2, h - 2, 3, p + 2, T.c("#77828a")); b(w * .78, h - 2, 3, p + 2, T.c("#77828a")); b(0, 0, w, h, T.c("#e9ebe4")); b(1, 1, w - 2, h - 2, lit ? T.e("#1f4f86") : T.c("#1f4f86")); tx(t[0], 4 * k, lit ? T.e("#ffffff") : T.c("#ffffff")); tx(t[1], 12 * k + k, lit ? T.e("#ffd23a") : T.c("#ffd23a")); }
  c.drawImage(o, Math.round(x - o.width / 2), Math.round(y - o.height + 2)); };
setInterval(function(){ RING.P.forEach(function(q){ if (q.art === undefined) return; if (OUT.place !== q.id) shut[q.id] = want(q); }); }, 400);
return api;
})();

window.WORK = (function(){
"use strict";
var K = window.__tune, was = {}, W = {};
var RIM = ["wheel","rim","rimFin","rimSize","tyre"], BODY = ["front","hood","roof","wing","skirt","fender","rear","trim","trimCol","roofCol"], STICK = ["stripe","stripeCol","wrap","wrapCol","wrapCol2","number","plate","numCol","stk"], LAMP = ["lampCol","lampFx","tailCol","tailFx","cabCol"], PAINT = ["paint","finish"], GLASS = ["tint","tintCol"], CAL = ["caliper","calStyle"];
function take(){ var t = K.now(), n = 0; try{ n = EXHAUST.noise(S.look.exhaust || "", 1, 1); }catch(e){}
  return { body:S.bodyIdx, eng:S.engIdx, engName:eng().name || "", st:K.stats(), fit:Object.assign({}, t.fit), tire:t.tire, set:Object.assign({}, t.set), look:JSON.parse(JSON.stringify(S.look)), db:n, dmg:S.damage || 0,
    bad:{ "tires":(S.flatTire ? 1 : 0) + (S.tireWear || 0), "brakes":(S.brakesOut ? 1 : 0) + (1 - (S.pads === undefined ? 1 : S.pads)) * .8, "engine":(S.engBlown ? 1 : 0) + (S.pistonBroken ? 1 : 0) + (S.engDmg || 0) / 50 + ["wPiston","wGasket","wValve","wBearing","wTurbo"].reduce(function(a, k){ return a + (S[k] || 0) / 50; }, 0), "belt":S.beltBroken ? 1 : 0, "headlight":S.headlightOut ? 1 : 0, "coolant":S.coolantLow ? 1 : 0, "oil":1 - (S.oilLevel === undefined ? 1 : S.oilLevel), "plugs":S.plugFoul || 0, "gearbox":(S.boxBroken ? 1 : 0) + (S.gearboxDmg || 0) / 60, "clutch":S.clutchWear || 0 } }; }
W.snap = function(){ try{ was = take(); }catch(e){ was = {}; } };
var list = function(a){ a = a.filter(function(v, i){ return a.indexOf(v) === i; }); return a.length > 3 ? a.slice(0, 3).join(", ") + " and " + (a.length - 3) + " more" : a.length > 1 ? a.slice(0, -1).join(", ") + " and " + a[a.length - 1] : a[0] || ""; }, low = function(s){ return /^[A-Z][a-z]/.test(s) ? s[0].toLowerCase() + s.slice(1) : s; }, cap = function(s){ return s ? s[0].toUpperCase() + s.slice(1) : s; };
W.note = function(){
  var a = was, b; if (!a.st || a.body !== S.bodyIdx) return null; try{ b = take(); }catch(e){ return null; }
  var fitted = [], off = [], tuned = [], fixed = [], looks = [], k, sw = a.eng !== b.eng;
  if (sw) fitted.push(b.engName + " engine");
  for (k in K.PARTS){ var x = a.fit[k] || 0, y = b.fit[k] || 0; if (y !== x && !(sw && y < x)) (y > x || K.PARTS[k].pick && y ? fitted : off).push(low(K.PARTS[k].name)); }
  if (a.tire !== b.tire) fitted.push(low(K.TIRES[b.tire].name) + " tires");
  for (k in K.SET) if (!sw && a.set[k] !== b.set[k] && K.val(K.now(), k) !== (a.set[k] === undefined ? K.SET[k].def : a.set[k])) tuned.push(/^g\d$/.test(k) ? "gears" : low(K.SET[k].name));
  if (a.dmg - b.dmg > 3) fixed.push("body"); for (k in a.bad) if (!sw && a.bad[k] - b.bad[k] > .12) fixed.push(k);
  var ch = function(ks){ return ks.some(function(q){ return JSON.stringify(a.look[q]) !== JSON.stringify(b.look[q]); }); };
  if (ch(PAINT)) looks.push("paint"); if (ch(RIM)) looks.push("wheels"); if (ch(BODY)) looks.push("body parts"); if (ch(STICK)) looks.push("stripes and stickers"); if (ch(LAMP)) looks.push("lights"); if (ch(GLASS)) looks.push("tinted glass"); if (ch(CAL)) looks.push("calipers"); if (ch(["exhaust","pipe"])) fitted.push("muffler"); if (ch(["stance"])) looks.push("ride height");
  if (!fitted.length && !off.length && !tuned.length && !fixed.length && !looks.length) return null;
  var p = a.st, q = b.st, mph = S.units !== "kmh", F = [], add = function(r, good, bad, now, before){ if (Math.abs(r) > .004) F.push({ r:r, t:(r > 0 ? good : bad), now:now, before:before }); };
  add((p.t60 - q.t60) / p.t60, "Quicker", "Slower", (mph ? "0 to 60 in " : "0 to 100 in ") + q.t60.toFixed(1) + " s", p.t60.toFixed(1) + " s");
  add((p.q - q.q) / p.q * .9, "Quicker", "Slower", "quarter mile in " + q.q.toFixed(1) + " s", p.q.toFixed(1) + " s");
  add((q.lat - p.lat) / p.lat * 1.4, "More grip", "Less grip", q.lat.toFixed(2) + " g", p.lat.toFixed(2) + " g"); add((p.stop - q.stop) / p.stop * 1.2, "Stops shorter", "Stops longer", Math.round(mph ? q.stop : q.stop * .3048) + (mph ? " ft" : " m"), Math.round(mph ? p.stop : p.stop * .3048) + (mph ? " ft" : " m"));
  add((q.top - p.top) / p.top * .9, "Higher top speed", "Lower top speed", Math.round(mph ? q.top : q.top * 1.609) + (mph ? " mph" : " km/h"), Math.round(mph ? p.top : p.top * 1.609) + (mph ? " mph" : " km/h"));
  add((q.hp - p.hp) / p.hp * .8, "More power", "Less power", q.hp + " hp", p.hp + " hp"); if (Math.abs(b.db - a.db) > 1.5) add((b.db - a.db) / 60, "Louder", "Quieter", Math.round(b.db) + " dB", Math.round(a.db) + " dB");
  F.sort(function(u, v){ return Math.abs(v.r) - Math.abs(u.r); });
  var did = [], f = F[0]; if (fitted.length) did.push("Fitted: " + list(fitted)); if (off.length) did.push("Taken off: " + list(off)); if (tuned.length) did.push("Tuned: " + list(tuned)); if (fixed.length) did.push("Fixed: " + list(fixed)); if (looks.length) did.push("New look: " + list(looks)); if (sw && !eng().electric && S.temp < 50) did.splice(1, 0, "It's cold: full power comes once it's warm");
  var good = f && !/^(Slower|Less|Stops longer|Lower)/.test(f.t); return { head:f ? f.t : fixed.length && !fitted.length && !tuned.length ? "All fixed" : looks.length && !fitted.length && !tuned.length ? "New look" : "Work done", fig:f ? f.now : "", was:f ? f.before : "", more:did.slice(0, 2).join(". "), bad:!!f && !good };
};
W.now = take; Object.defineProperty(W, "was", { get:function(){ return was; } });
return W;
})();

window.OUT = (function(){
"use strict";
var $ = function(i){ return document.getElementById(i); }, body = document.body, O = { busy:false, place:"", door:1, inside:false, n:0 }, st = null, note = null, dark = null, skipB = null, seen = 0, noteT = 0;
var NOT = { dyno:1, mechanic:1, ambulance:1, fire:1 }, ease = function(k){ k = clamp(k, 0, 1); return k * k * (3 - 2 * k); }, LANE = 3.4;      /* LANE: metres from one lane to the next */
function dom(){ if (note) return; var host = $("roadCanvas").parentNode; note = document.createElement("div"); note.id = "outNote"; note.setAttribute("role", "status"); dark = document.createElement("div"); dark.id = "outDark"; skipB = document.createElement("div"); skipB.id = "outSkip"; skipB.textContent = "Tap to skip"; host.appendChild(dark); host.appendChild(note); host.appendChild(skipB);
  host.addEventListener("pointerdown", function(e){ if ((O.busy && st && st.t > .5 || TRAVEL.riding) && !(e.target.closest && e.target.closest("button,.pedal,.shifter"))) O.skip(); }, true); }
function zoom(z){ var cv = $("roadCanvas"); if (!cv) return; if (z <= 1.002){ if (cv.style.transform){ cv.style.transform = ""; cv.style.transformOrigin = ""; } return; } var V = PWS.PW.V; cv.style.transformOrigin = (V.playerX / V.VW * 100 + 2).toFixed(2) + "% " + (PLACE_ROAD.wy / V.VH * 100 - 3).toFixed(2) + "%"; cv.style.transform = "scale(" + z.toFixed(3) + ")"; }
function room(dx, y, at){ var l = carLen(), w = (C3[BODIES[S.bodyIdx].style] || {}).W || 1.9, k = 1 + S.lat * .10, sy = Math.sin(Math.abs(y)); O.bayAt = at; O.room = (S.lat - PLACE_ROAD.lat - .15) * LANE < l / 2 * sy && Math.abs(dx) + (l * Math.cos(y) + w * sy) / 2 * k < PLACE_ART.DW / 2; }
var hid = function(){ return PLACE_ROAD.lat + .15 - (carLen() / 2 + .25) / LANE; };
function sayNote(){ var q = null; try{ q = WORK.note(); }catch(e){ console.warn("note", e); } O.last = q; if (!q) return; note.className = q.bad ? "bad" : ""; note.innerHTML = "<b></b><span></span>"; var b = note.firstChild; b.textContent = q.head + (q.fig ? ": " : ""); if (q.fig){ var i = document.createElement("i"); i.textContent = q.fig; b.appendChild(i); }  note.lastChild.textContent = (q.was ? "It was " + q.was + ". " : "") + q.more; void note.offsetWidth; note.classList.add("on"); body.classList.add("note-on"); clearTimeout(noteT); noteT = setTimeout(hideNote, 7600); }
function hideNote(){ clearTimeout(noteT); body.classList.remove("note-on"); if (note) note.classList.remove("on"); }
function hold(){ S.latVel = 0; S.yaw = 0; S.yawVel = 0; S.slideA = 0; S.startGrace = .6; S.traffic = (S.traffic || []).filter(function(t){ var r = t.dist - S.distance; return r > 46 || r < -110; }); }
O.can = function(m){ if (O.lead) return !NOT[S.mode]; return !NOT[m || S.mode] && !S.career_run && !S.replayActive && !(window.CREWS && CREWS.run) && !(window.MY_SHOP && MY_SHOP.on) && !(window.STRIP && STRIP.on); };
O.first = function(run){ if (!body.classList.contains("ui-home") && !(window.AWAY && AWAY.on)) return TRAVEL.wrap(run); O.lead = true; try{ run(); } finally { O.lead = false; } };
O.play = function(place){
  var lead = O.lead; O.lead = false; dom(); hideNote(); if (!RING.by[place] || RING.by[place].art === undefined) place = "garage"; O.last0 = place;
  TRAVEL.clear(); own = true; try{ if (!lead){ RING.from(place); resetMode(false); } } finally { own = false; } S.objective = "";
  st = { t:0, ph:"door", e:0, dir:1, go:0 }; O.busy = true; O.place = place; O.door = 0; O.inside = O.room = true; O.n++; PLACE_ROAD.open[place] = 0; O.far = TRAVEL.out(place, lead);      /* where this road leads, and how far there is to ride: 99w */
  O.bay = S.distance + 3; S.speed = 0; S.wreck = null; S.airborne = false; S.airY = 0; st.w = smTurn.way(smTurn.TOP, 0, (farLane() - hid()) * LANE); S.lat = farLane() - st.w.Z / LANE; st.x = S.distance; O.bayAt = st.x; st.roll = S.distance + st.w.X - st.w.S; S.pull = { ph:"place", step:step, dark:true, big:{ kind:"out", yaw:smTurn.face(smTurn.TOP), dir:smTurn.TOP, rot:st.roll / .33, v:0 } };      /* rolled: counted so that it fits the road when it is on it */ S.signal = 0; if (S.auto) S.autoSel = 0; else { S.gear = 0; S.pendingGear = null; } refreshGearUI(); TAKE.letGo(); hold();
  if (O.far) TRAVEL.fix();
  body.classList.add("out-on"); if (!TRAVEL.from0()){ dark.className = "on"; void dark.offsetWidth; dark.className = "fade"; }      /* from the menu its picture melts into this one */ skipB.classList.toggle("on", seen++ < 4); if (window.ORDER) ORDER.clear();
  setTimeout(function(){ if (O.busy) sayNote(); }, 650); if (window.PLACE_SND) setTimeout(function(){ if (st && st.dir > 0) PLACE_SND("door_up", .55); }, 180);
  setTimeout(function(){ if (O.busy && st && !S.engineOn && !(S.cranking > 0)) start(); }, 420);
};
function start(){ if (eng().electric || S.engBlown || S.fuel <= 0 || S.engineOn || S.cranking > 0) return; if (window.__engine && __engine.byHand && __engine.byHand()) return; try{ initAudio(); toggleEngine(); }catch(e){} }
var runs = function(){ return (S.engineOn || eng().electric) && !(S.cranking > 0) && !S.engBlown && !(eng().electric && S.fuel <= 0); };
var hand = function(){ return !!(window.__engine && __engine.byHand && __engine.byHand()); }, dead = function(){ return S.trainAt === S.bodyIdx + 1 || S.engBlown || S.beltBroken || S.pistonBroken || S.fuel <= 0; };
function step(dt){
  if (!st) { S.pull = null; return; } st.t += dt; if (st.dir < 0) return stepIn(dt); hold(); var P = S.pull, far = farLane();
  if (st.ph === "door"){
    O.door = ease((st.t - .15) / 1.15); PLACE_ROAD.open[O.place] = O.door; P.dark = O.door < .3; S.speed = 0; S.lat = far - st.w.Z / LANE; room(0, smTurn.TOP, st.x);
    if (O.door >= .98 && runs()){ st.ph = "roll"; st.go = 0; S.signal = 1; if (eng().electric && !S.engineOn){ S.engineOn = true; S.stalled = false; S.rpm = 0; refreshStartUI(); }      /* an electric car drives with its screen on */ if (S.auto) requestGear(1); else if (!eng().electric) inFirst(); P.roll = 1; }      /* first gear, the clutch slips */
    else if (st.t > 2.2 && !runs() && (dead() || !(S.cranking > 0))){                /* it will not start. By hand: it waits in the door for the key. Broken or dry: the crew pushes it out into the lane, and the usual help comes */
      if (dead() || st.t > 14 && !hand()){ st.ph = "roll"; st.go = 0; st.push = true; S.signal = 1; S.hazard = true; say("It won't start, so the crew pushes it out.", true); return; } if (!st.said && window.__engine && __engine.byHand && __engine.byHand()){ st.said = 1; skipB.textContent = "Turn the key to start"; skipB.classList.add("on"); } }
    zoom(1.6); return; }
  var W = st.w, was = st.at || W.at(0), left = W.S - st.go, top = st.push ? Math.min(1.7, .25 + left * .9) : S.gasTap ? 9 : 6.2, to = W.fast(st.go, top, false) * (S.gasTap && !st.push ? 1.6 : 1); st.v = (st.v || 0) + clamp(to - (st.v || 0), -5 * dt, (st.push ? .9 : S.gasTap ? 4 : 2.6) * dt); st.go = Math.min(W.S, st.go + st.v * dt); if (st.push && left < .03) st.go = W.S;
  var q = st.at = W.at(st.go), e = st.e = st.go / W.S, y = q.dir, k = W.Z - q.z; S.lat = far - k / LANE; S.speed = Math.max(.02, (q.x - was.x) / dt); if (!st.push) S.rpm = Math.max(S.rpm, eng().idle + 300 + 260 * st.v); if (S.lat > PLACE_ROAD.lat + .15) O.inside = false; if (!st.kerb && k < 1.9){ st.kerb = 1; if (window.PLACE_SND) PLACE_SND("kerb", .4); }
  room(q.x, y, st.x); P.big = y > .004 ? { kind:"out", yaw:smTurn.face(y), dir:y, rot:(st.roll + st.go) / .33, rotF:(st.roll + q.front) / .33, v:st.v, kerb:st.kerb || 0 } : null; zoom(1 + .6 * (1 - ease((e - .45) / .55))); if (st.go >= W.S) end(!!st.push);
}
function end(stay, skip){
  var q = st, far = farLane(), on = !!O.far; st = null; O.busy = false; O.inside = O.room = false; O.door = 1; S.pull = null; zoom(1); if (!on) body.classList.remove("out-on"); if (!on) skipB.classList.remove("on"); skipB.textContent = "Tap to skip"; S.signal = 0; S.yaw = 0; S.airborne = false; hold(); var id = O.place; setTimeout(function(){ if (O.place === id && !O.busy){ O.place = ""; } }, 4000);
  S.steer = 0; S.lat = far; S.speed = stay ? 0 : Math.max(S.speed, 4.5); S.startGrace = 1; S.prevSpeedExt = S.speed; S._accelSm = 0; O.far = 0;
  if (on){ hideNoteSoon(); if (S.auto && !stay) requestGear(1); if (skip || stay) TRAVEL.skip(stay); else TRAVEL.ride(); return; }      /* and on it goes, on the same road */
  TRAVEL.there(); if (!stay){ if (S.auto) requestGear(1); else if (S.fuel > 0) inFirst(); } if (typeof updateObjective === "function") updateObjective(true); if (window.__saveGame) __saveGame(); if (stay && window.AWAY && AWAY.stand) AWAY.stand();
}
function hideNoteSoon(){ clearTimeout(noteT); noteT = setTimeout(hideNote, 3600); }
O.skip = function(){ if (!O.busy && TRAVEL.riding) return TRAVEL.skip(); if (!st || st.dir < 0) return; if (!runs() && !(S.cranking > 0) && !O.far && !S.engBlown && S.fuel > 0){ return; } S.distance += st.ph === "roll" ? 0 : 6; if (S.cranking > 0 && !st.skipped){ st.skipped = 1; } end(!runs() && !(S.cranking > 0), true); };
O.near = function(){ if (!RING.on() || S.pull || S.help || S.chase || S.wreck || S.career_run || S.workCar || window.CREWS && CREWS.run) return null; var q = null; RING.P.forEach(function(p){ if (p.art === undefined || !RING.here(p) || S.mode === "taxi" && S.taxiState === "dropoff") return; if (canPull(RING.at(p, S.distance - 60) - S.distance)) q = p; }); return q; };
O.enter = function(id){ var q = RING.by[id]; dom(); var at = RING.at(q, S.distance - 60), l = farLane() + .08, W = smTurn.way(0, -smTurn.TOP, (l - Math.max(hid(), PLACE_ROAD.lat - .45)) * LANE); O.busy = true; O.place = id; O.inside = false; O.door = 1; st = { t:0, dir:-1, at:at, w:W, l:l, id:id }; O.bay = at; S.pull = { ph:"place", step:step, big:null, next:1 }; TAKE.letGo(); PLACE_ROAD.open[id] = 1; if (id === "garage" && window.PLACE_SND) PLACE_SND("door_up", .5); };
function stepIn(dt){
  var q = st;
  if (q.ph !== "turn"){ var from = S.lat, there = rollTo(S.pull, q.at - q.w.X, q.w.corner, dt, q.l); ROADSIDE.nose(q, from, dt); if (there){ q.ph = "turn"; q.go = 0; q.s = 0; q.v = Math.max(.6, Math.min(S.speed, q.w.corner)); q.d1 = S.distance; q.l1 = S.lat; q.f = q.at - q.w.X - S.distance; } return; }
  S.latVel = 0; S.yaw = 0; S.startGrace = .6;
  var W = q.w, was = q.now || W.at(0), to = W.fast(q.s, W.corner, true); q.v = Math.min(to, q.v + 1.6 * dt); q.s = Math.min(W.S, q.s + q.v * dt); if (W.S - q.s < .012) q.s = W.S; var n = q.now = W.at(q.s), e = q.s / W.S, y = n.dir, done = e >= 1; if (done) q.v = 0;
  var x = n.x + q.f * ease(e * 1.6); S.speed = done ? 0 : (q.d1 + x - S.distance) / dt; S.distance = q.d1 + x; S.lat = q.l1 + (q.l - q.l1) * ease(e * 1.6) - n.z / LANE; if (done) q.go += dt; S.signal = e < .9 ? -1 : 0; S.brake = !done && q.v < W.corner - .05 && q.s > W.to || done && q.go < .4 ? .3 : 0; S.steer = 0;
  room(S.distance - q.at, y, q.at); if (q.roll === undefined) q.roll = q.d1; S.pull.next = 0; if (!q.kerb && n.z > (q.l - PLACE_ROAD.lat) * LANE - 3) q.kerb = 1; S.pull.big = { kind:"out", yaw:smTurn.face(y), dir:y, rot:(q.roll + q.s) / .33, rotF:(q.roll + n.front) / .33, v:q.v, kerb:q.kerb || 0 }; if (S.lat < PLACE_ROAD.lat + .1) O.inside = true; zoom(1 + .5 * ease(e)); if (done && !q.shut){ q.shut = 1; if (window.PLACE_SND) PLACE_SND("door_down", .5); } if (done) O.door = PLACE_ROAD.open[q.id] = 1 - ease((q.go - .25) / .9);
  if (q.go > 1.25){ st = null; O.busy = false; O.inside = O.room = false; O.place = ""; S.pull = null; zoom(1); S.signal = 0; S.speed = 0; var go = GO[q.id] || GO.garage; dark.className = "on"; setTimeout(function(){ if (!O.busy) dark.className = "fade"; }, 900);      /* the door is shut: dark until the room is there, never the road again */
    if (window.AWAY) AWAY.leave(q.id); LEAVE.free(go); }
}
var GO = { garage:function(){ MY_GARAGE.open(); }, shop:function(){ WORKSHOP.open(); }, store:function(){ PARTS_STORE.open(); }, dealer:function(){ DEALER.open(); }, auction:function(){ AUCTION.open(); }, crews:function(){ CREWS.open(); }, mine:function(){ MY_SHOP.open(); } };
O.GO = GO; O.hideNote = hideNote; O.dom = function(){ dom(); return { dark:dark, skip:skipB }; };
var own = false; function cancel(){ if (!O.busy) return; st = null; O.busy = false; O.inside = O.room = false; O.place = ""; O.door = 1; S.pull = null; zoom(1); body.classList.remove("out-on"); if (dark) dark.className = ""; if (skipB) skipB.classList.remove("on"); }
var rm0 = resetMode; resetMode = function(){ S.steer = 0; S._hands = null; if (!own){ cancel(); if (!O.keep) hideNote(); } return rm0.apply(this, arguments); };
var hide0 = U0(); function U0(){ var U = window.__ui, h = U.home; U.home = function(){ cancel(); hideNote(); return h.apply(this, arguments); }; return h; }
return O;
})();
