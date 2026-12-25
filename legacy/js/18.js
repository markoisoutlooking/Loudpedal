
window.GASUI = (function(){
"use strict";
var $ = function(id){ return document.getElementById(id); }, U = window.__ui;
var mk = function(tag, cls, text){ var e = document.createElement(tag); if (cls) e.className = cls; if (text !== undefined) e.textContent = text; return e; };
var snd = function(n, o){ return window.sfx ? sfx(n, o) : false; }, isOpen = function(){ return $("uiGas").classList.contains("open"); };
var T = null, page = "pump", tm = 0, raf = 0, last = 0;
/* the visit: how the car, the worker, the nozzle and the wash are doing */
function fresh(){ return { x:-1.15, wheel:0, in:true, nozzle:0, want:0, flow:0, auto:false, held:false, sum:0, units:0, owed:0, full:false, wash:0, toss:[], man:{ x:.02, to:.02, dir:1 }, go:0, bob:0, tick:0, note:"" }; }
var ev = function(){ return !!eng().electric; }, room = function(){ return Math.max(0, 100 - S.fuel); }, toFill = function(){ return room() / 100 * GAS.units() * GAS.price(); };
var cents = function(v){ return "$" + v.toFixed(2); };

/* ---------- fuel goes in while the trigger is held, or until it clicks off by itself ---------- */
function flowTick(dt){
  var want = (T.held || T.auto) && !T.full && !T.in && !T.go && !T.wash; T.want = want || (T.nozzle > 0 && T.held) ? 1 : T.auto ? 1 : T.idle > 0 ? 1 : 0;
  if (want) T.idle = 1.6; else T.idle = Math.max(0, (T.idle || 0) - dt);
  /* in the filler from .8 to 1; below that the nozzle is in the worker's hand, on the way between pump and car */
  if (T.man.at) T.nozzle = clamp(T.nozzle + (T.want ? 1 : -1) * dt * 1.5, .8, 1);
  if ((T.nozzle > .92) !== !!T.inCar){ T.inCar = T.nozzle > .92; snd("nozzle", { rate:T.inCar ? 1 : .88, gain:T.inCar ? 1 : .7 }); }
  var on = want && T.nozzle >= 1; T.flow += ((on ? 1 : 0) - T.flow) * Math.min(1, dt * 7);
  if (!on) return;
  var pct = Math.min(room(), dt * (ev() ? 11 : 13) * (.3 + .7 * T.flow)), u = pct / 100 * GAS.units(), cost = u * GAS.price();
  if (T.owed + cost >= 1 && S.money < Math.floor(T.owed + cost)) return stopFlow("That's all your cash.");
  S.fuel = Math.min(100, S.fuel + pct); T.units += u; T.sum += cost; T.owed += cost; var d = Math.floor(T.owed); if (d){ S.money -= d; T.owed -= d; $("gsCash").textContent = fmtMoney(S.money); }
  if (window.uiLoop) uiLoop(ev() ? "charge" : "pump", .34 * T.flow);
  if (S.fuel >= 99.95){ S.fuel = 100; S.methTank = 100; stopFlow(ev() ? "Fully charged." : "Click. The tank is full."); T.full = true; snd(ev() ? "ok" : "pump_click"); }
}
function stopFlow(note){ T.held = T.auto = false; T.note = note || ""; if (T.owed > .5 && S.money > 0){ S.money -= 1; } T.owed = 0; refreshMoneyUI(); if (window.__saveGame) __saveGame(); render(); }

/* ---------- the panel ---------- */
var SEG = { 0:63, 1:6, 2:91, 3:79, 4:102, 5:109, 6:125, 7:7, 8:127, 9:111 };
function lcd(cv, txt, col){
  var w = 104, h = 18; if (cv.width !== w){ cv.width = w; cv.height = h; } var c = cv.getContext("2d"); c.clearRect(0, 0, w, h); var x = w - 2;
  for (var i = txt.length - 1; i >= 0; i--){ var ch = txt[i]; if (ch === "."){ x -= 4; c.fillStyle = col; c.fillRect(x + 1, 14, 2, 2); continue; } x -= 12; for (var s = 0; s < 7; s++){ c.fillStyle = SEG[ch] >> s & 1 ? col : "rgba(255,255,255,.05)"; var r = [[2, 1, 6, 2], [8, 2, 2, 6], [8, 9, 2, 6], [2, 14, 6, 2], [0, 9, 2, 6], [0, 2, 2, 6], [2, 7, 6, 2]][s]; c.fillRect(x + r[0], r[1], r[2], r[3]); } }
}
var icons = {};
function icon(k){
  var cv = document.createElement("canvas"); cv.width = cv.height = 20; var c = cv.getContext("2d"), R = function(x, y, w, h, f){ c.fillStyle = f; c.fillRect(x, y, w, h); };
  if (k === "can"){ R(3, 5, 12, 14, "#0c0e13"); R(4, 6, 10, 12, "#d3281f"); R(4, 6, 2, 12, "#ef6256"); R(12, 6, 2, 12, "#8f150f"); R(6, 10, 6, 3, "#ffd21f"); R(5, 2, 7, 4, "#0c0e13"); R(6, 3, 5, 1, "#8f150f"); R(13, 2, 5, 3, "#0c0e13"); R(14, 3, 4, 1, "#ffd21f"); }
  else if (k === "spare"){ c.fillStyle = "#14161a"; for (var y = -9; y <= 9; y++){ var w = Math.floor(Math.sqrt(84 - y * y)); c.fillRect(10 - w, 10 + y, w * 2, 1); } c.fillStyle = "#8b95a2"; for (y = -5; y <= 5; y++){ w = Math.floor(Math.sqrt(28 - y * y)); c.fillRect(10 - w, 10 + y, w * 2, 1); } R(9, 6, 2, 8, "#3a414d"); R(6, 9, 8, 2, "#3a414d"); R(9, 9, 2, 2, "#e8edf3"); }
  else if (k === "coolant" || k === "oil"){ var a = k === "oil" ? ["#2b303a", "#4a515e", "#ffd21f"] : ["#2f9e55", "#6fd592", "#eaf7ea"]; R(4, 4, 12, 15, "#0c0e13"); R(5, 5, 10, 13, a[0]); R(5, 5, 2, 13, a[1]); R(7, 9, 7, 6, a[2]); R(9, 11, 3, 2, a[0]); R(7, 1, 6, 4, "#0c0e13"); R(8, 2, 4, 2, k === "oil" ? "#e23b2e" : "#f4f2ec"); }
  else if (k === "jump"){ R(2, 7, 16, 11, "#0c0e13"); R(3, 8, 14, 9, "#e8a21d"); R(3, 8, 14, 2, "#ffd77a"); R(9, 10, 3, 3, "#14161a"); R(8, 12, 3, 4, "#14161a"); R(4, 4, 3, 4, "#d3281f"); R(13, 4, 3, 4, "#2b303a"); R(5, 2, 10, 2, "#14161a"); }
  else if (k === "ext"){ R(5, 6, 9, 13, "#0c0e13"); R(6, 7, 7, 11, "#d3281f"); R(6, 7, 2, 11, "#ef6256"); R(7, 11, 5, 3, "#f4f2ec"); R(7, 2, 5, 4, "#2b303a"); R(12, 3, 5, 2, "#2b303a"); R(15, 5, 2, 6, "#14161a"); }
  else { R(6, 2, 8, 17, "#0c0e13"); R(7, 3, 6, 15, "#2f7de0"); R(7, 3, 2, 15, "#8fc0ff"); R(7, 3, 6, 1, "#dfe6ee"); R(10, 6, 2, 5, "#ffd21f"); R(8, 9, 3, 2, "#ffd21f"); R(9, 11, 2, 4, "#ffd21f"); }
  return cv;
}
function shopList(){
  var l = Object.keys(TRUNK).filter(function(k){ return !(TRUNK[k].gas && ev()); }).map(function(k){ var t = TRUNK[k], n = trunkN(k); return { id:k, name:t.name, does:t.does, price:t.price, have:n ? n + " in the trunk" : "", full:n >= t.max, buy:function(){ trunkAdd(k, 1); } }; });
  l.push({ id:"jump", name:"Jump pack", does:"Starts a flat battery, every time.", price:300, have:S.jumpPack ? "In the trunk" : "", full:!!S.jumpPack, buy:function(){ S.jumpPack = true; } });
  l.push({ id:"ext", name:"Fire extinguisher", does:"One charge.", price:60, have:S.extinguisher + " of 2 charges", full:S.extinguisher >= 2, buy:function(){ S.extinguisher = Math.min(2, S.extinguisher + 1); } });
  l.push({ id:"drink", name:"Energy drink", does:"Refills your slow motion.", price:6, have:(S.slowMeter || 0) >= 99 ? "Slow motion is full" : "", full:(S.slowMeter || 0) >= 99, buy:function(){ S.slowMeter = 100; } }); return l;
}
function render(){
  if (!isOpen()) return; var B = $("gsBody"); B.innerHTML = ""; $("gsCash").textContent = fmtMoney(S.money); $("gsGo").textContent = page === "shop" ? "Back to the car" : "Drive off";
  if (page === "shop"){ $("gsTitle").textContent = "Shop"; var L = mk("div"); L.id = "gsList"; shopList().forEach(function(it){ var b = mk("button", "gs-item"), m = mk("span"); b.dataset.gs = it.id; b.appendChild(icons[it.id] = icon(it.id)); m.appendChild(mk("b", "", it.name)); m.appendChild(mk("span", "", it.have || it.does)); b.appendChild(m); b.appendChild(mk("em", "", it.full ? "Full" : fmtMoney(it.price))); b.disabled = it.full;
      b.addEventListener("click", function(){ if (!spendMoney(it.price, it.name)) return; it.buy(); T.toss.push({ id:it.id, t:0 }); var y = L.scrollTop; render(); $("gsList").scrollTop = y; if (window.__saveGame) __saveGame(); }); L.appendChild(b); }); B.appendChild(L); return; }
  $("gsTitle").textContent = ev() ? "Fast charger" : "Gas station";
  var P = mk("div"); P.id = "gsPump"; [["gsSum", "This sale $"], ["gsUnits", ev() ? "kWh" : "Gallons"]].forEach(function(q){ var d = mk("div"), c = mk("canvas"); c.id = q[0]; d.appendChild(mk("small", "", q[1])); d.appendChild(c); P.appendChild(d); }); B.appendChild(P);
  var K = mk("div"); K.id = "gsTank"; K.appendChild(mk("i")); K.appendChild(mk("em")); B.appendChild(K);
  var F = mk("button", "big hot"); F.id = "gsHold"; F.appendChild(mk("b", "", ev() ? "Hold to charge" : "Hold to pump")); F.appendChild(mk("small", "", T.note || GAS.price().toFixed(ev() ? 2 : 3).replace(/^/, "$") + (ev() ? " per kWh" : " per gallon"))); F.disabled = T.full || S.fuel > 99.5;
  var down = function(e){ if (F.disabled || T.go) return; e.preventDefault(); try{ initAudio(); F.setPointerCapture(e.pointerId); }catch(x){} T.auto = false; T.held = true; T.note = ""; }, up = function(){ if (T.held) stopFlow(""); };
  F.addEventListener("pointerdown", down); F.addEventListener("pointerup", up); F.addEventListener("pointercancel", up); F.addEventListener("lostpointercapture", up); F.addEventListener("contextmenu", function(e){ e.preventDefault(); }); B.appendChild(F);
  var A = mk("div", "gs-two"), f = mk("button"), w = mk("button"), s = mk("button"), oi = mk("button"); f.id = "gsFill"; f.textContent = T.auto ? "Stop" : "Fill it up"; f.appendChild(mk("small", "", T.auto ? "Filling by itself" : room() < .5 ? "Tank is full" : "About " + fmtMoney(Math.max(1, Math.round(toFill()))))); f.disabled = F.disabled;
  f.addEventListener("click", function(){ if (T.auto) return stopFlow(""); T.auto = true; T.note = ""; render(); }); A.appendChild(f);
  s.id = "gsShop"; s.textContent = "Shop"; s.appendChild(mk("small", "", "Gas can, spare, oil")); s.addEventListener("click", function(){ if (T.held || T.auto) stopFlow(""); page = "shop"; render(); }); A.appendChild(s);
  var dirty = (S.dirtLevel || 0) > .05; w.id = "gsWash"; w.textContent = "Car wash"; w.appendChild(mk("small", "", T.wash ? "Washing" : dirty ? fmtMoney(60) : "Car is clean")); w.disabled = !dirty || !!T.wash; w.addEventListener("click", function(){ if (T.wash || T.go) return; if (T.held || T.auto) stopFlow(""); if (!spendMoney(60, "the car wash")) return; T.idle = 0; T.nozzle = 0; T.wash = .001; snd("wash"); render(); }); A.appendChild(w);
  var low = !ev() && S.oilLevel < .85; oi.id = "gsOil"; oi.textContent = "Top up oil"; oi.appendChild(mk("small", "", ev() ? "No oil in this car" : low ? fmtMoney(40) + ", now " + Math.round(S.oilLevel * 100) + "%" : "Oil is good")); oi.disabled = !low; oi.addEventListener("click", function(){ if (!spendMoney(40, "motor oil")) return; S.oilLevel = 1; T.pour = 2.2; snd("fluid"); if (window.__saveGame) __saveGame(); render(); }); A.appendChild(oi);
  B.appendChild(A); live();
}
function live(){ if (page !== "pump" || !$("gsSum")) return; lcd($("gsSum"), T.sum.toFixed(2), "#ffb52e"); lcd($("gsUnits"), T.units.toFixed(ev() ? 1 : 2), "#ffb52e"); var i = $("gsTank").firstChild; i.style.width = S.fuel + "%"; i.style.background = S.fuel < 15 ? "var(--danger)" : S.fuel < 35 ? "var(--accent)" : "var(--go)"; $("gsTank").lastChild.textContent = Math.round(S.fuel) + "%"; }

/* ---------- the picture ---------- */
var W = 440, BG = document.createElement("canvas"), bgKey = "", SKY = { day:["#4f92cf", "#8fc0e6", "#d6e9f2"], sunset:["#3b3566", "#b0566a", "#f7a45a"], night:["#070b1c", "#101a38", "#22305a"], rain:["#4a5866", "#6d7d8b", "#94a2ac"], storm:["#232b38", "#3a4555", "#566375"], fog:["#9aa6ae", "#b4bec4", "#cdd4d7"], snow:["#8ea2b4", "#b5c4d0", "#e2eaef"] };
var cond = function(){ var c = S.cond; if (c === "cycle"){ var p = ((S.time || 0) % 240) / 240; c = p < .38 ? "day" : p < .52 ? "sunset" : p < .86 ? "night" : "sunset"; } return SKY[c] ? c : "day"; }, darkOf = function(){ return { night:1, storm:.6, sunset:.4, rain:.35, fog:.2 }[cond()] || 0; };
var txt = function(c, s, x, y, k, col){ var i = s.indexOf("."); if (i < 0) return PWS.text({ g:c, ax:0, ay:0 }, s, x, y, col, k); txt(c, s.slice(0, i), x, y, k, col); c.fillStyle = col; c.fillRect(x + i * 4 * k, y + 4 * k, k, k); txt(c, s.slice(i + 1), x + (i * 4 + 2) * k, y, k, col); }, wide = function(s, k){ return (s.length * 4 - 1) * k; };
function backdrop(h, gy, t){
  var key = [h, gy, cond(), S.mode, Math.round(S.fuelStationAt), ev()].join(); if (key === bgKey) return; bgKey = key; BG.width = W; BG.height = h;
  var c = BG.getContext("2d"), n = darkOf(), sk = SKY[cond()], hz = gy - 92, R = function(x, y, w, hh, f){ c.fillStyle = f; c.fillRect(Math.round(x), Math.round(y), Math.max(1, Math.round(w)), Math.max(1, Math.round(hh))); }, D = function(hex, f){ var a = pxShade(hex, f || 0); if (!n) return a; var m = a.match(/\d+/g).map(Number); return "rgb(" + [m[0] * (1 - n * .72), m[1] * (1 - n * .66), Math.min(255, m[2] * (1 - n * .48) + n * 10)].map(Math.round).join() + ")"; };
  var i, x, y, a, k;
  c.clearRect(0, 0, W, hz + 1);                    /* the moving view shows here */
  /* concrete lot, in slabs that get bigger towards us */
  for (y = hz; y < h; y += 1){ var k = (y - hz) / (h - hz); R(0, y, W, 1, D("#9b9a93", -.16 + k * .10 + (pxHash(y) - .5) * .03)); }
  for (i = 0; i < 6; i++){ y = hz + Math.pow(i / 6, 1.7) * (h - hz); R(0, y, W, 1, D("#77766f")); } for (i = -7; i < 8; i++) for (y = hz; y < h; y++){ k = (y - hz) / (h - hz); R(W / 2 + i * (34 + k * 46), y, 1, 1, D("#7c7b74")); }
  for (i = 0; i < 6; i++){ var ox = pxHash(i * 5) * W, oy = gy - 26 + pxHash(i * 9) * 54; for (y = -3; y <= 3; y++){ var ww = Math.sqrt(9 - y * y) * (5 + pxHash(i) * 5); R(ox - ww, oy + y, ww * 2, 1, "rgba(24,24,28,.16)"); } }
  for (i = 0; i < 900; i++){ y = hz + 2 + pxHash(i * 1.7) * (h - hz); R(pxHash(i * 2.3) * W, y, 1 + pxHash(i * 5.1) * 2, 1, pxHash(i * 3.9) < .5 ? "rgba(255,255,255,.07)" : "rgba(10,12,18,.12)"); }
  for (i = 0; i < 10; i++) R(0, gy - 61 + i, W, 1, "rgba(8,10,16," + (.22 * (1 - i / 10)).toFixed(3) + ")");
  /* shop */
  var sx = 196, sw = 262, sh = 92, sy = gy - 62; R(sx - 2, sy - sh - 2, sw + 4, sh + 3, "#0e1015"); R(sx, sy - sh, sw, sh, D("#e6dcc8")); for (y = 4; y < sh; y += 5) R(sx, sy - sh + y, sw, 1, D("#d3c8b2")); R(sx, sy - 14, sw, 14, D("#8c4a3c")); for (y = 0; y < 14; y += 4) for (x = (y >> 2) % 2 * 5; x < sw; x += 10) R(sx + x, sy - 14 + y, 9, 3, D("#a4584a"));
  R(sx - 6, sy - sh - 10, sw + 12, 20, "#0e1015"); R(sx - 5, sy - sh - 9, sw + 10, 18, n > .3 ? "#d8342a" : D("#d8342a")); R(sx - 5, sy - sh - 9, sw + 10, 3, n > .3 ? "#ff7a68" : D("#f07060")); R(sx - 5, sy - sh + 6, sw + 10, 3, D("#8f1a14"));
  var lit = n > .3, W1 = function(x, w){ R(x - 2, sy - 62, w + 4, 46, "#1a1d24"); R(x, sy - 60, w, 42, lit ? "#ffe2a0" : D("#5f8296")); for (var r = 0; r < 3; r++){ R(x, sy - 47 + r * 11, w, 2, lit ? "#a87438" : D("#39505e")); for (var i = 0; i < w - 4; i += 6) R(x + 2 + i, sy - 47 + r * 11 - 5 - (i % 4 ? 2 : 0), 4, 5 + (i % 4 ? 2 : 0), pxShade(["#d8453a", "#3f8fd0", "#f0c030", "#4aa860", "#e8e4d8", "#e07a28"][(i / 6 + r * 2 + x) % 6 | 0], lit ? 0 : -.3)); } if (!lit) for (r = 0; r < 14; r++) R(x + w * .55 - r, sy - 60 + r * 3, 7, 3, "rgba(255,255,255,.16)"); R(x + w / 2 - 1, sy - 60, 2, 42, "#1a1d24"); };
  W1(sx + 14, 74); W1(sx + 156, 74); R(sx + 102, sy - 66, 42, 66, "#1a1d24"); R(sx + 104, sy - 64, 38, 64, lit ? "#ffeab8" : D("#6f93a6")); R(sx + 122, sy - 64, 2, 64, "#1a1d24"); R(sx + 116, sy - 36, 3, 12, "#dfe6ee"); R(sx + 127, sy - 36, 3, 12, "#dfe6ee"); R(sx + 107, sy - 58, 13, 8, "#1f8a4c"); txt(c, "24H", sx + 108, sy - 56, 1, "#ffffff"); R(sx + 98, sy - 1, 50, 4, D("#5b5a55"));
  for (y = 0; y < 8; y++) R(sx, sy - sh + 9 + y, sw, 1, "rgba(8,10,16," + (.34 * (1 - y / 8)).toFixed(3) + ")");      /* shade under the roof */
  var name = "PIT STOP"; txt(c, name, sx + 86, sy - sh - 6, 2, "#ffffff"); txt(c, "FOOD   ICE", sx + 17, sy - 72, 1, D("#8f1a14"));
  R(sx + 236, sy - 34, 20, 34, "#1a1d24"); R(sx + 237, sy - 33, 18, 32, D("#dfe9f0")); txt(c, "ICE", sx + 241, sy - 29, 1, "#2f7de0"); R(sx + 239, sy - 20, 14, 17, D("#b5c8d6"));
  /* price board */
  var px = 128, py = gy - 206; R(px + 4, py + 60, 6, 146 - 40, "#1a1d24"); R(px + 40, py + 60, 6, 146 - 40, "#1a1d24"); R(px + 5, py + 60, 3, 105, D("#c8ced6")); R(px + 41, py + 60, 3, 105, D("#c8ced6")); R(px - 2, py + 30, 54, 40, "#0e1015"); R(px, py + 32, 50, 36, "#f4f1e8"); R(px, py + 32, 50, 13, "#d8342a"); txt(c, ev() ? "CHARGE" : "REGULAR", px + (ev() ? 14 : 12), py + 36, 1, "#ffffff"); R(px + 4, py + 48, 42, 16, "#14161b"); txt(c, GAS.price().toFixed(2), px + 10, py + 51, 2, "#ffb52e");
  /* canopy: posts behind the car, roof with its lamps */
  [14, 366].forEach(function(x){ R(x - 1, 40, 12, gy - 70, "#0e1015"); R(x, 40, 10, gy - 71, D("#dfe4ea")); R(x, 40, 3, gy - 71, D("#ffffff")); R(x + 7, 40, 3, gy - 71, D("#98a2ae")); R(x - 4, gy - 40, 18, 14, "#0e1015"); for (y = 0; y < 12; y++) R(x - 3 + 0, gy - 39 + y, 16, 1, Math.floor(y / 3) % 2 ? "#1c1f25" : "#ffc72e"); });
  R(0, 14, 386, 36, "#0e1015"); R(0, 16, 384, 20, lit ? "#f7f4ea" : D("#f4f1e8")); R(0, 30, 384, 6, "#d8342a"); R(0, 28, 384, 2, "#ffc72e"); R(0, 36, 384, 12, D("#7f8894")); R(0, 36, 384, 2, D("#5b6470")); txt(c, "LOUD PEDAL GAS", 118, 18, 2, "#d8342a");
  for (i = 0; i < 4; i++){ x = 34 + i * 92; R(x, 41, 46, 6, "#30363f"); R(x + 2, 42, 42, 4, lit ? "#fffbe6" : "#cfd8df"); }
  /* island the pump stands on */
  R(6, gy + 2, 82, 12, "#0e1015"); R(7, gy + 1, 80, 9, D("#c9c7bd")); R(7, gy + 1, 80, 2, D("#e6e4da")); for (x = 0; x < 80; x += 10) R(7 + x, gy + 7, 5, 5, "#ffc72e"); for (x = 5; x < 80; x += 10) R(7 + x, gy + 7, 5, 5, "#1c1f25");
}
function pump(c, gy, t){
  var x = 26, w = 42, y = gy - 112, R = function(a, b, ww, h, f){ c.fillStyle = f; c.fillRect(Math.round(a), Math.round(b), ww, h); }, on = T.flow > .3;
  R(x - 2, y - 2, w + 4, 114, "#0c0e13"); R(x, y, w, 111, "#d8342a"); R(x, y, 5, 111, "#f2665a"); R(x + w - 6, y, 6, 111, "#971c14"); R(x, y, w, 13, "#f4f1e8"); txt(c, ev() ? "VOLT" : "GAS", x + (ev() ? 14 : 16), y + 4, 1, "#d8342a");
  R(x + 5, y + 17, w - 11, 34, "#0c0e13"); R(x + 6, y + 18, w - 13, 32, "#1d2a20"); txt(c, T.sum.toFixed(2), x + w - 7 - T.sum.toFixed(2).length * 4, y + 21, 1, "#9dffb0"); txt(c, T.units.toFixed(2), x + w - 7 - T.units.toFixed(2).length * 4, y + 30, 1, "#9dffb0"); for (var i = 0; i < 7; i++) R(x + 8 + i * 4, y + 41, 3, 4, on && Math.floor(t * 12) % 7 >= i ? "#ffb52e" : "#35463a");
  R(x + 8, y + 56, w - 17, 22, "#f4f1e8"); for (i = 0; i < 3; i++) R(x + 11 + i * 7, y + 60, 5, 5, ["#2f7de0", "#1f8a4c", "#e8a21d"][i]); R(x + 11, y + 69, w - 23, 5, "#c9c5b8"); R(x + 6, y + 84, w - 13, 20, "#b3271e"); R(x + 6, y + 84, w - 13, 2, "#7d140d"); R(x + w, y + 24, 7, 28, "#0c0e13"); R(x + w, y + 26, 5, 24, "#3a414d"); R(x - 3, gy - 2, w + 6, 4, "#14161b");
  R(x + 5, y + 13, 1, 97, "rgba(255,255,255,.18)"); R(x + 7, y + 18, 12, 1, "rgba(255,255,255,.22)"); for (i = 0; i < 10; i++) R(x, gy - 12 + i, w, 1, "rgba(10,8,14," + (.03 * i).toFixed(2) + ")"); [[x + 7, y + 106], [x + w - 10, y + 106], [x + 7, y + 81], [x + w - 10, y + 81]].forEach(function(q){ R(q[0], q[1], 1, 1, "#ffb0a6"); });
}
function nozzle(c, x, y, ang, flip){ c.save(); c.translate(Math.round(x), Math.round(y)); if (flip) c.scale(-1, 1); c.rotate(ang); var R = function(a, b, w, h, f){ c.fillStyle = f; c.fillRect(a, b, w, h); }; R(-11, -5, 16, 10, "#0c0e13"); R(-10, -4, 14, 5, ev() ? "#2f7de0" : "#1f8a4c"); R(-10, -4, 14, 1, "#8fe0ae"); R(-9, 1, 4, 6, "#1c1f25"); R(-4, 2, 5, 2, "#8b95a2"); R(4, -4, 9, 5, "#0c0e13"); R(4, -3, 8, 3, "#c3ccd6"); c.restore(); }
/* where he stands to wait, and how tall he is in the picture */
var HOME = 104, TALL = 104;
function worker(c, h, gy, t, dt, r, q, layer){
  var m = T.man, K = TALL / 100, y = gy + 14, pouring = T.pour > 0, busy = T.in || T.go || T.wash, away = q.fx - 32, wantIt = T.want && !busy && !pouring;
  if (busy && m.has && (T.go || T.wash)){ m.has = false; T.nozzle = 0; }                    /* put away at once when the car has to move */
  var goal = pouring && !m.has ? q.cx + q.L * .27 : wantIt ? (m.has ? away : HOME) : m.has && T.nozzle > .8 ? away : HOME, d = goal - m.px, wk = Math.abs(d) > .8, go = clamp(d, -dt * 105, dt * 105);
  if (wk){ m.px += go; m.step += Math.abs(go) / (60 * K); m.dir = d < 0 ? -1 : 1; } else { m.px = goal; m.step = 0; }
  var home = !wk && goal === HOME; m.at = !wk && m.has && Math.abs(m.px - away) < 1; if (m.at) m.dir = 1; if (home && wantIt && !m.has){ m.dir = -1; m.wait = (m.wait || 0) + dt; if (m.wait > .22){ m.has = true; m.grab = 0; m.wait = 0; snd("tick", { gain:.5 }); } }
  else if (home && !wantIt && m.has){ m.dir = -1; m.wait = (m.wait || 0) + dt; m.back = true; if (m.wait > .3){ m.has = m.back = false; m.wait = 0; m.rest = 0; snd("tick", { gain:.5 }); } } else m.wait = 0;
  if (m.has && !m.at) T.nozzle = clamp((m.px - HOME) / Math.max(1, away - HOME), 0, 1) * .8;
  m.rest = home && !m.has && !wantIt ? (m.rest || 0) + dt : 0; if (m.rest > .4) m.dir = 1;
  var P = function(X, Y){ return [(X - m.px) / K * m.dir, (y - Y) / K]; }, o = { fit:PX_FIT.pump, dir:m.dir, t:t, dim:q.n };
  if (wk) o.walk = m.step;
  if (m.has || home && wantIt){ o.near = P(q.nx - 5 * m.dir, q.ny + 3); if (m.at){ o.lean = .10; o.look = .22; o.far = [15 + Math.sin(t * .8) * .4, 62]; } o.held = function(){ nozzle(c, q.nx, q.ny, m.dir < 0 && !m.at ? .1 : -.1 - (1 - q.e) * .35, m.dir < 0); }; }
  else if (pouring && !wk){ o.lean = .30; o.look = .2; o.near = [25, 74 + Math.sin(t * 5)]; o.far = [22, 70]; m.dir = o.dir = 1; o.held = function(X, Y){ jug(c, X + 4, Y - 1, t); }; }
  else if (T.in && T.x < -.12 || T.go && T.x < .7){ m.dir = o.dir = 1; o.near = [19 + Math.sin(t * 9) * 4, 97 - Math.abs(Math.sin(t * 9)) * 1.5]; o.look = -.08; }
  else if (m.rest > 2 && (m.rest % 8) < 4.2 && (m.rest % 8) > 1.2){ var a = Math.sin(t * 6) * 1.8; o.near = [13 + a, 64 + a * .4]; o.far = [15.5 - a, 64.5]; o.rag = true; o.look = .24; }          /* wipes his hands */
  c.fillStyle = "rgba(4,6,10,.36)"; for (var i = -2; i <= 2; i++){ var w = Math.round(17 * Math.sqrt(1 - i * i / 7)); c.fillRect(Math.round(m.px) - w, y + i, w * 2 + 5, 1); }
  if (!m.has && !(home && wantIt)) nozzle(c, q.nx, q.ny, -1.3);
  /* the shop's detailed puppet (96h4), drawn between the pixel layers at the screen's own sharpness; the simpler drawn man stands in until its pictures are loaded */
  if (!layer(function(g){ return puppet(g, m, y, K, t, dt, o, q, wk, pouring && !wk); })) pxPerson(c, m.px, y, TALL, o);
  if (pouring && !wk) T.pour -= dt;
}
function puppet(g, m, y, K, t, dt, o, q, wk, pour){
  var R = SHOP_ROOM, to = function(v, a, r){ return v + (a - v) * (1 - Math.exp(-dt * r)); }, both = function(v, a, r){ return [to(v[0], a[0], r), to(v[1], a[1], r)]; }, z = m.pose || (m.pose = { b:0, f:o.dir, lean:0, look:0, near:[-1, 47.6], far:[7, 47.8] });
  z.b = to(z.b, wk ? 1 : 0, 10); z.f = to(z.f, o.dir, 14); z.lean = to(z.lean, o.lean || 0, 7); z.look = to(z.look, o.look || 0, 6);
  var b = z.b, breath = Math.sin(t * 1.9) * .3, gait = Math.cos(m.step * Math.PI * 2), mix = function(a, e){ return a.map(function(v, i){ return v + (e[i] - v) * b; }); };
  var P = R.rig(mix([-.2 + Math.sin(t * .7) * .3, 50], [0, 48.4 + Math.cos((m.step - .3) * Math.PI * 4) * 1.1]), z.lean + .06 * b, breath), near = o.near || [-1 + Math.sin(t * .8) * .5, 47.6];
  if (o.near){ var dx = near[0] - P.shN[0], dy = near[1] - P.shN[1], n = Math.hypot(dx, dy) || 1; near = [near[0] - dx / n * 4.4, near[1] - dy / n * 4.4]; }              /* the wrist sits short of what the fist holds */
  z.near = both(z.near, wk && !o.near ? P.swing(P.shN, -.42 * gait) : near, m.has ? 40 : 11); z.far = both(z.far, o.far || (wk ? P.swing(P.shF, .42 * gait) : [7, 47.8]), wk ? 16 : 9);
  P.fN = mix([-2.8, 4, 0], R.foot(m.step)); P.fF = mix([5.4, 4, 0], R.foot(m.step + .5)); P.near = z.near; P.far = z.far; P.tip = z.lean * .5 + z.look; P.fistN = !!(m.has || o.rag || pour); P.fistF = !!(o.rag || pour); P.rag = o.rag ? null : Math.sin(m.step * Math.PI * 4) * .16 * b + .05;
  if (o.held && !pour) gun(g, q.nx, q.ny, m.dir < 0 && !m.at ? .1 : -.1 - (1 - q.e) * .35, m.dir < 0);
  return R.body(g, m.px, y, K, (z.f < 0 ? -1 : 1) * Math.max(.4, Math.abs(z.f)), P, function(grip, piece){ if (pour){ g.restore(); g.save(); jug(g, m.px + grip[0] * K + 3, y - grip[1] * K - 1, t); g.translate(m.px, y); g.scale(K, K); } if (o.rag) piece("rag", [grip[0], grip[1] + 2.4], -.2 + Math.sin(t * 6) * .22); });
}
/* the nozzle close up, in his hand */
function gun(c, x, y, ang, flip){
  c.save(); c.translate(x, y); if (flip) c.scale(-1, 1); c.rotate(ang); var col = ev() ? ["#5aa0f0", "#2f7de0", "#174a94"] : ["#5fc98a", "#1f8a4c", "#0f5430"], F = function(p, f){ c.beginPath(); p.forEach(function(q, i){ c[i ? "lineTo" : "moveTo"](q[0], q[1]); }); c.closePath(); c.lineJoin = "round"; c.lineWidth = 1.4; c.strokeStyle = "#0b0d12"; c.stroke(); c.fillStyle = f; c.fill(); }, g = c.createLinearGradient(0, -5, 0, 4);
  g.addColorStop(0, col[0]); g.addColorStop(.35, col[1]); g.addColorStop(1, col[2]); c.lineCap = "round"; c.strokeStyle = "#0b0d12"; c.lineWidth = 1.6; c.beginPath(); c.moveTo(-8, 2); c.quadraticCurveTo(-7, 7.5, -1, 6); c.lineTo(1, 1); c.stroke();
  F([[4, -3.2], [10, -3], [13.5, -1.6], [13, .4], [9.6, -.6], [4, -.4]], "#aeb8c4"); c.fillStyle = "#eef3f8"; c.fillRect(5, -2.7, 5, .6); F([[-11, 1], [-10, -3.4], [-6, -4.8], [2, -4.8], [5, -3.6], [5, .4], [0, 1.6], [-6, 1.4], [-9.5, 5]], g); F([[3, -4.4], [5.4, -4.2], [5.4, .9], [3, 1.2]], "#2b303a"); c.fillStyle = "rgba(255,255,255,.55)"; c.fillRect(-7, -4, 8, .6); c.fillStyle = "#c9d1da"; c.fillRect(-4, 2.4, 1, 3); c.restore();
}
/* a jug of oil, tipped over the engine */
function jug(c, x, y, t){ c.save(); c.translate(Math.round(x), Math.round(y)); c.rotate(.9); var R = function(a, b, w, h, f){ c.fillStyle = f; c.fillRect(a, b, w, h); }; R(-6, -12, 13, 17, "#0c0e13"); R(-5, -11, 11, 15, "#2b303a"); R(-5, -11, 3, 15, "#4a515e"); R(-3, -7, 7, 6, "#ffd21f"); R(-2, -16, 6, 4, "#0c0e13"); R(-1, -15, 4, 3, "#e23b2e"); c.restore(); c.fillStyle = "#c98a1e"; c.fillRect(Math.round(x) + 12, Math.round(y) - 7, 2, 12 + Math.floor(t * 20) % 3); }
var fits = null, fitKey = "";
function draw(c, h, t, dt, layer){
  var gy = Math.round(h * .80), b = BODIES[S.bodyIdx], n = darkOf(), look = LOOKS.opts(S.look, S.bodyIdx), k = [S.bodyIdx, h, JSON.stringify(S.look)].join(); backdrop(h, gy, t); c.drawImage(BG, 0, 0);
  if (k !== fitKey){ fitKey = k; fits = pxSolidFit(b.style, look, W * .575, gy * .42, 1e9); } var L = Math.round(fits.L), home = 276, cx = home + T.x * W, bounce = T.flow > .2 && !ev() ? 0 : 0;
  /* shadow, then the car */
  c.fillStyle = "rgba(6,8,12," + (n > .3 ? .5 : .34) + ")"; c.beginPath(); c.ellipse(cx, gy + 6, L * .52, 8, 0, 0, 7); c.fill();
  if (n > .3) for (var i = 0; i < 4; i++){ var lx = 57 + i * 92, g = c.createRadialGradient(lx, gy + 8, 4, lx, gy + 8, 84); c.save(); c.globalCompositeOperation = "lighter"; g.addColorStop(0, "rgba(255,240,196," + .20 * n + ")"); g.addColorStop(1, "rgba(255,240,196,0)"); c.fillStyle = g; c.fillRect(lx - 84, gy - 60, 168, h - gy + 60); g = c.createLinearGradient(0, 47, 0, gy); g.addColorStop(0, "rgba(255,240,196," + .16 * n + ")"); g.addColorStop(1, "rgba(255,240,196,0)"); c.fillStyle = g; c.beginPath(); c.moveTo(lx - 21, 47); c.lineTo(lx + 21, 47); c.lineTo(lx + 60, gy); c.lineTo(lx - 60, gy); c.fill(); c.restore(); }
  var moving = Math.abs(T.v || 0) > .01, r, paintCar = function(g, z){ return pxCar(g, z * Math.round(cx - L / 2), z * (gy + 6), z * L, b.style, S.look.paint, Object.assign(look, { spin:T, wheelRot:T.wheel, time:t, bounce:0, seed:7, lights:n > .3 && (moving || T.go > 0), night:n > .5, brake:T.in && T.x > -.5, dirt:(S.dirtLevel || 0) * (1 - clamp(T.wash / 3.4, 0, 1)), damage:S.damage, lenM:b.len, live:1 })); };
  if (!layer(function(g, z){ g.setTransform(1, 0, 0, 1, 0, 0); r = paintCar(g, z); ["tailX", "noseX", "beltY", "roofY"].forEach(function(k){ r[k] /= z; }); return true; })) r = paintCar(c, 1);
  var tail = Math.min(r.tailX, r.noseX), fx = tail + L * .20, fy = gy - (gy - r.beltY) * .70;
  if (n > .3){ c.save(); c.globalAlpha = 1; c.restore(); }
  /* the flap opens on its way in */
  if (T.nozzle > .55 && !T.go){ c.fillStyle = "#0c0e13"; c.fillRect(Math.round(fx) - 5, Math.round(fy) - 5, 10, 10); c.fillStyle = "#2b3038"; c.fillRect(Math.round(fx) - 4, Math.round(fy) - 4, 8, 8); }
  pump(c, gy, t);
  /* hose: hangs on the pump, or reaches from the pump to the filler */
  var m = T.man, e = clamp((T.nozzle - .8) / .2, 0, 1), hx = 76, hy = gy - 74, nx = hx, ny = hy; e = e * e * (3 - 2 * e);
  if (m.px === undefined){ m.px = HOME; m.step = 0; m.dir = -1; } var carry = [m.px + (m.dir < 0 ? -20 : 24), gy - 52]; if (m.has){ nx = carry[0] + (fx - 9 - carry[0]) * e; ny = carry[1] + (fy - 1 - carry[1]) * e; m.grab = clamp(m.grab + (m.back ? -dt * 4 : dt * 5), 0, 1); nx = hx + (nx - hx) * m.grab; ny = hy + (ny - hy) * m.grab; } m.nx = m.nx === undefined ? nx : m.nx + (nx - m.nx) * Math.min(1, dt * 16); m.ny = m.ny === undefined ? ny : m.ny + (ny - m.ny) * Math.min(1, dt * 16); nx = m.nx; ny = m.ny;
  var ax = 66, ay = gy - 92, sag = Math.min(gy + 10, Math.max(ay, ny) + 58 - e * 16); c.lineCap = "round"; var hose = function(w, col, off){ c.strokeStyle = col; c.lineWidth = w; c.beginPath(); c.moveTo(ax, ay + (off || 0)); c.bezierCurveTo(ax + 16, sag + (off || 0), nx - 22, sag + (off || 0), nx - 9, ny + 4 + (off || 0)); c.stroke(); }; hose(6, "#0c0e13"); hose(4, "#2b303a"); hose(1, "#5b6470", -1);
  if (T.flow > .15) for (i = 0; i < 6; i++){ var u = (t * 1.1 + i / 6) % 1, v = 1 - u, X = v * v * v * ax + 3 * v * v * u * (ax + 16) + 3 * v * u * u * (nx - 22) + u * u * u * (nx - 9), Y = v * v * v * ay + 3 * v * v * u * sag + 3 * v * u * u * sag + u * u * u * (ny + 4); c.fillStyle = ev() ? "#6fc0ff" : "#ffb52e"; c.globalAlpha = T.flow; c.fillRect(Math.round(X) - 2, Math.round(Y) - 1, 4, 3); c.globalAlpha = 1; }
  /* the worker waves you in, takes the nozzle off the pump, carries it to the car and hangs it back up */
  worker(c, h, gy, t, dt, r, { cx:cx, L:L, fx:fx, fy:fy, nx:nx, ny:ny, e:e, n:n }, layer);
  /* things from the shop land in the trunk */
  T.toss = T.toss.filter(function(q){ q.t += dt * 1.25; if (q.t >= 1){ snd("metal_drop", { gain:.35 }); T.bob = 1; return false; } var a = q.t, X = 317 + (tail + L * .07 - 317) * a, Y = gy - 90 + (r.beltY - gy + 90) * a - Math.sin(a * Math.PI) * 62; c.imageSmoothingEnabled = false; var ic = icons[q.id]; if (ic) c.drawImage(ic, Math.round(X) - 12, Math.round(Y) - 12, 24, 24); return true; });
  if (T.wash) washDraw(c, cx, L, gy, r, t, dt);
  /* weather falls outside the canopy, and the lights draw moths */
  var cn = cond(); if (/rain|storm/.test(cn)){ c.fillStyle = "rgba(200,220,240,.5)"; for (i = 0; i < 46; i++){ X = 388 + pxHash(i) * 60; Y = (t * 420 + pxHash(i * 3) * h) % h; c.fillRect(Math.round(X - Y * .06), Math.round(Y), 1, 8); } c.fillStyle = "rgba(210,228,245,.8)"; for (i = 0; i < 9; i++){ Y = (t * 90 + i * 37) % (gy - 50); c.fillRect(384 - i % 2, Math.round(50 + Y), 1, 4); } }
  else if (cn === "snow"){ c.fillStyle = "#ffffff"; for (i = 0; i < 40; i++){ Y = (t * 34 + pxHash(i * 3) * h) % h; c.fillRect(Math.round(388 + (pxHash(i) * 56 + Math.sin(t + i) * 4)), Math.round(Y), 2, 2); } }
  if (n > .5) for (i = 0; i < 7; i++){ c.fillStyle = "#fff6d0"; c.fillRect(Math.round(149 + Math.sin(t * (2 + i * .3) + i * 2) * (12 + i * 3)), Math.round(58 + Math.cos(t * (2.6 + i * .2) + i) * 8), 1, 1); }
}
/* two brushes roll over the car, foam first, then water */
function washDraw(c, cx, L, gy, r, t, dt){
  T.wash += dt; var q = T.wash, all = 4.2, top = r.roofY - 16, l = cx - L * .56, w = L * 1.12, i, p = clamp(q / 3.4, 0, 1);
  if (q > .3 && q < 3.6) for (i = 0; i < 90; i++){ var u = pxHash(i * 3.1), bx = l + u * w, rel = p * 1.25 - .1 - u; if (rel < 0 || rel > .42) continue; var y = r.roofY + pxHash(i * 7.7) * (gy - r.roofY - 6) + rel * 22, s = 2 + pxHash(i) * 5; c.fillStyle = i % 4 ? "rgba(246,252,255,.92)" : "rgba(190,226,250,.9)"; pxDisc(c, Math.round(bx), Math.round(y), Math.round(s), c.fillStyle); }
  if (q < 3.7){ var x = l + p * 1.18 * w - 16, h = gy - top + 6; c.fillStyle = "#0c0e13"; c.fillRect(Math.round(x) - 3, top - 22, 6, 24); for (i = 0; i < h; i += 3){ var a = Math.sin(t * 22 + i * .5) * 3, ww = 17 + (i % 6 ? 2 : -1); c.fillStyle = ["#2f7de0", "#5aa0f0", "#1f58a8"][(i / 3 + Math.floor(t * 18)) % 3]; c.fillRect(Math.round(x - ww + a), Math.round(top + i), ww * 2, 3); } c.fillStyle = "rgba(220,240,255,.8)"; for (i = 0; i < 22; i++) c.fillRect(Math.round(x + (pxHash(i + Math.floor(t * 30)) - .5) * 76), Math.round(top + pxHash(i * 2 + Math.floor(t * 30)) * h), 2, 2); }
  if (Math.floor(q / 1.1) !== T.washBeat){ T.washBeat = Math.floor(q / 1.1); if (q < 3.4) snd("wash"); }
  if (q > 3.4){ S.dirtLevel = 0; for (i = 0; i < 5; i++){ var g = (q - 3.4) * 2 - i * .2; if (g < 0 || g > 1) continue; var X = l + w * (.2 + i * .16), Y = r.roofY + 14 + (i % 2) * 26, z = Math.round(Math.sin(g * Math.PI) * 7); c.fillStyle = "#ffffff"; c.fillRect(Math.round(X) - z, Math.round(Y), z * 2 + 1, 1); c.fillRect(Math.round(X), Math.round(Y) - z, 1, z * 2 + 1); } }
  if (q > all){ T.wash = 0; S.dirtLevel = 0; snd("ok"); if (window.__saveGame) __saveGame(); render(); }
}
function drive(dt){
  T.v = 0; if (T.in){ var v = Math.max(.05, Math.min(1.0, Math.sqrt(Math.max(0, -T.x) * 1.3))); T.x = Math.min(0, T.x + v * dt); T.v = v; if (T.x > -.004){ T.x = 0; T.in = false; } }
  if (T.go){ T.go += dt; if (T.go > .35){ T.v = Math.min(1.5, (T.go - .35) * 1.3); T.x += T.v * dt; } if (T.x > 1.05) return finish(); }
  T.wheel += T.v * dt * 18; flowTick(dt);
}
function loop(now){ raf = isOpen() ? requestAnimationFrame(loop) : 0; if (!raf) return; now = (now || performance.now()) / 1000; frame(Math.min(.06, Math.max(0, now - last))); last = now; }
/* the scene is painted in 440 dots across and blown up; the worker goes between two such layers at full sharpness */
var low = document.createElement("canvas");
function frame(dt){
  tm += dt; drive(dt); if (!isOpen()) return; var cv = $("gsCanvas"), cw = cv.clientWidth, ch = cv.clientHeight; if (!cw) return; var h = Math.round(ch / cw * W), z = clamp(Math.ceil(cw * (window.devicePixelRatio || 1) / W), 2, 4);
  if (low.width !== W || low.height !== h){ low.width = W; low.height = h; } if (cv.width !== W * z || cv.height !== h * z){ cv.width = W * z; cv.height = h * z; }
  var c = low.getContext("2d"), g = cv.getContext("2d"), flush = function(){ g.setTransform(1, 0, 0, 1, 0, 0); g.imageSmoothingEnabled = false; g.drawImage(low, 0, 0, W * z, h * z); }; c.imageSmoothingEnabled = false; c.clearRect(0, 0, W, h);
  var hz = Math.round(h * .80) - 92; g.setTransform(z, 0, 0, z, 0, 0); g.clearRect(0, 0, W, h); LIVE_VIEW.draw(g, 0, 0, W, hz + 2, tm, { road:.955, len:78, seed:Math.floor(pxHash(S.fuelStationAt || 1) * 9) });          /* the view behind, 61q */
  draw(c, h, tm, dt, function(paint){ if (!SHOP_ROOM.atlas()) return false; flush(); c.clearRect(0, 0, W, h); g.setTransform(z, 0, 0, z, 0, 0); return paint(g, z); }); flush(); live();
}

/* ---------- arrive and leave ---------- */
function open(){ if (isOpen()) return; if (typeof closeDrawer === "function") closeDrawer(); T = fresh(); page = "pump"; U.open("uiGas"); render(); if (!raf){ last = performance.now() / 1000; loop(); } }
function finish(){ T.go = 0; U.close("uiGas"); if (window.__saveGame) __saveGame(); GAS.leave(); }
$("gsGo").addEventListener("click", function(){ if (page === "shop"){ page = "pump"; render(); return; } if (T.go) return; if (T.held || T.auto) stopFlow(""); if (T.wash){ T.wash = 0; S.dirtLevel = 0; } T.idle = 0; T.nozzle = 0; T.in = false; T.go = .001; snd("whoosh", { gain:.4 }); });
return { open:open, close:function(){ if (isOpen()){ U.close("uiGas"); } }, isOpen:isOpen, frame:frame, state:function(){ return T; }, render:render };
})();

/* ---------- roadside help strip: what is wrong, what you can do, how the work is going ---------- */
(function(){
"use strict";
var mk = function(tag, cls, text){ var e = document.createElement(tag); if (cls) e.className = cls; if (text !== undefined) e.textContent = text; return e; };
var host = document.getElementById("contextBtn").parentNode, box = mk("div"), dark = mk("div"), key = ""; box.id = "rsHelp"; box.setAttribute("role", "dialog"); box.setAttribute("aria-label", "Roadside help"); dark.id = "rsDark"; host.appendChild(box); host.appendChild(dark);
var top = mk("div"), ttl = mk("b"), sub = mk("span"), opts = mk("div"), bar = mk("div"); top.id = "rsTop"; opts.id = "rsOpts"; bar.id = "rsBar"; bar.appendChild(mk("i")); top.appendChild(ttl); top.appendChild(sub); box.appendChild(top); box.appendChild(opts); box.appendChild(bar);
var shown = false;
function open(){ if (!ROADSIDE.needed()) return; if (Math.abs(S.speed) > 1.2){ say("Stop the car first."); return; } shown = true; key = ""; tick(); }
function close(){ shown = false; key = ""; box.classList.remove("on"); document.body.classList.remove("rs-on"); }
function btn(o, hot, fn){ var b = mk("button", hot ? "hot" : ""), l = mk("span", "", o.name); b.dataset.rs = o.id; l.appendChild(mk("small", "", o.does)); b.appendChild(l); if (o.price !== undefined) b.appendChild(mk("em", "", o.price)); b.addEventListener("click", fn); opts.appendChild(b); return b; }
var LINE = { wait:"", arrive:"They're here.", out:"You get out.", trunk:"Getting it from the trunk.", walk:"Nearly there.", work:"Working on it.", back:"All done.", reverse:"Backing up to your car.", lift:"Lifting the front wheels.", haul:"Off to the workshop." };
function tick(){
  var h = S.help; if (!h && !shown) return; if (S.uiPaused && !h && document.body.classList.contains("ui-home")) return close();
  if (h){ shown = true; } else if (!ROADSIDE.needed() || Math.abs(S.speed) > 2) return close();
  box.classList.add("on"); document.body.classList.add("rs-on");
  var k = h ? h.how + h.ph : "pick" + JSON.stringify(ROADSIDE.options()) + (ROADSIDE.cause() || {}).id;
  if (h && h.ph === "wait") sub.textContent = "On the way, " + Math.max(1, Math.ceil(5 - h.t)) + " s"; if (h) bar.firstChild.style.width = Math.round((h.ph === "work" ? h.q : h.ph === "back" ? 1 : 0) * 100) + "%"; if (k === key) return; key = k; opts.innerHTML = "";
  box.classList.toggle("row", !!h && h.ph === "wait");
  if (h){ ttl.textContent = h.how === "tow" ? "Tow truck" : h.part ? h.name : h.how === "own" ? ROADSIDE.say2(h.c.own.name) : ROADSIDE.say2(h.c.call.name).replace(/^Call (for )?(the |a )?/, "").replace(/^./, function(q){ return q.toUpperCase(); }); if (h.ph !== "wait") sub.textContent = LINE[h.ph]; bar.style.display = h.ph === "wait" ? "none" : "block"; opts.style.display = h.ph === "wait" ? "flex" : "none"; if (h.ph === "wait") btn({ id:"cancel", name:"Cancel", does:h.paid ? "You get your " + fmtMoney(h.paid) + " back" : "Do it another way" }, false, function(){ ROADSIDE.cancel(); key = ""; tick(); }); return; }
  var c = ROADSIDE.cause(), o = ROADSIDE.options(); ttl.textContent = ROADSIDE.say2(c.title); sub.textContent = ROADSIDE.say2(c.text); bar.style.display = "none"; opts.style.display = "flex";
  o.forEach(function(q, i){ btn({ id:q.id, name:q.name, does:q.was && !q.cost ? (q.id === "tow" && S.insurance ? "Your insurance pays" : "Free, you're short on cash") : q.does, price:q.cost ? fmtMoney(q.cost) : "Free" }, i === 0, function(){ if (ROADSIDE.start(q.id)){ key = ""; tick(); } }); });
  btn({ id:"later", name:"Not now", does:"Stay here" }, false, close).classList.add("thin");
}
setInterval(tick, 120);
window.HELPUI = { open:open, close:close, isOpen:function(){ return shown; }, tick:tick };
})();
