
window.GASUI = (function(){
"use strict";
var $ = function(id){ return document.getElementById(id); }, U = window.__ui;
var mk = function(tag, cls, text){ var e = document.createElement(tag); if (cls) e.className = cls; if (text !== undefined) e.textContent = text; return e; };
var snd = function(n, o){ return window.sfx ? sfx(n, o) : false; }, isOpen = function(){ return $("uiGas").classList.contains("open"); };
var T = null, page = "pump", tm = 0, raf = 0, last = 0;
/* the visit: how the car, the worker, the nozzle and the wash are doing */
function fresh(){ return { x:-1.15, wheel:0, in:true, nozzle:0, want:0, flow:0, auto:false, held:false, sum:0, units:0, owed:0, full:false, wash:0, toss:[], man:{ x:.02, to:.02, dir:1 }, go:0, bob:0, tick:0, note:"", buy:[], bought:[] }; }
var ev = function(){ return !!eng().electric; }, room = function(){ return Math.max(0, 100 - S.fuel); }, toFill = function(){ return room() / 100 * GAS.units() * GAS.price(); };
var cents = function(v){ return "$" + v.toFixed(2); };

/* ---------- fuel goes in while the trigger is held, or until it clicks off by itself ---------- */
function flowTick(dt){
  var want = (T.held || T.auto) && !T.full && !T.in && !T.go && !T.wash; T.want = want || (T.nozzle > 0 && T.held) ? 1 : T.auto ? 1 : T.idle > 0 ? 1 : 0;
  if (want) T.idle = 1.6; else T.idle = Math.max(0, (T.idle || 0) - dt);
  /* in the filler from .8 to 1; below that the nozzle is in the worker's hand, on the way between pump and car */
  if (T.man.at) T.nozzle = clamp(T.nozzle + (T.want ? 1 : -1) * dt * 1.5, .8, 1);
  if ((T.nozzle > .92) !== !!T.inCar){ T.inCar = T.nozzle > .92; if (T.inCar) GAS_AUDIO.play(ev() ? "g_plug" : "g_in", { gain:.6 }); else { GAS_AUDIO.play("g_cap", { gain:.4, delay:.15 }); if (SC) SC.out(); } }
  var on = want && T.nozzle >= 1; T.flow += ((on ? 1 : 0) - T.flow) * Math.min(1, dt * 7);
  if (!on) return;
  var pct = Math.min(room(), dt * (ev() ? 11 : 13) * (.3 + .7 * T.flow)), u = pct / 100 * GAS.units(), cost = u * GAS.price();
  if (T.owed + cost >= 1 && S.money < Math.floor(T.owed + cost)) return stopFlow("That's all your cash.");
  S.fuel = Math.min(100, S.fuel + pct); T.units += u; T.sum += cost; T.owed += cost; var d = Math.floor(T.owed); if (d){ S.money -= d; T.owed -= d; $("gsCash").textContent = fmtMoney(S.money); }
  if (S.fuel >= 99.95){ S.fuel = 100; S.methTank = 100; stopFlow(ev() ? "Fully charged." : "Click. The tank is full."); T.full = true; if (ev()) snd("ok"); else if (SC) SC.click(); }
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
      b.addEventListener("click", function(){ if (!spendMoney(it.price, it.name)) return; it.buy(); if (it.id === "drink" && SC) SC.sip(); T.buy.push({ id:it.id, t:0 }); T.bought.push(it.id); var y = L.scrollTop; render(); $("gsList").scrollTop = y; if (window.__saveGame) __saveGame(); }); L.appendChild(b); }); B.appendChild(L); return; }
  $("gsTitle").textContent = ev() ? "Fast charger" : "Gas station";
  var P = mk("div"); P.id = "gsPump"; [["gsSum", "This sale $"], ["gsUnits", ev() ? "kWh" : "Gallons"]].forEach(function(q){ var d = mk("div"), c = mk("canvas"); c.id = q[0]; d.appendChild(mk("small", "", q[1])); d.appendChild(c); P.appendChild(d); }); B.appendChild(P);
  var K = mk("div"); K.id = "gsTank"; K.appendChild(mk("i")); K.appendChild(mk("em")); B.appendChild(K);
  var F = mk("button", "big hot"); F.id = "gsHold"; F.appendChild(mk("b", "", ev() ? "Hold to charge" : "Hold to pump")); F.appendChild(mk("small", "", T.note || GAS.price().toFixed(ev() ? 2 : 3).replace(/^/, "$") + (ev() ? " per kWh" : " per gallon"))); F.disabled = T.full || S.fuel > 99.5;
  var down = function(e){ if (F.disabled || T.go) return; e.preventDefault(); try{ initAudio(); F.setPointerCapture(e.pointerId); }catch(x){} T.auto = false; T.held = true; T.note = ""; }, up = function(){ if (T.held) stopFlow(""); };
  F.addEventListener("pointerdown", down); F.addEventListener("pointerup", up); F.addEventListener("pointercancel", up); F.addEventListener("lostpointercapture", up); F.addEventListener("contextmenu", function(e){ e.preventDefault(); }); B.appendChild(F);
  var A = mk("div", "gs-two"), f = mk("button"), w = mk("button"), s = mk("button"), oi = mk("button"); f.id = "gsFill"; f.textContent = T.auto ? "Stop" : "Fill it up"; f.appendChild(mk("small", "", T.auto ? "Filling by itself" : room() < .5 ? "Tank is full" : "About " + fmtMoney(Math.max(1, Math.round(toFill()))))); f.disabled = F.disabled;
  f.addEventListener("click", function(){ if (T.auto) return stopFlow(""); T.auto = true; T.note = ""; render(); }); A.appendChild(f);
  s.id = "gsShop"; s.textContent = "Shop"; s.appendChild(mk("small", "", "Gas can, spare, oil")); s.addEventListener("click", function(){ if (T.held || T.auto) stopFlow(""); page = "shop"; render(); }); A.appendChild(s);
  var dirty = (S.dirtLevel || 0) > .05; w.id = "gsWash"; w.textContent = "Car wash"; w.appendChild(mk("small", "", T.wash ? "Washing" : dirty ? fmtMoney(60) : "Car is clean")); w.disabled = !dirty || !!T.wash; w.addEventListener("click", function(){ if (T.wash || T.go) return; if (T.held || T.auto) stopFlow(""); if (!spendMoney(60, "the car wash")) return; T.idle = 0; T.wash = .001; render(); }); A.appendChild(w);
  var low = !ev() && S.oilLevel < .85; oi.id = "gsOil"; oi.textContent = "Top up oil"; oi.appendChild(mk("small", "", ev() ? "No oil in this car" : low ? fmtMoney(40) + ", now " + Math.round(S.oilLevel * 100) + "%" : "Oil is good")); oi.disabled = !low; oi.addEventListener("click", function(){ if (!spendMoney(40, "motor oil")) return; var had = S.oilLevel; S.oilLevel = 1; if (window.REAL && REAL.topUp) REAL.topUp(had); T.pour = 2.2; snd("fluid"); if (window.__saveGame) __saveGame(); render(); }); A.appendChild(oi);
  B.appendChild(A); live();
}
function live(){ if (page !== "pump" || !$("gsSum")) return; lcd($("gsSum"), T.sum.toFixed(2), "#ffb52e"); lcd($("gsUnits"), T.units.toFixed(ev() ? 1 : 2), "#ffb52e"); var i = $("gsTank").firstChild; i.style.width = S.fuel + "%"; i.style.background = S.fuel < 15 ? "var(--danger)" : S.fuel < 35 ? "var(--accent)" : "var(--go)"; $("gsTank").lastChild.textContent = Math.round(S.fuel) + "%"; }

/* ---------- the picture is in 96j3; here only the light it needs to know and how the car moves ---------- */
var CONDS = ["day", "sunset", "night", "rain", "storm", "fog", "snow"], SC = null;
var cond = function(){ var c = S.cond; if (c === "cycle"){ var p = ((S.time || 0) % 240) / 240; c = p < .38 ? "day" : p < .52 ? "sunset" : p < .86 ? "night" : "sunset"; } return CONDS.indexOf(c) < 0 ? "day" : c; }, darkOf = function(){ return { night:1, storm:.6, sunset:.4, rain:.35, fog:.2 }[cond()] || 0; };
function scene(){ return SC || (window.GAS_SCENE && window.GAS_PICS ? SC = GAS_SCENE({ W:440, T:function(){ return T; }, page:function(){ return page; }, ev:ev, icons:icons, cond:cond, dark:darkOf, shade:pxShade, snd:snd }) : null); }
function drive(dt){
  T.v = 0; if (T.in){ var v = Math.max(.05, Math.min(1.0, Math.sqrt(Math.max(0, -T.x) * 1.3))); T.x = Math.min(0, T.x + v * dt); T.v = v; if (T.x > -.004){ T.x = 0; T.in = false; } }
  /* he puts the hose away before you roll, but never keeps you longer than 4 seconds */
  if (T.go && T.go < .3 && SC && (SC.busy || SC.place !== "lot") && (T.stay = (T.stay || 0) + dt) < 4) T.go = .1;
  else if (T.go){ T.go += dt; if (T.go > .35){ if (!T.off){ T.off = true; snd("whoosh", { gain:.4 }); } T.v = Math.min(1.5, (T.go - .35) * 1.3); T.x += T.v * dt; } if (T.x > 1.05) return finish(); }
  if (T.wash && SC && T.wash > SC.long){ T.wash = 0; S.dirtLevel = 0; snd("ok"); if (window.__saveGame) __saveGame(); render(); }
  T.wheel += T.v * dt * 18; flowTick(dt);
}
function loop(now){ raf = isOpen() ? requestAnimationFrame(loop) : 0; if (!raf) return; now = (now || performance.now()) / 1000; frame(Math.min(.06, Math.max(0, now - last))); last = now; }
function frame(dt){ tm += dt; drive(dt); if (!isOpen()) return; if (scene()) SC.frame($("gsCanvas"), dt, tm); live(); }
$("gsCanvas").addEventListener("click", function(){ if (SC && T) SC.tap(); });
/* the pictures are unpacked on the way there, one light at a time, so nothing waits when you roll in */
setInterval(function(){ if (!isOpen() && GAS.on() && GAS.gap() < 320 && GAS.gap() > -20 && scene()) SC.load(false); }, 900);

/* ---------- arrive and leave ---------- */
function open(){ if (isOpen()) return; if (typeof closeDrawer === "function") closeDrawer(); T = fresh(); page = "pump"; if (scene()){ SC.start(); SC.load(true); Object.keys(TRUNK).concat("jump", "ext", "drink").forEach(function(k){ icons[k] = icons[k] || icon(k); }); } U.open("uiGas"); render(); if (!raf){ last = performance.now() / 1000; loop(); } }
function finish(){ T.go = 0; if (SC) SC.stop(); U.close("uiGas"); if (window.__saveGame) __saveGame(); GAS.leave(); }
$("gsGo").addEventListener("click", function(){ if (page === "shop"){ page = "pump"; render(); return; } if (T.go) return; if (T.held || T.auto) stopFlow(""); if (T.wash){ T.wash = 0; S.dirtLevel = 0; } T.idle = 0; T.in = false; T.go = .001; });
return { open:open, close:function(){ if (isOpen()){ U.close("uiGas"); } }, isOpen:isOpen, frame:frame, state:function(){ return T; }, render:render, scene:scene };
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
