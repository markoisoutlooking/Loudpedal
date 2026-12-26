
/* =====================================================================
   A run holds full gas while the rollers let the revs climb. Every physics
   step hands over S.dynoTq, the torque the engine really made just then, with
   its parts, tune, boost lag, heat and wear. Runs live on the car's own record
   (__tune.now().dyno), so they are saved and sold with it.
   ===================================================================== */
window.DYNO = (function(){
"use strict";
var K = __tune, N = 60, KEEP = 3, R = null, auto = "", gas = false, nos = false, cmp = -1, tune = false, room = true, on = null, back = "freeroam", spd = [0, 0, 0], car = -1, dirty = true, note = "", cv = $("dyG").firstChild, dc = $("dyD").firstChild, ev = { cv:$("dyE").firstChild, fill:true }, eng2 = false, ndl = [0, 0, 0], topHp = 0;
var runs = function(){ var t = K.now(); if (!Array.isArray(t.dyno)) t.dyno = []; return t.dyno; };
var hpOf = function(nm, rpm){ return nm * rpm / 9549 * 1.341; };
var metric = function(){ return S.units !== "mph"; }, tq = function(nm){ return metric() ? nm : nm * 0.73756; }, tqU = function(){ return metric() ? "Nm" : "lb-ft"; };
var fmt = function(n){ return Math.round(n).toLocaleString("en-US"); }, r100 = function(n){ return fmt(Math.round(n / 100) * 100); };
var loss = function(){ return S.drivetrain === "awd" ? 0.80 : 0.85; };

/* ---------- the run ---------- */
function setup(){                                         /* what is on the car that changes the power */
  var t = K.now(), o = {}; ["ecu","air","exh","cams","forged","turbo","kit","cool","e85","meth"].forEach(function(p){ if (K.useful(p)) o[p] = t.fit[p] || 0; });
  ["boost","timing","mix","cam","rev","shot"].forEach(function(k){ if (K.usefulSet(k, t) && (k !== "shot" || nos)) o[k] = K.val(t, k); }); o.nos = nos ? t.fit.nos || 0 : 0; return o;
}
function changed(a, b){
  var o = []; if (a.eng !== b.eng) return [ENGINES.find(function(e){ return e.id === b.eng; }).name + " engine"];
  Object.keys(b.set).forEach(function(k){ var x = a.set[k], y = b.set[k]; if (x === y) return;
    if (K.SET[k]){ o.push(K.SET[k].name + " " + (x === undefined ? "" : K.show(k, x) + " to ") + K.show(k, y)); return; }
    var P = K.PARTS[k]; o.push(k === "nos" ? (y ? "nitrous on" : "nitrous off") : P.name + (y ? ": " + P.stages[y - 1] : " taken off")); });
  return o;
}
function begin(){ topHp = 0; R = { nm:[], n:[], boost:0, from:S.rpm, t:0, at:S.rpm, still:0 }; S.chargeTemp = 32; S.boost = 0; S.limp = false; S.temp = clamp(S.temp, 84, 92); if (nos) S.nos = 100; dirty = true; }
function finish(ok, why){
  var r = R, wasAuto = auto; R = null; auto = ""; gas = false; S.nosHeld = false; dirty = true; buttons();
  if (!ok){ note = why || ""; return; }
  var L = runs(), E = eng(), out = [], pk = [0, 0], pt = [0, 0], w = 0;
  for (var i = 0; i <= N; i++){ var v = r.n[i] ? r.nm[i] / r.n[i] : 0; out.push(Math.round(v)); }
  for (i = 1; i < N; i++) if (!out[i] && out[i - 1] && out[i + 1]) out[i] = Math.round((out[i - 1] + out[i + 1]) / 2);
  out.forEach(function(v, i){ var rpm = i / N * E.redline, h = hpOf(v, rpm); if (h > pk[0]) pk = [h, rpm]; if (v > pt[0]) pt = [v, rpm]; });
  L.push({ no:(L.length ? L[L.length - 1].no : 0) + 1, eng:E.id, red:E.redline, nm:out, hp:Math.round(pk[0]), hr:Math.round(pk[1]), tq:pt[0], tr:Math.round(pt[1]), boost:+r.boost.toFixed(2), whp:Math.round(pk[0] * loss()), hot:Math.round(E.electric ? 0 : pk[0] * clamp(S.chargeTemp - 55, 0, 70) * 0.0016 * (r.boost > 0.05 ? 1 : 0)), set:setup() });
  while (L.length > KEEP) L.shift();
  cmp = L.length - 2; note = ""; try{ chirp(1); }catch(e){} if (window.__saveGame) __saveGame();
}
function stopRun(why){ if (R || auto) finish(false, why); }
function step(dt){
  var E = eng(), full = S.throttle > 0.9, start = E.idle + 200;
  S.dynoV = S.rpm / (Math.abs(effRatio(Math.min(4, window.carGears ? carGears() : 6))) || 1) * 2 * Math.PI / 60 * WHEEL_R;
  S.dynoDist = (S.dynoDist + S.dynoV * dt) % 1e6;
  if (auto === "wait" && S.engineOn && S.rpm <= Math.max(start, 400)) auto = "run";
  if (!S.engineOn && S.cranking <= 0 && R) return stopRun("The engine stopped.");
  if (!R){ if (full && S.engineOn && S.rpm < E.redline * 0.35 + 200) begin(); return; }
  if (S.throttle < 0.5) return stopRun("You let go before the red line. Hold the gas all the way up.");
  R.t += dt; R.boost = Math.max(R.boost, S.boost); if (nos) S.nosHeld = S.rpm > E.redline * 0.3 && S.nos > 0;
  if (full && !S.fuelCut){ var i = Math.round(S.rpm / E.redline * N); if (i <= N){ R.nm[i] = (R.nm[i] || 0) + S.dynoTq; R.n[i] = (R.n[i] || 0) + 1; } }
  if (S.rpm > R.at + 15){ R.at = S.rpm; R.still = 0; } else R.still += dt;
  if (S.rpm >= E.redline - 25) return finish(true);
  if (R.still > 1.2 || R.t > 25) finish(S.rpm > E.redline * 0.82, "The engine could not pull to the red line. Check it in the Mechanic tab.");
}
var baseMode = setMode; setMode = function(m){ if (m === "dyno" && S.mode !== "dyno") back = S.mode; return baseMode.apply(this, arguments); };   /* the place to go back to */
/* the buttons on this screen work the gas */
var baseInput = inputTargets;
inputTargets = function(){ var t = baseInput(); if (S.mode === "dyno" && !S.uiPaused){ if (auto === "wait") t.throttle = 0; else if (auto === "run" || gas) t.throttle = 1; } return t; };

/* ---------- words ---------- */
function advice(r){
  var o = [], E = eng(), hr = r.hr, red = r.red;
  if (S.engDmg > 5) o.push("Engine wear costs " + Math.round(S.engDmg * 0.45) + "% power."); if (S.plugFoul > 0.6) o.push("Dirty spark plugs cost power.");
  if (E.electric) o.push("Full pull from a standstill."); else {
    var lim = r.tq * 0.9, a = r.nm.findIndex(function(v){ return v >= lim; }), b = N; while (b > 0 && r.nm[b] < lim) b--;
    o.push(r.whp + " hp at the wheels. Strongest pull from " + r100(a / N * red) + " to " + r100(b / N * red) + " rpm.");
    o.push(hr < red * 0.95 ? "Shift soon after " + r100(hr) + " rpm." : "Rev it to the red line before you shift."); }
  if (r.hot > 7) o.push("Hot boost air costs about " + r.hot + " hp. " + ((K.now().fit.cool || 0) ? "" : "Better cooling gets it back."));
  return o.join(" ");
}
function words(){
  var L = runs(), n = L[L.length - 1], c = L[cmp], h = "";
  if (R) return "<span>Measuring. Keep the gas down.</span>"; if (auto === "wait") return "<span>Letting the revs settle.</span>";
  if (note) return note; if (!n) return "<span>Tap Run for a full pull, or hold Gas and do it yourself.</span>";
  if (c){ var d = n.hp - c.hp, q = Math.round(tq(n.tq) - tq(c.tq)), s = function(v, u){ return '<b class="' + (v > 0 ? "up" : v < 0 ? "dn" : "") + '">' + (v > 0 ? "+" : "") + v + " " + u + "</b>"; }, w = changed(c, n);
    h = s(d, "hp") + ", " + s(q, tqU()) + " against run " + c.no + ". " + (w.length ? "Changed: " + w.join(", ") + ". " : "Nothing changed. "); }
  return h + "<span>" + advice(n) + "</span>";
}

/* with the engine filling the screen the dials step aside for one line of numbers */
function line(){ var d = reads(), c = function(v, u, k){ return '<i style="color:' + k + '">' + v + " <small>" + u + "</small></i>"; }; return c(fmt(Math.round(d.rpm / 10) * 10), "rpm", "var(--ink)") + c(fmt(d.hp), d.last ? "best hp" : "hp", "var(--accent)") + (d.E.turbo ? c(d.bar ? Math.max(0, d.boost).toFixed(2) : (Math.max(0, d.boost) * 14.5).toFixed(1), d.bar ? "bar" : "psi", "#7cc4ff") : c(fmt(d.tq), tqU(), "#7cc4ff")); }

/* ---------- drawing ---------- */
function put(id, html){ var e = $(id); if (e._h !== html){ e._h = html; e.innerHTML = html; } }
/* what the dials read now: live while there is gas, else the peak of the last run */
function reads(){
  var E = eng(), L = runs(), n = L[L.length - 1], gasOn = S.throttle > 0.3 && S.engineOn, live = R || gasOn, t = live ? Math.max(0, S.dynoTq) : 0, last = !live && n && !auto && !note ? n : null, bar = metric();
  return { E:E, n:n, hp:last ? last.hp : hpOf(t, S.rpm), tq:last ? tq(last.tq) : tq(t), boost:last ? last.boost : S.boost, rpm:S.rpm, last:last, bar:bar };
}
var skin = {};                                           /* the parts of a dial that stay put are painted once */
function face(r, D, key, o){
  var had = skin[o.id]; if (had && had.key === key) return had.cv; var q = document.createElement("canvas"), z = (r + 3) * 2; q.width = q.height = Math.ceil(z * D); var x = q.getContext("2d"), g, A = Math.PI * 0.78, sw = Math.PI * 1.44, i; x.setTransform(D, 0, 0, D, (r + 3) * D, (r + 3) * D);
  g = x.createLinearGradient(-r, -r, r, r); [[0, "#f4f7fa"], [.22, "#8d98a5"], [.45, "#3a424c"], [.6, "#6b7582"], [.8, "#d5dce4"], [1, "#59636f"]].forEach(function(s){ g.addColorStop(s[0], s[1]); }); x.beginPath(); x.arc(0, 0, r, 0, 7); x.fillStyle = g; x.shadowColor = "rgba(0,0,0,.8)"; x.shadowBlur = 5 * D; x.fill(); x.shadowBlur = 0;
  x.beginPath(); x.arc(0, 0, r - 3, 0, 7); x.fillStyle = "#050608"; x.fill(); g = x.createRadialGradient(0, -r * .35, r * .1, 0, 0, r); g.addColorStop(0, "#2a313b"); g.addColorStop(.6, "#14181e"); g.addColorStop(1, "#08090c"); x.beginPath(); x.arc(0, 0, r - 4.5, 0, 7); x.fillStyle = g; x.fill();
  x.lineWidth = 5; x.strokeStyle = "rgba(255,255,255,.07)"; x.beginPath(); x.arc(0, 0, r - 9, A, A + sw); x.stroke(); if (o.red < 1){ x.strokeStyle = "#d8261c"; x.beginPath(); x.arc(0, 0, r - 9, A + sw * o.red, A + sw); x.stroke(); }
  var minor = o.parts * (o.parts > 6 ? 2 : 5); for (i = 0; i <= minor; i++){ var big = i % (minor / o.parts) === 0, a = A + sw * i / minor, r1 = r - 6.5, r2 = r1 - (big ? 8 : 4); x.beginPath(); x.moveTo(Math.cos(a) * r1, Math.sin(a) * r1); x.lineTo(Math.cos(a) * r2, Math.sin(a) * r2); x.lineWidth = big ? 2 : 1; x.strokeStyle = i / minor >= o.red ? "#ff6a5c" : big ? "#ffffff" : "#8e97a3"; x.stroke(); }
  x.font = "800 13px " + o.font; x.textAlign = "center"; x.textBaseline = "middle"; var every = o.parts > 8 ? 2 : 1; for (i = every; i < o.parts; i += every){ a = A + sw * i / o.parts; var t = String(o.mark(i / o.parts)), rr = r - 22 - (t.length > 2 ? 3 : 0); x.fillStyle = i / o.parts >= o.red ? "#ff8577" : "#e6eaef"; x.fillText(t, Math.cos(a) * rr, Math.sin(a) * rr + .5); }
  skin[o.id] = { key:key, cv:q }; return q;
}
/* three round gauges: revs, power, and boost (torque on an engine without a turbo). Needles have weight; a white pointer keeps the best power */
function dials(){
  var w = dc.clientWidth, h = dc.clientHeight, D = Math.min(2.2, window.devicePixelRatio || 1); if (!w || !h) return; if (dc.width !== Math.round(w * D) || dc.height !== Math.round(h * D)){ dc.width = Math.round(w * D); dc.height = Math.round(h * D); }
  var x = dc.getContext("2d"), css = getComputedStyle(document.body), font = css.getPropertyValue("--sign"), P = css.getPropertyValue("--accent").trim() || "#ffc82e", d = reads(), E = d.E, A = Math.PI * 0.78, sw = Math.PI * 1.44, now = performance.now(), dt = Math.min(.05, (now - (dials.t || now)) / 1000); dials.t = now;
  if (R) topHp = Math.max(topHp, S.fuelCut ? 0 : d.hp);
  var H = scaleTop(Math.max(d.n ? d.n.hp : 0, topHp, scaleHp()) * 1.04), M = Math.ceil((E.redline + 400) / 1000), T = E.turbo, bk = d.bar ? 1 : 14.5, B = T ? E.turbo.maxBoost * TUNE.boost * 1.2 * bk : scaleTop(tq(topTq()) * 1.04); if (T) B = d.bar ? Math.max(1, Math.ceil(B * 2) / 2) : Math.max(10, Math.ceil(B / 5) * 5);
  var bv = T ? Math.max(0, d.boost) * bk : d.tq, list = [
    { id:"rpm", v:d.rpm / 1000 / M, top:M, parts:M, red:E.redline / 1000 / M, mark:function(q){ return Math.round(q * M); }, val:fmt(Math.round(d.rpm / 10) * 10), unit:"rpm", col:"#f1f4f7", hold:0 },
    { id:"hp", v:d.hp / H, top:H, parts:cuts(H), red:2, mark:function(q){ return short(q * H); }, val:fmt(d.hp), unit:d.last ? "best hp" : "hp", col:P, hold:(R ? topHp : d.last ? d.last.hp : 0) / H },
    { id:"aux", v:bv / B, top:B, parts:T ? (d.bar ? Math.round(B * 2) : Math.round(B / 5)) : cuts(B), red:2, mark:function(q){ var z = q * B; return T ? (d.bar && B < 3 ? +z.toFixed(1) : Math.round(z)) : short(z); }, val:T ? bv.toFixed(d.bar ? 2 : 1) : fmt(bv), unit:T ? (d.bar ? "bar" : "psi") : tqU(), col:"#59b6ff", hold:0 }];
  x.setTransform(D, 0, 0, D, 0, 0); x.clearRect(0, 0, w, h); var r0 = Math.min(h / 2 - 1, w * .19), r1 = Math.min(r0 * .90, (w - r0 * 2 - 12) / 4), X = [w / 2 - r0 - r1 - 5, w / 2, w / 2 + r0 + r1 + 5];
  list.forEach(function(o, i){
    var r = i === 1 ? r0 : r1, cx = X[i], cy = i === 1 ? h / 2 : h - r - 1, want = clamp(o.v, 0, 1.03); o.font = font;
    /* spring and damper: it overshoots a touch, like a real needle */
    spd[i] += ((want - ndl[i]) * 260 - spd[i] * 22) * dt; ndl[i] = clamp(ndl[i] + spd[i] * dt, 0, 1.04); var f = ndl[i], a = A + sw * f, z = r + 3;
    x.drawImage(face(r, D, [r.toFixed(1), D, o.top, o.parts, o.red.toFixed(3), T ? 1 : 0, S.units].join(), o), cx - z, cy - z, z * 2, z * 2);
    x.save(); x.lineCap = "butt"; x.beginPath(); x.arc(cx, cy, r - 9, A, A + sw * Math.max(.004, f)); x.lineWidth = 5; x.strokeStyle = o.id === "rpm" && f > o.red - .02 ? "#ff4b3e" : o.col; x.globalAlpha = .28; x.lineWidth = 10; x.stroke(); x.globalAlpha = 1; x.lineWidth = 4; x.stroke(); x.restore();
    if (o.hold > .01){ var q = A + sw * clamp(o.hold, 0, 1); x.save(); x.translate(cx + Math.cos(q) * (r - 5), cy + Math.sin(q) * (r - 5)); x.rotate(q); x.beginPath(); x.moveTo(-10, 0); x.lineTo(1, -4.5); x.lineTo(1, 4.5); x.closePath(); x.fillStyle = "#fff"; x.fill(); x.restore(); }
    /* number window, then the needle over it */
    var bw = r * 1.0, by = cy + r * .40, bh = Math.min(22, r * .42), g; x.beginPath(); x.roundRect(cx - bw / 2, by, bw, bh, 4); x.fillStyle = "#040507"; x.fill(); x.lineWidth = 1; x.strokeStyle = "#39424e"; x.stroke(); x.textAlign = "center"; x.textBaseline = "middle"; x.fillStyle = o.col; x.font = "900 " + Math.round(clamp(r * .36, 14, 20)) + "px " + font; x.fillText(o.val, cx, by + bh / 2 + 1); x.fillStyle = "#b9c0ca"; x.font = "600 13px " + font; x.fillText(o.unit, cx, by - 8);
    var nd = function(dx, dy, col){ x.save(); x.translate(cx + dx, cy + dy); x.rotate(a); x.beginPath(); x.moveTo(-r * .20, -2.8); x.lineTo(r - 14, -.8); x.lineTo(r - 11, 0); x.lineTo(r - 14, .8); x.lineTo(-r * .20, 2.8); x.closePath(); x.fillStyle = col; x.fill(); x.restore(); }; nd(1.5, 2.5, "rgba(0,0,0,.55)"); nd(0, 0, "#ff4a2a"); x.save(); x.translate(cx, cy); x.rotate(a); x.fillStyle = "rgba(255,220,200,.85)"; x.fillRect(0, -.5, r - 15, .9); x.restore();
    g = x.createRadialGradient(cx - 2, cy - 2, 0, cx, cy, r * .14); g.addColorStop(0, "#f4f7fa"); g.addColorStop(.5, "#6b7582"); g.addColorStop(1, "#15181d"); x.beginPath(); x.arc(cx, cy, r * .13, 0, 7); x.fillStyle = g; x.fill();
    /* glass */
    x.save(); x.beginPath(); x.arc(cx, cy, r - 4, 0, 7); x.clip(); g = x.createLinearGradient(cx, cy - r, cx, cy); g.addColorStop(0, "rgba(255,255,255,.17)"); g.addColorStop(1, "rgba(255,255,255,0)"); x.beginPath(); x.ellipse(cx - r * .1, cy - r * .62, r * .86, r * .5, -.15, 0, 7); x.fillStyle = g; x.fill(); x.restore();
  });
}
function cuts(m){ return { 100:5, 150:3, 200:4, 300:6, 400:4, 500:5, 600:6, 800:4, 1000:5, 1200:6, 1600:4, 2000:4, 2400:6, 3200:4 }[m] || 5; }
function short(v){ return v >= 1000 ? +(v / 1000).toFixed(1) + "k" : Math.round(v); }
var expect = [null, 0, 0];                               /* the most this engine should make, to size the dials */
function sized(){ var E = eng(), k = E.id + E.redline + JSON.stringify(setup()); if (expect[0] !== k){ var c = K.curve(), a = 0, b = 0; c.forEach(function(q){ a = Math.max(a, q[2]); b = Math.max(b, q[1]); }); if (nos) a *= S.mod.nos, b *= S.mod.nos; expect = [k, a, b]; } return expect; }
function scaleHp(){ return sized()[1]; } function topTq(){ return sized()[2]; }
function scaleTop(m){ var s = [100, 150, 200, 300, 400, 500, 600, 800, 1000, 1200, 1600, 2000, 2400, 3200]; for (var i = 0; i < s.length; i++) if (m <= s[i]) return s[i]; return Math.ceil(m / 1000) * 1000; }
function nice(m){ var s = [50, 100, 200, 250, 500, 1000, 2000]; for (var i = 0; i < s.length; i++) if (m / s[i] <= 5) return s[i]; return 5000; }
function graph(){
  var w = cv.clientWidth, h = cv.clientHeight, D = Math.min(2.2, window.devicePixelRatio || 1); if (!w || !h) return;
  if (cv.width !== Math.round(w * D) || cv.height !== Math.round(h * D)){ cv.width = Math.round(w * D); cv.height = Math.round(h * D); }
  var x = cv.getContext("2d"), L = runs(), n = L[L.length - 1], c = L[cmp], live = null, css = getComputedStyle(document.body), P = css.getPropertyValue("--accent").trim() || "#ffc82e", Q = "#59b6ff";
  if (R){ live = { nm:[], red:eng().redline }; for (var i = 0; i <= N; i++) live.nm[i] = R.n[i] ? R.nm[i] / R.n[i] : 0; c = n; n = live; }
  var red = Math.max(n ? n.red : eng().redline, c ? c.red : 0), top = R ? 100 : 60, topQ = R ? 100 : 60; [n, c].forEach(function(r){ if (r) r.nm.forEach(function(v, i){ top = Math.max(top, hpOf(v, i / N * r.red)); topQ = Math.max(topQ, tq(v)); }); });
  if (R || !n){ top = Math.max(top, scaleHp()); topQ = Math.max(topQ, tq(topTq())); }
  var m = Math.max(top, topQ) * (n && !R ? 1.24 : 1.08), st = nice(m), l = 38, b = h - 20, X = function(r){ return l + r / red * (w - l - 10); }, Y = function(v){ return b - v / m * (b - 20); };
  x.setTransform(D, 0, 0, D, 0, 0); x.clearRect(0, 0, w, h); x.font = "600 13px " + css.getPropertyValue("--sign"); x.lineWidth = 1; x.textBaseline = "alphabetic";
  if (n || R){ var fl = x.createLinearGradient(0, 20, 0, b); fl.addColorStop(0, "rgba(255,200,40,.20)"); fl.addColorStop(1, "rgba(255,200,40,0)"); x.beginPath(); var f0 = 0; n.nm.forEach(function(v, i){ if (!v) return; var p = i / N * n.red; if (!f0){ x.moveTo(X(p), b); f0 = 1; } x.lineTo(X(p), Y(hpOf(v, p))); f0 = X(p); }); if (f0){ x.lineTo(f0, b); x.closePath(); x.fillStyle = fl; x.fill(); } }
  x.strokeStyle = "#1d232c"; x.fillStyle = "#97a0ac"; x.textAlign = "right"; for (var v = 0; v <= m; v += st){ x.beginPath(); x.moveTo(l, Y(v)); x.lineTo(w - 8, Y(v)); x.stroke(); x.fillText(v, l - 5, Y(v) + 4); }
  x.textAlign = "center"; var rs = red > 9500 ? 2000 : 1000; for (var r = rs; r <= red; r += rs){ x.beginPath(); x.moveTo(X(r), 18); x.lineTo(X(r), b); x.stroke(); x.fillText(r / 1000 + "k", X(r), h - 5); }
  function line(r, f, col, wd, dash){ x.strokeStyle = col; x.lineWidth = wd; x.setLineDash(dash || []); x.lineJoin = "round"; x.beginPath(); var go = false; r.nm.forEach(function(v, i){ if (!v) return; var p = i / N * r.red; go ? x.lineTo(X(p), Y(f(v, p))) : x.moveTo(X(p), Y(f(v, p))); go = true; }); x.stroke(); x.setLineDash([]); }
  if (c){ x.globalAlpha = 0.5; line(c, function(v){ return tq(v); }, Q, 1.6, [5, 4]); line(c, hpOf, P, 1.6, [5, 4]); x.globalAlpha = 1; }
  if (n){ line(n, function(v){ return tq(v); }, Q, 2.2); line(n, hpOf, P, 3);
    if (!R){ [[n.hr, n.hp, P], [n.tr, tq(n.tq), Q]].forEach(function(p){ x.fillStyle = "#0c0f14"; x.strokeStyle = p[2]; x.lineWidth = 2; x.beginPath(); x.arc(X(p[0]), Y(p[1]), 4.5, 0, 7); x.fill(); x.stroke(); });
      var a = X(n.hr), b0 = X(n.tr), near = Math.abs(a - b0) < 120 && Math.abs(Y(n.hp) - Y(tq(n.tq))) < 26; tag(fmt(n.hp) + " hp at " + r100(n.hr), a, Y(n.hp) - 9, P); if (h > 95) tag(fmt(tq(n.tq)) + " " + tqU() + " at " + r100(n.tr), b0, near || n.hp > tq(n.tq) ? Math.min(b - 6, Math.max(Y(tq(n.tq)), near ? Y(n.hp) : 0) + 20) : Y(tq(n.tq)) - 9, Q); } }
  function tag(t, px, py, col){ x.font = "800 13px " + css.getPropertyValue("--sign"); var tw = x.measureText(t).width, q = clamp(px - tw / 2, l + 4, w - tw - 12); py = Math.max(30, py); x.fillStyle = "rgba(8,10,14,.82)"; x.beginPath(); x.roundRect(q - 4, py - 12, tw + 8, 16, 4); x.fill(); x.fillStyle = col; x.textAlign = "left"; x.fillText(t, q, py); }
  if (S.engineOn && (R || S.throttle > 0.1)){ x.fillStyle = "#ffffff"; x.globalAlpha = 0.7; x.fillRect(X(Math.min(S.rpm, red)), 18, 1.5, b - 18); x.globalAlpha = 1; }
  x.textAlign = "left"; x.fillStyle = P; x.fillText("Power, hp", l + 2, 13); x.fillStyle = Q; x.fillText("Torque, " + tqU(), l + 74, 13); if (c){ x.fillStyle = "#b3b8c1"; x.textAlign = "right"; x.fillText("Dashed: run " + c.no, w - 9, 13); }
}
function buttons(){
  var L = runs(), h = ""; if (cmp >= L.length - 1 || cmp < -1) cmp = L.length - 2;
  if (!tune && !room) for (var i = 0; i < L.length - 1; i++) h += '<button class="old" data-run="' + i + '" aria-pressed="' + (i === cmp) + '">Run ' + L[i].no + "<small>" + L[i].hp + " hp</small></button>";
  put("dyB", h + '<button data-go="room" aria-pressed="false">' + (room ? "Graph" : "Room") + '</button><button data-go="engine" aria-pressed="' + (eng2 && !tune && !room) + '">' + (eng2 && !tune && !room ? "Graph" : "Engine") + '</button><button data-go="tune" aria-pressed="' + tune + '">' + (tune ? "Done" : "Tune") + '</button>');
  $("dyRun").textContent = auto ? "Stop" : "Run"; $("dyRun").classList.toggle("stop", !!auto); $("dyP").classList.toggle("tune", tune); $("dyP").classList.toggle("engine", eng2 && !tune && !room); $("dyP").classList.toggle("room", room); $("dyno").classList.toggle("roomy", room);
  var has = S.mod.nos > 1; if (!has) nos = false; $("dyNos").style.display = has ? "" : "none"; $("dyNos").setAttribute("aria-pressed", String(nos)); $("dyNos").lastChild.textContent = nos ? "On" : "Off";
}
function sliders(){
  var el = $("dyS"); el.innerHTML = ""; if (!K.usefulSet("mix", K.now())){ el.innerHTML = '<p class="pf-lock">Electric motors have no boost, timing or fuel to tune. Engine work in the garage adds power.</p>'; return; }
  el.appendChild(document.createElement("div")).className = "pf-top"; K.sliders(el, { refresh:sliders }, ["boost","timing","mix","cam","rev"].concat(nos ? ["shot"] : []));
  var t = el.querySelector(".pf-top"); if (t) t.remove(); }
$("dyB").addEventListener("click", function(ev){
  var b = ev.target.closest("button"); if (!b) return;
  if (b.dataset.run){ cmp = cmp === +b.dataset.run ? -1 : +b.dataset.run; note = ""; }
  else if (b.dataset.go === "room"){ room = !room; tune = false; eng2 = false; }
  else if (b.dataset.go === "tune"){ stopRun(); tune = room || !tune; room = false; if (tune) sliders(); }
  else if (b.dataset.go === "engine"){ if (room) room = false, tune = false, eng2 = true; else if (tune) tune = false, eng2 = true; else eng2 = !eng2; }
    buttons(); dirty = true;
});
$("dyOut").addEventListener("click", function(){ stopRun(); if (window.MENUS && MENUS.shop) MENUS.shop(); else GARAGE.open("tune", "pf-power"); });
$("dyRun").addEventListener("click", function(){
  if (auto){ stopRun("Stopped."); return; }
  try{ initAudio(); }catch(e){} note = ""; tune = false; R = null;
  if (S.fuel <= 0){ note = "The tank is empty. Fill it up in the garage first."; dirty = true; buttons(); return; }
  if (!S.engineOn && S.cranking <= 0) toggleEngine(); auto = "wait"; buttons(); dirty = true;
});
bindHold($("dyGas"), function(){ if (auto) return; note = ""; tune = false; gas = true; if (!S.engineOn && S.cranking <= 0) toggleEngine(); buttons(); dirty = true; }, function(){ gas = false; });
$("dyNos").addEventListener("click", function(){ if (R || auto) return; nos = !nos; if (tune) sliders(); buttons(); });

(function tick(){
  requestAnimationFrame(tick);
  /* Home ends the session: the car goes back to the place it came from. Also when a save was made in here */
  if (S.mode === "dyno" && document.body.classList.contains("ui-home") && on !== false){ on = true; stopRun(); gas = false; S.throttle = 0; S.dynoV = 0; setMode(back); }
  var is = S.mode === "dyno" && !S.replayActive; if (is !== on){ on = is; document.body.classList.toggle("on-dyno", on); if (on){ car = -1; tune = false; } else { R = null; auto = ""; gas = false; nos = false; S.nosHeld = false; } }
  if (!on || document.body.classList.contains("ui-home")) return;
  if (car !== S.bodyIdx){ car = S.bodyIdx; R = null; auto = ""; note = ""; cmp = runs().length - 2; dirty = true; }
  if (S.uiPaused){ gas = false; dirty = true; return; }
  var busy = R || auto || S.throttle > 0.05; dials(); if (eng2 && !tune && !room) drawEngineBay(ev); var big = eng2 && !tune && !room && !dc.clientWidth; $("dyW").classList.toggle("live", big); put("dyW", big ? line() : room && busy ? "" : words()); if (busy || dirty || cv._w !== cv.clientWidth + "x" + cv.clientHeight + S.units){ if (!tune && !eng2 && !room) graph(); cv._w = cv.clientWidth + "x" + cv.clientHeight + S.units; if (dirty) buttons(); dirty = busy; }
})();
return { step:step, runs:runs, now:reads, tq:tq, tqU:tqU, get live(){ return R; }, get auto(){ return auto; }, get nos(){ return nos; }, get room(){ return room; }, get busy(){ return !!(R || auto); } };
})();
