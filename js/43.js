
/* =====================================================================
   S.engYard = { sale:[engine], mine:[engine], next: when the next truck
   comes, put: a used engine waiting to go in over the same kind }.
   An engine: { n, id, km, story, c: its condition, price, known:{part:1},
   did:{test:1}, hid: worse than the seller said }.
   c has the fields of CARS.ENGINE_OWN (50a), so an engine keeps its exact
   wear from the yard into the car. inside(e, fn) runs fn as if e were the
   engine in the car: that is how the part list, prices, repairs and
   pictures of the workshop work here too.
   S.engUsed[id] = { c, car }: an engine you own only because you bought it
   used. There is one of it, so its wear follows it from car to car.
   ===================================================================== */
window.USED_ENGINES = (function(){
"use strict";
var $ = function(id){ return document.getElementById(id); }, U = window.__ui, W = WORKSHOP, T = window.__tune, snd = W.snd;
var mk = function(tag, cls, text){ var e = document.createElement(tag); if (cls) e.className = cls; if (text !== undefined) e.textContent = text; return e; };
var OWN = CARS.ENGINE_OWN, SPOTS = 6, ROOM = 4, TRUCK = 8 * 60000, SELF = .6;
var hush = function(){ if (TEST && typeof TEST.stop === "function") TEST.stop(); TEST = null; S.hearRevAt = 0; };      /* end a test, and its sound */
var isOpen = function(){ return $("uiYard").classList.contains("open"); }, rnd = function(a, b){ return a + Math.random() * (b - a); }, any = function(l){ return l[Math.floor(Math.random() * l.length)]; };
var engOf = function(id){ return ENGINES.find(function(e){ return e.id === id; }); }, newPrice = function(id){ return (ENGINE_SHOP[id] || { price:900 }).price; };
/* parts for a small engine cost less than parts for a big one */
var size = function(id){ return clamp(newPrice(id) / 3500, .2, 1); }, ten = function(n){ return Math.max(10, Math.round(n / 10) * 10); };

/* ---------- one engine, worked on as if it were in the car ---------- */
var BORROW = ["engIdx","engFit","engineOn","rpm","temp","oilTemp","cranking","valveFloat"];
function inside(e, fn){
  var c = CARS.now(), keys = OWN.concat("opened"), old = {}, was = {};
  keys.forEach(function(k){ old[k] = c[k]; }); BORROW.forEach(function(k){ was[k] = S[k]; });
  OWN.forEach(function(k){ c[k] = e.c[k] === undefined ? CARS.NEW[k] : e.c[k]; }); c.opened = !!e.c.opened;
  Object.assign(S, { engIdx:ENGINES.findIndex(function(q){ return q.id === e.id; }), engFit:null, engineOn:false, rpm:0, temp:80, oilTemp:80, cranking:0, valveFloat:0 });
  try{ return fn(); }
  finally{ keys.forEach(function(k){ e.c[k] = c[k]; if (old[k] === undefined) delete c[k]; else c[k] = old[k]; }); BORROW.forEach(function(k){ S[k] = was[k]; }); }
}
/* the workshop's own list of engine jobs, read for this engine */
function parts(e){ return inside(e, function(){ return W.list.filter(function(j){ return j.stand && (!j.on || j.on()) && (j.id !== "engine" || S.engBlown); }).map(function(j){
  var b = j.bad(); return { id:j.id, name:j.id === "pistons" && eng().rotors ? "Rotor seals" : j.id === "turbo" && eng().id === "scv8" ? "Supercharger" : j.name, bad:b, due:b > .02, say:b > .02 ? j.say() : "In good shape", does:j.does, cost:b > .02 ? ten(j.cost() * size(e.id)) : 0 }; }); }); }
function bill(e){ var l = parts(e), whole = l.find(function(p){ return p.id === "engine"; }); return l.reduce(function(a, p){ return a + (!p.due || whole && /^(pistons|gasket|valves|bearings|turbo)$/.test(p.id) ? 0 : p.cost); }, 0); }
function driven(e){ return S.units === "kmh" ? e.km + ",000 km" : Math.round(e.km / 1.609) + ",000 miles"; }
function sound(e){ return newPrice(e.id) * (.80 - .25 * clamp(e.km / 400, 0, 1)); }      /* what it is worth with nothing wrong */
function asks(e){ return ten(Math.max(newPrice(e.id) * .07, sound(e) - bill(e) * 1.15) * rnd(.98, 1.1)); }
function worth(e){ return ten(Math.max(newPrice(e.id) * .03, sound(e) * .93 - bill(e) * 1.12)); }
/* build year, from the years in ENGINE_INFO when the game has it */
function built(e){ var q = window.ENGINE_INFO && ENGINE_INFO.of && ENGINE_INFO.of(e.id); if (!q || !q.from) return 0; var to = q.to || 2026; return Math.round(q.from + (to - q.from) * pxHash(e.n * 7.3)); }
function grade(e){ return e.c.engBlown ? "Blown" : e.c.pistonBroken ? "Broken" : e.said || "Used"; }

/* ---------- what comes in on the truck. hurt: the parts that story wears out ---------- */
var STORIES = [
  { t:"Pulled from a car that got hit from behind.", say:"Runs well", km:[25, 120], hurt:[], w:3 },
  { t:"The owner swapped it for something bigger.", say:"Runs well", km:[60, 170], hurt:[], w:3 },
  { t:"Taxi engine. Serviced on time, but it has worked hard.", say:"High mileage", km:[260, 420], hurt:["wPiston","wBearing"], by:[14, 28], w:2 },
  { t:"Came out of a track car. It has seen the red line a lot.", say:"Runs rough", km:[30, 90], hurt:["wValve","wBearing"], by:[16, 34], w:2 },
  { t:"Stood in a barn for nine years.", say:"Stood for years", km:[50, 150], hurt:["wGasket"], by:[14, 30], also:{ plugFoul:.75, oilLevel:.45 }, belt:.6, w:2 },
  { t:"Overheated on the highway, and they kept driving.", say:"Runs hot", km:[80, 220], hurt:["wGasket","wPiston"], by:[22, 40], also:{ coolantLow:true, oilLevel:.6 }, w:2 },
  { t:"The turbo let go and it drank its own oil.", say:"Smokes", km:[90, 200], hurt:["wTurbo","wPiston"], by:[24, 40], also:{ oilLevel:.3, plugFoul:.5 }, turbo:true, w:2 },
  { t:"A piston broke at full throttle.", say:"Broken", km:[60, 200], hurt:["wPiston","wValve"], by:[30, 44], also:{ pistonBroken:true, oilLevel:.5 }, w:2 },
  { t:"It ran out of oil and seized solid.", say:"Blown", km:[90, 260], hurt:[], blown:true, also:{ oilLevel:.1 }, w:2 },
  { t:"Threw a rod right through the block.", say:"Blown", km:[40, 200], hurt:[], blown:true, also:{ oilLevel:.15, coolantLow:true }, w:2 } ];
var SHRUG = ["Ran fine when we pulled it. That's all I know.", "No papers with this one. It's priced to go.", "Should be good. We didn't have time to test it."];
function make(taken){
  var l = ENGINES.filter(function(e){ return !e.electric && taken.indexOf(e.id) < 0; }), fresh = l.filter(function(e){ return !engineOk(e.id); }), E = any(fresh.length && Math.random() < .7 ? fresh : l);
  var st = STORIES.filter(function(s){ return !s.turbo || E.turbo; }), roll = rnd(0, st.reduce(function(a, s){ return a + s.w; }, 0)), s = st.find(function(q){ return (roll -= q.w) <= 0; }) || st[0];
  var c = {}, Y = S.engYard, put = function(k, v){ if (k === "wValve" && E.rotors || k === "wTurbo" && !E.turbo) k = "wPiston"; c[k] = Math.min(60, (c[k] || 0) + v); }; OWN.forEach(function(k){ c[k] = CARS.NEW[k]; });
  var e = { n:Y.n = (Y.n || 0) + 1, id:E.id, km:Math.round(rnd(s.km[0], s.km[1])), story:s.t, said:s.say, c:c, known:{ belt:1, cooling:1 }, did:{} };
  Object.assign(c, s.also); if (s.belt && Math.random() < s.belt) c.beltBroken = true;
  if (s.blown){ c.engBlown = true; c.wPiston = c.wBearing = 50; e.known.pistons = e.known.bearings = e.known.engine = 1; }
  else { ["wPiston","wGasket","wValve","wBearing","wTurbo"].forEach(function(k){ put(k, rnd(0, .8) * e.km / 100); }); s.hurt.forEach(function(k){ put(k, rnd(s.by[0], s.by[1])); }); if (c.pistonBroken) e.known.pistons = 1; }
  var add = function(){ var t = c.wPiston + c.wGasket + c.wValve + c.wBearing + c.wTurbo; if (!c.engBlown && t > 88) ["wPiston","wGasket","wValve","wBearing","wTurbo"].forEach(function(k){ c[k] *= 88 / t; }); c.engDmg = Math.min(c.engBlown ? 100 : 88, t); }; add();
  e.price = asks(e);
  /* now and then the seller leaves something out. The price is for what he says, and a shrug is the only hint */
  if (!s.blown && !s.hurt.length && Math.random() < .4){ e.story = any(SHRUG); if (Math.random() < .6){ e.hid = true; put(any(["wPiston","wGasket","wBearing","wValve"]), rnd(24, 42)); if (Math.random() < .5) c.oilLevel = .3; add(); } }
  return e;
}
function yard(){
  var Y = S.engYard; if (!Y || typeof Y !== "object" || !Array.isArray(Y.sale) || !Array.isArray(Y.mine)) Y = S.engYard = { sale:[], mine:[], next:0, n:0 };
  var ok = function(e){ return e && engOf(e.id) && e.c && typeof e.c === "object"; }; Y.sale = Y.sale.filter(ok); Y.mine = Y.mine.filter(ok); if (!S.engUsed || typeof S.engUsed !== "object") S.engUsed = {};
  return Y;
}
/* every few minutes a truck fills one empty place, or takes away the engine that stood longest */
function truck(){
  var Y = yard(), now = Date.now(), add = function(){ Y.sale.push(make(Y.sale.map(function(e){ return e.id; }))); }, came = 0; if (!Y.n){ while (Y.sale.length < SPOTS) add(); Y.next = now + TRUCK; return 1; }
  if (Y.next > now + TRUCK) Y.next = now + TRUCK;
  for (var i = Math.min(SPOTS, Math.floor((now - Y.next) / TRUCK) + 1); i > 0; i--){ if (Y.sale.length >= SPOTS){ var out = Y.sale.findIndex(function(e){ return e !== on; }); Y.sale.splice(out, 1); } add(); came++; }
  if (now >= Y.next) Y.next = now + TRUCK - (now - Y.next) % TRUCK; return came;
}

/* ---------- used engines in the car: their wear goes with them ---------- */
var licensed = function(id){ var q = ENGINE_SHOP[id]; return !!(q && S.license && S.license[q.lic]); };
var usedOne = function(id){ var r = S.engUsed && S.engUsed[id]; return r && factoryEngine(S.bodyIdx) !== id && !licensed(id) ? r : null; };
var copy = function(c){ var o = {}; OWN.forEach(function(k){ o[k] = c && c[k] !== undefined ? c[k] : CARS.NEW[k]; }); return o; };
function wearOf(id, r){ var car = r.car !== null && r.car !== undefined && S.carCond && S.carCond[r.car]; return copy(car && car.eng === id ? car : r.c); }
var fitted = CARS.fitted, shelf = CARS.shelf, renew = CARS.renew;
CARS.fitted = function(id, box){
  var c = CARS.now(), cur = c.eng; if (cur !== undefined && cur !== id){ var a = usedOne(cur), b = usedOne(id); if (a){ a.c = copy(c); a.car = null; } if (b){ if (!c.shelf || typeof c.shelf !== "object") c.shelf = {}; c.shelf["eng:" + id] = wearOf(id, b); b.car = S.bodyIdx; } }
  return fitted(id, box);
};
CARS.shelf = function(k, id){ var r = k === "eng" && usedOne(id); return r ? wearOf(id, r) : shelf(k, id); };
CARS.renew = function(k, id){
  renew(k, id); if (k !== "eng") return; var p = S.engYard && S.engYard.put; if (!p || p.id !== id || p.car !== S.bodyIdx){ if (S.engUsed) delete S.engUsed[id]; return; }
  delete S.engYard.put; var c = CARS.now(); if (c.eng === id){ Object.assign(c, copy(p.c)); c.opened = false; }      /* the same kind of engine, but a used one */
};
var worn = function(id){ if (id === eng().id) return S.engBlown || S.engDmg > 30 || S.pistonBroken; var s = CARS.shelf("eng", id); return !!s && (s.engBlown || s.engDmg > 30 || s.pistonBroken); };
/* why it can't go in the car, or "" */
function noFit(e){
  if (!bodyOwned(S.bodyIdx)) return "This is a test drive, so nothing can be fitted.";
  if (T.waiting().new_engine === e.id || engineOk(e.id) && !worn(e.id)) return "You already have a good one of these, so this one is for selling."; return ""; }
function toCar(e, self){
  var no = noFit(e); if (no) return tell(no); var labour = W.labour("engine"); if (!self && S.money < labour){ snd("no"); return tell("You need " + fmtMoney(labour - S.money) + " more."); }
  var Y = yard(), w = T.waiting(); Y.mine.splice(Y.mine.indexOf(e), 1); w.engine = e.id;
  if (engineOk(e.id)){ w.new_engine = e.id; Y.put = { id:e.id, car:S.bodyIdx, c:copy(e.c) }; } else { S.ownedEngines[e.id] = true; S.engUsed[e.id] = { c:copy(e.c), car:null }; buildEnginePicker(); renderShop(); }
  save(); shut(); if (self) W.open("fit", "engine", e.id); else W.fitNow("engine", e.id);
}

/* ---------- buying and selling ---------- */
var tab = "sale", on = null, sel = null, note = "", TEST = null, RUN = null, MOVE = null, sparks = [], back = false;
var save = function(){ if (window.__saveGame) __saveGame(); }, mine = function(){ return !!on && yard().mine.indexOf(on) >= 0; };
function tell(t){ note = t; render(); $("yBody").scrollTop = 0; }
function buy(e){
  var Y = yard(); if (MOVE || TEST || Y.sale.indexOf(e) < 0) return false; if (Y.mine.length >= ROOM){ snd("no"); tell("Your corner holds " + ROOM + " engines. Fit one or sell one first."); return false; }
  if (S.money < e.price){ snd("no"); tell("You need " + fmtMoney(e.price - S.money) + " more."); return false; } if (!spendMoney(e.price, "the engine")) return false;
  Y.sale.splice(Y.sale.indexOf(e), 1); Y.mine.push(e); parts(e).forEach(function(p){ e.known[p.id] = 1; }); e.paid = e.price; snd("buy"); snd("jack"); MOVE = { t:0 }; tab = "mine"; sel = null;
  var bad = parts(e).filter(function(p){ return p.due && p.id !== "engine"; }).sort(function(a, b){ return b.bad - a.bad; }); note = e.hid && bad.length ? "On your stand. The seller left something out: " + bad[0].name.toLowerCase() + ", " + bad[0].say.split(".")[0].toLowerCase() + "." : "Yours. It's on your stand, opened up, so you see every part."; save(); render(); return true;
}
function sell(e){ var Y = yard(), i = Y.mine.indexOf(e); if (i < 0 || MOVE) return; var v = worth(e); Y.mine.splice(i, 1); S.money += v; refreshMoneyUI(); snd("cash"); on = sel = null; save(); tell("Sold for " + fmtMoney(v) + "."); }

/* ---------- tests before you buy ---------- */
var TESTS = { start:{ name:"Start it", cost:0, secs:7, sees:["plugs"] }, comp:{ name:"Compression", cost:40, secs:4.4, sees:["pistons","valves","gasket"] }, oil:{ name:"Oil check", cost:25, secs:3.6, sees:["bearings","turbo","oil"] } };
var hurtOf = function(e){ return clamp((e.c.engDmg - 12) / 70, 0, 1); };
function test(e, k){
  if (TEST || MOVE || RUN) return; var q = TESTS[k]; if (q.cost && !e.did[k] && !mine()){ if (S.money < q.cost){ snd("no"); return tell("You need " + fmtMoney(q.cost - S.money) + " more."); } spendMoney(q.cost, "the test"); snd("coin"); }
  try{ initAudio(); }catch(x){} var h = hurtOf(e), crank = e.c.engBlown ? .9 : 1 + h * 1.5 + (e.c.pistonBroken ? .5 : 0) + e.c.plugFoul * .6; TEST = { e:e, k:k, t:0, secs:q.secs, crank:crank, next:0, cyl:-1 }; if (k === "start") cranking(e, crank); else snd(k === "oil" ? "fluid" : "ratchet"); render();
}
function cranking(e, secs){
  if (window.crankSound){ var st = inside(e, function(){ return ENGINE_PARTS.state(); }); st.blown = !!e.c.engBlown; TEST.stop = crankSound({ id:e.id, cond:st, cold:true, secs:secs }); return; }
  if (e.c.engBlown){ audioClunk(1); snd("metal_drop", { delay:.25, gain:.7 }); return; } var n = typeof SAMPLE_STARTERS === "object" && SAMPLE_STARTERS[e.id]; if (!n) return; if (!playSampleOneShot(n, .62, 1 - hurtOf(e) * .16)) loadSample(n);
}
function low(e){                                             /* pressure of every cylinder, in bar */
  var E = engOf(e.id), n = E.rotors || E.cyl || 4, b = {}, l = [], i; parts(e).forEach(function(p){ b[p.id] = p.bad; });
  for (i = 0; i < n; i++){ var v = (E.diesel ? 26 : 12.4) * (1 - .06 * pxHash(e.n * 3 + i)); if (i === 1 % n) v *= 1 - .82 * (b.pistons || 0); else v *= 1 - .25 * (b.pistons || 0); if (i === Math.min(n - 1, 2)) v *= 1 - .8 * (b.valves || 0); if (n > 3 && (i === n - 1 || i === n - 2)) v *= 1 - .6 * (b.gasket || 0); if (e.c.engBlown) v *= .12; l.push(v); }
  return l; }
function verdict(e, k){
  var b = {}, name = {}; parts(e).forEach(function(p){ b[p.id] = p.bad; name[p.id] = p.name; });
  if (k === "start"){ if (e.c.engBlown) return "It won't turn. Something is jammed inside."; var s = smokeOf(e); return s ? s.say : hurtOf(e) > .12 ? "It starts, but the idle is rough." : "Starts right up and idles clean."; }
  var bad = TESTS[k].sees.filter(function(id){ return b[id] > .12; }).sort(function(p, q){ return b[q] - b[p]; }), words = { pistons:"pressure leaks past the " + (name.pistons || "").toLowerCase(), valves:"a valve doesn't close", gasket:"two neighbours are low, so it's the head gasket", bearings:"metal flakes from the crank bearings", turbo:"the turbo is shedding metal", oil:"far too little oil" };
  return bad.length ? (k === "comp" ? "Low: " : "Found: ") + bad.map(function(id){ return words[id]; }).join(", and ") + "." : k === "comp" ? "Every cylinder holds pressure." : "The oil is clean. No metal in it."; }
function smokeOf(e){ var b = {}; parts(e).forEach(function(p){ b[p.id] = p.bad; });
  return b.pistons > .3 ? { c:"130,160,225", say:"It runs, with blue smoke. It burns oil." } : b.gasket > .4 || b.cooling ? { c:"235,240,245", say:"It runs, with white smoke. Coolant gets in." } : b.plugs > .5 ? { c:"44,46,52", say:"It runs, with black smoke. The plugs are fouled." } : null; }
function tested(){ var e = TEST.e, k = TEST.k; e.did[k] = verdict(e, k); if (k !== "start" || !e.c.engBlown) TESTS[k].sees.forEach(function(id){ e.known[id] = 1; }); TEST = null; S.hearRevAt = 0; snd("ok"); save(); render(); }
function stepTest(dt){
  if (!TEST) return; var q = TEST, e = q.e, h = hurtOf(e); q.t += dt;
  if (q.k === "start"){ if (e.c.engBlown){ if (q.t > 2.2) return tested(); return; } if (q.t > q.crank && !q.runs){ q.runs = true; ENGINE_LIST.hear(e.id); q.next = q.t + .5; } if (q.runs && (h > .12 || e.c.pistonBroken) && q.t > q.next){ if (window.engineCough) engineCough(clamp(.25 + h, 0, 1)); q.jolt = 1; q.next = q.t + rnd(.25, 1.5 - h); } q.jolt = Math.max(0, (q.jolt || 0) - dt * 5); if (q.t > q.crank + 4.6) tested(); return; }
  if (q.k === "comp"){ var n = Math.floor(q.t / (q.secs - .7) * low(e).length); if (n !== q.cyl && n < low(e).length){ q.cyl = n; snd("ratchet", { rate:1.2, gain:.7 }); } } if (q.t > q.secs) tested();
}

/* ---------- repairs on your stand: the workshop's jobs, on this engine ---------- */
function fix(e, id, self){
  if (RUN || TEST || MOVE) return; var p = parts(e).find(function(q){ return q.id === id; }); if (!p || !p.due) return; var c = ten(p.cost * (self ? SELF : 1)); if (S.money < c){ snd("no"); return tell("You need " + fmtMoney(c - S.money) + " more."); } if (!spendMoney(c, "the parts")) return; snd("buy");
  var a = WORK_ART.jobs[id]; RUN = { e:e, id:id, name:p.name, a:a, self:self, paid:c, step:0, tap:0, f:-1, wait:.3, end:0, w:inside(e, function(){ return { oil:1 - S.oilLevel, plugs:S.plugFoul, engine:1, clutch:0, gearbox:0, volts:12.6, tires:0, pads:0, discs:0, align:0 }; }) }; if (a.start) inside(e, function(){ a.start(); }); save(); render(); }
function mend(){ var r = RUN; inside(r.e, function(){ W.byId(r.id).fix(); }); }
function leave(){ if (!RUN) return; if (!RUN.end){ if (RUN.self){ S.money += RUN.paid; refreshMoneyUI(); } else mend(); } RUN = null; sel = null; save(); }
function hit(){ var s = RUN.a.steps[RUN.step]; RUN.f = 0; snd(s.sfx); }
function work(dt){
  if (!RUN) return; if (RUN.end){ RUN.end -= dt; if (RUN.end <= 0){ var r = RUN; RUN = null; sel = null; var l = parts(r.e).filter(function(p){ return p.due; }); note = r.name + " done. " + (l.length ? "Still to fix: " + l.map(function(p){ return p.name.toLowerCase(); }).join(", ") + "." : "Nothing left to fix. It's ready to go."); render(); } return; }
  var s = RUN.a.steps[RUN.step]; if (RUN.f < 0){ if (!RUN.self){ RUN.wait -= dt; if (RUN.wait <= 0) hit(); } return; }
  RUN.f += dt / s.dur * (RUN.speed || (RUN.self ? 1.25 : 1)); if (RUN.f < 1) return; RUN.f = -1; RUN.tap++; RUN.wait = .08; if (RUN.tap < s.n) return; RUN.tap = 0; RUN.step++; RUN.wait = .16;
  if (RUN.step >= RUN.a.steps.length){ mend(); RUN.end = 1.1; snd("win"); save(); } step();
}
function step(){ var s = RUN && RUN.a.steps[RUN.step]; $("yStep").classList.toggle("on", !!RUN); $("yTags").style.display = RUN || TEST ? "none" : ""; if (RUN) $("yStepT").textContent = s ? (RUN.self ? "Tap: " : "") + s.t : RUN.name + " fixed"; }

/* ---------- the panel ---------- */
var tone = function(b){ return b > .6 ? "#ff4b3e" : b > .25 ? "#ffd21f" : "#3fd17a"; };
function go(cls, name, small, cost, fn){ var b = mk("button", "y-go " + cls), l = mk("div", "", name); if (small) l.appendChild(mk("small", "", small)); b.appendChild(l); if (cost) b.appendChild(mk("b", "", fmtMoney(cost))); if (cost && S.money < cost && !/give/.test(cls)) b.classList.add("no"); b.addEventListener("click", fn); $("yFoot").appendChild(b); return b; }
function facts(B, l){ var g = mk("div", "y-facts"); l.forEach(function(q){ var d = mk("div", "", q[1]); d.insertBefore(mk("small", "", q[0]), d.firstChild); g.appendChild(d); }); B.appendChild(g); }
function pickOne(e){ on = e; sel = null; note = ""; snd("jack", { gain:.4 }); render(); }
function render(){
  if (!isOpen()) return; if ($("yInfo")) $("yInfo").remove(); var Y = yard(), B = $("yBody"), F = $("yFoot"), G = $("yTags"), H = $("yTabs"), y = G.scrollTop; B.innerHTML = F.innerHTML = G.innerHTML = H.innerHTML = ""; $("yCash").textContent = fmtMoney(S.money); step();
  if (on && Y.sale.indexOf(on) < 0 && Y.mine.indexOf(on) < 0) on = null; H.style.display = on ? "none" : ""; $("yTitle").style.display = on ? "" : "none"; $("yClose").textContent = RUN ? "Leave" : "Back"; $("yName").textContent = on ? mine() ? "Your stand" : "Test stand" : "Engine yard";
  if (note){ var q = mk("p", "y-say note", note); q.setAttribute("role", "status"); B.appendChild(q); note = ""; }
  if (RUN){ $("yTitle").textContent = RUN.name; B.appendChild(mk("p", "y-say", RUN.self ? "Tap the glowing spot on the picture." : "The mechanic is on it.")); B.appendChild(mk("p", "y-say dim", RUN.self ? "If you leave now, you get your money back and it stays broken." : "It is paid for, so you can leave and it still gets done.")); return; }
  if (!on) return list(B, Y); var e = on, E = engOf(e.id), own = mine(), l = parts(e); $("yTitle").textContent = E.name; if (window.ENGINE_INFO && !TEST){ var ib = mk("button", "", "Info"); ib.id = "yInfo"; ib.addEventListener("click", function(){ ENGINE_INFO.open(e.id); }); $("yHead").insertBefore(ib, $("yClose")); }
  if (!TEST) l.filter(function(p){ return p.id !== "engine" || own; }).sort(function(a, b){ return (e.known[b.id] ? b.bad : .01) - (e.known[a.id] ? a.bad : .01); }).forEach(function(p){ var k = e.known[p.id], b = mk("button", "y-tag", p.name); b.dataset.part = p.id; b.style.setProperty("--c", k ? tone(p.bad) : "#59626e"); b.style.setProperty("--w", k ? Math.max(5, (1 - p.bad) * 100) + "%" : "0%"); b.appendChild(mk("i")); if (k) b.appendChild(mk("u")); else { b.appendChild(document.createElement("br")); b.appendChild(mk("small", "", "Not tested")); } b.setAttribute("aria-pressed", String(p.id === sel)); b.addEventListener("click", function(){ sel = sel === p.id ? null : p.id; snd("jack", { gain:.4 }); render(); }); G.appendChild(b); }); G.scrollTop = y;
  if (TEST){ B.appendChild(mk("p", "y-say", { start:"He hooks up a battery and turns it over.", comp:"A gauge goes in every cylinder, one by one.", oil:"He lets a little oil into a jar and holds it to the light." }[TEST.k])); facts(B, [["Power", peakStats(E).pp + " hp"], [built(e) ? "Built " + built(e) + ", driven" : "Driven", driven(e)], ["New", fmtMoney(newPrice(e.id))]]); B.appendChild(mk("p", "y-say told", "\u201c" + e.story + "\u201d")); return; }
  var p = sel && l.find(function(q){ return q.id === sel; });
  if (p){ var k = e.known[p.id]; B.appendChild(mk("p", "y-say", p.name + ": " + (k ? p.say : "nobody has tested it") + ".")); if (p.does) B.appendChild(mk("p", "y-say dim", p.does)); if (ENGINE_ART.ids.indexOf(p.id) >= 0){ var pc = mk("canvas"); pc.id = "yPart"; pc.dataset.wear = k ? p.bad : 0; B.appendChild(pc); } }
  if (own) return ours(B, e, l, p);
  if (!p){ facts(B, [["Power", peakStats(E).pp + " hp"], [built(e) ? "Built " + built(e) + ", driven" : "Driven", driven(e)], ["New", fmtMoney(newPrice(e.id))]]); B.appendChild(mk("p", "y-say told", "\u201c" + e.story + "\u201d")); Object.keys(TESTS).forEach(function(k){ if (e.did[k]) B.appendChild(mk("p", "y-say", e.did[k])); });
    var kn = l.filter(function(q){ return q.due && e.known[q.id] && q.id !== "engine"; }), sum = e.c.engBlown ? bill(e) : kn.reduce(function(a, q){ return a + q.cost; }, 0), blind = l.some(function(q){ return !e.known[q.id] && q.id !== "engine" && q.id !== "plugs"; });
    B.appendChild(mk("p", "y-say dim", sum ? "Repairs we know about: " + fmtMoney(sum * SELF) + " if you do them, " + fmtMoney(sum) + " for the mechanic." + (blind ? " There may be more." : "") : blind ? "Nothing found yet, but not everything is tested." : "Nothing wrong found.")); }
  Object.keys(TESTS).forEach(function(k){ var q = TESTS[k], did = !!e.did[k], b = go("third" + (did ? " did" : ""), q.name, did ? "Again" : q.cost ? fmtMoney(q.cost) : "Free", 0, function(){ test(e, k); }); b.dataset.test = k; if (!did && S.money < q.cost) b.classList.add("no"); });
  go("hot", "Buy it", grade(e) + ", as it stands", e.price, function(){ buy(e); }).dataset.buy = 1;
}
function ours(B, e, l, p){
  var due = l.filter(function(q){ return q.due; }), no = noFit(e), v = worth(e), after = ten(sound(e) * .93); if (!p){ facts(B, [["You paid", fmtMoney(e.paid || 0)], ["Worth now", fmtMoney(v)], ["Worth fixed", fmtMoney(after)]]); B.appendChild(mk("p", "y-say", due.length ? e.c.engBlown ? "It won't run until it has new pistons and bearings, or a full rebuild. Tap a part." : "Tap a part to fix it." : "Everything inside is in good shape.")); if (no) B.appendChild(mk("p", "y-say dim", no)); else if (due.length) B.appendChild(mk("p", "y-say dim", "You can fit it as it is, but it will drive as badly as it looks.")); }
  if (p && p.due){ go("half hot", "Fix it yourself", "Parts only", ten(p.cost * SELF), function(){ fix(e, p.id, true); }).dataset.fix = "self"; go("half", "Mechanic", "Parts and labor", p.cost, function(){ fix(e, p.id, false); }).dataset.fix = "shop"; }
  else { var b = go("half" + (due.length ? "" : " hot"), "Fit it yourself", "In your " + BODIES[S.bodyIdx].name, 0, function(){ toCar(e, true); }); b.dataset.fit = "self"; if (no) b.classList.add("no"); b = go("half", "Mechanic fits it", "Labor", W.labour("engine"), function(){ toCar(e, false); }); b.dataset.fit = "shop"; if (no) b.classList.add("no"); }
  go("half give", "Sell it", "", v, function(){ sell(e); }).dataset.sell = 1; go("half", "Start it", "On the stand", 0, function(){ test(e, "start"); }).dataset.test = "start";
  if (e.did.start && !p) B.appendChild(mk("p", "y-say dim", "Last start: " + verdict(e, "start")));
}
function list(B, Y){
  [["sale", "For sale", Y.sale.length], ["mine", "Yours", Y.mine.length]].forEach(function(q){ var b = mk("button", "", q[1] + " " + q[2]); b.dataset.tab = q[0]; b.setAttribute("aria-pressed", String(tab === q[0])); b.addEventListener("click", function(){ tab = q[0]; snd("ok", { gain:.4 }); render(); }); $("yTabs").appendChild(b); });
  Y[tab].forEach(function(e){ var b = mk("button", "y-row"), i = mk("i"), bad = tab === "mine" ? parts(e).filter(function(p){ return p.due; }).length : 0; i.style.setProperty("--c", e.c.engBlown || e.c.pistonBroken ? "#ff4b3e" : /well/.test(e.said) ? "#3fd17a" : "#ffd21f"); b.dataset.yeng = e.n; b.appendChild(i); b.appendChild(mk("b", "", engOf(e.id).name)); b.appendChild(mk("span", "", tab === "mine" ? bad ? bad + (bad > 1 ? " things to fix" : " thing to fix") : "Ready to go in" : grade(e) + ", " + (built(e) ? built(e) + ", " : "") + driven(e))); b.appendChild(mk("em", "", tab === "mine" ? "" : fmtMoney(e.price))); b.addEventListener("click", function(){ pickOne(e); }); B.appendChild(b); });
  if (tab === "mine" && !Y.mine.length) B.appendChild(mk("p", "y-say dim", "You have no engines here. Buy one, fix it on this stand, then fit it in your car or sell it."));
  if (tab === "sale") B.appendChild(mk("p", "y-say dim", "The next truck comes in about " + Math.max(1, Math.ceil((Y.next - Date.now()) / 60000)) + " min."));
}

/* ---------- drawing ---------- */
var cv = $("yCanvas"), c = cv.getContext("2d"), K = engKit(c), w = 0, h = 0, hits = [], spot = null, scene = document.createElement("canvas"), sceneKey = "", minis = {}, turn = 0, big = document.createElement("canvas"), view = null, grime = {}, areas = {}, hookX = .5;
big.style.cssText = "position:absolute;left:-4000px;top:0;visibility:hidden"; $("yStage").appendChild(big);
var glow = function(g, x, y, r, col, a){ var q = g.createRadialGradient(x, y, 0, x, y, r); q.addColorStop(0, "rgba(" + col + "," + a + ")"); q.addColorStop(1, "rgba(" + col + ",0)"); g.fillStyle = q; g.fillRect(x - r, y - r, r * 2, r * 2); };
/* rust and oil on an engine: painted once per engine, laid over the moving picture */
function dirt(e, W0, H0){ var lv = Math.round(clamp(.25 + e.km / 500 + e.c.engDmg / 160, 0, 1) * 5) / 5, key = [e.n, lv, W0, H0].join(); if (grime[e.n] && grime[e.n].key === key) return grime[e.n]; var q = engCanvas(W0, H0), g = q.getContext("2d"), i;
  for (i = 0; i < 90 * lv; i++){ var x = pxHash(e.n + i * 3.7) * W0, y = pxHash(e.n * 2 + i * 5.3) * H0, r = (.015 + pxHash(i + e.n) * .06) * W0; glow(g, x, y, r, i % 3 ? "26,17,11" : i % 2 ? "150,78,32" : "112,52,20", .5 * lv); }
  for (i = 0; i < 26 * lv; i++){ x = pxHash(i * 9.1 + e.n) * W0; y = pxHash(i * 4.3 + e.n) * H0 * .8; g.fillStyle = "rgba(12,9,7,.42)"; g.fillRect(x, y, Math.max(1, W0 * .004), H0 * (.04 + pxHash(i) * .14)); } q.key = key; var ks = Object.keys(grime); if (ks.length > 10) grime = {}; grime[e.n] = q; return q; }
/* engines on the rack: a small picture each, one of them repainted per frame */
function mini(e, sw, sh, t, i){
  var d = Math.min(2, window.devicePixelRatio || 1), m = minis[e.n], W0 = Math.round(sw * d), H0 = Math.round(sh * d); if (m && m.width === W0 && m.height === H0 && (turn + i) % 6) return m; if (!m){ if (Object.keys(minis).length > 14) minis = {}; m = minis[e.n] = document.createElement("canvas"); } if (m.width !== W0 || m.height !== H0){ m.width = W0; m.height = H0; }
  var g = m.getContext("2d"), s = Math.min(W0 / 150, H0 / 122); g.setTransform(1, 0, 0, 1, 0, 0); g.globalCompositeOperation = "source-over"; g.clearRect(0, 0, W0, H0); g.setTransform(s, 0, 0, s, W0 / 2, H0 / 2 + 7 * s); PART_ART.item(m.K || (m.K = engKit(g)), "engine", e.id, t * .5); g.setTransform(1, 0, 0, 1, 0, 0); g.globalCompositeOperation = "source-atop"; g.drawImage(dirt(e, W0, H0), 0, 0); g.globalCompositeOperation = "source-over"; return m; }
/* the yard at night: painted once per size */
function paintScene(){
  var d = cv.width / w, key = [cv.width, cv.height].join(); if (key === sceneKey) return; sceneKey = key; scene.width = cv.width; scene.height = cv.height; var g = scene.getContext("2d"), q = engKit(g), x, y, i; g.setTransform(d, 0, 0, d, 0, 0); var fl = h * .84;
  g.fillStyle = q.lin(0, 0, 0, fl, ["#0c1424", "#1d2a40", "#4a3a3c", "#7a4b34"]); g.fillRect(0, 0, w, fl); for (i = 0; i < 40; i++){ g.fillStyle = "rgba(220,230,255," + pxHash(i) * .7 + ")"; g.fillRect(pxHash(i * 3) * w, pxHash(i * 7) * h * .3, 1.2, 1.2); }
  for (i = 0; i < 9; i++){ x = i * w / 8 - 20; y = 30 + pxHash(i * 5) * h * .12; g.fillStyle = "#101826"; g.fillRect(x, fl - y - h * .30, w / 8 + 2, y + h * .30); }
  /* wrecks piled up behind the rack */
  var B = BODIES, L = Math.min(w * .34, 210); g.imageSmoothingEnabled = false; for (var r = 2; r >= 0; r--) for (i = 0; i < 4; i++){ var b = B[(i * 7 + r * 5) % B.length], p = document.createElement("canvas"), X = (i - .15 + r % 2 * .4) * w * .3, Yy = fl - 4 - r * L * .25; p.width = Math.ceil(L * 1.3); p.height = Math.ceil(L * .6); var pg = p.getContext("2d"); try{ pxCar(pg, p.width / 2, p.height - 8, Math.round(L), b.style, ["#7a3b2c","#4a5a66","#6a6250","#3b4a3e"][(i + r) % 4], { wheelRot:i, time:0, bounce:0, seed:i, lights:false, dirt:1, damage:90, lenM:b.len }); }catch(err){} pg.globalCompositeOperation = "source-atop"; pg.fillStyle = "rgba(14,18,28," + (.45 + r * .12) + ")"; pg.fillRect(0, 0, p.width, p.height); g.save(); g.translate(X, Yy); g.rotate((pxHash(i * 3 + r) - .5) * .12); g.drawImage(p, 0, -p.height); g.restore(); }
  g.fillStyle = q.lin(0, fl, 0, h, ["#3a332e", "#1c191a", "#0c0c10"]); g.fillRect(0, fl, w, h - fl); for (i = 0; i < 70; i++){ g.fillStyle = i % 3 ? "rgba(0,0,0,.25)" : "rgba(255,210,160,.09)"; g.beginPath(); g.ellipse(pxHash(i * 2) * w, fl + pxHash(i * 9) * (h - fl), 3 + pxHash(i) * 22, 1 + pxHash(i * 4) * 2, 0, 0, 7); g.fill(); }
  /* a puddle holding the light of the sign */
  g.save(); g.beginPath(); g.ellipse(w * .7, h - (h - fl) * .4, w * .16, 7, 0, 0, 7); g.clip(); g.fillStyle = "#141c2c"; g.fillRect(0, fl, w, h); glow(g, w * .72, h - (h - fl) * .4, w * .12, "255,120,60", .5); g.restore();
}
function rack(l, t, dt){
  var cols = 3, rows = Math.max(1, Math.ceil(SPOTS / cols)), x0 = 12, x1 = w - 12, top = 62, fl = h * .93, rh = (fl - top) / rows, cw = (x1 - x0) / cols, i, r; hits = [];
  c.fillStyle = "rgba(8,11,17,.35)"; c.fillRect(x0, top, x1 - x0, fl - top);
  for (r = 0; r < rows; r++){ var y = top + (r + 1) * rh; glow(c, w * .5, y - rh * .55, w * .5, "255,196,120", .10); K.barH(x0 - 4, y - 9, x1 - x0 + 8, 9, "#c9622a", 1); for (i = 0; i < 16; i++){ c.fillStyle = "rgba(0,0,0,.35)"; c.fillRect(x0 + 8 + i * (x1 - x0) / 16, y - 6, 6, 3); } }
  for (i = 0; i <= cols; i++) K.barV(x0 - 4 + i * (x1 - x0) / cols, top - 6, 8, fl - top + 8, "#2f5f9a", 1);
  for (i = 0; i < SPOTS; i++){ var X = x0 + (i % cols + .5) * cw, Yb = top + (Math.floor(i / cols) + 1) * rh - 9, e = l[i], sw = Math.min(cw - 16, (rh - 20) * 1.35), sh = sw / 1.35;
    for (var b = -1; b < 2; b++) K.box(X + b * sw * .3 - 7, Yb - 8, 14, 8, 6, "#8a5a34"); K.barH(X - sw * .45, Yb - 11, sw * .9, 4, "#b07a48", .7); if (!e){ c.fillStyle = "rgba(255,255,255,.35)"; c.font = "700 14px 'Barlow Race',sans-serif"; c.textAlign = "center"; c.textBaseline = "middle"; c.fillText(tab === "sale" ? "Next truck" : i < ROOM ? "Free" : "", X, Yb - rh * .42); continue; }
    c.drawImage(mini(e, sw, sh, t, i), X - sw / 2, Yb - 10 - sh + sh * .05, sw, sh); hits.push({ x:X, y:Yb - rh / 2, w:cw, h:rh, e:e });
    if (e.c.engBlown || e.c.oilLevel < .5){ var q = (t * .5 + i * .37) % 1; c.fillStyle = "#0c0806"; c.beginPath(); c.ellipse(X + sw * .2, Yb - 11 + q * q * 22, 1.6, 2.6, 0, 0, 7); c.fill(); }
    /* the price tag swings on its wire */
    var s = tab === "sale" ? fmtMoney(e.price) : parts1(e) ? "Fix" : "Ready", a = Math.sin(t * 1.7 + i * 1.3) * .09, tx = X + cw * .5 - 30, ty = Yb - rh + 14; c.save(); c.translate(tx, ty); c.rotate(a); c.strokeStyle = "#aab4bf"; c.lineWidth = 1; c.beginPath(); c.moveTo(0, -8); c.lineTo(0, 8); c.stroke(); c.font = "800 15px 'Barlow Race',sans-serif"; var tw = c.measureText(s).width + 14; K.rr(-tw / 2 - 4, 7, tw, 21, 2, e.c.engBlown || e.c.pistonBroken ? "#e8564a" : /well/.test(e.said) ? "#7fd89a" : "#ffd84a", 1); c.fillStyle = "#14100a"; c.textAlign = "center"; c.textBaseline = "middle"; c.fillText(s, -4, 18); c.restore(); }
}
var parts1 = function(e){ return e.c.engDmg > 1 || e.c.beltBroken || e.c.coolantLow || e.c.plugFoul > .02 || e.c.oilLevel < .98; };
function sign(t){ var on1 = Math.sin(t * 1.3) > .97 ? .35 : 1, x = w - 118, y = 26; if (w < 330) return; glow(c, x, y, 90, "255,96,40", .22 * on1); c.save(); c.globalAlpha = on1; c.font = "800 22px 'Barlow Race',sans-serif"; c.textAlign = "center"; c.textBaseline = "middle"; c.shadowColor = "#ff5a1e"; c.shadowBlur = 12; c.strokeStyle = "#ff7a3a"; c.lineWidth = 2; c.strokeText("USED ENGINES", x, y); c.shadowBlur = 0; c.fillStyle = "#fff0dc"; c.fillText("USED ENGINES", x, y); c.restore(); }
/* someone behind the rack cuts up a wreck */
function torch(t, dt){ var x = w * .84, y = h * .80, live = Math.sin(t * .7) > -.2; if (live){ glow(c, x, y, 60 + Math.sin(t * 50) * 8, "120,180,255", .5); if (Math.random() < dt * 50) sparks.push({ x:x, y:y, vx:rnd(-120, 60), vy:rnd(-190, -30), l:rnd(.4, .9) }); } }
function fly(dt){ sparks = sparks.filter(function(q){ q.l -= dt; q.x += q.vx * dt; q.y += q.vy * dt; q.vy += 420 * dt; c.strokeStyle = q.l > .3 ? "#fff0b0" : "#ff8a2a"; c.lineWidth = 1.6; c.beginPath(); c.moveTo(q.x, q.y); c.lineTo(q.x - q.vx * .02, q.y - q.vy * .02); c.stroke(); return q.l > 0; }); }
function chain(x, y0, y1){ c.strokeStyle = "#07090c"; c.lineWidth = 5; c.beginPath(); c.moveTo(x, y0); c.lineTo(x, y1); c.stroke(); c.setLineDash([5, 3]); c.strokeStyle = "#aab4bf"; c.lineWidth = 2.6; c.stroke(); c.setLineDash([]); }
function hoist(t, x, y){ K.barH(-6, 46, w + 12, 7, "#e0a81c", 1); K.rr(x - 17, 41, 34, 19, 3, K.lin(0, 41, 0, 60, ["#59626e", "#20252c"]), 1); chain(x, 60, y); K.rr(x - 7, y - 4, 14, 11, 3, "#e8b62c", 1); c.strokeStyle = "#07090c"; c.lineWidth = 5; c.beginPath(); c.arc(x, y + 13, 6, -1.4, 2.6); c.stroke(); c.strokeStyle = "#cfd7e0"; c.lineWidth = 3; c.stroke(); }
/* the engine you look at, on a red stand */
function stand(t, dt){
  var e = on, own = mine(), G = $("yTags"), L = TEST ? 10 : G.offsetLeft + G.offsetWidth, rw = w - L - 6, rh = Math.min(h - 62, rw * .74), rx = L + 1, ry = Math.max(54, (h - rh) * .8), eh = rh * .86, W1 = Math.round(rw) + "px", H1 = Math.round(eh) + "px"; if (big.style.width !== W1) big.style.width = W1; if (big.style.height !== H1) big.style.height = H1;
  var run = TEST && TEST.k === "start" && TEST.runs, turnOver = TEST && TEST.k === "start" && !TEST.runs, st = {}, all = inside(e, function(){ return ENGINE_ART.state(); }); if (!view || view.n !== e.n) view = { cv:big, bare:true, fill:true, n:e.n, t:{ fit:{}, dress:{} } };
  Object.keys(all).forEach(function(k){ st[k] = k === "blown" || own || e.known[k] ? all[k] : 0; }); view.E = engOf(e.id); view.cond = st; view.demo = !!run;
  inside(e, function(){ S.coolantLow = !!st.cooling; S.rpm = turnOver && !e.c.engBlown ? 260 + Math.sin(t * 14) * 90 : 0; drawEngineBay(view); S.coolantLow = !!e.c.coolantLow; }); areas = view.areas || {};
  var bg = big.getContext("2d"); bg.setTransform(1, 0, 0, 1, 0, 0); bg.globalCompositeOperation = "source-atop"; bg.globalAlpha = parts1(e) ? 1 : .25; bg.drawImage(dirt(e, big.width, big.height), 0, 0); bg.globalAlpha = 1; bg.globalCompositeOperation = "source-over";
  var x = rx, y = ry, sway = 0, hook = null; if (MOVE){ var k = MOVE.t / 1.9, a = WORK_ART.ease(clamp(k * 2.2, 0, 1)), z = WORK_ART.ease(clamp((k - .52) * 2.2, 0, 1)); if (k < .5) y -= a * (rh + 60); else { y -= (1 - z) * (rh + 60); } sway = Math.sin(t * 5) * 5 * (1 - z); x += sway; hook = [x + rw * .5, y + eh * .10]; }
  glow(c, rx + rw / 2, ry + rh * .42, Math.max(rw, rh) * .62, own ? "255,226,170" : "190,215,255", .24);
  var fy = ry + rh - 10, tw = Math.max(5, rw * .022), A = rx + rw * .24, B = rx + rw * .75, red = own && !(MOVE && MOVE.t < .95) ? "#c22d25" : "#2f6db3"; c.fillStyle = "rgba(4,6,10,.5)"; c.beginPath(); c.ellipse(rx + rw / 2, ry + rh - 2, rw * .44, 6, 0, 0, 7); c.fill(); K.tube([[A, fy], [A, ry + rh * .66]], tw, red); K.tube([[B, fy], [B, ry + rh * .66]], tw, red); K.tube([[rx + rw * .10, fy], [rx + rw * .90, fy]], tw * .9, red); K.barH(A - tw, ry + rh * .845, B - A + tw * 2, tw * .9, red, 1); [.12, .5, .88].forEach(function(q){ K.wheel(rx + rw * q, ry + rh - 4, tw * .62, 4, "#3a414b"); });
  var jx = TEST ? (TEST.jolt || 0) * Math.sin(t * 70) * 3 : 0; c.drawImage(big, x + jx, y, rw, eh); if (hook) { hoist(t, hook[0], hook[1] - 22); K.tube([[hook[0], hook[1] - 2], [x + rw * .3, y + eh * .32]], 3, "#d4a017"); K.tube([[hook[0], hook[1] - 2], [x + rw * .7, y + eh * .32]], 3, "#d4a017"); }
  if (run){ var sm = smokeOf(e); if (sm || TEST.t < TEST.crank + 1) ENGINE_ART.smoke(K, x + rw * .92, y + eh * .72, t, sm ? 12 : 5, sm ? sm.c : "190,196,204", rw / (sm ? 190 : 300)); }
  if (!TEST && !MOVE) [].forEach.call(G.children, function(b){ var z = areas[b.dataset.part]; if (!z) return; var ty = G.offsetTop + b.offsetTop + b.offsetHeight / 2 - G.scrollTop; if (ty < G.offsetTop || ty > G.offsetTop + G.clientHeight) return; var o = b.dataset.part === sel, X = x + z[0] + Math.min(z[2] * .5, 40), Y1 = y + z[1] + z[3] / 2, col = b.style.getPropertyValue("--c"); c.lineWidth = o ? 2 : 1.1; c.strokeStyle = o ? "#ffd21f" : "rgba(255,255,255,.42)"; c.beginPath(); c.moveTo(L, ty); c.lineTo(L + 9, ty); c.lineTo(X, Y1); c.stroke(); c.beginPath(); c.arc(X, Y1, o ? 5.5 + Math.sin(t * 5) : 3.4, 0, 7); c.fillStyle = col; c.fill(); c.lineWidth = 1.5; c.strokeStyle = "#07090c"; c.stroke(); });
  if (TEST && TEST.k !== "start") (TEST.k === "comp" ? gauges : jar)(t); if (TEST && TEST.k === "start") plate(w / 2, h - 26, TEST.runs ? "Running" : e.c.engBlown ? "Stuck" : "Cranking", TEST.runs ? "#3fd17a" : e.c.engBlown ? "#ff4b3e" : "#ffd21f");
}
/* the part you tapped, moving, in the panel */
function partPic(t){ var q = $("yPart"), g, d = Math.min(2, window.devicePixelRatio || 1); if (!q || !sel || !q.clientWidth) return; var W0 = Math.round(q.clientWidth * d), H0 = Math.round(q.clientHeight * d), s = Math.min(W0 / 140, H0 / 124); if (q.width !== W0 || q.height !== H0){ q.width = W0; q.height = H0; } g = q.getContext("2d"); g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, W0, H0); glow(g, W0 / 2, H0 / 2, H0 * .9, "255,226,170", .2); g.setTransform(s, 0, 0, s, W0 / 2, H0 / 2); ENGINE_ART.part(engKit(g), sel, +q.dataset.wear, t, engOf(on.id)); }
function plate(x, y, s, col){ c.save(); c.translate(x, y); c.scale(1.2, 1.2); WORK_ART.plate(K, 0, 0, s, col); c.restore(); }
/* compression: a dial, and a bar for every cylinder */
function gauges(t){
  var l = low(TEST.e), E = engOf(TEST.e.id), full = E.diesel ? 30 : 15, n = l.length, each = (TEST.secs - .7) / n, i = Math.min(n - 1, Math.floor(TEST.t / each)), f = clamp(TEST.t / each - i, 0, 1), pump = l[i] * Math.min(1, Math.floor(f * 6 + 1) / 4) * (1 - .04 * Math.abs(Math.sin(t * 22))), bw = Math.min(30, (w * .5) / n), H0 = Math.min(96, h * .3), x0 = 18, y0 = h - 16, R = Math.min(62, h * .19), cx = w - R - 22, cy = h - R - 16;
  K.rr(8, y0 - H0 - 26, n * bw + 22, H0 + 36, 6, "rgba(8,11,16,.9)", 1); for (var j = 0; j < n; j++){ var v = j < i ? l[j] : j === i ? pump : 0, k = v / full, bad = v < l.slice().sort(function(a, b){ return b - a; })[0] * .75; c.fillStyle = "#161c25"; c.fillRect(x0 + j * bw, y0 - H0 - 4, bw - 5, H0); c.fillStyle = j === i ? "#ffd21f" : bad ? "#ff4b3e" : "#3fd17a"; c.fillRect(x0 + j * bw, y0 - 4 - H0 * k, bw - 5, H0 * k); c.fillStyle = "#dfe6ee"; c.font = "800 12px 'Barlow Race',sans-serif"; c.textAlign = "center"; c.textBaseline = "middle"; c.fillText(j + 1, x0 + j * bw + (bw - 5) / 2, y0 + 4); }
  K.tube([[cx, cy + R], [cx, h + 10]], 8, "#20252c"); c.beginPath(); c.arc(cx, cy, R + 5, 0, 7); K.fill(K.lin(cx - R, cy - R, cx + R, cy + R, ["#f4f7fa", "#7d8793", "#2b3139"]), 1.4); c.beginPath(); c.arc(cx, cy, R, 0, 7); K.fill("#f3efe2", 1);
  for (j = 0; j <= 10; j++){ var a = 2.4 + j * .448; c.strokeStyle = j < 6 ? "#c22d25" : "#14181d"; c.lineWidth = j % 5 ? 1.5 : 3; c.beginPath(); c.moveTo(cx + Math.cos(a) * R * .92, cy + Math.sin(a) * R * .92); c.lineTo(cx + Math.cos(a) * R * .76, cy + Math.sin(a) * R * .76); c.stroke(); } c.fillStyle = "#14181d"; c.font = "800 " + Math.round(R * .30) + "px 'Barlow Race',sans-serif"; c.textAlign = "center"; c.textBaseline = "middle"; c.fillText(pump.toFixed(1), cx, cy + R * .42); c.font = "700 " + Math.round(R * .19) + "px 'Barlow Race',sans-serif"; c.fillText("bar", cx, cy + R * .66);
  a = 2.4 + clamp(pump / full, 0, 1) * 4.48; c.strokeStyle = "#d0392b"; c.lineWidth = 3.4; c.beginPath(); c.moveTo(cx - Math.cos(a) * 9, cy - Math.sin(a) * 9); c.lineTo(cx + Math.cos(a) * R * .8, cy + Math.sin(a) * R * .8); c.stroke(); c.beginPath(); c.arc(cx, cy, 5, 0, 7); K.fill("#14181d", 1);
}
/* oil: a jar against a lamp. Metal glitters, coolant turns it to milk */
function jar(t){
  var b = {}; parts(TEST.e).forEach(function(p){ b[p.id] = p.bad; }); var H0 = Math.min(150, h * .46), W0 = H0 * .62, x = w - W0 - 30, y = h - H0 - 14, k = clamp((TEST.t - .3) / 1.8, 0, 1), milk = (b.gasket || 0) > .4, col = milk ? ["#e6d3b0", "#b89a6a", "#7a6040"] : (b.pistons || 0) + (b.bearings || 0) > .5 ? ["#4a3018", "#1c120a", "#0a0604"] : ["#ffc45a", "#c8791c", "#6e3c08"], top = y + H0 - 6 - (H0 - 24) * k * .85;
  glow(c, x + W0 / 2, y + H0 / 2, H0 * .95, "255,236,190", .5); c.save(); c.beginPath(); c.roundRect(x, y + 10, W0, H0 - 10, 9); c.fillStyle = "rgba(220,235,250,.16)"; c.fill(); c.clip(); if (k < 1 && TEST.t > .15){ c.fillStyle = col[1]; c.fillRect(x + W0 * .5 - 3 + Math.sin(t * 18), y, 6, H0); } c.fillStyle = K.lin(x, 0, x + W0, 0, [col[2], col[1], col[0], col[1], col[2]]); c.beginPath(); c.moveTo(x, y + H0); for (var i = 0; i <= 10; i++) c.lineTo(x + W0 * i / 10, top + Math.sin(i + t * 7) * 2.4 * (1.2 - k)); c.lineTo(x + W0, y + H0); c.fill();
  var m = Math.round(70 * Math.max(b.bearings || 0, (b.turbo || 0) * .7)); for (i = 0; i < m; i++){ var fx = x + 6 + pxHash(i * 3) * (W0 - 12) + Math.sin(t * 1.6 + i) * 4, fy = top + 6 + (pxHash(i * 7) + t * .05 * (.4 + pxHash(i))) % 1 * (y + H0 - top - 10), a = .35 + .65 * Math.abs(Math.sin(t * 4 + i * 2)); c.fillStyle = "rgba(" + (i % 3 ? "235,240,248," : "240,190,110,") + a + ")"; c.fillRect(fx, fy, 2.4, 1.6); } c.restore();
  c.lineWidth = 2; c.strokeStyle = "rgba(235,245,255,.75)"; c.beginPath(); c.roundRect(x, y + 10, W0, H0 - 10, 9); c.stroke(); c.fillStyle = "rgba(255,255,255,.3)"; c.fillRect(x + 7, y + 20, 5, H0 - 38); K.rr(x - 3, y + 3, W0 + 6, 11, 3, "rgba(214,226,238,.6)", 1);
}
function closeUp(t, dt){
  c.fillStyle = "rgba(8,11,17,.72)"; c.fillRect(0, 0, w, h); glow(c, w / 2, h * .46, w * .55, "255,232,180", .26); var s = Math.min(w / 412, (h - 92) / 272), X = w / 2, Y = 46 + (h - 92) / 2, r = RUN, st = r.a.steps[r.step];
  var P = { q:function(i){ var q = r.a.steps[i]; if (!q) return 0; if (i !== r.step) return i < r.step ? 1 : 0; return Math.min(1, (r.tap + Math.max(0, r.f)) / q.n); }, n:function(i, k){ if (i !== r.step) return i < r.step ? 1 : 0; return k < r.tap ? 1 : k === r.tap ? Math.max(0, r.f) : 0; } };
  c.save(); c.translate(X, Y); c.scale(s, s); inside(r.e, function(){ r.a.draw(K, P, r.w, t); }); spot = null;
  if (st && !r.end){ var at = st.at(r.tap); if (r.f >= 0 && st.tool){ WORK_ART.tool(K, st.tool, at[0], at[1], r.f, t); if (/gun|hammer|weld/.test(st.tool) && Math.random() < dt * 40) for (var i = 0; i < 3; i++) sparks.push({ x:X + at[0] * s, y:Y + at[1] * s, vx:rnd(-150, 150), vy:rnd(-190, 0), l:rnd(.35, .6) }); }
    if (r.self && r.f < 0){ spot = { x:X + at[0] * s, y:Y + at[1] * s }; var p = t * 1.5 % 1; c.lineWidth = 2.8; c.strokeStyle = "#ffd21f"; c.beginPath(); c.arc(at[0], at[1], 17, 0, 7); c.stroke(); c.globalAlpha = 1 - p; c.beginPath(); c.arc(at[0], at[1], 17 + p * 20, 0, 7); c.stroke(); c.globalAlpha = .25 + .2 * Math.sin(t * 7); c.fillStyle = "#ffd21f"; c.beginPath(); c.arc(at[0], at[1], 15, 0, 7); c.fill(); c.globalAlpha = 1; } }
  c.restore(); var all = r.a.steps.reduce(function(a, q){ return a + q.n; }, 0), dn = r.a.steps.reduce(function(a, q, i){ return a + P.q(i) * q.n; }, 0); $("yBar").firstChild.style.width = (r.end ? 100 : dn / all * 100) + "%";
}
function frame(t, dt){
  w = cv.clientWidth; h = cv.clientHeight; if (!w || !h) return; var d = Math.min(2, window.devicePixelRatio || 1), W0 = Math.round(w * d), H0 = Math.round(h * d); if (cv.width !== W0 || cv.height !== H0){ cv.width = W0; cv.height = H0; } turn++; work(dt); stepTest(dt); if (MOVE){ MOVE.t += dt; if (MOVE.t > 1.9){ MOVE = null; snd("metal_drop"); } }
  paintScene(); c.setTransform(1, 0, 0, 1, 0, 0); c.drawImage(scene, 0, 0); c.setTransform(d, 0, 0, d, 0, 0); spot = null;
  if (RUN) closeUp(t, dt); else if (on){ c.fillStyle = "rgba(8,11,17,.45)"; c.fillRect(0, 0, w, h); torch(t, dt); stand(t, dt); partPic(t); } else { torch(t, dt); hookX += (.5 + .36 * Math.sin(Math.floor(t / 6) * 2.2) - hookX) * Math.min(1, dt * .8); hoist(t, w * hookX + Math.sin(t * 1.9) * 3, 74 + Math.sin(t * .5) * 5); rack(yard()[tab], t, dt); sign(t); }
  fly(dt);
}
var raf = 0, last = 0, sec = 0;
function loop(now){ raf = isOpen() ? requestAnimationFrame(loop) : 0; if (!raf) return; now = (now || performance.now()) / 1000; var dt = Math.min(.06, Math.max(0, now - last)); last = now; frame(now, dt); if (Math.floor(now) !== sec){ sec = Math.floor(now); if (!on && !TEST && !RUN && Date.now() >= yard().next){ truck(); snd("beeper"); note = "A truck just came in."; save(); render(); } } }
$("yStage").addEventListener("pointerdown", function(ev){ if (ev.target !== cv) return; try{ initAudio(); }catch(x){} var x = ev.offsetX, y = ev.offsetY; if (RUN){ if (RUN.f < 0 && spot && !RUN.end && Math.hypot(x - spot.x, y - spot.y) < 46) hit(); return; } if (on) return; var q = hits.find(function(a){ return Math.abs(a.x - x) < a.w / 2 && Math.abs(a.y - y) < a.h / 2; }); if (q) pickOne(q.e); });

/* ---------- open and leave ---------- */
function open(which){ if (W.run) return; back = !!(window.PARTS_STORE && $("uiStore").classList.contains("open")); var first = !yard().n; on = sel = null; TEST = MOVE = RUN = null; tab = which === "mine" ? "mine" : "sale"; note = ""; if (truck() && !first) note = "New engines came in since you were here."; save(); U.open("uiYard"); render(); snd("door", { gain:.6 }); if (!raf){ last = performance.now() / 1000; loop(); } }
function shut(){ leave(); hush(); MOVE = null; U.close("uiYard"); if (window.PARTS_STORE) PARTS_STORE.close(true); }
function close(){ if (!isOpen()) return; leave(); hush(); MOVE = null; on = null; U.close("uiYard"); save(); if (back) PARTS_STORE.open("engine"); else U.sync(); }
$("yClose").addEventListener("click", function(){ if (RUN){ snd(RUN.self && !RUN.end ? "metal_drop" : "win"); leave(); return render(); } if (MOVE) return; if (TEST){ hush(); return render(); } if (sel){ sel = null; return render(); } if (on){ on = null; return render(); } close(); });
document.addEventListener("visibilitychange", function(){ if (document.hidden && RUN){ leave(); render(); } });

/* ---------- the way in: a row on top of the parts store's engine page ---------- */
function door(){ var at = PARTS_STORE.at, B = $("sBody"); if (at[0] !== "engine" || B.querySelector("[data-yard]")) return; var b = mk("button", "w-row"), i = mk("i"), n = yard().mine.length; b.dataset.yard = "1"; i.style.setProperty("--c", "var(--accent)"); b.appendChild(i); b.appendChild(mk("b", "", "Used and broken engines")); b.appendChild(mk("span", "", n ? "You have " + n + " on your stand there" : "Cheap. Test one, buy it, fix it")); b.appendChild(mk("em", "", "Go")); b.addEventListener("click", function(){ open(); }); if (at[1]) B.appendChild(b); else B.insertBefore(b, B.firstChild); }
if (window.PARTS_STORE) new MutationObserver(door).observe($("sBody"), { childList:true });
return { open:open, close:close, make:make, buy:buy, sell:sell, test:test, fix:fix, toCar:toCar, noFit:noFit, parts:parts, bill:bill, worth:worth, frame:frame, look:pickOne, truck:truck, inside:inside,
  /* true while a used engine waits to be fitted over the same kind; the shelf can call it used instead of new */
  waits:function(id){ var p = S.engYard && S.engYard.put; return !!p && p.id === id && p.car === S.bodyIdx; },
  get run(){ return RUN; }, get testing(){ return TEST; }, get moving(){ return !!MOVE; }, get spot(){ return spot; }, get on(){ return on; } };
})();
